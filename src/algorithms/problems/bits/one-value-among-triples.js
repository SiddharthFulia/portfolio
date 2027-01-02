const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const nth = (n) => ['no', 'first', 'second', 'third'][n]
// Base two in as many places as needed. Only when there are negative numbers, a sign place stands in front
const widthOf = (xs) => Math.max(...xs.map((x) => (x < 0 ? -x - 1 : x).toString(2).length)) + (xs.some((x) => x < 0) ? 1 : 0)
const bitsOf = (x, width) => range(0, width).map((c) => (x >> (width - 1 - c)) & 1)
const worthOf = (xs) => range(0, widthOf(xs)).map((c, _, all) => (c === 0 && xs.some((x) => x < 0) ? -1 : 1) * 2 ** (all.length - 1 - c))
const marks = (bits, r) => bits.flatMap((b, c) => (b ? [[r, c]] : []))

export default {
  rank: 396,
  title: 'The value that came only once among triples',
  also: ['single number ii', 'element that appears once, all others three times'],
  level: 'medium',
  tags: ['bit tricks', 'counting', 'hash map'],
  topics: ['hash-tables'],
  about: 'Every value stands in a list three times, only one stands there once. Find it without a table of counts.',

  task: [
    'A buoy in the sea measures by how many millimetres the water has risen since the last reading. When it falls, the value is negative. The radio link is poor, so the buoy sends every value three times, and no two readings have the same value.',
    'The receiver writes down whatever comes in, all mixed up, as the list `values`. Then the battery runs out: one value was sent only once. Return this value.',
  ],
  call: {
    name: 'sentOnce',
    takes: { values: { type: 'int[]', label: 'Values received', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid({ values }) {
      const seen = new Map()
      for (const x of values) seen.set(x, (seen.get(x) ?? 0) + 1)
      const odd = [...seen].find(([, n]) => n !== 1 && n !== 3)
      if (odd) return `Values received: ${odd[0]} stands there ${odd[1]} times. Every value has to be there three times, and one of them once.`
      const single = [...seen].filter(([, n]) => n === 1).length
      if (single !== 1) return `Values received: exactly one value has to stand there once, here it is ${single ? `${single} values` : 'none'}.`
    },
  },
  examples: [
    { in: { values: [5, 12, 5, 9, 12, 5, 12] }, out: 9, why: '5 and 12 came in three times each. The 9 came only once.' },
    { in: { values: [4, 4, -3, 4] }, out: -3, why: 'The value that was sent once may be negative: the water fell by 3 millimetres.' },
    { in: { values: [0, 7, 7, 0, 7, 2, 0] }, out: 2, why: '0 is a value like any other. It came three times, so it is not the answer.' },
  ],
  limits: [
    { is: '1 to 100,000 values', so: 'Counting each value by going through the whole list takes up to 10 billion steps. Aim for one pass.' },
    { is: 'Values from −1,000,000 to 1,000,000', so: 'In base two these are 20 places and a sign. An int has room for 31 and a sign.' },
  ],
  hints: [
    'With a table that counts how often each value came, one pass is enough. How large does the table get?',
    'Write the values one below the other in base two and count the ones in a single column. What do the values that came three times add to this count?',
    'So for each column you only need to know the count up to multiples of three: 0, 1 or 2. How many bits does it take to remember that?',
  ],
  asks: {
    views: { values: { type: 'row', label: 'values received' } },
    *steps({ values }) {
      const draw = (say, tone) => ({ say, values: { cells: values, tone } })
      yield draw('Seven values have come in, in no order. How often does each of them occur?', {})
      yield draw('The 5 is there three times, at places 0, 2 and 5. So it was sent completely.', { pair: [0, 2, 5] })
      yield draw('The 12 is there three times too. Values that are complete do not count.', { pair: [0, 2, 5], kept: [1, 4, 6] })
      yield draw('The 9 came only once. Return the value 9, not its place 3.', { good: [3] })
    },
  },
  hidden: [
    { name: 'A single value', in: { values: [6] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A single 0', in: { values: [0] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All triples side by side', in: { values: [3, 3, 3, 8, 1, 1, 1] }, breaks: 'Code that combines all values with XOR, as for pairs.', catches: ['Combines all values with XOR, as for pairs'] },
    { name: 'The water always falls', in: { values: [-5, -2, -5, -7, -2, -5, -2] }, breaks: 'Code that counts the sign place as a positive amount.', catches: ['Combines all values with XOR, as for pairs', 'Counts the sign place as a positive amount', 'Looks for a value whose neighbours are different'] },
    { name: 'The largest fall', in: { values: [1, -1000000, 1, 1] }, breaks: 'Code that looks for a value whose neighbours are different.', catches: ['Combines all values with XOR, as for pairs', 'Counts the sign place as a positive amount', 'Looks for a value whose neighbours are different', 'Counts only 16 columns'] },
    { name: 'The largest rise', in: { values: [999999, 999999, 1000000, 999999] }, breaks: 'Code that counts only 16 columns.', catches: ['Combines all values with XOR, as for pairs', 'Counts only 16 columns'] },
    { name: 'A value above 65,535', in: { values: [70000, 4, 4, 4] }, breaks: 'Code that counts only 16 columns.', catches: ['Combines all values with XOR, as for pairs', 'Counts only 16 columns'] },
    { name: 'Minus one', in: { values: [2, 2, -1, 2] }, breaks: 'Code that counts the sign place as a positive amount.', catches: ['Combines all values with XOR, as for pairs', 'Counts the sign place as a positive amount'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that looks for a value whose neighbours are different.', catches: ['Combines all values with XOR, as for pairs', 'Looks for a value whose neighbours are different', 'Counts only 16 columns'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that combines all values with XOR, as for pairs.', catches: ['Combines all values with XOR, as for pairs', 'Looks for a value whose neighbours are different', 'Counts only 16 columns'] },
  ],
  random(r, n) {
    if (!n) {
      const values = r.shuffle(range(-9, 13)).slice(0, r.int(1, 4)), more = values.slice(1)
      return { values: r.shuffle([...values, ...more, ...more]) }
    }
    const values = new Set()
    while (values.size < Math.floor((n - 1) / 3) + 1) values.add(r.int(-1000000, 1000000))
    const more = [...values].slice(1)
    return { values: r.shuffle([...values, ...more, ...more]) }
  },
  // All values in a row, then all but the last once more and once more
  worst: (n) => { const third = Math.floor((n - 1) / 3); return { values: [...range(0, third), ...range(0, third), ...range(0, third), third] } },

  approaches: [
    {
      id: 'table-of-counts',
      name: 'Count how often each value came',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass to count and one through the table. The table has an entry for every different value, so about n / 3 of them.',
      idea: ['Go through the list and keep a count for each value in a table. At the end go through the table and return the value whose count is 1.'],
      right: 'After the pass each count says exactly how often its value came. All counts are 3 except for one, and that is the value you are looking for.',
      use: 'When memory does not matter. It works for any number of repetitions, also when they differ from value to value, and it is the easiest to read.',
      views: { values: { type: 'row', label: 'values received' }, table: { type: 'grid', look: 'table', label: 'value and count' } },
      *steps({ values }) {
        const counts = new Map(), all = new Set(values).size
        const draw = (at, say, vars, look, tone) => {
          const keys = [...counts.keys()], pad = Array(all - keys.length).fill('')
          return { at, say, vars, values: { cells: values, ...look }, table: { rows: [[...keys, ...pad], [...counts.values(), ...pad]], left: ['value', 'count'], tone: tone(keys) } }
        }
        yield draw('begin', 'The table is empty. Go through the values from left to right.', {}, {}, () => ({}))
        for (const [i, x] of values.entries()) {
          counts.set(x, (counts.get(x) ?? 0) + 1)
          yield draw('count', `${x} came for the ${nth(counts.get(x))} time, so its count is ${counts.get(x)}.`, { x }, { at: { i }, tone: { gone: range(0, i), now: [i] } }, (keys) => ({ now: [[1, keys.indexOf(x)]] }))
        }
        const single = [...counts].find(([, n]) => n === 1)[0]
        yield draw('done', `Go through the table. Only ${single} has the count 1, so the answer is ${single}.`, {}, { tone: { good: [values.indexOf(single)] } }, (keys) => ({ good: [[0, keys.indexOf(single)], [1, keys.indexOf(single)]] }))
        return single
      },
      code: {
        python: `
def sent_once(values):
    counts = {}                               #@ begin
    for x in values:
        counts[x] = counts.get(x, 0) + 1      #@ count
    for x, count in counts.items():
        if count == 1:
            return x                          #@ done
`,
        js: `
function sentOnce(values) {
  const counts = new Map();                   //@ begin
  for (const x of values) {
    counts.set(x, (counts.get(x) ?? 0) + 1);  //@ count
  }
  for (const [x, count] of counts) {
    if (count === 1) return x;                //@ done
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int sentOnce(int[] values) {
    Map<Integer, Integer> counts = new HashMap<>();   //@ begin
    for (int x : values) {
      counts.merge(x, 1, Integer::sum);       //@ count
    }
    for (int x : counts.keySet()) {
      if (counts.get(x) == 1) return x;       //@ done
    }
    return 0;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int sentOnce(const vector<int>& values) {
  unordered_map<int, int> counts;             //@ begin
  for (int x : values) {
    counts[x]++;                              //@ count
  }
  for (const auto& [x, count] : counts) {
    if (count == 1) return x;                 //@ done
  }
  return 0;
}
`,
      },
    },
    {
      id: 'column-by-column',
      name: 'Count the ones in each column',
      time: 'O(n · b)', space: 'O(1)', growth: false,
      cost: 'b is the number of places of an int, 32 with the sign. The list is read once for each of them, so 32 times in all. Nothing is kept but a count and the result.',
      idea: [
        'Think of the values in base two, one below the other. Look at one column and count its ones. A value that came three times adds 0 or 3 to this count. So what is left when you divide by three comes from the single value alone.',
        'If 1 is left over, the single value has a 1 in this column, otherwise a 0. Do this for every column and put the value together.',
      ],
      right: 'In each column the count is a multiple of three plus the digit of the single value. That digit is 0 or 1, so it is exactly the rest after dividing by three. A negative number has a 1 in the sign place, which is worth a negative amount, and this column is counted like all others.',
      use: 'When others come k times instead of three: divide by k instead. It is also the way to see why the next approach works.',
      views: { values: { type: 'grid', label: 'values in base two' }, counts: { type: 'grid', label: 'ones per column, and the rest' } },
      *steps({ values }) {
        const width = widthOf(values), worth = worthOf(values), rows = values.map((x) => bitsOf(x, width))
        const counts = Array(width).fill(''), rest = Array(width).fill('')
        const draw = (at, say, vars, tone, below) => ({ at, say, vars, values: { rows, top: worth, left: values, tone }, counts: { rows: [[...counts], [...rest]], top: worth, left: ['ones', 'rest'], tone: below } })
        let result = 0
        yield draw('begin', 'Find the single value digit by digit in base two. Above each column stands what a 1 there is worth. Begin with the last one.', { result }, {}, {})
        for (let c = width - 1; c >= 0; c--) {
          const ones = rows.filter((row) => row[c]).length, over = ones % 3
          counts[c] = ones
          rest[c] = over
          if (over) result += worth[c]
          yield draw(over ? 'keep' : 'column', `Column ${worth[c]} has ${ones === 1 ? '1 one' : `${ones} ones`}. ${over ? `Divided by three, 1 is left over. It belongs to the single value, so add ${worth[c]}: ${result}.` : 'That can be divided by three, so the single value has a 0 here.'}`, { result }, { now: rows.flatMap((row, r) => (row[c] ? [[r, c]] : [])) }, { now: [[0, c]], [over ? 'good' : 'kept']: [[1, c]] })
        }
        yield draw('done', `The rests are the digits of the single value. The answer is ${result}.`, { result }, { good: range(0, width).map((c) => [values.indexOf(result), c]) }, { good: range(0, width).map((c) => [1, c]) })
        return result
      },
      code: {
        python: `
def sent_once(values):
    result = 0                                #@ begin
    for place in range(32):
        ones = sum(x >> place & 1 for x in values)   #@ column keep
        if ones % 3 == 1:
            result |= 1 << place              #@ keep
    # Python knows no sign place: place 31 counts as negative
    return result - 2 ** 32 if result >= 2 ** 31 else result   #@ done
`,
        js: `
function sentOnce(values) {
  let result = 0;                             //@ begin
  for (let place = 0; place < 32; place++) {
    let ones = 0;
    for (const x of values) {
      ones += (x >> place) & 1;               //@ column keep
    }
    if (ones % 3 === 1) result |= 1 << place;   //@ keep
  }
  return result;                              //@ done
}
`,
        java: `
class Solution {
  static int sentOnce(int[] values) {
    int result = 0;                           //@ begin
    for (int place = 0; place < 32; place++) {
      int ones = 0;
      for (int x : values) {
        ones += (x >> place) & 1;             //@ column keep
      }
      if (ones % 3 == 1) result |= 1 << place;   //@ keep
    }
    return result;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sentOnce(const vector<int>& values) {
  unsigned result = 0;                        //@ begin
  for (int place = 0; place < 32; place++) {
    int ones = 0;
    for (int x : values) {
      ones += (x >> place) & 1;               //@ column keep
    }
    if (ones % 3 == 1) result |= 1u << place;   //@ keep
  }
  return (int)result;                         //@ done
}
`,
      },
    },
    {
      id: 'ones-and-twos',
      name: 'Count all columns at once with two numbers',
      time: 'O(n)', space: 'O(1)',
      cost: 'One pass with a handful of bit operations for each value. Two numbers are all that is kept, however long the list is.',
      idea: [
        'Count the ones in every column again, but all columns at the same time. For each it is enough to know 0, 1 or 2, because at three it starts over with 0. Keep that in two numbers: `ones` has a 1 in the columns whose count is 1, `twos` in those whose count is 2.',
        'A new value x counts on in the columns where it has a 1. `ones ^ x` turns these places over: 0 becomes 1, and 1 becomes 0. `& ~twos` then keeps them at 0 where the count was 2. After that `twos` gets the same treatment with the new `ones`.',
      ],
      right: 'Take one column in which x has a 1. From 0, `ones` goes on and `twos` is held back by it. From 1, `ones` goes off and `twos` goes on. From 2, `ones` is held off by `twos`, and then `twos` goes off, so the count is 0 again. Where x has a 0, nothing changes. In the end every triple has gone once around, and only the single value has counted one step on. So `ones` is this value, with its sign.',
      use: 'When the list is long or comes in as a stream and there is no room for a table. The code is short, but it needs a comment, because nobody sees at a glance what it does.',
      views: { values: { type: 'row', label: 'values received' }, bits: { type: 'grid', label: 'the value, and the count of each column' } },
      *steps({ values }) {
        const width = widthOf(values), worth = worthOf(values)
        let ones = 0, twos = 0
        const draw = (at, say, i, tone) => ({ at, say, vars: { ones, twos }, values: { cells: values, at: i === null ? {} : { i }, tone: i === null ? (tone.good ? { good: [values.indexOf(ones)] } : {}) : { gone: range(0, i), now: [i] } }, bits: { rows: [i === null ? Array(width).fill('') : bitsOf(values[i], width), bitsOf(ones, width).map((b, c) => b + 2 * bitsOf(twos, width)[c]), bitsOf(ones, width), bitsOf(twos, width)], top: worth, left: ['value', 'count', 'ones', 'twos'], tone } })
        yield draw('begin', 'Count the ones of each column, and go back to 0 at three. What came three times then leaves nothing behind. All counts begin with 0.', null, {})
        for (const [i, x] of values.entries()) {
          const before = bitsOf(ones, width).map((b, c) => b + 2 * bitsOf(twos, width)[c]), bits = bitsOf(x, width)
          const moved = [0, 1, 2].map((from) => worth.filter((_, c) => bits[c] && before[c] === from))
          ones = (ones ^ x) & ~twos
          twos = (twos ^ x) & ~ones
          const parts = moved.flatMap((cols, from) => (cols.length ? [`${cols.length > 4 ? `${cols.length} columns` : listed(cols)} from ${from} ${from === 2 ? 'back to 0' : `to ${from + 1}`}`] : []))
          yield draw('count', x ? `${x} counts on in the columns where it has a 1: ${parts.join(', ')}.` : '0 has no ones, so no column counts on.', i, { now: [...marks(bits, 0), ...marks(bits, 1)], pair: [...marks(bitsOf(ones, width), 2), ...marks(bitsOf(twos, width), 3)] })
        }
        yield draw('done', `Every triple has gone from 0 to 0 and left nothing. The counts that remain come from the single value, and it stands in ones: ${ones}.`, null, { good: range(0, width).flatMap((c) => [[1, c], [2, c]]) })
        return ones
      },
      code: {
        python: `
def sent_once(values):
    ones = twos = 0                           #@ begin
    for x in values:
        ones = (ones ^ x) & ~twos             #@ count
        twos = (twos ^ x) & ~ones             #@ count
    return ones                               #@ done
`,
        js: `
function sentOnce(values) {
  let ones = 0, twos = 0;                     //@ begin
  for (const x of values) {
    ones = (ones ^ x) & ~twos;                //@ count
    twos = (twos ^ x) & ~ones;                //@ count
  }
  return ones;                                //@ done
}
`,
        java: `
class Solution {
  static int sentOnce(int[] values) {
    int ones = 0, twos = 0;                   //@ begin
    for (int x : values) {
      ones = (ones ^ x) & ~twos;              //@ count
      twos = (twos ^ x) & ~ones;              //@ count
    }
    return ones;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sentOnce(const vector<int>& values) {
  int ones = 0, twos = 0;                     //@ begin
  for (int x : values) {
    ones = (ones ^ x) & ~twos;                //@ count
    twos = (twos ^ x) & ~ones;                //@ count
  }
  return ones;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Combines all values with XOR, as for pairs',
      js: `
function sentOnce(values) {
  let left = 0;
  for (const x of values) left ^= x;
  return left;
}
`,
    },
    {
      name: 'Counts the sign place as a positive amount',
      js: `
function sentOnce(values) {
  let result = 0;
  for (let place = 0; place < 32; place++) {
    let ones = 0;
    for (const x of values) { ones += (x >> place) & 1; }
    if (ones % 3 === 1) result += 2 ** place;
  }
  return result;
}
`,
    },
    {
      name: 'Looks for a value whose neighbours are different',
      js: `
function sentOnce(values) {
  return values.find((x, i) => values[i - 1] !== x && values[i + 1] !== x) ?? values[0];
}
`,
    },
    {
      name: 'Counts only 16 columns',
      js: `
function sentOnce(values) {
  let result = 0;
  for (let place = 0; place < 16; place++) {
    let ones = 0;
    for (const x of values) { ones += (x >> place) & 1; }
    if (ones % 3 === 1) result |= 1 << place;
  }
  return result << 16 >> 16;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the trick for pairs', text: 'XOR lets two equal values cancel each other out. With three of them one is always left, so the result mixes all values that occur. Here the count has to start again after three, not after two.', wrong: 'Combines all values with XOR, as for pairs', shows: { values: [1, 1, 6, 1] } },
    { title: 'Losing the sign', text: 'The highest of the 32 places is worth a negative amount. Whoever adds 2 to the power of 31 there gets a huge positive number instead of −3. In Python this happens with `|=` too, because its numbers have no fixed length.', wrong: 'Counts the sign place as a positive amount', shows: { values: [4, 4, -3, 4] } },
    { title: 'Comparing only with the neighbours', text: 'The three copies of a value may lie far apart in the list, with others in between. A value whose neighbours differ is therefore not alone yet. Sorting first would help, but that is more work than one pass.', wrong: 'Looks for a value whose neighbours are different', shows: { values: [2, 7, 2, 2] } },
    { title: 'Counting too few columns', text: 'With 16 columns everything is right for small values, and the first value above 65,535 loses its upper part. Small examples do not show this. Go through all 32 places of an int.' },
    { title: 'Changing both counters from the old values', text: '`twos` has to be computed with the new `ones`. If both are taken from the old state, a column whose count is 0 switches both on at once, and that stands for no count at all.' },
  ],
  questions: [
    { q: 'Can I add and subtract instead?', a: 'Yes. Add every different value once, take the sum times three and subtract the sum of the whole list. What remains is twice the single value. But you need a set for the different values, so the memory is not saved.' },
    { q: 'What if the single value came twice instead of once?', a: 'Then its columns end with the count 2, and the answer stands in `twos`. The loop stays as it is.' },
    { q: 'What if all others come five times?', a: 'Counting column by column stays the same, with `% 5`. With counters you would need three numbers, because the counts from 0 to 4 do not fit into two bits.' },
    { q: 'Why does `ones` hold the right sign?', a: 'The sign is a place like all others. A negative single value has a 1 there, all triples cancel out, and so the sign place of `ones` is on. In Python `~`, `&` and `^` behave as if the sign went on to the left without end.' },
    { q: 'Do I have to remember the two lines?', a: 'No. Remember what they stand for: each column counts 0, 1, 2, 0. With a small table of old count and new digit you can work the lines out again.' },
  ],
  related: ['number-without-a-partner', 'value-that-fills-more-than-half'],
}
