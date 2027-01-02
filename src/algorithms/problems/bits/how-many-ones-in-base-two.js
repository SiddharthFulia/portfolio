const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const WIDTH = 8
const WORTH = range(0, WIDTH).map((c) => 2 ** (WIDTH - 1 - c))
const TOP = WORTH.map(String)
const bitsOf = (x) => WORTH.map((w) => Math.floor(x / w) % 2)
const ones = (x, r = 0) => bitsOf(x).flatMap((b, c) => (b ? [[r, c]] : []))
const soFar = (n) => (n === 1 ? '1 so far' : `${n} so far`)

export default {
  rank: 159,
  title: 'How many ones in base two',
  known: ['Hamming weight', 'popcount'],
  also: ['number of 1 bits', 'count set bits', 'population count'],
  level: 'easy',
  tags: ['bit tricks', 'counting', 'divide and conquer'],
  topics: ['divide-conquer'],
  about: 'Count how many ones a whole number has when it is written in base two.',

  task: [
    'A school keeps the register of a class in a single number `n`. Every pupil has a place of their own in base two: the first one is worth 1, the second one 2, the third one 4, the next one 8 and so on. A 1 at this place means that the pupil is there today, a 0 that they are not.',
    'How many pupils are there? In other words: return how many ones `n` has in base two.',
  ],
  call: {
    name: 'countOnes',
    takes: { n: { type: 'int', label: 'The number', min: 0, max: 2147483647, most: 255 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 75 }, out: 4, why: '75 is 64 + 8 + 2 + 1, in base two 1001011. These are four ones and three zeros.' },
    { in: { n: 16 }, out: 1, why: '16 is 10000 in base two. Only the fifth pupil is there.' },
    { in: { n: 0 }, out: 0, why: 'Nobody has come today.' },
  ],
  limits: [
    { is: 'A number from 0 to 2,147,483,647', so: 'That makes at most 31 digits in base two. Every way is fast here, but they differ in what the number of steps depends on.' },
  ],
  hints: [
    'How do you find out whether a number is odd? What does that say about its last digit in base two?',
    'If you halve a number and drop the rest, what happens to its digits in base two?',
    'Compare a number with the number before it, both in base two. 12 is 1100 and 11 is 1011. Which digits have changed?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the number in base two' } },
    *steps({ n }) {
      const draw = (say, tone, row = bitsOf(n)) => ({ say, bits: { rows: [row], top: TOP, tone } })
      yield draw('You get the number 75. Above each place stands what a 1 there is worth.', {}, Array(WIDTH).fill(''))
      yield draw('75 is 64 + 8 + 2 + 1. So there is a 1 at these four places, and a 0 everywhere else.', { now: ones(n) })
      yield draw('Zeros do not count, however many there are.', { bad: bitsOf(n).flatMap((b, c) => (b ? [] : [[0, c]])) })
      yield draw('There are four ones. Return the number 4.', { good: ones(n) })
    },
  },
  hidden: [
    { name: 'The number 1', in: { n: 1 }, breaks: 'Code that stops when 1 is left.', catches: ['Stops when 1 is left'] },
    { name: 'All 31 places are on', in: { n: 2147483647 }, breaks: 'Code that looks at 16 places only.', catches: ['Counts the ones in base ten', 'Stops when 1 is left', 'Looks at 16 places only'] },
    { name: 'Only the highest place', in: { n: 1073741824 }, breaks: 'Code that counts all digits in base two, zeros included.', catches: ['Counts all digits in base two, zeros included', 'Counts the ones in base ten', 'Stops when 1 is left', 'Looks at 16 places only'] },
    { name: 'Every second place', in: { n: 1431655765 }, breaks: 'Code that counts the ones in base ten.', catches: ['Counts all digits in base two, zeros included', 'Counts the ones in base ten', 'Stops when 1 is left', 'Looks at 16 places only'] },
    { name: 'Only places in the upper half', in: { n: 2147418112 }, breaks: 'Code that looks at 16 places only.', catches: ['Counts all digits in base two, zeros included', 'Counts the ones in base ten', 'Stops when 1 is left', 'Looks at 16 places only'] },
    { name: 'A single one at the end', in: { n: 129 }, breaks: 'Code that counts all digits in base two, zeros included.', catches: ['Counts all digits in base two, zeros included', 'Counts the ones in base ten', 'Stops when 1 is left'] },
    { name: 'Ones in base ten', in: { n: 111 }, breaks: 'Code that counts the ones in base ten, or that stops when 1 is left.', catches: ['Counts all digits in base two, zeros included', 'Counts the ones in base ten', 'Stops when 1 is left'] },
  ],
  random: (r) => ({ n: r.int(0, 255) }),

  approaches: [
    {
      id: 'digit-after-digit',
      name: 'Look at one digit after the other',
      time: 'O(b)', space: 'O(1)', growth: false,
      cost: 'b is how many digits the number has in base two, at most 31 here. Each digit takes one step, whether it is a 1 or a 0.',
      idea: [
        'The last digit in base two is 1 if the number is odd, and 0 if it is even. `n & 1` reads it.',
        'Count it, then cut it off with `n >> 1`. That moves all other digits one place to the right. Go on until nothing is left.',
      ],
      right: 'Each round reads one digit and removes exactly this one, so every digit is read once. When the number has become 0, there are only zeros left, and they would add nothing.',
      use: 'When you need to do something with every digit, not only count them. It also works in any other base: divide by 10 and you go through the digits of a usual number.',
      views: { bits: { type: 'grid', label: 'what is left of the number' } },
      *steps({ n }) {
        let count = 0
        const draw = (at, say, x, tone) => ({ at, say, vars: { n: x, count }, bits: { rows: [bitsOf(x)], top: TOP, tone } })
        yield draw('begin', `The number is ${n}. Read its digits from the right, and count the ones.`, n, {})
        while (n > 0) {
          const last = n % 2
          count += last
          yield draw(['read', 'cut'], `${n} is ${last ? 'odd' : 'even'}, so its last digit is ${last}. ${last ? `Count it: ${soFar(count)}.` : 'Nothing to count.'} Cut it off, ${n >> 1} is left.`, n, { [last ? 'good' : 'gone']: [[0, WIDTH - 1]] })
          n >>= 1
        }
        yield draw('end', `Nothing is left of the number. It had ${count} ${count === 1 ? 'one' : 'ones'}.`, 0, {})
        return count
      },
      code: {
        python: `
def count_ones(n):
    count = 0                                        #@ begin
    while n > 0:
        count += n & 1                               #@ read
        n >>= 1                                      #@ cut
    return count                                     #@ end
`,
        js: `
function countOnes(n) {
  let count = 0;                                     //@ begin
  while (n > 0) {
    count += n & 1;                                  //@ read
    n >>= 1;                                         //@ cut
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int countOnes(int n) {
    int count = 0;                                   //@ begin
    while (n > 0) {
      count += n & 1;                                //@ read
      n >>= 1;                                       //@ cut
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
int countOnes(int n) {
  int count = 0;                                     //@ begin
  while (n > 0) {
    count += n & 1;                                  //@ read
    n >>= 1;                                         //@ cut
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'remove-the-lowest',
      name: 'Remove the lowest one each time',
      time: 'O(k)', space: 'O(1)', growth: false,
      cost: 'k is how many ones there are. Each round removes one of them, the zeros between cost nothing. For a number like 1,073,741,824 that is a single round instead of 31.',
      idea: [
        'Take 1 away from a number and look at the digits: the lowest one becomes 0, and the zeros behind it become ones. Everything in front of it stays.',
        'So `n & (n - 1)`, which keeps only the ones that both have, is the number without its lowest one. Count how often you can do that until 0 is left.',
      ],
      right: 'In front of the lowest one both numbers are equal, so all of that is kept. From the lowest one on, one of them always has a 0. So exactly one 1 disappears in each round, and the number of rounds is the number of ones.',
      use: 'When numbers have few ones, for example sets with few members. The trick turns up in many other tasks as well.',
      views: { bits: { type: 'grid', label: 'the ones that both have' } },
      *steps({ n }) {
        let count = 0
        const empty = Array(WIDTH).fill('')
        const draw = (at, say, rows, tone) => ({ at, say, vars: { n, count }, bits: { rows, top: TOP, left: ['n', 'n - 1', 'both'], tone } })
        yield draw('begin', n ? `The number is ${n}. Remove one 1 after the other, and count the rounds.` : 'The number is 0, so there is no 1 to remove.', [bitsOf(n), empty, empty], {})
        while (n > 0) {
          const less = n - 1, both = n & less, low = WIDTH - 1 - Math.log2(n - both)
          count++
          const rows = [bitsOf(n), bitsOf(less), bitsOf(both)], from = n
          n = both
          yield draw(['remove', 'count'], `${from} less 1 is ${less}. The lowest one, worth ${from - both}, is off there, and only what stands in front of it is in both. That is ${both}, after ${count === 1 ? '1 round' : `${count} rounds`}.`, rows, { bad: [[0, low]], good: ones(both, 2) })
        }
        yield draw('end', `No 1 is left. It took ${count === 1 ? '1 round' : `${count} rounds`}, so there ${count === 1 ? 'was 1 one' : `were ${count} ones`}.`, [bitsOf(0), empty, empty], {})
        return count
      },
      code: {
        python: `
def count_ones(n):
    count = 0                                        #@ begin
    while n > 0:
        n &= n - 1                                   #@ remove
        count += 1                                   #@ count
    return count                                     #@ end
`,
        js: `
function countOnes(n) {
  let count = 0;                                     //@ begin
  while (n > 0) {
    n &= n - 1;                                      //@ remove
    count++;                                         //@ count
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int countOnes(int n) {
    int count = 0;                                   //@ begin
    while (n > 0) {
      n &= n - 1;                                    //@ remove
      count++;                                       //@ count
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
int countOnes(int n) {
  int count = 0;                                     //@ begin
  while (n > 0) {
    n &= n - 1;                                      //@ remove
    count++;                                         //@ count
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'add-neighbours',
      name: 'Add neighbours, all at once',
      time: 'O(log b)', space: 'O(1)', growth: false,
      cost: 'Each round halves the number of groups: 32 digits need five rounds, whatever they look like. One addition works on all groups of the number at the same time.',
      idea: [
        'See every digit as a little counter: it says how many ones stand at this place, 0 or 1. Add each counter to its neighbour, and you have counters for pairs of places. Add these in pairs too, and you have counters for four places, then eight, sixteen and thirty-two.',
        'All counters live in the same number, side by side. A mask such as 0x55555555 picks every second one. The others are moved next to them with `>>`, and then a single addition does all of them.',
      ],
      right: 'After each round, every group holds the number of ones that stood at its places in the beginning. The groups have enough room: two places can hold a number up to 3 and need at most 2, four places can hold 15 and need at most 4. So no counter runs over into the next. The last group covers all places.',
      use: 'When very many numbers have to be counted and there is no ready command. Many processors have one, and then the function of your language is the best choice.',
      views: { sums: { type: 'grid', label: 'counters for 1, 2, 4 and 8 places' }, bits: { type: 'grid', label: 'all counters side by side in n' } },
      *steps({ n }) {
        // One row for each round. A counter stands at the end of the places it is for
        const rows = [bitsOf(n), ...[2, 4, 8].map(() => Array(WIDTH).fill(''))]
        const ends = (size) => range(1, WIDTH / size + 1).map((i) => i * size - 1)
        const draw = (at, say, x, size, tone) => ({ at, say, vars: { n: x }, sums: { rows: rows.map((r) => [...r]), left: ['1', '2', '4', '8'], tone }, bits: { rows: [bitsOf(x)], top: TOP, left: ['n'], tone: { pair: range(0, WIDTH).filter((c) => Math.floor(c / size) % 2 === 0).map((c) => [0, c]) } } })
        yield draw('begin', `These are the last eight digits of ${n}. Read each of them as a counter for its own place.`, n, 1, { now: ends(1).map((c) => [0, c]) })
        const names = { 1: 'two places', 2: 'four places', 4: 'eight places' }
        for (const [round, [shift, mask]] of [[1, 0x55555555], [2, 0x33333333], [4, 0x0f0f0f0f]].entries()) {
          n = (n & mask) + (n >> shift & mask)
          const sums = ends(shift * 2).map((c) => {
            const [a, b] = [rows[round][c - shift], rows[round][c]]
            rows[round + 1][c] = a + b
            return `${a} + ${b}`
          })
          yield draw('add', `Add the neighbours: ${sums.length > 1 ? `${sums.slice(0, -1).join(', ')} and ${sums.at(-1)}` : sums[0]}. ${sums.length > 1 ? 'Each counter now stands' : 'The counter now stands'} for ${names[shift]}.`, n, shift * 2, { now: ends(shift * 2).map((c) => [round + 1, c]), pair: ends(shift).map((c) => [round, c]) })
        }
        yield draw('add', 'Two more rounds would add the digits further to the left. Here they are all 0, so nothing changes.', n, WIDTH, { kept: [[3, WIDTH - 1]] })
        yield draw('end', `One counter for all places is left. It says ${n}.`, n, WIDTH, { good: [[3, WIDTH - 1]] })
        return n
      },
      code: {
        python: `
def count_ones(n):
    rounds = [(1, 0x55555555), (2, 0x33333333), (4, 0x0F0F0F0F),
              (8, 0x00FF00FF), (16, 0x0000FFFF)]     #@ begin
    for shift, mask in rounds:
        n = (n & mask) + (n >> shift & mask)         #@ add
    return n                                         #@ end
`,
        js: `
function countOnes(n) {
  const masks = [0x55555555, 0x33333333, 0x0f0f0f0f, 0x00ff00ff, 0x0000ffff];   //@ begin
  let shift = 1;
  for (const mask of masks) {
    n = (n & mask) + (n >> shift & mask);            //@ add
    shift *= 2;
  }
  return n;                                          //@ end
}
`,
        java: `
class Solution {
  static int countOnes(int n) {
    int[] masks = {0x55555555, 0x33333333, 0x0f0f0f0f, 0x00ff00ff, 0x0000ffff};   //@ begin
    int shift = 1;
    for (int mask : masks) {
      n = (n & mask) + (n >> shift & mask);          //@ add
      shift *= 2;
    }
    return n;                                        //@ end
  }
}
`,
        cpp: `
int countOnes(int n) {
  int shift = 1;
  for (int mask : {0x55555555, 0x33333333, 0x0f0f0f0f, 0x00ff00ff, 0x0000ffff}) {   //@ begin
    n = (n & mask) + (n >> shift & mask);            //@ add
    shift *= 2;
  }
  return n;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts all digits in base two, zeros included',
      js: `
function countOnes(n) {
  let count = 0;
  while (n > 0) {
    count++;
    n >>= 1;
  }
  return count;
}
`,
    },
    {
      name: 'Counts the ones in base ten',
      js: `
function countOnes(n) {
  return String(n).split("").filter((digit) => digit === "1").length;
}
`,
    },
    {
      name: 'Stops when 1 is left',
      js: `
function countOnes(n) {
  let count = 0;
  while (n > 1) {
    count += n & 1;
    n >>= 1;
  }
  return count;
}
`,
    },
    {
      name: 'Looks at 16 places only',
      js: `
function countOnes(n) {
  let count = 0;
  for (let place = 0; place < 16; place++) count += n >> place & 1;
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping one digit too early', text: 'The highest digit of every number is a 1. A loop that ends at 1 instead of 0 leaves out exactly this one, so the result is always one too small.', wrong: 'Stops when 1 is left', shows: { n: 16 } },
    { title: 'Counting the rounds instead of the ones', text: 'When you cut off digit after digit, the number of rounds is the length of the number in base two. Only a round with a 1 counts.', wrong: 'Counts all digits in base two, zeros included', shows: { n: 75 } },
    { title: 'Staying in base ten', text: 'The number 111 has three ones as you read it, but in base two it is 1101111 and has six. Turn it into base two first.', wrong: 'Counts the ones in base ten', shows: { n: 111 } },
    { title: 'Forgetting the upper places', text: 'A loop over 16 places works for all numbers up to 65,535. An int has 32 places.' },
  ],
  questions: [
    { q: 'Is there a ready function for this?', a: 'Yes. Python has `n.bit_count()`, or `bin(n).count("1")` in older versions, Java has `Integer.bitCount(n)`, and C++20 has `std::popcount((unsigned)n)`. JavaScript has none.' },
    { q: 'What happens with negative numbers?', a: 'They are stored with ones at the front: -1 has 32 of them. The first two solutions would say 0, because they stop when n is not above 0. Test for `n != 0` instead. In Java and JavaScript the first one also needs `>>>`, which fills up with zeros: `>>` fills up with ones, so the loop would never end. In C++ take n as `unsigned`, and in Python begin with `n & 0xFFFFFFFF`.' },
    { q: 'What is this good for?', a: 'A number can stand for a set, with one digit for each element. Then this is the size of the set. And the ones of `a ^ b` say at how many places two codes differ, which is used to find errors in transmitted data.' },
    { q: 'How do I get the counts for all numbers from 0 to n at once?', a: 'Use what you know already: `count[i] = count[i >> 1] + (i & 1)`. The number without its last digit has been counted before. That takes one step for each number.' },
  ],
  related: ['number-without-a-partner'],
}
