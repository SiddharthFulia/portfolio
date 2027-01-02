const TRILLION = 1000000000000
const ROUND = 10000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const listed = (xs) => (xs.length > 7 ? `${xs.slice(0, 6).join(', ')} and ${xs.length - 6} more` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
const productOf = (sizes) => sizes.reduce((all, p) => all * p, 1)
const WIDE = 12 // lamps of a board that are drawn
const SHOWN = 42 // numbers that are drawn one by one

// What all ways do alike, for the drawings: the boards with the number of members behind each lamp
const empty = (sizes) => sizes.map((p) => Array(p).fill(0))
const lit = (sizes, boards, x) => sizes.every((p, i) => boards[i][x % p] > 0)
const lampsOf = (sizes, x) => sizes.flatMap((p, i) => (x % p < WIDE ? [[i, x % p]] : []))
const drawn = (sizes, boards, tone = {}) => ({ rows: boards.map((b) => b.slice(0, WIDE)), top: range(0, Math.min(WIDE, Math.max(...sizes))), left: sizes, tone: { kept: boards.flatMap((b, i) => b.slice(0, WIDE).flatMap((n, r) => (n ? [[i, r]] : []))), ...tone } })
/** The step for `put`, `take` and `maybe`. It changes the boards and gives back the answer. */
function lamps(sizes, boards, verb, x) {
  const list = `${listed(sizes.map((p) => x % p))}`, was = lit(sizes, boards, x)
  if (verb !== 'maybe') sizes.forEach((p, i) => { boards[i][x % p] += verb === 'put' ? 1 : -1 })
  const off = sizes.filter((p, i) => !boards[i][x % p]), tone = verb === 'maybe' ? { [was ? 'good' : 'pair']: lampsOf(sizes, x), bad: sizes.flatMap((p, i) => (boards[i][x % p] || x % p >= WIDE ? [] : [[i, x % p]])) } : { now: lampsOf(sizes, x) }
  const say = {
    put: `\`put(${x})\`: ${sizes.length === 1 ? 'the remainder is' : 'the remainders are'} ${list}. One more number needs ${sizes.length === 1 ? 'this lamp' : 'these lamps'}.`,
    take: `\`take(${x})\`: one number less for ${sizes.length === 1 ? 'lamp' : 'the lamps'} ${list}. ${off.length === sizes.length ? 'Nobody else needs them, so they go out.' : off.length ? `Only on board ${listed(off)} the lamp goes out, ${sizes.length - off.length === 1 ? 'the other one is' : 'the others are'} still needed.` : 'All of them are still needed by others.'}`,
    maybe: `\`maybe(${x})\`: lamps ${list}. ${was ? 'All are lit, so the answer is yes.' : `On board ${listed(off)} it is dark, so ${x} is surely not in the set.`}`,
  }[verb]
  return { at: { put: 'light', take: 'out', maybe: 'ask' }[verb], say, boards: drawn(sizes, boards, tone), answer: verb === 'maybe' ? was : null }
}

// The plain way in short, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class LampSet {
  constructor(sizes) { this.sizes = sizes; this.boards = sizes.map((p) => new Array(p).fill(0)); }
  put(x) { this.sizes.forEach((p, i) => { this.boards[i][x % p]++; }); }
  take(x) { this.sizes.forEach((p, i) => { this.boards[i][x % p]--; }); }
  maybe(x) { return this.sizes.every((p, i) => this.boards[i][x % p] > 0); }
  passed(limit) {
    const product = this.sizes.reduce((all, p) => all * p, 1), rest = limit % product;
    const all = this.boards.reduce((n, b) => n * b.filter((c) => c > 0).length, 1);
    let count = Math.floor(limit / product) * all;
    for (let x = 0; x < rest; x++) if (this.maybe(x)) count++;
    return count;
  }
}
`)
/** Calls that keep about `held` numbers in the set, and ask now and then. */
function busy(r, n, held, most, ask) {
  const calls = [], inside = [], every = Math.max(1, Math.floor(n / 10))
  for (let i = 0; i < n; i++) {
    if (i % every === every - 1 && i / every < 10) calls.push(['passed', ask(i)])
    else if (inside.length && r.chance(0.3)) calls.push(['maybe', r.int(0, most)])
    else if (inside.length >= held) calls.push(['take', inside.splice(r.int(0, inside.length - 1), 1)[0]])
    else { const x = r.int(0, most); inside.push(x); calls.push(['put', x]) }
  }
  return calls
}

export default {
  rank: 31022,
  title: 'Set that may be wrong',
  known: ['Counting Bloom filter', 'Meet in the middle'],
  also: ['bloom filter', 'false positives', 'chinese remainder theorem', 'count numbers with allowed remainders'],
  level: 'very hard',
  sections: ['hashing', 'number-theory'],
  parts: { design: 'large-and-lasting', hashing: 'random-fingerprints', 'number-theory': 'gcd-and-inverse' },
  tags: ['design', 'meet in the middle', 'remainders', 'binary search'],
  topics: ['hash-tables', 'searching'],
  about: 'A set that remembers only lit lamps never misses a member, but lets strangers in. Count how many of a trillion numbers would pass.',

  task: [
    'A set with little memory has a few boards of lamps. There is one board for each entry p of `sizes`, with p lamps numbered from 0. The sizes are different primes. On each board a number x has one lamp: the remainder of x divided by p.',
    'Build the class `LampSet(sizes)`. `put(x)` puts x in and lights its lamps. `take(x)` takes x out. A lamp stays lit as long as a number in the set needs it. A number that is put in twice has to be taken out twice, and only numbers that are in are taken out.',
    '`maybe(x)` tells whether all lamps of x are lit. It never misses a number that is in the set, but some strangers pass too. `passed(limit)` returns how many of the numbers from 0 to `limit` - 1 would pass right now.',
  ],
  call: {
    kind: 'class',
    name: 'LampSet',
    takes: {
      sizes: { type: 'int[]', label: 'Lamps on each board', min: 2, max: 47, least: 1, upTo: 10, most: 3 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: TRILLION, least: 1, upTo: 100000, most: 8 },
    },
    does: { put: { takes: { x: 'long' } }, take: { takes: { x: 'long' } }, maybe: { takes: { x: 'long' }, gives: 'bool' }, passed: { takes: { limit: 'long' }, gives: 'long' } },
    valid({ sizes, calls }) {
      if (new Set(sizes).size < sizes.length || sizes.some((p) => !PRIMES.includes(p))) return 'The sizes are different primes.'
      if (productOf(sizes) > ROUND) return 'All sizes multiplied make at most 10,000,000,000.'
      const inside = new Map()
      let counts = 0
      for (const [verb, x] of calls) {
        if (verb === 'put') inside.set(x, (inside.get(x) ?? 0) + 1)
        if (verb === 'take') { if (!inside.get(x)) return 'Only numbers that are in the set are taken out.'; inside.set(x, inside.get(x) - 1) }
        if (verb === 'passed' && ++counts > 10) return '`passed` is called at most 10 times.'
      }
    },
  },
  examples: [
    { in: { sizes: [3, 5], calls: [['put', 4], ['put', 8], ['maybe', 13], ['passed', 14], ['put', 7], ['take', 4], ['maybe', 7], ['passed', 40]] }, out: [null, null, true, 3, null, null, true, 11], why: '4 lights the lamps 1 and 4, 8 lights 2 and 3. So 13 passes with 1 and 3, although it was never put in. Below 14 the numbers 4, 8 and 13 pass. When 4 leaves, lamp 1 stays lit, because 7 needs it. At the end 2, 7, 8 and 13 pass, and again every 15 numbers.' },
    { in: { sizes: [2, 5, 3], calls: [['put', 9], ['put', 16], ['passed', 30], ['maybe', 21], ['take', 9], ['passed', 1000]] }, out: [null, null, 8, true, null, 33], why: 'With two lamps lit on each of the three boards, 8 of the first 30 numbers pass. Then only 16 is left. What passes now is 16, 46, 76 and so on, up to 976.' },
  ],
  limits: [
    { is: '1 to 10 sizes, primes from 2 to 47', so: 'The boards are tiny. All of `put`, `take` and `maybe` need only one look at each board.' },
    { is: 'All sizes multiplied make at most 10,000,000,000', so: 'After that many numbers everything repeats. Even one such round is too long to go through.', met: ({ sizes }) => productOf(sizes) > ROUND / 2 },
    { is: 'Numbers and `limit` up to 1,000,000,000,000', so: 'They do not fit into 32 bits, and neither does the answer.' },
    { is: 'Up to 100,000 calls, at most 10 of them `passed`', so: 'A `passed` may take some work, but not a billion steps.' },
  ],
  hints: [
    'What does a lamp have to know so that it can go out at the right moment? And after how many numbers does the whole pattern of yes and no begin again?',
    'Choose one lit lamp on each board. Exactly one number in each round has these lamps. Can you build it as a sum, with one part for each board that depends only on the lamp chosen there?',
    'Split the boards into two groups and write down all sums of each group. Those are two lists of some ten thousand entries instead of billions. Now count the pairs whose sum is below the limit. What happens to sums that run over the end of the round?',
  ],
  asks: {
    views: { boards: { type: 'grid', look: 'table', label: 'boards with 3 and 5 lamps' }, numbers: { type: 'grid', look: 'table', label: 'which numbers pass' } },
    *steps() {
      const sizes = [3, 5], table = (from, to, tone = {}) => ({ rows: range(0, Math.ceil((to - from) / 8)).map((i) => range(from + 8 * i, Math.min(to, from + 8 * i + 8))), tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((x) => [(x - from) >> 3, (x - from) % 8])])) })
      const row = (b, upTo = 15) => table(0, upTo, { good: range(0, upTo).filter((x) => lit(sizes, b, x)) })
      const a = empty(sizes), b = empty(sizes), none = table(0, 15)
      lamps(sizes, a, 'put', 4)
      yield { say: '4 leaves the remainder 1 when divided by 3, and 4 when divided by 5. These lamps are lit.', boards: drawn(sizes, a, { now: lampsOf(sizes, 4) }), numbers: none }
      lamps(sizes, a, 'put', 8)
      yield { say: '8 lights the lamps 2 and 3.', boards: drawn(sizes, a, { now: lampsOf(sizes, 8) }), numbers: none }
      yield { say: '13 has the lamps 1 and 3. Both are lit, so it passes, although nobody put it in.', boards: drawn(sizes, a, { bad: lampsOf(sizes, 13) }), numbers: table(0, 15, { bad: [13] }) }
      yield { say: '`passed(14)` counts all that would pass below 14: there are 4, 8 and 13. The 14 is not asked for.', boards: drawn(sizes, a), numbers: row(a, 14) }
      lamps(sizes, b, 'put', 8)
      lamps(sizes, b, 'put', 7)
      yield { say: 'After `put(7)` and `take(4)` lamp 1 is still lit, because 7 needs it. Lamp 4 is dark.', boards: drawn(sizes, b, { pair: lampsOf(sizes, 7), bad: [[1, 4]] }), numbers: none }
      yield { say: 'Now 2, 7, 8 and 13 pass. 15 numbers later everything repeats.', boards: drawn(sizes, b), numbers: row(b) }
      yield { say: '`passed(40)`: two rounds of 15 with 4 each, and in the last ten 32, 37 and 38. That makes 11.', boards: drawn(sizes, b), numbers: table(30, 40, { good: [32, 37, 38] }) }
    },
  },
  hidden: [
    { name: 'Nothing was ever put in', in: { sizes: [2], calls: [['passed', 9]] }, breaks: 'Counting without looking at the lamps. All of them are dark, so nothing passes.' },
    { name: 'Two numbers need the same lamp', in: { sizes: [3, 7], calls: [['put', 5], ['put', 26], ['take', 5], ['maybe', 26], ['passed', 21]] }, breaks: 'Turning a lamp off when one of two owners leaves. 5 and 26 have the same lamps on both boards.', catches: ['Turns the lamps off when a number leaves'] },
    { name: 'Put in twice, taken out once', in: { sizes: [5, 7], calls: [['put', 12], ['put', 12], ['take', 12], ['maybe', 12], ['passed', 35], ['take', 12], ['maybe', 12]] }, breaks: 'Lamps that only know on and off. After the first `take` the number 12 is still in once.', catches: ['Turns the lamps off when a number leaves'] },
    { name: 'One board says yes, the other no', in: { sizes: [3, 7], calls: [['put', 5], ['maybe', 8], ['maybe', 12], ['maybe', 47], ['passed', 13]] }, breaks: 'Being content with one lit lamp. 8 has the same lamp as 5 on the first board, 12 on the second, and both are strangers.', catches: ['Is content with one lit lamp'] },
    { name: 'The limit itself would pass', in: { sizes: [5, 11], calls: [['put', 23], ['passed', 23], ['passed', 24], ['passed', 0], ['passed', 78]] }, breaks: 'Counting `limit` itself. 23 passes, but `passed(23)` asks only for the numbers up to 22.', catches: ['Counts the limit itself as well'] },
    { name: 'Six numbers at a time', in: { sizes: [2, 3], calls: [['put', 1], ['passed', 6], ['passed', 20], ['take', 1], ['passed', 20], ['put', TRILLION], ['maybe', 4]] }, breaks: 'Stopping after one round. Every round of 6 numbers has one that passes, and below 20 there are three rounds and a bit.', catches: ['Counts only one round'] },
    { name: 'Not evenly spread', in: { sizes: [7, 11], calls: [['put', 70], ['put', 75], ['put', 76], ['passed', 60], ['passed', 77], ['passed', 137]] }, breaks: 'Taking the share of the lit lamps times the limit. In a part of a round there can be more or less than that.', catches: ['Takes the share instead of counting'] },
    { name: 'Strangers that pass', in: { sizes: [5, 7, 3], calls: [['put', 3], ['put', 31], ['put', 104], ['passed', 50], ['passed', 105]] }, breaks: 'Counting the members of the set. Three numbers are in, but with the lamps of all three mixed more of them pass.', catches: ['Counts only the numbers that were put in'] },
    { name: 'Over the end of the round', in: { sizes: [5, 7], calls: [['put', 34], ['put', 33], ['put', 18], ['passed', 10], ['passed', 30], ['passed', 34]] }, breaks: 'Adding two parts and forgetting to begin anew at 35. Many small numbers come from sums that are larger than that.', catches: ['Does not see sums beyond the round'] },
    { name: 'One board with all lamps lit', in: { sizes: [2, 13], calls: [['put', 4], ['put', 17], ['passed', 26], ['passed', 18], ['take', 17], ['passed', 27]] }, breaks: 'Looking at the first board only. Both of its lamps are lit, so it lets everything through.', catches: ['Is content with one lit lamp'] },
    { name: 'A trillion, six at a time', size: 9, make: (r, n) => ({ sizes: [2, 3], calls: range(0, n).map((i) => [['put', 1], ['passed', TRILLION], ['take', 1], ['passed', TRILLION - 1], ['put', TRILLION - 1], ['maybe', 4], ['passed', TRILLION - 1], ['passed', TRILLION], ['passed', 1]][i]) }), breaks: 'Going through a trillion numbers, or keeping the answer in 32 bits. There are 166,666,666,666 rounds and a bit.', catches: ['every-number'] },
    { name: 'Ten boards', size: 40, make: (r, n) => ({ sizes: PRIMES.slice(0, 10), calls: busy(r, n, 2, TRILLION, () => TRILLION - r.int(0, 9)) }), breaks: 'Going through one whole round. With ten boards it has 6,469,693,230 numbers.', catches: ['every-number'] },
    { name: 'All lamps are lit', size: 100000, make: (r, n) => ({ sizes: PRIMES.slice(-6), calls: [...range(0, Math.min(47, n - 2)).map((x) => ['put', x]), ...range(Math.min(47, n - 2), n).map((i) => (i >= n - 9 ? ['passed', i % 2 ? TRILLION - r.int(0, 999) : ROUND / 4 + r.int(0, 999)] : ['maybe', r.int(0, TRILLION)]))] }), want: ({ calls }) => calls.map(([verb, x]) => (verb === 'put' ? null : verb === 'maybe' ? true : x)), breaks: 'Counting the numbers one by one, in whatever order. All 2,756,205,443 numbers of a round pass here.', catches: ['every-number', 'board-by-board'] },
    { name: 'Largest size, half of the lamps lit', size: 100000, make: 'worst', breaks: 'Finding every number that passes. There are some 50 million in each round, and `passed` is called ten times.', catches: ['every-number', 'board-by-board'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Asking `maybe` for every number below the limit. The limits are around 500 billion.', catches: ['every-number'], near: ['board-by-board: python'] },
  ],
  random(r, n = r.int(2, 8)) {
    if (n <= 8) {
      const sizes = r.pick([[3, 5], [5, 2], [2, 3, 5], [7, 3], [5, 3, 2], [7], [2, 7, 3]]), round = productOf(sizes)
      const calls = busy(r, n, 3, 2 * round, () => r.int(1, r.chance(0.3) ? 5 * round : round))
      return { sizes, calls: r.chance(0.7) ? [...calls.slice(0, -1), ['passed', r.int(1, round + 9)]] : calls }
    }
    const sizes = []
    for (const p of PRIMES.map((p) => [r.int(0, 999), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p)) if (sizes.length < 10 && productOf(sizes) * p <= ROUND) sizes.push(p)
    return { sizes, calls: busy(r, n, 6, TRILLION, () => r.int(1, TRILLION)) }
  },
  worst(n) {
    const sizes = PRIMES.slice(-6), calls = [], held = Math.min(28, n >> 1), every = Math.max(1, Math.floor((n - held) / 10)), x = (i) => (i * 618033988749 + 12345) % TRILLION
    let out = false
    for (let i = 0; i < held; i++) calls.push(['put', x(i)])
    for (let i = held, k = 0; i < n; i++) {
      if ((i - held) % every === every - 1 && (i - held) / every < 10) calls.push(['passed', TRILLION - 7 * i])
      else if (i % 3) calls.push(['maybe', x(k + 1) + 2756205443 < TRILLION ? x(k + 1) + 2756205443 : x(k + 1)])
      else if (out) { calls.push(['put', x(held + k)]); k++; out = false }
      else { calls.push(['take', x(k)]); out = true }
    }
    return { sizes, calls }
  },

  approaches: [
    {
      id: 'every-number',
      name: 'Ask for every number',
      time: 'O(limit · k)', space: 'O(sum of the sizes)', growth: false,
      cost: 'For k boards. `put`, `take` and `maybe` need k looks each. But `passed` asks `maybe` for every number below the limit, and with a limit of a trillion that takes hours.',
      idea: [
        'Keep a count for every lamp: how many numbers of the set need it. `put` adds one on each board, `take` takes one off. A lamp is lit as long as its count is above 0.',
        '`passed(limit)` does what it says: go through all numbers below the limit and count those that `maybe` lets through.',
      ],
      right: 'The count of a lamp is exactly the number of members with this remainder. So the lamp is lit when it has to be, also after a member has left. `passed` leaves no number out and asks each one only once.',
      use: 'For the boards themselves this is all there is, and this part stays the same in the other ways. The counting is good for small limits and for tests.',
      views: { boards: { type: 'grid', look: 'table', label: 'how many numbers need each lamp' }, numbers: { type: 'grid', look: 'table', label: 'numbers below the limit' } },
      *steps({ sizes, calls }) {
        const boards = empty(sizes), out = [], none = { rows: [] }
        yield { at: 'begin', say: `${many(sizes.length, 'board')}, one for each size. All lamps are dark, each count is 0.`, vars: {}, boards: drawn(sizes, boards), numbers: none }
        for (const [verb, x] of calls) {
          if (verb !== 'passed') { const { answer, ...step } = lamps(sizes, boards, verb, x); out.push(answer); yield { ...step, vars: {}, numbers: none }; continue }
          const round = productOf(sizes), last = range(0, x % round).filter((y) => lit(sizes, boards, y)), all = boards.reduce((n, b) => n * b.filter(Boolean).length, 1)
          const count = Math.floor(x / round) * all + last.length, shown = range(0, Math.min(x, SHOWN)), good = shown.filter((y) => lit(sizes, boards, y))
          out.push(count)
          yield { at: ['all', ...(count ? ['count'] : [])], say: `\`passed(${x})\`: ask for ${x === 0 ? 'no number at all' : x === 1 ? 'the number 0' : `all numbers from 0 to ${x - 1}`}. ${count === 0 ? 'None passes.' : x <= SHOWN ? `${listed(good)} ${good.length === 1 ? 'passes' : 'pass'}, so the answer is ${count}.` : `${count} of them pass.`}`, vars: {}, boards: drawn(sizes, boards), numbers: { rows: range(0, Math.ceil(shown.length / 10)).map((i) => shown.slice(10 * i, 10 * i + 10)), tone: { good: good.map((y) => [Math.floor(y / 10), y % 10]) } } }
        }
        return out
      },
      code: {
        python: `
class LampSet:
    def __init__(self, sizes):
        self.sizes = sizes
        self.boards = [[0] * p for p in sizes]   #@ begin

    def put(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] += 1                    #@ light

    def take(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] -= 1                    #@ out

    def maybe(self, x):
        return all(board[x % p] > 0 for p, board in zip(self.sizes, self.boards))   #@ ask

    def passed(self, limit):
        count = 0
        for x in range(limit):                   #@ all
            if self.maybe(x):                    #@ all
                count += 1                       #@ count
        return count
`,
        js: `
class LampSet {
  constructor(sizes) {
    this.sizes = sizes;
    this.boards = sizes.map((p) => new Array(p).fill(0));   //@ begin
  }
  put(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]++; });   //@ light
  }
  take(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]--; });   //@ out
  }
  maybe(x) {
    return this.sizes.every((p, i) => this.boards[i][x % p] > 0);   //@ ask
  }
  passed(limit) {
    let count = 0;
    for (let x = 0; x < limit; x++) {            //@ all
      if (this.maybe(x)) count++;                //@ count
    }
    return count;
  }
}
`,
        java: `
class LampSet {
  private final int[] sizes;
  private final int[][] boards;

  LampSet(int[] sizes) {
    this.sizes = sizes;
    boards = new int[sizes.length][];
    for (int i = 0; i < sizes.length; i++) boards[i] = new int[sizes[i]];   //@ begin
  }

  void put(long x) {
    for (int i = 0; i < sizes.length; i++) boards[i][(int) (x % sizes[i])]++;   //@ light
  }

  void take(long x) {
    for (int i = 0; i < sizes.length; i++) boards[i][(int) (x % sizes[i])]--;   //@ out
  }

  boolean maybe(long x) {
    for (int i = 0; i < sizes.length; i++) {
      if (boards[i][(int) (x % sizes[i])] == 0) return false;   //@ ask
    }
    return true;
  }

  long passed(long limit) {
    long count = 0;
    for (long x = 0; x < limit; x++) {           //@ all
      if (maybe(x)) count++;                     //@ count
    }
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LampSet {
  vector<int> sizes;
  vector<vector<int>> boards;

 public:
  LampSet(vector<int> sizes) : sizes(sizes) {
    for (int p : sizes) boards.push_back(vector<int>(p, 0));   //@ begin
  }

  void put(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]++;   //@ light
  }

  void take(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]--;   //@ out
  }

  bool maybe(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) {
      if (boards[i][x % sizes[i]] == 0) return false;   //@ ask
    }
    return true;
  }

  long long passed(long long limit) {
    long long count = 0;
    for (long long x = 0; x < limit; x++) {      //@ all
      if (maybe(x)) count++;                     //@ count
    }
    return count;
  }
};
`,
      },
    },
    {
      id: 'board-by-board',
      name: 'Build only numbers that fit',
      time: 'O(numbers that pass · size)', space: 'O(k)', growth: false,
      cost: 'For k boards. Only numbers that fit on all boards so far are followed. With few lit lamps that is quick. But if half of 29 to 47 lamps are lit on six boards, 50 million numbers pass in each round, and all of them are built.',
      idea: [
        'After as many numbers as all sizes multiplied make, the remainders begin again. So divide the limit by this product. In each whole round as many numbers pass as there are choices of one lit lamp on each board. Only the rest has to be counted.',
        'Build the numbers below the rest board by board. Say x fits on the boards so far. Adding the product of their sizes changes none of these remainders. So try x, x plus this product, x plus two times it and so on, one try for each lamp of the next board, and go on with those whose lamp is lit there.',
      ],
      right: 'The tries for the next board all have different remainders there, because the sizes are different primes. So every number of a round is reached in exactly one way, digit by digit as it were, and a try that is given up cannot lead to a number that passes.',
      use: 'When few lamps are lit, or when the numbers themselves are wanted and not only how many there are.',
      views: { boards: { type: 'grid', look: 'table', label: 'how many numbers need each lamp' }, tries: { type: 'grid', look: 'table', label: 'tries, one row for each board' } },
      *steps({ sizes, calls }) {
        const boards = empty(sizes), out = [], none = { rows: [] }, round = productOf(sizes)
        yield { at: 'begin', say: `All lamps are dark. After ${many(round, 'number')} the remainders begin again.`, vars: {}, boards: drawn(sizes, boards), tries: none }
        for (const [verb, limit] of calls) {
          if (verb !== 'passed') { const { answer, ...step } = lamps(sizes, boards, verb, limit); out.push(answer); yield { ...step, vars: {}, tries: none }; continue }
          const rounds = Math.floor(limit / round), rest = limit % round, whole = boards.reduce((n, b) => n * b.filter(Boolean).length, 1), rows = [], picked = []
          let looks = 0
          yield { at: 'rounds', say: `\`passed(${limit})\`: ${rounds ? `${many(rounds, 'whole round')} with ${whole} each, and ${many(rest, 'number')} more` : `less than one round of ${round}`}. ${rest ? `Build what passes below ${rest}.` : 'Nothing is left to build.'}`, vars: { rest }, boards: drawn(sizes, boards), tries: none }
          function* fits(i, x, step) {
            if (i === sizes.length) return 1
            const p = sizes[i], list = range(0, p).map((k) => x + k * step), good = list.filter((y) => y < rest && boards[i][y % p]), past = list.some((y) => y >= rest)
            rows.length = i
            rows.push(list.slice(0, WIDE))
            const tone = { good: [], bad: [], gone: [], pair: picked.map((y, j) => [j, rows[j].indexOf(y)]).filter(([, c]) => c >= 0) }
            list.slice(0, WIDE).forEach((y, c) => tone[y >= rest ? 'gone' : boards[i][y % p] ? 'good' : 'bad'].push([i, c]))
            const last = i === sizes.length - 1
            if (++looks <= 9) yield { at: [...(rest > x ? ['try'] : []), ...(past ? ['stop'] : []), ...(good.length ? ['deeper'] : []), ...(last && good.length ? ['one'] : [])], say: `${i ? `${x} fits so far. Add ${step} each time` : `Begin with 0 to ${p - 1}`}: ${good.length ? `${listed(good)} ${good.length === 1 ? 'has' : 'have'} a lit lamp on board ${p}${last ? ` and ${good.length === 1 ? 'passes' : 'pass'}` : ''}` : `no lit lamp on board ${p} below ${rest}`}.`, vars: { rest }, boards: drawn(sizes, boards, { good: good.filter((y) => y % p < WIDE).map((y) => [i, y % p]) }), tries: { rows: rows.map((row) => [...row]), left: sizes.slice(0, i + 1), tone } }
            let total = 0
            for (const y of good) { picked.length = i; picked.push(y); total += yield* fits(i + 1, y, step * p); rows.length = i + 1 }
            picked.length = i
            return total
          }
          const count = rest ? yield* fits(0, 0, 1) : 0
          out.push(rounds * whole + count)
          yield { at: 'sum', say: `${rounds ? `${rounds} · ${whole} from the whole rounds and ${count} below the rest` : 'Built in this way'}: ${rounds * whole + count} numbers pass.`, vars: { rest }, boards: drawn(sizes, boards), tries: none }
        }
        return out
      },
      code: {
        python: `
class LampSet:
    def __init__(self, sizes):
        self.sizes = sizes
        self.boards = [[0] * p for p in sizes]   #@ begin

    def put(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] += 1                    #@ light

    def take(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] -= 1                    #@ out

    def maybe(self, x):
        return all(board[x % p] > 0 for p, board in zip(self.sizes, self.boards))   #@ ask

    def passed(self, limit):
        product, whole = 1, 1
        for p, board in zip(self.sizes, self.boards):
            product *= p                         #@ rounds
            whole *= p - board.count(0)          #@ rounds
        count = self.fits(0, 0, 1, limit % product)
        return limit // product * whole + count   #@ sum

    def fits(self, i, x, step, rest):
        if i == len(self.sizes):
            return 1                             #@ one
        total = 0
        for y in range(x, x + step * self.sizes[i], step):   #@ try
            if y >= rest:
                break                            #@ stop
            if self.boards[i][y % self.sizes[i]] > 0:
                total += self.fits(i + 1, y, step * self.sizes[i], rest)   #@ deeper
        return total
`,
        js: `
class LampSet {
  constructor(sizes) {
    this.sizes = sizes;
    this.boards = sizes.map((p) => new Array(p).fill(0));   //@ begin
  }
  put(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]++; });   //@ light
  }
  take(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]--; });   //@ out
  }
  maybe(x) {
    return this.sizes.every((p, i) => this.boards[i][x % p] > 0);   //@ ask
  }
  passed(limit) {
    let product = 1, whole = 1;
    for (const board of this.boards) {
      product *= board.length;                   //@ rounds
      whole *= board.filter((n) => n > 0).length;   //@ rounds
    }
    const count = this.fits(0, 0, 1, limit % product);
    return Math.floor(limit / product) * whole + count;   //@ sum
  }
  fits(i, x, step, rest) {
    if (i === this.sizes.length) return 1;       //@ one
    const p = this.sizes[i], board = this.boards[i];
    let total = 0;
    for (let k = 0, y = x; k < p; k++, y += step) {   //@ try
      if (y >= rest) break;                      //@ stop
      if (board[y % p] > 0) total += this.fits(i + 1, y, step * p, rest);   //@ deeper
    }
    return total;
  }
}
`,
        java: `
class LampSet {
  private final int[] sizes;
  private final int[][] boards;

  LampSet(int[] sizes) {
    this.sizes = sizes;
    boards = new int[sizes.length][];
    for (int i = 0; i < sizes.length; i++) boards[i] = new int[sizes[i]];   //@ begin
  }

  void put(long x) {
    for (int i = 0; i < sizes.length; i++) boards[i][(int) (x % sizes[i])]++;   //@ light
  }

  void take(long x) {
    for (int i = 0; i < sizes.length; i++) boards[i][(int) (x % sizes[i])]--;   //@ out
  }

  boolean maybe(long x) {
    for (int i = 0; i < sizes.length; i++) {
      if (boards[i][(int) (x % sizes[i])] == 0) return false;   //@ ask
    }
    return true;
  }

  long passed(long limit) {
    long product = 1, whole = 1;
    for (int[] board : boards) {
      int lit = 0;
      for (int n : board) if (n > 0) lit++;      //@ rounds
      product *= board.length;                   //@ rounds
      whole *= lit;                              //@ rounds
    }
    return limit / product * whole + fits(0, 0, 1, limit % product);   //@ sum
  }

  private long fits(int i, long x, long step, long rest) {
    if (i == sizes.length) return 1;             //@ one
    long total = 0, y = x;
    for (int k = 0; k < sizes[i]; k++, y += step) {   //@ try
      if (y >= rest) break;                      //@ stop
      if (boards[i][(int) (y % sizes[i])] > 0) {
        total += fits(i + 1, y, step * sizes[i], rest);   //@ deeper
      }
    }
    return total;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LampSet {
  vector<int> sizes;
  vector<vector<int>> boards;

  long long fits(size_t i, long long x, long long step, long long rest) {
    if (i == sizes.size()) return 1;             //@ one
    long long total = 0, y = x;
    for (int k = 0; k < sizes[i]; k++, y += step) {   //@ try
      if (y >= rest) break;                      //@ stop
      if (boards[i][y % sizes[i]] > 0) total += fits(i + 1, y, step * sizes[i], rest);   //@ deeper
    }
    return total;
  }

 public:
  LampSet(vector<int> sizes) : sizes(sizes) {
    for (int p : sizes) boards.push_back(vector<int>(p, 0));   //@ begin
  }

  void put(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]++;   //@ light
  }

  void take(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]--;   //@ out
  }

  bool maybe(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) {
      if (boards[i][x % sizes[i]] == 0) return false;   //@ ask
    }
    return true;
  }

  long long passed(long long limit) {
    long long product = 1, whole = 1;
    for (const auto& board : boards) {
      int lit = 0;
      for (int n : board) lit += n > 0;          //@ rounds
      product *= board.size();                   //@ rounds
      whole *= lit;                              //@ rounds
    }
    return limit / product * whole + fits(0, 0, 1, limit % product);   //@ sum
  }
};
`,
      },
    },
    {
      id: 'two-halves',
      name: 'Two halves that add up',
      time: 'O(h · log h)', space: 'O(h)', growth: false,
      cost: 'For `passed`, with h sums in the longer half. With everything lit on six boards of 29 to 47 lamps, a round has 2.7 billion numbers that pass, but each half has less than 60,000 sums. Ten calls sort and search ten such lists.',
      idea: [
        'Find a `step` for each board: a number that leaves the remainder 1 there and 0 on all other boards. It is a multiple of all the other sizes, so at most p tries find it. Lamp r of this board then stands for the part r · step.',
        'Take one part from each board and add them up. Divided by the product of all sizes, the sum leaves just the number that has these lamps.',
        'Share the boards between two groups and write down all sums of each group. One list is sorted.',
        'For each sum a of the other list, count the b with a + b below the rest. But a + b can also be larger than the product, then it stands for a + b minus the product. So also count the b with a + b from the product up to the product plus the rest. Binary search finds both.',
      ],
      right: 'Each choice of lit lamps belongs to one number of a round and to one pair (a, b), so pairs can be counted in place of numbers. Both a and b are smaller than the product, so a + b runs over the end at most once. The two windows therefore hold all pairs that give a number below the rest, and no others.',
      use: 'When there are far too many combinations to look at, but each one falls into two halves that have nothing to do with each other.',
      views: { boards: { type: 'grid', look: 'table', label: 'how many numbers need each lamp' }, left: { type: 'row', label: 'sums of the first group', index: false }, right: { type: 'row', label: 'sums of the second group, sorted', index: false } },
      *steps({ sizes: given, calls }) {
        const sizes = [...given].sort((a, b) => b - a), boards = empty(sizes), out = [], round = productOf(sizes), none = { left: { cells: [] }, right: { cells: [] } }
        const step = sizes.map((p) => range(1, p).map((k) => (k * round) / p).find((s) => s % p === 1))
        yield { at: ['begin', 'step'], say: `Steps: ${sizes.slice(0, 4).map((p, i) => `${step[i]} for board ${p}`).join(', ')}. Each leaves 1 on its own board${sizes.length > 1 ? ' and 0 on the others' : ''}.`, vars: { round }, boards: drawn(sizes, boards), ...none }
        for (const [verb, limit] of calls) {
          if (verb !== 'passed') { const { answer, ...one } = lamps(sizes, boards, verb, limit); out.push(answer); yield { ...one, vars: { round }, ...none }; continue }
          const rounds = Math.floor(limit / round), rest = limit % round, sides = [[0], [0]], names = [[], []], cut = (list) => list.slice(0, 14)
          let whole = 1
          sizes.forEach((p, i) => {
            const parts = range(0, p).filter((r) => boards[i][r]).map((r) => r * step[i]), side = sides[0].length <= sides[1].length ? 0 : 1
            whole *= parts.length
            names[side].push(p)
            sides[side] = sides[side].flatMap((a) => parts.map((b) => (a + b) % round))
          })
          const [left, right] = sides
          right.sort((a, b) => a - b)
          const vars = { round, rest }
          yield { at: ['rounds', ...(whole ? ['parts', 'join'] : [])], say: `\`passed(${limit})\`: ${rounds ? `${many(rounds, 'whole round')} with ${whole} each, rest ${rest}` : `no whole round, rest ${rest}`}. ${whole ? `The sums of board ${names[0].join(' and ')} go to the first list${names[1].length ? `, those of ${names[1].join(' and ')} to the second` : ''}.` : 'On some board nothing is lit.'}`, vars, boards: drawn(sizes, boards), left: { cells: cut(left) }, right: { cells: cut(right) } }
          let count = rounds * whole
          for (const [i, a] of left.entries()) {
            const low = right.filter((b) => a + b < rest), high = right.filter((b) => a + b >= round && a + b < round + rest)
            count += low.length + high.length
            if (i >= 6) continue
            const places = (list) => list.map((b) => right.indexOf(b)).filter((j) => j < 14)
            yield { at: 'count', say: `a = ${a}: ${low.length ? `with ${listed(low)} the sum is below ${rest}` : `no sum is below ${rest}`}${high.length ? `, and with ${listed(high)} it is ${round} to ${round + rest - 1}, which stands for ${listed(high.map((b) => a + b - round))}` : ''}.`.replace(/^(.{166}).+$/, '$1 …'), vars: { ...vars, count }, boards: drawn(sizes, boards), left: { cells: cut(left), tone: { now: [i] } }, right: { cells: cut(right), tone: { good: places(low), pair: places(high) } } }
          }
          out.push(count)
          yield { at: 'end', say: `Together ${count === 1 ? '1 number passes' : `${count} numbers pass`}.`, vars: { ...vars, count }, boards: drawn(sizes, boards), left: { cells: cut(left) }, right: { cells: cut(right) } }
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

class LampSet:
    def __init__(self, sizes):
        self.sizes = sorted(sizes, reverse=True)   #@ begin
        self.boards = [[0] * p for p in self.sizes]   #@ begin
        self.round = 1
        for p in sizes:
            self.round *= p                      #@ begin
        self.steps = []
        for p in self.sizes:
            others = step = self.round // p      #@ step
            while step % p != 1:
                step += others
            self.steps.append(step)              #@ step

    def put(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] += 1                    #@ light

    def take(self, x):
        for p, board in zip(self.sizes, self.boards):
            board[x % p] -= 1                    #@ out

    def maybe(self, x):
        return all(board[x % p] > 0 for p, board in zip(self.sizes, self.boards))   #@ ask

    def passed(self, limit):
        rest, whole = limit % self.round, 1      #@ rounds
        left, right = [0], [0]
        for p, board, step in zip(self.sizes, self.boards, self.steps):
            parts = [r * step for r in range(p) if board[r] > 0]   #@ parts
            whole *= len(parts)                  #@ parts
            if len(left) <= len(right):
                left = [(a + b) % self.round for a in left for b in parts]   #@ join
            else:
                right = [(a + b) % self.round for a in right for b in parts]
        right.sort()
        count = limit // self.round * whole      #@ rounds
        for a in left:
            count += bisect_left(right, rest - a)   #@ count
            count += bisect_left(right, self.round + rest - a)   #@ count
            count -= bisect_left(right, self.round - a)   #@ count
        return count                             #@ end
`,
        js: `
class LampSet {
  constructor(sizes) {
    this.sizes = [...sizes].sort((a, b) => b - a);   //@ begin
    this.boards = this.sizes.map((p) => new Array(p).fill(0));   //@ begin
    this.round = sizes.reduce((all, p) => all * p, 1);   //@ begin
    this.steps = this.sizes.map((p) => {
      const others = this.round / p;             //@ step
      let step = others;
      while (step % p !== 1) step += others;     //@ step
      return step;
    });
  }
  put(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]++; });   //@ light
  }
  take(x) {
    this.sizes.forEach((p, i) => { this.boards[i][x % p]--; });   //@ out
  }
  maybe(x) {
    return this.sizes.every((p, i) => this.boards[i][x % p] > 0);   //@ ask
  }
  passed(limit) {
    const round = this.round, rest = limit % round;   //@ rounds
    let left = [0], right = [0], whole = 1;
    this.boards.forEach((board, i) => {
      const parts = [];
      board.forEach((n, r) => { if (n > 0) parts.push(r * this.steps[i]); });   //@ parts
      whole *= parts.length;                     //@ parts
      const toLeft = left.length <= right.length, sums = [];
      for (const a of toLeft ? left : right) {
        for (const b of parts) sums.push((a + b) % round);   //@ join
      }
      if (toLeft) left = sums;                   //@ join
      else right = sums;
    });
    const sorted = Float64Array.from(right).sort();
    let count = Math.floor(limit / round) * whole;   //@ rounds
    for (const a of left) {
      count += this.below(sorted, rest - a);     //@ count
      count += this.below(sorted, round + rest - a) - this.below(sorted, round - a);   //@ count
    }
    return count;                                //@ end
  }
  below(list, x) {
    let from = 0, to = list.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (list[middle] < x) from = middle + 1;
      else to = middle;
    }
    return from;
  }
}
`,
        java: `
