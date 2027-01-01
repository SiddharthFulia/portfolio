const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const by = ([w, h]) => `${w} by ${h}`
// The price of every size, 0 when it is not on the list
const pricesOf = (width, height, panes) => {
  const price = upTo(height + 1).map(() => Array(width + 1).fill(0))
  for (const [w, h, p] of panes) if (w <= width && h <= height) price[h][w] = p
  return price
}
// Every cut without its mirror image: the side it goes across, and after how many centimetres
const cutsOf = (w, h) => [...upTo(w >> 1).map((i) => ['w', i + 1]), ...upTo(h >> 1).map((i) => ['h', i + 1])]
const partsOf = (w, h, [side, c]) => (side === 'w' ? [[c, h], [w - c, h]] : [[w, c], [w, h - c]])
const sumOf = (most, w, h, cut) => partsOf(w, h, cut).reduce((sum, [x, y]) => sum + most[y][x], 0)
// The most money for every width and height
const allOf = (width, height, price) => {
  const most = upTo(height + 1).map(() => Array(width + 1).fill(0))
  for (let h = 1; h <= height; h++) for (let w = 1; w <= width; w++) most[h][w] = Math.max(price[h][w], ...cutsOf(w, h).map((cut) => sumOf(most, w, h, cut)))
  return most
}
const bestCut = (most, price, w, h) => {
  if (most[h][w] === price[h][w]) return null
  const all = cutsOf(w, h).filter((cut) => sumOf(most, w, h, cut) === most[h][w])
  return all.find((cut) => partsOf(w, h, cut).every(([x, y]) => most[y][x])) ?? all[0] // rather two useful parts than one
}
// What a piece ends up as: left edge, upper edge, width, height, price
const fallsInto = (most, price, w, h, x = 0, y = 0) => {
  const cut = bestCut(most, price, w, h)
  if (!cut) return [[x, y, w, h, price[h][w]]]
  return after(most, price, w, h, cut, x, y)
}
const after = (most, price, w, h, cut, x = 0, y = 0) => { const [one, two] = partsOf(w, h, cut); return [...fallsInto(most, price, ...one, x, y), ...fallsInto(most, price, ...two, cut[0] === 'w' ? x + cut[1] : x, cut[0] === 'h' ? y + cut[1] : y)] }
// The sheet, one cell for each square centimetre. The cells of a pane show its price, glass without a price stays grey
const COLOURS = ['good', 'pair', 'now', 'kept']
const touch = ([x, y, w, h], [u, v, s, t]) => x <= u + s && u <= x + w && y <= v + t && v <= y + h && ((x < u + s && u < x + w) || (y < v + t && v < y + h))
const sheet = (width, height, list = [[0, 0, width, height, 0]]) => {
  const rows = upTo(height).map(() => Array(width).fill('')), tone = {}, worn = []
  list.forEach((q, i) => {
    const [x, y, w, h, p] = q
    worn[i] = p ? COLOURS.find((c) => !list.slice(0, i).some((o, k) => worn[k] === c && touch(q, o))) ?? 'good' : 'gone'
    for (const r of upTo(h)) for (const c of upTo(w)) { rows[y + r][x + c] = p || ''; (tone[worn[i]] ??= []).push([y + r, x + c]) }
  })
  return { rows, tone }
}
const block = (x, y, w, h) => upTo(h).flatMap((r) => upTo(w).map((c) => [y + r, x + c]))

