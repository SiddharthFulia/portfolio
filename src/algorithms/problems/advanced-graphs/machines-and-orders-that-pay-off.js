const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const orders = (set) => (set.length ? `${set.length > 1 ? 'Orders' : 'Order'} ${list(set)}` : 'No order')
const tinsOf = (needs, set) => [...new Set(set.flatMap((o) => needs[o]))].sort((a, b) => a - b)
const gainOf = ({ pay, needs, prices }, set) => sum(set.map((o) => pay[o])) - sum(tinsOf(needs, set).map((t) => prices[t]))
// Sample 1, so that no two links cross: first the four orders, then the four tins
const SPOTS = { '[[0,1],[0,2,3],[0,1],[3]]': [[1.2, 0], [3.6, 1], [1.2, 2], [3.5, 2.3], [2.4, 1], [0, 1], [4.8, 0.2], [4.8, 1.7]] }
/** Orders and tins as points. At a link stands what the order has paid for the tin, beside a point what is still open. */
const kitchen = ({ pay, needs, prices }) => {
  const m = pay.length, tin = (t) => m + t
  const pos = SPOTS[JSON.stringify(needs)] ?? [...pay.map((_, i) => [1.3 * i, 0]), ...prices.map((_, t) => [1.3 * t + 0.35, 1.7])]
  return (left = pay, still = prices, paid = null, tone = {}, paths = {}) => ({
    nodes: [...upTo(m), ...prices.map((_, t) => `T${t}`)], pos,
    edges: needs.flatMap((tins, o) => tins.map((t) => (paid?.[t][o] ? [o, tin(t), paid[t][o]] : [o, tin(t)]))),
    notes: Object.fromEntries([...left, ...still].map((x, i) => [i, `${x}`])),
    tone: Object.fromEntries(Object.entries(tone).map(([k, { o = [], t = [] }]) => [k, [...o, ...t.map(tin)]])),
    paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map(([o, t]) => [o, tin(t)])])),
  })
}
/** A choice: what is accepted and bought in green, the rest grey. */
const chosen = ({ pay, needs, prices }, set) => {
  const tins = tinsOf(needs, set)
  return { good: { o: set, t: tins }, gone: { o: upTo(pay.length).filter((o) => !set.includes(o)), t: upTo(prices.length).filter((t) => !tins.includes(t)) } }
}
const PLAIN = { type: 'graph', label: 'T: cake tins, small: money and prices' }
const PAID = { type: 'graph', label: 'T: tins, small: still open, at a link: paid' }

