const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
// The primes of a number with their full powers: 12 is [[2, 4], [3, 3]]
const powersOf = (number) => {
  const out = []
  for (let p = 2, m = number; m > 1; p++) {
    if (p * p > m) p = m
    let q = 1
    while (m % p === 0) { m /= p; q *= p }
    if (q > 1) out.push([p, q])
  }
  return out
}
const firstClash = (rows, left) => rows.findIndex((row, i) => rows.slice(0, i).some((other, j) => { const both = common(row, other); return left[i] % both !== left[j] % both }))
const notes = (rows, left, tone = {}) => ({ rows: [rows, left], left: ['rows of', 'left over'], top: rows.map((_, i) => i + 1), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[0, i], [1, i]])])) })

// A heap with 45 digits, too large for 128 bits as well, and what it leaves in rows of a length
const hugeHeap = (r) => [1, 2].reduce((heap) => heap * 10n ** 15n + BigInt(r.int(0, 1e15 - 1)), BigInt(r.int(1e14, 1e15 - 1)))
const over = (heap, row) => Number(heap % BigInt(row))
// Notes that are all true for one heap
const trueNotes = (r, n, most, heap) => { const rows = Array.from({ length: n }, () => r.int(1, most)); return { rows, left: rows.map((row) => over(heap, row)) } }

// The quick way in JavaScript, with the places open where people go wrong
const quick = ({ whole = 'row % p === 0', start = '', both = 'Math.min(q, power[p])', here = 'over % both', there = 'rest[p] % both', when = 'q > power[p]' } = {}) => `
function firstFalseNote(rows, left) {
  const top = rows.reduce((a, b) => Math.max(a, b), 1);
  const prime = Array.from({ length: top + 1 }, (_, i) => i);
  for (let p = 2; p * p <= top; p++) {
    if (prime[p] === p) for (let k = p * p; k <= top; k += p) prime[k] = p;
  }
  const power = new Array(top + 1).fill(1), rest = new Array(top + 1).fill(0);
  for (let i = 0; i < rows.length; i++) {
    let row = rows[i];
    const over = left[i];
    while (row > 1) {
      const p = prime[row];
      let q = 1;
      while (${whole}) { row /= p; q *= p; }
      ${start}
      const both = ${both};
      if (${here} !== ${there}) return i + 1;
      if (${when}) { power[p] = q; rest[p] = over % q; }
    }
  }
  return 0;
}
`

