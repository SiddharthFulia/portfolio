const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const squares = (n) => (n === 1 ? '1 square' : `${n} squares`)
// The fewest squares for every width and height, row after row
const allOf = (width, height) => {
  const fewest = upTo(height + 1).map(() => Array(width + 1).fill(0))
  for (let h = 1; h <= height; h++) for (let w = 1; w <= width; w++) fewest[h][w] = h === w ? 1 : Math.min(...cutsOf(w, h).map((cut) => sumOf(fewest, w, h, cut)))
  return fewest
}
// Every cut without its mirror image: the side it goes across, and after how many centimetres
const cutsOf = (w, h) => [...upTo(w >> 1).map((i) => ['w', i + 1]), ...upTo(h >> 1).map((i) => ['h', i + 1])]
const partsOf = (w, h, [side, c]) => (side === 'w' ? [[c, h], [w - c, h]] : [[w, c], [w, h - c]])
const sumOf = (fewest, w, h, cut) => partsOf(w, h, cut).reduce((sum, [x, y]) => sum + fewest[y][x], 0)
const bestCut = (fewest, w, h) => cutsOf(w, h).find((cut) => sumOf(fewest, w, h, cut) === fewest[h][w])
// The squares a sheet falls into: left edge, upper edge, side
const fallsInto = (fewest, w, h, x = 0, y = 0) => {
  if (w === h) return [[x, y, w]]
  const cut = bestCut(fewest, w, h), [one, two] = partsOf(w, h, cut)
  return [...fallsInto(fewest, ...one, x, y), ...fallsInto(fewest, ...two, cut[0] === 'w' ? x + cut[1] : x, cut[0] === 'h' ? y + cut[1] : y)]
}
// The sheet, one cell for each square centimetre. Each cell shows the side of its square, each square has its own colour
const COLOURS = ['good', 'pair', 'now', 'kept']
const touch = ([x, y, s], [u, v, t]) => x <= u + t && u <= x + s && y <= v + t && v <= y + s && (x < u + t && u < x + s || y < v + t && v < y + s)
const sheet = (width, height, list = []) => {
  const rows = upTo(height).map(() => Array(width).fill('')), tone = {}, worn = []
  list.forEach((q, i) => {
    const [x, y, side] = q, near = list.slice(0, i).filter((o) => touch(q, o)).map((_, k, all) => worn[list.indexOf(all[k])])
    worn[i] = COLOURS.find((c) => !near.includes(c)) ?? 'good'
    for (const r of upTo(side)) for (const c of upTo(side)) { rows[y + r][x + c] = side; (tone[worn[i]] ??= []).push([y + r, x + c]) }
  })
  return { rows, tone }
}
// The squares of both pieces after this first cut
const after = (fewest, w, h, cut) => { const [one, two] = partsOf(w, h, cut); return [...fallsInto(fewest, ...one), ...fallsInto(fewest, ...two, cut[0] === 'w' ? cut[1] : 0, cut[0] === 'h' ? cut[1] : 0)] }
const block = (x, y, w, h) => upTo(h).flatMap((r) => upTo(w).map((c) => [y + r, x + c]))

