const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const pizzas = (n) => (n === 1 ? '1 pizza' : `${n} pizzas`)
// Row i, place j: the rest of the number of ways to choose j of the first i toppings
const tableOf = (n, k, m) => { const t = [[1, ...Array(k).fill(0)]]; for (let i = 1; i <= n; i++) t.push(t[i - 1].map((x, j) => (j ? (x + t[i - 1][j - 1]) % m : 1))); return t }
// 3 + 6 = 9, and 9 leaves 2
const sumOf = (a, b, m) => `${a} + ${b} = ${a + b}${a + b < m ? '' : `, and that leaves ${(a + b) % m}`}`
const SHOWN = 30

export default {
  rank: 20003,
  title: 'Choose k of n with a table',
  also: ['n choose k without division', 'binomial coefficient with a table', 'number of combinations'],
  known: ['binomial coefficients', 'Pascal’s triangle'],
  level: 'easy',
  sections: ['number-theory'],
  parts: { 'dp-grids': 'grid-paths', 'number-theory': 'combinatorics' },
  tags: ['dynamic programming', 'combinations', 'remainders', 'recursion'],
  topics: [],
  about: 'How many different pizzas have exactly k of n toppings? Count them with sums only and give the remainder.',

  task: [
    'A baker has `n` different toppings. A guest wants a pizza with exactly `k` of them, each one at most once. It makes no difference which one is put on first.',
    'Count the different pizzas the baker can offer. The number soon gets very long, so return only the remainder it leaves when divided by `m`.',
    'A pizza with nothing on it is one pizza. If the guest wants more toppings than there are, the baker can offer none.',
  ],
  call: {
    name: 'countPizzas',
    takes: {
      n: { type: 'int', label: 'Toppings there are', min: 0, max: 1000, most: 6 },
      k: { type: 'int', label: 'Toppings on the pizza', min: 0, max: 1000, most: 6 },
      m: { type: 'int', label: 'Divide by', min: 2, max: 1000000000, most: 99 },
    },
    gives: 'int',
  },
  examples: [
    { in: { n: 5, k: 3, m: 7 }, out: 3, why: 'There are 10 pizzas with three of five toppings, and 10 leaves 3 when it is divided by 7.' },
    { in: { n: 4, k: 2, m: 50 }, out: 6, why: 'AB, AC, AD, BC, BD and CD. The number is smaller than 50, so it stays as it is.' },
    { in: { n: 2, k: 3, m: 10 }, out: 0, why: 'Three different toppings are wanted, but there are only two.' },
    { in: { n: 3, k: 0, m: 10 }, out: 1, why: 'The pizza with nothing on it.' },
  ],
  limits: [
    { is: '0 to 1,000 for n and for k', so: 'With 1,000 toppings and 500 on the pizza the full number has 300 digits. A table for it has about half a million cells.' },
    { is: 'm from 2 to 1,000,000,000', so: 'The sum of two remainders stays below 2,000 million and fits into an `int`. But m need not be a prime number, so dividing remainders is not possible.' },
  ],
  hints: [
    'Look at one topping, for example the last one. Which two kinds of pizzas are there as far as this topping is concerned?',
    'If it is on the pizza, how many toppings are still to be chosen, and out of how many? And if it is not?',
    'Both answers belong to a list with one topping less. So fill a table, one row for each topping. What stands in the row without any topping?',
  ],
  asks: {
    views: { toppings: { type: 'row', label: 'toppings', index: false } },
    *steps() {
      const draw = (say, on = []) => ({ say, toppings: { cells: 'ABCDE', tone: { good: on, gone: on.length ? upTo(5).filter((i) => !on.includes(i)) : [] } } })
      yield draw('Five toppings, and the guest wants three of them.')
      yield draw('One pizza: A, B and C. Putting on C first and A last makes the same pizza.', [0, 1, 2])
      yield draw('Another one: A, C and E.', [0, 2, 4])
      yield draw('There are 10 such pizzas. Divided by 7 they leave 3, so return 3.')
    },
  },
  hidden: [
    { name: 'No toppings, none wanted', in: { n: 0, k: 0, m: 2 }, breaks: 'Returning 0 for an empty list. The plain pizza is there all the same.' },
    { name: 'None wanted', in: { n: 6, k: 0, m: 5 }, breaks: 'A loop that only counts pizzas with something on them. There is one with nothing.' },
    { name: 'All of them', in: { n: 6, k: 6, m: 9 }, breaks: 'Counting orders. All toppings together can be put on in 720 orders, but it is one pizza.', catches: ['Counts every order'] },
    { name: 'One more than there are', in: { n: 4, k: 5, m: 10 }, breaks: 'Stopping as soon as all toppings are used. One is still missing then, so this is no pizza.', catches: ['Is content when the toppings run out'] },
    { name: 'One topping, two places', in: { n: 1, k: 2, m: 10 }, breaks: 'Filling the single row from the left. The one topping is found again in its own row and put on twice.', catches: ['Puts the same topping on twice'] },
    { name: 'The remainder is 0', in: { n: 6, k: 3, m: 4 }, breaks: 'Dividing after taking a remainder. 20 pizzas leave 0, but a product cut down on the way no longer fits the division.', catches: ['Divides the remainders'] },
    { name: 'Eighteen digits', size: 61, make: () => ({ n: 61, k: 30, m: 1000003 }), want: () => 195083, breaks: 'Taking the remainder at the end. The full number has 18 digits, and a number with a decimal point keeps only 16 of them.', catches: ['Takes the remainder only at the end', 'take-it-or-not'] },
    { name: 'Thirty digits', size: 100, make: () => ({ n: 100, k: 50, m: 999999937 }), want: () => 128406265, breaks: 'Keeping the full number in 64 bits. It has 30 digits, so take the remainder after every sum.', catches: ['Takes the remainder only at the end', 'take-it-or-not'] },
    { name: 'Largest size, half of them', size: 1000, make: (r, n) => ({ n, k: n >> 1, m: 1000000000 }), want: () => 821216320, breaks: 'Trying every pizza. Their number has 300 digits, and the same questions come back again and again.', catches: ['take-it-or-not', 'Takes the remainder only at the end'] },
    { name: 'Largest size, all but two', size: 1000, make: (r, n) => ({ n, k: n - 2, m: 999999999 }), want: () => 499500, breaks: 'Dividing remainders by numbers up to 998. To choose 998 to go on is to choose 2 to stay off: 499,500 pizzas.', catches: ['take-it-or-not', 'Puts the same topping on twice'] },
    { name: 'Largest size, every topping', size: 1000, make: (r, n) => ({ n, k: n, m: 2 }), want: () => 1, breaks: 'A table with one column too few. The answer stands in the very last column.', catches: ['take-it-or-not: python'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Every way that works with the full number. It has hundreds of digits here.', catches: ['take-it-or-not', 'Takes the remainder only at the end'] },
  ],
  random: (r, n) => (n ? { n, k: r.int(Math.floor(n / 4), Math.floor((3 * n) / 4)), m: r.int(900000000, 1000000000) } : { n: r.int(0, 6), k: r.int(0, 6), m: r.int(2, 30) }),

  approaches: [
    {
      id: 'take-it-or-not',
      name: 'Take the last topping or not',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every pizza is put together one by one, and there can be close to 2ⁿ of them. With 30 toppings and 15 on the pizza there are 155 million.',
      idea: [
        'Decide about the last topping. Either it stays off, then all k have to come from the other toppings. Or it goes on, then only k - 1 are still needed.',
        'Ask the same question for both cases and add the answers. When nothing more is needed, one pizza is ready. When more are needed than are left, there is none.',
      ],
      right: 'Each pizza either has the last topping or does not have it, so it is counted in exactly one of the two answers. The remainder may be taken after every sum, since it does not change the remainder of the total.',
      use: 'For small numbers, and to find the rule for the table. If you want the pizzas themselves, this is the way to list them.',
      views: { toppings: { type: 'row', label: 'toppings', index: false } },
      *steps({ n, k, m }) {
        let found = 0
        const draw = (at, say, on, done) => ({ at, say, vars: { pizzas: found }, toppings: { cells: LETTERS.slice(0, n).split(''), tone: { good: on, gone: done ? upTo(n).filter((i) => !on.includes(i)) : [] } } })
        yield draw('start', n ? `Begin with topping ${LETTERS[n - 1]} at the end: first all pizzas without it, then those with it.` : 'There are no toppings at all.', [], false)
        function* go(i, need, on) {
          if (need === 0) { found++; if (found <= SHOWN) yield draw('ready', `Pizza ${found}: ${on.length ? spoken(on.map((x) => LETTERS[x])) : 'nothing on it'}.${found === SHOWN ? ' The others follow in the same way.' : ''}`, [...on], true); return }
          if (i < need) return
          yield* go(i - 1, need, on)
          yield* go(i - 1, need - 1, [i - 1, ...on])
        }
        yield* go(n, k, [])
        yield draw('start', found ? `There ${found === 1 ? 'is' : 'are'} ${pizzas(found)}. ${found < m ? `That is less than ${m}, so the answer is ${found}.` : `Divided by ${m} that leaves ${found % m}.`}` : `${k} toppings are wanted and only ${n} are there. The answer is 0.`, [], false)
        return found % m
      },
      code: {
        python: `
def count_pizzas(n, k, m):
    def choose(i, need):
        if need == 0:
            return 1                                       #@ ready
        if i < need:
            return 0
        return (choose(i - 1, need) + choose(i - 1, need - 1)) % m

    return choose(n, k)                                    #@ start
`,
        js: `
function countPizzas(n, k, m) {
  function choose(i, need) {
    if (need === 0) return 1;                              //@ ready
    if (i < need) return 0;
    return (choose(i - 1, need) + choose(i - 1, need - 1)) % m;
  }
  return choose(n, k);                                     //@ start
}
`,
        java: `
class Solution {
  static int countPizzas(int n, int k, int m) {
    return choose(n, k, m);                                //@ start
  }

  static int choose(int i, int need, int m) {
    if (need == 0) return 1;                               //@ ready
    if (i < need) return 0;
    return (choose(i - 1, need, m) + choose(i - 1, need - 1, m)) % m;
  }
}
`,
        cpp: `
int choose(int i, int need, int m) {
  if (need == 0) return 1;                                 //@ ready
  if (i < need) return 0;
  return (choose(i - 1, need, m) + choose(i - 1, need - 1, m)) % m;
}

int countPizzas(int n, int k, int m) {
  return choose(n, k, m);                                  //@ start
}
`,
      },
    },
    {
      id: 'a-row-for-each-topping',
      name: 'A table with a row for each topping',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'One sum and one remainder for each cell: half a million for the largest number of pizzas, and a million cells when all 1,000 toppings are wanted.',
      idea: [
        'Row i belongs to the first i toppings, and column j to pizzas with j of them. The cell says how many such pizzas there are.',
        'The number without the new topping stands directly above. The number with it stands above and one to the left, because one topping less is needed. Add the two.',
        'Row 0 has no topping: a 1 for the plain pizza, and zeros for everything else. Column 0 is always 1.',
      ],
      right: 'A pizza from the first i toppings either leaves topping i off, and then it is counted in the cell above, or it has it on, and without it is one of the pizzas counted above on the left. Both cells belong to the row before, so they are finished.',
      use: 'When you need many different values of n and k for the same m. Afterwards each answer is one look into the table.',
      views: { table: { type: 'grid', label: 'toppings there down, wanted across' } },
      *steps({ n, k, m }) {
        const all = tableOf(n, k, m), table = all.map((row, i) => row.map((x, j) => (i === 0 || j === 0 ? x : '')))
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, table: { rows: table, top: upTo(k + 1), left: upTo(n + 1), tone, arrows } })
        yield draw('begin', 'Without toppings there is only the plain pizza: a 1, then zeros. And the plain pizza is there in every row.', {}, { good: upTo(n + 1).map((i) => [i, 0]) })
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= Math.min(i, k); j++) {
            table[i][j] = all[i][j]
            yield draw('add', `${i === 1 ? 'With 1 topping' : `With ${i} toppings`}, ${j} wanted: ${all[i - 1][j]} without the new one and ${all[i - 1][j - 1]} with it. ${sumOf(all[i - 1][j], all[i - 1][j - 1], m)}.`, { i, j }, { good: [[i, j]], pair: [[i - 1, j], [i - 1, j - 1]] }, [[[i - 1, j], [i, j]], [[i - 1, j - 1], [i, j]]])
          }
          for (let j = i + 1; j <= k; j++) table[i][j] = 0
        }
        yield draw('end', `${n} there, ${k} wanted: the answer is ${all[n][k]}.`, {}, { good: [[n, k]] })
        return all[n][k]
      },
      code: {
        python: `
def count_pizzas(n, k, m):
    table = [[1] + [0] * k for _ in range(n + 1)]          #@ begin
    for i in range(1, n + 1):
        for j in range(1, k + 1):
            table[i][j] = (table[i - 1][j] + table[i - 1][j - 1]) % m   #@ add
    return table[n][k]                                     #@ end
`,
        js: `
function countPizzas(n, k, m) {
  const table = Array.from({ length: n + 1 }, () => [1, ...new Array(k).fill(0)]);   //@ begin
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= k; j++) {
      table[i][j] = (table[i - 1][j] + table[i - 1][j - 1]) % m;   //@ add
    }
  }
  return table[n][k];                                      //@ end
}
`,
        java: `
class Solution {
  static int countPizzas(int n, int k, int m) {
    int[][] table = new int[n + 1][k + 1];
    for (int[] row : table) row[0] = 1;                    //@ begin
    for (int i = 1; i <= n; i++) {
      for (int j = 1; j <= k; j++) {
        table[i][j] = (table[i - 1][j] + table[i - 1][j - 1]) % m;   //@ add
      }
    }
    return table[n][k];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countPizzas(int n, int k, int m) {
  vector<vector<int>> table(n + 1, vector<int>(k + 1, 0));
  for (auto& row : table) row[0] = 1;                      //@ begin
  for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= k; j++) {
      table[i][j] = (table[i - 1][j] + table[i - 1][j - 1]) % m;   //@ add
    }
  }
  return table[n][k];                                      //@ end
}
`,
      },
    },
    {
      id: 'one-row-from-the-right',
      name: 'One row, filled from the right',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: 'The same sums as in the table. But in place of up to a million cells only k + 1 numbers are kept.',
      idea: [
        'A new row needs only the row before, so write it over the old one. Each place gets its own old number plus the old number of the place on its left.',
        'Go from right to left. Then the place on the left has not been changed yet in this round and still counts the pizzas without the new topping.',
      ],
      right: 'When place j is changed, `ways[j]` and `ways[j - 1]` both hold numbers of the row before, which are the two cells the table would use. From left to right, `ways[j - 1]` would already include the new topping, and it could be put on a second time.',
      use: 'The usual answer for a single question. For packing a bag with single items the row runs from the right for the same reason.',
      views: { ways: { type: 'row', label: 'ways: pizzas with 0, 1, 2 … toppings' } },
      *steps({ n, k, m }) {
        const ways = [1, ...Array(k).fill(0)]
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, ways: { cells: ways, tone } })
        yield draw('begin', 'No topping yet: one plain pizza, and none with more on it.', {}, { good: [0] })
        for (let i = 1; i <= n; i++) {
          for (let j = Math.min(i, k); j > 0; j--) {
            const old = ways[j]
            ways[j] = (old + ways[j - 1]) % m
            yield draw([...(j === Math.min(i, k) ? ['topping'] : []), 'add'], `Topping ${i}, ${j} wanted: ${sumOf(old, ways[j - 1], m)}.`, { i, j }, { good: [j], pair: [j - 1], kept: upTo(k + 1).filter((x) => x > j && x <= i) })
          }
        }
        yield draw('end', `All toppings had their turn. Place ${k} holds the answer: ${ways[k]}.`, {}, { good: [k] })
        return ways[k]
      },
      code: {
        python: `
def count_pizzas(n, k, m):
    ways = [1] + [0] * k                                   #@ begin
    for i in range(1, n + 1):                              #@ topping
        for j in range(min(i, k), 0, -1):
            ways[j] = (ways[j] + ways[j - 1]) % m          #@ add
    return ways[k]                                         #@ end
`,
        js: `
function countPizzas(n, k, m) {
  const ways = new Array(k + 1).fill(0);
  ways[0] = 1;                                             //@ begin
  for (let i = 1; i <= n; i++) {                           //@ topping
    for (let j = Math.min(i, k); j > 0; j--) {
      ways[j] = (ways[j] + ways[j - 1]) % m;               //@ add
    }
  }
  return ways[k];                                          //@ end
}
`,
        java: `
class Solution {
  static int countPizzas(int n, int k, int m) {
    int[] ways = new int[k + 1];
    ways[0] = 1;                                           //@ begin
    for (int i = 1; i <= n; i++) {                         //@ topping
      for (int j = Math.min(i, k); j > 0; j--) {
        ways[j] = (ways[j] + ways[j - 1]) % m;             //@ add
      }
    }
    return ways[k];                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countPizzas(int n, int k, int m) {
  vector<int> ways(k + 1, 0);
  ways[0] = 1;                                             //@ begin
  for (int i = 1; i <= n; i++) {                           //@ topping
    for (int j = min(i, k); j > 0; j--) {
      ways[j] = (ways[j] + ways[j - 1]) % m;               //@ add
    }
  }
  return ways[k];                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the same topping on twice',
      js: `
function countPizzas(n, k, m) {
  const ways = new Array(k + 1).fill(0);
  ways[0] = 1;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) ways[j] = (ways[j] + ways[j - 1]) % m;
  return ways[k];
}
`,
    },
    {
      name: 'Counts every order',
      js: `
