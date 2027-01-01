const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (n) => (n === 1 ? '1 order' : `${n} orders`)
const need = (a, b) => `${a === 1 ? '1 kilo' : `${a} kilos`} and ${b === 1 ? '1 tray' : `${b} trays`}`
// One column for each order: its flour above, its eggs below
const list = (orders, tone = {}) => ({ rows: [0, 1].map((f) => orders.map((o) => o[f])), left: ['flour', 'eggs'], tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.flatMap((i) => [[0, i], [1, i]])])) })

export default {
  rank: 20013,
  title: 'Bag with two limits',
  known: ['two-dimensional knapsack'],
  also: ['2d knapsack', 'knapsack with two constraints', 'multidimensional knapsack', 'ones and zeroes'],
  level: 'medium',
  parts: { 'dp-grids': 'knapsack' },
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Every order uses up some flour and some eggs, and both are running out. Find how many orders can still be baked.',

  task: [
    'A bakery has `flour` kilos of flour and `eggs` trays of eggs left. Each order is a pair `[flour, eggs]` and says how much of both it uses up. An order is baked whole or not at all, and each one only once.',
    'Return the largest number of orders the bakery can bake. Which ones they are does not matter, and neither does what is left over.',
    'An order may need nothing of one kind or even of both. Then it costs nothing there.',
  ],
  call: {
    name: 'mostOrders',
    takes: {
      orders: { type: 'int[][]', label: 'Orders [flour, eggs]', min: 0, max: 100, least: 1, upTo: 300, most: 6, width: 2 },
      flour: { type: 'int', label: 'Kilos of flour', min: 0, max: 100, most: 6 },
      eggs: { type: 'int', label: 'Trays of eggs', min: 0, max: 100, most: 6 },
    },
    gives: 'int',
  },
  examples: [
    { in: { orders: [[2, 1], [5, 0], [5, 2], [0, 1], [3, 3], [1, 3]], flour: 6, eggs: 4 }, out: 3, why: 'The second, the fourth and the last order use 5 + 0 + 1 = 6 kilos of flour and 0 + 1 + 3 = 4 trays of eggs. The order [2, 1] looks small, but with it there are only two.' },
    { in: { orders: [[2, 0], [0, 3], [4, 0], [0, 2]], flour: 3, eggs: 2 }, out: 2, why: 'The first order takes 2 kilos, the last one 2 trays. For the others the store is 1 kilo or 1 tray short.' },
    { in: { orders: [[1, 1], [2, 2]], flour: 6, eggs: 0 }, out: 0, why: 'Without eggs neither of them can be baked, however much flour there is.' },
  ],
  limits: [
    { is: '1 to 300 orders', so: 'There are 2³⁰⁰ selections, a number with 91 digits.' },
    { is: '0 to 100 kilos of flour and 0 to 100 trays of eggs', so: 'There are only 101 times 101 different stocks, about 10,000. Each order may look at every one of them.' },
    { is: 'Every order needs 0 to 100 of each', so: 'Orders that need nothing exist. They always get baked.' },
  ],
  hints: [
    'An order that is small in total can still eat up the one thing that is short. So sorting does not help. What do you have to know after you have decided about the first few orders?',
    'With one stock you would keep a row with one number for each amount. What does this row turn into when there are two amounts?',
    'Each number looks at another one, with less flour and fewer eggs. In which direction do you go through the table so that this other one does not know the order yet?',
  ],
  asks: {
    views: { orders: { type: 'grid', label: 'one column for each order' } },
    *steps({ orders, flour, eggs }) {
      const draw = (say, tone = {}) => ({ say, orders: list(orders, tone) })
      yield draw(`Six orders. The bakery has ${flour} kilos of flour and ${eggs} trays of eggs.`)
      yield draw('The first and the fourth are the smallest. After them 4 kilos and 2 trays are left, and that is not enough for any other.', { pair: [0, 3] })
      yield draw('The second and the third need only 2 trays, but 10 kilos of flour. That is too much.', { bad: [1, 2] })
      yield draw('The second, the fourth and the last one fit: 6 kilos of flour and 4 trays of eggs.', { good: [1, 3, 5] })
      yield draw('Four orders never fit. Return 3, the number of orders and not the orders themselves.', { good: [1, 3, 5] })
    },
  },
  hidden: [
    { name: 'One order that needs nothing', in: { orders: [[0, 0]], flour: 0, eggs: 0 }, breaks: 'Giving up when a stock is empty. This order needs neither flour nor eggs, so it can be baked.', catches: ['Gives up when a stock is empty'] },
    { name: 'No eggs in the house', in: { orders: [[2, 0], [1, 1], [3, 0]], flour: 5, eggs: 0 }, breaks: 'Returning 0 as soon as one stock is empty. Two of these orders do not need eggs.', catches: ['Gives up when a stock is empty'] },
    { name: 'One order, plenty of everything', in: { orders: [[1, 1]], flour: 5, eggs: 5 }, breaks: 'Going through the flour from the small end. The order then finds itself in the table and is baked five times.', catches: ['Goes through the flour from the front'] },
    { name: 'An order without flour', in: { orders: [[0, 1], [3, 2]], flour: 2, eggs: 4 }, breaks: 'Going through the eggs from the small end. With flour this goes well, but an order without flour reads its own row.', catches: ['Goes through the eggs from the front'] },
    { name: 'Exactly enough', in: { orders: [[2, 3], [4, 4], [3, 2]], flour: 5, eggs: 5 }, breaks: 'A loop that stops one place too early. The first and the last order use up both stocks to the last bit.', catches: ['Wants something to be left over'] },
    { name: 'One stock has more than enough', in: { orders: [[2, 2], [3, 0], [2, 3]], flour: 4, eggs: 6 }, breaks: 'Sorting by flour and eggs together. The order with the smallest sum takes flour that two others need.', catches: ['Takes the smallest orders first'] },
    { name: 'Flour people and egg people', in: { orders: [[0, 3], [0, 3], [3, 0], [3, 0]], flour: 3, eggs: 3 }, breaks: 'Looking at each stock alone. Three orders go by flour and three by eggs, but not the same three.', catches: ['Looks at each stock alone'] },
    { name: 'The other stock cannot help', in: { orders: [[0, 2], [0, 2], [0, 1]], flour: 6, eggs: 3 }, breaks: 'Adding both stocks into one. 9 units are there for orders of 5, but 6 of them are flour.', catches: ['Adds flour and eggs together'] },
    { name: 'Largest size, orders for nothing', size: 300, make: (r, n) => ({ orders: r.list(n, () => [0, 0]), flour: 0, eggs: 0 }), want: ({ orders }) => orders.length, breaks: 'Trying both possibilities for each order. Nothing ever becomes too much, so no branch ends early.', catches: ['take-or-leave', 'Gives up when a stock is empty'] },
    { name: 'Largest size, one unit each', size: 300, make: (r, n) => ({ orders: r.list(n, (i) => (i === 0 ? [100, 100] : i % 2 ? [1, 0] : [0, 1])), flour: 100, eggs: 100 }), want: () => 200, breaks: 'Looking at each stock alone: about 250 orders go by flour and as many by eggs, but only 100 of each kind can be baked.', catches: ['Looks at each stock alone', 'take-or-leave'] },
    { name: 'Largest size, flour runs short', size: 300, make: (r, n) => ({ orders: r.list(n, (i) => (i % 2 ? [3, 0] : [2, 2])), flour: 100, eggs: 100 }), want: () => 50, breaks: 'Going by the sum of both needs. The orders of 3 kilos and no eggs look small, but after 33 of them the flour is gone.', catches: ['Takes the smallest orders first', 'take-or-leave'] },
    { name: 'Largest size, by chance', size: 300, make: 'random', breaks: 'Looking at each stock alone. Many orders need little flour but many eggs, or the other way round, and count for only one of the two.', catches: ['Looks at each stock alone', 'take-or-leave'] },
  ],
  random: (r, n) => (n
    ? { orders: r.list(n, () => (r.chance(0.02) ? [r.int(0, 100), r.int(0, 100)] : [r.int(0, 12), r.int(0, 12)])), flour: 100, eggs: 100 }
    : { orders: r.list(r.int(1, 5), () => [r.int(0, 4), r.int(0, 4)]), flour: r.int(0, 6), eggs: r.int(0, 6) }),

  approaches: [
    {
      id: 'take-or-leave',
      name: 'Bake it or leave it, for each order',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each of the n orders doubles the number of possibilities, as long as the stock lasts. 40 small orders can already make a million million selections.',
      idea: [
        'Decide about one order after the other. Leave it, or bake it if there is enough flour and enough eggs for it. Then ask the same question for the orders behind it, with what is left in the store.',
        'Both possibilities come back with a number. Baking adds 1 to its number, and the larger one wins.',
      ],
      right: 'Every selection that is possible at all is one row of such decisions, and the function walks through all of them. It only bakes when both stocks are large enough, so it never counts a selection that is not allowed.',
      use: 'For up to about 20 orders, or to check the faster ways.',
      views: { orders: { type: 'grid', label: 'one column for each order' } },
      *steps({ orders, flour, eggs }) {
        const n = orders.length
        let top = 0, tried = 0
        const draw = (at, say, vars, tone) => ({ at, say, vars, orders: list(orders, tone) })
        yield draw('ask', `Go through the orders from left to right, with ${need(flour, eggs)}.`, { flour, eggs }, {})
        function* from(i, f, e, taken) {
          if (i === n) {
            tried++
            const more = taken.length > top
            top = Math.max(top, taken.length)
            if (more || tried === 1) yield draw(['none', taken.length ? 'bake' : 'leave'], taken.length ? `Selection ${tried} bakes ${count(taken.length)}, more than any before. Left over: ${need(f, e)}.` : 'The first selection leaves every order out: 0.', { flour: f, eggs: e, best: top }, { good: taken, gone: upTo(n).filter((k) => !taken.includes(k)) })
            return 0
          }
          const [a, b] = orders[i]
          let best = yield* from(i + 1, f, e, taken)
          if (a <= f && b <= e) best = Math.max(best, 1 + (yield* from(i + 1, f - a, e - b, [...taken, i])))
          return best
        }
        const answer = yield* from(0, flour, eggs, [])
        yield draw('ask', `${tried === 1 ? 'Only one selection was' : `${tried} selections were`} possible, and all were tried. The best one bakes ${count(answer)}.`, { best: answer }, {})
        return answer
      },
      code: {
        python: `
def most_orders(orders, flour, eggs):
    def best_from(i, f, e):
        if i == len(orders):
            return 0                                       #@ none
        a, b = orders[i]
        best = best_from(i + 1, f, e)                      #@ leave
        if a <= f and b <= e:
            best = max(best, 1 + best_from(i + 1, f - a, e - b))   #@ bake
        return best

    return best_from(0, flour, eggs)                       #@ ask
`,
        js: `
function mostOrders(orders, flour, eggs) {
  function bestFrom(i, f, e) {
    if (i === orders.length) return 0;                     //@ none
    const [a, b] = orders[i];
    let best = bestFrom(i + 1, f, e);                      //@ leave
    if (a <= f && b <= e) best = Math.max(best, 1 + bestFrom(i + 1, f - a, e - b));   //@ bake
    return best;
  }
  return bestFrom(0, flour, eggs);                         //@ ask
}
`,
        java: `
class Solution {
  static int mostOrders(int[][] orders, int flour, int eggs) {
    return bestFrom(orders, 0, flour, eggs);               //@ ask
  }

  static int bestFrom(int[][] orders, int i, int f, int e) {
    if (i == orders.length) return 0;                      //@ none
    int a = orders[i][0], b = orders[i][1];
    int best = bestFrom(orders, i + 1, f, e);              //@ leave
    if (a <= f && b <= e) best = Math.max(best, 1 + bestFrom(orders, i + 1, f - a, e - b));   //@ bake
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<int>>& orders, size_t i, int f, int e) {
  if (i == orders.size()) return 0;                        //@ none
  int a = orders[i][0], b = orders[i][1];
  int best = bestFrom(orders, i + 1, f, e);                //@ leave
  if (a <= f && b <= e) best = max(best, 1 + bestFrom(orders, i + 1, f - a, e - b));   //@ bake
  return best;
}

int mostOrders(const vector<vector<int>>& orders, int flour, int eggs) {
  return bestFrom(orders, 0, flour, eggs);                 //@ ask
}
`,
      },
    },
    {
      id: 'fewest-eggs-for-each-count',
      name: 'Fewest eggs for each number of orders',
      time: 'O(n² · F)', space: 'O(n · F)', growth: false,
      cost: 'n is the number of orders and F the flour. The table has a row for each number of orders, and every order goes over the rows so far: 300 orders and 100 kilos make about 4.5 million looks.',
      idea: [
        'Turn the question round. Do not ask how many orders two stocks are enough for. Ask: if I bake k orders with at most f kilos of flour, how few eggs can I manage with?',
        'A new order can only be the last one of k. Then the k − 1 others had `f - a` kilos, and their fewest eggs stand one row higher. Add the eggs of the new order and keep the smaller number. At the end take the largest k whose eggs are in the house.',
      ],
      right: 'Of two selections with the same number of orders and the same flour, the one with fewer eggs is never worse, because everything that can still be added to the other one can be added to it as well. So one number for each pair of k and f is enough. The rows are filled from many orders down to few, and so the row above does not know the new order yet.',
      use: 'When one stock is huge and the other one small: only the small one and the number of orders become sides of the table.',
      views: { orders: { type: 'grid', label: 'one column for each order' }, least: { type: 'grid', label: 'fewest eggs: orders down, flour across' } },
      *steps({ orders, flour, eggs }) {
        const n = orders.length, all = upTo(flour + 1), least = upTo(n + 1).map((k) => all.map(() => (k ? Infinity : 0)))
        const draw = (at, say, vars, ids, tone = {}, arrows = []) => ({ at, say, vars, orders: list(orders, ids), least: { rows: least.map((row) => row.map((x) => (x === Infinity ? '–' : x))), top: all, left: upTo(n + 1), tone, arrows } })
        yield draw('begin', 'Baking 0 orders needs 0 eggs. Everything else is not possible yet.', { flour, eggs }, {}, { good: all.map((f) => [0, f]) })
        for (const [i, [a, b]] of orders.entries()) {
          const up = []
          for (let k = i + 1; k > 0; k--) for (let f = a; f <= flour; f++) if (least[k - 1][f - a] + b < least[k][f]) { least[k][f] = least[k - 1][f - a] + b; up.push([k, f]) }
          const top = up[0] && up.filter(([k]) => k === up[0][0]).at(-1)
          yield draw('look', `Order ${i + 1} needs ${need(a, b)}. ${!top ? 'It does not make any number smaller.' : top[0] === 1 ? 'Nothing is baked before it, so its own eggs stand in the row for 1.' : `Baked with ${top[0] - 1 === 1 ? 'one other' : `${top[0] - 1} others`} on ${top[1]} kilos: ${least[top[0]][top[1]] - b} + ${b} = ${least[top[0]][top[1]]} ${least[top[0]][top[1]] === 1 ? 'tray' : 'trays'}.`}`, { a, b }, { now: [i] }, top ? { good: up, pair: [[top[0] - 1, top[1] - a]] } : {}, top ? [[[top[0] - 1, top[1] - a], top]] : [])
        }
        let k = n
        while (least[k][flour] > eggs) k--
        yield draw('end', `Last column, from below: ${k < n ? `${k + 1} would need ${least[k + 1][flour] === Infinity ? 'more flour' : `${least[k + 1][flour]} trays`}, too much. ` : ''}${count(k)} ${k === 1 ? 'needs' : 'need'} ${least[k][flour]} of the ${eggs} trays.`, { best: k }, {}, { ...(k < n ? { bad: upTo(n + 1).slice(k + 1).map((q) => [q, flour]) } : {}), good: [[k, flour]] })
        return k
      },
      code: {
        python: `
def most_orders(orders, flour, eggs):
    n, far = len(orders), 10 ** 9
    least = [[far] * (flour + 1) for _ in range(n + 1)]    #@ begin
    least[0] = [0] * (flour + 1)                           #@ begin
    for i, (a, b) in enumerate(orders):
        for k in range(i + 1, 0, -1):
            before, row = least[k - 1], least[k]
            for f in range(a, flour + 1):                  #@ look
                if before[f - a] + b < row[f]:             #@ look
                    row[f] = before[f - a] + b
    k = n
    while least[k][flour] > eggs:                          #@ end
        k -= 1                                             #@ end
    return k                                               #@ end
`,
        js: `
function mostOrders(orders, flour, eggs) {
  const n = orders.length, far = 1e9;
  const least = Array.from({ length: n + 1 }, () => new Array(flour + 1).fill(far));   //@ begin
  least[0].fill(0);                                        //@ begin
  for (let i = 0; i < n; i++) {
    const [a, b] = orders[i];
    for (let k = i + 1; k > 0; k--) {
      for (let f = a; f <= flour; f++) {                   //@ look
        least[k][f] = Math.min(least[k][f], least[k - 1][f - a] + b);   //@ look
      }
    }
  }
  let k = n;
  while (least[k][flour] > eggs) k--;                      //@ end
  return k;                                                //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostOrders(int[][] orders, int flour, int eggs) {
    int n = orders.length, far = 1000000000;
    int[][] least = new int[n + 1][flour + 1];             //@ begin
    for (int k = 1; k <= n; k++) Arrays.fill(least[k], far);   //@ begin
    for (int i = 0; i < n; i++) {
      int a = orders[i][0], b = orders[i][1];
      for (int k = i + 1; k > 0; k--) {
        for (int f = a; f <= flour; f++) {                 //@ look
          least[k][f] = Math.min(least[k][f], least[k - 1][f - a] + b);   //@ look
        }
      }
    }
    int k = n;
    while (least[k][flour] > eggs) k--;                    //@ end
    return k;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostOrders(const vector<vector<int>>& orders, int flour, int eggs) {
  const int n = orders.size(), far = 1000000000;
  vector<vector<int>> least(n + 1, vector<int>(flour + 1, far));   //@ begin
  least[0].assign(flour + 1, 0);                           //@ begin
  for (int i = 0; i < n; i++) {
    int a = orders[i][0], b = orders[i][1];
    for (int k = i + 1; k > 0; k--) {
      for (int f = a; f <= flour; f++) {                   //@ look
        least[k][f] = min(least[k][f], least[k - 1][f - a] + b);   //@ look
      }
    }
  }
  int k = n;
  while (least[k][flour] > eggs) k--;                      //@ end
  return k;                                                //@ end
}
`,
      },
    },
    {
      id: 'table-of-both-stocks',
      name: 'One table for both stocks, from the far corner',
      time: 'O(n · F · E)', space: 'O(F · E)', growth: false,
      cost: 'n is the number of orders, F the flour and E the eggs. For each order every cell of one table is looked at once at most: 300 orders and 101 by 101 cells are 3 million looks.',
      idea: [
        'After the first few orders only the store counts, not which orders were baked. So draw a table: flour downwards, eggs across, and in each cell the most orders that this store is enough for.',
        'A new order looks from every cell to another one: as many rows up as it needs flour, and as many columns to the left as it needs eggs. That is the store that would be left. The number there plus 1 is the case that it gets baked.',
        'Start in the corner with the most flour and the most eggs and go backwards, row by row and in each row from right to left.',
      ],
      right: 'The best selection for a store either does without the new order, then the old number stays, or it contains it. Then all the others share the store that is left, and the best number for that store stands in the cell it looks at. This cell lies above, or to the left in the same row. Going backwards, both are still without the new order, so nobody gets baked twice.',
      use: 'The usual answer for two limits. A third limit would be a third direction of the table, also from the back.',
      views: { orders: { type: 'grid', label: 'one column for each order' }, most: { type: 'grid', label: 'most orders: flour down, eggs across' } },
      *steps({ orders, flour, eggs }) {
        const F = upTo(flour + 1), E = upTo(eggs + 1), most = F.map(() => E.map(() => 0))
        const draw = (at, say, vars, ids, tone = {}, arrows = []) => ({ at, say, vars, orders: list(orders, ids), most: { rows: most, top: E, left: F, tone, arrows } })
        yield draw('begin', 'One cell for every store: flour goes down, eggs go to the right. Without orders all are 0.', {}, {}, {})
        for (const [i, [a, b]] of orders.entries()) {
          if (a > flour || b > eggs) { yield draw('order', `Order ${i + 1} needs ${need(a, b)}. The whole store is not enough, so nothing changes.`, { a, b }, { bad: [i] }); continue }
          const from = [flour - a, eggs - b], before = most[flour][eggs], there = most[from[0]][from[1]], up = []
          const same = !a && !b
          yield draw(['order', 'look'], same ? `Order ${i + 1} needs nothing. Each cell looks at itself: ${there} + 1.` : `Order ${i + 1} needs ${need(a, b)}. Last corner first: ${from[0]} and ${from[1]} would be left, good for ${there}. With this order ${there + 1}, ${there + 1 > before ? `and before it was ${before}` : `but ${before} is there already`}.`, { a, b }, { now: [i] }, { now: [[flour, eggs]], pair: same ? [] : [from] }, same ? [] : [[from, [flour, eggs]]])
          for (let f = flour; f >= a; f--) for (let e = eggs; e >= b; e--) if (most[f - a][e - b] + 1 > most[f][e]) { most[f][e] = most[f - a][e - b] + 1; up.push([f, e]) }
          yield draw('look', up.length ? `The other cells do the same, backwards, each ${same ? 'with itself' : `looking ${a} up and ${b} to the left`}. ${up.length === 1 ? 'One number grows' : `${up.length} numbers grow`}.` : `The other cells do the same, looking ${a} up and ${b} to the left. No number grows.`, { a, b }, { now: [i] }, { good: up })
        }
        yield draw('end', `The last corner stands for the whole store: ${count(most[flour][eggs])}.`, {}, {}, { good: [[flour, eggs]] })
        return most[flour][eggs]
      },
      code: {
        python: `
def most_orders(orders, flour, eggs):
    most = [[0] * (eggs + 1) for _ in range(flour + 1)]    #@ begin
    for a, b in orders:                                    #@ order
        for f in range(flour, a - 1, -1):
            above, row = most[f - a], most[f]
            for e in range(eggs, b - 1, -1):               #@ look
                if above[e - b] + 1 > row[e]:              #@ look
                    row[e] = above[e - b] + 1
    return most[flour][eggs]                               #@ end
`,
        js: `
function mostOrders(orders, flour, eggs) {
  const most = Array.from({ length: flour + 1 }, () => new Array(eggs + 1).fill(0));   //@ begin
  for (const [a, b] of orders) {                           //@ order
    for (let f = flour; f >= a; f--) {
      for (let e = eggs; e >= b; e--) {                    //@ look
        most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);   //@ look
      }
    }
  }
  return most[flour][eggs];                                //@ end
}
`,
        java: `
class Solution {
  static int mostOrders(int[][] orders, int flour, int eggs) {
    int[][] most = new int[flour + 1][eggs + 1];           //@ begin
    for (int[] order : orders) {                           //@ order
      int a = order[0], b = order[1];
      for (int f = flour; f >= a; f--) {
        for (int e = eggs; e >= b; e--) {                  //@ look
          most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);   //@ look
        }
      }
    }
    return most[flour][eggs];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostOrders(const vector<vector<int>>& orders, int flour, int eggs) {
  vector<vector<int>> most(flour + 1, vector<int>(eggs + 1, 0));   //@ begin
  for (const auto& order : orders) {                       //@ order
    int a = order[0], b = order[1];
    for (int f = flour; f >= a; f--) {
      for (int e = eggs; e >= b; e--) {                    //@ look
        most[f][e] = max(most[f][e], most[f - a][e - b] + 1);   //@ look
      }
    }
  }
  return most[flour][eggs];                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the smallest orders first',
      js: `
function mostOrders(orders, flour, eggs) {
  let baked = 0;
  for (const [a, b] of [...orders].sort((x, y) => x[0] + x[1] - y[0] - y[1])) {
    if (a <= flour && b <= eggs) { flour -= a; eggs -= b; baked++; }
  }
  return baked;
}
`,
    },
    {
      name: 'Goes through the flour from the front',
      js: `
function mostOrders(orders, flour, eggs) {
  const most = Array.from({ length: flour + 1 }, () => new Array(eggs + 1).fill(0));
  for (const [a, b] of orders) {
    for (let f = a; f <= flour; f++) {
      for (let e = eggs; e >= b; e--) most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);
    }
  }
  return most[flour][eggs];
}
`,
    },
    {
      name: 'Goes through the eggs from the front',
      js: `
function mostOrders(orders, flour, eggs) {
  const most = Array.from({ length: flour + 1 }, () => new Array(eggs + 1).fill(0));
  for (const [a, b] of orders) {
    for (let f = flour; f >= a; f--) {
      for (let e = b; e <= eggs; e++) most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);
    }
  }
  return most[flour][eggs];
}
`,
    },
    {
      name: 'Looks at each stock alone',
      js: `
function mostOrders(orders, flour, eggs) {
  const alone = (k, left) => {
    let n = 0;
    for (const need of orders.map((o) => o[k]).sort((x, y) => x - y)) if (need <= left) { left -= need; n++; }
    return n;
  };
  return Math.min(alone(0, flour), alone(1, eggs));
}
`,
    },
    {
      name: 'Adds flour and eggs together',
      js: `
function mostOrders(orders, flour, eggs) {
  let left = flour + eggs, baked = 0;
  for (const need of orders.map(([a, b]) => a + b).sort((x, y) => x - y)) {
    if (need <= left) { left -= need; baked++; }
  }
  return baked;
}
`,
    },
    {
      name: 'Gives up when a stock is empty',
      js: `
function mostOrders(orders, flour, eggs) {
  if (flour === 0 || eggs === 0) return 0;
  const most = Array.from({ length: flour + 1 }, () => new Array(eggs + 1).fill(0));
  for (const [a, b] of orders) {
    for (let f = flour; f >= a; f--) {
      for (let e = eggs; e >= b; e--) most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);
    }
  }
  return most[flour][eggs];
}
`,
    },
    {
      name: 'Wants something to be left over',
      js: `
function mostOrders(orders, flour, eggs) {
  const most = Array.from({ length: flour + 1 }, () => new Array(eggs + 1).fill(0));
  for (const [a, b] of orders) {
    for (let f = flour; f > a; f--) {
      for (let e = eggs; e > b; e--) most[f][e] = Math.max(most[f][e], most[f - a][e - b] + 1);
    }
  }
  return most[flour][eggs];
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting by flour and eggs together', text: 'A sum hides which of the two is short. An order with a small sum may take the very thing that two others need, while the other stock has plenty.', wrong: 'Takes the smallest orders first', shows: { orders: [[3, 0], [2, 2], [2, 2]], flour: 4, eggs: 4 } },
    { title: 'Only one direction from the back', text: 'Both loops have to run backwards. If the flour runs forwards, an order that needs flour reads a row it has just changed.', wrong: 'Goes through the flour from the front', shows: { orders: [[1, 0]], flour: 3, eggs: 1 } },
    { title: 'Testing only orders that need both', text: 'With the eggs running forwards everything looks right as long as each order needs some flour, for then it reads another row. The first order without flour reads its own row and counts itself again.', wrong: 'Goes through the eggs from the front', shows: { orders: [[0, 1]], flour: 2, eggs: 3 } },
    { title: 'Solving each stock for itself', text: 'The largest number by flour and the largest number by eggs may come from different orders. The smaller one of the two is only an upper limit.', wrong: 'Looks at each stock alone', shows: { orders: [[0, 2], [2, 0], [2, 2]], flour: 1, eggs: 1 } },
    { title: 'An early exit for an empty store', text: 'With 0 eggs an order of 2 kilos of flour and no eggs can still be baked. The table handles this by itself, so leave the exit out.', wrong: 'Gives up when a stock is empty', shows: { orders: [[2, 0]], flour: 2, eggs: 0 } },
  ],
  questions: [
    { q: 'What if the orders bring different amounts of money?', a: 'Add the price of the order instead of 1. The table, its size and its direction stay the same. Only the way with the fewest eggs for each number of orders no longer works, because then a number of orders says nothing about the money.' },
    { q: 'Why is one table enough and not one for each order?', a: 'Because each cell only looks at cells that come later on the way through the table. They still hold the numbers from before this order. With a table for each order you would need 300 times the memory for the same answer.' },
    { q: 'How do I find out which orders to bake?', a: 'Keep the tables of all orders, or for each order and cell one bit that says whether it was baked there. Then walk back from the last corner: if the bit is set, take the order and go up by its flour and left by its eggs.' },
    { q: 'What happens with three stocks, or with ten?', a: 'Each stock multiplies the size of the table. Three stocks of 100 are a million cells, and that still works. With ten it is hopeless, and then one uses programs for whole-number optimisation or is content with a good answer that may not be the best.' },
    { q: 'Is there a fast way when the stocks are huge?', a: 'Not one that is known to work every time. When both limits have many digits, neither table stays small. With only one huge stock, the fewest of it for each number of orders is still a small table.' },
  ],
  related: ['pack-a-bag-with-single-items', 'can-some-numbers-reach-the-sum'],
}
