const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const say = (x) => x.toLocaleString('en-US')
const sum = (list) => list.reduce((a, b) => a + b, 0)
const divisors = (n) => range(1, n + 1).filter((d) => n % d === 0)
const cardsOf = (q) => (q === 1 ? 'one card' : `${q} cards`)

// A column for each card, a row for each divisor. A divisor stands on each card it divides.
const wall = (n, tone = {}, seen = () => true) => ({
  rows: range(1, n + 1).map((d) => range(1, n + 1).map((i) => (i % d === 0 && seen(d, i) ? d : ''))), top: range(1, n + 1),
  tone: Object.fromEntries(Object.entries(tone).map(([k, f]) => [k, range(1, n + 1).flatMap((d) => range(1, n + 1).flatMap((i) => (i % d === 0 && f(d, i) ? [[d - 1, i - 1]] : [])))])),
})

// The quick way as JavaScript, with the places open where people go wrong
const stretches = ({ half = 'if (ends % 2 === 0) ends /= 2;\n    else count /= 2;', add = 'cards % M * (ends % M * (count % M) % M)', total = '(total + part) % M', end = 'total' } = {}) => `
function lastSevenDigits(n) {
  const M = 10000000;
  let total = 0, d = 1;
  while (d <= n) {
    const cards = Math.floor(n / d), last = Math.floor(n / cards);
    let ends = d + last, count = last - d + 1;
    ${half}
    const part = ${add};
    total = ${total};
    d = last + 1;
  }
  return ${end};
}
`

