const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const sum = (list) => list.reduce((a, b) => a + b, 0)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { let p = Math.max(2, n); while (!isPrime(p)) p--; return p }
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const some = (xs) => (xs.length > 6 ? `${xs.slice(0, 5).join(', ')} … ${xs.at(-1)}` : listed(xs))
const balls = (n) => (n === 1 ? '1 ball' : `${n} balls`)

// The circle of children, and the way of the balls in a round
const circle = (n, i, tone = {}) => ({
  nodes: range(1, n + 1), edges: range(0, n).filter((k) => (k + i) % n !== k && !((2 * i) % n === 0 && k >= i)).map((k) => [k, (k + i) % n]),
  pos: range(0, n).map((k) => [Math.sin((2 * Math.PI * k) / n), -Math.cos((2 * Math.PI * k) / n)]), tone,
})
// All rounds with their balls, six in a row
const WIDE = 6
const rounds = (n, done, tones = {}) => {
  const starts = range(0, Math.ceil(n / WIDE)).map((r) => r * WIDE), at = (i) => [2 * Math.floor((i - 1) / WIDE), (i - 1) % WIDE]
  const line = (r, f) => range(r + 1, r + Math.min(WIDE, n) + 1).map((i) => (i <= n ? f(i) : ''))
  return {
    rows: starts.flatMap((r) => [line(r, (i) => i), line(r, (i) => (done(i) ? gcd(i, n) : ''))]), left: starts.flatMap(() => ['round', 'balls']),
    tone: Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.flatMap((i) => { const [row, c] = at(i); return [[row, c], [row + 1, c]] })])),
  }
}
// The same rounds as a table: one row for each place by `full`, one column for each place by `rest`
const table = (full, rest, cell, tone = {}) => ({ rows: range(1, full + 1).map((a) => range(1, rest + 1).map((b) => cell(a, b))), left: range(1, full + 1).map((a) => `${gcd(a, full)}`), top: range(1, rest + 1).map((b) => `${gcd(b, rest)}`), tone })
// The round that stands in row a and column b
const roundAt = (a, b, full, rest) => range(1, full * rest + 1).find((i) => (i - a) % full === 0 && (i - b) % rest === 0)

