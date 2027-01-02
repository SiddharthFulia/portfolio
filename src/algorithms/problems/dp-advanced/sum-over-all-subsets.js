const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const TOPPINGS = 'ANS', FULL = ['apple', 'nuts', 'sugar']
const has = (set, k) => (set >> k & 1) === 1
const inside = (part, set) => (part & set) === part
const nameOf = (set) => [...TOPPINGS].filter((_, k) => has(set, k)).join('') || 'plain'
const partsOf = (n, set) => upTo(n).filter((p) => inside(p, set)).reverse()
const sumsOf = (orders) => orders.map((_, set) => orders.reduce((sum, x, p) => (inside(p, set) ? sum + x : sum), 0))
// The cube: apple leads to the right, nuts lead up, sugar leads to the back. Each edge adds one topping.
const CORNERS = upTo(8).map((p) => [has(p, 0) + 0.45 * has(p, 2), 1 - has(p, 1) - 0.35 * has(p, 2)])
const edges = (n, k = null) => upTo(3).filter((q) => k === null || q === k).flatMap((q) => upTo(n).filter((p) => !has(p, q) && p + 2 ** q < n).map((p) => [p, p + 2 ** q]))
const CUBE = { type: 'graph', label: 'a corner for each selection', directed: true }
const cube = (values, tone = {}, paths = {}) => ({ nodes: values, edges: edges(values.length), pos: CORNERS.slice(0, values.length), notes: Object.fromEntries(values.map((_, p) => [p, nameOf(p)])), tone, paths })
const ROW = { type: 'grid', label: 'orders you could have made' }
const row = (cells, tone = {}) => ({ rows: [cells], top: cells.map((_, p) => nameOf(p)), tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map((p) => [0, p])])) })

