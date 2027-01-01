const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const things = (n) => `${n} ${n === 1 ? 'thing' : 'things'}`
const plus = (list) => (list.length ? `${list.join(' + ')}${list.length > 1 ? ` = ${list.reduce((a, b) => a + b, 0)}` : ''}` : 'nothing')

export default {
  rank: 150,
  title: 'Most things for the money',
  also: ['maximum number of items within a budget', 'maximum toys'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['greedy', 'sorting', 'recursion'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'You have a certain amount of money and a shelf full of prices. Take home as many things as you can.',

  task: [
    'At a flea market every thing is there once. `prices` names what each of them costs, and `money` is all you have with you.',
    'Return the largest number of things you can buy together. It does not matter which ones they are or whether money is left over. If you cannot pay for any of them, the answer is 0.',
  ],
  call: {
    name: 'mostThings',
    takes: {
      prices: { type: 'int[]', label: 'Prices', min: 1, max: 1000000, least: 0, upTo: 20000, most: 7 },
      money: { type: 'int', label: 'Your money', min: 0, max: 1000000000, most: 999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { prices: [22, 5, 14, 8, 6], money: 30 }, out: 3, why: '5, 6 and 8 cost 19 together. A fourth thing would bring it to 33.' },
    { in: { prices: [9, 4], money: 13 }, out: 2, why: 'Both together cost exactly 13. You may spend everything.' },
    { in: { prices: [7, 8], money: 6 }, out: 0, why: 'Each of the two costs more than you have.' },
  ],
  limits: [
    { is: '0 to 20,000 things', so: 'Trying out all selections ends at about 25 things. Searching the cheapest again and again takes 400 million looks at most, sorting about 300,000.' },
    { is: 'Prices from 1 to 1,000,000, money up to 1,000,000,000', so: 'All prices together can be 20 billion, too much for 32 bits. Subtract from the money instead of adding up.', met: ({ prices, money }) => (prices.includes(1000000) && prices.includes(1)) || money === 1000000000 },
  ],
  hints: [
    'You may buy a single thing. Which one leaves you with the most money for later?',
    'Is there ever a reason to take a dearer thing while a cheaper one is still on the shelf? Only the number counts.',
    'So you always want the cheapest that is left. What has to happen to the list so that you do not have to search for it each time?',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'prices' } },
    *steps({ prices }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, prices: { cells: prices, tone } })
      yield draw('Five things with their prices. You have 30.', {}, { money: 30 })
      yield draw('14 and 8 cost 22. That works, and it makes two things.', { good: [2, 3] }, { money: 30, spent: 22, things: 2 })
      yield draw('22 and 8 use up the 30 to the last coin. That is still only two things, so it is no better.', { pair: [0, 3] }, { money: 30, spent: 30, things: 2 })
      yield draw('5, 6, 8 and 14 would be four things, but they cost 33.', { bad: [1, 2, 3, 4] }, { money: 30, spent: 33, things: 4 })
      yield draw('Three are possible, for example 14, 5 and 8. More than three never fit, so the answer is 3.', { good: [1, 2, 3] }, { money: 30, spent: 27, things: 3 })
    },
  },
  cases: [
    { name: 'An empty shelf', in: { prices: [], money: 50 } },
    { name: 'No money', in: { prices: [3, 1], money: 0 } },
    { name: 'Enough for everything', in: { prices: [1000000, 1, 500], money: 1000000000 } },
    { name: 'All cost the same', in: { prices: [4, 4, 4, 4], money: 11 } },
    { name: 'The cheap ones stand at the end', in: { prices: [20, 9, 3, 2, 1], money: 20 } },
    { name: 'One, two and three digits', in: { prices: [100, 9, 20, 10], money: 39 } },
    { name: 'One coin is missing', in: { prices: [6, 5, 7], money: 17 } },
    { name: 'Exactly the last coin', in: { prices: [6, 5, 7], money: 18 } },
  ],
  large: [20000],
  random: (r, n = r.int(0, 7)) => (n > 7 ? { prices: r.ints(n, 1, 1000000), money: 1000000000 } : { prices: r.ints(n, 1, 15), money: r.int(0, 45) }),
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + ((i * 7919) % n)), money: Math.min(1000000000, (n * (n + 1)) / 2) }),

  approaches: [
    {
      id: 'try-every-selection',
      name: 'Try every selection',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each thing doubles the number of selections, because it can be bought or left. The space is for the nested calls.',
      idea: [
        'Go through the things one by one. For each there are two ways to go on: leave it, or buy it if the money is enough.',
        'Follow both ways to the end of the list and keep the larger number of things. In the end every selection that you can pay for has been looked at.',
      ],
      right: 'Every selection belongs to exactly one row of decisions, buy or leave. The search follows all rows except those that cost more than you have, and among the rest it takes the largest number.',
      use: 'To check a quicker solution on small inputs. It would also work if the things had different uses for you.',
      views: { prices: { type: 'row', label: 'prices' }, best: { type: 'row', label: 'best selection so far', index: false } },
      *steps({ prices, money }) {
        let best = -1, record = []
        const picked = [], seen = { n: 0 }
        const costs = (list) => list.reduce((s, i) => s + prices[i], 0)
        const all = []
        const walk = (i, left) => {
          if (i === prices.length) { all.push([...picked]); return }
          walk(i + 1, left)
          if (prices[i] <= left) { picked.push(i); walk(i + 1, left - prices[i]); picked.pop() }
        }
        walk(0, money)
        // Only the selections that beat the ones before get a step of their own
        for (const list of all) {
          seen.n++
          if (list.length <= best) continue
          best = list.length
          record = list
          yield { at: list.length ? ['walk', 'buy'] : 'walk', say: list.length ? `Selection ${seen.n} buys ${plus(list.map((i) => prices[i]))}. With ${things(best)} it is the best so far.` : 'The first way leaves everything on the shelf: 0 things. That costs nothing and always works.', vars: { selection: seen.n, spent: costs(list), things: best }, prices: { cells: prices, tone: { good: list, gone: range(0, prices.length).filter((i) => !list.includes(i)) } }, best: { cells: record.map((i) => prices[i]), tone: { good: range(0, record.length) } } }
        }
        yield { at: 'end', say: `${all.length} ${all.length === 1 ? 'selection' : 'selections'} can be paid. None of them has more than ${things(best)}.`, vars: { selection: seen.n, spent: costs(record), things: best }, prices: { cells: prices, tone: { good: record } }, best: { cells: record.map((i) => prices[i]) } }
        return best
      },
      code: {
        python: `
import sys

def most_things(prices, money):
    sys.setrecursionlimit(30000)

    def best(i, left):
        if i == len(prices):
            return 0
        most = best(i + 1, left)                  #@ walk
        if prices[i] <= left:                     #@ walk
            most = max(most, 1 + best(i + 1, left - prices[i]))     #@ buy
        return most

    return best(0, money)                         #@ end
`,
        js: `
function mostThings(prices, money) {
  function best(i, left) {
    if (i === prices.length) return 0;
    let most = best(i + 1, left);                 //@ walk
    if (prices[i] <= left) {                      //@ walk
      most = Math.max(most, 1 + best(i + 1, left - prices[i]));     //@ buy
    }
    return most;
  }
  return best(0, money);                          //@ end
}
`,
        java: `
class Solution {
  static int mostThings(int[] prices, int money) {
    return best(prices, 0, money);                //@ end
  }

  static int best(int[] prices, int i, int left) {
    if (i == prices.length) return 0;
    int most = best(prices, i + 1, left);         //@ walk
    if (prices[i] <= left) {                      //@ walk
      most = Math.max(most, 1 + best(prices, i + 1, left - prices[i]));   //@ buy
    }
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int best(const vector<int>& prices, size_t i, int left) {
  if (i == prices.size()) return 0;
  int most = best(prices, i + 1, left);           //@ walk
  if (prices[i] <= left) {                        //@ walk
    most = max(most, 1 + best(prices, i + 1, left - prices[i]));    //@ buy
  }
  return most;
}

int mostThings(const vector<int>& prices, int money) {
  return best(prices, 0, money);                  //@ end
}
`,
      },
    },
    {
      id: 'cheapest-again-and-again',
      name: 'Search the cheapest again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each thing that is bought, the whole shelf is searched once. If the money is enough for all, that is n times n looks.',
      idea: [
        'Look over the whole shelf and find the cheapest thing that is still there. If you can pay for it, buy it and look again.',
        'As soon as the cheapest is too dear, stop. Everything else costs at least as much.',
      ],
      right: 'Take a best purchase that lacks the cheapest thing. Put back any one of its things and take the cheapest instead: the number is the same, and it costs no more. So there is always a best purchase that contains the cheapest thing. For the things and the money that are left, the same holds again.',
      use: 'If you can buy only two or three things anyway. Then sorting the whole shelf would be more work than these few looks.',
      views: { prices: { type: 'row', label: 'prices' } },
      *steps({ prices, money }) {
        const bought = []
        let left = money
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left, things: bought.length }, prices: { cells: prices, tone: { kept: bought.filter((i) => !tone.good?.includes(i)), ...tone } } })
        yield draw('start', `You have ${money} and nothing in the bag yet.`)
        while (bought.length < prices.length) {
          let low = -1
          for (let i = 0; i < prices.length; i++) if (!bought.includes(i) && (low < 0 || prices[i] < prices[low])) low = i
          if (prices[low] > left) {
            yield draw('stop', `The cheapest on the shelf costs ${prices[low]}, but only ${left} ${left === 1 ? 'is' : 'are'} left. The others cost no less, so stop.`, { bad: [low] })
            break
          }
          left -= prices[low]
          bought.push(low)
          yield draw('buy', `The cheapest on the shelf costs ${prices[low]}. Buy it, then ${left} ${left === 1 ? 'is' : 'are'} left.`, { good: [low] })
        }
        yield draw('end', `${things(bought.length)} for ${money - left}. More is not possible.`)
        return bought.length
      },
      code: {
        python: `
def most_things(prices, money):
    bought = [False] * len(prices)                #@ start
    left, things = money, 0                       #@ start
    while things < len(prices):
        low = -1
        for i in range(len(prices)):              #@ buy
            if not bought[i] and (low < 0 or prices[i] < prices[low]):    #@ buy
                low = i                           #@ buy
        if prices[low] > left:                    #@ stop
            break                                 #@ stop
        bought[low] = True                        #@ buy
        left -= prices[low]                       #@ buy
        things += 1                               #@ buy
    return things                                 #@ end
`,
        js: `
function mostThings(prices, money) {
  const bought = prices.map(() => false);         //@ start
  let left = money, things = 0;                   //@ start
  while (things < prices.length) {
    let low = -1;
    for (let i = 0; i < prices.length; i++) {     //@ buy
      if (!bought[i] && (low < 0 || prices[i] < prices[low])) low = i;    //@ buy
    }
    if (prices[low] > left) break;                //@ stop
    bought[low] = true;                           //@ buy
    left -= prices[low];                          //@ buy
    things++;                                     //@ buy
  }
  return things;                                  //@ end
}
`,
        java: `
class Solution {
  static int mostThings(int[] prices, int money) {
    boolean[] bought = new boolean[prices.length];    //@ start
    int left = money, things = 0;                 //@ start
    while (things < prices.length) {
      int low = -1;
      for (int i = 0; i < prices.length; i++) {   //@ buy
        if (!bought[i] && (low < 0 || prices[i] < prices[low])) low = i;  //@ buy
      }
      if (prices[low] > left) break;              //@ stop
      bought[low] = true;                         //@ buy
      left -= prices[low];                        //@ buy
      things++;                                   //@ buy
    }
    return things;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostThings(const vector<int>& prices, int money) {
  int n = prices.size(), left = money, things = 0;    //@ start
  vector<bool> bought(n, false);                  //@ start
  while (things < n) {
    int low = -1;
    for (int i = 0; i < n; i++) {                 //@ buy
      if (!bought[i] && (low < 0 || prices[i] < prices[low])) low = i;    //@ buy
    }
    if (prices[low] > left) break;                //@ stop
    bought[low] = true;                           //@ buy
    left -= prices[low];                          //@ buy
    things++;                                     //@ buy
  }
  return things;                                  //@ end
}
`,
      },
    },
    {
      id: 'sort-and-buy-from-the-front',
      name: 'Sort and buy from the front',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is the main part. The walk over the sorted prices ends after n steps at the latest. The space is for the sorted copy.',
      idea: [
        'Sort the prices from low to high. Now the cheapest thing left on the shelf is always the next one in the list, and no searching is needed.',
        'Walk from the front, pay each price from your money and count. Stop at the first thing you cannot pay for.',
      ],
      right: 'The first k things of the sorted list are the cheapest k there are: any other k things, sorted as well, cost at least as much in every single place. So if k things can be bought at all, these can. And if the money is not enough for the first k + 1, it is not enough for any k + 1 things.',
      use: 'As a rule. If the prices are sorted already, only the short walk is left.',
      views: { prices: { type: 'row', label: 'prices, sorted' } },
      *steps({ prices, money }) {
        const sorted = [...prices].sort((a, b) => a - b)
        let left = money, i = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { left, things: i }, prices: { cells: sorted, tone: { kept: range(0, i), ...tone } } })
        yield draw('sort', sorted.length ? `Sort the prices. ${sorted[0]} is the lowest, and you have ${money}.` : 'The shelf is empty, there is nothing to sort.')
        while (i < sorted.length && sorted[i] <= left) {
          const before = left
          left -= sorted[i]
          i++
          yield draw('buy', `${sorted[i - 1]} can be paid: ${before} − ${sorted[i - 1]} leaves ${left}. That makes ${things(i)}.`, { kept: range(0, i - 1), good: [i - 1] })
        }
        yield draw(i < sorted.length ? ['stop', 'end'] : 'end', i < sorted.length ? `${sorted[i]} is more than the ${left} you have left, and all behind it cost no less. The answer is ${i}.` : `Nothing is left on the shelf. The answer is ${i}.`, i < sorted.length ? { bad: [i] } : {})
        return i
      },
      code: {
        python: `
def most_things(prices, money):
    things = 0
    for price in sorted(prices):                  #@ sort
        if price > money:                         #@ stop
            break                                 #@ stop
        money -= price                            #@ buy
        things += 1                               #@ buy
    return things                                 #@ end
`,
        js: `
function mostThings(prices, money) {
  const sorted = [...prices].sort((a, b) => a - b);         //@ sort
  let things = 0;
  for (const price of sorted) {
    if (price > money) break;                     //@ stop
    money -= price;                               //@ buy
    things++;                                     //@ buy
  }
  return things;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostThings(int[] prices, int money) {
    int[] sorted = prices.clone();
    Arrays.sort(sorted);                          //@ sort
    int things = 0;
    for (int price : sorted) {
      if (price > money) break;                   //@ stop
      money -= price;                             //@ buy
      things++;                                   //@ buy
    }
    return things;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostThings(vector<int> prices, int money) {
  sort(prices.begin(), prices.end());             //@ sort
  int things = 0;
  for (int price : prices) {
    if (price > money) break;                     //@ stop
    money -= price;                               //@ buy
    things++;                                     //@ buy
  }
  return things;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Buys in the order of the list whatever it can pay for',
      js: `
function mostThings(prices, money) {
  let things = 0;
  for (const p of prices) if (p <= money) { money -= p; things++; }
  return things;
}
`,
    },
    {
      name: 'Spends as much as possible, the dearest first',
      js: `
function mostThings(prices, money) {
  let things = 0;
  for (const p of [...prices].sort((a, b) => b - a)) if (p <= money) { money -= p; things++; }
  return things;
}
`,
    },
    {
      name: 'Also counts the thing that is too dear',
      js: `
function mostThings(prices, money) {
  let things = 0, spent = 0;
  for (const p of [...prices].sort((a, b) => a - b)) {
    if (spent >= money) break;
    spent += p;
    things++;
  }
  return things;
}
`,
    },
    {
      name: 'Does not dare to spend the last coin',
      js: `
function mostThings(prices, money) {
  let things = 0;
  for (const p of [...prices].sort((a, b) => a - b)) {
    if (p >= money) break;
    money -= p;
    things++;
  }
  return things;
}
`,
    },
  ],
  mistakes: [
    { title: 'Buying as you walk past', text: 'What stands at the front is not cheap for that reason. One dear thing at the beginning can use up the money for three others.', wrong: 'Buys in the order of the list whatever it can pay for', shows: { prices: [20, 9, 3, 2], money: 20 } },
    { title: 'Wanting to use up the money', text: 'Spending as much as possible is another goal. Here a full purse at the end does no harm, only the number of things counts.', wrong: 'Spends as much as possible, the dearest first', shows: { prices: [10, 5, 5], money: 10 } },
    { title: 'Counting before checking', text: 'If you add the price first and look at the sum afterwards, the thing that went over the limit has been counted already. Check first, then pay and count.', wrong: 'Also counts the thing that is too dear', shows: { prices: [4, 4, 4], money: 6 } },
    { title: 'Stopping one coin too early', text: 'A thing that costs exactly what you have left can still be bought. The walk ends only when the price is **larger** than the money.', wrong: 'Does not dare to spend the last coin', shows: { prices: [9, 4], money: 13 } },
  ],
  questions: [
    { q: 'When does this simple rule stop working?', a: 'As soon as the things are not all worth the same to you. With money 10, one thing for 6 with a joy of 9 and two for 5 with a joy of 4 each, the cheap ones bring 8 and the dear one 9. That is the knapsack problem.' },
    { q: 'And if each thing may be bought any number of times?', a: 'Then buy only the cheapest one, again and again. The answer is the money divided by the lowest price, rounded down.' },
    { q: 'Can I avoid sorting everything?', a: 'Yes. Put the prices into a heap, which takes n steps, and take out the cheapest as long as you can pay. For k things bought that is n + k log n, which is less if you can afford only a few.' },
    { q: 'What if many people with different amounts ask?', a: 'Sort once and add up from the front: after one thing, after two and so on. Then a binary search in these sums gives the answer for every amount. In Java and C++ the sums need 64 bits.' },
  ],
}
