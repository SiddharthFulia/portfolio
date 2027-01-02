const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const block = (top, left, side, tall = side) => range(top, top + tall).flatMap((r) => range(left, left + side).map((c) => [r, c]))
const paint = (rows, cols, colour) => range(0, rows).map((r) => range(0, cols).map((c) => colour(r, c)).join(''))
const COLOURS = 'bgory'
// The square as it lies after half a turn
const turned = (cloth, top, left, side) => range(0, side).map((r) => range(0, side).map((c) => cloth[top + side - 1 - r][left + side - 1 - c]))
// Places inside the square whose colour is another one after the turn
const differ = (cloth, top, left, side) => { const other = turned(cloth, top, left, side); return block(0, 0, side).filter(([r, c]) => cloth[top + r][left + c] !== other[r][c]) }
const fits = (cloth, top, left, side) => top >= 0 && left >= 0 && top + side <= cloth.length && left + side <= cloth[0].length
// The centres of one line. Even lines go through a row, odd ones run between two rows
const centres = (u, cols) => range(0, 2 * cols - 1).filter((v) => v % 2 === u % 2)
const lineName = (u) => (u % 2 ? `between rows ${(u - 1) / 2} and ${(u + 1) / 2}` : `in row ${u / 2}`)
// Sums with small weights for the pictures, chosen anew until they tell the truth about every square of this cloth
function smallSums(cloth) {
  const P = 997, rows = cloth.length, cols = cloth[0].length
  for (let t = 0; ; t++) {
    const A = 5 + 7 * t, B = 3 + 11 * t, pow = (x, n) => range(0, n).reduce((list) => [...list, (list.at(-1) * x) % P], [1]), a = pow(A, rows), b = pow(B, cols)
    const sum = (r0, c0, r1, c1, back) => { let s = 0; for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) s = (s + (cloth[r].charCodeAt(c) - 96) * (back ? a[rows - 1 - r] * b[cols - 1 - c] : a[r] * b[c])) % P; return s }
    const ask = (top, left, side) => {
      const low = top + side, far = left + side
      return [false, true].map((back) => { const s = sum(top, left, low, far, back); return [sum(0, 0, low, far, back), sum(0, 0, top, far, back), sum(0, 0, low, left, back), sum(0, 0, top, left, back), s, (s * (back ? a[top] * b[left] : a[rows - low] * b[cols - far])) % P] })
    }
    const fair = range(2, Math.min(rows, cols) + 1).every((side) => range(0, rows - side + 1).every((top) => range(0, cols - side + 1).every((left) => { const [x, y] = ask(top, left, side); return (x[5] === y[5]) === !differ(cloth, top, left, side).length })))
    if (fair || t > 120) return { A, B, ask }
  }
}
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const CENTRES = (step = 'u++') => `
  let best = 1;
  for (let u = 0; u < 2 * rows - 1; ${step}) {
    for (let v = u % 2; v < 2 * cols - 1; v += 2) {
      for (let side = best + 1 + ((best + u + 1) % 2 ? 0 : 1); ; side += 2) {
        const top = (u - side + 1) / 2, left = (v - side + 1) / 2;
        if (top < 0 || left < 0 || top + side > rows || left + side > cols || !same(top, left, side)) break;
        best = side;
      }
    }
  }
  return best;`
const quick = ({ search = CENTRES(), mirror = false, factor = 'draw()' }) => `
function cushionSide(cloth) {
  const rows = cloth.length, cols = cloth[0].length, mod = 67108859;
  const draw = () => 1000 + Math.floor(Math.random() * 67000000);
  const checks = [0, 1].map(() => {
    const down = draw(), right = ${factor}, a = [1], b = [1];
    while (a.length < rows) a.push((a.at(-1) * down) % mod);
    while (b.length < cols) b.push((b.at(-1) * right) % mod);
    const sums = (x, y) => {
      const whole = [new Float64Array(cols + 1)];
      for (let r = 0; r < rows; r++) {
        const line = new Float64Array(cols + 1);
        for (let c = 0, h = 0; c < cols; c++) {
          h = (h + cloth[r].charCodeAt(c) * y[c]) % mod;
          line[c + 1] = (whole[r][c + 1] + x[r] * h) % mod;
        }
        whole.push(line);
      }
      return (top, left, low, far) => (whole[low][far] - whole[top][far] - whole[low][left] + whole[top][left] + 2 * mod) % mod;
    };
    const there = sums(a, b), back = sums(${mirror ? 'a' : '[...a].reverse()'}, [...b].reverse());
    return (top, left, side) => {
      const low = top + side, far = left + side;
      const one = (there(top, left, low, far) * ${mirror ? 'b[cols - far]' : '((a[rows - low] * b[cols - far]) % mod)'}) % mod;
      return one === (back(top, left, low, far) * ${mirror ? 'b[left]' : '((a[top] * b[left]) % mod)'}) % mod;
    };
  });
  const same = (top, left, side) => checks.every((check) => check(top, left, side));${search}
}
`

