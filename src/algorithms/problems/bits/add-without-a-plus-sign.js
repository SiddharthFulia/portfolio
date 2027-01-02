const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ROW = 32
// So many places that the ones further left all look like the first one shown
const widthOf = (...xs) => Math.max(4, ...xs.map((x) => Math.abs(x).toString(2).length)) + (xs.some((x) => x < 0) ? 2 : 1)
const bitsOf = (x, width) => range(0, width).map((c) => (x >> (width - 1 - c)) & 1)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
// The columns in words, with those that the picture does not show
const columns = (cols, worth, more) => `${cols.length > 6 ? `${cols.length} columns of the picture` : `the column${cols.length > 1 ? 's' : ''} worth ${listed(cols.map((c) => worth[c]))}`}${more ? ', and in all further left' : ''}`
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)

export default {
  rank: 630,
  title: 'Add without a plus sign',
  known: ['Full adder', 'Two’s complement'],
  also: ['sum of two integers', 'add two numbers without arithmetic operators', 'addition with bitwise operators'],
  level: 'medium',
  tags: ['bit tricks', 'simulation', 'maths'],
  topics: [],
  about: 'Add two whole numbers, also negative ones, by looking only at the digits they have in base two.',

  task: [
    'An old calculating machine in a museum shows a number as a row of 32 lamps. From the right they are worth 1, 2, 4, 8 and so on. The machine can compare two rows column by column, and it can push a row one place to the left. Its plus key is broken.',
    'Add the numbers `a` and `b` all the same, with nothing but `&`, `|`, `^`, `~` and the shifts `<<` and `>>`. The tests see only your result, so it is up to you to leave out `+` and `-`.',
    'Negative numbers use the same rows. Think of all rows as a ring: one step after 32 ones come 32 zeros again. So the row with all lamps on is −1, and the one before it is −2.',
  ],
  call: {
    name: 'addUp',
    takes: {
      a: { type: 'int', label: 'First number a', min: -1000000000, max: 1000000000, most: 255 },
      b: { type: 'int', label: 'Second number b', min: -1000000000, max: 1000000000, most: 255 },
    },
    gives: 'int',
  },
  examples: [
    { in: { a: 13, b: 11 }, out: 24, why: '01101 and 01011 make 11000, that is 16 + 8. Not one of these two lamps is easy to see in advance: four of the five columns send a 1 to the left.' },
    { in: { a: 3, b: -5 }, out: -2, why: 'Three steps on from −5 on the ring is −2.' },
    { in: { a: 9, b: -9 }, out: 0, why: 'The last carry falls out of the row at the left end, and all 32 lamps are off.' },
    { in: { a: 20, b: 9 }, out: 29, why: '10100 and 01001 have no lamp in common, so nothing is carried. That is the easy case.' },
  ],
  limits: [
    { is: 'Both from -1,000,000,000 to 1,000,000,000', so: 'The sum always fits into a row of 32 lamps. In Python a number has no last lamp, so there you have to cut the row off yourself.' },
  ],
  hints: [
    'Add 13 and 11 on paper in base two. Which digit do you write below a column, and when do you carry a 1?',
    'Without the carries, a column gives 1 exactly when one of its two lamps is on. Which operation is that? And which one finds the columns that carry?',
    'All columns can be done at the same time. That leaves two rows: the sum without carries, and the carries, each one column further to the left. Now you have to add these two.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the right end of the rows of lamps' } },
    *steps({ a, b }) {
      const draw = (say, rows, left, tone) => ({ say, bits: { rows: rows.map((x) => (x === null ? Array(5).fill('') : bitsOf(x, 5))), top: worthOf(5), left, tone } })
      const row = (r) => range(0, 5).map((c) => [r, c])
      yield draw('The machine shows two numbers. 13 is 8 + 4 + 1, and 11 is 8 + 2 + 1. A 1 is a lamp that is on.', [a, b, null], [a, b, 'sum'], { now: [...row(0), ...row(1)] })
      yield draw('The lamp worth 1 is on in both rows. Together that is 2, and a single lamp worth 1 cannot show it.', [a, b, null], [a, b, 'sum'], { pair: [[0, 4], [1, 4]] })
      yield draw('Taking all lamps that are on somewhere gives 8 + 4 + 2 + 1. That is 15 and not the sum.', [a, b, 15], [a, b, 'no sum'], { bad: row(2) })
      yield draw('The sum of 13 and 11 is 24, the lamps worth 16 and 8. Return this number, but make it without a plus.', [a, b, 24], [a, b, 'sum'], { good: row(2) })
      yield draw('Negative numbers can come in too. −1 has all 32 lamps on: one step further, all of them go off, and that is 0.', [-2, -1, 0], ['−2', '−1', '0'], { now: row(1) })
    },
  },
  hidden: [
    { name: 'Nothing to add', in: { a: 0, b: 0 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'One carry through many columns', in: { a: 255, b: 1 }, breaks: 'Code that puts the carries in only once.', catches: ['Leaves out the carries', 'Puts the carries in only once', 'Switches on every lamp that is on in one of the rows'] },
    { name: 'Two equal numbers', in: { a: 85, b: 85 }, breaks: 'Code that leaves out the carries.', catches: ['Leaves out the carries', 'Switches on every lamp that is on in one of the rows'] },
    { name: 'Both negative', in: { a: -6, b: -7 }, breaks: 'Code that goes on only while the carries are above 0.', catches: ['Leaves out the carries', 'Switches on every lamp that is on in one of the rows', 'Goes on only while the carries are above 0'] },
    { name: 'One step from −1 to 0', in: { a: -1, b: 1 }, breaks: 'Code that switches on every lamp that is on in one of the rows.', catches: ['Leaves out the carries', 'Puts the carries in only once', 'Switches on every lamp that is on in one of the rows', 'Goes on only while the carries are above 0'] },
    { name: 'One step from 0 to −1', in: { a: 0, b: -1 }, breaks: 'Code that goes on only while the carries are above 0.', catches: ['Goes on only while the carries are above 0'] },
    { name: 'The second one is negative', in: { a: 100, b: -37 }, breaks: 'Code that puts the carries in only once, or that leaves out the carries.', catches: ['Leaves out the carries', 'Puts the carries in only once', 'Switches on every lamp that is on in one of the rows', 'Goes on only while the carries are above 0'] },
    { name: 'The largest numbers', in: { a: 1000000000, b: 1000000000 }, breaks: 'Code that switches on every lamp that is on in one of the rows, or that leaves out the carries.', catches: ['Leaves out the carries', 'Switches on every lamp that is on in one of the rows'] },
    { name: 'The smallest numbers', in: { a: -1000000000, b: -1000000000 }, breaks: 'Code that goes on only while the carries are above 0, or that switches on every lamp that is on in one of the rows.', catches: ['Leaves out the carries', 'Switches on every lamp that is on in one of the rows', 'Goes on only while the carries are above 0'] },
    { name: 'Far apart', in: { a: -1000000000, b: 999999999 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
  ],
  random: (r) => ({ a: r.int(-40, 60), b: r.int(-40, 60) }),

  approaches: [
    {
      id: 'column-by-column',
      name: 'Column by column, as on paper',
      time: 'O(w)', space: 'O(1)', growth: false,
      cost: 'w is the number of lamps in a row, 32. Each column takes the same few steps, whether the numbers are large or small.',
      idea: [
        'Begin at the right end. In each column there are up to three ones to add: the two lamps, and perhaps a 1 that was carried from the column before.',
        'The digit below the column is a 1 if an odd number of the three is on. That is `x ^ y ^ carry`. A 1 goes on to the left if at least two are on: either both lamps, or the carry and one of the lamps.',
        '`place` is a row with a single lamp on. It moves to the left until it falls out, so no counter has to be added up.',
      ],
      right: 'Three ones make at most 3, and that is 11 in base two. So a column never sends more than a single 1 to the left, and one variable for the carry is enough. Numbers below 0 need no rule of their own: adding is walking on along the ring, and what falls out at the left end is one full round.',
      use: 'To see what adding really is. A chain of such columns, made of switches, is how the first computers did it.',
      views: { bits: { type: 'grid', label: 'the right end of the rows of lamps' } },
      *steps({ a, b }) {
        const total = (a + b) | 0, width = widthOf(a, b, total), worth = worthOf(width)
        const [rowA, rowB] = [bitsOf(a, width), bitsOf(b, width)], carried = Array(width).fill(''), sum = Array(width).fill('')
        const draw = (at, say, c, tone) => ({ at, say, vars: { 'carried digit': c }, bits: { rows: [[...carried], rowA, rowB, [...sum]], top: worth, left: ['carry', a, b, 'sum'], tone } })
        const below = (c) => range(c, width).map((k) => [3, k])
        let carry = 0
        yield draw('begin', `Add ${a} and ${b} as on paper: begin with the column on the right. Nothing has been carried yet.`, 0, {})
        for (let c = width - 1; c >= 0; c--) {
          const [x, y] = [rowA[c], rowB[c]], ones = x + y + carry, old = carry
          sum[c] = ones & 1
          carry = ones > 1 ? 1 : 0
          if (carry && c) carried[c - 1] = 1
          const does = ['Write 0.', 'Write 1.', 'In base two that is 10: write 0 and carry a 1 to the left.', 'In base two that is 11: write 1 and carry a 1 to the left.'][ones]
          yield draw(['look', 'write', 'carry'], `The column worth ${worth[c]}: ${x} and ${y}${old ? ' and the carried 1' : ''} make ${ones}. ${does}`, carry, { kept: below(c + 1), now: [[1, c], [2, c], ...(old ? [[0, c]] : [])], good: [[3, c]], pair: carry && c ? [[0, c - 1]] : [] })
        }
        const more = ROW - width
        yield draw(['look', 'write', 'carry'], `The ${more} columns further left look like the last one, and all give ${sum[0]}. ${carry ? 'The last carry falls out of the row.' : 'Nothing is carried any more.'}`, carry, { kept: below(0) })
        yield draw('done', `Every column is done. ${sum[0] ? `The row begins with ones, so the number is negative: ${total}.` : total ? `The lamps that are on in the sum make ${total}.` : 'All lamps of the sum are off: 0.'}`, carry, { good: below(0) })
        return total
      },
      code: {
        python: `
def add_up(a, b):
    total = carry = 0                         #@ begin
    place = 1
    while place < 1 << 32:
        x, y = a & place, b & place           #@ look
        total |= x ^ y ^ carry                #@ write
        carry = (x & y | carry & (x | y)) << 1   #@ carry
        place <<= 1
    if total >> 31:  # the first of 32 lamps is on: negative
        total = ~(total ^ 0xFFFFFFFF)
    return total                              #@ done
`,
        js: `
function addUp(a, b) {
  let sum = 0, carry = 0;                     //@ begin
  for (let place = 1; place !== 0; place <<= 1) {
    const x = a & place, y = b & place;       //@ look
    sum |= x ^ y ^ carry;                     //@ write
    carry = ((x & y) | (carry & (x | y))) << 1;   //@ carry
  }
  return sum;                                 //@ done
}
`,
        java: `
class Solution {
  static int addUp(int a, int b) {
    int sum = 0, carry = 0;                   //@ begin
    for (int place = 1; place != 0; place <<= 1) {
      int x = a & place, y = b & place;       //@ look
      sum |= x ^ y ^ carry;                   //@ write
      carry = (x & y | carry & (x | y)) << 1;   //@ carry
    }
    return sum;                               //@ done
  }
}
`,
        cpp: `
int addUp(int a, int b) {
  unsigned sum = 0, carry = 0;                //@ begin
  for (unsigned place = 1; place != 0; place <<= 1) {
    unsigned x = a & place, y = b & place;    //@ look
    sum |= x ^ y ^ carry;                     //@ write
    carry = ((x & y) | (carry & (x | y))) << 1;   //@ carry
  }
  return (int)sum;                            //@ done
}
`,
      },
    },
    {
      id: 'all-columns-at-once',
      name: 'All columns at once, then the carries',
      time: 'O(w)', space: 'O(1)', growth: false,
      cost: 'w is the number of lamps in a row, 32. That is the most rounds there can be, and it takes a carry that runs through all columns. Two random numbers need about five.',
      idea: [
        'Do all columns in one step, but put the carries aside. A column with one lamp on gives 1, a column with two or none gives 0: that is `sum ^ carry`. It is the sum without carries.',
        'The columns with two lamps on each send a 1 to the left: `sum & carry` finds them, and `<< 1` pushes them one place further. Now two rows are left again. Add them in the same way, until no carry is left.',
      ],
      right: 'Two lamps of the same column are worth as much as one lamp in the next column. So the two new rows together are worth just as much as the two old ones. And it has to come to an end: after the first round the carries have a 0 in the last column, after the second round in the last two, and so on. After 32 rounds nothing can be left of them.',
      use: 'As the short answer to this question. The pair of `^` and `& … << 1` comes back wherever numbers are added inside of other numbers.',
      views: { bits: { type: 'grid', label: 'the right end of the rows of lamps' } },
      *steps({ a, b }) {
        const total = (a + b) | 0, width = widthOf(a, b, total), worth = worthOf(width), blank = Array(width).fill('')
        let sum = a, carry = b, round = 0
        const draw = (at, say, rows, tone, arrows, vars = { sum, carry }) => ({ at, say, vars, bits: { rows: [bitsOf(sum, width), bitsOf(carry, width), ...rows], top: worth, left: [sum, carry, 'carries', 'without'], tone, arrows } })
        yield draw('begin', `Add ${a} and ${b}. Do all columns at once, and look after the carries later.`, [blank, blank], {}, [])
        while (carry !== 0) {
          round++
          const both = sum & carry, single = sum ^ carry, next = both << 1
          const [x, y, on] = [bitsOf(sum, width), bitsOf(carry, width), bitsOf(both, width)]
          // The lowest carry has left the picture: it runs on through the same columns to the left end
          if (!y.includes(1)) {
            let rest = 0
            const ones = sum < 0
            while (carry !== 0) { const c = (sum & carry) << 1; sum ^= carry; carry = c; rest++ }
            yield draw(['single', 'push'], ones ? `The carry has left the picture. Round by round it runs on through ${rest} more columns and turns their ones off. At the left end it falls out of the row.` : `The carries stand further left than the picture shows. ${rest > 1 ? `${rest} more rounds, and` : 'One more round, and'} none is left.`, [blank, blank], {}, [])
            break
          }
          const ones = range(0, width).filter((c) => x[c] !== y[c]), twos = range(0, width).filter((c) => on[c])
          yield draw('single', `${ones.length ? `One lamp is on in ${columns(ones, worth, single < 0)}` : 'No column has just one lamp on'}. So without the carries ${ones.length ? `the sum would be ${single}` : 'it would be 0'}.`, [blank, bitsOf(single, width)], { now: ones.flatMap((c) => [[0, c], [1, c]]), good: ones.map((c) => [3, c]) }, [])
          yield draw('push', twos.length ? `Two lamps are on in ${columns(twos, worth, both < 0)}. Each pair becomes one lamp in the next column to the left. Now add ${single} and ${next}.` : 'No column has two lamps on, so there are no carries. Nothing is left to add.', [bitsOf(next, width), bitsOf(single, width)], { pair: [...twos.flatMap((c) => [[0, c], [1, c]]), ...twos.filter((c) => c).map((c) => [2, c - 1])], kept: ones.map((c) => [3, c]) }, twos.filter((c) => c).map((c) => [[1, c], [2, c - 1]]), { sum: single, carry: next })
          sum = single
          carry = next
        }
        yield draw('done', `${round ? 'No carry is left' : 'There is nothing to add'}, so the upper row is the answer: ${sum}.`, [blank, blank], { good: range(0, width).map((c) => [0, c]) }, [])
        return sum
      },
      code: {
        python: `
def add_up(a, b):
    row = 0xFFFFFFFF  # 32 ones
    total, carry = a & row, b & row           #@ begin
    while carry:
        without = total ^ carry               #@ single
        carry = (total & carry) << 1 & row    #@ push
        total = without                       #@ push
    if total >> 31:  # the first lamp is on: negative
        total = ~(total ^ row)
    return total                              #@ done
`,
        js: `
function addUp(a, b) {
  let sum = a, carry = b;                     //@ begin
  while (carry !== 0) {
    const without = sum ^ carry;              //@ single
    carry = (sum & carry) << 1;               //@ push
    sum = without;                            //@ push
  }
  return sum;                                 //@ done
}
`,
        java: `
class Solution {
  static int addUp(int a, int b) {
    int sum = a, carry = b;                   //@ begin
    while (carry != 0) {
      int without = sum ^ carry;              //@ single
      carry = (sum & carry) << 1;             //@ push
      sum = without;                          //@ push
    }
    return sum;                               //@ done
  }
}
`,
        cpp: `
int addUp(int a, int b) {
  unsigned sum = a, carry = b;                //@ begin
  while (carry != 0) {
    unsigned without = sum ^ carry;           //@ single
    carry = (sum & carry) << 1;               //@ push
    sum = without;                            //@ push
  }
  return (int)sum;                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the carries',
      js: `
function addUp(a, b) {
  return a ^ b;
}
`,
    },
    {
      name: 'Puts the carries in only once',
      js: `
function addUp(a, b) {
  return (a ^ b) ^ ((a & b) << 1);
}
`,
    },
    {
      name: 'Switches on every lamp that is on in one of the rows',
      js: `
function addUp(a, b) {
  return a | b;
}
`,
    },
    {
      name: 'Goes on only while the carries are above 0',
      js: `
function addUp(a, b) {
  let sum = a, carry = b;
  while (carry > 0) {
    const both = sum & carry;
    sum ^= carry;
    carry = both << 1;
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the carries', text: '`a ^ b` gives the right digit for every column that nobody carries into. With 1 and 1 it says 0, and the 1 that belongs into the next column is lost.', wrong: 'Leaves out the carries', shows: { a: 1, b: 1 } },
    { title: 'Doing only one round', text: 'A carry can meet another lamp in the next column and make a new carry there. 3 and 1 need three rounds, because the 1 runs through two columns before it finds a free place.', wrong: 'Puts the carries in only once', shows: { a: 3, b: 1 } },
    { title: 'Taking | for a plus', text: 'If the same lamp is on in both rows, `|` switches it on once. But two lamps worth 4 are 8. `|` is right only when the two numbers have no lamp in common.', wrong: 'Switches on every lamp that is on in one of the rows', shows: { a: 4, b: 4 } },
    { title: 'Testing the carries for > 0', text: 'When the lamp at the left end is on, the row stands for a negative number. That can be so for the carries as well, and they still have to go in. Compare with 0 only.', wrong: 'Goes on only while the carries are above 0', shows: { a: 2, b: -1 } },
    { title: 'Waiting for the end of the row in Python', text: 'A number in Python is as long as it has to be. With a negative number the carry can walk on to the left for ever, as with 9 and -9, because no lamp is the last one. Cut every row down with `& 0xFFFFFFFF`, and turn the result back at the end.' },
  ],
  questions: [
    { q: 'Why does this work for negative numbers without any change?', a: 'Because 32 lamps can only show 2³² different rows, and after the last one comes the first again. Going 5 steps back on this ring ends at the same place as going 2³² − 5 steps on. The row for −5 is just the row for that large number, so adding it is ordinary adding.' },
    { q: 'How do I subtract without a minus?', a: 'Turn the second number around first: `~b` switches every lamp, and one step further is −b. So `a - b` is `addUp(a, addUp(~b, 1))`.' },
    { q: 'How does a processor add, does it wait for the carries?', a: 'It would be too slow to let a carry walk through 64 columns one by one. So it works out in advance whether a group of columns makes a carry or passes one on, for groups of 2, 4, 8 and so on. That takes about as many steps as 64 can be halved.' },
    { q: 'Can I multiply in the same way?', a: 'Yes. Go through the lamps of one number. For each lamp that is on, add the other number, pushed to the left by as many places. That is multiplying on paper, and in base two each line is either the number itself or 0.' },
    { q: 'Is this ever faster than a plus sign?', a: 'No. The plus is a single step of the processor and does all of this inside. The question is there to show what happens in it.' },
  ],
  related: ['xor-of-one-to-n', 'lowest-one-of-a-number', 'in-how-many-bits-do-they-differ'],
}
