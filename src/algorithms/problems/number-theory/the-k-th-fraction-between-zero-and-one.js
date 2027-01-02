const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const t = (x) => `${x}`.replace('-', '−')
// How many knots the rope gets: for each q the numbers below it without a common divisor
const seen = new Map()
const knots = (n) => {
  if (seen.has(n)) return seen.get(n)
  const free = range(0, n + 1)
  for (let p = 2; p <= n; p++) if (free[p] === p) for (let m = p; m <= n; m += p) free[m] -= free[m] / p
  const total = free.slice(2).reduce((a, b) => a + b, 0)
  if (seen.size < 200) seen.set(n, total)
  return total
}

// The rope as a ruler: a row for each number of parts, every fraction at its place from left to right
const ruler = (n, pick) => {
  const marks = range(2, n + 1).flatMap((q) => range(1, q).map((p) => [p, q]))
  return {
    nodes: [...marks.map(([p, q]) => `${p}/${q}`), '0', '1'],
    edges: [[marks.length, marks.length + 1]],
    pos: [...marks.map(([p, q]) => [p / q, (q - 0.4) / n]), [0, 0], [1, 0]],
    tone: Object.fromEntries(Object.entries({ gone: (m) => !clean(m), ...pick }).map(([tone, f]) => [tone, marks.flatMap((m, i) => (f(m) ? [i] : []))])),
  }
}
const clean = ([p, q]) => gcd(p, q) === 1
const same = (a) => ([p, q]) => a[0] === p && a[1] === q

// The quick way as JavaScript, with the places open where people go wrong
const quick = ({ inside = 'p * n > low * q', sign = 'sign[m] -= sign[d]', common = 'common(p, q) === 1 && ', value = 'p / q', end = 'return near[k - before - 1].slice(1);' } = {}) => `
function common(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function kthKnot(n, k) {
  const sign = new Array(n + 1).fill(0);
  sign[1] = 1;
  for (let d = 1; d <= n; d++) {
    if (sign[d] === 0) continue;
    for (let m = 2 * d; m <= n; m += d) ${sign};
  }
  const knotsUpTo = (j) => {
    const row = new Array(n + 1).fill(0);
    for (let q = 1; q <= n; q++) row[q] = row[q - 1] + Math.floor(j * q / n);
    let knots = 0;
    for (let d = 1; d <= n; d++) knots += sign[d] * row[Math.floor(n / d)];
    return knots;
  };
  let low = 0, high = n, before = 0;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2), here = knotsUpTo(mid);
    if (here < k) {
      low = mid;
      before = here;
    } else {
      high = mid;
    }
  }
  const near = [];
  for (let q = 1; q <= n; q++) {
    const p = Math.floor(high * q / n);
    if (${common}${inside}) near.push([${value}, p, q]);
  }
  near.sort((a, b) => a[0] - b[0]);
  ${end}
}
`

