const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const WIDTH = 8
const WORTH = range(0, WIDTH).map((c) => 2 ** (WIDTH - 1 - c))
const TOP = WORTH.map(String), EMPTY = Array(WIDTH).fill('')
const bitsOf = (x) => WORTH.map((w) => Math.floor(x / w) % 2)
const ones = (x, r) => bitsOf(x).flatMap((b, c) => (b ? [[r, c]] : []))
const placeOf = (bit) => WIDTH - 1 - Math.log2(bit)
const boxes = (n) => (n === 1 ? '1 box' : `${n} boxes`)
const jars = (n) => (n === 1 ? '1 jar' : `${n} jars`)

export default {
  rank: 161,
  title: 'The lowest one of a number',
  also: ['lowbit', 'lowest set bit', 'rightmost set bit', 'largest power of two that divides n'],
  level: 'easy',
  tags: ['bit tricks', 'maths', 'fenwick tree'],
  topics: ['fenwick-trees'],
  about: 'Find the largest power of two that divides a number. In base two it is the last one of its ones.',

  task: [
    'A beekeeper has filled `n` jars with honey. The boxes for them come in the sizes 1, 2, 4, 8, 16 and so on, always twice as large as the one before. All jars should go into boxes of the same size, and every box has to be full.',
    'Return the largest size that works. In base two this is the worth of the lowest one, the 1 furthest to the right.',
  ],
  call: {
    name: 'lowestOne',
    takes: { n: { type: 'int', label: 'Number of jars', min: 1, max: 2147483647, most: 255 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 88 }, out: 8, why: '88 jars fill 11 boxes of 8. With boxes of 16, five would be full and 8 jars would be left over. In base two 88 is 1011000.' },
    { in: { n: 7 }, out: 1, why: 'An odd number of jars never fits into boxes of 2 or more.' },
    { in: { n: 64 }, out: 64, why: '64 is a power of two itself: a single box holds all jars.' },
  ],
  limits: [
    { is: '1 to 2,147,483,647 jars', so: 'The sizes double, so there are only 31 of them up to there. That is quick to try, but it also works in one step.' },
  ],
  hints: [
    'When can you put the jars of two full boxes together into one box of the next size, without a box being left alone?',
    'Write the number in base two. Where do you see how often it can be halved?',
    'Look at n and -n in base two, as the computer stores them. To get from one to the other, all digits are flipped and then 1 is added.',
  ],
  asks: {
    views: { sizes: { type: 'grid', label: 'boxes for 88 jars' } },
    *steps({ n }) {
      const sizes = [1, 2, 4, 8, 16]
      const draw = (say, tone, k = 5) => ({ say, sizes: { rows: [sizes.map((s, i) => (i < k ? Math.floor(n / s) : '')), sizes.map((s, i) => (i < k ? n % s : ''))], top: sizes.map(String), left: ['full', 'over'], tone } })
      yield draw('There are 88 jars. Above each column stands a size of the boxes.', {}, 0)
      yield draw('With boxes of 1, 2 or 4 every box is full and no jar is left over.', { now: [[0, 0], [0, 1], [0, 2]] }, 3)
      yield draw('Boxes of 16 are too large: five are full, and 8 jars are left over.', { bad: [[0, 4], [1, 4]] })
      yield draw('Boxes of 8 work, and they are the largest that do. Return 8, the size, not the 11 boxes.', { good: [[0, 3], [1, 3]] })
    },
  },
  hidden: [
    { name: 'A single jar', in: { n: 1 }, breaks: 'Code that begins its search at the second binary digit. Here the very first one is the answer.' },
    { name: 'The largest number is odd', in: { n: 2147483647 }, breaks: 'Code that finds the highest one instead of the lowest.', catches: ['Finds the highest one instead of the lowest'] },
    { name: 'The largest power of two', in: { n: 1073741824 }, breaks: 'Code that returns the place instead of the worth.', catches: ['Returns the place instead of the worth', 'Halves only once', 'Keeps the places behind the lowest one as well'] },
    { name: 'One more than a power', in: { n: 65 }, breaks: 'Code that finds the highest one instead of the lowest.', catches: ['Finds the highest one instead of the lowest'] },
    { name: 'Two ones far apart', in: { n: 1610612736 }, breaks: 'Code that halves only once.', catches: ['Finds the highest one instead of the lowest', 'Returns the place instead of the worth', 'Halves only once', 'Keeps the places behind the lowest one as well'] },
    { name: 'Halved only once', in: { n: 6 }, breaks: 'Code that keeps the places behind the lowest one as well.', catches: ['Finds the highest one instead of the lowest', 'Keeps the places behind the lowest one as well'] },
    { name: 'Many zeros at the end', in: { n: 12582912 }, breaks: 'Code that returns the place instead of the worth, or that halves only once.', catches: ['Finds the highest one instead of the lowest', 'Returns the place instead of the worth', 'Halves only once', 'Keeps the places behind the lowest one as well'] },
    { name: 'Only ones', in: { n: 255 }, breaks: 'Code that finds the highest one instead of the lowest.', catches: ['Finds the highest one instead of the lowest'] },
  ],
  random: (r) => ({ n: r.pick([1, 1, 2, 4, 8, 16]) * r.int(1, 15) }),
  worst: (n) => ({ n: 2 ** Math.floor(Math.log2(n)) }),

  approaches: [
    {
      id: 'join-boxes',
      name: 'Join two boxes while that works',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round doubles the size and halves the number of boxes. So there are at most 30 rounds for any int, and for an odd number none at all.',
      idea: [
        'Begin with boxes of size 1, those are always full. If the number of boxes is even, put them together in pairs: half as many boxes of twice the size, all of them full.',
        'If the number of boxes is odd, one would be left over. Then the size cannot grow any more.',
      ],
      right: 'All boxes stay full in every round, so each size that is reached works. If the number of boxes is odd, the next size does not divide n, and neither does any larger one, because each larger size is a multiple of it. So the last size is the largest.',
      use: 'When you want to explain or check the short way. The same loop finds the largest power of three or of ten in a number.',
      views: { sizes: { type: 'grid', label: 'sizes that work so far' } },
      *steps({ n }) {
        const all = [[1, n]]
        while (all.at(-1)[1] % 2 === 0) all.push([all.at(-1)[0] * 2, all.at(-1)[1] / 2])
        const draw = (at, say, k, tone) => ({ at, say, vars: { size: all[k][0] }, sizes: { rows: [all.map(([size], i) => (i <= k ? size : '')), all.map(([, many], i) => (i <= k ? many : ''))], left: ['size', 'boxes'], tone: { [tone]: [[0, k], [1, k]] } } })
        yield draw('begin', `Begin with the smallest boxes: ${jars(n)} fill ${boxes(n)} of size 1.`, 0, 'now')
        for (let k = 1; k < all.length; k++) yield draw('join', `${all[k - 1][1]} is even, so the boxes can be joined in pairs. That makes ${boxes(all[k][1])} of size ${all[k][0]}.`, k, 'now')
        const [size, many] = all.at(-1)
        yield draw('end', many === 1 ? `Only one box is left, and there is nothing to join it with. The largest size is ${size}.` : `${many} is odd, so one box would be left over. The largest size is ${size}.`, all.length - 1, 'good')
        return size
      },
      code: {
        python: `
def lowest_one(n):
    size = 1                                         #@ begin
    while n // size % 2 == 0:
        size *= 2                                    #@ join
    return size                                      #@ end
`,
        js: `
function lowestOne(n) {
  let size = 1;                                      //@ begin
  while (n / size % 2 === 0) {
    size *= 2;                                       //@ join
  }
  return size;                                       //@ end
}
`,
        java: `
class Solution {
  static int lowestOne(int n) {
    int size = 1;                                    //@ begin
    while (n / size % 2 == 0) {
      size *= 2;                                     //@ join
    }
    return size;                                     //@ end
  }
}
`,
        cpp: `
int lowestOne(int n) {
  int size = 1;                                      //@ begin
  while (n / size % 2 == 0) {
    size *= 2;                                       //@ join
  }
  return size;                                       //@ end
}
`,
      },
    },
    {
      id: 'n-and-minus-n',
      name: 'What n and -n have in common',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two operations, whatever the number is. The processor works on all 32 places at the same time.',
      idea: [
        'The computer makes -n out of n in two steps: flip every digit in base two, then add 1.',
        'After the flip, no place has a 1 in both numbers. Adding 1 runs through the ones at the end, turns them back to 0, and stops at the first 0. That is the place of the lowest one of n. Now both have a 1 there, and nowhere else. `n & -n` picks it out.',
      ],
      right: 'Behind the lowest one, n has only zeros, so the flipped number has only ones there. Adding 1 carries through them up to the place of the lowest one, which becomes 1. The places in front are not touched and stay the opposite of n. So this one place is the only 1 that both share.',
      use: 'In every Fenwick tree: `i & -i` says how many values the cell i covers. It is also a quick way to go through the members of a set that is stored as bits.',
      views: { bits: { type: 'grid', label: 'the last eight places in base two' } },
      *steps({ n }) {
        const low = n & -n, flipped = 255 - n, minus = flipped + 1, behind = low - 1
        const draw = (at, say, rows, tone) => ({ at, say, vars: { n }, bits: { rows, top: TOP, left: ['n', 'flipped', '-n', 'both'], tone } })
        yield draw('minus', `This is ${n} in base two. To make -${n}, the computer first flips every digit.`, [bitsOf(n), EMPTY, EMPTY, EMPTY], { now: ones(n, 0) })
        yield draw('minus', 'Flipped, every 1 has become 0 and every 0 has become 1. The two rows have no 1 in common.', [bitsOf(n), bitsOf(flipped), EMPTY, EMPTY], { pair: ones(flipped, 1), now: ones(n, 0) })
        yield draw('minus', behind ? `Now add 1. It turns the ones at the end to 0 and lands on the first 0, at the place worth ${low}.` : 'Now add 1. The last place holds a 0, so the 1 stays right there.', [bitsOf(n), bitsOf(flipped), bitsOf(minus), EMPTY], { now: [[2, placeOf(low)]], pair: ones(behind, 1), gone: ones(behind, 2) })
        yield draw('both', `Keep only the ones that n and -n both have. In front of this place all digits are opposite, so only the ${low} is left.`, [bitsOf(n), bitsOf(flipped), bitsOf(minus), bitsOf(low)], { good: [[0, placeOf(low)], [2, placeOf(low)], [3, placeOf(low)]] })
        yield draw('end', `The lowest one of ${n} is worth ${low}. So ${low} is the largest size for the boxes.`, [bitsOf(n), EMPTY, EMPTY, bitsOf(low)], { good: [[0, placeOf(low)], [3, placeOf(low)]] })
        return low
      },
      code: {
        python: `
def lowest_one(n):
    minus = -n                                       #@ minus
    both = n & minus                                 #@ both
    return both                                      #@ end
`,
        js: `
function lowestOne(n) {
  const minus = -n;                                  //@ minus
  const both = n & minus;                            //@ both
  return both;                                       //@ end
}
`,
        java: `
class Solution {
  static int lowestOne(int n) {
    int minus = -n;                                  //@ minus
    int both = n & minus;                            //@ both
    return both;                                     //@ end
  }
}
`,
        cpp: `
int lowestOne(int n) {
  int minus = -n;                                    //@ minus
  int both = n & minus;                              //@ both
  return both;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Finds the highest one instead of the lowest',
      js: `
function lowestOne(n) {
  let size = 1;
  while (size * 2 <= n) size *= 2;
  return size;
}
`,
    },
    {
      name: 'Returns the place instead of the worth',
      js: `
function lowestOne(n) {
  let place = 1;
  while (n % 2 === 0) {
    n /= 2;
    place++;
  }
  return place;
}
`,
    },
    {
      name: 'Halves only once',
      js: `
function lowestOne(n) {
  return n % 2 === 0 ? 2 : 1;
}
`,
    },
    {
      name: 'Keeps the places behind the lowest one as well',
      js: `
function lowestOne(n) {
  return n ^ (n - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking from the wrong side', text: 'The largest power of two that is not larger than n is the highest one, 64 for 88. But 88 jars do not fill boxes of 64. Asked for is the last 1 from the left, the first one from the right.', wrong: 'Finds the highest one instead of the lowest', shows: { n: 88 } },
    { title: 'Returning the place', text: 'For 88 the lowest one stands at the fourth place from the right, but it is worth 8. For 1 and 2 place and worth are the same number, so small tests do not show the mistake.', wrong: 'Returns the place instead of the worth', shows: { n: 88 } },
    { title: 'Stopping after the first halving', text: 'That a number is even only says that boxes of 2 work. Boxes of 4 or 8 may work too. Go on until the number of boxes is odd.', wrong: 'Halves only once', shows: { n: 88 } },
    { title: 'Mixing up `^` and `&`', text: '`n ^ (n - 1)` marks every place that changes when 1 is taken away: the lowest one and all zeros behind it. For 88 that gives 15 and not 8.', wrong: 'Keeps the places behind the lowest one as well', shows: { n: 88 } },
  ],
  questions: [
    { q: 'What is this used for?', a: 'In a Fenwick tree the cell i covers the last `i & -i` values up to i. Adding this number leads to the next cell that has to change, subtracting it leads to the next one to add up. Without this step the whole tree would not work.' },
    { q: 'What happens for 0?', a: '0 has no 1. `0 & -0` gives 0, which can serve as an answer for that. In Python and JavaScript the loop with the boxes would never end, because 0 stays even for ever. In Java, and often in C++ too, the program breaks off: `size` doubles until it no longer fits into an int and becomes 0, and then comes a division by 0. That is why n begins at 1 here.' },
    { q: 'How do I get the place instead of the worth?', a: 'Count how often you can halve, and add 1: 88 can be halved 3 times, so it is the fourth place. Ready functions count the places from 0 and give 3 here: `Integer.numberOfTrailingZeros(n)` in Java and `__builtin_ctz(n)` in many C++ compilers. In Python `(n & -n).bit_length() - 1` does the same.' },
    { q: 'Does it work in Python, where numbers have no fixed width?', a: 'Yes. Python treats a negative number as if it had endlessly many ones in front. The places from the lowest one down look the same, and in front of it nothing is shared.' },
  ],
  related: ['is-it-a-power-of-two', 'how-many-ones-in-base-two'],
}