export default {
  rank: 24007,
  title: 'Largest square with both halves alike',
  also: ['largest centrally symmetric submatrix', 'square unchanged by a rotation of 180 degrees', 'two-dimensional palindrome', 'point symmetric square'],
  level: 'very hard',
  sections: ['hashing', 'strings'],
  parts: { matrices: 'rectangles', hashing: 'random-fingerprints', strings: 'palindromes' },
  tags: ['matrix', 'rolling hash', 'prefix sums', 'randomness'],
  topics: [],
  about: 'A cushion should look the same whichever way up it lies. Find the largest square of a printed cloth that does after half a turn.',

  task: [
    'A workshop cuts square cushion covers out of printed cloth. In `cloth` each text is one row of fields, and each small letter is the colour of a field.',
    'Nobody should have to look which way up a cushion lies. So after half a turn, when the top is at the bottom and the left is on the right, the cover has to show exactly the same picture as before.',
    'Cuts go only between the fields. Return the side of the largest square that looks the same after half a turn. A single field always does.',
  ],
  call: {
    name: 'cushionSide',
    takes: { cloth: { type: 'string[]', label: 'Rows of the cloth', least: 1, upTo: 500, most: 6 } },
    gives: 'int',
    valid({ cloth }) {
      const cols = cloth[0].length
      if (!cols || cloth.some((row) => row.length !== cols)) return 'Cloth: all rows need the same number of fields, at least one.'
      if (cols > 500) return 'Cloth: at most 500 fields in a row.'
      if (cloth.some((row) => /[^a-z]/.test(row))) return 'Cloth: use only small letters from a to z.'
    },
  },
  examples: [
    { in: { cloth: ['rybory', 'bbyrbb', 'rboyby', 'ybyobo', 'bbryby'] }, out: 4, why: 'The square with the rows byrb, boyb, byob and bryb. Turned by half a turn, its last row read backwards is the first one again. Side 5 fits at two places, and neither looks the same.' },
    { in: { cloth: ['goyrr', 'gyyoy', 'ogrry'] }, out: 3, why: 'The three columns on the right, with the rows yrr, yoy and rry. No square with side 2 looks the same here, and still one with side 3 does.' },
    { in: { cloth: ['gggg'] }, out: 1, why: 'The row reads the same in both directions, but a square of one row has only one field.' },
  ],
  limits: [
    { is: '1 to 500 rows', so: 'With 500 columns this makes 42 million squares. Even with a quick comparison there are too many to ask about each.' },
    { is: '1 to 500 fields in a row', met: ({ cloth }) => cloth[0].length === 500 && cloth.length === 500, so: 'Squares have nearly half a million centres. In a cloth of one colour the largest squares around them have 21 billion fields together.' },
  ],
  hints: [
    'Think of the centre of a square. If side 7 looks the same after half a turn, what about side 5 around the same centre? And does that say anything about side 6?',
    'You need not know the exact side at each centre. If you already have a square with side 4, which single side is worth a question at the next centre?',
    'Now one question has to be quick. Add up the fields with weights that grow to the right and down, and in a second table with weights that grow to the left and up. What must be true for both sums of a square?',
  ],
  asks: {
    views: { cloth: { type: 'grid', label: 'cloth', look: 'map' }, slide: { type: 'grid', label: 'the square after half a turn', look: 'map' } },
    *steps({ cloth }) {
      const draw = (say, top, left, side, tone = 'good') => {
        const bad = differ(cloth, top, left, side), other = turned(cloth, top, left, side)
        return { say, cloth: { rows: cloth.map((row) => [...row]), top: range(0, 6), left: range(0, 5), tone: { [tone]: block(top, left, side).filter(([r, c]) => !bad.some(([i, k]) => i === r - top && k === c - left)), bad: bad.map(([r, c]) => [top + r, left + c]) } }, slide: { rows: other, tone: { bad } } }
      }
      yield draw('A cloth with five rows of six fields. This square of side 3, turned by half a turn, shows the same picture.', 2, 3, 3)
      yield draw('This one does not. The red fields have another colour after the turn.', 0, 0, 3, 'pair')
      yield draw('Side 4, a little off the corner. Every field meets one of its own colour when the square is turned.', 1, 1, 4)
      yield draw('Side 5 fits at two places only. At the first one some fields differ.', 0, 0, 5, 'pair')
      yield draw('At the second one as well.', 0, 1, 5, 'pair')
      yield draw('So the largest side is 4.', 1, 1, 4)
    },
  },
  hidden: [
    { name: 'A single field', in: { cloth: ['y'] }, breaks: 'Starting with a best side of 0 and looking only at squares that are larger than one field.' },
    { name: 'One column', in: { cloth: ['b', 'r', 'b', 'r', 'b'] }, breaks: 'Reading beyond the edge. The column reads the same in both directions, but no larger square fits into it.' },
    { name: 'Two by two, crosswise', in: { cloth: ['gr', 'rg'] }, breaks: 'Comparing with the mirror image. Half a turn swaps the corners across, and these have the same colour.', catches: ['Compares with the mirror image', 'Takes only fields as centres'] },
    { name: 'Side three, but no side two', in: { cloth: ['bbgyo', 'gbgyg', 'gbbgo'] }, breaks: 'Going up side by side and stopping at the first that is found nowhere. Side 2 is missing here, side 3 is there.', catches: ['Halves over all sides at once', 'Asks each corner for one more'] },
    { name: 'Side five, but no side four', in: { cloth: ['gbgror', 'byroyr', 'rygyrr', 'yorybr', 'orgbgy'] }, breaks: 'Growing by one from each corner. Here sides 1, 3 and 5 work, and there is neither a 2 nor a 4.', catches: ['Asks each corner for one more', 'Halves over all sides at once'] },
    { name: 'Equal along the slope', in: { cloth: ['rgo', 'bro', 'yyb'] }, breaks: 'Using one factor for rows and columns. g and b lie on the same slope, and nobody notices that they would change places.', catches: ['Uses one factor for rows and columns'] },
    { name: 'Twenty rows of thirty', size: 30, make: (r, n) => ({ cloth: paint(Math.max(1, n - 10), n, () => r.pick(['b', 'y'])) }), breaks: 'Mixing up rows and columns in the weights. Only a cloth that is not square shows it.', catches: ['Takes only fields as centres', 'Uses one factor for rows and columns'] },
    { name: 'Largest size, by chance', size: 500, make: 'random', breaks: 'Asking all 42 million squares. Here most of them are wrong already at a corner, and still they are too many for a slow language.', catches: ['Uses one factor for rows and columns'] },
    { name: 'Largest size, one colour', size: 500, make: 'worst', want: ({ cloth }) => Math.min(cloth.length, cloth[0].length), breaks: 'Growing ring by ring around every centre. No ring ever differs, so each centre goes on to the edge.', catches: ['grow-around-every-centre'] },
    { name: 'Largest size, forty odd fields', size: 500, make: (r, n) => { const odd = new Set(r.list(40, () => r.int(0, n * n - 1))); return { cloth: paint(n, n, (i, k) => (odd.has(i * n + k) ? 'r' : 'g')) } }, breaks: 'Hoping that a wrong square shows itself early. Most rings are all green, and the red field lies far outside.', catches: ['grow-around-every-centre'] },
    { name: 'Largest size, the whole cloth', size: 500, make: (r, n) => { const list = r.list(n * n, () => r.pick([...COLOURS])); return { cloth: paint(n, n, (i, k) => list[Math.min(i * n + k, n * n - 1 - i * n - k)]) } }, want: ({ cloth }) => cloth.length, breaks: 'Halving over all sides. Side 500 works, but hardly any odd side does, so the halving turns to the small ones.', catches: ['Halves over all sides at once', 'Asks each corner for one more'] },
    { name: 'Three rows, very wide', size: 500, make: (r, n) => ({ cloth: paint(3, n, () => r.pick(['b', 'o'])) }), breaks: 'Taking the longer side for the limit. The squares are never higher than three rows.' },
    { name: 'Four columns, very high', size: 500, make: (r, n) => ({ cloth: paint(n, 4, () => r.pick(['b', 'g', 'r'])) }), breaks: 'Weights for as many rows as columns. Here the powers for the rows have to go on to 500.' },
  ],
  random(r, n) {
    if (n) return { cloth: paint(n, n, () => r.pick(['b', 'y'])) }
    const rows = r.int(1, 6), cols = r.int(1, 6), some = [...COLOURS].slice(0, r.int(2, 4))
    const cloth = range(0, rows).map(() => range(0, cols).map(() => r.pick(some)))
    if (r.chance(0.5)) {
      const side = r.int(1, Math.min(rows, cols)), top = r.int(0, rows - side), left = r.int(0, cols - side)
      for (const [i, k] of block(0, 0, side)) cloth[top + side - 1 - i][left + side - 1 - k] = cloth[top + i][left + k]
    }
    return { cloth: cloth.map((row) => row.join('')) }
  },
  worst: (n) => ({ cloth: paint(n, n, () => 'o') }),

  approaches: [
    {
      id: 'grow-around-every-centre',
      name: 'Grow ring by ring around every centre',
      time: 'O(r · c · min(r, c)²)', space: 'O(1)', growth: false,
      cost: 'There are about 2 · r · c centres, and around each of them all fields up to the first wrong ring are looked at. With many colours that is soon over. In a cloth of one colour with 500 by 500 fields it makes 21 billion looks.',
      idea: [
        'After half a turn the centre of a square is where it was, and each field lies on the opposite side of it. So fix the centre: it is the middle of a field, or the corner between four fields.',
        'From there the square grows by one ring at a time. In the new ring the upper row has to be the lower one read backwards, and the left column the right one read backwards. The first ring that fails ends the growth, because every larger square has it inside.',
      ],
      right: 'The half turn carries each ring around the centre onto itself. So a square looks the same exactly when all its rings do, and the growth stops at the largest one for this centre. All centres are tried.',
      use: 'For small cloths and for many colours by chance, where nearly every centre gives up after one ring.',
      views: { cloth: { type: 'grid', label: 'cloth', look: 'map' }, slide: { type: 'grid', label: 'the square after half a turn', look: 'map' } },
      *steps({ cloth }) {
        const rows = cloth.length, cols = cloth[0].length, board = { rows: cloth.map((row) => [...row]), top: range(0, cols), left: range(0, rows) }
        let best = 1, kept = { top: 0, left: 0 }
        yield { at: 'begin', say: 'A single field looks the same after a turn. So the best side is at least 1.', vars: { best }, cloth: { ...board, tone: { good: [[0, 0]] } }, slide: { rows: [[cloth[0][0]]] } }
        for (const u of range(0, 2 * rows - 1)) {
          const line = centres(u, cols)
          if (!line.length) continue
          let side = -1, at = 0, free = false
          for (const v of line) {
            let s = u % 2 ? 0 : 1
            while (fits(cloth, (u - s - 1) / 2, (v - s - 1) / 2, s + 2) && !differ(cloth, (u - s - 1) / 2, (v - s - 1) / 2, s + 2).length) s += 2
            const room = fits(cloth, (u - s - 1) / 2, (v - s - 1) / 2, s + 2)
            if (s > side || (s === side && room && !free)) { side = s; at = v; free = room }
          }
          const top = (u - side + 1) / 2, left = (at - side + 1) / 2, more = fits(cloth, top - 1, left - 1, side + 2), wide = more ? side + 2 : side
          const bad = more ? differ(cloth, top - 1, left - 1, wide) : [], better = side > best
          best = Math.max(best, side)
          if (better) kept = { top, left }
          yield {
            at: ['centre', 'ring', ...(side ? ['best'] : [])], vars: { best },
            say: `Centres ${lineName(u)}: ${side ? `the largest square has side ${side}${better ? ', the best so far' : ''}. ${more ? `Its next ring fails, because ${bad.length} fields differ.` : 'Its next ring would leave the cloth.'}` : 'the four fields around each of them fail already.'}`,
            cloth: { ...board, tone: { good: side ? block(top, left, side) : [], bad: bad.map(([r, c]) => [top - 1 + r, left - 1 + c]) } },
            slide: { rows: turned(cloth, top - (more ? 1 : 0), left - (more ? 1 : 0), wide), tone: { bad } },
          }
        }
        yield { at: 'end', say: `Every centre has had its turn. The largest side is ${best}.`, vars: { best }, cloth: { ...board, tone: { good: block(kept.top, kept.left, best) } }, slide: { rows: turned(cloth, kept.top, kept.left, best) } }
        return best
      },
      code: {
        python: `
def cushion_side(cloth):
    rows, cols, best = len(cloth), len(cloth[0]), 1          #@ begin
    for u in range(2 * rows - 1):                    # twice the row of the centre
        for v in range(u % 2, 2 * cols - 1, 2):      # twice its column
            top, left = u // 2, v // 2               #@ centre
            low, far = u - top, v - left             #@ centre
            while top >= 0 and left >= 0 and low < rows and far < cols:    #@ ring
                one, other = cloth[top], cloth[low]  #@ ring
                if one[left:far + 1] != other[left:far + 1][::-1]:         #@ ring
                    break
                if any(cloth[r][left] != cloth[u - r][far]
                       for r in range(top + 1, low)):
                    break
                best = max(best, low - top + 1)      #@ best
                top, left, low, far = top - 1, left - 1, low + 1, far + 1  #@ best
    return best                                      #@ end
`,
        js: `
function cushionSide(cloth) {
  const rows = cloth.length, cols = cloth[0].length;
  let best = 1;                                      //@ begin
  const ringFits = (top, left, low, far) => {
    for (let c = left; c <= far; c++) {
      if (cloth[top][c] !== cloth[low][left + far - c]) return false;
    }
    for (let r = top; r <= low; r++) {
      if (cloth[r][left] !== cloth[top + low - r][far]) return false;
    }
    return true;
  };
  for (let u = 0; u < 2 * rows - 1; u++) {           // twice the row of the centre
    for (let v = u % 2; v < 2 * cols - 1; v += 2) {  // twice its column
      let top = u >> 1, left = v >> 1;               //@ centre
      let low = u - top, far = v - left;             //@ centre
      while (top >= 0 && left >= 0 && low < rows && far < cols &&          //@ ring
             ringFits(top, left, low, far)) {        //@ ring
        best = Math.max(best, low - top + 1);        //@ best
        top--; left--; low++; far++;                 //@ best
      }
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static boolean ringFits(String[] cloth, int top, int left, int low, int far) {
    for (int c = left; c <= far; c++) {
      if (cloth[top].charAt(c) != cloth[low].charAt(left + far - c)) return false;
    }
    for (int r = top; r <= low; r++) {
      if (cloth[r].charAt(left) != cloth[top + low - r].charAt(far)) return false;
    }
    return true;
  }

  static int cushionSide(String[] cloth) {
    int rows = cloth.length, cols = cloth[0].length();
    int best = 1;                                    //@ begin
    for (int u = 0; u < 2 * rows - 1; u++) {         // twice the row of the centre
      for (int v = u % 2; v < 2 * cols - 1; v += 2) {              // twice its column
        int top = u / 2, left = v / 2;               //@ centre
        int low = u - top, far = v - left;           //@ centre
        while (top >= 0 && left >= 0 && low < rows && far < cols           //@ ring
            && ringFits(cloth, top, left, low, far)) {             //@ ring
          best = Math.max(best, low - top + 1);      //@ best
          top--;                                     //@ best
          left--;                                    //@ best
          low++;                                     //@ best
          far++;                                     //@ best
        }
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool ringFits(const vector<string>& cloth, int top, int left, int low, int far) {
  for (int c = left; c <= far; c++) {
    if (cloth[top][c] != cloth[low][left + far - c]) return false;
  }
  for (int r = top; r <= low; r++) {
    if (cloth[r][left] != cloth[top + low - r][far]) return false;
  }
  return true;
}

int cushionSide(const vector<string>& cloth) {
  int rows = cloth.size(), cols = cloth[0].size();
  int best = 1;                                      //@ begin
  for (int u = 0; u < 2 * rows - 1; u++) {           // twice the row of the centre
    for (int v = u % 2; v < 2 * cols - 1; v += 2) {  // twice its column
      int top = u / 2, left = v / 2;                 //@ centre
      int low = u - top, far = v - left;             //@ centre
      while (top >= 0 && left >= 0 && low < rows && far < cols &&          //@ ring
             ringFits(cloth, top, left, low, far)) { //@ ring
        best = max(best, low - top + 1);             //@ best
        top--, left--, low++, far++;                 //@ best
      }
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'ask-only-for-the-next-side',
      name: 'Ask each centre only for the next larger side',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'Two tables are filled once. Then each of the 2 · r · c centres gets one question that fails, and all centres together at most 499 that succeed, because each of these makes the best side larger. A question takes eight looks into the tables.',
      idea: [
        'Take the outer ring off a square that looks the same after half a turn, and what is left still does. So around one centre the sides 1, 3, 5 or 2, 4, 6 and so on work up to some end and never after it.',
        'That is why a centre needs only one question: does the next side larger than the best one work here? If not, this centre cannot win. If it does, the best side grows, and the same centre is asked again.',
        'Fingerprints answer the question. One table adds up all rectangles from the upper left corner. Each field has a weight, multiplied by one random number from row to row and by another from column to column.',
        'In the second table the weights begin at the lower right corner. There a square has the sum that the turned one has in the first table, apart from a factor for its place. Multiply each sum by the factor of the other, and they are equal if the square looks the same.',
      ],
      right: 'A centre is left only when the next side larger than the best fails, and then all larger ones around it fail too. So no square that is larger than the answer is missed. Equal squares always give equal sums. Two different ones agree only if the random numbers hit one of a few bad values out of more than two million billion.',
      use: 'For symmetric pieces of pictures, and always when many squares have to be compared. Asking only whether something beats the best so far often saves a whole factor.',
      views: { cloth: { type: 'grid', label: 'cloth', look: 'map' }, sums: { type: 'grid', label: 'sums of the square in both tables' } },
      *steps({ cloth }) {
        const rows = cloth.length, cols = cloth[0].length, board = { rows: cloth.map((row) => [...row]), top: range(0, cols), left: range(0, rows) }
        const { A, B, ask } = smallSums(cloth), heads = ['whole', 'above', 'left', 'both', 'sum', 'moved'], names = ['as it is', 'turned']
        const empty = { rows: [Array(6).fill(''), Array(6).fill('')], top: heads, left: names }
        let best = 1, kept = [0, 0]
        yield { at: 'weights', say: `Give each field a weight: times ${A} from row to row and times ${B} from column to column. The code takes large random numbers instead.`, vars: {}, cloth: { ...board, tone: {} }, sums: empty }
        yield { at: 'tables', say: 'One table holds the sums of all rectangles that begin in the upper left corner. In the second one the weights begin in the lower right corner.', vars: {}, cloth: { ...board, tone: { kept: block(0, 0, Math.max(1, cols - 1), Math.max(1, rows - 1)) } }, sums: empty }
        for (const u of range(0, 2 * rows - 1)) {
          const line = centres(u, cols), found = []
          let asked = 0, last = null
          for (const v of line) {
            for (let side = best + 1 + ((best + 1 + u) % 2 ? 0 : 1); ; side += 2) {
              const top = (u - side + 1) / 2, left = (v - side + 1) / 2
              if (!fits(cloth, top, left, side)) break
              asked++
              last = [top, left, side]
              if (differ(cloth, top, left, side).length) break
              best = side
              kept = [top, left]
              found.push([top, left, side, best])
            }
          }
          if (!line.length) continue
          for (const [top, left, side] of found) {
            const sums = ask(top, left, side)
            yield {
              at: ['side', 'place', 'ask', 'better'], vars: { best: side },
              say: `Centres ${lineName(u)}: one of them is asked for side ${side}, and both sums are ${sums[0][5]} in the end. So ${side} is the best side now.`,
              cloth: { ...board, tone: { good: block(top, left, side), pair: [...block(0, left, side, top), ...block(top, 0, left, side)], kept: block(0, 0, left, top) } },
              sums: { rows: sums, top: heads, left: names, tone: { good: [[0, 5], [1, 5]] } },
            }
          }
          if (found.length) continue
          const next = best + 1 + ((best + 1 + u) % 2 ? 0 : 1)
          if (!asked) { yield { at: ['side', 'place'], say: `Centres ${lineName(u)}: side ${next} would leave the cloth everywhere, and smaller ones do not matter.`, vars: { best }, cloth: { ...board, tone: { kept: block(kept[0], kept[1], best) } }, sums: empty }; continue }
          const sums = ask(...last), bad = differ(cloth, ...last)
          yield {
            at: ['side', 'place', 'ask'], vars: { best },
            say: `Centres ${lineName(u)}: ${asked === 1 ? `only one has room for side ${next}. Its sums end as` : `${asked} have room for side ${next}, and none works. At the last one the sums end as`} ${sums[0][5]} and ${sums[1][5]}.`,
            cloth: { ...board, tone: { pair: block(...last).filter(([r, c]) => !bad.some(([i, k]) => i === r - last[0] && k === c - last[1])), bad: bad.map(([r, c]) => [last[0] + r, last[1] + c]) } },
            sums: { rows: sums, top: heads, left: names, tone: { bad: [[0, 5], [1, 5]] } },
          }
        }
        yield { at: 'end', say: `No centre beats side ${best}, so that is the answer.`, vars: { best }, cloth: { ...board, tone: { good: block(kept[0], kept[1], best) } }, sums: empty }
        return best
      },
      code: {
        python: `
from itertools import accumulate
from random import randrange

MOD = (1 << 61) - 1

def powers(x, many):
    return list(accumulate(range(1, many), lambda p, _: p * x % MOD, initial=1))

def sums_from_corner(cloth, a, b):
    whole = [[0] * (len(b) + 1)]
    for row, x in zip(cloth, a):
        line = accumulate((ord(f) * y for f, y in zip(row, b)), initial=0)
        whole.append([(up + x * h) % MOD for up, h in zip(whole[-1], line)])
    return whole

def cushion_side(cloth):
    rows, cols = len(cloth), len(cloth[0])
    a = powers(randrange(1000, MOD), rows)           #@ weights
    b = powers(randrange(1000, MOD), cols)           #@ weights
    there = sums_from_corner(cloth, a, b)            #@ tables
    back = sums_from_corner(cloth, a[::-1], b[::-1]) #@ tables

    def same(top, left, side):
        low, far = top + side, left + side
        t, u = there[top], there[low]                #@ ask
        x = (u[far] - t[far] - u[left] + t[left]) % MOD            #@ ask
        t, u = back[top], back[low]                  #@ ask
        y = (u[far] - t[far] - u[left] + t[left]) % MOD            #@ ask
        x *= a[rows - low] * b[cols - far] % MOD     #@ ask
        y *= a[top] * b[left] % MOD                  #@ ask
        return (x - y) % MOD == 0                    #@ ask

    best = 1
    for u in range(2 * rows - 1):                    # twice the row of the centre
        for v in range(u % 2, 2 * cols - 1, 2):      # twice its column
            side = best + 1 + (best + u) % 2         #@ side
            while True:
                top, left = (u - side + 1) // 2, (v - side + 1) // 2       #@ place
                if min(top, left) < 0 or top + side > rows or left + side > cols:          #@ place
                    break
                if not same(top, left, side):        #@ ask
                    break
                best = side                          #@ better
                side += 2                            #@ better
    return best                                      #@ end
`,
        js: `
const MOD = 67108859;                                // Products stay below 2^53

function oneCheck(cloth) {
  const rows = cloth.length, cols = cloth[0].length;
  const powers = (many) => {
    const x = 1000 + Math.floor(Math.random() * (MOD - 1000)), list = [1];
    while (list.length < many) list.push((list.at(-1) * x) % MOD);
    return list;
  };
  const sumsFromCorner = (a, b) => {
    const whole = [new Float64Array(cols + 1)];
    for (let r = 0; r < rows; r++) {
      const line = new Float64Array(cols + 1);
      for (let c = 0, h = 0; c < cols; c++) {
        h = (h + cloth[r].charCodeAt(c) * b[c]) % MOD;
        line[c + 1] = (whole[r][c + 1] + a[r] * h) % MOD;
      }
      whole.push(line);
    }
    return (top, left, low, far) => {
      const t = whole[top], u = whole[low];          //@ ask
      return (u[far] - t[far] - u[left] + t[left] + 2 * MOD) % MOD;        //@ ask
    };
  };
  const a = powers(rows), b = powers(cols);          //@ weights
  const there = sumsFromCorner(a, b);                //@ tables
  const back = sumsFromCorner([...a].reverse(), [...b].reverse());         //@ tables
  return (top, left, side) => {
    const low = top + side, far = left + side;
    const x = there(top, left, low, far) * ((a[rows - low] * b[cols - far]) % MOD);        //@ ask
    const y = back(top, left, low, far) * ((a[top] * b[left]) % MOD);      //@ ask
    return x % MOD === y % MOD;                      //@ ask
  };
}

function cushionSide(cloth) {
  const rows = cloth.length, cols = cloth[0].length;
  const first = oneCheck(cloth), second = oneCheck(cloth);         // 26 bits alone are too few
  let best = 1;
  for (let u = 0; u < 2 * rows - 1; u++) {           // twice the row of the centre
    for (let v = u % 2; v < 2 * cols - 1; v += 2) {  // twice its column
      let side = best + 1 + ((best + u) % 2);        //@ side
      for (;;) {
        const top = (u - side + 1) / 2, left = (v - side + 1) / 2;         //@ place
        if (top < 0 || left < 0 || top + side > rows || left + side > cols) break;         //@ place
        if (!first(top, left, side) || !second(top, left, side)) break;    //@ ask
        best = side;                                 //@ better
        side += 2;                                   //@ better
      }
    }
  }
  return best;                                       //@ end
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

  static long[] powers(long x, int many) {
    long[] list = new long[many];
    list[0] = 1;
    for (int i = 1; i < many; i++) list[i] = times(list[i - 1], x);
    return list;
  }

  // With turn the weights begin at the lower right corner
  static long[][] sumsFromCorner(String[] cloth, long[] a, long[] b, boolean turn) {
    int rows = a.length, cols = b.length;
    long[][] whole = new long[rows + 1][cols + 1];
    for (int r = 0; r < rows; r++) {
      long h = 0, x = a[turn ? rows - 1 - r : r];
      for (int c = 0; c < cols; c++) {
        h = (h + times(cloth[r].charAt(c), b[turn ? cols - 1 - c : c])) % MOD;
        whole[r + 1][c + 1] = (whole[r][c + 1] + times(x, h)) % MOD;
      }
    }
    return whole;
  }

  static long square(long[][] whole, int top, int left, int low, int far) {
    long sum = whole[low][far] - whole[top][far] - whole[low][left] + whole[top][left];    //@ ask
    return (sum + 2 * MOD) % MOD;                    //@ ask
  }

  static int cushionSide(String[] cloth) {
    int rows = cloth.length, cols = cloth[0].length(), best = 1;
    SplittableRandom random = new SplittableRandom();              //@ weights
    long[] a = powers(random.nextLong(1000, MOD), rows);           //@ weights
    long[] b = powers(random.nextLong(1000, MOD), cols);           //@ weights
    long[][] there = sumsFromCorner(cloth, a, b, false);           //@ tables
    long[][] back = sumsFromCorner(cloth, a, b, true);             //@ tables
    for (int u = 0; u < 2 * rows - 1; u++) {         // twice the row of the centre
      for (int v = u % 2; v < 2 * cols - 1; v += 2) {              // twice its column
        int side = best + 1 + (best + u) % 2;        //@ side
        while (true) {
          int top = (u - side + 1) / 2, left = (v - side + 1) / 2;         //@ place
          int low = top + side, far = left + side;   //@ place
          if (u < side - 1 || v < side - 1 || low > rows || far > cols) break;             //@ place
          long x = square(there, top, left, low, far);             //@ ask
          long y = square(back, top, left, low, far);              //@ ask
          x = times(x, times(a[rows - low], b[cols - far]));       //@ ask
          y = times(y, times(a[top], b[left]));      //@ ask
          if (x != y) break;                         //@ ask
          best = side;                               //@ better
          side += 2;                                 //@ better
        }
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = (1LL << 61) - 1;
long long times(long long a, long long b) { return (__int128)a * b % MOD; }

vector<long long> powers(long long x, int many) {
  vector<long long> list(many, 1);
  for (int i = 1; i < many; i++) list[i] = times(list[i - 1], x);
  return list;
}

typedef vector<vector<long long>> Table;

// With turn the weights begin at the lower right corner
Table sumsFromCorner(const vector<string>& cloth, const vector<long long>& a,
                     const vector<long long>& b, bool turn) {
  int rows = a.size(), cols = b.size();
  Table whole(rows + 1, vector<long long>(cols + 1));
  for (int r = 0; r < rows; r++) {
    long long h = 0, x = a[turn ? rows - 1 - r : r];
    for (int c = 0; c < cols; c++) {
      h = (h + times(cloth[r][c], b[turn ? cols - 1 - c : c])) % MOD;
      whole[r + 1][c + 1] = (whole[r][c + 1] + times(x, h)) % MOD;
    }
  }
  return whole;
}

long long square(const Table& whole, int top, int left, int low, int far) {
  long long sum = whole[low][far] - whole[top][far] - whole[low][left] + whole[top][left]; //@ ask
  return (sum + 2 * MOD) % MOD;                      //@ ask
}

int cushionSide(const vector<string>& cloth) {
  int rows = cloth.size(), cols = cloth[0].size(), best = 1;
  mt19937_64 random(random_device{}());              //@ weights
  vector<long long> a = powers(1000 + random() % (MOD - 1000), rows);      //@ weights
  vector<long long> b = powers(1000 + random() % (MOD - 1000), cols);      //@ weights
  Table there = sumsFromCorner(cloth, a, b, false);  //@ tables
  Table back = sumsFromCorner(cloth, a, b, true);    //@ tables
  for (int u = 0; u < 2 * rows - 1; u++) {           // twice the row of the centre
    for (int v = u % 2; v < 2 * cols - 1; v += 2) {  // twice its column
      int side = best + 1 + (best + u) % 2;          //@ side
      while (true) {
        int top = (u - side + 1) / 2, left = (v - side + 1) / 2;           //@ place
        int low = top + side, far = left + side;     //@ place
        if (u < side - 1 || v < side - 1 || low > rows || far > cols) break;               //@ place
        long long x = square(there, top, left, low, far);          //@ ask
        long long y = square(back, top, left, low, far);           //@ ask
        x = times(x, times(a[rows - low], b[cols - far]));         //@ ask
        y = times(y, times(a[top], b[left]));        //@ ask
        if (x != y) break;                           //@ ask
        best = side;                                 //@ better
        side += 2;                                   //@ better
      }
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Compares with the mirror image', js: quick({ mirror: true }) },
    { name: 'Takes only fields as centres', js: quick({ search: CENTRES('u += 2') }) },
    {
      name: 'Halves over all sides at once',
      js: quick({ search: `
  const anywhere = (side) => {
    for (let top = 0; top + side <= rows; top++) {
      for (let left = 0; left + side <= cols; left++) if (same(top, left, side)) return true;
    }
    return false;
  };
  let low = 1, high = Math.min(rows, cols);
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (anywhere(middle)) low = middle; else high = middle - 1;
  }
  return low;` }),
    },
    {
      name: 'Asks each corner for one more',
      js: quick({ search: `
  let best = 1;
  for (let top = 0; top < rows; top++) {
    for (let left = 0; left < cols; left++) {
      while (top + best < rows && left + best < cols && same(top, left, best + 1)) best++;
    }
  }
  return best;` }),
    },
    { name: 'Uses one factor for rows and columns', js: quick({ factor: 'down' }) },
  ],
  mistakes: [
    { title: 'Mirrored is not turned', text: 'Half a turn swaps top and bottom and also left and right. Reading each row backwards does only one of the two.', wrong: 'Compares with the mirror image', shows: { cloth: ['yob', 'oyb'] } },
    { title: 'Forgetting the corners between fields', text: 'Squares with an even side have no field in the middle. Their centre is a corner where four fields meet, and there are nearly as many of these as fields.', wrong: 'Takes only fields as centres', shows: { cloth: ['byy', 'ryy'] } },
    { title: 'Halving over all sides', text: 'A square with side 3 holds one with side 1 around its centre, but none with side 2. So “found” and “not found” alternate, and halving may only be used around one centre.', wrong: 'Halves over all sides at once', shows: { cloth: ['rgb', 'yyy', 'bgr'] } },
    { title: 'Growing from a corner', text: 'For squares of a single colour it is enough to ask each corner for a side that is one larger than the best. Here the sides of one centre go up in steps of two, and the corner moves along.', wrong: 'Asks each corner for one more', shows: { cloth: ['oby', 'ggg', 'ybo'] } },
    { title: 'One factor for both directions', text: 'If rows and columns use the same number, all fields on a slope have the same weight. Then two of them can change places, and the sum stays as it is.', wrong: 'Uses one factor for rows and columns', shows: { cloth: ['gr', 'bg'] } },
  ],
  questions: [
    { q: 'How do I find the place of the square as well?', a: 'Keep the centre, u and v, whenever the best side grows. The upper row is then (u − side + 1) / 2, and the left column follows in the same way from v.' },
    { q: 'Could I halve the side at each centre instead?', a: 'Yes, around one centre that is allowed. It takes about eight questions for each centre instead of one. You need it if the largest side is asked for every centre.' },
    { q: 'How sure is the answer?', a: 'A wrong yes needs two different sums that agree by chance. With 61 bits that happens in fewer than one of a billion runs, whatever the cloth looks like. If that is not enough, compare the fields whenever the best side grows.' },
    { q: 'What about a quarter turn?', a: 'The centres and the steps of two stay the same. Only the second table changes: its weights grow along the columns where the first ones grow along the rows.' },
    { q: 'What if the covers may be rectangles?', a: 'Around one centre there are then wide and flat ones beside narrow and high ones, and none of them lies in the other. For each height the width still goes up in steps of two without a gap, so the work grows by a factor of the number of rows.' },
  ],
  related: ['largest-picture-that-occurs-twice', 'longest-palindrome-inside-a-text', 'count-all-rectangles-of-ones', 'turn-off-all-the-lamps'],
}