import java.util.*;

class LampSet {
  private final int k;
  private final int[] sizes;
  private final int[][] boards;
  private final long[] steps;
  private long round = 1;

  LampSet(int[] given) {
    k = given.length;
    sizes = new int[k];
    int[] up = given.clone();
    Arrays.sort(up);
    for (int i = 0; i < k; i++) sizes[i] = up[k - 1 - i];   //@ begin
    boards = new int[k][];
    for (int i = 0; i < k; i++) boards[i] = new int[sizes[i]];   //@ begin
    for (int p : sizes) round *= p;              //@ begin
    steps = new long[k];
    for (int i = 0; i < k; i++) {
      steps[i] = round / sizes[i];               //@ step
      while (steps[i] % sizes[i] != 1) steps[i] += round / sizes[i];   //@ step
    }
  }

  void put(long x) {
    for (int i = 0; i < k; i++) boards[i][(int) (x % sizes[i])]++;   //@ light
  }

  void take(long x) {
    for (int i = 0; i < k; i++) boards[i][(int) (x % sizes[i])]--;   //@ out
  }

  boolean maybe(long x) {
    for (int i = 0; i < k; i++) if (boards[i][(int) (x % sizes[i])] == 0) return false;   //@ ask
    return true;
  }

  long passed(long limit) {
    long rest = limit % round, whole = 1;        //@ rounds
    long[] left = {0}, right = {0};
    for (int i = 0; i < k; i++) {
      long step = steps[i];
      int[] board = boards[i];
      long[] parts = new long[sizes[i]];
      int lit = 0;
      for (int r = 0; r < sizes[i]; r++) if (board[r] > 0) parts[lit++] = r * step;   //@ parts
      whole *= lit;                              //@ parts
      boolean toLeft = left.length <= right.length;
      long[] old = toLeft ? left : right, sums = new long[old.length * lit];
      int n = 0;
      for (long a : old) for (int j = 0; j < lit; j++) sums[n++] = (a + parts[j]) % round;   //@ join
      if (toLeft) left = sums;                   //@ join
      else right = sums;
    }
    Arrays.sort(right);
    long count = limit / round * whole;          //@ rounds
    for (long a : left) {
      count += below(right, rest - a);           //@ count
      count += below(right, round + rest - a) - below(right, round - a);   //@ count
    }
    return count;                                //@ end
  }

