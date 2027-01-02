const MOST = 999999999999989
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (a, b, p) => Number((BigInt(a) * BigInt(b)) % BigInt(p))
const power = (a, e, p) => { let out = 1n; const m = BigInt(p); let x = BigInt(a) % m; for (let k = BigInt(e); k > 0n; k >>= 1n) { if (k & 1n) out = (out * x) % m; x = (x * x) % m } return Number(out % m) }
const isPrime = (n) => {
  const small = [2, 3, 5, 7, 11, 13, 17, 19, 23]
  if (n < 2 || small.some((q) => n % q === 0)) return small.includes(n)
  let odd = n - 1, twos = 0
  while (odd % 2 === 0) { odd /= 2; twos++ }
  return small.every((b) => { let x = power(b, odd, n); if (x === 1 || x === n - 1) return true; for (let i = 1; i < twos; i++) { x = times(x, x, n); if (x === n - 1) return true } return false })
}
const primeUpTo = (n) => { let p = Math.max(2, n); while (!isPrime(p)) p--; return p }
const threeByFour = (n) => { let p = primeUpTo(n); while (p % 4 !== 3) p = primeUpTo(p - 1); return p }
const hasRoot = (a, p) => p === 2 || a === 0 || power(a, (p - 1) / 2, p) === 1
const squareOf = (x, p) => ({ p, rest: times(x % p, x % p, p) })
const smaller = (x, p) => Math.min(x % p, p - (x % p))
// What the quick way finds out about a prime: its odd part, the number of twos, a number without a root, and one step on the circle
const about = (p) => {
  let odd = p - 1, twos = 0, z = 2
  while (odd % 2 === 0 && odd > 0) { odd /= 2; twos++ }
  if (p > 2) while (hasRoot(z, p)) z++
  const turn = p > 2 ? power(z, odd, p) : 1, circle = [1]
  while (circle.length < 2 ** Math.min(twos, 6)) circle.push(times(circle.at(-1), turn, p))
  return { odd, twos, z, turn, circle }
}
const ring = (values, tone = {}, way = []) => ({
  nodes: values, edges: values.length > 2 ? values.map((_, i) => [i, (i + 1) % values.length]) : values.length === 2 ? [[0, 1]] : [],
  pos: values.map((_, i) => [Math.sin((2 * Math.PI * i) / values.length), -Math.cos((2 * Math.PI * i) / values.length)]), tone, paths: { now: way },
})
const on = (n) => (n === 1 ? '1 place' : `${n} places`)
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : `${words[0]}`)

// The quick way in JavaScript, with a place for each slip
const quick = ({ first = 'if (rest === 0 || p === 2) return rest;', ask = 'if (power(a, (m - 1n) / 2n, m) !== 1n) return -1;', again = 'while', end = 'const other = m - guess;\n  return Number(guess < other ? guess : other);' } = {}) => `
function power(x, e, m) {
  let result = 1n;
  for (; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * x % m;
    x = x * x % m;
  }
  return result;
}

function numberBehind(p, rest) {
  ${first}
  const m = BigInt(p), a = BigInt(rest);
  ${ask}
  let odd = m - 1n, twos = 0;
  while (odd % 2n === 0n) { odd /= 2n; twos++; }
  let z = 2n;
  while (power(z, (m - 1n) / 2n, m) === 1n) z++;
  const turn = power(z, odd, m);
  let guess = power(a, (odd + 1n) / 2n, m), error = power(a, odd, m);
  ${again} (error !== 1n) {
    let k = 0;
    for (let e = error; e !== 1n; e = e * e % m) k++;
    let fix = turn;
    for (let i = k + 1; i < twos; i++) fix = fix * fix % m;
    guess = guess * fix % m;
    error = error * fix % m * fix % m;
  }
  ${end}
}
`