export default {
  rank: 17024,
  title: 'Cake orders that pay for their tins',
  known: ['project selection problem', 'maximum-weight closure'],
  also: ['machines and orders that pay off', 'open-pit mining problem', 'project selection with min cut', 'shared costs'],
  level: 'hard',
  sections: ['greedy'],
  parts: { 'advanced-graphs': 'flow-and-cut' },
  tags: ['flow', 'graph', 'maths'],
  topics: ['graphs'],
  about: 'Each cake order brings money but needs tins that have to be bought first. Which orders do you accept so that most is left in the end?',

  task: [
    'A bakery has been asked for several large cakes. Order `i` brings in `pay[i]`, and for it the bakery needs all the tins in `needs[i]`. Orders and tins are both numbered from 0.',
    'None of the tins is there yet. Tin `t` costs `prices[t]`. Once it has been bought, it can be used for **every** order that needs it.',
    'Choose which orders the bakery accepts. It can be all of them, some or none. Return the largest possible gain: the money of the accepted orders minus the prices of the tins they need.',
  ],
  call: {
    name: 'largestGain',
    takes: {
      pay: { type: 'int[]', label: 'What each order brings', min: 1, max: 1000000, least: 1, upTo: 200, most: 5 },
      needs: { type: 'int[][]', label: 'Tins each order needs', min: 0, max: 199, least: 1, upTo: 200, most: 5 },
      prices: { type: 'int[]', label: 'Price of each tin', min: 1, max: 1000000, least: 1, upTo: 200, most: 5 },
    },
    gives: 'int',
    valid({ pay, needs, prices }) {
      if (needs.length !== pay.length) return `There are ${pay.length} orders, so ${pay.length} lists of tins are needed.`
      for (const [o, tins] of needs.entries()) {
        if (tins.some((t) => t >= prices.length)) return `Order ${o} needs a tin that does not exist. The last one is ${prices.length - 1}.`
        if (new Set(tins).size < tins.length) return `Order ${o} names a tin twice.`
      }
    },
  },
  examples: [
    { in: { pay: [10, 9, 8, 5], needs: [[0, 1], [0, 2, 3], [0, 1], [3]], prices: [12, 5, 10, 2] }, out: 4, why: 'Accept orders 0, 2 and 3. They bring 10 + 8 + 5 = 23, and tins 0, 1 and 3 cost 12 + 5 + 2 = 19.' },
    { in: { pay: [3, 6], needs: [[0], [1, 0]], prices: [7, 4] }, out: 0, why: 'Not even both orders together pay for the tins. So the bakery accepts none and gains nothing.' },
    { in: { pay: [4, 11, 2], needs: [[1], [1], []], prices: [20, 9] }, out: 8, why: 'All three are worth it: 17 in all, and only tin 1 is bought. Order 2 needs no tin.' },
  ],
  limits: [
    { is: '1 to 200 orders', so: 'There are 2 to the power of 200 choices of orders, far too many to try.' },
    { is: '1 to 200 tins', so: 'An order can need all of them, so there can be 40,000 links between orders and tins. A few hundred searches over all of them are no problem.' },
    { is: 'Every amount from 1 to 1,000,000', so: 'All orders together bring 200 million at most, which fits into 32 bits. Counting single coins would take too long.' },
  ],
  hints: [
    'Two orders that are not worth it on their own can be worth it together if they share a dear tin. So you cannot decide order by order.',
    'Let the orders pay for the tins together: each one may give something to any of its tins, as long as it has money. What does it mean if an order has money left and all its tins are paid for?',
    'Sometimes a tin was paid for by an order that could have given its money to another tin. Then the payments have to be moved. Look for a way from an order with money to a tin that is still open, and let it go back over payments that were already made.',
  ],
  asks: {
    views: { kitchen: PLAIN },
    *steps(input) {
      const draw = kitchen(input)
      yield { say: 'Four orders and four tins, each tin with a T. Order 0 brings 10 and needs the tins 0 and 1, which cost 12 and 5.', kitchen: draw(undefined, undefined, null, { now: { o: [0] }, pair: { t: [0, 1] } }) }
      yield { say: 'On its own it is not worth it: 10 − 17 = −7. Order 2 needs the same two tins: 8 − 17 = −9.', kitchen: draw(undefined, undefined, null, { bad: { o: [0, 2] }, pair: { t: [0, 1] } }) }
      yield { say: 'Together the two bring 18, and the tins are bought only once. That leaves 18 − 17 = 1.', kitchen: draw(undefined, undefined, null, chosen(input, [0, 2])) }
      yield { say: 'Order 3 adds 5 and costs a tin for 2. Order 1 would bring 9 and still need tin 2 for 10. So the best gain is 1 + 3 = 4.', kitchen: draw(undefined, undefined, null, chosen(input, [0, 2, 3])) }
    },
  },
  hidden: [
    { name: 'A single order that pays', in: { pay: [9], needs: [[1]], prices: [50, 3] }, breaks: 'Buying every tin there is. Nobody needs the dear one.', catches: ['Accepts every order and buys every tin'] },
    { name: 'Nothing is worth it', in: { pay: [3, 4], needs: [[0], [1]], prices: [5, 9] }, breaks: 'Giving back a loss. Nobody has to accept anything, so the gain is never below 0.', catches: ['Accepts every order and buys every tin'] },
    { name: 'Only together', in: { pay: [6, 6, 6], needs: [[0], [0], [0]], prices: [15] }, breaks: 'Looking at the orders one by one. None of them pays for the tin, not even two do, but three leave something over.', catches: ['Buys the tins for each order again', 'Goes through the orders once', 'Goes on until no single order pays'] },
    { name: 'One carries the other', in: { pay: [4, 20], needs: [[0], [0]], prices: [10] }, breaks: 'Deciding in the order of the list. Order 0 becomes worth it only after order 1 has paid for the tin.', catches: ['Goes through the orders once', 'Buys the tins for each order again'] },
    { name: 'A payment has to move', in: { pay: [5, 5], needs: [[0, 1], [0]], prices: [5, 5] }, breaks: 'Leaving payments where they are. Order 0 pays for tin 0, then order 1 finds it paid for and seems to gain 5.', catches: ['Never moves a payment'] },
    { name: 'A payment moves twice', in: { pay: [4, 4, 7], needs: [[0, 1], [1, 2], [0]], prices: [4, 4, 6] }, breaks: 'Moving a payment only if its order has another open tin itself. Here order 2 pushes order 0, and order 0 pushes order 1.', catches: ['Never moves a payment', 'Moves a payment only once'] },
    { name: 'Exactly as much as it costs', in: { pay: [4, 3, 1], needs: [[0], [0], []], prices: [7] }, breaks: 'Losing the order that needs no tin. The other two bring just what their tin costs.', catches: ['Never looks at orders without tins'] },
    { name: 'One dear tin for two groups', in: { pay: [8, 3, 9, 2], needs: [[0, 1], [1], [0, 2], [2, 3]], prices: [10, 4, 3, 9] }, breaks: 'Accepting everything as soon as the whole is worth it. Without the last order more is left.', catches: ['Accepts every order and buys every tin', 'Goes through the orders once'] },
    { name: 'The largest and the smallest amounts', in: { pay: [1000000, 1], needs: [[0], [1]], prices: [1, 1000000] }, breaks: 'Paying coin by coin, or putting good and bad orders into one pot. Only the first one is worth it.', catches: ['Accepts every order and buys every tin'] },
    { name: 'Middle size, by chance', size: 60, make: 'random', breaks: 'Trying every choice. 60 orders already have more than a quintillion of them.', catches: ['try-every-choice'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Trying every choice, or deciding order by order. Many orders are worth it only with others.', catches: ['try-every-choice', 'Never moves a payment', 'Moves a payment only once'] },
    { name: 'Largest size, everybody needs a lot', size: 200, make: (r, n) => crowded(r, n), breaks: 'Trying every choice. Each order needs about half of all tins, so there are 20,000 links.', catches: ['try-every-choice', 'Buys the tins for each order again'] },
    { name: 'Largest size, one long row', size: 200, make: (r, n) => row(n), want: ({ pay }) => pay.length - Math.max(1, pay.length >> 1), breaks: 'Moving a payment only to a tin beside it. Here it has to go through a row of 100 tins until one is open.', catches: ['try-every-choice', 'Never moves a payment', 'Moves a payment only once'] },
  ],
  random(r, n) {
    const m = n ?? r.int(1, 5), k = n ?? r.int(1, 4), top = n ? 1000000 : 12, most = n ? 5 : 3
    const needs = r.list(m, () => r.shuffle(upTo(k)).slice(0, r.int(n ? 1 : 0, Math.min(k, most)))), prices = r.list(k, () => r.int(1, top))
    return { pay: needs.map(() => r.int(1, top)), needs, prices }
  },
  worst: (n) => row(n),

  approaches: [
    {
      id: 'try-every-choice',
      name: 'Try every choice of orders',
      time: 'O(2ᵐ · t)', space: 'O(m + t)',
      growth: false,
      cost: 'm is the number of orders, t the number of tins. Every order can be accepted or not, which doubles the number of choices. With 30 orders there are more than a billion.',
      idea: [
        'Go through the orders one after the other and decide each time: without it or with it. At the end of the list one choice is complete, and its gain is compared with the best one so far.',
        'For each tin, count how many accepted orders use it. Only the first one pays its price. When you go back and take an order out again, lower the counts.',
      ],
      right: 'Every set of orders comes up exactly once. Its tins are counted once each, however many orders use them, so its gain is right. The empty set is among them, so the result is never below 0.',
      use: 'Up to about 20 orders, and to check a faster program.',
      views: { kitchen: PLAIN },
      *steps(input) {
        const { pay } = input, m = pay.length, draw = kitchen(input)
        let best = 0, seen = 0, old = 0
        for (let code = 0; code < 2 ** m; code++) {
          const set = upTo(m).filter((o) => (code >> (m - 1 - o)) & 1), gain = gainOf(input, set), tins = tinsOf(input.needs, set), cost = sum(tins.map((t) => input.prices[t]))
          seen++
          if (code && gain <= best) continue
          const skipped = seen - old - 1
          old = seen
          best = gain
          yield { at: 'best', say: set.length ? `${skipped > 1 ? `${skipped} choices were no better. ` : skipped ? 'One choice was no better. ' : ''}${orders(set)}: ${sum(set.map((o) => pay[o]))} minus ${tins.length ? `${cost} for ${tins.length > 1 ? 'the tins' : 'tin'} ${list(tins)}` : 'nothing'}. The best gain is ${gain} now.` : 'The first choice is to accept nothing. Then the gain is 0.', vars: { best }, kitchen: draw(undefined, undefined, null, chosen(input, set)) }
        }
        yield { at: 'end', say: `All ${seen} choices have been seen. The largest gain is ${best}.`, vars: { best }, kitchen: draw() }
        return best
      },
      code: {
        python: `
def largest_gain(pay, needs, prices):
    users = [0] * len(prices)
    best = 0

    def choose(order, gain):
        nonlocal best
        if order == len(pay):
            best = max(best, gain)             #@ best
            return
        choose(order + 1, gain)

        gain += pay[order]
        for tin in needs[order]:
            if users[tin] == 0:
                gain -= prices[tin]
            users[tin] += 1
        choose(order + 1, gain)
        for tin in needs[order]:
            users[tin] -= 1

    choose(0, 0)
    return best                                #@ end
`,
        js: `
function largestGain(pay, needs, prices) {
  const users = Array(prices.length).fill(0);
  let best = 0;

  function choose(order, gain) {
    if (order === pay.length) {
      best = Math.max(best, gain);             //@ best
      return;
    }
    choose(order + 1, gain);

    gain += pay[order];
    for (const tin of needs[order]) {
      if (users[tin]++ === 0) gain -= prices[tin];
    }
    choose(order + 1, gain);
    for (const tin of needs[order]) users[tin]--;
  }

  choose(0, 0);
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int best;
  static int[] users;

  static void choose(int[] pay, int[][] needs, int[] prices, int order, int gain) {
    if (order == pay.length) {
      best = Math.max(best, gain);             //@ best
      return;
    }
    choose(pay, needs, prices, order + 1, gain);

    gain += pay[order];
    for (int tin : needs[order]) {
      if (users[tin]++ == 0) gain -= prices[tin];
    }
    choose(pay, needs, prices, order + 1, gain);
    for (int tin : needs[order]) users[tin]--;
  }

  static int largestGain(int[] pay, int[][] needs, int[] prices) {
    best = 0;
    users = new int[prices.length];
    choose(pay, needs, prices, 0, 0);
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Bakery {
  const vector<int>& pay;
  const vector<vector<int>>& needs;
  const vector<int>& prices;
  vector<int> users;
  int best = 0;

  void choose(int order, int gain) {
    if (order == (int)pay.size()) {
      best = max(best, gain);                  //@ best
      return;
    }
    choose(order + 1, gain);

    gain += pay[order];
    for (int tin : needs[order]) {
      if (users[tin]++ == 0) gain -= prices[tin];
    }
    choose(order + 1, gain);
    for (int tin : needs[order]) users[tin]--;
  }
};

int largestGain(const vector<int>& pay, const vector<vector<int>>& needs,
                const vector<int>& prices) {
  Bakery bakery{pay, needs, prices, vector<int>(prices.size())};
  bakery.choose(0, 0);
  return bakery.best;                          //@ end
}
`,
      },
    },
    {
      id: 'pay-together',
      name: 'Let the orders pay for the tins together',
      time: 'O(s · m · t)', space: 'O(m · t)',
      growth: false,
      cost: 's is the number of searches. Each one looks at every order and every tin once at most, which is 40,000 pairs. Usually a few hundred searches are enough, and how large the amounts are does not matter.',
      idea: [
        'Give every order its money and let it pay for its tins, as much as it can. The price of a tin may be shared by several orders in any way.',
        'If all tins of an order are paid for, it may still be able to get rid of its money: it takes over a part of what another order has paid for one of these tins, and that order pays for a different tin instead. This can go on through several orders. Search for the shortest such way to a tin that is still open.',
        'If there is no way any more, the money stays with the order. What all orders have left in the end is the **gain**.',
      ],
      right: [
        'More is not possible. Take any choice of orders. Its tins cost at least what these orders have paid for them. So its gain is at most what these orders have left, and that is at most what all have left.',
        'And it can be reached. Take the orders with money left and everybody their searches got to. All tins of this group are paid for, or a search would have ended there. And only orders of the group have paid for them, because whoever has paid for a tin is reached from it. So the group buys its tins, and what remains is all the money that is left.',
      ],
      use: 'Whenever things bring money and share their costs: machines for orders, software for projects, lifts for mines. In books the same picture is called the cheapest cut in a network.',
      views: { kitchen: PAID },
      *steps(input) {
        const { pay, needs, prices } = input, draw = kitchen(input), left = [...pay], still = [...prices], paid = prices.map(() => pay.map(() => 0)), stuck = new Set()
        yield { at: 'begin', say: 'Every order holds its money, and every tin shows its price. Now the orders pay for the tins together.', kitchen: draw(left, still, paid) }
        for (let start = 0; start < pay.length; start++) {
          while (left[start] > 0) {
            const { goal, came, via } = find({ needs, still, paid }, start)
            if (goal < 0) {
              const group = upTo(pay.length).filter((o) => via[o] !== -2), tins = upTo(prices.length).filter((t) => came[t] >= 0)
              group.forEach((o) => stuck.add(o))
              yield { at: 'stuck', say: tins.length ? `Order ${start} still has ${left[start]}. It can only get to ${tins.length > 1 ? 'the tins' : 'tin'} ${list(tins)}, and ${tins.length > 1 ? 'all of them are' : 'this one is'} paid for. So this money stays.` : `Order ${start} needs no tin at all. It keeps its ${left[start]}.`, vars: { start }, kitchen: draw(left, still, paid, { good: { o: group, t: tins } }) }
              break
            }
            const way = []
            for (let t = goal; t >= 0; t = via[came[t]]) way.unshift([came[t], t])
            const amount = Math.min(left[start], still[goal], ...way.slice(1).map(([o]) => paid[via[o]][o]))
            left[start] -= amount
            still[goal] -= amount
            for (const [o, t] of way) { paid[t][o] += amount; if (via[o] >= 0) paid[via[o]][o] -= amount }
            const done = still[goal] ? ` ${still[goal]} ${still[goal] > 1 ? 'are' : 'is'} still open there.` : ` Tin ${goal} is paid for now.`
            const moves = way.slice(1).map(([o, t]) => `${o} pays ${amount} for tin ${t} instead of tin ${via[o]}`)
            yield { at: way.length > 1 ? ['pay', 'move'] : 'pay', say: way.length > 1 ? `All tins of order ${start} are paid for. So it takes over ${amount} at tin ${way[0][1]}, and order ${moves.slice(0, 2).join(', order ')}${moves.length > 2 ? ', and so on' : ''}.${moves.length < 2 ? done : ''}` : `Order ${start} pays ${amount} for tin ${goal}.${done}`, vars: { start, amount }, kitchen: draw(left, still, paid, { now: { o: [start] }, pair: { t: [goal] } }, { good: way, ...(way.length > 1 ? { bad: way.slice(1).map(([o]) => [o, via[o]]).filter(([o, t]) => !way.some((w) => w[0] === o && w[1] === t)) } : {}) }) }
          }
        }
        const gain = sum(left), rest = left.filter((x) => x), set = [...stuck].sort((a, b) => a - b)
        yield { at: 'end', say: gain ? `${rest.length > 1 ? `${rest.join(' + ')} = ${gain} are left` : `${gain} ${gain > 1 ? 'are' : 'is'} left`}, and that is the gain. Accept ${list(set)}: whoever kept money, and everybody reached from there.` : 'Nobody has anything left. No choice of orders brings a gain.', vars: {}, kitchen: draw(left, still, paid, chosen(input, set)) }
        return gain
      },
      code: {
        python: `
def largest_gain(pay, needs, prices):
    left, still = pay[:], prices[:]
    paid = [[0] * len(pay) for _ in prices]    # paid[tin][order]

    def find(start):
        came, via = [-1] * len(prices), [-2] * len(pay)
        via[start] = -1
        queue = [start]
        for order in queue:
            for tin in needs[order]:
                if came[tin] >= 0:
                    continue
                came[tin] = order
                if still[tin] > 0:
                    return tin, came, via
                for other, part in enumerate(paid[tin]):
                    if part > 0 and via[other] == -2:
                        via[other] = tin       # may take its money back from here
                        queue.append(other)
        return -1, came, via

    for start in range(len(pay)):              #@ begin
        while left[start] > 0:
            goal, came, via = find(start)
            if goal < 0:
                break                          #@ stuck
            amount, tin = min(left[start], still[goal]), goal
            while via[came[tin]] >= 0:
                order, tin = came[tin], via[came[tin]]
                amount = min(amount, paid[tin][order])
            left[start] -= amount              #@ pay
            still[goal] -= amount              #@ pay
            tin = goal
            while tin >= 0:
                order = came[tin]
                paid[tin][order] += amount     #@ pay
                tin = via[order]
                if tin >= 0:
                    paid[tin][order] -= amount   #@ move
    return sum(left)                           #@ end
`,
        js: `
function largestGain(pay, needs, prices) {
  const left = [...pay], still = [...prices];
  const paid = prices.map(() => pay.map(() => 0));   // paid[tin][order]

  function find(start) {
    const came = prices.map(() => -1), via = pay.map(() => -2);
    via[start] = -1;
    const queue = [start];
    for (const order of queue) {
      for (const tin of needs[order]) {
        if (came[tin] >= 0) continue;
        came[tin] = order;
        if (still[tin] > 0) return { goal: tin, came, via };
        for (let other = 0; other < pay.length; other++) {
          if (paid[tin][other] === 0 || via[other] !== -2) continue;
          via[other] = tin;                    // may take its money back from here
          queue.push(other);
        }
      }
    }
    return { goal: -1, came, via };
  }

  for (let start = 0; start < pay.length; start++) {   //@ begin
    while (left[start] > 0) {
      const { goal, came, via } = find(start);
      if (goal < 0) break;                     //@ stuck
      let amount = Math.min(left[start], still[goal]);
      for (let tin = goal; via[came[tin]] >= 0; tin = via[came[tin]]) {
        amount = Math.min(amount, paid[via[came[tin]]][came[tin]]);
      }
      left[start] -= amount;                   //@ pay
      still[goal] -= amount;                   //@ pay
      for (let tin = goal; tin >= 0; ) {
        const order = came[tin];
        paid[tin][order] += amount;            //@ pay
        tin = via[order];
        if (tin >= 0) paid[tin][order] -= amount;   //@ move
      }
    }
  }
  return left.reduce((a, b) => a + b, 0);      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] came, via, still;
  static int[][] paid;                         // paid[tin][order]

  static int find(int[][] needs, int start) {
    Arrays.fill(came, -1);
    Arrays.fill(via, -2);
    via[start] = -1;
    int[] queue = new int[via.length];
    queue[0] = start;
    for (int head = 0, end = 1; head < end; head++) {
      int order = queue[head];
      for (int tin : needs[order]) {
        if (came[tin] >= 0) continue;
        came[tin] = order;
        if (still[tin] > 0) return tin;
        for (int other = 0; other < via.length; other++) {
          if (paid[tin][other] == 0 || via[other] != -2) continue;
          via[other] = tin;                    // may take its money back from here
          queue[end++] = other;
        }
      }
    }
    return -1;
  }

  static int largestGain(int[] pay, int[][] needs, int[] prices) {
    int[] left = pay.clone();
    still = prices.clone();
    came = new int[prices.length];
    via = new int[pay.length];
    paid = new int[prices.length][pay.length];

    for (int start = 0; start < pay.length; start++) {   //@ begin
      while (left[start] > 0) {
        int goal = find(needs, start);
        if (goal < 0) break;                   //@ stuck
        int amount = Math.min(left[start], still[goal]);
        for (int tin = goal; via[came[tin]] >= 0; tin = via[came[tin]]) {
          amount = Math.min(amount, paid[via[came[tin]]][came[tin]]);
        }
        left[start] -= amount;                 //@ pay
        still[goal] -= amount;                 //@ pay
        for (int tin = goal; tin >= 0; ) {
          int order = came[tin];
          paid[tin][order] += amount;          //@ pay
          tin = via[order];
          if (tin >= 0) paid[tin][order] -= amount;   //@ move
        }
      }
    }
    return Arrays.stream(left).sum();          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

struct Bakery {
  const vector<vector<int>>& needs;
  vector<int> still, came, via;
  vector<vector<int>> paid;                    // paid[tin][order]

  int find(int start) {
    fill(came.begin(), came.end(), -1);
    fill(via.begin(), via.end(), -2);
    via[start] = -1;
    vector<int> queue = {start};
    for (size_t head = 0; head < queue.size(); head++) {
      int order = queue[head];
      for (int tin : needs[order]) {
        if (came[tin] >= 0) continue;
        came[tin] = order;
        if (still[tin] > 0) return tin;
        for (int other = 0; other < (int)via.size(); other++) {
          if (paid[tin][other] == 0 || via[other] != -2) continue;
          via[other] = tin;                    // may take its money back from here
          queue.push_back(other);
        }
      }
    }
    return -1;
  }
};

int largestGain(const vector<int>& pay, const vector<vector<int>>& needs,
                const vector<int>& prices) {
  int m = pay.size(), t = prices.size();
  vector<int> left = pay;
  Bakery bakery{needs, prices, vector<int>(t), vector<int>(m), {}};
  bakery.paid.assign(t, vector<int>(m, 0));
  auto& [_, still, came, via, paid] = bakery;

  for (int start = 0; start < m; start++) {    //@ begin
    while (left[start] > 0) {
      int goal = bakery.find(start);
      if (goal < 0) break;                     //@ stuck
      int amount = min(left[start], still[goal]);
      for (int tin = goal; via[came[tin]] >= 0; tin = via[came[tin]]) {
        amount = min(amount, paid[via[came[tin]]][came[tin]]);
      }
      left[start] -= amount;                   //@ pay
      still[goal] -= amount;                   //@ pay
      for (int tin = goal; tin >= 0; ) {
        int order = came[tin];
        paid[tin][order] += amount;            //@ pay
        tin = via[order];
        if (tin >= 0) paid[tin][order] -= amount;   //@ move
      }
    }
  }
  return accumulate(left.begin(), left.end(), 0);   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Goes through the orders once', js: `
function largestGain(pay, needs, prices) {
  const bought = new Set();
  let gain = 0;
  pay.forEach((money, order) => {
    const missing = needs[order].filter((t) => !bought.has(t));
    const cost = missing.reduce((s, t) => s + prices[t], 0);
    if (money < cost) return;
    gain += money - cost;
    missing.forEach((t) => bought.add(t));
  });
  return gain;
}
` },
    { name: 'Goes on until no single order pays', js: `
function largestGain(pay, needs, prices) {
  const bought = new Set(), taken = new Set();
  let gain = 0;
  for (let more = true; more; ) {
    more = false;
    pay.forEach((money, order) => {
      if (taken.has(order)) return;
      const missing = needs[order].filter((t) => !bought.has(t));
      const cost = missing.reduce((s, t) => s + prices[t], 0);
      if (money < cost) return;
      gain += money - cost;
      taken.add(order);
      more = true;
      missing.forEach((t) => bought.add(t));
    });
  }
  return gain;
}
` },
    { name: 'Buys the tins for each order again', js: `
function largestGain(pay, needs, prices) {
  return pay.reduce((gain, money, order) => gain + Math.max(0, money - needs[order].reduce((s, t) => s + prices[t], 0)), 0);
}
` },
    { name: 'Accepts every order and buys every tin', js: `
function largestGain(pay, needs, prices) {
  return pay.reduce((a, b) => a + b, 0) - prices.reduce((a, b) => a + b, 0);
}
` },
    { name: 'Never moves a payment', js: payTogether('0') },
    { name: 'Moves a payment only once', js: payTogether('1') },
    { name: 'Never looks at orders without tins', js: payTogether('Infinity', 'needs[start].length > 0') },
  ],
  mistakes: [
    { title: 'Deciding order by order', text: 'An order that loses money on its own can bring a gain with another one, because they share a tin. Going through the list again and again does not help either if both are needed from the start.', wrong: 'Goes on until no single order pays', shows: { pay: [5, 5], needs: [[0], [0]], prices: [8] } },
    { title: 'Paying for a shared tin twice', text: 'The price belongs to the tin, not to the order. If two orders use it, it counts once.', wrong: 'Buys the tins for each order again', shows: { pay: [9, 9], needs: [[0], [0]], prices: [6] } },
    { title: 'Leaving a payment where it is', text: 'The first order pays for some tin, and perhaps for the one that the next order needs as well. Then the second one seems to have money left although another tin is still open. Payments have to be able to move.', wrong: 'Never moves a payment', shows: { pay: [4, 6], needs: [[0, 1], [0]], prices: [4, 9] } },
    { title: 'Adding single coins', text: 'If every search moves only one coin, there can be 200 million searches. Always move as much as the way allows: what the order has, what the tin still costs, and the smallest payment on the way.' },
  ],
  questions: [
    { q: 'Where is the cut in the network?', a: 'Draw a start with a link to every order, as wide as its money, and a goal with a link from every tin, as wide as its price. Between orders and tins the links have no limit. Each order is cut off at the start or its tins are cut off at the goal. The cheapest cut is what you lose, and the gain is all the money minus this cut.' },
    { q: 'Why must the links in the middle have no limit?', a: 'A cut through such a link would mean to accept the order but not to buy its tin. With an endless price this never becomes the cheapest cut. In the program this shows in one place: an order may pay any amount for each of its tins.' },
    { q: 'Which orders should be accepted?', a: 'Search once more from every order that still has money. All orders you get to are accepted. If several choices are equally good, this is the smallest of them.' },
    { q: 'What if an order needs another order first?', a: 'Then the same method still works. Draw a link without a limit from the one to the other. In general you look for a group in which every arrow that leaves a member ends at a member again.' },
  ],
  related: ['cheapest-roads-to-close', 'how-much-flows-through', 'most-pairs-between-two-sides', 'grow-the-budget-with-the-best-projects'],
}

// From an order with money to a tin that is still open. via[o] is the tin from which order o could take money back.
function find({ needs, still, paid }, start) {
  const came = still.map(() => -1), via = needs.map(() => -2), queue = [start]
  via[start] = -1
  for (const o of queue) for (const t of needs[o]) {
    if (came[t] >= 0) continue
    came[t] = o
    if (still[t] > 0) return { goal: t, came, via }
    paid[t].forEach((part, other) => { if (part > 0 && via[other] === -2) { via[other] = t; queue.push(other) } })
  }
  return { goal: -1, came, via }
}
// Everybody needs about half of all tins, and all together have a little more money than the tins cost
function crowded(r, n) {
  const needs = r.list(n, () => upTo(n).filter(() => r.int(0, 1)))
  return { pay: needs.map(() => r.int(1, 1000000)), needs, prices: r.list(n, () => r.int(1, 950000)) }
}
// Half of the orders form a row, each with two tins side by side. The others all need the first tin, and only the last tin is open in the end.
function row(n) {
  const half = Math.max(1, n >> 1), rest = n - half
  return { pay: [...upTo(half).map(() => 1000), ...upTo(rest).map(() => 2)], needs: [...upTo(half).map((i) => (i < half - 1 ? [i, i + 1] : [i])), ...upTo(rest).map(() => [0])], prices: upTo(half).map((t) => (t < half - 1 ? 1000 : 1000 + rest)) }
}
// The quick way with a limit for how often a payment can move, for the answers that are wrong
function payTogether(moves, also = 'true') {
  return `
function largestGain(pay, needs, prices) {
  const left = [...pay], still = [...prices], paid = prices.map(() => pay.map(() => 0));
  function find(start) {
    const came = prices.map(() => -1), via = pay.map(() => -2), deep = pay.map(() => 0), queue = [start];
    via[start] = -1;
    for (const o of queue) for (const t of needs[o]) {
      if (came[t] >= 0) continue;
      came[t] = o;
      if (still[t] > 0) return { goal: t, came, via };
      if (deep[o] >= ${moves}) continue;
      paid[t].forEach((part, other) => { if (part > 0 && via[other] === -2) { via[other] = t; deep[other] = deep[o] + 1; queue.push(other); } });
    }
    return { goal: -1, came, via };
  }
  let gain = 0;
  for (let start = 0; start < pay.length; start++) {
    while (left[start] > 0) {
      const { goal, came, via } = find(start);
      if (goal < 0) break;
      let amount = Math.min(left[start], still[goal]);
      for (let t = goal; via[came[t]] >= 0; t = via[came[t]]) amount = Math.min(amount, paid[via[came[t]]][came[t]]);
      left[start] -= amount; still[goal] -= amount;
      for (let t = goal; t >= 0; ) { const o = came[t]; paid[t][o] += amount; t = via[o]; if (t >= 0) paid[t][o] -= amount; }
    }
    if (${also}) gain += left[start];
  }
  return gain;
}
`
}
