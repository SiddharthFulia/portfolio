const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 14,
  title: 'Best day to buy and best day to sell',
  also: ['best time to buy and sell stock', 'stock buy and sell', 'maximum profit with one trade', 'max profit'],
  level: 'easy',
  sections: ['dp-sequences', 'greedy'],
  tags: ['greedy', 'dynamic programming'],
  topics: ['arrays'],
  about: 'Given one price per day, find the largest gain from buying once and selling on a later day.',

  task: [
    'You get `prices`: `prices[i]` is what a sack of coffee costs on day `i`. You may buy one sack on one day and sell it on a later day.',
    'Return the largest gain, the selling price minus the buying price. If no trade brings a gain, you do not buy at all and the answer is 0.',
  ],
  call: {
    name: 'bestGain',
    takes: { prices: { type: 'int[]', label: 'Price per day', min: 0, max: 10000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { prices: [7, 4, 6, 9, 5, 2, 6, 3] }, out: 5, why: 'Buy for 4 on day 1, sell for 9 on day 3. The lowest price of all, 2, comes after the 9, and from there the price only gets back to 6.' },
    { in: { prices: [8, 6, 5, 1] }, out: 0, why: 'The price only falls. Every trade would lose, so you leave it.' },
    { in: { prices: [3, 3, 10] }, out: 7, why: 'Buy on day 0 or day 1, both cost 3, and sell on the last day.' },
  ],
  limits: [
    { is: '1 to 100,000 prices', so: 'There are almost 5 billion pairs of days. Looking at each pair takes seconds in C++ and minutes in Python, one walk takes a blink.' },
    { is: 'Each price between 0 and 10,000', so: 'A gain is never above 10,000.' },
  ],
  hints: [
    'Suppose you had to sell on a certain day. On which of the days before it would you have wanted to buy?',
    'On the cheapest one up to then. Do you have to search for it again for every day?',
    'Walk through the days, keep the lowest price seen so far, and ask on each day what selling now would bring.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'price per day', bars: true } },
    *steps({ prices }) {
      const draw = (say, tone = {}, at) => ({ say, prices: { cells: prices, tone, at } })
      yield draw('Each bar is the price of one day. You buy on one day and sell on a later one.')
      yield draw('Buying for 7 and selling for 9 brings 2.', { pair: [0, 3] }, { buy: 0, sell: 3 })
      yield draw('Buying for 2 and selling for 9 would bring 7, but the 9 came first. You cannot sell before you buy.', { bad: [3, 5] }, { sell: 3, buy: 5 })
      yield draw('Buying for 4 on day 1 and selling for 9 on day 3 brings 5. No allowed pair of days brings more.', { good: [1, 3] }, { buy: 1, sell: 3 })
      yield draw('Asked for is the gain, 5, not the days. If the price only fell, the answer would be 0.', { good: [1, 3] }, { buy: 1, sell: 3 })
    },
  },
  hidden: [
    { name: 'One day', in: { prices: [5] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two days, rising', in: { prices: [1, 6] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two days, falling', in: { prices: [6, 1] }, breaks: 'Code that takes the highest price minus the lowest one.', catches: ['Takes the highest price minus the lowest one'] },
    { name: 'All the same', in: { prices: [4, 4, 4, 4] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Rising every day', in: { prices: [1, 3, 4, 8] }, breaks: 'Code that looks only at days next to each other.', catches: ['Looks only at days next to each other'] },
    { name: 'The lowest price comes last', in: { prices: [5, 9, 6, 1] }, breaks: 'Code that always buys on the cheapest day of all.', catches: ['Takes the highest price minus the lowest one', 'Always buys on the cheapest day of all'] },
    { name: 'Two chances, the later is better', in: { prices: [5, 8, 2, 6, 4] }, breaks: 'Code that adds up every rise, as if many trades were allowed.', catches: ['Takes the highest price minus the lowest one', 'Adds up every rise, as if many trades were allowed'] },
    { name: 'From nothing to the top', in: { prices: [0, 10000] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair of days” runs out of time here.', catches: ['every-pair', 'Adds up every rise, as if many trades were allowed', 'Looks only at days next to each other'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair of days” runs out of time here in some languages.', catches: ['every-pair: js, python, cpp', 'Takes the highest price minus the lowest one'], near: ['every-pair: java'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ prices: r.ints(n, n > 9 ? 0 : 1, n > 9 ? 10000 : 12) }),
  worst: (n) => ({ prices: Array.from({ length: n }, (_, i) => Math.floor(((n - i) * 10000) / n)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of days',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each day is paired with all days after it. That makes n · (n − 1) / 2 subtractions.',
      idea: 'Take a day for buying and go through all later days for selling. Subtract the two prices and keep the largest gain. Then do the same with the next day for buying.',
      right: 'Every allowed trade is one pair of days with the buying day first, and the two loops go through all of these pairs. The best gain starts at 0, which stands for not buying at all.',
      use: 'For a handful of prices, or to check another solution against.',
      views: { prices: { type: 'row', label: 'price per day', bars: true } },
      *steps({ prices }) {
        let best = 0
        yield { at: 'begin', say: 'Without a trade the gain is 0. That is what every trade has to beat.', vars: { best }, prices: { cells: prices } }
        const last = prices.length - 1, result = (gain) => (gain < 0 ? `a loss of ${-gain}` : gain ? `a gain of ${gain}` : 'no gain')
        const draw = (at, start, buy, sell) => {
          const gain = prices[sell] - prices[buy], more = gain > best
          best = Math.max(best, gain)
          return { at: more ? [...at, 'best'] : at, say: `${start}: ${result(gain)}${more ? ', the best so far.' : `. The best gain stays ${best}.`}`, vars: { best, buy, sell, gain }, prices: { cells: prices, at: { buy, sell }, tone: { gone: range(0, buy), ...(more ? { good: [buy, sell] } : { now: [buy], [gain > 0 ? 'pair' : 'bad']: [sell] }) } } }
        }
        const dearest = (from) => range(from, prices.length).reduce((top, day) => (prices[day] > prices[top] ? day : top), from)
        // The first three selling days one by one. After that only the best selling day for each buying day.
        for (const sell of range(1, Math.min(4, prices.length))) yield draw(sell === 1 ? ['buy', 'sell'] : ['sell'], `Buy for ${prices[0]} on day 0, sell for ${prices[sell]} on day ${sell}`, 0, sell)
        if (last > 3) yield draw(['sell'], `Go on like this to day ${last}. ${last === 4 ? 'The price there is' : 'The highest of these prices is'} ${prices[dearest(4)]}`, 0, dearest(4))
        for (const buy of range(1, last)) yield draw(['buy', 'sell'], `Buy for ${prices[buy]} on day ${buy} and try ${['the last day. The price there is', 'both days after it. The higher price is'][last - buy - 1] ?? `all ${last - buy} days after it. The highest price is`} ${prices[dearest(buy + 1)]}`, buy, dearest(buy + 1))
        const pairs = (last * (last + 1)) / 2
        yield { at: 'end', say: `${pairs > 1 ? `All ${pairs} pairs of days are tried` : pairs ? 'The only pair of days is tried' : 'With one day there is nothing to try'}. The largest gain is ${best}. ${pairs > 9 ? 'With 10,000 days it would be 49,995,000 pairs.' : ''}`.trim(), vars: { best }, prices: { cells: prices } }
        return best
      },
      code: {
        python: `
def best_gain(prices):
    best = 0                                        #@ begin
    for buy in range(len(prices)):                  #@ buy
        for sell in range(buy + 1, len(prices)):    #@ sell
            gain = prices[sell] - prices[buy]       #@ sell
            if gain > best:                         #@ sell
                best = gain                         #@ best
    return best                                     #@ end
`,
        js: `
function bestGain(prices) {
  let best = 0;                                             //@ begin
  for (let buy = 0; buy < prices.length; buy++) {           //@ buy
    for (let sell = buy + 1; sell < prices.length; sell++) {   //@ sell
      const gain = prices[sell] - prices[buy];              //@ sell
      if (gain > best) best = gain;                         //@ sell best
    }
  }
  return best;                                              //@ end
}
`,
        java: `
class Solution {
  static int bestGain(int[] prices) {
    int best = 0;                                           //@ begin
    for (int buy = 0; buy < prices.length; buy++) {         //@ buy
      for (int sell = buy + 1; sell < prices.length; sell++) {   //@ sell
        int gain = prices[sell] - prices[buy];              //@ sell
        if (gain > best) best = gain;                       //@ sell best
      }
    }
    return best;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestGain(const vector<int>& prices) {
  int n = prices.size(), best = 0;                //@ begin
  for (int buy = 0; buy < n; buy++) {             //@ buy
    for (int sell = buy + 1; sell < n; sell++) {  //@ sell
      int gain = prices[sell] - prices[buy];      //@ sell
      if (gain > best) best = gain;               //@ sell best
    }
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'lowest-so-far',
      name: 'Remember the lowest price so far',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most two comparisons and one subtraction per day. Two numbers are remembered, however many days there are.',
      idea: [
        'Turn the question around. Do not ask for the best pair, ask on each day: what do I gain if I sell today? For that the sack should have been bought on the cheapest day up to now.',
        'The lowest price so far can be carried along. If today is cheaper, it takes its place. If not, selling today brings today’s price minus the lowest one, and the best of these gains is kept.',
      ],
      right: 'Fix the day on which the best trade sells. Its buying price must be the lowest one before that day, otherwise the trade could be improved. The walk works out exactly this gain for every selling day, so the best trade is among them.',
      use: 'Always, for one trade. The days can come in one at a time, nothing has to be stored.',
      views: { prices: { type: 'row', label: 'price per day', bars: true } },
      *steps({ prices }) {
        let lowest = prices[0], best = 0, low = 0, trade = []
        yield { at: 'begin', say: `Day 0 costs ${lowest}. There is nothing to sell yet, but ${lowest} is the lowest price so far.`, vars: { lowest, best }, prices: { cells: prices, at: { lowest: 0 }, tone: { now: [0] } } }
        for (let day = 1; day < prices.length; day++) {
          const price = prices[day], seen = range(0, day).filter((i) => i !== low)
          if (price < lowest) {
            const old = lowest
            lowest = price
            low = day
            yield { at: 'lower', say: `Day ${day} costs ${price}, less than ${old}. Selling today would lose. From now on, ${price} is the price to buy at.`, vars: { price, lowest, best }, prices: { cells: prices, at: { lowest: low, day }, tone: { gone: range(0, day), now: [day] } } }
          } else {
            const gain = price - lowest, more = gain > best
            if (more) { best = gain; trade = [low, day] }
            yield { at: 'sell', say: `Sell today for ${price} what cost ${lowest}: ${gain ? `a gain of ${gain}` : 'no gain'}${more ? ', the best so far.' : `. The best gain stays ${best}.`}`, vars: { price, lowest, best }, prices: { cells: prices, at: { lowest: low, day }, tone: { gone: seen, ...(more ? { good: [low, day] } : { now: [low], pair: [day] }) } } }
          }
        }
        yield { at: 'end', say: best ? `All days are through. The best trade bought for ${prices[trade[0]]}, sold for ${prices[trade[1]]} and gained ${best}.` : 'All days are through and no trade was worth it. The answer is 0.', vars: { lowest, best }, prices: { cells: prices, tone: { good: trade } } }
        return best
      },
      code: {
        python: `
def best_gain(prices):
    lowest = prices[0]                          #@ begin
    best = 0                                    #@ begin
    for day in range(1, len(prices)):
        price = prices[day]
        if price < lowest:
            lowest = price                      #@ lower
        else:
            best = max(best, price - lowest)    #@ sell
    return best                                 #@ end
`,
        js: `
function bestGain(prices) {
  let lowest = prices[0];                       //@ begin
  let best = 0;                                 //@ begin
  for (let day = 1; day < prices.length; day++) {
    const price = prices[day];
    if (price < lowest) {
      lowest = price;                           //@ lower
    } else {
      best = Math.max(best, price - lowest);    //@ sell
    }
  }
  return best;                                  //@ end
}
`,
        java: `
class Solution {
  static int bestGain(int[] prices) {
    int lowest = prices[0];                       //@ begin
    int best = 0;                                 //@ begin
    for (int day = 1; day < prices.length; day++) {
      int price = prices[day];
      if (price < lowest) {
        lowest = price;                           //@ lower
      } else {
        best = Math.max(best, price - lowest);    //@ sell
      }
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestGain(const vector<int>& prices) {
  int lowest = prices[0];                 //@ begin
  int best = 0;                           //@ begin
  for (int day = 1; day < (int)prices.size(); day++) {
    int price = prices[day];
    if (price < lowest) {
      lowest = price;                     //@ lower
    } else {
      best = max(best, price - lowest);   //@ sell
    }
  }
  return best;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the highest price minus the lowest one',
      js: `
function bestGain(prices) {
  return Math.max(...prices) - Math.min(...prices);
}
`,
    },
    {
      name: 'Always buys on the cheapest day of all',
      js: `
function bestGain(prices) {
  const buy = prices.indexOf(Math.min(...prices));
  return Math.max(...prices.slice(buy)) - prices[buy];
}
`,
    },
    {
      name: 'Adds up every rise, as if many trades were allowed',
      js: `
function bestGain(prices) {
  let gain = 0;
  for (let i = 1; i < prices.length; i++) gain += Math.max(0, prices[i] - prices[i - 1]);
  return gain;
}
`,
    },
    {
      name: 'Looks only at days next to each other',
      js: `
function bestGain(prices) {
  let best = 0;
  for (let i = 1; i < prices.length; i++) best = Math.max(best, prices[i] - prices[i - 1]);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Highest price minus lowest price', text: 'The order of the days counts. When the lowest price comes after the highest, nobody can make that trade.', wrong: 'Takes the highest price minus the lowest one', shows: { prices: [5, 9, 6, 1] } },
    { title: 'Settling on the cheapest day of all', text: 'The cheapest day can come so late that nothing much follows. An earlier, dearer day may still lead to the better trade.', wrong: 'Always buys on the cheapest day of all', shows: { prices: [4, 9, 2, 6] } },
    { title: 'Selling and buying again', text: 'Only one trade is allowed. The price may fall for a day in between, that does not make two trades out of it.', wrong: 'Adds up every rise, as if many trades were allowed', shows: { prices: [2, 6, 4, 9] } },
    { title: 'Returning a loss', text: 'With falling prices the best pair of days still loses. Start the best gain at 0, then “do not buy” is always among the choices.' },
  ],
  questions: [
    { q: 'How do I return the two days instead of the gain?', a: 'Keep the day of the lowest price next to the price itself. Whenever the best gain grows, copy that day and the current one. At the end these two copies are the answer.' },
    { q: 'What if I may buy and sell as often as I like?', a: 'Then add up every rise from one day to the next. A long climb is the sum of its daily rises, so nothing is lost by selling and buying again on the same day.' },
    { q: 'Is this dynamic programming or a greedy choice?', a: 'You can call it both. The lowest price of the first days follows from the lowest price one day earlier, which is dynamic programming with a single value. Taking the cheapest day so far is the greedy view of the same step.' },
    { q: 'Why is it enough to know the lowest price so far?', a: 'Because the selling price of a day is the same whatever you paid. The gain is largest when the buying price is smallest, and all earlier days other than the cheapest can be forgotten.' },
    { q: 'Do buying and selling on the same day cause trouble?', a: 'No. Such a trade gains 0, and 0 is the starting value anyway.' },
  ],
  related: ['largest-sum-of-a-stretch'],
}
