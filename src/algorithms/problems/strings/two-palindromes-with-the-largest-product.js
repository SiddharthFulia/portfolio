const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// How many letters on each side of every letter are mirrored
const reachOf = (s) => [...s].map((_, c) => { let k = 0; while (c - k > 0 && c + k + 1 < s.length && s[c - k - 1] === s[c + k + 1]) k++; return k })
// The longest odd palindrome [from, to] up to each letter, or from each letter on
const bestUpTo = (s) => { const reach = reachOf(s), out = []; for (let e = 0; e < s.length; e++) { const c = range(0, e + 1).find((m) => m + reach[m] >= e), own = [2 * c - e, e], old = out[e - 1]; out.push(old && old[1] - old[0] >= own[1] - own[0] ? old : own) } return out }
const bestFrom = (s) => bestUpTo([...s].reverse().join('')).reverse().map(([a, b]) => [s.length - 1 - b, s.length - 1 - a])
const size = ([a, b]) => b - a + 1
const cells = ([a, b]) => range(a, b + 1)
// All cuts one after the other, for the last part of each way
const cutsOf = (strip) => { const L = bestUpTo(strip), R = bestFrom(strip); return range(0, strip.length - 1).map((i) => ({ i, a: L[i], b: R[i + 1], product: size(L[i]) * size(R[i + 1]) })) }

