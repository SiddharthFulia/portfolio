const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
// A number as people write it: 17, −3 or 24/5
function num([top, bottom]) {
  const g = gcd(top, bottom) * (bottom < 0 ? -1 : 1), t = top / g, b = bottom / g
  return `${t < 0 ? '−' : ''}${Math.abs(t)}${b === 1 ? '' : `/${b}`}`
}
const pretty = (text) => text.replaceAll(' * ', ' · ').replaceAll(' - ', ' − ')

// The value of a formula as a fraction, and the numbers it uses. null if it is not a proper formula.
function read(text) {
  const parts = text.match(/\d+|\S/g) ?? [], used = []
  let at = 0
  const fail = () => { throw new Error('no formula') }
  const one = () => {
    const part = parts[at++]
    if (part === '(') { const inside = sum(); if (parts[at++] !== ')') fail(); return inside }
    if (!/^\d+$/.test(part ?? '')) fail()
    used.push(+part)
    return [+part, 1]
  }
  const product = () => {
    let [p, q] = one()
    while (parts[at] === '*' || parts[at] === '/') { const sign = parts[at++], [r, t] = one(); if (sign === '*') { p *= r; q *= t } else { if (!r) fail(); p *= t; q *= r } }
    return [p, q]
  }
  function sum() {
    let [p, q] = product()
    while (parts[at] === '+' || parts[at] === '-') { const sign = parts[at++] === '+' ? 1 : -1, [r, t] = product(); p = p * t + sign * r * q; q *= t }
    return [p, q]
  }
  try { const value = sum(); return at === parts.length ? { value, used } : null } catch { return null }
}
function makes24(text, numbers) {
  const it = typeof text === 'string' ? read(text) : null, order = (list) => [...list].sort((a, b) => a - b).join()
  return !!it && it.value[0] === 24 * it.value[1] && order(it.used) === order(numbers)
}
// Everything two cards can become. A card is [top, bottom, formula].
function joined([p, q, s], [r, t, u]) {
  const all = [[p * t + r * q, q * t, `(${s} + ${u})`], [p * t - r * q, q * t, `(${s} - ${u})`], [r * q - p * t, q * t, `(${u} - ${s})`], [p * r, q * t, `(${s} * ${u})`]]
  if (r) all.push([p * t, q * r, `(${s} / ${u})`])
  if (p) all.push([r * q, t * p, `(${u} / ${s})`])
  return all
}
const pairsOf = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: i }, (__, j) => [j, i])).flat()
const without = (cards, [j, i]) => cards.filter((_, k) => k !== i && k !== j)
// The merges that lead to 24 first, as [pair, result], or null
function wayOf(cards) {
  if (cards.length === 1) return cards[0][0] === 24 * cards[0][1] ? [] : null
  for (const [p, pair] of pairsOf(cards.length).entries()) for (const [o, card] of joined(cards[pair[0]], cards[pair[1]]).entries()) {
    const rest = wayOf([...without(cards, pair), card])
    if (rest) return [[p, o], ...rest]
  }
  return null
}
const endings = (cards) => (cards.length === 1 ? 1 : pairsOf(cards.length).reduce((sum, pair) => sum + joined(cards[pair[0]], cards[pair[1]]).reduce((s, card) => s + endings([...without(cards, pair), card]), 0), 0))
const SIGNS = ['+', '-', '*', '/']
const calc = ([p, q], sign, [r, t]) => (!q || !t || (sign === '/' && !r) ? [1, 0] : sign === '+' ? [p * t + r * q, q * t] : sign === '-' ? [p * t - r * q, q * t] : sign === '*' ? [p * r, q * t] : [p * t, q * r])
const five = (a, x, b, y, c, z, d) => [
  [calc(calc(calc(a, x, b), y, c), z, d), `((${a[0]} ${x} ${b[0]}) ${y} ${c[0]}) ${z} ${d[0]}`],
  [calc(calc(a, x, calc(b, y, c)), z, d), `(${a[0]} ${x} (${b[0]} ${y} ${c[0]})) ${z} ${d[0]}`],
  [calc(calc(a, x, b), y, calc(c, z, d)), `(${a[0]} ${x} ${b[0]}) ${y} (${c[0]} ${z} ${d[0]})`],
  [calc(a, x, calc(calc(b, y, c), z, d)), `${a[0]} ${x} ((${b[0]} ${y} ${c[0]}) ${z} ${d[0]})`],
  [calc(a, x, calc(b, y, calc(c, z, d))), `${a[0]} ${x} (${b[0]} ${y} (${c[0]} ${z} ${d[0]}))`],
]
const valueText = (v) => (v[1] ? num(v) : 'by 0')