export default {
  rank: 26013,
  title: 'The k-th fraction between zero and one',
  known: ['Farey sequence', 'Möbius inversion', 'binary search on the answer'],
  also: ['k-th farey fraction', 'rank in the farey sequence', 'k-th irreducible fraction', 'reduced fractions in order', 'order statistics of farey sequence'],
  level: 'very hard',
  sections: ['binary-search', 'numbers'],
  parts: { 'number-theory': 'gcd-and-inverse' },
  tags: ['binary search', 'maths', 'counting'],
  topics: [],
  about: 'A rope is divided into 2, 3, 4 … equal parts, with a knot at every border. Where is the k-th of 12 billion knots?',

  task: [
    'A rope is one metre long. For every number from 2 to `n` somebody divides it into that many equal parts and ties a knot at each border between two parts. Where there already is a knot, no second one is tied. The two ends of the rope get none.',
    'Count the knots from the left end. Return the place of the `k`-th one as a fraction of the rope, shortened as far as possible: a list with the upper and the lower number.',
  ],
  call: {
    name: 'kthKnot',
    takes: {
      n: { type: 'int', label: 'Most parts n', min: 2, max: 200000, most: 7 },
      k: { type: 'long', label: 'Knot k', min: 1, max: 12158598917, most: 17 },
    },
    gives: 'int[]',
    valid: ({ n, k }) => (k > knots(n) ? `With n = ${n} the rope has only ${knots(n).toLocaleString('en-US')} ${knots(n) === 1 ? 'knot' : 'knots'}.` : undefined),
  },
  examples: [
    { in: { n: 6, k: 8 }, out: [2, 3], why: 'The knots are at 1/6, 1/5, 1/4, 1/3, 2/5, 1/2, 3/5, 2/3, 3/4, 4/5 and 5/6. The eighth is at 2/3, and 4/6 is the same place.' },
    { in: { n: 5, k: 4 }, out: [2, 5], why: 'Before it come 1/5, 1/4 and 1/3.' },
    { in: { n: 7, k: 1 }, out: [1, 7], why: 'The smallest part is a seventh, so the first knot is there. The left end itself has no knot.' },
  ],
  limits: [
    { is: 'n from 2 to 200,000', so: 'The largest rope has 12,158,598,917 knots. That is too many to go along, and too many for 32 bits.' },
    { is: 'k from 1 to the number of knots', so: 'The k-th knot always exists.', met: ({ n, k }) => n === 200000 && k === 12158598917 },
  ],
  hints: [
    'How many of the fractions with the lower number 7 are not larger than 3/5? That takes one division. What is counted too often when you add this up for all lower numbers?',
    'The fractions that can be shortened are copies of others, 2, 3, 4 … times as large above and below. How many there are with a given factor is the same question with a smaller `n`.',
    'You can count the knots up to any place. So halve the rope until a piece of length `1/n` is left. How many fractions with the same lower number can lie in such a short piece?',
  ],
  asks: {
    views: { rope: { type: 'graph', label: 'the rope, with a row for 2, 3, 4 … parts' } },
    *steps() {
      yield { say: 'With n = 6 the rope is divided five times. The first time into 2 parts, which gives a knot at 1/2.', vars: { n: 6, k: 8 }, rope: ruler(6, { now: same([1, 2]) }) }
      yield { say: 'With 3 parts there are two new knots, at 1/3 and at 2/3.', rope: ruler(6, { kept: same([1, 2]), now: ([, q]) => q === 3 }) }
      yield { say: 'With 4 parts one border is at 2/4. That is the middle, and there is a knot already. Only 1/4 and 3/4 are new.', rope: ruler(6, { kept: ([, q]) => q < 4, now: ([p, q]) => q === 4 && p !== 2, bad: same([2, 4]), gone: ([p, q]) => q === 6 && gcd(p, 6) > 1 }) }
      yield { say: 'In the end there are 11 knots. 2/4, 2/6, 3/6 and 4/6 are places that were taken.', rope: ruler(6, { kept: clean }) }
      yield { say: 'From the left the eighth knot is the one at 2/3. Return 2 and 3.', vars: { answer: '2, 3' }, rope: ruler(6, { kept: ([p, q]) => gcd(p, q) === 1 && 3 * p < 2 * q, good: same([2, 3]) }) }
    },
  },
  hidden: [
    { name: 'A single knot', in: { n: 2, k: 1 }, breaks: 'Searching in an empty piece. There is only the knot in the middle.' },
    { name: 'The last knot of nine', in: { n: 9, k: 27 }, breaks: 'Counting the right end, or copies such as 6/9. The last one of the 27 knots is at 8/9.', catches: ['Counts copies like 2/4'] },
    { name: 'Right in the middle', in: { n: 10, k: 16 }, breaks: 'Counting 2/4, 3/6, 4/8 and 5/10 as knots of their own. The sixteenth of 31 knots has to be 1/2.', catches: ['Counts copies like 2/4', 'Looks at the left border of the piece again'] },
    { name: 'Not a multiple of an n-th', in: { n: 12, k: 20 }, breaks: 'Answering with a twelfth. The twentieth knot is at 3/7, and no twelfth is there.', catches: ['Answers with an n-th part'] },
    { name: 'Two knots very close together', in: { n: 100, k: 1523 }, breaks: 'Answering with the border of the piece. 50/99 lies only half a hundredth of the rope behind the middle.', catches: ['Answers with an n-th part', 'Takes copies by 6 away twice'] },
    { name: 'The first knot of the longest count', size: 200000, make: (r, n) => ({ n, k: 1 }), want: ({ n }) => [1, n], breaks: 'Returning the left end, 0/1. Lists of such fractions often begin there, but it has no knot.' },
    { name: 'The last of twelve billion', size: 200000, make: (r, n) => ({ n, k: knots(n) }), want: ({ n }) => [n - 1, n], breaks: 'Going from knot to knot, and a k that does not fit into 32 bits.', catches: ['knot-by-knot', 'Counts copies like 2/4'] },
    { name: 'Exactly the middle', size: 200000, make: (r, n) => ({ n, k: (knots(n) + 1) / 2 }), want: () => [1, 2], breaks: 'A count that is off by one. Left and right of the middle there are equally many knots.', catches: ['knot-by-knot', 'Takes copies by 6 away twice'] },
    { name: 'The next one after the middle', size: 200000, make: (r, n) => ({ n, k: (knots(n) + 1) / 2 + 1 }), want: ({ n }) => { const q = n % 2 ? n : n - 1; return [(q + 1) / 2, q] }, breaks: 'Comparing rounded decimals. This knot is less than three millionths of the rope behind the middle.', catches: ['knot-by-knot', 'Answers with an n-th part', 'Compares short decimals'] },
    { name: 'A prime number of parts', size: 199999, make: (r, n) => ({ n, k: r.int(Math.ceil(knots(n) / 2), knots(n)) }), breaks: 'Products in 32 bits: a guess times a lower number reaches 40 billion.', catches: ['knot-by-knot', 'Compares short decimals', 'Counts copies like 2/4'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ n, k: r.int(Math.ceil(knots(n) * 0.6), knots(n)) }), breaks: 'Going from knot to knot. Here more than 7 billion knots come first.', catches: ['knot-by-knot', 'Compares short decimals', 'Takes copies by 6 away twice'] },
  ],
  random: (r, size) => { const n = size ?? r.int(2, 7); return { n: Math.max(2, n), k: r.int(1, knots(Math.max(2, n))) } },
  worst: (n) => ({ n: Math.max(2, n), k: knots(Math.max(2, n)) }),

  approaches: [
    {
      id: 'knot-by-knot',
      name: 'Go from each knot to the next',
      time: 'O(n²)', space: 'O(1)',
      cost: 'One division for each knot up to the k-th. With 200,000 parts there are up to 12 billion, and each needs the result of the one before.',
      idea: [
        'Two knots that follow each other tell where the next one is. Nothing has to be sorted and nothing shortened.',
        'If they are at `a/b` and `c/d`, the next one is at `(t · c - a) / (t · d - b)`. Here `t` is the largest whole number for which the lower part is not above `n`. Begin with the left end `0/1` and the first knot `1/n`.',
      ],
      right: [
        'For the first two, `c · b - a · d` is 1. The next fraction by the rule has the same property with `c/d`, so this stays true all the way, and such fractions cannot be shortened.',
        'Could a knot be missed in between? If a fraction lies strictly between two with this property, its lower number is at least the sum of the two lower ones. Here this sum is `t · d - b + d`. It is above `n`, as `t` was the largest possible. So nothing lies between them.',
      ],
      use: 'To list all shortened fractions in order, or when k is small. It needs no memory at all.',
      views: { rope: { type: 'graph', label: 'the rope, with a row for 2, 3, 4 … parts' } },
      *steps({ n, k }) {
        let [a, b, c, d] = [0, 1, 1, n], i = 1
        const draw = (good) => ruler(n, { kept: ([p, q]) => gcd(p, q) === 1 && p * d < c * q, pair: same([a, b]), [good ? 'good' : 'now']: same([c, d]) })
        yield { at: 'begin', say: `Begin with the left end, 0/1. The first knot is at 1/${n}, as the smallest part is there.`, vars: { n, k, a, b, c, d }, rope: draw() }
        for (; i < k; i++) {
          const turns = Math.floor((n + b) / d), old = [a, b, c, d];
          [a, b, c, d] = [c, d, turns * c - a, turns * d - b]
          yield { at: ['turns', 'next'], say: `(${n} + ${old[1]}) / ${old[3]} gives t = ${turns}. So knot ${i + 1} is at (${turns} · ${old[2]} − ${old[0]}) / (${turns} · ${old[3]} − ${old[1]}) = ${c}/${d}.`, vars: { a, b, c, d, t: turns }, rope: draw() }
        }
        yield { at: 'end', say: `This is knot number ${k}. Return ${c} and ${d}.`, vars: { c, d }, rope: draw(true) }
        return [c, d]
      },
      code: {
        python: `
def kth_knot(n, k):
    a, b, c, d = 0, 1, 1, n              #@ begin
    for _ in range(k - 1):
        t = (n + b) // d                 #@ turns
        a, b, c, d = c, d, t * c - a, t * d - b   #@ next
    return [c, d]                        #@ end
`,
        js: `
function kthKnot(n, k) {
  let a = 0, b = 1, c = 1, d = n;        //@ begin
  for (let i = 1; i < k; i++) {
    const t = Math.floor((n + b) / d);   //@ turns
    const e = t * c - a, f = t * d - b;  //@ next
    a = c;                               //@ next
    b = d;                               //@ next
    c = e;                               //@ next
    d = f;                               //@ next
  }
  return [c, d];                         //@ end
}
`,
        java: `
class Solution {
  static int[] kthKnot(int n, long k) {
    int a = 0, b = 1, c = 1, d = n;      //@ begin
    for (long i = 1; i < k; i++) {
      int t = (n + b) / d;               //@ turns
      int e = t * c - a, f = t * d - b;  //@ next
      a = c;                             //@ next
      b = d;                             //@ next
      c = e;                             //@ next
      d = f;                             //@ next
    }
    return new int[] {c, d};             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> kthKnot(int n, long long k) {
  int a = 0, b = 1, c = 1, d = n;        //@ begin
  for (long long i = 1; i < k; i++) {
    int t = (n + b) / d;                 //@ turns
    int e = t * c - a, f = t * d - b;    //@ next
    a = c;                               //@ next
    b = d;                               //@ next
    c = e;                               //@ next
    d = f;                               //@ next
  }
  return {c, d};                         //@ end
}
`,
      },
    },
    {
      id: 'count-and-halve',
      name: 'Count up to a guess, then look at one short piece',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The signs need about 1.5 million steps for n = 200,000. Then 18 guesses follow with two loops over n each, and at the end one piece with at most n fractions is sorted.',
      idea: [
        'For a guess `x`, exactly `⌊x · q⌋` fractions with the lower number `q` are not larger. Added up for all `q` that counts the knots, but also the copies: 1/2 comes again as 2/4 and 3/6.',
        'The copies with the factor `d` are as many as all fractions with lower numbers up to `n / d`. Take them away for 2, 3, 5, and put back what was then taken away twice, as for 6. A sign for each `d` says what to do: 1, −1 or 0.',
        'So the knots up to any place can be counted. Halve the rope in steps of `1/n` until the knot is between two neighbours, `low/n` and `high/n`. In a piece this short each lower number has at most one fraction. Collect them, sort them, and take the right one.',
      ],
      right: [
        'The sign of `m` is chosen so that the signs of all divisors of `m` add up to 0, only for 1 the sum is 1. A fraction that is `g` times a shortened one is counted once for each divisor of `g`, with its sign. So copies add 0 and every knot adds 1.',
        'The fractions with the lower number `q` are `1/q` apart, and that is not less than `1/n`. So the piece, without its left border and with the right one, holds at most one of them: the last one up to `high/n`. The search keeps fewer than `k` knots up to `low/n` and at least `k` up to `high/n`, so the knot is among them.',
      ],
      use: 'Whenever the k-th of very many values is wanted and counting up to a limit is easier than listing.',
      views: { rope: { type: 'graph', label: 'the rope, with a row for 2, 3, 4 … parts' }, copies: { type: 'grid', label: 'fractions up to the guess, by factor' } },
      *steps({ n, k }) {
        const sign = Array(n + 1).fill(0)
        sign[1] = 1
        for (let d = 1; d <= n; d++) for (let m = 2 * d; m <= n; m += d) sign[m] -= sign[d]
        const table = (row, tone = {}) => ({ rows: [range(1, n + 1).map((d) => t(sign[d])), range(1, n + 1).map((d) => (row ? row[Math.floor(n / d)] : ''))], top: range(1, n + 1).map(String), left: ['sign', 'count'], tone })
        const columns = (f) => range(0, n).filter((i) => f(sign[i + 1])).flatMap((i) => [[0, i], [1, i]])
        yield { at: 'signs', say: n < 4 ? 'So few parts give no copies. Still each factor gets its sign: 1 counts, and −1 takes away.' : '1/2 comes again as 2/4, with the factor 2. Each factor gets a sign: 1 counts, −1 takes away copies, and 0 does nothing.', vars: { n, k }, rope: ruler(n, {}), copies: table() }
        let low = 0, high = n, before = 0
        while (high - low > 1) {
          const mid = Math.floor((low + high) / 2), row = [0], upTo = ([p, q]) => p * n <= mid * q
          for (let q = 1; q <= n; q++) row.push(row[q - 1] + Math.floor((mid * q) / n))
          yield { at: ['guess', 'row'], say: `Guess ${mid}/${n}. Up to there lie ${row[n]} fractions, with all copies. The lower numbers up to ${Math.floor(n / 2)} have ${row[Math.floor(n / 2)]}, so that many are copies by 2.`, vars: { low, high, mid }, rope: ruler(n, { now: (m) => clean(m) && upTo(m), gone: (m) => !clean(m) && !upTo(m), pair: (m) => !clean(m) && upTo(m) }), copies: table(row, { now: [[1, 0]], pair: n > 1 ? [[1, 1]] : [] }) }
          const here = range(1, n + 1).reduce((sum, d) => sum + sign[d] * row[Math.floor(n / d)], 0), further = here < k
          const parts = range(1, n + 1).filter((d) => sign[d] && row[Math.floor(n / d)]).map((d) => `${d === 1 ? '' : sign[d] < 0 ? ' − ' : ' + '}${row[Math.floor(n / d)]}`).join('')
          if (further) [low, before] = [mid, here]
          else high = mid
          yield { at: ['count', further ? 'further' : 'nearer'], say: `${parts === `${here}` ? '' : `${parts} = `}${here} ${here === 1 ? 'knot' : 'knots'}. ${further ? `Knot ${k} is not among them, so it lies further right.` : `Knot ${k} is among them, so it is not further right than this.`}`, vars: { low, high, before, here }, rope: ruler(n, { [further ? 'bad' : 'kept']: (m) => clean(m) && upTo(m) }), copies: table(row, { kept: columns((s) => s > 0), pair: columns((s) => s < 0), gone: columns((s) => s === 0) }) }
        }
        const inside = ([p, q]) => gcd(p, q) === 1 && p * n > low * q && p * n <= high * q
        const near = range(2, n + 1).flatMap((q) => range(1, q).map((p) => [p, q])).filter(inside).sort(([p, q], [r, s]) => p * s - r * q)
        yield { at: 'piece', say: `The knot is behind ${low}/${n}, and not behind ${high}/${n}. Each row has at most one fraction there: ${near.map((m) => m.join('/')).join(', ')}${high === n ? ', and the right end, which is no knot' : ''}.`, vars: { low, high, before }, rope: ruler(n, { now: inside }), copies: table() }
        const hit = near[k - before - 1]
        yield { at: ['sort', 'end'], say: `${before === 0 ? 'No knot lies' : before === 1 ? 'One knot lies' : `${before} knots lie`} before this piece. So number ${k} is number ${k - before} in it: return ${hit[0]} and ${hit[1]}.`, vars: { k, before }, rope: ruler(n, { kept: (m) => clean(m) && m[0] * n <= low * m[1], pair: inside, good: same(hit) }), copies: table() }
        return hit
      },
      code: {
        python: `
from math import gcd

def kth_knot(n, k):
    sign = [0] * (n + 1)                 #@ signs
    sign[1] = 1                          #@ signs
    for d in range(1, n + 1):
        if sign[d] != 0:
            for m in range(2 * d, n + 1, d):
                sign[m] -= sign[d]       #@ signs

    def knots_up_to(j):
        row, total = [0] * (n + 1), 0    #@ row
        for q in range(1, n + 1):
            total += j * q // n          #@ row
            row[q] = total               #@ row
        return sum(sign[d] * row[n // d] for d in range(1, n + 1))   #@ count

    low, high, before = 0, n, 0
    while high - low > 1:
        mid = (low + high) // 2          #@ guess
        here = knots_up_to(mid)
        if here < k:
            low, before = mid, here      #@ further
        else:
            high = mid                   #@ nearer
    near = []                            #@ piece
    for q in range(1, n + 1):
        p = high * q // n                #@ piece
        if p * n > low * q and gcd(p, q) == 1:
            near.append((p / q, p, q))   #@ piece
    near.sort()                          #@ sort
    _, p, q = near[k - before - 1]       #@ end
    return [p, q]                        #@ end
`,
        js: `
function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function knotsUpTo(j, n, sign) {
  const row = new Array(n + 1).fill(0);  //@ row
  for (let q = 1; q <= n; q++) {
    row[q] = row[q - 1] + Math.floor(j * q / n);   //@ row
  }
  let knots = 0;                         //@ count
  for (let d = 1; d <= n; d++) knots += sign[d] * row[Math.floor(n / d)];   //@ count
  return knots;                          //@ count
}

function kthKnot(n, k) {
  const sign = new Array(n + 1).fill(0); //@ signs
  sign[1] = 1;                           //@ signs
  for (let d = 1; d <= n; d++) {
    if (sign[d] === 0) continue;
    for (let m = 2 * d; m <= n; m += d) sign[m] -= sign[d];   //@ signs
  }
  let low = 0, high = n, before = 0;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);   //@ guess
    const here = knotsUpTo(mid, n, sign);
    if (here < k) {
      low = mid;                         //@ further
      before = here;                     //@ further
    } else {
      high = mid;                        //@ nearer
    }
  }
  const near = [];                       //@ piece
  for (let q = 1; q <= n; q++) {
    const p = Math.floor(high * q / n);  //@ piece
    if (p * n > low * q && gcd(p, q) === 1) near.push([p, q]);   //@ piece
  }
  near.sort((x, y) => x[0] * y[1] - y[0] * x[1]);   //@ sort
  return near[k - before - 1];           //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long knotsUpTo(long j, int n, int[] sign) {
    long[] row = new long[n + 1];        //@ row
    for (int q = 1; q <= n; q++) {
      row[q] = row[q - 1] + j * q / n;   //@ row
    }
    long knots = 0;                      //@ count
    for (int d = 1; d <= n; d++) knots += sign[d] * row[n / d];   //@ count
    return knots;                        //@ count
  }

  static int[] kthKnot(int n, long k) {
    int[] sign = new int[n + 1];         //@ signs
    sign[1] = 1;                         //@ signs
    for (int d = 1; d <= n; d++) {
      if (sign[d] == 0) continue;
      for (int m = 2 * d; m <= n; m += d) sign[m] -= sign[d];   //@ signs
    }
    long low = 0, high = n, before = 0;
    while (high - low > 1) {
      long mid = (low + high) / 2;       //@ guess
      long here = knotsUpTo(mid, n, sign);
      if (here < k) {
        low = mid;                       //@ further
        before = here;                   //@ further
      } else {
        high = mid;                      //@ nearer
      }
    }
    List<int[]> near = new ArrayList<>();   //@ piece
    for (int q = 1; q <= n; q++) {
      long p = high * q / n;             //@ piece
      if (p * n > low * q && gcd(p, q) == 1) near.add(new int[] {(int) p, q});   //@ piece
    }
    near.sort((x, y) -> Long.compare((long) x[0] * y[1], (long) y[0] * x[1]));   //@ sort
    return near.get((int) (k - before - 1));   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long knotsUpTo(long long j, int n, const vector<int>& sign) {
  vector<long long> row(n + 1, 0);       //@ row
  for (int q = 1; q <= n; q++) {
    row[q] = row[q - 1] + j * q / n;     //@ row
  }
  long long knots = 0;                   //@ count
  for (int d = 1; d <= n; d++) knots += sign[d] * row[n / d];   //@ count
  return knots;                          //@ count
}

vector<int> kthKnot(int n, long long k) {
  vector<int> sign(n + 1, 0);            //@ signs
  sign[1] = 1;                           //@ signs
  for (int d = 1; d <= n; d++) {
    if (sign[d] == 0) continue;
    for (int m = 2 * d; m <= n; m += d) sign[m] -= sign[d];   //@ signs
  }
  long long low = 0, high = n, before = 0;
  while (high - low > 1) {
    long long mid = (low + high) / 2;    //@ guess
    long long here = knotsUpTo(mid, n, sign);
    if (here < k) {
      low = mid;                         //@ further
      before = here;                     //@ further
    } else {
      high = mid;                        //@ nearer
    }
  }
  vector<vector<int>> near;              //@ piece
  for (int q = 1; q <= n; q++) {
    long long p = high * q / n;          //@ piece
    if (p * n > low * q && gcd(p, (long long) q) == 1) near.push_back({(int) p, q});   //@ piece
  }
  sort(near.begin(), near.end(), [](const vector<int>& x, const vector<int>& y) {   //@ sort
    return (long long) x[0] * y[1] < (long long) y[0] * x[1];   //@ sort
  });                                    //@ sort
  return near[k - before - 1];           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts copies like 2/4', js: quick({ sign: 'sign[m] = 0', common: '' }) },
    { name: 'Looks at the left border of the piece again', js: quick({ inside: 'p > 0 && p * n >= low * q' }) },
    { name: 'Takes copies by 6 away twice', js: quick({ sign: 'if (d === 1 && [2, 3, 5, 7].every((p) => m === p || m % p) && !sign[m]) sign[m] = -1' }) },
    { name: 'Answers with an n-th part', js: quick({ end: 'const g = common(high, n);\n  return [high / g, n / g];' }) },
    { name: 'Compares short decimals', js: quick({ value: 'Math.round(p / q * 1e6) / 1e6' }) },
  ],
  mistakes: [
    { title: 'Counting the same place twice', text: '2/4 and 1/2 are one knot. Who adds up the fractions for each lower number counts the copies too and arrives at the k-th one much too early.', wrong: 'Counts copies like 2/4', shows: { n: 4, k: 4 } },
    { title: 'Starting with the left end', text: 'Lists of such fractions often begin with 0/1. Here the ends have no knots, so the first one is at `1/n`.' },
    { title: 'Counting a border twice', text: 'The count up to `low/n` includes a knot that is exactly there. If the last piece begins with it once more, everything is one place off. So the piece is open on the left and closed on the right.', wrong: 'Looks at the left border of the piece again', shows: { n: 6, k: 9 } },
    { title: 'Taking away too much', text: '6/12 is a copy of 1/2 by 6. It is among the copies by 2 and among those by 3, so it was taken away twice and has to be added once. That is why 6 has the sign 1, and not 0 or −1.' },
    { title: 'Stopping at the last piece', text: 'The search ends between two neighbouring n-th parts. The border is a knot only by chance. For a large `n`, tens of thousands of others with other lower numbers lie between them.', wrong: 'Answers with an n-th part', shows: { n: 5, k: 5 } },
    { title: 'Rounded values', text: 'Two knots can be closer than 1 / (200,000 · 199,999), which is 0.000000000025. With six digits behind the point both look the same. Full doubles are good enough here, and products of whole numbers always are.' },
  ],
  questions: [
    { q: 'How many knots are there for a given n?', a: 'For each lower number q as many as there are numbers below q without a common divisor with it. The sum grows like 0.304 · n². For 200,000 parts that gives 12.16 billion, and the exact number is 12,158,598,917.' },
    { q: 'Could I halve further instead of collecting a piece?', a: 'Yes, but then the guess is a decimal and one has to decide at the end which fraction is meant. Going down the tree of fractions, where each new one is made of the two around it, does that exactly. The short piece needs less care.' },
    { q: 'Is there a faster way to count?', a: 'Yes. Only about 2 · √n different values of n / d exist, and the sum of ⌊x · q⌋ up to a limit can be found without a loop, by turning the staircase under the line around. Together that counts the knots in far fewer than n steps.' },
    { q: 'Why are the signs called after Möbius?', a: 'He described them in 1832: 0 if a square divides the number, otherwise 1 or −1 by whether it has an even or an odd number of primes. They undo sums over divisors, wherever those turn up.' },
  ],
  related: ['k-th-smallest-fraction-from-a-list', 'sum-of-common-divisors-with-n', 'count-numbers-without-common-factor'],
}
