const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const M = 1000000007
const LIMIT = 9000000000000000
const times = (list) => list.reduce((a, b) => a * b, 1)

// The power of three as JavaScript, with the places open where people go wrong
const threes = ({ small = 'if (n <= 3) return n - 1;', one = 'if (rest === 1) { count -= 1; factor = 4n; }', count = 'Math.floor(n / 3)' } = {}) => `
function mostDinners(n) {
  const M = 1000000007n;
  ${small}
  let count = ${count}, factor = 1n, base = 3n;
  const rest = n % 3;
  ${one}
  if (rest === 2) factor = 2n;
  while (count > 0) {
    if (count % 2 === 1) factor = factor * base % M;
    base = base * base % M;
    count = Math.floor(count / 2);
  }
  return Number(factor);
}
`

export default {
  rank: 25002,
  title: 'Largest product of the parts of a number',
  known: ['integer break'],
  also: ['break an integer into a sum with the largest product', 'cut a rope for the largest product', 'split a number into threes', 'maximum product of a partition'],
  level: 'medium',
  sections: ['greedy', 'dp-sequences'],
  parts: { numbers: 'powers-and-sequences' },
  tags: ['maths', 'greedy', 'remainders'],
  topics: [],
  about: 'Divide n dishes among the courses of a menu so that the guests can put together the most different dinners.',

  task: [
    'A cook has `n` different dishes and writes a menu with several courses. Each dish goes into one course, and there have to be **at least two courses** with at least one dish each. A guest chooses exactly one dish from every course.',
    'With 6 dishes in the first course and 7 in the second there are 6 · 7 = 42 different dinners. How many can there be at most, if the cook divides the dishes well?',
    'This number gets very large. Return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'mostDinners',
    takes: { n: { type: 'long', label: 'Dishes', min: 2, max: LIMIT, most: 20 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 13 }, out: 108, why: 'Four courses with 3, 3, 3 and 4 dishes give 3 · 3 · 3 · 4 = 108 dinners.' },
    { in: { n: 11 }, out: 54, why: '3 · 3 · 3 · 2 is 54. With 4, 4 and 3 dishes there are only 48.' },
    { in: { n: 3 }, out: 2, why: 'There have to be two courses, so one gets 2 dishes and the other 1.' },
  ],
  limits: [
    { is: 'n goes from 2 to 9,000,000,000,000,000', so: 'That many dishes cannot be handed out one course at a time. And n does not fit into 32 bits.' },
    { is: 'The answer is a remainder', so: 'Two remainders do not tell which of the numbers behind them is larger. So you have to know the best division before you multiply.' },
  ],
  hints: [
    'Try small numbers by hand, from 4 to 12. Which sizes of courses come up in the best menus, and which never do?',
    'Take a course with 5 or more dishes and make two of it, one with 3 dishes and one with the rest. Is the product larger or smaller after that?',
    'Three courses with 2 dishes and two courses with 3 dishes need the same number of dishes. Which of them is better? So how many twos can there be at most?',
  ],
  asks: {
    views: { menu: { type: 'row', bars: true, index: false, label: 'dishes in each course' } },
    *steps() {
      const menu = (cells, tone = {}) => ({ cells, tone })
      yield { say: '13 dishes have to go on a menu with at least two courses. With 6 and 7 dishes there are 6 · 7 = 42 dinners.', vars: { n: 13, dinners: 42 }, menu: menu([6, 7]) }
      yield { say: 'With three courses of 4, 4 and 5 dishes there are 80.', vars: { n: 13, dinners: 80 }, menu: menu([4, 4, 5]) }
      yield { say: 'Very small courses do not help: 2, 2, 2, 2, 2, 2 and 1 give only 64. The course with a single dish leaves no choice.', vars: { n: 13, dinners: 64 }, menu: menu([2, 2, 2, 2, 2, 2, 1], { bad: [6] }) }
      yield { say: '3, 3, 3 and 4 dishes give 108 dinners, and no other menu gives more. Return 108.', vars: { n: 13, dinners: 108 }, menu: menu([3, 3, 3, 4], { good: [0, 1, 2, 3] }) }
    },
  },
  hidden: [
    { name: 'Two dishes', in: { n: 2 }, breaks: 'Leaving both dishes in one course. Two courses are asked for, and 1 · 1 is 1.', catches: ['Allows a single course'] },
    { name: 'One more than three', in: { n: 4 }, breaks: 'Taking a 3 and leaving a 1. 3 · 1 is 3, but 2 · 2 is 4.', catches: ['Leaves a course with one dish'] },
    { name: 'Only threes', in: { n: 21 }, breaks: 'Dividing into twos, or into two courses of about equal size. Seven threes give 2,187.', catches: ['Uses twos only', 'Makes two equal courses'] },
    { name: 'The first product beyond the remainder', in: { n: 61 }, breaks: 'Comparing remainders. The best product is 4,649,045,868 and leaves 649,045,840, so smaller products look better.', catches: ['Compares remainders', 'Leaves a course with one dish'] },
    { name: 'Exact in 64 bits only', in: { n: 109 }, breaks: 'Working out the whole product as a decimal number. It has 18 digits, and only about 16 are exact.', catches: ['Works with decimal numbers', 'Compares remainders'] },
    { name: 'A few hundred dishes', in: { n: 500 }, breaks: 'Every way that needs the whole product. It has 80 digits, so the remainder has to be taken on the way.', catches: ['Works with decimal numbers', 'Compares remainders', 'Uses twos only'] },
    { name: 'Two million dishes', size: 2000000, make: (r, n) => ({ n }), breaks: 'A table in which each entry looks at all smaller ones. That makes two million million steps.', catches: ['table-of-all-menus', 'Works with decimal numbers'] },
    { name: 'The largest n', size: LIMIT, make: 'worst', breaks: 'Handing out one course after the other. That would be 3,000,000,000,000,000 courses.', catches: ['table-of-all-menus', 'threes-one-by-one', 'Keeps the exponent in 32 bits'] },
    { name: 'One less than the largest n', size: LIMIT, make: (r, n) => ({ n: n - 1 }), breaks: 'Forgetting the 2 that is left over, or a power with an exponent that was cut to 32 bits.', catches: ['table-of-all-menus', 'threes-one-by-one', 'Keeps the exponent in 32 bits'] },
    { name: 'Two less than the largest n', size: LIMIT, make: (r, n) => ({ n: n - 2 }), breaks: 'Leaving a course with one dish at the end. A 3 and the 1 have to become a 4.', catches: ['table-of-all-menus', 'threes-one-by-one', 'Leaves a course with one dish'] },
    { name: 'A large n, by chance', size: LIMIT, make: 'random', breaks: 'Every way whose steps grow with n.', catches: ['table-of-all-menus', 'threes-one-by-one', 'Keeps the exponent in 32 bits'] },
  ],
  random: (r, size) => ({ n: size ? r.int(Math.max(2, Math.floor(size * 0.8)), size) : r.chance(0.3) ? r.int(2, 4) : r.int(5, 20) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'table-of-all-menus',
      name: 'A table for every number of dishes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each number of dishes all sizes of the first course are tried. With 2,000,000 dishes that would be two million million steps.',
      idea: [
        'Find the best menu for 1 dish, then for 2, for 3 and so on. For `k` dishes try every size of the first course. The rest is smaller than `k`, and its best product stands in the table already.',
        'The `k` dishes may also stay together in one course. Only at the end, for `n` itself, this is not allowed.',
        'The products get far too long to be compared. So keep two things for each `k`: the **logarithm** of the product for comparing, and its remainder for the answer. The logarithm of a product is the sum of the logarithms.',
      ],
      right: 'The best menu for `k` dishes has some first course. If the rest of it were not the best for its dishes, a better rest would make the whole better. So the best one is among those that are tried. Two different products of such menus differ by more than a tenth near the best, so the small error of a logarithm never decides.',
      use: 'For a few thousand dishes. It also works when other rules are added, for example that no course may have exactly 3 dishes.',
      views: { table: { type: 'grid', label: 'best product, and below it the first course' } },
      *steps({ n }) {
        const best = [1], first = [0]
        const draw = (k, tone) => { const from = Math.max(1, k - 8), ks = range(from, Math.max(k, Math.min(n, 9)) + 1); return { rows: [ks.map((x) => best[x] ?? ''), ks.map((x) => (x <= k && first[x] !== undefined ? (first[x] === x ? 'all' : first[x]) : ''))], top: ks, tone: { [tone]: [[0, k - from], [1, k - from]], ...(first[k] !== k && first[k] && k - first[k] >= from ? { pair: [[0, k - first[k] - from]] } : {}) } } }
        for (let k = 1; k <= n; k++) {
          let top = k < n ? k : 0, size = k < n ? k : 0
          for (let f = 1; f < k; f++) if (f * best[k - f] > top) { top = f * best[k - f]; size = f }
          best.push(top); first.push(size)
          yield { at: size === k ? 'whole' : 'better', say: size === k ? `${k} ${k === 1 ? 'dish stays' : 'dishes stay'} together. No division gives more than ${k}.` : `${k} dishes: best with ${size} in the first course. The other ${k - size} give ${best[k - size]}, and ${size} · ${best[k - size]} is ${top}.`, vars: { k, product: top }, table: draw(k, 'now') }
        }
        yield { at: 'end', say: `All ${n} dishes are on the menu. The most dinners are ${best[n]}.`, vars: { answer: best[n] }, table: draw(n, 'good') }
        return best[n] % M
      },
      code: {
        python: `
from math import log

def most_dinners(n):
    size, remainder = [0.0], [1]         # logarithm and remainder of the best product
    for k in range(1, n + 1):
        best, kept = -1.0, 0
        if k < n:
            best, kept = log(k), k       #@ whole
        for first in range(1, k):
            value = log(first) + size[k - first]
            if value > best:
                best = value             #@ better
                kept = first * remainder[k - first] % 1000000007   #@ better
        size.append(best)
        remainder.append(kept)
    return remainder[n]                  #@ end
`,
        js: `
function mostDinners(n) {
  const size = [0], remainder = [1];     // logarithm and remainder of the best product
  for (let k = 1; k <= n; k++) {
    let best = -1, kept = 0;
    if (k < n) {
      best = Math.log(k);                //@ whole
      kept = k;                          //@ whole
    }
    for (let first = 1; first < k; first++) {
      const value = Math.log(first) + size[k - first];
      if (value > best) {
        best = value;                    //@ better
        kept = first * remainder[k - first] % 1000000007;   //@ better
      }
    }
    size.push(best);
    remainder.push(kept);
  }
  return remainder[n];                   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int mostDinners(long n) {
    List<Double> size = new ArrayList<>(List.of(0.0));     // logarithm of the best product
    List<Long> remainder = new ArrayList<>(List.of(1L));   // and its remainder
    for (int k = 1; k <= n; k++) {
      double best = -1;
      long kept = 0;
      if (k < n) {
        best = Math.log(k);              //@ whole
        kept = k;                        //@ whole
      }
      for (int first = 1; first < k; first++) {
        double value = Math.log(first) + size.get(k - first);
        if (value > best) {
          best = value;                  //@ better
          kept = first * remainder.get(k - first) % 1000000007;   //@ better
        }
      }
      size.add(best);
      remainder.add(kept);
    }
    return (int) (long) remainder.get((int) n);   //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

int mostDinners(long long n) {
  vector<double> size = {0};             // logarithm of the best product
  vector<long long> remainder = {1};     // and its remainder
  for (long long k = 1; k <= n; k++) {
    double best = -1;
    long long kept = 0;
    if (k < n) {
      best = log(k);                     //@ whole
      kept = k;                          //@ whole
    }
    for (long long first = 1; first < k; first++) {
      double value = log(first) + size[k - first];
      if (value > best) {
        best = value;                    //@ better
        kept = first * remainder[k - first] % 1000000007;   //@ better
      }
    }
    size.push_back(best);
    remainder.push_back(kept);
  }
  return remainder[n];                   //@ end
}
`,
      },
    },
    {
      id: 'threes-one-by-one',
      name: 'Hand out threes',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step for every course, and there are about n / 3 of them. With two million dishes that is quick, with the largest n it would take weeks.',
      idea: [
        'Look at the table of small numbers: the best menus have courses with 3 dishes, and at the end perhaps one or two with 2. So nothing has to be tried any more.',
        'As long as more than 4 dishes are left, make a course with 3 of them and multiply the product by 3. Take the remainder at once, so that the number stays small.',
        'Stop at 4, 3 or 2 dishes and multiply by this rest. The **4 stays a 4**, because 2 · 2 is as much as 4, and 3 · 1 is less. For `n` up to 3 the rule of two courses leaves only 1 and `n - 1`.',
      ],
      right: [
        'A course with 1 dish is a waste: put that dish into another course, and the product grows. A course with 5 or more dishes can be divided into 3 and the rest, and 3 · (k - 3) is larger than `k` from 5 on. A 4 is as good as 2 and 2.',
        'So twos and threes are enough. And three twos need as many dishes as two threes, but 2 · 2 · 2 is 8 and 3 · 3 is 9. So there are at most two twos, and for each `n` only one such menu is left.',
      ],
      use: 'When the single courses are needed, not only the product. For the product alone the power below is enough.',
      views: { menu: { type: 'row', bars: true, index: false, label: 'courses, and the dishes that are left' } },
      *steps({ n }) {
        if (n <= 3) { yield { at: 'small', say: `With ${n} dishes two courses can only get 1 and ${n - 1}. That gives ${n - 1}.`, vars: { n }, menu: { cells: [1, n - 1], tone: { good: [0, 1] } } }; return n - 1 }
        const menu = []
        let rest = n
        yield { at: 'begin', say: `All ${n} dishes are left, and the product begins with 1.`, vars: { left: rest, product: 1 }, menu: { cells: [rest], tone: {} } }
        while (rest > 4) {
          menu.push(3); rest -= 3
          yield { at: 'three', say: `${rest + 3} are more than 4. Make a course with 3 dishes, and ${rest} are left.`, vars: { left: rest, product: times(menu) }, menu: { cells: [...menu, rest], tone: { kept: range(0, menu.length - 1), now: [menu.length - 1] } } }
        }
        menu.push(rest)
        yield { at: 'last', say: `${rest} dishes are left${rest === 4 ? '. 2 · 2 gives the same as 4, so leave them together' : ', and they stay together'}. ${times(menu.slice(0, -1))} · ${rest} is ${times(menu)}.`, vars: { product: times(menu) }, menu: { cells: menu, tone: { good: range(0, menu.length) } } }
        return times(menu) % M
      },
      code: {
        python: `
def most_dinners(n):
    if n <= 3:
        return n - 1                     #@ small
    product = 1                          #@ begin
    while n > 4:
        product = product * 3 % 1000000007   #@ three
        n -= 3                           #@ three
    return product * n % 1000000007      #@ last
`,
        js: `
function mostDinners(n) {
  if (n <= 3) return n - 1;              //@ small
  let product = 1;                       //@ begin
  while (n > 4) {
    product = product * 3 % 1000000007;  //@ three
    n -= 3;                              //@ three
  }
  return product * n % 1000000007;       //@ last
}
`,
        java: `
class Solution {
  static int mostDinners(long n) {
    if (n <= 3) return (int) n - 1;      //@ small
    long product = 1;                    //@ begin
    while (n > 4) {
      product = product * 3 % 1000000007;   //@ three
      n -= 3;                            //@ three
    }
    return (int) (product * n % 1000000007);   //@ last
  }
}
`,
        cpp: `
int mostDinners(long long n) {
  if (n <= 3) return n - 1;              //@ small
  long long product = 1;                 //@ begin
  while (n > 4) {
    product = product * 3 % 1000000007;  //@ three
    n -= 3;                              //@ three
  }
  return product * n % 1000000007;       //@ last
}
`,
      },
    },
    {
      id: 'power-of-three',
      name: 'A power of three by halving',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The number of threes is halved in each round. Even for the largest n these are only 52 rounds.',
      idea: [
        'The menu is known, so count its threes instead of handing them out. Divide `n` by 3. If nothing is left over, there are only threes. If 2 are left over, they are one more course.',
        'If **1 is left over**, take one three back: 3 and 1 become a 4.',
        'What remains is a power of 3 with a very large exponent. Work it out by squaring: 3, 9, 81 and so on are the powers for 1, 2, 4 threes. Halve the count again and again, and multiply by the current power whenever the count is odd.',
      ],
      right: 'The menu is the same as with handing out threes. For the power: a count of `c` threes is either twice `c / 2`, and then the squared base does the same with half the count. Or it is odd, and then one factor goes into the product first. So product times the base to the power of the count never changes, and at the end the count is 0.',
      use: 'For every n in this question. Halving the exponent is worth knowing, since it comes up wherever a remainder of a large power is needed.',
      views: { menu: { type: 'row', bars: true, index: false, label: 'dishes in each course' }, powers: { type: 'row', index: false, label: 'powers of three, squared each time' } },
      *steps({ n }) {
        if (n <= 3) { yield { at: 'small', say: `With ${n} dishes two courses can only get 1 and ${n - 1}. That gives ${n - 1}.`, vars: { n }, menu: { cells: [1, n - 1], tone: { good: [0, 1] } }, powers: { cells: ['–'] } }; return n - 1 }
        let count = Math.floor(n / 3), factor = 1, base = 3
        const rest = n % 3, parts = (c, last) => [...Array(c).fill(3), ...(last ? [last] : [])]
        yield { at: 'divide', say: `${n} dishes give ${count} threes${rest ? `, and ${rest} ${rest === 1 ? 'is' : 'are'} left over` : ' and nothing is left over'}.`, vars: { n, count, product: 1 }, menu: { cells: parts(count, rest), tone: rest ? { now: [count] } : {} }, powers: { cells: [3] } }
        if (rest === 1) { count--; factor = 4; yield { at: 'four', say: `A course with 1 dish is a waste. Take one three back and make a 4 of both. ${count} ${count === 1 ? 'three stays' : 'threes stay'}.`, vars: { n, count, product: 4 }, menu: { cells: parts(count, 4), tone: { now: [count] } }, powers: { cells: [3] } } }
        if (rest === 2) { factor = 2; yield { at: 'two', say: 'The 2 that are left over are a course of their own. So the product begins with 2.', vars: { n, count, product: 2 }, menu: { cells: parts(count, 2), tone: { now: [count] } }, powers: { cells: [3] } } }
        const menu = { cells: parts(count, factor > 1 ? factor : 0) }, powers = [3], used = []
        while (count > 0) {
          const odd = count % 2 === 1, was = factor
          if (odd) { factor *= base; used.push(powers.length - 1) }
          const now = powers.length - 1, half = Math.floor(count / 2)
          yield { at: odd ? ['take', 'square'] : 'square', say: `${count} is ${odd ? `odd, so multiply: ${was} · ${base} is ${factor}.` : `even, so ${base} is not used.`} ${half ? `Half of it is ${half}, and ${base} · ${base} is ${base * base}.` : 'Nothing is left to halve.'}`, vars: { n, count, product: factor }, menu, powers: { cells: [...powers], tone: { kept: used.filter((i) => i !== now), now: [now] } } }
          if (half) powers.push(base * base)
          base *= base; count = half
        }
        yield { at: 'end', say: `The count is 0. The most dinners are ${factor}.`, vars: { n, count, product: factor }, menu: { ...menu, tone: { good: range(0, menu.cells.length) } }, powers: { cells: powers, tone: { kept: used } } }
        return factor % M
      },
      code: {
        python: `
def most_dinners(n):
    if n <= 3:
        return n - 1                     #@ small
    count, rest = divmod(n, 3)           #@ divide
    product, base = 1, 3                 #@ divide
    if rest == 1:
        count, product = count - 1, 4    #@ four
    if rest == 2:
        product = 2                      #@ two
    while count > 0:
        if count % 2 == 1:
            product = product * base % 1000000007   #@ take
        base = base * base % 1000000007  #@ square
        count //= 2                      #@ square
    return product                       #@ end
`,
        js: `
function mostDinners(n) {
  const M = 1000000007n;
  if (n <= 3) return n - 1;              //@ small
  let count = Math.floor(n / 3);         //@ divide
  let product = 1n, base = 3n;           //@ divide
  if (n % 3 === 1) {
    count--;                             //@ four
    product = 4n;                        //@ four
  }
  if (n % 3 === 2) {
    product = 2n;                        //@ two
  }
  while (count > 0) {
    if (count % 2 === 1) {
      product = product * base % M;      //@ take
    }
    base = base * base % M;              //@ square
    count = Math.floor(count / 2);       //@ square
  }
  return Number(product);                //@ end
}
`,
        java: `
class Solution {
  static int mostDinners(long n) {
    if (n <= 3) return (int) n - 1;      //@ small
    long count = n / 3;                  //@ divide
    long product = 1, base = 3;          //@ divide
    if (n % 3 == 1) {
      count--;                           //@ four
      product = 4;                       //@ four
    }
    if (n % 3 == 2) {
      product = 2;                       //@ two
    }
    while (count > 0) {
      if (count % 2 == 1) {
        product = product * base % 1000000007;   //@ take
      }
      base = base * base % 1000000007;   //@ square
      count /= 2;                        //@ square
    }
    return (int) product;                //@ end
  }
}
`,
        cpp: `
int mostDinners(long long n) {
  if (n <= 3) return n - 1;              //@ small
  long long count = n / 3;               //@ divide
  long long product = 1, base = 3;       //@ divide
  if (n % 3 == 1) {
    count--;                             //@ four
    product = 4;                         //@ four
  }
  if (n % 3 == 2) {
    product = 2;                         //@ two
  }
  while (count > 0) {
    if (count % 2 == 1) {
      product = product * base % 1000000007;   //@ take
    }
    base = base * base % 1000000007;     //@ square
    count /= 2;                          //@ square
  }
  return product;                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves a course with one dish', js: threes({ one: '' }) },
    { name: 'Allows a single course', js: threes({ small: 'if (n <= 3) return n;' }) },
    { name: 'Makes two equal courses', js: `
function mostDinners(n) {
  const half = BigInt(Math.floor(n / 2));
  return Number(half * (BigInt(n) - half) % 1000000007n);
}
` },
    { name: 'Uses twos only', js: `
function mostDinners(n) {
  const M = 1000000007n;
  if (n <= 3) return n - 1;
  let product = n % 2 === 1 ? 3n : 1n, base = 2n;
  for (let count = Math.floor((n - (n % 2) * 3) / 2); count > 0; count = Math.floor(count / 2)) {
    if (count % 2 === 1) product = product * base % M;
    base = base * base % M;
  }
  return Number(product);
}
` },
    { name: 'Compares remainders', js: `
function mostDinners(n) {
  const best = [1];
  for (let k = 1; k <= n; k++) {
    best[k] = k < n ? k : 0;
    for (let first = 1; first < k; first++) {
      best[k] = Math.max(best[k], first * best[k - first] % 1000000007);
    }
  }
  return best[n];
}
` },
    { name: 'Works with decimal numbers', js: `
function mostDinners(n) {
  if (n <= 3) return n - 1;
  const count = Math.floor(n / 3), rest = n % 3;
  if (rest === 0) return Math.pow(3, count) % 1000000007;
  if (rest === 1) return Math.pow(3, count - 1) * 4 % 1000000007;
  return Math.pow(3, count) * 2 % 1000000007;
}
` },
    { name: 'Keeps the exponent in 32 bits', js: threes({ count: 'Math.floor(n / 3) | 0' }) },
  ],
  mistakes: [
    { title: 'A course with one dish at the end', text: 'If 1 is left over after dividing by 3, the last course would have one dish and change nothing. Take a three back: 4 instead of 3 · 1 makes the product a third larger.', wrong: 'Leaves a course with one dish', shows: { n: 7 } },
    { title: 'Forgetting the rule of two courses', text: 'For 2 and 3 dishes one single course would be the best, but it is not allowed. These two numbers need an answer of their own. From 4 on the rule makes no difference.', wrong: 'Allows a single course', shows: { n: 3 } },
    { title: 'Twos look just as good', text: 'With up to 5 dishes twos do as well as threes. From 6 on they lose: 2 · 2 · 2 is 8 and 3 · 3 is 9.', wrong: 'Uses twos only', shows: { n: 9 } },
    { title: 'Comparing what is left after dividing', text: 'A larger product can have a smaller remainder. So a table that keeps the largest remainder goes wrong as soon as a product gets above 1,000,000,007. Compare logarithms, or find the best menu before you multiply.' },
    { title: 'Squares beyond 53 bits', text: 'The square of a remainder has up to 18 digits. In Java and C++ it fits into 64 bits, but a number in JavaScript would round it. Use BigInt for the multiplication there.' },
  ],
  questions: [
    { q: 'Why the 3, of all numbers?', a: 'If dishes could be cut into pieces, the best size would be the number e, about 2.718. Of the whole numbers 3 comes closest: a course of size k is worth the k-th root of k for each dish, and that is 1.442 for the 3 and 1.414 for the 2 and the 4.' },
    { q: 'What if exactly k courses are asked for?', a: 'Then make them as equal as possible. As long as two courses differ by 2 or more, moving one dish from the larger to the smaller makes the product larger.' },
    { q: 'And if all courses must have different sizes?', a: 'Then take 2, 3, 4 and so on until nothing more fits, and add what is left over to the last ones, one each, beginning with the largest. It is a question of its own with a similar reason.' },
    { q: 'Does it matter that the remainder is taken in between?', a: 'No. The remainder of a product depends only on the remainders of its factors. It would matter for comparing and for dividing, but here the numbers are only multiplied.' },
  ],
  related: ['power-by-halving', 'fibonacci-number-with-a-huge-index', 'zeros-at-the-end-of-a-factorial'],
}