export default {
  rank: 18010,
  title: 'Make 24 out of four numbers',
  known: ['Game of 24'],
  also: ['24 puzzle solver', 'reach a target with four numbers', 'expression from four cards'],
  level: 'hard',
  sections: ['numbers'],
  parts: { backtracking: 'words-and-brackets', numbers: 'divisors-and-gcd' },
  tags: ['backtracking', 'recursion', 'maths'],
  topics: [],
  about: 'Plus, minus, times, divided by and brackets: join four numbers to a formula with the value 24, or say that there is none.',

  task: [
    'At a stall on the fair you draw four tickets with numbers from 1 to 13. Whoever makes 24 out of them wins. Each of the four numbers has to be used exactly once, in any order, with `+`, `-`, `*`, `/` and as many round brackets as you like.',
    'Return one formula with the value 24 as a text, such as `3 * (10 - 2) / 1`. If there is none, return an empty text. Every right formula is accepted, and spaces do not matter.',
    'Times and divided by go before plus and minus, as in school. Division is exact: 7 / 2 is three and a half. A number may not get a minus sign in front, and tickets may not be put together, so 1 and 2 do not make 12.',
  ],
  call: {
    name: 'make24',
    takes: { numbers: { type: 'int[]', label: 'Four numbers', min: 1, max: 13, least: 4, upTo: 4, most: 4 } },
    gives: 'string',
  },
  same: (got, want, { numbers }) => (want === '' ? got === '' : makes24(got, numbers)),
  examples: [
    { in: { numbers: [12, 2, 5, 10] }, out: '2 * (12 + 5) - 10', why: '12 + 5 is 17, twice that is 34, and 10 less makes 24. All four numbers are used.' },
    { in: { numbers: [10, 5, 2, 5] }, out: '5 * (5 - 2 / 10)', why: 'There is no way without a fraction: 2 / 10 is 1/5, and 5 times 24/5 is 24.' },
    { in: { numbers: [9, 2, 9, 9] }, out: '', why: 'Nothing works, whatever you try. That is so for 458 of the 1,820 possible draws.' },
  ],
  limits: [
    { is: 'Always four numbers, each from 1 to 13', so: 'There are 24 orders, 64 rows of signs and 5 ways to set the brackets. That makes 7,680 formulas at most, so you can try everything.' },
    { is: 'Division is exact', so: 'Decimals are rounded. Compare them with a little room, or calculate with fractions.' },
  ],
  hints: [
    'How many formulas are there at all? Count the orders, the signs and the ways to set three pairs of brackets.',
    'Every calculation begins with two of the numbers. What is left on the table when you have worked out these two?',
    'Keep each number as top and bottom of a fraction. Then how do you compare with 24 without dividing?',
  ],
  asks: {
    views: { cards: { type: 'row', index: false, label: 'numbers on the table' } },
    *steps({ numbers }) {
      const draw = (say, cells, tone = {}) => ({ say, cards: { cells, tone } })
      yield draw(`Four numbers: ${numbers.join(', ')}. Each has to be used exactly once.`, numbers)
      yield draw('12 · 2 is 24 already. But 5 and 10 are left over, so this does not count.', numbers, { bad: [0, 1] })
      yield draw('12 + 5 = 17. Now three numbers are on the table.', [17, 2, 10], { now: [0] })
      yield draw('2 · 17 = 34. Two are left.', [34, 10], { now: [0] })
      yield draw('34 − 10 = 24, and nothing is left over. As a formula: 2 * (12 + 5) - 10.', [24], { good: [0] })
    },
  },
  hidden: [
    { name: 'Four times 1', in: { numbers: [1, 1, 1, 1] }, breaks: 'Dividing by 1 − 1. With fractions as two numbers, 0/0 looks like 24, because 0 is 24 times 0.', catches: ['Lets a division by 0 pass'] },
    { name: 'Eight thirds on the way', in: { numbers: [8, 3, 8, 3] }, breaks: 'Comparing decimals with 24 exactly. The only formula is 8 / (3 − 8 / 3), and rounded it gives a tiny bit less than 24.', catches: ['Compares decimals with exactly 24', 'Cuts off what is behind the point'] },
    { name: 'Two brackets side by side', in: { numbers: [5, 1, 3, 1] }, breaks: 'Going on from one intermediate result only. Here 24 needs two of them: (1 + 3) · (1 + 5).', catches: ['Sets brackets from the left only'] },
    { name: 'Another order', in: { numbers: [11, 9, 7, 1] }, breaks: 'Leaving the numbers where they are. 9 − 7 and 1 + 11 have to come together first.', catches: ['Keeps the order of the numbers'] },
    { name: 'The later minus the earlier', in: { numbers: [4, 9, 7, 11] }, breaks: 'Subtracting in one direction only. 24 is 7 · (9 − 4) − 11, and 9 was drawn after 4. The other way, 11 · (7 − 4) − 9, needs the same.', catches: ['Subtracts and divides one way only'] },
    { name: 'Two pairs', in: { numbers: [13, 6, 13, 6] }, breaks: 'Dividing 13 − 13 by 6 − 6. That is 0/0 again, and no formula with these numbers has the value 24.', catches: ['Lets a division by 0 pass'] },
    { name: '24 too early', in: { numbers: [3, 8, 11, 5] }, breaks: 'Stopping at 3 · 8 = 24 with 11 and 5 still on the table.', catches: ['Stops although numbers are left'] },
    { name: 'Brackets that matter', in: { numbers: [4, 10, 1, 1] }, breaks: 'Writing down the steps without brackets. 4 + 10 · (1 + 1) is 24, but 4 + 10 · 1 + 1 is 15.', catches: ['Leaves out the brackets'] },
    { name: 'Four times 13', in: { numbers: [13, 13, 13, 13] }, breaks: 'Forcing an answer. The largest numbers do not reach 24 in any way, so the text stays empty.', catches: ['Lets a division by 0 pass'] },
    { name: 'A larger fraction', in: { numbers: [7, 13, 9, 3] }, breaks: 'Dividing whole numbers. 9 · (7 − 13 / 3) needs the exact third, although 7 · 9 − 3 · 13 works without it.' },
    { name: 'One fraction, once', in: { numbers: [5, 1, 5, 5] }, breaks: 'Cutting off after the point: 1 / 5 becomes 0, and 5 · 5 is 25. Exact it is 5 · (5 − 1 / 5).', catches: ['Cuts off what is behind the point'] },
  ],
  random(r) {
    const a = r.int(1, 13), b = r.int(1, 13)
    return { numbers: r.chance(0.2) ? [a, b, a, b] : r.list(4, () => r.int(1, 13)) }
  },
  worst: () => ({ numbers: [13, 13, 13, 13] }),

  approaches: [
    {
      id: 'every-formula',
      name: 'Write down every formula',
      time: 'O(1)', space: 'O(1)',
      cost: 'At most 24 · 64 · 5 = 7,680 formulas with three calculations each. With more numbers it grows very fast: five of them already have more than 400,000.',
      idea: [
        'A formula has an order of the numbers, three signs between them and brackets. Four numbers can be put in brackets in exactly five ways, and you can write these five down by hand.',
        'Then loops do the rest: all orders, all signs for the three gaps, and the five ways. Decimals are fine here if you allow a tiny difference from 24.',
      ],
      right: 'Each calculation with four numbers ends with one last sign. Left and right of it stand 1 and 3, 2 and 2, or 3 and 1 numbers, and three numbers can be put in brackets in two ways. That makes 2 + 1 + 2 = 5, so no formula is missing. A value that is not 24 is at least 1/13 away from it, so a tiny difference is always only rounding.',
      use: 'Good for exactly four numbers. For five you would have to write down 14 ways to set the brackets.',
      views: { order: { type: 'row', index: false, label: 'order and signs' }, values: { type: 'map', label: 'five ways to set the brackets' } },
      *steps({ numbers }) {
        const draw = (at, say, order, tone, pairs, mark = {}, vars = {}) => ({ at, say, vars, order: { cells: order, tone }, values: { pairs, tone: mark } })
        const show = (list) => list.map(([v, text]) => [pretty(text), valueText(v)])
        yield draw([], 'Three signs are wanted in the gaps, and then brackets. Begin with the order in which the numbers came.', numbers.flatMap((x, i) => (i ? ['?', x] : [x])), { now: [1, 3, 5] }, [])
        let first = true, orders = 0
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) {
          if (a === b || a === c || b === c) continue
          const four = [a, b, c, 6 - a - b - c].map((i) => [numbers[i], 1]), cells = four.map(([x]) => x)
          let tried = 0
          for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) {
            const all = five(four[0], x, four[1], y, four[2], z, four[3]), hit = all.findIndex(([[t, u]]) => u && t === 24 * u)
            const row = [cells[0], x, cells[1], y, cells[2], z, cells[3]].map((s) => (s === '*' ? '·' : s === '-' ? '−' : s))
            if (first) {
              yield draw(['order', 'signs', 'five', 'test'], `Three times plus: the five ways give ${[...new Set(all.map(([v]) => valueText(v)))].join(', ')}. ${hit < 0 ? 'That is not 24.' : ''}`.trim(), row, { now: [1, 3, 5] }, show(all), {}, {})
              first = false
            }
            if (hit >= 0) {
              if (tried) yield draw(['order', 'signs', 'five', 'test'], `Order ${cells.join(', ')}: ${tried === 1 ? 'the first row of signs gives' : `the first ${tried} rows of signs give`} no 24 in any of the five ways.`, cells.flatMap((n, i) => (i ? ['?', n] : [n])), { gone: [1, 3, 5] }, [])
              yield draw(['order', 'signs', 'five', 'test', 'found'], `${pretty(all[hit][1])} has the value 24. Return this formula.`, row, { good: [0, 1, 2, 3, 4, 5, 6] }, show(all.slice(0, hit + 1)), { good: [pretty(all[hit][1])] })
              return all[hit][1]
            }
            tried++
          }
          orders++
          yield draw(['order', 'signs', 'five', 'test'], `Order ${cells.join(', ')}: 64 rows of signs in five ways are 320 formulas, and none of them gives 24. ${orders < 24 ? 'Take the next order.' : ''}`.trim(), cells.flatMap((n, i) => (i ? ['?', n] : [n])), { bad: [0, 2, 4, 6] }, [])
        }
        yield draw('none', 'All 24 orders are done, 7,680 formulas in all. None has the value 24, so return an empty text.', numbers, {}, [])
        return ''
      },
      code: {
        python: `
from itertools import permutations, product


def calc(a, sign, b):
    if sign == "+": return a + b
    if sign == "-": return a - b
    if sign == "*": return a * b
    return a / b if b else float("nan")


def make24(numbers):
    for a, b, c, d in permutations(numbers):                        #@ order
        for x, y, z in product("+-*/", repeat=3):                   #@ signs
            five = [                                                #@ five
                (calc(calc(calc(a, x, b), y, c), z, d), f"(({a}{x}{b}){y}{c}){z}{d}"),
                (calc(calc(a, x, calc(b, y, c)), z, d), f"({a}{x}({b}{y}{c})){z}{d}"),
                (calc(calc(a, x, b), y, calc(c, z, d)), f"({a}{x}{b}){y}({c}{z}{d})"),
                (calc(a, x, calc(calc(b, y, c), z, d)), f"{a}{x}(({b}{y}{c}){z}{d})"),
                (calc(a, x, calc(b, y, calc(c, z, d))), f"{a}{x}({b}{y}({c}{z}{d}))"),
            ]
            for value, formula in five:                             #@ test
                if abs(value - 24) < 1e-9:                          #@ test
                    return formula                                  #@ found
    return ""                                                       #@ none
`,
        js: `
const SIGNS = ['+', '-', '*', '/'];

function calc(a, sign, b) {
  if (sign === '+') return a + b;
  if (sign === '-') return a - b;
  if (sign === '*') return a * b;
  return b === 0 ? NaN : a / b;
}

function make24(n) {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
    if (i === j || i === k || j === k) continue;
    const a = n[i], b = n[j], c = n[k], d = n[6 - i - j - k];       //@ order
    for (const x of SIGNS) for (const y of SIGNS) for (const z of SIGNS) {   //@ signs
      const five = [                                                //@ five
        [calc(calc(calc(a, x, b), y, c), z, d), \`((\${a}\${x}\${b})\${y}\${c})\${z}\${d}\`],
        [calc(calc(a, x, calc(b, y, c)), z, d), \`(\${a}\${x}(\${b}\${y}\${c}))\${z}\${d}\`],
        [calc(calc(a, x, b), y, calc(c, z, d)), \`(\${a}\${x}\${b})\${y}(\${c}\${z}\${d})\`],
        [calc(a, x, calc(calc(b, y, c), z, d)), \`\${a}\${x}((\${b}\${y}\${c})\${z}\${d})\`],
        [calc(a, x, calc(b, y, calc(c, z, d))), \`\${a}\${x}(\${b}\${y}(\${c}\${z}\${d}))\`],
      ];
      for (const [value, formula] of five) {                        //@ test
        if (Math.abs(value - 24) < 1e-9) return formula;            //@ test found
      }
    }
  }
  return '';                                                        //@ none
}
`,
        java: `
class Solution {
  static final char[] SIGNS = {'+', '-', '*', '/'};

  static double calc(double a, char sign, double b) {
    if (sign == '+') return a + b;
    if (sign == '-') return a - b;
    if (sign == '*') return a * b;
    return b == 0 ? Double.NaN : a / b;
  }

  static String make24(int[] n) {
    for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) for (int k = 0; k < 4; k++) {
      if (i == j || i == k || j == k) continue;
      int a = n[i], b = n[j], c = n[k], d = n[6 - i - j - k];       //@ order
      for (char x : SIGNS) for (char y : SIGNS) for (char z : SIGNS) {   //@ signs
        double[] five = {                                           //@ five
          calc(calc(calc(a, x, b), y, c), z, d),
          calc(calc(a, x, calc(b, y, c)), z, d),
          calc(calc(a, x, b), y, calc(c, z, d)),
          calc(a, x, calc(calc(b, y, c), z, d)),
          calc(a, x, calc(b, y, calc(c, z, d))),
        };
        String[] shapes = {"((%d%c%d)%c%d)%c%d", "(%d%c(%d%c%d))%c%d", "(%d%c%d)%c(%d%c%d)",
                           "%d%c((%d%c%d)%c%d)", "%d%c(%d%c(%d%c%d))"};
        for (int way = 0; way < 5; way++) {                         //@ test
          if (Math.abs(five[way] - 24) < 1e-9) {                    //@ test
            return String.format(shapes[way], a, x, b, y, c, z, d); //@ found
          }
        }
      }
    }
    return "";                                                      //@ none
  }
}
`,
        cpp: `
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>
using namespace std;

const string SIGNS = "+-*/";

double calc(double a, char sign, double b) {
  if (sign == '+') return a + b;
  if (sign == '-') return a - b;
  if (sign == '*') return a * b;
  return b == 0 ? NAN : a / b;
}

string make24(const vector<int>& n) {
  const char* shapes[] = {"((%d%c%d)%c%d)%c%d", "(%d%c(%d%c%d))%c%d", "(%d%c%d)%c(%d%c%d)",
                          "%d%c((%d%c%d)%c%d)", "%d%c(%d%c(%d%c%d))"};
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) for (int k = 0; k < 4; k++) {
    if (i == j || i == k || j == k) continue;
    int a = n[i], b = n[j], c = n[k], d = n[6 - i - j - k];         //@ order
    for (char x : SIGNS) for (char y : SIGNS) for (char z : SIGNS) {   //@ signs
      double five[] = {                                             //@ five
        calc(calc(calc(a, x, b), y, c), z, d),
        calc(calc(a, x, calc(b, y, c)), z, d),
        calc(calc(a, x, b), y, calc(c, z, d)),
        calc(a, x, calc(calc(b, y, c), z, d)),
        calc(a, x, calc(b, y, calc(c, z, d))),
      };
      for (int way = 0; way < 5; way++) {                           //@ test
        if (fabs(five[way] - 24) > 1e-9 || std::isnan(five[way])) continue;   //@ test
        char text[40];
        snprintf(text, sizeof text, shapes[way], a, x, b, y, c, z, d);
        return text;                                                //@ found
      }
    }
  }
  return "";                                                        //@ none
}
`,
      },
    },
    {
      id: 'two-become-one',
      name: 'Two numbers become one',
      time: 'O(1)', space: 'O(1)',
      cost: 'Six pairs with up to six results, then three pairs, then one: at most 36 · 18 · 6 = 3,888 endings. Here every calculation is exact.',
      idea: [
        'Forget the brackets. Whatever the formula looks like, somebody who works it out first takes two of the numbers and puts one result on the table. Then three numbers are left, and the question is the same again.',
        'So try every pair and everything it can become: sum, product, and both directions of minus and divided by. Call the search for what is left. If it fails, take the two numbers back and try the next result.',
        'To stay exact, a number is a fraction: top and bottom. Next to it goes the text that made it. At the end one number is left, and it is 24 when its top is 24 times its bottom.',
      ],
      right: 'Each formula can be worked out in three steps that each join two numbers, and the search tries every pair and every sign in each step. So it meets every formula, whatever its brackets. A result of 0 is never divided by, so no fraction gets the bottom 0, and the comparison at the end is a real one.',
      use: 'When something is built out of parts in any order. It works for five numbers or another target without a change, and it needs no list of bracket shapes.',
      views: { cards: { type: 'grid', label: 'the table, one row for each step' }, joins: { type: 'map', label: 'joined so far' } },
      *steps({ numbers }) {
        const start = numbers.map((x) => [x, 1, `${x}`]), way = wayOf(start), shown = [start], joins = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, cards: { rows: shown.map((cards) => cards.map(num)), left: shown.map((cards) => `${cards.length}`), tone }, joins: { pairs: joins.map((x, i) => [['first', 'then', 'last'][i], x]), tone: {} } })

        const short = (a, b, o) => { const [x, y] = o === 2 || o === 5 ? [b, a] : [a, b]; return `${num(x)} ${['+', '−', '−', '·', '/', '/'][o]} ${num(y)}` }
        const sorts = (a, b) => [0, 1, 2, 3, ...(b[0] ? [4] : []), ...(a[0] ? [5] : [])]
        const join = (cards, pair, k) => { const [a, b] = pair.map((i) => cards[i]), card = joined(a, b)[k]; return { card, text: `${short(a, b, sorts(a, b)[k])} = ${num(card)}`, next: [...without(cards, pair), card] } }

        yield draw([], 'Four numbers are on the table. Any two of them may become one. Begin with the first two and plus.', { now: [[0, 0], [0, 1]] })
        // Down to the end once, so that one can see what a try is.
        if (!way || way[0][0] > 0) {
          for (let depth = 0; depth < 2; depth++) {
            const cards = shown.at(-1), { text, next } = join(cards, [0, 1], 0)
            shown.push(next); joins.push(text)
            yield draw(['pair', 'join'], `${text}. ${next.length === 3 ? 'Three numbers are left: the same question, only smaller.' : 'Two are left.'}`, { pair: [[depth, 0], [depth, 1]], now: [[depth + 1, next.length - 1]] })
          }
          const [a, b] = shown[2]
          yield draw(['pair', 'join', 'test', 'back'], `The last two can become ${[...new Set(joined(a, b).map(num))].join(', ')}. None is 24, so go back one step.`, { bad: [[2, 0], [2, 1]] })
          shown.pop(); joins.pop()
          const many = endings(shown[1])
          yield draw(['pair', 'join', 'test', 'back'], `The other pairs and signs for ${shown[1].map(num).join(', ')} fail too. All ${many} endings of this row are tried. Go back to four numbers.`, { bad: shown[1].map((_, i) => [1, i]) })
          shown.pop(); joins.pop()
          const rest = endings(start) && joined(start[0], start[1]).slice(1).reduce((s, card) => s + endings([...without(start, [0, 1]), card]), 0)
          yield draw(['pair', 'join', 'test', 'back'], `Everything else that ${num(start[0])} and ${num(start[1])} can become leads nowhere either: ${rest} more endings without a 24.`, { bad: [[0, 0], [0, 1]] })
        }
        let depth = 0, skipFirst = !way || way[0][0] > 0
        for (const [p, k] of way ?? [[6, 0]]) {
          const cards = shown.at(-1), pairs = pairsOf(cards.length)
          for (const [q, pair] of pairs.entries()) {
            if (q >= p) break
            if (skipFirst && q === 0) { skipFirst = false; continue }
            const many = joined(cards[pair[0]], cards[pair[1]]).reduce((s, card) => s + endings([...without(cards, pair), card]), 0)
            yield draw(['pair', 'join', 'test', 'back'], `${num(cards[pair[0]])} and ${num(cards[pair[1]])} first: ${many} endings, and no 24 among them.`, { bad: pair.map((i) => [depth, i]) })
          }
          if (!way) break
          const pair = pairs[p], [a, b] = pair.map((i) => cards[i]), { text, next } = join(cards, pair, k)
          const before = sorts(a, b).slice(0, k).map((o) => short(a, b, o))
          const lead = before.length ? `${before.join(', ')}: ${before.length === 1 ? 'that fails' : 'all fail'}. Then ` : ''
          shown.push(next); joins.push(text)
          yield draw(['pair', 'join', ...(before.length ? ['test'] : [])], `${lead}${text}. ${next.length === 1 ? 'One number is left.' : `${next.map(num).join(', ')} are left.`}`, { pair: pair.map((i) => [depth, i]), now: [[depth + 1, next.length - 1]] })
          depth++
        }
        if (!way) {
          yield draw('none', `All six pairs are done, ${endings(start).toLocaleString('en-US')} endings in all. None is 24. Return an empty text.`)
          return ''
        }
        yield draw(['test', 'found'], `It is 24, and nothing is left over. The text that grew with it: ${pretty(shown.at(-1)[0][2])}.`, { good: [[3, 0]] })
        return shown.at(-1)[0][2]
      },
      code: {
        python: `
def joined(a, b):
    (p, q, s), (r, t, u) = a, b                            #@ join
    yield p * t + r * q, q * t, f"({s} + {u})"             #@ join
    yield p * t - r * q, q * t, f"({s} - {u})"
    yield r * q - p * t, q * t, f"({u} - {s})"
    yield p * r, q * t, f"({s} * {u})"
    if r: yield p * t, q * r, f"({s} / {u})"
    if p: yield r * q, t * p, f"({u} / {s})"


def search(cards):
    if len(cards) == 1:
        top, bottom, text = cards[0]                       #@ test
        return text if top == 24 * bottom else ""          #@ test
    for i in range(len(cards)):
        for j in range(i):
            rest = [c for k, c in enumerate(cards) if k != i and k != j]   #@ pair
            for card in joined(cards[j], cards[i]):        #@ pair
                text = search(rest + [card])               #@ pair
                if text:                                   #@ back
                    return text                            #@ found
    return ""                                              #@ none


def make24(numbers):
    return search([(x, 1, str(x)) for x in numbers])
`,
        js: `
function joined([p, q, s], [r, t, u]) {
  const all = [                                            //@ join
    [p * t + r * q, q * t, \`(\${s} + \${u})\`],               //@ join
    [p * t - r * q, q * t, \`(\${s} - \${u})\`],
    [r * q - p * t, q * t, \`(\${u} - \${s})\`],
    [p * r, q * t, \`(\${s} * \${u})\`],
  ];
  if (r !== 0) all.push([p * t, q * r, \`(\${s} / \${u})\`]);
  if (p !== 0) all.push([r * q, t * p, \`(\${u} / \${s})\`]);
  return all;
}

function search(cards) {
  if (cards.length === 1) {
    const [top, bottom, text] = cards[0];                  //@ test
    return top === 24 * bottom ? text : '';                //@ test
  }
  for (let i = 0; i < cards.length; i++) {
    for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j);   //@ pair
      for (const card of joined(cards[j], cards[i])) {     //@ pair
        const text = search([...rest, card]);              //@ pair
        if (text) return text;                             //@ back found
      }
    }
  }
  return '';                                               //@ none
}

function make24(numbers) {
  return search(numbers.map((x) => [x, 1, String(x)]));
}
`,
        java: `
import java.util.*;

class Solution {
  static class Card {
    final int top, bottom;
    final String text;
    Card(int top, int bottom, String text) {
      this.top = top; this.bottom = bottom; this.text = text;
    }
  }

  static List<Card> joined(Card a, Card b) {
    int p = a.top, q = a.bottom, r = b.top, t = b.bottom;  //@ join
    List<Card> all = new ArrayList<>();                    //@ join
    all.add(new Card(p * t + r * q, q * t, "(" + a.text + " + " + b.text + ")"));   //@ join
    all.add(new Card(p * t - r * q, q * t, "(" + a.text + " - " + b.text + ")"));
    all.add(new Card(r * q - p * t, q * t, "(" + b.text + " - " + a.text + ")"));
    all.add(new Card(p * r, q * t, "(" + a.text + " * " + b.text + ")"));
    if (r != 0) all.add(new Card(p * t, q * r, "(" + a.text + " / " + b.text + ")"));
    if (p != 0) all.add(new Card(r * q, t * p, "(" + b.text + " / " + a.text + ")"));
    return all;
  }

  static String search(List<Card> cards) {
    if (cards.size() == 1) {
      Card last = cards.get(0);                            //@ test
      return last.top == 24 * last.bottom ? last.text : "";   //@ test
    }
    for (int i = 0; i < cards.size(); i++) {
      for (int j = 0; j < i; j++) {
        List<Card> rest = new ArrayList<>(cards);          //@ pair
        rest.remove(i);                                    //@ pair
        rest.remove(j);                                    //@ pair
        for (Card card : joined(cards.get(j), cards.get(i))) {   //@ pair
          rest.add(card);                                  //@ pair
          String text = search(rest);                      //@ pair
          rest.remove(rest.size() - 1);                    //@ back
          if (!text.isEmpty()) return text;                //@ back found
        }
      }
    }
    return "";                                             //@ none
  }

  static String make24(int[] numbers) {
    List<Card> cards = new ArrayList<>();
    for (int x : numbers) cards.add(new Card(x, 1, "" + x));
    return search(cards);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Card { int top, bottom; string text; };

vector<Card> joined(const Card& a, const Card& b) {
  int p = a.top, q = a.bottom, r = b.top, t = b.bottom;    //@ join
  const string &s = a.text, &u = b.text;                   //@ join
  vector<Card> all = {                                     //@ join
    {p * t + r * q, q * t, "(" + s + " + " + u + ")"},     //@ join
    {p * t - r * q, q * t, "(" + s + " - " + u + ")"},
    {r * q - p * t, q * t, "(" + u + " - " + s + ")"},
    {p * r, q * t, "(" + s + " * " + u + ")"},
  };
  if (r != 0) all.push_back({p * t, q * r, "(" + s + " / " + u + ")"});
  if (p != 0) all.push_back({r * q, t * p, "(" + u + " / " + s + ")"});
  return all;
}

string search(const vector<Card>& cards) {
  if (cards.size() == 1) {
    return cards[0].top == 24 * cards[0].bottom ? cards[0].text : "";   //@ test
  }
  for (int i = 0; i < (int)cards.size(); i++) {
    for (int j = 0; j < i; j++) {
      vector<Card> rest;                                   //@ pair
      for (int k = 0; k < (int)cards.size(); k++) {        //@ pair
        if (k != i && k != j) rest.push_back(cards[k]);    //@ pair
      }
      for (const Card& card : joined(cards[j], cards[i])) {   //@ pair
        rest.push_back(card);                              //@ pair
        string text = search(rest);                        //@ pair
        rest.pop_back();                                   //@ back
        if (!text.empty()) return text;                    //@ back found
      }
    }
  }
  return "";                                               //@ none
}

string make24(const vector<int>& numbers) {
  vector<Card> cards;
  for (int x : numbers) cards.push_back({x, 1, to_string(x)});
  return search(cards);
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts off what is behind the point',
      js: `
function make24(numbers) {
  function search(cards) {
    if (cards.length === 1) return cards[0][0] === 24 ? cards[0][1] : '';
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [a, s] = cards[j], [b, u] = cards[i];
      const all = [[a + b, '(' + s + ' + ' + u + ')'], [a - b, '(' + s + ' - ' + u + ')'],
        [b - a, '(' + u + ' - ' + s + ')'], [a * b, '(' + s + ' * ' + u + ')']];
      if (b) all.push([Math.trunc(a / b), '(' + s + ' / ' + u + ')']);
      if (a) all.push([Math.trunc(b / a), '(' + u + ' / ' + s + ')']);
      for (const card of all) {
        const text = search([...rest, card]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, String(x)]));
}
`,
    },
    {
      name: 'Keeps the order of the numbers',
      js: `
function make24([a, b, c, d]) {
  const ways = [\`((\${a}x\${b})y\${c})z\${d}\`, \`(\${a}x(\${b}y\${c}))z\${d}\`, \`(\${a}x\${b})y(\${c}z\${d})\`,
    \`\${a}x((\${b}y\${c})z\${d})\`, \`\${a}x(\${b}y(\${c}z\${d}))\`];
  for (const x of '+-*/') for (const y of '+-*/') for (const z of '+-*/') for (const way of ways) {
    const formula = way.replace('x', x).replace('y', y).replace('z', z);
    if (Math.abs(Function('return ' + formula)() - 24) < 1e-9) return formula;
  }
  return '';
}
`,
    },
    {
      name: 'Sets brackets from the left only',
      js: `
function make24(numbers) {
  function search(value, text, rest) {
    if (!rest.length) return Math.abs(value - 24) < 1e-9 ? text : '';
    for (let i = 0; i < rest.length; i++) {
      const x = rest[i], others = rest.filter((_, k) => k !== i);
      for (const [v, sign] of [[value + x, ' + '], [value - x, ' - '], [value * x, ' * '], [value / x, ' / ']]) {
        const found = search(v, '(' + text + sign + x + ')', others);
        if (found) return found;
      }
    }
    return '';
  }
  for (let i = 0; i < 4; i++) {
    const found = search(numbers[i], String(numbers[i]), numbers.filter((_, k) => k !== i));
    if (found) return found;
  }
  return '';
}
`,
    },
    {
      name: 'Compares decimals with exactly 24',
      why: 'Of all 1,820 draws only 3, 3, 8, 8 shows it. In every other one some formula is hit exactly in spite of the rounding.',
      js: `
function make24(numbers) {
  function search(cards) {
    if (cards.length === 1) return cards[0][0] === 24 ? cards[0][1] : '';
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [a, s] = cards[j], [b, u] = cards[i];
      for (const card of [[a + b, '(' + s + ' + ' + u + ')'], [a - b, '(' + s + ' - ' + u + ')'],
        [b - a, '(' + u + ' - ' + s + ')'], [a * b, '(' + s + ' * ' + u + ')'],
        [a / b, '(' + s + ' / ' + u + ')'], [b / a, '(' + u + ' / ' + s + ')']]) {
        const text = search([...rest, card]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, String(x)]));
}
`,
    },
    {
      name: 'Subtracts and divides one way only',
      js: `
function make24(numbers) {
  function search(cards) {
    if (cards.length === 1) return Math.abs(cards[0][0] - 24) < 1e-9 ? cards[0][1] : '';
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [a, s] = cards[j], [b, u] = cards[i];
      const all = [[a + b, '(' + s + ' + ' + u + ')'], [a - b, '(' + s + ' - ' + u + ')'], [a * b, '(' + s + ' * ' + u + ')']];
      if (b) all.push([a / b, '(' + s + ' / ' + u + ')']);
      for (const card of all) {
        const text = search([card, ...rest]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, String(x)]));
}
`,
    },
    {
      name: 'Stops although numbers are left',
      js: `
function make24(numbers) {
  function search(cards) {
    for (const [value, text] of cards) if (Math.abs(value - 24) < 1e-9) return text;
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [a, s] = cards[j], [b, u] = cards[i];
      const all = [[a + b, '(' + s + ' + ' + u + ')'], [a - b, '(' + s + ' - ' + u + ')'],
        [b - a, '(' + u + ' - ' + s + ')'], [a * b, '(' + s + ' * ' + u + ')']];
      if (b) all.push([a / b, '(' + s + ' / ' + u + ')']);
      if (a) all.push([b / a, '(' + u + ' / ' + s + ')']);
      for (const card of all) {
        const text = search([...rest, card]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, String(x)]));
}
`,
    },
    {
      name: 'Leaves out the brackets',
      js: `
function make24(numbers) {
  function search(cards) {
    if (cards.length === 1) return Math.abs(cards[0][0] - 24) < 1e-9 ? cards[0][1] : '';
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [a, s] = cards[j], [b, u] = cards[i];
      const all = [[a + b, s + ' + ' + u], [a - b, s + ' - ' + u], [b - a, u + ' - ' + s], [a * b, s + ' * ' + u]];
      if (b) all.push([a / b, s + ' / ' + u]);
      if (a) all.push([b / a, u + ' / ' + s]);
      for (const card of all) {
        const text = search([...rest, card]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, String(x)]));
}
`,
    },
    {
      name: 'Lets a division by 0 pass',
      js: `
function make24(numbers) {
  function search(cards) {
    if (cards.length === 1) return cards[0][0] === 24 * cards[0][1] ? cards[0][2] : '';
    for (let i = 0; i < cards.length; i++) for (let j = 0; j < i; j++) {
      const rest = cards.filter((_, k) => k !== i && k !== j), [p, q, s] = cards[j], [r, t, u] = cards[i];
      for (const card of [[p * t + r * q, q * t, '(' + s + ' + ' + u + ')'], [p * t - r * q, q * t, '(' + s + ' - ' + u + ')'],
        [r * q - p * t, q * t, '(' + u + ' - ' + s + ')'], [p * r, q * t, '(' + s + ' * ' + u + ')'],
        [p * t, q * r, '(' + s + ' / ' + u + ')'], [r * q, t * p, '(' + u + ' / ' + s + ')']]) {
        const text = search([...rest, card]);
        if (text) return text;
      }
    }
    return '';
  }
  return search(numbers.map((x) => [x, 1, String(x)]));
}
`,
    },
  ],
  mistakes: [
    { title: 'Going on from one result only', text: 'If you always add the next number to what you have, you never get two intermediate results side by side. But (1 + 3) · (1 + 5) needs both, and so does every minus with a bracket on its right.', wrong: 'Sets brackets from the left only', shows: { numbers: [3, 1, 1, 5] } },
    { title: 'Forgetting one direction', text: 'Plus and times do not care about the order, minus and divided by do. Each pair has six results, not four.', wrong: 'Subtracts and divides one way only', shows: { numbers: [1, 4, 6, 10] } },
    { title: 'Trusting decimals', text: 'The value of 8 / (3 − 8 / 3) is exactly 24, yet a computer with decimals gets a little less. Allow a small difference, or keep top and bottom as whole numbers.', wrong: 'Compares decimals with exactly 24', shows: { numbers: [3, 8, 3, 8] } },
    { title: 'A bottom of 0', text: 'With fractions, dividing by 0 raises no alarm: the bottom becomes 0 and the program goes on. Later 0/0 passes the test, as 0 = 24 · 0. So check before you divide.', wrong: 'Lets a division by 0 pass', shows: { numbers: [1, 1, 1, 1] } },
    { title: 'Being pleased too early', text: 'Two numbers that make 24 are worth nothing while others still lie on the table. Compare only when a single number is left.', wrong: 'Stops although numbers are left', shows: { numbers: [12, 2, 5, 10] } },
  ],
  questions: [
    { q: 'Why are there exactly five ways to set the brackets?', a: 'The last sign that is worked out splits the four numbers into 1 and 3, 2 and 2 or 3 and 1. Three numbers can be split in two ways, two in one. That gives 2 + 1 + 2. For five numbers it is 14, then 42.' },
    { q: 'Do I need negative numbers in between?', a: 'They come up by themselves, and they do no harm. Each formula with one of them can also be written without it, so you could leave them out to save time.' },
    { q: 'How close can a wrong formula come to 24?', a: 'With numbers from 1 to 13 the closest miss is 2 · 12 + 1/13, so it is off by 1/13. Rounding changes less than a billionth here. Any limit in between is safe.' },
    { q: 'Can I save work when numbers are equal?', a: 'Yes. Skip a pair if the same two values were already tried in this row. For four numbers it does not pay, for six it helps a lot.' },
    { q: 'What if all formulas are wanted?', a: 'Do not stop at the first one, collect the texts in a set. Many will look different and mean the same, such as a + b and b + a, so you have to decide what counts as equal.' },
  ],
  related: ['put-signs-between-digits', 'different-ways-to-place-brackets', 'arrangements-with-equal-values', 'numbers-that-add-up-to-a-target'],
}
