const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const TOP = 4294967295
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The product of this game, by halves. Below 2 it is the usual one
const product = (a, b, half = 16) => {
  if (a < 2 || b < 2) return a * b
  const small = 2 ** half - 1, h = half >> 1, a1 = a >>> half, a0 = (a & small) >>> 0, b1 = b >>> half, b0 = (b & small) >>> 0
  const top = product(a1, b1, h), low = product(a0, b0, h), all = product((a1 ^ a0) >>> 0, (b1 ^ b0) >>> 0, h)
  return (((all ^ low) << half) | (low ^ product(top, 2 ** (half - 1), h))) >>> 0
}
// 16 free bits at the even places, and all odd ones set: no pair of bits is ever below 2
const full = (v) => { let x = 0xAAAAAAAA; for (let j = 0; j < 16; j++) if ((v >>> j) & 1) x |= 1 << (2 * j); return x >>> 0 }
const only = (rows, places) => { const seen = new Set(), keep = rows.map((x, i) => !seen.has(`${x},${places[i]}`) && !!seen.add(`${x},${places[i]}`)); return { rows: rows.filter((_, i) => keep[i]), places: places.filter((_, i) => keep[i]) } }
const LIT = { type: 'row', label: 'open umbrellas: row and place' }
const pairs = (rows, places, tone = {}) => ({ cells: rows.map((x, i) => `${x}, ${places[i]}`), tone })
// The beach with row 0 at the bottom
const beach = (high, wide, open, tone = {}) => ({ rows: upTo(high).map((i) => upTo(wide).map((c) => (open.some(([x, y]) => x === high - 1 - i && y === c) ? '*' : ''))), left: upTo(high).map((i) => String(high - 1 - i)), top: upTo(wide).map(String), tone: Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, v.map(([x, y]) => [high - 1 - x, y])])) })

