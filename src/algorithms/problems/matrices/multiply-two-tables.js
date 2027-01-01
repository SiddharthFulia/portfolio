const range = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i)
const names = (n, letter) => range(n).map((i) => letter + i)
const need = (rows) => ({ rows, left: names(rows.length, 'c'), top: names(rows[0].length, 'i') })
const price = (rows) => ({ rows, left: names(rows.length, 'i'), top: names(rows[0].length, 's') })
const bill = (rows) => ({ rows, left: names(rows.length, 'c'), top: names(rows[0].length, 's') })
const allOf = (grid) => grid.flatMap((row, r) => row.map((_, c) => [r, c]))
const product = (a, b) => a.map((row) => b[0].map((_, s) => row.reduce((sum, x, i) => sum + x * b[i][s], 0)))
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const short = (text, other) => (text.length > 60 ? other : text)

export default {
  rank: 574,
  title: 'Multiply two tables',
  known: ['matrix multiplication'],
  also: ['matrix product', 'product of two matrices', 'row times column'],
  level: 'easy',
  tags: ['matrix', 'maths'],
  topics: ['arrays'],
  about: 'One table says what each cake needs, the other what it costs in each shop. What does every cake cost in every shop?',

  task: [
    'A bakery keeps two tables. `amounts[c][i]` says how many packs of ingredient `i` are needed for cake `c`. `prices[i][s]` says what one pack of ingredient `i` costs in shop `s`.',
    'All packs for a cake are bought in the same shop. Return a table with one row for each cake and one column for each shop. In row `c` and column `s` stands what all packs for cake `c` cost together in shop `s`.',
    'The first table has as many columns as the second one has rows, one for each ingredient. Apart from that the two can have different shapes.',
  ],
  call: {
    name: 'costInShops',
    takes: {
      amounts: { type: 'int[][]', label: 'Packs, a row per cake', min: 0, max: 50, least: 1, upTo: 100, most: 4 },
      prices: { type: 'int[][]', label: 'Prices, a row per ingredient', min: 0, max: 99, least: 1, upTo: 100, most: 4 },
    },
    gives: 'int[][]',
    valid({ amounts, prices }) {
      if (!amounts[0].length || amounts.some((row) => row.length !== amounts[0].length)) return 'Packs: all rows need the same number of columns, at least one.'
      if (!prices[0].length || prices.some((row) => row.length !== prices[0].length)) return 'Prices: all rows need the same number of columns, at least one.'
      if (amounts[0].length !== prices.length) return 'The first table needs as many columns as the second one has rows, one for each ingredient.'
      if (prices[0].length > 100) return 'Prices: at most 100 shops.'
    },
  },
  examples: [
    { in: { amounts: [[2, 0, 1], [1, 3, 0]], prices: [[4, 5, 3, 6], [2, 1, 4, 2], [3, 6, 5, 1]] }, out: [[11, 16, 11, 13], [10, 8, 15, 12]], why: 'Cake 0 needs 2 packs of ingredient 0 and 1 pack of ingredient 2. In shop 0 that is 2 · 4 + 1 · 3 = 11.' },
    { in: { amounts: [[5, 2]], prices: [[3], [7]] }, out: [[29]], why: 'One cake and one shop: 5 · 3 + 2 · 7 = 29.' },
    { in: { amounts: [[2], [3]], prices: [[4, 10]] }, out: [[8, 20], [12, 30]], why: 'With a single ingredient every amount meets every price once.' },
  ],
  limits: [
    { is: '1 to 100 cakes, 1 to 100 ingredients and 1 to 100 shops', so: 'The largest answer has 10,000 numbers, and each of them is a sum of 100 products. That makes 1,000,000 multiplications.' },
    { is: 'Amounts from 0 to 50, prices from 0 to 99', so: 'A cost is at most 100 · 50 · 99 = 495,000, so an ordinary int is enough. An amount of 0 is common, since few cakes need everything.' },
  ],
  hints: [
    'Work out one number of the answer by hand, for example cake 0 in shop 0. Which numbers of the two tables did you need?',
    'It was a whole row of the first table and a whole column of the second one. Which place in the row belongs to which place in the column?',
    'You need three loops: one over the cakes, one over the shops and one over the ingredients. Does it matter in which order they are nested?',
  ],
  asks: {
    views: { amounts: { type: 'grid', label: 'packs: cake c, ingredient i' }, prices: { type: 'grid', label: 'prices: ingredient i, shop s' }, cost: { type: 'grid', label: 'wanted: cake c, shop s' } },
    *steps({ amounts, prices }) {
      const all = product(amounts, prices), blank = all.map((row) => row.map(() => '')), put = (...at) => blank.map((row, r) => row.map((_, c) => (at.some(([y, x]) => y === r && x === c) ? all[r][c] : '')))
      const draw = (say, a = {}, p = {}, rows = blank, w = {}) => ({ say, amounts: { ...need(amounts), tone: a }, prices: { ...price(prices), tone: p }, cost: { ...bill(rows), tone: w } })
      yield draw('Two cakes and three ingredients in the first table, three ingredients and four shops in the second one.')
      yield draw('Row c0 is the shopping list of cake 0: 2 packs of ingredient 0, none of ingredient 1, 1 pack of ingredient 2.', { now: [[0, 0], [0, 1], [0, 2]] })
      yield draw('Column s0 is the price list of shop 0.', { now: [[0, 0], [0, 1], [0, 2]] }, { pair: [[0, 0], [1, 0], [2, 0]] })
      yield draw('So cake 0 costs 2 · 4 + 0 · 2 + 1 · 3 = 11 in shop 0. It goes into row c0, column s0.', { now: [[0, 0], [0, 1], [0, 2]] }, { pair: [[0, 0], [1, 0], [2, 0]] }, put([0, 0]), { good: [[0, 0]] })
      yield draw('Cake 1 in shop 2: row c1 and column s2 give 1 · 3 + 3 · 4 + 0 · 5 = 15.', { now: [[1, 0], [1, 1], [1, 2]] }, { pair: [[0, 2], [1, 2], [2, 2]] }, put([0, 0], [1, 2]), { good: [[1, 2]] })
      yield draw('Wanted is the whole table: every cake in every shop. The ingredients do not appear in it any more.', {}, {}, all, { good: allOf(all) })
    },
  },
  cases: [
    { name: 'Two single numbers', in: { amounts: [[6]], prices: [[7]] } },
    { name: 'Two by two', in: { amounts: [[1, 2], [3, 4]], prices: [[5, 6], [7, 8]] } },
    { name: 'A cake that needs nothing', in: { amounts: [[0, 0], [2, 1]], prices: [[3, 4], [5, 6]] } },
    { name: 'One pack of one ingredient for each cake', in: { amounts: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], prices: [[2, 9], [4, 3], [8, 5]] } },
    { name: 'One cake, many shops', in: { amounts: [[1, 2]], prices: [[1, 2, 3, 4, 5], [5, 4, 3, 2, 1]] } },
    { name: 'Many cakes, one shop', in: { amounts: [[1, 1], [2, 0], [0, 4], [3, 3]], prices: [[10], [1]] } },
    { name: 'Five ingredients', in: { amounts: [[1, 0, 2, 0, 3], [0, 4, 0, 5, 0]], prices: [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10]] } },
    { name: 'A shop where all is free', in: { amounts: [[3, 1], [2, 2]], prices: [[0, 7], [0, 9]] } },
    { name: 'The largest amounts and prices', in: { amounts: [[50, 50], [50, 50]], prices: [[99, 99], [99, 99]] } },
  ],
  large: [100],
  random(r, n) {
    const cakes = n ?? r.int(1, 4), kinds = n ?? r.int(1, 4), shops = n ?? r.int(1, 4)
    return { amounts: r.list(cakes, () => r.list(kinds, () => (r.chance(0.4) ? 0 : r.int(1, n ? 50 : 9)))), prices: r.list(kinds, () => r.ints(shops, 0, n ? 99 : 12)) }
  },
  worst: (n) => ({ amounts: range(n).map((c) => range(n).map((i) => 50 - ((c + i) % 7))), prices: range(n).map((i) => range(n).map((s) => 99 - ((i * 3 + s) % 11))) }),

  approaches: [
    {
      id: 'row-times-column',
      name: 'Row times column, one number after the other',
      time: 'O(c · i · s)', space: 'O(1)',
      cost: 'With c cakes, i ingredients and s shops the answer has c · s numbers, and each one needs i multiplications. Apart from the answer nothing is stored.',
      idea: [
        'Work out the answer in the order in which it is written. For one number choose the cake and the shop. The row of the cake is the shopping list, and the column of the shop is the price list.',
        'Walk along both at the same time, ingredient by ingredient. Multiply the two numbers that belong together and add the products up. For the next number begin again at 0.',
      ],
      right: 'The number in row `c` and column `s` is the cost of cake `c` in shop `s`, and that is the sum over all ingredients of packs times price. The inner loop adds exactly these products, one for each ingredient.',
      use: 'When you need a few numbers of the answer only, or when you work it out on paper. As a first version it is always right.',
      views: { amounts: { type: 'grid', label: 'packs: cake c, ingredient i' }, prices: { type: 'grid', label: 'prices: ingredient i, shop s' }, cost: { type: 'grid', label: 'answer: cake c, shop s' } },
      *steps({ amounts, prices }) {
        const kinds = prices.length, cost = amounts.map(() => prices[0].map(() => ''))
        let products = 0, zeros = 0
        const draw = (at, say, vars = {}, a = {}, p = {}, w = {}) => ({ at, say, vars: { ...vars, products }, amounts: { ...need(amounts), tone: a }, prices: { ...price(prices), tone: p }, cost: { ...bill(cost), tone: w } })
        yield draw('begin', `The answer gets ${count(amounts.length, 'row')} for the cakes and ${count(prices[0].length, 'column')} for the shops.`)
        for (const [c, s] of allOf(cost)) {
          const row = range(kinds).map((i) => [c, i]), column = range(kinds).map((i) => [i, s]), first = !c && !s && kinds > 1
          let sum = 0
          for (let i = 0; i < kinds; i++) {
            const x = amounts[c][i], y = prices[i][s], old = sum
            sum += x * y
            products++
            if (!x) zeros++
            if (first) yield draw('add', `Cake 0 in shop 0, ingredient ${i}: ${count(x, 'pack')} at ${y} make ${x * y}. ${i ? `${old} + ${x * y} = ${sum}.` : 'The sum begins with it.'}`, { sum }, { now: [row[i]], pair: row.filter((_, k) => k !== i) }, { now: [column[i]], pair: column.filter((_, k) => k !== i) })
          }
          cost[c][s] = sum
          const terms = `${range(kinds).map((i) => `${amounts[c][i]} · ${prices[i][s]}`).join(' + ')} = ${sum}`
          yield draw(first ? 'store' : ['add', 'store'], first ? `All ingredients are in. Write ${sum} into row c0, column s0.` : `Cake ${c} in shop ${s}: row c${c} and column s${s} give ${short(terms, `the sum ${sum}`)}.`, { sum }, { pair: row }, { pair: column }, { now: [[c, s]] })
        }
        yield draw('end', `The table is full after ${count(products, 'multiplication')}. ${zeros ? `${zeros} of them were with an amount of 0 and changed nothing.` : `Each price list was read ${amounts.length === 1 ? 'once' : `${amounts.length} times, once for each cake`}.`}`, {}, { gone: allOf(amounts).filter(([c, i]) => !amounts[c][i]) }, {}, { good: allOf(cost) })
        return cost
      },
      code: {
        python: `
def cost_in_shops(amounts, prices):
    cost = []                                         #@ begin
    for c in range(len(amounts)):
        row = []
        for s in range(len(prices[0])):
            total = 0
            for i in range(len(prices)):
                total += amounts[c][i] * prices[i][s]   #@ add
            row.append(total)                         #@ store
        cost.append(row)
    return cost                                       #@ end
`,
        js: `
function costInShops(amounts, prices) {
  const cost = [];                                    //@ begin
  for (let c = 0; c < amounts.length; c++) {
    const row = [];
    for (let s = 0; s < prices[0].length; s++) {
      let total = 0;
      for (let i = 0; i < prices.length; i++) {
        total += amounts[c][i] * prices[i][s];        //@ add
      }
      row.push(total);                                //@ store
    }
    cost.push(row);
  }
  return cost;                                        //@ end
}
`,
        java: `
class Solution {
  static int[][] costInShops(int[][] amounts, int[][] prices) {
    int cakes = amounts.length, kinds = prices.length, shops = prices[0].length;
    int[][] cost = new int[cakes][shops];             //@ begin
    for (int c = 0; c < cakes; c++) {
      for (int s = 0; s < shops; s++) {
        int total = 0;
        for (int i = 0; i < kinds; i++) {
          total += amounts[c][i] * prices[i][s];      //@ add
        }
        cost[c][s] = total;                           //@ store
      }
    }
    return cost;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> costInShops(const vector<vector<int>>& amounts,
                                const vector<vector<int>>& prices) {
  int cakes = amounts.size(), kinds = prices.size(), shops = prices[0].size();
  vector<vector<int>> cost(cakes, vector<int>(shops));   //@ begin
  for (int c = 0; c < cakes; c++) {
    for (int s = 0; s < shops; s++) {
      int total = 0;
      for (int i = 0; i < kinds; i++) {
        total += amounts[c][i] * prices[i][s];        //@ add
      }
      cost[c][s] = total;                             //@ store
    }
  }
  return cost;                                        //@ end
}
`,
      },
    },
    {
      id: 'ingredient-by-ingredient',
      name: 'Put one ingredient after the other into the bill',
      time: 'O(c · i · s)', space: 'O(1)',
      cost: 'If every amount is larger than 0, this takes just as many multiplications. But each amount of 0 saves a whole row of prices, one multiplication for each shop.',
      idea: [
        'Change the order of the loops. Take one cake and one ingredient, and buy this ingredient in all shops at once. The number of packs is the same everywhere, so the whole row of prices is multiplied by it.',
        'Add this row to the bill of the cake. The bill starts with zeros and grows with every ingredient. If the cake does not need the ingredient, leave out the whole row.',
      ],
      right: 'Each product of packs and price is added to the same place as before, only at another time. A sum does not change when its parts come in another order. The rows that are left out would only have added zeros.',
      use: 'Usually the better version: it leaves out zeros and reads whole rows, whose numbers lie side by side in memory. That is why it runs faster on large tables, even without a single 0.',
      views: { amounts: { type: 'grid', label: 'packs: cake c, ingredient i' }, prices: { type: 'grid', label: 'prices: ingredient i, shop s' }, cost: { type: 'grid', label: 'bill so far: cake c, shop s' } },
      *steps({ amounts, prices }) {
        const shops = prices[0].length, cost = amounts.map(() => prices[0].map(() => 0)), line = (r) => range(shops).map((s) => [r, s])
        let products = 0, skipped = 0
        const draw = (at, say, a = {}, p = {}, w = {}) => ({ at, say, vars: { products }, amounts: { ...need(amounts), tone: a }, prices: { ...price(prices), tone: p }, cost: { ...bill(cost), tone: w } })
        yield draw('begin', 'Every bill begins with 0. Now go through the first table, amount by amount.')
        for (const [c, i] of allOf(amounts)) {
          const x = amounts[c][i], done = { kept: range(c).flatMap(line) }
          if (!x) {
            skipped += shops
            yield draw('skip', `Cake ${c} does not need ingredient ${i}. Leave out the whole row i${i} of the prices, that saves ${count(shops, 'multiplication')}.`, { now: [[c, i]] }, { gone: line(i) }, done)
            continue
          }
          prices[i].forEach((y, s) => { cost[c][s] += x * y; products++ })
          yield draw('add', `Cake ${c} needs ${count(x, 'pack')} of ingredient ${i}. ${x === 1 ? `Take row i${i} as it is` : `Take row i${i} times ${x}`}: ${short(prices[i].map((y) => x * y).join(', '), 'one number for each shop')}. Add it to bill c${c}.`, { now: [[c, i]] }, { pair: line(i) }, { ...done, now: line(c) })
        }
        yield draw('end', `All amounts are used and the bills are complete. ${count(products, 'multiplication')}${skipped ? `, ${skipped} fewer than row times column.` : ', since no amount was 0.'}`, {}, {}, { good: allOf(cost) })
        return cost
      },
      code: {
        python: `
def cost_in_shops(amounts, prices):
    cost = [[0] * len(prices[0]) for _ in amounts]    #@ begin
    for c, needed in enumerate(amounts):
        bill = cost[c]
        for i, packs in enumerate(needed):
            if packs == 0:
                continue                              #@ skip
            for s, price in enumerate(prices[i]):
                bill[s] += packs * price              #@ add
    return cost                                       #@ end
`,
        js: `
function costInShops(amounts, prices) {
  const cost = amounts.map(() => Array(prices[0].length).fill(0));   //@ begin
  for (let c = 0; c < amounts.length; c++) {
    for (let i = 0; i < prices.length; i++) {
      const packs = amounts[c][i];
      if (packs === 0) continue;                      //@ skip
      for (let s = 0; s < prices[i].length; s++) {
        cost[c][s] += packs * prices[i][s];           //@ add
      }
    }
  }
  return cost;                                        //@ end
}
`,
        java: `
class Solution {
  static int[][] costInShops(int[][] amounts, int[][] prices) {
    int cakes = amounts.length, kinds = prices.length, shops = prices[0].length;
    int[][] cost = new int[cakes][shops];             //@ begin
    for (int c = 0; c < cakes; c++) {
      for (int i = 0; i < kinds; i++) {
        int packs = amounts[c][i];
        if (packs == 0) continue;                     //@ skip
        for (int s = 0; s < shops; s++) {
          cost[c][s] += packs * prices[i][s];         //@ add
        }
      }
    }
    return cost;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> costInShops(const vector<vector<int>>& amounts,
                                const vector<vector<int>>& prices) {
  int cakes = amounts.size(), kinds = prices.size(), shops = prices[0].size();
  vector<vector<int>> cost(cakes, vector<int>(shops, 0));   //@ begin
  for (int c = 0; c < cakes; c++) {
    for (int i = 0; i < kinds; i++) {
      int packs = amounts[c][i];
      if (packs == 0) continue;                       //@ skip
      for (int s = 0; s < shops; s++) {
        cost[c][s] += packs * prices[i][s];           //@ add
      }
    }
  }
  return cost;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies only the numbers in the same place',
      js: `
function costInShops(amounts, prices) {
  return amounts.map((row, c) => prices[0].map((_, s) => (row[s] ?? 0) * (prices[c]?.[s] ?? 0)));
}
`,
    },
    {
      name: 'Takes a row of the prices in place of a column',
      js: `
function costInShops(amounts, prices) {
  return amounts.map((row) => prices[0].map((_, s) => {
    let total = 0;
    for (let i = 0; i < row.length; i++) total += row[i] * (prices[s]?.[i] ?? 0);
    return total;
  }));
}
`,
    },
    {
      name: 'Gives one row for each shop',
      js: `
function costInShops(amounts, prices) {
  return prices[0].map((_, s) => amounts.map((row) => row.reduce((sum, x, i) => sum + x * prices[i][s], 0)));
}
`,
    },
    {
      name: 'Does not begin the sum at 0 again',
      js: `
function costInShops(amounts, prices) {
  const cost = [];
  for (let c = 0; c < amounts.length; c++) {
    const row = [];
    let total = 0;
    for (let s = 0; s < prices[0].length; s++) {
      for (let i = 0; i < prices.length; i++) total += amounts[c][i] * prices[i][s];
      row.push(total);
    }
    cost.push(row);
  }
  return cost;
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying place by place', text: 'For adding two tables that would be the way. Here the same place in both tables means nothing: in the first one the column is an ingredient, in the second one a shop.', wrong: 'Multiplies only the numbers in the same place', shows: { amounts: [[1, 2], [3, 4]], prices: [[5, 6], [7, 8]] } },
    { title: 'Walking along the wrong side', text: 'The ingredient is the column of the first table and the row of the second one. In the code it has to stand in the middle: `amounts[c][i]` and `prices[i][s]`. If the two `i` do not meet there, something is mixed up.', wrong: 'Takes a row of the prices in place of a column', shows: { amounts: [[1, 2], [3, 4]], prices: [[5, 6], [7, 8]] } },
    { title: 'Turning the answer', text: 'The answer takes its rows from the first table and its columns from the second one. With 2 cakes and 4 shops it has 2 rows, not 4.', wrong: 'Gives one row for each shop', shows: { amounts: [[1], [2]], prices: [[3, 4, 5]] } },
    { title: 'Carrying the sum along', text: 'Every number of the answer is a sum of its own. If the sum is set to 0 outside the loop over the shops, the second shop also pays for the first one.', wrong: 'Does not begin the sum at 0 again', shows: { amounts: [[1, 2]], prices: [[3, 1], [4, 1]] } },
  ],
  questions: [
    { q: 'Does the order of the two tables matter?', a: 'Yes. Prices times amounts often does not even fit, because the numbers of columns and rows differ. And if both are squares, the two orders usually give different answers. With plain numbers 3 · 5 and 5 · 3 are the same, with tables not.' },
    { q: 'How do I see quickly whether two tables fit?', a: 'Write the shapes side by side: 2 × 3 and 3 × 4. The two numbers in the middle have to be equal, and they disappear. The outer ones stay and give the shape of the answer, 2 × 4.' },
    { q: 'Is there a way with fewer multiplications?', a: 'Yes. In 1969 Volker Strassen showed how to multiply two tables of 2 × 2 blocks with seven products of blocks in place of eight. Used again inside the blocks this gives about n^2.81 in place of n^3. It is worth it only for tables with hundreds of rows, because it needs many more additions.' },
    { q: 'What if there are three tables or more?', a: 'You may choose which two are multiplied first. The answer stays the same, but the amount of work can differ greatly. Finding the best order is a problem of its own in this library.' },
    { q: 'What if a table is multiplied by itself many times?', a: 'Then the power can be found by doubling: from the second power to the fourth, the eighth, and so on. Twenty multiplications of tables lead to the power 1,048,576. The problem about the state after a billion steps lives from it. The numbers soon get too large for an `int` and even for a `double`, so often only a remainder is kept after each multiplication, for example the last three digits.' },
    { q: 'What is this used for outside of bakeries?', a: 'Turning and scaling points in a picture, the layers of neural networks, counting the ways through a network of roads. Always one table leads from A to B, the next one from B to C, and the product leads from A to C directly.' },
  ],
  related: ['cheapest-order-to-multiply-tables', 'state-after-a-billion-steps', 'swap-rows-and-columns'],
}