export default {
  rank: 5019,
  title: 'Two palindromes with the largest product',
  also: ['maximum product of two non-overlapping palindromes', 'two disjoint odd palindromes', 'longest palindrome ending at each index'],
  level: 'very hard',
  sections: ['advanced-strings', 'arrays'],
  parts: { strings: 'palindromes', 'advanced-strings': 'z-array-and-manacher', arrays: 'best-subarray' },
  tags: ['two pointers', 'string matching', 'prefix sums'],
  topics: ['searching'],
  about: 'Cut two mirrored pieces of odd length out of a printed strip, so that the frame made of them gets the largest area.',

  task: [
    'A strip is printed with ornaments, one letter each. You cut two pieces out of it for a picture frame: one gives its width, the other its height. Each piece has to look the same from both ends and needs an ornament exactly in the middle. So it is a palindrome with an odd number of letters. A single letter is enough.',
    'The two pieces must not share a letter of the strip, but a part between them may be left over. Return the largest area, which is the product of the two lengths.',
  ],
  call: {
    name: 'largestFrame',
    takes: { strip: { type: 'string', label: 'Strip', least: 2, upTo: 200000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'long',
  },
  examples: [
    { in: { strip: 'vvxvxoxv' }, out: 9, why: 'Cut out “vxv” and “xox”. The longest piece is “vxoxv” with five letters, but beside it only a single letter is left: 5.' },
    { in: { strip: 'oxvxowvvv' }, out: 15, why: '“oxvxo” and “vvv”. The w between them is left over.' },
    { in: { strip: 'oo' }, out: 1, why: 'The two letters together have no middle ornament. So each piece is a single letter.' },
  ],
  limits: [
    { is: '2 to 200,000 letters', so: 'If all letters are equal, there are 10 billion odd palindromes. And the area can be 10 billion too, which is too large for 32 bits.' },
  ],
  hints: [
    'The two pieces lie side by side, so there is a cut between them. What would you like to know on the left of each cut, and what on the right?',
    'Cut one letter off at both ends of a palindrome. What is left is one again. So if you know the longest one around a middle, what do you know about the ends in front of it?',
    'Several palindromes can end at the same letter. The one whose middle stands furthest to the left is the longest. When you go through the middles from left to right, which one gets to a letter first?',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'strip', index: false } },
    *steps({ strip }) {
      const draw = (say, tone = {}) => ({ say, strip: { cells: strip, tone } })
      yield draw('A strip with eight ornaments. Two mirrored pieces are wanted, each with an ornament in the middle.')
      yield draw('The longest mirrored piece is “vxoxv”. Beside it, “vvx” is left.', { good: range(3, 8), pair: range(0, 3) })
      yield draw('In “vvx” only single letters will do, because “vv” has no middle ornament. The area is 5 × 1 = 5.', { good: range(3, 8), pair: [0], bad: [1, 2] })
      yield draw('“vxv” and “vxoxv” would be 15, but they share a letter. That is not allowed.', { good: range(4, 8), pair: [1, 2], bad: [3] })
      yield draw('Shorten the long piece by one letter on each side: “xox”. Now “vxv” fits beside it, and the area is 3 × 3 = 9.', { good: range(4, 7), pair: range(1, 4) })
    },
  },
  hidden: [
    { name: 'Two different letters', in: { strip: 'ow' }, breaks: 'Looking only for pieces of three letters and more. Two single letters are always there, so the area is at least 1.' },
    { name: 'Four equal letters', in: { strip: 'oooo' }, breaks: 'Allowing “oo” and “oo”, which would be 4. Both need a middle ornament, so it is 3 × 1.', catches: ['Allows even lengths'] },
    { name: 'The longest piece is the whole strip', in: { strip: 'vxoxv' }, breaks: 'Taking the longest piece first. Then nothing is left for the second one. “xox” and a v give 3.', catches: ['Takes the longest piece first'] },
    { name: 'The best pieces lie apart', in: { strip: 'oxovwxwo' }, breaks: 'Looking only at pieces that touch the cut. Between “oxo” and “wxw” the v is left over.', catches: ['Wants the pieces side by side'] },
    { name: 'A piece has to be shortened', in: { strip: 'oxooxoox' }, breaks: 'Knowing only the longest piece around each middle. The best frame is “oxo” twice, but around the second x the longest piece has seven letters.', catches: ['Knows only the longest piece around each middle'] },
    { name: 'One letter for both', in: { strip: 'oxoxo' }, breaks: 'Letting the left piece end where the right one begins. “oxo” and “oxo” share the middle letter.', catches: ['Lets both pieces share a letter'] },
    { name: 'The largest sum is not the largest area', in: { strip: 'vvvoxovv' }, breaks: 'Comparing the sums. 7 and 1 make 8, but 3 and 3 give the larger area.', catches: ['Compares the sums of the lengths'] },
    { name: 'Largest size, all letters equal', size: 200000, make: (r, n) => ({ strip: 'o'.repeat(n) }), want: ({ strip }) => { const h = strip.length >> 1; return h % 2 ? h * h : (h - 1) * (h + 1) }, breaks: 'Growing around each middle letter by letter. That takes 10 billion steps, and the area does not fit into 32 bits.', catches: ['grow-each-middle', 'Counts in 32 bits'] },
    { name: 'Largest size, half and half', size: 200000, make: (r, n) => ({ strip: 'o'.repeat(n >> 1) + 'x'.repeat(n - (n >> 1)) }), breaks: 'Growing around each middle. Both halves are long rows of equal letters.', catches: ['grow-each-middle', 'Counts in 32 bits'] },
    { name: 'Largest size, mirrored as a whole', size: 200000, make: (r, n) => { const half = r.word((n - 1) >> 1, 'oxv'); return { strip: half + 'w' + [...half].reverse().join('') } }, breaks: 'Taking the longest piece first. It is the whole strip, and all others around the same middle are shorter.', catches: ['Takes the longest piece first', 'Knows only the longest piece around each middle'] },
    { name: 'Largest size, two long pieces', size: 200000, make: (r, n) => { const k = (n >> 2) - 2, a = r.word(k, 'oxv'), b = r.word(k, 'oxv'), turn = (s) => [...s].reverse().join(''); return { strip: `${a}o${turn(a)}w${b}x${turn(b)}` } }, breaks: 'Counting in 32 bits. Two pieces of nearly 100,000 letters give almost 10 billion.', catches: ['Counts in 32 bits'] },
    { name: 'Largest size, two letters by chance', size: 200000, make: (r, n) => ({ strip: r.word(n, 'ox') }), breaks: 'Looking only at pieces that touch the cut. Long palindromes are rare here and lie far apart.', catches: ['Wants the pieces side by side'] },
    { name: 'Largest size, pieces inside pieces', size: 200000, make: (r, n) => { let a = 'o', b = 'ox'; while (b.length < n) [a, b] = [b, b + a]; return { strip: b.slice(0, n) } }, breaks: 'Losing time where long palindromes overlap at every size, or taking the longest one first.', catches: ['Takes the longest piece first'] },
  ],
  // Mostly a few palindromes one after the other, sometimes overlapping
  random(r, n = r.int(2, 9)) {
    const letters = r.pick(['ox', 'ox', 'oxv', 'oxvw'])
    if (n > 9) return { strip: r.word(n, 'oxvw') }
    let strip = r.word(1, letters)
    while (strip.length < n) strip += r.chance(0.5) ? [...strip].reverse().join('').slice(1, r.int(2, 5)) || r.word(1, letters) : r.word(r.int(1, 3), letters)
    return { strip: strip.slice(0, n) }
  },
  worst: (n) => ({ strip: 'o'.repeat(n) }),

  approaches: [
    {
      id: 'grow-each-middle',
      name: 'Grow around each middle and note all lengths',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Around each of the n middles a piece can grow by up to n / 2 letters on each side. With few equal letters it stops early, in a row of equal ones it does not.',
      idea: [
        'Between the two pieces there is a cut. On the left of it you want the longest piece that ends there or earlier, on the right the longest one that begins there or later.',
        'So go through all middles and let the piece grow on both sides while the letters are equal. Note each length twice: in the row `left` at the last letter of the piece, and in the row `right` at its first letter.',
        'Then carry the numbers on, because a piece that ends earlier is allowed as well. In the end try each cut and take the largest product.',
      ],
      right: 'Each odd palindrome is met, because it has one middle and grows out of it. After carrying on, `left` holds the longest piece up to each letter and `right` the longest one from each letter on. The two pieces of the best frame have a cut between them, and for this cut both numbers are at least as large as their lengths.',
      use: 'For strips of a few thousand letters, and to check the faster ways.',
      views: { strip: { type: 'row', label: 'strip', index: false }, left: { type: 'row', label: 'left: longest piece up to here', index: false }, right: { type: 'row', label: 'right: longest piece from here on', index: false } },
      *steps({ strip }) {
        const n = strip.length, reach = reachOf(strip), left = Array(n).fill(1), right = Array(n).fill(1)
        const draw = (tone = {}, l = {}, r = {}) => ({ strip: { cells: strip, tone }, left: { cells: [...left], tone: l }, right: { cells: [...right], tone: r } })
        yield { at: 'begin', say: 'Each letter alone is a piece of length 1. So both rows begin with 1 everywhere.', vars: {}, ...draw() }
        for (let c = 0; c < n; c++) {
          const k = reach[c], grown = range(1, k + 1), edge = c === 0 || c === n - 1
          grown.forEach((j) => { left[c + j] = Math.max(left[c + j], 2 * j + 1); right[c - j] = Math.max(right[c - j], 2 * j + 1) })
          const say = k ? `Around letter ${c + 1}, the ${strip[c]}: ${listed(grown.map((j) => `“${strip.slice(c - j, c + j + 1)}”`))}. Note each length at its last letter in left, and at its first one in right.`
            : edge ? `Letter ${c + 1} stands at the ${c ? 'end' : 'beginning'} of the strip. No piece can grow around it.` : `Around letter ${c + 1}, the ${strip[c]}: the neighbours ${strip[c - 1]} and ${strip[c + 1]} differ, so nothing grows.`
          yield { at: ['middle', ...(k ? ['note'] : [])], say, vars: {}, ...draw({ now: [c], good: range(c - k, c + k + 1).filter((j) => j !== c), ...(k || edge ? {} : { bad: [c - 1, c + 1] }) }, { good: grown.map((j) => c + j) }, { good: grown.map((j) => c - j) }) }
        }
        const was = [[...left], [...right]], L = bestUpTo(strip), R = bestFrom(strip)
        range(0, n).forEach((i) => { left[i] = size(L[i]); right[i] = size(R[i]) })
        yield { at: 'carry', say: 'A piece that ends earlier is allowed too. Carry larger numbers on: in left to the right, in right to the left.', vars: {}, ...draw({}, { now: range(0, n).filter((i) => left[i] !== was[0][i]) }, { now: range(0, n).filter((i) => right[i] !== was[1][i]) }) }
        let best = 0
        for (const { i, a, b, product } of cutsOf(strip)) {
          const better = product > best
          best = Math.max(best, product)
          yield { at: 'cut', say: `Cut behind letter ${i + 1}: ${size(a)} on the left, ${size(b)} on the right, so ${product}.${better && i ? ' That is better than before.' : ''}`, vars: { best }, ...draw({ good: cells(a), pair: cells(b) }, { good: [i] }, { pair: [i + 1] }) }
        }
        yield { at: 'end', say: `All cuts are tried. The largest area is ${best}.`, vars: { best }, ...draw() }
        return best
      },
      code: {
        python: `
def largest_frame(strip):
    n = len(strip)                                       #@ begin
    left = [1] * n                                       #@ begin
    right = [1] * n                                      #@ begin
    for mid in range(n):                                 #@ middle
        k = 1                                            #@ middle
        while mid - k >= 0 and mid + k < n and strip[mid - k] == strip[mid + k]:   #@ middle
            left[mid + k] = max(left[mid + k], 2 * k + 1)      #@ note
            right[mid - k] = max(right[mid - k], 2 * k + 1)    #@ note
            k += 1                                       #@ note
    for i in range(1, n):                                #@ carry
        left[i] = max(left[i], left[i - 1])              #@ carry
    for i in range(n - 2, -1, -1):                       #@ carry
        right[i] = max(right[i], right[i + 1])           #@ carry
    best = 0
    for i in range(n - 1):                               #@ cut
        best = max(best, left[i] * right[i + 1])         #@ cut
    return best                                          #@ end
`,
        js: `
function largestFrame(strip) {
  const n = strip.length;                                //@ begin
  const left = new Array(n).fill(1);                     //@ begin
  const right = new Array(n).fill(1);                    //@ begin
  for (let mid = 0; mid < n; mid++) {                    //@ middle
    let k = 1;                                           //@ middle
    while (mid - k >= 0 && mid + k < n && strip[mid - k] === strip[mid + k]) { //@ middle
      left[mid + k] = Math.max(left[mid + k], 2 * k + 1);      //@ note
      right[mid - k] = Math.max(right[mid - k], 2 * k + 1);    //@ note
      k++;                                               //@ note
    }
  }
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);  //@ carry
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);      //@ carry
  let best = 0;
  for (let i = 0; i + 1 < n; i++) {                      //@ cut
    best = Math.max(best, left[i] * right[i + 1]);       //@ cut
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestFrame(String strip) {
    int n = strip.length();                              //@ begin
    int[] left = new int[n], right = new int[n];         //@ begin
    Arrays.fill(left, 1);                                //@ begin
    Arrays.fill(right, 1);                               //@ begin
    for (int mid = 0; mid < n; mid++) {                  //@ middle
      int k = 1;                                         //@ middle
      while (mid - k >= 0 && mid + k < n                 //@ middle
          && strip.charAt(mid - k) == strip.charAt(mid + k)) { //@ middle
        left[mid + k] = Math.max(left[mid + k], 2 * k + 1);    //@ note
        right[mid - k] = Math.max(right[mid - k], 2 * k + 1);  //@ note
        k++;                                             //@ note
      }
    }
    for (int i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);      //@ carry
    for (int i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);    //@ carry
    long best = 0;
    for (int i = 0; i + 1 < n; i++) {                    //@ cut
      best = Math.max(best, (long) left[i] * right[i + 1]);    //@ cut
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long largestFrame(const string& strip) {
  int n = strip.size();                                  //@ begin
  vector<int> left(n, 1), right(n, 1);                   //@ begin
  for (int mid = 0; mid < n; mid++) {                    //@ middle
    int k = 1;                                           //@ middle
    while (mid - k >= 0 && mid + k < n && strip[mid - k] == strip[mid + k]) {  //@ middle
      left[mid + k] = max(left[mid + k], 2 * k + 1);     //@ note
      right[mid - k] = max(right[mid - k], 2 * k + 1);   //@ note
      k++;                                               //@ note
    }
  }
  for (int i = 1; i < n; i++) left[i] = max(left[i], left[i - 1]);       //@ carry
  for (int i = n - 2; i >= 0; i--) right[i] = max(right[i], right[i + 1]);     //@ carry
  long long best = 0;
  for (int i = 0; i + 1 < n; i++) {                      //@ cut
    best = max(best, (long long) left[i] * right[i + 1]);      //@ cut
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'let-the-longest-shrink',
      name: 'Note only the longest and let it shrink',
      time: 'O(n)', space: 'O(n)',
      cost: 'Finding the longest piece around all middles takes one walk, because each new comparison moves the right edge on. After that there are five walks over rows of n numbers.',
      idea: [
        'Find for each middle only how far its longest piece reaches. A well known walk does this in one go: inside a large palindrome the right half repeats the left half in mirrored order, so most numbers are already known.',
        'Note the longest piece of each middle at its last and at its first letter. The shorter ones around the same middle are not lost: a piece that ends one letter earlier is two letters shorter. So let the numbers in `left` shrink by two from each letter to the one before it, and keep the larger one. In `right` it goes the other way.',
        'Then carry the numbers on and try all cuts, as in the slow way.',
      ],
      right: 'Each odd palindrome is the longest one around its middle with some letters taken off at both ends. So its length arrives at its last letter when the numbers shrink, and nothing larger arrives there that is not a palindrome too. From there on both rows are the same as in the slow way.',
      use: 'When the reach of each middle is already known, or when you want to see each part by itself.',
      views: { strip: { type: 'row', label: 'strip', index: false }, reach: { type: 'row', label: 'mirrored letters on each side', index: false }, left: { type: 'row', label: 'left: longest piece up to here', index: false }, right: { type: 'row', label: 'right: longest piece from here on', index: false } },
      *steps({ strip }) {
        const n = strip.length, reach = reachOf(strip), left = Array(n).fill(1), right = Array(n).fill(1)
        const draw = (tone = {}, on = {}, l = {}, r = {}) => ({ strip: { cells: strip, tone }, reach: { cells: reach, tone: on }, left: { cells: [...left], tone: l }, right: { cells: [...right], tone: r } })
        const changed = (row, old) => range(0, n).filter((i) => row[i] !== old[i])
        const far = reach.indexOf(Math.max(...reach)), k = reach[far]
        yield { at: 'reach', say: `How far is the strip mirrored around each letter? ${k ? `The longest piece has letter ${far + 1} in the middle, with ${k === 1 ? '1 letter' : `${k} letters`} on each side.` : 'Here no letter has equal neighbours.'}`, vars: {}, ...draw({ now: [far], good: range(far - k, far + k + 1).filter((j) => j !== far) }, { now: [far] }) }
        let old = [[...left], [...right]]
        reach.forEach((x, c) => { left[c + x] = Math.max(left[c + x], 2 * x + 1); right[c - x] = Math.max(right[c - x], 2 * x + 1) })
        yield { at: 'widest', say: 'Note the longest piece of each middle: in left at its last letter, in right at its first one. All other places keep 1.', vars: {}, ...draw({}, {}, { now: changed(left, old[0]) }, { now: changed(right, old[1]) }) }
        old = [[...left], [...right]]
        for (let i = n - 2; i >= 0; i--) left[i] = Math.max(left[i], left[i + 1] - 2)
        yield { at: 'shrink', say: `Let left shrink: go from the last letter to the first, and take the number behind minus 2 if it is larger. ${changed(left, old[0]).length ? 'Shorter pieces get their places.' : 'Here nothing changes.'}`, vars: {}, ...draw({}, {}, { now: changed(left, old[0]) }) }
        for (let i = 1; i < n; i++) right[i] = Math.max(right[i], right[i - 1] - 2)
        yield { at: 'mirror', say: `The same in right, from the first letter to the last: a piece that begins one letter later is two shorter. ${changed(right, old[1]).length ? '' : 'Nothing changes.'}`.trim(), vars: {}, ...draw({}, {}, {}, { now: changed(right, old[1]) }) }
        old = [[...left], [...right]]
        const L = bestUpTo(strip), R = bestFrom(strip)
        range(0, n).forEach((i) => { left[i] = size(L[i]); right[i] = size(R[i]) })
        yield { at: 'carry', say: 'Now carry the numbers on, as a piece may also end earlier or begin later: left to the right, right to the left.', vars: {}, ...draw({}, {}, { now: changed(left, old[0]) }, { now: changed(right, old[1]) }) }
        let best = 0
        for (const { i, a, b, product } of cutsOf(strip)) {
          best = Math.max(best, product)
          yield { at: 'cut', say: `Behind letter ${i + 1}: ${size(a)} × ${size(b)} = ${product}.`, vars: { best }, ...draw({ good: cells(a), pair: cells(b) }, {}, { good: [i] }, { pair: [i + 1] }) }
        }
        yield { at: 'end', say: `The best cut gives ${best}.`, vars: { best }, ...draw() }
        return best
      },
      code: {
        python: `
def mirrored(strip):
    n = len(strip)
    reach = [0] * n
    middle = edge = 0
    for mid in range(n):
        k = min(edge - mid, reach[2 * middle - mid]) if mid <= edge else 0
        while mid - k > 0 and mid + k + 1 < n and strip[mid - k - 1] == strip[mid + k + 1]:
            k += 1
        reach[mid] = k
        if mid + k > edge:
            middle, edge = mid, mid + k
    return reach

def largest_frame(strip):
    n = len(strip)
    reach = mirrored(strip)                              #@ reach
    left, right = [1] * n, [1] * n                       #@ widest
    for mid, k in enumerate(reach):                      #@ widest
        left[mid + k] = max(left[mid + k], 2 * k + 1)    #@ widest
        right[mid - k] = max(right[mid - k], 2 * k + 1)  #@ widest
    for i in range(n - 2, -1, -1):                       #@ shrink
        left[i] = max(left[i], left[i + 1] - 2)          #@ shrink
    for i in range(1, n):                                #@ mirror
        right[i] = max(right[i], right[i - 1] - 2)       #@ mirror
    for i in range(1, n):                                #@ carry
        left[i] = max(left[i], left[i - 1])              #@ carry
    for i in range(n - 2, -1, -1):                       #@ carry
        right[i] = max(right[i], right[i + 1])           #@ carry
    best = 0
    for i in range(n - 1):                               #@ cut
        best = max(best, left[i] * right[i + 1])         #@ cut
    return best                                          #@ end
`,
        js: `
function mirrored(strip) {
  const n = strip.length, reach = new Array(n).fill(0);
  let middle = 0, edge = 0;
  for (let mid = 0; mid < n; mid++) {
    let k = mid <= edge ? Math.min(edge - mid, reach[2 * middle - mid]) : 0;
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) k++;
    reach[mid] = k;
    if (mid + k > edge) {
      middle = mid;
      edge = mid + k;
    }
  }
  return reach;
}

function largestFrame(strip) {
  const n = strip.length;
  const reach = mirrored(strip);                         //@ reach
  const left = new Array(n).fill(1), right = new Array(n).fill(1); //@ widest
  for (let mid = 0; mid < n; mid++) {                    //@ widest
    const k = reach[mid];                                //@ widest
    left[mid + k] = Math.max(left[mid + k], 2 * k + 1);  //@ widest
    right[mid - k] = Math.max(right[mid - k], 2 * k + 1);      //@ widest
  }
  for (let i = n - 2; i >= 0; i--) left[i] = Math.max(left[i], left[i + 1] - 2);     //@ shrink
  for (let i = 1; i < n; i++) right[i] = Math.max(right[i], right[i - 1] - 2); //@ mirror
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);  //@ carry
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);      //@ carry
  let best = 0;
  for (let i = 0; i + 1 < n; i++) {                      //@ cut
    best = Math.max(best, left[i] * right[i + 1]);       //@ cut
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mirrored(String strip) {
    int n = strip.length(), middle = 0, edge = 0;
    int[] reach = new int[n];
    for (int mid = 0; mid < n; mid++) {
      int k = mid <= edge ? Math.min(edge - mid, reach[2 * middle - mid]) : 0;
      while (mid - k > 0 && mid + k + 1 < n
          && strip.charAt(mid - k - 1) == strip.charAt(mid + k + 1)) k++;
      reach[mid] = k;
      if (mid + k > edge) {
        middle = mid;
        edge = mid + k;
      }
    }
    return reach;
  }

  static long largestFrame(String strip) {
    int n = strip.length();
    int[] reach = mirrored(strip);                       //@ reach
    int[] left = new int[n], right = new int[n];         //@ widest
    Arrays.fill(left, 1);                                //@ widest
    Arrays.fill(right, 1);                               //@ widest
    for (int mid = 0; mid < n; mid++) {                  //@ widest
      int k = reach[mid];                                //@ widest
      left[mid + k] = Math.max(left[mid + k], 2 * k + 1);      //@ widest
      right[mid - k] = Math.max(right[mid - k], 2 * k + 1);    //@ widest
    }
    for (int i = n - 2; i >= 0; i--) left[i] = Math.max(left[i], left[i + 1] - 2);   //@ shrink
    for (int i = 1; i < n; i++) right[i] = Math.max(right[i], right[i - 1] - 2);     //@ mirror
    for (int i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);      //@ carry
    for (int i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);    //@ carry
    long best = 0;
    for (int i = 0; i + 1 < n; i++) {                    //@ cut
      best = Math.max(best, (long) left[i] * right[i + 1]);    //@ cut
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> mirrored(const string& strip) {
  int n = strip.size(), middle = 0, edge = 0;
  vector<int> reach(n, 0);
  for (int mid = 0; mid < n; mid++) {
    int k = mid <= edge ? min(edge - mid, reach[2 * middle - mid]) : 0;
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] == strip[mid + k + 1]) k++;
    reach[mid] = k;
    if (mid + k > edge) {
      middle = mid;
      edge = mid + k;
    }
  }
  return reach;
}

long long largestFrame(const string& strip) {
  int n = strip.size();
  vector<int> reach = mirrored(strip);                   //@ reach
  vector<int> left(n, 1), right(n, 1);                   //@ widest
  for (int mid = 0; mid < n; mid++) {                    //@ widest
    int k = reach[mid];                                  //@ widest
    left[mid + k] = max(left[mid + k], 2 * k + 1);       //@ widest
    right[mid - k] = max(right[mid - k], 2 * k + 1);     //@ widest
  }
  for (int i = n - 2; i >= 0; i--) left[i] = max(left[i], left[i + 1] - 2);    //@ shrink
  for (int i = 1; i < n; i++) right[i] = max(right[i], right[i - 1] - 2);      //@ mirror
  for (int i = 1; i < n; i++) left[i] = max(left[i], left[i - 1]);       //@ carry
  for (int i = n - 2; i >= 0; i--) right[i] = max(right[i], right[i + 1]);     //@ carry
  long long best = 0;
  for (int i = 0; i + 1 < n; i++) {                      //@ cut
    best = max(best, (long long) left[i] * right[i + 1]);      //@ cut
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'note-when-the-edge-moves',
      name: 'Note a length whenever the edge moves on',
      time: 'O(n)', space: 'O(n)',
      cost: 'The edge only moves to the right, by one letter with each successful comparison. So there are at most n of them, and one that fails for each middle. The walk is made twice, once on the strip turned round.',
      idea: [
        'Go through the middles from left to right, and remember how far any palindrome has reached so far: the edge. Several palindromes may end at the same letter, and the longest of them has its middle furthest to the left. That is exactly the one that gets there first.',
        'So whenever the edge moves on to a letter, the piece that moves it is the longest one that ends there. Note its length at once. Nothing has to be grown a second time: what lies inside an earlier palindrome is read from its other half.',
        'Do the same with the strip turned round, and you have the longest pieces that begin at each letter. Then try all cuts.',
      ],
      right: 'A middle inside the last large palindrome can only grow when the piece known from the other half touches the edge. So each step of growing moves the edge, and no letter is passed without a note. An earlier middle would have reached the letter before, so the noted length is the largest for this end.',
      use: 'When the best piece for each end is needed and not the best one for each middle. The notes are made in the order of the strip, letter by letter.',
      views: { strip: { type: 'row', label: 'strip', index: false }, left: { type: 'row', label: 'longest piece up to here', index: false }, right: { type: 'row', label: 'longest piece from here on', index: false } },
      *steps({ strip }) {
        const n = strip.length, reach = Array(n).fill(0), left = Array(n).fill(1), L = bestUpTo(strip), R = bestFrom(strip)
        let middle = 0, edge = 0, right = Array(n).fill('')
        const draw = (tone = {}, l = {}, r = {}, known = n) => ({ strip: { cells: strip, tone }, left: { cells: left.map((x, i) => (i < known ? x : '')), tone: l }, right: { cells: [...right], tone: r } })
        yield { at: 'begin', say: 'The first letter alone is a piece of 1. So the edge is at letter 1. Now take the middles one after the other.', vars: {}, ...draw({ now: [0] }, { now: [0] }, {}, 1) }
        for (let c = 1; c < n; c++) {
          const jump = c > edge, from = middle
          if (jump) middle = edge = c
          let k = Math.min(edge - c, reach[2 * middle - c])
          const k0 = k, ends = []
          while (c - k > 0 && c + k + 1 < n && strip[c - k - 1] === strip[c + k + 1]) { k++; middle = c; edge = c + k; left[edge] = 2 * k + 1; ends.push(edge) }
          reach[c] = k
          const start = jump ? `Letter ${c + 1} lies behind the edge, so begin with the ${strip[c]} alone.` : `Around letter ${c + 1} the other half of the palindrome around letter ${from + 1} already shows ${2 * k0 + 1}.`
          const grown = ends.length ? ` It grows to “${strip.slice(c - k, c + k + 1)}”. Note ${listed(ends.map((e) => left[e]))} where the edge arrives.` : ' It does not grow.'
          yield { at: ['middle', ...(jump ? ['jump'] : []), 'take', ...(ends.length ? ['grow'] : []), 'keep'], say: start + grown, vars: {}, ...draw({ now: [c], good: range(c - k, c + k + 1).filter((j) => j !== c) }, ends.length ? { good: ends } : jump ? { now: [c] } : {}, {}, edge + 1) }
        }
        const old = [...left]
        range(0, n).forEach((i) => { left[i] = size(L[i]) })
        yield { at: 'carry', say: 'Carry the numbers on to the right, since a piece may also end earlier.', vars: {}, ...draw({}, { now: range(0, n).filter((i) => left[i] !== old[i]) }) }
        right = R.map(size)
        yield { at: 'right', say: 'The same walk over the strip turned round gives the longest piece from each letter on.', vars: {}, ...draw({}, {}, { now: range(0, n) }) }
        const cuts = cutsOf(strip), best = Math.max(...cuts.map((x) => x.product)), { i, a, b } = cuts.find((x) => x.product === best)
        yield { at: 'cut', say: `Try each cut. The best one is behind letter ${i + 1}: “${strip.slice(a[0], a[1] + 1)}” and “${strip.slice(b[0], b[1] + 1)}”, ${size(a)} × ${size(b)} = ${best}.`, vars: { best }, ...draw({ good: cells(a), pair: cells(b) }, { good: [i] }, { pair: [i + 1] }) }
        yield { at: 'end', say: `Return ${best}.`, vars: { best }, ...draw({ good: cells(a), pair: cells(b) }) }
        return best
      },
      code: {
        python: `
def longest_up_to(strip):
    n = len(strip)
    reach = [0] * n                                      #@ begin
    longest = [1] * n                                    #@ begin
    middle = edge = 0                                    #@ begin
    for mid in range(1, n):                              #@ middle
        if mid > edge:                                   #@ middle
            middle = edge = mid                          #@ jump
        k = min(edge - mid, reach[2 * middle - mid])     #@ take
        while mid - k > 0 and mid + k + 1 < n and strip[mid - k - 1] == strip[mid + k + 1]:    #@ take
            k += 1                                       #@ grow
            middle, edge = mid, mid + k                  #@ grow
            longest[edge] = 2 * k + 1                    #@ grow
        reach[mid] = k                                   #@ keep
    for i in range(1, n):                                #@ carry
        longest[i] = max(longest[i], longest[i - 1])     #@ carry
    return longest

def largest_frame(strip):
    n = len(strip)
    left = longest_up_to(strip)
    right = longest_up_to(strip[::-1])                   #@ right
    right.reverse()                                      #@ right
    best = 0
    for i in range(n - 1):                               #@ cut
        best = max(best, left[i] * right[i + 1])         #@ cut
    return best                                          #@ end
`,
        js: `
function longestUpTo(strip) {
  const n = strip.length;
  const reach = new Array(n).fill(0);                    //@ begin
  const longest = new Array(n).fill(1);                  //@ begin
  let middle = 0, edge = 0;                              //@ begin
  for (let mid = 1; mid < n; mid++) {                    //@ middle
    if (mid > edge) middle = edge = mid;                 //@ middle jump
    let k = Math.min(edge - mid, reach[2 * middle - mid]);     //@ take
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {  //@ take
      k++;                                               //@ grow
      middle = mid;                                      //@ grow
      edge = mid + k;                                    //@ grow
      longest[edge] = 2 * k + 1;                         //@ grow
    }
    reach[mid] = k;                                      //@ keep
  }
  for (let i = 1; i < n; i++) {                          //@ carry
    longest[i] = Math.max(longest[i], longest[i - 1]);   //@ carry
  }
  return longest;
}

function largestFrame(strip) {
  const left = longestUpTo([...strip]);
  const right = longestUpTo([...strip].reverse()).reverse();   //@ right
  let best = 0;
  for (let i = 0; i + 1 < strip.length; i++) {           //@ cut
    best = Math.max(best, left[i] * right[i + 1]);       //@ cut
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestUpTo(String strip) {
    int n = strip.length();
    int[] reach = new int[n], longest = new int[n];      //@ begin
    Arrays.fill(longest, 1);                             //@ begin
    int middle = 0, edge = 0;                            //@ begin
    for (int mid = 1; mid < n; mid++) {                  //@ middle
      if (mid > edge) middle = edge = mid;               //@ middle jump
      int k = Math.min(edge - mid, reach[2 * middle - mid]);   //@ take
      while (mid - k > 0 && mid + k + 1 < n              //@ take
          && strip.charAt(mid - k - 1) == strip.charAt(mid + k + 1)) {   //@ take
        k++;                                             //@ grow
        middle = mid;                                    //@ grow
        edge = mid + k;                                  //@ grow
        longest[edge] = 2 * k + 1;                       //@ grow
      }
      reach[mid] = k;                                    //@ keep
    }
    for (int i = 1; i < n; i++) {                        //@ carry
      longest[i] = Math.max(longest[i], longest[i - 1]); //@ carry
    }
    return longest;
  }

  static long largestFrame(String strip) {
    int n = strip.length();
    int[] left = longestUpTo(strip);
    int[] turned = longestUpTo(new StringBuilder(strip).reverse().toString()); //@ right
    long best = 0;
    for (int i = 0; i + 1 < n; i++) {                    //@ cut
      best = Math.max(best, (long) left[i] * turned[n - 2 - i]);     //@ cut
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> longestUpTo(const string& strip) {
  int n = strip.size();
  vector<int> reach(n, 0), longest(n, 1);                //@ begin
  int middle = 0, edge = 0;                              //@ begin
  for (int mid = 1; mid < n; mid++) {                    //@ middle
    if (mid > edge) middle = edge = mid;                 //@ middle jump
    int k = min(edge - mid, reach[2 * middle - mid]);    //@ take
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] == strip[mid + k + 1]) {   //@ take
      k++;                                               //@ grow
      middle = mid;                                      //@ grow
      edge = mid + k;                                    //@ grow
      longest[edge] = 2 * k + 1;                         //@ grow
    }
    reach[mid] = k;                                      //@ keep
  }
  for (int i = 1; i < n; i++) {                          //@ carry
    longest[i] = max(longest[i], longest[i - 1]);        //@ carry
  }
  return longest;
}

long long largestFrame(const string& strip) {
  int n = strip.size();
  vector<int> left = longestUpTo(strip);
  vector<int> right = longestUpTo(string(strip.rbegin(), strip.rend())); //@ right
  reverse(right.begin(), right.end());                   //@ right
  long long best = 0;
  for (int i = 0; i + 1 < n; i++) {                      //@ cut
    best = max(best, (long long) left[i] * right[i + 1]);      //@ cut
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the longest piece first',
      js: `
function longestUpTo(strip) {
  const n = strip.length, reach = new Array(n).fill(0), longest = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      longest[edge] = 2 * k + 1;
    }
    reach[mid] = k;
  }
  return longest;
}

function largestFrame(strip) {
  const ends = longestUpTo([...strip]);
  let long = 0, last = 0;
  for (let i = 0; i < ends.length; i++) if (ends[i] > long) [long, last] = [ends[i], i];
  const front = longestUpTo([...strip].slice(0, last - long + 1));
  const back = longestUpTo([...strip].slice(last + 1));
  let other = 0;
  for (const x of front) other = Math.max(other, x);
  for (const x of back) other = Math.max(other, x);
  return long * other;
}
`,
    },
    {
      name: 'Knows only the longest piece around each middle',
      js: `
function largestFrame(strip) {
  const n = strip.length, reach = new Array(n).fill(0);
  const left = new Array(n).fill(1), right = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 0; mid < n; mid++) {
    let k = mid <= edge ? Math.min(edge - mid, reach[2 * middle - mid]) : 0;
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) k++;
    reach[mid] = k;
    if (mid + k > edge) [middle, edge] = [mid, mid + k];
    left[mid + k] = Math.max(left[mid + k], 2 * k + 1);
    right[mid - k] = Math.max(right[mid - k], 2 * k + 1);
  }
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);
  let best = 0;
  for (let i = 0; i + 1 < n; i++) best = Math.max(best, left[i] * right[i + 1]);
  return best;
}
`,
    },
    {
      name: 'Lets both pieces share a letter',
      js: `
function longestUpTo(strip) {
  const n = strip.length, reach = new Array(n).fill(0), longest = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      longest[edge] = 2 * k + 1;
    }
    reach[mid] = k;
  }
  for (let i = 1; i < n; i++) longest[i] = Math.max(longest[i], longest[i - 1]);
  return longest;
}

