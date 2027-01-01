const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// Places of bought and sold coins for the drawing of the task, trades are pairs of places.
const traded = (trades) => ({ pair: trades.map(([b]) => b), good: trades.map(([, s]) => s) })

export default {
  rank: 19013,
  title: 'Buy and sell with a fee',
  also: ['best time to buy and sell stock with transaction fee', 'unlimited trades with a cost for each', 'trading with commission'],
  level: 'medium',
  sections: ['greedy'],
  parts: { 'dp-sequences': 'buy-and-sell-stock' },
  tags: ['dynamic programming', 'greedy'],
  topics: [],
  about: 'One gold coin at a time, and the bank keeps a fee for each sale. Which small rises are better left alone or joined into one?',

  task: [
    'A bank buys and sells gold coins. `prices` holds what a coin costs on each day, in the order of the days, and the price is the same for buying and for selling. Your drawer has room for **one coin**, so you have to sell it before you can buy another one.',
    'You may trade as often as you like. But each time you sell, the bank keeps `fee` from the money, no matter how long you had the coin.',
    'Return the largest gain that all trades can bring together: what the sales bring, minus all fees, minus what you paid. If no trade is worth it, that is 0. You need not hold a coin at the end.',
  ],
  call: {
    name: 'gainAfterFees',
    takes: {
      prices: { type: 'int[]', label: 'Price of a coin on each day', min: 1, max: 50000, least: 1, upTo: 200000, most: 7 },
      fee: { type: 'int', label: 'Fee for each sale', min: 0, max: 50000, most: 50000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { prices: [9, 4, 7, 6, 12, 5, 11], fee: 2 }, out: 10, why: 'Buy for 4 and sell for 12, then buy for 5 and sell for 11. That is 8 - 2 and 6 - 2. Selling for 7 on the way and buying again for 6 would win 1 and cost one more fee.' },
    { in: { prices: [10, 12, 14, 16], fee: 3 }, out: 3, why: 'No rise of a single day is worth the fee. The whole way from 10 to 16 is: 6 - 3.' },
    { in: { prices: [20, 23, 18, 22], fee: 5 }, out: 0, why: 'The largest rises are 3 and 4, and each sale costs 5. So it is best to buy nothing.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'Trying each day of purchase with each day of sale makes 20 billion pairs. One look at each day has to do.' },
    { is: 'Prices from 1 to 50,000', so: 'With 100,000 trades of up to 49,999 each, the gain reaches almost 5 billion. That needs 64 bits.' },
    { is: 'The fee is from 0 to 50,000', so: 'It can be nothing at all, and it can be more than any trade brings.' },
  ],
  hints: [
    'Without a fee you would take every rise from one day to the next. What goes wrong with that in the second example?',
    'The evening of a day leaves you in one of two situations: with a coin in the drawer or without. What is the best balance in each of them after the first day?',
    'Today you have a coin either because you had it yesterday or because you bought it today. Today you have none either because you had none or because you sold. So two numbers from yesterday give the two for today.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'price of a coin on each day', index: false } },
    *steps({ prices }) {
      const draw = (say, trades = [], more = {}) => ({ say, prices: { cells: prices, tone: { ...traded(trades), ...more } } })
      yield draw('Seven days. Each number is the price of a coin on this day, and each sale costs a fee of 2.')
      yield draw('Buy for 4 and sell for 7. The coin wins 3, the bank keeps 2, and 1 is left.', [[1, 2]])
      yield draw('Buy for 6 and sell for 12. That leaves 6 - 2 = 4.', [[1, 2], [3, 4]])
      yield draw('Or keep the first coin from 4 to 12. One fee instead of two: 8 - 2 = 6, and not 1 + 4 = 5.', [[1, 4]])
      yield draw('Buy for 5 and sell for 11, which leaves 4 more. 6 + 4 = 10 is the most. Return 10.', [[1, 4], [5, 6]])
    },
  },
  hidden: [
    { name: 'One day', in: { prices: [7], fee: 0 }, breaks: 'Code that looks at a second day without asking whether there is one. Nothing can be sold here.' },
    { name: 'Only down', in: { prices: [9, 7, 4, 2], fee: 1 }, breaks: 'Taking the least bad trade. Every one loses here, and 0 is allowed.' },
    { name: 'Three small steps', in: { prices: [3, 5, 7, 9], fee: 3 }, breaks: 'Judging each day alone. A step of 2 is never worth 3, but the whole way up brings 6.', catches: ['Takes each step above the fee'] },
    { name: 'A small dip', in: { prices: [2, 8, 7, 13], fee: 3 }, breaks: 'Selling at every peak. The dip from 8 to 7 saves 1, and the second sale costs 3.', catches: ['Sells at every peak', 'Takes each step above the fee'] },
    { name: 'A deep dip', in: { prices: [2, 9, 3, 10], fee: 2 }, breaks: 'Keeping the coin from 2 to 10. The dip of 6 is worth a second fee of 2.', catches: ['Makes one trade only'] },
    { name: 'It rises on after the sale', in: { prices: [1, 6, 8], fee: 3 }, breaks: 'Paying a second fee for the same climb. Selling for 6 was worth it, but the coin for 1 can go for 8 just as well.', catches: ['Forgets that the fee is paid', 'Takes each step above the fee'] },
    { name: 'Just above the fee', in: { prices: [4, 10], fee: 5 }, breaks: 'Taking the fee when you buy and when you sell. One pair costs it once, so 1 is left.', catches: ['Pays the fee twice'] },
    { name: 'No fee at all', in: { prices: [1, 4, 2, 6, 5, 9], fee: 0 }, breaks: 'Waiting for the fee to be passed by a lot. With a fee of 0 every rise counts: 3 + 4 + 4.', catches: ['Makes one trade only'] },
    { name: 'The price stands still', in: { prices: [5, 5, 5, 5], fee: 0 }, breaks: 'Code that waits for a change of the price and never finds one.' },
    { name: 'The fee is larger than any rise', in: { prices: [1, 50000, 1, 50000], fee: 50000 }, breaks: 'Selling because the price has gone up a lot. Each rise brings 49,999, one less than the bank keeps.' },
    { name: 'Two thousand days', make: (r) => ({ prices: r.ints(2000, 1, 50000), fee: 9000 }), breaks: 'Small mistakes that need many rises and dips around the size of the fee.', catches: ['Sells at every peak', 'Forgets that the fee is paid', 'Pays the fee twice'] },
    { name: 'Largest size, by chance', make: 'random', size: 200000, breaks: 'Going back to every earlier day for each sale. That makes 20 billion pairs.', catches: ['last-trade'] },
    { name: 'Largest size, one slow climb', size: 200000, make: (r, n) => ({ prices: range(0, n).map((i) => 1 + Math.floor((i * 49999) / (n - 1))), fee: 49000 }), want: () => 999, breaks: 'Judging the rise of a day or a week. Only the whole climb over all 200,000 days is worth the fee.', catches: ['last-trade', 'Takes each step above the fee'] },
    { name: 'Largest gain of all', size: 200000, make: (r, n) => ({ prices: range(0, n).map((i) => (i % 2 ? 50000 : 1)), fee: 0 }), want: ({ prices }) => (prices.length >> 1) * 49999, breaks: 'Adding up in 32 bits. 100,000 trades bring 49,999 each, almost 5 billion.', catches: ['last-trade', 'Adds up in 32 bits'] },
  ],
  random: (r, n = null) => (n ? { prices: r.ints(n, 1, 50000), fee: r.int(0, 20000) } : { prices: r.ints(r.int(1, 7), 1, r.pick([6, 12, 20])), fee: r.int(0, 5) }),
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + ((i * 7919) % 50000)), fee: 100 }),

  approaches: [
    {
      id: 'last-trade',
      name: 'Try every last trade',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each day all earlier ones are tried as the day of purchase. For 200,000 days that makes 20 billion pairs.',
      idea: [
        'Write down for each day the best gain you can have by its evening. If nothing is sold on that day, it is the gain of the evening before.',
        'If a coin is sold on that day, it was bought on some earlier day. Try them all: the best gain by the evening of the purchase, plus the price today, minus the price then, minus the fee.',
      ],
      right: 'The best plan up to some evening either sells on that day or it does not. If it does, the coin was bought on one of the earlier days, and what happened before the purchase can be replaced by the best gain up to there, because nothing else reaches into the later days. All days of purchase are tried, so the best plan is among them.',
      use: 'For a few thousand days, and when the fee depends on how long you keep the coin.',
      views: { days: { type: 'grid', label: 'best gain by the evening of each day' } },
      *steps({ prices, fee }) {
        const n = prices.length, best = [0], from = [-1]
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, days: { rows: [prices, range(0, n).map((i) => best[i] ?? '')], top: range(1, n + 1), left: ['price', 'gain'], tone, arrows } })
        yield draw('begin', 'On day 1 you can buy at most, so the gain by that evening is 0. The fee is ' + fee + '.', { fee }, { now: [[1, 0]] })
        for (let day = 1; day < n; day++) {
          let most = best[day - 1], pick = -1, top = -Infinity, near = 0
          for (let bought = 0; bought < day; bought++) {
            const gain = best[bought] + prices[day] - prices[bought] - fee
            if (gain > top) { top = gain; near = bought }
            if (gain > most) { most = gain; pick = bought }
          }
          best.push(most); from.push(pick)
          yield draw(['rest', 'try', ...(pick < 0 ? [] : ['better'])], pick < 0
            ? `Sell on day ${day + 1} for ${prices[day]}? The best purchase is the one for ${prices[near]}, and it ends at ${best[near]} + ${prices[day]} - ${prices[near]} - ${fee} = ${top}. That is no gain over ${most}.`
            : `Sell on day ${day + 1} for ${prices[day]}. Best is the coin bought on day ${pick + 1}: ${best[pick]} + ${prices[day]} - ${prices[pick]} - ${fee} = ${most}.`, { most }, { now: [[1, day]], pair: [[0, pick < 0 ? near : pick]], ...(pick < 0 ? {} : { good: [[1, pick]] }) }, pick < 0 ? [[[1, day - 1], [1, day]]] : [[[1, pick], [1, day]]])
        }
        const sold = [], bought = []
        for (let d = n - 1; d >= 0;) if (from[d] < 0) d--; else { sold.push([0, d]); bought.push([0, from[d]]); d = from[d] }
        yield draw('end', sold.length ? `The last evening has the answer, ${best[n - 1]}. Going back along the sales shows the trades behind it.` : 'The last evening has the answer: 0. No trade is worth its fee.', {}, { good: [[1, n - 1], ...sold], pair: bought })
        return best[n - 1]
      },
      code: {
        python: `
def gain_after_fees(prices, fee):
    best = [0]                                         #@ begin
    for day in range(1, len(prices)):
        most = best[-1]                                #@ rest
        for bought in range(day):
            gain = best[bought] + prices[day] - prices[bought] - fee  #@ try
            if gain > most:
                most = gain                            #@ better
        best.append(most)
    return best[-1]                                    #@ end
`,
        js: `
function gainAfterFees(prices, fee) {
  const best = [0];                                    //@ begin
  for (let day = 1; day < prices.length; day++) {
    let most = best[day - 1];                          //@ rest
    for (let bought = 0; bought < day; bought++) {
      const gain = best[bought] + prices[day] - prices[bought] - fee;  //@ try
      if (gain > most) most = gain;                    //@ better
    }
    best.push(most);
  }
  return best[prices.length - 1];                      //@ end
}
`,
        java: `
class Solution {
  static long gainAfterFees(int[] prices, int fee) {
    long[] best = new long[prices.length];             //@ begin
    for (int day = 1; day < prices.length; day++) {
      long most = best[day - 1];                       //@ rest
      for (int bought = 0; bought < day; bought++) {
        long gain = best[bought] + prices[day] - prices[bought] - fee;  //@ try
        if (gain > most) most = gain;                  //@ better
      }
      best[day] = most;
    }
    return best[prices.length - 1];                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long gainAfterFees(vector<int> prices, int fee) {
  int n = prices.size();
  vector<long long> best(n, 0);                        //@ begin
  for (int day = 1; day < n; day++) {
    long long most = best[day - 1];                    //@ rest
    for (int bought = 0; bought < day; bought++) {
      long long gain = best[bought] + prices[day] - prices[bought] - fee;  //@ try
      if (gain > most) most = gain;                    //@ better
    }
    best[day] = most;
  }
  return best[n - 1];                                  //@ end
}
`,
      },
    },
    {
      id: 'keep-the-mark',
      name: 'Sell at once, but leave the way back open',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look at each day, two numbers to remember. 200,000 days take 200,000 rounds.',
      idea: [
        'Remember the lowest price so far as a mark. As soon as today is more than the fee above the mark, sell.',
        'Perhaps the price rises on tomorrow, and then you sold too early. So set the mark to today’s price **minus the fee**. If tomorrow is 3 higher, it is 3 more than the fee above the mark, and you get exactly these 3. The fee is not paid again.',
        'If the price falls below the mark instead, a new coin is worth it, and the mark goes down with it.',
      ],
      right: 'After a sale for p the mark is p minus the fee. A later sale for q then adds q - p, just as if the first coin had waited for q. Would a new coin be better? It costs x and a second fee, and it adds q - x - fee. That is more than q - p only if x lies below p minus the fee, so below the mark. And exactly then the mark moves to x. So at every moment the mark stands for the cheapest way to have a coin.',
      use: 'When you only need the gain and the fee is the only special rule. It needs the least code of all.',
      views: { days: { type: 'grid', label: 'price, mark and gain of each day' } },
      *steps({ prices, fee }) {
        const n = prices.length, marks = [prices[0]], gains = [0]
        const draw = (at, say, vars, tone) => ({ at, say, vars, days: { rows: [prices, range(0, n).map((i) => marks[i] ?? ''), range(0, n).map((i) => gains[i] ?? '')], top: range(1, n + 1), left: ['price', 'mark', 'gain'], tone } })
        let gain = 0, mark = prices[0]
        yield draw('begin', `The first price, ${mark}, is the mark. A sale is worth it once the price is more than ${fee} above it.`, { gain, mark }, { now: [[1, 0]] })
        for (let i = 1; i < n; i++) {
          const price = prices[i], old = mark
          let at = [], say
          if (price < mark) { mark = price; at = ['lower']; say = `${price} is below the mark ${old}. A coin bought today is cheaper, so the mark goes down to ${price}.` }
          else if (price - mark > fee) { gain += price - mark - fee; mark = price - fee; at = ['sell', 'back']; say = `${price} is ${price - old} above the mark. Sell: ${price} - ${old} - ${fee} = ${price - old - fee} more. The mark goes to ${price} - ${fee} = ${mark}, in case the price rises on.` }
          else say = price === mark ? `${price} is just the mark. Nothing changes.` : `${price} is only ${price - mark} above the mark ${mark}. That is not worth the fee of ${fee}, so wait.`
          marks.push(mark); gains.push(gain)
          yield draw(['look', ...at], say, { price, gain, mark }, { now: [[0, i], ...(at.length ? [[1, i]] : [])], pair: [[1, i - 1]], ...(at[0] === 'sell' ? { good: [[2, i]] } : {}) })
        }
        yield draw('end', `All days are seen. The gain is ${gain}.`, { gain }, { good: [[2, n - 1]] })
        return gain
      },
      code: {
        python: `
def gain_after_fees(prices, fee):
    gain, mark = 0, prices[0]                          #@ begin
    for price in prices:                               #@ look
        if price < mark:
            mark = price                               #@ lower
        elif price - mark > fee:
            gain += price - mark - fee                 #@ sell
            mark = price - fee                         #@ back
    return gain                                        #@ end
`,
        js: `
function gainAfterFees(prices, fee) {
  let gain = 0, mark = prices[0];                      //@ begin
  for (const price of prices) {                        //@ look
    if (price < mark) {
      mark = price;                                    //@ lower
    } else if (price - mark > fee) {
      gain += price - mark - fee;                      //@ sell
      mark = price - fee;                              //@ back
    }
  }
  return gain;                                         //@ end
}
`,
        java: `
class Solution {
  static long gainAfterFees(int[] prices, int fee) {
    long gain = 0;                                     //@ begin
    int mark = prices[0];                              //@ begin
    for (int price : prices) {                         //@ look
      if (price < mark) {
        mark = price;                                  //@ lower
      } else if (price - mark > fee) {
        gain += price - mark - fee;                    //@ sell
        mark = price - fee;                            //@ back
      }
    }
    return gain;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long gainAfterFees(vector<int> prices, int fee) {
  long long gain = 0;                                  //@ begin
  int mark = prices[0];                                //@ begin
  for (int price : prices) {                           //@ look
    if (price < mark) {
      mark = price;                                    //@ lower
    } else if (price - mark > fee) {
      gain += price - mark - fee;                      //@ sell
      mark = price - fee;                              //@ back
    }
  }
  return gain;                                         //@ end
}
`,
      },
    },
    {
      id: 'with-and-without',
      name: 'Two balances, with a coin and without',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two sums and two comparisons for each day. 200,000 days take well under a hundredth of a second in a compiled language.',
      idea: [
        'In the evening only one thing matters for the days to come: is there a coin in the drawer or not. So keep two balances, the best one **without** a coin and the best one **with** a coin. The second is below zero as long as more was paid than taken in.',
        'The next day gives each of them two ways to come about. Without a coin: you had none already, or you sell today, which adds the price and takes off the fee. With a coin: you had it already, or you buy today from the other balance. Take the better way each time.',
        'After the last day the balance without a coin is the answer.',
      ],
      right: 'Two plans that both hold a coin in the evening have the same choices on all later days, whatever they did before. So only the better of the two can matter, and the same is true for two plans without a coin. Each day allows nothing but to keep things as they are or to trade, and both are tried. At the end a coin in the drawer is worth nothing, so the balance without one is never smaller.',
      use: 'The one to learn. Every other rule changes only the arrows: a pause after the sale, a limit on the number of trades, a fee that depends on the price.',
      views: { days: { type: 'grid', label: 'best balance in the evening' } },
      *steps({ prices, fee }) {
        const n = prices.length, without = [0], holding = [-prices[0]], sells = [false], buys = [true]
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, days: { rows: [prices, range(0, n).map((i) => without[i] ?? ''), range(0, n).map((i) => holding[i] ?? '')], top: range(1, n + 1), left: ['price', 'without', 'with'], tone, arrows } })
        yield draw('begin', `The evening of day 1. Without a coin the balance is 0, with one it is -${prices[0]}. A sale costs a fee of ${fee}.`, { fee }, { now: [[1, 0], [2, 0]] })
        for (let i = 1; i < n; i++) {
          const price = prices[i], none = without[i - 1], one = holding[i - 1], sold = one + price - fee, bought = none - price, sell = sold > none, buy = bought > one
          without.push(sell ? sold : none); holding.push(buy ? bought : one); sells.push(sell); buys.push(buy)
          const first = `Sell: ${one} + ${price} - ${fee} = ${sold}, ${sell ? `better than ${none}` : sold === none ? 'no better than before' : `not better than ${none}`}.`
          const second = `Buy: ${none} - ${price} = ${bought}, ${buy ? `better than ${one}` : bought === one ? 'no better than before' : `worse than ${one}`}.`
          yield draw(['look', ...(sell ? ['sell'] : []), ...(buy ? ['buy'] : [])], `Day ${i + 1}, price ${price}. ${first} ${second}`, { price, without: without[i], holding: holding[i] }, { now: [[1, i], [2, i]] }, [[[sell ? 2 : 1, i - 1], [1, i]], [[buy ? 1 : 2, i - 1], [2, i]]])
        }
        const way = [[1, n - 1]]
        for (let i = n - 1, row = 1; i > 0; i--) { row = row === 1 ? (sells[i] ? 2 : 1) : (buys[i] ? 1 : 2); way.unshift([row, i - 1]) }
        yield draw('end', `The drawer ends up empty, so the upper balance counts: ${without[n - 1]}. Each step down is a purchase, each step up a sale.`, {}, { good: way }, way.slice(1).map((c, i) => [way[i], c]))
        return without[n - 1]
      },
      code: {
        python: `
def gain_after_fees(prices, fee):
    without, holding = 0, -prices[0]                   #@ begin
    for price in prices[1:]:
        sold = holding + price - fee                   #@ look
        bought = without - price                       #@ look
        if sold > without:
            without = sold                             #@ sell
        if bought > holding:
            holding = bought                           #@ buy
    return without                                     #@ end
`,
        js: `
function gainAfterFees(prices, fee) {
  let without = 0, holding = -prices[0];               //@ begin
  for (let day = 1; day < prices.length; day++) {
    const sold = holding + prices[day] - fee;          //@ look
    const bought = without - prices[day];              //@ look
    if (sold > without) without = sold;                //@ sell
    if (bought > holding) holding = bought;            //@ buy
  }
  return without;                                      //@ end
}
`,
        java: `
class Solution {
  static long gainAfterFees(int[] prices, int fee) {
    long without = 0, holding = -prices[0];            //@ begin
    for (int day = 1; day < prices.length; day++) {
      long sold = holding + prices[day] - fee;         //@ look
      long bought = without - prices[day];             //@ look
      if (sold > without) without = sold;              //@ sell
      if (bought > holding) holding = bought;          //@ buy
    }
    return without;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long gainAfterFees(vector<int> prices, int fee) {
  long long without = 0, holding = -prices[0];         //@ begin
  for (size_t day = 1; day < prices.size(); day++) {
    long long sold = holding + prices[day] - fee;      //@ look
    long long bought = without - prices[day];          //@ look
    if (sold > without) without = sold;                //@ sell
    if (bought > holding) holding = bought;            //@ buy
  }
  return without;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes each step above the fee',
      js: `
function gainAfterFees(prices, fee) {
  let gain = 0;
  for (let i = 1; i < prices.length; i++) {
    gain += Math.max(0, prices[i] - prices[i - 1] - fee);
  }
  return gain;
}
`,
    },
    {
      name: 'Sells at every peak',
      js: `
function gainAfterFees(prices, fee) {
  let gain = 0, low = prices[0];
  for (let i = 1; i <= prices.length; i++) {
    if (i === prices.length || prices[i] < prices[i - 1]) {
      gain += Math.max(0, prices[i - 1] - low - fee);
      low = prices[i];
    }
  }
  return gain;
}
`,
    },
    {
      name: 'Forgets that the fee is paid',
      js: `
function gainAfterFees(prices, fee) {
  let gain = 0, mark = prices[0];
  for (const price of prices) {
    if (price < mark) {
      mark = price;
    } else if (price - mark > fee) {
      gain += price - mark - fee;
      mark = price;
    }
  }
  return gain;
}
`,
    },
    {
      name: 'Pays the fee twice',
      js: `
function gainAfterFees(prices, fee) {
  let without = 0, holding = -prices[0] - fee;
  for (const price of prices) {
    const sold = holding + price - fee, bought = without - price - fee;
    if (sold > without) without = sold;
    if (bought > holding) holding = bought;
  }
  return without;
}
`,
    },
    {
      name: 'Makes one trade only',
      js: `
function gainAfterFees(prices, fee) {
  let gain = 0, low = prices[0];
  for (const price of prices) {
    low = Math.min(low, price);
    gain = Math.max(gain, price - low - fee);
  }
  return gain;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      why: 'The gain passes 2,147,483,647 only after more than 42,949 trades, so only the largest inputs can show it.',
      js: `
function gainAfterFees(prices, fee) {
  let without = 0, holding = -prices[0];
  for (const price of prices) {
    const sold = (holding + price - fee) | 0, bought = (without - price) | 0;
    if (sold > without) without = sold;
    if (bought > holding) holding = bought;
  }
  return without;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up the steps that are worth a fee', text: 'Without a fee every rise can be cut into days. With one it can’t: each cut is a sale and costs again. A climb in small steps then looks worthless, although it is a good trade as a whole.', wrong: 'Takes each step above the fee', shows: { prices: [10, 12, 14, 16], fee: 3 } },
    { title: 'Selling at each peak', text: 'A dip is worth a sale and a new coin only if it is deeper than the fee. Smaller dips are better slept through.', wrong: 'Sells at every peak', shows: { prices: [2, 8, 7, 13], fee: 3 } },
    { title: 'Setting the mark to the price after a sale', text: 'If the price climbs on, the next sale then takes off the fee once more. It belongs to the same coin, so the mark has to be the price minus the fee.', wrong: 'Forgets that the fee is paid', shows: { prices: [1, 6, 8], fee: 3 } },
    { title: 'Taking the fee at both ends', text: 'The bank keeps it when you sell. Whoever also subtracts it when buying turns trades down that just pay off. Decide on one of the two places.', wrong: 'Pays the fee twice', shows: { prices: [4, 10], fee: 5 } },
  ],
  questions: [
    { q: 'Does it matter whether the fee is taken when buying or when selling?', a: 'No. Every coin that is bought is sold again in the best plan, so both count the same pairs. Only the balance with a coin looks different on the way.' },
    { q: 'May I sell and buy again on the same day?', a: 'You may, but it never helps. The price is the same, so nothing is won, and the sale costs a fee. Keeping the coin is as good or better.' },
    { q: 'Must the two balances be changed at the same moment?', a: 'It is cleaner. Whoever writes the new balance without a coin first and then buys from it sells and buys on one day. Since that never wins anything, the answer stays right here, but with other rules, such as a pause after a sale, it goes wrong.' },
    { q: 'How do I get the days of the trades and not only the gain?', a: 'Write down for each evening and each of the two balances whether a trade led to it. Then walk back from the last evening without a coin. Each change of the row is a purchase or a sale.' },
    { q: 'What changes when the fee is a share of the price?', a: 'In the two balances only one line: the sale then brings the price minus its share. The way with the mark needs more care, because the fee is no longer the same for each day.' },
  ],
  related: ['buy-and-sell-as-often-as-you-like', 'buy-and-sell-with-a-pause', 'at-most-k-trades', 'one-sack-of-grain-a-day'],
}