export default {
  rank: 20014,
  title: 'Fewest squares from straight cuts',
  also: ['cut a rectangle into squares', 'rectangle cutting', 'paper cut into the minimum number of squares', 'guillotine cuts'],
  level: 'medium',
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'A paper cutter always cuts a piece from edge to edge. Find the fewest squares a whole sheet can be cut into.',

  task: [
    'A sheet of coloured paper is `width` centimetres wide and `height` centimetres high. With a paper cutter it is to be cut up into squares, without any rest.',
    'The cutter takes one piece at a time and cuts it straight through, from one edge to the opposite one. Each cut lies at a whole centimetre and turns one piece into two.',
    'Return the fewest squares the sheet can end up as. The squares may have different sizes. A sheet that is a square already needs no cut and counts as 1.',
  ],
  call: {
    name: 'fewestSquares',
    takes: {
      width: { type: 'int', label: 'Width of the sheet', min: 1, max: 200, most: 9 },
      height: { type: 'int', label: 'Height of the sheet', min: 1, max: 200, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { width: 7, height: 6 }, out: 5, why: 'Cut after 3 centimetres of the width. The left piece of 3 by 6 makes 2 squares of side 3, the right one of 4 by 6 makes one of side 4 and two of side 2.' },
    { in: { width: 2, height: 9 }, out: 6, why: 'Four squares of side 2 use up 8 centimetres of the height. The last strip is 2 by 1 and makes two more.' },
    { in: { width: 8, height: 8 }, out: 1, why: 'The sheet is a square. Nothing has to be cut.' },
  ],
  limits: [
    { is: 'Width and height from 1 to 200', so: 'There are at most 40,000 different sheets that are no larger, but far too many orders of cutting.' },
  ],
  hints: [
    'Cutting off the largest square that fits looks good. Try it with 7 by 6, and then begin with a cut near the middle.',
    'After the first cut there are two smaller sheets, and what happens to one of them does not matter to the other. Which two numbers do you need?',
    'Write the fewest squares for every width and height into a table, small sheets first. Which cells belong to a cut, and which cuts are only mirror images of others?',
  ],
  asks: {
    views: { sheet: { type: 'grid', label: 'one cell for each square centimetre', look: 'board' } },
    *steps({ width, height }) {
      const fewest = allOf(width, height), draw = (say, tone = {}, rows = sheet(width, height).rows) => ({ say, sheet: { rows, tone } })
      yield draw(`A sheet, ${width} centimetres wide and ${height} high. Everything has to become squares.`)
      yield draw('A cut goes from edge to edge. This one makes two pieces, and then each piece is cut for itself.', { pair: block(0, 0, 3, 6), now: block(3, 0, 4, 6) })
      yield draw('A corner cannot be taken out like this. Both cuts would have to stop in the middle of the sheet.', { bad: block(0, 0, 3, 3) })
      const large = sheet(7, 6, [[0, 0, 6], ...upTo(6).map((y) => [6, y, 1])])
      yield draw('Cut off the largest square, and a strip is left that makes 6 small ones. Together 7 squares.', large.tone, large.rows)
      const least = sheet(7, 6, fallsInto(fewest, 7, 6))
      yield draw('Cut like this there are only 5 squares, and fewer are not possible. Return 5.', least.tone, least.rows)
    },
  },
  hidden: [
    { name: 'The smallest sheet', in: { width: 1, height: 1 }, breaks: 'Counting cuts instead of squares. This sheet needs no cut, but it is one square.' },
    { name: 'One cut is enough', in: { width: 6, height: 3 }, breaks: 'A loop over the cuts that ends just before the middle. The only good cut of this sheet leaves two equal halves.' },
    { name: 'A square that is not tiny', in: { width: 3, height: 3 }, breaks: 'Stopping only at 1 by 1. Then every sheet is cut down to single centimetres, and this one makes 9 squares instead of 1.', catches: ['Only the sheet of 1 by 1 counts as done'] },
    { name: 'One higher than wide', in: { width: 5, height: 6 }, breaks: 'Cutting off the largest square. It leaves a strip that makes 5 tiny ones, while 2 squares of side 3 and 3 of side 2 are only 5.', catches: ['Always cuts off the largest square'] },
    { name: 'The same sheet, turned', in: { width: 6, height: 5 }, breaks: 'Cutting only across the longer side. Here the first cut goes across the height, which is the shorter one: 3 and 2.', catches: ['Cuts only across the longer side'] },
    { name: 'Squares of two sizes', in: { width: 6, height: 4 }, breaks: 'Dividing everything by the largest common length. That gives 6 squares of side 2, but one of side 4 and two of side 2 do it as well.', catches: ['Cuts into equal squares'] },
    { name: 'Three in a row', in: { width: 6, height: 2 }, breaks: 'Always cutting in the middle. Two pieces of 3 by 2 make 3 squares each, and the three squares of side 2 are never found.', catches: ['Always cuts in the middle'] },
    { name: 'A long narrow sheet', in: { width: 9, height: 2 }, breaks: 'Filling the table only for sheets that are at least as wide as high, but reading the others too. The cell for 1 by 2 is still 0.', catches: ['Reads cells that were never filled'] },
    { name: 'Less would do without the cutter', size: 19, make: (r, n) => ({ width: n, height: Math.max(1, n - 3) }), breaks: 'Looking for squares that cover the sheet in any position. For 19 by 16 there is a way with 7, but no straight cut takes it apart.', catches: ['every-cut'] },
    { name: 'Largest size, a square', size: 200, make: (r, n) => ({ width: n, height: n }), want: () => 1, breaks: 'Beginning every sheet with the number of its square centimetres and hoping for the cuts. A square gets its 1 without a cut, no matter how large it is.', catches: ['Only the sheet of 1 by 1 counts as done'] },
    { name: 'Largest size, one centimetre wide', size: 200, make: (r, n) => ({ width: 1, height: n }), want: ({ height }) => height, breaks: 'A function that calls itself for every cut. Even this strip has more orders of cutting than can ever be tried.', catches: ['every-cut'] },
    { name: 'Largest size, nearly a square', size: 200, make: (r, n) => ({ width: n, height: n - 1 }), breaks: 'Cutting off the largest square. The strip behind it is one centimetre wide and makes as many squares as it is long.', catches: ['Always cuts off the largest square', 'every-cut'] },
    { name: 'Largest size, two to three', size: 200, make: (r, n) => ({ width: 2 * Math.floor(n / 3), height: 3 * Math.floor(n / 3) }), want: () => 3, breaks: 'Cutting into equal squares. They give 6, but the sheet falls into one large square and two of half its side.', catches: ['Cuts into equal squares', 'every-cut'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Cutting only in the middle. Good first cuts can lie anywhere, and with sides like these the middle is hardly ever one of them.', catches: ['Always cuts in the middle', 'every-cut'] },
  ],
  random: (r, n) => (n ? { width: r.int(Math.max(1, n - 40), n), height: n } : { width: r.int(1, 7), height: r.int(1, 7) }),

  approaches: [
    {
      id: 'every-cut',
      name: 'Try every first cut',
      time: 'O(3^(w + h))', space: 'O(w + h)', growth: false,
      cost: 'w is the width and h the height. Each centimetre more makes the work about three times as large, because the same small sheets are cut up again and again. For 11 by 10 it is already more than a hundred million calls.',
      idea: [
        'A square is done and counts as 1. Any other sheet has to be cut, and some cut has to be the first one. So try each of them, across the width and across the height.',
        'Every cut leaves two smaller sheets. Ask for the fewest squares of both in the same way, add the two numbers, and keep the smallest sum. A cut after 2 of 7 centimetres and one after 5 leave the same two pieces, so half of the cuts are enough.',
      ],
      right: 'Whatever the best way to cut looks like, it has a first cut, and that cut is among those we try. After it the two pieces lie apart, and no later cut touches both. So the best for the whole is the best for one piece plus the best for the other one.',
      use: 'For sheets of a few centimetres, and as the rule from which the table is made.',
      views: { sheet: { type: 'grid', label: 'the squares after this first cut', look: 'board' } },
      *steps({ width, height }) {
        const fewest = allOf(width, height)
        if (width === height) {
          yield { at: ['ask', 'square'], say: `${width} by ${height} is a square already. No cut, 1 square.`, vars: { least: 1 }, sheet: sheet(width, height, [[0, 0, width]]) }
          return 1
        }
        yield { at: 'ask', say: `${width} by ${height} is no square, so there has to be a first cut. Try every one of them.`, vars: {}, sheet: sheet(width, height) }
        let least = width * height
        for (const cut of cutsOf(width, height)) {
          const [side, c] = cut, [one, two] = partsOf(width, height, cut), [a, b] = [one, two].map(([w, h]) => fewest[h][w]), better = a + b < least
          least = Math.min(least, a + b)
          yield { at: side === 'w' ? 'right' : 'down', say: `${side === 'w' ? `Cut the width after ${c}` : `Cut the height after ${c}`}: ${one.join(' by ')} gives ${a} and ${two.join(' by ')} gives ${b}. Together ${a + b}${better ? ', the fewest so far' : ''}.`, vars: { c, least }, sheet: sheet(width, height, after(fewest, width, height, cut)) }
        }
        yield { at: 'done', say: `All first cuts are tried. The best of them leads to ${squares(least)}.`, vars: { least }, sheet: sheet(width, height, fallsInto(fewest, width, height)) }
        return least
      },
      code: {
        python: `
def fewest_squares(width, height):
    def fewest(w, h):                                      #@ ask
        if w == h:
            return 1                                       #@ square
        least = w * h
        for c in range(1, w // 2 + 1):
            least = min(least, fewest(c, h) + fewest(w - c, h))   #@ right
        for c in range(1, h // 2 + 1):
            least = min(least, fewest(w, c) + fewest(w, h - c))   #@ down
        return least                                       #@ done

    return fewest(width, height)                           #@ ask
`,
        js: `
function fewestSquares(width, height) {
  function fewest(w, h) {                                  //@ ask
    if (w === h) return 1;                                 //@ square
    let least = w * h;
    for (let c = 1; c <= w - c; c++) {
      least = Math.min(least, fewest(c, h) + fewest(w - c, h));//@ right
    }
    for (let c = 1; c <= h - c; c++) {
      least = Math.min(least, fewest(w, c) + fewest(w, h - c));//@ down
    }
    return least;                                          //@ done
  }
  return fewest(width, height);                            //@ ask
}
`,
        java: `
class Solution {
  static int fewestSquares(int width, int height) {
    return fewest(width, height);                          //@ ask
  }

  static int fewest(int w, int h) {                        //@ ask
    if (w == h) return 1;                                  //@ square
    int least = w * h;
    for (int c = 1; c <= w - c; c++) {
      least = Math.min(least, fewest(c, h) + fewest(w - c, h));//@ right
    }
    for (int c = 1; c <= h - c; c++) {
      least = Math.min(least, fewest(w, c) + fewest(w, h - c));//@ down
    }
    return least;                                          //@ done
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int fewest(int w, int h) {                                 //@ ask
  if (w == h) return 1;                                    //@ square
  int least = w * h;
  for (int c = 1; c <= w - c; c++) {
    least = min(least, fewest(c, h) + fewest(w - c, h));   //@ right
  }
  for (int c = 1; c <= h - c; c++) {
    least = min(least, fewest(w, c) + fewest(w, h - c));   //@ down
  }
  return least;                                            //@ done
}

int fewestSquares(int width, int height) {
  return fewest(width, height);                            //@ ask
}
`,
      },
    },
    {
      id: 'glue-sheets',
      name: 'Glue sheets together, fewest squares first',
      time: 'O(w · h · (w + h))', space: 'O(w · h)', growth: false,
      cost: 'w is the width and h the height. Each of the w · h sheets is glued at most once to every sheet of the same height and of the same width. It ends as soon as the wanted sheet appears, and for 200 by 199 that is the case at 14.',
      idea: [
        'Run the film backwards. Every cut is a place where two sheets with the same edge can be glued together again. Which sheets can be made from 1 square, which from 2, which from 3?',
        'With 1 square these are the squares themselves. Then go up number by number. Take each sheet that needs exactly k squares and glue it to every sheet that needs k or fewer and has the same height or the same width. The numbers add up.',
        'Stop when the sheet you want gets its turn.',
      ],
      right: 'A sheet that needs k squares consists of two sheets that need fewer. Both had their turn before, and at the later one of the two turns they were glued together. So when the number k is reached, every sheet that needs k squares has already got its k, and nothing that comes later can make it smaller.',
      use: 'When the answer is small, as for most sheets that are not thin strips: it is then ready long before all sheets are known.',
      views: { fewest: { type: 'grid', label: 'squares so far: width across, height down' } },
      *steps({ width, height }) {
        const known = upTo(height + 1).map((h) => upTo(width + 1).map((w) => (h && h === w ? 1 : Infinity)))
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, fewest: { rows: upTo(height).map((h) => upTo(width).map((w) => (known[h + 1][w + 1] === Infinity ? '' : known[h + 1][w + 1]))), top: upTo(width).map((w) => w + 1), left: upTo(height).map((h) => h + 1), tone } })
        yield draw('begin', 'Every square consists of 1 square. Nothing else is known yet.', {}, { good: upTo(Math.min(width, height)).map((i) => [i, i]) })
        for (let k = 1; ; k++) {
          if (known[height][width] === k) {
            yield draw('end', `${width} by ${height} has the number ${k}, and ${k} has its turn now. So it cannot get smaller: ${squares(k)}.`, { k }, { good: [[height - 1, width - 1]] })
            return k
          }
          const up = new Map()
          let last
          for (let h = 1; h <= height; h++) for (let w = 1; w <= width; w++) if (known[h][w] === k) {
            for (let x = 1; x + w <= width; x++) if (known[h][x] <= k && k + known[h][x] < known[h][w + x]) { known[h][w + x] = k + known[h][x]; up.set(`${h},${w + x}`, [[h, w], [h, x], [h, w + x]]) }
            for (let y = 1; y + h <= height; y++) if (known[y][w] <= k && k + known[y][w] < known[h + y][w]) { known[h + y][w] = k + known[y][w]; up.set(`${h + y},${w}`, [[h, w], [y, w], [h + y, w]]) }
          }
          const turn = upTo(height).flatMap((h) => upTo(width).filter((w) => known[h + 1][w + 1] === k).map((w) => [h, w]))
          if (up.size) last = [...up.values()].reduce((a, b) => (b[2][0] * b[2][1] >= a[2][0] * a[2][1] ? b : a))
          const name = ([h, w]) => `${w} by ${h}`
          yield draw(['turn', 'right', 'down'], turn.length ? `Now all sheets with ${k}. ${last ? `For example ${name(last[0])} and ${name(last[1])} make ${name(last[2])}: ${k} + ${known[last[1][0]][last[1][1]]} = ${known[last[2][0]][last[2][1]]}.` : 'Glueing them makes nothing better.'}` : `No sheet needs exactly ${k}.`, { k }, { pair: turn, now: [...up.values()].map(([, , [h, w]]) => [h - 1, w - 1]) })
        }
      },
      code: {
        python: `
def fewest_squares(width, height):
    far = width * height + 1
    fewest = [[1 if h == w else far for w in range(width + 1)] for h in range(height + 1)]   #@ begin
    k = 1
    while fewest[height][width] != k:                      #@ end
        for h in range(1, height + 1):
            row = fewest[h]
            for w in range(1, width + 1):
                if row[w] != k:                            #@ turn
                    continue
                for x in range(1, width - w + 1):
                    if row[x] <= k and k + row[x] < row[w + x]:   #@ right
                        row[w + x] = k + row[x]            #@ right
                for y in range(1, height - h + 1):
                    if fewest[y][w] <= k and k + fewest[y][w] < fewest[h + y][w]:   #@ down
                        fewest[h + y][w] = k + fewest[y][w]   #@ down
        k += 1
    return k                                               #@ end
`,
        js: `
function fewestSquares(width, height) {
  const far = width * height + 1;
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(far));   //@ begin
  for (let i = 1; i <= Math.min(width, height); i++) fewest[i][i] = 1;   //@ begin
  let k = 1;
  while (fewest[height][width] !== k) {                    //@ end
    for (let h = 1; h <= height; h++) {
      for (let w = 1; w <= width; w++) {
        if (fewest[h][w] !== k) continue;                  //@ turn
        for (let x = 1; x + w <= width; x++) {
          if (fewest[h][x] > k) continue;
          fewest[h][w + x] = Math.min(fewest[h][w + x], k + fewest[h][x]);   //@ right
        }
        for (let y = 1; y + h <= height; y++) {
          if (fewest[y][w] > k) continue;
          fewest[h + y][w] = Math.min(fewest[h + y][w], k + fewest[y][w]);   //@ down
        }
      }
    }
    k++;
  }
  return k;                                                //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestSquares(int width, int height) {
    int far = width * height + 1;
    int[][] fewest = new int[height + 1][width + 1];
    for (int[] row : fewest) Arrays.fill(row, far);        //@ begin
    for (int i = 1; i <= Math.min(width, height); i++) fewest[i][i] = 1;   //@ begin
    int k = 1;
    while (fewest[height][width] != k) {                   //@ end
      for (int h = 1; h <= height; h++) {
        for (int w = 1; w <= width; w++) {
          if (fewest[h][w] != k) continue;                 //@ turn
          for (int x = 1; x + w <= width; x++) {
            if (fewest[h][x] > k) continue;
            fewest[h][w + x] = Math.min(fewest[h][w + x], k + fewest[h][x]);   //@ right
          }
          for (int y = 1; y + h <= height; y++) {
            if (fewest[y][w] > k) continue;
            fewest[h + y][w] = Math.min(fewest[h + y][w], k + fewest[y][w]);   //@ down
          }
        }
      }
      k++;
    }
    return k;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSquares(int width, int height) {
  int far = width * height + 1;
  vector<vector<int>> fewest(height + 1, vector<int>(width + 1, far));   //@ begin
  for (int i = 1; i <= min(width, height); i++) fewest[i][i] = 1;   //@ begin
  int k = 1;
  while (fewest[height][width] != k) {                     //@ end
    for (int h = 1; h <= height; h++) {
      for (int w = 1; w <= width; w++) {
        if (fewest[h][w] != k) continue;                   //@ turn
        for (int x = 1; x + w <= width; x++) {
          if (fewest[h][x] > k) continue;
          fewest[h][w + x] = min(fewest[h][w + x], k + fewest[h][x]);   //@ right
        }
        for (int y = 1; y + h <= height; y++) {
          if (fewest[y][w] > k) continue;
          fewest[h + y][w] = min(fewest[h + y][w], k + fewest[y][w]);   //@ down
        }
      }
    }
    k++;
  }
  return k;                                                //@ end
}
`,
      },
    },
    {
      id: 'table-of-sheets',
      name: 'A table of all smaller sheets',
      time: 'O(w · h · (w + h))', space: 'O(w · h)', growth: false,
      cost: 'w is the width and h the height. For each of the w · h sheets all cuts are tried, without the mirror images at most (w + h) / 2. For 200 by 200 that is about 4 million sums.',
      idea: [
        'There are only w · h different sheets that are no larger than yours. Write the fewest squares of each one into a table, widths across and heights down, and begin at the small end.',
        'A cut across the width leaves two sheets of the same height. So both numbers stand in the same row, and their widths add up to yours. A cut across the height leaves two numbers in the same column. All of them are further to the left or further up and ready when you need them.',
        'For each cell go through these pairs and keep the smallest sum. Squares get a 1 without any pair.',
      ],
      right: 'Every way to cut a sheet begins with one cut, and behind it stand two smaller sheets that do not influence each other. The table holds the best for both, because it is filled by rows from above and in each row from the left. So the smallest of these sums is the best for the sheet, and nothing is ever worked out twice.',
      use: 'The usual answer. It gives the numbers for all smaller sheets as well, and with the best cut noted in each cell also the cuts themselves.',
      views: { fewest: { type: 'grid', label: 'fewest squares: width across, height down' }, sheet: { type: 'grid', label: 'the whole sheet after this first cut', look: 'board' } },
      *steps({ width, height }) {
        const fewest = allOf(width, height), W = upTo(width), H = upTo(height)
        const draw = (at, say, vars, done, tone = {}, list = []) => ({ at, say, vars, fewest: { rows: H.map((h) => W.map((w) => (done(w + 1, h + 1) ? fewest[h + 1][w + 1] : ''))), top: W.map((w) => w + 1), left: H.map((h) => h + 1), tone }, sheet: sheet(width, height, list) })
        const cell = ([w, h]) => [h - 1, w - 1]
        yield draw('begin', `One cell for each sheet up to ${width} by ${height}. Small ones first, row by row.`, {}, () => false)
        for (let h = 1; h < height; h++) {
          const cut = width === h ? null : bestCut(fewest, width, h), parts = cut && partsOf(width, h, cut)
          yield draw(['square', 'right', ...(h > 1 ? ['down'] : [])], `Height ${h}. ${cut ? `The last one, ${width} by ${h}, is cut into ${parts[0].join(' by ')} and ${parts[1].join(' by ')}: ${parts.map(([x, y]) => fewest[y][x]).join(' + ')} = ${fewest[h][width]}.` : `The last one is a square: 1.`}`, { h }, (w, y) => y <= h, { ...(parts ? { pair: parts.map(cell) } : {}), now: [cell([width, h])] })
        }
        if (width === height) {
          yield draw(['square', 'end'], `Last cell: ${width} by ${height} is a square, so it gets 1 without any cut.`, { least: 1 }, () => true, { good: [cell([width, height])] }, [[0, 0, width]])
          return 1
        }
        let least = width * height
        const before = (w, h) => h < height || w < width
        for (const cut of cutsOf(width, height)) {
          const parts = partsOf(width, height, cut), [a, b] = parts.map(([x, y]) => fewest[y][x]), better = a + b < least
          least = Math.min(least, a + b)
          yield draw(cut[0] === 'w' ? 'right' : 'down', `${cut[0] === 'w' ? 'Same row, widths' : 'Same column, heights'} ${cut[1]} and ${(cut[0] === 'w' ? width : height) - cut[1]}: ${a} + ${b} = ${a + b}.${better ? ' The smallest so far.' : ''}`, { h: height, w: width, least }, before, { pair: parts.map(cell), now: [cell([width, height])] }, after(fewest, width, height, cut))
        }
        yield draw('end', `The smallest sum goes into the last cell: ${squares(least)}.`, { least }, () => true, { good: [cell([width, height])] }, fallsInto(fewest, width, height))
        return least
      },
      code: {
        python: `
def fewest_squares(width, height):
    fewest = [[0] * (width + 1) for _ in range(height + 1)]   #@ begin
    for h in range(1, height + 1):
        row = fewest[h]
        for w in range(1, width + 1):
            least = 1 if w == h else w * h                 #@ square
            for c in range(1, w // 2 + 1):
                if row[c] + row[w - c] < least:            #@ right
                    least = row[c] + row[w - c]
            for c in range(1, h // 2 + 1):
                if fewest[c][w] + fewest[h - c][w] < least:   #@ down
                    least = fewest[c][w] + fewest[h - c][w]
            row[w] = least
    return fewest[height][width]                           #@ end
`,
        js: `
function fewestSquares(width, height) {
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));   //@ begin
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let least = w === h ? 1 : w * h;                     //@ square
      for (let c = 1; c <= w - c; c++) {
        least = Math.min(least, fewest[h][c] + fewest[h][w - c]);   //@ right
      }
      for (let c = 1; c <= h - c; c++) {
        least = Math.min(least, fewest[c][w] + fewest[h - c][w]);   //@ down
      }
      fewest[h][w] = least;
    }
  }
  return fewest[height][width];                            //@ end
}
`,
        java: `
class Solution {
  static int fewestSquares(int width, int height) {
    int[][] fewest = new int[height + 1][width + 1];       //@ begin
    for (int h = 1; h <= height; h++) {
      for (int w = 1; w <= width; w++) {
        int least = w == h ? 1 : w * h;                    //@ square
        for (int c = 1; c <= w - c; c++) {
          least = Math.min(least, fewest[h][c] + fewest[h][w - c]);   //@ right
        }
        for (int c = 1; c <= h - c; c++) {
          least = Math.min(least, fewest[c][w] + fewest[h - c][w]);   //@ down
        }
        fewest[h][w] = least;
      }
    }
    return fewest[height][width];                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSquares(int width, int height) {
  vector<vector<int>> fewest(height + 1, vector<int>(width + 1, 0));   //@ begin
  for (int h = 1; h <= height; h++) {
    for (int w = 1; w <= width; w++) {
      int least = w == h ? 1 : w * h;                      //@ square
      for (int c = 1; c <= w - c; c++) {
        least = min(least, fewest[h][c] + fewest[h][w - c]);   //@ right
      }
      for (int c = 1; c <= h - c; c++) {
        least = min(least, fewest[c][w] + fewest[h - c][w]);   //@ down
      }
      fewest[h][w] = least;
    }
  }
  return fewest[height][width];                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always cuts off the largest square',
      js: `
function fewestSquares(width, height) {
  let w = width, h = height, squares = 0;
  while (w > 0 && h > 0) {
    if (w < h) [w, h] = [h, w];
    squares += Math.floor(w / h);
    w %= h;
  }
  return squares;
}
`,
    },
    {
      name: 'Cuts into equal squares',
      js: `
function fewestSquares(width, height) {
  let a = width, b = height;
  while (b) [a, b] = [b, a % b];
  return (width / a) * (height / a);
}
`,
    },
    {
      name: 'Cuts only across the longer side',
      js: `
function fewestSquares(width, height) {
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let least = w === h ? 1 : w * h;
      if (w > h) for (let c = 1; c <= w - c; c++) least = Math.min(least, fewest[h][c] + fewest[h][w - c]);
      else for (let c = 1; c <= h - c; c++) least = Math.min(least, fewest[c][w] + fewest[h - c][w]);
      fewest[h][w] = least;
    }
  }
  return fewest[height][width];
}
`,
    },
    {
      name: 'Always cuts in the middle',
      js: `
function fewestSquares(width, height) {
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let least = w === h ? 1 : w * h;
      const x = w >> 1, y = h >> 1;
      if (x) least = Math.min(least, fewest[h][x] + fewest[h][w - x]);
      if (y) least = Math.min(least, fewest[y][w] + fewest[h - y][w]);
      fewest[h][w] = least;
    }
  }
  return fewest[height][width];
}
`,
    },
    {
      name: 'Only the sheet of 1 by 1 counts as done',
      js: `
function fewestSquares(width, height) {
  const fewest = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let least = w * h;
      for (let c = 1; c <= w - c; c++) least = Math.min(least, fewest[h][c] + fewest[h][w - c]);
      for (let c = 1; c <= h - c; c++) least = Math.min(least, fewest[c][w] + fewest[h - c][w]);
      fewest[h][w] = least;
    }
  }
  return fewest[height][width];
}
`,
    },
    {
      name: 'Reads cells that were never filled',
      js: `
