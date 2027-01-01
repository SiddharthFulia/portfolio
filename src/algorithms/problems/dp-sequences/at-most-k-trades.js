const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const trips = (n) => (n === 1 ? '1 trade' : `${n} trades`)
const sum = (price, trades) => trades.reduce((t, [b, s]) => t + price[s] - price[b], 0)
const sums = (price, trades) => `${trades.map(([b, s]) => (trades.length > 1 ? `(${price[s]} - ${price[b]})` : `${price[s]} - ${price[b]}`)).join(' + ')} = ${sum(price, trades)}`

// Purchase and sale of each trade as colours, and the days at sea as spans
const shown = (price, trades = [], tone = {}) => ({
  cells: price,
  tone: { pair: trades.map((t) => t[0]), good: trades.map((t) => t[1]), ...tone },
  span: { first: trades[0] ?? [1, 0], second: trades[1] ?? [1, 0], third: trades[2] ?? [1, 0] },
})
// The largest gain for each number of trades and each day, with the day of purchase or -1
const tableFor = (price, permits) => {
  const gain = [price.map(() => 0)], from = [price.map(() => -1)]
  for (let t = 1; t <= permits; t++) {
    gain.push([0])
    from.push([-1])
    for (let d = 1; d < price.length; d++) {
      const b = range(0, d).reduce((x, k) => (gain[t - 1][k] - price[k] > gain[t - 1][x] - price[x] ? k : x)), sale = gain[t - 1][b] - price[b] + price[d], old = gain[t][d - 1]
      gain[t].push(Math.max(old, sale))
      from[t].push(sale > old ? b : -1)
    }
  }
  return { gain, from }
}
const planIn = (from) => {
  const trades = []
  for (let t = from.length - 1, d = from[0].length - 1; t > 0 && d > 0;) if (from[t][d] < 0) d--; else { trades.unshift([from[t][d], d]); d = from[t][d]; t-- }
  return trades
}

