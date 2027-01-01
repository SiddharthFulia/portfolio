const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const coinsOf = (n) => (n === 1 ? '1 coin' : `${n} coins`)
// How many columns the table has: as many as the largest useful coin is worth, but no fewer than five
const widthFor = (coins, amount) => { const top = coins.filter((c) => c <= amount).at(-1) ?? 1; return top * Math.ceil(5 / top) }

export default {
  rank: 363,
  title: 'Change with friendly coins',
  known: ['canonical coin system'],
  also: ['greedy change making', 'cashier algorithm'],
  level: 'easy',
  tags: ['greedy', 'dynamic programming', 'maths'],
  topics: ['greedy-knapsack'],
  about: 'Each coin is worth a whole number of the next smaller ones. Pay an amount with as few coins as possible.',

  task: [
    'A funfair has wooden coins of its own. `coins` lists their values from small to large. The smallest is worth 1, and every other coin is worth exactly so many of the next smaller ones: 1, 3 and 6 are fine, 1, 4 and 6 are not, because 4 does not divide 6.',
    'The till has plenty of each coin. Return the smallest number of coins that add up to exactly `amount`. For the amount 0 no coin is needed.',
  ],
  call: {
    name: 'fewestCoins',
    takes: {
      coins: { type: 'int[]', label: 'Coin values', min: 1, max: 10000000, least: 1, upTo: 24, most: 4 },
      amount: { type: 'int', label: 'Amount', min: 0, max: 10000000, most: 20 },
    },
    gives: 'int',
    valid({ coins }) {
      if (coins[0] !== 1) return 'The first coin has to be worth 1.'
      const odd = coins.findIndex((c, i) => i && (c <= coins[i - 1] || c % coins[i - 1]))
      if (odd > 0) return `${coins[odd]} is not worth a whole number of ${coins[odd - 1]}s. Each coin has to be a multiple of the one before.`
    },
  },
  examples: [
    { in: { coins: [1, 3, 6], amount: 17 }, out: 5, why: '6 + 6 + 3 + 1 + 1 = 17.' },
    { in: { coins: [1, 5, 20], amount: 19 }, out: 7, why: 'The 20 is too large by one. 5 + 5 + 5 and four single ones are seven coins.' },
    { in: { coins: [1, 2, 8], amount: 10 }, out: 2, why: '8 + 2. Five coins of 2 would be right too, but that is more.' },
  ],
  limits: [
    { is: 'An amount of 0 to 10,000,000', so: 'A table with an entry for each amount has ten million entries, and all that for a single question.' },
    { is: '1 to 24 coins', so: 'Each is at least twice as much as the one before, so there cannot be more of them up to ten million.' },
  ],
  hints: [
    'You have to pay 17, and there is a coin of 6. Could it be better to pay without any 6? What would you do with two coins of 3?',
    'How much can the smaller coins be worth together before some of them can be exchanged for one larger coin?',
    'If a coin still fits, it belongs to the payment. How many of it are needed can be said at once, without counting them out one by one.',
  ],
  asks: {
    views: { coins: { type: 'set', label: 'coins of the fair' }, paid: { type: 'row', label: 'on the counter', index: false } },
    *steps({ coins }) {
      const draw = (say, paid, look = {}, tone = {}) => ({ say, coins: { cells: coins, tone: look }, paid: { cells: paid, tone } })
      yield draw('The fair has coins of 1, 3 and 6. You have to pay 17 with them.', [])
      yield draw('The coins fit into each other: three coins of 1 are worth a 3, and two coins of 3 are worth a 6.', [3, 3], { pair: [3, 6] }, { pair: [0, 1] })
      yield draw('6 + 6 + 6 makes 18. That is too much, the sum has to be exact.', [6, 6, 6], {}, { bad: [0, 1, 2] })
      yield draw('6 + 3 + 3 + 3 + 1 + 1 makes 17. These are 6 coins, and it can be done with fewer.', [6, 3, 3, 3, 1, 1], {}, { pair: range(0, 6) })
      yield draw('6 + 6 + 3 + 1 + 1 makes 17 as well. No way needs fewer than these 5 coins, so return 5.', [6, 6, 3, 1, 1], {}, { good: range(0, 5) })
    },
  },
  cases: [
    { name: 'Nothing to pay', in: { coins: [1, 4], amount: 0 } },
    { name: 'Only coins of 1', in: { coins: [1], amount: 9 } },
    { name: 'Exactly the largest coin', in: { coins: [1, 2, 10], amount: 10 } },
    { name: 'Many of the largest', in: { coins: [1, 2, 4], amount: 20 } },
    { name: 'The large coins are too large', in: { coins: [1, 10, 1000, 100000], amount: 35 } },
    { name: 'One less than a coin', in: { coins: [1, 2, 4, 8], amount: 15 } },
    { name: 'A middle coin is not needed', in: { coins: [1, 3, 9], amount: 19 } },
    { name: 'Nines in every place', in: { coins: [1, 10, 100, 1000, 10000], amount: 99999 } },
    { name: 'A coin far larger than the amount', in: { coins: [1, 10000000], amount: 8 } },
  ],
  large: [1000, 100000, 10000000],
  random(r, n = null) {
    const coins = [1], most = n ? 24 : r.int(1, 4), top = n ?? 12
    while (coins.length < most) { const next = coins.at(-1) * r.pick(n ? [2, 3, 5] : [2, 2, 3, 4]); if (next > top) break; coins.push(next) }
    return { coins, amount: n ? r.int(Math.floor(n * 0.9), n) : r.int(0, 20) }
  },
  worst(n) {
    const coins = [1]
    while (coins.at(-1) * 2 <= n) coins.push(coins.at(-1) * 2)
    return { coins, amount: n }
  },

  approaches: [
    {
      id: 'table-of-all-amounts',
      name: 'A table for all amounts',
      time: 'O(k · A)', space: 'O(A)',
      cost: 'A is the amount, k the number of different coins. Each entry compares up to k earlier ones. For ten million and 24 coins that is up to 240 million comparisons.',
      growth: false,
      idea: [
        'One entry says: `fewest[a]` is the smallest number of coins that pay the amount `a`. For 0 it is 0.',
        'Work from small to large. The last coin you lay down has one of the values in `coins`. Before it, the amount was smaller by just that value, and for this smaller amount the answer is in the table. Take the best of these entries and add 1.',
      ],
      right: 'Every payment has a last coin, and what lies there before it is a payment for a smaller amount. That one has to be a best one, or it could be exchanged for a shorter one. Every coin is tried as the last one, so the best payment is among them. Nothing here depends on the coins being friendly, as long as there is a coin of 1: the code begins with `best = a`, that is paying with ones alone.',
      use: 'When the coins are not friendly, as with 1, 4 and 6. There this table is needed, and the quick ways below can be wrong.',
      views: { coins: { type: 'set', label: 'coins' }, fewest: { type: 'grid', label: 'fewest coins for each amount' } },
      *steps({ coins, amount }) {
        const wide = widthFor(coins, amount), fewest = [0], cell = (a) => [Math.floor(a / wide), a % wide], top = coins.filter((c) => c <= amount).at(-1)
        const all = range(0, Math.floor(amount / wide) + 1).map((r) => range(r * wide, Math.min(amount + 1, (r + 1) * wide)))
        const draw = (at, say, vars, look = {}, tone = {}) => ({ at, say, vars, coins: { cells: coins, tone: look }, fewest: { rows: all.map((r) => r.map((a) => fewest[a] ?? '')), top: range(0, Math.min(wide, amount + 1)).map((c) => `+${c}`), left: all.map((r) => String(r[0])), tone } })
        yield draw('begin', `How many coins does ${amount} take at least? Answer that for every amount from 0 on. The number of a cell is its row plus its column. 0 needs no coin.`, {}, {}, { good: [[0, 0]] })
        for (let a = 1; a <= amount; a++) {
          const can = coins.filter((c) => c <= a), coin = can.reduce((x, c) => (fewest[a - c] <= fewest[a - x] ? c : x)), before = fewest[a - coin]
          fewest.push(before + 1)
          yield draw(['look', 'write'], can.length === 1 ? `${a}: the last coin can only be a 1. Before it ${a - 1} was paid with ${coinsOf(before)}. One more makes ${before + 1}.` : `${a}: if the last coin is ${spoken(can, 'or')}, then ${spoken(can.map((c) => a - c), 'or')} was paid before, ${new Set(can.map((c) => fewest[a - c])).size === 1 ? `each with ${coinsOf(before)}. One` : `with ${spoken(can.map((c) => fewest[a - c]), 'or')} coins. The least is ${before}, one`} more makes ${before + 1}.`, { a, 'fewest[a]': before + 1 }, { pair: can, good: [coin] }, { pair: can.map((c) => cell(a - c)), kept: [cell(a - coin)], good: [cell(a)] })
        }
        yield draw('end', `The entry for ${amount} is the answer: ${coinsOf(fewest[amount])}.`, { answer: fewest[amount] }, {}, { good: [cell(amount)] })
        if (top > 1 && wide === top && amount > top) yield draw('end', `Look down the columns: every entry is the one above it plus 1. So as soon as ${top} or more is to be paid, laying down a ${top} is right.`, { answer: fewest[amount] }, { now: [top] }, { pair: range(0, top).map((c) => [0, c]), good: range(top, amount + 1).map(cell) })
        return fewest[amount]
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    fewest = [0]                                 #@ begin
    for a in range(1, amount + 1):
        best = a
        for coin in coins:                       #@ look
            if coin <= a:                        #@ look
                best = min(best, fewest[a - coin] + 1)   #@ look
        fewest.append(best)                      #@ write
    return fewest[amount]                        #@ end
`,
        js: `
function fewestCoins(coins, amount) {
  const fewest = [0];                            //@ begin
  for (let a = 1; a <= amount; a++) {
    let best = a;
    for (const coin of coins) {                  //@ look
      if (coin <= a && fewest[a - coin] + 1 < best) {   //@ look
        best = fewest[a - coin] + 1;             //@ look
      }
    }
    fewest.push(best);                           //@ write
  }
  return fewest[amount];                         //@ end
}
`,
        java: `
class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int[] fewest = new int[amount + 1];          //@ begin
    for (int a = 1; a <= amount; a++) {
      int best = a;
      for (int coin : coins) {                   //@ look
        if (coin <= a) {                         //@ look
          best = Math.min(best, fewest[a - coin] + 1);   //@ look
        }
      }
      fewest[a] = best;                          //@ write
    }
    return fewest[amount];                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
  vector<int> fewest(amount + 1, 0);             //@ begin
  for (int a = 1; a <= amount; a++) {
    int best = a;
    for (int coin : coins) {                     //@ look
      if (coin <= a) {                           //@ look
        best = min(best, fewest[a - coin] + 1);  //@ look
      }
    }
    fewest[a] = best;                            //@ write
  }
  return fewest[amount];                         //@ end
}
`,
      },
    },
    {
      id: 'largest-coin-that-fits',
      name: 'Lay down the largest coin that fits',
      time: 'O(k + m)', space: 'O(1)',
      cost: 'm is the number of coins that are laid down, k the number of different ones. With coins of 1 only, that is one step for each unit of the amount.',
      growth: false,
      idea: [
        'Begin with the largest coin. As long as it is not more than what is still open, lay one down. If it is too large, go on with the next smaller coin.',
        'Because there is a coin of 1, the amount is always met exactly in the end.',
      ],
      right: 'Take coins of 1, 3 and 6. A best payment never has three coins of 1, for a 3 would do the same, and never two coins of 3, for a 6 would do. So the small ones make 1 + 1 + 3 = 5 at most. If 6 or more is open, a best payment must contain a 6, and laying it down now cannot be wrong. The same count works for all friendly coins. With 1, 4 and 6 it does not: for 8 this rule takes 6 + 1 + 1, but 4 + 4 is shorter. Two coins of 4 cannot be exchanged for one coin.',
      use: 'By hand at a till, or when the coins themselves have to be listed one after the other.',
      views: { coins: { type: 'set', label: 'coins' }, paid: { type: 'row', label: 'on the counter', index: false }, line: { type: 'line', label: 'paid so far' } },
      *steps({ coins, amount }) {
        const paid = [], sums = [0]
        let rest = amount
        const draw = (at, say, look = {}, fresh = false) => ({ at, say, vars: { rest, count: paid.length }, coins: { cells: coins, tone: look }, paid: { cells: paid, tone: { [fresh ? 'good' : 'kept']: paid.length ? [paid.length - 1] : [], kept: range(0, paid.length - (fresh ? 1 : 0)) } }, line: { from: 0, to: Math.max(1, amount), points: sums, tone: { [fresh ? 'good' : 'kept']: [sums.at(-1)] }, span: { open: rest ? [sums.at(-1), amount] : [1, 0] } } })
        yield draw('begin', `${amount} is still open. Which coin is certain to belong to a best payment? Try the largest one first.`, { now: [coins.at(-1)] })
        for (let k = coins.length - 1; k >= 0; k--) {
          const coin = coins[k], small = coins[k - 1]
          while (rest >= coin) {
            const before = rest
            rest -= coin
            paid.push(coin)
            sums.push(amount - rest)
            yield draw('lay', `${before} ${before === 1 ? 'is' : 'are'} open, so a ${coin} fits. ${k ? `Smaller coins that make ${coin} can always be exchanged for it, so lay it down` : 'Lay it down'}. ${rest || 'Nothing'} ${rest < 2 ? 'is' : 'are'} left.`, { good: [coin], gone: coins.slice(k + 1) }, true)
          }
          if (k && rest) yield draw('next', `Only ${rest} ${rest === 1 ? 'is' : 'are'} open. A ${coin} is too large from now on, so go on with ${small}.`, { bad: [coin], gone: coins.slice(k + 1), now: [small] })
          else if (!rest) break
        }
        yield draw('end', amount ? `Nothing is open any more. ${coinsOf(paid.length)}: ${paid.join(' + ')} = ${amount}.` : 'There is nothing to pay, so no coin is needed.', {})
        return paid.length
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    rest, count = amount, 0                      #@ begin
    for coin in reversed(coins):                 #@ next
        while rest >= coin:                      #@ lay
            rest -= coin                         #@ lay
            count += 1                           #@ lay
    return count                                 #@ end
`,
        js: `
function fewestCoins(coins, amount) {
  let rest = amount, count = 0;                  //@ begin
  for (let k = coins.length - 1; k >= 0; k--) {  //@ next
    while (rest >= coins[k]) {                   //@ lay
      rest -= coins[k];                          //@ lay
      count++;                                   //@ lay
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int rest = amount, count = 0;                //@ begin
    for (int k = coins.length - 1; k >= 0; k--) {   //@ next
      while (rest >= coins[k]) {                 //@ lay
        rest -= coins[k];                        //@ lay
        count++;                                 //@ lay
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
  int rest = amount, count = 0;                  //@ begin
  for (int k = (int)coins.size() - 1; k >= 0; k--) {   //@ next
    while (rest >= coins[k]) {                   //@ lay
      rest -= coins[k];                          //@ lay
      count++;                                   //@ lay
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'divide-for-each-coin',
      name: 'Divide instead of counting out',
      time: 'O(k)', space: 'O(1)',
      cost: 'One division for each of the k different coins, no matter how large the amount is.',
      growth: false,
      idea: [
        'Laying down the same coin again and again is a slow way of dividing. How often does a coin of 6 fit into 17? That is 17 divided by 6, rounded down: 2 times.',
        'What stays open is the remainder of this division, 5. With it go on to the next smaller coin.',
      ],
      right: 'It lays down the same coins as the way before, only all of one kind at once: subtracting a number as long as it fits ends with the quotient as the count and the remainder as the rest. The remainder is smaller than the coin, so that one is really finished and never has to be looked at again.',
      use: 'The usual answer for friendly coins. Splitting seconds into hours, minutes and seconds is the same thing with 1, 60 and 3600.',
      views: { table: { type: 'grid', label: 'from the largest coin to the smallest' } },
      *steps({ coins, amount }) {
        const list = [...coins].reverse(), often = list.map(() => ''), left = list.map(() => '')
        let rest = amount, count = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { rest, count }, table: { rows: [list, often, left], left: ['coin', 'times', 'open'], tone } })
        yield draw('begin', `${amount} is open. For each coin, from the largest down: how many times does it fit?`, { now: [[0, 0]] })
        for (let k = 0; k < list.length; k++) {
          const coin = list[k], before = rest
          often[k] = Math.floor(rest / coin)
          count += often[k]
          yield draw('fit', often[k] ? `${coin} fits ${['', 'once', 'twice'][often[k]] ?? `${often[k]} times`} into ${before}, because ${often[k] + 1} · ${coin} = ${(often[k] + 1) * coin} would be too much. That makes ${coinsOf(count)} so far.` : `${coin} is more than ${before}, so it does not fit at all. It stays at ${coinsOf(count)}.`, { now: [[0, k]], good: [[1, k]], ...(k && { pair: [[2, k - 1]] }) })
          rest %= coin
          left[k] = rest
          yield draw('rest', rest ? `${before} - ${often[k]} · ${coin} leaves ${rest}. That is less than ${coin}, so the coin is finished for good.` : `${before} - ${often[k]} · ${coin} leaves 0.${k + 1 < list.length ? ' The smaller coins will not be needed.' : ' Everything is paid.'}`, { now: [[0, k]], good: [[2, k]], pair: [[1, k]] })
        }
        yield draw('end', `Add up how often each coin was used: ${often.join(' + ')} = ${count}.`, { good: often.map((_, k) => [1, k]) })
        return count
      },
      code: {
        python: `
def fewest_coins(coins, amount):
    rest, count = amount, 0                      #@ begin
    for coin in reversed(coins):
        count += rest // coin                    #@ fit
        rest %= coin                             #@ rest
    return count                                 #@ end
`,
        js: `
function fewestCoins(coins, amount) {
  let rest = amount, count = 0;                  //@ begin
  for (let k = coins.length - 1; k >= 0; k--) {
    count += Math.floor(rest / coins[k]);        //@ fit
    rest %= coins[k];                            //@ rest
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestCoins(int[] coins, int amount) {
    int rest = amount, count = 0;                //@ begin
    for (int k = coins.length - 1; k >= 0; k--) {
      count += rest / coins[k];                  //@ fit
      rest %= coins[k];                          //@ rest
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestCoins(const vector<int>& coins, int amount) {
  int rest = amount, count = 0;                  //@ begin
  for (int k = (int)coins.size() - 1; k >= 0; k--) {
    count += rest / coins[k];                    //@ fit
    rest %= coins[k];                            //@ rest
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the coins from the smallest to the largest',
      js: `
function fewestCoins(coins, amount) {
  let rest = amount, count = 0;
  for (const coin of coins) {
    count += Math.floor(rest / coin);
    rest %= coin;
  }
  return count;
}
`,
    },
    {
      name: 'Uses each coin once and pays the rest with ones',
      js: `
function fewestCoins(coins, amount) {
  let rest = amount, count = 0;
  for (const coin of [...coins].reverse()) if (coin <= rest) { rest -= coin; count++; }
  return count + rest;
}
`,
    },
    {
      name: 'Divides the whole amount by every coin',
      js: `
function fewestCoins(coins, amount) {
  return coins.reduce((count, coin) => count + Math.floor(amount / coin), 0);
}
`,
    },
    {
      name: 'Takes the largest coin and pays everything else with ones',
      js: `
function fewestCoins(coins, amount) {
  const top = coins.filter((c) => c <= amount).at(-1) ?? 1;
  return Math.floor(amount / top) + (amount % top);
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the smallest coin', text: 'The list comes sorted from small to large. If you walk through it in this order, the coins of 1 pay everything and nothing is left for the others. Go from the back to the front.', wrong: 'Goes through the coins from the smallest to the largest', shows: { coins: [1, 5], amount: 7 } },
    { title: 'Using a coin only once', text: 'The till has plenty of each coin. After laying one down, look at the same coin again, until it is larger than what is open.', wrong: 'Uses each coin once and pays the rest with ones', shows: { coins: [1, 5], amount: 10 } },
    { title: 'Forgetting the coins in the middle', text: 'After the largest coin the rest is a smaller question of the same kind. It wants the next largest coin, not a handful of ones.', wrong: 'Takes the largest coin and pays everything else with ones', shows: { coins: [1, 3, 9], amount: 13 } },
    { title: 'Not going on with the remainder', text: 'After the coins of 6 only 5 of the 17 are open. Dividing the full 17 by 3 again pays most of it a second time.', wrong: 'Divides the whole amount by every coin', shows: { coins: [1, 2], amount: 3 } },
    { title: 'Using this rule for any coins', text: 'It is only right if the coins fit into each other. With 1, 4 and 6 the amount 8 gets three coins instead of two, and nothing tells you so. Check the coins first, or fill the table.' },
  ],
  questions: [
    { q: 'Which coins are friendly?', a: 'Here: those where each value is a multiple of the next smaller one, such as 1, 5, 10, 50. The rule of the largest coin is also right for some others. 1, 2, 5, 10, 20, 50 works although 2 does not divide 5, but there each set has to be checked on its own.' },
    { q: 'How do I test whether the greedy rule works for a set of coins?', a: 'Compare it with the table for all amounts up to the sum of the two largest coins. If the two ever differ, they differ somewhere below that sum. If they agree up to there, the rule is right for every amount.' },
    { q: 'What if the till has only a few of each coin?', a: 'For friendly coins the rule stays right: take the largest coin as often as it fits, but no more than there are. The smaller question may then have no answer, and if so, the whole amount cannot be paid.' },
    { q: 'What does this have to do with writing numbers?', a: 'With coins of 1, 10, 100 and 1000 the counts are the digits of the amount. Friendly coins are a number system in which the places need not all be ten times as much as the one before, and dividing with remainder reads off its digits.' },
  ],
  related: ['pay-with-the-fewest-coins', 'fill-a-bag-with-parts-of-items'],
}