export default {
  rank: 23037,
  title: 'Turn the corners of a rectangle',
  also: ['turning corners', 'nim product', 'nim multiplication', 'coin turning game in two dimensions', 'field of nimbers'],
  level: 'very hard',
  sections: ['bits', 'number-theory'],
  parts: { games: 'positions' },
  tags: ['game theory', 'bit tricks', 'recursion', 'memoization'],
  topics: [],
  about: 'Each move opens or closes four umbrellas on a beach, the corners of a rectangle. Which one do you turn before the game so that you win?',

  task: [
    'On the beach of a computer game stand umbrellas in more than four billion rows, and as many in each row. Rows are counted from 0 at the water, places from 0 at the pier. The umbrella in row `rows[i]` at place `places[i]` is open, and all others are closed.',
    'Two players take turns. A move picks an open umbrella and any umbrella that stands nearer to the water **and** nearer to the pier. These two are opposite corners of a rectangle, and all four umbrellas at its corners are turned: open ones are closed, and closed ones are opened. Whoever cannot move loses.',
    'Before the game you have to turn exactly one umbrella in row 1. Then your opponent begins, and both play perfectly. Return the place of the umbrella you turn so that you win.',
  ],
  call: {
    name: 'press',
    takes: {
      rows: { type: 'long[]', label: 'Rows of the open umbrellas', min: 0, max: TOP, least: 1, upTo: 300000, most: 6 },
      places: { type: 'long[]', label: 'Their places in the row', min: 0, max: TOP, least: 1, upTo: 300000, most: 6 },
    },
    gives: 'long',
    valid: ({ rows, places }) => (rows.length !== places.length ? 'Each open umbrella needs a row and a place in it.' : only(rows, places).rows.length < rows.length ? 'Each open umbrella stands in the lists only once.' : undefined),
  },
  examples: [
    { in: { rows: [2], places: [2] }, out: 3, why: 'You open the one at place 3 in row 1. Now two umbrellas are open, and for each move of the other player with one of them you have an answer. With any other umbrella the other player wins.' },
    { in: { rows: [2, 1, 3], places: [2, 3, 1] }, out: 3, why: 'This umbrella is open already, so you close it. Place 2 in row 2 and place 1 in row 3 are left, and they balance each other.' },
    { in: { rows: [0, 5], places: [4, 0] }, out: 0, why: 'Nothing is nearer to the water than row 0, and nothing nearer to the pier than place 0. So nobody can move, and place 0 in row 1 does not change that.' },
    { in: { rows: [4, 2], places: [4, 5] }, out: 12, why: 'The umbrella in row 4 is worth as much as place 6 in row 1, the one in row 2 as much as place 10. 6 and 10 joined with XOR are 12.' },
  ],
  limits: [
    { is: '1 to 300,000 open umbrellas, all different', so: 'For each umbrella only a few dozen operations are possible. More than a thousand are too many in this number.' },
    { is: 'Rows and places from 0 to 4,294,967,295', so: 'These are all numbers of 32 bits. A table of the beach is out of the question, and in some languages the highest bit turns a number negative.' },
  ],
  hints: [
    'Every open umbrella can be seen as a game of its own, and the worths are joined with XOR. Work out the worths of a small corner of the beach. What do row 0 and row 1 look like, and what is 2 with 2 worth?',
    'The table is a kind of product. It keeps the law a · (b XOR c) = (a · b) XOR (a · c). And for 2, 4, 16, 256 and 65536 two things hold: with a smaller number the product is the usual one, and F · F is F XOR F / 2.',
    'So cut both numbers into an upper and a lower half and multiply the parts. Then use the law once more: all umbrellas whose row has a certain bit can be joined before you multiply at all.',
  ],
  asks: {
    views: { beach: { type: 'grid', label: 'the beach, row 0 at the water, * is open' } },
    *steps({ rows, places }) {
      const start = rows.map((x, i) => [x, places[i]]), wide = 4, high = 3
      const show = (say, open, tone) => ({ say, beach: beach(high, wide, open, tone) })
      yield show('The first rows at the water. The umbrella in row 2 at place 2 is open.', start, { now: start })
      yield show('A move picks an open umbrella and one nearer to the water and to the pier, such as place 1 in row 0.', start, { now: [[2, 2]], pair: [[0, 1]] })
      yield show('All four corners are turned. One umbrella is closed, and three are open now.', [[0, 1], [0, 2], [2, 1]], { gone: [[2, 2]], now: [[0, 1], [0, 2], [2, 1]] })
      yield show('But before the first move you turn one umbrella in row 1. You choose place 3.', [...start, [1, 3]], { good: [[1, 3]] })
      yield show('The other player picks place 3 and, in row 0, place 0. That opens place 0 in row 1, which can do nothing.', [[2, 2], [1, 0], [0, 3], [0, 0]], { now: [[1, 0], [0, 3], [0, 0]], gone: [[1, 3]] })
      yield show('You pick row 2, place 2 and row 0, place 0. Now all open ones are in row 0 or at place 0, and nobody can move.', [[1, 0], [0, 3], [0, 2], [2, 0]], { good: [[0, 2], [2, 0]], gone: [[2, 2], [0, 0]] })
      yield show('The other player is to move and loses. Only place 3 brings that about in every case. Return 3.', [...start, [1, 3]], { good: [[1, 3]] })
    },
  },
  hidden: [
    { name: 'At the edge', in: { rows: [0, 7, 0], places: [0, 0, 3] }, breaks: 'Counting rows and places from 1. In row 0 and at place 0 no umbrella is worth anything, so the answer is 0.', catches: ['Counts rows and places from 1'] },
    { name: 'All in row 1', in: { rows: [1, 1, 1], places: [5, 12, 9] }, breaks: 'A wrong worth for row 1. There each umbrella is worth the number of its place, so they are joined with XOR.' },
    { name: 'The same square twice as large', in: { rows: [8], places: [8] }, breaks: 'Stopping the cutting too early. 8 is 4 times 2 in this product, so 8 · 8 is 6 · 3 and not 64.', catches: ['Takes the usual product'] },
    { name: 'A small corner of the beach', in: { rows: [3, 6, 5, 7, 2], places: [7, 6, 3, 1, 6] }, breaks: 'Learning the table for numbers up to 3 and guessing the rest. From 4 on the next larger square begins.', catches: ['Takes the usual product', 'Joins the row and the place', 'Multiplies bits without folding back'] },
    { name: 'Two that balance', in: { rows: [4, 1, 9, 11], places: [4, 6, 11, 9] }, breaks: 'Losing one of two equal worths. Row and place may be exchanged, so these pairs cancel out.' },
    { name: 'The highest bit twice', size: 1, make: () => ({ rows: [2147483648], places: [2147483648] }), breaks: 'Calculating with a sign. The highest bit has to be folded back five times, at 65536, 256, 16, 4 and 2.', catches: ['worth-of-each-umbrella', 'Takes the usual product', 'Forgets the half at F times F'] },
    { name: 'The largest numbers', size: 1, make: () => ({ rows: [TOP, TOP - 1, 65536], places: [TOP, 65535, 65536] }), breaks: 'Numbers that do not fit. Here every bit is set, and the result has 32 bits as well.', catches: ['worth-of-each-umbrella'] },
    { name: 'A thousand umbrellas, by chance', size: 1000, make: 'random', breaks: 'A table of the beach. The umbrellas stand anywhere among billions of rows.', catches: ['worth-of-each-umbrella', 'Multiplies bits without folding back'] },
    { name: 'Most umbrellas, all far out', size: 300000, make: 'worst', breaks: 'Multiplying for each umbrella. Every pair of bits is 2 or 3 here, so each product is cut into small ones down to the last bit.', catches: ['worth-of-each-umbrella', 'cut-into-halves: python'], near: ['cut-into-halves: js, java, cpp'] },
  ],
  random: (r, n) => (n ? only(r.ints(n, 0, TOP), r.ints(n, 0, TOP)) : only(...((k) => [r.ints(k, 0, 7), r.ints(k, 0, 7)])(r.int(1, 5)))),
  worst: (n) => ({ rows: upTo(n).map((i) => full(i & 65535)), places: upTo(n).map((i) => full((i * 40503 + (i >>> 16)) & 65535)) }),

  approaches: [
    {
      id: 'worth-of-each-umbrella',
      name: 'Work out the worths one by one',
      time: 'O(x² · y²)', space: 'O(x · y)', growth: false,
      cost: 'x and y are the largest row and place. For each of the x · y umbrellas before them, all rectangles are tried, and there are up to x · y of those again.',
      idea: [
        'If several umbrellas are open, the game is a sum of games with one open umbrella each. One that is turned twice is closed again, and two equal worths joined with XOR are 0, so that fits together.',
        'A move with the umbrella (x, y), row x and place y, and the corner (a, b) leaves three open umbrellas: (a, y), (x, b) and (a, b). Their worths joined with XOR are the worth of this move. The worth of (x, y) is the smallest number that no move has.',
        'In row 1 the umbrella at place y is worth exactly y. So join the worths of all open umbrellas, and turn the one in row 1 whose place is this number. Then everything together is worth 0, and who begins loses.',
      ],
      right: 'A position worth 0 has only moves to positions that are not worth 0, and from every other position some move leads to 0. Each umbrella in row 1 has another worth, from 0 upwards without gaps. So exactly one of them brings the whole to 0.',
      use: 'To see the table of worths and to find its laws. It ends at about 100 rows.',
      views: { worths: { type: 'grid', label: 'worths, one line for each row' }, open: LIT },
      *steps({ rows, places }) {
        const high = Math.max(...rows) + 1, wide = Math.max(...places) + 1, table = upTo(high).map((x) => upTo(wide).map((y) => (x && y ? '' : 0)))
        const show = (tone = {}) => ({ rows: table.map((r) => [...r]), left: upTo(high).map(String), top: upTo(wide).map(String), tone })
        yield { at: 'edge', say: 'Row 0 and place 0 are worth nothing, since no rectangle goes out from there.', vars: {}, worths: show(), open: pairs(rows, places) }
        let total = 0
        function* worth(x, y) {
          if (table[x][y] !== '') return table[x][y]
          const seen = new Set()
          for (let a = 0; a < x; a++) for (let b = 0; b < y; b++) seen.add((yield* worth(a, y)) ^ (yield* worth(x, b)) ^ (yield* worth(a, b)))
          let v = 0
          while (seen.has(v)) v++
          table[x][y] = v
          const found = [...seen].sort((p, q) => p - q)
          yield { at: 'missing', say: `Row ${x}, place ${y}: the moves reach ${found.length > 7 ? `${found.slice(0, 6).join(', ')} and more` : sayAll(found)}. The smallest number that is missing is ${v}.`, vars: { x, y, value: v }, worths: show({ now: [[x, y]] }), open: pairs(rows, places) }
          return v
        }
        for (let i = 0; i < rows.length; i++) {
          const w = yield* worth(rows[i], places[i])
          total ^= w
          yield { at: 'join', say: `The open umbrella in row ${rows[i]} at place ${places[i]} is worth ${w}. Joined with XOR that makes ${total}.`, vars: { total }, worths: show({ good: [[rows[i], places[i]]] }), open: pairs(rows, places, { now: [i] }) }
        }
        yield { at: 'end', say: `Place ${total} in row 1 is worth ${total} as well. Return ${total}.`, vars: { total }, worths: show(), open: pairs(rows, places) }
        return total
      },
      code: {
        python: `
def press(rows, places):
    known = {}

    def worth(x, y):
        if x == 0 or y == 0:
            return 0                                 #@ edge
        if (x, y) not in known:
            seen = set()
            for a in range(x):
                for b in range(y):
                    seen.add(worth(a, y) ^ worth(x, b) ^ worth(a, b))
            value = 0
            while value in seen:
                value += 1
            known[x, y] = value                      #@ missing
        return known[x, y]

    total = 0
    for x, y in zip(rows, places):
        total ^= worth(x, y)                         #@ join
    return total                                     #@ end
`,
        js: `
function press(rows, places) {
  const known = new Map();
  function worth(x, y) {
    if (x === 0 || y === 0) return 0;                //@ edge
    const key = x + ' ' + y;
    if (known.has(key)) return known.get(key);
    const seen = new Set();
    for (let a = 0; a < x; a++) {
      for (let b = 0; b < y; b++) seen.add(worth(a, y) ^ worth(x, b) ^ worth(a, b));
    }
    let value = 0;
    while (seen.has(value)) value++;
    known.set(key, value);                           //@ missing
    return value;
  }
  let total = 0;
  for (let i = 0; i < rows.length; i++) {
    total ^= worth(rows[i], places[i]);           //@ join
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

class Solution {
  static final Map<String, Long> known = new HashMap<>();

  static long worth(long x, long y) {
    if (x == 0 || y == 0) return 0;                  //@ edge
    String key = x + " " + y;
    Long mark = known.get(key);
    if (mark != null) return mark;
    Set<Long> seen = new HashSet<>();
    for (long a = 0; a < x; a++) {
      for (long b = 0; b < y; b++) seen.add(worth(a, y) ^ worth(x, b) ^ worth(a, b));
    }
    long value = 0;
    while (seen.contains(value)) value++;
    known.put(key, value);                           //@ missing
    return value;
  }

  static long press(long[] rows, long[] places) {
    known.clear();
    long total = 0;
    for (int i = 0; i < rows.length; i++) {
      total ^= worth(rows[i], places[i]);         //@ join
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <map>
#include <set>
#include <utility>
#include <vector>
using namespace std;

struct Beach {
  map<pair<long long, long long>, long long> known;

  long long worth(long long x, long long y) {
    if (x == 0 || y == 0) return 0;                  //@ edge
    const auto mark = known.find({x, y});
    if (mark != known.end()) return mark->second;
    set<long long> seen;
    for (long long a = 0; a < x; a++) {
      for (long long b = 0; b < y; b++) {
        seen.insert(worth(a, y) ^ worth(x, b) ^ worth(a, b));
      }
    }
    long long value = 0;
    while (seen.count(value)) value++;
    return known[{x, y}] = value;                    //@ missing
  }
};

long long press(const vector<long long>& rows, const vector<long long>& places) {
  Beach beach;
  long long total = 0;
  for (size_t i = 0; i < rows.size(); i++) {
    total ^= beach.worth(rows[i], places[i]);     //@ join
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'cut-into-halves',
      name: 'Multiply by cutting both numbers into halves',
      time: 'O(n · w^2.33)', space: 'O(log w)', growth: false,
      cost: 'w is the number of bits, here 32. A product becomes five products of half the length, and that over and over: more than a thousand small ones for each open umbrella.',
      idea: [
        'The table of worths is a product with its own rules. For F = 2, 4, 16, 256 and 65536 these hold: F times a number below F is the usual product, and F times F is `F ^ (F / 2)`. So 2 · 2 = 3 and 4 · 4 = 6.',
        'And sums are XOR: a · (b ^ c) = (a · b) ^ (a · c). With that a large product falls into small ones. Cut a into a1 and a0, the upper and the lower half of its bits, and b in the same way. Then a = a1 · F ^ a0.',
        'Multiply out. The parts are top = a1 · b1, middle = a1 · b0 ^ a0 · b1 and low = a0 · b0. F · F brings top back twice: once as `top` times F, and once as `top` times F / 2. So the upper half of the result is `top ^ middle`, and the lower half is `low ^ top · (F / 2)`.',
      ],
      right: [
        'That the worths follow these rules is a theorem about games of this kind. Its proof goes over all smaller numbers at once and is too long for this page. Here the product was compared with the table for all numbers below 20, and its laws were tried with 20,000 triples of large numbers.',
        'The cutting itself uses only the laws. All parts are below F, so each product is a smaller one of the same kind, and numbers below 2 are multiplied as usual.',
      ],
      use: 'For some thousand umbrellas. It is also the part that the best way is built on.',
      views: { parts: { type: 'grid', label: 'products of the halves' }, open: LIT },
      *steps({ rows, places }) {
        const none = { rows: [['', ''], ['', '']], left: ['a1', 'a0'], top: ['b1', 'b0'] }
        let total = 0
        for (let i = 0; i < rows.length; i++) {
          const a = rows[i], b = places[i], w = product(a, b)
          if (a < 2 || b < 2) {
            total = (total ^ w) >>> 0
            yield { at: ['small', 'join'], say: `Row ${a}, place ${b}: one of them is below 2, so the worth is ${a} · ${b} = ${w}. Joined: ${total}.`, vars: { total }, parts: none, open: pairs(rows, places, { now: [i] }) }
            continue
          }
          const half = Math.max(a, b) < 4 ? 1 : Math.max(a, b) < 16 ? 2 : Math.max(a, b) < 256 ? 4 : Math.max(a, b) < 65536 ? 8 : 16, F = 2 ** half
          const [a1, a0, b1, b0] = [a >>> half, a % F, b >>> half, b % F], head = { left: [`a1=${a1}`, `a0=${a0}`], top: [`b1=${b1}`, `b0=${b0}`] }
          yield { at: 'cut', say: `Row ${a}, place ${b}: cut at F = ${F}. ${a} is ${a1} · ${F} and ${a0}, ${b} is ${b1} · ${F} and ${b0}.`, vars: { total }, parts: { ...none, ...head }, open: pairs(rows, places, { now: [i] }) }
          const top = product(a1, b1), m1 = product(a1, b0), m0 = product(a0, b1), low = product(a0, b0), four = [[top, m1], [m0, low]]
          yield { at: ['top', 'middle', 'low'], say: `Top is ${top}, the two middle ones give ${m1} ^ ${m0} = ${(m1 ^ m0) >>> 0}, low is ${low}.`, vars: { total }, parts: { rows: four, ...head, tone: { good: [[0, 0]], pair: [[0, 1], [1, 0]], now: [[1, 1]] } }, open: pairs(rows, places, { now: [i] }) }
          const up = (top ^ m1 ^ m0) >>> 0, extra = product(top, F / 2), down = (low ^ extra) >>> 0
          total = (total ^ w) >>> 0
          yield { at: ['fold', 'join'], say: `Upper half ${top} ^ ${(m1 ^ m0) >>> 0} = ${up}, lower half ${low} ^ ${extra} = ${down}. The worth is ${up} · ${F} + ${down} = ${w}. Joined: ${total}.`, vars: { total }, parts: { rows: four, ...head }, open: pairs(rows, places, { good: [i] }) }
        }
        yield { at: 'end', say: `All worths joined are ${total}. Return ${total}.`, vars: { total }, parts: none, open: pairs(rows, places) }
        return total
      },
      code: {
        python: `
def product(a, b, half=16):
    if a < 2 or b < 2:
        return a * b                                 #@ small
    rest, h = (1 << half) - 1, half // 2
    a1, a0, b1, b0 = a >> half, a & rest, b >> half, b & rest   #@ cut
    top = product(a1, b1, h)                         #@ top
    middle = product(a1, b0, h) ^ product(a0, b1, h)   #@ middle
    low = product(a0, b0, h)                         #@ low
    return ((top ^ middle) << half) | (low ^ product(top, 1 << (half - 1), h))   #@ fold


def press(rows, places):
    total = 0
    for x, y in zip(rows, places):
        total ^= product(x, y)                       #@ join
    return total                                     #@ end
`,
        js: `
function product(a, b, half) {
  if (a < 2 || b < 2) return a * b;                  //@ small
  const rest = (1 << half) - 1, h = half >> 1;
  const a1 = a >>> half, a0 = a & rest, b1 = b >>> half, b0 = b & rest;   //@ cut
  const top = product(a1, b1, h);                    //@ top
  const middle = product(a1, b0, h) ^ product(a0, b1, h);   //@ middle
  const low = product(a0, b0, h);                    //@ low
  const down = low ^ product(top, 1 << (half - 1), h);
  return (((top ^ middle) << half) | down) >>> 0;    //@ fold
}

function press(rows, places) {
  let total = 0;
  for (let i = 0; i < rows.length; i++) {
    total ^= product(rows[i], places[i], 16);     //@ join
  }
  return total >>> 0;                                //@ end
}
`,
        java: `
class Solution {
  static long product(long a, long b, int half) {
    if (a < 2 || b < 2) return a * b;                //@ small
    long rest = (1L << half) - 1;
    int h = half / 2;
    long a1 = a >> half, a0 = a & rest, b1 = b >> half, b0 = b & rest;   //@ cut
    long top = product(a1, b1, h);                   //@ top
    long middle = product(a1, b0, h) ^ product(a0, b1, h);   //@ middle
    long low = product(a0, b0, h);                   //@ low
    long down = low ^ product(top, 1L << (half - 1), h);
    return ((top ^ middle) << half) | down;          //@ fold
  }

  static long press(long[] rows, long[] places) {
    long total = 0;
    for (int i = 0; i < rows.length; i++) {
      total ^= product(rows[i], places[i], 16);   //@ join
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long product(long long a, long long b, int half) {
  if (a < 2 || b < 2) return a * b;                  //@ small
  const long long rest = (1LL << half) - 1;
  const int h = half / 2;
  const long long a1 = a >> half, a0 = a & rest, b1 = b >> half, b0 = b & rest;   //@ cut
  const long long top = product(a1, b1, h);          //@ top
  const long long middle = product(a1, b0, h) ^ product(a0, b1, h);   //@ middle
  const long long low = product(a0, b0, h);          //@ low
  const long long down = low ^ product(top, 1LL << (half - 1), h);
  return ((top ^ middle) << half) | down;            //@ fold
}

long long press(const vector<long long>& rows, const vector<long long>& places) {
  long long total = 0;
  for (size_t i = 0; i < rows.size(); i++) {
    total ^= product(rows[i], places[i], 16);     //@ join
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'join-before-multiplying',
      name: 'Join the places by the bits of the row first',
      time: 'O(n · w + w³)', space: 'O(w)', growth: false,
      cost: 'w is the number of bits, here 32. Each open umbrella is looked at once for each bit of its row, and after that only 32 products are left, however many umbrellas there are.',
      idea: [
        'A row is the XOR of its bits: row 5 is 4 ^ 1. By the law for sums, place y in row 5 is worth (4 · y) ^ (1 · y). So an umbrella can be taken apart into one umbrella for each bit of its row.',
        'Then all parts with the same bit belong together: (4 · y) ^ (4 · z) is 4 · (y ^ z). So keep one number for each bit, and join the places of all umbrellas whose row has this bit. Here nothing is multiplied yet.',
        'In the end multiply 1, 2, 4, 8 and so on with the number of its bit, and join the 32 results. The product itself is saved a part as well: with `all` = (a1 ^ a0) · (b1 ^ b0) the upper half is `all ^ low`, so three products do what took four before.',
      ],
      right: 'Both steps use only that the product is spread over XOR, for the row as well as for the place. For the saved product, (a1 ^ a0) · (b1 ^ b0) contains top, both middle parts and low. Joined with low, which takes low out again, exactly top ^ middle is left.',
      use: 'For any number of umbrellas. The same joining helps whenever a sum of products has one factor with few bits.',
      views: { bits: { type: 'grid', label: 'places joined for each bit of the row' }, open: LIT },
      *steps({ rows, places }) {
        const many = Math.max(1, Math.max(...rows).toString(2).length), joined = Array(many).fill(0), worth = Array(many).fill('')
        const show = (tone = {}) => ({ rows: upTo(many).map((i) => [joined[i], worth[i]]), left: upTo(many).map((i) => String(2 ** i)), top: ['joined', 'worth'], tone })
        yield { at: 'begin', say: `One number for each bit of a row: ${sayAll(upTo(many).map((i) => 2 ** i))}. All are 0 for now.`, vars: {}, bits: show(), open: pairs(rows, places) }
        for (let i = 0; i < rows.length; i++) {
          const on = upTo(many).filter((b) => (rows[i] >>> b) & 1)
          for (const b of on) joined[b] = (joined[b] ^ places[i]) >>> 0
          yield { at: 'gather', say: on.length ? `Row ${rows[i]} is ${sayAll(on.map((b) => 2 ** b))}. Join place ${places[i]} to ${on.length > 1 ? 'these numbers' : 'this number'}.` : 'Row 0 has no bit, so this umbrella adds nothing.', vars: {}, bits: show({ now: on.map((b) => [b, 0]) }), open: pairs(rows, places, { now: [i] }) }
        }
        let total = 0
        for (let b = 0; b < many; b++) {
          worth[b] = product(2 ** b, joined[b]); total = (total ^ worth[b]) >>> 0
          yield { at: 'join', say: `Multiply ${2 ** b} by ${joined[b]}: that gives ${worth[b]}. Joined with XOR the result is ${total}.`, vars: { total }, bits: show({ good: [[b, 1]] }), open: pairs(rows, places) }
        }
        yield { at: 'end', say: `Return ${total}.`, vars: { total }, bits: show(), open: pairs(rows, places) }
        return total
      },
      code: {
        python: `
def product(a, b, half=16):
    if a < 2 or b < 2:
        return a * b
    rest, h = (1 << half) - 1, half // 2
    a1, a0, b1, b0 = a >> half, a & rest, b >> half, b & rest
    top = product(a1, b1, h)
    low = product(a0, b0, h)
    both = product(a1 ^ a0, b1 ^ b0, h)
    return ((both ^ low) << half) | (low ^ product(top, 1 << (half - 1), h))


def press(rows, places):
    joined = [0] * 32                                #@ begin
    for bit in range(32):
        found = 0
        for x, y in zip(rows, places):
            if x >> bit & 1:
                found ^= y                           #@ gather
        joined[bit] = found
    total = 0
    for bit in range(32):
        total ^= product(1 << bit, joined[bit])      #@ join
    return total                                     #@ end
`,
        js: `
function product(a, b, half) {
  if (a < 2 || b < 2) return a * b;
  const rest = (1 << half) - 1, h = half >> 1;
  const a1 = a >>> half, a0 = a & rest, b1 = b >>> half, b0 = b & rest;
  const top = product(a1, b1, h);
  const low = product(a0, b0, h);
  const both = product(a1 ^ a0, b1 ^ b0, h);
  const down = low ^ product(top, 1 << (half - 1), h);
  return (((both ^ low) << half) | down) >>> 0;
}

function press(rows, places) {
  const joined = new Uint32Array(32);                //@ begin
  for (let i = 0; i < rows.length; i++) {
    for (let bit = 0; bit < 32; bit++) {
      if ((rows[i] >>> bit) & 1) joined[bit] ^= places[i];   //@ gather
    }
  }
  let total = 0;
  for (let bit = 0; bit < 32; bit++) {
    total ^= product((1 << bit) >>> 0, joined[bit], 16);   //@ join
  }
  return total >>> 0;                                //@ end
}
`,
        java: `
class Solution {
  static long product(long a, long b, int half) {
    if (a < 2 || b < 2) return a * b;
    long rest = (1L << half) - 1;
    int h = half / 2;
    long a1 = a >> half, a0 = a & rest, b1 = b >> half, b0 = b & rest;
    long top = product(a1, b1, h);
    long low = product(a0, b0, h);
    long both = product(a1 ^ a0, b1 ^ b0, h);
    long down = low ^ product(top, 1L << (half - 1), h);
    return ((both ^ low) << half) | down;
  }

  static long press(long[] rows, long[] places) {
    long[] joined = new long[32];                    //@ begin
    for (int i = 0; i < rows.length; i++) {
      for (int bit = 0; bit < 32; bit++) {
        if ((rows[i] >> bit & 1) == 1) joined[bit] ^= places[i];   //@ gather
      }
    }
    long total = 0;
    for (int bit = 0; bit < 32; bit++) {
      total ^= product(1L << bit, joined[bit], 16);  //@ join
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long product(long long a, long long b, int half) {
  if (a < 2 || b < 2) return a * b;
  const long long rest = (1LL << half) - 1;
  const int h = half / 2;
  const long long a1 = a >> half, a0 = a & rest, b1 = b >> half, b0 = b & rest;
  const long long top = product(a1, b1, h);
  const long long low = product(a0, b0, h);
  const long long both = product(a1 ^ a0, b1 ^ b0, h);
  const long long down = low ^ product(top, 1LL << (half - 1), h);
  return ((both ^ low) << half) | down;
}

long long press(const vector<long long>& rows, const vector<long long>& places) {
  vector<long long> joined(32, 0);                   //@ begin
  for (size_t i = 0; i < rows.size(); i++) {
    for (int bit = 0; bit < 32; bit++) {
      if (rows[i] >> bit & 1) joined[bit] ^= places[i];   //@ gather
    }
  }
  long long total = 0;
  for (int bit = 0; bit < 32; bit++) {
    total ^= product(1LL << bit, joined[bit], 16);   //@ join
  }
  return total;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the usual product',
      js: `
function press(rows, places) {
  let total = 0n;
  for (let i = 0; i < rows.length; i++) total ^= BigInt(rows[i]) * BigInt(places[i]);
  return Number(total % 4294967296n);
}
`,
    },
    {
      name: 'Joins the row and the place',
      js: `
function press(rows, places) {
  let total = 0;
  for (let i = 0; i < rows.length; i++) if (rows[i] && places[i]) total ^= rows[i] ^ places[i];
  return total >>> 0;
}
`,
    },
    {
      name: 'Multiplies bits without folding back',
      js: `
function press(rows, places) {
  let total = 0n;
  for (let i = 0; i < rows.length; i++) {
    let x = BigInt(rows[i]), y = BigInt(places[i]);
    for (; x; x >>= 1n, y <<= 1n) if (x & 1n) total ^= y;
  }
  return Number(total % 4294967296n);
}
`,
    },
    ...[
      ['Counts rows and places from 1', '(1 << (half - 1)) >>> 0', ' + 1'],
      ['Forgets the half at F times F', '0', ''],
    ].map(([name, fold, more]) => ({
      name,
      js: `
function product(a, b, half) {
  if (a < 2 || b < 2) return a * b;
  const rest = (1 << half) - 1, h = half >> 1;
  const a1 = a >>> half, a0 = a & rest, b1 = b >>> half, b0 = b & rest;
  const top = product(a1, b1, h), low = product(a0, b0, h), both = product(a1 ^ a0, b1 ^ b0, h);
  return (((both ^ low) << half) | (low ^ product(top, ${fold}, h))) >>> 0;
}

function press(rows, places) {
  const joined = new Uint32Array(32);
  for (let i = 0; i < rows.length; i++) {
    const x = (rows[i]${more}) >>> 0;
    for (let bit = 0; bit < 32; bit++) if ((x >>> bit) & 1) joined[bit] ^= places[i]${more};
  }
  let total = 0;
  for (let bit = 0; bit < 32; bit++) total ^= product((1 << bit) >>> 0, joined[bit], 16);
  return total >>> 0;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Multiplying as usual', text: 'In the first two rows the table looks like the usual product, and so it does wherever a power such as 4 meets a smaller number. But 2 with 2 is 3: the moves reach 0, 1 and 2, and nothing else.', wrong: 'Takes the usual product', shows: { rows: [3], places: [3] } },
    { title: 'Treating it like two piles', text: 'A row and a place in it look like two piles that may be made smaller. But here both have to become smaller in each move, and three open umbrellas are left behind. So the worth is not row ^ place.', wrong: 'Joins the row and the place', shows: { rows: [2], places: [1] } },
    { title: 'Counting from 1', text: 'The row at the water has the number 0. Counted from 1, umbrellas in row 0 and at place 0 would get a worth too. But each move needs another one nearer to the water and to the pier, and from there nothing is nearer.', wrong: 'Counts rows and places from 1', shows: { rows: [1], places: [1] } },
    { title: 'Half of F · F is missing', text: 'F times F is F ^ (F / 2), not F alone. The second part goes into the lower half of the result. Without it 2 · 2 would be 2, and then two different umbrellas of row 2 would be worth the same.', wrong: 'Forgets the half at F times F', shows: { rows: [2], places: [2] } },
  ],
  questions: [
    { q: 'Does this game come to an end at all, when more umbrellas can be open after a move than before it?', a: 'Yes. The umbrella that is closed is the corner furthest out, and the others stand nearer to the water or to the pier. So each open one is replaced by some that can still do less, and after finitely many moves all stand in row 0 or at place 0.' },
    { q: 'Why is there always exactly one umbrella that helps?', a: 'Place y in row 1 is worth y, because the moves from there lead to the worths 0 to y − 1. To turn this umbrella joins y to the worth of the whole. Only if y is equal to this worth, 0 is left.' },
    { q: 'What makes the product behave so well?', a: 'With XOR as the sum and this product, the numbers from 0 to 65535 or up to 4,294,967,295 are a field. Each number but 0 even has a partner with which the product is 1. That is why rules such as a · (b ^ c) hold without exception.' },
    { q: 'How would I go on with numbers of 64 bits?', a: 'With one more level: F = 4,294,967,296, and the halves have 32 bits. The function stays as it is and begins with half = 32. In JavaScript the numbers then have to be BigInt.' },
    { q: 'What if a move turns all umbrellas of the rectangle and not only the corners?', a: 'Then the same product helps once more. Count rows and places from 1 and let both corners lie in the same row if you like. An umbrella is then worth the largest power of 2 that divides its row, multiplied in this way by the one that divides its place.' },
  ],
  related: ['turn-the-coins', 'two-piles-one-or-both-equally', 'piles-of-stones'],
}