export default {
  rank: 26011,
  title: 'Square root with a remainder',
  known: ['Tonelli-Shanks algorithm', "Euler's criterion", 'quadratic residues'],
  also: ['modular square root', 'square root modulo a prime', 'sqrt mod p', 'quadratic residue', 'cipolla'],
  level: 'hard',
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['remainders', 'primes', 'maths'],
  topics: [],
  about: 'You only hear what the square of a number leaves when a prime with 15 digits divides it. Find the number, without trying them all.',

  task: [
    'Mara thinks of a whole number from 0 on and multiplies it by itself. She divides the result by the prime number `p` and tells you only what is left: `rest`. Now you have to find a number that fits.',
    'Return the smallest number from 0 on whose square leaves `rest` when it is divided by `p`. Sometimes no number does. Then Mara has made a mistake, and you return -1.',
  ],
  call: {
    name: 'numberBehind',
    takes: {
      p: { type: 'long', label: 'Prime number p', min: 2, max: MOST, most: 89 },
      rest: { type: 'long', label: 'What the square leaves', min: 0, max: MOST - 1, most: 88 },
    },
    gives: 'long',
    valid: ({ p, rest }) => (!isPrime(p) ? `${p} is not a prime number.` : rest >= p ? 'What is left has to be smaller than p.' : undefined),
  },
  examples: [
    { in: { p: 73, rest: 50 }, out: 14, why: '14 · 14 is 196, and that is 50 more than 2 · 73. The number 59 fits as well, but it is larger.' },
    { in: { p: 23, rest: 13 }, out: 6, why: '36 is 23 and 13 more. None of the squares 0, 1, 4, 9, 16 and 25 leaves 13.' },
    { in: { p: 11, rest: 7 }, out: -1, why: 'By 11 a square leaves 0, 1, 3, 4, 5 or 9. Nothing else ever comes up.' },
    { in: { p: 19, rest: 0 }, out: 0, why: '0 · 0 is 0. All other numbers that leave 0 are multiples of 19.' },
  ],
  limits: [
    { is: 'p from 2 to 999,999,999,999,989, always a prime', so: 'Trying the numbers in turn can take 500 trillion steps.' },
    { is: 'rest from 0 to p - 1', so: 'Products of two remainders have up to 30 digits. C++ has `__int128` for that, Java `BigInteger`, JavaScript `BigInt`.', met: ({ p, rest }) => p === MOST && rest === MOST - 1 },
  ],
  hints: [
    'Write down what the squares of 1 to p - 1 leave, for p = 13. Half of the remainders never come, and the others come twice. Where do the two stand?',
    'By a prime every number except 0 leaves 1 when its power with `p - 1` is taken. So the power with `(p - 1) / 2` leaves 1 or −1. What does it leave for a square?',
    'If `(p - 1) / 2` is odd, one more factor makes the exponent even, and half of it gives a root. Otherwise take the odd part of `p - 1`. Then the square is wrong by a factor, which a number without a root helps to remove step by step.',
  ],
  asks: {
    views: { numbers: { type: 'grid', label: 'numbers and their squares, p = 73' } },
    *steps() {
      const show = (tone, rows = [[7, 14, 59], [49, 196, 3481], [49, 50, 50]]) => ({ numbers: { rows, left: ['number', 'square', 'leaves'], tone } })
      yield { say: 'Mara squares her number, divides by 73 and tells you what is left: 50. What was her number?', vars: { p: 73, rest: 50 }, ...show({}, [['?', '', ''], ['?', '', ''], [50, '', '']]) }
      yield { say: '7 · 7 is 49. Close, but it leaves 49 and not 50. There is no ordinary root of 50.', ...show({ bad: [[2, 0]] }, [[7, '', ''], [49, '', ''], [49, '', '']]) }
      yield { say: '14 · 14 is 196. Take away 2 · 73, and 50 is left. So it can have been the 14.', ...show({ now: [[0, 1], [2, 1]], gone: [[0, 0], [1, 0], [2, 0]] }, [[7, 14, ''], [49, 196, ''], [49, 50, '']]) }
      yield { say: '59 leaves 50 too, because 3481 is 47 · 73 + 50. If several numbers fit, the smallest one counts.', ...show({ pair: [[2, 1], [2, 2]], gone: [[0, 0], [1, 0], [2, 0]] }) }
      yield { say: 'Return 14. If nothing fits, return −1.', ...show({ good: [[0, 1]], gone: [[0, 0], [1, 0], [2, 0]] }) }
    },
  },
  hidden: [
    { name: 'The smallest prime', in: { p: 2, rest: 1 }, breaks: 'Looking for a number without a root. By 2 both 0 and 1 have one, so this search would never end.' },
    { name: 'Nothing is left', in: { p: 29, rest: 0 }, breaks: 'Calling 0 a number without a root. Its power with 14 is 0 and not 1, but 0 · 0 fits.', catches: ['Calls 0 a number without a root'] },
    { name: 'The last one that is tried', in: { p: 23, rest: 6 }, breaks: 'Returning 12, which fits as well. 11 · 11 is 121 and leaves 6 too, and it is the smaller one.', catches: ['Returns whichever root it finds', 'Only takes ordinary roots'] },
    { name: 'Mara has made a mistake', in: { p: 31, rest: 3 }, breaks: 'Trusting the power with (p + 1) / 4 without a test. It gives some number, but its square leaves 28.', catches: ['Never asks whether there is a root'] },
    { name: 'One correction', in: { p: 13, rest: 12 }, breaks: 'Using the rule for primes that leave 3 by 4. 13 leaves 1, and the first guess is wrong by a factor.', catches: ['Uses the rule for 3 by 4 always', 'Only takes ordinary roots'] },
    { name: 'Four corrections', in: { p: 97, rest: 70 }, breaks: 'Correcting a single time. 96 has five twos, and here each step removes only one of them.', catches: ['Corrects only once', 'Uses the rule for 3 by 4 always'] },
    { name: 'A circle with 256 places', in: { p: 257, rest: 136 }, breaks: 'Ending after the first correction, or taking the larger root at the end.', catches: ['Corrects only once'] },
    { name: 'All small numbers have a root', in: { p: 112434732901969, rest: 2319602497056 }, breaks: 'Looking for a number without a root in a short list like 2, 3, 5 and 7. By this prime 173 is the first one. Products get up to 29 digits on the way.', catches: ['Multiplies in plain numbers', 'Corrects only once', 'Uses the rule for 3 by 4 always'] },
    { name: 'Nothing is left of a huge prime', in: { p: MOST, rest: 0 }, breaks: 'Asking only whether the power leaves 1. For 0 it leaves 0, whatever the prime is, and still there is a root.', catches: ['Calls 0 a number without a root'] },
    { name: 'The largest prime, and no root', size: MOST, make: (r, n) => { const p = primeUpTo(n); let rest = p - 1; while (p > 2 && hasRoot(rest, p)) rest--; return { p, rest } }, want: () => -1, breaks: 'Trying all numbers, or correcting without an end. That there is no root has to be known before.', catches: ['try-them-all'] },
    { name: 'The largest numbers', size: MOST, make: (r, n) => { const p = primeUpTo(n); return { p, rest: p - 1 } }, want: ({ p }) => smaller(power(2, (p - 1) / 4, p), p), breaks: 'Squares of remainders with 30 digits. They fit neither into 64 bits nor exactly into a number of JavaScript.', catches: ['try-them-all', 'Multiplies in plain numbers', 'Uses the rule for 3 by 4 always'] },
    { name: 'One power is enough', size: 999999999999947, make: (r, n) => { const p = threeByFour(n); return squareOf(Math.floor(p * 0.48), p) }, want: ({ p }) => smaller(Math.floor(p * 0.48), p), breaks: 'Trying one number after the other. The root has 15 digits.', catches: ['try-them-all', 'Multiplies in plain numbers'] },
    { name: 'One power gives a wrong answer', size: 999999999999947, make: (r, n) => { const p = threeByFour(n); return { p, rest: p - 1 } }, want: () => -1, breaks: 'Returning the power with (p + 1) / 4 untested. Here it is 1 or -1 by p, and the square of both leaves 1.', catches: ['try-them-all', 'Never asks whether there is a root'] },
    { name: 'As many twos as possible', size: 474989023199233, make: (r, n) => { const p = [5, 17, 97, 257, 65537, 998244353, 474989023199233].filter((q) => q <= n).at(-1), { z, twos } = about(p); return squareOf(times(z, power(r.int(2, p - 1), 2 ** twos, p), p), p) }, breaks: 'Correcting once or twice. p - 1 is 27 times 44 twos, and this number needs 43 corrections.', catches: ['try-them-all', 'Corrects only once', 'Multiplies in plain numbers'] },
    { name: 'A large prime, by chance', size: MOST, make: 'random', breaks: 'Whatever goes wrong when the numbers get long.', catches: ['try-them-all'] },
  ],
  random: (r, n) => {
    const p = n ? primeUpTo(r.int(Math.ceil(n / 2), n)) : r.pick([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 53, 61, 73, 89])
    return n || r.chance(0.75) ? squareOf(r.int(Math.floor(p / 4), p - 1), p) : { p, rest: r.int(0, p - 1) }
  },
  worst: (n) => { const p = primeUpTo(n); return squareOf(p >> 1, p) },

  approaches: [
    {
      id: 'try-them-all',
      name: 'Try one number after the other',
      time: 'O(p)', space: 'O(1)',
      cost: 'Half of the numbers up to p are enough. For a prime with 15 digits these are still up to 500 trillion.',
      idea: [
        'Begin with 0 and ask for each number what its square leaves. The first one that leaves `rest` is the answer.',
        'You need no large products for that. From x to x + 1 the square grows by 2x + 1, so the next remainder follows from the last one.',
        'After half of the way you may stop. `p - x` has the same square as x, because −x times −x is x times x.',
      ],
      right: 'What a square leaves only depends on what the number itself leaves, so the smallest fitting number lies below p. If x fits, then `p - x` fits as well, and one of the two is at most p / 2. So the numbers up to there contain the smallest one, and if none of them fits, no number does.',
      use: 'For primes up to some millions, and to see which remainders squares have at all.',
      views: { squares: { type: 'grid', label: 'what each square leaves, ten in a row' } },
      *steps({ p, rest }) {
        const half = Math.floor(p / 2), rows = Math.floor(half / 10) + 1, wide = Math.min(10, half + 1), at = (x) => [Math.floor(x / 10), x % 10]
        const show = (upTo, tone = {}) => ({ squares: { rows: range(0, rows).map((r) => range(0, wide).map((c) => (r * 10 + c <= upTo ? times(r * 10 + c, r * 10 + c, p) : ''))), top: range(0, wide).map(String), tone } })
        let hit = range(0, half + 1).find((x) => times(x, x, p) === rest)
        yield { at: 'begin', say: `The square of 0 leaves 0. ${p > 2 ? 'The next squares follow with the odd numbers: 1 more, 3 more, 5 more.' : 'There are only two numbers to try.'}`, vars: { p, rest }, ...show(0, { now: [[0, 0]] }) }
        for (let row = 0; row < rows; row++) {
          const from = row * 10, to = Math.min(half, from + 9), here = hit >= from && hit <= to, last = here ? hit : to, tried = range(from, here ? hit : to + 1)
          if (tried.length) yield { at: ['look', 'next'], say: `${row ? `${from} to ${last - (here ? 1 : 0)}` : `The squares of 0 to ${last - (here ? 1 : 0)}`}: none of them leaves ${rest}. ${row ? 'On to the next ones.' : `From ${Math.min(half, Math.ceil(Math.sqrt(p)))} on they are larger than ${p}, so ${p} is taken away again and again.`}`, vars: { x: here ? hit : to + 1, square: times(here ? hit : to + 1, here ? hit : to + 1, p) }, ...show(here ? hit - 1 : to, { gone: tried.map(at) }) }
          if (!here) continue
          yield { at: ['look', 'found'], say: `${hit} · ${hit} is ${hit * hit}, and that leaves ${rest}. All smaller numbers have been tried, so return ${hit}.`, vars: { x: hit, square: rest }, ...show(hit, { good: [at(hit)] }) }
          return hit
        }
        yield { at: 'none', say: `From ${half + 1} on the same remainders come once more, in the opposite order. So nothing leaves ${rest}. Return −1.`, ...show(half, { bad: range(0, half + 1).map(at) }) }
        return -1
      },
      code: {
        python: `
def number_behind(p, rest):
    square = 0                                   #@ begin
    for x in range(p // 2 + 1):
        if square == rest:                       #@ look
            return x                             #@ found
        square = (square + 2 * x + 1) % p        #@ next
    return -1                                    #@ none
`,
        js: `
function numberBehind(p, rest) {
  let square = 0;                                //@ begin
  for (let x = 0; x <= Math.floor(p / 2); x++) {
    if (square === rest) {                       //@ look
      return x;                                  //@ found
    }
    square = (square + 2 * x + 1) % p;           //@ next
  }
  return -1;                                     //@ none
}
`,
        java: `
class Solution {
  static long numberBehind(long p, long rest) {
    long square = 0;                             //@ begin
    for (long x = 0; x <= p / 2; x++) {
      if (square == rest) {                      //@ look
        return x;                                //@ found
      }
      square = (square + 2 * x + 1) % p;         //@ next
    }
    return -1;                                   //@ none
  }
}
`,
        cpp: `
long long numberBehind(long long p, long long rest) {
  long long square = 0;                          //@ begin
  for (long long x = 0; x <= p / 2; x++) {
    if (square == rest) {                        //@ look
      return x;                                  //@ found
    }
    square = (square + 2 * x + 1) % p;           //@ next
  }
  return -1;                                     //@ none
}
`,
      },
    },
    {
      id: 'guess-and-correct',
      name: 'Guess with a power, then correct the error',
      time: 'O(log² p)', space: 'O(1)',
      cost: 'Each power takes about 50 squarings for 15 digits. There are at most as many corrections as p - 1 has twos, so never more than 49, and each needs as many squarings again.',
      idea: [
        'The power of `rest` with `(p - 1) / 2` leaves 1 or −1. With −1 there is no root, and you are done.',
        'Split p - 1 into an odd part and twos, 72 = 9 · 8. By a power you get a guess whose square is `rest` times an error, and the error is the power of `rest` with the odd part.',
        'This error stands on a **circle** with as many places as the twos give, here 8. Place 0 is the 1, and one step on is a multiplication by `turn`, which comes from a number without a root. If you multiply the guess by some steps, its square moves by twice as many. So move the error to place 0, and the guess is a root.',
        'Nobody knows the place of the error. But how often it has to be squared until 1 comes tells how many twos its place contains, and that is enough for a step that adds at least one more.',
      ],
      right: 'If x · x leaves `rest`, the power of `rest` with `(p - 1) / 2` is the power of x with `p - 1`, and that is 1. So whatever gives −1 has no root. Say the error gives 1 after k squarings, so after k - 1 it is −1, the only other number whose square is 1. `fix` is chosen so that its square is −1 after k - 1 squarings as well: `turn` comes from a number without a root, so it is at −1 one squaring before the end. The product of both is 1 there. So the new error needs fewer squarings than the old one, and after some corrections none. Then the square of the guess leaves exactly `rest`.',
      use: 'Always when p is large. If p leaves 3 by 4, the circle has only two places and no correction is ever needed.',
      views: { circle: { type: 'graph', label: 'the error moves to the 1 on top' }, tries: { type: 'grid', look: 'table', label: 'the square of the guess = rest · error' } },
      *steps({ p, rest }) {
        const { odd, twos, z, turn, circle } = about(p), size = circle.length, blank = circle.map(() => ''), rows = []
        const table = (tone = {}) => ({ tries: { rows: rows.length ? rows.map((r) => [...r]) : [['', '', '']], top: ['guess', 'square', 'error'], tone } })
        if (rest === 0 || p === 2) {
          yield { at: 'small', say: `${rest} · ${rest} is ${rest}. This small number is its own root, and no smaller one fits.`, vars: { p, rest }, circle: ring(blank), ...table() }
          return rest
        }
        if (!hasRoot(rest, p)) {
          yield { at: ['ask', 'none'], say: `${rest} to the power of ${(p - 1) / 2} leaves ${p - 1}, which is −1 by ${p}. So no square leaves ${rest}, and the answer is −1.`, vars: { p, rest }, circle: ring(blank), ...table() }
          return -1
        }
        yield { at: 'ask', say: `${rest} to the power of ${(p - 1) / 2} leaves 1. So there is a root. With ${p - 1}, which is −1 by ${p}, there would be none.`, vars: { p, rest }, circle: ring(blank), ...table() }
        yield { at: 'split', say: `${p - 1} is ${odd} · ${size}, an odd part and ${twos === 1 ? 'a single two' : `${twos} twos`}. Errors will stand on a circle with ${size} places.`, vars: { odd, twos }, circle: ring(blank), ...table() }
        yield { at: ['helper', 'turn'], say: `${z > 2 ? `${list(range(2, z))} ${z > 3 ? 'have roots' : 'has a root'}, ` : ''}${z} has none. ${z} to the power of ${odd} leaves ${turn}, and multiplying by ${turn} is one step on the circle.`, vars: { z, turn }, circle: ring(circle, size > 1 ? { pair: [0, 1] } : {}, size > 1 ? [[0, 1]] : []), ...table() }
        let guess = power(rest, (odd + 1) / 2, p), error = power(rest, odd, p), place = circle.indexOf(error)
        rows.push([guess, times(guess, guess, p), error])
        yield { at: 'guess', say: `First guess: ${rest} to the power of ${(odd + 1) / 2} leaves ${guess}. Its square leaves ${times(guess, guess, p)}, which is ${rest} · ${error}. ${error === 1 ? 'There is no error.' : `The ${error} is too much.`}`, vars: { guess, error }, circle: ring(circle, { now: [place] }), ...table({ now: [[0, 2]] }) }
        while (error !== 1) {
          let k = 0
          for (let e = error; e !== 1; e = times(e, e, p)) k++
          let fix = turn
          for (let i = k + 1; i < twos; i++) fix = times(fix, fix, p)
          const move = 2 ** (twos - k), old = error, before = place
          guess = times(guess, fix, p)
          error = times(times(error, fix, p), fix, p)
          place = circle.indexOf(error)
          rows.push([guess, times(guess, guess, p), error])
          const from = range(0, move).map((i) => [(before + i) % size, (before + i + 1) % size])
          yield { at: ['count', 'fix', 'correct'], say: `${old} takes ${k === 1 ? '1 squaring' : `${k} squarings`} to become 1. So multiply the guess by ${fix}, that is ${on(move / 2)} on. The error goes ${on(move)} on, to ${error}.`, vars: { k, fix, guess, error }, circle: ring(circle, { pair: [before], now: [place] }, from), ...table({ now: [[rows.length - 1, 2]] }) }
        }
        const answer = Math.min(guess, p - guess), last = rows.length - 1
        yield { at: 'end', say: `The error is 1, so the square of ${guess} leaves ${rest}. So does the one of ${p} − ${guess} = ${p - guess}. Return the smaller one, ${answer}.`, vars: { guess, error }, circle: ring(circle, { good: [0] }), ...table({ good: [[last, 0], [last, 1]] }) }
        return answer
      },
      code: {
        python: `
def number_behind(p, rest):
    if rest == 0 or p == 2:                      #@ small
        return rest                              #@ small
    if pow(rest, (p - 1) // 2, p) != 1:          #@ ask
        return -1                                #@ none
    odd, twos = p - 1, 0                         #@ split
    while odd % 2 == 0:                          #@ split
        odd //= 2                                #@ split
        twos += 1                                #@ split
    z = 2                                        #@ helper
    while pow(z, (p - 1) // 2, p) == 1:          #@ helper
        z += 1
    turn = pow(z, odd, p)                        #@ turn
    guess = pow(rest, (odd + 1) // 2, p)         #@ guess
    error = pow(rest, odd, p)                    #@ guess
    while error != 1:
        k, e = 0, error                          #@ count
        while e != 1:                            #@ count
            e = e * e % p                        #@ count
            k += 1                               #@ count
        fix = pow(turn, 2 ** (twos - k - 1), p)  #@ fix
        guess = guess * fix % p                  #@ correct
        error = error * fix * fix % p            #@ correct
    return min(guess, p - guess)                 #@ end
`,
        js: `
function power(x, e, m) {
  let result = 1n;
  for (; e > 0n; e /= 2n) {
    if (e % 2n === 1n) result = result * x % m;
    x = x * x % m;
  }
  return result;
}

function numberBehind(p, rest) {
  if (rest === 0 || p === 2) return rest;        //@ small
  const m = BigInt(p), a = BigInt(rest);
  if (power(a, (m - 1n) / 2n, m) !== 1n) {       //@ ask
    return -1;                                   //@ none
  }
  let odd = m - 1n, twos = 0;                    //@ split
  while (odd % 2n === 0n) {                      //@ split
    odd /= 2n;                                   //@ split
    twos++;                                      //@ split
  }
  let z = 2n;                                    //@ helper
  while (power(z, (m - 1n) / 2n, m) === 1n) z++; //@ helper
  const turn = power(z, odd, m);                 //@ turn
  let guess = power(a, (odd + 1n) / 2n, m);      //@ guess
  let error = power(a, odd, m);                  //@ guess
  while (error !== 1n) {
    let k = 0;                                   //@ count
    for (let e = error; e !== 1n; e = e * e % m) k++;   //@ count
    let fix = turn;                              //@ fix
    for (let i = k + 1; i < twos; i++) fix = fix * fix % m;   //@ fix
    guess = guess * fix % m;                     //@ correct
    error = error * fix % m * fix % m;           //@ correct
  }
  const other = m - guess;                       //@ end
  return Number(guess < other ? guess : other);  //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static long times(long x, long y, long p) {
    BigInteger product = BigInteger.valueOf(x).multiply(BigInteger.valueOf(y));
    return product.mod(BigInteger.valueOf(p)).longValue();
  }

  static long power(long x, long e, long p) {
    long result = 1;
    for (; e > 0; e /= 2) {
      if (e % 2 == 1) result = times(result, x, p);
      x = times(x, x, p);
    }
    return result;
  }

  static long numberBehind(long p, long rest) {
    if (rest == 0 || p == 2) return rest;        //@ small
    if (power(rest, (p - 1) / 2, p) != 1) {      //@ ask
      return -1;                                 //@ none
    }
    long odd = p - 1;                            //@ split
    int twos = 0;                                //@ split
    while (odd % 2 == 0) {                       //@ split
      odd /= 2;                                  //@ split
      twos++;                                    //@ split
    }
    long z = 2;                                  //@ helper
    while (power(z, (p - 1) / 2, p) == 1) z++;   //@ helper
    long turn = power(z, odd, p);                //@ turn
    long guess = power(rest, (odd + 1) / 2, p);  //@ guess
    long error = power(rest, odd, p);            //@ guess
    while (error != 1) {
      int k = 0;                                 //@ count
      for (long e = error; e != 1; e = times(e, e, p)) k++;   //@ count
      long fix = turn;                           //@ fix
      for (int i = k + 1; i < twos; i++) fix = times(fix, fix, p);   //@ fix
      guess = times(guess, fix, p);              //@ correct
      error = times(times(error, fix, p), fix, p);   //@ correct
    }
    return Math.min(guess, p - guess);           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long times(long long x, long long y, long long p) {
  return (__int128) x * y % p;
}

long long power(long long x, long long e, long long p) {
  long long result = 1;
  for (; e > 0; e /= 2) {
    if (e % 2 == 1) result = times(result, x, p);
    x = times(x, x, p);
  }
  return result;
}

long long numberBehind(long long p, long long rest) {
  if (rest == 0 || p == 2) return rest;          //@ small
  if (power(rest, (p - 1) / 2, p) != 1) {        //@ ask
    return -1;                                   //@ none
  }
  long long odd = p - 1;                         //@ split
  int twos = 0;                                  //@ split
  while (odd % 2 == 0) {                         //@ split
    odd /= 2;                                    //@ split
    twos++;                                      //@ split
  }
  long long z = 2;                               //@ helper
  while (power(z, (p - 1) / 2, p) == 1) z++;     //@ helper
  long long turn = power(z, odd, p);             //@ turn
  long long guess = power(rest, (odd + 1) / 2, p);   //@ guess
  long long error = power(rest, odd, p);         //@ guess
  while (error != 1) {
    int k = 0;                                   //@ count
    for (long long e = error; e != 1; e = times(e, e, p)) k++;   //@ count
    long long fix = turn;                        //@ fix
    for (int i = k + 1; i < twos; i++) fix = times(fix, fix, p);   //@ fix
    guess = times(guess, fix, p);                //@ correct
    error = times(times(error, fix, p), fix, p); //@ correct
  }
  return min(guess, p - guess);                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only takes ordinary roots',
      js: `
function numberBehind(p, rest) {
  const root = Math.round(Math.sqrt(rest));
  return root * root === rest ? root : -1;
}
`,
    },
    {
      name: 'Uses the rule for 3 by 4 always',
      js: quick({ ask: `${'if (power(a, (m - 1n) / 2n, m) !== 1n) return -1;'}
  const root = power(a, (m + 1n) / 4n, m);
  return Number(root < m - root ? root : m - root);` }),
    },
    { name: 'Never asks whether there is a root', js: quick({ ask: `if (p % 4 === 3) {
    const root = power(a, (m + 1n) / 4n, m);
    return Number(root < m - root ? root : m - root);
  }
  if (power(a, (m - 1n) / 2n, m) !== 1n) return -1;` }) },
    { name: 'Calls 0 a number without a root', js: quick({ first: 'if (p === 2) return rest;' }) },
    { name: 'Corrects only once', js: quick({ again: 'if' }) },
    { name: 'Returns whichever root it finds', js: quick({ end: 'return Number(guess);' }) },
    { name: 'Multiplies in plain numbers', js: quick().replace(/BigInt\((\w+)\)/g, '$1').replace(/(\d)n\b/g, '$1').replace('e /= 2', 'e = Math.floor(e / 2)') },
  ],
  mistakes: [
    { title: 'Taking the ordinary root', text: 'If `rest` is a square number, its root fits. But most remainders come from squares larger than p, and those have been divided since.', wrong: 'Only takes ordinary roots', shows: { p: 23, rest: 2 } },
    { title: 'One rule for all primes', text: 'The power with `(p + 1) / 4` is a root when p leaves 3 by 4. For other primes the division does not even come out whole, and a number is returned that does not fit.', wrong: 'Uses the rule for 3 by 4 always', shows: { p: 29, rest: 24 } },
    { title: 'No question before the search', text: 'The power gives a number in any case, also when there is no root. Ask first, or square the result at the end and compare. With the corrections it is worse: without a root they never end.', wrong: 'Never asks whether there is a root', shows: { p: 19, rest: 3 } },
    { title: 'Forgetting the 0', text: 'The power of 0 is 0, not 1 and not −1. The question “is it 1?” sends it to the numbers without a root, although 0 · 0 is 0.', wrong: 'Calls 0 a number without a root', shows: { p: 5, rest: 0 } },
    { title: 'Stopping after one correction', text: 'One is enough when p leaves 5 by 8. With more twos in p - 1 the error can move to another place first and only then to the 1.', wrong: 'Corrects only once', shows: { p: 41, rest: 21 } },
    { title: 'Products that are too long', text: 'Two remainders with 15 digits have a product with 30. In 64 bits it runs over, and JavaScript rounds it. Small primes still come out right, so test a large one.' },
  ],
  questions: [
    { q: 'How many remainders have a root?', a: 'The 0, and exactly half of the others. Two numbers x and y have equal squares only if `(x - y) · (x + y)` is a multiple of p, and a prime divides one of the two factors then. So each square comes from a pair x and p - x and from nobody else.' },
    { q: 'What is so good about primes that leave 3 by 4?', a: 'There `(p - 1) / 2` is odd. If the power with it is 1, multiply by `rest` once more: the power with `(p + 1) / 2` is `rest`, this exponent is even, and half of it gives a root. 23 is such a prime, and 13 to the power of 6 leaves 6.' },
    { q: 'How do I find a number without a root?', a: 'Try 2, 3, 4 and so on, or draw numbers by chance. Half of them have none, so two draws are enough on average. No formula is known that names one for every prime.' },
    { q: 'What if the divisor is not a prime?', a: 'Then find the roots for each of its primes and put them together as a number from its remainders. For that you have to know the primes. Nobody knows a quick way without them, and secret messages have been built on it.' },
    { q: 'Is there a way without corrections?', a: 'Yes, by Cipolla. It calculates with the root of a number that has none, as one does with the root of −1, and needs a single power. It is better when p - 1 has very many twos.' },
  ],
  related: ['inverse-for-dividing-with-remainders', 'find-the-exponent', 'power-by-halving', 'is-a-huge-number-prime', 'exponent-with-the-smallest-round'],
}
