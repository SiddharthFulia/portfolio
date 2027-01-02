const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n) => (n === 1 ? '1 coin' : `${n} coins`)
const NONE = Infinity
const least = (coins, amount) => {
  const fewest = [0]
  for (let a = 1; a <= amount; a++) fewest.push(Math.min(NONE, ...coins.filter((c) => c <= a).map((c) => fewest[a - c] + 1)))
  return fewest
}
// The calls as a tree, as far as it fits into the picture: about two dozen nodes, level by level
const callsFor = (coins, amount, room = 24) => {
  const left = [amount], kids = [[]], cut = new Set()
  for (let i = 0; i < left.length; i++) {
    const next = coins.filter((c) => c <= left[i]).map((c) => left[i] - c)
    if (left.length + next.length > room) { if (next.length) cut.add(i); continue }
    kids[i] = next.map((x) => { kids.push([]); return left.push(x) - 1 })
  }
  return { left, kids, cut }
}

export default {
  rank: 23,
  title: 'Pay with the fewest coins',
  known: ['change-making problem'],
  also: ['coin change', 'minimum number of coins'],
  level: 'medium',
  tags: ['dynamic programming', 'breadth-first search', 'recursion'],
  topics: ['dp-knapsack', 'graph-traversal'],
  about: 'There are coins of a few values, as many of each as you like. Pay an amount exactly, with as few coins as possible.',

  task: [
    'A vending machine gives change. It has coins of the values in `coins`, and it never runs out of any of them. It should hand out exactly `amount`, with as few coins as possible.',
    'Return how many coins that takes. If the amount cannot be made with these coins at all, return -1. For the amount 0 no coin is needed.',
  ],
  call: {
    name: 'fewestCoins',
    takes: {
      coins: { type: 'int[]', label: 'Coin values', min: 1, max: 10000, least: 1, upTo: 12, most: 4 },
      amount: { type: 'int', label: 'Amount', min: 0, max: 10000, most: 9 },
    },
    gives: 'int',
    valid: ({ coins }) => (new Set(coins).size < coins.length ? 'Coin values: each value may come only once.' : undefined),
  },
  examples: [
    { in: { coins: [3, 4, 6], amount: 8 }, out: 2, why: '4 + 4. If you begin with the 6, the 2 that is left cannot be paid.' },
    { in: { coins: [5, 4, 1], amount: 8 }, out: 2, why: '4 + 4. With the 5 first it takes four coins: 5 + 1 + 1 + 1.' },
    { in: { coins: [4, 6], amount: 9 }, out: -1, why: 'Sums of 4 and 6 are always even, so 9 cannot be made.' },
  ],
  limits: [
    { is: '1 to 12 coin values, all different', so: 'With 12 values and an amount of 10,000 the table is filled with 120,000 looks.', met: ({ coins }) => coins.length === 12 },
    { is: 'Amounts from 0 to 10,000', so: 'A row with one entry for each amount is no problem. Going through every way to pay is.' },
  ],
  hints: [
    'Think of the last coin that is handed out. Which amount was there before it, for each of the possible coins?',
    'If you knew the fewest coins for all smaller amounts, how would you find the number for this one?',
    'Begin with the amount 0 and go upwards. What do you write down for an amount that cannot be made?',
  ],
  asks: {
    views: { coins: { type: 'set', label: 'coins, as many of each as needed' }, paid: { type: 'row', label: 'handed out', index: false } },
    *steps({ coins }) {
      const draw = (say, paid, tone = 'now') => ({ say, coins: { cells: coins, tone: { pair: [...new Set(paid)] } }, paid: { cells: paid, tone: { [tone]: upTo(paid.length) } } })
      yield draw('The machine has coins of 3, 4 and 6 and should give 8 in change.', [])
      yield draw('6 first looks good, but then 2 are missing, and there is no coin for that.', [6], 'bad')
      yield draw('3 + 3 + 3 is 9. Too much does not count either, the sum has to be exact.', [3, 3, 3], 'bad')
      yield draw('4 + 4 makes 8. A value may be used several times.', [4, 4], 'good')
      yield draw('One coin alone is not enough, so 2 is the smallest number. Return 2.', [4, 4], 'good')
    },
  },
  hidden: [
    { name: 'Nothing to pay', in: { coins: [5, 2], amount: 0 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Exactly one coin', in: { coins: [2, 7, 9], amount: 7 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Every coin is too large', in: { coins: [5, 9], amount: 4 }, breaks: 'Code that returns the marker for “no way” instead of -1.', catches: ['Returns the marker for “no way” instead of -1'] },
    { name: 'Only one value', in: { coins: [3], amount: 9 }, breaks: 'Code that uses each coin only once.', catches: ['Uses each coin only once'] },
    { name: 'One value, and it does not fit', in: { coins: [3], amount: 8 }, breaks: 'Code that returns the marker for “no way” instead of -1.', catches: ['Returns the marker for “no way” instead of -1'] },
    { name: 'Large and middle coins together', in: { coins: [1, 7, 10], amount: 24 }, breaks: 'Code that leaves out the largest coins one by one and then takes the largest.', catches: ['Always takes the largest coin that still fits', 'Uses each coin only once', 'Leaves out the largest coins one by one and then takes the largest'] },
    { name: 'Three middle ones beat the largest', in: { coins: [2, 5, 6], amount: 15 }, breaks: 'Code that always takes the largest coin that still fits.', catches: ['Always takes the largest coin that still fits', 'Uses each coin only once'] },
    { name: 'All three values are needed', in: { coins: [4, 6, 9], amount: 19 }, breaks: 'Code that leaves out the largest coins one by one and then takes the largest, or that always takes the largest coin that still fits.', catches: ['Always takes the largest coin that still fits', 'Leaves out the largest coins one by one and then takes the largest'] },
    { name: 'The largest is useless', in: { coins: [2, 6, 9], amount: 10 }, breaks: 'Code that uses each coin only once, or that always takes the largest coin that still fits.', catches: ['Always takes the largest coin that still fits', 'Uses each coin only once'] },
    { name: 'A coin as large as the amount', in: { coins: [900, 4], amount: 900 }, breaks: 'A loop that ends just before the amount and never tries the coin that pays it alone.' },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try every coin as the next one” runs out of time here.', catches: ['try-every-coin', 'Always takes the largest coin that still fits', 'Uses each coin only once', 'Leaves out the largest coins one by one and then takes the largest'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every coin as the next one” runs out of time here.', catches: ['try-every-coin', 'Uses each coin only once'] },
  ],
  random: (r, n) => (n
    ? { coins: r.shuffle(upTo(Math.floor(n / 3) + 12)).slice(0, 12).map((x) => x + 2), amount: n }
    : { coins: r.shuffle(upTo(r.pick([4, 7, 9]))).slice(0, r.int(1, 4)).map((x) => x + 1), amount: r.int(0, 9) }),
  worst: (n) => ({ coins: upTo(12).map((i) => i + 1), amount: n }),

  approaches: [
    {
      id: 'try-every-coin',
      name: 'Try every coin as the next one',
      time: 'O(n^A)', space: 'O(A)',
      cost: 'n is the number of coin values and A the amount. Each call makes up to n more. With coins of 1, 2 and 3 an amount of 30 already takes over 100 million calls.',
      idea: [
        'Hand out one coin and ask the same question for the rest. Do that for each coin that is not too large, and keep the smallest answer. Together with the first coin that is one more.',
        'If nothing is left, 0 coins are needed. If something is left but no coin fits, this way leads nowhere.',
      ],
      right: 'Every payment has a first coin, and what follows is a payment of the rest. The best one with this first coin must pay its rest with the fewest coins as well, or a better payment of the rest could take its place. Since all first coins are tried, the best of them is found.',
      use: 'To find the rule. It is far too slow for real amounts, because the same rest comes up again and again.',
      views: { calls: { type: 'tree', label: 'amount left in each call, fewest coins below' } },
      *steps({ coins, amount }) {
        const { left, kids, cut } = callsFor(coins, amount), fewest = least(coins, amount), cells = left.map(() => ''), notes = {}, waiting = [], done = [], dead = []
        const size = [1], asked = new Set(), sign = (x) => (x === NONE ? 'no' : x)
        for (let a = 1; a <= amount; a++) size.push(1 + coins.filter((c) => c <= a).reduce((s, c) => s + size[a - c], 0))
        let calls = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { calls }, calls: { cells, kids, notes, tone: { kept: done, gone: dead, pair: waiting, ...tone } } })
        function* pay(id) {
          const rest = left[id], answer = fewest[rest], again = asked.has(rest)
          asked.add(rest)
          cells[id] = rest
          calls++
          if (!rest) {
            notes[id] = 0
            yield draw('zero', 'Nothing is left to pay, so 0 more coins are needed.', { good: [id] })
            done.push(id)
          } else if (cut.has(id)) {
            calls += size[rest] - 1
            notes[id] = sign(answer)
            yield draw('coin', `${rest} left. The ${size[rest] - 1} calls below are not drawn, there is no room for them. ${answer === NONE ? 'It cannot be paid.' : `The answer is ${answer}.`}`, { [answer === NONE ? 'bad' : 'good']: [id] })
            ;(answer === NONE ? dead : done).push(id)
          } else if (!kids[id].length) {
            notes[id] = 'no'
            yield draw('stuck', `${rest} left, and every coin is larger. This way leads nowhere.${again ? ' It was found out before, but nobody remembered it.' : ''}`, { bad: [id] })
            dead.push(id)
          } else {
            yield draw('coin', `${rest} left. Try ${spoken(coins.filter((c) => c <= rest), 'or')} next, that leaves ${spoken(kids[id].map((k) => left[k]), 'or')}.`, { now: [id] })
            waiting.push(id)
            for (const kid of kids[id]) yield* pay(kid)
            waiting.pop()
            notes[id] = sign(answer)
            const from = kids[id].find((k) => fewest[left[k]] === answer - 1)
            yield draw('best', answer === NONE ? `None of these ways works, so ${rest} cannot be paid.` : `The best way on is ${left[from]} with ${many(answer - 1)}. One more coin makes ${answer} for ${rest}.`, answer === NONE ? { bad: [id] } : { good: [id], now: [from] })
            ;(answer === NONE ? dead : done).push(id)
          }
        }
        yield* pay(0)
        const answer = fewest[amount]
        yield draw('end', `After ${calls} ${calls === 1 ? 'call' : 'calls'} the answer is ${answer === NONE ? '-1, the amount cannot be paid' : answer}.`, { [answer === NONE ? 'bad' : 'good']: [0] })
        return answer === NONE ? -1 : answer
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    never = amount + 1

    def pay(rest):
        if rest == 0:
            return 0                                     #@ zero
        best = never                                     #@ stuck
        for coin in coins:
            if coin <= rest:
                best = min(best, pay(rest - coin) + 1)   #@ coin
        return best                                      #@ best

    fewest = pay(amount)
    return fewest if fewest < never else -1              #@ end
`,
        js: `
function fewestCoins(coins, amount) {
  const never = amount + 1;

  function pay(rest) {
    if (rest === 0) return 0;                            //@ zero
    let best = never;                                    //@ stuck
    for (const coin of coins) {
      if (coin <= rest) best = Math.min(best, pay(rest - coin) + 1);   //@ coin
    }
    return best;                                         //@ best
  }

  const fewest = pay(amount);
  return fewest < never ? fewest : -1;                   //@ end
}
`,
        java: `
class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int never = amount + 1;
    int fewest = pay(coins, amount, never);
    return fewest < never ? fewest : -1;                 //@ end
  }

  static int pay(int[] coins, int rest, int never) {
    if (rest == 0) return 0;                             //@ zero
    int best = never;                                    //@ stuck
    for (int coin : coins) {
      if (coin <= rest) best = Math.min(best, pay(coins, rest - coin, never) + 1);   //@ coin
    }
    return best;                                         //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int pay(const vector<int>& coins, int rest, int never) {
  if (rest == 0) return 0;                               //@ zero
  int best = never;                                      //@ stuck
  for (int coin : coins) {
    if (coin <= rest) best = min(best, pay(coins, rest - coin, never) + 1);   //@ coin
  }
  return best;                                           //@ best
}

int fewestCoins(const vector<int>& coins, int amount) {
  int never = amount + 1;
  int fewest = pay(coins, amount, never);
  return fewest < never ? fewest : -1;                   //@ end
}
`,
      },
    },
    {
      id: 'rings-from-zero',
      name: 'From 0 upwards in rings',
      time: 'O(n · A)', space: 'O(A)', growth: false,
      cost: 'n is the number of coin values and A the amount. Each amount goes into the queue once at most, and from there all n coins are tried.',
      idea: [
        'Think of the amounts as points and of the coins as steps between them. From 0 one coin leads to some amounts, a second coin to further ones, and so on. The question is how many steps lead from 0 to `amount`.',
        'So walk in rings: first everything that one coin reaches, then what two coins reach. A queue keeps this order. An amount that was reached before is not taken again.',
      ],
      right: 'The queue holds the amounts in the order of their number of coins. So when an amount is reached for the first time, no way with fewer coins exists, or it would have been met from an earlier ring. Amounts above the goal can be ignored, since coins only ever add.',
      use: 'When the answer is a small number of coins: it stops as soon as the amount is reached and never looks at the other amounts.',
      views: { count: { type: 'row', label: 'coins needed for each amount' }, queue: { type: 'queue', label: 'queue: amounts to go on from' } },
      *steps({ coins, amount }) {
        const count = Array(amount + 1).fill(''), queue = [0]
        const draw = (at, say, vars, tone = {}, inQueue = {}) => ({ at, say, vars, count: { cells: count, tone: { kept: upTo(amount + 1).filter((a) => count[a] !== ''), ...tone } }, queue: { cells: queue, tone: inQueue } })
        count[0] = 0
        yield draw('begin', 'The amount 0 needs 0 coins. Begin there.', {}, { good: [0] })
        while (queue.length) {
          const paid = queue[0]
          if (paid === amount) {
            yield draw('found', `${paid} is the amount asked for. It was reached with ${many(count[paid])}.`, { paid }, { good: [paid] }, { good: [0] })
            return count[paid]
          }
          queue.shift()
          const fresh = [], known = [], over = []
          for (const coin of coins) {
            const to = paid + coin
            if (to > amount) over.push(to)
            else if (count[to] === '') { count[to] = count[paid] + 1; queue.push(to); fresh.push(to) } else known.push(to)
          }
          const parts = [fresh.length && `new with ${many(count[paid] + 1)}: ${spoken(fresh)}`, known.length && `known already: ${spoken(known)}`, over.length && `too much: ${spoken(over)}`].filter(Boolean)
          yield draw(fresh.length ? ['next', 'reach'] : 'next', `From ${paid} one coin more. ${parts.join('; ').replace(/^./, (x) => x.toUpperCase())}.`, { paid }, { now: [paid], pair: known, good: fresh }, { good: fresh.map((_, i) => queue.length - fresh.length + i) })
        }
        yield draw('never', `The queue is empty and ${amount} was never reached. It cannot be paid: -1.`, {}, { bad: [amount] })
        return -1
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    count = [-1] * (amount + 1)
    count[0] = 0                                 #@ begin
    queue = [0]                                  #@ begin
    for paid in queue:
        if paid == amount:
            return count[paid]                   #@ found
        for coin in coins:                       #@ next
            reached = paid + coin                #@ next
            if reached <= amount and count[reached] < 0:
                count[reached] = count[paid] + 1   #@ reach
                queue.append(reached)
    return -1                                    #@ never
`,
        js: `
function fewestCoins(coins, amount) {
  const count = new Array(amount + 1).fill(-1);
  count[0] = 0;                                  //@ begin
  const queue = [0];                             //@ begin
  for (const paid of queue) {
    if (paid === amount) return count[paid];     //@ found
    for (const coin of coins) {                  //@ next
      const reached = paid + coin;               //@ next
      if (reached <= amount && count[reached] < 0) {
        count[reached] = count[paid] + 1;        //@ reach
        queue.push(reached);
      }
    }
  }
  return -1;                                     //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int[] count = new int[amount + 1];
    Arrays.fill(count, -1);
    count[0] = 0;                                //@ begin
    Deque<Integer> queue = new ArrayDeque<>();
    queue.add(0);                                //@ begin
    while (!queue.isEmpty()) {
      int paid = queue.poll();
      if (paid == amount) return count[paid];    //@ found
      for (int coin : coins) {                   //@ next
        int reached = paid + coin;               //@ next
        if (reached <= amount && count[reached] < 0) {
          count[reached] = count[paid] + 1;      //@ reach
          queue.add(reached);
        }
      }
    }
    return -1;                                   //@ never
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
  vector<int> count(amount + 1, -1);
  count[0] = 0;                                  //@ begin
  queue<int> waiting;
  waiting.push(0);                               //@ begin
  while (!waiting.empty()) {
    int paid = waiting.front();
    waiting.pop();
    if (paid == amount) return count[paid];      //@ found
    for (int coin : coins) {                     //@ next
      int reached = paid + coin;                 //@ next
      if (reached <= amount && count[reached] < 0) {
        count[reached] = count[paid] + 1;        //@ reach
        waiting.push(reached);
      }
    }
  }
  return -1;                                     //@ never
}
`,
      },
    },
    {
      id: 'table-of-amounts',
      name: 'Fill a table for all amounts',
      time: 'O(n · A)', space: 'O(A)', growth: false,
      cost: 'n is the number of coin values and A the amount. Each of the A entries looks back at up to n earlier ones, and one row of A + 1 numbers is all it needs.',
      idea: [
        'The recursion only ever asks about amounts from 0 to `amount`. So work out each of them once, from small to large, and write the answers into a row `fewest`.',
        'For an amount, look at the entries that lie one coin below: `amount - 3`, `amount - 4` and so on. The smallest of them plus 1 goes into the row. If all of them say that there is no way, this amount has none either.',
      ],
      right: 'The last coin of the best payment has some value, and before it the amount was smaller by just that. This smaller amount is paid with as few coins as possible, and its entry is finished, since the row is filled from left to right. All coins are compared, so the right last coin is among them.',
      use: 'The usual answer: short, without a queue, and afterwards the row holds the number for every smaller amount as well.',
      views: { coins: { type: 'set', label: 'coins' }, fewest: { type: 'row', label: 'fewest coins by amount, ∞ if no way' } },
      *steps({ coins, amount }) {
        const fewest = [0]
        const draw = (at, say, vars, tone, used = []) => ({ at, say, vars, coins: { cells: coins, tone: { pair: used } }, fewest: { cells: fewest, tone } })
        yield draw('begin', 'The amount 0 needs no coin, so the row begins with 0.', {}, { good: [0] })
        for (let a = 1; a <= amount; a++) {
          const fit = coins.filter((c) => c <= a), from = fit.filter((c) => fewest[a - c] !== NONE), low = Math.min(NONE, ...from.map((c) => fewest[a - c]))
          fewest.push(low + 1)
          const best = from.find((c) => fewest[a - c] === low)
          const say = !fit.length ? `Every coin is larger than ${a}, so there is no way to pay it.`
            : `${a}: before the last coin it was ${spoken(fit.map((c) => a - c), 'or')}${!from.length ? `, and ${fit.length === 1 ? 'that' : 'none of these'} ${fit.length === 1 ? 'cannot' : 'can'} be paid. So there is no way for ${a} either.` : fit.length === 1 ? ` with ${many(low)}. One more makes ${low + 1}.` : from.length === 1 ? `. Only ${a - best} can be paid, with ${many(low)}. One more makes ${low + 1}.` : `. The best of these is ${a - best} with ${many(low)}. One more makes ${low + 1}.`}`
          yield draw(fit.length ? ['look', 'write'] : 'write', say, { a }, { pair: fit.map((c) => a - c), [low === NONE ? 'bad' : 'good']: [a] }, best ? [best] : [])
        }
        const answer = fewest[amount]
        yield draw('end', answer === NONE ? `The last entry says that there is no way to pay ${amount}. Return -1.` : `The last entry is the answer: ${amount} takes ${many(answer)}.`, {}, { [answer === NONE ? 'bad' : 'good']: [amount] })
        return answer === NONE ? -1 : answer
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    never = amount + 1
    fewest = [0]                                         #@ begin
    for a in range(1, amount + 1):
        best = never
        for coin in coins:
            if coin <= a:
                best = min(best, fewest[a - coin] + 1)   #@ look
        fewest.append(best)                              #@ write
    return fewest[amount] if fewest[amount] < never else -1   #@ end
`,
        js: `
function fewestCoins(coins, amount) {
  const never = amount + 1;
  const fewest = [0];                                    //@ begin
  for (let a = 1; a <= amount; a++) {
    let best = never;
    for (const coin of coins) {
      if (coin <= a) best = Math.min(best, fewest[a - coin] + 1);   //@ look
    }
    fewest.push(best);                                   //@ write
  }
  return fewest[amount] < never ? fewest[amount] : -1;   //@ end
}
`,
        java: `
class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int never = amount + 1;
    int[] fewest = new int[amount + 1];                  //@ begin
    for (int a = 1; a <= amount; a++) {
      int best = never;
      for (int coin : coins) {
        if (coin <= a) best = Math.min(best, fewest[a - coin] + 1);   //@ look
      }
      fewest[a] = best;                                  //@ write
    }
    return fewest[amount] < never ? fewest[amount] : -1;   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
  int never = amount + 1;
  vector<int> fewest(amount + 1, 0);                     //@ begin
  for (int a = 1; a <= amount; a++) {
    int best = never;
    for (int coin : coins) {
      if (coin <= a) best = min(best, fewest[a - coin] + 1);   //@ look
    }
    fewest[a] = best;                                    //@ write
  }
  return fewest[amount] < never ? fewest[amount] : -1;   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the largest coin that still fits',
      js: `
function fewestCoins(coins, amount) {
  let count = 0;
  for (const coin of [...coins].sort((a, b) => b - a)) {
    count += Math.floor(amount / coin);
    amount %= coin;
  }
  return amount ? -1 : count;
}
`,
    },
    {
      name: 'Uses each coin only once',
      js: `
function fewestCoins(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity);
  fewest[0] = 0;
  for (const coin of coins) {
    for (let a = amount; a >= coin; a--) fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount];
}
`,
    },
    {
      name: 'Leaves out the largest coins one by one and then takes the largest',
      js: `
function fewestCoins(coins, amount) {
  if (amount === 0) return 0;
  const sorted = [...coins].sort((a, b) => b - a);
  let best = -1;
  sorted.forEach((_, start) => {
    let rest = amount, count = 0;
    for (const coin of sorted.slice(start)) { count += Math.floor(rest / coin); rest %= coin; }
    if (!rest && (best < 0 || count < best)) best = count;
  });
  return best;
}
`,
    },
    {
      name: 'Returns the marker for “no way” instead of -1',
      js: `
function fewestCoins(coins, amount) {
  const fewest = [0];
  for (let a = 1; a <= amount; a++) {
    let best = amount + 1;
    for (const coin of coins) if (coin <= a) best = Math.min(best, fewest[a - coin] + 1);
    fewest.push(best);
  }
  return fewest[amount];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the largest coin first', text: 'With euro or dollar coins that works, because their values were chosen for it. With 3, 4 and 6 it gets stuck, and with 1, 4 and 5 it pays 8 with four coins instead of two.', wrong: 'Always takes the largest coin that still fits', shows: { coins: [3, 4, 6], amount: 8 } },
    { title: 'Repairing the greedy way', text: 'Leaving out the largest coins one by one does not help if the best payment mixes values. 7 out of 2 and 3 is 3 + 2 + 2, but 3 + 3 and 2 + 2 + 2 both get stuck at 6.', wrong: 'Leaves out the largest coins one by one and then takes the largest', shows: { coins: [2, 3], amount: 7 } },
    { title: 'Using up a coin', text: 'If the loop over the coins is outside and the amounts are gone through from the top, each coin is used once at most. That is right for a bag with single items, not here.', wrong: 'Uses each coin only once', shows: { coins: [2], amount: 4 } },
    { title: 'Forgetting that there may be no way', text: 'The entry for an impossible amount needs a value larger than every real answer. At the end this marker has to be turned into -1.', wrong: 'Returns the marker for “no way” instead of -1', shows: { coins: [5], amount: 3 } },
  ],
  questions: [
    { q: 'Why does taking the largest coin work with the money in my pocket?', a: 'Euro cents and most other currencies have values such as 1, 2, 5, 10, 20, 50, where a larger coin never does harm. There are systems for which it fails, and you cannot see that at once. The table is right for all of them.' },
    { q: 'How do I find out which coins to hand out?', a: 'Store for each amount the coin that gave the smallest number. At the end take the coin for `amount`, subtract its value, and look up the coin for what is left, until 0 is reached.' },
    { q: 'What is the difference to counting the ways to pay?', a: 'Here each entry keeps the smallest number, there it adds up. When counting, the order of the loops matters: with the coins outside, 3 + 4 and 4 + 3 count once. For the fewest coins the order of the loops makes no difference.' },
    { q: 'What if there are only a few coins of each value?', a: 'Then the machine can run out, and an entry has to know how many coins of a value are used. Go through the values one by one, and for each one through the amounts, and take 0, 1, 2 and so on coins of it.' },
    { q: 'Is the running time good if the amount is huge?', a: 'No. n · A grows with the amount itself, not with its number of digits. An amount of a billion needs a billion entries. For fixed coins there are tricks, for example paying the largest part with the largest coin, but they need a proof of their own.' },
  ],
  related: ['ways-to-climb-the-stairs', 'shortest-path-in-a-weighted-graph'],
}