export default {
  rank: 20020,
  title: 'Best way to cut up a sheet of glass',
  known: ['two-dimensional cutting stock', 'guillotine cutting'],
  also: ['selling pieces of wood', 'cut a board for the most money', 'rod cutting in two dimensions', 'guillotine cutting problem'],
  level: 'hard',
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Only some sizes of glass have a price, and every cut goes right through a piece. Find the cuts that bring in the most.',

  task: [
    'A glazier has one sheet of ribbed glass, `width` centimetres wide and `height` centimetres high. Each entry `[w, h, price]` of `panes` is a size that customers buy: `w` wide, `h` high, for this price. Any number of panes of each size can be sold.',
    'Glass breaks along a straight line from one edge of a piece to the opposite edge. So every cut turns one piece into two, always at a whole centimetre. The ribs have to run upright, and therefore no pane may be turned.',
    'Return the most money the sheet can bring in. Glass of a size that is not on the list is worth nothing, and it may be left over. No size stands on the list twice, and some may be too large for the sheet.',
  ],
  call: {
    name: 'mostMoney',
    takes: {
      width: { type: 'int', label: 'Width of the sheet', min: 1, max: 200, most: 8 },
      height: { type: 'int', label: 'Height of the sheet', min: 1, max: 200, most: 8 },
      panes: { type: 'int[][]', label: 'Panes [width, height, price]', min: 1, max: 1000000, least: 1, upTo: 10000, most: 5, width: 3 },
    },
    gives: 'long',
    valid({ panes }) {
      if (panes.some((p) => p.length !== 3)) return 'Each pane needs three numbers: width, height and price.'
      if (panes.some(([w, h]) => w > 200 || h > 200)) return 'No pane is wider or higher than 200.'
      if (new Set(panes.map(([w, h]) => w * 1000 + h)).size < panes.length) return 'Each size may stand on the list only once.'
    },
  },
  examples: [
    { in: { width: 7, height: 6, panes: [[5, 4, 31], [3, 2, 5], [3, 4, 13]] }, out: 41, why: 'Cut across the whole width first, after 4 centimetres of the height. The upper part gives the pane for 31, and the strip below gives two panes for 5.' },
    { in: { width: 3, height: 5, panes: [[5, 3, 20], [2, 2, 3]] }, out: 6, why: 'The pane for 20 would only fit if it were turned. So two small ones are left, one above the other.' },
    { in: { width: 4, height: 3, panes: [[4, 3, 23], [2, 3, 12]] }, out: 24, why: 'Somebody would buy the whole sheet for 23. Two halves bring in one more.' },
  ],
  limits: [
    { is: 'A sheet of up to 200 by 200', so: 'There are 40,000 sizes a piece can have, and up to 200 cuts for each of them without the mirror images.' },
    { is: '1 to 10,000 panes with prices from 1 to 1,000,000', so: '40,000 small panes can bring in 40 thousand million. That does not fit into 32 bits.' },
  ],
  hints: [
    'After the first cut there are two pieces. Does it matter for one of them what happens to the other?',
    'Two pieces of the same size always bring in the same. How many different sizes can there be in all, and in which order can you work them out?',
    'For one size compare three things: its own price, every cut through the width and every cut through the height. What does a piece bring in that nobody buys?',
  ],
  asks: {
    views: { sheet: { type: 'grid', label: 'one cell for each square centimetre', look: 'board' } },
    *steps({ width, height }) {
      const plain = (tone) => { const used = new Set(Object.values(tone).flat().map(String)); return { rows: sheet(width, height).rows, tone: { ...tone, gone: block(0, 0, width, height).filter((c) => !used.has(String(c))) } } }
      yield { say: 'The sheet is 7 wide and 6 high. A pane of 5 by 4 brings in 31, one of 3 by 4 brings in 13 and one of 3 by 2 brings in 5.', sheet: sheet(width, height) }
      yield { say: 'Cut off 5 of the width, then 4 of the height: 31. Below it there is room for one pane for 5. Together 36, and the empty glass is left over.', sheet: sheet(width, height, [[0, 0, 5, 4, 31], [0, 4, 3, 2, 5], [3, 4, 2, 2, 0], [5, 0, 2, 6, 0]]) }
      yield { say: 'A pane 4 wide and 5 high is not on the list. Turning the one of 5 by 4 is not allowed, because of the ribs.', sheet: plain({ bad: block(0, 0, 4, 5) }) }
      yield { say: 'Now cut through the height first, after 4. The upper part is 7 by 4, the lower one 7 by 2.', sheet: plain({ pair: block(0, 0, 7, 4), now: block(0, 4, 7, 2) }) }
      yield { say: 'The upper part gives the pane for 31, the lower one two for 5: 31 + 5 + 5 = 41. Nothing brings in more, so return 41.', sheet: sheet(width, height, [[0, 0, 5, 4, 31], [5, 0, 2, 4, 0], [0, 4, 3, 2, 5], [3, 4, 3, 2, 5], [6, 4, 1, 2, 0]]) }
    },
  },
  hidden: [
    { name: 'One square centimetre', in: { width: 1, height: 1, panes: [[1, 1, 8]] }, breaks: 'Looking only at cuts. This sheet cannot be cut, but it can be sold as it is.' },
    { name: 'Nothing fits', in: { width: 2, height: 3, panes: [[3, 3, 9], [2, 4, 8]] }, breaks: 'Writing the price of every pane into the table, or turning one. Both are too large for the sheet, so the answer is 0.' },
    { name: 'The whole sheet sells best', in: { width: 4, height: 3, panes: [[4, 3, 25], [2, 3, 12]] }, breaks: 'Comparing only the cuts with each other. Two halves for 12 each are less than 25 for the whole sheet.', catches: ['Forgets to sell a piece whole'] },
    { name: 'A price, but a low one', in: { width: 6, height: 2, panes: [[3, 2, 5], [1, 2, 2], [6, 2, 9]] }, breaks: 'Selling every piece as soon as its size has a price. Neither 6 by 2 nor 3 by 2 is worth it here, six narrow strips bring in 12.', catches: ['Sells as soon as there is a price'] },
    { name: 'A little is left over', in: { width: 5, height: 1, panes: [[2, 1, 4]] }, breaks: 'Asking for cuts that use up all the glass. Two panes leave one centimetre here, and that is fine.', catches: ['Allows nothing to be left over'] },
    { name: 'Upright only', in: { width: 4, height: 4, panes: [[1, 3, 5], [2, 2, 3]] }, breaks: 'Turning a pane to use the last row. Only four panes of 1 by 3 fit, and the row below them stays empty.', catches: ['Turns the panes'] },
    { name: 'Four around the middle', in: { width: 5, height: 5, panes: [[3, 2, 7], [2, 3, 7], [1, 1, 1]] }, breaks: 'Placing panes where no straight cut can set them free. Four large ones and a small one in the middle would fill the sheet, but the first cut would break one.', catches: ['Fills the area like a bag', 'Uses only one kind of pane'] },
    { name: 'Best for its size, but in the way', in: { width: 4, height: 4, panes: [[3, 3, 20], [2, 2, 8]] }, breaks: 'Beginning with the pane that brings in the most for its area. It stands in the way of four others, which bring in 32.', catches: ['Takes the best price for the area first'] },
    { name: 'Nothing left beside it', in: { width: 5, height: 2, panes: [[3, 2, 13], [5, 1, 10]] }, breaks: 'Cutting out the pane with the best price for its area. What is left beside it, 2 by 2, is worth nothing, while two long ones use all the glass.', catches: ['Takes the best price for the area first'] },
    { name: 'Largest size, small panes', size: 200, make: (r, n) => ({ width: n, height: n, panes: [[1, 1, 1000000]] }), want: ({ width, height }) => width * height * 1000000, breaks: 'Adding up in 32 bits. 40,000 panes for a million each are 40 thousand million.', catches: ['Adds up in 32 bits', 'every-cut'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Working out the same piece again for every way that leads to it. And with 10,000 panes nobody can try them all for each of the 40,000 sizes.', catches: ['every-cut'] },
    { name: 'Largest size, only large panes', size: 200, make: (r, n) => { const least = Math.max(1, n >> 2); return { width: n, height: n, panes: r.shuffle(upTo((n - least + 1) ** 2)).slice(0, 30).map((i) => { const w = least + (i % (n - least + 1)), h = least + Math.floor(i / (n - least + 1)); return [w, h, w * h * 20 + r.int(0, 5000)] }) } }, breaks: 'Asking for cuts without a rest. With thirty large panes there is always glass left over.', catches: ['Allows nothing to be left over', 'every-cut'] },
    { name: 'A long strip', size: 200, make: (r, n) => ({ width: n, height: 1, panes: upTo(Math.min(40, n)).map((i) => [i + 1, 1, 30 * (i + 1) + r.int(0, 60)]) }), breaks: 'Recursion without a memory. Even with a height of 1 the same lengths come up again more often than anybody can count.', catches: ['every-cut'] },
  ],
  random(r, n) {
    if (n) return { width: n, height: n, panes: r.shuffle(upTo(n * n)).slice(0, Math.max(1, Math.min(10000, (n * n) >> 2))).map((i) => { const w = (i % n) + 1, h = Math.floor(i / n) + 1; return [w, h, Math.min(1000000, w * h * 20 + r.int(1, 500))] }) }
    const width = r.int(1, 6), height = r.int(1, 5)
    return { width, height, panes: r.shuffle(upTo(36)).slice(0, r.int(1, 5)).map((i) => { const w = (i % 6) + 1, h = Math.floor(i / 6) + 1; return [w, h, r.int(1, 2 * w * h + 1)] }) }
  },

  approaches: [
    {
      id: 'every-cut',
      name: 'Sell it whole, or try every first cut',
      time: 'O(3^(w + h))', space: 'O(w + h)', growth: false,
      cost: 'w is the width and h the height. One centimetre more makes the work about three times as large, because the same small pieces are cut up again and again. A sheet of 10 by 10 already takes 249 million calls.',
      idea: [
        'With a piece of glass there are only two things to do: sell it as it is, if its size has a price, or cut it once more. Ask for both and take the larger amount.',
        'After a cut there are two smaller pieces. What one of them brings in has nothing to do with the other, so ask the same question for each and add the answers. A cut after 2 of 5 centimetres leaves the same pieces as one after 3, so half of the cuts are enough.',
      ],
      right: 'If a piece is not sold whole, some cut goes through it first, and every cut is tried. A piece that nobody buys and that is not worth cutting brings in 0, and that is counted as well. So no way to use the sheet is left out.',
      use: 'For very small sheets, and as the rule behind the two tables.',
      views: { sheet: { type: 'grid', label: 'what the sheet ends up as, with prices', look: 'board' } },
      *steps({ width, height, panes }) {
        const price = pricesOf(width, height, panes), most = allOf(width, height, price)
        let best = price[height][width]
        yield { at: 'whole', say: best ? `The whole sheet has a price: ${best}. Now see whether cutting brings in more.` : `Nobody buys ${by([width, height])}. Whole, the sheet brings in 0.`, vars: { best }, sheet: sheet(width, height, [[0, 0, width, height, best]]) }
        for (const cut of cutsOf(width, height)) {
          const [side, c] = cut, [one, two] = partsOf(width, height, cut), [a, b] = [one, two].map(([w, h]) => most[h][w]), better = a + b > best
          best = Math.max(best, a + b)
          yield { at: side === 'w' ? 'right' : 'down', say: `Cut the ${side === 'w' ? 'width' : 'height'} after ${c}: ${by(one)} brings in ${a} and ${by(two)} brings in ${b}. Together ${a + b}${better ? ', the most so far' : ''}.`, vars: { c, best }, sheet: sheet(width, height, after(most, price, width, height, cut)) }
        }
        yield { at: 'done', say: `Every first cut has been tried. The most is ${best}.`, vars: { best }, sheet: sheet(width, height, fallsInto(most, price, width, height)) }
        return best
      },
      code: {
        python: `
def most_money(width, height, panes):
    price = {(w, h): p for w, h, p in panes}

    def most(w, h):
        best = price.get((w, h), 0)                        #@ whole
        for c in range(1, w // 2 + 1):
            best = max(best, most(c, h) + most(w - c, h))  #@ right
        for c in range(1, h // 2 + 1):
            best = max(best, most(w, c) + most(w, h - c))  #@ down
        return best                                        #@ done

    return most(width, height)
`,
        js: `
function mostMoney(width, height, panes) {
  const price = Array.from({ length: 201 }, () => new Array(201).fill(0));
  for (const [w, h, p] of panes) price[h][w] = p;
  function most(w, h) {
    let best = price[h][w];                                //@ whole
    for (let c = 1; c <= w - c; c++) {
      best = Math.max(best, most(c, h) + most(w - c, h));  //@ right
    }
    for (let c = 1; c <= h - c; c++) {
      best = Math.max(best, most(w, c) + most(w, h - c));  //@ down
    }
    return best;                                           //@ done
  }
  return most(width, height);
}
`,
        java: `
class Solution {
  static long mostMoney(int width, int height, int[][] panes) {
    int[][] price = new int[201][201];
    for (int[] pane : panes) price[pane[1]][pane[0]] = pane[2];
    return most(price, width, height);
  }

  static long most(int[][] price, int w, int h) {
    long best = price[h][w];                               //@ whole
    for (int c = 1; c <= w - c; c++) {
      best = Math.max(best, most(price, c, h) + most(price, w - c, h));   //@ right
    }
    for (int c = 1; c <= h - c; c++) {
      best = Math.max(best, most(price, w, c) + most(price, w, h - c));   //@ down
    }
    return best;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long most(const vector<vector<int>>& price, int w, int h) {
  long long best = price[h][w];                            //@ whole
  for (int c = 1; c <= w - c; c++) {
    best = max(best, most(price, c, h) + most(price, w - c, h));   //@ right
  }
  for (int c = 1; c <= h - c; c++) {
    best = max(best, most(price, w, c) + most(price, w, h - c));   //@ down
  }
  return best;                                             //@ done
}

long long mostMoney(int width, int height, const vector<vector<int>>& panes) {
  vector<vector<int>> price(201, vector<int>(201, 0));
  for (const auto& pane : panes) price[pane[1]][pane[0]] = pane[2];
  return most(price, width, height);
}
`,
      },
    },
    {
      id: 'table-of-sizes',
      name: 'A table of all sizes, smallest first',
      time: 'O(w · h · (w + h))', space: 'O(w · h)', growth: false,
      cost: 'w is the width and h the height. For each of the w · h sizes at most (w + h) / 2 cuts are tried. For 200 by 200 those are about 4 million sums.',
      idea: [
        'A piece of glass is described by its width and its height. So there are only w · h different questions, and each of them needs its answer once.',
        'Write the answers into a table, widths across and heights down. Begin each size with its price, or with 0 if nobody buys it. Then look at the cuts: two cells in the same row whose widths add up, or two cells in the same column whose heights add up.',
        'Going row by row from the top and from the left in each row, all these cells are filled before they are needed.',
      ],
      right: 'The best use of a piece either sells it whole or begins with a cut. After the cut the two parts do not influence each other, so the best for both together is the sum of the best for each. Both sums and prices are compared for every size, and glass that is left over stands in the table with the value 0.',
      use: 'The usual answer, and hard to beat when small panes are on the list. It also works when something else changes with the size, for example a price for each cut.',
      views: { most: { type: 'grid', label: 'most money: width across, height down' }, sheet: { type: 'grid', label: 'the whole sheet after this first cut', look: 'board' } },
      *steps({ width, height, panes }) {
        const price = pricesOf(width, height, panes), most = allOf(width, height, price), W = upTo(width), H = upTo(height), cell = ([w, h]) => [h - 1, w - 1]
        const draw = (at, say, vars, done, tone = {}, list) => ({ at, say, vars, most: { rows: H.map((h) => W.map((w) => (done(w + 1, h + 1) ? most[h + 1][w + 1] : price[h + 1][w + 1] || ''))), top: W.map((w) => w + 1), left: H.map((h) => h + 1), tone }, sheet: sheet(width, height, list) })
        const listed = panes.filter(([w, h]) => w <= width && h <= height)
        yield draw('begin', `Write down the prices first. ${listed.length === panes.length ? 'All other sizes begin with 0.' : 'Panes that are too large for the sheet are left out.'}`, {}, () => false, { good: listed.map(cell) })
        for (let h = 1; h < height; h++) {
          const cut = bestCut(most, price, width, h), parts = cut && partsOf(width, h, cut)
          yield draw(['size', ...(width > 1 ? ['right'] : []), ...(h > 1 ? ['down'] : [])], `Height ${h}. The last one, ${by([width, h])}, ${cut ? `is best cut into ${by(parts[0])} and ${by(parts[1])}: ${parts.map(([x, y]) => most[y][x]).join(' + ')} = ${most[h][width]}.` : most[h][width] ? `is best sold whole for ${price[h][width]}.` : 'brings in nothing.'}`, { h }, (w, y) => y <= h, { ...(parts ? { pair: parts.map(cell) } : {}), now: [cell([width, h])] })
        }
        let best = price[height][width]
        const before = (w, h) => h < height || w < width
        if (best) yield draw('size', `The whole sheet has a price of its own: ${best}.`, { h: height, w: width, best }, before, { now: [cell([width, height])] }, [[0, 0, width, height, best]])
        for (const cut of cutsOf(width, height)) {
          const parts = partsOf(width, height, cut), [a, b] = parts.map(([x, y]) => most[y][x]), better = a + b > best
          best = Math.max(best, a + b)
          yield draw(cut[0] === 'w' ? 'right' : 'down', `${cut[0] === 'w' ? 'Same row, widths' : 'Same column, heights'} ${cut[1]} and ${(cut[0] === 'w' ? width : height) - cut[1]}: ${a} + ${b} = ${a + b}.${better ? ' The most so far.' : ''}`, { h: height, w: width, best }, before, { pair: parts.map(cell), now: [cell([width, height])] }, after(most, price, width, height, cut))
        }
        yield draw('end', `The last cell stands for the whole sheet: ${best}.`, { best }, () => true, { good: [cell([width, height])] }, fallsInto(most, price, width, height))
        return best
      },
      code: {
        python: `
def most_money(width, height, panes):
    most = [[0] * (width + 1) for _ in range(height + 1)]
    for w, h, price in panes:
        if w <= width and h <= height:
            most[h][w] = price                             #@ begin
    for h in range(1, height + 1):
        row = most[h]
        for w in range(1, width + 1):
            best = row[w]                                  #@ size
            for c in range(1, w // 2 + 1):
                if row[c] + row[w - c] > best:             #@ right
                    best = row[c] + row[w - c]
            for c in range(1, h // 2 + 1):
                if most[c][w] + most[h - c][w] > best:     #@ down
                    best = most[c][w] + most[h - c][w]
            row[w] = best
    return most[height][width]                             #@ end
`,
        js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (const [w, h, price] of panes) {
    if (w <= width && h <= height) most[h][w] = price;     //@ begin
  }
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let best = most[h][w];                               //@ size
      for (let c = 1; c <= w - c; c++) {
        best = Math.max(best, most[h][c] + most[h][w - c]);   //@ right
      }
      for (let c = 1; c <= h - c; c++) {
        best = Math.max(best, most[c][w] + most[h - c][w]);   //@ down
      }
      most[h][w] = best;
    }
  }
  return most[height][width];                              //@ end
}
`,
        java: `
class Solution {
  static long mostMoney(int width, int height, int[][] panes) {
    long[][] most = new long[height + 1][width + 1];
    for (int[] pane : panes) {
      if (pane[0] <= width && pane[1] <= height) most[pane[1]][pane[0]] = pane[2];   //@ begin
    }
    for (int h = 1; h <= height; h++) {
      for (int w = 1; w <= width; w++) {
        long best = most[h][w];                            //@ size
        for (int c = 1; c <= w - c; c++) {
          best = Math.max(best, most[h][c] + most[h][w - c]);   //@ right
        }
        for (int c = 1; c <= h - c; c++) {
          best = Math.max(best, most[c][w] + most[h - c][w]);   //@ down
        }
        most[h][w] = best;
      }
    }
    return most[height][width];                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostMoney(int width, int height, const vector<vector<int>>& panes) {
  vector<vector<long long>> most(height + 1, vector<long long>(width + 1, 0));
  for (const auto& pane : panes) {
    if (pane[0] <= width && pane[1] <= height) most[pane[1]][pane[0]] = pane[2];   //@ begin
  }
  for (int h = 1; h <= height; h++) {
    for (int w = 1; w <= width; w++) {
      long long best = most[h][w];                         //@ size
      for (int c = 1; c <= w - c; c++) {
        best = max(best, most[h][c] + most[h][w - c]);     //@ right
      }
      for (int c = 1; c <= h - c; c++) {
        best = max(best, most[c][w] + most[h - c][w]);     //@ down
      }
      most[h][w] = best;
    }
  }
  return most[height][width];                              //@ end
}
`,
      },
    },
    {
      id: 'only-where-panes-end',
      name: 'Cut only where panes can end',
      time: 'O(a · b · (a + b))', space: 'O(w · h)', growth: false,
      cost: 'a is how many widths can be made by adding up widths of panes, b the same for heights. With thirty panes of at least 50 by 50 on a large sheet most lengths drop out. With a pane of 1 by 1 none do, and it is the same work as before.',
      idea: [
        'Push all panes as far to the left and to the top as they go. Each one then begins where others end. So its left edge lies at a sum of pane widths and its upper edge at a sum of pane heights.',
        'All other lengths are useless: with panes 3 and 5 wide a piece of 7 is worth exactly as much as one of 6, because 7 is no such sum.',
        'So find these sums first, and for each length the largest sum that is not above it. Then fill in only the rows and columns of the table that belong to a sum, and read every other length as the next smaller sum.',
      ],
      right: 'Take the best cuts and move one of them to the left until it meets the last pane edge before it. The left part loses only glass that nobody uses, and the right part gets larger, so nothing is lost. Do that with all cuts, and every piece has a width that is a sum of pane widths, except for the rest at the right edge. That rest counts as the next smaller sum. Heights work the same way.',
      use: 'When all panes are large compared with the sheet, or the sheet is measured in millimetres. Then only few lengths are sums, and the table gets small.',
      views: { most: { type: 'grid', label: 'most money, only for lengths that are sums' } },
      *steps({ width, height, panes }) {
        const price = pricesOf(width, height, panes), most = allOf(width, height, price)
        const below = (length, side) => { const list = [0]; for (let v = 1; v <= length; v++) list.push(panes.some((p) => p[side] <= v && list[v - p[side]] === v - p[side]) ? v : list[v - 1]); return list }
        const across = below(width, 0), down = below(height, 1), W = across.filter((s, v) => v && s === v), H = down.filter((s, v) => v && s === v)
        const cell = ([w, h]) => [H.indexOf(h), W.indexOf(w)], full = W.length && H.length
        const draw = (at, say, vars, done, tone = {}) => ({ at, say, vars, most: full ? { rows: H.map((h, r) => W.map((w, c) => (done(r, c) ? most[h][w] : price[h][w] || ''))), top: W, left: H, tone } : { rows: [['']], tone: { gone: [[0, 0]] } } })
        const list = (all, side, length) => (all.length ? `The sums of pane ${side}s up to ${length} are ${all.join(', ')}.${all.at(-1) < length ? ` A ${side} of ${length} counts as ${all.at(-1)}.` : ''}` : `Every pane has a ${side} above ${length}.`)
        const empty = () => false
        yield draw('widths', list(W, 'width', width), { width }, empty)
        yield draw('heights', list(H, 'height', height), { height }, empty)
        if (full) yield draw('begin', `${W.length * H.length} of ${width * height} sizes are left. Write down the prices.`, {}, empty, { good: panes.filter(([w, h]) => w <= width && h <= height).map(cell) })
        for (let r = 0; r < H.length && full; r++) {
          for (let c = H.length * W.length > 12 ? W.length - 1 : 0; c < W.length; c++) {
            const h = H[r], w = W[c], m = most[h][w], marks = ['size', ...(2 * W[0] <= w ? ['right'] : []), ...(2 * H[0] <= h ? ['down'] : [])]
            const ways = [...W.filter((x) => 2 * x <= w).map((x) => [[x, h], [across[w - x], h]]), ...H.filter((y) => 2 * y <= h).map((y) => [[w, y], [w, down[h - y]]])]
            const best = ways.find((two) => two.reduce((s, [x, y]) => s + most[y][x], 0) === m), less = [[across[w - 1], h], [w, down[h - 1]]].find(([x, y]) => x && y && most[y][x] === m)
            const why = m === price[h][w] ? `sold whole for ${m}` : less ? `no more than ${by(less)}, so ${m}` : best ? `${by(best[0])} and ${by(best[1])}, ${best.map(([x, y]) => most[y][x]).join(' + ')} = ${m}` : 'nothing, 0'
            yield draw(marks, `${W.length * H.length > 12 ? `Row ${h} up to its last size, ` : ''}${by([w, h])}: ${why}.`, { h, w, best: m }, (y, x) => y < r || (y === r && x <= c), { pair: (m === price[h][w] ? [] : less ? [less] : best ?? []).map(cell), now: [[r, c]] })
          }
        }
        yield draw('end', full ? `The whole sheet counts as ${by([across[width], down[height]])}, and that brings in ${most[height][width]}.` : 'No pane fits into the sheet, so it brings in 0.', {}, () => true, full ? { good: [[H.length - 1, W.length - 1]] } : {})
        return most[height][width]
      },
      code: {
        python: `
def most_money(width, height, panes):
    across = sums_below(width, {pane[0] for pane in panes})   #@ widths
    down = sums_below(height, {pane[1] for pane in panes})    #@ heights
    most = [[0] * (width + 1) for _ in range(height + 1)]
    for w, h, price in panes:
        if w <= width and h <= height:
            most[h][w] = price                                #@ begin
    for h in range(1, height + 1):
        if down[h] < h:
            continue
        row = most[h]
        for w in range(1, width + 1):
            if across[w] < w:
                continue
            best = max(row[w], row[across[w - 1]], most[down[h - 1]][w])   #@ size
            c = across[w // 2]
            while c > 0:
                if row[c] + row[across[w - c]] > best:        #@ right
                    best = row[c] + row[across[w - c]]
                c = across[c - 1]
            c = down[h // 2]
            while c > 0:
                if most[c][w] + most[down[h - c]][w] > best:  #@ down
                    best = most[c][w] + most[down[h - c]][w]
                c = down[c - 1]
            row[w] = best
    return most[down[height]][across[width]]                  #@ end


def sums_below(length, sizes):
    below = [0] * (length + 1)
    for v in range(1, length + 1):
        fits = any(s <= v and below[v - s] == v - s for s in sizes)
        below[v] = v if fits else below[v - 1]
    return below
`,
        js: `
function mostMoney(width, height, panes) {
  const across = sumsBelow(width, panes, 0);                  //@ widths
  const down = sumsBelow(height, panes, 1);                   //@ heights
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (const [w, h, price] of panes) {
    if (w <= width && h <= height) most[h][w] = price;        //@ begin
  }
  for (let h = 1; h <= height; h++) {
    if (down[h] < h) continue;
    for (let w = 1; w <= width; w++) {
      if (across[w] < w) continue;
      let best = Math.max(most[h][w], most[h][across[w - 1]], most[down[h - 1]][w]);   //@ size
      for (let c = across[w >> 1]; c > 0; c = across[c - 1]) {
        best = Math.max(best, most[h][c] + most[h][across[w - c]]);   //@ right
      }
      for (let c = down[h >> 1]; c > 0; c = down[c - 1]) {
        best = Math.max(best, most[c][w] + most[down[h - c]][w]);     //@ down
      }
      most[h][w] = best;
    }
  }
  return most[down[height]][across[width]];                   //@ end
}

function sumsBelow(length, panes, side) {
  const below = new Array(length + 1).fill(0);
  for (let v = 1; v <= length; v++) {
    below[v] = below[v - 1];
    for (const pane of panes) {
      const rest = v - pane[side];
      if (rest >= 0 && below[rest] === rest) below[v] = v;
    }
  }
  return below;
}
`,
        java: `
class Solution {
  static long mostMoney(int width, int height, int[][] panes) {
    int[] across = sumsBelow(width, panes, 0);                //@ widths
    int[] down = sumsBelow(height, panes, 1);                 //@ heights
    long[][] most = new long[height + 1][width + 1];
    for (int[] pane : panes) {
      if (pane[0] <= width && pane[1] <= height) most[pane[1]][pane[0]] = pane[2];   //@ begin
    }
    for (int h = 1; h <= height; h++) {
      if (down[h] < h) continue;
      for (int w = 1; w <= width; w++) {
        if (across[w] < w) continue;
        long less = Math.max(most[h][across[w - 1]], most[down[h - 1]][w]);
        long best = Math.max(most[h][w], less);               //@ size
        for (int c = across[w / 2]; c > 0; c = across[c - 1]) {
          best = Math.max(best, most[h][c] + most[h][across[w - c]]);   //@ right
        }
        for (int c = down[h / 2]; c > 0; c = down[c - 1]) {
          best = Math.max(best, most[c][w] + most[down[h - c]][w]);     //@ down
        }
        most[h][w] = best;
      }
    }
    return most[down[height]][across[width]];                 //@ end
  }

  static int[] sumsBelow(int length, int[][] panes, int side) {
    int[] below = new int[length + 1];
    for (int v = 1; v <= length; v++) {
      below[v] = below[v - 1];
      for (int[] pane : panes) {
        int rest = v - pane[side];
        if (rest >= 0 && below[rest] == rest) below[v] = v;
      }
    }
    return below;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> sumsBelow(int length, const vector<vector<int>>& panes, int side) {
  vector<int> below(length + 1, 0);
  for (int v = 1; v <= length; v++) {
    below[v] = below[v - 1];
    for (const auto& pane : panes) {
      int rest = v - pane[side];
      if (rest >= 0 && below[rest] == rest) below[v] = v;
    }
  }
  return below;
}

long long mostMoney(int width, int height, const vector<vector<int>>& panes) {
  vector<int> across = sumsBelow(width, panes, 0);            //@ widths
  vector<int> down = sumsBelow(height, panes, 1);             //@ heights
  vector<vector<long long>> most(height + 1, vector<long long>(width + 1, 0));
  for (const auto& pane : panes) {
    if (pane[0] <= width && pane[1] <= height) most[pane[1]][pane[0]] = pane[2];   //@ begin
  }
  for (int h = 1; h <= height; h++) {
    if (down[h] < h) continue;
    for (int w = 1; w <= width; w++) {
      if (across[w] < w) continue;
      long long less = max(most[h][across[w - 1]], most[down[h - 1]][w]);
      long long best = max(most[h][w], less);                 //@ size
      for (int c = across[w / 2]; c > 0; c = across[c - 1]) {
        best = max(best, most[h][c] + most[h][across[w - c]]);   //@ right
      }
      for (int c = down[h / 2]; c > 0; c = down[c - 1]) {
        best = max(best, most[c][w] + most[down[h - c]][w]);     //@ down
      }
      most[h][w] = best;
    }
  }
  return most[down[height]][across[width]];                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the best price for the area first',
      js: `
function mostMoney(width, height, panes) {
  const order = panes.map(([w, h, price]) => [w, h, price, price / (w * h)]).sort((a, b) => b[3] - a[3]);
  function cut(w, h) {
    const pane = order.find((p) => p[0] <= w && p[1] <= h);
    if (!pane) return 0;
    return pane[2] + cut(w - pane[0], h) + cut(pane[0], h - pane[1]);
  }
  return cut(width, height);
}
`,
    },
    {
      name: 'Turns the panes',
      js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (const [w, h, price] of panes) {
    if (w <= width && h <= height) most[h][w] = Math.max(most[h][w], price);
    if (h <= width && w <= height) most[w][h] = Math.max(most[w][h], price);
  }
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      for (let c = 1; c <= w - c; c++) most[h][w] = Math.max(most[h][w], most[h][c] + most[h][w - c]);
      for (let c = 1; c <= h - c; c++) most[h][w] = Math.max(most[h][w], most[c][w] + most[h - c][w]);
    }
  }
  return most[height][width];
}
`,
    },
    {
      name: 'Uses only one kind of pane',
      js: `
function mostMoney(width, height, panes) {
  return Math.max(...panes.map(([w, h, price]) => Math.floor(width / w) * Math.floor(height / h) * price));
}
`,
    },
    {
      name: 'Fills the area like a bag',
      js: `
function mostMoney(width, height, panes) {
  const most = new Array(width * height + 1).fill(0), sizes = new Map();
  for (const [w, h, price] of panes) if (w <= width && h <= height) sizes.set(w * h, Math.max(sizes.get(w * h) ?? 0, price));
  for (let a = 1; a < most.length; a++) {
    for (const [size, price] of sizes) if (size <= a) most[a] = Math.max(most[a], most[a - size] + price);
  }
  return most[width * height];
}
`,
    },
    {
      name: 'Allows nothing to be left over',
      js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(-Infinity));
  for (const [w, h, price] of panes) if (w <= width && h <= height) most[h][w] = price;
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      for (let c = 1; c <= w - c; c++) most[h][w] = Math.max(most[h][w], most[h][c] + most[h][w - c]);
      for (let c = 1; c <= h - c; c++) most[h][w] = Math.max(most[h][w], most[c][w] + most[h - c][w]);
    }
  }
  return Math.max(0, most[height][width]);
}
`,
    },
    {
      name: 'Sells as soon as there is a price',
      js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (const [w, h, price] of panes) if (w <= width && h <= height) most[h][w] = price;
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      if (most[h][w] > 0) continue;
      for (let c = 1; c <= w - c; c++) most[h][w] = Math.max(most[h][w], most[h][c] + most[h][w - c]);
      for (let c = 1; c <= h - c; c++) most[h][w] = Math.max(most[h][w], most[c][w] + most[h - c][w]);
    }
  }
  return most[height][width];
}
`,
    },
    {
      name: 'Forgets to sell a piece whole',
      js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Array(width + 1).fill(0));
  for (const [w, h, price] of panes) if (w <= width && h <= height) most[h][w] = price;
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      let best = 0;
      for (let c = 1; c <= w - c; c++) best = Math.max(best, most[h][c] + most[h][w - c]);
      for (let c = 1; c <= h - c; c++) best = Math.max(best, most[c][w] + most[h - c][w]);
      if (best > 0) most[h][w] = best;
    }
  }
  return most[height][width];
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'Only thousands of panes at the highest prices go beyond 32 bits, and a sheet for them is large.',
      js: `
function mostMoney(width, height, panes) {
  const most = Array.from({ length: height + 1 }, () => new Int32Array(width + 1));
  for (const [w, h, price] of panes) if (w <= width && h <= height) most[h][w] = price;
  for (let h = 1; h <= height; h++) {
    for (let w = 1; w <= width; w++) {
      for (let c = 1; c <= w - c; c++) most[h][w] = Math.max(most[h][w], most[h][c] + most[h][w - c]);
      for (let c = 1; c <= h - c; c++) most[h][w] = Math.max(most[h][w], most[c][w] + most[h - c][w]);
    }
  }
  return most[height][width];
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the best price for its area', text: 'The pane that brings in the most for each square centimetre can leave strips that nobody buys. Only trying every cut shows whether the rest makes up for it.', wrong: 'Takes the best price for the area first', shows: { width: 4, height: 4, panes: [[3, 3, 20], [2, 2, 8]] } },
    { title: 'Turning the panes', text: 'Width and height mean different things here, because the ribs have to run upright. 5 by 3 and 3 by 5 are two sizes, and only the one on the list has a price.', wrong: 'Turns the panes', shows: { width: 2, height: 4, panes: [[3, 1, 9], [2, 1, 2]] } },
    { title: 'Selling as soon as somebody would buy', text: 'A size on the list may still be worth more in pieces. The price is one of the choices, next to all the cuts, and not the end of the search.', wrong: 'Sells as soon as there is a price', shows: { width: 2, height: 2, panes: [[2, 2, 5], [1, 1, 2]] } },
    { title: 'Leaving no glass over', text: 'If a size without a price counts as impossible instead of as 0, then only cuts without any rest are found. Glass that nobody buys may lie on the floor.', wrong: 'Allows nothing to be left over', shows: { width: 3, height: 1, panes: [[2, 1, 6]] } },
  ],
  questions: [
    { q: 'What if the panes may be turned?', a: 'Write each price into the table twice, at width and height and the other way round, and keep the larger one if both are on the list. Everything else stays. Then the table is also the same on both sides of its diagonal, and half of it is enough.' },
    { q: 'How do I find out where to cut?', a: 'Keep the best cut for each size next to its value, or look for it afterwards: begin with the whole sheet, find the cut whose two parts add up to its value, and go on with both parts.' },
    { q: 'Why does every cut have to go right through?', a: 'Because glass breaks that way, and because it makes the question easy: after each cut there are two sheets again. If panes may lie anywhere, four of them can turn around a middle one, and no table of sizes describes the rest. For that nobody knows a quick way.' },
    { q: 'What if each size can be sold only once?', a: 'Then the two parts of a cut are no longer independent, because both may want the same pane. The table would have to remember which panes are gone, and that grows far too fast. The sums of this question depend on an unlimited number of buyers.' },
    { q: 'Is this the same as cutting up a rod?', a: 'With a height of 1 it is exactly that: a rod with a price for each length. One row of the table is then enough. The second direction adds the same step once more, for the columns.' },
  ],
  related: ['fewest-squares-from-straight-cuts', 'items-you-may-take-again', 'cheapest-order-to-multiply-tables'],
}
