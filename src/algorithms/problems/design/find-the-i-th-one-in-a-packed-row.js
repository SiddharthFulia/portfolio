const LONG = 1000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)

// Lengths and ones of all pieces, for the rules of the input and for the drawings
const measured = (pieces) => { const length = [1, 1], ones = [0, 1]; for (const [a, b] of pieces) { length.push(length[a] + length[b]); ones.push(ones[a] + ones[b]) } return { length, ones } }
/** Each piece is the one before it with something added, or twice the one before it. */
function spine(n, next) {
  const pieces = [[0, 1]]
  let length = 2
  while (pieces.length < n) { const x = pieces.length + 1, pair = next(x, length); pieces.push(pair); length = pair[0] === pair[1] ? 2 * length : length + 1 }
  return pieces
}
/** Layers of pieces whose halves are equally long, and at the end some of them joined to a trillion places. */
function trillion(r, n) {
  const size = Math.max(1, Math.floor((n - 12) / 39)), pieces = range(0, size).map(() => [r.int(0, 1), r.int(0, 1)]), starts = [2]
  for (let k = 2; k <= 39 && pieces.length + size + 12 <= n; k++) { const from = starts.at(-1); starts.push(pieces.length + 2); for (let i = 0; i < size; i++) pieces.push([from + r.int(0, size - 1), from + r.int(0, size - 1)]) }
  let row = starts.at(-1), length = 2 ** starts.length
  for (let k = starts.length - 1; k > 0; k--) if (length + 2 ** k <= LONG) { pieces.push([row, starts[k - 1]]); row = pieces.length + 1; length += 2 ** k }
  while (pieces.length < n && length < LONG) { pieces.push([0, row]); row = pieces.length + 1; length++ }
  const { length: all, ones } = measured(pieces)
  return { pieces, calls: range(0, Math.max(1, Math.floor(n / 10))).map((i) => (i % 2 ? ['find', r.int(1, ones.at(-1) + 1)] : ['ones', i ? r.int(0, all.at(-1)) : all.at(-1)])) }
}
const textOf = (pieces) => { const text = ['0', '1']; for (const [a, b] of pieces) text.push(text[a] + text[b]); return text }
const digitsOf = (pieces) => { const { length } = measured(pieces); return length.at(-1) <= 40 ? textOf(pieces).at(-1).split('') : [] }

