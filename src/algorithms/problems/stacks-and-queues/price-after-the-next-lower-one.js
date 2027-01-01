const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 10003,
  title: 'Price after the next lower one',
  also: ['final prices with a discount', 'next smaller or equal element', 'first lower price to the right'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['stack', 'monotonic stack'],
  topics: ['stacks', 'arrays'],
  about: 'Each thing at a market stall gets cheaper by the next price in the row that is not higher than its own.',

  task: [
    'At a flea market a dealer has put his things in a row, each with a price tag. His offer: whoever buys a thing looks along the row to the right, to the first thing that costs the same or less. Its price is taken off.',
    'You get the `prices` in the order of the row. Return a list with what each thing costs under this offer. When nothing further right costs the same or less, the full price has to be paid. The tags themselves never change.',
  ],
  call: {
    name: 'pricesToPay',
    takes: { prices: { type: 'int[]', label: 'Prices in the row', min: 1, max: 1000000000, least: 1, upTo: 2000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { prices: [8, 5, 6, 6, 3, 9] }, out: [3, 2, 0, 3, 3, 9], why: 'The 8 loses 5 and the 5 loses 3. The first 6 meets another 6, so it is free. The second 6 loses 3. Behind the 3 and behind the 9 nothing is low enough.' },
    { in: { prices: [4, 7, 9] }, out: [4, 7, 9], why: 'The prices only rise, so nobody gets a discount.' },
    { in: { prices: [5, 5, 5] }, out: [0, 0, 5], why: 'An equal price counts as well. Only the last one has nothing behind it.' },
  ],
  limits: [
    { is: '1 to 2,000 prices', so: 'Looking along the whole row for each thing is at most 2 million looks. That is fast enough here. A stack needs about 4,000 moves.' },
    { is: 'Each price between 1 and 1,000,000,000', so: 'The result is never below 0, because only a price that is not higher is taken off.' },
  ],
  hints: [
    'Take one thing and walk to the right with your finger. At which price do you stop, and what if you never do?',
    'That already solves it. Now think of a quicker way: a low price can be the discount for several things on its left at once. For which ones?',
    'Keep the prices that have not found their discount yet. A new price settles all of them that are not lower. In which order do these lie, when you always add at the same end?',
  ],
  asks: {
    views: { prices: { type: 'row', bars: true, label: 'prices' }, pay: { type: 'row', label: 'what you pay', index: false } },
    *steps({ prices }) {
      const all = [3, 2, 0, 3, 3, 9], draw = (say, tone = {}, upTo = 0, good = []) => ({ say, prices: { cells: prices, tone }, pay: { cells: prices.map((_, i) => (i < upTo ? all[i] : null)), tone: { good } } })
      yield draw('Six things with their prices. Each one looks to the right.')
      yield draw('The 8 stops at once, because 5 is not higher. It costs 8 − 5 = 3.', { now: [0], good: [1] }, 1, [0])
      yield draw('The 5 passes both 6, they are higher. The 3 is the first that counts: 5 − 3 = 2.', { now: [1], bad: [2, 3], good: [4] }, 2, [1])
      yield draw('The first 6 stops at the other 6, for the same price counts too. The 3 is lower, but it comes later.', { now: [2], good: [3], gone: [4] }, 3, [2])
      yield draw('Behind the 9 nothing follows, so it costs the full 9.', { now: [5] }, 6, [5])
      yield draw('The answer has one entry for each thing.', {}, 6, range(0, 6))
    },
  },
  hidden: [
    { name: 'One price', in: { prices: [7] }, breaks: 'Code that always looks at a neighbour. There is none, so the full 7 has to be paid.' },
    { name: 'Two equal prices', in: { prices: [4, 4] }, breaks: 'Waiting for a price that is really lower. The offer says “the same or less”, so the first one is free.', catches: ['Waits for a price that is really lower'] },
    { name: 'Only rising', in: { prices: [1, 2, 4, 6, 8] }, breaks: 'Putting 0 or −1 where no discount is found. Everybody pays the full price here.' },
    { name: 'Only falling', in: { prices: [9, 7, 4, 2] }, breaks: 'Taking off a price that is reduced already. For the 9 the 7 on the tag counts, and not the 3 that is paid for it.', catches: ['Takes off prices that are reduced already', 'Takes the lowest price behind'] },
    { name: 'The next lower one is far away', in: { prices: [6, 8, 9, 7, 5] }, breaks: 'Comparing each price only with its neighbour. The 6 has to pass three higher ones.', catches: ['Only looks at the direct neighbour'] },
    { name: 'One low price for all', in: { prices: [3, 5, 8, 9, 2] }, breaks: 'Settling only one waiting price when a low one comes. The 2 is the discount for all four.', catches: ['Only looks at the direct neighbour'] },
    { name: 'A lower one behind the first', in: { prices: [9, 6, 1] }, breaks: 'Looking for the lowest price instead of the first one that fits. The 9 loses the 6 beside it, not the 1 at the end.', catches: ['Takes the lowest price behind'] },
    { name: 'The same price further on', in: { prices: [6, 7, 6, 1] }, breaks: 'Passing an equal price because it is not lower. The first 6 meets the other 6 long before the 1.', catches: ['Waits for a price that is really lower'] },
    { name: 'Smallest and largest price', in: { prices: [1000000000, 1, 1000000000, 1000000000] }, breaks: 'A start value for “nothing found” that is a real price, such as a billion or 1.' },
    { name: 'Largest size, rising all the way', size: 2000, make: 'worst', breaks: 'Copying the rest of the row for each look. There are 2 million looks here, and such extra work for each one makes billions of steps.' },
    { name: 'Largest size, falling all the way', size: 2000, make: (r, n) => ({ prices: range(0, n).map((i) => 500000 * (n - i)) }), want: ({ prices }) => prices.map(() => 500000), breaks: 'Taking off the lowest price, or one that is reduced already. Each step down is 500,000, so everybody pays just that.', catches: ['Takes the lowest price behind', 'Takes off prices that are reduced already'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Anything that is right only for neighbours. Some prices have to look past hundreds of others.', catches: ['Only looks at the direct neighbour', 'Takes the lowest price behind'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ prices: r.ints(n, 1, n > 8 ? 1000000000 : r.pick([3, 9])) }),
  worst: (n) => ({ prices: range(0, n).map((i) => i + 1) }),

  approaches: [
    {
      id: 'look-to-the-right',
      name: 'Let each price look to the right',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each price may have to look at all others behind it. For 2,000 rising prices that makes 2000 · 1999 / 2, about 2 million looks. The answer is not counted as space.',
      idea: [
        'Do what the buyer does. For each thing walk to the right until a price is not higher than its own, and take this price off.',
        'If the row ends first, nothing is taken off.',
      ],
      right: 'The walk passes only prices that are higher, so none of them could be the discount. It stops at the first one that is not, and that is the one the offer names.',
      use: 'For rows of a few thousand prices, as here.',
      views: { prices: { type: 'row', bars: true, label: 'prices' }, pay: { type: 'row', label: 'pay', index: false } },
      *steps({ prices }) {
        const n = prices.length, pay = [...prices], done = () => pay.map((x, k) => (k <= last ? x : null))
        let last = -1
        yield { at: 'begin', say: 'At first everybody would pay the full price. Now look for the discounts.', vars: {}, prices: { cells: prices }, pay: { cells: done() } }
        for (let i = 0; i < n; i++) {
          let j = i + 1
          while (j < n && prices[j] > prices[i]) j++
          const passed = range(i + 1, j), found = j < n
          last = i
          if (found) pay[i] -= prices[j]
          yield { at: ['look', ...(passed.length ? ['pass'] : []), ...(found ? ['found'] : [])], say: found ? `The ${prices[i]}${passed.length ? ` passes ${passed.length === 1 ? `the higher ${prices[i + 1]}` : `${passed.length} higher prices`} and` : ''} stops at the ${prices[j]}. It costs ${prices[i]} − ${prices[j]} = ${pay[i]}.` : passed.length ? `Behind the ${prices[i]} all prices are higher, so the full price stays.` : `Nothing stands behind the ${prices[i]}, so the full price stays.`, vars: { i, j }, prices: { cells: prices, at: { i, j }, tone: { now: [i], gone: passed, good: found ? [j] : [] } }, pay: { cells: done(), tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'Each price has looked on its own, and many have passed the same ones.', vars: {}, prices: { cells: prices }, pay: { cells: pay } }
        return pay
      },
      code: {
        python: `
def prices_to_pay(prices):
    n, pay = len(prices), list(prices)             #@ begin
    for i in range(n):
        j = i + 1                                  #@ look
        while j < n and prices[j] > prices[i]:     #@ look
            j += 1                                 #@ pass
        if j < n:
            pay[i] -= prices[j]                    #@ found
    return pay                                     #@ end
`,
        js: `
function pricesToPay(prices) {
  const n = prices.length, pay = [...prices];      //@ begin
  for (let i = 0; i < n; i++) {
    let j = i + 1;                                 //@ look
    while (j < n && prices[j] > prices[i]) j++;    //@ look pass
    if (j < n) pay[i] -= prices[j];                //@ found
  }
  return pay;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] pricesToPay(int[] prices) {
    int n = prices.length;
    int[] pay = prices.clone();                    //@ begin
    for (int i = 0; i < n; i++) {
      int j = i + 1;                               //@ look
      while (j < n && prices[j] > prices[i]) j++;  //@ look pass
      if (j < n) pay[i] -= prices[j];              //@ found
    }
    return pay;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> pricesToPay(const vector<int>& prices) {
  int n = prices.size();
  vector<int> pay = prices;                        //@ begin
  for (int i = 0; i < n; i++) {
    int j = i + 1;                                 //@ look
    while (j < n && prices[j] > prices[i]) j++;    //@ look pass
    if (j < n) pay[i] -= prices[j];                //@ found
  }
  return pay;                                      //@ end
}
`,
      },
    },
    {
      id: 'stack-of-unsettled',
      name: 'Let the unsettled prices wait on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each price goes on the stack once and leaves it at most once. For 2,000 prices that is at most 4,000 moves instead of 2 million looks.',
      idea: [
        'Turn the question round. Do not ask for each price where its discount is. Ask at each new price: whose discount am I?',
        'The prices without a discount so far wait on a stack. Every one of them that is not lower than the new price has found what it was looking for. Take these off and lower them by the new price. Then the new price waits itself.',
        'Whoever still waits at the end pays in full.',
      ],
      right: 'When a price is put on the stack, everything that was the same or higher has just been taken off. So the prices on the stack rise from bottom to top, and the highest lies on top. If the top is lower than the new price, all others are lower too, and looking at the top is enough. A price leaves at the first one that is not higher, because it was held against every price since it came, by itself or through a higher one above it.',
      use: 'For long rows, or when prices come in one after the other. The same pattern finds the next larger number, the next warmer day and much more.',
      views: { prices: { type: 'row', bars: true, label: 'prices, blue ones still wait' }, waiting: { type: 'stack', label: 'prices that wait for a discount' }, pay: { type: 'row', label: 'pay', index: false } },
      *steps({ prices }) {
        const n = prices.length, pay = [...prices], waiting = [], settled = new Set()
        const view = (i, tone, top, good) => ({ prices: { cells: prices, at: i < n ? { i } : {}, tone: { pair: [...waiting], ...tone } }, waiting: { cells: waiting.map((k) => prices[k]), tone: top && waiting.length ? { [top]: [waiting.length - 1] } : {} }, pay: { cells: pay.map((x, k) => (settled.has(k) ? x : null)), tone: good ? { good } : {} } })
        yield { at: 'begin', say: 'Nobody waits yet. Each price will wait until one comes that is not higher.', vars: {}, ...view(n) }
        for (let i = 0; i < n; i++) {
          while (waiting.length && prices[waiting.at(-1)] >= prices[i]) {
            const k = waiting.pop()
            pay[k] -= prices[i]
            settled.add(k)
            yield { at: 'settle', say: `The ${prices[k]} on top was waiting for this: ${prices[i]} is ${prices[i] === prices[k] ? 'the same' : 'lower'}. It costs ${prices[k]} − ${prices[i]} = ${pay[k]} and leaves.`, vars: { i }, ...view(i, { now: [i], good: [k] }, undefined, [k]) }
          }
          const under = waiting.length ? prices[waiting.at(-1)] : null
          waiting.push(i)
          yield { at: 'wait', say: !i ? `The ${prices[i]} is the first. It goes on the stack and waits.` : under === null ? `Nobody is left on the stack. The ${prices[i]} waits for its own discount.` : `The ${under} on the stack is lower, so ${prices[i]} is no discount for it, nor for anybody below. The ${prices[i]} waits on top.`, vars: { i }, ...view(i, { now: [i] }, 'now') }
        }
        const rest = waiting.map((k) => prices[k])
        waiting.forEach((k) => settled.add(k))
        yield { at: 'end', say: `The row is over. ${rest.length === 1 ? `The ${rest[0]} still waits and is` : `${rest.slice(0, 8).join(', ')} still wait and are`} paid in full.`, vars: {}, ...view(n, {}, undefined, [...waiting]) }
        return pay
      },
      code: {
        python: `
def prices_to_pay(prices):
    pay, waiting = list(prices), []                        #@ begin
    for i, price in enumerate(prices):
        while waiting and prices[waiting[-1]] >= price:    #@ settle
            pay[waiting.pop()] -= price                    #@ settle
        waiting.append(i)                                  #@ wait
    return pay                                             #@ end
`,
        js: `
function pricesToPay(prices) {
  const pay = [...prices], waiting = [];                   //@ begin
  for (let i = 0; i < prices.length; i++) {
    while (waiting.length && prices[waiting.at(-1)] >= prices[i]) {   //@ settle
      pay[waiting.pop()] -= prices[i];                     //@ settle
    }
    waiting.push(i);                                       //@ wait
  }
  return pay;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pricesToPay(int[] prices) {
    int[] pay = prices.clone();                            //@ begin
    Deque<Integer> waiting = new ArrayDeque<>();           //@ begin
    for (int i = 0; i < prices.length; i++) {
      while (!waiting.isEmpty() && prices[waiting.peek()] >= prices[i]) {   //@ settle
        pay[waiting.pop()] -= prices[i];                   //@ settle
      }
      waiting.push(i);                                     //@ wait
    }
    return pay;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> pricesToPay(const vector<int>& prices) {
  vector<int> pay = prices, waiting;                       //@ begin
  for (int i = 0; i < (int)prices.size(); i++) {
    while (!waiting.empty() && prices[waiting.back()] >= prices[i]) {   //@ settle
      pay[waiting.back()] -= prices[i];                    //@ settle
      waiting.pop_back();                                  //@ settle
    }
    waiting.push_back(i);                                  //@ wait
  }
  return pay;                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only looks at the direct neighbour',
      js: `
function pricesToPay(prices) {
  return prices.map((x, i) => (prices[i + 1] <= x ? x - prices[i + 1] : x));
}
`,
    },
    {
      name: 'Waits for a price that is really lower',
      js: `
function pricesToPay(prices) {
  const pay = [...prices], waiting = [];
  prices.forEach((x, i) => {
    while (waiting.length && prices[waiting.at(-1)] > x) pay[waiting.pop()] -= x;
    waiting.push(i);
  });
  return pay;
}
`,
    },
    {
      name: 'Takes the lowest price behind',
      js: `
function pricesToPay(prices) {
  const pay = [...prices];
  let lowest = Infinity;
  for (let i = prices.length - 1; i >= 0; i--) {
    if (lowest <= prices[i]) pay[i] -= lowest;
    lowest = Math.min(lowest, prices[i]);
  }
  return pay;
}
`,
    },
    {
      name: 'Takes off prices that are reduced already',
      js: `
function pricesToPay(prices) {
  const pay = [...prices];
  for (let i = pay.length - 2; i >= 0; i--) {
    let j = i + 1;
    while (j < pay.length && pay[j] > pay[i]) j++;
    if (j < pay.length) pay[i] -= pay[j];
  }
  return pay;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours only', text: 'The discount is the first price that is low enough, and higher ones may stand in between. They have to be passed, not taken as the end of the search.', wrong: 'Only looks at the direct neighbour', shows: { prices: [4, 7, 3] } },
    { title: 'Writing > where >= belongs', text: 'The offer also holds for the same price. With `>` an equal price lets the other one wait on, and that one gets a later and smaller discount, or none.', wrong: 'Waits for a price that is really lower', shows: { prices: [6, 6, 2] } },
    { title: 'Looking for the lowest price', text: 'Going from the right and remembering only the lowest price so far is quick, but it forgets where the prices stand. The nearest one that fits counts, not the lowest.', wrong: 'Takes the lowest price behind', shows: { prices: [7, 5, 1] } },
    { title: 'Writing into the list you still read', text: 'Who works from the right and lowers the prices in place later compares with numbers that are on no tag. Keep the old list and write into a second one.', wrong: 'Takes off prices that are reduced already', shows: { prices: [8, 6, 5] } },
  ],
  questions: [
    { q: 'Why does the stack hold places and not prices?', a: 'Because the result has to be written at the right spot, and two things can have the same price. From the place you get the price at once, but not the other way round.' },
    { q: 'Do equal prices ever lie on the stack together?', a: 'No. An equal price settles the one that waits and takes its place. So the prices on the stack always rise from bottom to top.' },
    { q: 'Is the loop inside a loop really O(n)?', a: 'Yes. Count how often a price is taken off: at most once each, since it was put on only once. All rounds of the inner loop together are never more than the number of prices.' },
    { q: 'How do I change it to find the next higher price?', a: 'Turn the comparison round and settle all waiting prices that are lower than the new one. Then the prices on the stack fall from bottom to top.' },
  ],
  related: ['next-larger-value-to-the-right', 'numbers-larger-than-all-to-the-right', 'next-larger-value-in-a-ring', 'largest-rectangle-under-a-skyline'],
}