export default {
  rank: 25006,
  title: 'Sum of divisors over all numbers up to n',
  known: ['Dirichlet hyperbola method'],
  also: ['summatory function of sigma', 'sum of sigma(i) for i up to n', 'sum of i times floor(n / i)', 'floor division blocks', 'sum of all divisors from 1 to n'],
  level: 'hard',
  sections: ['number-theory', 'arrays'],
  parts: { numbers: 'divisors-and-gcd' },
  tags: ['maths', 'counting', 'remainders'],
  topics: [],
  about: 'Each of a trillion cards names all divisors of its number. What is the sum of everything that stands on the cards?',

  task: [
    'On a wall hang cards with the numbers from 1 to `n`. On the back of each card stand all numbers that divide it without a rest, 1 and the number itself included. Card 6 has 1, 2, 3 and 6 on its back.',
    'You get `n`. Add up everything that stands on the backs of all cards. For a large `n` that is a very long number, so return only its last seven digits, as a number from 0 to 9,999,999.',
    'With 4,000 cards the sum is 13,162,383, and the answer is 3162383. Zeros in front are left out: 0000056 is 56.',
  ],
  call: {
    name: 'lastSevenDigits',
    takes: { n: { type: 'long', label: 'Number of cards', min: 1, max: 1000000000000, most: 14 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 8 }, out: 56, why: 'The cards 1 to 8 have the sums 1, 3, 4, 7, 6, 12, 8 and 15. Together that is 56.' },
    { in: { n: 14 }, out: 165, why: 'To the 56 come 13, 18, 12, 28, 14 and 24 for the cards 9 to 14. These are 109 more.' },
    { in: { n: 1 }, out: 1, why: 'There is one card, and only the 1 stands on its back.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000', so: 'Even one step for each card would take many minutes. Two million steps, twice the root of n, are fine.' },
    { is: 'The whole sum can have 24 digits', so: 'It fits into no usual number. Python has long ones, all others have to keep the remainder small on the way.', met: ({ n }) => n === 1000000000000 },
  ],
  hints: [
    'Do not ask what stands on a card. Ask on how many cards the 3 stands, and how much it adds to the sum in all.',
    'The number `d` stands on every `d`-th card, so on `n / d` cards, rounded down. Write these counts down for `n` = 20 and all `d` from 1 to 20. What do you notice in the second half?',
    'The counts never grow, and many neighbours have the same one. For a given `d`, which is the last divisor with the same count? And what is the sum of all numbers from `d` up to there?',
  ],
  asks: {
    views: { wall: { type: 'grid', label: 'all cards, and under each its divisors' } },
    *steps() {
      yield { say: 'Eight cards hang on the wall.', vars: { n: 8 }, wall: wall(8, {}, () => false) }
      yield { say: 'On the back of card 6 stand 1, 2, 3 and 6. Their sum is 12.', vars: { n: 8, card: 6 }, wall: wall(8, { now: (d, i) => i === 6 }, (d, i) => i === 6) }
      yield { say: 'On card 7 there are only 1 and 7. 7 is a prime.', vars: { n: 8, card: 7 }, wall: wall(8, { now: (d, i) => i === 7, kept: (d, i) => i === 6 }, (d, i) => i === 6 || i === 7) }
      yield { say: 'The same number can stand on several cards, like the 2 on the cards 2, 4, 6 and 8. It counts each time.', vars: { n: 8 }, wall: wall(8, { pair: (d) => d === 2 }) }
      yield { say: 'All 20 numbers together are 56. Seven digits are more than enough for it, so return 56.', vars: { answer: 56 }, wall: wall(8, { good: () => true }) }
    },
  },
  hidden: [
    { name: 'Three cards', in: { n: 3 }, breaks: 'Going only up to the root of n. The root of 3 is rounded down to 1, and the 2 and the 3 on their own cards are lost.', catches: ['Stops at the root of n'] },
    { name: 'A square number of cards', in: { n: 9 }, breaks: 'Counting the 3 with the small divisors and again with the large ones. At 9 the two halves meet in the same number.', catches: ['Counts the middle stretch twice', 'Stops at the root of n'] },
    { name: 'One less than a square', in: { n: 35 }, breaks: 'Adding how many divisors there are, not the divisors. The 35 cards carry 131 numbers, and their sum is 1,007.', catches: ['Counts the divisors, does not add them'] },
    { name: 'The middle is used once', in: { n: 29 }, breaks: 'Going through small divisors and small counts up to 5 each. 29 / 5 is 5 as well, so the 5 belongs to both lists.', catches: ['Counts the middle stretch twice'] },
    { name: 'The middle is a gap', in: { n: 30 }, breaks: 'Leaving the divisor at the root out to be safe. 30 / 5 is 6, so here 5 is in one list only.', catches: ['Leaves the middle stretch out'] },
    { name: 'More than seven digits', in: { n: 6000 }, breaks: 'Returning the whole sum. It is 29,615,145, and only the last seven digits are asked for.', catches: ['Stops at the root of n'] },
    { name: 'More than 32 bits', in: { n: 60000 }, breaks: 'Adding up with 32 bits and taking the last digits at the end. The sum is almost three billion.', catches: ['Adds up with 32 bits'] },
    { name: 'Three million cards', size: 3000000, make: 'worst', breaks: 'Looking for the divisors of each card. Even if each search ends at the root, that is more than three billion steps.', catches: ['card-by-card', 'Adds up with 32 bits'] },
    { name: 'A trillion cards', size: 1000000000000, make: 'worst', breaks: 'One step for each divisor, a trillion in all. And both factors cut to seven digits before their product is halved.', catches: ['card-by-card', 'divisor-by-divisor', 'Halves a remainder'] },
    { name: 'One card less than a trillion', size: 999999999999, make: 'worst', breaks: 'Two lists, one for the small divisors and one for the large ones, with a gap between them at the root.', catches: ['card-by-card', 'divisor-by-divisor', 'Leaves the middle stretch out'] },
    { name: 'A square with twelve digits', size: 999998000001, make: (r, n) => ({ n: Math.max(1, Math.round(Math.sqrt(n))) ** 2 }), breaks: 'A root from a decimal that is off by one, or a middle that is counted twice. Here n is 999,999 times 999,999.', catches: ['card-by-card', 'divisor-by-divisor', 'Counts the middle stretch twice'] },
    { name: 'Very many cards, by chance', size: 1000000000000, make: 'random', breaks: 'Products with up to 24 digits. They need 64 bits, and a remainder after each step.', catches: ['card-by-card', 'divisor-by-divisor', 'Halves a remainder'] },
  ],
  random: (r, size) => ({ n: size ? r.int(Math.ceil(size / 2), size) : r.int(1, 14) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'card-by-card',
      name: 'Find the divisors of each card',
      time: 'O(n · √n)', space: 'O(1)',
      cost: 'For card i the search takes √i steps. For 3 million cards that adds up to 3.5 billion, for a trillion cards it would take centuries.',
      idea: [
        'Go from card to card and write its divisors down, just as it is told. They come in pairs: if `d` divides the card `i`, so does `i / d`. So try only the `d` up to the root of `i`, and add both.',
        'If `d` and `i / d` are the same number, as 3 and 3 on card 9, it stands on the card once and is added once.',
      ],
      right: 'This is the sum of the task, card by card. In each pair one of the two is not larger than the root, because two larger numbers would have a product above `i`. So no divisor is missed. Only the last seven digits of the running total are kept, which changes nothing about the last seven digits of the sum.',
      use: 'Up to about 100,000 cards, or when the sum of every single card is wanted as well.',
      views: { wall: { type: 'grid', label: 'all cards, and under each its divisors' } },
      *steps({ n }) {
        let total = 0
        yield { at: 'begin', say: `${n === 1 ? 'One card hangs' : `${n} cards hang`} on the wall. Turn them over one after the other.`, vars: { total }, wall: wall(n, {}, () => false) }
        for (let i = 1; i <= n; i++) {
          const ds = divisors(i), before = total
          total += sum(ds)
          yield { at: 'pair', say: `Card ${i}: ${ds.length === 1 ? 'only the 1' : `${ds.join(' + ')} = ${sum(ds)}`}. ${before} + ${sum(ds)} = ${total}.`, vars: { i, total }, wall: wall(n, { now: (d, c) => c === i, kept: (d, c) => c < i }, (d, c) => c <= i) }
        }
        yield { at: 'end', say: `All cards are turned over. The sum is ${total}.`, vars: { total }, wall: wall(n, { good: () => true }) }
        return total % 1e7
      },
      code: {
        python: `
def last_seven_digits(n):
    total = 0                            #@ begin
    for i in range(1, n + 1):
        d = 1
        while d * d <= i:
            if i % d == 0:               #@ pair
                total += d if d * d == i else d + i // d   #@ pair
            d += 1
    return total % 10 ** 7               #@ end
`,
        js: `
function lastSevenDigits(n) {
  let total = 0;                         //@ begin
  for (let i = 1; i <= n; i++) {
    for (let d = 1; d * d <= i; d++) {
      if (i % d === 0) {                 //@ pair
        total += d * d === i ? d : d + i / d;   //@ pair
      }
    }
    total %= 10000000;
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int lastSevenDigits(long n) {
    long total = 0;                      //@ begin
    for (long i = 1; i <= n; i++) {
      for (long d = 1; d * d <= i; d++) {
        if (i % d == 0) {                //@ pair
          total += d * d == i ? d : d + i / d;   //@ pair
        }
      }
      total %= 10000000;
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
int lastSevenDigits(long long n) {
  long long total = 0;                   //@ begin
  for (long long i = 1; i <= n; i++) {
    for (long long d = 1; d * d <= i; d++) {
      if (i % d == 0) {                  //@ pair
        total += d * d == i ? d : d + i / d;   //@ pair
      }
    }
    total %= 10000000;
  }
  return total;                          //@ end
}
`,
      },
    },
    {
      id: 'divisor-by-divisor',
      name: 'Ask each divisor on how many cards it stands',
      time: 'O(n)', space: 'O(1)',
      cost: 'One division and one product for each number from 1 to n. 3 million take a moment, a trillion many minutes.',
      idea: [
        'Look at the wall from the side. The 3 stands on the cards 3, 6, 9 and so on, on every third one. So it is there `n / 3` times, rounded down, and adds 3 each time.',
        'That holds for every number `d` from 1 to `n`: it adds `d · (n / d)`. No card has to be turned over, and no divisor has to be looked for.',
      ],
      right: 'Every number on the wall is a divisor `d` on a card `i`. The first way adds them up column by column, this one row by row. Both meet each of them exactly once, so the sum is the same. The multiples of `d` up to `n` are `d, 2d, 3d` and so on, and the last one is `d` times `n / d` rounded down.',
      use: 'Up to some ten million cards. The turn from cards to divisors helps in many questions about divisors.',
      views: { wall: { type: 'grid', label: 'all cards, and under each its divisors' } },
      *steps({ n }) {
        let total = 0
        yield { at: 'begin', say: 'Now read the wall row by row: where does the 1 stand, where the 2, where the 3?', vars: { total }, wall: wall(n) }
        for (let d = 1; d <= n; d++) {
          const q = Math.floor(n / d), before = total
          if (q === 1 && d < n) {
            total += sum(range(d, n + 1))
            yield { at: 'row', say: `From ${d} on each number stands only on its own card: ${d} to ${n} add ${sum(range(d, n + 1))}. Now it is ${total}.`, vars: { d: n, total }, wall: wall(n, { now: (x) => x >= d, kept: (x) => x < d }) }
            break
          }
          total += d * q
          yield { at: 'row', say: `The ${d} stands on ${d === 1 ? (n === 1 ? 'the only card' : 'every card') : d === 2 ? 'every second card' : d === 3 ? 'every third card' : `every ${d}th card`}, that is on ${q}. ${d} · ${q} = ${d * q}, and ${before} + ${d * q} = ${total}.`, vars: { d, total }, wall: wall(n, { now: (x) => x === d, kept: (x) => x < d }) }
        }
        yield { at: 'end', say: `Every row is added, and the sum is ${total}, as it was card by card.`, vars: { total }, wall: wall(n, { good: () => true }) }
        return total % 1e7
      },
      code: {
        python: `
def last_seven_digits(n):
    total = 0                            #@ begin
    for d in range(1, n + 1):
        total += d * (n // d)            #@ row
    return total % 10 ** 7               #@ end
`,
        js: `
function lastSevenDigits(n) {
  let total = 0;                         //@ begin
  for (let d = 1; d <= n; d++) {
    total = (total + d * Math.floor(n / d)) % 10000000;   //@ row
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int lastSevenDigits(long n) {
    long total = 0;                      //@ begin
    for (long d = 1; d <= n; d++) {
      total = (total + d * (n / d)) % 10000000;   //@ row
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
int lastSevenDigits(long long n) {
  long long total = 0;                   //@ begin
  for (long long d = 1; d <= n; d++) {
    total = (total + d * (n / d)) % 10000000;   //@ row
  }
  return total;                          //@ end
}
`,
      },
    },
    {
      id: 'stretches',
      name: 'Take all divisors with the same count at once',
      time: 'O(√n)', space: 'O(1)',
      cost: 'There are fewer than 2 · √n different counts. For a trillion cards these are 2 million rounds with a handful of calculations each.',
      idea: [
        'Write the counts `n / d` side by side. They only ever go down, and they form stairs with long flat steps: every number above `n / 2` stands on one card, every number above `n / 3` up to there on two.',
        'So take a whole step of the stairs at once. Begin at `d` with the count `cards = n / d`. The last number that stands on as many cards is `n / cards`, rounded down.',
        'All numbers from `d` to `last` have the same count, and their sum is known without adding them: first plus last, times how many they are, by 2. Multiply by `cards`, and go on behind `last`.',
      ],
      right: [
        'A number `x` stands on at least `cards` cards exactly if `x · cards` is not above `n`, so if `x` is at most `n / cards`. That makes `last` the last one with this count or more. And no number behind `d` has more than `d` has. So all from `d` to `last` have the same count.',
        'Up to the root of `n` there are √n numbers, so no more than √n steps of the stairs. Behind the root every count is below √n, so there are again no more than that many different ones.',
        'In the sum of a stretch one of the two factors is even. Halve that one first, as long as the numbers are whole. A remainder by 10,000,000 no longer tells whether its number was half of something.',
      ],
      use: 'For every sum over `n / d`, rounded down, as soon as the part that depends on d alone can be added up over a stretch.',
      views: { counts: { type: 'row', bars: true, index: false, label: 'on how many cards 1, 2, 3 … stand' } },
      *steps({ n }) {
        const counts = range(1, n + 1).map((d) => Math.floor(n / d))
        let total = 0, d = 1
        yield { at: 'begin', say: `On how many of ${n} ${n === 1 ? 'card' : 'cards'} does each number stand? From 1 to ${n} the counts go down like stairs.`, vars: { d, total }, counts: { cells: counts } }
        while (d <= n) {
          const cards = Math.floor(n / d), last = Math.floor(n / cards), part = (d + last) * (last - d + 1) / 2, before = total, all = range(d, last + 1)
          yield { at: ['cards', 'last'], say: `${d} stands on ${cardsOf(cards)}. The last number with that count is ${n} / ${cards} = ${last}${n % cards ? ', rounded down' : ''}.`, vars: { d, last, cards, total }, counts: { cells: counts, tone: { kept: range(0, d - 1), now: all.map((x) => x - 1) }, span: { same: [d - 1, last - 1] } } }
          total += cards * part
          yield { at: 'add', say: `${all.length === 1 ? `${d} · ${cards} = ${d * cards}` : `${all.length > 3 ? `${d} + … + ${last}` : all.join(' + ')} = ${all.length === 2 ? '' : `(${d} + ${last}) · ${all.length} / 2 = `}${part}${cards > 1 ? `, on ${cards} cards ${part * cards}` : ''}`}. ${before} + ${part * cards} = ${total}.`, vars: { d, last, cards, total }, counts: { cells: counts, tone: { kept: range(0, last) }, span: {} } }
          d = last + 1
        }
        yield { at: 'end', say: `The stairs are at their end. The sum is ${total}, and the last seven digits of it are the answer.`, vars: { total }, counts: { cells: counts, tone: { good: range(0, n) }, span: {} } }
        return total % 1e7
      },
      code: {
        python: `
def last_seven_digits(n):
    total, d = 0, 1                      #@ begin
    while d <= n:
        cards = n // d                   #@ cards
        last = n // cards                #@ last
        stretch = (d + last) * (last - d + 1) // 2   #@ add
        total += cards * stretch         #@ add
        d = last + 1
    return total % 10 ** 7               #@ end
`,
        js: `
function lastSevenDigits(n) {
  const M = 10000000;
  let total = 0, d = 1;                  //@ begin
  while (d <= n) {
    const cards = Math.floor(n / d);     //@ cards
    const last = Math.floor(n / cards);  //@ last
    let ends = d + last, count = last - d + 1;   //@ add
    if (ends % 2 === 0) ends /= 2;       //@ add
    else count /= 2;
    const stretch = (ends % M) * (count % M) % M;   //@ add
    total = (total + (cards % M) * stretch) % M;   //@ add
    d = last + 1;
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int lastSevenDigits(long n) {
    final long M = 10000000;
    long total = 0, d = 1;               //@ begin
    while (d <= n) {
      long cards = n / d;                //@ cards
      long last = n / cards;             //@ last
      long ends = d + last, count = last - d + 1;   //@ add
      if (ends % 2 == 0) ends /= 2;      //@ add
      else count /= 2;
      long stretch = (ends % M) * (count % M) % M;   //@ add
      total = (total + (cards % M) * stretch) % M;   //@ add
      d = last + 1;
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
int lastSevenDigits(long long n) {
  const long long M = 10000000;
  long long total = 0, d = 1;            //@ begin
  while (d <= n) {
    long long cards = n / d;             //@ cards
    long long last = n / cards;          //@ last
    long long ends = d + last, count = last - d + 1;   //@ add
    if (ends % 2 == 0) ends /= 2;        //@ add
    else count /= 2;
    long long stretch = (ends % M) * (count % M) % M;   //@ add
    total = (total + (cards % M) * stretch) % M;   //@ add
    d = last + 1;
  }
  return total;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Stops at the root of n', js: `
function lastSevenDigits(n) {
  let total = 0;
  for (let d = 1; d * d <= n; d++) {
    total = (total + d * Math.floor(n / d)) % 10000000;
  }
  return total;
}
` },
    { name: 'Counts the middle stretch twice', js: `
function lastSevenDigits(n) {
  const M = 10000000n, root = Math.floor(Math.sqrt(n));
  let total = 0n;
  for (let d = 1; d <= root; d++) {
    total += BigInt(d) * BigInt(Math.floor(n / d));
    const from = BigInt(Math.floor(n / (d + 1))), to = BigInt(Math.floor(n / d));
    total += BigInt(d) * (from + 1n + to) * (to - from) / 2n;
  }
  return Number(total % M);
}
` },
    { name: 'Leaves the middle stretch out', js: `
function lastSevenDigits(n) {
  const M = 10000000n, root = Math.floor(Math.sqrt(n));
  let total = n < 4 ? [0n, 1n, 4n, 8n][n] : BigInt(n);
  if (n < 4) return Number(total);
  for (let d = 2; d < root; d++) total += BigInt(d) * BigInt(Math.floor(n / d));
  for (let d = 1; d <= root; d++) {
    const from = BigInt(Math.floor(n / (d + 1))), to = BigInt(Math.floor(n / d));
    total += BigInt(d) * (from + 1n + to) * (to - from) / 2n;
  }
  return Number(total % M);
}
` },
    { name: 'Counts the divisors, does not add them', js: `
function lastSevenDigits(n) {
  let total = 0;
  for (let d = 1; d <= n; ) {
    const cards = Math.floor(n / d), last = Math.floor(n / cards);
    total = (total + cards * (last - d + 1)) % 10000000;
    d = last + 1;
  }
  return total;
}
` },
    { name: 'Adds up with 32 bits', js: stretches({ add: 'cards * ends * count', total: '(total + part) | 0', end: 'Math.abs(total) % M' }) },
    { name: 'Halves a remainder', js: stretches({ half: '', add: 'cards % M * (Math.floor((ends % M) * (count % M) / 2) % M)' }) },
  ],
  mistakes: [
    { title: 'Ending at the root of n', text: 'For the divisors of a single number the root is enough, because they come in pairs. Here `d` is the partner of nobody: it is added for itself. Every number up to `n` stands on at least one card.', wrong: 'Stops at the root of n', shows: { n: 7 } },
    { title: 'Counting the middle twice', text: 'Many split the sum in two: small `d` one by one, and the large ones by their count. Where both parts meet, the same divisor can be in both, for example the 3 with 11 cards, as 11 / 3 is 3 too, rounded down. Going from stretch to stretch needs no such border.', wrong: 'Counts the middle stretch twice', shows: { n: 11 } },
    { title: 'Being careful in the wrong place', text: 'Who leaves the divisor at the root out of one part loses it when the parts do not touch. With 6 cards the root is 2, and 6 / 2 is 3. Whether there is an overlap depends on `n`.', wrong: 'Leaves the middle stretch out', shows: { n: 6 } },
    { title: 'Halving after the remainder', text: 'The sum of a stretch is a product of two numbers by 2. If only their last seven digits are left, the product has lost what was in front, and half of it is off by 5,000,000. Halve the even factor first.' },
    { title: 'Numbers that are too short', text: 'The sum of a stretch for a trillion cards has up to 24 digits. Neither `long` nor the numbers of JavaScript hold that. Take the remainder of each factor first, then a product has at most 14 digits.' },
  ],
  questions: [
    { q: 'What is the sum of the divisors of one number called?', a: 'It is written σ(n), the Greek letter sigma. σ(6) is 1 + 2 + 3 + 6 = 12. This question adds σ(1) up to σ(n).' },
    { q: 'How large is the sum roughly?', a: 'Close to 0.8225 · n², and this number is π² / 12. For 14 cards that gives 161 instead of 165, and for a million cards the first five digits are right.' },
    { q: 'Can it be done in even fewer steps?', a: 'Yes. The points below the curve x · y = n can be counted along its slope instead of step by step, which needs about the cube root of n. The code is much longer, and for a trillion the stretches are quick enough.' },
    { q: 'Where else does this way of adding help?', a: 'Wherever n / d, rounded down, stands in a sum. To count the divisors of all numbers, leave out the factor d. For the remainders of n by all d, use that the remainder is n minus d times this quotient.' },
  ],
  related: ['how-many-divisors-has-every-number', 'lamps-switched-in-n-rounds', 'all-divisors-of-a-number', 'sum-of-all-primes-up-to-ten-billion'],
}