export default {
  rank: 340,
  title: 'At most k trades',
  also: ['best time to buy and sell stock iii', 'best time to buy and sell stock iv', 'at most two transactions'],
  level: 'hard',
  sections: ['dp-grids'],
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'You know the price of salt on each day and may trade only so many times. Find the largest gain that can be made.',

  task: [
    'A ship has room for one load of salt. `price[d]` is what a load costs in the harbour on day `d`, for buying as well as for selling. For each trade, that is one purchase and the sale after it, you need a permit, and you have `permits` of them.',
    'A load has to be sold before the next one can be bought. You need not use all the permits. Return the largest gain that can be made in all, or 0 if no trade pays.',
  ],
  call: {
    name: 'largestTradeGain',
    takes: {
      price: { type: 'int[]', label: 'Price on each day', min: 0, max: 1000, least: 1, upTo: 1000, most: 7 },
      permits: { type: 'int', label: 'Permits', min: 1, max: 20, most: 3 },
    },
    gives: 'int',
  },
  examples: [
    { in: { price: [1, 6, 5, 2, 9, 1, 8], permits: 2 }, out: 15, why: 'Keep the first load from 1 to 9, straight through the dip, and the second from 1 to 8: 8 + 7 = 15. The two largest rises alone are only 7 + 7.' },
    { in: { price: [1, 6, 2, 9], permits: 2 }, out: 12, why: '5 + 7 = 12. Whoever takes the largest single gain first, from 1 to 9, has nothing left for the second permit.' },
    { in: { price: [2, 4, 7], permits: 3 }, out: 5, why: 'One trade from 2 to 7 is enough. The other two permits stay unused.' },
  ],
  limits: [
    { is: '1 to 1,000 days', so: 'There are about 500,000 pairs of a purchase and a sale. Looking at all of them once for each permit is still fine.' },
    { is: '1 to 20 permits', so: 'A table with a row for each number of trades has at most 21,000 entries.' },
  ],
  hints: [
    'With enough permits you would take every rise. What do you do if there are more rises than permits? Leaving out the smallest one is not always best.',
    'Suppose you know the largest gain with one trade less, for each day. How do you get the largest gain that ends with a sale today?',
    'For a sale today only one thing matters about the purchase: how much money was left after it. Do you have to search all earlier days for that each time?',
  ],
  asks: {
    views: { price: { type: 'row', label: 'price of a load on each day' } },
    *steps({ price }) {
      const draw = (say, trades, tone) => ({ say, price: shown(price, trades, tone) })
      yield draw('Seven days with the price of a load of salt, and permits for two trades.')
      yield draw('The price rises three times: by 5, by 7 and by 7. Three trades would bring 19, but there are only two permits.', [[0, 1], [3, 4], [5, 6]])
      yield draw('Taking the two largest rises gives (9 - 2) + (8 - 1) = 14.', [[3, 4], [5, 6]])
      yield draw('Better: keep the first load from day 0 to day 4. The dip in between costs less than a permit is worth.', [[0, 4]])
      yield draw('Then the second permit is free for the last rise: (9 - 1) + (8 - 1) = 15. Return 15.', [[0, 4], [5, 6]])
    },
  },
  cases: [
    { name: 'One day', in: { price: [7], permits: 2 } },
    { name: 'Falling all the time', in: { price: [9, 7, 4, 1], permits: 2 } },
    { name: 'Only one permit', in: { price: [1, 6, 5, 2, 9, 1, 8], permits: 1 } },
    { name: 'A permit for each rise', in: { price: [1, 6, 5, 2, 9, 1, 8], permits: 3 } },
    { name: 'More permits than days', in: { price: [3, 8], permits: 3 } },
    { name: 'Three rises, two dips of the same size', in: { price: [2, 5, 4, 7, 6, 9], permits: 2 } },
    { name: 'Sell and buy on neighbouring days', in: { price: [2, 9, 1, 8], permits: 2 } },
    { name: 'The price stays the same', in: { price: [5, 5, 5], permits: 1 } },
    { name: 'A small dip, two large rises', in: { price: [1, 8, 7, 9, 0, 6], permits: 2 } },
  ],
  large: [200, 1000],
  random(r, n = null) {
    if (!n) return { price: r.ints(r.int(1, 7), 0, 9), permits: r.int(1, 3) }
    return { price: r.ints(n, 0, 1000), permits: r.int(15, 20) }
  },
  worst: (n) => ({ price: range(0, n).map((d) => Math.floor((d * 1000) / n)), permits: 20 }),

  approaches: [
    {
      id: 'try-every-plan-of-trades',
      name: 'Try every plan',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every set of trades that fits is tried once. With many permits and prices that only rise, each further day doubles the number of plans.',
      idea: [
        'Ask: how much can be gained from day `d` on, if `left` permits are left? Wait, and the same question comes for the next day. Or buy today.',
        'If you buy, try each later day with a higher price for the sale. Then go on from the day after it with one permit less. When the days or the permits are used up, the plan is complete.',
      ],
      right: 'The first trade of a plan begins and ends on some two days, and all pairs that bring a gain are tried. The rest is again a plan, for later days and with one permit less. To buy on the very day of a sale is never needed: that would be one long trade, and it saves a permit.',
      use: 'To understand the question, or to check a faster way with about 15 days.',
      views: { price: { type: 'row', label: 'price' } },
      *steps({ price, permits }) {
        const n = price.length, asked = new Map()
        let best = -1, plans = 0
        const draw = (at, say, trades, vars = {}) => ({ at, say, vars: { plans, best: Math.max(0, best), ...vars }, price: shown(price, trades) })
        yield draw('wait', `Each plan is a row of trades, with at most ${permits} of them. Go through all plans that bring a gain, beginning with the late ones.`)
        function* from(d, left, trades) {
          if (d < n && left) asked.set(`${d} ${left}`, (asked.get(`${d} ${left}`) ?? 0) + 1)
          if (d >= n || !left) {
            const all = sum(price, trades), more = all > best
            plans++
            best = Math.max(best, all)
            yield draw(trades.length ? ['trade', 'over'] : ['wait', 'over'], `${trades.length ? `${trades.map(([b, s], i) => `${i ? 'day' : 'Day'} ${b} to ${s}`).join(', then ')}: ${sums(price, trades)}.` : 'Never buy: 0.'} ${more ? 'That is the most so far.' : `The most stays ${best}.`}`, trades, { left })
            return 0
          }
          let most = yield* from(d + 1, left, trades)
          for (let s = d + 1; s < n; s++) if (price[s] > price[d]) most = Math.max(most, price[s] - price[d] + (yield* from(s + 1, left - 1, [...trades, [d, s]])))
          return most
        }
        const answer = yield* from(0, permits, [])
        const [key, often] = [...asked].sort((a, b) => b[1] - a[1])[0], [day, left] = key.split(' ')
        yield draw('start', `${plans === 1 ? 'There was only this plan' : `${plans} plans were tried`}, the largest gain is ${answer}.${often > 2 ? ` What can be gained from day ${day} on with ${left} left was worked out ${often} times.` : ''}`)
        return answer
      },
      code: {
        python: `
def largest_trade_gain(price, permits):
    n = len(price)

    def gain_from(d, left):
        if d >= n or left == 0:
            return 0                                 #@ over
        most = gain_from(d + 1, left)                #@ wait
        for s in range(d + 1, n):                    #@ trade
            if price[s] > price[d]:                  #@ trade
                most = max(most, price[s] - price[d] + gain_from(s + 1, left - 1))   #@ trade
        return most

    return gain_from(0, permits)                     #@ start
`,
        js: `
function largestTradeGain(price, permits) {
  function gainFrom(d, left) {
    if (d >= price.length || left === 0) return 0;   //@ over
    let most = gainFrom(d + 1, left);                //@ wait
    for (let s = d + 1; s < price.length; s++) {     //@ trade
      if (price[s] > price[d]) {                     //@ trade
        most = Math.max(most, price[s] - price[d] + gainFrom(s + 1, left - 1));   //@ trade
      }
    }
    return most;
  }
  return gainFrom(0, permits);                       //@ start
}
`,
        java: `
class Solution {
  static int largestTradeGain(int[] price, int permits) {
    return gainFrom(price, 0, permits);              //@ start
  }

  static int gainFrom(int[] price, int d, int left) {
    if (d >= price.length || left == 0) return 0;    //@ over
    int most = gainFrom(price, d + 1, left);         //@ wait
    for (int s = d + 1; s < price.length; s++) {     //@ trade
      if (price[s] > price[d]) {                     //@ trade
        int gain = price[s] - price[d] + gainFrom(price, s + 1, left - 1);   //@ trade
        most = Math.max(most, gain);                 //@ trade
      }
    }
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int gainFrom(const vector<int>& price, int d, int left) {
  int n = price.size();
  if (d >= n || left == 0) return 0;                 //@ over
  int most = gainFrom(price, d + 1, left);           //@ wait
  for (int s = d + 1; s < n; s++) {                  //@ trade
    if (price[s] > price[d]) {                       //@ trade
      most = max(most, price[s] - price[d] + gainFrom(price, s + 1, left - 1));   //@ trade
    }
  }
  return most;
}

int largestTradeGain(const vector<int>& price, int permits) {
  return gainFrom(price, 0, permits);                //@ start
}
`,
      },
    },
    {
      id: 'table-over-trades-and-days',
      name: 'A table for trades and days',
      time: 'O(k · n²)', space: 'O(k · n)',
      cost: 'k is the number of permits, n the number of days. Each of the k · n entries looks at all earlier days. With 20 permits and 1,000 days that is 10 million steps.',
      growth: false,
      idea: [
        'Only two things tell the questions of the recursion apart: the day and the permits. So make a table. `gain[t][d]` is the largest gain that can be made by the evening of day d with at most t trades.',
        'Either nothing is sold on day d: then it is the entry to the left. Or a load is sold, which was bought on some earlier day b. Before that, one trade less was allowed: `gain[t - 1][b]`. Try all b and take the largest sum.',
      ],
      right: 'The last trade of a plan that sells on day d was bought on some day b, and all of them are tried. What came before it is a plan with one trade less that was over by day b, and the largest gain of these stands in the row above. Rows are filled from top to bottom, so it is there already.',
      use: 'When something else depends on the pair of days, such as a price for storage, so that the short cut below does not work.',
      views: { price: { type: 'row', label: 'price' }, gain: { type: 'grid', label: 'largest gain by this evening' } },
      *steps({ price, permits }) {
        const n = price.length, { gain, from } = tableFor(price, permits), rows = gain.map((r, t) => r.map((x) => (t ? '' : x)))
        const draw = (at, say, vars, look = {}, trades = [], tone) => ({ at, say, vars, price: shown(price, trades, tone), gain: { rows, left: rows.map((_, t) => trips(t)), top: range(0, n), tone: look } })
        yield draw('begin', 'One entry: how much can be gained by the evening of this day, with at most so many trades? Without a trade it is 0 on all days.', {}, { good: range(0, n).map((d) => [0, d]) })
        for (let t = 1; t <= permits; t++) {
          rows[t][0] = 0
          if (n === 1) yield draw('row', `Row ${t}: on day 0 nothing can have been sold, so 0.`, { t }, { good: [[t, 0]] })
          for (let d = 1; d < n; d++) {
            const b = range(0, d).reduce((x, k) => (gain[t - 1][k] - price[k] > gain[t - 1][x] - price[x] ? k : x)), had = gain[t - 1][b], old = gain[t][d - 1], sale = had - price[b] + price[d]
            rows[t][d] = gain[t][d]
            yield draw([...(d === 1 ? ['row'] : []), 'wait', 'sell', ...(sale > old ? ['more'] : []), 'write'], `${trips(t)}, day ${d}. Of all days before, a load from day ${b} pays best: ${had} gained by then, minus ${price[b]}, plus ${price[d]} is ${sale}. Without a sale it stays ${old}. So ${gain[t][d]}.`, { t, d, b }, { pair: range(0, d).map((k) => [t - 1, k]), kept: [[t - 1, b], [t, d - 1]], good: [[t, d]] }, [], { now: [d], pair: [b] })
          }
        }
        const trades = planIn(from), answer = gain[permits][n - 1]
        yield draw('end', `The last entry of the last row is the answer: ${answer}. ${trades.length ? `Walking back shows the trades: ${sums(price, trades)}` : 'No trade pays'}.`, { answer }, { good: [[permits, n - 1]] }, trades)
        return answer
      },
      code: {
        python: `
def largest_trade_gain(price, permits):
    n = len(price)
    gain = [[0] * n]                                 #@ begin
    for t in range(1, permits + 1):
        above, row = gain[t - 1], [0]                #@ row
        for d in range(1, n):
            most = row[d - 1]                        #@ wait
            for b in range(d):                       #@ sell
                if above[b] - price[b] + price[d] > most:   #@ sell
                    most = above[b] - price[b] + price[d]   #@ more
            row.append(most)                         #@ write
        gain.append(row)
    return gain[permits][n - 1]                      #@ end
`,
        js: `
function largestTradeGain(price, permits) {
  const n = price.length;
  const gain = [new Array(n).fill(0)];               //@ begin
  for (let t = 1; t <= permits; t++) {
    const above = gain[t - 1], row = [0];            //@ row
    for (let d = 1; d < n; d++) {
      let most = row[d - 1];                         //@ wait
      for (let b = 0; b < d; b++) {                  //@ sell
        most = Math.max(most, above[b] - price[b] + price[d]);   //@ sell more
      }
      row.push(most);                                //@ write
    }
    gain.push(row);
  }
  return gain[permits][n - 1];                       //@ end
}
`,
        java: `
class Solution {
  static int largestTradeGain(int[] price, int permits) {
    int n = price.length;
    int[][] gain = new int[permits + 1][n];          //@ begin
    for (int t = 1; t <= permits; t++) {
      int[] above = gain[t - 1], row = gain[t];      //@ row
      for (int d = 1; d < n; d++) {
        int most = row[d - 1];                       //@ wait
        for (int b = 0; b < d; b++) {                //@ sell
          most = Math.max(most, above[b] - price[b] + price[d]);   //@ sell more
        }
        row[d] = most;                               //@ write
      }
    }
    return gain[permits][n - 1];                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestTradeGain(const vector<int>& price, int permits) {
  int n = price.size();
  vector<vector<int>> gain(permits + 1, vector<int>(n, 0));   //@ begin
  for (int t = 1; t <= permits; t++) {
    const vector<int>& above = gain[t - 1];          //@ row
    for (int d = 1; d < n; d++) {
      int most = gain[t][d - 1];                     //@ wait
      for (int b = 0; b < d; b++) {                  //@ sell
        most = max(most, above[b] - price[b] + price[d]);   //@ sell more
      }
      gain[t][d] = most;                             //@ write
    }
  }
  return gain[permits][n - 1];                       //@ end
}
`,
      },
    },
    {
      id: 'remember-the-best-purchase',
      name: 'Remember the best purchase',
      time: 'O(k · n)', space: 'O(n)',
      cost: 'Two comparisons for each permit and each day, 20,000 rounds at the most. Only the last two rows of the table are needed.',
      growth: false,
      idea: [
        'In the table the search for the best day of purchase begins again on every day. But the price of today is the same for all of them. What differs is only the money left after the purchase: the gain before it minus the price then.',
        'So carry one number along: `purse` is the most money that can be left after a purchase on some day so far. Sell today: `purse` plus the price. After that, check whether a purchase today would leave more.',
      ],
      right: 'The largest value of gain minus price, plus the price of today, is the same as the largest of all sums with the price of today. So searching once for the largest is enough, and each day adds only one new candidate to it. Whoever has more left in the purse with the same load on board is better off on every later day.',
      use: 'The usual answer. With one permit it is the walk that remembers the lowest price so far.',
      views: { price: { type: 'row', label: 'price' }, gain: { type: 'grid', label: 'largest gain by this evening' } },
      *steps({ price, permits }) {
        const n = price.length, { gain, from } = tableFor(price, permits), rows = gain.map((r, t) => r.map((x) => (t ? '' : x)))
        const draw = (at, say, vars, look = {}, trades = [], tone) => ({ at, say, vars, price: shown(price, trades, tone), gain: { rows, left: rows.map((_, t) => trips(t)), top: range(0, n), tone: look } })
        yield draw('begin', 'The same table: the largest gain by the evening of a day, with at most so many trades. Without a trade it is 0.', {}, { good: range(0, n).map((d) => [0, d]) })
        for (let t = 1; t <= permits; t++) {
          let purse = -price[0], b = 0
          rows[t][0] = 0
          yield draw('row', `Now with ${trips(t)}. Buy on day 0 for ${price[0]}: that leaves ${purse} in the purse, and nothing is sold yet.`, { t, purse }, { good: [[t, 0]] }, [], { pair: [0] })
          for (let d = 1; d < n; d++) {
            const old = gain[t][d - 1], sale = purse + price[d], now = gain[t - 1][d] - price[d], had = b, more = now > purse
            rows[t][d] = gain[t][d]
            const say = `Day ${d}. Sell the load of day ${had}: ${purse} + ${price[d]} = ${sale}${sale > old ? '' : `, but ${old} is ${sale === old ? 'there already' : 'more'}`}. A purchase today would leave ${gain[t - 1][d]} - ${price[d]} = ${now}, ${more ? `more than ${purse}. Remember it` : `not more than ${purse}`}.`
            if (more) [purse, b] = [now, d]
            yield draw(['sell', 'buy'], say, { t, d, purse }, { pair: [[t - 1, d]], kept: [[t, d - 1]], good: [[t, d]] }, [], { now: [d], pair: [had] })
          }
        }
        const trades = planIn(from), answer = gain[permits][n - 1]
        yield draw('end', `The answer is the last entry: ${answer}. ${trades.length ? `It comes from ${sums(price, trades)}` : 'No trade pays'}.`, { answer }, { good: [[permits, n - 1]] }, trades)
        return answer
      },
      code: {
        python: `
def largest_trade_gain(price, permits):
    above = [0] * len(price)                         #@ begin
    for t in range(1, permits + 1):
        row, purse = [0], -price[0]                  #@ row
        for d in range(1, len(price)):
            row.append(max(row[d - 1], purse + price[d]))   #@ sell
            purse = max(purse, above[d] - price[d])  #@ buy
        above = row
    return above[-1]                                 #@ end
`,
        js: `
function largestTradeGain(price, permits) {
  let above = new Array(price.length).fill(0);       //@ begin
  for (let t = 1; t <= permits; t++) {
    const row = [0];                                 //@ row
    let purse = -price[0];                           //@ row
    for (let d = 1; d < price.length; d++) {
      row.push(Math.max(row[d - 1], purse + price[d]));   //@ sell
      purse = Math.max(purse, above[d] - price[d]);  //@ buy
    }
    above = row;
  }
  return above[price.length - 1];                    //@ end
}
`,
        java: `
class Solution {
  static int largestTradeGain(int[] price, int permits) {
    int[] above = new int[price.length];             //@ begin
    for (int t = 1; t <= permits; t++) {
      int[] row = new int[price.length];             //@ row
      int purse = -price[0];                         //@ row
      for (int d = 1; d < price.length; d++) {
        row[d] = Math.max(row[d - 1], purse + price[d]);   //@ sell
        purse = Math.max(purse, above[d] - price[d]);      //@ buy
      }
      above = row;
    }
    return above[price.length - 1];                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestTradeGain(const vector<int>& price, int permits) {
  vector<int> above(price.size(), 0);                //@ begin
  for (int t = 1; t <= permits; t++) {
    vector<int> row(price.size(), 0);                //@ row
    int purse = -price[0];                           //@ row
    for (size_t d = 1; d < price.size(); d++) {
      row[d] = max(row[d - 1], purse + price[d]);    //@ sell
      purse = max(purse, above[d] - price[d]);       //@ buy
    }
    above = row;
  }
  return above.back();                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the largest rises, one for each permit',
      js: `
function largestTradeGain(price, permits) {
  const rises = [];
  for (let d = 0; d < price.length; d++) {
    const low = price[d];
    while (d + 1 < price.length && price[d + 1] >= price[d]) d++;
    rises.push(price[d] - low);
  }
  return rises.sort((a, b) => b - a).slice(0, permits).reduce((s, x) => s + x, 0);
}
`,
    },
    {
      name: 'Takes the best single trade first, then the best beside it',
      js: `
function largestTradeGain(price, permits) {
  let parts = [price], total = 0;
  for (let t = 0; t < permits; t++) {
    let most = 0, at = null;
    parts.forEach((p, i) => p.forEach((x, b) => {
      for (let s = b + 1; s < p.length; s++) if (p[s] - x > most) { most = p[s] - x; at = [i, b, s]; }
    }));
    if (!at) break;
    const [i, b, s] = at, p = parts[i];
    total += most;
    parts = [...parts.slice(0, i), p.slice(0, b + 1), p.slice(s), ...parts.slice(i + 1)];
  }
  return total;
}
`,
    },
    {
      name: 'Pays no attention to the permits',
      js: `
function largestTradeGain(price, permits) {
  let gain = 0;
  for (let d = 1; d < price.length; d++) gain += Math.max(0, price[d] - price[d - 1]);
  return gain;
}
`,
    },
    {
      name: 'Insists on using every permit',
      js: `
function largestTradeGain(price, permits) {
  let above = price.map(() => 0);
  for (let t = 1; t <= permits; t++) {
    const row = [-Infinity];
    let purse = t === 1 ? -price[0] : -Infinity;
    for (let d = 1; d < price.length; d++) {
      row.push(Math.max(row[d - 1], purse + price[d]));
      purse = Math.max(purse, above[d - 1] - price[d]);
    }
    above = row;
  }
  return Math.max(0, above[price.length - 1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the smallest rises', text: 'If there are more rises than permits, it can be better to join two of them and to sit out the dip in between. That costs only the dip, not a whole rise.', wrong: 'Takes the largest rises, one for each permit', shows: { price: [1, 6, 5, 2, 9, 1, 8], permits: 2 } },
    { title: 'Taking the best trade first', text: 'The largest single gain may use up days which two smaller trades would have needed. What has been taken once cannot be split any more.', wrong: 'Takes the best single trade first, then the best beside it', shows: { price: [1, 6, 2, 9], permits: 2 } },
    { title: 'Reading the wrong row', text: 'The gain before a purchase stands in the row above, because this trade takes a permit. If you read it in the same row, trades cost no permit, and every rise gets counted.', wrong: 'Pays no attention to the permits', shows: { price: [1, 6, 2, 9], permits: 1 } },
    { title: 'Demanding exactly k trades', text: '“At most” means that a day without a sale and a permit without a trade are fine. Begin each row with 0 and not with something impossible, then unused permits do no harm.', wrong: 'Insists on using every permit', shows: { price: [3, 8], permits: 3 } },
  ],
  questions: [
    { q: 'What if there are more permits than anybody can use?', a: 'A trade takes at least two days, so more than n / 2 permits are never needed. Then the answer is the sum of all rises from one day to the next. Check this first if the number of permits can be very large.' },
    { q: 'Can it be done with two trades in one walk?', a: 'Yes, that is the last way with two permits, day by day instead of row by row. It takes four numbers: the purse after the first purchase, the gain after the first sale, and the same two for the second trade.' },
    { q: 'Is there another way to choose the rises?', a: 'Begin with all rises. While there are too many, either drop the smallest rise or join two across the smallest dip, whichever costs less. With a heap that takes O(n log n), but it is harder to show that it is right.' },
    { q: 'May I buy on the day of a sale?', a: 'The table allows it, since it adds the gain of the same day. It never changes the answer: both prices are equal, so the two trades could be one, and that takes one permit less.' },
  ],
  related: ['best-day-to-buy-and-sell', 'buy-and-sell-with-a-pause'],
}
