const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const heads = (price) => ({ top: range(0, price[0].length), left: range(0, price.length).map((h) => `house ${h}`) })
const cells = (colours) => colours.map((c, h) => [h, c])

export default {
  rank: 509,
  title: 'Paint a row of houses',
  also: ['paint house', 'paint house with k colours', 'paint houses minimum cost'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'matrix'],
  topics: [],
  about: 'Every house has its own price for every colour, and neighbours must not look the same. Paint the whole row for as little as possible.',

  task: [
    'A row of beach houses gets new paint. What a colour costs differs from house to house, because some old coats shine through and need more layers. `price[h][c]` is the price of house `h` in colour `c`.',
    'Every house gets one colour, and two houses side by side must not get the same one. Houses that are not neighbours may look alike. Return the lowest total price for the whole row. There are always at least two colours.',
  ],
  call: {
    name: 'cheapestPainting',
    takes: { price: { type: 'int[][]', label: 'Price of each house and colour', min: 0, max: 1000, least: 1, upTo: 1000, most: 5 } },
    gives: 'int',
    valid({ price }) {
      const k = price[0].length
      if (price.some((row) => row.length !== k)) return 'Every house needs a price for the same number of colours.'
      if (k < 2 || k > 100) return 'There have to be 2 to 100 colours.'
      return undefined
    },
  },
  examples: [
    { in: { price: [[5, 6, 9], [2, 8, 9], [7, 3, 4], [6, 4, 9]] }, out: 16, why: 'Colours 1, 0, 2, 1 cost 6 + 2 + 4 + 4. The first house is not painted in its cheapest colour, so that the second one can be.' },
    { in: { price: [[3, 1], [2, 9], [8, 4]] }, out: 7, why: 'With two colours they have to take turns: 1, 0, 1 costs 1 + 2 + 4, and 0, 1, 0 costs 20.' },
    { in: { price: [[7, 7, 2, 7]] }, out: 2, why: 'A single house has no neighbour, so it gets its cheapest colour.' },
  ],
  limits: [
    { is: '1 to 1,000 houses', so: 'With three colours there are 3 · 2 · 2 · 2 … ways to paint them, a number with 302 digits.' },
    { is: '2 to 100 colours', so: 'Comparing each colour with each colour of the house before is 10 million steps. Two numbers per house are enough for 100,000.', met: ({ price }) => price[0].length === 100 },
    { is: 'Prices from 0 to 1,000', so: 'The total is at most 1,000,000 and fits into a normal whole number.' },
  ],
  hints: [
    'Suppose all houses but the last are painted already. What do you have to know about them to choose the colour of the last one?',
    'Keep one number for each colour the last painted house can have: the lowest total that ends in this colour. How do you get the numbers for the next house?',
    'Each colour of the next house looks for the lowest of these numbers, but not the one of its own colour. How many different answers can that search have?',
  ],
  asks: {
    views: { price: { type: 'grid', label: 'price: houses down, colours across' } },
    *steps({ price }) {
      const draw = (say, tone = {}) => ({ say, price: { rows: price, ...heads(price), tone } })
      yield draw('Four houses stand side by side, and there are three colours, 0, 1 and 2. Each cell is a price.')
      yield draw('House 1 costs 2 in colour 0, 8 in colour 1 and 9 in colour 2.', { now: [[1, 0], [1, 1], [1, 2]] })
      yield draw('The cheapest price of every house would be 5 + 2 + 3 + 4 = 14. That does not count: houses 0 and 1 would look the same, and 2 and 3 too.', { bad: [[0, 0], [1, 0], [2, 1], [3, 1]] })
      yield draw('Colours 0, 1, 2, 1 are allowed. House 1 and house 3 look the same, but they are no neighbours. Price: 5 + 8 + 4 + 4 = 21.', { pair: [[0, 0], [1, 1], [2, 2], [3, 1]] })
      yield draw('Colours 1, 0, 2, 1 cost 6 + 2 + 4 + 4 = 16, and no other way is cheaper. Return 16.', { good: [[0, 1], [1, 0], [2, 2], [3, 1]] })
    },
  },
  cases: [
    { name: 'One house, two colours', in: { price: [[4, 9]] } },
    { name: 'All prices alike', in: { price: [[2, 2, 2], [2, 2, 2], [2, 2, 2]] } },
    { name: 'One colour is always cheapest', in: { price: [[1, 5, 6], [1, 6, 5], [1, 5, 6]] } },
    { name: 'Two colours, the first is dear', in: { price: [[9, 1], [1, 9], [9, 1], [1, 9]] } },
    { name: 'The cheap colour comes later', in: { price: [[3, 4, 9], [0, 9, 9]] } },
    { name: 'Two colours equally cheap', in: { price: [[2, 2, 9], [1, 1, 9], [4, 9, 9]] } },
    { name: 'The first and the last look alike', in: { price: [[0, 9, 9], [9, 0, 9], [0, 9, 9]] } },
    { name: 'Three colours have to be mixed', in: { price: [[1, 9, 9], [9, 1, 9], [9, 9, 1]] } },
    { name: 'Highest and lowest price', in: { price: [[1000, 0], [1000, 0]] } },
    { name: 'The second choice is needed at the end', in: { price: [[7, 0], [5, 10], [3, 17]] } },
  ],
  large: [100, 1000],
  random(r, n = null) {
    const k = n ? Math.min(100, Math.max(2, Math.ceil(n / 10))) : r.int(2, 4), most = n ? 1000 : r.pick([4, 9, 20])
    return { price: r.list(n ?? r.int(1, 5), () => r.ints(k, 0, most)) }
  },
  worst: (n) => ({ price: range(0, n).map((h) => range(0, Math.min(100, Math.max(3, n))).map((c) => (h * 37 + c * 61 + h * c * 7) % 1001)) }),

  approaches: [
    {
      id: 'try-every-painting',
      name: 'Try every way to paint them',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'k is the number of colours. The first house has k choices, each further one k - 1. For 20 houses in three colours that is over a million ways.',
      idea: [
        'Go from house to house. Give each one every colour in turn that its left neighbour does not have, and go on to the next house with the price so far.',
        'Behind the last house a painting is finished. Remember the lowest total.',
      ],
      right: 'Each allowed painting is a choice of one colour after the other, and at every house all colours that may follow are tried. So each painting is made exactly once, the cheapest one among them.',
      use: 'To check a faster way with up to ten houses.',
      views: { price: { type: 'grid', label: 'price: houses down, colours across' } },
      *steps({ price }) {
        const n = price.length, k = price[0].length, reached = price.map((row) => row.map(() => 0))
        let best = Infinity, way = [], count = 0
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars: { ...vars, best }, price: { rows: price, ...heads(price), tone } })
        yield draw('begin', 'Paint the houses one after the other in every way there is, and keep the lowest total.', {})
        function* paint(colours, total) {
          const h = colours.length
          if (h === n) {
            count++
            if (total < best) {
              best = total
              way = colours
              yield draw('done', `Colours ${colours.join(', ')} cost ${colours.map((c, i) => price[i][c]).join(' + ')}${n > 1 ? ` = ${total}` : ''}. ${count === 1 ? 'The first painting' : `Painting ${count}, and the cheapest so far`}.`, { total }, { good: cells(colours) })
            }
            return
          }
          for (let c = 0; c < k; c++) if (c !== colours.at(-1)) { reached[h][c]++; yield* paint([...colours, c], total + price[h][c]) }
        }
        for (let c = 0; c < k; c++) {
          reached[0][c]++
          yield* paint([c], price[0][c])
          yield draw('next', `All paintings that begin with colour ${c} are tried, ${count} so far. The lowest total is ${best}.`, {}, { gone: range(0, c + 1).map((x) => [0, x]), good: cells(way) })
        }
        const most = n > 2 ? Math.max(...reached[n - 2]) : 0
        yield draw('end', `The lowest total of ${count} paintings is ${best}.${most > 1 ? ` ${most} different beginnings give house ${n - 2} colour ${reached[n - 2].indexOf(most)}, and each time the rest was tried anew.` : ''}`, {}, { good: cells(way) })
        return best
      },
      code: {
        python: `
def cheapest_painting(price):
    best = float('inf')                              #@ begin

    def paint(house, last, total):
        nonlocal best
        if house == len(price):
            best = min(best, total)                  #@ done
            return
        for colour, own in enumerate(price[house]):
            if colour != last:                       #@ next
                paint(house + 1, colour, total + own)   #@ next

    paint(0, -1, 0)
    return best                                      #@ end
`,
        js: `
function cheapestPainting(price) {
  let best = Infinity;                               //@ begin

  function paint(house, last, total) {
    if (house === price.length) {
      best = Math.min(best, total);                  //@ done
      return;
    }
    price[house].forEach((own, colour) => {
      if (colour !== last) {                         //@ next
        paint(house + 1, colour, total + own);       //@ next
      }
    });
  }

  paint(0, -1, 0);
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int best;

  static int cheapestPainting(int[][] price) {
    best = Integer.MAX_VALUE;                        //@ begin
    paint(price, 0, -1, 0);
    return best;                                     //@ end
  }

  static void paint(int[][] price, int house, int last, int total) {
    if (house == price.length) {
      best = Math.min(best, total);                  //@ done
      return;
    }
    for (int colour = 0; colour < price[house].length; colour++) {
      if (colour != last) {                          //@ next
        paint(price, house + 1, colour, total + price[house][colour]);   //@ next
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

void paint(const vector<vector<int>>& price, size_t house, int last, int total, int& best) {
  if (house == price.size()) {
    best = min(best, total);                         //@ done
    return;
  }
  for (int colour = 0; colour < (int)price[house].size(); colour++) {
    if (colour != last) {                            //@ next
      paint(price, house + 1, colour, total + price[house][colour], best);   //@ next
    }
  }
}

int cheapestPainting(const vector<vector<int>>& price) {
  int best = INT_MAX;                                //@ begin
  paint(price, 0, -1, 0, best);
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'best-total-for-each-colour',
      name: 'The best total for each last colour',
      time: 'O(n · k²)', space: 'O(n · k)', growth: false,
      cost: 'For each of the k colours of a house all colours of the house before are compared. For 1,000 houses in 100 colours that is 10 million steps.',
      idea: [
        'When you choose a colour for a house, one thing about the houses before it matters: the colour of the last one. All other colours to the left can be forgotten once you know what they cost.',
        'So ask for each house h and each colour c: what is the lowest total for the houses 0 to h, if house h gets colour c? It is the price of this one house, plus the lowest total of the house before in any other colour.',
      ],
      right: 'Take the cheapest painting in which house h has colour c. The houses before it form a painting too, and the last of them has another colour, say d. If there were a cheaper painting of those houses that ends in d, it could take its place, for house h only looks at d. So the lowest total for each last colour is all you have to know, and it is in the table already.',
      use: 'When there are few colours, or when the rule is more complicated, for example a list of colours that do not go together.',
      views: { price: { type: 'grid', label: 'price: houses down, colours across' }, total: { type: 'grid', label: 'total: lowest so far, ending in this colour' } },
      *steps({ price }) {
        const n = price.length, k = price[0].length, total = price.map((row) => row.map(() => '')), from = price.map((row) => row.map(() => -1))
        const draw = (at, say, vars, tone = {}, look = {}, arrows = []) => ({ at, say, vars, price: { rows: price, ...heads(price), tone }, total: { rows: total, ...heads(price), tone: look, arrows } })
        total[0] = [...price[0]]
        yield draw('first', `House 0 has no neighbour before it. Up to here a painting costs just the price of the colour: ${price[0].join(', ')}.`, { house: 0 }, { now: range(0, k).map((c) => [0, c]) }, { good: range(0, k).map((c) => [0, c]) })
        for (let h = 1; h < n; h++) for (let c = 0; c < k; c++) {
          const other = range(0, k).filter((d) => d !== c), d = other.reduce((a, b) => (total[h - 1][b] < total[h - 1][a] ? b : a))
          from[h][c] = d
          total[h][c] = price[h][c] + total[h - 1][d]
          const looks = other.length > 1 ? `the one before must not be ${c}, that leaves ${spoken(other.map((x) => total[h - 1][x]), 'or')}` : `the one before has to be ${d}, with ${total[h - 1][d]}`
          yield draw(['look', 'write'], `House ${h} in colour ${c}: ${looks}. ${price[h][c]} + ${total[h - 1][d]} = ${total[h][c]}.`, { house: h, colour: c }, { now: [[h, c]] }, { bad: [[h - 1, c]], pair: other.map((x) => [h - 1, x]), good: [[h, c]] }, [[[h - 1, d], [h, c]]])
        }
        const best = Math.min(...total[n - 1]), way = [total[n - 1].indexOf(best)]
        for (let h = n - 1; h > 0; h--) way.unshift(from[h][way[0]])
        yield draw('end', `The last house may have any colour. The lowest total is ${best}.${n > 1 ? ` Going back along the arrows gives the colours ${way.join(', ')}.` : ''}`, { best }, { good: cells(way) }, { good: cells(way) }, range(1, n).map((h) => [[h - 1, way[h - 1]], [h, way[h]]]))
        return best
      },
      code: {
        python: `
def cheapest_painting(price):
    total = [price[0]]                               #@ first
    for row in price[1:]:
        before, now = total[-1], []
        for colour, own in enumerate(row):
            lowest = min(before[:colour] + before[colour + 1:])   #@ look
            now.append(own + lowest)                 #@ write
        total.append(now)
    return min(total[-1])                            #@ end
`,
        js: `
function cheapestPainting(price) {
  const total = [price[0]];                          //@ first
  for (let h = 1; h < price.length; h++) {
    total.push(price[h].map((own, colour) => {
      let lowest = Infinity;
      total[h - 1].forEach((sum, other) => {
        if (other !== colour) lowest = Math.min(lowest, sum);   //@ look
      });
      return own + lowest;                           //@ write
    }));
  }
  return Math.min(...total[total.length - 1]);       //@ end
}
`,
        java: `
class Solution {
  static int cheapestPainting(int[][] price) {
    int n = price.length, k = price[0].length, best = Integer.MAX_VALUE;
    int[][] total = new int[n][k];
    total[0] = price[0].clone();                     //@ first
    for (int h = 1; h < n; h++) {
      for (int colour = 0; colour < k; colour++) {
        int lowest = Integer.MAX_VALUE;
        for (int other = 0; other < k; other++) {
          if (other != colour) lowest = Math.min(lowest, total[h - 1][other]);   //@ look
        }
        total[h][colour] = price[h][colour] + lowest;   //@ write
      }
    }
    for (int sum : total[n - 1]) best = Math.min(best, sum);   //@ end
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int cheapestPainting(const vector<vector<int>>& price) {
  int n = price.size(), k = price[0].size();
  vector<vector<int>> total(n, vector<int>(k));
  total[0] = price[0];                               //@ first
  for (int h = 1; h < n; h++) {
    for (int colour = 0; colour < k; colour++) {
      int lowest = INT_MAX;
      for (int other = 0; other < k; other++) {
        if (other != colour) lowest = min(lowest, total[h - 1][other]);   //@ look
      }
      total[h][colour] = price[h][colour] + lowest;  //@ write
    }
  }
  return *min_element(total[n - 1].begin(), total[n - 1].end());   //@ end
}
`,
      },
    },
    {
      id: 'only-the-two-lowest',
      name: 'Remember only the two lowest totals',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'Every price is looked at once. Between two houses only three numbers are carried along: two totals and one colour.',
      idea: [
        'Look at what the colours of a house search for in the row before: the lowest total that is not of their own colour. For nearly all of them that is the same number, the lowest one of the whole row. Only the colour that has this lowest total itself must take another one, and the best other one is the second lowest.',
        'So of each row remember the lowest total, its colour, and the second lowest total. While you work out the next row, find the same three things for it.',
      ],
      right: 'The lowest total of the row before is allowed for every colour but its own. For its own colour it is ruled out, and the lowest of what is left is by definition the second lowest. So each colour gets exactly the number that a search through the whole row would find.',
      use: 'When there are many colours, and as the shortest program for few. If the colours themselves are asked for, note for each house also the colours of its two lowest totals.',
      views: { price: { type: 'grid', label: 'price: houses down, colours across' }, total: { type: 'grid', label: 'totals, only the two marked ones are kept' } },
      *steps({ price }) {
        const n = price.length, k = price[0].length, total = price.map((row) => row.map(() => ''))
        let low = 0, second = 0, lowColour = -1, secondColour = -1
        const draw = (at, say, tone = {}, look = {}) => ({ at, say, vars: { low, lowColour, second }, price: { rows: price, ...heads(price), tone }, total: { rows: total, ...heads(price), tone: look } })
        yield draw('begin', 'Before the first house nothing is paid and no colour is ruled out: both totals are 0.')
        for (let h = 0; h < n; h++) {
          const row = range(0, k).map((c) => [h, c]), gone = range(0, h - 1).flatMap((x) => range(0, k).map((c) => [x, c]))
          if (h) yield draw('add', `House ${h}: every colour adds the lowest total, ${low}. Only colour ${lowColour} has that one itself and must not follow, so it adds the second lowest, ${second}.`, { now: row }, { gone, good: [[h - 1, lowColour]], pair: [[h - 1, secondColour]] })
          total[h] = price[h].map((own, c) => own + (c === lowColour ? second : low))
          const sorted = range(0, k).sort((a, b) => total[h][a] - total[h][b] || a - b)
          ;[lowColour, secondColour] = sorted
          ;[low, second] = [total[h][lowColour], total[h][secondColour]]
          yield draw(['keep', 'write'], `House ${h} gives ${total[h].join(', ')}. Keep the lowest, ${low} in colour ${lowColour}, and the second lowest, ${second}. The rest can go.`, { now: row }, { gone: [...gone, ...(h ? range(0, k).map((c) => [h - 1, c]) : [])], good: [[h, lowColour]], pair: [[h, secondColour]] })
        }
        yield draw('end', `No house is left. The lowest total of the last row is the answer: ${low}.`, {}, { good: [[n - 1, lowColour]] })
        return low
      },
      code: {
        python: `
def cheapest_painting(price):
    low = second = 0                                 #@ begin
    low_colour = -1
    for row in price:
        new_low = new_second = float('inf')
        new_colour = -1
        for colour, own in enumerate(row):
            total = own + (second if colour == low_colour else low)   #@ add
            if total < new_low:                      #@ keep
                new_second, new_low, new_colour = new_low, total, colour   #@ keep
            elif total < new_second:                 #@ keep
                new_second = total                   #@ keep
        low, second, low_colour = new_low, new_second, new_colour   #@ write
    return low                                       #@ end
`,
        js: `
function cheapestPainting(price) {
  let low = 0, second = 0, lowColour = -1;           //@ begin
  for (const row of price) {
    let newLow = Infinity, newSecond = Infinity, newColour = -1;
    for (let colour = 0; colour < row.length; colour++) {
      const total = row[colour] + (colour === lowColour ? second : low);   //@ add
      if (total < newLow) {                          //@ keep
        newSecond = newLow;
        newLow = total;                              //@ keep
        newColour = colour;
      } else if (total < newSecond) {                //@ keep
        newSecond = total;                           //@ keep
      }
    }
    [low, second, lowColour] = [newLow, newSecond, newColour];   //@ write
  }
  return low;                                        //@ end
}
`,
        java: `
class Solution {
  static int cheapestPainting(int[][] price) {
    int low = 0, second = 0, lowColour = -1;         //@ begin
    for (int[] row : price) {
      int newLow = Integer.MAX_VALUE, newSecond = Integer.MAX_VALUE, newColour = -1;
      for (int colour = 0; colour < row.length; colour++) {
        int total = row[colour] + (colour == lowColour ? second : low);   //@ add
        if (total < newLow) {                        //@ keep
          newSecond = newLow;
          newLow = total;                            //@ keep
          newColour = colour;
        } else if (total < newSecond) {              //@ keep
          newSecond = total;                         //@ keep
        }
      }
      low = newLow;                                  //@ write
      second = newSecond;                            //@ write
      lowColour = newColour;
    }
    return low;                                      //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int cheapestPainting(const vector<vector<int>>& price) {
  int low = 0, second = 0, lowColour = -1;           //@ begin
  for (const vector<int>& row : price) {
    int newLow = INT_MAX, newSecond = INT_MAX, newColour = -1;
    for (int colour = 0; colour < (int)row.size(); colour++) {
      int total = row[colour] + (colour == lowColour ? second : low);   //@ add
      if (total < newLow) {                          //@ keep
        newSecond = newLow;
        newLow = total;                              //@ keep
        newColour = colour;
      } else if (total < newSecond) {                //@ keep
        newSecond = total;                           //@ keep
      }
    }
    low = newLow;                                    //@ write
    second = newSecond;                              //@ write
    lowColour = newColour;
  }
  return low;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives each house the cheapest colour its neighbour does not have',
      js: `
function cheapestPainting(price) {
  let last = -1, total = 0;
  for (const row of price) {
    let best = -1;
    row.forEach((own, c) => { if (c !== last && (best < 0 || own < row[best])) best = c; });
    total += row[best];
    last = best;
  }
  return total;
}
`,
    },
    {
      name: 'Adds the lowest price of every house',
      js: `
function cheapestPainting(price) {
  return price.reduce((sum, row) => sum + Math.min(...row), 0);
}
`,
    },
    {
      name: 'Uses only two colours, always in turn',
      js: `
function cheapestPainting(price) {
  let best = Infinity;
  for (let a = 0; a < price[0].length; a++) for (let b = 0; b < price[0].length; b++) {
    if (a !== b) best = Math.min(best, price.reduce((sum, row, h) => sum + row[h % 2 ? b : a], 0));
  }
  return best;
}
`,
    },
    {
      name: 'Treats the first and the last house as neighbours',
      js: `
function cheapestPainting(price) {
  let best = Infinity;
  for (let first = 0; first < price[0].length; first++) {
    let total = price[0].map((own, c) => (c === first ? own : Infinity));
    for (const row of price.slice(1)) total = row.map((own, c) => own + Math.min(...total.filter((_, d) => d !== c)));
    total.forEach((sum, c) => { if (price.length === 1 || c !== first) best = Math.min(best, sum); });
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Painting each house as cheaply as possible right now', text: 'A cheap colour for this house can take away a much cheaper one from the next. In this example the 3 looks better than the 4, but then the second house costs 9 and not 0.', wrong: 'Gives each house the cheapest colour its neighbour does not have', shows: { price: [[3, 4, 9], [0, 9, 9]] } },
    { title: 'Forgetting which colour the lowest total has', text: 'If you add the lowest total of the row before to every colour, two neighbours can end up the same. The total alone is not enough, its colour has to be carried along.', wrong: 'Adds the lowest price of every house', shows: { price: [[1, 5], [1, 5]] } },
    { title: 'Thinking in pairs of colours', text: 'With three or more colours it can be best to change the pattern on the way. Only with exactly two colours do they have to take turns.', wrong: 'Uses only two colours, always in turn', shows: { price: [[1, 9, 9], [9, 1, 9], [9, 9, 1]] } },
    { title: 'Closing the row to a ring', text: 'The first and the last house may look the same, for a row has two ends. If the houses stood around a lake, you would have to fix the colour of the first one and try each.', wrong: 'Treats the first and the last house as neighbours', shows: { price: [[0, 9], [9, 0], [0, 9]] } },
  ],
  questions: [
    { q: 'How do I find out which colour each house gets?', a: 'Keep the whole table of totals. Begin at the lowest total of the last house. Then go up row by row: take the price of the house away, and look for a total of another colour that is exactly what is left.' },
    { q: 'Why is it enough to know the colour of the last house only?', a: 'Because the rule speaks of neighbours only. The next house has no contact with any house further left. If the rule reached over two houses, the table would need an entry for each pair of colours.' },
    { q: 'What if there is only one colour?', a: 'Then a single house can be painted, and a longer row cannot be painted at all. In Python and JavaScript the second total then stays at infinity. In Java and C++ the sum would overflow, so ask for this case first. The task leaves this case out.' },
    { q: 'What if some houses are painted already?', a: 'Give such a house the price 0 for the colour it has and 2,000,000 for all others, more than any total can be. Everything else stays the same.' },
  ],
  related: ['largest-sum-without-neighbours', 'colour-a-map-with-k-colours', 'cheapest-way-through-a-grid', 'cheapest-way-up-the-stairs'],
}
