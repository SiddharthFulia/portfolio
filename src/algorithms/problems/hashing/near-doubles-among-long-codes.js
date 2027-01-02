const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const HEX = '0123456789abcdef'
const A = '3f2091ac07bed45a', B = '95d37e08c16fb024', C = '6c4ae5719d80f3b6'
// The code with some of its 64 bits turned. Bit 0 is the first one on the left
const turned = (code, ...bits) => { const d = [...code]; for (const b of bits) d[b >> 2] = HEX[parseInt(d[b >> 2], 16) ^ (8 >> (b & 3))]; return d.join('') }
const countsOf = (list) => { const count = new Map(); for (const x of list) count.set(x, (count.get(x) ?? 0) + 1); return count }
const bitsOf = (x) => { let sum = 0; for (let y = x; y; y &= y - 1) sum++; return sum }
const cut = (code) => [0, 4, 8, 12].map((at) => parseInt(code.slice(at, at + 4), 16))
const wrongIn = (a, b) => { const x = cut(a), y = cut(b); return x.map((piece, q) => bitsOf(piece ^ y[q])) }
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const apart = (a, b) => sumOf(wrongIn(a, b))
const rolled = (r) => r.word(16, HEX)
const someBits = (r, count) => r.shuffle(range(0, 64)).slice(0, count)
// Codes that only depend on n, for measuring
const fixed = (n) => { let x = 20011; const next = () => { x = (x * 48271) % 2147483647; return ((x >> 7) & 65535).toString(16).padStart(4, '0') }; return range(0, n).map(() => next() + next() + next() + next()) }
// Groups of near doubles between rolled codes, all mixed up. `sizes` says how many photos each motif has,
// `most` how many bits are turned at most from the first photo of a motif to another one
function album(r, n, sizes, most) {
  const cards = sizes.flatMap((size, g) => range(0, size).map((m) => [g, m])), first = sizes.map(() => rolled(r))
  while (cards.length < n) cards.push([-1, 0])
  return { codes: r.shuffle(cards).map(([g, m]) => (g < 0 ? rolled(r) : m ? turned(first[g], ...someBits(r, r.int(0, most))) : first[g])) }
}
// The same answer on another way, for the large tests: other pieces, made of every fourth bit, and sorted instead of looked up
function bySorting({ codes }) {
  const pieces = codes.map((code) => { const out = [0, 0, 0, 0]; for (let d = 0; d < 16; d++) { const x = parseInt(code[d], 16); for (let p = 0; p < 4; p++) out[p] |= ((x >> p) & 1) << d } return out }), pairs = []
  for (let p = 0; p < 4; p++) {
    const line = range(0, codes.length).sort((i, j) => pieces[i][p] - pieces[j][p] || i - j)
    for (let s = 0; s < line.length; s++) {
      for (let t = s + 1; t < line.length && pieces[line[t]][p] === pieces[line[s]][p]; t++) {
        const x = pieces[line[s]], y = pieces[line[t]]
        let wrong = 0, whole = -1
        for (let q = 3; q >= 0; q--) { const d = x[q] ^ y[q]; if (d) wrong += bitsOf(d); else whole = q }
        if (wrong <= 3 && whole === p) pairs.push([line[s], line[t]])
      }
    }
  }
  return pairs
}
// How many photos the largest motif has, or 0 when no beginning is common
function largestMotif(codes) {
  const count = countsOf(codes.map((code) => code.slice(0, 4))), [key, often] = [...count].reduce((a, b) => (b[1] > a[1] ? b : a))
  if (often < 100) return 0
  const same = codes.filter((code) => code.startsWith(key)), near = codes.filter((code) => apart(code, same[0]) <= 6)
  return Math.max(...same.map((code) => near.filter((other) => apart(code, other) <= 3).length))
}
const shown = (codes) => codes.map((code) => [0, 4, 8, 12].map((at) => code.slice(at, at + 4)))
const grid = (codes, tone = {}) => ({ rows: shown(codes), top: range(0, 4), left: range(0, codes.length), tone })
const both = (i, j, list) => list.flatMap((q) => [[i, q], [j, q]])
const bitWord = (count) => (count === 1 ? '1 bit differs' : `${count} bits differ`)
const pairWord = (count) => (count === 1 ? '1 pair' : `${count} pairs`)
const LONG = 100000

