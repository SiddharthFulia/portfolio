const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const ABC = 'abcdefghijklmnopqrstuvwxyz'
const gridOf = (picture) => picture.map((row) => [...row])
// All places of a square with this side, as row and column
const block = (r, c, side, rows = side) => range(r, r + rows).flatMap((i) => range(c, c + side).map((j) => [i, j]))
const squareAt = (picture, r, c, side) => picture.slice(r, r + side).map((row) => row.slice(c, c + side)).join('/')
const starts = (n, side) => range(0, n - side + 1).flatMap((r) => range(0, n - side + 1).map((c) => [r, c]))
// The first square with this side that was there before, and where
function twin(picture, side) {
  const seen = new Map()
  for (const [r, c] of starts(picture.length, side)) { const key = squareAt(picture, r, c, side); if (seen.has(key)) return { first: seen.get(key), second: [r, c] }; seen.set(key, [r, c]) }
  return null
}
// Every different square gets the next number, in reading order
const numbersOf = (picture, side) => { const seen = new Map(), n = picture.length; return range(0, n - side + 1).map((r) => range(0, n - side + 1).map((c) => { const key = squareAt(picture, r, c, side); if (!seen.has(key)) seen.set(key, seen.size); return seen.get(key) })) }
// Fingerprints with three digits for the pictures, rolled again as long as two different squares would agree
function printsOf(picture) {
  const n = picture.length, P = 997
  for (let t = 1; ; t++) {
    const A = (31 + 74 * t) % P, B = (17 + 113 * t) % P, all = range(0, n + 1).map((side) => (side ? range(0, n - side + 1).map((r) => range(0, n - side + 1).map((c) => range(r, r + side).reduce((h, i) => (h * A + range(c, c + side).reduce((g, j) => (g * B + ABC.indexOf(picture[i][j]) + 1) % P, 0)) % P, 0))) : []))
    if (range(1, n).every((side) => new Set(all[side].flat()).size === new Set(numbersOf(picture, side).flat()).size)) return all
  }
}
const paint = (n, letter) => range(0, n).map((r) => range(0, n).map((c) => letter(r, c)).join(''))
// The wrong solutions that compare too little: each gets its own sum for a square
const careless = (weight, extra = '') => `
function copiedSide(picture) {
  const n = picture.length, P = 67108859;
  const letter = Array.from({ length: 26 }, (_, i) => (i * i * 7919 + i * 104729 + 15485863) % P);
  let side = 0;
  while (side + 1 < n) {
    const size = side + 1, seen = new Map(), power = [1];
    while (power.length < 2 * n) power.push((power.at(-1) * 48271) % P);
    let found = false;
    for (let r = 0; r + size <= n && !found; r++) {
      for (let c = 0; c + size <= n && !found; c++) {
        let sum = 0;
        for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) sum = (sum + letter[picture[r + i].charCodeAt(c + j) - 97] * power[${weight}]) % P;
        const old = seen.get(sum);
        if (old${extra}) found = true;
        if (!old) seen.set(sum, [r, c]);
      }
    }
    if (!found) break;
    side = size;
  }
  return side;
}
`

