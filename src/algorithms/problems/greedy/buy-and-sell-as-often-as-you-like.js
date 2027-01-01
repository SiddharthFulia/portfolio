const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const PRICES = { type: 'row', label: 'price of a load on each day', bars: true }

export default {
  rank: 358,
  title: 'Buy and sell as often as you like',
  also: ['best time to buy and sell stock with unlimited trades', 'stock buy and sell, many transactions'],
  level: 'easy',
  sections: ['dp-sequences'],
  tags: ['greedy', 'dynamic programming'],
  topics: ['greedy-knapsack', 'arrays'],
  about: 'One price per day and any number of trades, one after the other. Find the largest gain of all trades together.',

  task: [
    'A farmer trades with hay. `prices[i]` is the price of one load on day `i`, for buying as well as for selling. The barn has room for **one load only**, so the old one has to be sold before the next one is bought.',
    'Apart from that you may trade as often as you like, also sell and buy again on the same day. Return the largest gain that all trades can bring together. Without a good trade it is 0.',
  ],
  call: {
    name: 'gainOfAllTrades',
    takes: { prices: { type: 'int[]', label: 'Price per day', min: 0, max: 10000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { prices: [4, 2, 5, 3, 6, 8] }, out: 8, why: 'Buy for 2 and sell for 5, that brings 3. Buy for 3 and sell for 8, that brings 5.' },
    { in: { prices: [6, 6, 5, 2] }, out: 0, why: 'The price never rises, so every trade would lose or bring nothing.' },
    { in: { prices: [3, 7, 7, 4, 9] }, out: 9, why: 'From 3 to 7 and from 4 to 9. Selling on day 1 or on day 2 makes no difference.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'The number of plans has tens of thousands of digits. One look at each day has to do.' },
    { is: 'Prices from 0 to 10,000', so: 'A rise is 10,000 at most and comes on every second day at best. All gains together stay near 500,000,000 and fit into 32 bits.' },
  ],
  hints: [
    'With a single trade you would look for the best pair of days. Why is it not right here to take the best pair first?',
    'Buy for 3, keep the load for two days and sell for 8. In between the price was 6. What would two trades have brought, with a sale and a purchase on the day in between?',
    'So any trade can be cut into steps of one day. Which of these steps do you want to have?',
  ],
  asks: {
    views: { prices: PRICES },
    *steps({ prices }) {
      const draw = (say, tone = {}, at) => ({ say, prices: { cells: prices, tone, at } })
      yield draw('Six days, each bar is the price of one load of hay on that day.')
      yield draw('Buy for 2 on day 1, sell for 8 on day 5. This single trade brings 6.', { pair: [1, 5] }, { buy: 1, sell: 5 })
      yield draw('Buying for 2 and for 3 and selling for 6 and for 8 does not work. The barn holds one load.', { bad: [1, 3] })
      yield draw('First from 2 to 5, that brings 3. The barn is empty again.', { good: [1, 2] }, { buy: 1, sell: 2 })
      yield draw('Then from 3 to 8, that brings 5. Together 8, more than the best single trade.', { good: [1, 2, 3, 5] }, { buy: 3, sell: 5 })
    },
  },
  cases: [
    { name: 'One day', in: { prices: [5] } },
    { name: 'Rising every day', in: { prices: [1, 2, 6, 7] } },
    { name: 'Falling every day', in: { prices: [9, 6, 3] } },
    { name: 'Always the same price', in: { prices: [4, 4, 4] } },
    { name: 'Up and down in turn', in: { prices: [1, 5, 1, 5, 1, 5] } },
    { name: 'A small dip in a long rise', in: { prices: [2, 9, 8, 15] } },
    { name: 'The rise begins on an odd day', in: { prices: [7, 1, 4, 2, 6] } },
    { name: 'The highest price comes first', in: { prices: [10, 1, 3, 2, 3] } },
    { name: 'From nothing to the top, twice', in: { prices: [0, 10000, 0, 10000] } },
  ],
  large: [1000, 100000],
  random: (r, n = null) => ({ prices: r.ints(n ?? r.int(1, 8), n ? 0 : 1, n ? 10000 : 12) }),
  worst: (n) => ({ prices: range(0, n).map((i) => (i % 2 ? 9000 + (i % 1000) : i % 900)) }),

  approaches: [
    {
      id: 'every-plan',
      name: 'Try every plan',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each day offers two choices, to trade or to wait. That makes 2ⁿ ways through n days.',
      idea: [
        'Go from day to day. With an empty barn you can buy or wait, with a full one you can sell or wait. Try both each time and go on with the next day.',
        'Selling and buying again on the same day is the same as waiting, so it needs no choice of its own. At the end compare the plans.',
      ],
      right: 'Every possible plan is a row of such choices, and all rows are tried. A load that is left over at the end was only paid for, so such a plan is never the best one, since the one without this last purchase has more.',
      use: 'To find out what the right answer is for short lists. From about 30 days on it takes too long.',
      views: { prices: PRICES },
      *steps({ prices }) {
        const n = prices.length, total = 2 ** (n - 1)
        let best = 0, seen = 0, plan = []
        yield { at: 'choose', say: `Looked for is the plan with the largest gain. Doing nothing brings 0, so \`best\` begins there. For ${n === 1 ? '1 day' : `${n} days`} there ${total === 1 ? 'is no other plan' : `are ${total} plans that end with an empty barn`}.`, vars: { best }, prices: { cells: prices } }
        function* go(day, days) {
          if (day === n) {
            if (days.length % 2) return
            seen++
            if (!days.length) return
            const parts = range(0, days.length / 2).map((i) => [days[2 * i], days[2 * i + 1]]), sums = parts.map(([a, b]) => prices[b] - prices[a]), sum = sums.reduce((a, b) => a + b, 0), more = sum > best
            if (more) { best = sum; plan = days }
            if (more || seen <= 40) yield { at: ['trade', 'end'], say: `${parts.map(([a, b], i) => `${i ? 'day' : 'Day'} ${a} to ${b}: ${sums[i]}`).join(', ')}. ${parts.length > 1 ? `Together ${sum}` : sum < 0 ? 'A loss' : 'One trade'}${more ? ', the best so far.' : `. The best stays ${best}.`}`, vars: { best }, prices: { cells: prices, tone: { [more ? 'good' : sum <= 0 ? 'bad' : 'pair']: days } } }
            return
          }
          yield* go(day + 1, [...days, day])
          yield* go(day + 1, days)
        }
        yield* go(0, [])
        yield { at: 'end', say: `All plans are tried${seen > 40 ? ', the later ones only drawn when they were better' : ''}. The largest gain is ${best}.`, vars: { best }, prices: { cells: prices, tone: { good: plan } } }
        return best
      },
      code: {
        python: `
def gain_of_all_trades(prices):
    def best(day, full):
        if day == len(prices):
            return 0                                                  #@ end
        wait = best(day + 1, full)                                    #@ choose
        if full:
            return max(wait, prices[day] + best(day + 1, False))      #@ trade
        return max(wait, best(day + 1, True) - prices[day])           #@ trade

    return best(0, False)
`,
        js: `
function gainOfAllTrades(prices) {
  const best = (day, full) => {
    if (day === prices.length) return 0;                              //@ end
    const wait = best(day + 1, full);                                 //@ choose
    const trade = full
      ? prices[day] + best(day + 1, false)                            //@ trade
      : best(day + 1, true) - prices[day];                            //@ trade
    return wait > trade ? wait : trade;
  };
  return best(0, false);
}
`,
        java: `
class Solution {
  static int gainOfAllTrades(int[] prices) {
    return best(prices, 0, false);
  }

  static int best(int[] prices, int day, boolean full) {
    if (day == prices.length) return 0;                               //@ end
    int wait = best(prices, day + 1, full);                           //@ choose
    int trade = full
      ? prices[day] + best(prices, day + 1, false)                    //@ trade
      : best(prices, day + 1, true) - prices[day];                    //@ trade
    return Math.max(wait, trade);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int best(const vector<int>& prices, size_t day, bool full) {
  if (day == prices.size()) return 0;                                 //@ end
  int wait = best(prices, day + 1, full);                             //@ choose
  int trade = full
    ? prices[day] + best(prices, day + 1, false)                      //@ trade
    : best(prices, day + 1, true) - prices[day];                      //@ trade
  return max(wait, trade);
}

int gainOfAllTrades(const vector<int>& prices) {
  return best(prices, 0, false);
}
`,
      },
    },
    {
      id: 'two-balances',
      name: 'Two balances: barn empty, barn full',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two comparisons for each of the n days. Only two numbers are carried along.',
      idea: [
        'Many plans end a day in the same situation: the barn is either empty or full. Of all plans that end a day **empty**, only the one with the most money can matter later, and the same goes for full.',
        'So carry two balances from day to day. `empty` is the better of staying empty and selling today. `full` is the better of keeping the load and buying today.',
      ],
      right: 'What can still be earned from tomorrow on depends only on whether the barn is empty or full, not on how it came to that. So a plan with less money in the same situation never overtakes, and it is safe to forget it. After the last day the empty barn is the better end, because an unsold load brings nothing.',
      use: 'When there are extra rules: a fee for each trade, a day of rest after a sale, at most two trades. Then the walk only needs another case or another balance.',
      views: { prices: PRICES, balance: { type: 'grid', label: 'most money at the end of each day' } },
      *steps({ prices }) {
        const n = prices.length, rows = [[], []]
        const draw = (at, say, vars, day, tone = {}) => ({ at, say, vars, prices: { cells: prices, tone: day === null ? {} : { now: [day] } }, balance: { rows: rows.map((r) => range(0, n).map((i) => r[i] ?? '')), left: ['empty', 'full'], tone } })
        let empty = 0, full = -prices[0]
        rows[0].push(empty); rows[1].push(full)
        yield draw('begin', `Looked for is the most money with an empty barn at the end. After day 0 you have 0 with an empty barn, or ${full} after buying a load for ${prices[0]}.`, { empty, full }, 0, { now: [[0, 0], [1, 0]] })
        for (let day = 1; day < n; day++) {
          const price = prices[day], sell = full + price, buy = empty - price, [e, f] = [empty, full]
          empty = Math.max(e, sell); full = Math.max(f, buy)
          rows[0].push(empty); rows[1].push(full)
          const first = `Sell for ${price}: ${f} + ${price} = ${sell}, ${sell > e ? `more than ${e}` : `not more than ${e}`}, so empty ${sell > e ? 'becomes' : 'stays'} ${empty}.`
          const second = `Buy: ${e} - ${price} = ${buy}, ${buy > f ? `better than ${f}` : `not better than ${f}`}, so full ${buy > f ? 'becomes' : 'stays'} ${full}.`
          yield draw(['sell', 'buy'], `Day ${day}. ${first} ${second}`, { empty, full }, day, { now: [[0, day], [1, day]], pair: [[0, day - 1], [1, day - 1]] })
        }
        yield draw('end', `The days are over. A load that is still in the barn brings nothing, so the balance with the empty barn counts: ${empty}.`, { empty, full }, null, { good: [[0, n - 1]] })
        return empty
      },
      code: {
        python: `
def gain_of_all_trades(prices):
    empty, full = 0, -prices[0]             #@ begin
    for day in range(1, len(prices)):
        price = prices[day]
        sold = full + price                 #@ sell
        bought = empty - price              #@ buy
        empty = max(empty, sold)            #@ sell
        full = max(full, bought)            #@ buy
    return empty                            #@ end
`,
        js: `
function gainOfAllTrades(prices) {
  let empty = 0, full = -prices[0];         //@ begin
  for (let day = 1; day < prices.length; day++) {
    const sold = full + prices[day];        //@ sell
    const bought = empty - prices[day];     //@ buy
    if (sold > empty) empty = sold;         //@ sell
    if (bought > full) full = bought;       //@ buy
  }
  return empty;                             //@ end
}
`,
        java: `
class Solution {
  static int gainOfAllTrades(int[] prices) {
    int empty = 0, full = -prices[0];       //@ begin
    for (int day = 1; day < prices.length; day++) {
      int sold = full + prices[day];        //@ sell
      int bought = empty - prices[day];     //@ buy
      empty = Math.max(empty, sold);        //@ sell
      full = Math.max(full, bought);        //@ buy
    }
    return empty;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int gainOfAllTrades(const vector<int>& prices) {
  int empty = 0, full = -prices[0];         //@ begin
  for (size_t day = 1; day < prices.size(); day++) {
    int sold = full + prices[day];          //@ sell
    int bought = empty - prices[day];       //@ buy
    empty = max(empty, sold);               //@ sell
    full = max(full, bought);               //@ buy
  }
  return empty;                             //@ end
}
`,
      },
    },
    {
      id: 'add-every-rise',
      name: 'Add up every rise',
      time: 'O(n)', space: 'O(1)',
      cost: 'One subtraction for each pair of neighbouring days, and one number to add up the rises.',
      idea: [
        'Look at two neighbouring days. If the price **rises**, take this rise: buy on the first day, sell on the second. If it falls or stays the same, have the barn empty.',
        'Several rises in a row are no problem. Selling and buying again at the same price on the same day costs nothing, so it is the same as keeping the load.',
      ],
      right: [
        'Every trade brings the sum of all steps from its first day to its last, rises and falls. With one place in the barn no step can be used twice. So no plan can bring more than all the rises together.',
        'And just that much is reached here. Taking a rise never spoils a later one: after the sale the barn is empty and the day is the same, so everything that was possible without the trade is still possible.',
      ],
      use: 'As a rule, as long as trading is free and there is no other condition.',
      views: { prices: PRICES, change: { type: 'row', label: 'change from the day before' } },
      *steps({ prices }) {
        const n = prices.length, change = [''], up = [], flat = []
        let gain = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { gain }, prices: { cells: prices, tone }, change: { cells: range(0, n).map((i) => change[i] ?? ''), tone: { good: [...up], gone: [...flat], ...mark } } })
        yield draw('begin', `Looked for are all the steps from one day to the next on which the price rises. \`gain\` adds them up and begins with 0.`)
        for (let day = 1; day < n; day++) {
          const step = prices[day] - prices[day - 1], before = up.includes(day - 1)
          change.push(step > 0 ? `+${step}` : step)
          if (step > 0) {
            up.push(day); gain += step
            yield draw(['compare', 'take'], `From day ${day - 1} to day ${day} the price rises from ${prices[day - 1]} to ${prices[day]}. ${before ? `Keep the load for one more day, that brings ${step} more.` : `Buy, sell a day later and take the ${step}.`} The gain is ${gain}.`, { good: [day - 1, day] }, { now: [day] })
          } else {
            flat.push(day)
            yield draw('compare', `From day ${day - 1} to day ${day} the price ${step ? `falls from ${prices[day - 1]} to ${prices[day]}` : `stays at ${prices[day]}`}. ${step ? `A load in the barn would lose ${-step}` : 'A load in the barn would bring nothing'}, so ${before ? `sell on day ${day - 1} and leave it empty` : 'leave it empty'}.`, { bad: [day - 1, day] }, { now: [day] })
          }
        }
        const trades = [], days = up.filter((d) => !up.includes(d - 1))
        for (const d of days) { let e = d; while (up.includes(e + 1)) e++; trades.push([d - 1, e]) }
        yield draw('end', trades.length ? `Rises in a row make one trade: ${words(trades.map(([a, b]) => `${prices[a]} to ${prices[b]}`))}. Together ${gain}, and no step up was left out.` : `The price never rises, so nothing is bought. The answer is 0.`, { good: trades.flat() })
        return gain
      },
      code: {
        python: `
def gain_of_all_trades(prices):
    gain = 0                                      #@ begin
    for day in range(1, len(prices)):
        if prices[day] > prices[day - 1]:         #@ compare
            gain += prices[day] - prices[day - 1]           #@ take
    return gain                                   #@ end
`,
        js: `
function gainOfAllTrades(prices) {
  let gain = 0;                                   //@ begin
  for (let day = 1; day < prices.length; day++) {
    if (prices[day] > prices[day - 1]) {          //@ compare
      gain += prices[day] - prices[day - 1];      //@ take
    }
  }
  return gain;                                    //@ end
}
`,
        java: `
class Solution {
  static int gainOfAllTrades(int[] prices) {
    int gain = 0;                                 //@ begin
    for (int day = 1; day < prices.length; day++) {
      if (prices[day] > prices[day - 1]) {        //@ compare
        gain += prices[day] - prices[day - 1];    //@ take
      }
    }
    return gain;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int gainOfAllTrades(const vector<int>& prices) {
  int gain = 0;                                   //@ begin
  for (size_t day = 1; day < prices.size(); day++) {
    if (prices[day] > prices[day - 1]) {          //@ compare
      gain += prices[day] - prices[day - 1];      //@ take
    }
  }
  return gain;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Makes only one trade',
      js: `
function gainOfAllTrades(prices) {
  let lowest = prices[0], best = 0;
  for (const price of prices) {
    if (price < lowest) lowest = price;
    if (price - lowest > best) best = price - lowest;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the largest single trade first, then goes on before and after it',
      js: `
function gainOfAllTrades(prices) {
  let best = 0, from = 0, to = 0;
  for (let a = 0; a < prices.length; a++) {
    for (let b = a + 1; b < prices.length && b < a + 2000; b++) {
      if (prices[b] - prices[a] > best) {
        best = prices[b] - prices[a];
        from = a;
        to = b;
      }
    }
  }
  if (!best) return 0;
  return best + gainOfAllTrades(prices.slice(0, from)) + gainOfAllTrades(prices.slice(to + 1));
}
`,
    },
    {
      name: 'Sells only when the price falls and forgets the last load',
      js: `
function gainOfAllTrades(prices) {
  let gain = 0, bought = prices[0];
  for (let day = 1; day < prices.length; day++) {
    if (prices[day] < prices[day - 1]) {
      gain += prices[day - 1] - bought;
      bought = prices[day];
    }
  }
  return gain;
}
`,
    },
    {
      name: 'Goes on two days after each look',
      js: `
function gainOfAllTrades(prices) {
  let gain = 0;
  for (let day = 1; day < prices.length; day += 2) {
    if (prices[day] > prices[day - 1]) gain += prices[day] - prices[day - 1];
  }
  return gain;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest trade first', text: 'Of 2, 9, 8, 15 the best single trade is 2 to 15 and brings 13. But it blocks the barn during the dip. Selling for 9 and buying for 8 brings one more, 14. What looks best alone can be in the way of two others.', wrong: 'Takes the largest single trade first, then goes on before and after it', shows: { prices: [2, 9, 8, 15] } },
    { title: 'Solving the question with one trade', text: 'The lowest price so far and the best gain are the right thing when only one trade is allowed. Here the gains of all trades add up.', wrong: 'Makes only one trade', shows: { prices: [1, 5, 1, 5] } },
    { title: 'Forgetting to sell at the end', text: 'Who looks for low and high points has to sell the last load after the loop. If the price rises up to the last day, no fall gives the sign for it.', wrong: 'Sells only when the price falls and forgets the last load', shows: { prices: [2, 4, 7] } },
    { title: 'Skipping a day after a sale', text: 'You may buy again on the day of a sale. So go on day by day and compare each day with the one before, not in separate pairs.', wrong: 'Goes on two days after each look', shows: { prices: [5, 1, 4] } },
  ],
  questions: [
    { q: 'Is it allowed to trade on every single day?', a: 'Yes. It only looks like many trades. A row of rises can just as well be done with one purchase and one sale, the money is the same.' },
    { q: 'Why does this simple rule not work with a fee?', a: 'Because then selling and buying again on the same day costs something. A small dip is better sat out. Carry the two balances instead and take the fee off at each sale.' },
    { q: 'How do I find the days and not only the gain?', a: 'Buy on a day when the price rises next and the barn is empty. Sell on a day when the price falls next or the list ends. So each stretch of rises gives one pair of days.' },
    { q: 'What changes if only two trades are allowed?', a: 'The rises cannot all be taken any more, so adding them up is wrong. Carry four balances: after the first purchase, the first sale, the second purchase and the second sale.' },
    { q: 'Why does taking a rise at once do no harm?', a: 'After the sale you stand on the same day with an empty barn, just as if you had not traded, only with more money. No later chance is lost.' },
  ],
  related: ['best-day-to-buy-and-sell', 'largest-sum-of-a-stretch', 'largest-sum-without-neighbours', 'start-for-a-full-circle'],
}