function largestFrame(strip) {
  const left = longestUpTo([...strip]), right = longestUpTo([...strip].reverse()).reverse();
  let best = 1;
  for (let i = 1; i + 1 < strip.length; i++) best = Math.max(best, left[i] * right[i]);
  return best;
}
`,
    },
    {
      name: 'Allows even lengths',
      js: `
function longestUpTo(strip) {
  const wide = ['.'];
  for (const letter of strip) wide.push(letter, '.');
  const n = wide.length, reach = new Array(n).fill(0), longest = new Array(strip.length).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && wide[mid - k - 1] === wide[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      if (edge % 2 === 1) longest[(edge - 1) / 2] = Math.max(longest[(edge - 1) / 2], k + 1);
    }
    reach[mid] = k;
  }
  for (let i = 1; i < strip.length; i++) longest[i] = Math.max(longest[i], longest[i - 1]);
  return longest;
}

function largestFrame(strip) {
  const left = longestUpTo([...strip]), right = longestUpTo([...strip].reverse()).reverse();
  let best = 0;
  for (let i = 0; i + 1 < strip.length; i++) best = Math.max(best, left[i] * right[i + 1]);
  return best;
}
`,
    },
    {
      name: 'Compares the sums of the lengths',
      js: `
function longestUpTo(strip) {
  const n = strip.length, reach = new Array(n).fill(0), longest = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      longest[edge] = 2 * k + 1;
    }
    reach[mid] = k;
  }
  for (let i = 1; i < n; i++) longest[i] = Math.max(longest[i], longest[i - 1]);
  return longest;
}

