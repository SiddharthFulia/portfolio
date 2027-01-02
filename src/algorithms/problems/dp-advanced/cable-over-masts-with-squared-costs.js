const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const piece = (heights, fee, a, b) => (heights[a] - heights[b]) ** 2 + fee
const costOf = (heights, fee, masts) => masts.slice(1).reduce((t, b, i) => t + piece(heights, fee, masts[i], b), 0)
// Every choice of masts from the first to the last one
const routesOf = (n, from = 0) => (from === n - 1 ? [[from]] : range(from + 1, n).flatMap((next) => routesOf(n, next).map((rest) => [from, ...rest])))
const MASTS = { type: 'row', label: 'heights of the masts, counted from 0', bars: true }

export default {
  rank: 21015,
  title: 'Cable over masts with squared costs',
  known: ['frog jump'],
  also: ['cheapest path with quadratic cost', 'one dimensional DP over all earlier places', 'slow version of the hull trick'],
  level: 'easy',
  sections: ['dp-sequences'],
  parts: { 'dp-advanced': 'dp-optimisation', 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'A cable runs from the first mast to the last and may pass over any between. Each piece has its price. What is the cheapest way?',

  task: [
    'Masts of different heights stand in a line, and a cable is to run from the first one to the last. On its way to the right it can be fastened to any mast or pass over it. `heights` lists the heights of the masts in metres.',
    'The cable consists of pieces, each from one fastening to the next. A piece between two masts whose heights differ by d metres costs d · d, and `fee` more for the work. Return the lowest price of the whole cable.',
  ],
  call: {
    name: 'cheapestCable',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the masts', min: 0, max: 100000, least: 2, upTo: 2000, most: 6 },
      fee: { type: 'int', label: 'Fee for each piece', min: 0, max: 1000000, most: 99 },
    },
    gives: 'long',
  },
  examples: [
    { in: { heights: [3, 8, 5, 4, 9], fee: 6 }, out: 32, why: 'From 3 to 5 it costs 2 · 2 + 6 = 10, and from 5 to 9 it costs 4 · 4 + 6 = 22. A single piece from 3 to 9 would cost 42.' },
    { in: { heights: [0, 3, 6, 9], fee: 2 }, out: 33, why: 'Three pieces with 3 · 3 + 2 = 11 each. Many small differences are cheaper than one large one, because they are squared.' },
    { in: { heights: [2, 2, 2, 2], fee: 5 }, out: 5, why: 'No difference at all, so one piece is enough, and only its fee has to be paid.' },
    { in: { heights: [7, 1], fee: 0 }, out: 36, why: 'Two masts, one piece. Down costs the same as up.' },
  ],
  limits: [
    { is: '2 to 2,000 masts', so: 'Trying every earlier mast for each one takes about 2 million steps.' },
    { is: 'Heights from 0 to 100,000', so: 'A difference can be 100,000, and its square 10 billion. That does not fit into 32 bits.' },
    { is: 'A fee from 0 to 1,000,000', so: 'Without a fee it never harms to stop once more at a height in between. With a fee it may.' },
  ],
  hints: [
    'How does the cable get to the last mast? Its last piece begins at some earlier mast. Which ones come into question?',
    'If you knew the lowest price up to each earlier mast, the answer would be the smallest of these prices, each with its last piece added. And for the earlier masts the same is true.',
  ],
  asks: {
    views: { masts: MASTS },
    *steps({ heights, fee }) {
      const last = heights.length - 1
      yield { say: `${heights.length} masts. The cable has to begin at the first and end at the last one. Each piece costs the squared difference and ${fee} more.`, masts: { cells: heights, tone: { now: [0, last] } } }
      yield { say: 'In one piece: from 3 to 9 the difference is 6. That costs 36 + 6 = 42.', masts: { cells: heights, tone: { now: [0, last], gone: [1, 2, 3] } } }
      yield { say: 'Fastened everywhere: 31 + 15 + 7 + 31 = 84. All the ups and downs are paid for.', masts: { cells: heights, tone: { bad: range(0, last + 1) } } }
      yield { say: 'Fastened at the mast with 5 only: 4 + 6 and 16 + 6, together 32. It passes over the other two.', masts: { cells: heights, tone: { good: [0, 2, last], gone: [1, 3] } } }
      yield { say: 'None of the other ways is cheaper. Return 32.', masts: { cells: heights, tone: { good: [0, 2, last] } } }
    },
  },
  hidden: [
    { name: 'A tall mast in between', in: { heights: [4, 30, 5], fee: 3 }, breaks: 'Fastening the cable at every mast. Up to 30 and down again costs more than a thousand.', catches: ['Fastens the cable at every mast'] },
    { name: 'An even slope', in: { heights: [20, 16, 12, 8, 4, 0], fee: 1 }, breaks: 'A single piece from the first to the last mast. It costs 401, five short ones cost 85.', catches: ['Uses one piece for the whole way', 'Pays the fee only once'] },
    { name: 'Nothing to pay at all', in: { heights: [6, 9, 6], fee: 0 }, breaks: 'Starting with 0 for “not known yet”. Here 0 is the right price.', catches: ['Fastens the cable at every mast'] },
    { name: 'The cheapest first piece is a trap', in: { heights: [10, 9, 2, 14, 15], fee: 2 }, breaks: 'Taking the cheapest next piece each time. Down to 9 is cheap, but the way goes up.', catches: ['Always takes the cheapest next piece'] },
    { name: 'A difference of 50,000', in: { heights: [0, 50000], fee: 7 }, breaks: 'Squares in 32 bits. 2.5 billion is more than an int can hold.', catches: ['Squares in 32 bits'] },
    { name: 'From the highest to the lowest', in: { heights: [100000, 0], fee: 1000000 }, breaks: 'The largest price there is, 10 billion and a fee. A start value for “the best so far” has to be larger than that.', catches: ['Squares in 32 bits'] },
    { name: 'Most masts, by chance', size: 2000, make: 'random', breaks: 'Trying every choice of masts. Each one between can be used or not, so the number of ways has 600 digits.', catches: ['try-every-choice', 'Uses one piece for the whole way', 'Fastens the cable at every mast'] },
    { name: 'Most masts, one metre each', size: 2000, make: (r, n) => ({ heights: range(0, n), fee: 0 }), want: ({ heights }) => heights.length - 1, breaks: 'A cable with a piece between every two neighbours. 1,999 pieces for 1 each are the cheapest.', catches: ['try-every-choice', 'Uses one piece for the whole way'] },
    { name: 'Most masts, all equally high', size: 2000, make: (r, n) => ({ heights: range(0, n).map(() => 500), fee: 1000000 }), want: ({ fee }) => fee, breaks: 'The opposite: one piece over all 1,998 masts between, and the fee only once.', catches: ['try-every-choice', 'Fastens the cable at every mast', 'Always takes the cheapest next piece'] },
  ],
  random: (r, n) => (n ? { heights: r.ints(n, 0, 100000), fee: r.int(0, 1000000) } : { heights: r.ints(r.int(2, 6), 0, r.pick([5, 9, 20])), fee: r.int(0, 20) }),
  worst: (n) => ({ heights: range(0, n).map((i) => (i * 37) % 101), fee: 10 }),

  approaches: [
    {
      id: 'try-every-choice',
      name: 'Try every choice of masts',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each mast between the first and the last is used or not. With 5 masts that makes 8 ways, with 30 already 268 million.',
      idea: [
        'Stand at a mast and try each later one as the next fastening. Pay for this piece, and let the function find the cheapest way for the rest.',
        'At the last mast nothing is left to pay.',
      ],
      right: 'Every way of the cable has a next fastening after the present mast, and each possible one is tried. So the cheapest way is among them.',
      use: 'For up to about 20 masts. It works out the rest from the same mast again and again.',
      views: { masts: MASTS, best: { type: 'row', label: 'lowest price so far', index: false } },
      *steps({ heights, fee }) {
        const n = heights.length, all = routesOf(n)
        let best = Infinity
        yield { at: [], say: `${n === 2 ? 'No mast' : many(n - 2, 'mast')} between the first and the last, so ${many(all.length, 'way')}.`, vars: {}, masts: { cells: heights, tone: { now: [0, n - 1] } }, best: { cells: ['-'] } }
        for (const masts of all) {
          const cost = costOf(heights, fee, masts), less = cost < best
          best = Math.min(best, cost)
          yield { at: ['next', 'last', ...(less ? ['best'] : [])], say: `Heights ${masts.map((i) => heights[i]).join(', ')}: ${masts.slice(1).map((b, i) => piece(heights, fee, masts[i], b)).join(' + ')}${masts.length > 2 ? ` = ${cost}` : ''}. ${less ? 'The cheapest so far.' : `Not below ${best}.`}`, vars: {}, masts: { cells: heights, tone: { now: masts, gone: range(0, n).filter((i) => !masts.includes(i)) } }, best: { cells: [best], tone: less ? { now: [0] } : {} } }
        }
        yield { at: 'end', say: `All ways have been tried. Return ${best}.`, vars: {}, masts: { cells: heights }, best: { cells: [best], tone: { good: [0] } } }
        return best
      },
      code: {
        python: `
def cheapest_cable(heights, fee):
    n = len(heights)

    def rest(mast):
        if mast == n - 1:
            return 0                           #@ last
        best = float("inf")
        for later in range(mast + 1, n):
            piece = (heights[later] - heights[mast]) ** 2 + fee
            price = piece + rest(later)        #@ next
            if price < best:
                best = price                   #@ best
        return best

    return rest(0)                             #@ end
`,
        js: `
function cheapestCable(heights, fee) {
  const n = heights.length;
  function rest(mast) {
    if (mast === n - 1) return 0;              //@ last
    let best = Infinity;
    for (let later = mast + 1; later < n; later++) {
      const piece = (heights[later] - heights[mast]) ** 2 + fee;
      const price = piece + rest(later);       //@ next
      if (price < best) {
        best = price;                          //@ best
      }
    }
    return best;
  }
  return rest(0);                              //@ end
}
`,
        java: `
class Solution {
  static long cheapestCable(int[] heights, int fee) {
    return rest(heights, fee, 0);              //@ end
  }

  static long rest(int[] heights, int fee, int mast) {
    if (mast == heights.length - 1) return 0;  //@ last
    long best = Long.MAX_VALUE;
    for (int later = mast + 1; later < heights.length; later++) {
      long d = heights[later] - heights[mast];
      long price = d * d + fee + rest(heights, fee, later);   //@ next
      if (price < best) {
        best = price;                          //@ best
      }
    }
    return best;
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

long long rest(vector<int>& heights, int fee, size_t mast) {
  if (mast == heights.size() - 1) return 0;    //@ last
  long long best = LLONG_MAX;
  for (size_t later = mast + 1; later < heights.size(); later++) {
    long long d = heights[later] - heights[mast];
    long long price = d * d + fee + rest(heights, fee, later);   //@ next
    if (price < best) {
      best = price;                            //@ best
    }
  }
  return best;
}

long long cheapestCable(vector<int>& heights, int fee) {
  return rest(heights, fee, 0);                //@ end
}
`,
      },
    },
    {
      id: 'lowest-price-up-to-each-mast',
      name: 'Lowest price up to each mast',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each mast all earlier ones are tried, so 1 + 2 + 3 … steps. With 2,000 masts that makes 2 million. Only one price for each mast is kept.',
      idea: [
        'Go through the masts from the left and work out the lowest price of a cable that ends there. At the first mast it is 0.',
        'The last piece to a mast comes from one of the earlier ones. Try them all: the price up to there, which is known by now, plus the squared difference, plus the fee. Keep the smallest.',
        'The number at the last mast is the answer.',
      ],
      right: 'Take the cheapest cable to some mast and cut off its last piece. What is left has to be the cheapest one to the mast before, or it could be replaced by a cheaper one. So no more than the lowest price of each earlier mast is needed.',
      use: 'Up to some thousand places. It is the slow table that larger methods speed up: with 200,000 masts and special costs, not all earlier masts have to be tried any more.',
      views: { masts: MASTS, price: { type: 'row', label: 'lowest price up to each mast' } },
      *steps({ heights, fee }) {
        const n = heights.length, price = [0], from = [-1]
        const row = (tone) => ({ cells: range(0, n).map((i) => price[i] ?? ''), tone })
        yield { at: 'first', say: 'The cable begins at the first mast. Up to there nothing has to be paid.', vars: {}, masts: { cells: heights, tone: { now: [0] } }, price: row({ now: [0] }) }
        for (let mast = 1; mast < n; mast++) {
          const offers = range(0, mast).map((i) => price[i] + piece(heights, fee, i, mast)), least = Math.min(...offers)
          from[mast] = offers.indexOf(least)
          price[mast] = least
          yield {
            at: ['try', 'best'],
            say: mast === 1 ? `Mast 1 can only come from mast 0: 0 + ${(heights[1] - heights[0]) ** 2} + ${fee} = ${least}.` : `Mast ${mast}. ${offers.map((x, i) => (i ? `From ${i}: ${x}` : `From 0: ${price[0]} + ${(heights[mast] - heights[0]) ** 2} + ${fee} = ${x}`)).join('. ')}. Lowest: ${least}.`,
            vars: { mast }, masts: { cells: heights, tone: { now: [mast], pair: [from[mast]], gone: range(mast + 1, n) } }, price: row({ now: [mast], pair: [from[mast]] }),
          }
        }
        const way = []
        for (let i = n - 1; i >= 0; i = from[i]) way.unshift(i)
        yield { at: 'end', say: `The last mast has the answer. Its cable is fastened at ${way.length > 2 ? 'the green masts' : 'the two ends only'}. Return ${price[n - 1]}.`, vars: {}, masts: { cells: heights, tone: { good: way } }, price: row({ good: [n - 1] }) }
        return price[n - 1]
      },
      code: {
        python: `
def cheapest_cable(heights, fee):
    price = [0]                                #@ first
    for mast in range(1, len(heights)):
        h = heights[mast]
        offers = [p + (h - g) * (h - g) for p, g in zip(price, heights)]   #@ try
        price.append(min(offers) + fee)        #@ best
    return price[-1]                           #@ end
`,
        js: `
function cheapestCable(heights, fee) {
  const price = [0];                           //@ first
  for (let mast = 1; mast < heights.length; mast++) {
    let best = Infinity;
    for (let i = 0; i < mast; i++) {
      const d = heights[mast] - heights[i];
      best = Math.min(best, price[i] + d * d + fee);   //@ try
    }
    price.push(best);                          //@ best
  }
  return price[heights.length - 1];            //@ end
}
`,
        java: `
class Solution {
  static long cheapestCable(int[] heights, int fee) {
    int n = heights.length;
    long[] price = new long[n];                //@ first
    for (int mast = 1; mast < n; mast++) {
      long best = Long.MAX_VALUE;
      for (int i = 0; i < mast; i++) {
        long d = heights[mast] - heights[i];
        best = Math.min(best, price[i] + d * d + fee);   //@ try
      }
      price[mast] = best;                      //@ best
    }
    return price[n - 1];                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestCable(vector<int>& heights, int fee) {
  int n = heights.size();
  vector<long long> price(n, 0);               //@ first
  for (int mast = 1; mast < n; mast++) {
    long long best = LLONG_MAX;
    for (int i = 0; i < mast; i++) {
      long long d = heights[mast] - heights[i];
      best = min(best, price[i] + d * d + fee);   //@ try
    }
    price[mast] = best;                        //@ best
  }
  return price[n - 1];                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fastens the cable at every mast',
      js: `
function cheapestCable(heights, fee) {
  let price = 0;
  for (let i = 1; i < heights.length; i++) price += (heights[i] - heights[i - 1]) ** 2 + fee;
  return price;
}
`,
    },
    {
      name: 'Uses one piece for the whole way',
      js: `
function cheapestCable(heights, fee) {
  return (heights[heights.length - 1] - heights[0]) ** 2 + fee;
}
`,
    },
    {
      name: 'Always takes the cheapest next piece',
      js: `
function cheapestCable(heights, fee) {
  let price = 0, mast = 0;
  while (mast < heights.length - 1) {
    let next = mast + 1;
    for (let i = mast + 2; i < heights.length; i++) {
      if (Math.abs(heights[i] - heights[mast]) < Math.abs(heights[next] - heights[mast])) next = i;
    }
    price += (heights[next] - heights[mast]) ** 2 + fee;
    mast = next;
  }
  return price;
}
`,
    },
    {
      name: 'Pays the fee only once',
      js: `
function cheapestCable(heights, fee) {
  const price = [0];
  for (let mast = 1; mast < heights.length; mast++) {
    let best = Infinity;
    for (let i = 0; i < mast; i++) best = Math.min(best, price[i] + (heights[mast] - heights[i]) ** 2);
    price.push(best);
  }
  return price[heights.length - 1] + fee;
}
`,
    },
    {
      name: 'Squares in 32 bits',
      js: `
function cheapestCable(heights, fee) {
  const price = [0];
  for (let mast = 1; mast < heights.length; mast++) {
    let best = Infinity;
    for (let i = 0; i < mast; i++) {
      const d = heights[mast] - heights[i];
      best = Math.min(best, price[i] + Math.imul(d, d) + fee);
    }
    price.push(best);
  }
  return price[heights.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Neighbours only', text: 'The cable may pass over masts. So a mast has to be compared with all earlier ones, not just with the one before it.', wrong: 'Fastens the cable at every mast', shows: { heights: [1, 6, 1], fee: 2 } },
    { title: 'The cheapest next piece', text: 'A cheap piece can lead to a mast from which everything else is dear. What counts is the price of the whole way, and it is known only when all earlier masts are compared.', wrong: 'Always takes the cheapest next piece', shows: { heights: [5, 4, 9], fee: 1 } },
    { title: 'Forgetting the fee while choosing', text: 'The fee belongs to each piece. If it is added only at the end, the table prefers many short pieces, although each of them costs extra.', wrong: 'Pays the fee only once', shows: { heights: [0, 1, 2], fee: 10 } },
  ],
  questions: [
    { q: 'How do I find out at which masts the cable is fastened?', a: 'Remember for each mast the earlier one that gave the lowest price. Then go back from the last mast to the first.' },
    { q: 'Why not always stop at masts of a height in between?', a: 'Without a fee that would be right: two differences of 3 cost 18, a single one of 6 costs 36. With a fee each stop has to save more than it costs, and which stops do that depends on all others.' },
    { q: 'How does it get faster with very many masts?', a: 'Write the square out. Then each earlier mast offers a straight line, and the question is which line is lowest at the height of the new mast. If the heights only rise, old lines that lost once never come back, and all of them together are looked at only a few times.' },
  ],
  related: ['cheapest-jumps-with-a-squared-price', 'cheapest-way-from-terrace-to-terrace', 'best-of-a-few-lines-at-x', 'cut-into-k-pieces-with-the-fewest-equal-pairs'],
}
