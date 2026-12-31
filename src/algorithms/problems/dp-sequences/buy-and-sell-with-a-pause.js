const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const gain = (price, [b, s]) => price[s] - price[b]
const sum = (price, trades) => trades.reduce((t, x) => t + gain(price, x), 0)
const sums = (price, trades) => `${trades.map(([b, s]) => (trades.length > 1 ? `(${price[s]} - ${price[b]})` : `${price[s]} - ${price[b]}`)).join(' + ')} = ${sum(price, trades)}`
// Purchase, sale and airing of each trade as colours, and the days in the cellar as spans
const shown = (price, trades) => ({
  cells: price,
  tone: { pair: trades.map((t) => t[0]), good: trades.map((t) => t[1]), bad: trades.map((t) => t[1] + 1).filter((d) => d < price.length) },
  span: { first: trades[0] ?? [1, 0], second: trades[1] ?? [1, 0] },
})

export default {
  rank: 339,
  title: 'Buy and sell with a pause after each sale',
  also: ['best time to buy and sell stock with cooldown', 'stock trading with a rest day'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Trade with one barrel at a time. After each sale the cellar has to be aired for a day before the next barrel may come in.',

  task: [
    'You trade in lamp oil and have a cellar with room for one barrel. `price[d]` is the price of a barrel on day `d`, the same for buying and selling. You may buy, keep the barrel for some days and sell it, as many times as you like.',
    'After a sale the cellar has to be aired for a whole day: on the day after it you must not buy. Return the largest gain you can make in all. If there is nothing to gain, buy nothing and return 0.',
  ],
  call: {
    name: 'largestGain',
    takes: { price: { type: 'int[]', label: 'Price on each day', min: 0, max: 1000, least: 1, upTo: 5000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { price: [1, 5, 8, 2, 7, 6] }, out: 9, why: 'Buy for 1 and sell for 5, one day early. Then the cellar is ready when the price is 2, and that barrel is sold for 7: 4 + 5 = 9.' },
    { in: { price: [3, 6, 4, 9] }, out: 6, why: 'Keep the barrel from 3 to 9. Selling at 6 and buying again at 4 would make 3 + 5 = 8, but the 4 comes on the day of airing.' },
    { in: { price: [9, 6, 4] }, out: 0, why: 'The price only falls, so it is best to buy nothing.' },
  ],
  limits: [
    { is: '1 to 5,000 days', so: 'Trying every day of purchase with every day of sale is 12.5 million pairs. All plans together are far too many.' },
    { is: 'Prices from 0 to 1,000', so: 'The gain is at most 1,000 for every three days, so 32 bits are enough.' },
  ],
  hints: [
    'Without the airing you would take every rise. In the first example: why can you not have both the rise from 1 to 8 and the one from 2 to 7?',
    'In the evening of a day the cellar can be in one of three states. Which ones? What may you do on the next day in each of them?',
    'For each state keep only the largest gain with which you can be in it. How do the three numbers of today follow from those of yesterday?',
  ],
  asks: {
    views: { price: { type: 'row', label: 'price of a barrel on each day' } },
    *steps({ price }) {
      const draw = (say, trades = [], more = {}) => { const s = shown(price, trades); return { say, price: { ...s, tone: { ...s.tone, ...more } } } }
      yield draw('Six days. The number is what a barrel of oil costs on this day.')
      yield draw('Buy on day 0 for 1, sell on day 2 for 8. That is a gain of 7. Day 3 is for airing.', [[0, 2]])
      yield draw('A pity, because day 3 is the one with the low price of 2. Buying there is not allowed now.', [[0, 2]], { good: [2] })
      yield draw('So sell on day 1 already, for 5. That is only 4, but day 2 is for airing and on day 3 the cellar is ready.', [[0, 1]])
      yield draw('Buy for 2 and sell for 7. Together that is 4 + 5 = 9.', [[0, 1], [3, 4]])
      yield draw('No other plan gains more. Return 9.', [[0, 1], [3, 4]])
    },
  },
  cases: [
    { name: 'One day', in: { price: [5] } },
    { name: 'Two days, one rise', in: { price: [2, 7] } },
    { name: 'The price never changes', in: { price: [4, 4, 4, 4] } },
    { name: 'Rising all the time', in: { price: [1, 2, 4, 7, 9] } },
    { name: 'The pause costs nothing', in: { price: [1, 6, 6, 2, 8] } },
    { name: 'The best is over before the end', in: { price: [2, 9, 5, 1, 0] } },
    { name: 'Up and down every day', in: { price: [1, 9, 1, 9, 1, 9] } },
    { name: 'One large trade beats two small ones', in: { price: [1, 4, 2, 9, 3] } },
    { name: 'Buying a day later is better', in: { price: [4, 9, 2, 3, 8] } },
  ],
  large: [500, 5000],
  random: (r, n = r.int(1, 7)) => ({ price: r.ints(n, 0, n > 7 ? 1000 : r.pick([5, 9])) }),
  worst: (n) => ({ price: range(0, n).map((d) => Math.floor((d * 1000) / n)) }),

  approaches: [
    {
      id: 'try-every-plan',
      name: 'Try every plan',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each further day makes about 1.75 times as many plans. With 40 days there are thousands of millions.',
      idea: [
        'Ask for the largest gain from day `d` on, with an empty and aired cellar. Either you do nothing on this day, and the same question comes for the next one. Or you buy.',
        'If you buy, try each later day with a higher price for the sale. The day after it is for airing, so the question comes again two days after the sale.',
      ],
      right: 'A plan is a row of trades. The first one begins on some day, and all days are tried for it, and it ends on some later day, and these are tried too. The rest of the plan begins two days later at the earliest and is again a plan. Sales without a gain can be left out, for doing nothing is never worse.',
      use: 'To understand the rule. The same day is asked about again and again, whatever was done before it.',
      views: { price: { type: 'row', label: 'price' } },
      *steps({ price }) {
        const n = price.length, asked = range(0, n + 2).map(() => 0)
        let best = -1, plans = 0
        const draw = (at, say, trades = []) => ({ at, say, vars: { plans, best: Math.max(0, best) }, price: shown(price, trades) })
        yield draw('wait', 'On each day: do nothing, or buy and sell on one of the later days. The day after a sale is for airing. Go through all plans, beginning with the late trades.')
        function* from(d, trades) {
          asked[Math.min(d, n)]++
          if (d >= n) {
            const all = sum(price, trades), more = all > best
            plans++
            best = Math.max(best, all)
            yield draw(trades.length ? ['trade', 'over'] : ['wait', 'over'], `${trades.length ? `${trades.map(([b, s]) => `Buy on day ${b}, sell on day ${s}`).join('. ')}: ${sums(price, trades)}.` : 'Buy nothing at all: 0.'} ${more ? 'That is the most so far.' : `The most stays ${best}.`}`, trades)
            return 0
          }
          let most = yield* from(d + 1, trades)
          for (let s = d + 1; s < n; s++) if (price[s] > price[d]) most = Math.max(most, price[s] - price[d] + (yield* from(s + 2, [...trades, [d, s]])))
          return most
        }
        const answer = yield* from(0, [])
        yield draw('start', `${plans === 1 ? 'There was only this plan' : `All ${plans} plans were tried`}. The largest gain is ${answer}.${n > 2 && asked[n - 1] > 1 ? ` What day ${n - 1} can still bring was worked out ${asked[n - 1] === 2 ? 'twice' : `${asked[n - 1]} times`}, always with the same result.` : ''}`)
        return answer
      },
      code: {
        python: `
def largest_gain(price):
    n = len(price)

    def gain_from(d):
        if d >= n:
            return 0                                 #@ over
        most = gain_from(d + 1)                      #@ wait
        for s in range(d + 1, n):                    #@ trade
            if price[s] > price[d]:                  #@ trade
                most = max(most, price[s] - price[d] + gain_from(s + 2))   #@ trade
        return most

    return gain_from(0)                              #@ start
`,
        js: `
function largestGain(price) {
  function gainFrom(d) {
    if (d >= price.length) return 0;                 //@ over
    let most = gainFrom(d + 1);                      //@ wait
    for (let s = d + 1; s < price.length; s++) {     //@ trade
      if (price[s] > price[d]) {                     //@ trade
        most = Math.max(most, price[s] - price[d] + gainFrom(s + 2));   //@ trade
      }
    }
    return most;
  }
  return gainFrom(0);                                //@ start
}
`,
        java: `
class Solution {
  static int largestGain(int[] price) {
    return gainFrom(price, 0);                       //@ start
  }

  static int gainFrom(int[] price, int d) {
    if (d >= price.length) return 0;                 //@ over
    int most = gainFrom(price, d + 1);               //@ wait
    for (int s = d + 1; s < price.length; s++) {     //@ trade
      if (price[s] > price[d]) {                     //@ trade
        most = Math.max(most, price[s] - price[d] + gainFrom(price, s + 2));   //@ trade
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

int gainFrom(const vector<int>& price, int d) {
  int n = price.size();
  if (d >= n) return 0;                              //@ over
  int most = gainFrom(price, d + 1);                 //@ wait
  for (int s = d + 1; s < n; s++) {                  //@ trade
    if (price[s] > price[d]) {                       //@ trade
      most = max(most, price[s] - price[d] + gainFrom(price, s + 2));   //@ trade
    }
  }
  return most;
}

int largestGain(const vector<int>& price) {
  return gainFrom(price, 0);                         //@ start
}
`,
      },
    },
    {
      id: 'one-gain-for-each-day',
      name: 'One gain for each day',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each day all earlier days are tried for the purchase, n · (n - 1) / 2 pairs. One number is kept for each day.',
      idea: [
        'The recursion asks about the same days over and over, so write the answers down. Here from the front: `most[d]` is the largest gain that can be made by the evening of day d, with the cellar empty.',
        'If nothing is sold on day d, it is the entry of the day before. If a barrel is sold, it was bought on some earlier day b. The gain before that purchase had to be complete two days earlier, because of the airing: that is `most[b - 2]`.',
      ],
      right: 'On the last day of a plan either a barrel is sold or not. If one is, its purchase was on one of the earlier days, and all of them are tried. Everything before it ended with a sale two or more days earlier, and the largest gain up to there is in the table. The gains before and after do not disturb each other, so the largest ones may be added.',
      use: 'When you want to see how the trades fit together, or when the pause has some other length: only the 2 changes.',
      views: { price: { type: 'row', label: 'price' }, most: { type: 'row', label: 'most: largest gain by this evening' } },
      *steps({ price }) {
        const n = price.length, most = [0], from = [-1]
        const draw = (at, say, vars, tone = {}, look = {}, trades) => ({ at, say, vars, price: trades ? shown(price, trades) : { cells: price, tone, span: { first: [1, 0], second: [1, 0] } }, most: { cells: most, tone: look } })
        yield draw('begin', 'How much can be gained by the evening of each day, with the cellar empty again? On day 0 nothing can have been sold: 0.', {}, { now: [0] }, { good: [0] })
        for (let d = 1; d < n; d++) {
          const get = (b) => price[d] - price[b] + (b > 1 ? most[b - 2] : 0)
          const b = range(0, d).reduce((x, k) => (get(k) > get(x) ? k : x)), sale = get(b), before = b > 1 ? most[b - 2] : 0, old = most[d - 1]
          most.push(Math.max(old, sale))
          from.push(sale > old ? b : -1)
          yield draw(['wait', 'sell', 'write'], `Day ${d}. A sale for ${price[d]} pays best with the barrel of day ${b}: ${price[d]} - ${price[b]} = ${price[d] - price[b]}${b > 1 ? `, and ${before} from before day ${b - 1} makes ${sale}` : ''}. Without a sale it stays ${old}. So ${most[d]}.`, { d, b, 'most[d]': most[d] }, { now: [d], pair: [b] }, { pair: [d - 1, ...(b > 1 ? [b - 2] : [])].filter((k, i, all) => all.indexOf(k) === i), good: [d] })
        }
        const trades = []
        for (let d = n - 1; d > 0;) if (from[d] < 0) d--; else { trades.unshift([from[d], d]); d = from[d] - 2 }
        yield draw('end', `The last entry is the answer: ${most[n - 1]}.${trades.length ? ` Walking back through the table gives the plan: ${sums(price, trades)}.` : ' It is best to buy nothing.'}`, { answer: most[n - 1] }, {}, { good: [n - 1] }, trades)
        return most[n - 1]
      },
      code: {
        python: `
def largest_gain(price):
    most = [0]                                       #@ begin
    for d in range(1, len(price)):
        gain = most[d - 1]                           #@ wait
        for b in range(d):                           #@ sell
            before = most[b - 2] if b > 1 else 0     #@ sell
            if price[d] - price[b] + before > gain:  #@ sell
                gain = price[d] - price[b] + before  #@ sell
        most.append(gain)                            #@ write
    return most[-1]                                  #@ end
`,
        js: `
function largestGain(price) {
  const most = [0];                                  //@ begin
  for (let d = 1; d < price.length; d++) {
    let gain = most[d - 1];                          //@ wait
    for (let b = 0; b < d; b++) {                    //@ sell
      const before = b > 1 ? most[b - 2] : 0;        //@ sell
      gain = Math.max(gain, price[d] - price[b] + before);   //@ sell
    }
    most.push(gain);                                 //@ write
  }
  return most[price.length - 1];                     //@ end
}
`,
        java: `
class Solution {
  static int largestGain(int[] price) {
    int[] most = new int[price.length];              //@ begin
    for (int d = 1; d < price.length; d++) {
      int gain = most[d - 1];                        //@ wait
      for (int b = 0; b < d; b++) {                  //@ sell
        int before = b > 1 ? most[b - 2] : 0;        //@ sell
        gain = Math.max(gain, price[d] - price[b] + before);   //@ sell
      }
      most[d] = gain;                                //@ write
    }
    return most[price.length - 1];                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestGain(const vector<int>& price) {
  int n = price.size();
  vector<int> most(n, 0);                            //@ begin
  for (int d = 1; d < n; d++) {
    int gain = most[d - 1];                          //@ wait
    for (int b = 0; b < d; b++) {                    //@ sell
      int before = b > 1 ? most[b - 2] : 0;          //@ sell
      gain = max(gain, price[d] - price[b] + before);   //@ sell
    }
    most[d] = gain;                                  //@ write
  }
  return most[n - 1];                                //@ end
}
`,
      },
    },
    {
      id: 'three-states-of-the-cellar',
      name: 'Three states of the cellar',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three small sums for each day. Only the three numbers of the last evening are kept.',
      idea: [
        'In the evening the cellar is in one of three states. `full`: a barrel lies in it. `sold`: it was sold today, so tomorrow is for airing. `ready`: it is empty and aired. Keep for each state the largest amount of money you can have in it, beginning with 0. While a barrel lies there, it can be below 0.',
        'full today: the barrel was there yesterday, or the cellar was ready and you pay the price. sold today: it was full yesterday and you get the price. ready today: it was ready yesterday, or it was sold yesterday and aired today.',
      ],
      right: 'What is allowed tomorrow depends only on the state, not on how you got into it. So of all plans that end in the same state, the one with the most money is never worse than the others, whatever comes. The arrows between the states are all the moves there are, and none of them allows a purchase right after a sale.',
      use: 'The usual answer, also for hundreds of thousands of days. The same idea works for many rules: draw the states and the allowed moves first, the code follows from them.',
      views: { price: { type: 'row', label: 'price' }, states: { type: 'grid', label: 'most money in each state, evening by evening' } },
      *steps({ price }) {
        const n = price.length, names = ['full', 'sold', 'ready'], rows = names.map(() => price.map(() => '')), came = []
        let full = -price[0], sold = 0, ready = 0
        const draw = (at, say, tone = {}, look = {}, arrows = [], trades) => ({ at, say, vars: { full, sold, ready }, price: trades ? shown(price, trades) : { cells: price, tone, span: { first: [1, 0], second: [1, 0] } }, states: { rows, left: names, top: range(0, n), tone: look, arrows } })
        rows[0][0] = full
        rows[1][0] = '-'
        rows[2][0] = 0
        yield draw('begin', `Evening of day 0. Buy a barrel, and ${full < 0 ? `you are at ${full}` : 'it costs nothing'}. Or leave the cellar ready with 0. Nothing can be sold yet.`, { now: [0] }, { good: [[0, 0], [2, 0]] })
        for (let d = 1; d < n; d++) {
          const [f, s, r] = [full, sold, ready], bought = r - price[d] > f, aired = d > 1 && s > r
          full = Math.max(f, r - price[d])
          sold = f + price[d]
          ready = Math.max(r, s)
          ;[full, sold, ready].forEach((x, k) => { rows[k][d] = x })
          came.push([bought ? 2 : 0, 0, aired ? 1 : 2])
          yield draw(['full', 'sold', 'ready'], `Day ${d}, price ${price[d]}. full: ${bought ? `buy now, ${r} - ${price[d]} = ${full}` : `keep the barrel, ${full}. Buying now would make ${r - price[d]}`}. sold: ${f} + ${price[d]} = ${sold}. ready: ${aired ? `aired after the last sale, ${s}` : `nothing done, ${r}`}.`, { now: [d] }, { good: [[0, d], [1, d], [2, d]], pair: [[0, d - 1], [2, d - 1], ...(d > 1 ? [[1, d - 1]] : [])] }, came.at(-1).map((k, to) => [[k, d - 1], [to, d]]))
        }
        const answer = Math.max(sold, ready), path = [], trades = []
        for (let d = n - 1, k = sold > ready ? 1 : 2; d >= 0; d--) {
          path.unshift([k, d])
          if (k === 1) trades.unshift([0, d])
          const prev = d ? came[d - 1][k] : 2
          if (k === 0 && prev === 2) trades[0][0] = d
          k = prev
        }
        yield draw('end', `At the end no barrel should be left over, so take the larger one of sold and ready: ${answer}. ${trades.length ? `The way back through the states shows the plan: ${sums(price, trades)}` : 'It is best to buy nothing'}.`, {}, { good: path }, path.slice(1).map((to, i) => [path[i], to]), trades)
        return answer
      },
      code: {
        python: `
def largest_gain(price):
    full, sold, ready = -price[0], 0, 0              #@ begin
    for d in range(1, len(price)):
        full, sold, ready = (
            max(full, ready - price[d]),             #@ full
            full + price[d],                         #@ sold
            max(ready, sold),                        #@ ready
        )
    return max(sold, ready)                          #@ end
`,
        js: `
function largestGain(price) {
  let full = -price[0], sold = 0, ready = 0;         //@ begin
  for (let d = 1; d < price.length; d++) {
    const before = full, justSold = sold;
    full = Math.max(full, ready - price[d]);         //@ full
    sold = before + price[d];                        //@ sold
    ready = Math.max(ready, justSold);               //@ ready
  }
  return Math.max(sold, ready);                      //@ end
}
`,
        java: `
class Solution {
  static int largestGain(int[] price) {
    int full = -price[0], sold = 0, ready = 0;       //@ begin
    for (int d = 1; d < price.length; d++) {
      int before = full, justSold = sold;
      full = Math.max(full, ready - price[d]);       //@ full
      sold = before + price[d];                      //@ sold
      ready = Math.max(ready, justSold);             //@ ready
    }
    return Math.max(sold, ready);                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestGain(const vector<int>& price) {
  int full = -price[0], sold = 0, ready = 0;         //@ begin
  for (size_t d = 1; d < price.size(); d++) {
    int before = full, justSold = sold;
    full = max(full, ready - price[d]);              //@ full
    sold = before + price[d];                        //@ sold
    ready = max(ready, justSold);                    //@ ready
  }
  return max(sold, ready);                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up every rise and forgets the airing',
      js: `
function largestGain(price) {
  let gain = 0;
  for (let d = 1; d < price.length; d++) gain += Math.max(0, price[d] - price[d - 1]);
  return gain;
}
`,
    },
    {
      name: 'Makes only the single best trade',
      js: `
function largestGain(price) {
  let low = price[0], gain = 0;
  for (const p of price) { gain = Math.max(gain, p - low); low = Math.min(low, p); }
  return gain;
}
`,
    },
    {
      name: 'Always sells at the top of a rise',
      js: `
function largestGain(price) {
  const n = price.length;
  let gain = 0, d = 0;
  while (d < n) {
    while (d + 1 < n && price[d + 1] <= price[d]) d++;
    const low = d;
    while (d + 1 < n && price[d + 1] > price[d]) d++;
    gain += price[d] - price[low];
    d += 2;
  }
  return gain;
}
`,
    },
    {
      name: 'Takes for granted that the last day is a sale',
      js: `
function largestGain(price) {
  let full = -price[0], sold = 0, ready = 0;
  for (let d = 1; d < price.length; d++) {
    [full, sold, ready] = [Math.max(full, ready - price[d]), full + price[d], Math.max(ready, sold)];
  }
  return Math.max(0, sold);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every rise', text: 'Without the airing the sum of all rises is right. With it, two rises that lie only one day apart get in each other’s way. Either one of them is cut, or you keep the barrel over the dip, as here from 1 to 7.', wrong: 'Adds up every rise and forgets the airing', shows: { price: [1, 5, 2, 7] } },
    { title: 'Always waiting for the top', text: 'It can be worth giving away a little at the end of one rise in order to be ready for the next one. No rule for a single trade can see that.', wrong: 'Always sells at the top of a rise', shows: { price: [1, 5, 8, 2, 7] } },
    { title: 'Stopping after one trade', text: 'The largest difference is only the best single trade. Two smaller ones can bring more together.', wrong: 'Makes only the single best trade', shows: { price: [1, 6, 6, 2, 8] } },
    { title: 'Reading only one of the last numbers', text: 'The last sale may lie days back, then the largest gain stands under ready and not under sold. Compare both. Only full can be left out, for an unsold barrel has cost money.', wrong: 'Takes for granted that the last day is a sale', shows: { price: [2, 9, 5] } },
    { title: 'Using a new number too early', text: 'All three numbers of today come from those of yesterday. If you write sold first and then use this new number for ready, the cellar counts as aired on the day of the sale, and the pause is gone. Keep the old values until all three are done.' },
  ],
  questions: [
    { q: 'How do I find the states of such a problem?', a: 'Ask what you have to know in the evening to decide what is allowed tomorrow. Here: is a barrel there, and if not, was it sold today? Everything else, such as the day of the purchase, is already in the amount of money.' },
    { q: 'Why is the money below 0 while the barrel lies in the cellar?', a: 'Because the price has been paid and nothing has come in yet. It would also work to count only at the sale, but then the price of the purchase would have to be remembered as well.' },
    { q: 'What if the pause has k days?', a: 'In the table with one gain for each day read k + 1 entries before the purchase instead of 2. With states you need one for each day of the pause, or a short list of the last values of ready.' },
    { q: 'What changes if each sale also costs a fee?', a: 'Take the fee off when you sell. Then a trade that gains less than the fee is no longer made, without any special case.' },
  ],
  related: ['best-day-to-buy-and-sell', 'largest-sum-without-neighbours'],
}