function countPizzas(n, k, m) {
  let ways = 1;
  for (let i = 0; i < k; i++) ways = (ways * Math.max(0, n - i)) % m;
  return ways;
}
`,
    },
    {
      name: 'Is content when the toppings run out',
      js: `
function countPizzas(n, k, m) {
  const ways = Array.from({ length: n + 1 }, () => new Array(k + 1).fill(1));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k; j++) ways[i][j] = j >= i ? 1 : (ways[i - 1][j] + ways[i - 1][j - 1]) % m;
  return ways[n][k];
}
`,
    },
    {
      name: 'Divides the remainders',
      js: `
function countPizzas(n, k, m) {
  let ways = 1;
  for (let i = 1; i <= k; i++) ways = Math.floor((ways * Math.max(0, n - i + 1)) / i) % m;
  return ways;
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function countPizzas(n, k, m) {
  const ways = new Array(k + 1).fill(0);
  ways[0] = 1;
  for (let i = 1; i <= n; i++) for (let j = k; j > 0; j--) ways[j] += ways[j - 1];
  return ways[k] % m;
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling the single row from the left', text: 'Then the place on the left has the new topping in it already, and the same topping goes on a second time. What you count this way are pizzas that may have a topping several times.', wrong: 'Puts the same topping on twice', shows: { n: 1, k: 2, m: 10 } },
    { title: 'Counting orders in place of pizzas', text: 'Five for the first, four for the second, three for the third topping: that counts each pizza once for every order in which it can be made.', wrong: 'Counts every order', shows: { n: 4, k: 2, m: 50 } },
    { title: 'Forgetting that there may be too few', text: 'If more toppings are wanted than there are, the answer is 0. The zeros in row 0 take care of it. A rule that gives 1 as soon as the toppings run out does not.', wrong: 'Is content when the toppings run out', shows: { n: 2, k: 3, m: 10 } },
    { title: 'Dividing a remainder', text: 'The short formula multiplies and divides by turns. After a remainder was taken, the product can often no longer be divided without a rest, and the result is wrong.', wrong: 'Divides the remainders', shows: { n: 6, k: 3, m: 4 } },
    { title: 'The remainder comes too late', text: 'The full number of pizzas has up to 300 digits. Take the remainder after every sum, and no number ever gets larger than twice m. Small tests never show this mistake, since 64 bits are enough for them.' },
  ],
  questions: [
    { q: 'Why not use the formula with factorials?', a: 'It needs a division. Remainders can be divided only if the divisor has an inverse, and for any number m that is not sure. If m is a large prime number, the formula works with inverses and is much faster for many questions.' },
    { q: 'Can I save work when k is large?', a: 'Yes. To choose the k toppings that go on is the same as to choose the n - k that stay off. So replace k by the smaller of the two before you begin. Then at most half of the columns are needed.' },
    { q: 'What does the table have to do with ways through a grid?', a: 'Go down for every topping, and one to the right as well if it is put on. Each pizza is one way from the upper left corner to row n and column k. So the table counts ways in a grid, only slightly pushed together.' },
    { q: 'How would I list the pizzas themselves?', a: 'With the recursion: carry along the list of toppings that are on. When nothing more is needed, give out the list. This takes as long as there are pizzas, so it is good for small numbers only.' },
  ],
  related: ['row-of-the-number-triangle', 'choose-k-of-n-with-a-remainder', 'ways-through-a-grid'],
}
