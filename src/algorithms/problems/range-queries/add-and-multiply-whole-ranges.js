const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const PRIME = 1000003
const boxesIn = (a, b) => (a === b ? `box ${a}` : `boxes ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const noteSaid = (times, plus) => `×${times} +${plus}`
const BOXES = { type: 'row', label: 'coins in each box' }

// Known answers for large tests: between two neighbouring borders all boxes get the same, so a piece is enough for them.
function byPieces({ coins, calls }) {
  const cuts = [...new Set([0, coins.length, ...calls.flatMap(([, a, b]) => [a, b + 1])])].sort((a, b) => a - b), at = new Map(cuts.map((c, i) => [c, i]))
  const size = cuts.slice(1).map((c, i) => c - cuts[i]), sum = size.map((s, i) => coins.slice(cuts[i], cuts[i + 1]).reduce((a, b) => (a + b) % PRIME, 0))
  return calls.map(([verb, a, b, x]) => {
    let all = 0
    for (let i = at.get(a), end = at.get(b + 1); i < end; i++) {
      if (verb === 'sum') all += sum[i]
      else sum[i] = (verb === 'add' ? sum[i] + size[i] * x : sum[i] * x) % PRIME
    }
    return verb === 'sum' ? all % PRIME : null
  })
}
const orders = (r, count, border) => r.list(count, (i) => { const [a, b] = border(i), verb = i % 9 === 8 ? 'sum' : i % 2 ? 'add' : 'multiply'; return verb === 'sum' ? [verb, a, b] : [verb, a, b, r.int(1, 1000000)] })

// The tree of the last approach with one thing changed, for the wrong answers
const tree = ({ note = 'this.total[i] = (this.total[i] * times + plus * boxes) % PRIME;\n    this.times[i] = (this.times[i] * times) % PRIME;\n    this.plus[i] = (this.plus[i] * times + plus) % PRIME;', waits = 'this.times[i] !== 1 || this.plus[i] !== 0', clear = 'this.times[i] = 1;\n    this.plus[i] = 0;', first = 'this.down(i, half);', join = '(this.total[2 * i] + this.total[2 * i + 1]) % PRIME' }) => `
const PRIME = 1000003;

class CoinBoxes {
  constructor(coins) {
    this.size = 1;
    while (this.size < coins.length) this.size *= 2;
    this.total = Array(2 * this.size).fill(0);
    this.times = Array(2 * this.size).fill(1);
    this.plus = Array(2 * this.size).fill(0);
    coins.forEach((x, i) => { this.total[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.total[i] = (this.total[2 * i] + this.total[2 * i + 1]) % PRIME;
  }
  note(i, boxes, times, plus) {
    ${note}
  }
  down(i, half) {
    if (!(${waits})) return;
    this.note(2 * i, half, this.times[i], this.plus[i]);
    this.note(2 * i + 1, half, this.times[i], this.plus[i]);
    ${clear}
  }
  change(first, last, times, plus, i = 1, left = 0, boxes = this.size) {
    if (first <= left && left + boxes - 1 <= last) { this.note(i, boxes, times, plus); return; }
    const half = boxes / 2;
    ${first}
    if (first < left + half) this.change(first, last, times, plus, 2 * i, left, half);
    if (last >= left + half) this.change(first, last, times, plus, 2 * i + 1, left + half, half);
    this.total[i] = ${join};
  }
  add(first, last, coins) { this.change(first, last, 1, coins); }
  multiply(first, last, factor) { this.change(first, last, factor, 0); }
  sum(first, last, i = 1, left = 0, boxes = this.size) {
    if (first <= left && left + boxes - 1 <= last) return this.total[i];
    const half = boxes / 2;
    this.down(i, half);
    let coins = 0;
    if (first < left + half) coins += this.sum(first, last, 2 * i, left, half);
    if (last >= left + half) coins += this.sum(first, last, 2 * i + 1, left + half, half);
    return coins % PRIME;
  }
}
`

export default {
  rank: 28019,
  title: 'Add and multiply whole ranges',
  known: ['lazy propagation', 'segment tree', 'affine map'],
  also: ['range affine range sum', 'range multiply add sum', 'lazy segment tree with two tags'],
  level: 'hard',
  sections: ['number-theory'],
  parts: { 'range-queries': 'range-updates' },
  tags: ['segment tree', 'remainders', 'design'],
  topics: ['segment-trees'],
  about: 'A magician adds coins to a stretch of boxes or multiplies what is in them. Keep the sums, with two kinds of orders that must not be mixed up.',

  task: [
    'A magician has a row of boxes on a long table, and `coins[i]` coins lie in box `i`. The boxes count from 0. With one wave of his hand he works on a whole stretch of them.',
    'Write a class `CoinBoxes` that starts with the list `coins`. `add(first, last, amount)` puts `amount` coins into each box from `first` to `last`. `multiply(first, last, factor)` leaves `factor` times as many coins in each of these boxes, so a factor of 0 empties them. `sum(first, last)` returns how many coins the boxes `first` to `last` hold together.',
    'Both ends are always included. The numbers soon get very long, so `sum` returns the remainder after dividing by 1,000,003, which is a prime number.',
  ],
  call: {
    kind: 'class',
    name: 'CoinBoxes',
    takes: {
      coins: { type: 'int[]', label: 'Coins in each box', min: 0, max: 1000000, least: 1, upTo: 200000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000, least: 1, upTo: 50000, most: 8 },
    },
    does: { add: { takes: { first: 'int', last: 'int', amount: 'int' } }, multiply: { takes: { first: 'int', last: 'int', factor: 'int' } }, sum: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ coins, calls }) {
      for (const [verb, a, b] of calls) {
        if (a >= coins.length || b >= coins.length) return `Calls: the boxes go from 0 to ${coins.length - 1}.`
        if (a > b) return `Calls: ${verb} ${a} ${b} ends before it begins.`
      }
      return undefined
    },
  },
  time: 2000,
  examples: [
    { in: { coins: [1, 4, 0, 2], calls: [['add', 0, 3, 2], ['multiply', 0, 1, 3], ['sum', 1, 2], ['multiply', 2, 3, 0], ['add', 0, 3, 5], ['sum', 0, 2]] }, out: [null, null, 20, null, null, 42], why: 'After two calls the boxes hold 9, 18, 2 and 4, so boxes 1 and 2 have 20. Then boxes 2 and 3 are emptied, and each box gets 5: 14, 23, 5 and 5. The first three make 42.' },
    { in: { coins: [5, 1, 3], calls: [['multiply', 0, 2, 4], ['add', 0, 2, 1], ['sum', 0, 0], ['sum', 0, 2], ['multiply', 0, 2, 0], ['sum', 1, 1]] }, out: [null, null, 21, 39, null, 0], why: 'First times 4, then one more: 21, 5 and 13. The other way round box 0 would have 24. A factor of 0 empties all three.' },
    { in: { coins: [1000, 7], calls: [['multiply', 0, 0, 1001], ['sum', 0, 0], ['sum', 0, 1]] }, out: [null, 997, 1004], why: 'Box 0 holds 1,001,000 coins, and 1,001,000 − 1,000,003 = 997. The 7 coins of box 1 come on top.' },
  ],
  limits: [
    { is: '1 to 200,000 boxes and 1 to 50,000 calls', so: 'If every call concerns all boxes, going from box to box takes 10 billion steps.' },
    { is: 'Coins, amounts and factors from 0 to 1,000,000', so: 'Two remainders multiplied have up to 12 digits. In Java and C++ that needs 64 bits, in JavaScript it is still exact.' },
  ],
  hints: [
    'A part of 4 boxes holds 10 coins. Each box gets 3, then everything is doubled. How many are there now, and did you have to know the single boxes?',
    'Write the order at the part as a note and leave the boxes below for later. But there are two kinds of orders, and +3 then ×2 is not the same as ×2 then +3. Can both be written as one kind?',
    'Each note says “times a, plus b”. What becomes of it when another “times c, plus d” arrives at the same part?',
  ],
  asks: {
    views: { boxes: BOXES },
    *steps({ coins }) {
      const now = [...coins], work = (a, b, t, p) => { for (let i = a; i <= b; i++) now[i] = now[i] * t + p }
      const draw = (say, tone = {}, span, vars = {}) => ({ say, vars, boxes: { cells: [...now], tone, span: span ? { range: span } : {} } })
      yield draw('Four boxes with 1, 4, 0 and 2 coins.')
      work(0, 3, 1, 2)
      yield draw('add 0 3 2: each of the four boxes gets 2 coins.', { now: range(0, 4) }, [0, 3])
      work(0, 1, 3, 0)
      yield draw('multiply 0 1 3: boxes 0 and 1 hold three times as many now, with the 2 new coins in it.', { now: [0, 1] }, [0, 1])
      yield draw('sum 1 2 is 18 + 2 = 20. Box 0 and box 3 do not count.', { good: [1, 2], gone: [0, 3] }, [1, 2], { answer: 20 })
      work(2, 3, 0, 0)
      yield draw('multiply 2 3 0 empties two boxes. Nothing is left of what was added before.', { now: [2, 3] }, [2, 3])
      work(0, 3, 1, 5)
      yield draw('add 0 3 5 puts coins into the empty boxes as well. sum 0 2 is 14 + 23 + 5 = 42.', { good: [0, 1, 2], now: [3] }, [0, 2], { answer: 42 })
    },
  },
  hidden: [
    { name: 'One box and one question', in: { coins: [0], calls: [['sum', 0, 0]] }, breaks: 'A tree that needs at least two boxes. This one is root and leaf at once.' },
    { name: 'Added first, then multiplied', in: { coins: [0, 0], calls: [['add', 0, 1, 4], ['multiply', 0, 1, 3], ['sum', 1, 1]] }, breaks: 'Multiplying the coins, but not the 4 that still wait in the note. Box 1 has 12, not 4.', catches: ['Leaves the waiting coins as they are when it multiplies'] },
    { name: 'Multiplied first, then added', in: { coins: [2, 6], calls: [['multiply', 0, 1, 3], ['add', 0, 1, 4], ['sum', 0, 0]] }, breaks: 'A note that is carried out as “plus, then times”. Box 0 has 2 · 3 + 4 = 10, not (2 + 4) · 3.', catches: ['Carries a note out the wrong way round'] },
    { name: 'The same box asked twice', in: { coins: [1, 1, 1, 1], calls: [['add', 0, 3, 2], ['sum', 0, 0], ['sum', 0, 0], ['sum', 1, 1]] }, breaks: 'A note that is handed down and stays where it was. The second question hands it down again.', catches: ['Hands a note down and keeps it'] },
    { name: 'All emptied, one box asked', in: { coins: [4, 6, 8, 3], calls: [['multiply', 0, 3, 0], ['sum', 2, 2], ['add', 1, 2, 7], ['sum', 0, 2]] }, breaks: 'Taking a factor of 0 for “no note”. The order to empty the boxes never reaches box 2.', catches: ['Takes a factor of 0 for no note'] },
    { name: 'Coins added, then all emptied', in: { coins: [1, 2, 3, 4], calls: [['add', 0, 3, 6], ['multiply', 0, 3, 0], ['sum', 1, 1]] }, breaks: 'Forgetting only the 6 coins that waited. The factor 0 has to go down too, or box 1 still holds its first 2 coins.', catches: ['Takes a factor of 0 for no note'] },
    { name: 'One box, two long products', in: { coins: [999983], calls: [['multiply', 0, 0, 999979], ['multiply', 0, 0, 999961], ['add', 0, 0, 999999], ['sum', 0, 0]] }, breaks: 'Multiplying on without a remainder. After the second factor the number has 18 digits, and JavaScript keeps only 16 of them.', catches: ['Takes the remainder only when asked'] },
    { name: 'A small order after a large one', in: { coins: [1, 2, 3, 4], calls: [['add', 0, 3, 5], ['multiply', 0, 0, 2], ['sum', 0, 0], ['sum', 0, 3]] }, breaks: 'Going below a note that waits. Box 0 is doubled first and gets its 5 coins later, which gives 7 instead of 12.', catches: ['Goes below a note that waits'] },
    { name: 'Two boxes in the middle', in: { coins: [0, 0, 0, 0, 0, 0, 0, 0], calls: [['add', 1, 3, 10], ['sum', 0, 7], ['sum', 2, 5]] }, breaks: 'Adding the amount to the total of a part once. Boxes 2 and 3 form one part, and both get 10.', catches: ['Adds the amount once for a whole part'] },
    { name: 'Two kinds of notes, one above the other', in: { coins: [3, 1, 4, 1, 5], calls: [['add', 0, 1, 2], ['multiply', 0, 3, 3], ['add', 0, 4, 1], ['multiply', 0, 4, 2], ['sum', 1, 1], ['sum', 0, 4]] }, breaks: 'Joining an older note below with a newer one from above in the wrong order.', catches: ['Leaves the waiting coins as they are when it multiplies', 'Carries a note out the wrong way round'] },
    { name: 'The largest factors, three times', in: { coins: [1000000, 999999, 1000000], calls: [['multiply', 0, 2, 1000000], ['multiply', 0, 2, 999999], ['multiply', 0, 2, 999983], ['sum', 0, 2], ['add', 0, 2, 1000000], ['sum', 1, 2]] }, breaks: 'Dividing only at the end. Without a remainder after each product the last digits get lost.', catches: ['Takes the remainder only when asked'] },
    { name: 'Three thousand boxes, by chance', size: 3000, make: 'random', breaks: 'Any slip with the notes, after 750 calls with large numbers.', catches: ['Takes the remainder only when asked', 'Carries a note out the wrong way round', 'Hands a note down and keeps it'] },
    { name: 'Largest size, always the whole row', size: 200000, make: (r, n) => ({ coins: r.ints(n, 0, 1000000), calls: orders(r, n >> 2, () => [0, n - 1]) }), want: byPieces, breaks: 'Going from box to box. About 45,000 orders concern all 200,000 boxes, and each of them needs a remainder.', catches: ['box-by-box'] },
    { name: 'Largest size, nearly the whole row', size: 200000, make: (r, n) => ({ coins: Array(n).fill(1000000), calls: orders(r, n >> 2, (i) => [1 + (i % Math.min(50, n >> 2)), n - 2 - ((i * 7) % Math.min(50, n >> 2))]) }), want: byPieces, breaks: 'Going from box to box. And a tree that takes all its parts instead of the few that lie at the two borders.', catches: ['box-by-box'] },
    { name: 'Largest size, sixty borders by chance', size: 200000, make: (r, n) => { const starts = r.ints(30, 0, n >> 2), ends = r.ints(30, n - 1 - (n >> 2), n - 1); return { coins: r.ints(n, 0, 1000000), calls: orders(r, n >> 2, () => [r.pick(starts), r.pick(ends)]) } }, want: byPieces, breaks: 'Going from box to box, and notes that come out of step when stretches of all lengths overlap.', catches: ['box-by-box'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), top = n ? 1000000 : 5
    return {
      coins: r.ints(size, 0, top),
      calls: r.list(n ? Math.max(1, n >> 2) : r.int(3, 8), () => {
        const [a, b] = [r.int(0, size - 1), r.int(0, size - 1)].sort((x, y) => x - y), verb = r.pick(['add', 'multiply', 'sum'])
        return verb === 'sum' ? [verb, a, b] : [verb, a, b, verb === 'multiply' ? r.int(n ? 1 : 0, n ? top : 3) : r.int(0, top)]
      }),
    }
  },
  worst: (n) => ({ coins: range(0, n), calls: range(0, n).map((i) => (i % 3 === 2 ? ['sum', 0, n - 1] : [i % 3 ? 'add' : 'multiply', 0, n - 1, i + 1])) }),

  approaches: [
    {
      id: 'box-by-box',
      name: 'Go from box to box',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. Each one touches all boxes of its stretch, up to n, and a box needs a product and a remainder.',
      idea: 'Keep the coins of each box in a list, as a remainder. An order changes every box of its stretch, and a question adds them up.',
      right: 'Each box gets every order that concerns it, in the order of the calls. It makes no difference whether the remainder is taken after each step or once at the end, because sums and products of remainders leave the same remainder.',
      use: 'For a few thousand boxes and calls, and to check the tree.',
      views: { boxes: BOXES },
      *steps({ coins: start, calls }) {
        const coins = [...start], out = []
        const draw = (at, say, tone = {}, span, vars = {}) => ({ at, say, vars, boxes: { cells: [...coins], tone, span: span ? { range: span } : {} } })
        yield draw('begin', `Keep the coins of ${coins.length === 1 ? 'the one box' : `all ${coins.length} boxes`} in a list.`)
        for (const [verb, a, b, x] of calls) {
          const count = b - a + 1
          if (verb === 'sum') {
            const answer = coins.slice(a, b + 1).reduce((s, c) => s + c, 0) % PRIME
            out.push(answer)
            yield draw('sum', `sum ${a} ${b}: ${count === 1 ? `read box ${a}` : `add up ${count} boxes`}. The answer is ${answer}.`, { good: range(a, b + 1) }, [a, b])
            continue
          }
          for (let i = a; i <= b; i++) coins[i] = (verb === 'add' ? coins[i] + x : coins[i] * x) % PRIME
          out.push(null)
          yield draw(verb, `${verb} ${a} ${b} ${x}: ${count === 1 ? 'one box is' : `${count} boxes are`} touched, ${verb === 'add' ? `${x} more in each` : `each is multiplied by ${x}`}.`, { now: range(a, b + 1) }, [a, b])
        }
        return out
      },
      code: {
        python: `
PRIME = 1000003


class CoinBoxes:
    def __init__(self, coins):
        self.coins = list(coins)                              #@ begin

    def add(self, first, last, amount):
        for i in range(first, last + 1):                      #@ add
            self.coins[i] = (self.coins[i] + amount) % PRIME  #@ add

    def multiply(self, first, last, factor):
        for i in range(first, last + 1):                      #@ multiply
            self.coins[i] = self.coins[i] * factor % PRIME    #@ multiply

    def sum(self, first, last):
        total = 0                                             #@ sum
        for i in range(first, last + 1):                      #@ sum
            total += self.coins[i]                            #@ sum
        return total % PRIME                                  #@ sum
`,
        js: `
const PRIME = 1000003;

class CoinBoxes {
  constructor(coins) {
    this.coins = [...coins];                                  //@ begin
  }
  add(first, last, amount) {
    for (let i = first; i <= last; i++) {                     //@ add
      this.coins[i] = (this.coins[i] + amount) % PRIME;       //@ add
    }
  }
  multiply(first, last, factor) {
    for (let i = first; i <= last; i++) {                     //@ multiply
      this.coins[i] = (this.coins[i] * factor) % PRIME;       //@ multiply
    }
  }
  sum(first, last) {
    let total = 0;                                            //@ sum
    for (let i = first; i <= last; i++) {                     //@ sum
      total += this.coins[i];                                 //@ sum
    }
    return total % PRIME;                                     //@ sum
  }
}
`,
        java: `
class CoinBoxes {
  private static final long PRIME = 1000003;
  private final long[] coins;

  CoinBoxes(int[] coins) {
    this.coins = java.util.Arrays.stream(coins).asLongStream().toArray();  //@ begin
  }

  void add(int first, int last, int amount) {
    for (int i = first; i <= last; i++) {                     //@ add
      coins[i] = (coins[i] + amount) % PRIME;                 //@ add
    }
  }

  void multiply(int first, int last, int factor) {
    for (int i = first; i <= last; i++) {                     //@ multiply
      coins[i] = coins[i] * factor % PRIME;                   //@ multiply
    }
  }

  int sum(int first, int last) {
    long total = 0;                                           //@ sum
    for (int i = first; i <= last; i++) {                     //@ sum
      total += coins[i];                                      //@ sum
    }
    return (int) (total % PRIME);                             //@ sum
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class CoinBoxes {
  static const long long PRIME = 1000003;
  vector<long long> coins;

 public:
  CoinBoxes(const vector<int>& coins) : coins(coins.begin(), coins.end()) {}  //@ begin

  void add(int first, int last, int amount) {
    for (int i = first; i <= last; i++) {                     //@ add
      coins[i] = (coins[i] + amount) % PRIME;                 //@ add
    }
  }

  void multiply(int first, int last, int factor) {
    for (int i = first; i <= last; i++) {                     //@ multiply
      coins[i] = coins[i] * factor % PRIME;                   //@ multiply
    }
  }

  int sum(int first, int last) {
    long long total = 0;                                      //@ sum
    for (int i = first; i <= last; i++) {                     //@ sum
      total += coins[i];                                      //@ sum
    }
    return total % PRIME;                                     //@ sum
  }
};
`,
      },
    },
    {
      id: 'times-a-plus-b',
      name: 'A tree with notes “times a, plus b”',
      time: 'O(n + q log n)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. In a tree over 200,000 boxes a stretch ends inside two parts of each of the 18 levels at most, and only there a note is handed down.',
      idea: [
        'Build a tree over the boxes in which each part knows the sum of its coins. If an order covers a whole part, its new sum is clear at once: old sum times a, plus b for each box. The boxes below are not touched. A note stays at the part and says what they still have to get.',
        'Write both kinds of orders in one way, as “times a, plus b”. Adding 5 is ×1 +5, multiplying by 3 is ×3 +0. If “times c, plus d” arrives where “times a, plus b” waits, then (x · a + b) · c + d = x · (a · c) + (b · c + d). So two notes become one: ×(a · c) +(b · c + d).',
        'Before you go below a part, hand its note down to both halves and clear it. They receive it like any other order.',
      ],
      right: 'Each part has the right sum, except that the notes above it are still to come. Whoever goes down to a part hands on all notes above it first, so what is read or changed there is up to date. This also keeps the order of the calls: a note above is always newer than one below it, because nothing gets past a waiting note.',
      use: 'For any mix of adding, multiplying and overwriting: “set to v” is ×0 +v.',
      views: { parts: { type: 'tree', label: 'coins in each part, and its note' }, boxes: { type: 'row', label: 'what really lies in the boxes, not stored' } },
      *steps({ coins, calls }) {
        let size = 1
        while (size < coins.length) size *= 2
        const real = [...coins], n = coins.length, out = [], total = [...Array(size).fill(0), ...coins, ...Array(size - n).fill(0)], times = Array(2 * size).fill(1), plus = Array(2 * size).fill(0)
        for (let i = size - 1; i > 0; i--) total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME
        const wide = (i) => size >> (31 - Math.clz32(i)), start = (i) => i * wide(i) - size, name = (i) => boxesIn(start(i), Math.min(n, start(i) + wide(i)) - 1), noted = (i) => times[i] !== 1 || plus[i] !== 0
        const draw = (at, say, tone = {}, span, vars = {}, cells = {}) => ({
          at, say, vars,
          parts: { cells: range(1, 2 * size).map((i) => (start(i) < n ? total[i] : null)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => i - 1)])), notes: Object.fromEntries(range(1, size).filter((i) => noted(i) && start(i) < n).map((i) => [i - 1, noteSaid(times[i], plus[i])])) },
          boxes: { cells: [...real], tone: cells, span: span ? { range: span } : {} },
        })
        const note = (i, t, p) => { total[i] = (total[i] * t + p * wide(i)) % PRIME; times[i] = (times[i] * t) % PRIME; plus[i] = (plus[i] * t + p) % PRIME }
        const whole = (i, a, b) => a <= start(i) && start(i) + wide(i) - 1 <= b
        function* down(i, said, span, asked) {
          if (!noted(i)) return
          const waits = noteSaid(times[i], plus[i])
          note(2 * i, times[i], plus[i])
          note(2 * i + 1, times[i], plus[i])
          times[i] = 1
          plus[i] = 0
          yield draw('down', asked ? `${said}: of ${name(i)} only some are asked for, and ${waits} still waits there. Both halves get it before one is read.` : `${said} goes below ${name(i)}, and there ${waits} waits. Hand it down to both halves first, and clear it.`, { pair: [i], now: [2 * i, 2 * i + 1] }, span)
        }
        function* change(i, t, p, a, b, said) {
          if (whole(i, a, b)) {
            const old = total[i], had = noted(i) && i < size ? noteSaid(times[i], plus[i]) : ''
            note(i, t, p)
            yield draw('note', `${said}: ${name(i)} ${wide(i) === 1 ? 'lies' : 'lie'} inside. ${p ? `${old} + ${wide(i) === 1 ? '' : `${wide(i)} · `}${p}` : `${old} · ${t}`} = ${total[i]}. ${i >= size ? 'Nothing is below it.' : had ? `The notes ${had} and ${noteSaid(t, p)} become ${noteSaid(times[i], plus[i])}.` : `Note: ${noteSaid(t, p)}.`}`, { now: [i] }, [a, b], {}, { now: range(a, b + 1) })
            return
          }
          yield* down(i, said, [a, b])
          const mid = start(2 * i + 1)
          if (a < mid) yield* change(2 * i, t, p, a, b, said)
          if (b >= mid) yield* change(2 * i + 1, t, p, a, b, said)
          total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME
        }
        function* ask(i, a, b, said, used) {
          if (whole(i, a, b)) { used.push(i); return }
          yield* down(i, said, [a, b], true)
          const mid = start(2 * i + 1)
          if (a < mid) yield* ask(2 * i, a, b, said, used)
          if (b >= mid) yield* ask(2 * i + 1, a, b, said, used)
        }
        yield draw('build', `Each part knows how many coins it holds: ${total[1]} in the whole row. No note waits yet.`)
        for (const [verb, a, b, x] of calls) {
          const said = `${verb} ${a} ${b}${x === undefined ? '' : ` ${x}`}`
          if (verb === 'sum') {
            const used = []
            yield* ask(1, a, b, said, used)
            const answer = used.reduce((s, i) => s + total[i], 0) % PRIME
            out.push(answer)
            yield draw('read', `${said}: ${used.length === 1 ? `${name(used[0])} ${wide(used[0]) === 1 ? 'is' : 'are'} one part with ${total[used[0]]} coins` : `add the totals of ${used.length} parts, ${used.map((i) => total[i]).join(' + ')}`}. The answer is ${answer}.`, { good: used }, [a, b], {}, { good: range(a, b + 1) })
            continue
          }
          const t = verb === 'add' ? 1 : x, p = verb === 'add' ? x : 0
          for (let i = a; i <= b; i++) real[i] = (real[i] * t + p) % PRIME
          yield* change(1, t, p, a, b, said)
          out.push(null)
          const above = range(1, size).filter((i) => !whole(i, a, b) && start(i) <= b && start(i) + wide(i) > a)
          if (above.length) yield draw('join', `On the way back up the totals are added up again: ${total[1]} coins in the whole row.`, { pair: above }, [a, b])
        }
        return out
      },
      code: {
        python: `
PRIME = 1000003


class CoinBoxes:
    def __init__(self, coins):
        self.size = 1
        while self.size < len(coins):
            self.size *= 2
        empty = self.size - len(coins)
        self.total = [0] * self.size + list(coins) + [0] * empty          #@ build
        for i in range(self.size - 1, 0, -1):                             #@ build
            self.total[i] = (self.total[2 * i] + self.total[2 * i + 1]) % PRIME   #@ build
        self.times, self.plus = [1] * (2 * self.size), [0] * (2 * self.size)      #@ build

    def note(self, i, boxes, times, plus):
        self.total[i] = (self.total[i] * times + plus * boxes) % PRIME    #@ note down
        self.times[i] = self.times[i] * times % PRIME                     #@ note down
        self.plus[i] = (self.plus[i] * times + plus) % PRIME              #@ note down

    def down(self, i, half):
        times, plus = self.times[i], self.plus[i]
        if times != 1 or plus != 0:
            self.note(2 * i, half, times, plus)                           #@ down
            self.note(2 * i + 1, half, times, plus)                       #@ down
            self.times[i], self.plus[i] = 1, 0                            #@ down

    def change(self, i, left, boxes, first, last, times, plus):
        if first <= left and left + boxes - 1 <= last:
            self.note(i, boxes, times, plus)                              #@ note
            return
        half = boxes // 2
        self.down(i, half)
        if first < left + half:
            self.change(2 * i, left, half, first, last, times, plus)
        if last >= left + half:
            self.change(2 * i + 1, left + half, half, first, last, times, plus)
        self.total[i] = (self.total[2 * i] + self.total[2 * i + 1]) % PRIME       #@ join

    def read(self, i, left, boxes, first, last):
        if first <= left and left + boxes - 1 <= last:
            return self.total[i]                                          #@ read
        half, coins = boxes // 2, 0
        self.down(i, half)
        if first < left + half:
            coins += self.read(2 * i, left, half, first, last)
        if last >= left + half:
            coins += self.read(2 * i + 1, left + half, half, first, last)
        return coins

    def add(self, first, last, amount):
        self.change(1, 0, self.size, first, last, 1, amount)

    def multiply(self, first, last, factor):
        self.change(1, 0, self.size, first, last, factor, 0)

    def sum(self, first, last):
        return self.read(1, 0, self.size, first, last) % PRIME            #@ read
`,
        js: `
const PRIME = 1000003;

class CoinBoxes {
  constructor(coins) {
    this.size = 1;
    while (this.size < coins.length) this.size *= 2;
    const empty = new Array(this.size - coins.length).fill(0);
    this.total = [...new Array(this.size).fill(0), ...coins, ...empty];    //@ build
    for (let i = this.size - 1; i > 0; i--) {                              //@ build
      this.total[i] = (this.total[2 * i] + this.total[2 * i + 1]) % PRIME;  //@ build
    }
    this.times = new Array(2 * this.size).fill(1);                         //@ build
    this.plus = new Array(2 * this.size).fill(0);                          //@ build
  }
  note(i, boxes, times, plus) {
    this.total[i] = (this.total[i] * times + plus * boxes) % PRIME;        //@ note down
    this.times[i] = (this.times[i] * times) % PRIME;                       //@ note down
    this.plus[i] = (this.plus[i] * times + plus) % PRIME;                  //@ note down
  }
  down(i, half) {
    const times = this.times[i], plus = this.plus[i];
    if (times === 1 && plus === 0) return;
    this.note(2 * i, half, times, plus);                                   //@ down
    this.note(2 * i + 1, half, times, plus);                               //@ down
    this.times[i] = 1;                                                     //@ down
    this.plus[i] = 0;                                                      //@ down
  }
  change(i, left, boxes, first, last, times, plus) {
    if (first <= left && left + boxes - 1 <= last) {
      this.note(i, boxes, times, plus);                                    //@ note
      return;
    }
    const half = boxes / 2, mid = left + half;
    this.down(i, half);
    if (first < mid) this.change(2 * i, left, half, first, last, times, plus);
    if (last >= mid) this.change(2 * i + 1, mid, half, first, last, times, plus);
    this.total[i] = (this.total[2 * i] + this.total[2 * i + 1]) % PRIME;   //@ join
  }
  read(i, left, boxes, first, last) {
    if (first <= left && left + boxes - 1 <= last) return this.total[i];   //@ read
    const half = boxes / 2, mid = left + half;
    this.down(i, half);
    let coins = 0;
    if (first < mid) coins += this.read(2 * i, left, half, first, last);
    if (last >= mid) coins += this.read(2 * i + 1, mid, half, first, last);
    return coins;
  }
  add(first, last, amount) {
    this.change(1, 0, this.size, first, last, 1, amount);
  }
  multiply(first, last, factor) {
    this.change(1, 0, this.size, first, last, factor, 0);
  }
  sum(first, last) {
    return this.read(1, 0, this.size, first, last) % PRIME;                //@ read
  }
}
`,
        java: `
class CoinBoxes {
  private static final long PRIME = 1000003;
  private int size = 1;
  private final long[] total, times, plus;

  CoinBoxes(int[] coins) {
    while (size < coins.length) size *= 2;
    total = new long[2 * size];                                            //@ build
    times = new long[2 * size];                                            //@ build
    plus = new long[2 * size];                                             //@ build
    java.util.Arrays.fill(times, 1);                                       //@ build
    for (int i = 0; i < coins.length; i++) total[size + i] = coins[i];     //@ build
    for (int i = size - 1; i > 0; i--) {                                   //@ build
      total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME;                //@ build
    }
  }

  private void note(int i, int boxes, long t, long p) {
    total[i] = (total[i] * t + p * boxes) % PRIME;                         //@ note down
    times[i] = times[i] * t % PRIME;                                       //@ note down
    plus[i] = (plus[i] * t + p) % PRIME;                                   //@ note down
  }

  private void down(int i, int half) {
    if (times[i] == 1 && plus[i] == 0) return;
    note(2 * i, half, times[i], plus[i]);                                  //@ down
    note(2 * i + 1, half, times[i], plus[i]);                              //@ down
    times[i] = 1;                                                          //@ down
    plus[i] = 0;                                                           //@ down
  }

  private void change(int i, int left, int boxes, int first, int last, long t, long p) {
    if (first <= left && left + boxes - 1 <= last) {
      note(i, boxes, t, p);                                                //@ note
      return;
    }
    int half = boxes / 2, mid = left + half;
    down(i, half);
    if (first < mid) change(2 * i, left, half, first, last, t, p);
    if (last >= mid) change(2 * i + 1, mid, half, first, last, t, p);
    total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME;                  //@ join
  }

  private long read(int i, int left, int boxes, int first, int last) {
    if (first <= left && left + boxes - 1 <= last) return total[i];        //@ read
    int half = boxes / 2, mid = left + half;
    down(i, half);
    long coins = 0;
    if (first < mid) coins += read(2 * i, left, half, first, last);
    if (last >= mid) coins += read(2 * i + 1, mid, half, first, last);
    return coins;
  }

  void add(int first, int last, int amount) {
    change(1, 0, size, first, last, 1, amount);
  }

  void multiply(int first, int last, int factor) {
    change(1, 0, size, first, last, factor, 0);
  }

  int sum(int first, int last) {
    return (int) (read(1, 0, size, first, last) % PRIME);                  //@ read
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class CoinBoxes {
  static const long long PRIME = 1000003;
  int size = 1;
  vector<long long> total, times, plus;

  void note(int i, int boxes, long long t, long long p) {
    total[i] = (total[i] * t + p * boxes) % PRIME;                         //@ note down
    times[i] = times[i] * t % PRIME;                                       //@ note down
    plus[i] = (plus[i] * t + p) % PRIME;                                   //@ note down
  }

  void down(int i, int half) {
    if (times[i] == 1 && plus[i] == 0) return;
    note(2 * i, half, times[i], plus[i]);                                  //@ down
    note(2 * i + 1, half, times[i], plus[i]);                              //@ down
    times[i] = 1;                                                          //@ down
    plus[i] = 0;                                                           //@ down
  }

  void change(int i, int left, int boxes, int first, int last, long long t, long long p) {
    if (first <= left && left + boxes - 1 <= last) {
      note(i, boxes, t, p);                                                //@ note
      return;
    }
    int half = boxes / 2, mid = left + half;
    down(i, half);
    if (first < mid) change(2 * i, left, half, first, last, t, p);
    if (last >= mid) change(2 * i + 1, mid, half, first, last, t, p);
    total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME;                  //@ join
  }

  long long read(int i, int left, int boxes, int first, int last) {
    if (first <= left && left + boxes - 1 <= last) return total[i];        //@ read
    int half = boxes / 2, mid = left + half;
    down(i, half);
    long long coins = 0;
    if (first < mid) coins += read(2 * i, left, half, first, last);
    if (last >= mid) coins += read(2 * i + 1, mid, half, first, last);
    return coins;
  }

 public:
  CoinBoxes(const vector<int>& coins) {
    while (size < (int)coins.size()) size *= 2;
    total.assign(2 * size, 0);                                             //@ build
    times.assign(2 * size, 1);                                             //@ build
    plus.assign(2 * size, 0);                                              //@ build
    for (int i = 0; i < (int)coins.size(); i++) total[size + i] = coins[i];  //@ build
    for (int i = size - 1; i > 0; i--) {                                   //@ build
      total[i] = (total[2 * i] + total[2 * i + 1]) % PRIME;                //@ build
    }
  }

  void add(int first, int last, int amount) {
    change(1, 0, size, first, last, 1, amount);
  }

  void multiply(int first, int last, int factor) {
    change(1, 0, size, first, last, factor, 0);
  }

  int sum(int first, int last) {
    return read(1, 0, size, first, last) % PRIME;                          //@ read
  }
};
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves the waiting coins as they are when it multiplies', js: tree({ note: 'this.total[i] = (this.total[i] * times + plus * boxes) % PRIME;\n    this.times[i] = (this.times[i] * times) % PRIME;\n    this.plus[i] = (this.plus[i] + plus) % PRIME;' }) },
    { name: 'Carries a note out the wrong way round', js: tree({ note: 'this.total[i] = ((this.total[i] + plus * boxes) * times) % PRIME;\n    this.times[i] = (this.times[i] * times) % PRIME;\n    this.plus[i] = (this.plus[i] + plus) % PRIME;' }) },
    { name: 'Adds the amount once for a whole part', js: tree({ note: 'this.total[i] = (this.total[i] * times + plus) % PRIME;\n    this.times[i] = (this.times[i] * times) % PRIME;\n    this.plus[i] = (this.plus[i] * times + plus) % PRIME;' }) },
    { name: 'Goes below a note that waits', js: tree({ first: '', join: '((this.total[2 * i] + this.total[2 * i + 1]) * this.times[i] + this.plus[i] * boxes) % PRIME' }) },
    { name: 'Hands a note down and keeps it', js: tree({ clear: '' }) },
    { name: 'Takes a factor of 0 for no note', js: tree({ waits: 'this.times[i] > 1 || this.plus[i] !== 0' }) },
    {
      name: 'Takes the remainder only when asked',
      js: `
class CoinBoxes {
  constructor(coins) { this.coins = [...coins]; }
  add(first, last, amount) { for (let i = first; i <= last; i++) this.coins[i] += amount; }
  multiply(first, last, factor) { for (let i = first; i <= last; i++) this.coins[i] *= factor; }
  sum(first, last) { let total = 0; for (let i = first; i <= last; i++) total += this.coins[i]; return total % 1000003; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying the boxes, but not the note', text: 'The coins in the note have been promised to the boxes below. If the boxes are multiplied later, the promised coins are multiplied as well: b becomes b · c.', wrong: 'Leaves the waiting coins as they are when it multiplies', shows: { coins: [1, 1], calls: [['add', 0, 1, 2], ['multiply', 0, 1, 5], ['sum', 0, 0]] } },
    { title: 'Two notes side by side without an order', text: 'With one note for adding and one for multiplying you must say once for all which comes first, and keep to it. “Times a, then plus b” is the easier choice. For the other one a later +d would have to be divided by a.', wrong: 'Carries a note out the wrong way round', shows: { coins: [1, 2], calls: [['multiply', 0, 1, 2], ['add', 0, 1, 3], ['sum', 1, 1]] } },
    { title: 'Changing something below a waiting note', text: 'The new order would be carried out before the older one. Hand down every note on the way, for changes as well as for questions.', wrong: 'Goes below a note that waits', shows: { coins: [1, 1], calls: [['add', 0, 1, 1], ['multiply', 0, 0, 3], ['sum', 0, 0]] } },
    { title: 'Asking whether the factor is 0', text: 'Here 0 is a real order, it empties the boxes. “Nothing to do” is ×1 +0.', wrong: 'Takes a factor of 0 for no note', shows: { coins: [5, 5], calls: [['multiply', 0, 1, 0], ['sum', 0, 0]] } },
    { title: 'Not clearing a note that was handed down', text: 'Both halves have it now. If it also stays above, the next call hands it down a second time.', wrong: 'Hands a note down and keeps it', shows: { coins: [0, 0], calls: [['add', 0, 1, 1], ['sum', 0, 0], ['sum', 0, 0]] } },
    { title: 'Products in 32 bits', text: 'Two remainders below 1,000,003 give up to 1,000,004,000,004. In Java and C++ one of the factors has to be a 64 bit number before they are multiplied.' },
  ],
  questions: [
    { q: 'Can one box also be set to a value?', a: 'Yes, a whole stretch even. “Set to v” is ×0 +v. The factor 0 wipes out everything older, in the sum as well as in the note.' },
    { q: 'Why does the order of two notes not matter when one only adds?', a: 'Adding 3 and then 5 is the same as adding 5 and then 3. So there notes may even stay where they are and be collected on the way down. As soon as there is a factor, they have to be handed on in time.' },
    { q: 'Does it have to be a prime number?', a: 'Not here. The code only adds and multiplies, and that works with any remainder. A prime is needed when somebody wants to divide, for example to take a multiplication back.' },
    { q: 'Could blocks of equal size do the same?', a: 'Yes, with the same note for each block. A call then concerns up to √n blocks as a whole and two in parts, which can be 1,300 steps for 200,000 boxes. The tree visits fewer than 80 parts.' },
    { q: 'How do I find a mistake in such a tree?', a: 'Run it against the plain list on small rows with small numbers, a few thousand times, and print the first difference. Three calls on two boxes are enough to show nearly every slip with notes.' },
  ],
  related: ['add-to-a-range-ask-for-a-range', 'fill-a-range-with-one-value', 'product-of-a-range-with-a-remainder', 'flip-lamps-and-count-them'],
}