export default {
  rank: 26008,
  title: 'Sum of common divisors with n',
  known: ["Pillai's function", "Euler's totient"],
  also: ['sum of gcd(i, n)', 'gcd sum function', 'pillai arithmetical function', 'sum of greatest common divisors up to n'],
  level: 'hard',
  sections: ['numbers'],
  parts: { 'number-theory': 'gcd-and-inverse', numbers: 'divisors-and-gcd' },
  tags: ['maths', 'primes', 'counting'],
  topics: [],
  about: 'Add up the greatest common divisors of n with each number from 1 to n, for an n of up to a trillion.',

  task: [
    '`n` children stand in a circle and play `n` rounds. In round `i` every ball flies to the child `i` places further on, again and again.',
    'One ball often does not reach everybody. With 12 children and throws of 8 places it comes back after 3 children. To have a ball pass by every child in round `i`, as many balls are needed as the greatest common divisor of `i` and `n`, here 4.',
    'You get `n`. Return how many balls all rounds from 1 to `n` need together. In the last round each child throws to itself and needs a ball of its own.',
  ],
  call: {
    name: 'ballsNeeded',
    takes: { n: { type: 'long', label: 'Children in the circle', min: 1, max: 1000000000000, most: 36 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 12 }, out: 40, why: 'The rounds need 1, 2, 3, 4, 1, 6, 1, 4, 3, 2, 1 and 12 balls. Together that is 40.' },
    { in: { n: 7 }, out: 13, why: '7 is a prime, so in the rounds 1 to 6 one ball reaches everybody. The last round needs 7.' },
    { in: { n: 16 }, out: 48, why: 'Eight rounds need 1 ball, four need 2, two need 4, one needs 8 and the last one 16. Each of the first four groups makes 8 balls.' },
    { in: { n: 1 }, out: 1, why: 'There is one round and one child, and it throws to itself.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000', so: 'Going through all rounds would take hours. Going up to the root of n is only a million steps.' },
    { is: 'The sum can have 16 digits', so: 'It needs 64 bits in Java and C++. In JavaScript it is still exact.', met: ({ n }) => n === 963761198400 },
  ],
  hints: [
    'Write down the balls of all 12 rounds and sort them. Which numbers appear at all, and how often does each of them appear?',
    'A round needs exactly `d` balls if `i` is `d` times a number that has no factor in common with `n / d`. So how many such rounds are there, and can you count them without visiting them?',
    'Work the sum out for 4, for 3 and for 12. Do the same with 4, 5 and 20. What follows from that for an `n` that is taken apart into powers of primes?',
  ],
  asks: {
    views: { circle: { type: 'graph', label: 'who throws to whom' } },
    *steps() {
      yield { say: 'Twelve children stand in a circle. In round 1 each throws to the next one, and one ball comes past everybody.', vars: { round: 1, balls: 1 }, circle: circle(12, 1, { now: [0] }) }
      yield { say: 'In round 2 a ball only visits every second child. The other six need one of their own.', vars: { round: 2, balls: 2 }, circle: circle(12, 2, { now: [0], pair: [1] }) }
      yield { say: 'In round 8 a ball visits 1, 9 and 5 and is back again. So four balls are needed.', vars: { round: 8, balls: 4 }, circle: circle(12, 8, { now: [0], pair: [1, 2, 3] }) }
      yield { say: '8 does not divide 12. What counts is the largest number that divides both, and that is 4.', vars: { round: 8, balls: 4 }, circle: circle(12, 8, { bad: [7], pair: [3] }) }
      yield { say: 'In round 12 everybody throws to himself or herself, and that takes 12 balls.', vars: { round: 12, balls: 12 }, circle: circle(12, 12, { now: range(0, 12) }) }
      yield { say: '1 + 2 + 3 + 4 + 1 + 6 + 1 + 4 + 3 + 2 + 1 + 12 is 40. Return 40.', vars: { answer: 40 }, circle: circle(12, 12) }
    },
  },
  hidden: [
    { name: 'Two children', in: { n: 2 }, breaks: 'Forgetting the prime that remains when its square is larger than n. Then the sum for 2 stays 1.', catches: ['Forgets the prime that remains'] },
    { name: 'The square of a prime', in: { n: 49 }, breaks: 'Multiplying the value of 7 by itself. 13 · 13 is 169, but 49 children need 133 balls.', catches: ['Treats a power like single primes', 'Counts the root of a square twice'] },
    { name: 'Nothing but twos', in: { n: 1024 }, breaks: 'Treating each of the ten twos as a prime of its own. 3 multiplied ten times gives 59,049 instead of 6,144.', catches: ['Treats a power like single primes'] },
    { name: 'Three different primes', in: { n: 105 }, breaks: 'Counting every multiple of d for the divisor d. Round 15 is a multiple of 3 and 5 too, but it needs only its 15 balls.', catches: ['Counts every multiple'] },
    { name: 'A square with many divisors', in: { n: 3600 }, breaks: 'Taking the divisor 60 twice, once for itself and once as the partner of itself.', catches: ['Counts the root of a square twice'] },
    { name: 'A large prime at the end', in: { n: 1994 }, breaks: 'Stopping at the root of n and losing what is left. 1994 is 2 · 997, and 997 is never met on the way.', catches: ['Forgets the prime that remains'] },
    { name: 'One short of a hundred thousand', in: { n: 99999 }, breaks: 'Adding up the divisors, each of them once. Most of the 12 divisors belong to many rounds, the 1 alone to 64,800.', catches: ['Adds up each divisor once'] },
    { name: 'The largest circle', size: 1000000000000, make: (r, n) => ({ n }), breaks: 'Going through all rounds. A trillion common divisors take hours.', catches: ['every-round', 'Treats a power like single primes', 'Counts the root of a square twice'] },
    { name: 'The largest prime', size: 1000000000000, make: (r, n) => ({ n: primeUpTo(n) }), want: ({ n }) => 2 * n - 1, breaks: 'Looking for divisors beyond the root. A prime has none there, and the search would go on for a trillion steps.', catches: ['every-round', 'Forgets the prime that remains'] },
    { name: 'The square of a large prime', size: 1000000000000, make: (r, n) => ({ n: primeUpTo(Math.floor(Math.sqrt(n))) ** 2 }), want: ({ n }) => { const p = Math.round(Math.sqrt(n)); return p * (3 * p - 2) }, breaks: 'Ending the loop one number too early. The only prime is the root itself, 999,983.', catches: ['every-round', 'Counts the root of a square twice', 'Treats a power like single primes'] },
    { name: 'As many divisors as possible', size: 963761198400, make: (r, n) => ({ n }), breaks: 'Keeping the sum in 32 bits. With 6,720 divisors it is almost 2,000 times as large as n.', catches: ['every-round', 'Counts every multiple', 'Adds up each divisor once'] },
    { name: 'A large circle, by chance', size: 1000000000000, make: 'random', breaks: 'Whatever goes wrong only with several primes at once, and every loop over all rounds.', catches: ['every-round'] },
  ],
  random: (r, size) => ({ n: size ? r.int(Math.ceil(size / 2), size) : r.int(1, 36) }),
  worst: (n) => ({ n: primeUpTo(n) }),

  approaches: [
    {
      id: 'every-round',
      name: 'Work out every round',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'n common divisors, each with up to about 1.4 · log₂ n divisions. For a trillion children that are more than a trillion divisions.',
      idea: [
        'Go through the rounds and find the greatest common divisor of `i` and `n` for each. Dividing with remainder gives it quickly: replace the pair by the smaller number and the remainder until the remainder is 0.',
        'Look at the row of numbers that comes out. Only divisors of `n` stand in it, and many of them often.',
      ],
      right: 'It is the sum of the task, number by number. A number that divides both `a` and `b` also divides the remainder of `a` by `b`, and the other way round. So each division keeps the common divisors, and when the remainder is 0, the other number is the greatest one.',
      use: 'Up to some millions, and to check the quick ways.',
      views: { all: { type: 'grid', label: 'each round and its balls' } },
      *steps({ n }) {
        let total = 0, i = 0
        yield { at: 'begin', say: `${n} ${n === 1 ? 'child makes one round' : `children make ${n} rounds`}. No ball is counted yet.`, vars: { total }, all: rounds(n, () => false) }
        const stops = [...new Set([1, 2, 3, 4, ...range(1, n).filter((k) => k % 4 === 0), n - 1, n])].filter((k) => k >= 1 && k <= n).sort((a, b) => a - b)
        for (const stop of stops) {
          const from = i + 1, got = range(from, stop + 1).map((k) => gcd(k, n))
          total += sum(got)
          i = stop
          yield { at: 'add', say: stop === n ? `${n > 1 ? 'The last round' : 'The only round'}: ${n} and ${n} share ${n} itself. That makes ${total}.` : from === stop ? `Round ${stop}: the largest number that divides ${stop} and ${n} is ${got[0]}. The total is ${total}.` : `The rounds ${from} to ${stop} need ${listed(got)}. The total is ${total}.`, vars: { total }, all: rounds(n, (k) => k <= stop, { now: range(from, stop + 1) }) }
        }
        yield { at: 'end', say: `All rounds are counted: ${balls(total)}.`, vars: { total }, all: rounds(n, () => true) }
        return total
      },
      code: {
        python: `
def common(a, b):
    while b > 0:
        a, b = b, a % b
    return a

def balls_needed(n):
    total = 0                                #@ begin
    for i in range(1, n + 1):
        total += common(n, i)                #@ add
    return total                             #@ end
`,
        js: `
function common(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function ballsNeeded(n) {
  let total = 0;                             //@ begin
  for (let i = 1; i <= n; i++) {
    total += common(n, i);                   //@ add
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long common(long a, long b) {
    while (b > 0) {
      long rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static long ballsNeeded(long n) {
    long total = 0;                          //@ begin
    for (long i = 1; i <= n; i++) {
      total += common(n, i);                 //@ add
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
long long common(long long a, long long b) {
  while (b > 0) {
    long long rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

long long ballsNeeded(long long n) {
  long long total = 0;                       //@ begin
  for (long long i = 1; i <= n; i++) {
    total += common(n, i);                   //@ add
  }
  return total;                              //@ end
}
`,
      },
    },
    {
      id: 'group-by-divisor',
      name: 'Count the rounds for each divisor',
      time: 'O(√n · d)', space: 'O(1)',
      cost: 'd is the number of divisors of n. The search for them goes up to the root, and each divisor asks for one count. That is an upper limit: if n has many divisors, they are made of small primes, and the counts end early.',
      growth: false,
      idea: [
        'Turn the question around. Only divisors of `n` can come out, so ask for each divisor `d`: how many rounds need exactly `d` balls?',
        'Such a round is `i = d · j`, with a `j` up to `n / d`. And `j` must not have a factor in common with `n / d`, or the common divisor would be larger than `d`. How many such `j` exist, one can work out from the primes of `n / d`: each prime `p` takes away every p-th number.',
        'Divisors come in pairs, `d` and `n / d`, so it is enough to look for them up to the root.',
      ],
      right: 'Every round has one greatest common divisor with `n`, so it falls into exactly one group, and no round is lost or counted twice. The group of `d` adds `d` times its size. In the count of `j`, dividing by `p` and multiplying by `p - 1` takes out the multiples of `p`. This works prime after prime, because among the multiples of one prime every q-th is also a multiple of another prime `q`.',
      use: 'When you need the single groups too, or another sum over common divisors, such as that of their squares.',
      views: { all: { type: 'grid', label: 'each round and its balls' } },
      *steps({ n }) {
        const strangers = (m) => range(1, m + 1).filter((j) => gcd(j, m) === 1)
        const done = new Set()
        let total = 0
        const group = (d) => { const list = strangers(n / d).map((j) => d * j); list.forEach((i) => done.add(i)); return list }
        const draw = (tone) => ({ all: rounds(n, (i) => done.has(i), tone) })
        yield { at: 'begin', say: `Which numbers can come out? Only divisors of ${n}. Look for them from 1 up to the root, and take each together with its partner.`, vars: { total }, ...draw() }
        for (let d = 1; d * d <= n; d++) {
          if (n % d) { yield { at: [], say: `${d} does not divide ${n}, so no round needs ${d} balls.`, vars: { d, total }, ...draw() }; continue }
          const list = group(d)
          total += d * list.length
          yield { at: 'group', say: `${balls(d)}: that is ${d === 1 ? 'every round without a common factor' : `${d} times a number without a common factor with ${n / d}`}, here ${some(list)}. ${list.length} · ${d} ${list.length * d === total ? 'is' : 'more makes'} ${total}.`, vars: { d, total }, ...draw({ now: list }) }
          const other = n / d
          if (other !== d) {
            const pair = group(other)
            total += other * pair.length
            yield { at: 'partner', say: `The partner of ${d} is ${other}. ${other === n ? 'Only the last round needs that many' : `${pair.length === 1 ? 'Round' : 'The rounds'} ${some(pair)} ${pair.length === 1 ? 'needs' : 'need'} ${other}`}: ${pair.length} · ${other} more makes ${total}.`, vars: { d, total }, ...draw({ now: pair }) }
          }
        }
        yield { at: 'end', say: `Every round has found its group. Together they need ${balls(total)}.`, vars: { total }, ...draw() }
        return total
      },
      code: {
        python: `
def strangers(m):
    count, rest, p = m, m, 2
    while p * p <= rest:
        if rest % p == 0:
            count = count // p * (p - 1)
            while rest % p == 0:
                rest //= p
        p += 1
    if rest > 1:
        count = count // rest * (rest - 1)
    return count

def balls_needed(n):
    total = 0                                #@ begin
    d = 1
    while d * d <= n:
        if n % d == 0:
            total += d * strangers(n // d)   #@ group
            if d * d != n:
                total += n // d * strangers(d)   #@ partner
        d += 1
    return total                             #@ end
`,
        js: `
function strangers(m) {
  let count = m, rest = m;
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p !== 0) continue;
    count = count / p * (p - 1);
    while (rest % p === 0) rest /= p;
  }
  if (rest > 1) count = count / rest * (rest - 1);
  return count;
}

function ballsNeeded(n) {
  let total = 0;                             //@ begin
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    total += d * strangers(n / d);           //@ group
    if (d * d !== n) {
      total += n / d * strangers(d);         //@ partner
    }
  }
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long strangers(long m) {
    long count = m, rest = m;
    for (long p = 2; p * p <= rest; p++) {
      if (rest % p != 0) continue;
      count = count / p * (p - 1);
      while (rest % p == 0) rest /= p;
    }
    if (rest > 1) count = count / rest * (rest - 1);
    return count;
  }

  static long ballsNeeded(long n) {
    long total = 0;                          //@ begin
    for (long d = 1; d * d <= n; d++) {
      if (n % d != 0) continue;
      total += d * strangers(n / d);         //@ group
      if (d * d != n) {
        total += n / d * strangers(d);       //@ partner
      }
    }
    return total;                            //@ end
  }
}
`,
        cpp: `
long long strangers(long long m) {
  long long count = m, rest = m;
  for (long long p = 2; p * p <= rest; p++) {
    if (rest % p != 0) continue;
    count = count / p * (p - 1);
    while (rest % p == 0) rest /= p;
  }
  if (rest > 1) count = count / rest * (rest - 1);
  return count;
}

long long ballsNeeded(long long n) {
  long long total = 0;                       //@ begin
  for (long long d = 1; d * d <= n; d++) {
    if (n % d != 0) continue;
    total += d * strangers(n / d);           //@ group
    if (d * d != n) {
      total += n / d * strangers(d);         //@ partner
    }
  }
  return total;                              //@ end
}
`,
      },
    },
    {
      id: 'prime-by-prime',
      name: 'Multiply the sums of its prime powers',
      time: 'O(√n)', space: 'O(1)',
      cost: 'At most a million divisions for a trillion children. Every prime that is found makes the rest smaller, so most numbers end much earlier.',
      idea: [
        '12 is 4 · 3. Lay the 12 rounds out in a table: the row says where a round stands when you count in fours, the column when you count in threes. Each cell gets exactly one round.',
        'What a round shares with 12 is what it shares with 4 times what it shares with 3. So the table of balls is a times table, and the sum of a times table is the sum of its left side times the sum of its top: 8 · 5.',
        'The sum for a power of a prime is short. Of the rounds 1 to 8, four share 1 with 8, two share 2, one shares 4. Each of these groups makes 4 balls. Then comes the 8 itself.',
      ],
      right: [
        'Count the rounds from 1 to n in rows of 4 and in rows of 3 at the same time. Since 4 and 3 share no factor, the same pair of places only comes back after 12 rounds, so the 12 rounds fill the 12 cells. The factors 2 of a round and its factors 3 do not influence each other, so the common divisor is the product of the two.',
        'For `full`, a prime `p` taken `times` times, exactly `full - full / p` numbers are no multiple of `p` and give 1. Those with p itself are p times fewer, but each counts p times as much. So each of the `times` groups makes `full - full / p`, and the last number makes `full`.',
      ],
      use: 'Always when only the sum is asked for. If you have the primes of n already, nothing is left to do but multiply.',
      views: { rounds: { type: 'grid', label: 'what each round shares with n' }, parts: { type: 'grid', label: 'the parts of n and their sums' } },
      *steps({ n }) {
        const parts = [], whole = n
        const list = (tone) => ({ rows: [parts.length ? parts.map((x) => x[0]) : [''], parts.length ? parts.map((x) => x[1]) : ['']], left: ['part', 'sum'], tone: tone && parts.length ? { [tone]: tone === 'good' ? parts.map((_, c) => [1, c]) : [[0, parts.length - 1], [1, parts.length - 1]] } : {} })
        const line = (q, tones = {}) => {
          const starts = range(0, Math.ceil(q / WIDE)).map((r) => r * WIDE + 1)
          return {
            rows: starts.map((a) => range(a, a + Math.min(q, WIDE)).map((i) => (i <= q ? gcd(i, q) : ''))), left: q <= WIDE ? ['shared'] : starts.map((a) => `${a} to ${Math.min(q, a + WIDE - 1)}`),
            ...(q <= WIDE && { top: range(1, q + 1).map(String) }), tone: Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.map((i) => [Math.floor((i - 1) / WIDE), (i - 1) % WIDE])])),
          }
        }
        let total = 1
        yield { at: 'begin', say: n === 1 ? 'One child, one round, one ball. There is no prime to split off.' : `These are the rounds 1 to ${n} with their balls. Now take ${n} apart into powers of primes.`, vars: { n, total }, rounds: line(n), parts: list() }
        for (let p = 2; p * p <= n; p++) {
          if (n % p) continue
          let full = 1, times = 0, m = n
          while (m % p === 0) { m /= p; full *= p; times++ }
          const all = range(1, full + 1), sumOf = times * (full - full / p) + full
          if (m > 1) {
            const size = n
            yield { at: 'split', say: `${size} is ${full} · ${m}. Put each round where it stands when you count in rows of ${full} and in rows of ${m}. Every cell gets exactly one round.`, vars: { p, n: m, full, times, total }, rounds: table(full, m, (a, b) => roundAt(a, b, full, m)), parts: list() }
            const a = Math.min(full, p), b = m, i = roundAt(a, b, full, m)
            yield { at: 'split', say: `Now the balls. Round ${i} shares ${gcd(a, full)} with ${full} and ${m} with ${m}, so it shares ${gcd(a, full)} · ${m} with ${size}. It is a times table.`, vars: { p, n: m, full, times, total }, rounds: table(full, m, (x, y) => gcd(x, full) * gcd(y, m), { now: [[a - 1, b - 1]] }), parts: list() }
            yield { at: 'split', say: `The sum of a times table is the sum on the left times the sum above. So the part ${full} and the rest ${m} can be added up apart.`, vars: { p, n: m, full, times, total }, rounds: table(full, m, (x, y) => gcd(x, full) * gcd(y, m), { pair: range(0, full).map((x) => [x, 0]), good: range(1, m).map((y) => [0, y]) }), parts: list() }
          }
          total *= sumOf
          parts.push([full, sumOf])
          yield { at: ['split', 'times'], say: `The part ${full}: ${times === 1 ? `one group makes` : `${times} groups make`} ${full - full / p}${times === 1 ? '' : ' each'}, that is ${range(0, times).map((e) => `${(full - full / p) / p ** e} · ${p ** e}`).join(' and ')}. With the ${full} itself this is ${sumOf}.`, vars: { p, n: m, full, times, total }, rounds: line(full, { now: all.filter((i) => i % p), pair: all.filter((i) => i % p === 0 && i < full), good: [full] }), parts: list('now') }
          n = m
        }
        if (n > 1) {
          total *= 2 * n - 1
          parts.push([n, 2 * n - 1])
          yield { at: 'last', say: `${parts.length > 1 ? `What is left is ${n}` : `No number up to the root divides ${n}`}, a prime. ${n - 1} times 1 and once ${n}: that is ${2 * n - 1}.`, vars: { n, total }, rounds: line(n, { now: range(1, n), good: [n] }), parts: list('now') }
        }
        yield { at: 'end', say: parts.length > 1 ? `${parts.map((x) => x[1]).join(' · ')} = ${total}. So many balls are needed.` : `The answer for ${whole} is ${total}.`, vars: { total }, rounds: line(whole), parts: list('good') }
        return total
      },
      code: {
        python: `
def balls_needed(n):
    total = 1                                #@ begin
    p = 2
    while p * p <= n:
        if n % p == 0:
            full, times = 1, 0               #@ split
            while n % p == 0:
                n //= p                      #@ split
                full *= p                    #@ split
                times += 1                   #@ split
            total *= times * (full - full // p) + full   #@ times
        p += 1
    if n > 1:
        total *= 2 * n - 1                   #@ last
    return total                             #@ end
`,
        js: `
function ballsNeeded(n) {
  let total = 1;                             //@ begin
  for (let p = 2; p * p <= n; p++) {
    if (n % p !== 0) continue;
    let full = 1, times = 0;                 //@ split
    while (n % p === 0) {
      n /= p;                                //@ split
      full *= p;                             //@ split
      times++;                               //@ split
    }
    total *= times * (full - full / p) + full;   //@ times
  }
  if (n > 1) total *= 2 * n - 1;             //@ last
  return total;                              //@ end
}
`,
        java: `
class Solution {
  static long ballsNeeded(long n) {
    long total = 1;                          //@ begin
    for (long p = 2; p * p <= n; p++) {
      if (n % p != 0) continue;
      long full = 1, times = 0;              //@ split
      while (n % p == 0) {
        n /= p;                              //@ split
        full *= p;                           //@ split
        times++;                             //@ split
      }
      total *= times * (full - full / p) + full;   //@ times
    }
    if (n > 1) total *= 2 * n - 1;           //@ last
    return total;                            //@ end
  }
}
`,
        cpp: `
long long ballsNeeded(long long n) {
  long long total = 1;                       //@ begin
  for (long long p = 2; p * p <= n; p++) {
    if (n % p != 0) continue;
    long long full = 1, times = 0;           //@ split
    while (n % p == 0) {
      n /= p;                                //@ split
      full *= p;                             //@ split
      times++;                               //@ split
    }
    total *= times * (full - full / p) + full;   //@ times
  }
  if (n > 1) total *= 2 * n - 1;             //@ last
  return total;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Treats a power like single primes',
      js: `
function ballsNeeded(n) {
  let total = 1;
  for (let p = 2; p * p <= n; p++) {
    while (n % p === 0) {
      total *= 2 * p - 1;
      n /= p;
    }
  }
  return n > 1 ? total * (2 * n - 1) : total;
}
`,
    },
    {
      name: 'Counts every multiple',
      js: `
function ballsNeeded(n) {
  let total = 0;
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    total += d * (n / d);
    if (d * d !== n) total += (n / d) * d;
  }
  return total;
}
`,
    },
    {
      name: 'Adds up each divisor once',
      js: `
