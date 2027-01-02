const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rowOf = (r, from, to) => range(from, to).map((c) => [r, c])
const columnOf = (c, from, to) => range(from, to).map((r) => [r, c])
const cellsOf = (prices) => prices.flatMap((row, r) => rowOf(r, 0, row.length))

export default {
  rank: 236,
  title: 'Find a number when rows and columns rise',
  known: ['saddleback search', 'staircase search'],
  also: ['search a 2d matrix with sorted rows and columns', 'search in a young tableau'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['binary search', 'matrix', 'two pointers'],
  topics: ['searching', 'divide-conquer'],
  about: 'In a grid every row rises to the right and every column rises downwards. Is a certain number in it?',

  task: [
    'A workshop builds picture frames to measure. Its price list `prices` has a row for each height and a column for each width. A wider frame never costs less than a narrower one of the same height, and a higher one never less than a lower one of the same width.',
    'You have a voucher for exactly `voucher` euros, and there is no change. Return `true` if some frame costs exactly this much, and `false` if none does.',
  ],
  call: {
    name: 'hasPrice',
    takes: {
      prices: { type: 'int[][]', label: 'Price list', min: 0, max: 1000000, least: 1, upTo: 300, most: 6 },
      voucher: { type: 'int', label: 'Voucher', min: 0, max: 1000000 },
    },
    gives: 'bool',
    valid({ prices }) {
      const cols = prices[0].length
      if (!cols || prices.some((row) => row.length !== cols)) return 'Price list: all rows need the same number of prices, at least one.'
      if (cols > 300) return 'Price list: at most 300 prices in a row.'
      if (prices.some((row, r) => row.some((x, c) => (c && row[c - 1] > x) || (r && prices[r - 1][c] > x)))) return 'Price list: no price may be lower than the one to its left or the one above it.'
    },
  },
  examples: [
    { in: { prices: [[3, 7, 12, 16, 21], [5, 9, 14, 19, 24], [8, 13, 18, 22, 27], [11, 15, 20, 25, 30]], voucher: 13 }, out: true, why: 'The frame of the third height and the second width costs 13.' },
    { in: { prices: [[2, 6, 9], [4, 11, 17]], voucher: 10 }, out: false, why: '9 is too cheap and 11 too dear. Nothing costs exactly 10.' },
    { in: { prices: [[5], [5], [8]], voucher: 5 }, out: true, why: 'There may be a single width, and two frames may cost the same.' },
  ],
  limits: [
    { is: '1 to 300 heights and 1 to 300 widths', so: 'That makes up to 90,000 prices. A clever walk needs to look at 599 of them at most.' },
    { is: 'Prices never fall to the right or downwards', so: 'So each price says something about a whole part of its row and of its column. But the rows overlap: the next row starts lower than this one ends.', met: ({ prices }) => prices.length > 1 && prices[0].length > 1 },
  ],
  hints: [
    'Every row is a sorted list on its own. What does that give you, and what does it leave unused?',
    'Look at the price in the top right corner. It is the highest of its row. What is it in its column?',
    'If that price is too high, all others in its column are too high as well. If it is too low, all others in its row are too low. Either way something can go.',
  ],
  asks: {
    views: { prices: { type: 'grid', label: 'prices, higher downwards, wider to the right' } },
    *steps({ prices, voucher }) {
      const draw = (say, tone = {}) => ({ say, vars: { voucher }, prices: { rows: prices, tone } })
      yield draw('You get a price list with four heights and five widths, and a voucher for 13.')
      yield draw('Every row rises to the right, every column rises downwards.', { pair: rowOf(1, 0, 5), now: columnOf(3, 0, 4) })
      yield draw('Row after row it is not one sorted list: the first row ends with 21, the second begins with 5.', { bad: [[0, 4], [1, 0]] })
      yield draw('12 or 14 is close, but does not count. The voucher has to be used up exactly.', { bad: [[0, 2], [1, 2]] })
      yield draw('In the third row there is a 13. The answer is true, the place is not asked for.', { good: [[2, 1]] })
    },
  },
  hidden: [
    { name: 'One price, the right one', in: { prices: [[6]], voucher: 6 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Right before a price one euro higher', in: { prices: [[1, 4, 5], [6, 8, 9]], voucher: 4 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'In the bottom left corner', in: { prices: [[1, 3, 7], [2, 7, 9], [4, 8, 12]], voucher: 4 }, breaks: 'Code that goes right along the first row and then straight down.', catches: ['Takes the grid for one long sorted list', 'Goes right along the first row and then straight down'] },
    { name: 'In the bottom right corner', in: { prices: [[1, 2, 3], [2, 4, 6], [3, 6, 9]], voucher: 9 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'In the top right corner', in: { prices: [[1, 5, 10], [2, 6, 11], [3, 7, 12]], voucher: 10 }, breaks: 'Code that searches only the last row that begins low enough.', catches: ['Takes the grid for one long sorted list', 'Searches only the last row that begins low enough'] },
    { name: 'In every range, but not there', in: { prices: [[1, 4, 9, 20], [2, 8, 15, 22], [5, 11, 17, 25]], voucher: 10 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Cheaper than everything', in: { prices: [[3, 5], [4, 8]], voucher: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Dearer than everything', in: { prices: [[3, 5], [4, 8]], voucher: 40 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Many equal prices', in: { prices: [[2, 2, 2], [2, 2, 7], [2, 7, 7]], voucher: 7 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Lowest and highest price', in: { prices: [[0, 999999], [1, 1000000]], voucher: 1000000 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A price of 0', in: { prices: [[0, 2], [1, 3]], voucher: 0 }, breaks: 'Code that takes the price 0 for an empty place.' },
    { name: 'At the start of the second row', in: { prices: [[1, 3, 9], [4, 6, 10], [5, 8, 12]], voucher: 4 }, breaks: 'Code that takes the grid for one long sorted list, or that goes right along the first row and then straight down.', catches: ['Takes the grid for one long sorted list', 'Goes right along the first row and then straight down'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 5), prices = []
    for (let y = 0; y < rows; y++) { prices.push([]); for (let x = 0; x < cols; x++) prices[y].push(Math.max(prices[y - 1]?.[x] ?? 0, prices[y][x - 1] ?? 0) + r.int(0, n ? 900 : 6)) }
    return { prices, voucher: r.chance(0.5) ? r.pick(r.pick(prices)) : r.int(0, prices[rows - 1][cols - 1] + 2) }
  },
  // Only even prices and an odd voucher, which leads the walk past every row and column
  worst: (n) => ({ prices: Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => 2 * (r + c))), voucher: 2 * n - 1 }),

  approaches: [
    {
      id: 'every-price',
      name: 'Look at every price',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'r is the number of rows, c the number of columns. When the price is not in the list, every cell is read: 90,000 for the largest list.',
      idea: ['Go through the list row by row and compare each price with the voucher. Stop as soon as one is equal. The order of the prices is not used at all.'],
      right: 'No cell is left out. If there is a frame at the right price, the walk comes past it, and if the walk ends without a hit, there is none.',
      use: 'For small lists, or when nobody can promise that the rows and columns really rise.',
      views: { prices: { type: 'grid', label: 'prices' } },
      *steps({ prices, voucher }) {
        const cols = prices[0].length
        for (let r = 0; r < prices.length; r++) {
          const c = prices[r].indexOf(voucher), before = range(0, r).flatMap((y) => rowOf(y, 0, cols))
          if (c > 0) yield { at: 'look', say: `Row ${r}: ${prices[r].slice(0, c).join(', ')} ${c > 1 ? 'are' : 'is'} not ${voucher}. Look at the next one.`, vars: { voucher, r }, prices: { rows: prices, tone: { gone: before, now: rowOf(r, 0, c) } } }
          if (c >= 0) { yield { at: 'found', say: `Row ${r}, column ${c}: this frame costs ${voucher}. The answer is true.`, vars: { voucher, r, c }, prices: { rows: prices, tone: { gone: [...before, ...rowOf(r, 0, c)], good: [[r, c]] } } }; return true }
          yield { at: 'look', say: `Row ${r}: none of ${cols > 1 ? `its ${cols} prices` : 'its prices'} is ${voucher}. ${r < prices.length - 1 ? 'Go on with the next row.' : 'That was the last row.'}`, vars: { voucher, r }, prices: { rows: prices, tone: { gone: before, now: rowOf(r, 0, cols) } } }
        }
        yield { at: 'none', say: `Every price was looked at, and none is ${voucher}. The answer is false.`, vars: { voucher }, prices: { rows: prices, tone: { gone: cellsOf(prices) } } }
        return false
      },
      code: {
        python: `
def has_price(prices, voucher):
    for row in prices:
        for price in row:
            if price == voucher:              #@ look
                return True                   #@ found
    return False                              #@ none
`,
        js: `
function hasPrice(prices, voucher) {
  for (const row of prices) {
    for (const price of row) {
      if (price === voucher) {                //@ look
        return true;                          //@ found
      }
    }
  }
  return false;                               //@ none
}
`,
        java: `
class Solution {
  static boolean hasPrice(int[][] prices, int voucher) {
    for (int[] row : prices) {
      for (int price : row) {
        if (price == voucher) {               //@ look
          return true;                        //@ found
        }
      }
    }
    return false;                             //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasPrice(const vector<vector<int>>& prices, int voucher) {
  for (const vector<int>& row : prices) {
    for (int price : row) {
      if (price == voucher) {                 //@ look
        return true;                          //@ found
      }
    }
  }
  return false;                               //@ none
}
`,
      },
    },
    {
      id: 'halve-each-row',
      name: 'Halve each row on its own',
      time: 'O(r log c)', space: 'O(1)', growth: false,
      cost: 'A row of c prices takes about log c looks, and there are r rows. With 300 rows and 300 columns that is at most 2,700 looks.',
      idea: [
        'Every row is sorted, so look for the voucher in it by halving: compare the price in the middle, then go on in the left or in the right half.',
        'Do that for one row after the other. As soon as a row begins with a price above the voucher, stop: all rows below begin even higher.',
      ],
      right: 'Halving finds a price in a sorted row for sure if it is there. Every row is searched, except those that begin too high, and in such a row all prices are too high. So the voucher cannot be overlooked.',
      use: 'When there are few rows and very many columns: with 3 rows and 100,000 columns this needs some 50 looks. If the list is higher than wide, halve the columns instead.',
      views: { prices: { type: 'grid', label: 'prices' } },
      *steps({ prices, voucher }) {
        const cols = prices[0].length
        for (let r = 0; r < prices.length; r++) {
          const above = range(0, r).flatMap((y) => rowOf(y, 0, cols))
          if (prices[r][0] > voucher) { yield { at: 'stop', say: `Row ${r} begins with ${prices[r][0]}, which is more than ${voucher}. So does every row below, and nothing in them can fit.`, vars: { voucher, r }, prices: { rows: prices, tone: { gone: above, bad: range(r, prices.length).flatMap((y) => rowOf(y, 0, cols)) } } }; break }
          let lo = 0, hi = cols - 1
          while (lo <= hi) {
            const middle = (lo + hi) >> 1, x = prices[r][middle], hit = x === voucher, was = [lo, hi]
            if (x < voucher) lo = middle + 1; else hi = middle - 1
            const less = x < voucher, end = !hit && lo > hi
            yield { at: hit ? 'found' : less ? 'right' : 'left', say: hit ? `Row ${r}, the middle of what is left: ${x}. That is the voucher, so the answer is true.` : `Row ${r}: ${x} is too ${less ? 'low' : 'high'}. ${end ? `No place is left here, so ${voucher} is not in this row.` : `Go on ${less ? 'to its right' : 'to its left'}.`}`, vars: { voucher, r, lo: was[0], hi: was[1], middle }, prices: { rows: prices, tone: { gone: [...above, ...rowOf(r, 0, was[0]), ...rowOf(r, was[1] + 1, cols)], pair: rowOf(r, was[0], was[1] + 1), [hit ? 'good' : 'now']: [[r, middle]] } } }
            if (hit) return true
          }
        }
        yield { at: 'none', say: `${voucher} is in no row. The answer is false.`, vars: { voucher }, prices: { rows: prices, tone: { gone: cellsOf(prices) } } }
        return false
      },
      code: {
        python: `
def has_price(prices, voucher):
    for row in prices:
        if row[0] > voucher:
            break                             #@ stop
        lo, hi = 0, len(row) - 1
        while lo <= hi:
            middle = (lo + hi) // 2
            if row[middle] == voucher:
                return True                   #@ found
            if row[middle] < voucher:
                lo = middle + 1               #@ right
            else:
                hi = middle - 1               #@ left
    return False                              #@ none
`,
        js: `
function hasPrice(prices, voucher) {
  for (const row of prices) {
    if (row[0] > voucher) break;              //@ stop
    let lo = 0, hi = row.length - 1;
    while (lo <= hi) {
      const middle = (lo + hi) >> 1;
      if (row[middle] === voucher) return true;   //@ found
      if (row[middle] < voucher) lo = middle + 1;   //@ right
      else hi = middle - 1;                   //@ left
    }
  }
  return false;                               //@ none
}
`,
        java: `
class Solution {
  static boolean hasPrice(int[][] prices, int voucher) {
    for (int[] row : prices) {
      if (row[0] > voucher) break;            //@ stop
      int lo = 0, hi = row.length - 1;
      while (lo <= hi) {
        int middle = (lo + hi) / 2;
        if (row[middle] == voucher) return true;   //@ found
        if (row[middle] < voucher) lo = middle + 1;   //@ right
        else hi = middle - 1;                 //@ left
      }
    }
    return false;                             //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasPrice(const vector<vector<int>>& prices, int voucher) {
  for (const vector<int>& row : prices) {
    if (row[0] > voucher) break;              //@ stop
    int lo = 0, hi = (int)row.size() - 1;
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      if (row[middle] == voucher) return true;   //@ found
      if (row[middle] < voucher) lo = middle + 1;   //@ right
      else hi = middle - 1;                   //@ left
    }
  }
  return false;                               //@ none
}
`,
      },
    },
    {
      id: 'walk-the-stairs',
      name: 'Walk like on stairs from the top right',
      time: 'O(r + c)', space: 'O(1)', growth: false,
      cost: 'Every step gives up a whole row or a whole column, and there are r + c of them. For the largest list that is at most 599 looks.',
      idea: [
        'Start in the top right corner. This price is the highest of its row and the lowest of its column.',
        'If it is too high, the whole column is too high: step to the left. If it is too low, the whole row is too low: step down. The way looks like a staircase, and it ends at the voucher or outside the list.',
      ],
      right: 'The walk always stands in the top right corner of what is still possible. A price that is too high has only higher ones below it, so its column can go. One that is too low has only lower ones to its left, so its row can go. Nothing is given up that could be equal to the voucher, so if it is in the list, the walk meets it.',
      use: 'When both the rows and the columns are sorted and the list is about as wide as it is high. The same walk also counts how many prices are at most as high as a given one.',
      views: { prices: { type: 'grid', label: 'prices still possible' } },
      *steps({ prices, voucher }) {
        const rows = prices.length, cols = prices[0].length, way = []
        let r = 0, c = cols - 1
        const gone = () => cellsOf(prices).filter(([y, x]) => y < r || x > c)
        const draw = (at, say, tone, vars) => ({ at, say, vars: { voucher, ...(vars ?? { r, c }) }, prices: { rows: prices, tone, arrows: way.slice(1).map((q, i) => [way[i], q]) } })
        yield draw('begin', `Look for ${voucher}, starting in the top right corner. ${prices[0][c]} is the highest price of its row and the lowest of its column.`, { pair: [...rowOf(0, 0, c), ...columnOf(c, 1, rows)], now: [[0, c]] })
        way.push([0, c])
        while (r < rows && c >= 0) {
          const x = prices[r][c], was = gone()
          if (x === voucher) { yield draw('found', `This one costs exactly ${x}. The answer is true, after ${way.length === 1 ? '1 look' : `${way.length} looks`}.`, { gone: was, good: [[r, c]] }); return true }
          const high = x > voucher, out = high ? columnOf(c, r, rows) : rowOf(r, 0, c + 1)
          yield draw(high ? 'left' : 'down', high ? `${x} is more than ${voucher}. Everything below it costs at least as much, so the column goes. ${c ? 'Step to the left.' : 'No column is left.'}` : `${x} is less than ${voucher}. Everything to its left costs no more, so the row goes. ${r < rows - 1 ? 'Step down.' : 'No row is left.'}`, { gone: was, bad: out, now: [[r, c]] })
          if (high) c--; else r++
          if (r < rows && c >= 0) way.push([r, c])
        }
        yield draw('none', `The walk has left the list, so nothing is left that could cost ${voucher}. The answer is false.`, { gone: cellsOf(prices) }, {})
        return false
      },
      code: {
        python: `
def has_price(prices, voucher):
    r, c = 0, len(prices[0]) - 1              #@ begin
    while r < len(prices) and c >= 0:
        if prices[r][c] == voucher:
            return True                       #@ found
        if prices[r][c] > voucher:
            c -= 1                            #@ left
        else:
            r += 1                            #@ down
    return False                              #@ none
`,
        js: `
function hasPrice(prices, voucher) {
  let r = 0, c = prices[0].length - 1;        //@ begin
  while (r < prices.length && c >= 0) {
    if (prices[r][c] === voucher) return true;   //@ found
    if (prices[r][c] > voucher) c--;          //@ left
    else r++;                                 //@ down
  }
  return false;                               //@ none
}
`,
        java: `
class Solution {
  static boolean hasPrice(int[][] prices, int voucher) {
    int r = 0, c = prices[0].length - 1;      //@ begin
    while (r < prices.length && c >= 0) {
      if (prices[r][c] == voucher) return true;   //@ found
      if (prices[r][c] > voucher) c--;        //@ left
      else r++;                               //@ down
    }
    return false;                             //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasPrice(const vector<vector<int>>& prices, int voucher) {
  int r = 0, c = (int)prices[0].size() - 1;   //@ begin
  while (r < (int)prices.size() && c >= 0) {
    if (prices[r][c] == voucher) return true;   //@ found
    if (prices[r][c] > voucher) c--;          //@ left
    else r++;                                 //@ down
  }
  return false;                               //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the grid for one long sorted list',
      js: `
function hasPrice(prices, voucher) {
  const cols = prices[0].length;
  let lo = 0, hi = prices.length * cols - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1, price = prices[Math.floor(middle / cols)][middle % cols];
    if (price === voucher) return true;
    if (price < voucher) lo = middle + 1; else hi = middle - 1;
  }
  return false;
}
`,
    },
    {
      name: 'Searches only the last row that begins low enough',
      js: `
function hasPrice(prices, voucher) {
  let r = prices.length - 1;
  while (r > 0 && prices[r][0] > voucher) r--;
  return prices[r].includes(voucher);
}
`,
    },
    {
      name: 'Goes right along the first row and then straight down',
      js: `
function hasPrice(prices, voucher) {
  let c = 0;
  while (c + 1 < prices[0].length && prices[0][c + 1] <= voucher) c++;
  return prices.some((row) => row[c] === voucher);
}
`,
    },
  ],
  mistakes: [
    { title: 'Halving the whole grid at once', text: 'Counting the cells through works only if each row begins where the one above has ended. Here the rows overlap: a price in the middle says nothing about all cells after it.', wrong: 'Takes the grid for one long sorted list', shows: { prices: [[1, 5], [2, 6]], voucher: 2 } },
    { title: 'Settling on a single row', text: 'The first prices of the rows tell which rows cannot hold the voucher. Several others still can, and each of them has to be considered.', wrong: 'Searches only the last row that begins low enough', shows: { prices: [[1, 8], [2, 9]], voucher: 8 } },
    { title: 'Starting in the top left corner', text: 'From there both ways lead to higher prices. If the price is too low, you do not know whether to go right or down. In the top right corner one way leads up and the other down.', wrong: 'Goes right along the first row and then straight down', shows: { prices: [[1, 3], [6, 9]], voucher: 6 } },
    { title: 'Mixing up the two edges', text: 'The walk ends when the row passes the last one or the column goes below 0. Whoever tests only one of the two reads outside the grid when the voucher is lower or higher than all prices.' },
  ],
  questions: [
    { q: 'Does it work from another corner?', a: 'From the bottom left corner, yes: there the price is the highest of its column and the lowest of its row. From the top left and the bottom right corner it does not, because both neighbours lie on the same side.' },
    { q: 'Is there anything faster than r + c looks?', a: 'For a square grid no. The cells along the diagonal from the bottom left to the top right do not limit each other, nor do those next to it, so about 2n of them must be looked at. For few long rows, halving each row is faster.' },
    { q: 'What if each row begins higher than the one above ends?', a: 'Then the grid really is one long sorted list, only written in lines. Halve it as a whole: cell number i stands in row i / c, column i % c, and log(r · c) looks are enough.' },
    { q: 'How do I count how often the number occurs?', a: 'With equal prices the walk cannot give up a row or a column after a hit. Count with it twice instead: how many are below the number, and how many are at most as high. The difference is the answer.' },
    { q: 'What is the name of this method?', a: 'It is called saddleback search. Seen as a landscape, the grid rises to one side and falls to the other from the corner where you start, like a saddle.' },
  ],
  related: ['k-th-smallest-in-a-sorted-grid', 'find-a-number-in-a-sorted-list', 'pair-sum-in-a-sorted-list'],
}