function largestFrame(strip) {
  const left = longestUpTo([...strip]), right = longestUpTo([...strip].reverse()).reverse();
  let sum = 0, area = 0;
  for (let i = 0; i + 1 < strip.length; i++) {
    if (left[i] + right[i + 1] > sum) {
      sum = left[i] + right[i + 1];
      area = left[i] * right[i + 1];
    }
  }
  return area;
}
`,
    },
    {
      name: 'Wants the pieces side by side',
      js: `
function endsAt(strip) {
  const n = strip.length, reach = new Array(n).fill(0), longest = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      longest[edge] = 2 * k + 1;
    }
    reach[mid] = k;
  }
  return longest;
}

function largestFrame(strip) {
  const left = endsAt([...strip]), right = endsAt([...strip].reverse()).reverse();
  let best = 0;
  for (let i = 0; i + 1 < strip.length; i++) best = Math.max(best, left[i] * right[i + 1]);
  return best;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function longestUpTo(strip) {
  const n = strip.length, reach = new Array(n).fill(0), longest = new Array(n).fill(1);
  let middle = 0, edge = 0;
  for (let mid = 1; mid < n; mid++) {
    if (mid > edge) middle = edge = mid;
    let k = Math.min(edge - mid, reach[2 * middle - mid]);
    while (mid - k > 0 && mid + k + 1 < n && strip[mid - k - 1] === strip[mid + k + 1]) {
      k++;
      middle = mid;
      edge = mid + k;
      longest[edge] = 2 * k + 1;
    }
    reach[mid] = k;
  }
  for (let i = 1; i < n; i++) longest[i] = Math.max(longest[i], longest[i - 1]);
  return longest;
}

function largestFrame(strip) {
  const left = longestUpTo([...strip]), right = longestUpTo([...strip].reverse()).reverse();
  let best = 0;
  for (let i = 0; i + 1 < strip.length; i++) best = Math.max(best, Math.imul(left[i], right[i + 1]));
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The longest piece first', text: 'The longest palindrome can lie right in the middle and leave no room. Two pieces of middling length are then better. It can even be the whole strip, and nothing is left for the other side.', wrong: 'Takes the longest piece first', shows: { strip: 'vxoxv' } },
    { title: 'The short ones inside are missing', text: 'For each middle there is not only its longest palindrome. Shorter ones around the same middle end earlier and leave room for the other piece. Without them the best pair is not seen.', wrong: 'Knows only the longest piece around each middle', shows: { strip: 'oxooxoox' } },
    { title: 'A cut lies between two letters', text: 'If the left piece may end at letter i, the right one must begin at letter i + 1 or later. With i in both rows a letter is used twice.', wrong: 'Lets both pieces share a letter', shows: { strip: 'oxoxo' } },
    { title: 'Forgetting to carry the numbers on', text: 'The best piece on the left does not have to end right at the cut. If you only take pieces that touch it, nothing may be left over between them, and good pairs are lost.', wrong: 'Wants the pieces side by side', shows: { strip: 'oxovwxwo' } },
    { title: 'The product is cut off', text: 'Both lengths fit into 32 bits, their product does not. In Java and C++ one of the two has to become a 64-bit number before they are multiplied, not afterwards.' },
  ],
  questions: [
    { q: 'Why may a cut be tried without knowing the pieces?', a: 'For each cut the two sides do not depend on each other. Whatever you take on the left, the best on the right stays the same. So the largest product for this cut is the product of the two best lengths.' },
    { q: 'How do I find the two pieces themselves?', a: 'Keep the last letter of the best piece next to each number in `left`, and carry it on together with the number. The first letter follows from the length. In `right` it works with the first letter. Then remember the best cut.' },
    { q: 'What changes if even lengths are allowed?', a: 'Put a dot between all letters and at both ends. Then each palindrome has a middle cell, a letter or a dot, and one walk finds them all. A reach of k cells in the wide strip is a palindrome of k letters.' },
    { q: 'Would the pair with the largest sum do as well?', a: 'No. Seven letters and one letter make a sum of 8 and an area of 7. Three and three make only 6, but the area is 9. With the same rows you can answer both questions, but each needs its own walk over the cuts.' },
  ],
  related: ['palindromes-around-every-middle', 'longest-palindrome-inside-a-text', 'count-palindromes-inside-a-text', 'longest-palindrome-from-a-beginning-and-an-ending', 'largest-stretch-with-one-left-out'],
}