  private int below(long[] list, long x) {
    int at = Arrays.binarySearch(list, x);
    return at < 0 ? -at - 1 : at;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LampSet {
  vector<int> sizes;
  vector<vector<int>> boards;
  vector<long long> steps;
  long long round = 1;

 public:
  LampSet(vector<int> given) : sizes(given) {
    sort(sizes.rbegin(), sizes.rend());          //@ begin
    for (int p : sizes) {
      boards.push_back(vector<int>(p, 0));       //@ begin
      round *= p;                                //@ begin
    }
    for (int p : sizes) {
      long long step = round / p;                //@ step
      while (step % p != 1) step += round / p;   //@ step
      steps.push_back(step);
    }
  }

  void put(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]++;   //@ light
  }

  void take(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) boards[i][x % sizes[i]]--;   //@ out
  }

  bool maybe(long long x) {
    for (size_t i = 0; i < sizes.size(); i++) {
      if (boards[i][x % sizes[i]] == 0) return false;   //@ ask
    }
    return true;
  }

  long long passed(long long limit) {
    long long rest = limit % round, whole = 1;   //@ rounds
    vector<long long> left = {0}, right = {0};
    for (size_t i = 0; i < sizes.size(); i++) {
      vector<long long> parts, sums;
      for (int r = 0; r < sizes[i]; r++) {
        if (boards[i][r] > 0) parts.push_back(r * steps[i]);   //@ parts
      }
      whole *= parts.size();                     //@ parts
      auto& side = left.size() <= right.size() ? left : right;
      for (long long a : side) for (long long b : parts) sums.push_back((a + b) % round);   //@ join
      side = sums;                               //@ join
    }
    sort(right.begin(), right.end());
    auto below = [&](long long x) {
      return lower_bound(right.begin(), right.end(), x) - right.begin();
    };
    long long count = limit / round * whole;     //@ rounds
    for (long long a : left) {
      count += below(rest - a);                  //@ count
      count += below(round + rest - a) - below(round - a);   //@ count
    }
    return count;                                //@ end
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Turns the lamps off when a number leaves', js: flaw(['this.boards[i][x % p]++;', 'this.boards[i][x % p] = 1;'], ['this.boards[i][x % p]--;', 'this.boards[i][x % p] = 0;']) },
    { name: 'Is content with one lit lamp', js: flaw(['this.sizes.every(', 'this.sizes.some('], ['let count = Math.floor(limit / product) * all;', 'let count = 0;\n    if (limit >= product) for (let x = 0; x < product; x++) if (this.maybe(x)) count++;\n    count *= Math.floor(limit / product);']) },
    { name: 'Counts the limit itself as well', js: flaw(['rest = limit % product;', 'rest = limit % product + 1;']) },
    { name: 'Counts only one round', js: flaw(['let count = Math.floor(limit / product) * all;', 'let count = 0;'], ['rest = limit % product;', 'rest = Math.min(limit, product);']) },
    { name: 'Takes the share instead of counting', js: flaw(['let count = Math.floor(limit / product) * all;', 'return Math.floor((limit * all) / product);'], ['for (let x = 0; x < rest; x++) if (this.maybe(x)) count++;', ''], ['    return count;\n', '']) },
    { name: 'Counts only the numbers that were put in', js: flaw(['this.boards = sizes', 'this.inside = new Map(); this.boards = sizes'], ['put(x) {', 'put(x) { this.inside.set(x, (this.inside.get(x) ?? 0) + 1);'], ['take(x) {', 'take(x) { this.inside.set(x, this.inside.get(x) - 1);'], ['let count = Math.floor(limit / product) * all;', 'let count = 0;'], ['for (let x = 0; x < rest; x++) if (this.maybe(x)) count++;', 'for (const [x, n] of this.inside) if (n && x < limit) count++;']) },
    {
      name: 'Does not see sums beyond the round',
      js: `
class LampSet {
  constructor(sizes) {
    this.sizes = sizes; this.boards = sizes.map((p) => new Array(p).fill(0)); this.product = sizes.reduce((all, p) => all * p, 1);
    this.steps = sizes.map((p) => { let step = this.product / p; while (step % p !== 1) step += this.product / p; return step; });
  }
  put(x) { this.sizes.forEach((p, i) => { this.boards[i][x % p]++; }); }
  take(x) { this.sizes.forEach((p, i) => { this.boards[i][x % p]--; }); }
  maybe(x) { return this.sizes.every((p, i) => this.boards[i][x % p] > 0); }
  passed(limit) {
    const rest = limit % this.product, sides = [[0], [0]];
    let all = 1, count = 0;
    this.sizes.forEach((p, i) => {
      const parts = this.boards[i].flatMap((n, r) => (n > 0 ? [r * this.steps[i]] : [])), side = sides[0].length <= sides[1].length ? 0 : 1;
      all *= parts.length;
      sides[side] = sides[side].flatMap((a) => parts.map((b) => (a + b) % this.product));
    });
    for (const a of sides[0]) for (const b of sides[1]) if (a + b < rest) count++;
    return Math.floor(limit / this.product) * all + count;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning lamps off', text: 'A lamp can belong to several numbers of the set. If it goes out with the first one that leaves, `maybe` says no to a member, and that must never happen. Let each lamp count how many numbers need it.', wrong: 'Turns the lamps off when a number leaves', shows: { sizes: [5], calls: [['put', 3], ['put', 8], ['take', 3], ['maybe', 8]] } },
    { title: 'Estimating instead of counting', text: 'If a quarter of all lamp pairs is lit, a quarter of a whole round passes. But inside of a round the numbers that pass lie anywhere. Only whole rounds can be multiplied, the rest has to be counted.', wrong: 'Takes the share instead of counting', shows: { sizes: [2, 5], calls: [['put', 3], ['passed', 5]] } },
    { title: 'Forgetting that sums begin anew', text: 'The two halves of a number are added modulo the product of all sizes. A sum beyond it stands for a small number, which may well lie below the limit. So two windows count: sums below the rest, and sums from one product up to one product plus the rest.', wrong: 'Does not see sums beyond the round', shows: { sizes: [3, 5], calls: [['put', 1], ['put', 5], ['passed', 2]] } },
    { title: 'Mixing up the set and what passes', text: 'The boards do not know the members any more. Each mixture of lit lamps passes, one from each board, also if the lamps come from different numbers. That is the error this kind of set lives with.', wrong: 'Counts only the numbers that were put in', shows: { sizes: [3, 5], calls: [['put', 0], ['put', 11], ['passed', 15]] } },
  ],
  questions: [
    { q: 'What is such a set good for?', a: 'For a quick no. A program that looks for a word on a disk asks the lamps first, and if one is dark, it saves the slow look. If all are lit, it has to look, and sometimes in vain. That is wrong now and then, but never in the dangerous direction.' },
    { q: 'How do real ones choose the lamps?', a: 'They have a single large board, and some mixing functions name several lamps on it for each entry. With ten lamps of room for each entry and seven lamps lit for each, fewer than one stranger in a hundred passes. Separate boards, as here, do about as well.' },
    { q: 'Why not light more lamps for each number?', a: 'Each further lamp is one more test for a stranger, but it also lights up the board. The best is reached when about half of all lamps are lit. After that, more lamps let more strangers through.' },
    { q: 'Why do the sizes have to be different primes?', a: 'So that each choice of lamps, one on each board, belongs to exactly one number of a round. With sizes 4 and 6 the remainders 1 and 2 never meet, because one says odd and the other even. It is enough if no two sizes have a common divisor.' },
    { q: 'How is the work split best?', a: 'The time depends on the longer of the two lists, so they should be about equally long. Giving each board to the list that is shorter at the moment, large boards first, comes close enough. With six boards of 29 to 47 lamps neither list gets longer than 60,000 entries.' },
  ],
  related: ['count-visitors-with-a-handful-of-bytes', 'number-from-its-remainders', 'hash-map-from-scratch', 'two-different-texts-with-one-fingerprint', 'inverse-for-dividing-with-remainders'],
}
