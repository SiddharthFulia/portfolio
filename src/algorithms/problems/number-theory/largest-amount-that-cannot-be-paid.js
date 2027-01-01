const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const coins = (n, worth) => `${n} ${n === 1 ? 'coin' : 'coins'} of ${worth}`
// Prices from 0 on, `wide` in a row
const inRows = (count, wide) => range(0, Math.ceil(count / wide)).map((r) => range(r * wide, Math.min(count, r * wide + wide)))
const spots = (list, wide) => list.map((p) => [Math.floor(p / wide), p % wide])

export default {
  rank: 609,
  title: 'Largest amount that cannot be paid',
  known: ['Frobenius coin problem', 'chicken nugget theorem'],
  also: ['frobenius number of two coins', 'largest non representable number', 'postage stamp problem'],
  level: 'medium',
  sections: ['numbers'],
  tags: ['maths', 'remainders', 'dynamic programming'],
  topics: ['dp-knapsack'],
  about: 'Two kinds of coins, no change given: which is the largest price that nobody can pay exactly?',

  task: [
    'On an island there are only two kinds of coins. One is worth `a` shells, the other `b` shells, and everybody has plenty of both. Nobody gives change, so a price has to be paid exactly. With coins of 5 and 8 you can pay 13 or 21, but not 11.',
    'The two numbers have no common factor above 1. Then only some prices are out of reach, and above the last of them everything can be paid. Return this last price that cannot be paid. If there is none, because one of the coins is worth 1, return -1.',
  ],
  call: {
    name: 'lastGap',
    takes: {
      a: { type: 'int', label: 'First coin', min: 1, max: 10000000, most: 11 },
      b: { type: 'int', label: 'Second coin', min: 1, max: 10000000, most: 11 },
    },
    gives: 'long',
    valid: ({ a, b }) => { const g = common(a, b); return g > 1 ? `Both coins can be divided by ${g}, so there is no last price that cannot be paid.` : undefined },
  },
  examples: [
    { in: { a: 5, b: 8 }, out: 27, why: '28 is 8 + 5 + 5 + 5 + 5, 29 is 8 + 8 + 8 + 5, and so it goes on without a gap. For 27 there is no way.' },
    { in: { a: 7, b: 3 }, out: 11, why: '12 is four times 3, 13 is 7 + 3 + 3, 14 is 7 + 7. Everything after that is one of these three and some coins of 3.' },
    { in: { a: 4, b: 9 }, out: 23, why: '23 is 9 + 14 or 9 + 9 + 5. Neither 14 nor 5 can be paid with coins of 4, and 23 itself cannot either.' },
    { in: { a: 1, b: 6 }, out: -1, why: 'With coins of 1 every price can be paid.' },
  ],
  limits: [
    { is: 'a and b from 1 to 10,000,000', so: 'There can be 50 trillion prices that nobody can pay. They cannot be marked one by one.' },
    { is: 'The answer can have 14 digits', so: 'The product of the two coins does not fit into 32 bits. Use a 64-bit number in Java and C++.', met: ({ a, b }) => a * b - a - b > 1e13 },
  ],
  hints: [
    'If the price 12 can be paid with coins of 3 and 7, which other prices can be paid too, without any further thought?',
    'Write the prices in a table with as many columns as the smaller coin is worth. What happens when you go down one row?',
    'In each column there is a first price that can be paid, and it needs no small coin at all. So it is a multiple of the larger coin. Which column has to wait the longest?',
  ],
  asks: {
    views: { purse: { type: 'row', label: 'coins on the counter', index: false } },
    *steps() {
      yield { say: 'There are only coins of 5 and coins of 8. A price of 13 is no problem, one of each will do.', vars: { price: 13 }, purse: { cells: [8, 5], tone: { pair: [0, 1] } } }
      yield { say: 'For a price of 11 there is no way. 5 + 5 is too little, 8 + 5 is too much, and nobody gives change.', vars: { price: 11 }, purse: { cells: [8, 5], tone: { bad: [0, 1] } } }
      yield { say: '27 cannot be paid either. Three coins of 8 leave 3 open, two leave 11, one leaves 19, none leaves 27. No coins of 5 fit there.', vars: { price: 27 }, purse: { cells: [8, 8, 8], tone: { bad: [0, 1, 2] } } }
      yield { say: '28 works, with one coin of 8 and four coins of 5.', vars: { price: 28 }, purse: { cells: [8, 5, 5, 5, 5], tone: { good: [0, 1, 2, 3, 4] } } }
      yield { say: 'And so does every price from 28 on. The last one that cannot be paid is 27, so return 27.', vars: { price: 29 }, purse: { cells: [8, 8, 8, 5], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  cases: [
    { name: 'Two coins worth 1', in: { a: 1, b: 1 } },
    { name: 'The second coin is worth 1', in: { a: 7, b: 1 } },
    { name: 'A single price is out of reach', in: { a: 2, b: 3 } },
    { name: 'Neighbouring numbers', in: { a: 10, b: 9 } },
    { name: 'A coin of 2 and an odd one', in: { a: 2, b: 11 } },
    { name: 'The larger coin comes first', in: { a: 11, b: 4 } },
    { name: 'A small coin and a very large one', in: { a: 3, b: 10000 } },
    { name: 'Two primes with three digits', in: { a: 397, b: 401 } },
  ],
  large: [100, 3000, 10000000],
  random(r, n) {
    const top = n ?? 11
    for (;;) { const a = r.int(n ? n >> 1 : 1, top), b = r.int(n ? n >> 1 : 1, top); if (common(a, b) === 1) return { a, b } }
  },
  worst: (n) => ({ a: n, b: n - 1 || 1 }),

  approaches: [
    {
      id: 'mark-the-prices',
      name: 'Mark every price that can be paid',
      time: 'O(a · b)', space: 'O(a · b)',
      cost: 'Each price is asked once, and the last gap lies just below a · b. For two coins of 3,000 that is 9 million prices.',
      idea: [
        'A price can be paid if it can be paid after taking one coin off. So go up from 0 and look back for each price: is the price `a` below it marked, or the price `b` below it? Then mark this one as well.',
        'Remember the last price without a mark. When as many prices in a row are marked as the smaller coin is worth, stop: all later prices are these with some small coins on top.',
      ],
      right: 'The last coin that is laid down is worth `a` or `b`, so the two looks back cover every way to pay. Both prices are smaller and were settled before. With coins of 5 and five marks in a row, the next price is 5 more than the first of them, so it is marked too, and so is the one after it. No gap can follow.',
      use: 'For small coins. It also works for three or more kinds of coins, where no formula is known.',
      views: { prices: { type: 'grid', label: 'prices from 0 on, ten in a row' } },
      *steps({ a, b }) {
        const small = Math.min(a, b), paid = [true], goal = a * b - a - b + small, rows = inRows(goal + 1, 10)
        let gap = -1, price = 0
        const marks = () => paid.flatMap((ok, p) => (ok ? [p] : [])), gaps = () => paid.flatMap((ok, p) => (ok ? [] : [p]))
        const draw = (tone) => ({ prices: { rows, tone: { kept: spots(marks(), 10), bad: spots(gaps(), 10), ...Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, spots(v, 10)])) } } })
        yield { at: 'start', say: 'A price of 0 is paid without any coin, so it gets the first mark. Go up from there.', vars: { price, gap }, ...draw({ now: [0] }) }
        while (price - gap < small) {
          price++
          const from = [a, b].filter((c) => price >= c), hit = from.find((c) => paid[price - c])
          paid.push(hit !== undefined)
          if (hit === undefined) gap = price
          yield { at: hit === undefined ? ['ask', 'gap'] : 'ask', say: hit !== undefined ? `${price}: one coin of ${hit} less is ${price - hit}, and ${price - hit} can be paid. So ${price} can be paid too.` : from.length ? `${price}: ${from.length > 1 ? `neither ${price - from[0]} nor ${price - from[1]} is` : `${price - from[0]} is not`} marked. So ${price} cannot be paid.` : `${price} is less than any coin. It cannot be paid.`, vars: { price, gap }, ...draw({ pair: from.map((c) => price - c), now: hit === undefined ? [] : [price] }) }
        }
        yield { at: 'end', say: gap < 0 ? 'With a coin of 1 every price is reached. There is no gap, so the answer is -1.' : `${small} prices in a row are marked, and one coin of ${small} more leads from each to a later one. The last gap is ${gap}.`, vars: { price, gap }, ...draw({ pair: range(price - small + 1, price + 1), good: gap < 0 ? [] : [gap] }) }
        return gap
      },
      code: {
        python: `
def last_gap(a, b):
    small = min(a, b)
    paid = [True]                      #@ start
    price, gap = 0, -1                 #@ start
    while price - gap < small:
        price += 1
        ok = price >= a and paid[price - a] or price >= b and paid[price - b]   #@ ask
        paid.append(ok)
        if not ok:
            gap = price                #@ gap
    return gap                         #@ end
`,
        js: `
function lastGap(a, b) {
  const small = Math.min(a, b);
  const paid = [true];                 //@ start
  let price = 0, gap = -1;             //@ start
  while (price - gap < small) {
    price++;
    const ok = (price >= a && paid[price - a]) || (price >= b && paid[price - b]);   //@ ask
    paid.push(ok);
    if (!ok) gap = price;              //@ gap
  }
  return gap;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long lastGap(int a, int b) {
    int small = Math.min(a, b);
    BitSet paid = new BitSet();
    paid.set(0);                       //@ start
    int price = 0, gap = -1;           //@ start
    while (price - gap < small) {
      price++;
      boolean ok = price >= a && paid.get(price - a) || price >= b && paid.get(price - b);   //@ ask
      paid.set(price, ok);
      if (!ok) gap = price;            //@ gap
    }
    return gap;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long lastGap(int a, int b) {
  int small = min(a, b);
  vector<bool> paid = {true};          //@ start
  int price = 0, gap = -1;             //@ start
  while (price - gap < small) {
    price++;
    bool ok = (price >= a && paid[price - a]) || (price >= b && paid[price - b]);   //@ ask
    paid.push_back(ok);
    if (!ok) gap = price;              //@ gap
  }
  return gap;                          //@ end
}
`,
      },
    },
    {
      id: 'where-each-column-begins',
      name: 'Find where each column begins',
      time: 'O(a)', space: 'O(a)',
      cost: 'Here a is the smaller coin. One multiplication and one remainder for each of the a columns, no matter how large the other coin is.',
      idea: [
        'Write the prices in rows, as many in a row as the smaller coin is worth. With a coin of 5 the prices 3, 8, 13 and 18 stand below each other: one row down is one coin of 5 more.',
        'So in each column there is a first price that can be paid, and everything below it can be paid as well. This first price has no small coin in it, otherwise the one above could be paid too. It consists of large coins only.',
        'Take 0, 1, 2, 3 … large coins and note in which column each price lies. The column that begins last holds the answer: the price right above its beginning.',
      ],
      right: 'Two different numbers of large coins, both below 5, never land in the same column. Their difference would be some coins of 8 that make a multiple of 5, and because 5 and 8 share no factor that takes at least 5 of them. So 5 numbers of coins reach 5 different columns, which are all there are. Above its beginning a column has only gaps, and the lowest of them is one row up. The largest gap of all belongs to the column that begins last.',
      use: 'When all gaps are wanted, or their number: each column says how many it has. With more than two coins the same table still helps, only its beginnings are harder to find.',
      views: { table: { type: 'grid', label: 'prices, one row is as long as the smaller coin' } },
      *steps({ a, b }) {
        const small = Math.min(a, b), large = Math.max(a, b), end = (small - 1) * large, rows = inRows((Math.floor(end / small) + 1) * small, small), begin = [], all = rows.flat()
        const draw = (tone) => {
          const has = (p) => begin[p % small] !== undefined, place = (list) => spots(list, small)
          return { table: { rows, top: range(0, small), tone: { kept: place(all.filter((p) => has(p) && p >= begin[p % small])), bad: place(all.filter((p) => has(p) && p < begin[p % small])), ...Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, place(v)])) } } }
        }
        yield { at: 'table', say: `Lay the prices in rows of ${small}, because the smaller coin is worth ${small}. One row down is one coin of ${small} more.`, vars: { small, large }, ...draw({ pair: rows.map((r) => r[0]) }) }
        for (let n = 0; n < small; n++) {
          const price = n * large, c = price % small
          begin[c] = price
          const above = price >= small ? price - small : null
          yield { at: 'begin', say: `${n ? `${coins(n, large)} ${n === 1 ? 'is' : 'are'} ${price}` : `Without any coin of ${large} the price is 0`}, in column ${c}. ${small === 1 ? 'There is only this column' : `From there down all can be paid. ${above === null ? 'No price stands above it' : `The last gap of this column is ${above}, one row up`}`}.`, vars: { small, large, price }, ...draw({ now: [price] }) }
        }
        const last = Math.max(...begin), gap = last - small
        if (gap < 0) yield { at: 'end', say: 'The only column begins at 0, and there is nothing above it. No price is out of reach: -1.', vars: { small, large }, ...draw({}) }
        else yield { at: 'end', say: `Now every column has begun. The last one does so at ${last}. The price one row above, ${last} - ${small} = ${gap}, is the largest that cannot be paid.`, vars: { small, large }, ...draw({ now: [last], good: [gap] }) }
        return gap
      },
      code: {
        python: `
def last_gap(a, b):
    small, large = min(a, b), max(a, b)      #@ table
    begin = [0] * small
    for coins in range(small):
        price = coins * large
        begin[price % small] = price         #@ begin
    return max(begin) - small                #@ end
`,
        js: `
function lastGap(a, b) {
  const small = Math.min(a, b), large = Math.max(a, b);   //@ table
  const begin = new Array(small).fill(0);
  for (let coins = 0; coins < small; coins++) {
    const price = coins * large;
    begin[price % small] = price;            //@ begin
  }
  let last = 0;
  for (const price of begin) if (price > last) last = price;
  return last - small;                       //@ end
}
`,
        java: `
class Solution {
  static long lastGap(int a, int b) {
    int small = Math.min(a, b), large = Math.max(a, b);   //@ table
    long[] begin = new long[small];
    for (int coins = 0; coins < small; coins++) {
      long price = (long) coins * large;
      begin[(int) (price % small)] = price;  //@ begin
    }
    long last = 0;
    for (long price : begin) last = Math.max(last, price);
    return last - small;                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long lastGap(int a, int b) {
  int small = min(a, b), large = max(a, b);  //@ table
  vector<long long> begin(small);
  for (int coins = 0; coins < small; coins++) {
    long long price = (long long) coins * large;
    begin[price % small] = price;            //@ begin
  }
  long long last = 0;
  for (long long price : begin) last = max(last, price);
  return last - small;                       //@ end
}
`,
      },
    },
    {
      id: 'the-last-column',
      name: 'Go straight to the last column',
      time: 'O(1)', space: 'O(1)',
      cost: 'One multiplication and two subtractions.',
      idea: [
        'The way before fills in all columns, but only the last one is used. And it is known beforehand: the columns are reached one after the other by 0, 1, 2 … large coins, each time a new one. So the last column begins with `a - 1` coins of `b`.',
        'One row above it stands the answer: `(a - 1) · b - a`. Multiplied out this is `a · b - a - b`. Nothing in it says which coin is the smaller one, so they need not be put in order.',
      ],
      right: 'With 5 columns and the prices of 0 to 4 large coins there is one price for each column, as the way before has shown. More coins cost more, so the most expensive of these prices is that of 4 coins, and its column begins last. The gap one row above is larger than the gaps in all other columns, since those columns had already begun. For a coin of 1 there is one column, it begins at 0, and 0 - 1 is the -1 that is asked for.',
      use: 'Always with two coins that share no factor. For three kinds of coins there is no such formula, take one of the other ways.',
      views: { begins: { type: 'grid', label: 'coins of the second kind and their column' } },
      *steps({ a, b }) {
        const all = range(0, a), last = (a - 1) * b, left = ['coins', 'price', 'column', 'gap']
        const draw = (tone, gaps) => ({ begins: { rows: [all, all.map((n) => n * b), all.map((n) => (n * b) % a), all.map((n) => (gaps && n * b >= a ? n * b - a : ''))], left, tone } })
        yield { at: 'end', say: `In rows of ${a} there ${a === 1 ? 'is 1 column' : `are ${a} columns`}. Take ${a === 1 ? 'no coin' : `0 to ${a - 1} coins`} of ${b} and look at the line “column”: ${a === 1 ? 'the only column is there' : 'every column comes exactly once'}.`, vars: { a, b }, ...draw({ pair: all.map((c) => [2, c]) }) }
        yield { at: 'end', say: `${a === 1 ? 'More' : `${a}`} coins of ${b} bring nothing new. ${a} · ${b} is also ${b} · ${a}, and that is column 0 again.`, vars: { a, b }, ...draw({ now: [[2, 0]] }) }
        yield { at: 'end', say: `Each column begins at the price above it. The most expensive one is on the right: ${a - 1} · ${b} = ${last}. This column begins last.`, vars: { a, b }, ...draw({ now: [[1, a - 1], [2, a - 1]] }) }
        if (last >= a) yield { at: 'end', say: `The last gap of a column stands one row above its beginning, ${a} less than the price. The largest is the one on the right, ${last} - ${a} = ${last - a}.`, vars: { a, b }, ...draw({ bad: all.slice(0, -1).flatMap((n) => (n * b >= a ? [[3, n]] : [])), good: [[3, a - 1]] }, true) }
        yield { at: 'end', say: `Both steps in one line: ${a} · ${b} - ${b} for the beginning, and - ${a} for the row above. That makes ${a * b - a - b}${last >= a ? '' : ', because no price is out of reach'}.`, vars: { a, b }, ...draw({ ...(last >= a && { good: [[3, a - 1]] }) }, true) }
        return a * b - a - b
      },
      code: {
        python: `
def last_gap(a, b):
    return a * b - a - b               #@ end
`,
        js: `
function lastGap(a, b) {
  return a * b - a - b;                //@ end
}
`,
        java: `
class Solution {
  static long lastGap(int a, int b) {
    return (long) a * b - a - b;       //@ end
  }
}
`,
        cpp: `
long long lastGap(int a, int b) {
  return (long long) a * b - a - b;    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always pays with the larger coin first',
      js: `
function lastGap(a, b) {
  const small = Math.min(a, b), large = Math.max(a, b);
  for (let price = a * b; price > 0; price--) if (price % large % small !== 0) return price;
  return -1;
}
`,
    },
    {
      name: 'Stops as soon as two prices in a row can be paid',
      js: `
function lastGap(a, b) {
  const paid = [true];
  let gap = -1;
  for (let p = 1; ; p++) {
    paid[p] = !!(paid[p - a] || paid[p - b]);
    if (!paid[p]) gap = p;
    else if (paid[p - 1]) return gap;
  }
}
`,
    },
    {
      name: 'Looks no further than the larger coin',
      js: `
function lastGap(a, b) {
  const small = Math.min(a, b), large = Math.max(a, b);
  for (let price = large - 1; price > 0; price--) if (price % small !== 0) return price;
  return -1;
}
`,
    },
    {
      name: 'Gives 0 when every price can be paid',
      js: `
function lastGap(a, b) {
  return Math.max(0, a * b - a - b);
}
`,
    },
  ],
  mistakes: [
    { title: 'Large coins first', text: 'For 10 shells it is tempting to lay down an 8 and then to be stuck with 2. Two coins of 5 pay it. A price is only out of reach when no number of large coins leaves a multiple of the small one.', wrong: 'Always pays with the larger coin first', shows: { a: 5, b: 8 } },
    { title: 'Two neighbours are not enough', text: '15 and 16 can both be paid with 5 and 8, and still 17 cannot. Only as many prices in a row as the smaller coin is worth prove that no gap follows.', wrong: 'Stops as soon as two prices in a row can be paid', shows: { a: 7, b: 8 } },
    { title: 'Gaps beyond the larger coin', text: 'A price above both coins is not safe yet. With 5 and 8 there are eight gaps above 8, the last one at 27.', wrong: 'Looks no further than the larger coin', shows: { a: 3, b: 5 } },
    { title: 'A product that runs over', text: 'Ten million times ten million has 15 digits. In Java and C++ one of the two has to be turned into a 64-bit number before they are multiplied, not afterwards.' },
  ],
  questions: [
    { q: 'Why must the two coins have no common factor?', a: 'With coins of 4 and 6 only even prices can be paid. Every odd price is a gap, however large it is, so there is no last one. In the table it means that some columns never begin.' },
    { q: 'How many prices cannot be paid?', a: 'Exactly half of those from 0 to the last gap: `(a - 1) · (b - 1) / 2`. With 5 and 8 these are 14 of 28. Two prices that add up to 27 are always one that can be paid and one that cannot.' },
    { q: 'What about three kinds of coins?', a: 'There is no simple formula for three. The table still works: for each column look for the cheapest price made of the two larger coins. That is a search for shortest ways from column to column.' },
    { q: 'How do I pay a price that is large enough?', a: 'Try 0, 1, 2 … large coins until the rest can be divided by the small coin. It takes at most `a` tries, with 0 to a − 1 large coins, because by then every column has come up once.' },
  ],
  related: ['pay-with-the-fewest-coins', 'common-divisor-as-a-sum', 'ways-to-pay-an-amount', 'change-with-friendly-coins'],
}
