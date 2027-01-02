const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const tiles = (n) => `${n} tile${n === 1 ? '' : 's'}`

export default {
  rank: 111,
  title: 'Whole square root',
  known: ['integer square root', 'Heron’s method', 'Newton’s method'],
  also: ['sqrt(x)', 'square root without a library'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['binary search', 'maths'],
  topics: ['searching'],
  about: 'Find the largest whole number whose square is not larger than n, without a root function.',

  task: [
    'You have `n` square tiles, all of the same size, and want to lay a full square with them: as many rows as there are tiles in a row. Tiles may be left over, but none may be missing.',
    'Return how many tiles one side of the largest possible square has. Do not use a root or power function.',
  ],
  call: {
    name: 'wholeRoot',
    takes: { n: { type: 'long', label: 'Number of tiles', min: 0, max: 100000000000000, most: 99 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 32 }, out: 5, why: '5 rows of 5 need 25 tiles, and 7 are left. For 6 rows of 6 you would need 36.' },
    { in: { n: 49 }, out: 7, why: '7 times 7 is 49, so no tile is left over.' },
    { in: { n: 3 }, out: 1, why: 'Two rows of two would need 4 tiles. One of the three is laid.' },
  ],
  limits: [
    { is: 'n from 0 to 100,000,000,000,000', so: 'The answer is at most 10,000,000. Trying all sides takes that many steps, halving takes 47.' },
    { is: 'n does not fit into 32 bits', so: 'Neither does a square. In Java and C++ use a 64-bit type, and even there the square of n itself does not fit.', met: ({ n }) => n > 2147483647 },
  ],
  hints: [
    'How do you check whether a side is possible? If a side is too long, what about all longer ones?',
    'The sides from 0 to n answer the question “are there enough tiles?” with yes at first and with no from some side on. Which search fits that?',
    'Do not multiply two large numbers. Whether side times side is at most n can also be asked as: is side at most n divided by side?',
  ],
  asks: {
    views: { square: { type: 'grid', label: 'the tiles, numbered as they are laid' } },
    *steps() {
      const small = (s) => range(0, s).flatMap((y) => range(0, s).map((x) => [y, x]))
      const edge = [...range(0, 5).map((y) => [y, 5]), ...range(0, 6).map((x) => [5, x])]
      const rows = (full) => range(0, 6).map((y) => range(0, 6).map((x) => {
        if (y < 5 && x < 5) return y * 5 + x + 1
        const at = 26 + edge.findIndex(([a, b]) => a === y && b === x)
        return at <= full ? at : null
      }))
      yield { say: 'There are 32 tiles. How large a full square can be laid with them?', vars: { n: 32 }, square: { rows: rows(25), tone: {} } }
      yield { say: 'Five rows of five are possible. That takes 25 tiles.', vars: { n: 32 }, square: { rows: rows(25), tone: { good: small(5) } } }
      yield { say: 'Seven tiles are left. A larger square needs one more row and one more column: 11 tiles.', vars: { n: 32 }, square: { rows: rows(32), tone: { good: small(5), pair: edge.slice(0, 7) } } }
      yield { say: 'Four are missing at the end, so a side of 6 is not possible. The answer is 5.', vars: { n: 32 }, square: { rows: rows(32), tone: { good: small(5), pair: edge.slice(0, 7), bad: edge.slice(7) } } }
    },
  },
  hidden: [
    { name: 'No tiles', in: { n: 0 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'One tile', in: { n: 1 }, breaks: 'Code that does not count a square that uses up all tiles.', catches: ['Does not count a square that uses up all tiles'] },
    { name: 'One less than a square', in: { n: 24 }, breaks: 'Code that rounds the root to the nearest whole number.', catches: ['Rounds the root to the nearest whole number', 'Takes half of n for the root'] },
    { name: 'One more than a square', in: { n: 82 }, breaks: 'Code that takes half of n for the root.', catches: ['Takes half of n for the root'] },
    { name: 'A square of four', in: { n: 4 }, breaks: 'Code that does not count a square that uses up all tiles.', catches: ['Does not count a square that uses up all tiles'] },
    { name: 'The largest square in 32 bits', in: { n: 2147395600 }, breaks: 'Code that works out the square with 32 bits only.', catches: ['Does not count a square that uses up all tiles', 'Works out the square with 32 bits only', 'Takes half of n for the root'] },
    { name: 'One more than 32 bits can hold', in: { n: 2147483648 }, breaks: 'Code that rounds the root to the nearest whole number, or that works out the square with 32 bits only.', catches: ['Rounds the root to the nearest whole number', 'Works out the square with 32 bits only', 'Takes half of n for the root'] },
    { name: 'One less than the largest', in: { n: 99999999999999 }, breaks: 'Code that takes half of n for the root, or that rounds the root to the nearest whole number.', catches: ['Rounds the root to the nearest whole number', 'Works out the square with 32 bits only', 'Takes half of n for the root'] },
    { name: 'The largest n', in: { n: 100000000000000 }, breaks: 'Code that does not count a square that uses up all tiles, or that works out the square with 32 bits only.', catches: ['Does not count a square that uses up all tiles', 'Works out the square with 32 bits only', 'Takes half of n for the root'] },
    { name: 'Random, size 1,000,000,000,000', size: 1000000000000, make: 'random', breaks: 'Code that takes half of n for the root, or that works out the square with 32 bits only.', catches: ['Works out the square with 32 bits only', 'Takes half of n for the root'] },
    { name: 'Hardest, size 1,000,000,000,000', size: 1000000000000, make: 'worst', breaks: 'Code that does not count a square that uses up all tiles, or that takes half of n for the root.', catches: ['Does not count a square that uses up all tiles', 'Works out the square with 32 bits only', 'Takes half of n for the root'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.floor(n / 2), n) : r.int(0, 99) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'count-up',
      name: 'Try one side after the other',
      time: 'O(√n)', space: 'O(1)',
      cost: 'One multiplication for each side up to the answer. For the largest n that is 10 million.',
      idea: ['Begin with side 0. As long as there are enough tiles for a square that is one longer, make the side one longer.'],
      right: 'When the loop stops, there are enough tiles for `side` and not for `side + 1`. Longer sides need even more tiles, so none of them is possible either.',
      use: 'When n is small, or as a check for the faster versions. Up to a million it needs a thousand steps, which nobody notices.',
      views: { table: { type: 'grid', look: 'table', label: 'sides and the tiles they need' } },
      *steps({ n }) {
        let side = 0
        const draw = (at, say, upTo, tone) => ({ at, say, vars: { n, side }, table: { rows: [range(0, upTo + 1), range(0, upTo + 1).map((s) => s * s)], left: ['side', 'tiles'], tone } })
        yield draw('begin', `A square with side 0 needs no tile. It is possible in any case, with ${tiles(n)} too.`, 0, { good: [[0, 0], [1, 0]] })
        while ((side + 1) * (side + 1) <= n) {
          side++
          yield draw('longer', `Side ${side} needs ${tiles(side * side)}. ${side * side === n ? 'That is exactly what is there' : `There are ${n}`}, so side becomes ${side}.`, side, { good: [[0, side], [1, side]] })
        }
        const next = side + 1
        yield draw('done', `Side ${next} would need ${tiles(next * next)}, but there ${n === 1 ? 'is' : 'are'} only ${n}. The answer is ${side}.`, next, { good: [[0, side], [1, side]], bad: [[0, next], [1, next]] })
        return side
      },
      code: {
        python: `
def whole_root(n):
    side = 0                                #@ begin
    while (side + 1) * (side + 1) <= n:
        side += 1                           #@ longer
    return side                             #@ done
`,
        js: `
function wholeRoot(n) {
  let side = 0;                             //@ begin
  while ((side + 1) * (side + 1) <= n) {
    side++;                                 //@ longer
  }
  return side;                              //@ done
}
`,
        java: `
class Solution {
  static int wholeRoot(long n) {
    long side = 0;                          //@ begin
    while ((side + 1) * (side + 1) <= n) {
      side++;                               //@ longer
    }
    return (int) side;                      //@ done
  }
}
`,
        cpp: `
int wholeRoot(long long n) {
  long long side = 0;                       //@ begin
  while ((side + 1) * (side + 1) <= n) {
    side++;                                 //@ longer
  }
  return (int)side;                         //@ done
}
`,
      },
    },
    {
      id: 'halve-the-sides',
      name: 'Halve the range of sides',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round halves the range between a side that is possible and one that is not. For the largest n that is 47 rounds.',
      idea: [
        'Keep two sides: `lo` is known to be possible, `hi` is known to be too long. At the start these are 0 and n + 1.',
        'Try the side in the middle. If the tiles are enough, it becomes the new `lo`, otherwise the new `hi`. When the two are neighbours, `lo` is the answer.',
        'Test with a division, `middle <= n / middle`. The square of a large middle does not fit into 64 bits.',
      ],
      right: 'If a side is possible, every shorter one is too, and if it is too long, so is every longer one. So one test decides about a whole part of the range. `lo` always stays possible and `hi` always too long, and with nothing between them `lo` is the longest possible side.',
      use: 'Whenever you can test an answer but not work it out directly, and the tests say yes up to some point and no from there on. Only the test changes from problem to problem.',
      views: { sides: { type: 'line', label: 'the sides from 0 to n + 1' }, tried: { type: 'grid', look: 'table', label: 'sides tried, and the tiles they need' } },
      *steps({ n }) {
        let lo = 0, hi = n + 1
        const tried = []
        const table = () => ({ rows: [[...tried], tried.map((s) => s * s)], left: ['side', 'tiles'], tone: { good: tried.flatMap((s, i) => s <= n / s ? [[0, i], [1, i]] : []), bad: tried.flatMap((s, i) => s <= n / s ? [] : [[0, i], [1, i]]) } })
        const draw = (at, say, vars, more) => ({ at, say, vars: { n, lo, hi, ...vars }, sides: { from: 0, to: n + 1, ...more }, tried: table() })
        yield draw('begin', `Side 0 is possible in any case. Side ${n + 1} is too long, because a single row would need more than ${tiles(n)}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { good: [lo], bad: [hi] } })
        while (hi - lo > 1) {
          const middle = Math.floor((lo + hi) / 2), fits = middle <= n / middle, was = { lo, hi }
          if (fits) lo = middle; else hi = middle
          tried.push(middle)
          yield draw(fits ? 'fits' : 'too-long', `Side ${middle} needs ${tiles(middle * middle)}. ${fits ? `That is possible, so lo moves up to ${lo}` : `That is too many, so hi moves down to ${hi}`}.`, { middle }, { at: { middle }, points: [was.lo, middle, was.hi], span: { open: [was.lo, was.hi] }, tone: { good: fits ? [was.lo, middle] : [was.lo], bad: fits ? [was.hi] : [middle, was.hi] } })
        }
        yield draw('done', `${lo} is possible and ${hi} is too long, with nothing in between. The answer is ${lo}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { good: [lo], bad: [hi] } })
        return lo
      },
      code: {
        python: `
def whole_root(n):
    lo, hi = 0, n + 1                       #@ begin
    while hi - lo > 1:
        middle = (lo + hi) // 2
        if middle <= n // middle:
            lo = middle                     #@ fits
        else:
            hi = middle                     #@ too-long
    return lo                               #@ done
`,
        js: `
function wholeRoot(n) {
  let lo = 0, hi = n + 1;                   //@ begin
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    if (middle <= n / middle) lo = middle;  //@ fits
    else hi = middle;                       //@ too-long
  }
  return lo;                                //@ done
}
`,
        java: `
class Solution {
  static int wholeRoot(long n) {
    long lo = 0, hi = n + 1;                //@ begin
    while (hi - lo > 1) {
      long middle = (lo + hi) / 2;
      if (middle <= n / middle) lo = middle;    //@ fits
      else hi = middle;                     //@ too-long
    }
    return (int) lo;                        //@ done
  }
}
`,
        cpp: `
int wholeRoot(long long n) {
  long long lo = 0, hi = n + 1;             //@ begin
  while (hi - lo > 1) {
    long long middle = (lo + hi) / 2;
    if (middle <= n / middle) lo = middle;  //@ fits
    else hi = middle;                       //@ too-long
  }
  return (int)lo;                           //@ done
}
`,
      },
    },
    {
      id: 'rectangle-to-square',
      name: 'Turn a rectangle into a square',
      time: 'O(log n)', space: 'O(1)',
      cost: 'While the side is far too long, each round about halves it. Close to the answer the number of right digits doubles. For the largest n that is 27 rounds in all.',
      idea: [
        'Lay all tiles in one long row: a rectangle with the sides n and 1. If one side is too long for a square, the other one is too short. The root lies between them.',
        'So take the mean of both sides as the new side, and work out the other one by dividing. The rectangle comes closer to a square each time. Stop when the side is not longer than the other one.',
      ],
      right: 'The mean of two numbers whose product is n is never smaller than the root of n. Rounded down, it is therefore never smaller than the answer. As long as the side is too long, the mean is smaller than the side, so the loop moves on and comes to an end. At that moment side times side is at most n, and since the side never fell below the answer, it is the answer.',
      use: 'When few rounds matter, or for decimal roots. For those leave out the rounding, begin with n + 1, and stop as soon as the side no longer gets smaller. The method is some two thousand years old.',
      views: { sides: { type: 'line', label: 'the two sides of the rectangle' }, shapes: { type: 'grid', look: 'table', label: 'the rectangles so far' } },
      *steps({ n }) {
        let side = n
        const all = [n]
        const draw = (at, say, vars, more, tone) => ({ at, say, vars: { n, side, ...vars }, sides: { from: 0, to: Math.max(n, 1), ...more }, shapes: { rows: [[...all], all.map((s, i) => s && (i < all.length - 1 || at !== 'mean') ? Math.floor(n / s) : null)], left: ['side', 'other'], tone: tone ?? {} } })
        if (!n) { yield draw('empty', 'Without tiles there is no rectangle and nothing to divide by. The answer is 0.', {}, { points: [0], tone: { good: [0] } }); return 0 }
        yield draw('begin', `Begin with one long row: ${side} by 1.`, {}, { at: { side }, points: side > 1 ? [1, side] : [1], span: { root: [1, side] }, tone: { now: [side], pair: side > 1 ? [1] : [] } })
        while (side > Math.floor(n / side)) {
          const old = side, other = Math.floor(n / side)
          side = Math.floor((old + other) / 2)
          all.push(side)
          yield draw('mean', `${n} / ${old} is ${other}${n % old ? ', rounded down' : ''}. ${old} is too long and ${other} too short. Their mean${(old + other) % 2 ? ', rounded down,' : ''} is ${side}.`, {}, { at: { side }, points: [...new Set([other, side, old])], span: { root: [other, old] }, tone: { bad: [old], pair: [other].filter((x) => x !== side), now: [side] } }, { bad: [[0, all.length - 2]], pair: [[1, all.length - 2]], now: [[0, all.length - 1]] })
        }
        const other = Math.floor(n / side)
        yield draw('done', `${n} / ${side} is ${other}${n % side ? ', rounded down' : ''}, so ${side} is no longer too long: ${side} times ${side} is ${side * side}. The answer is ${side}.`, {}, { at: { side }, points: [...new Set([side, other])], tone: { pair: other === side ? [] : [other], good: [side] } }, { good: [[0, all.length - 1]], pair: [[1, all.length - 1]] })
        return side
      },
      code: {
        python: `
def whole_root(n):
    if n == 0:
        return 0                            #@ empty
    side = n                                #@ begin
    while side > n // side:
        side = (side + n // side) // 2      #@ mean
    return side                             #@ done
`,
        js: `
function wholeRoot(n) {
  if (n === 0) return 0;                    //@ empty
  let side = n;                             //@ begin
  while (side > Math.floor(n / side)) {
    side = Math.floor((side + Math.floor(n / side)) / 2);   //@ mean
  }
  return side;                              //@ done
}
`,
        java: `
class Solution {
  static int wholeRoot(long n) {
    if (n == 0) return 0;                   //@ empty
    long side = n;                          //@ begin
    while (side > n / side) {
      side = (side + n / side) / 2;         //@ mean
    }
    return (int) side;                      //@ done
  }
}
`,
        cpp: `
int wholeRoot(long long n) {
  if (n == 0) return 0;                     //@ empty
  long long side = n;                       //@ begin
  while (side > n / side) {
    side = (side + n / side) / 2;           //@ mean
  }
  return (int)side;                         //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rounds the root to the nearest whole number',
      js: `
function wholeRoot(n) {
  return Math.round(Math.sqrt(n));
}
`,
    },
    {
      name: 'Does not count a square that uses up all tiles',
      js: `
function wholeRoot(n) {
  let side = 0;
  while ((side + 1) * (side + 1) < n) side++;
  return side;
}
`,
    },
    {
      name: 'Works out the square with 32 bits only',
      js: `
function wholeRoot(n) {
  let lo = 0, hi = Math.min(n, 2147483646) + 1;
  while (hi - lo > 1) {
    const middle = Math.floor((lo + hi) / 2);
    if (Math.imul(middle, middle) <= n) lo = middle; else hi = middle;
  }
  return lo;
}
`,
    },
    {
      name: 'Takes half of n for the root',
      js: `
function wholeRoot(n) {
  return n < 2 ? n : Math.floor(n / 2);
}
`,
    },
  ],
  mistakes: [
    { title: 'Rounding instead of cutting off', text: 'The root of 8 is about 2.83, but a square with side 3 needs 9 tiles. Tiles may be left over, none may be missing.', wrong: 'Rounds the root to the nearest whole number', shows: { n: 8 } },
    { title: 'Using `<` for the test', text: 'A square that takes all tiles is allowed. With `<` the answer is one too small for 1, 4, 9, 16 and all other squares.', wrong: 'Does not count a square that uses up all tiles', shows: { n: 9 } },
    { title: 'Squaring in 32 bits', text: 'From 46,341 on, the square of an `int` runs over and may even turn negative. The test then says “possible” for a side that is far too long.' },
    { title: 'Squaring the middle in 64 bits', text: 'For the largest n the first middle is 50,000,000,000,000. Its square has 28 digits, while 64 bits hold 19. Compare with `n / middle` instead, or start with a smaller `hi`.' },
    { title: 'Dividing by zero', text: 'With n = 0 the method with the rectangle would divide by a side of 0. Answer this case first.' },
  ],
  questions: [
    { q: 'Why not take the root function of the language?', a: 'In practice you may. It works with decimals, though, which hold about 16 digits. For larger numbers the result can be one too large or too small, so test it once with whole numbers. Python has `math.isqrt`, which is exact.' },
    { q: 'How do I find out whether n is a square number?', a: 'Work out the whole root and multiply it by itself. If the result is n, it is one. In Java and C++ put the root into a 64-bit number first, because an `int` is too small for its square.' },
    { q: 'Can `hi` start lower than n + 1?', a: 'Yes, 10,000,001 is enough here, because the answer is at most 10 million. Then 24 rounds are left instead of 47, and the squares fit into 64 bits as well.' },
    { q: 'Does this work for cube roots?', a: 'Halving works the same way. Only the test changes to middle times middle times middle, and the numbers get too large even sooner.' },
  ],
}