export default {
  rank: 26018,
  title: 'Remainders with divisors that share factors',
  known: ['Chinese remainder theorem', 'congruences with moduli that are not coprime'],
  also: ['generalized chinese remainder', 'consistent system of congruences', 'pairwise compatible remainders', 'crt non coprime moduli'],
  level: 'very hard',
  parts: { 'number-theory': 'gcd-and-inverse' },
  tags: ['remainders', 'maths', 'primes'],
  topics: [],
  about: 'Children lay the same heap of chestnuts in rows and note what is left over. Which of 100,000 notes is the first that cannot be true?',

  task: [
    'Nobody knows how many chestnuts are in the cellar. One child after the other lays all of them out in rows of equal length and writes a note: `rows[i]` is the length of its rows, and `left[i]` is how many were left over in the end, always fewer than a full row.',
    'The notes are read in this order. Return the number of the first one that cannot be true together with **all** the notes before it, counted from 1. If all of them can be true for one and the same heap, return 0.',
    'The heap may have any size. It may also be far too large for a number in a computer.',
  ],
  call: {
    name: 'firstFalseNote',
    takes: {
      rows: { type: 'int[]', label: 'Length of the rows', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      left: { type: 'int[]', label: 'Left over', min: 0, max: 999999, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ rows, left }) {
      if (rows.length !== left.length) return 'Each note needs a length of the rows and a number of chestnuts left over.'
      const i = rows.findIndex((row, k) => left[k] >= row)
      return i >= 0 ? `With rows of ${rows[i]} at most ${rows[i] - 1} can be left over, not ${left[i]}.` : undefined
    },
  },
  examples: [
    { in: { rows: [6, 10, 15, 4], left: [5, 7, 2, 2] }, out: 4, why: '17 chestnuts would fit the first three notes. But rows of 6 with 5 left means an odd number, and rows of 4 with 2 left an even one.' },
    { in: { rows: [12, 18, 8], left: [7, 13, 7] }, out: 0, why: '31 chestnuts fit all three notes: 2 · 12 + 7, 18 + 13 and 3 · 8 + 7.' },
    { in: { rows: [2, 4, 8], left: [1, 3, 5] }, out: 3, why: 'If rows of 4 leave 3, rows of 8 leave 3 or 7. That 5 is odd as well does not help.' },
    { in: { rows: [1, 7, 7], left: [0, 3, 4] }, out: 3, why: 'Rows of 1 never leave anything, so the first note says nothing. Equal rows cannot leave 3 once and 4 the next time.' },
  ],
  limits: [
    { is: '1 to 100,000 notes', so: 'Comparing every two of them would be 5 billion pairs, each with a common divisor to be found.' },
    { is: 'Rows of 1 to 1,000,000 chestnuts', so: 'Such a number has at most 7 different primes, and a list with a place for each number up to a million is no problem.' },
    { is: 'A heap of any size', so: 'The smallest heap that fits all the notes can have more than 400,000 digits. Find the contradiction without it, and every number stays small.' },
  ],
  hints: [
    'One child lays rows of 6, another rows of 10. Both of them also know whether the heap is odd or even. When do two notes contradict each other, and when can they never?',
    'A note about rows of 12 says just as much as two notes, one about rows of 4 and one about rows of 3. Which notes do you get if you split every length as far as it goes?',
    'Who knows what rows of 8 leave also knows it for rows of 4 and of 2. So what is the only thing to remember for each prime?',
  ],
  asks: {
    views: { notes: { type: 'grid', label: 'the notes' }, heaps: { type: 'row', index: false, label: 'heaps that fit, the smallest ones' } },
    *steps({ rows, left }) {
      const draw = (say, tone, cells, heapTone = {}, vars = {}) => ({ say, vars, notes: notes(rows, left, tone), heaps: { cells, tone: heapTone } })
      yield draw('Four notes about the same heap. With rows of 6 there were 5 chestnuts left. Many heaps fit.', { now: [0] }, [5, 11, 17, 23, 29, 35, 41, 47])
      yield draw('Of these, rows of 10 leave 7 only at 17, 47, 77 and so on. The two notes can both be true.', { good: [0], now: [1] }, [17, 47, 77, 107])
      yield draw('Rows of 15 leave 2 there as well. So the third note adds nothing new, but it fits.', { good: [0, 1], now: [2] }, [17, 47, 77, 107], { good: [0, 1, 2, 3] })
      yield draw('Rows of 4 with 2 left would be an even number. All these heaps are odd.', { good: [0, 1, 2], bad: [3] }, [17, 47, 77, 107], { bad: [0, 1, 2, 3] })
      yield draw('So the fourth note is the first that cannot be true. Return 4.', { good: [0, 1, 2], bad: [3] }, [17, 47, 77, 107], {}, { answer: 4 })
    },
  },
  hidden: [
    { name: 'One note, rows of one', in: { rows: [1], left: [0] }, breaks: 'Comparing with a note that does not exist, or looking for a prime in the 1 for ever.' },
    { name: 'The longest rows are a square', in: { rows: [25, 15], left: [7, 3] }, breaks: 'Ending the sieve one step too early. Then 25 counts as a prime, and the 5 in both lengths is not seen.', catches: ['Only compares equal rows'] },
    { name: 'The other one is far before', in: { rows: [14, 9, 25, 11, 21], left: [3, 1, 0, 5, 4] }, breaks: 'Comparing only with the note right before. Here the first and the last one clash, in rows of 7.', catches: ['Only looks at the note before', 'Only compares equal rows'] },
    { name: 'A low power after a high one', in: { rows: [16, 6, 8], left: [13, 1, 1] }, breaks: 'Forgetting the 16 when the single 2 of the 6 comes.', catches: ['Keeps the last power', 'Primes without their powers'] },
    { name: 'Six in between', in: { rows: [27, 6, 54], left: [20, 2, 2] }, breaks: 'Keeping the single 3 of the 6 in place of the 27. By 3 the last note looks true.', catches: ['Keeps the last power', 'Only looks at the note before'] },
    { name: 'Powers that grow', in: { rows: [2, 32, 96, 64], left: [1, 21, 53, 5] }, breaks: 'Staying with the first power seen of a prime. Rows of 2 know much less than rows of 32.', catches: ['Keeps the first power', 'Primes without their powers'] },
    { name: 'Different powers that agree', in: { rows: [9, 27, 3], left: [7, 25, 1] }, breaks: 'Comparing 7 with 25. Rows of 9 know 25 only as 7.', catches: ['Compares different powers as they are'] },
    { name: 'Nothing left over', in: { rows: [12, 30, 45], left: [0, 0, 5] }, breaks: 'Reading a stored 0 as “nothing known yet”. That nothing is left is news as well.', catches: ['Takes a rest of 0 for nothing known'] },
    { name: 'Full rows, and then four more', in: { rows: [16, 24, 5, 40], left: [0, 0, 1, 36] }, breaks: 'The same with a power of a prime. Rows of 8 left nothing twice, and now they leave 4.', catches: ['Takes a rest of 0 for nothing known', 'Primes without their powers'] },
    { name: 'Two false notes', in: { rows: [10, 15, 6, 35], left: [3, 3, 2, 1] }, breaks: 'Returning the last note that does not fit. The third one is false already.' },
    { name: 'Fifteen primes and a product', in: { rows: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 94], left: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 15] }, breaks: 'Melting the notes into one large number. After 15 notes their common multiple has 18 digits, and JavaScript is no longer exact.', catches: ['Melts all notes into plain numbers'] },
    { name: 'One short of a full row', in: { rows: [1000000, 999999, 999998, 999997, 600000], left: [999999, 999998, 999997, 999996, 599999] }, breaks: 'Melting the longest rows into one number. Four of them are enough for a common multiple above 2^53.', catches: ['Melts all notes into plain numbers', 'Compares different powers as they are'] },
    { name: 'Largest size, all notes are true', size: 100000, make: (r, n) => trueNotes(r, n, 1000000, hugeHeap(r)), want: () => 0, breaks: 'Comparing every two notes: nothing contradicts here, so all 5 billion pairs are looked at. Or working out the heap in plain numbers, because it has 45 digits.', catches: ['every-two-notes', 'Compares different powers as they are', 'Melts all notes into plain numbers'] },
    { name: 'Largest size, only the last is false', size: 100000, make: (r, n) => { const heap = hugeHeap(r), { rows, left } = trueNotes(r, n, 999982, heap); const mid = n >> 1; rows[mid] = rows[n - 1] = 999983; left[mid] = over(heap, 999983); left[n - 1] = (left[mid] + 1) % 999983; return { rows, left } }, want: ({ rows }) => rows.length, breaks: 'Comparing every two notes, or only the last ones. Only the note in the middle has rows of 999,983 as well.', catches: ['every-two-notes', 'Only looks at the note before', 'Melts all notes into plain numbers'] },
    { name: 'Largest size, powers of two', size: 100000, make: (r, n) => { const heap = r.int(1, 1e15), rows = Array.from({ length: n }, () => 2 ** r.int(0, 18) * r.pick([1, 3])); rows[n >> 1] = 524288; rows[n - 1] = 262144; const left = rows.map((row) => heap % row); left[n - 1] = (left[n - 1] + 131072) % 262144; return { rows, left } }, want: ({ rows }) => rows.length, breaks: 'Comparing every two notes, or remembering a lower power than 2 to the power of 19. Up to 17 twos the last note looks true.', catches: ['every-two-notes', 'Primes without their powers', 'Keeps the first power'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    const sizes = r.pick([[2, 3, 4, 6, 8, 9, 12, 16, 18], range(1, 41), [5, 10, 20, 25, 50, 75, 100]])
    const rows = Array.from({ length: n }, () => r.pick(sizes)), heap = r.int(0, 5000), left = rows.map((row) => heap % row)
    if (r.chance(0.7)) { const i = r.int(0, n - 1); left[i] = r.int(0, rows[i] - 1) }
    return { rows, left }
  },

  approaches: [
    {
      id: 'every-two-notes',
      name: 'Compare each note with all before it',
      time: 'O(n² log m)', space: 'O(1)',
      growth: false,
      cost: 'With 100,000 true notes that is 5 billion pairs, and finding a common divisor takes some ten divisions each time. Here m is the longest row.',
      idea: [
        'Rows of 6 and rows of 10 share the divisor 2. Both notes say whether the heap is odd or even, and about that they have to agree.',
        'So take the largest common divisor of the two lengths and divide both leftovers by it. If different numbers are left, the notes contradict each other. Do this with every earlier note.',
      ],
      right: [
        'Two notes that leave the same by the common divisor do fit together. Start with a heap that is right for the first one and add whole rows of it. What is left over in the rows of the second then changes in steps of the common divisor, and reaches every number that leaves the same by it.',
        'And if every two notes fit, all of them fit together. That is not clear at once, for other kinds of conditions it is wrong. Here it follows from the primes, and the second approach shows why.',
      ],
      use: 'For a few thousand notes, or when they have to be compared in any order.',
      views: { notes: { type: 'grid', label: 'the notes' }, pairs: { type: 'grid', label: 'this note and the earlier ones' } },
      *steps({ rows, left }) {
        const clash = firstClash(rows, left), last = clash < 0 ? rows.length - 1 : clash
        const pairs = (i, upTo) => ({ rows: range(0, rows.length - 1).map((j) => { if (j > upTo) return ['', '', '']; const both = common(rows[i], rows[j]); return [both, left[j] % both, left[i] % both] }), top: ['share', 'that', 'this'], left: range(0, rows.length - 1).map((j) => `note ${j + 1}`) })
        const blank = rows.length > 1 ? pairs(0, -1) : { rows: [['', '', '']], top: ['share', 'that', 'this'], left: ['none'] }
        yield { at: 'note', say: `Note 1 has nothing before it, so it can be true.`, notes: notes(rows, left, { now: [0] }), pairs: blank }
        for (let i = 1; i <= last; i++) {
          const j = i === clash ? range(0, i).find((k) => left[i] % common(rows[i], rows[k]) !== left[k] % common(rows[i], rows[k])) : i - 1
          const both = common(rows[i], rows[j]), grid = pairs(i, j)
          yield {
            at: i === clash ? ['pair', 'found'] : 'pair',
            say: i === clash
              ? `Notes ${i + 1} and ${j + 1} share the divisor ${both}. By ${both} one leaves ${left[i] % both}, the other ${left[j] % both}. Both cannot be true. Return ${i + 1}.`
              : i === 1 ? `Rows of ${rows[1]} and of ${rows[0]} share the divisor ${both}. ${both === 1 ? 'Then the notes can never clash.' : `By ${both} both notes leave ${left[1] % both}, so they fit.`}`
                : `Note ${i + 1}, rows of ${rows[i]}: with each of the ${i} earlier ones it leaves the same by their common divisor.`,
            vars: { i, j, common: both },
            notes: notes(rows, left, { [i === clash ? 'bad' : 'now']: i === clash ? [j, i] : [i], good: range(0, i).filter((k) => i !== clash || k !== j) }),
            pairs: { ...grid, tone: { good: range(0, i === clash ? j : j + 1).flatMap((k) => [[k, 1], [k, 2]]), ...(i === clash && { bad: [[j, 1], [j, 2]] }) } },
          }
        }
        if (clash < 0) yield { at: 'end', say: 'No two notes contradict each other. Then there is a heap that fits all of them. Return 0.', notes: notes(rows, left, { good: range(0, rows.length) }), pairs: blank }
        return clash + 1
      },
      code: {
        python: `
from math import gcd

def first_false_note(rows, left):
    for i in range(len(rows)):                          #@ note
        for j in range(i):
            common = gcd(rows[i], rows[j])              #@ pair
            if left[i] % common != left[j] % common:    #@ pair
                return i + 1                            #@ found
    return 0                                            #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function firstFalseNote(rows, left) {
  for (let i = 0; i < rows.length; i++) {               //@ note
    for (let j = 0; j < i; j++) {
      const common = gcd(rows[i], rows[j]);             //@ pair
      if (left[i] % common !== left[j] % common) {      //@ pair
        return i + 1;                                   //@ found
      }
    }
  }
  return 0;                                             //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    while (b > 0) {
      int rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static int firstFalseNote(int[] rows, int[] left) {
    for (int i = 0; i < rows.length; i++) {             //@ note
      for (int j = 0; j < i; j++) {
        int common = gcd(rows[i], rows[j]);             //@ pair
        if (left[i] % common != left[j] % common) {     //@ pair
          return i + 1;                                 //@ found
        }
      }
    }
    return 0;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int gcd(int a, int b) {
  while (b > 0) {
    int rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

int firstFalseNote(const vector<int>& rows, const vector<int>& left) {
  for (int i = 0; i < (int)rows.size(); i++) {          //@ note
    for (int j = 0; j < i; j++) {
      int common = gcd(rows[i], rows[j]);               //@ pair
      if (left[i] % common != left[j] % common) {       //@ pair
        return i + 1;                                   //@ found
      }
    }
  }
  return 0;                                             //@ end
}
`,
      },
    },
    {
      id: 'highest-power-of-each-prime',
      name: 'Remember the highest power of each prime',
      time: 'O(n log m + m log log m)', space: 'O(m)',
      growth: false,
      cost: 'For rows of up to m = 1,000,000 the list of primes takes about 2.5 million steps. Then each note has at most 7 different primes, so all 100,000 need a few hundred thousand comparisons.',
      idea: [
        'Split each length into its primes. Rows of 12 with 7 left say: rows of 4 leave 3, and rows of 3 leave 1. Together these two say as much as the note itself.',
        'Different primes never contradict each other. For the same prime the **highest power** knows all lower ones: whoever knows what rows of 8 leave also knows it for rows of 4 and 2.',
        'So keep two numbers for each prime, the highest power seen so far and what it left. Compare a new note by the lower one of the two powers. If its power is higher, it takes the place.',
        'A sieve tells a prime divisor for each number in advance, so no length has to be tried with many divisors.',
      ],
      right: [
        'If a new note agrees with the highest power of a prime, it agrees with all earlier notes about this prime, because what they say follows from the highest one. And if it does not agree, it contradicts the note this power came from.',
        'If nothing contradicts, one power with one rest is left for each prime. These powers share no divisor, and for such rows there is always a heap: adding whole rows of the one changes what is left in the other until every number has come up. So all notes can be true together.',
      ],
      use: 'For many conditions, and whenever only the question “possible or not” matters. If you need the heap itself, melt the conditions one by one.',
      views: { notes: { type: 'grid', label: 'the notes' }, known: { type: 'grid', label: 'known for each prime' } },
      *steps({ rows, left }) {
        const power = {}, rest = {}, MOST = 8
        const known = (used = [], tone = {}) => {
          const all = Object.keys(power).map(Number).sort((a, b) => a - b), others = all.filter((p) => !used.includes(p))
          const shown = all.filter((p) => used.includes(p) || others.slice(-Math.max(0, MOST - used.length)).includes(p))
          if (!shown.length) return { rows: [['', '']], top: ['power', 'rest'], left: ['none'] }
          return { rows: shown.map((p) => [power[p], rest[p]]), top: ['power', 'rest'], left: shown, tone: Object.fromEntries(Object.entries(tone).map(([name, p]) => [name, [[shown.indexOf(p), 0], [shown.indexOf(p), 1]]])) }
        }
        const top = Math.max(...rows)
        yield { at: 'sieve', say: top > 1 ? `First a sieve: for each number up to ${top} it notes one prime that divides it.` : 'All rows have length 1. There is no prime to look at.', vars: { top }, notes: notes(rows, left), known: known() }
        for (let i = 0; i < rows.length; i++) {
          const parts = powersOf(rows[i]).sort((a, b) => b[0] - a[0]), before = range(0, i), used = parts.map(([p]) => p)
          if (!parts.length) { yield { at: 'note', say: `Note ${i + 1} has rows of 1. Nothing is ever left there, so it says nothing.`, vars: { i }, notes: notes(rows, left, { good: before, now: [i] }), known: known() }; continue }
          // The sieve gives the primes in this order: the largest whose square still divides into the number first
          let m = rows[i]
          while (m > 1) {
            let p = m
            for (let k = 2; k * k <= m; k++) if (m % k === 0 && powersOf(k).length === 1 && powersOf(k)[0][1] === k && powersOf(k)[0][0] === k) p = k
            const q = parts.find(([x]) => x === p)[1]
            m /= q
            const had = power[p], both = Math.min(q, had ?? 1), here = left[i] % both, there = (rest[p] ?? 0) % both, start = `Note ${i + 1}, rows of ${rows[i]}: by ${q} it leaves ${left[i] % q}.`
            if (here !== there) {
              yield { at: ['compare', 'found'], say: `${start} Known is ${rest[p]} by ${had}. By ${both} that is ${here} against ${there}, a contradiction. Return ${i + 1}.`, vars: { i, p, q, both }, notes: notes(rows, left, { good: before, bad: [i] }), known: known(used, { bad: p }) }
              return i + 1
            }
            const more = q > (had ?? 1)
            if (more) { power[p] = q; rest[p] = left[i] % q }
            yield {
              at: more ? ['compare', 'keep'] : 'compare',
              say: !had ? `${start} Nothing is known about ${p} yet, so keep it.`
                : more ? `${start} That fits what was known by ${had}, and it says more. Keep it.`
                  : `${start} Known is ${rest[p]} by ${had}${had === q ? '. The same' : `, and by ${q} that is ${there}. It fits`}.`,
              vars: { i, p, q, both }, notes: notes(rows, left, { good: before, now: [i] }), known: known(used, { [more ? 'now' : 'good']: p }),
            }
          }
        }
        yield { at: 'end', say: 'No note contradicts what was known before it. So one heap can fit all of them. Return 0.', notes: notes(rows, left, { good: range(0, rows.length) }), known: known() }
        return 0
      },
      code: {
        python: `
from math import isqrt

def first_false_note(rows, left):
    top = max(rows)                                     #@ sieve
    prime = list(range(top + 1))                        #@ sieve
    for p in range(2, isqrt(top) + 1):                  #@ sieve
        if prime[p] == p:
            prime[p * p::p] = [p] * len(range(p * p, top + 1, p))
    power = [1] * (top + 1)
    rest = [0] * (top + 1)
    for i in range(len(rows)):                          #@ note
        row = rows[i]                                   #@ note
        while row > 1:
            p, q = prime[row], 1
            while row % p == 0:
                row //= p
                q *= p
            both = min(q, power[p])                     #@ compare
            if left[i] % both != rest[p] % both:        #@ compare
                return i + 1                            #@ found
            if q > power[p]:
                power[p] = q                            #@ keep
                rest[p] = left[i] % q                   #@ keep
    return 0                                            #@ end
`,
        js: `
function firstFalseNote(rows, left) {
  const top = rows.reduce((a, b) => Math.max(a, b), 1);   //@ sieve
  const prime = new Int32Array(top + 1);                //@ sieve
  for (let k = 0; k <= top; k++) prime[k] = k;          //@ sieve
  for (let p = 2; p * p <= top; p++) {
    if (prime[p] === p) {
      for (let k = p * p; k <= top; k += p) prime[k] = p;
    }
  }
  const power = new Int32Array(top + 1).fill(1);
  const rest = new Int32Array(top + 1);
  for (let i = 0; i < rows.length; i++) {               //@ note
    let row = rows[i];                                  //@ note
    while (row > 1) {
      const p = prime[row];
      let q = 1;
      while (row % p === 0) {
        row /= p;
        q *= p;
      }
      const both = Math.min(q, power[p]);               //@ compare
      if (left[i] % both !== rest[p] % both) {          //@ compare
        return i + 1;                                   //@ found
      }
      if (q > power[p]) {
        power[p] = q;                                   //@ keep
        rest[p] = left[i] % q;                          //@ keep
      }
    }
  }
  return 0;                                             //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int firstFalseNote(int[] rows, int[] left) {
    int top = 1;                                        //@ sieve
    for (int row : rows) top = Math.max(top, row);      //@ sieve
    int[] prime = new int[top + 1];                     //@ sieve
    for (int k = 0; k <= top; k++) prime[k] = k;        //@ sieve
    for (int p = 2; p * p <= top; p++) {
      if (prime[p] == p) {
        for (int k = p * p; k <= top; k += p) prime[k] = p;
      }
    }
    int[] power = new int[top + 1], rest = new int[top + 1];
    Arrays.fill(power, 1);
    for (int i = 0; i < rows.length; i++) {             //@ note
      int row = rows[i];                                //@ note
      while (row > 1) {
        int p = prime[row], q = 1;
        while (row % p == 0) {
          row /= p;
          q *= p;
        }
        int both = Math.min(q, power[p]);               //@ compare
        if (left[i] % both != rest[p] % both) {         //@ compare
          return i + 1;                                 //@ found
        }
        if (q > power[p]) {
          power[p] = q;                                 //@ keep
          rest[p] = left[i] % q;                        //@ keep
        }
      }
    }
    return 0;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int firstFalseNote(const vector<int>& rows, const vector<int>& left) {
  int top = *max_element(rows.begin(), rows.end());     //@ sieve
  vector<int> prime(top + 1);                           //@ sieve
  for (int k = 0; k <= top; k++) prime[k] = k;          //@ sieve
  for (int p = 2; p * p <= top; p++) {
    if (prime[p] == p) {
      for (int k = p * p; k <= top; k += p) prime[k] = p;
    }
  }
  vector<int> power(top + 1, 1), rest(top + 1, 0);
  for (int i = 0; i < (int)rows.size(); i++) {          //@ note
    int row = rows[i];                                  //@ note
    while (row > 1) {
      int p = prime[row], q = 1;
      while (row % p == 0) {
        row /= p;
        q *= p;
      }
      int both = min(q, power[p]);                      //@ compare
      if (left[i] % both != rest[p] % both) {           //@ compare
        return i + 1;                                   //@ found
      }
      if (q > power[p]) {
        power[p] = q;                                   //@ keep
        rest[p] = left[i] % q;                          //@ keep
      }
    }
  }
  return 0;                                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only looks at the note before',
      js: `
function gcd(a, b) { return b > 0 ? gcd(b, a % b) : a; }
function firstFalseNote(rows, left) {
  for (let i = 1; i < rows.length; i++) {
    const common = gcd(rows[i], rows[i - 1]);
    if (left[i] % common !== left[i - 1] % common) return i + 1;
  }
  return 0;
}
`,
    },
    {
      name: 'Only compares equal rows',
      js: `
function firstFalseNote(rows, left) {
  const seen = new Map();
  for (let i = 0; i < rows.length; i++) {
    if (seen.has(rows[i]) && seen.get(rows[i]) !== left[i]) return i + 1;
    seen.set(rows[i], left[i]);
  }
  return 0;
}
`,
    },
    { name: 'Primes without their powers', js: quick({ both: 'Math.min(p, power[p])' }) },
    { name: 'Keeps the first power', js: quick({ when: 'power[p] === 1' }) },
    { name: 'Keeps the last power', js: quick({ when: 'true' }) },
    { name: 'Compares different powers as they are', js: quick({ here: 'power[p] > 1 && over % q', there: '(power[p] > 1 && rest[p])' }) },
    { name: 'Takes a rest of 0 for nothing known', js: quick({ here: 'rest[p] > 0 && over % both', there: '(rest[p] > 0 && rest[p] % both)' }) },
    {
      name: 'Melts all notes into plain numbers',
      js: `
function inverse(a, m) {
  let [r, s, x, y] = [a % m, m, 1, 0];
  while (s > 0) {
    const q = Math.floor(r / s);
    [r, s, x, y] = [s, r - q * s, y, x - q * y];
  }
  return ((x % m) + m) % m;
}
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}
function firstFalseNote(rows, left) {
  let heap = 0, step = 1;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], common = gcd(row, step % row), miss = left[i] - heap % row;
    if (miss % common !== 0) return i + 1;
    const part = row / common;
    const times = ((miss / common % part + part) % part) * inverse(step / common % part, part) % part;
    heap += step * times;
    step *= part;
  }
  return 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the last note only', text: 'If the second note fits the first and the third fits the second, the third can still contradict the first. They may share a divisor that the second does not have.', wrong: 'Only looks at the note before', shows: { rows: [4, 9, 6], left: [1, 2, 2] } },
    { title: 'A prime without its power', text: 'Rows of 9 say more than rows of 3. Whoever compares only by the prime itself finds that 4 and 10 both leave 1, and misses that they are different by 9.', wrong: 'Primes without their powers', shows: { rows: [9, 27], left: [4, 10] } },
    { title: 'A lower power takes the place', text: 'After rows of 25 come rows of 10, with a single 5. If that one is kept instead, the 25 is forgotten, and a later clash with it is not noticed.', wrong: 'Keeps the last power', shows: { rows: [25, 10, 50], left: [13, 3, 33] } },
    { title: 'Comparing rests of different powers', text: 'Rows of 4 with 1 left and rows of 8 with 5 left are both right for 13 chestnuts. Cut the larger rest down to the lower power before you compare.', wrong: 'Compares different powers as they are', shows: { rows: [20, 8], left: [17, 5] } },
    { title: 'Zero as a sign for “nothing yet”', text: 'If nothing is left over, that is a fact like any other. Start with the power 1 instead: by 1 every heap leaves 0, so the first comparison always fits.', wrong: 'Takes a rest of 0 for nothing known', shows: { rows: [6, 4], left: [0, 3] } },
    { title: 'Working out the heap', text: 'Melting two notes into one is right, but the new rows are as long as the common multiple. After three notes that can be 18 digits, and after all of them hundreds of thousands. Nobody asks for the heap here.' },
  ],
  questions: [
    { q: 'How would I find the smallest heap itself?', a: 'Melt the notes one by one. From a heap that fits and the common multiple of the rows so far, the next note tells how many of these multiples to add. That needs a number that undoes a multiplication, and long numbers as soon as the common multiple gets too large.' },
    { q: 'Would that be quick enough with long numbers?', a: 'Hardly. The common multiple of 100,000 lengths up to a million can have over a million bits, and every note needs divisions of the whole number. That is billions of steps with small pieces.' },
    { q: 'Why is it enough that every two notes fit?', a: 'For each prime the highest power decides, and it comes from a single note. If that one fits each other note, all agree about this prime. And different primes have nothing to do with each other. For conditions like “the heap has between 5 and 9 chestnuts” that would work as well, but for “one of these three numbers” it is wrong.' },
    { q: 'What if the rows are up to a trillion long?', a: 'Then there is no list up to the longest row. Split each length with a quick way to find factors, and keep the powers in a map. The comparison stays the same.' },
    { q: 'Why does the order of the notes matter for the answer, but not for 0?', a: 'Whether all of them fit does not depend on the order. But if two contradict each other, the one that comes later is called false, though the earlier one may be the mistake.' },
  ],
  related: ['number-from-its-remainders', 'common-divisor-as-a-sum', 'smallest-prime-factor-of-every-number', 'inverse-for-dividing-with-remainders'],
}