function ballsNeeded(n) {
  let total = 0;
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    total += d;
    if (d * d !== n) total += n / d;
  }
  return total;
}
`,
    },
    {
      name: 'Forgets the prime that remains',
      js: `
function ballsNeeded(n) {
  let total = 1;
  for (let p = 2; p * p <= n; p++) {
    if (n % p !== 0) continue;
    let full = 1, times = 0;
    while (n % p === 0) {
      n /= p;
      full *= p;
      times++;
    }
    total *= times * (full - full / p) + full;
  }
  return total;
}
`,
    },
    {
      name: 'Counts the root of a square twice',
      js: `
function ballsNeeded(n) {
  const strangers = (m) => {
    let count = m;
    for (let p = 2; p * p <= m; p++) {
      if (m % p !== 0) continue;
      count -= count / p;
      while (m % p === 0) m /= p;
    }
    return m > 1 ? count - count / m : count;
  };
  let total = 0;
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) total += d * strangers(n / d) + n / d * strangers(d);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying prime by prime, also for 4, 8 and 9', text: 'Parts may only be multiplied when they have no factor in common. 2 and 2 have one. The sum for 4 is 8 and not 3 · 3, so a power of a prime stays together and gets its own sum.', wrong: 'Treats a power like single primes', shows: { n: 20 } },
    { title: 'Adding up the divisors', text: 'Every divisor of `n` appears among the rounds, but not only once. In the circle of 9 children six rounds need 1 ball and two need 3.', wrong: 'Adds up each divisor once', shows: { n: 9 } },
    { title: 'Counting the multiples of a divisor', text: 'Of 10 rounds, five are multiples of 2, but round 10 needs 10 balls and not 2. Only multiples that share nothing more with `n` belong into the group.', wrong: 'Counts every multiple', shows: { n: 10 } },
    { title: 'Giving the 1 no stranger', text: 'How many numbers up to 1 have no common factor with 1? One, the 1 itself. If a function returns 0 there, the group of `n` is empty, and the last round with its `n` balls is missing.' },
    { title: 'Leaving the loop with a prime in hand', text: 'The loop ends when `p · p` is larger than what is left. What is left then is 1 or a prime, and that prime still has to be multiplied in.', wrong: 'Forgets the prime that remains', shows: { n: 15 } },
    { title: 'Meeting the root twice', text: 'If `n` is a square, its root is its own partner. Ask for that before you add the partner.', wrong: 'Counts the root of a square twice', shows: { n: 9 } },
  ],
  questions: [
    { q: 'Why does a round need as many balls as the common divisor?', a: 'Number the children from 0. A ball that starts at child 0 visits the multiples of `i`, counted around the circle. These are exactly the multiples of the greatest common divisor g of `i` and `n`, so `n / g` children. All others are on shifted copies of the same way, and there are g of them.' },
    { q: 'What is a multiplicative function?', a: 'One for which f(a · b) is f(a) · f(b) whenever a and b have no common factor. Our sum is one, and so are the number of divisors, their sum, and the number of strangers. For all of them it is enough to know the values at powers of primes.' },
    { q: 'How do I get the answer for every n up to a million?', a: 'Not one by one. Work out the strangers of all numbers with a sieve, and then add `d * strangers[m]` to the place `d * m` for all pairs with a product up to a million. These are about 14 million additions.' },
    { q: 'What is the average number of balls in a round?', a: 'Divide the sum by n. For 12 that is 40 / 12, a bit more than 3. For a prime it is close to 2, and it grows slowly with the number of divisors.' },
  ],
  related: ['greatest-common-divisor', 'count-numbers-without-common-factor', 'pairs-for-each-common-divisor', 'totient-of-every-number', 'all-divisors-of-a-number'],
}
