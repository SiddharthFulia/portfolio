const MOST = 2 ** 30 - 1
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// The rules of the board in their plainest form, for the drawings
const binary = (card, digits) => card.toString(2).padStart(digits, '0')
const nameOf = (i, bits) => binary(i, bits)
const rankOf = (card, bits, digits) => { const front = binary(card, digits).slice(0, digits - bits), one = front.indexOf('1'); return (one < 0 ? front.length : one) + 1 }
const boardOf = (cards, bits, digits) => { const m = 2 ** bits, shown = Array(m).fill(0); for (const c of cards) shown[c % m] = Math.max(shown[c % m], rankOf(c, bits, digits)); return shown }
const sumOf = (shown) => shown.reduce((s, c) => s + 2 ** -c, 0)
const guessOf = (shown) => Math.floor((0.72 * shown.length ** 2) / sumOf(shown))
/** A card for counter c with this value, and with ones behind its first one. */
const cardOf = (c, value, bits, digits) => (2 ** (digits - bits - value + 1) - 1) * 2 ** bits + c
const neat = (x) => String(Math.round(x * 10000) / 10000)
const zeros = (n) => (n === 0 ? 'no zero' : n === 1 ? 'one zero' : `${n} zeros`)

// The good way without the sums, with room for one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Gate {
  constructor(bits, digits) { this.bits = bits; this.digits = digits; this.cards = []; }
  visit(card) { this.cards.push(card); }
  rank(card) { return this.digits - this.bits + 1 - (32 - Math.clz32(card >> this.bits)); }
  guess(last) {
    const size = 1 << this.bits, board = new Array(size).fill(0);
    let sum = 0;
    for (let i = this.cards.length - last; i < this.cards.length; i++) board[this.cards[i] % size] = Math.max(board[this.cards[i] % size], this.rank(this.cards[i]));
    for (const c of board) sum += 2 ** -c;
    return Math.floor(0.72 * size * size / sum);
  }
}
`)

export default {
  rank: 31021,
  title: 'Count visitors with a handful of bytes',
  known: ['HyperLogLog', 'Fenwick tree'],
  also: ['sliding hyperloglog', 'approximate distinct count', 'cardinality estimation', 'count distinct in the last k events'],
  level: 'very hard',
  sections: ['hashing', 'range-queries'],
  parts: { design: 'large-and-lasting', hashing: 'random-fingerprints', 'range-queries': 'several-facts' },
  tags: ['design', 'probability', 'monotonic stack', 'fenwick tree', 'bit tricks'],
  topics: ['hash-tables', 'fenwick-trees'],
  about: 'A board of small counters guesses how many different guests came. Ask it for the last visits only, although it cannot forget.',

  task: [
    'Every guest of a fair shows a card at the gate. On it is a random number of `digits` binary digits, the same one at each visit. Nobody keeps these numbers. Instead there is a board of m = 2^`bits` small counters, all 0 at first.',
    'The last `bits` digits of a card are the number of its counter. In the digits before them, count the zeros in front of the first one (all of them if there is no one) and add 1. If that is more than the counter shows, it is the new value of the counter.',
    'This is how a board guesses the number of different guests: add up 1 / 2^c for all its counters c, divide 0.72 · m · m by this sum, and round down.',
    'Build the class `Gate(bits, digits)`. `visit(card)` tells you of a visit. `guess(last)` returns what a new board would guess that has seen only the last `last` visits.',
  ],
  call: {
    kind: 'class',
    name: 'Gate',
    takes: {
      bits: { type: 'int', label: 'Digits that name a counter', min: 1, max: 11, most: 2 },
      digits: { type: 'int', label: 'Digits on a card', min: 2, max: 30, most: 9 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 2, upTo: 200000, most: 10 },
    },
    does: { visit: { takes: { card: 'int' } }, guess: { takes: { last: 'int' }, gives: 'int' } },
    valid({ bits, digits, calls }) {
      if (bits >= digits) return 'A card needs more digits than the number of its counter.'
      let visits = 0
      for (const [verb, x] of calls) {
        if (verb === 'visit') { visits++; if (x >= 2 ** digits) return 'A card has a number of `digits` binary digits.' }
        else if (x < 1 || x > visits) return '`last` is at least 1 and at most the number of visits so far.'
      }
    },
  },
  examples: [
    { in: { bits: 2, digits: 8, calls: [['visit', 22], ['visit', 150], ['visit', 93], ['guess', 3], ['visit', 86], ['visit', 200], ['visit', 93], ['guess', 6], ['guess', 3], ['guess', 2]] }, out: [null, null, null, 4, null, null, null, 6, 5, 4], why: 'Card 22 is `000101 10`: counter `10`, value 4. After all six visits the counters show 1, 2, 4 and 0. The sum is 0.5 + 0.25 + 0.0625 + 1, and 11.52 / 1.8125 is about 6.4. The last three visits are 86, 200 and 93. They give 1, 2, 2 and 0, and 11.52 / 2 = 5.76.' },
    { in: { bits: 1, digits: 3, calls: [['visit', 0], ['guess', 1], ['visit', 7], ['guess', 2], ['guess', 1]] }, out: [null, 2, null, 4, 1], why: 'Card 0 is `00 0`. There is no one in front, so both zeros count, and the value is 3. Card 7 has no zero in front, so its counter shows 1. A board with two counters guesses wildly.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'With 100,000 visits and as many guesses, filling a new board each time takes 10 billion steps.' },
    { is: '`bits` from 1 to 11', so: 'Up to 2,048 counters. Reading all of them for each guess is 200 million looks, which is too much for Python.' },
    { is: '`digits` from 2 to 30', so: 'A counter never shows more than 30. All sums are whole numbers once you count in units of 1 / 2^30.' },
    { is: 'The guess is rounded down', so: 'Before rounding it is never so close to a whole number that a `double` could land on the wrong side.' },
  ],
  hints: [
    'Two visits belong to the same counter, and the later one has the larger value. Can the earlier one still matter, for any `last`? So which visits does a counter have to remember, and what do their values look like in order?',
    'For a fixed counter, think of `last` growing from 1 on. The value it shows goes up in a few steps, each at one certain visit. What does such a step do to the sum over all counters?',
    'Write at each visit by how much the sum falls when the window reaches back to it. Then `guess(last)` needs the total of the last `last` notes, and each new visit changes only a few of them. Which structure does both quickly?',
  ],
  asks: {
    views: { card: { type: 'row', label: 'the digits of a card', index: false }, board: { type: 'grid', look: 'table', label: 'the board with 4 counters' } },
    *steps() {
      const top = ['00', '01', '10', '11'], draw = (say, card, cells, shown, tone = {}) => ({ say, card: { cells: binary(card, 8).split(''), tone: cells }, board: { rows: [shown], top, tone } })
      yield draw('The first guest has card 22. In binary that is 00010110.', 22, {}, [0, 0, 0, 0])
      yield draw('The last two digits are 10, so this guest belongs to counter 10.', 22, { pair: [6, 7] }, [0, 0, 0, 0], { pair: [[0, 2]] })
      yield draw('In front there are 3 zeros before the first one. That makes 4, and the counter shows it.', 22, { now: [0, 1, 2], pair: [6, 7] }, [0, 0, 4, 0], { good: [[0, 2]] })
      yield draw('Card 150 begins with a one: value 1. Counter 10 shows 4 already and stays.', 150, { now: [0], pair: [6, 7] }, [0, 0, 4, 0], { bad: [[0, 2]] })
      yield draw('Card 93 has one zero in front, so counter 01 goes to 2.', 93, { now: [0], pair: [6, 7] }, [0, 2, 4, 0], { good: [[0, 1]] })
      yield draw('The guess: 1 + 1/4 + 1/16 + 1 = 2.3125. Then 11.52 / 2.3125 is 4.98, rounded down 4.', 93, {}, [0, 2, 4, 0], { now: [[0, 0], [0, 1], [0, 2], [0, 3]] })
      yield draw('After 86, 200 and 93 again, `guess(3)` asks for these three only. The 4 of card 22 does not count.', 93, {}, [1, 2, 2, 0], { now: [[0, 2]] })
    },
  },
  hidden: [
    { name: 'A single visit', in: { bits: 1, digits: 2, calls: [['visit', 2], ['guess', 1]] }, breaks: 'Adding up only the counters that somebody has touched. The other counter shows 0 and counts as a whole 1.', catches: ['Leaves out the counters that show 0'] },
    { name: 'Cards with zeros only', in: { bits: 2, digits: 6, calls: [['visit', 0], ['guess', 1], ['visit', 1], ['guess', 2], ['visit', 3], ['visit', 2], ['guess', 4]] }, breaks: 'Going on counting zeros in the digits that name the counter. In front there are only four, so no value is above 5.', catches: ['Counts zeros in the last digits too'] },
    { name: 'Nothing but zeros in front', in: { bits: 3, digits: 5, calls: [...range(0, 8).map((c) => ['visit', c]), ['guess', 8], ['guess', 4]] }, breaks: 'Counting the zeros of the last three digits as well. All eight counters show 3 here, also those with a 0 in their name.', catches: ['Counts zeros in the last digits too'] },
    { name: 'The best visit is too long ago', in: { bits: 2, digits: 8, calls: [...[[0, 5], [0, 3], [0, 2], [1, 4], [2, 4], [3, 4]].map(([c, v]) => ['visit', cardOf(c, v, 2, 8)]), ['guess', 6], ['guess', 5], ['guess', 4], ['guess', 3]] }, breaks: 'A counter that knows only its best visit. When that one is out of the window, the second best has to take its place.', catches: ['Each counter knows only its best visit', 'Never forgets anything'] },
    { name: 'One guest who comes all day', in: { bits: 1, digits: 5, calls: [['visit', 6], ['visit', 29], ['visit', 6], ['visit', 6], ['guess', 2], ['guess', 1], ['guess', 4]] }, breaks: 'Skipping a card that was seen before. Among the last two visits this guest is there, although he first came long ago.', catches: ['Skips a card that came before'] },
    { name: 'The oldest visit of the window', in: { bits: 2, digits: 7, calls: [['visit', 80], ['visit', 5], ['visit', 127], ['visit', 126], ['guess', 3], ['guess', 2], ['guess', 1]] }, breaks: 'A window that begins one visit too late. The visit of card 5 is just inside of the last three.', catches: ['Begins one visit too late'] },
    { name: 'One wild counter', in: { bits: 2, digits: 30, calls: [['visit', 3], ['visit', MOST], ['visit', MOST - 1], ['visit', MOST - 2], ['visit', MOST - 3], ['guess', 5], ['guess', 4]] }, breaks: 'The plain average of the counters. One of them shows 29 after a single card, and the guess jumps to hundreds.', catches: ['Takes the plain average of the counters'] },
    { name: 'Down the stairs', in: { bits: 2, digits: 9, calls: [...[[0, 6], [0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [1, 5], [2, 5], [3, 5]].map(([c, v]) => ['visit', cardOf(c, v, 2, 9)]), ...range(4, 10).map((last) => ['guess', last])] }, breaks: 'Forgetting a visit too early. Six of them belong to one counter, each with a smaller value than the one before, and all six still count.', catches: ['Each counter knows only its best visit', 'Begins one visit too late'] },
    { name: 'Up the stairs', in: { bits: 1, digits: 8, calls: [...[255, 127, 63, 31, 15].map((c) => ['visit', c]), ['guess', 5], ['guess', 1], ['visit', 200], ['guess', 1], ['guess', 2]] }, breaks: 'Adding the visits of one counter together. Each one beats all before it, so only the last one may count.', catches: ['Never forgets anything'] },
    { name: 'Most counters, longest cards', in: { bits: 11, digits: 30, calls: [['visit', MOST], ['visit', 0], ['guess', 2], ['guess', 1]] }, breaks: 'Leaving out the empty counters. 2,046 of them show 0 here, and together they are nearly the whole sum.', catches: ['Leaves out the counters that show 0'] },
    { name: 'Largest size, all visits each time', size: 200000, make: 'worst', breaks: 'Filling a new board for every guess. 100,000 times it takes in all 100,000 visits.', catches: ['new-board'] },
    { name: 'Largest size, mostly guesses', size: 200000, make: (r, n) => { const first = Math.max(1, n >> 3); return { bits: 11, digits: 30, calls: range(0, n).map((i) => (i < first ? ['visit', r.int(0, MOST)] : ['guess', r.int(1, first)])) } }, breaks: 'Reading the whole board for every guess. 175,000 times 2,048 counters make 358 million looks.', catches: ['new-board', 'stairs: python'], near: ['stairs: cpp, java, js'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Filling a new board for every guess. The windows hold some ten thousand visits each.', catches: ['new-board', 'stairs: python'], near: ['stairs: cpp, java, js'] },
  ],
  random(r, n = r.int(4, 10)) {
    const small = n <= 10, bits = small ? r.int(1, 2) : 11, digits = small ? bits + r.int(1, 6) : 30, seen = []
    return {
      bits, digits,
      calls: r.list(n, (i) => {
        if (i && r.chance(0.5)) return ['guess', r.int(1, seen.length)]
        seen.push(small && i && r.chance(0.3) ? r.pick(seen) : small && r.chance(0.3) ? r.int(0, 2 ** (digits - r.int(0, digits - 1)) - 1) : r.int(0, 2 ** digits - 1))
        return ['visit', seen.at(-1)]
      }),
    }
  },
  worst: (n) => ({ bits: 4, digits: 30, calls: range(0, n).map((i) => (i < (n + 1) >> 1 ? ['visit', (i * 786433 + 12345) % (MOST + 1)] : ['guess', (n + 1) >> 1])) }),

  approaches: [
    {
      id: 'new-board',
      name: 'Fill a new board for every guess',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. All cards are kept, and each guess puts its visits on an empty board. 100,000 guesses over 100,000 visits are 10 billion steps.',
      idea: [
        'Do what the task says. Write down all cards in the order of the visits.',
        'For `guess(last)` take an empty board, go through the last `last` cards and raise the counters. Then add up the board.',
      ],
      right: 'The board sees just the visits that were asked for, and each card is read by the rules of the task. So it ends as the board that is meant.',
      use: 'To check a quicker way. It also keeps all cards, which the gate wanted to avoid.',
      views: { cards: { type: 'row', label: 'cards in the order of the visits', index: false }, board: { type: 'grid', look: 'table', label: 'the new board' } },
      *steps({ bits, digits, calls }) {
        const cards = [], out = [], size = 2 ** bits, top = range(0, size).map((i) => nameOf(i, bits)), shownTop = size > 8 ? undefined : top
        const draw = (at, say, shown, { tone = {}, from, marks = {} } = {}) => ({ at, say, vars: {}, cards: { cells: cards, tone: marks, ...(from === undefined ? {} : { span: { window: [from, cards.length - 1] } }) }, board: { rows: [shown.slice(0, 8)], ...(shownTop ? { top: shownTop } : {}), tone } })
        yield draw('begin', `A card has ${digits} digits. The last ${bits === 1 ? 'one names' : `${bits} name`} the counter, so there are ${size} counters.`, Array(size).fill(0))
        for (const [verb, x] of calls) {
          if (verb === 'visit') {
            cards.push(x)
            out.push(null)
            const text = binary(x, digits), rank = rankOf(x, bits, digits)
            yield draw('note', `Write down card ${x}: ${text.slice(0, -bits)} ${text.slice(-bits)}. Counter ${text.slice(-bits)}, ${zeros(rank - 1)} in front, so its value is ${rank}.`, Array(size).fill(0), { marks: { good: [cards.length - 1] } })
            continue
          }
          const from = cards.length - x, shown = boardOf(cards.slice(from), bits, digits), sum = sumOf(shown), g = guessOf(shown)
          out.push(g)
          yield draw(['empty', 'raise'], `\`guess(${x})\`: a new board sees ${x === 1 ? 'the last card' : `the last ${x} cards`}. Each counter keeps its largest value.`, shown, { from, tone: { now: shown.flatMap((c, i) => (c && i < 8 ? [[0, i]] : [])) } })
          yield draw(['sum', 'guess'], `The sum of 1 / 2^c is ${neat(sum)}. ${neat(0.72 * size * size)} / ${neat(sum)} is about ${(0.72 * size * size / sum).toFixed(2)}, so the guess is ${g}.`, shown, { from, tone: { pair: range(0, Math.min(8, size)).map((i) => [0, i]) } })
        }
        return out
      },
      code: {
        python: `
class Gate:
    def __init__(self, bits, digits):
        self.bits = bits                         #@ begin
        self.most = digits - bits + 1            #@ begin
        self.cards = []                          #@ begin

    def visit(self, card):
        self.cards.append(card)                  #@ note

    def guess(self, last):
        size = 1 << self.bits
        board = [0] * size                       #@ empty
        for i in range(len(self.cards) - last, len(self.cards)):
            card = self.cards[i]                 #@ raise
            value = self.most - (card >> self.bits).bit_length()   #@ raise
            board[card % size] = max(board[card % size], value)   #@ raise
        total = 0
        for c in board:
            total += 2.0 ** -c                   #@ sum
        return int(0.72 * size * size / total)   #@ guess
`,
        js: `
class Gate {
  constructor(bits, digits) {
    this.bits = bits;                            //@ begin
    this.most = digits - bits + 1;               //@ begin
    this.cards = [];                             //@ begin
  }
  visit(card) {
    this.cards.push(card);                       //@ note
  }
  guess(last) {
    const size = 1 << this.bits;
    const board = new Array(size).fill(0);       //@ empty
    for (let i = this.cards.length - last; i < this.cards.length; i++) {
      const card = this.cards[i], c = card % size;   //@ raise
      const value = this.most - (32 - Math.clz32(card >> this.bits));   //@ raise
      if (value > board[c]) board[c] = value;    //@ raise
    }
    let total = 0;
    for (const c of board) total += 2 ** -c;     //@ sum
    return Math.floor((0.72 * size * size) / total);   //@ guess
  }
}
`,
        java: `
import java.util.*;

class Gate {
  private final int bits, most;
  private final List<Integer> cards = new ArrayList<>();   //@ begin

  Gate(int bits, int digits) {
    this.bits = bits;                            //@ begin
    this.most = digits - bits + 1;               //@ begin
  }

  void visit(int card) {
    cards.add(card);                             //@ note
  }

  int guess(int last) {
    int size = 1 << bits;
    int[] board = new int[size];                 //@ empty
    for (int i = cards.size() - last; i < cards.size(); i++) {
      int card = cards.get(i), c = card % size;   //@ raise
      int value = most - (32 - Integer.numberOfLeadingZeros(card >> bits));   //@ raise
      if (value > board[c]) board[c] = value;    //@ raise
    }
    double total = 0;
    for (int c : board) total += 1.0 / (1L << c);   //@ sum
    return (int) (0.72 * size * size / total);   //@ guess
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Gate {
  int bits, most;
  vector<int> cards;                             //@ begin

 public:
  Gate(int bits, int digits) : bits(bits), most(digits - bits + 1) {}   //@ begin

  void visit(int card) {
    cards.push_back(card);                       //@ note
  }

  int guess(int last) {
    int size = 1 << bits;
    vector<int> board(size, 0);                  //@ empty
    for (size_t i = cards.size() - last; i < cards.size(); i++) {
      int card = cards[i], c = card % size, front = card >> bits;   //@ raise
      int value = front ? most - (32 - __builtin_clz(front)) : most;   //@ raise
      if (value > board[c]) board[c] = value;    //@ raise
    }
    double total = 0;
    for (int c : board) total += 1.0 / (1LL << c);   //@ sum
    return 0.72 * size * size / total;           //@ guess
  }
};
`,
      },
    },
    {
      id: 'stairs',
      name: 'Keep only the visits that can still count',
      time: 'O(n · m)', space: 'O(m · log n)', growth: false,
      cost: 'For n calls and m counters. A visit is put down and taken away once. But each guess asks every counter, so 175,000 guesses read 2,048 counters each, 358 million in all. With random cards a counter keeps only a handful of visits.',
      idea: [
        'Look at two visits of the same counter. If the later one has a value that is as large or larger, the earlier one is done for: every window that holds the earlier one holds the later one too.',
        'So a counter keeps a list in which the values fall from the oldest visit to the newest, like stairs that lead down. A new visit throws out all steps at the end that are not higher, and becomes the last step.',
        'For a guess, each counter shows its oldest step that lies inside the window. This is the highest one in it.',
      ],
      right: 'A visit is thrown out only when a later one of the same counter is at least as good, so no window can miss it. Of the steps that are left, older means higher. So the largest value of a window belongs to the first step in it, and a counter without a step in the window shows 0.',
      use: 'This is the way for a real gate. Nobody guesses 100,000 times a day there, and a few thousand small numbers are all that has to be kept.',
      views: { stairs: { type: 'grid', look: 'table', label: 'steps of each counter, by visit' } },
      *steps({ bits, digits, calls }) {
        const size = 2 ** bits, out = [], all = calls.filter(([v]) => v === 'visit').length, stairs = range(0, size).map(() => []), rows = range(0, Math.min(size, 8))
        let now = 0
        const draw = (at, say, tone = {}, from) => ({ at, say, vars: {}, stairs: { rows: rows.map((c) => range(1, all + 1).map((t) => stairs[c].find((s) => s.t === t)?.v ?? '')), top: range(1, all + 1).map(String), left: rows.map((c) => nameOf(c, bits)), tone: { ...tone, ...(from ? { gone: rows.flatMap((c) => range(1, from).map((t) => [c, t - 1])) } : {}) } } })
        yield draw('begin', `One row for each of the ${size} counters, one column for each visit. Nothing is kept yet.`)
        for (const [verb, x] of calls) {
          if (verb === 'visit') {
            const c = x % size, v = rankOf(x, bits, digits), stair = stairs[c], beaten = []
            now++
            out.push(null)
            while (stair.length && stair.at(-1).v <= v) beaten.push(stair.pop())
            const higher = stair.length
            stair.push({ t: now, v })
            yield draw(['read', ...(beaten.length ? ['beaten'] : []), 'put'], `Visit ${now}, card ${x}: value ${v} for counter ${nameOf(c, bits)}. ${beaten.length ? `The ${v === beaten[0].v && beaten.length === 1 ? 'equal' : 'smaller'} ${beaten.length === 1 ? `${beaten[0].v} of visit ${beaten[0].t} goes` : 'ones before it go'}, no window needs ${beaten.length === 1 ? 'it' : 'them'} any more.` : higher ? `The ${stair.at(-2).v} before it is higher and stays.` : 'It is the first step there.'}`, { good: c < 8 ? [[c, now - 1]] : [], bad: c < 8 ? beaten.map((s) => [c, s.t - 1]) : [] })
            continue
          }
          const from = now - x + 1, shown = stairs.map((s) => s.find((q) => q.t >= from)), sum = sumOf(shown.map((s) => s?.v ?? 0)), g = guessOf(shown.map((s) => s?.v ?? 0))
          out.push(g)
          yield draw(['show', 'guess'], `\`guess(${x})\`: from visit ${from} on, the first step of each row counts${shown.some((s) => !s) ? ', an empty row is 0' : ''}. The sum is ${neat(sum)}, the guess ${g}.`, { pair: rows.flatMap((c) => (shown[c] ? [[c, shown[c].t - 1]] : [])) }, from)
        }
        return out
      },
      code: {
        python: `
class Gate:
    def __init__(self, bits, digits):
        self.bits = bits
        self.most = digits - bits + 1
        self.stairs = [[] for _ in range(1 << bits)]   #@ begin
        self.now = 0                             #@ begin

    def visit(self, card):
        self.now += 1
        stair = self.stairs[card % len(self.stairs)]   #@ read
        value = self.most - (card >> self.bits).bit_length()   #@ read
        while stair and stair[-1][1] <= value:
            stair.pop()                          #@ beaten
        stair.append((self.now, value))          #@ put

    def guess(self, last):
        size, total = len(self.stairs), 0
        for stair in self.stairs:
            i = len(stair)
            while i > 0 and stair[i - 1][0] > self.now - last:   #@ show
                i -= 1
            total += 2.0 ** -stair[i][1] if i < len(stair) else 1   #@ show
        return int(0.72 * size * size / total)   #@ guess
`,
        js: `
class Gate {
  constructor(bits, digits) {
    this.bits = bits;
    this.most = digits - bits + 1;
    this.stairs = Array.from({ length: 1 << bits }, () => []);   //@ begin
    this.now = 0;                                //@ begin
  }
  visit(card) {
    this.now++;
    const stair = this.stairs[card % this.stairs.length];   //@ read
    const value = this.most - (32 - Math.clz32(card >> this.bits));   //@ read
    while (stair.length && stair[stair.length - 1].value <= value) stair.pop();   //@ beaten
    stair.push({ time: this.now, value });       //@ put
  }
  guess(last) {
    const size = this.stairs.length;
    let total = 0;
    for (const stair of this.stairs) {
      let i = stair.length;
      while (i > 0 && stair[i - 1].time > this.now - last) i--;   //@ show
      total += i < stair.length ? 1 / (1 << stair[i].value) : 1;   //@ show
    }
    return Math.floor((0.72 * size * size) / total);   //@ guess
  }
}
`,
        java: `
import java.util.*;

class Gate {
  private final int bits, most;
  private final List<List<int[]>> stairs = new ArrayList<>();   //@ begin
  private int now = 0;                           //@ begin

  Gate(int bits, int digits) {
    this.bits = bits;
    this.most = digits - bits + 1;
    for (int i = 0; i < 1 << bits; i++) stairs.add(new ArrayList<>());   //@ begin
  }

  void visit(int card) {
    now++;
    List<int[]> stair = stairs.get(card % stairs.size());   //@ read
    int value = most - (32 - Integer.numberOfLeadingZeros(card >> bits));   //@ read
    while (!stair.isEmpty() && stair.get(stair.size() - 1)[1] <= value) {
      stair.remove(stair.size() - 1);            //@ beaten
    }
    stair.add(new int[] {now, value});           //@ put
  }

  int guess(int last) {
    int size = stairs.size();
    double total = 0;
    for (List<int[]> stair : stairs) {
      int i = stair.size();
      while (i > 0 && stair.get(i - 1)[0] > now - last) i--;   //@ show
      total += i < stair.size() ? 1.0 / (1 << stair.get(i)[1]) : 1;   //@ show
    }
    return (int) (0.72 * size * size / total);   //@ guess
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class Gate {
  int bits, most;
  vector<vector<pair<int, int>>> stairs;         //@ begin
  int now = 0;                                   //@ begin

 public:
  Gate(int bits, int digits) : bits(bits), most(digits - bits + 1), stairs(1 << bits) {}

  void visit(int card) {
    now++;
    auto& stair = stairs[card % stairs.size()];   //@ read
    int front = card >> bits;
    int value = front ? most - (32 - __builtin_clz(front)) : most;   //@ read
    while (!stair.empty() && stair.back().second <= value) stair.pop_back();   //@ beaten
    stair.push_back({now, value});               //@ put
  }

  int guess(int last) {
    double size = stairs.size(), total = 0;
    for (const auto& stair : stairs) {
      size_t i = stair.size();
      while (i > 0 && stair[i - 1].first > now - last) i--;   //@ show
      total += i < stair.size() ? 1.0 / (1 << stair[i].second) : 1;   //@ show
    }
    return 0.72 * size * size / total;           //@ guess
  }
};
`,
      },
    },
    {
      id: 'sums-over-time',
      name: 'Write the change of the sum at each visit',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls. Each visit enters the stairs once and leaves them once, so all visits together change at most 3n notes. A change or a question in the Fenwick tree takes up to 18 steps, however many counters there are.',
      idea: [
        'Count in whole units: an empty counter is worth 2^(`digits` - `bits` + 1), and a counter that shows c is worth that divided by 2^c. This is the smallest power of two that is larger than the front digits read as a number.',
        'Keep the stairs as before. Now let the window grow backwards. Whenever it reaches a step, this counter climbs from the next step to this one, and the sum over the board falls by the difference of their worth. Write this `drop` at the visit.',
        'The sum for a window is that of an empty board, minus all drops in the window. It does not matter any more to which counter they belong.',
        'A new visit changes the drop of the step before it and sets its own, and steps that are beaten lose theirs. A Fenwick tree over the visits takes these changes and adds up any window.',
      ],
      right: 'Take one counter and a window. The steps in the window are neighbours on its stairs, so their drops add up without gaps: from an empty counter down to the worth of the first step inside. That is just what this counter adds to the sum of a new board. Since it holds for every counter, it holds for all drops together.',
      use: 'When there are many questions and many counters. The trick works for every sum over groups in which each group shows its largest value of the last k events.',
      views: { stairs: { type: 'grid', look: 'table', label: 'steps by visit, and how the sum falls' } },
      *steps({ bits, digits, calls }) {
        const size = 2 ** bits, empty = 2 ** (digits - bits + 1), out = [], all = calls.filter(([v]) => v === 'visit').length, stairs = range(0, size).map(() => []), rows = range(0, Math.min(size, 7))
        let now = 0
        const worth = (s) => (s ? empty / 2 ** s.v : empty), drops = () => { const d = Array(all + 1).fill(0); for (const s of stairs) s.forEach((q, i) => { d[q.t] = worth(s[i + 1]) - worth(q) }); return d }
        const draw = (at, say, tone = {}, from) => { const d = drops(); return { at, say, vars: {}, stairs: { rows: [...rows.map((c) => range(1, all + 1).map((t) => stairs[c].find((s) => s.t === t)?.v ?? '')), range(1, all + 1).map((t) => (t > now ? '' : d[t]))], top: range(1, all + 1).map(String), left: [...rows.map((c) => nameOf(c, bits)), 'drop'], tone: { ...tone, ...(from ? { gone: [...rows, rows.length].flatMap((c) => range(1, from).map((t) => [c, t - 1])) } : {}) } } } }
        const low = rows.length, cell = (c, t) => (c < 7 ? [[c, t - 1]] : [])
        yield draw('begin', `An empty counter is worth ${empty}, one that shows c is worth ${empty} / 2^c. An empty board adds up to ${size} · ${empty} = ${size * empty}.`)
        for (const [verb, x] of calls) {
          if (verb === 'visit') {
            const c = x % size, v = rankOf(x, bits, digits), stair = stairs[c], beaten = []
            now++
            out.push(null)
            while (stair.length && stair.at(-1).v <= v) beaten.push(stair.pop())
            const old = stair.at(-1), mine = { t: now, v }
            stair.push(mine)
            yield draw(['read', ...(beaten.length ? ['beaten'] : []), ...(old ? ['lower'] : []), 'put'], `Visit ${now}: counter ${nameOf(c, bits)} gets ${v}, worth ${worth(mine)}. ${beaten.length ? `Visit ${beaten.map((s) => s.t).reverse().join(', ')} is beaten. ` : ''}Its drop is ${empty} - ${worth(mine)} = ${empty - worth(mine)}${old ? `, that of visit ${old.t} is now ${worth(mine)} - ${worth(old)} = ${worth(mine) - worth(old)}` : ''}.`, { good: [...cell(c, now), [low, now - 1]], bad: beaten.flatMap((s) => cell(c, s.t)), ...(old ? { now: [[low, old.t - 1]] } : {}) })
            continue
          }
          const from = now - x + 1, d = drops(), cut = d.slice(from, now + 1).reduce((a, b) => a + b, 0), sum = size * empty - cut, g = Math.floor((72 * size * size * empty) / (100 * sum))
          out.push(g)
          yield draw(['add', 'guess'], `\`guess(${x})\`: the drops from visit ${from} on make ${cut}. ${size * empty} - ${cut} = ${sum}, in units of 1 / ${empty}. That is a sum of ${neat(sum / empty)}, so the guess is ${g}.`, { pair: range(from, now + 1).map((t) => [low, t - 1]) }, from)
        }
        return out
      },
      code: {
        python: `
class Gate:
    def __init__(self, bits, digits):
        self.bits = bits
        self.empty = 1 << (digits - bits + 1)    #@ begin
        self.stairs = [[] for _ in range(1 << bits)]   #@ begin
        self.tree = [0]                          #@ begin

    def visit(self, card):
        now = len(self.tree)
        self.tree.append(0)
        stair = self.stairs[card % len(self.stairs)]   #@ read
        worth = 1 << (card >> self.bits).bit_length()   #@ read
        behind = self.empty
        while stair and stair[-1][1] >= worth:
            time, old = stair.pop()              #@ beaten
            self.change(time, old - behind)      #@ beaten
            behind = old
        if stair:
            self.change(stair[-1][0], worth - behind)   #@ lower
        stair.append((now, worth))               #@ put
        self.change(now, self.empty - worth)     #@ put

    def change(self, time, by):
        while time > 0:
            self.tree[time] += by
            time &= time - 1

    def guess(self, last):
        size = len(self.stairs)
        total = size * self.empty
        time = len(self.tree) - last
        while time < len(self.tree):
            total -= self.tree[time]             #@ add
            time += time & -time
        return 72 * size * size * self.empty // (100 * total)   #@ guess
`,
        js: `
class Gate {
  constructor(bits, digits) {
    this.bits = bits;
    this.empty = 2 ** (digits - bits + 1);       //@ begin
    this.stairs = Array.from({ length: 1 << bits }, () => []);   //@ begin
    this.tree = [0];                             //@ begin
  }
  visit(card) {
    const now = this.tree.length;
    this.tree.push(0);
    const stair = this.stairs[card % this.stairs.length];   //@ read
    const worth = 2 ** (32 - Math.clz32(card >> this.bits));   //@ read
    let behind = this.empty;
    while (stair.length && stair[stair.length - 1].worth >= worth) {
      const old = stair.pop();                   //@ beaten
      this.change(old.time, old.worth - behind);   //@ beaten
      behind = old.worth;
    }
    if (stair.length) this.change(stair[stair.length - 1].time, worth - behind);   //@ lower
    stair.push({ time: now, worth });            //@ put
    this.change(now, this.empty - worth);        //@ put
  }
  change(time, by) {
    for (; time > 0; time &= time - 1) this.tree[time] += by;
  }
  guess(last) {
    const size = this.stairs.length, end = this.tree.length;
    let total = size * this.empty;
    for (let time = end - last; time < end; time += time & -time) {
      total -= this.tree[time];                  //@ add
    }
    return Math.floor((72 * size * size * this.empty) / (100 * total));   //@ guess
  }
}
`,
        java: `
import java.util.*;

class Gate {
  private final int bits;
  private final long empty;
  private final List<List<int[]>> stairs = new ArrayList<>();   //@ begin
  private long[] tree = new long[1024];          //@ begin
  private int now = 0;

  Gate(int bits, int digits) {
    this.bits = bits;
    empty = 1L << (digits - bits + 1);           //@ begin
    for (int i = 0; i < 1 << bits; i++) stairs.add(new ArrayList<>());   //@ begin
  }

  void visit(int card) {
    if (++now == tree.length) tree = Arrays.copyOf(tree, 2 * now);
    List<int[]> stair = stairs.get(card % stairs.size());   //@ read
    int worth = 1 << (32 - Integer.numberOfLeadingZeros(card >> bits));   //@ read
    long behind = empty;
    while (!stair.isEmpty() && stair.get(stair.size() - 1)[1] >= worth) {
      int[] old = stair.remove(stair.size() - 1);   //@ beaten
      change(old[0], old[1] - behind);           //@ beaten
      behind = old[1];
    }
    if (!stair.isEmpty()) change(stair.get(stair.size() - 1)[0], worth - behind);   //@ lower
    stair.add(new int[] {now, worth});           //@ put
    change(now, empty - worth);                  //@ put
  }

  private void change(int time, long by) {
    for (; time > 0; time &= time - 1) tree[time] += by;
  }

  int guess(int last) {
    long size = stairs.size(), total = size * empty;
    for (int time = now - last + 1; time <= now; time += time & -time) {
      total -= tree[time];                       //@ add
    }
    return (int) (72 * size * size * empty / (100 * total));   //@ guess
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class Gate {
  int bits;
  long long empty;
  vector<vector<pair<int, long long>>> stairs;   //@ begin
  vector<long long> tree = {0};                  //@ begin

  void change(int time, long long by) {
    for (; time > 0; time &= time - 1) tree[time] += by;
  }

 public:
  Gate(int bits, int digits) : bits(bits), stairs(1 << bits) {
    empty = 1LL << (digits - bits + 1);          //@ begin
  }

  void visit(int card) {
    int now = tree.size(), front = card >> bits;
    tree.push_back(0);
    auto& stair = stairs[card % stairs.size()];   //@ read
    long long worth = front ? 1LL << (32 - __builtin_clz(front)) : 1;   //@ read
    long long behind = empty;
    while (!stair.empty() && stair.back().second >= worth) {
      auto [time, old] = stair.back();           //@ beaten
      change(time, old - behind);                //@ beaten
      behind = old;
      stair.pop_back();                          //@ beaten
    }
    if (!stair.empty()) change(stair.back().first, worth - behind);   //@ lower
    stair.push_back({now, worth});               //@ put
    change(now, empty - worth);                  //@ put
  }

  int guess(int last) {
    long long size = stairs.size(), total = size * empty;
    int end = tree.size();
    for (int time = end - last; time < end; time += time & -time) {
      total -= tree[time];                       //@ add
    }
    return 72 * size * size * empty / (100 * total);   //@ guess
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Each counter knows only its best visit',
      js: `
class Gate {
  constructor(bits, digits) { this.bits = bits; this.most = digits - bits + 1; this.best = Array.from({ length: 1 << bits }, () => ({ time: 0, value: 0 })); this.now = 0; }
  visit(card) {
    const c = card % this.best.length, value = this.most - (32 - Math.clz32(card >> this.bits));
    this.now++;
    if (value >= this.best[c].value) this.best[c] = { time: this.now, value };
  }
  guess(last) {
    const size = this.best.length;
    let sum = 0;
    for (const { time, value } of this.best) sum += time > this.now - last ? 2 ** -value : 1;
    return Math.floor(0.72 * size * size / sum);
  }
}
`,
    },
    {
      name: 'Never forgets anything',
      js: `
class Gate {
  constructor(bits, digits) { this.bits = bits; this.most = digits - bits + 1; this.board = new Array(1 << bits).fill(0); }
  visit(card) { const c = card % this.board.length; this.board[c] = Math.max(this.board[c], this.most - (32 - Math.clz32(card >> this.bits))); }
  guess() {
    const size = this.board.length;
    let sum = 0;
    for (const c of this.board) sum += 2 ** -c;
    return Math.floor(0.72 * size * size / sum);
  }
}
`,
    },
    { name: 'Leaves out the counters that show 0', js: flaw(['sum += 2 ** -c;', 'if (c) sum += 2 ** -c;']) },
    { name: 'Takes the plain average of the counters', js: flaw(['sum += 2 ** -c;', 'sum += c;'], ['0.72 * size * size / sum', '0.72 * size * 2 ** (sum / size)']) },
    { name: 'Skips a card that came before', js: flaw(['this.cards.push(card);', 'this.cards.push(this.cards.includes(card) ? -1 : card);'], ['i++) board', 'i++) if (this.cards[i] >= 0) board']) },
    { name: 'Counts zeros in the last digits too', js: flaw(['return this.digits - this.bits + 1 - (32 - Math.clz32(card >> this.bits));', 'return this.digits + 1 - (32 - Math.clz32(card));']) },
    { name: 'Begins one visit too late', js: flaw(['this.cards.length - last;', 'this.cards.length - last + 1;']) },
  ],
  mistakes: [
    { title: 'Remembering only the best visit', text: 'A counter needs its largest value inside the window. If the best visit is too old, the second best takes over, and then the third. One number with its time is not enough, but the steps of the stairs are.', wrong: 'Each counter knows only its best visit', shows: { bits: 1, digits: 4, calls: [['visit', 2], ['visit', 6], ['guess', 1]] } },
    { title: 'Leaving out the empty counters', text: 'A counter that shows 0 adds 1 / 2^0 = 1 to the sum. That is the largest part a counter can have, and it is what keeps the guess small when only few guests came.', wrong: 'Leaves out the counters that show 0', shows: { bits: 2, digits: 5, calls: [['visit', 9], ['guess', 1]] } },
    { title: 'Counting too many zeros', text: 'The digits that name the counter must not be used a second time. If a card has only zeros in front, the count ends there. Otherwise counter 0 would get larger values than its neighbours.', wrong: 'Counts zeros in the last digits too', shows: { bits: 1, digits: 2, calls: [['visit', 0], ['visit', 1], ['guess', 2]] } },
    { title: 'Trusting the plain average', text: 'One card in a thousand has ten zeros in front. With an average of the counters such a card doubles the guess of a small board. In a sum of 1 / 2^c a large c adds next to nothing, so a single lucky card does little.', wrong: 'Takes the plain average of the counters', shows: { bits: 1, digits: 9, calls: [['visit', 1], ['guess', 1]] } },
  ],
  questions: [
    { q: 'Why does a row of zeros say how many guests came?', a: 'The digits are like coins. Three zeros in front come up once in eight cards, ten zeros once in 1,024. If the longest row has ten zeros, there were probably about a thousand different cards. The same guest always has the same digits, so coming twice changes nothing.' },
    { q: 'How good is the guess?', a: 'With m counters it is typically off by about 1.04 divided by the root of m. With 2,048 counters that is a little over two percent. Each counter needs only five bits, so this board fits into 1,280 bytes, and it does so for a million guests as well.' },
    { q: 'Why does an empty board not guess 0?', a: 'With few guests most counters are still empty, and the formula is not made for that: it is far too high below about 2.5 · m guests. Real programs look at the number of empty counters then, because that says more.' },
    { q: 'How are the boards of two gates joined?', a: 'Take the larger value for each counter. This is the board that a single gate would have for all visits, and a guest who used both gates is not counted twice. Adding up the two guesses would count such a guest twice.' },
    { q: 'What if the cards are not random?', a: 'Then the number is mixed first, with a function that turns equal numbers into equal results and different ones into results that look random. Names or addresses are treated the same way. Without mixing, numbers given out in a row would fill the board in a pattern.' },
  ],
  related: ['different-values-in-every-window', 'set-that-may-be-wrong', 'calls-in-the-last-minutes', 'largest-value-in-every-window', 'two-different-texts-with-one-fingerprint'],
}