export default {
  rank: 749,
  title: 'Sums over all subsets',
  known: ['sum over subsets', 'zeta transform'],
  also: ['SOS dp', 'subset sum convolution first step', 'sum of all submasks for every mask'],
  level: 'hard',
  sections: ['bits'],
  tags: ['dynamic programming', 'bitmask', 'prefix sums', 'bit tricks'],
  topics: [],
  about: 'A stand sells crêpes with toppings. For every selection of toppings you could take along: how many of yesterday\'s orders would be possible?',

  task: [
    'You sell crêpes on a market and know how often each combination of toppings was ordered yesterday. Every topping has a value: the first one 1, the next one 2, then 4, 8 and so on. The number of a combination is the sum of its toppings. With apple 1, nuts 2 and sugar 4, apple and sugar make 5, and a plain crêpe is 0. `orders[p]` says how many guests wanted exactly the combination p.',
    'You cannot carry all toppings today. For each selection that you could take along, work out how many of yesterday\'s orders you could have made with it. An order is possible if all of its toppings are there, and a plain crêpe is always possible. Return a list with these sums, numbered in the same way.',
  ],
  call: {
    name: 'possibleOrders',
    takes: { orders: { type: 'int[]', label: 'Orders of each combination', min: 0, max: 1000, least: 1, upTo: 32768, most: 8 } },
    gives: 'int[]',
    valid: ({ orders }) => (Number.isInteger(Math.log2(orders.length)) ? undefined : 'Orders: b toppings make 2 · 2 · 2 … combinations, so there have to be 1, 2, 4, 8 … numbers.'),
  },
  examples: [
    { in: { orders: [2, 5, 3, 1, 6, 0, 1, 4] }, out: [2, 7, 5, 11, 8, 13, 12, 22], why: 'With apple and nuts, number 3, you can make the plain ones, those with apple, those with nuts and those with both: 2 + 5 + 3 + 1 = 11. With all three toppings every order is possible.' },
    { in: { orders: [4, 1, 7, 3] }, out: [4, 5, 11, 15], why: 'Two toppings. Number 2 is the second topping alone, so 4 + 7. The guest who wanted only the first one goes without.' },
    { in: { orders: [0, 0, 0, 0, 0, 0, 0, 9] }, out: [0, 0, 0, 0, 0, 0, 0, 9], why: 'Everybody wanted all three toppings. If one is missing, no order is possible.' },
    { in: { orders: [6] }, out: [6], why: 'No toppings at all. There is only the plain crêpe.' },
  ],
  limits: [
    { is: '1 to 32,768 combinations, always a power of two', so: '32,768 is 2¹⁵, so there are up to 15 toppings. Comparing each selection with each order would be a billion looks.' },
    { is: 'Each combination was ordered 0 to 1,000 times', so: 'So no sum is larger than 32,768,000, and 32 bits are enough.' },
  ],
  hints: [
    'When can an order p be made from a selection s? Write both numbers as rows of ones and zeros, with a column for each topping.',
    'Say you know the sum for taking only the apple along, and the sum for taking nothing. Which part of the sum for apple and nuts is in there already?',
    'Allow only one thing at first: the apple may be left out of a crêpe. Which sums change, and by how much? Then allow the same for the next topping.',
  ],
  asks: {
    views: { cube: CUBE, sums: ROW },
    *steps({ orders }) {
      const n = orders.length, sums = sumsOf(orders), blank = orders.map(() => ''), only = (...sets) => blank.map((_, p) => (sets.includes(p) ? sums[p] : ''))
      yield { say: 'A is apple, N is nuts, S is sugar. Each corner is a combination, and the number in it says how often it was ordered yesterday.', cube: cube(orders), sums: row(blank) }
      yield { say: 'You take along apple and nuts. Then you can make AN, A, N and plain crêpes: 1 + 5 + 3 + 2 = 11 orders.', cube: cube(orders, { good: partsOf(n, 3) }), sums: row(only(3), { good: [3] }) }
      yield { say: 'The 6 guests who wanted only sugar go without. So do all who wanted sugar and something else.', cube: cube(orders, { good: partsOf(n, 3), bad: [4, 5, 6, 7] }), sums: row(only(3)) }
      yield { say: 'With apple and sugar it is 0 + 5 + 6 + 2 = 13. A crêpe with apple only is possible too, because nobody has to use all toppings.', cube: cube(orders, { good: partsOf(n, 5) }), sums: row(only(3, 5), { good: [5] }) }
      yield { say: 'Return the sum for each selection, in the order of their numbers: plain 0, A 1, N 2, AN 3, S 4, AS 5, NS 6 and ANS 7.', cube: cube(orders), sums: row(sums, { good: upTo(n) }) }
    },
  },
  hidden: [
    { name: 'One topping', in: { orders: [3, 8] }, breaks: 'Code that forgets the orders with exactly these toppings.', catches: ['Forgets the orders with exactly these toppings'] },
    { name: 'Everybody wants it plain', in: { orders: [5, 0, 0, 0] }, breaks: 'Code that goes through all toppings for each selection, not the other way round.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Forgets the orders with exactly these toppings'] },
    { name: 'Each combination once', in: { orders: upTo(16).map(() => 1) }, breaks: 'Code that adds all orders with a smaller number.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'Nobody came', in: { orders: [0, 0, 0, 0] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only single toppings', in: { orders: [0, 1, 10, 0, 100, 0, 0, 0] }, breaks: 'Code that adds only the orders with one topping less.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'As many as possible', in: { orders: [1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000] }, breaks: 'Code that adds all orders with a smaller number.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'Two toppings that never meet', in: { orders: [1, 2, 0, 0, 4, 0, 0, 0] }, breaks: 'Code that goes through all toppings for each selection, not the other way round.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'Four toppings, all different', in: { orders: upTo(16).map((p) => (p * 7 + 3) % 17) }, breaks: 'Code that adds only the orders with one topping less, or that forgets the orders with exactly these toppings.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'Five toppings', in: { orders: upTo(32).map((p) => (p * p + 5) % 23) }, breaks: 'Code that adds all orders with a smaller number.', catches: ['Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'] },
    { name: 'Random, size 32,768', size: 32768, make: 'random', breaks: 'Ways that are right but too slow. “Check every order for every selection” runs out of time here in Python.', catches: ['every-order-for-every-selection: python', 'Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'], near: ['every-order-for-every-selection: java, cpp'] },
    { name: 'Hardest, size 32,768', size: 32768, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Check every order for every selection” runs out of time here in Python.', catches: ['every-order-for-every-selection: python', 'Goes through all toppings for each selection, not the other way round', 'Adds only the orders with one topping less', 'Adds all orders with a smaller number', 'Forgets the orders with exactly these toppings'], near: ['every-order-for-every-selection: java, cpp'] },
  ],
  random: (r, n) => { const size = n ? 2 ** Math.floor(Math.log2(n)) : r.pick([2, 4, 4, 8, 8]); return { orders: r.ints(size, 0, n ? 1000 : 9) } },
  worst: (n) => ({ orders: upTo(2 ** Math.floor(Math.log2(n))).map((p) => (p * 37 + 11) % 1001) }),

  approaches: [
    {
      id: 'every-order-for-every-selection',
      name: 'Check every order for every selection',
      time: 'O(4ᵇ)', space: 'O(1)',
      cost: 'b is the number of toppings. There are 2ᵇ selections, and for each one all 2ᵇ combinations are checked. Each topping more makes the work four times as large. With 15 toppings it is a billion looks. The list with the answer is not counted.',
      idea: [
        'Take one selection after the other. For each one go through all combinations and ask: are all toppings of this order there? If so, add its number.',
        'The test is a single `&`. In `order & have` only those toppings stay that are in both. If the order comes out unchanged, nothing is missing.',
      ],
      right: 'For each selection every combination is looked at once, and it is added exactly when it is possible. That is the task, word for word.',
      use: 'For up to about 10 toppings, and to check a faster way.',
      views: { cube: CUBE, sums: ROW },
      *steps({ orders }) {
        const n = orders.length, sums = sumsOf(orders), shown = orders.map(() => '')
        yield { at: 'start', say: 'The corners show the orders of yesterday. Take one selection after the other, and look at all corners each time.', vars: { looks: 0 }, cube: cube(orders), sums: row(shown) }
        for (const have of upTo(n)) {
          const parts = partsOf(n, have)
          shown[have] = sums[have]
          yield { at: ['look', 'keep'], say: `${have ? `Take along ${spoken([...nameOf(have)])}` : 'Take along nothing'}. ${parts.length === n && n > 1 ? 'Everything is possible' : parts.length > 1 ? `Possible: ${spoken(parts.map(nameOf))}` : 'Only plain crêpes are possible'}. ${parts.length > 1 ? `${parts.map((p) => orders[p]).join(' + ')} = ${sums[have]}` : `That is ${sums[have]}`}.`, vars: { looks: (have + 1) * n }, cube: cube(orders, { good: parts }), sums: row(shown, { good: [have] }) }
        }
        yield { at: 'end', say: `Done. ${n === 1 ? 'There was one corner to look at.' : `${n} selections with ${n} corners each: ${n * n} looks. Many of them were for nothing.`}`, vars: { looks: n * n }, cube: cube(orders), sums: row(shown, { good: upTo(n) }) }
        return sums
      },
      code: {
        python: `
def possible_orders(orders):
    sums = [0] * len(orders)                     #@ start
    for have in range(len(orders)):
        for order in range(len(orders)):
            if order & have == order:            #@ look
                sums[have] += orders[order]      #@ keep
    return sums                                  #@ end
`,
        js: `
function possibleOrders(orders) {
  const sums = Array(orders.length).fill(0);     //@ start
  for (let have = 0; have < orders.length; have++) {
    let sum = 0;
    for (let order = 0; order < orders.length; order++) {
      if ((order & have) === order) {            //@ look
        sum += orders[order];
      }
    }
    sums[have] = sum;                            //@ keep
  }
  return sums;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] possibleOrders(int[] orders) {
    int[] sums = new int[orders.length];         //@ start
    for (int have = 0; have < orders.length; have++) {
      for (int order = 0; order < orders.length; order++) {
        if ((order & have) == order) {           //@ look
          sums[have] += orders[order];           //@ keep
        }
      }
    }
    return sums;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> possibleOrders(vector<int>& orders) {
  int n = orders.size();
  vector<int> sums(n, 0);                        //@ start
  for (int have = 0; have < n; have++) {
    for (int order = 0; order < n; order++) {
      if ((order & have) == order) {             //@ look
        sums[have] += orders[order];             //@ keep
      }
    }
  }
  return sums;                                   //@ end
}
`,
      },
    },
    {
      id: 'only-the-possible-orders',
      name: 'Visit only the orders that are possible',
      time: 'O(3ᵇ)', space: 'O(1)',
      cost: 'b is the number of toppings. For each of them there are three cases: not taken along, taken along but not in this order, or taken along and in it. That makes 3 · 3 · 3 and so on. With 15 toppings it is 14 million looks instead of a billion.',
      idea: [
        'For the selection apple and nuts only four corners matter. Go straight from one of them to the next, and never look at the others.',
        'Begin with the order that has everything you took along. For the next one take 1 away from its number, and cross out what you do not have: `(part - 1) & have`. This leads through all possible orders, from the largest number down to 0.',
      ],
      right: 'Think of the toppings you left at home as columns that are covered up. In the columns that are left the numbers count down by one each time, for example 11, 10, 01, 00. So every possible order comes up, each of them once, and the plain crêpe is the last one.',
      use: 'When you need the sum for a few selections only, or something other than a sum. It is short, and it needs no second list.',
      views: { cube: CUBE, sums: ROW },
      *steps({ orders }) {
        const n = orders.length, sums = sumsOf(orders), shown = orders.map(() => '')
        let looks = 0
        yield { at: 'start', say: 'Again one selection after the other. But this time go only to the corners that count. Plain counts everywhere, so every sum starts with it.', vars: { looks }, cube: cube(orders), sums: row(shown) }
        for (const have of upTo(n)) {
          const parts = partsOf(n, have)
          shown[have] = sums[have]; looks += parts.length
          yield { at: have ? ['add', 'step'] : [], say: !have ? `plain: there is nothing to add, the sum is ${sums[0]} from the start. That was 1 look.` : `${nameOf(have)}: go to ${spoken(parts.map(nameOf))}. ${parts.map((p) => orders[p]).join(' + ')} = ${sums[have]}. ${`Only ${parts.length} looks.`.replace(`Only ${n} looks`, `${n} looks, nothing can be left out here`)}`, vars: { looks }, cube: cube(orders, { good: parts }), sums: row(shown, { good: [have] }) }
          if (have === 5) yield { at: 'step', say: 'With A and S at hand, how do you get from S to A? S is 4, one less is 3, and that is AN. A and S together are 5, so & 5 crosses out the nuts. 1 is left: A.', vars: { looks }, cube: cube(orders, { pair: [4], bad: [3], good: [1] }), sums: row(shown) }
        }
        if (n === 8) yield { at: [], say: `Only ${looks} looks, not 64. Still, some work is done again and again: plain and A were added up for A, for AN, for AS and for ANS. Once should be enough.`, vars: { looks }, cube: cube(orders, { pair: [0, 1] }), sums: row(shown, { pair: [1, 3, 5, 7] }) }
        yield { at: 'end', say: `All sums are there. The last one is ${sums.at(-1)}, all orders together.`, vars: { looks }, cube: cube(orders), sums: row(shown, { good: upTo(n) }) }
        return sums
      },
      code: {
        python: `
def possible_orders(orders):
    sums = [orders[0]] * len(orders)             #@ start
    for have in range(len(orders)):
        part = have
        while part > 0:
            sums[have] += orders[part]           #@ add
            part = (part - 1) & have             #@ step
    return sums                                  #@ end
`,
        js: `
function possibleOrders(orders) {
  const sums = Array(orders.length).fill(orders[0]);   //@ start
  for (let have = 0; have < orders.length; have++) {
    let part = have;
    while (part > 0) {
      sums[have] += orders[part];                //@ add
      part = (part - 1) & have;                  //@ step
    }
  }
  return sums;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] possibleOrders(int[] orders) {
    int[] sums = new int[orders.length];
    Arrays.fill(sums, orders[0]);                //@ start
    for (int have = 0; have < orders.length; have++) {
      int part = have;
      while (part > 0) {
        sums[have] += orders[part];              //@ add
        part = (part - 1) & have;                //@ step
      }
    }
    return sums;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> possibleOrders(vector<int>& orders) {
  int n = orders.size();
  vector<int> sums(n, orders[0]);                //@ start
  for (int have = 0; have < n; have++) {
    int part = have;
    while (part > 0) {
      sums[have] += orders[part];                //@ add
      part = (part - 1) & have;                  //@ step
    }
  }
  return sums;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-topping-after-the-other',
      name: 'One topping after the other',
      time: 'O(b · 2ᵇ)', space: 'O(1)',
      cost: 'b is the number of toppings. There is one round for each topping, and in it half of the 2ᵇ corners get one addition. With 15 toppings that makes 245,760 additions, where the first way had a billion looks.',
      idea: [
        'Think of the selections as the corners of a cube. Apple leads to the right, nuts lead up, sugar leads to the back.',
        'First only the apple may be left out of a crêpe. Then each corner with apple also gets the orders of its neighbour without apple. That is one addition for each edge in this direction. Now AN counts the orders of AN and N.',
        'Then the nuts may be left out as well. Each corner with nuts gets what its neighbour below has by now, and there the missing apples are already counted. After one round for each direction all sums are complete.',
        'It is a running total, the kind you know from a list: everything up to here. A list has one direction with many places. Here there are many directions, each with two places, without and with.',
        'In the code `topping` is the value of the round: 1, then 2, then 4. The neighbour without it has the number `have - topping`.',
      ],
      right: [
        'A crêpe has to be counted in every selection that has all of its toppings and perhaps some more. On the way there the extra ones are added one by one, as the rounds go: first the apple, then the nuts, then the sugar. There is exactly one such way, so each crêpe arrives, and it arrives once.',
        'Within a round a corner with the topping only reads a corner without it. Those do not change in this round, so it does not matter in which order the corners are visited.',
      ],
      use: 'Whenever you need the sum for all selections. With a minus in the place of the plus the same rounds lead back from the sums to the orders.',
      views: { cube: { ...CUBE, label: 'the sums so far, at every corner' }, sums: { ...ROW, label: 'yesterday\'s orders' } },
      *steps({ orders }) {
        const n = orders.length, sums = [...orders], b = Math.log2(n)
        let additions = 0
        yield { at: 'start', say: b ? `At the start each corner has only its own orders. The arrows add a topping: A leads to the right${b > 1 ? ', N leads up' : ''}${b > 2 ? ', S leads to the back' : ''}.` : 'Without toppings there is one corner only, and it has its orders already.', vars: { additions }, cube: cube(sums), sums: row(orders) }
        for (const k of upTo(b)) {
          const way = edges(n, k), before = [...sums], big = 2 ** (k + 1) - 1, less = big - 2 ** k
          for (const [p, q] of way) sums[q] += before[p]
          additions += way.length
          yield { at: ['round', 'add'], say: `Round ${k + 1}, ${FULL[k]}. Each corner with ${TOPPINGS[k]} gets what its neighbour without ${TOPPINGS[k]} has${k ? ` by now` : ''}. ${nameOf(big)}: ${before[big]} + ${before[less]} = ${sums[big]}.`, vars: { topping: TOPPINGS[k], additions }, cube: cube(sums, { good: way.map(([, q]) => q), pair: way.map(([p]) => p) }, { now: way }), sums: row(orders) }
          const parts = partsOf(n, big)
          if (k < b - 1 || b === 1) yield { at: [], say: k ? `${nameOf(big)} says ${sums[big]}. With one addition it got the orders of two combinations, ${spoken(partsOf(n, less).map(nameOf))}, because ${nameOf(less)} had collected them in the round before.` : `${nameOf(big)} says ${sums[big]} now: ${orders[big]} of its own and ${orders[less]} from the plain crêpes. So far only the apple may be left out.`, vars: { topping: TOPPINGS[k], additions }, cube: cube(sums, { good: [big] }), sums: row(orders, { good: parts }) }
        }
        if (n === 8) yield { at: [], say: `How do the orders of A (${orders[1]}) get to ANS? In round 2 up to AN, in round 3 to the back. There is no other way, for nuts come before sugar. So nothing counts twice.`, vars: { additions }, cube: cube(sums, { good: [7], pair: [1, 3] }, { good: [[1, 3], [3, 7]] }), sums: row(orders, { pair: [1] }) }
        yield { at: 'end', say: `Every corner has its sum${n === 8 ? `, with ${additions} additions. The first way took 64 looks, the second 27` : ''}.`, vars: { additions }, cube: cube(sums, { good: upTo(n) }), sums: row(orders) }
        return sums
      },
      code: {
        python: `
def possible_orders(orders):
    sums = orders[:]                             #@ start
    topping = 1
    while topping < len(sums):                   #@ round
        for have in range(len(sums)):
            if have & topping:
                sums[have] += sums[have - topping]   #@ add
        topping *= 2
    return sums                                  #@ end
`,
        js: `
function possibleOrders(orders) {
  const sums = [...orders];                      //@ start
  for (let topping = 1; topping < sums.length; topping *= 2) {   //@ round
    for (let have = 0; have < sums.length; have++) {
      if (have & topping) {
        sums[have] += sums[have - topping];      //@ add
      }
    }
  }
  return sums;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] possibleOrders(int[] orders) {
    int[] sums = orders.clone();                 //@ start
    for (int topping = 1; topping < sums.length; topping *= 2) {   //@ round
      for (int have = 0; have < sums.length; have++) {
        if ((have & topping) > 0) {
          sums[have] += sums[have - topping];    //@ add
        }
      }
    }
    return sums;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> possibleOrders(vector<int>& orders) {
  vector<int> sums = orders;                     //@ start
  int n = sums.size();
  for (int topping = 1; topping < n; topping *= 2) {   //@ round
    for (int have = 0; have < n; have++) {
      if (have & topping) {
        sums[have] += sums[have - topping];      //@ add
      }
    }
  }
  return sums;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through all toppings for each selection, not the other way round',
      js: `
function possibleOrders(orders) {
  const sums = [...orders];
  for (let have = 0; have < sums.length; have++) {
    for (let topping = 1; topping < sums.length; topping *= 2) {
      if (have & topping) sums[have] += sums[have - topping];
    }
  }
  return sums;
}
`,
    },
    {
      name: 'Adds only the orders with one topping less',
      js: `
function possibleOrders(orders) {
  return orders.map((own, have) => {
    let sum = own;
    for (let topping = 1; topping < orders.length; topping *= 2) {
      if (have & topping) sum += orders[have - topping];
    }
    return sum;
  });
}
`,
    },
    {
      name: 'Adds all orders with a smaller number',
      js: `
function possibleOrders(orders) {
  let sum = 0;
  return orders.map((x) => (sum += x));
}
`,
    },
    {
      name: 'Forgets the orders with exactly these toppings',
      js: `
function possibleOrders(orders) {
  return orders.map((_, have) => {
    let sum = 0, part = have;
    while (part > 0) {
      part = (part - 1) & have;
      sum += orders[part];
    }
    return sum;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping the two loops', text: 'If you finish one selection after the other, AN adds the complete sums of A and of N. The plain crêpes are in both, so they count twice. The outer loop has to go over the toppings.', wrong: 'Goes through all toppings for each selection, not the other way round', shows: { orders: [1, 0, 0, 0] } },
    { title: 'Adding the neighbours once', text: 'With apple and nuts also the plain crêpe is possible, and it lacks two toppings. One step to the neighbours does not get there. The numbers have to be passed on, round after round.', wrong: 'Adds only the orders with one topping less', shows: { orders: [5, 0, 0, 0] } },
    { title: 'Thinking that a smaller number is a part', text: 'Nuts are 2 and apple is 1. That is smaller, but whoever has only nuts cannot make a crêpe with apple. What counts are the ones and zeros of the number, not its size.', wrong: 'Adds all orders with a smaller number', shows: { orders: [0, 3, 0, 0] } },
    { title: 'Leaving out the selection itself', text: 'An order that uses everything you have with you is possible too. When you step through the parts, start with `have` and not with the one below it.', wrong: 'Forgets the orders with exactly these toppings', shows: { orders: [0, 4] } },
  ],
  questions: [
    { q: 'Does it matter which topping comes first?', a: 'No. Whichever topping comes first, the sums are the same, because each crêpe still has exactly one way to each selection. Only the numbers in between are different.' },
    { q: 'Can I get the orders back from the sums?', a: 'Yes, with the same rounds and a minus: each corner with the topping loses what its neighbour without it has. After all rounds the numbers from the start are there again. This is also called the Möbius transform.' },
    { q: 'What if I want to know how many orders contain certain toppings?', a: 'Then the numbers have to flow the other way, from the corner with a topping to the one without it. After all rounds each corner counts the orders that have at least its toppings.' },
    { q: 'Why does it have to be a cube?', a: 'It does not. The cube only shows three toppings on paper. With four of them each corner has four neighbours, and the code stays the same: one more round.' },
    { q: 'Where else does this question come up?', a: 'Wherever things have a set of properties, and you ask for many sets at once. How many words can be written with these letters? How many recipes can be cooked with what is in the kitchen? It also helps to count pairs of patterns that have nothing in common.' },
  ],
  related: ['all-patterns-inside-a-pattern', 'smallest-team-with-all-skills', 'different-hats-for-everyone'],
}