export default {
  rank: 2025,
  title: 'Near doubles among long codes',
  also: ['pairs of 64-bit codes with hamming distance at most 3', 'near duplicate photos by fingerprint', 'pigeonhole on bits'],
  level: 'hard',
  sections: ['bits', 'offline-methods'],
  parts: { hashing: 'duplicates-and-sets', bits: 'counting-bits' },
  tags: ['hash map', 'bit tricks', 'counting'],
  topics: ['hash-tables', 'searching'],
  about: 'Photos that look alike get codes that differ in a few bits. Find all such pairs among 100,000 codes of 64 bits.',

  task: [
    'A program works out a code of 64 bits for each photo. Photos that look alike get nearly the same code. A code is written with 16 digits from 0 to f, and each digit stands for four bits: 7 is 0111, and d is 1101.',
    'Two photos are near doubles when their codes differ in at most 3 of the 64 bits. Return all pairs of near doubles as `[i, j]`, where `i` and `j` are the places of the two codes and `i` is the smaller one. The places count from 0, and the pairs may come in any order.',
    'Apart from such pictures of one motif, the codes are as mixed as if they were rolled.',
  ],
  call: {
    name: 'nearDoubles',
    takes: { codes: { type: 'string[]', label: 'Codes of the photos', letters: '0-9a-f', lettersSay: 'only digits from 0 to 9 and from a to f', least: 2, upTo: LONG, most: 8 } },
    gives: 'int[][]',
    valid: ({ codes }) => (codes.every((code) => code.length === 16) ? undefined : 'Each code has exactly 16 digits.'),
  },
  same: 'any order',
  examples: [
    { in: { codes: [A, turned(A, 15, 34, 63), '39e091ac55120b7d', turned('39e091ac55120b7d', 59)] }, out: [[0, 1], [2, 3]], why: 'The codes at the places 0 and 1 differ in three bits: 0 and 1, 0 and 2, a and b are one bit apart each. The codes at 2 and 3 differ in one bit, 7 and 6. All four have 91ac in common, but that alone makes no near doubles.' },
    { in: { codes: ['0000000000000000', '000000000000000f', '0000000000000007'] }, out: [[0, 2], [1, 2]], why: 'From 0 to f all four bits of the digit change, and that is one too many. 7 is three bits away from 0 and one bit away from f.' },
  ],
  limits: [
    { is: '2 to 100,000 codes', so: 'Comparing each code with each other one takes 5 billion comparisons.' },
    { is: 'At most 300 photos of one motif', so: 'So a piece of a code may be shared by a few hundred codes, but not by all.', met: ({ codes }) => largestMotif(codes) >= 300 },
    { is: 'At most 100,000 pairs in the answer', so: 'So every pair can be written down.', met: (input) => input.codes.length === LONG && bySorting(input).length >= 100000 },
  ],
  hints: [
    'A map finds equal things, and near doubles are not equal. But is there some part of the two codes that is surely equal?',
    'Three wrong bits can lie anywhere. Cut a code into pieces in your mind. In how many of the pieces can there be a wrong bit?',
    'With four pieces one is always whole. So look up each of the four pieces in a map of its own, and compare fully only what you find there. Mind the pairs that you find more than once.',
  ],
  asks: {
    views: { codes: { type: 'grid', label: 'codes, in groups of four digits' } },
    *steps({ codes }) {
      yield { say: 'Four photos, so four codes. Each has 16 digits, here in groups of four. The places count from 0.', codes: grid(codes) }
      yield { say: 'Places 0 and 1: 0 and 1 differ in one bit, 0 and 2 as well, a and b as well. Three wrong bits are allowed.', codes: grid(codes, { good: both(0, 1, [1]), bad: both(0, 1, [0, 2, 3]) }) }
      yield { say: 'Places 2 and 3: 7 is 0111 and 6 is 0110. One wrong bit, near doubles too.', codes: grid(codes, { good: both(2, 3, [0, 1, 2]), bad: both(2, 3, [3]) }) }
      yield { say: 'Places 0 and 2 have a whole group in common, but the rest differs in many bits. That is no pair.', codes: grid(codes, { pair: both(0, 2, [1]), bad: both(0, 2, [0, 2, 3]) }) }
      yield { say: 'Return [0, 1] and [2, 3].', codes: grid(codes, { good: both(0, 1, range(0, 4)), kept: both(2, 3, range(0, 4)) }) }
    },
  },
  hidden: [
    { name: 'Two codes', in: { codes: [A, turned(A, 0, 20, 63)] }, breaks: 'Cutting into three pieces. There is one wrong bit in each third of the code, so no third is whole.', catches: ['Cuts the codes into three pieces', 'Only compares codes that begin alike'] },
    { name: 'A bit for each quarter', in: { codes: [B, turned(B, 5, 22, 40, 60), turned(B, 5, 22, 40)] }, breaks: 'Letting a fourth wrong bit pass. The first two codes differ in four bits, one in each quarter.', catches: ['Puts doubles of doubles into one group'] },
    { name: 'The same code three times', in: { codes: [C, C, C] }, breaks: 'Returning a pair each time it is found. Equal codes have all four pieces in common.', catches: ['Returns a pair once for each whole piece'] },
    { name: 'At the far end', in: { codes: ['8000000000000000', '800000000000000f', '8000000000000100', '800000000000001f'] }, breaks: 'Reading the code as one plain number in JavaScript. Beyond 53 bits the last ones are rounded away, and 0 and f look equal.', catches: ['Reads a code as one plain number', 'Counts digits instead of bits'] },
    { name: 'Equal second halves', in: { codes: ['ffff000012345678', '0000ffff12345678', 'fff0000012345678', 'f0ff000012345678'] }, breaks: 'Using ^ on numbers with more than 32 bits. JavaScript drops the upper half, where all the differences are.', catches: ['Reads a code as one plain number'] },
    { name: 'Three digits', in: { codes: [A, turned(A, 8, 9, 10, 11, 32, 33, 34, 35, 60, 61, 62, 63), turned(A, 8, 9)] }, breaks: 'Counting digits. Three digits differ here, and behind them are twelve bits.', catches: ['Counts digits instead of bits'] },
    { name: 'A chain', in: { codes: [B, turned(B, 1, 30, 50), turned(B, 1, 30, 50, 12, 33, 61), turned(B, 1, 30, 50, 12, 33, 61, 7)] }, breaks: 'Taking doubles of doubles as doubles. Each code is near the next one, but the first and the third are six bits apart.', catches: ['Puts doubles of doubles into one group'] },
    { name: 'The first bit', in: { codes: [C, '9a00112233445566', turned(C, 0), 'b71c00ffee123456'] }, breaks: 'Sorting and comparing neighbours. The first bit differs, so two other codes stand between the two doubles.', catches: ['Sorts and compares neighbours', 'Only compares codes that begin alike'] },
    { name: 'Each piece whole once', in: { codes: [A, turned(A, 17, 34, 51), B, turned(B, 2, 35, 50), C, turned(C, 3, 18, 49), '0123456789abcdef', turned('0123456789abcdef', 1, 21, 42)] }, breaks: 'Leaving out one of the four pieces. In each of the four pairs another piece is the only whole one.', catches: ['Only compares codes that begin alike', 'Cuts the codes into three pieces'] },
    { name: 'Largest size, by chance', size: LONG, make: 'random', want: bySorting, breaks: 'Comparing each code with all others, which takes 5 billion comparisons.', catches: ['each-with-each'] },
    { name: 'Largest size, nothing alike', size: LONG, make: (r, n) => ({ codes: r.list(n, () => rolled(r)) }), want: bySorting, breaks: 'Comparing all pairs although there is not one to be found. 100,000 codes were rolled, and the answer is most likely empty.', catches: ['each-with-each'] },
    { name: 'Largest size, three of each', size: LONG, make: (r, n) => album(r, n, n < 12 ? [Math.min(4, n)] : [4, 2, ...Array(Math.floor((n - 7) / 3)).fill(3)], 1), want: bySorting, breaks: 'Comparing all pairs, or returning them more than once. Nearly each motif has three photos here, and there are 100,000 pairs.', catches: ['each-with-each', 'Returns a pair once for each whole piece'] },
    { name: 'Largest size, one motif 300 times', size: LONG, make: (r, n) => album(r, n, [Math.min(300, n)], 3), want: bySorting, breaks: 'Joining everything that hangs together. 300 photos of one motif have up to six wrong bits between each other.', catches: ['each-with-each', 'Puts doubles of doubles into one group'] },
  ],
  random: (r, n = 0) => {
    if (!n) {
      const first = r.list(r.int(1, 3), () => rolled(r))
      return { codes: r.list(r.int(2, 8), () => { const code = r.pick(first); return r.chance(0.1) ? code.slice(0, 8) + rolled(r).slice(8) : turned(code, ...someBits(r, r.int(0, 3))) }) }
    }
    const codes = []
    while (codes.length < n) codes.push(codes.length && r.chance(0.3) ? turned(r.pick(codes), ...someBits(r, r.int(0, 5))) : rolled(r))
    return { codes }
  },
  worst: (n) => ({ codes: fixed(n) }),

  approaches: [
    {
      id: 'each-with-each',
      name: 'Compare each code with each other one',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n codes make n · (n − 1) / 2 pairs, and most of them are given up after two or three of the 16 digits. For 100,000 codes that are 5 billion pairs and more than 10 billion digits.',
      idea: [
        'Take two codes and go through their digits side by side. A XOR of two digits has a 1 for each bit that differs, and a small table says how many ones that are.',
        'As soon as the fourth wrong bit is found, this pair is out. If the walk comes to the end, it is a pair.',
      ],
      right: 'Every pair is looked at, and its wrong bits are counted one digit after the other. Nothing is left out, as giving up early only happens when there are already too many.',
      use: 'For up to a few thousand codes, and as a check for any quicker way. It works for every limit of wrong bits and for codes that are not mixed at all.',
      views: { codes: { type: 'grid', label: 'codes, in groups of four digits' } },
      *steps({ codes }) {
        const pairs = [], all = codes.map((code) => [...code].map((d) => parseInt(d, 16)))
        yield { at: 'begin', say: 'Read each code as 16 digits. The places count from 0.', vars: {}, codes: grid(codes) }
        for (const i of range(0, codes.length)) {
          for (const j of range(i + 1, codes.length)) {
            let wrong = 0, d = 0
            while (d < 16 && wrong <= 3) wrong += bitsOf(all[i][d] ^ all[j][d++])
            const near = wrong <= 3, seen = range(0, Math.ceil(d / 4)), bad = seen.filter((q) => codes[i].slice(4 * q, Math.min(d, 4 * q + 4)) !== codes[j].slice(4 * q, Math.min(d, 4 * q + 4)))
            if (near) pairs.push([i, j])
            yield {
              at: near ? ['compare', 'add'] : 'compare', vars: { i, j, wrong }, codes: grid(codes, near ? { good: both(i, j, range(0, 4)) } : { bad: both(i, j, bad), now: both(i, j, seen.filter((q) => !bad.includes(q))) }),
              say: near ? `Places ${i} and ${j}: ${wrong ? `in all 16 digits ${bitWord(wrong)}` : 'the codes are equal'}. That is a pair.` : `Places ${i} and ${j}: ${wrong} wrong bits after ${d} ${d === 1 ? 'digit' : 'digits'}. That is too many, so stop.`,
            }
          }
        }
        yield { at: 'end', say: `All pairs were compared. ${pairWord(pairs.length)} of near doubles.`, vars: {}, codes: grid(codes) }
        return pairs
      },
      code: {
        python: `
def near_doubles(codes):
    digits = [[int(d, 16) for d in code] for code in codes]        #@ begin
    ones = [bin(x).count("1") for x in range(16)]  #@ begin
    pairs = []                                     #@ begin
    for i in range(len(codes)):
        for j in range(i + 1, len(codes)):
            wrong = 0                              #@ compare
            for x, y in zip(digits[i], digits[j]): #@ compare
                wrong += ones[x ^ y]               #@ compare
                if wrong > 3:                      #@ compare
                    break
            if wrong <= 3:                         #@ compare
                pairs.append([i, j])               #@ add
    return pairs                                   #@ end
`,
        js: `
function nearDoubles(codes) {
  const digits = codes.map((code) => Uint8Array.from(code, (d) => parseInt(d, 16)));       //@ begin
  const ones = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];   //@ begin
  const pairs = [];                                //@ begin
  for (let i = 0; i < codes.length; i++) {
    for (let j = i + 1; j < codes.length; j++) {
      const a = digits[i], b = digits[j];          //@ compare
      let wrong = 0;                               //@ compare
      for (let d = 0; d < 16 && wrong <= 3; d++) { //@ compare
        wrong += ones[a[d] ^ b[d]];                //@ compare
      }
      if (wrong <= 3) {                            //@ compare
        pairs.push([i, j]);                        //@ add
      }
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nearDoubles(String[] codes) {
    int n = codes.length;                          //@ begin
    int[][] digits = new int[n][];                 //@ begin
    for (int i = 0; i < n; i++) {                  //@ begin
      digits[i] = codes[i].chars().map(d -> Character.digit(d, 16)).toArray();     //@ begin
    }
    List<int[]> pairs = new ArrayList<>();         //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        int[] a = digits[i], b = digits[j];        //@ compare
        int wrong = 0;                             //@ compare
        for (int d = 0; d < 16 && wrong <= 3; d++) {       //@ compare
          wrong += Integer.bitCount(a[d] ^ b[d]);  //@ compare
        }
        if (wrong <= 3) {                          //@ compare
          pairs.add(new int[] {i, j});             //@ add
        }
      }
    }
    return pairs.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nearDoubles(const vector<string>& codes) {
  const int ones[16] = {0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4};   //@ begin
  int n = codes.size();                            //@ begin
  vector<string> digits = codes;                   //@ begin
  for (string& code : digits) {                    //@ begin
    for (char& d : code) d = d <= '9' ? d - '0' : d - 'a' + 10;    //@ begin
  }
  vector<vector<int>> pairs;                       //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      const string &a = digits[i], &b = digits[j]; //@ compare
      int wrong = 0;                               //@ compare
      for (int d = 0; d < 16 && wrong <= 3; d++) { //@ compare
        wrong += ones[a[d] ^ b[d]];                //@ compare
      }
      if (wrong <= 3) {                            //@ compare
        pairs.push_back({i, j});                   //@ add
      }
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
    {
      id: 'two-halves',
      name: 'Two halves, one of them nearly whole',
      time: 'O(n · b)', space: 'O(n)',
      growth: false,
      cost: 'b is the number of bits in a code, 64. Each half is looked up as it is and with each of its 32 bits turned. Both halves together make 66 look-ups for each code, 6.6 million for 100,000 codes.',
      idea: [
        'A map from a code to its places only finds equal codes, and asking for everything at most three bits away takes 43,745 look-ups for a single code. So look for a part of the code that is nearly untouched.',
        'Cut each code into two halves. Three wrong bits cannot be two in the first half and two in the second. So one half has at most one wrong bit, and there are only 33 ways for that: no bit, or one of 32.',
        'A map for each half holds the earlier codes. What is found there is compared in full. A pair that fits in both halves only counts at the first.',
      ],
      right: 'Two wrong bits in each half would make four. So for near doubles one of the halves differs in one bit at most, and turning exactly this bit leads to the other code. All 64 bits are compared before a pair is returned. The second half leaves out what the first has found already, which are the pairs with at most one wrong bit in the first half.',
      use: 'For millions of codes, or for codes that are not mixed very well. A key of 32 bits is hardly ever shared by strangers, so there is almost nothing to compare for nothing.',
      views: { codes: { type: 'grid', label: 'codes, two groups for each half' }, seen: { type: 'set', label: 'places that are in the map' } },
      *steps({ codes }) {
        const pairs = [], halves = codes.map((code) => [code.slice(0, 8), code.slice(8)])
        yield { at: 'begin', say: 'Prepare 33 masks: no bit, and each of the 32 bits of a half. Places and halves count from 0.', vars: {}, codes: grid(codes), seen: { cells: [] } }
        for (const half of [0, 1]) {
          const cols = half ? [2, 3] : [0, 1], inHalf = (i, j, h) => { const diff = wrongIn(codes[i], codes[j]); return diff[2 * h] + diff[2 * h + 1] }
          for (const j of range(0, codes.length)) {
            const found = range(0, j).filter((i) => inHalf(i, j, half) <= 1), marks = ['turn'], says = []
            const near = found.filter((i) => apart(codes[i], codes[j]) <= 3), good = near.filter((i) => !half || inHalf(i, j, 0) > 1), twice = near.filter((i) => !good.includes(i)), bad = found.filter((i) => !near.includes(i))
            for (const i of good) pairs.push([i, j])
            if (found.length) marks.push('check')
            if (good.length) { marks.push('add'); says.push(good.length < 4 ? `${good.length === 1 ? 'Place' : 'The places'} ${join(good)} ${good.length === 1 ? 'is found and is' : 'are found and are'} near enough` : `${good.length} places are found and are near enough`) }
            if (twice.length) says.push(twice.length < 3 ? `${twice.length === 1 ? 'Place' : 'The places'} ${join(twice)} ${twice.length === 1 ? 'was' : 'were'} found with half 0 already` : `${twice.length} places were found with half 0 already`)
            if (bad.length) says.push(`${bad.length === 1 ? `Place ${bad[0]} has` : `${bad.length} places have`} too many wrong bits elsewhere`)
            marks.push('keep')
            const row = (i) => range(0, 4).map((q) => [i, q])
            yield {
              at: marks, vars: { half, j }, say: `Half ${half} of place ${j}, with no or one bit turned: ${j ? (found.length ? `${says.join('. ')}.` : 'nothing is found.') : 'the map is still empty.'}`.replace(/: The places/, ': the places').replace(/: Place/, ': place'),
              codes: grid(codes, { now: cols.map((q) => [j, q]), good: good.flatMap(row), kept: twice.flatMap(row), bad: bad.flatMap(row) }), seen: { cells: range(0, j + 1), tone: { good, kept: twice, bad, now: [j] } },
            }
          }
        }
        yield { at: 'end', say: `Both halves are done. ${pairWord(pairs.length)} of near doubles.`, vars: {}, codes: grid(codes), seen: { cells: [] } }
        return pairs
      },
      code: {
        python: `
def near_doubles(codes):
    numbers = [int(code, 16) for code in codes]    #@ begin
    masks = [0] + [1 << b for b in range(32)]      #@ begin
    pairs = []                                     #@ begin
    for half in range(2):
        seen = {}
        for j, mine in enumerate(numbers):
            key = mine >> (32 - 32 * half) & 0xFFFFFFFF    #@ turn
            for mask in masks:                     #@ turn
                for i in seen.get(key ^ mask, ()): #@ turn
                    diff = mine ^ numbers[i]       #@ check
                    found = half == 1 and bin(diff >> 32).count("1") <= 1  #@ check
                    if bin(diff).count("1") <= 3 and not found:    #@ check
                        pairs.append([i, j])       #@ add
            seen.setdefault(key, []).append(j)     #@ keep
    return pairs                                   #@ end
`,
        js: `
function countOnes(x) {
  let sum = 0;
  for (let y = x; y !== 0; y &= y - 1) sum++;
  return sum;
}

function nearDoubles(codes) {
  const cut = (code) => [0, 8].map((at) => parseInt(code.slice(at, at + 8), 16) | 0);      //@ begin
  const halves = codes.map(cut);                   //@ begin
  const masks = [0], pairs = [];                   //@ begin
  for (let b = 0; b < 32; b++) masks.push(1 << b); //@ begin
  for (let half = 0; half < 2; half++) {
    const seen = new Map();
    for (let j = 0; j < codes.length; j++) {
      const key = halves[j][half];                 //@ turn
      for (const mask of masks) {                  //@ turn
        const earlier = seen.get(key ^ mask);      //@ turn
        if (earlier === undefined) continue;       //@ turn
        for (const i of earlier) {
          const first = countOnes(halves[i][0] ^ halves[j][0]);    //@ check
          const second = countOnes(halves[i][1] ^ halves[j][1]);   //@ check
          const found = half === 1 && first <= 1;  //@ check
          if (first + second <= 3 && !found) {     //@ check
            pairs.push([i, j]);                    //@ add
          }
        }
      }
      if (!seen.has(key)) seen.set(key, []);       //@ keep
      seen.get(key).push(j);                       //@ keep
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nearDoubles(String[] codes) {
    int n = codes.length;                          //@ begin
    long[] numbers = new long[n];                  //@ begin
    for (int i = 0; i < n; i++) numbers[i] = Long.parseUnsignedLong(codes[i], 16);         //@ begin
    int[] masks = new int[33];                     //@ begin
    for (int b = 0; b < 32; b++) masks[b + 1] = 1 << b;    //@ begin
    List<int[]> pairs = new ArrayList<>();         //@ begin
    for (int half = 0; half < 2; half++) {
      Map<Integer, List<Integer>> seen = new HashMap<>();
      for (int j = 0; j < n; j++) {
        int key = (int) (numbers[j] >>> (32 - 32 * half)); //@ turn
        for (int mask : masks) {                   //@ turn
          List<Integer> earlier = seen.get(key ^ mask);    //@ turn
          if (earlier == null) continue;           //@ turn
          for (int i : earlier) {
            long diff = numbers[i] ^ numbers[j];   //@ check
            boolean found = half == 1 && Long.bitCount(diff >>> 32) <= 1;  //@ check
            if (Long.bitCount(diff) <= 3 && !found) {      //@ check
              pairs.add(new int[] {i, j});         //@ add
            }
          }
        }
        seen.computeIfAbsent(key, k -> new ArrayList<>()).add(j);  //@ keep
      }
    }
    return pairs.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<vector<int>> nearDoubles(const vector<string>& codes) {
  vector<uint64_t> numbers;                        //@ begin
  for (const string& code : codes) numbers.push_back(stoull(code, nullptr, 16));   //@ begin
  vector<uint32_t> masks = {0};                    //@ begin
  for (int b = 0; b < 32; b++) masks.push_back(1u << b);   //@ begin
  vector<vector<int>> pairs;                       //@ begin
  for (int half = 0; half < 2; half++) {
    unordered_map<uint32_t, vector<int>> seen;
    seen.reserve(2 * codes.size());
    for (int j = 0; j < (int)numbers.size(); j++) {
      uint32_t key = numbers[j] >> (32 - 32 * half);       //@ turn
      for (uint32_t mask : masks) {                //@ turn
        auto earlier = seen.find(key ^ mask);      //@ turn
        if (earlier == seen.end()) continue;       //@ turn
        for (int i : earlier->second) {
          uint64_t diff = numbers[i] ^ numbers[j]; //@ check
          bool found = half == 1 && __builtin_popcountll(diff >> 32) <= 1;         //@ check
          if (__builtin_popcountll(diff) <= 3 && !found) { //@ check
            pairs.push_back({i, j});               //@ add
          }
        }
      }
      seen[key].push_back(j);                      //@ keep
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
    {
      id: 'four-pieces',
      name: 'Four pieces, and one of them is whole',
      time: 'O(n + c)', space: 'O(n)',
      growth: false,
      cost: 'Each code goes through four maps, one look-up each. c is the number of candidates found there. Two rolled codes share a piece of 16 bits once in 65,536 times, so 100,000 codes bring about 300,000 candidates and not 5 billion.',
      idea: [
        'Cut each code into four pieces of 16 bits. Three wrong bits can spoil three pieces at most, so near doubles have at least one whole piece in common. And whole pieces are what a map can find.',
        'Take one piece after the other. A map leads from the value of this piece to all earlier codes that have it too. These are the candidates, and only they are compared in all 64 bits.',
        'Near doubles may have two or three whole pieces, or even four. So that each pair is returned once, it only counts at its first whole piece.',
      ],
      right: 'No pair is missed: if all four pieces had a wrong bit, there would be four wrong bits or more. So some piece is equal, and there the later code meets the earlier one. No pair is wrong, because all 64 bits are compared. And none comes twice, as there is exactly one first whole piece.',
      use: 'The best way here. Use it whenever things may differ in k places at most: cut into k + 1 parts, and one of them is equal. The pieces have to be mixed well enough that few strangers share one.',
      views: { codes: { type: 'grid', label: 'codes in four pieces' }, drawer: { type: 'map', label: 'value of this piece → places' } },
      *steps({ codes }) {
        const pieces = shown(codes), pairs = []
        yield { at: 'begin', say: 'Cut each code into four pieces. Places and pieces count from 0.', vars: {}, codes: grid(codes), drawer: { pairs: [] } }
        for (const piece of range(0, 4)) {
          const drawer = new Map(), show = () => [...drawer].map(([key, list]) => [key, list.join(' ')])
          for (const j of range(0, codes.length)) {
            const mine = pieces[j][piece], earlier = [...(drawer.get(mine) ?? [])], marks = ['look'], says = [], good = [], bad = [], twice = []
            for (const i of earlier) {
              const diff = wrongIn(codes[i], codes[j]), wrong = sumOf(diff), first = diff.indexOf(0)
              if (wrong > 3) { bad.push(i); continue }
              if (first !== piece) { twice.push([i, first]); continue }
              good.push([i, wrong]); pairs.push([i, j])
            }
            if (earlier.length) marks.push('check')
            if (good.length) { marks.push('add'); says.push(good.length === 1 ? `Place ${good[0][0]} is ${good[0][1] ? `${good[0][1]} ${good[0][1] === 1 ? 'bit' : 'bits'} away` : 'equal'}: a pair` : `Near enough are the places ${join(good.map(([i]) => i))}: ${good.length} pairs`) }
            if (twice.length) says.push(twice.length === 1 ? `Place ${twice[0][0]} is near too, but was found at piece ${twice[0][1]}` : `The places ${join(twice.map(([i]) => i))} are near too, but were found before`)
            if (bad.length) says.push(`${bad.length === 1 ? `Place ${bad[0]} has` : `The places ${join(bad)} have`} too many wrong bits elsewhere`)
            drawer.set(mine, [...earlier, j])
            marks.push('keep')
            const row = (i) => range(0, 4).map((q) => [i, q])
            yield {
              at: marks, vars: { piece, j }, drawer: { pairs: show(), tone: { [good.length ? 'good' : earlier.length ? 'pair' : 'now']: [mine] } },
              say: `Piece ${piece} of place ${j} is ${mine}. ${earlier.length ? `${says.join('. ')}.` : 'Nobody had it so far.'}`,
              codes: grid(codes, { now: [[j, piece]], good: good.flatMap(([i]) => row(i)), kept: twice.flatMap(([i]) => row(i)), bad: bad.flatMap((i) => row(i).filter(([, q]) => q !== piece)), pair: bad.map((i) => [i, piece]) }),
            }
          }
        }
        yield { at: 'end', say: `All four pieces are done. ${pairWord(pairs.length)} of near doubles.`, vars: {}, codes: grid(codes), drawer: { pairs: [] } }
        return pairs
      },
      code: {
        python: `
def first_whole(diff):
    piece = 0
    while diff >> (48 - 16 * piece) & 65535:
        piece += 1
    return piece

def near_doubles(codes):
    numbers = [int(code, 16) for code in codes]    #@ begin
    pairs = []                                     #@ begin
    for piece in range(4):
        drawer = {}
        for j, mine in enumerate(numbers):
            key = mine >> (48 - 16 * piece) & 65535        #@ look
            earlier = drawer.setdefault(key, [])   #@ look
            for i in earlier:
                diff = mine ^ numbers[i]           #@ check
                if bin(diff).count("1") <= 3 and first_whole(diff) == piece:       #@ check
                    pairs.append([i, j])           #@ add
            earlier.append(j)                      #@ keep
    return pairs                                   #@ end
`,
        js: `
function nearDoubles(codes) {
  const cut = (code) => [0, 4, 8, 12].map((at) => parseInt(code.slice(at, at + 4), 16));   //@ begin
  const pieces = codes.map(cut), pairs = [], ones = new Uint8Array(65536);         //@ begin
  for (let x = 1; x < 65536; x++) ones[x] = ones[x >> 1] + (x & 1);        //@ begin
  for (let piece = 0; piece < 4; piece++) {
    const drawer = new Map();
    for (let j = 0; j < codes.length; j++) {
      const mine = pieces[j], key = mine[piece];   //@ look
      if (!drawer.has(key)) drawer.set(key, []);   //@ look
      const earlier = drawer.get(key);             //@ look
      for (const i of earlier) {
        const diff = mine.map((x, q) => x ^ pieces[i][q]);         //@ check
        const wrong = diff.reduce((sum, x) => sum + ones[x], 0);   //@ check
        if (wrong <= 3 && diff.indexOf(0) === piece) {     //@ check
          pairs.push([i, j]);                      //@ add
        }
      }
      earlier.push(j);                             //@ keep
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstWhole(long diff) {
    int piece = 0;
    while ((diff >>> (48 - 16 * piece) & 65535) != 0) piece++;
    return piece;
  }

  static int[][] nearDoubles(String[] codes) {
    int n = codes.length;                          //@ begin
    long[] numbers = new long[n];                  //@ begin
    for (int i = 0; i < n; i++) numbers[i] = Long.parseUnsignedLong(codes[i], 16);         //@ begin
    List<int[]> pairs = new ArrayList<>();         //@ begin
    for (int piece = 0; piece < 4; piece++) {
      Map<Integer, List<Integer>> drawer = new HashMap<>();
      for (int j = 0; j < n; j++) {
        int key = (int) (numbers[j] >>> (48 - 16 * piece) & 65535);        //@ look
        List<Integer> earlier = drawer.computeIfAbsent(key, k -> new ArrayList<>());       //@ look
        for (int i : earlier) {
          long diff = numbers[i] ^ numbers[j];     //@ check
          if (Long.bitCount(diff) <= 3 && firstWhole(diff) == piece) {     //@ check
            pairs.add(new int[] {i, j});           //@ add
          }
        }
        earlier.add(j);                            //@ keep
      }
    }
    return pairs.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int firstWhole(uint64_t diff) {
  int piece = 0;
  while (diff >> (48 - 16 * piece) & 65535) piece++;
  return piece;
}

vector<vector<int>> nearDoubles(const vector<string>& codes) {
  vector<uint64_t> numbers;                        //@ begin
  for (const string& code : codes) numbers.push_back(stoull(code, nullptr, 16));   //@ begin
  vector<vector<int>> pairs;                       //@ begin
  for (int piece = 0; piece < 4; piece++) {
    unordered_map<int, vector<int>> drawer;
    for (int j = 0; j < (int)numbers.size(); j++) {
      int key = numbers[j] >> (48 - 16 * piece) & 65535;   //@ look
      vector<int>& earlier = drawer[key];          //@ look
      for (int i : earlier) {
        uint64_t diff = numbers[i] ^ numbers[j];   //@ check
        if (__builtin_popcountll(diff) <= 3 && firstWhole(diff) == piece) {        //@ check
          pairs.push_back({i, j});                 //@ add
        }
      }
      earlier.push_back(j);                        //@ keep
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns a pair once for each whole piece',
      js: `
function nearDoubles(codes) {
  const pieces = codes.map((code) => [0, 4, 8, 12].map((at) => parseInt(code.slice(at, at + 4), 16))), pairs = [];
  const count = (x) => { let sum = 0; for (let y = x; y; y &= y - 1) sum++; return sum; };
  for (let piece = 0; piece < 4; piece++) {
    const drawer = new Map();
    for (let j = 0; j < codes.length; j++) {
      const key = pieces[j][piece], earlier = drawer.get(key) ?? [];
      for (const i of earlier) {
        if (pieces[j].reduce((sum, x, q) => sum + count(x ^ pieces[i][q]), 0) <= 3) pairs.push([i, j]);
      }
      earlier.push(j);
      drawer.set(key, earlier);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts digits instead of bits',
      js: `
function nearDoubles(codes) {
  const pairs = [];
  for (let i = 0; i < codes.length; i++) {
    for (let j = i + 1; j < codes.length; j++) {
      let wrong = 0;
      for (let d = 0; d < 16 && wrong <= 3; d++) if (codes[i][d] !== codes[j][d]) wrong++;
      if (wrong <= 3) pairs.push([i, j]);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Only compares codes that begin alike',
      js: `
function nearDoubles(codes) {
  const drawer = new Map(), pairs = [];
  const count = (a, b) => { let sum = 0; for (let d = 0; d < 16; d++) for (let y = parseInt(a[d], 16) ^ parseInt(b[d], 16); y; y &= y - 1) sum++; return sum; };
  codes.forEach((code, j) => {
    const key = code.slice(0, 4), earlier = drawer.get(key) ?? [];
    for (const i of earlier) if (count(codes[i], code) <= 3) pairs.push([i, j]);
    earlier.push(j);
    drawer.set(key, earlier);
  });
  return pairs;
}
`,
    },
    {
      name: 'Cuts the codes into three pieces',
      js: `
function nearDoubles(codes) {
  const cuts = [[0, 5], [5, 10], [10, 16]], pairs = [];
  const count = (a, b) => { let sum = 0; for (let d = 0; d < 16; d++) for (let y = parseInt(a[d], 16) ^ parseInt(b[d], 16); y; y &= y - 1) sum++; return sum; };
  cuts.forEach(([from, to], piece) => {
    const drawer = new Map();
    codes.forEach((code, j) => {
      const key = code.slice(from, to), earlier = drawer.get(key) ?? [];
      for (const i of earlier) {
        const first = cuts.findIndex(([a, b]) => codes[i].slice(a, b) === code.slice(a, b));
        if (first === piece && count(codes[i], code) <= 3) pairs.push([i, j]);
      }
      earlier.push(j);
      drawer.set(key, earlier);
    });
  });
  return pairs;
}
`,
    },
    {
      name: 'Reads a code as one plain number',
      js: `
function nearDoubles(codes) {
  const numbers = codes.map((code) => parseInt(code, 16)), pairs = [];
  for (let i = 0; i < codes.length; i++) {
    for (let j = i + 1; j < codes.length; j++) {
      let wrong = 0;
      for (let y = numbers[i] ^ numbers[j]; y; y &= y - 1) wrong++;
      if (wrong <= 3) pairs.push([i, j]);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Sorts and compares neighbours',
      js: `
function nearDoubles(codes) {
  const line = codes.map((_, i) => i).sort((i, j) => (codes[i] < codes[j] ? -1 : codes[i] > codes[j] ? 1 : i - j)), pairs = [];
  const count = (a, b) => { let sum = 0; for (let d = 0; d < 16; d++) for (let y = parseInt(a[d], 16) ^ parseInt(b[d], 16); y; y &= y - 1) sum++; return sum; };
  for (let s = 1; s < line.length; s++) {
    const i = Math.min(line[s - 1], line[s]), j = Math.max(line[s - 1], line[s]);
    if (count(codes[i], codes[j]) <= 3) pairs.push([i, j]);
  }
  return pairs;
}
`,
    },
    {
      name: 'Puts doubles of doubles into one group',
      js: `
function nearDoubles(codes) {
  const pieces = codes.map((code) => [0, 4, 8, 12].map((at) => parseInt(code.slice(at, at + 4), 16)));
  const parent = codes.map((_, i) => i), groups = new Map(), pairs = [];
  const count = (x) => { let sum = 0; for (let y = x; y; y &= y - 1) sum++; return sum; };
  const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  for (let piece = 0; piece < 4; piece++) {
    const drawer = new Map();
    for (let j = 0; j < codes.length; j++) {
      const key = pieces[j][piece], earlier = drawer.get(key) ?? [];
      for (const i of earlier) {
        if (pieces[j].reduce((sum, x, q) => sum + count(x ^ pieces[i][q]), 0) <= 3) parent[find(j)] = find(i);
      }
      earlier.push(j);
      drawer.set(key, earlier);
    }
  }
  codes.forEach((_, j) => {
    const group = groups.get(find(j)) ?? [];
    for (const i of group) pairs.push([i, j]);
    groups.set(find(j), [...group, j]);
  });
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Three pieces for three wrong bits', text: 'With three pieces each of them can have its own wrong bit, and then none is whole. It takes one piece more than there may be wrong bits.', wrong: 'Cuts the codes into three pieces', shows: { codes: [B, turned(B, 3, 28, 57)] } },
    { title: 'The same pair from several drawers', text: 'The nearer two codes are, the more whole pieces they share. Return the pair at its first whole piece only, or collect the pairs in a set.', wrong: 'Returns a pair once for each whole piece', shows: { codes: [C, turned(C, 40)] } },
    { title: 'A digit is not a bit', text: 'Each digit holds four bits. Two codes can differ in a single digit and still be four bits apart, and in three digits with only three bits.', wrong: 'Counts digits instead of bits', shows: { codes: ['a5a5a5a5a5a5a5a5', 'a5a5a5a5a55aa5a5'] } },
    { title: '64 bits in a JavaScript number', text: 'A plain number keeps 53 bits, and ^ uses only the last 32 of them. Cut the code into pieces first, or use BigInt, which is exact but slower.', wrong: 'Reads a code as one plain number', shows: { codes: ['1111111100000000', '2222222200000000'] } },
    { title: 'Near is not passed on', text: 'The first code can be near the second and the second near the third, while the first and the third are six bits apart. So groups made with union-find hold pairs that are none.', wrong: 'Puts doubles of doubles into one group', shows: { codes: [A, turned(A, 2, 3), turned(A, 2, 3, 44, 45)] } },
  ],
  questions: [
    { q: 'Two halves or four pieces?', a: 'Two halves ask 66 times for each code instead of four. But strangers share 32 bits only once in 4 billion times, so nearly every hit is a pair. Up to about two million codes four pieces do less work, and beyond that the halves do.' },
    { q: 'What if four or five wrong bits are allowed?', a: 'Then take five or six pieces, always one more than wrong bits. The pieces get shorter, and more strangers share one: with 64 / 6 or about 11 bits there are only 2,048 different values.' },
    { q: 'What if the codes are not well mixed?', a: 'Then many strangers can share a piece, for example all photos with a black border, and the work grows with the square of their number. Two pieces of a finer cut as one key help: of five pieces two are always whole with three wrong bits, which gives ten maps with keys of about 25 bits.' },
    { q: 'How do I count the bits that differ?', a: 'XOR puts a 1 where two codes differ, then count the ones: `Long.bitCount` in Java, `__builtin_popcountll` in C++, `bin(x).count("1")` in Python. In JavaScript a table for 16 bits is quick.' },
    { q: 'Do I need a map for the pieces?', a: 'A plain list with 65,536 places does the same here, because a piece has only 16 bits. A map is the better choice as soon as the keys are longer.' },
  ],
  related: ['find-a-word-with-one-letter-changed', 'bit-differences-over-all-pairs', 'find-a-word-with-up-to-k-wrong-letters', 'in-how-many-bits-do-they-differ'],
}