// Going down the whole way, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class PackedRow {
  constructor(pieces) {
    this.pieces = pieces; this.length = [1, 1]; this.count = [0, 1];
    for (const [a, b] of pieces) { this.length.push(this.length[a] + this.length[b]); this.count.push(this.count[a] + this.count[b]); }
  }
  ones(place) {
    let x = this.length.length - 1, before = 0, k = place;
    if (k === this.length[x]) return this.count[x];
    while (x > 1) {
      const [a, b] = this.pieces[x - 2];
      if (k < this.length[a]) x = a;
      else { k -= this.length[a]; before += this.count[a]; x = b; }
    }
    return before;
  }
  find(i) {
    let x = this.length.length - 1, place = 0;
    if (i > this.count[x]) return -1;
    while (x > 1) {
      const [a, b] = this.pieces[x - 2];
      if (i <= this.count[a]) x = a;
      else { i -= this.count[a]; place += this.length[a]; x = b; }
    }
    return place;
  }
}
`)

export default {
  rank: 31020,
  title: 'Find the i-th one in a packed row',
  known: ['Rank and select'],
  also: ['random access to grammar compressed strings', 'straight line program', 'rank and select on a compressed bit string', 'jump pointers'],
  level: 'very hard',
  sections: ['tree-techniques', 'strings'],
  parts: { design: 'large-and-lasting', 'tree-techniques': 'ancestors' },
  tags: ['design', 'binary lifting', 'heavy paths', 'bit tricks'],
  topics: ['trees'],
  about: 'A row of zeros and ones is packed into pieces made of earlier pieces. Count its ones and find the i-th one without unpacking.',

  task: [
    'A row of zeros and ones is far too long to be written down. So it is packed: piece 0 is the single digit `0`, piece 1 is the single digit `1`, and every further piece consists of two earlier ones, one behind the other.',
    '`pieces` lists these pairs. Its first entry `[a, b]` describes piece 2: first comes piece `a`, then piece `b`. The next entry describes piece 3, and so on. The last piece is the whole row.',
    'Build the class `PackedRow(pieces)`. `ones(place)` returns how many ones stand before this place, where places count from 0, and `place` may be the length of the row. `find(i)` returns the place of the i-th one, where `i` counts from 1, or `-1` if the row has fewer ones.',
  ],
  call: {
    kind: 'class',
    name: 'PackedRow',
    takes: {
      pieces: { type: 'int[][]', label: 'Two earlier pieces for each', min: 0, max: 200000, least: 1, upTo: 200000, most: 7 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: LONG, least: 1, upTo: 20000, most: 6 },
    },
    does: { ones: { takes: { place: 'long' }, gives: 'long' }, find: { takes: { i: 'long' }, gives: 'long' } },
    valid({ pieces, calls }) {
      if (pieces.some((p, i) => p.length !== 2 || p[0] >= i + 2 || p[1] >= i + 2)) return 'Every piece consists of two earlier pieces.'
      const { length } = measured(pieces)
      if (length.some((n) => n > LONG)) return 'No piece is longer than 1,000,000,000,000 places.'
      for (const [verb, x] of calls) {
        if (verb === 'ones' && x > length.at(-1)) return 'A place is at most the length of the row.'
        if (verb === 'find' && x < 1) return '`i` is at least 1.'
      }
    },
  },
  examples: [
    { in: { pieces: [[1, 0], [0, 2], [3, 1], [4, 1], [0, 5], [6, 2]], calls: [['ones', 5], ['find', 4], ['find', 5], ['find', 1], ['ones', 8]] }, out: [2, 6, -1, 2, 4], why: 'Piece 2 is `10`, piece 3 is `010`, piece 4 is `0101`, piece 5 is `01011`, piece 6 is `001011`. So the row, piece 7, is `00101110`. Before place 5 stand `00101` with two ones. The four ones stand at the places 2, 4, 5 and 6.' },
    { in: { pieces: [[1, 1], [2, 2], [0, 3], [4, 4]], calls: [['find', 5], ['ones', 5], ['ones', 6], ['ones', 0]] }, out: [6, 4, 4, 0], why: 'Piece 4 is `01111`, and the row is this piece twice: `0111101111`. A piece can be used as often as you like, also twice in the same pair.' },
  ],
  limits: [
    { is: '1 to 200,000 pairs in `pieces`', so: 'If every piece adds one digit to the one before it, the way from the row down to a digit has 200,000 steps.' },
    { is: 'The row has up to 1,000,000,000,000 places', so: 'As bits it would take 125 GB. Places do not fit into 32 bits.', met: ({ pieces }) => measured(pieces).length.at(-1) === LONG },
    { is: 'Up to 20,000 calls', so: 'With 200,000 steps for each of them that makes 4 billion.' },
  ],
  hints: [
    'How long is each piece, and how many ones does it have? With these two numbers you know at each pair whether to go on in its first or in its second half, for both questions.',
    'That way down can be very long. But whenever you go on into the shorter half, what is left is at most half as long. How often can that happen? So which steps are the many ones?',
    'Every piece has one longer half. Follow only these, and each piece has a single way down to a digit. Find a method to leap along this way, as you would leap from a node of a tree to one far above it.',
  ],
  asks: {
    views: { pieces: { type: 'grid', look: 'table', label: 'the pieces, unpacked' } },
    *steps({ pieces }) {
      const text = textOf(pieces), draw = (say, upTo, tone = {}) => ({ say, pieces: { rows: range(0, upTo + 1).map((i) => text[i].split('')), left: range(0, upTo + 1).map(String), tone } })
      const cells = (r, a, b) => range(a, b).map((c) => [r, c])
      yield draw('Piece 0 is the digit 0, piece 1 is the digit 1.', 1)
      yield draw('The first pair is [1, 0]. So piece 2 is a 1 and then a 0.', 2, { good: cells(2, 0, 2) })
      yield draw('The next pair is [0, 2]. Piece 3 is piece 0, and behind it piece 2.', 3, { now: cells(3, 0, 1), pair: [...cells(3, 1, 3), ...cells(2, 0, 2)] })
      yield draw('And so on. The last one, piece 7, is the row. In the large tests nobody can write it down.', 7, { good: cells(7, 0, 8) })
      yield draw('`ones(5)`: before place 5 stand the places 0 to 4, and two of them are ones.', 7, { now: cells(7, 0, 5), good: [[7, 2], [7, 4]], bad: [[7, 5]] })
      yield draw('`find(4)`: the fourth one stands at place 6, because places count from 0.', 7, { pair: [[7, 2], [7, 4], [7, 5]], good: [[7, 6]] })
      yield draw('`find(5)`: there are only four ones in the whole row, so the answer is -1.', 7, { bad: [[7, 2], [7, 4], [7, 5], [7, 6]] })
    },
  },
  hidden: [
    { name: 'The shortest row', in: { pieces: [[0, 1]], calls: [['ones', 1]] }, breaks: 'Counting the place itself. Before place 1 there is only the zero, and the one stands at place 1.', catches: ['Counts the place itself as well'] },
    { name: 'Two digits, all questions', in: { pieces: [[1, 0]], calls: [['ones', 0], ['ones', 1], ['ones', 2], ['find', 1], ['find', 2]] }, breaks: 'Mixing up the two halves. The one comes first here, and there is no second one.', catches: ['Puts the second piece in front', 'Counts the ones from 0'] },
    { name: 'A row without ones', in: { pieces: [[0, 0], [2, 2], [3, 0]], calls: [['find', 1], ['ones', 5], ['ones', 3]] }, breaks: 'Going down although there is nothing to find. The answer is -1, and not the place of some zero.', catches: ['Does not notice that there are too few ones'] },
    { name: 'Ones in the second half only', in: { pieces: [[0, 0], [0, 1], [2, 3], [4, 3]], calls: [['find', 1], ['find', 2], ['ones', 4], ['ones', 6]] }, breaks: 'Comparing `i` with the length of the first half. It has enough places, but not enough ones.', catches: ['Looks at the length when it searches a one'] },
    { name: 'Past three first halves', in: { pieces: [[0, 1], [2, 2], [3, 2], [4, 3], [5, 4]], calls: [['ones', 15], ['find', 7], ['find', 5], ['ones', 11]] }, breaks: 'Forgetting what lies to the left. Whoever goes on in the second half has passed the whole first half.', catches: ['Does not take the first half off'] },
    { name: 'Pieces that nobody uses', in: { pieces: [[1, 1], [2, 2], [3, 3], [0, 1], [5, 0]], calls: [['ones', 3], ['find', 1], ['find', 2], ['ones', 1]] }, breaks: 'Gluing all pieces together. Only the last one is the row, and here it is `010`, without the eight ones of piece 4.', catches: ['Does not notice that there are too few ones', 'Counts the place itself as well'] },
    { name: 'The same piece twice', in: { pieces: [[0, 1], [2, 1], [3, 3], [4, 4]], calls: [['find', 8], ['find', 5], ['find', 9], ['ones', 6], ['ones', 7]] }, breaks: 'Counting the ones from 0. The eighth one is the very last digit, and the ninth does not exist.', catches: ['Counts the ones from 0', 'Does not take the first half off'] },
    { name: 'Doubled 38 times', size: 39, make: (r, n) => ({ pieces: [[0, 1], ...range(2, n + 1).map((x) => [x, x])], calls: [['find', 2 ** (n - 2)], ['find', 2 ** (n - 1)], ['ones', 2 ** (n - 1) + 7], ['find', 2 ** (n - 1) + 1]] }), want: () => [2 ** 38 - 1, 2 ** 39 - 1, 2 ** 37 + 3, -1], breaks: 'Keeping lengths in 32 bits. This row has 2^39 places, and its last one stands at place 549,755,813,887.', catches: ['Keeps the lengths in 32 bits', 'unpack'] },
    { name: 'A single one, far away', size: 34, make: (r, n) => ({ pieces: [[0, 0], ...range(2, n - 1).map((x) => [x, x]), [n - 1, 1], [n - 1, n]], calls: [['find', 1], ['ones', 2 ** (n - 1)], ['ones', 2 ** (n - 1) + 1], ['find', 2]] }), want: () => [2 ** 33, 0, 1, -1], breaks: 'Keeping lengths in 32 bits. Billions of zeros come first, and the only one is the last digit.', catches: ['Keeps the lengths in 32 bits', 'unpack'] },
    { name: 'Zeros around a doubled piece', size: 37, make: (r, n) => ({ pieces: [[1, 0], ...range(2, n - 1).map((x) => [x, x]), [0, n - 1], [n, 0]], calls: [['find', 5 * 2 ** (n - 7)], ['ones', 5 * 2 ** (n - 6) + 1], ['ones', 2 ** (n - 2) + 2], ['find', 1]] }), want: () => [5 * 2 ** 31 - 1, 5 * 2 ** 30, 2 ** 34, 1], breaks: 'Numbers beyond 32 bits again, now as the question. More than five billion ones come before the place that is asked for.', catches: ['Keeps the lengths in 32 bits', 'unpack'] },
    { name: 'Largest size, one digit at the end', size: 200000, make: (r, n) => ({ pieces: spine(n, (x) => [x, r.int(0, 1)]), calls: range(0, Math.max(1, Math.floor(n / 10))).map((i) => (i % 2 ? ['find', r.int(1, 2 + (n >> 9))] : ['ones', r.int(0, 2 + (n >> 9))])) }), breaks: 'Going down piece by piece. Every piece adds one digit to the one before, and the questions are about the very first digits.', catches: ['walk-down'] },
    { name: 'Largest size, digits on both sides', size: 200000, make: 'worst', breaks: 'Going down piece by piece. The digits are added now in front, now behind, and the middle of the row lies 200,000 steps deep.', catches: ['walk-down'] },
    { name: 'Largest size, hardly any ones', size: 200000, make: (r, n) => { const half = n >> 1; return { pieces: [[0, 0], ...range(2, n).map((x) => (x <= half ? [0, x] : [x, 0])), [n, 1]], calls: range(0, Math.max(1, Math.floor(n / 10))).map((i) => (i % 100 === 50 ? ['find', r.int(1, 2)] : ['ones', i % 100 ? Math.max(0, half - r.int(0, 50)) : n + 1])) } }, breaks: 'Taking the half with more ones as the heir, and not the longer one. This row is all zeros up to its last place, so the ones do not say where to leap.', catches: ['walk-down'] },
    { name: 'Largest size, halves of equal length', size: 200000, make: (r, n) => trillion(r, n), breaks: 'Unpacking the row. It has a trillion digits, although only 200,000 pairs describe it.', catches: ['unpack'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going down piece by piece, or unpacking. Most pieces add a digit, and about 15 times the row is doubled.', catches: ['unpack: python, js, java', 'walk-down'], near: ['unpack: cpp'] },
  ],
  random(r, n = r.int(1, 7)) {
    const pieces = n <= 7 ? range(0, n).map((i) => [r.int(Math.max(0, i - 3), i + 1), r.int(Math.max(0, i - 2), i + 1)]) : spine(n, (x, length) => (r.chance(15 / n) && 2 * length + n < LONG ? [x, x] : r.chance(0.5) ? [x, r.int(0, 1)] : [r.int(0, 1), x]))
    const { length, ones } = measured(pieces)
    return { pieces, calls: r.list(n <= 7 ? r.int(1, 5) : Math.max(1, Math.floor(n / 10)), () => (r.chance(0.5) ? ['ones', r.int(0, length.at(-1))] : ['find', r.int(1, ones.at(-1) + 2)])) }
  },
  worst(n) {
    let before = 0
    const pieces = spine(n, (x) => { const digit = (x * 5) % 3 ? 1 : 0; if ((x * 7919) % 13 < 6) { before++; return [digit, x] } return [x, digit] }), { ones } = measured(pieces), middle = Math.max(1, ones.at(-1) >> 1)
    return { pieces, calls: range(0, Math.max(1, Math.floor(n / 10))).map((i) => (i % 2 ? ['find', Math.max(1, middle - (i % 40))] : ['ones', Math.max(0, before - (i % 40))])) }
  },

  approaches: [
    {
      id: 'unpack',
      name: 'Unpack the row and count once',
      time: 'O(L + q)', space: 'O(L)', growth: false,
      cost: 'For a row with L places and q calls. Each digit is written down once, and then every answer is a single look. But 40 pairs are enough for a row of a trillion digits, which fits into no memory.',
      idea: [
        'Put the last piece on a stack. Take a piece off: if it is a digit, write it down, otherwise put its second half and then its first half on the stack. So the digits come out from left to right.',
        'While writing, note for every place how many ones stand before it, and for every one its place. Both questions are answered by looking there.',
      ],
      right: 'The first half always lies above the second one, so everything in it is written first. That is the order of the row. The notes are made from the finished digits, so they hold for every place.',
      use: 'As long as the row fits into memory, this is the best way: nothing is quicker than looking a number up.',
      views: { stack: { type: 'stack', label: 'pieces still to unpack' }, row: { type: 'row', label: 'the row' }, before: { type: 'row', label: 'ones before each place', index: false } },
      *steps({ pieces, calls }) {
        const stack = [pieces.length + 1], row = [], before = [0], where = [], out = [], short = measured(pieces).length.at(-1) <= 24
        const draw = (at, say, tone = {}, notes = {}) => ({ at, say, vars: {}, stack: { cells: stack }, row: { cells: row, tone }, before: { cells: before, tone: notes } })
        yield draw('begin', `The row is piece ${stack[0]}. Put it on the stack.`)
        while (stack.length) {
          let x = stack.pop()
          const way = [x]
          while (x > 1) { const [a, b] = pieces[x - 2]; stack.push(b); x = a; way.push(x) }
          if (x === 1) where.push(row.length)
          row.push(x)
          before.push(before.at(-1) + x)
          if (short) yield draw([...(way.length > 1 ? ['split'] : []), 'write', ...(x ? ['one'] : [])], way.length > 1 ? `Piece ${way[0]} is opened${way.length > 2 ? `, and so is the first half again and again` : ''}. Its first digit is ${x}, and the other halves wait.` : `The digit ${x} lies on top. Write it down.`, { good: [row.length - 1] }, { now: [before.length - 1] })
        }
        if (!short) yield draw(['split', 'write', 'one'], `All ${row.length} digits are written down.`)
        for (const [verb, x] of calls) {
          out.push(verb === 'ones' ? before[x] : where[x - 1] ?? -1)
          yield draw(verb === 'ones' ? 'ones' : 'find', verb === 'ones' ? `\`ones(${x})\`: the note for place ${x} says ${before[x]}.` : where[x - 1] === undefined ? `\`find(${x})\`: there ${where.length === 1 ? 'is only 1 one' : `are only ${where.length} ones`}, so the answer is -1.` : `\`find(${x})\`: the ${nth(x)} one stands at place ${where[x - 1]}.`, verb === 'find' && where[x - 1] !== undefined ? { good: [where[x - 1]] } : {}, verb === 'ones' ? { good: [x] } : {})
        }
        return out
      },
      code: {
        python: `
class PackedRow:
    def __init__(self, pieces):
        self.before = [0]                        #@ begin
        self.where = []                          #@ begin
        stack = [len(pieces) + 1]                #@ begin
        while stack:
            x = stack.pop()
            while x > 1:
                x, b = pieces[x - 2]             #@ split
                stack.append(b)                  #@ split
            if x == 1:
                self.where.append(len(self.before) - 1)   #@ one
            self.before.append(self.before[-1] + x)   #@ write

    def ones(self, place):
        return self.before[place]                #@ ones

    def find(self, i):
        return self.where[i - 1] if i <= len(self.where) else -1   #@ find
`,
        js: `
class PackedRow {
  constructor(pieces) {
    this.before = [0];                           //@ begin
    this.where = [];                             //@ begin
    const stack = [pieces.length + 1];           //@ begin
    while (stack.length) {
      let x = stack.pop();
      while (x > 1) {
        stack.push(pieces[x - 2][1]);            //@ split
        x = pieces[x - 2][0];                    //@ split
      }
      if (x === 1) this.where.push(this.before.length - 1);   //@ one
      this.before.push(this.before[this.before.length - 1] + x);   //@ write
    }
  }
  ones(place) {
    return this.before[place];                   //@ ones
  }
  find(i) {
    return i <= this.where.length ? this.where[i - 1] : -1;   //@ find
  }
}
`,
        java: `
import java.util.*;

class PackedRow {
  private final List<Integer> before = new ArrayList<>(List.of(0));   //@ begin
  private final List<Integer> where = new ArrayList<>();   //@ begin

  PackedRow(int[][] pieces) {
    Deque<Integer> stack = new ArrayDeque<>(List.of(pieces.length + 1));   //@ begin
    while (!stack.isEmpty()) {
      int x = stack.pop();
      while (x > 1) {
        stack.push(pieces[x - 2][1]);            //@ split
        x = pieces[x - 2][0];                    //@ split
      }
      if (x == 1) where.add(before.size() - 1);   //@ one
      before.add(before.get(before.size() - 1) + x);   //@ write
    }
  }

  long ones(long place) {
    return before.get((int) place);              //@ ones
  }

  long find(long i) {
    return i <= where.size() ? where.get((int) i - 1) : -1;   //@ find
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PackedRow {
  vector<int> before = {0}, where;               //@ begin

 public:
  PackedRow(const vector<vector<int>>& pieces) {
    vector<int> stack = {(int)pieces.size() + 1};   //@ begin
    while (!stack.empty()) {
      int x = stack.back();
      stack.pop_back();
      while (x > 1) {
        stack.push_back(pieces[x - 2][1]);       //@ split
        x = pieces[x - 2][0];                    //@ split
      }
      if (x == 1) where.push_back(before.size() - 1);   //@ one
      before.push_back(before.back() + x);       //@ write
    }
  }

  long long ones(long long place) {
    return before[place];                        //@ ones
  }

  long long find(long long i) {
    return i <= (long long)where.size() ? where[i - 1] : -1;   //@ find
  }
};
`,
      },
    },
    {
      id: 'walk-down',
      name: 'Go down through the pairs',
      time: 'O(n + q · n)', space: 'O(n)', growth: false,
      cost: 'For n pairs and q calls. Lengths and ones take one addition for each pair. But a call goes down one piece at a time. If every piece is the one before with one more digit, that is 200,000 steps, and 20,000 calls make 4 billion.',
      idea: [
        'Two numbers for each piece are enough: how long it is and how many ones it has. Each is the sum of the two halves, so one pass through the pairs finds them all.',
        'To reach the k-th place, begin at the whole row. If the first half has k places or more, go on there. If not, take its length off k, remember its ones, and go on in the second half.',
        'The search for the i-th one goes the same way, only that now the ones decide and the places are remembered.',
      ],
      right: 'At every pair it is certain which half holds the place or the one that is looked for, because both halves are fully counted. Whatever lies left of the way is added as a whole. At the end a single digit is left, and everything before it was counted once.',
      use: 'When the halves are about equally long. Then even a trillion places are only 40 steps deep.',
      views: { table: { type: 'grid', look: 'table', label: 'pieces: halves, length, ones' }, row: { type: 'row', label: 'the row, which the program never sees' }, way: { type: 'intervals', label: 'pieces on the way down' } },
      *steps({ pieces, calls }) {
        const { length, ones } = measured(pieces), root = pieces.length + 1, digits = digitsOf(pieces), out = []
        const draw = (at, say, upTo, { way = [], tone = {}, vars = {}, mark, rows = {} } = {}) => ({ at, say, vars, table: { rows: pieces.slice(0, 8).map(([a, b], i) => [a, b, i < upTo ? length[i + 2] : '', i < upTo ? ones[i + 2] : '']), top: ['a', 'b', 'long', 'ones'], left: pieces.slice(0, 8).map((_, i) => String(i + 2)), tone: rows }, row: { cells: digits, tone: mark === undefined || mark >= digits.length ? {} : { good: [mark] } }, way: { bars: way.map(([x, from]) => [from, from + length[x], `piece ${x}`]), row: way.map((_, i) => i), tone } })
        yield draw('sizes', `Length and ones of each piece are the sums of its two halves. Piece ${root} has ${length[root]} places and ${ones[root]} ones.`, pieces.length)
        for (const [verb, v] of calls) {
          const w = verb === 'ones' ? 0 : 1, size = [length, ones][w], other = [length, ones][1 - w]
          if (w === 0 ? v === 0 : v > ones[root]) { out.push(w ? -1 : 0); yield draw(w ? 'few' : 'zero', w ? `\`find(${v})\`: the whole row has only ${ones[root]} ones. The answer is -1.` : '`ones(0)`: nothing stands before the first place. The answer is 0.', pieces.length); continue }
          let x = root, k = v, total = 0, from = 0
          const way = [[x, 0]], turns = []
          while (x > 1) {
            const [a, b] = pieces[x - 2]
            if (k <= size[a]) { turns.push('first'); x = a } else { turns.push('second'); k -= size[a]; total += other[a]; from += length[a]; x = b }
            way.push([x, from])
          }
          const answer = w ? total : total + x, steps = way.length - 1
          out.push(answer)
          yield draw([...new Set(turns)], `\`${verb}(${v})\`: ${w ? `to the ${nth(v)} one, by the ones` : `to the ${nth(v)} place, by the lengths`}, go down from piece to piece: ${steps} ${steps === 1 ? 'step' : 'steps'}, and ${turns.filter((t) => t === 'second').length} of them into a second half.`, pieces.length, { way: way.slice(-8), tone: { now: [Math.min(7, way.length - 1)] }, mark: from })
          yield draw('digit', w ? `The lengths of all first halves that were passed make ${total}. That is the place of this one.` : `The first halves that were passed have ${many(total, 'one')}, and the digit at the end is ${x}. So the answer is ${answer}.`, pieces.length, { way: way.slice(-8), tone: { good: [Math.min(7, way.length - 1)] }, mark: from })
        }
        return out
      },
      code: {
        python: `
class PackedRow:
    def __init__(self, pieces):
        self.pieces = pieces
        self.size = [[1, 1], [0, 1]]             #@ sizes
        for a, b in pieces:
            for size in self.size:
                size.append(size[a] + size[b])   #@ sizes

    def ones(self, place):
        return self.walk(place, 0) if place > 0 else 0   #@ zero

    def find(self, i):
        return self.walk(i, 1) if i <= self.size[1][-1] else -1   #@ few

    def walk(self, k, w):
        size, other = self.size[w], self.size[1 - w]
        x, total = len(size) - 1, 0
        while x > 1:
            a, b = self.pieces[x - 2]
            if k <= size[a]:
                x = a                            #@ first
            else:
                k -= size[a]                     #@ second
                total += other[a]                #@ second
                x = b                            #@ second
        return total + x if w == 0 else total    #@ digit
`,
        js: `
class PackedRow {
  constructor(pieces) {
    this.pieces = pieces;
    this.size = [[1, 1], [0, 1]];                //@ sizes
    for (const [a, b] of pieces) {
      for (const size of this.size) size.push(size[a] + size[b]);   //@ sizes
    }
  }
  ones(place) {
    return place > 0 ? this.walk(place, 0) : 0;   //@ zero
  }
  find(i) {
    return i <= this.size[1][this.pieces.length + 1] ? this.walk(i, 1) : -1;   //@ few
  }
  walk(k, w) {
    const size = this.size[w], other = this.size[1 - w];
    let x = size.length - 1, total = 0;
    while (x > 1) {
      const pair = this.pieces[x - 2], a = pair[0];
      if (k <= size[a]) x = a;                   //@ first
      else {
        k -= size[a];                            //@ second
        total += other[a];                       //@ second
        x = pair[1];                             //@ second
      }
    }
    return w === 0 ? total + x : total;          //@ digit
  }
}
`,
        java: `
class PackedRow {
  private final int[][] pieces;
  private final long[][] size;
  private final int top;

  PackedRow(int[][] pieces) {
    this.pieces = pieces;
    top = pieces.length + 1;
    size = new long[2][top + 1];
    size[0][0] = size[0][1] = size[1][1] = 1;    //@ sizes
    for (int x = 2; x <= top; x++) {
      int a = pieces[x - 2][0], b = pieces[x - 2][1];
      for (long[] s : size) s[x] = s[a] + s[b];   //@ sizes
    }
  }

  long ones(long place) {
    return place > 0 ? walk(place, 0) : 0;       //@ zero
  }

  long find(long i) {
    return i <= size[1][top] ? walk(i, 1) : -1;   //@ few
  }

  private long walk(long k, int w) {
    long total = 0;
    int x = top;
    while (x > 1) {
      int a = pieces[x - 2][0];
      if (k <= size[w][a]) x = a;                //@ first
      else {
        k -= size[w][a];                         //@ second
        total += size[1 - w][a];                 //@ second
        x = pieces[x - 2][1];                    //@ second
      }
    }
    return w == 0 ? total + x : total;           //@ digit
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PackedRow {
  vector<vector<int>> pieces;
  vector<long long> size[2];

  long long walk(long long k, int w) {
    long long total = 0;
    int x = pieces.size() + 1;
    while (x > 1) {
      int a = pieces[x - 2][0];
      if (k <= size[w][a]) x = a;                //@ first
      else {
        k -= size[w][a];                         //@ second
        total += size[1 - w][a];                 //@ second
        x = pieces[x - 2][1];                    //@ second
      }
    }
    return w == 0 ? total + x : total;           //@ digit
  }

 public:
  PackedRow(const vector<vector<int>>& pieces) : pieces(pieces) {
    size[0] = {1, 1};                            //@ sizes
    size[1] = {0, 1};                            //@ sizes
    for (const auto& p : pieces) {
      for (auto& s : size) s.push_back(s[p[0]] + s[p[1]]);   //@ sizes
    }
  }

  long long ones(long long place) {
    return place > 0 ? walk(place, 0) : 0;       //@ zero
  }

  long long find(long long i) {
    return i <= size[1].back() ? walk(i, 1) : -1;   //@ few
  }
};
`,
      },
    },
    {
      id: 'leaps',
      name: 'Leap along the longer halves',
      time: 'O(n + q · log n · log L)', space: 'O(n)', growth: false,
      cost: 'For n pairs, q calls and a row of L places. A call goes into a shorter half at most 40 times, and between two of these it takes some leaps, at most about 35. Mostly it is far less, as long ways and many shorter halves do not go together.',
      idea: [
        'Call the longer half of a piece its heir. Going into the other half at least halves the length. So that happens at most 40 times, even with a trillion places. Everything else is going from heir to heir.',
        'Each piece has just one heir, so there is one way down from it, always from heir to heir, to a digit. Turned round, all these ways are two trees that grow out of the digits 0 and 1, and the heir is the parent.',
        'Note for each piece its `lead`: how many places, and how many ones, it has before that digit. If y lies on the way of x, it begins at lead[x] - lead[y] in x. So one subtraction says whether the k-th place lies in y.',
        'Now leap as in a tree: each piece knows its heir and one piece farther down the way. If the place still lies in the far one, leap there, otherwise try the heir. If that fails too, go into the shorter half.',
      ],
      right: 'Each piece on the way lies inside the one before it. So if the place lies in the far one, it lies in all that were passed over, and the plain walk would have gone the same way. The far pieces are chosen so that their distances grow like 1, 3, 7, 15, which makes each way down take a number of leaps that grows only with the logarithm of its length.',
      use: 'When texts or rows are packed by joining, and you want to read any place without unpacking. Each sum over a stretch can be found like this.',
      views: { table: { type: 'grid', look: 'table', label: 'pieces: halves, length, ones, heir, leap' }, row: { type: 'row', label: 'the row, which the program never sees' }, way: { type: 'intervals', label: 'heirs of the piece, one below the other' } },
      *steps({ pieces, calls }) {
        const { length, ones } = measured(pieces), root = pieces.length + 1, digits = digitsOf(pieces), out = [], heir = [0, 1], jump = [0, 1], depth = [0, 0], lead = [[0, 0], [0, 0]], sizes = [length, ones]
        for (const [a, b] of pieces) {
          const h = length[a] >= length[b] ? a : b, j = jump[h]
          heir.push(h)
          lead.forEach((l, w) => l.push(l[h] + (h === a ? 0 : sizes[w][a])))
          jump.push(depth[h] - depth[j] === depth[j] - depth[jump[j]] ? jump[j] : h)
          depth.push(depth[h] + 1)
        }
        const heirs = (x, from) => { const list = [[x, from]]; while (x > 1) { const y = heir[x]; from += lead[0][x] - lead[0][y]; x = y; list.push([x, from]) } return list }
        const draw = (at, say, { way = [], now, seen = [], vars = {}, mark, rows = {}, end } = {}) => {
          const shown = way.slice(0, 9), at1 = shown.findIndex(([x]) => x === now), past = shown.flatMap(([x], i) => (i < at1 && !seen.includes(x) ? [i] : []))
          return { at, say, vars, table: { rows: pieces.slice(0, 8).map(([a, b], i) => [a, b, length[i + 2], ones[i + 2], heir[i + 2], jump[i + 2]]), top: ['a', 'b', 'long', 'ones', 'heir', 'leap'], left: pieces.slice(0, 8).map((_, i) => String(i + 2)), tone: rows }, row: { cells: digits, tone: mark === undefined || mark >= digits.length ? {} : { good: [mark] } }, way: { bars: shown.map(([x, from]) => [from, from + length[x], `piece ${x}`]), row: shown.map((_, i) => i), tone: { ...(at1 < 0 ? {} : { [end ? 'good' : 'now']: [at1] }), pair: shown.flatMap(([x], i) => (i < at1 && seen.includes(x) ? [i] : [])), gone: past } } }
        }
        const col = (c) => range(0, Math.min(8, pieces.length)).map((i) => [i, c])
        yield draw(['sizes', 'heir'], 'For each piece: its length, its ones, and as its heir the longer of the two halves.', { rows: { now: col(4) } })
        yield draw(['leap'], `And one leap farther along the heirs, sometimes only to the heir itself. From piece ${root} the heirs lead down to a digit.`, { way: heirs(root, 0), rows: { now: col(5) } })
        for (const [verb, v] of calls) {
          const w = verb === 'ones' ? 0 : 1, size = sizes[w], other = sizes[1 - w], unit = w ? 'one' : 'place'
          if (w === 0 ? v === 0 : v > ones[root]) { out.push(w ? -1 : 0); yield draw(w ? 'few' : 'zero', w ? `\`find(${v})\`: the whole row has only ${ones[root]} ones. The answer is -1.` : '`ones(0)`: nothing stands before the first place. The answer is 0.'); continue }
          let x = root, k = v, total = 0, from = 0, way = heirs(root, 0), seen = []
          yield draw([], `\`${verb}(${v})\`: ${w ? `look for the ${nth(v)} one` : `go to the ${nth(v)} place and count the ones up to there`}. Begin with the whole row, piece ${x}.`, { way, now: x })
          while (x > 1) {
            const fits = (y) => { const skip = lead[w][x] - lead[w][y]; return skip < k && k <= skip + size[y] }
            const was = x, y = fits(jump[x]) ? jump[x] : fits(heir[x]) ? heir[x] : -1
            if (y >= 0) {
              const far = y === jump[x], skip = lead[w][x] - lead[w][y], over = depth[x] - depth[y] - 1
              seen.push(x)
              total += lead[1 - w][x] - lead[1 - w][y]
              k -= skip
              from += lead[0][x] - lead[0][y]
              x = y
              yield draw(['far', ...(far ? [] : ['near']), 'go'], `${far ? `The leap from piece ${was} leads to piece ${y}. ${w ? 'The one we want' : 'The place'} lies in it${over ? `, so ${many(over, 'piece')} can be passed over` : ''}.` : `The leap from ${was} goes too far, but ${w ? 'the one we want' : 'the place'} still lies in the heir, piece ${y}.`} In there it is the ${nth(k)} ${unit}.`, { way, now: x, seen, end: x < 2, mark: x < 2 ? from : undefined })
              continue
            }
            const [a, b] = pieces[x - 2], first = k <= size[a], left = length[x]
            if (first) x = a
            else { k -= size[a]; total += other[a]; from += length[a]; x = b }
            way = heirs(x, from)
            seen = []
            yield draw(['far', 'near', first ? 'first' : 'second'], `Piece ${was} holds it, but its heir does not. So it is in the shorter half, piece ${x}: ${many(length[x], 'place')} instead of ${left}. There it is the ${nth(k)} ${unit}.`, { way, now: x, end: x < 2, mark: x < 2 ? from : undefined })
          }
          const answer = w ? total : total + x
          out.push(answer)
          yield draw('digit', w ? `Before this digit ${total === 1 ? '1 place was' : `${total} places were`} passed, so the answer is ${total}.` : `Before this digit ${total === 1 ? '1 one was' : `${total} ones were`} passed, and the digit is ${x}. So the answer is ${answer}.`, { way, now: x, seen, end: true, mark: from })
        }
        return out
      },
      code: {
        python: `
class PackedRow:
    def __init__(self, pieces):
        self.pieces = pieces
        self.size = [[1, 1], [0, 1]]             #@ sizes
        self.lead = [[0, 0], [0, 0]]
        self.heir, self.leap, depth = [0, 1], [0, 1], [0, 0]
        for a, b in pieces:
            h = a if self.size[0][a] >= self.size[0][b] else b   #@ heir
            for size, lead in zip(self.size, self.lead):
                lead.append(lead[h] if h == a else lead[h] + size[a])   #@ heir
                size.append(size[a] + size[b])   #@ sizes
            j = self.leap[h]
            far = depth[h] - depth[j] == depth[j] - depth[self.leap[j]]   #@ leap
            self.leap.append(self.leap[j] if far else h)   #@ leap
            self.heir.append(h)                  #@ heir
            depth.append(depth[h] + 1)

    def ones(self, place):
        return self.walk(place, 0) if place > 0 else 0   #@ zero

    def find(self, i):
        return self.walk(i, 1) if i <= self.size[1][-1] else -1   #@ few

    def walk(self, k, w):
        size, other, lead = self.size[w], self.size[1 - w], self.lead[w]
        x, total = len(size) - 1, 0
        while x > 1:
            y = self.leap[x]
            skip = lead[x] - lead[y]             #@ far
            if not skip < k <= skip + size[y]:   #@ far
                y = self.heir[x]                 #@ near
                skip = lead[x] - lead[y]         #@ near
            if skip < k <= skip + size[y]:
                total += self.lead[1 - w][x] - self.lead[1 - w][y]   #@ go
                k, x = k - skip, y               #@ go
                continue
            a, b = self.pieces[x - 2]
            if k <= size[a]:
                x = a                            #@ first
            else:
                total += other[a]                #@ second
                k, x = k - size[a], b            #@ second
        return total + x if w == 0 else total    #@ digit
`,
        js: `
class PackedRow {
  constructor(pieces) {
    this.pieces = pieces;
    this.size = [[1, 1], [0, 1]];                //@ sizes
    this.lead = [[0, 0], [0, 0]];
    this.heir = [0, 1];
    this.leap = [0, 1];
    const depth = [0, 0], { size, lead, leap } = this;
    for (const [a, b] of pieces) {
      const h = size[0][a] >= size[0][b] ? a : b;   //@ heir
      for (let w = 0; w < 2; w++) {
        lead[w].push(h === a ? lead[w][h] : lead[w][h] + size[w][a]);   //@ heir
        size[w].push(size[w][a] + size[w][b]);   //@ sizes
      }
      const j = leap[h], far = depth[h] - depth[j] === depth[j] - depth[leap[j]];   //@ leap
      leap.push(far ? leap[j] : h);              //@ leap
      this.heir.push(h);                         //@ heir
      depth.push(depth[h] + 1);
    }
  }
  ones(place) {
    return place > 0 ? this.walk(place, 0) : 0;   //@ zero
  }
  find(i) {
    return i <= this.size[1][this.pieces.length + 1] ? this.walk(i, 1) : -1;   //@ few
  }
  walk(k, w) {
    const size = this.size[w], lead = this.lead[w], other = this.lead[1 - w];
    let x = size.length - 1, total = 0;
    while (x > 1) {
      let y = this.leap[x], skip = lead[x] - lead[y];   //@ far
      if (k <= skip || k > skip + size[y]) {     //@ far
        y = this.heir[x];                        //@ near
        skip = lead[x] - lead[y];                //@ near
      }
      if (k > skip && k <= skip + size[y]) {
        total += other[x] - other[y];            //@ go
        k -= skip;                               //@ go
        x = y;                                   //@ go
        continue;
      }
      const [a, b] = this.pieces[x - 2];
      if (k <= size[a]) x = a;                   //@ first
      else {
        total += this.size[1 - w][a];            //@ second
        k -= size[a];                            //@ second
        x = b;                                   //@ second
      }
    }
    return w === 0 ? total + x : total;          //@ digit
  }
}
`,
        java: `
class PackedRow {
  private final int[][] pieces;
  private final int top;
  private final long[][] size, lead;
  private final int[] heir, leap;

  PackedRow(int[][] pieces) {
    this.pieces = pieces;
    top = pieces.length + 1;
    size = new long[2][top + 1];
    lead = new long[2][top + 1];
    heir = new int[top + 1];
    leap = new int[top + 1];
    int[] depth = new int[top + 1];
    size[0][0] = size[0][1] = size[1][1] = 1;    //@ sizes
    heir[1] = leap[1] = 1;
    for (int x = 2; x <= top; x++) {
      int a = pieces[x - 2][0], b = pieces[x - 2][1];
      int h = size[0][a] >= size[0][b] ? a : b;   //@ heir
      heir[x] = h;                               //@ heir
      for (int w = 0; w < 2; w++) {
        lead[w][x] = h == a ? lead[w][h] : lead[w][h] + size[w][a];   //@ heir
        size[w][x] = size[w][a] + size[w][b];    //@ sizes
      }
      int j = leap[h];
      boolean far = depth[h] - depth[j] == depth[j] - depth[leap[j]];   //@ leap
      leap[x] = far ? leap[j] : h;               //@ leap
      depth[x] = depth[h] + 1;
    }
  }

  long ones(long place) {
    return place > 0 ? walk(place, 0) : 0;       //@ zero
  }

  long find(long i) {
    return i <= size[1][top] ? walk(i, 1) : -1;   //@ few
  }

  private long walk(long k, int w) {
    long total = 0;
    int x = top;
    while (x > 1) {
      int y = leap[x];                           //@ far
      long skip = lead[w][x] - lead[w][y];       //@ far
      if (k <= skip || k > skip + size[w][y]) {   //@ far
        y = heir[x];                             //@ near
        skip = lead[w][x] - lead[w][y];          //@ near
      }
      if (k > skip && k <= skip + size[w][y]) {
        total += lead[1 - w][x] - lead[1 - w][y];   //@ go
        k -= skip;                               //@ go
        x = y;                                   //@ go
        continue;
      }
      int a = pieces[x - 2][0];
      if (k <= size[w][a]) x = a;                //@ first
      else {
        total += size[1 - w][a];                 //@ second
        k -= size[w][a];                         //@ second
        x = pieces[x - 2][1];                    //@ second
      }
    }
    return w == 0 ? total + x : total;           //@ digit
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class PackedRow {
  vector<vector<int>> pieces;
  vector<long long> size[2], lead[2];
  vector<int> heir = {0, 1}, leap = {0, 1};

  long long walk(long long k, int w) {
    long long total = 0;
    int x = pieces.size() + 1;
    while (x > 1) {
      int y = leap[x];                           //@ far
      long long skip = lead[w][x] - lead[w][y];   //@ far
      if (k <= skip || k > skip + size[w][y]) {   //@ far
        y = heir[x];                             //@ near
        skip = lead[w][x] - lead[w][y];          //@ near
      }
      if (k > skip && k <= skip + size[w][y]) {
        total += lead[1 - w][x] - lead[1 - w][y];   //@ go
        k -= skip;                               //@ go
        x = y;                                   //@ go
        continue;
      }
      int a = pieces[x - 2][0];
      if (k <= size[w][a]) x = a;                //@ first
      else {
        total += size[1 - w][a];                 //@ second
        k -= size[w][a];                         //@ second
        x = pieces[x - 2][1];                    //@ second
      }
    }
    return w == 0 ? total + x : total;           //@ digit
  }

 public:
  PackedRow(const vector<vector<int>>& pieces) : pieces(pieces) {
    size[0] = {1, 1};                            //@ sizes
    size[1] = {0, 1};                            //@ sizes
    lead[0] = lead[1] = {0, 0};
    vector<int> depth = {0, 0};
    for (const auto& p : pieces) {
      int a = p[0], b = p[1], h = size[0][a] >= size[0][b] ? a : b;   //@ heir
      for (int w = 0; w < 2; w++) {
        lead[w].push_back(h == a ? lead[w][h] : lead[w][h] + size[w][a]);   //@ heir
        size[w].push_back(size[w][a] + size[w][b]);   //@ sizes
      }
      int j = leap[h];
      bool far = depth[h] - depth[j] == depth[j] - depth[leap[j]];   //@ leap
      leap.push_back(far ? leap[j] : h);         //@ leap
      heir.push_back(h);                         //@ heir
      depth.push_back(depth[h] + 1);
    }
  }

  long long ones(long long place) {
    return place > 0 ? walk(place, 0) : 0;       //@ zero
  }

  long long find(long long i) {
    return i <= size[1].back() ? walk(i, 1) : -1;   //@ few
  }
};
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts the place itself as well', js: flaw(['ones(place) {\n    let x = this.length.length - 1, before = 0, k = place;', 'ones(place) {\n    let x = this.length.length - 1, before = 0, k = place + 1;'], ['if (k === this.length[x])', 'if (k >= this.length[x])']) },
    { name: 'Counts the ones from 0', js: flaw(['if (i > this.count[x]) return -1;', 'if (++i > this.count[x]) return -1;']) },
    { name: 'Puts the second piece in front', js: flaw(['const [a, b] = this.pieces[x - 2];\n      if (k', 'const [b, a] = this.pieces[x - 2];\n      if (k'], ['const [a, b] = this.pieces[x - 2];\n      if (i', 'const [b, a] = this.pieces[x - 2];\n      if (i']) },
    { name: 'Does not take the first half off', js: flaw(['k -= this.length[a]; before', 'before'], ['i -= this.count[a]; place', 'place']) },
    { name: 'Looks at the length when it searches a one', js: flaw(['if (i <= this.count[a])', 'if (i <= this.length[a])']) },
    { name: 'Does not notice that there are too few ones', js: flaw(['if (i > this.count[x]) return -1;', '']) },
    { name: 'Keeps the lengths in 32 bits', js: flaw(['this.length.push(this.length[a] + this.length[b])', 'this.length.push((this.length[a] + this.length[b]) | 0)']) },
  ],
  mistakes: [
    { title: 'One place too many', text: '“Before the place” does not include it. If `ones(place)` also counts the digit at the place, it is too large whenever a one stands there. Try the two smallest cases: `ones(0)` is always 0, and `ones(1)` depends on the first digit only.', wrong: 'Counts the place itself as well', shows: { pieces: [[1, 0], [0, 2]], calls: [['ones', 1]] } },
    { title: 'Keeping the old number in the second half', text: 'Going on into the second half, the k-th place of the piece is no longer the k-th place of that half. Take off what the first half has, and add its other number to the answer.', wrong: 'Does not take the first half off', shows: { pieces: [[1, 0], [2, 2], [3, 3]], calls: [['ones', 5]] } },
    { title: 'Letting the length decide for both', text: 'For a place the lengths say which half is right, for the i-th one the ones say it. A long first half full of zeros has room for the place, but not the one you look for.', wrong: 'Looks at the length when it searches a one', shows: { pieces: [[0, 0], [2, 1]], calls: [['find', 1]] } },
    { title: 'Lengths in 32 bits', text: 'After 31 doublings the length no longer fits into an `int`. In C++ and Java it turns negative without a word, and every comparison after that is wrong. Use 64 bits for lengths, ones and places.' },
  ],
  questions: [
    { q: 'Where are rows packed like this?', a: 'Many packing programs look for pairs that come up again and again, give each a new name, and repeat that. What is left is a list of pairs like this one. Texts with many repeats, such as versions of one file, shrink to a small part of their length.' },
    { q: 'Could the halves be made equally long first?', a: 'Yes. There are ways to rewrite the pairs so that the row is only about 1.5 · log L pieces deep, with somewhat more pairs. Then the plain walk down is quick enough. Leaping leaves the pairs as they are and takes less code.' },
    { q: 'Why is the heir the longer half, and not the one with more ones?', a: 'Because the proof rests on halving the length. That also bounds the search for the i-th one: each time it leaves the heirs, at most half of the places are left, whatever the ones do. And in a row of almost nothing but zeros, most halves have equally many ones, namely none. Then they do not tell you at all which way is the long one.' },
    { q: 'How does one leap for each piece reach any distance quickly?', a: 'The leap is twice as long as before whenever the last two were equally long, otherwise it is just 1. So every piece has long leaps soon behind it. You take a leap if it does not go too far, and otherwise a single step. That needs at most about two to three times the logarithm of the distance.' },
    { q: 'What if the row itself fits into memory?', a: 'Then keep it as bits, 64 in a word, with totals for every block of words. That costs a few hundredths of extra room, and both questions are answered with two looks and a count inside of one word. This is what rank and select usually mean.' },
  ],
  related: ['k-th-node-above', 'decode-nested-repeats', 'how-many-ones-in-base-two', 'the-k-th-number-still-in-the-row', 'count-a-word-inside-a-text-that-grows-by-joining'],
}