function fewestSquares(width, height) {
  const long = Math.max(width, height), short = Math.min(width, height);
  const fewest = Array.from({ length: short + 1 }, () => new Array(long + 1).fill(0));
  for (let h = 1; h <= short; h++) {
    for (let w = h; w <= long; w++) {
      let least = w === h ? 1 : w * h;
      for (let c = 1; c <= w - c; c++) least = Math.min(least, fewest[h][c] + fewest[h][w - c]);
      for (let c = 1; c <= h - c; c++) least = Math.min(least, fewest[c][w] + fewest[h - c][w]);
      fewest[h][w] = least;
    }
  }
  return fewest[short][long];
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting off the largest square each time', text: 'It works for most small sheets, and so it is easy to believe. But a strip of width 1 is the most expensive rest there is. From 6 by 5 on it can be better to begin with two medium pieces.', wrong: 'Always cuts off the largest square', shows: { width: 6, height: 5 } },
    { title: 'Leaving out the cuts across the shorter side', text: 'Cutting the long side seems to bring the sheet closer to a square. For 5 by 6 that way ends at 6 squares, and the 5 squares begin with a cut of the side that measures 5.', wrong: 'Cuts only across the longer side', shows: { width: 5, height: 6 } },
    { title: 'Forgetting that a square is finished', text: 'If only 1 by 1 is written down as done, the sums always end at the number of square centimetres. Each cell where width and height are equal needs its 1 before any cut is tried.', wrong: 'Only the sheet of 1 by 1 counts as done', shows: { width: 2, height: 2 } },
    { title: 'Filling half of the table and reading all of it', text: 'Turned sheets need the same number, so half of the table is enough. But then the two sides have to be put in order before each look. Without that the looks end in cells that still hold 0, and the answer gets too small.', wrong: 'Reads cells that were never filled', shows: { width: 5, height: 2 } },
  ],
  questions: [
    { q: 'How many cuts does the cutter make?', a: 'One less than there are squares. At the start there is one piece, and every cut makes one more out of it. So the way with the fewest squares is also the one with the fewest cuts.' },
    { q: 'Would fewer squares do if the cuts did not have to go straight through?', a: 'Sometimes. The smallest sheet for which it matters is 13 by 11: 6 squares can cover it, lying around each other like the blades of a fan. With straight cuts it takes 8. That other question is much harder, because the pieces can no longer be looked at one by one.' },
    { q: 'How do I get the cuts themselves?', a: 'Write down with each cell which cut gave the smallest sum. Then begin at the whole sheet, read its cut, and go on with both pieces until only squares are left.' },
    { q: 'Is half of the table enough, since a turned sheet needs the same number?', a: 'Yes. Fill only the cells where the width is at least the height, and put the larger number first before every look. That saves half of the time. It is also a good place for mistakes, so check it against the full table.' },
    { q: 'Why is a cut in the middle not always among the best?', a: 'Because the two halves may be awkward themselves. A sheet of 6 by 2 is three squares of side 2. Cut in the middle there are two pieces of 3 by 2, and each of them needs 3 squares.' },
  ],
  related: ['fewest-square-numbers', 'cheapest-order-to-multiply-tables', 'largest-square-of-ones'],
}