export default {
  rank: 2022,
  title: 'Largest picture that occurs twice',
  also: ['largest repeated submatrix', 'largest duplicate square in a matrix', 'two-dimensional rolling hash', 'copy-move detection'],
  level: 'very hard',
  sections: ['matrices', 'binary-search'],
  parts: { hashing: 'random-fingerprints', matrices: 'matrix-traversal', 'binary-search': 'on-the-answer' },
  tags: ['rolling hash', 'binary search', 'hash map', 'matrix', 'randomness'],
  topics: ['hash-tables', 'searching'],
  about: 'Somebody may have copied a part of a photo over another one. Find the largest square piece that is there twice.',

  task: [
    'A photo may be forged: to hide something, a part of it was copied and put over another place. The `picture` is a square of n rows with n small letters, one letter for the colour of each dot.',
    'Return the side of the largest square piece that stands at two different places of the picture, dot for dot the same. The two may overlap, but neither may be turned or mirrored.',
    'If not even a single colour is there twice, return 0.',
  ],
  call: {
    name: 'copiedSide',
    takes: { picture: { type: 'string[]', label: 'Rows of the picture', least: 1, upTo: 300, most: 6 } },
    gives: 'int',
    valid: ({ picture }) => (picture.some((row) => !/^[a-z]+$/.test(row) || row.length !== picture.length) ? 'Rows of the picture: only small letters from a to z, and as many in each row as there are rows.' : undefined),
  },
  examples: [
    { in: { picture: ['bybgbr', 'yggrbr', 'bygrby', 'rbrygg', 'bgbbyg', 'rbgrbr'] }, out: 3, why: 'The square with the rows ygg, byg and rbr begins in row 1 at column 0 and again in row 3 at column 3, both counted from 0. No square with side 4 is there twice.' },
    { in: { picture: ['sss', 'sss', 'sss'] }, out: 2, why: 'A square with side 2 fits at four places, and all look the same. They overlap, which is allowed. Side 3 has only one place.' },
    { in: { picture: ['tu', 'vw'] }, out: 0, why: 'Four different colours, so not even one dot is there twice.' },
  ],
  limits: [
    { is: '1 to 300 rows', so: 'That makes up to 90,000 dots and 4 billion pairs of places. Comparing at all of them is out of the question.' },
    { is: '26 letters', met: ({ picture }) => new Set(picture.join('')).size === 26, so: 'A few letters give many equal small squares, many letters nearly none. Both have to be quick.' },
  ],
  hints: [
    'If a square with side 10 is there twice, what about side 9? How many sides do you have to try then?',
    'For one side there are up to 90,000 squares. You want to know only whether two are equal. What could stand for a whole square, so that you need not compare its dots?',
    'For a row of letters a fingerprint of any piece follows from two beginnings. In a picture take the rectangles that begin at the top left corner. How many of them do you need for one square?',
  ],
  asks: {
    views: { picture: { type: 'grid', label: 'picture', look: 'map' } },
    *steps({ picture }) {
      const draw = (say, tone = {}) => ({ say, picture: { rows: gridOf(picture), top: range(0, 6).map(String), left: range(0, 6).map(String), tone } })
      yield draw('A picture with 6 rows of 6 dots. Each letter is a colour.')
      yield draw('This piece with side 2 is there twice: yg above by.', { good: block(1, 0, 2), pair: block(3, 3, 2) })
      yield draw('It can grow. With side 3 both are still the same, dot for dot.', { good: block(1, 0, 3), pair: block(3, 3, 3) })
      yield draw('Side 4 does not fit any more: the second one would stand out at the edge.', { good: block(1, 0, 3), bad: block(3, 3, 3) })
      yield draw('by above yg and yg above by hold the same letters, but not at the same places. That does not count.', { bad: [...block(0, 0, 2), ...block(3, 3, 2)] })
      yield draw('No larger pair is found anywhere, so the answer is 3.', { good: block(1, 0, 3), pair: block(3, 3, 3) })
    },
  },
  hidden: [
    { name: 'A single dot', in: { picture: ['q'] }, breaks: 'Returning 1 for a picture with one dot. It is there, but only once.' },
    { name: 'The second one overlaps', in: { picture: ['ababa', 'cdcdc', 'ababa', 'cdcdc', 'ababa'] }, breaks: 'Counting only copies that lie apart. The pattern comes back after two dots, so a square with side 3 meets itself.', catches: ['Wants the two to lie apart'] },
    { name: 'Rows in another order', in: { picture: ['abcx', 'defy', 'defz', 'abcw'] }, breaks: 'Adding up the rows without a weight for the row. abc above def is not def above abc.', catches: ['Forgets the order of the rows'] },
    { name: 'The same letters, mixed', in: { picture: ['abkl', 'cdmn', 'opdc', 'qrba'] }, breaks: 'Comparing only which letters are inside. a, b, c and d are in both corners, but at other places.', catches: ['Compares only which letters are inside'] },
    { name: 'Mirrored at the diagonal', in: { picture: ['abkl', 'cdmn', 'opac', 'qrbd'] }, breaks: 'Using one multiplier for rows and columns. Then ab above cd and ac above bd get the same fingerprint.', catches: ['Takes rows and columns for the same'] },
    { name: 'Long rows, no square', in: { picture: ['abcde', 'fghij', 'abcde', 'klmno', 'pqrst'] }, breaks: 'Looking at rows only. A row of five is there twice, but below it nothing agrees.', catches: ['Measures only rows'] },
    { name: 'Side three in the corners', in: { picture: ['aabxyz', 'bcaklm', 'cabnop', 'qrsaab', 'tuvbca', 'wdecab'] }, breaks: 'Doubling the side and stopping there. 2 works and 4 does not, and nobody asked about 3.', catches: ['Tries only sides that double'] },
    { name: 'Forty rows, two colours', size: 40, make: (r, n) => ({ picture: paint(n, () => r.pick(['a', 'b'])) }), breaks: 'Calling two squares equal because most of their dots agree. With two colours that happens all the time.', catches: ['Compares only which letters are inside', 'Takes rows and columns for the same'] },
    { name: 'Largest size, 26 colours', size: 300, make: (r, n) => ({ picture: paint(n, () => ABC[r.int(0, 25)]) }), breaks: 'Laying the picture over itself in every possible way. There are 180,000 ways, and nearly all show nothing.', catches: ['lay-over-itself'] },
    { name: 'Largest size, two colours', size: 300, make: (r, n) => ({ picture: paint(n, () => r.pick(['a', 'b'])) }), breaks: 'Trusting short fingerprints. 90,000 squares make 4 billion pairs, and with 32 bits about one of them agrees by accident.', catches: ['lay-over-itself'] },
    { name: 'Largest size, a large copy', size: 300, make: (r, n) => { const side = Math.floor(n * 0.47), top = r.int(0, n - 2 * side), left = r.int(0, n - side), rows = range(0, n).map(() => range(0, n).map(() => ABC[r.int(0, 25)])); for (const [i, j] of block(0, 0, side)) rows[n - side + i][n - side + j] = rows[top + i][left + j]; return { picture: rows.map((row) => row.join('')) } }, want: ({ picture }) => Math.floor(picture.length * 0.47), breaks: 'Trying one side after the other from 1 on. The copied piece has the side 141.', catches: ['lay-over-itself'] },
    { name: 'Largest size, slanting stripes', size: 300, make: (r, n) => { const stripes = r.list(2 * n, () => ABC[r.int(0, 25)]); return { picture: paint(n, (i, j) => stripes[i - j + n]) } }, want: ({ picture }) => picture.length - 1, breaks: 'Counting only copies that lie apart. One dot down and one to the right the whole picture meets itself.', catches: ['lay-over-itself'] },
    { name: 'Largest size, one colour', size: 300, make: (r, n) => ({ picture: paint(n, () => 'm') }), want: ({ picture }) => picture.length - 1, breaks: 'Comparing each square with all equal ones before it. Here all of them are equal.', catches: ['lay-over-itself'] },
  ],
  random: (r, n = 0) => { const letters = n ? [...ABC] : r.pick([['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd', 'e']]); return { picture: paint(n || r.int(1, 6), () => r.pick(letters)) } },
  worst: (n) => ({ picture: paint(n, (r, c) => ABC[(r * r * 3 + c * c * 7 + r * c * (r + 2 * c)) % 26]) }),

  approaches: [
    {
      id: 'lay-over-itself',
      name: 'Lay the picture over itself',
      time: 'O(n⁴)', space: 'O(n)',
      cost: 'There are about 2 · n² ways to shift one copy against the other, and on average a quarter of the n² dots overlap. For 40 rows that is a million looks, for 300 rows 4 billion.',
      idea: [
        'Two equal squares lie a certain way apart: so many rows down and so many columns to the side. Lay a second copy of the picture over the first one, shifted by just that much. Now both squares lie on top of each other, and every dot agrees.',
        'So go through all shifts and look for the largest square in which all dots agree. Row by row: if the dots agree here, the largest such square that ends here is one larger than the smallest of the three that end above, to the left and at the corner between.',
      ],
      right: 'Each pair of places belongs to one shift, and with it the two squares agree dot by dot. A square with side s ends at a dot only if the three smaller ones around it have at least s − 1, and if these do and the dot agrees, it is complete.',
      use: 'For small pictures, and when it also matters by how much the copy was moved. It is exact and needs only one row of numbers.',
      views: { picture: { type: 'grid', label: 'picture', look: 'map' }, agree: { type: 'grid', label: 'largest square that ends here' } },
      *steps({ picture }) {
        const n = picture.length
        const overlay = (down, right) => { const t = range(0, n - down).map(() => Array(n).fill(0)); let side = 0, end = null; for (let r = 0; r + down < n; r++) for (let c = Math.max(0, -right); c < Math.min(n, n - right); c++) if (picture[r][c] === picture[r + down][c + right]) { t[r][c] = 1 + (r && c ? Math.min(t[r - 1][c - 1], t[r - 1][c], t[r][c - 1]) : 0); if (t[r][c] > side) { side = t[r][c]; end = [r, c] } } return { t, side, end, right } }
        const draw = (t, tone = {}) => ({ rows: t, top: range(0, n).map(String), left: t.map((_, r) => `${r}`), tone })
        let best = 0, last = null
        yield { at: 'begin', say: 'Take a second copy of the picture and shift it. Rows and columns count from 0.', vars: { best }, picture: { rows: gridOf(picture), top: range(0, n).map(String), left: range(0, n).map(String) }, agree: draw(range(0, n).map(() => Array(n).fill(0))) }
        for (const down of range(0, n)) {
          const ways = range(down ? 1 - n : 1, n)
          if (!ways.length) continue
          const top = ways.map((right) => overlay(down, right)).reduce((a, b) => (b.side > a.side ? b : a)), { side, end, right, t } = top, better = side > best
          best = Math.max(best, side)
          const r = side ? end[0] - side + 1 : 0, c = side ? end[1] - side + 1 : 0, way = right ? `${Math.abs(right)} to the ${right > 0 ? 'right' : 'left'}` : 'the one straight down', low = down ? `Copy ${down === 1 ? '1 row' : `${down} rows`} lower` : 'Copy in the same rows'
          const shown = {
            picture: { rows: gridOf(picture), top: range(0, n).map(String), left: range(0, n).map(String), tone: side ? { good: block(r, c, side), pair: block(r + down, c + right, side).filter(([i, j]) => i < r || i >= r + side || j < c || j >= c + side) } : {} },
            agree: draw(t, side ? { good: block(r, c, side), now: [end] } : {}),
          }
          if (better || !last) last = shown
          yield {
            at: ['shift', ...(side ? ['same'] : []), ...(better ? ['best'] : [])], vars: { down, best },
            say: side ? `${low}: the best of ${ways.length} shifts is ${way}, where a square with side ${side} agrees. ${better ? 'That is the best so far' : `The best stays ${best}`}.` : `${low}: no dot agrees in any of the ${ways.length} shifts.`,
            ...shown,
          }
        }
        yield { at: 'end', say: `All shifts were tried. The largest side is ${best}.`, vars: { best }, ...(last ?? { picture: { rows: gridOf(picture), top: ['0'], left: ['0'] }, agree: draw([[0]]) }) }
        return best
      },
      code: {
        python: `
def copied_side(picture):
    n, best = len(picture), 0                      #@ begin
    for down in range(n):
        for right in range(1 - n if down else 1, n):       #@ shift
            first, last = max(0, -right), min(n, n - right)        #@ shift
            side = [0] * (n + 1)                   #@ shift
            for r in range(n - down):              #@ shift
                corner = 0                         #@ shift
                for c in range(first, last):       #@ shift
                    above = side[c + 1]            #@ shift
                    if picture[r][c] == picture[r + down][c + right]:      #@ shift
                        side[c + 1] = 1 + min(corner, above, side[c])      #@ same
                        if side[c + 1] > best:     #@ same
                            best = side[c + 1]     #@ best
                    else:
                        side[c + 1] = 0
                    corner = above                 #@ shift
    return best                                    #@ end
`,
        js: `
function copiedSide(picture) {
  const n = picture.length, { min, max } = Math;   //@ begin
  const dots = picture.map((row) => Uint8Array.from(row, (x) => x.charCodeAt(0))); //@ begin
  let best = 0;                                    //@ begin
  for (let down = 0; down < n; down++) {
    for (let right = down ? 1 - n : 1; right < n; right++) {       //@ shift
      const first = max(0, -right), last = min(n, n - right);      //@ shift
      const side = new Int32Array(n + 1);          //@ shift
      for (let r = 0; r + down < n; r++) {         //@ shift
        const one = dots[r], other = dots[r + down];       //@ shift
        let corner = 0;                            //@ shift
        for (let c = first; c < last; c++) {       //@ shift
          const above = side[c + 1];               //@ shift
          if (one[c] === other[c + right]) {       //@ shift
            side[c + 1] = 1 + min(corner, above, side[c]); //@ same
            if (side[c + 1] > best) best = side[c + 1];    //@ same best
          } else side[c + 1] = 0;
          corner = above;                          //@ shift
        }
      }
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int copiedSide(String[] picture) {
    int n = picture.length, best = 0;              //@ begin
    char[][] dots = new char[n][];                 //@ begin
    for (int r = 0; r < n; r++) dots[r] = picture[r].toCharArray();        //@ begin
    for (int down = 0; down < n; down++) {
      for (int right = down > 0 ? 1 - n : 1; right < n; right++) { //@ shift
        int first = Math.max(0, -right), last = Math.min(n, n - right);    //@ shift
        int[] side = new int[n + 1];               //@ shift
        for (int r = 0; r + down < n; r++) {       //@ shift
          int corner = 0;                          //@ shift
          for (int c = first; c < last; c++) {     //@ shift
            int above = side[c + 1];               //@ shift
            if (dots[r][c] == dots[r + down][c + right]) { //@ shift
              side[c + 1] = 1 + Math.min(corner, Math.min(above, side[c]));        //@ same
              if (side[c + 1] > best) best = side[c + 1];  //@ same best
            } else side[c + 1] = 0;
            corner = above;                        //@ shift
          }
        }
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int copiedSide(const vector<string>& picture) {
  int n = picture.size(), best = 0;                //@ begin
  for (int down = 0; down < n; down++) {
    for (int right = down ? 1 - n : 1; right < n; right++) {       //@ shift
      int first = max(0, -right), last = min(n, n - right);        //@ shift
      vector<int> side(n + 1);                     //@ shift
      for (int r = 0; r + down < n; r++) {         //@ shift
        int corner = 0;                            //@ shift
        for (int c = first; c < last; c++) {       //@ shift
          int above = side[c + 1];                 //@ shift
          if (picture[r][c] == picture[r + down][c + right]) {     //@ shift
            side[c + 1] = 1 + min({corner, above, side[c]});       //@ same
            if (side[c + 1] > best) best = side[c + 1];    //@ same best
          } else side[c + 1] = 0;
          corner = above;                          //@ shift
        }
      }
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'numbers-for-squares',
      name: 'Give equal squares equal numbers',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'Each side that is tried takes two rounds through a map with at most n² entries. Doubling tries log n sides, the halving afterwards as many again. For 300 rows that is up to 16 sides and below 2 million looks.',
      idea: [
        'Number the squares instead of comparing them: equal squares get the same number. For side 1 these are the letters.',
        'A square with side 2s consists of four with side s. First join the numbers of two neighbours to a pair and number the pairs, then do the same with two pairs, one below the other. Go on doubling until all numbers are different.',
        'The answer lies between the last side that worked and its double. Sides in between work in the same way, only that the four squares overlap. So halve the gap until nothing is left of it.',
      ],
      right: 'Two squares are equal exactly when the four squares that cover them are equal one by one, also if these overlap. So equal numbers mean equal squares, without any chance. And if a square is there twice, so is each smaller one inside it. That is why doubling and halving miss nothing.',
      use: 'When no doubt at all is allowed. The same numbering sorts all endings of a text.',
      views: { picture: { type: 'grid', label: 'picture', look: 'map' }, table: { type: 'grid', label: 'number of the square that begins here' }, sides: { type: 'row', label: 'sides: fits twice, or not', index: false } },
      *steps({ picture }) {
        const n = picture.length, sides = { good: [], bad: [] }
        const show = (side, tried) => {
          const t = numbersOf(picture, side), cells = t.flatMap((row, r) => row.map((x, c) => [x, r, c])), often = (x) => cells.filter((y) => y[0] === x).length, two = twin(picture, side)
          return {
            picture: { rows: gridOf(picture), top: range(0, n).map(String), left: range(0, n).map(String), tone: two ? { good: block(...two.first, side), pair: block(...two.second, side).filter(([i, j]) => !(i >= two.first[0] && i < two.first[0] + side && j >= two.first[1] && j < two.first[1] + side)) } : {} },
            table: { rows: t, top: range(0, t.length).map(String), left: range(0, t.length).map(String), tone: { good: cells.filter(([x]) => often(x) > 1).map(([, r, c]) => [r, c]) } },
            sides: { cells: range(1, n + 1), tone: { ...sides, now: tried ? [tried - 1] : [] } },
            kinds: new Set(t.flat()).size, places: t.length ** 2, two,
          }
        }
        const step = (at, say, shown, vars) => ({ at, say, vars, picture: shown.picture, table: shown.table, sides: { ...shown.sides, tone: { ...sides } } })
        let shown = show(1), side = 1
        ;(shown.two ? sides.good : sides.bad).push(0)
        if (n > 1) sides.bad.push(n - 1)
        yield step(['letters', ...(shown.two ? [] : ['none'])], `Side 1: number the letters as they come. ${shown.kinds === 1 ? 'There is 1 number' : `There are ${shown.kinds} numbers`} for ${shown.places === 1 ? '1 place' : `${shown.places} places`}${shown.two ? ', so some dot is there twice' : ', all are different. The answer is 0'}.`, shown, {})
        if (!shown.two) return 0
        yield step('first', 'Now double the side as long as some square is still there twice.', shown, { side })
        while (2 * side <= n) {
          const bigger = show(2 * side)
          if (!bigger.two) {
            if (!sides.bad.includes(2 * side - 1)) sides.bad.push(2 * side - 1)
            yield step(['double', 'stop'], `Side ${2 * side}: ${bigger.places === 1 ? 'the only square' : `all ${bigger.places} squares`} ${bigger.places === 1 ? 'has no partner' : 'get numbers of their own'}. So doubling ends here.`, bigger, { side })
            break
          }
          side *= 2; shown = bigger
          sides.good.push(...range(0, side).filter((i) => !sides.good.includes(i)))
          yield step(['double', 'keep'], `Side ${side}: four squares of side ${side / 2} make one. ${shown.kinds === 1 ? '1 number' : `${shown.kinds} numbers`} for ${shown.places} places, so one is there twice.`, shown, { side })
        }
        let low = side, high = Math.min(2 * side, n)
        yield step('between', high - low > 1 ? `The answer is at least ${low} and below ${high}. Try the sides in between.` : `The answer is at least ${low} and below ${high}, so nothing is left to try.`, shown, { low, high })
        while (high - low > 1) {
          const middle = (low + high) >> 1, tried = show(middle)
          if (tried.two) { low = middle; sides.good.push(...range(0, low).filter((i) => !sides.good.includes(i))); shown = tried } else { high = middle; sides.bad.push(middle - 1) }
          yield step(['middle', tried.two ? 'larger' : 'smaller'], `Side ${middle}: join squares of side ${side} that overlap. ${tried.kinds} numbers for ${tried.places} places, ${tried.two ? 'one is there twice' : 'so none is there twice'}.`, tried, { low, high })
        }
        yield step('end', `Side ${low} works and ${low + 1} does not. The answer is ${low}.`, shown, { low, high })
        return low
      },
      code: {
        python: `
def copied_side(picture):
    def numbered(rows):
        seen = {}
        table = [[seen.setdefault(x, len(seen)) for x in row] for row in rows]
        return table if len(seen) < len(table) * len(table[0]) else None   # None: all differ

    def joined(table, step):
        wide = numbered([list(zip(row, row[step:])) for row in table])
        return wide and numbered([list(zip(a, b)) for a, b in zip(wide, wide[step:])])

    n, table = len(picture), numbered(picture)     #@ letters
    if table is None:                              #@ letters
        return 0                                   #@ none
    side = 1                                       #@ first
    while 2 * side <= n:
        bigger = joined(table, side)               #@ double
        if bigger is None:                         #@ double
            break                                  #@ stop
        table, side = bigger, 2 * side             #@ keep
    low, high = side, min(2 * side, n)             #@ between
    while high - low > 1:
        middle = (low + high) // 2                 #@ middle
        if joined(table, middle - side):           #@ middle
            low = middle                           #@ larger
        else:
            high = middle                          #@ smaller
    return low                                     #@ end
`,
        js: `
function copiedSide(picture) {
  // Numbers the pairs of one[r][c] and other[r][c + step]; null when all of them differ
  const paired = (one, other, rows, many, step) => {
    const seen = new Map(), table = [];
    for (let r = 0; r < rows; r++) {
      const row = [], first = one[r], second = other[r];
      for (let c = 0; c < many; c++) {
        const pair = first[c] * 100000 + second[c + step];
        let number = seen.get(pair);
        if (number === undefined) {
          number = seen.size;
          seen.set(pair, number);
        }
        row.push(number);
      }
      table.push(row);
    }
    return seen.size < rows * many ? table : null;
  };
  const joined = (table, step) => {
    const many = table.length - step;
    const wide = paired(table, table, table.length, many, step);
    return wide && paired(wide, wide.slice(step), many, many, 0);
  };

  const n = picture.length;                        //@ letters
  const letters = picture.map((row) => Array.from(row, (x) => x.charCodeAt(0)));   //@ letters
  let table = paired(letters, letters, n, n, 0);   //@ letters
  if (!table) return 0;                            //@ letters none
  let side = 1;                                    //@ first
  while (2 * side <= n) {
    const bigger = joined(table, side);            //@ double
    if (!bigger) break;                            //@ double stop
    table = bigger;                                //@ keep
    side *= 2;                                     //@ keep
  }
  let low = side, high = Math.min(2 * side, n);    //@ between
  while (high - low > 1) {
    const middle = (low + high) >> 1;              //@ middle
    if (joined(table, middle - side)) low = middle;        //@ middle larger
    else high = middle;                            //@ smaller
  }
  return low;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[][] numbered(long[][] table) {
    Map<Long, Integer> seen = new HashMap<>();
    for (long[] row : table) {
      for (int c = 0; c < row.length; c++) {
        Integer old = seen.putIfAbsent(row[c], seen.size());
        row[c] = old == null ? seen.size() - 1 : old;
      }
    }
    return seen.size() < table.length * table[0].length ? table : null;    // null: all differ
  }

  static long[][] joined(long[][] table, int step) {
    int old = table.length, many = old - step;
    long[][] wide = new long[old][many], both = new long[many][many];
    for (int r = 0; r < old; r++) {
      for (int c = 0; c < many; c++) wide[r][c] = table[r][c] * 100000 + table[r][c + step];
    }
    if (numbered(wide) == null) return null;
    for (int r = 0; r < many; r++) {
      for (int c = 0; c < many; c++) both[r][c] = wide[r][c] * 100000 + wide[r + step][c];
    }
    return numbered(both);
  }

  static int copiedSide(String[] picture) {
    int n = picture.length;                        //@ letters
    long[][] letters = new long[n][n];             //@ letters
    for (int r = 0; r < n; r++) {                  //@ letters
      for (int c = 0; c < n; c++) letters[r][c] = picture[r].charAt(c);    //@ letters
    }
    long[][] table = numbered(letters);            //@ letters
    if (table == null) return 0;                   //@ letters none
    int side = 1;                                  //@ first
    while (2 * side <= n) {
      long[][] bigger = joined(table, side);       //@ double
      if (bigger == null) break;                   //@ double stop
      table = bigger;                              //@ keep
      side *= 2;                                   //@ keep
    }
    int low = side, high = Math.min(2 * side, n);  //@ between
    while (high - low > 1) {
      int middle = (low + high) / 2;               //@ middle
      if (joined(table, middle - side) != null) low = middle;      //@ middle larger
      else high = middle;                          //@ smaller
    }
    return low;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

using Table = vector<vector<long long>>;

// Empty when all numbers differ
Table numbered(Table table) {
  unordered_map<long long, int> seen;
  size_t places = table.size() * table[0].size();
  seen.reserve(places);
  for (auto& row : table) {
    for (auto& x : row) x = seen.emplace(x, (int)seen.size()).first->second;
  }
  return seen.size() < places ? table : Table();
}

Table joined(const Table& table, int step) {
  int old = table.size(), many = old - step;
  Table wide(old, vector<long long>(many)), both(many, vector<long long>(many));
  for (int r = 0; r < old; r++) {
    for (int c = 0; c < many; c++) wide[r][c] = table[r][c] * 100000 + table[r][c + step];
  }
  wide = numbered(wide);
  if (wide.empty()) return wide;
  for (int r = 0; r < many; r++) {
    for (int c = 0; c < many; c++) both[r][c] = wide[r][c] * 100000 + wide[r + step][c];
  }
  return numbered(both);
}

int copiedSide(const vector<string>& picture) {
  Table letters;                                   //@ letters
  for (auto& row : picture) letters.emplace_back(row.begin(), row.end());  //@ letters
  Table table = numbered(letters);                 //@ letters
  if (table.empty()) return 0;                     //@ letters none
  int n = picture.size(), side = 1;                //@ first
  while (2 * side <= n) {
    Table bigger = joined(table, side);            //@ double
    if (bigger.empty()) break;                     //@ double stop
    table = bigger;                                //@ keep
    side *= 2;                                     //@ keep
  }
  int low = side, high = min(2 * side, n);         //@ between
  while (high - low > 1) {
    int middle = (low + high) / 2;                 //@ middle
    if (!joined(table, middle - side).empty()) low = middle;       //@ middle larger
    else high = middle;                            //@ smaller
  }
  return low;                                      //@ end
}
`,
      },
    },
    {
      id: 'fingerprints-from-corners',
      name: 'Fingerprints from four corners, and halving',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'The table of rectangles takes one pass. Then about log n sides are tried, each with one fingerprint and one look into a map for at most n² squares. For 300 rows that is 9 sides and below 600,000 looks.',
      idea: [
        'If a side works, all smaller ones do too. So halve the range of sides, and ask for each one only: are two of these squares equal?',
        'Let a fingerprint stand for a square: read it like a number, with one random multiplier from column to column and another one from row to row. Work it out once for all rectangles that begin at the top left corner.',
        'Each square then follows from four of them: take the one that ends at its lower right corner, subtract the part above and the part to the left, and add the corner that was subtracted twice. Before subtracting, a part is multiplied so that its dots have the same weight in both.',
        'A map from fingerprint to place finds the partner. When two agree, compare the dots once to be sure.',
      ],
      right: 'Equal squares always have equal fingerprints, so no pair is overlooked. Different ones can agree only by chance, as the multipliers are random, and the comparison of the dots finds that out. And since a square that is there twice holds smaller ones that are there twice, the halving never turns to the wrong side.',
      use: 'The best way here. The table answers for every rectangle of the picture, so it also serves when other shapes are asked for.',
      views: { picture: { type: 'grid', label: 'picture', look: 'map' }, prints: { type: 'grid', label: 'fingerprint of the square that begins here' }, sides: { type: 'row', label: 'sides: fits twice, or not', index: false } },
      *steps({ picture }) {
        const n = picture.length, all = printsOf(picture), names = range(0, n).map(String)
        let low = 0, high = n
        const draw = (at, say, tone, prints, tried) => ({ at, say, vars: { low, high, ...(tried && { side: tried }) }, picture: { rows: gridOf(picture), top: names, left: names, tone }, prints: { top: names.slice(0, Math.max(1, prints.rows[0].length)), left: names.slice(0, prints.rows.length), ...prints }, sides: { cells: range(1, n + 1), tone: { good: range(0, low), bad: range(high - 1, n), now: tried ? [tried - 1] : [] } } })
        const blank = (side) => range(0, n - side + 1).map(() => Array(n - side + 1).fill(''))
        yield draw('table', `Work out the fingerprint of every rectangle that begins at the top left corner${n > 2 ? ', like this one' : ''}. Rows and columns count from 0.`, n > 2 ? { kept: block(0, 0, n - 1, n - 2) } : {}, { rows: blank(1) })
        yield draw('range', n > 1 ? `Side 0 always works, side ${n} never, because it has only one place. Halve what lies in between.` : 'Side 0 always works, side 1 has only one place. Nothing lies in between.', {}, { rows: blank(1) })
        let explained = false
        while (high - low > 1) {
          const side = (low + high) >> 1, two = twin(picture, side), many = n - side + 1, prints = all[side], rows = blank(side)
          if (!explained && side < n) {
            const r = many - 1, c = many - 1
            explained = true
            rows[r][c] = prints[r][c]
            yield draw(['middle', 'print'], `Side ${side}. A square is the large rectangle up to its end, without the part above and the part to the left. The corner was taken away twice, so add it once.`, { good: block(r, c, side), bad: [...block(0, c, side, r), ...block(r, 0, c, side)], kept: block(0, 0, c, r) }, { rows, tone: { now: [[r, c]] } }, side)
          }
          const upTo = two ? two.second : [many - 1, many - 1], known = prints.map((row, r) => row.map((x, c) => (r < upTo[0] || (r === upTo[0] && c <= upTo[1]) ? x : '')))
          if (two) {
            low = side
            const [r, c] = two.first, inside = ([i, j]) => i >= r && i < r + side && j >= c && j < c + side
            yield draw(['middle', 'print', 'larger'], `Side ${side}: ${prints[r][c]} comes a second time, and the dots agree as well. So ${side} works, try larger sides.`, { good: block(r, c, side), pair: block(...two.second, side).filter((x) => !inside(x)) }, { rows: known, tone: { good: [two.first, two.second] } }, side)
          } else {
            high = side
            yield draw(['middle', 'print', 'smaller'], `Side ${side}: ${many === 1 ? 'there is only one square' : `the fingerprints of all ${many * many} squares are different`}. So the answer is smaller.`, {}, { rows: known }, side)
          }
        }
        yield draw('end', low ? `Side ${low} works and side ${high} does not. The answer is ${low}.` : 'No side works. The answer is 0.', low ? { good: block(...twin(picture, low).first, low) } : {}, { rows: low ? all[low] : blank(1) })
        return low
      },
      code: {
        python: `
import random

def copied_side(picture):
    n, mod = len(picture), (1 << 61) - 1           #@ table
    down, right = random.randrange(1, mod), random.randrange(1, mod)       #@ table
    whole = [[0] * (n + 1)]                        #@ table
    for row in picture:                            #@ table
        line, h = [0], 0                           #@ table
        for c, x in enumerate(row):                #@ table
            h = (h * right + ord(x)) % mod         #@ table
            line.append((whole[-1][c + 1] * down + h) % mod)       #@ table
        whole.append(line)                         #@ table

    def twice(side):
        above, left, seen = pow(down, side, mod), pow(right, side, mod), {}
        both = above * left % mod
        for r in range(n - side + 1):
            top, low = whole[r], whole[r + side]
            for c, (a, b, d, e) in enumerate(zip(low[side:], top[side:], low, top)):       #@ print
                h = (a - b * above - d * left + e * both) % mod    #@ print
                if h in seen:                      #@ print
                    i, j = seen[h]
                    if all(picture[i + k][j:j + side] == picture[r + k][c:c + side]
                           for k in range(side)):
                        return True
                else:
                    seen[h] = (r, c)
        return False

    low, high = 0, n                               #@ range
    while high - low > 1:
        side = (low + high) // 2                   #@ middle
        if twice(side):                            #@ middle
            low = side                             #@ larger
        else:
            high = side                            #@ smaller
    return low                                     #@ end
`,
        js: `
function copiedSide(picture) {
  // Products have to stay below 2^53, so there are two fingerprints with 26 bits each
  const n = picture.length, mod = 67108859, { random, floor } = Math;      //@ table
  const tables = [0, 1].map(() => {                //@ table
    const down = 1 + floor(random() * (mod - 1)), right = 1 + floor(random() * (mod - 1)); //@ table
    const whole = [new Float64Array(n + 1)];       //@ table
    for (let r = 0; r < n; r++) {                  //@ table
      const line = new Float64Array(n + 1);        //@ table
      for (let c = 0, h = 0; c < n; c++) {         //@ table
        h = (h * right + picture[r].charCodeAt(c)) % mod;  //@ table
        line[c + 1] = (whole[r][c + 1] * down + h) % mod;  //@ table
      }
      whole.push(line);                            //@ table
    }
    return { down, right, whole };                 //@ table
  });
  const power = (x, k) => {
    let out = 1;
    while (k--) out = (out * x) % mod;
    return out;
  };
  const equal = (r, c, i, j, side) => {
    for (let k = 0; k < side; k++) {
      const one = picture[r + k].slice(c, c + side);
      if (one !== picture[i + k].slice(j, j + side)) return false;
    }
    return true;
  };
  const twice = (side) => {
    const ways = tables.map(({ down, right, whole }) => {
      const above = power(down, side), left = power(right, side);
      return { whole, above, left, both: (above * left) % mod };
    });
    const seen = new Map();
    for (let r = 0; r + side <= n; r++) {
      for (let c = 0; c + side <= n; c++) {
        let key = 0;                               //@ print
        for (const { whole, above, left, both } of ways) { //@ print
          const top = whole[r], low = whole[r + side];     //@ print
          const plus = (low[c + side] + top[c] * both) % mod;      //@ print
          const minus = (top[c + side] * above + low[c] * left) % mod;     //@ print
          key = key * mod + (plus - minus + mod) % mod;    //@ print
        }
        const old = seen.get(key);                 //@ print
        if (old === undefined) seen.set(key, r * n + c);
        else if (equal(floor(old / n), old % n, r, c, side)) return true;
      }
    }
    return false;
  };
  let low = 0, high = n;                           //@ range
  while (high - low > 1) {
    const side = (low + high) >> 1;                //@ middle
    if (twice(side)) low = side;                   //@ middle larger
    else high = side;                              //@ smaller
  }
  return low;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = (1L << 61) - 1;

  static long times(long a, long b) {
    long high = Math.multiplyHigh(a, b), low = a * b;
    return ((low & MOD) + (low >>> 61 | high << 3)) % MOD;
  }

  static boolean equal(String[] picture, int r, int c, int i, int j, int side) {
    for (int k = 0; k < side; k++) {
      if (!picture[r + k].regionMatches(c, picture[i + k], j, side)) return false;
    }
    return true;
  }

  static boolean twice(String[] picture, long[][] whole, long down, long right, int side) {
    int n = picture.length;
    long above = 1, left = 1;
    for (int k = 0; k < side; k++) {
      above = times(above, down);
      left = times(left, right);
    }
    long both = times(above, left);
    Map<Long, Integer> seen = new HashMap<>();
    for (int r = 0; r + side <= n; r++) {
      long[] top = whole[r], low = whole[r + side];
      for (int c = 0; c + side <= n; c++) {
        long plus = low[c + side] + times(top[c], both);   //@ print
        long minus = times(top[c + side], above) + times(low[c], left);    //@ print
        long h = (plus - minus + 2 * MOD) % MOD;   //@ print
        Integer old = seen.putIfAbsent(h, r * n + c);      //@ print
        if (old != null && equal(picture, old / n, old % n, r, c, side)) return true;      //@ print
      }
    }
    return false;
  }

  static int copiedSide(String[] picture) {
    int n = picture.length;                        //@ table
    SplittableRandom random = new SplittableRandom();      //@ table
    long down = random.nextLong(1, MOD), right = random.nextLong(1, MOD);  //@ table
    long[][] whole = new long[n + 1][n + 1];       //@ table
    for (int r = 0; r < n; r++) {                  //@ table
      long h = 0;                                  //@ table
      for (int c = 0; c < n; c++) {                //@ table
        h = (times(h, right) + picture[r].charAt(c)) % MOD;        //@ table
        whole[r + 1][c + 1] = (times(whole[r][c + 1], down) + h) % MOD;    //@ table
      }
    }
    int low = 0, high = n;                         //@ range
    while (high - low > 1) {
      int side = (low + high) / 2;                 //@ middle
      if (twice(picture, whole, down, right, side)) low = side;    //@ middle larger
      else high = side;                            //@ smaller
    }
    return low;                                    //@ end
  }
}
`,
        cpp: `
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

const long long MOD = (1LL << 61) - 1;
long long times(long long a, long long b) { return (__int128)a * b % MOD; }

int copiedSide(const vector<string>& picture) {
  int n = picture.size();                          //@ table
  mt19937_64 random(random_device{}());            //@ table
  long long down = 1 + random() % (MOD - 1), right = 1 + random() % (MOD - 1);     //@ table
  vector<vector<long long>> whole(n + 1, vector<long long>(n + 1));        //@ table
  for (int r = 0; r < n; r++) {                    //@ table
    long long h = 0;                               //@ table
    for (int c = 0; c < n; c++) {                  //@ table
      h = (times(h, right) + picture[r][c]) % MOD; //@ table
      whole[r + 1][c + 1] = (times(whole[r][c + 1], down) + h) % MOD;      //@ table
    }
  }
  auto equal = [&](int r, int c, int i, int j, int side) {
    for (int k = 0; k < side; k++) {
      if (picture[r + k].compare(c, side, picture[i + k], j, side)) return false;
    }
    return true;
  };
  auto twice = [&](int side) {
    long long above = 1, left = 1;
    for (int k = 0; k < side; k++) above = times(above, down), left = times(left, right);
    long long both = times(above, left);
    unordered_map<long long, int> seen;
    seen.reserve((n - side + 1) * (n - side + 1));
    for (int r = 0; r + side <= n; r++) {
      auto &top = whole[r], &low = whole[r + side];
      for (int c = 0; c + side <= n; c++) {
        long long plus = low[c + side] + times(top[c], both);      //@ print
        long long minus = times(top[c + side], above) + times(low[c], left);       //@ print
        long long h = (plus - minus + 2 * MOD) % MOD;      //@ print
        auto [old, fresh] = seen.emplace(h, r * n + c);    //@ print
        int place = old->second;
        if (!fresh && equal(place / n, place % n, r, c, side)) return true;
      }
    }
    return false;
  };
  int low = 0, high = n;                           //@ range
  while (high - low > 1) {
    int side = (low + high) / 2;                   //@ middle
    if (twice(side)) low = side;                   //@ middle larger
    else high = side;                              //@ smaller
  }
  return low;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Wants the two to lie apart', js: careless('i * n + j', ' && (r - old[0] >= size || Math.abs(c - old[1]) >= size)') },
    { name: 'Compares only which letters are inside', js: careless('0') },
    { name: 'Forgets the order of the rows', js: careless('j') },
    { name: 'Takes rows and columns for the same', js: careless('i + j') },
    {
      name: 'Measures only rows',
      js: `
function copiedSide(picture) {
  const n = picture.length;
  let side = 0;
  for (let size = 1; size <= n; size++) {
    const seen = new Set();
    let places = 0;
    for (const row of picture) for (let c = 0; c + size <= n; c++) { seen.add(row.slice(c, c + size)); places++; }
    if (seen.size < places) side = size;
  }
  return side;
}
`,
    },
    {
      name: 'Tries only sides that double',
      js: `
function copiedSide(picture) {
  const n = picture.length;
  let best = 0;
  for (let side = 1; side < n; side *= 2) {
    const seen = new Set();
    let places = 0;
    for (let r = 0; r + side <= n; r++) for (let c = 0; c + side <= n; c++) {
      let key = "";
      for (let i = 0; i < side; i++) key += picture[r + i].slice(c, c + side);
      seen.add(key);
      places++;
    }
    if (seen.size === places) break;
    best = side;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out copies that overlap', text: 'In a pattern the same square comes back after a dot or two, long before it has ended. Two places are different as soon as their corners are. Only the very same place does not count.', wrong: 'Wants the two to lie apart', shows: { picture: ['sss', 'sss', 'sss'] } },
    { title: 'A fingerprint without the row', text: 'If the sums of the rows are only added up, abc above def and def above abc look the same. Each row needs its own weight, as each column does.', wrong: 'Forgets the order of the rows', shows: { picture: ['abcx', 'defy', 'defz', 'abcw'] } },
    { title: 'One multiplier for both directions', text: 'With the same multiplier for rows and columns a dot only counts by row plus column. Then a square and its mirror image at the diagonal get one fingerprint. Roll two multipliers.', wrong: 'Takes rows and columns for the same', shows: { picture: ['abkl', 'cdmn', 'opac', 'qrbd'] } },
    { title: 'Comparing letters without their places', text: 'Two squares with the same number of each letter can look quite different. Sorting the dots or counting them is not enough.', wrong: 'Compares only which letters are inside', shows: { picture: ['abkl', 'cdmn', 'opdc', 'qrba'] } },
    { title: 'Stopping after the doubling', text: 'If side 2 works and side 4 does not, side 3 is still open. The gap between them has to be halved as well.', wrong: 'Tries only sides that double', shows: { picture: ['bybgbr', 'yggrbr', 'bygrby', 'rbrygg', 'bgbbyg', 'rbgrbr'] } },
  ],
  questions: [
    { q: 'Why may I halve the sides?', a: 'Because the sides that work have no gap. Cut one row and one column off a square that is there twice, and the smaller one is there twice too. So there is a last side that works, and halving finds it.' },
    { q: 'Why compare the dots when the fingerprints agree already?', a: 'For one side there are up to 4 billion pairs of squares. With 61 bits an accident is very unlikely, with 32 bits you have to expect one. The comparison costs at most one look per dot and makes each yes a sure one.' },
    { q: 'What if I need rectangles instead of squares?', a: 'For a fixed height you can halve the width, and the other way round. Trying all heights takes n times as long, so n³ · log n steps in all.' },
    { q: 'Where are the two places?', a: 'The map knows them: it keeps the place of each fingerprint. Return that one and the present one when the last side that worked was tried.' },
    { q: 'How would I find turned copies?', a: 'Work out a second table for the picture turned by a quarter, and look up its fingerprints among those of the first one. Three more tables cover all directions.' },
  ],
  related: ['longest-piece-that-occurs-twice', 'find-a-small-picture-in-a-large-one', 'are-two-pieces-of-a-text-equal', 'two-different-texts-with-one-fingerprint'],
}
