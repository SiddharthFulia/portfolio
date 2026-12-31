const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1 }
const mod = (x, p) => ((x % p) + p) % p
const inverse = (x, p) => { let r = 1; while ((x * r) % p !== 1) r++; return r }
const FRUIT = ['pears', 'figs', 'plums', 'nuts'], ONE = ['pear', 'fig', 'plum', 'nut']
const some = (k, j) => `${k} ${k === 1 ? ONE[j] : FRUIT[j]}`
const often = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
// A result, and what the till makes of it: full rounds of p more or less
const shows = (x, p) => (x < 0 ? `${x}, plus ${mod(x, p) - x} is ${mod(x, p)}` : x < p ? `${x}` : `${x}, less ${x - mod(x, p)} is ${mod(x, p)}`)
// What one number of a line becomes when another line is taken away from it, once or more often
const taken = (name, x, k, y, p) => `${name}: ${x} - ${k === 1 ? y : `${k} · ${y}`} = ${shows(x - k * y, p)}.`
const Name = (j) => FRUIT[j][0].toUpperCase() + FRUIT[j].slice(1)
const cells = (r, from, to) => range(from, to).map((c) => [r, c])
// Receipts for given prices, and the same with one receipt made out of others
const sumOf = (line, prices, p) => line.reduce((s, x, j) => (s + x * prices[j]) % p, 0)
const receipts = (amounts, prices, p) => ({ amounts, shown: amounts.map((line) => sumOf(line, prices, p)), p })
function mixed(input, i, a, b, more) {
  const { amounts, shown, p } = input, mix = (x, y) => (x * a + y * b) % p
  const from = amounts.length > 2 ? [i ? 0 : 1, i === 2 ? 1 : 2] : [1 - i, 1 - i]
  return { p, amounts: amounts.map((line, k) => (k === i ? line.map((_, j) => mix(amounts[from[0]][j], amounts[from[1]][j])) : line)), shown: shown.map((x, k) => (k === i ? (mix(shown[from[0]], shown[from[1]]) + more) % p : x)) }
}

export default {
  rank: 759,
  title: 'Solve many equations with remainders',
  known: ['Gaussian elimination', 'linear equations modulo a prime'],
  also: ['system of linear equations modulo p', 'gauss jordan elimination over a finite field', 'linear system mod prime'],
  level: 'medium',
  tags: ['remainders', 'maths', 'matrix'],
  topics: [],
  about: 'Find n unknown numbers from n equations that hold only for the remainders by a prime p.',

  task: [
    'The till at a fruit stall is old. It can show only the numbers from 0 to `p - 1`. After `p - 1` it begins again at 0, so with `p` = 7 a sum of 13 shows as 6. The number `p` is a prime.',
    'There are `n` kinds of fruit and `n` receipts. `amounts[i][j]` says how many pieces of fruit `j` are on receipt `i`, and `shown[i]` is what the till showed for it. Each price is a whole number from 0 to `p - 1`.',
    'Return the list of prices. If no prices fit all receipts, return an empty list. If more than one list of prices fits, return the list with the single number -1.',
  ],
  call: {
    name: 'priceList',
    takes: {
      amounts: { type: 'int[][]', label: 'Fruit on each receipt', min: 0, max: 999982, least: 1, upTo: 100, most: 4 },
      shown: { type: 'int[]', label: 'Shown by the till', min: 0, max: 999982, least: 1, upTo: 100, most: 4 },
      p: { type: 'int', label: 'The till starts again at p', min: 2, max: 999983, most: 13 },
    },
    gives: 'int[]',
    valid({ amounts, shown, p }) {
      const n = amounts.length
      if (!isPrime(p)) return 'p has to be a prime, such as 2, 3, 5, 7, 11 or 13.'
      if (amounts.some((line) => line.length !== n)) return `There are ${n} receipts, so each one needs ${n} numbers, one for each fruit.`
      if (shown.length !== n) return `There are ${n} receipts, so the till showed ${n} numbers.`
      if (amounts.flat().some((x) => x >= p) || shown.some((x) => x >= p)) return `All numbers have to be below p, which is ${p}.`
    },
  },
  examples: [
    { in: { amounts: [[0, 1, 2], [2, 1, 0], [1, 3, 1]], shown: [6, 2, 6], p: 7 }, out: [4, 1, 6], why: 'With pears for 4, figs for 1 and plums for 6 the sums are 13, 9 and 13. The till shows 6, 2 and 6.' },
    { in: { amounts: [[1, 2], [3, 6]], shown: [3, 5], p: 7 }, out: [], why: 'The second receipt is three times the first one. So it would have to show 3 · 3 = 9, that is 2, and not 5.' },
    { in: { amounts: [[1, 2], [3, 6]], shown: [3, 2], p: 7 }, out: [-1], why: 'Now the second receipt fits, but it tells nothing new. Prices of 3 and 0 are possible, 1 and 1 as well.' },
    { in: { amounts: [[3]], shown: [5], p: 7 }, out: [4], why: 'Three pieces for 4 are 12, and 12 shows as 5. No other price from 0 to 6 does that.' },
  ],
  limits: [
    { is: 'n from 1 to 100', so: 'There are p to the power of n price lists, a number with 600 digits. Working through the receipts takes about a million small calculations.', met: ({ amounts }) => amounts.length === 100 },
    { is: 'p is a prime up to 999,983', so: 'By a prime every number except 0 can be divided. Two numbers below p multiply to nearly a trillion, so use 64 bits.' },
    { is: 'All amounts are below p', so: 'More pieces make no difference: p pieces of a fruit always show 0, whatever they cost.' },
  ],
  hints: [
    'Two receipts have the same number of pears. What do you get if you take one away from the other, both the fruit and the shown number?',
    'A receipt says that 3 pears show 5, and `p` is 7. How often do you have to take it until it is about 1 pear, because 7 pears show nothing?',
    'In the end a receipt may have no fruit left at all. What does it mean if it shows 0, and what if it shows something else?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'each line is a receipt' } },
    *steps({ amounts, shown, p }) {
      const rows = amounts.map((line, i) => [...line, shown[i]]), top = [...FRUIT.slice(0, 3), 'shown'], left = [1, 2, 3]
      yield { say: 'Receipt 1 has 1 fig and 2 plums, and the till shows 6. All numbers here are below 7, for the till starts again at 7.', vars: { p }, table: { rows, top, left, tone: { now: cells(0, 0, 4) } } }
      yield { say: 'Receipt 2 has 2 pears and 1 fig and shows 2. Receipt 3 has all three kinds. The prices are wanted.', vars: { p }, table: { rows, top, left, tone: { now: [...cells(1, 0, 4), ...cells(2, 0, 4)] } } }
      yield { say: 'Let pears cost 4, figs 1 and plums 6. Then receipt 1 costs 1 + 12 = 13. The till passes 7 once and shows 6, as it should.', vars: { p, prices: '4, 1, 6' }, table: { rows: [...rows, [4, 1, 6, '']], top, left: [...left, 'price'], tone: { good: [...cells(3, 0, 3), [0, 3]], now: cells(0, 0, 3) } } }
      yield { say: 'Receipt 2 costs 8 + 1 = 9 and shows 2, receipt 3 costs 4 + 3 + 6 = 13 and shows 6. All three fit, and no other prices do.', vars: { p, prices: '4, 1, 6' }, table: { rows: [...rows, [4, 1, 6, '']], top, left: [...left, 'price'], tone: { good: [...cells(3, 0, 3), [0, 3], [1, 3], [2, 3]] } } }
    },
  },
  cases: [
    { name: 'A receipt without fruit that shows 0', in: { amounts: [[0]], shown: [0], p: 3 } },
    { name: 'A receipt without fruit that shows 2', in: { amounts: [[0]], shown: [2], p: 3 } },
    { name: 'An open price and a contradiction', in: { amounts: [[1, 1, 0], [2, 2, 0], [0, 0, 1]], shown: [1, 3, 2], p: 5 } },
    { name: 'Nobody bought the second fruit', in: { amounts: [[1, 0, 2], [2, 0, 3], [3, 0, 1]], shown: [2, 3, 1], p: 5 } },
    { name: 'The first receipts lack the first fruits', in: { amounts: [[0, 0, 0, 3], [0, 0, 2, 1], [0, 4, 1, 0], [1, 2, 3, 4]], shown: [1, 3, 2, 0], p: 5 } },
    { name: 'A zero comes up on the way', in: { amounts: [[1, 1, 1], [2, 2, 1], [1, 2, 3]], shown: [6, 9, 3], p: 11 } },
    { name: 'A till with only 0 and 1', in: { amounts: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1], [1, 1, 1, 0]], shown: [1, 0, 1, 1], p: 2 } },
    { name: 'Nothing new in the fourth receipt', in: { amounts: [[1, 2, 0, 1], [0, 1, 3, 1], [2, 0, 1, 4], [3, 3, 4, 6]], shown: [1, 2, 5, 8], p: 13 } },
    { name: 'The largest till', in: { amounts: [[999981]], shown: [123456], p: 999983 } },
    { name: 'Three receipts with large numbers', in: { amounts: [[100, 57, 3], [99, 100, 64], [31, 2, 98]], shown: [17, 100, 5], p: 101 } },
  ],
  large: [10, 50, 100],
  random(r, n) {
    const p = n ? 999983 : r.pick([2, 3, 5, 7, 7, 11, 13]), size = n || r.int(1, 4)
    const made = receipts(range(0, size).map(() => range(0, size).map(() => r.int(0, p - 1))), range(0, size).map(() => r.int(0, p - 1)), p)
    const kind = r.int(0, 3)
    return size < 2 || kind > 1 ? made : mixed(made, r.int(0, Math.min(2, size - 1)), r.int(1, p - 1), r.int(0, p - 1), kind ? r.int(1, p - 1) : 0)
  },
  // The same table of large numbers for the same n
  worst(n) {
    const p = 999983
    let x = 12345
    const next = () => (x = (x * 48271) % 2147483647) % p
    return receipts(range(0, n).map(() => range(0, n).map(next)), range(0, n).map(next), p)
  },

  approaches: [
    {
      id: 'try-every-price-list',
      name: 'Try every list of prices',
      time: 'O(n² · pⁿ)', space: 'O(n)',
      cost: 'For three fruits and p = 7 there are 343 lists. For five fruits and p = 101 there are already over ten billion.',
      idea: 'Every price is one of `p` numbers, so there is only a limited number of lists. Take one after the other, work out all receipts with it, and compare with what the till showed. Count how many lists fit. A receipt that tells something new leaves only one list in `p`.',
      right: 'Every possible list is tried once. So the count is exact, and it tells the three cases apart: none, one or more than one.',
      use: 'For two or three kinds of fruit and a small `p`, and to check the other ways.',
      views: { table: { type: 'grid', label: 'how many lists fit receipt 1, then 2 too' } },
      *steps({ amounts, shown, p }) {
        const n = amounts.length, rows = [], top = [ONE[0], 'lists', ...range(1, n + 1).map((i) => `fit ${i}`)]
        let fitting = 0, found = null
        for (let first = 0; first < p; first++) {
          const fit = Array(n).fill(0)
          for (let code = 0; code < p ** (n - 1); code++) {
            const prices = [first, ...range(1, n).map((j) => Math.floor(code / p ** (n - 1 - j)) % p)]
            let i = 0
            while (i < n && sumOf(amounts[i], prices, p) === shown[i]) fit[i++]++
            if (i === n) { fitting++; found = prices }
          }
          rows.push([first, p ** (n - 1), ...fit])
          const last = rows.slice(-5), r = last.length - 1
          yield { at: ['next', 'check'], say: n === 1 ? `A pear for ${first}: receipt 1 would show ${sumOf(amounts[0], [first], p)}. ${fit[0] ? 'That fits.' : `It showed ${shown[0]}.`}` : `Pears for ${first}, the others at any price: ${p ** (n - 1)} lists. ${fit[0] || 'None'} ${fit[0] > 1 ? 'fit' : 'fits'} receipt 1, ${n > 2 && fit[0] ? `${fit[1] || 'none'} of these ${fit[1] > 1 ? 'fit' : 'fits'} receipt 2 too, ` : ''}and ${fit[n - 1] || 'none'} ${fit[n - 1] > 1 ? 'fit' : 'fits'} ${n > 2 ? `all ${n}` : 'both'}.`, vars: { p, fitting }, table: { rows: last, top, tone: { now: cells(r, 0, 2), pair: cells(r, 2, n + 1), [fit[n - 1] ? 'good' : 'gone']: [[r, n + 1]] } } }
        }
        yield { at: 'end', say: fitting === 1 ? `${n > 1 ? `Each receipt left only one list in ${p}, so of` : 'Of'} all ${p ** n} lists exactly one fits: ${found.join(', ')}.` : fitting ? `${fitting} of the ${p ** n} lists fit. So the receipts do not settle the prices.` : `Not one of the ${p ** n} lists fits all receipts.`, vars: { p, fitting } }
        return fitting > 1 ? [-1] : found ?? []
      },
      code: {
        python: `
from itertools import product

def price_list(amounts, shown, p):
    fitting, found = 0, []
    for prices in product(range(p), repeat=len(shown)):   #@ next
        ok = True
        for line, wanted in zip(amounts, shown):
            if sum(x * y for x, y in zip(line, prices)) % p != wanted:   #@ check
                ok = False
                break
        if ok:
            fitting += 1
            found = list(prices)
    return [-1] if fitting > 1 else found                 #@ end
`,
        js: `
function priceList(amounts, shown, p) {
  const n = shown.length, prices = Array(n).fill(0);
  let fitting = 0, found = [];
  function choose(j) {
    if (j === n) {
      if (amounts.every((line, i) => {
        let sum = 0;
        for (let k = 0; k < n; k++) sum = (sum + line[k] * prices[k]) % p;
        return sum === shown[i];       //@ check
      })) {
        fitting++;
        found = [...prices];
      }
      return;
    }
    for (let price = 0; price < p; price++) {
      prices[j] = price;               //@ next
      choose(j + 1);
    }
  }
  choose(0);
  return fitting > 1 ? [-1] : found;   //@ end
}
`,
        java: `
class Solution {
  static int fitting;
  static int[] found;

  static void choose(int[][] amounts, int[] shown, int p, int[] prices, int j) {
    int n = shown.length;
    if (j == n) {
      for (int i = 0; i < n; i++) {
        long sum = 0;
        for (int k = 0; k < n; k++) sum = (sum + (long) amounts[i][k] * prices[k]) % p;
        if (sum != shown[i]) return;   //@ check
      }
      fitting++;
      found = prices.clone();
      return;
    }
    for (int price = 0; price < p; price++) {
      prices[j] = price;               //@ next
      choose(amounts, shown, p, prices, j + 1);
    }
  }

  static int[] priceList(int[][] amounts, int[] shown, int p) {
    fitting = 0;
    found = new int[0];
    choose(amounts, shown, p, new int[shown.length], 0);
    return fitting > 1 ? new int[] {-1} : found;   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void choose(vector<vector<int>>& amounts, vector<int>& shown, int p, vector<int>& prices,
            int j, int& fitting, vector<int>& found) {
  int n = shown.size();
  if (j == n) {
    for (int i = 0; i < n; i++) {
      long long sum = 0;
      for (int k = 0; k < n; k++) sum = (sum + (long long) amounts[i][k] * prices[k]) % p;
      if (sum != shown[i]) return;     //@ check
    }
    fitting++;
    found = prices;
    return;
  }
  for (int price = 0; price < p; price++) {
    prices[j] = price;                 //@ next
    choose(amounts, shown, p, prices, j + 1, fitting, found);
  }
}

vector<int> priceList(vector<vector<int>> amounts, vector<int> shown, int p) {
  int fitting = 0;
  vector<int> found, prices(shown.size());
  choose(amounts, shown, p, prices, 0, fitting, found);
  if (fitting > 1) return {-1};        //@ end
  return found;                        //@ end
}
`,
      },
    },
    {
      id: 'one-receipt-after-the-other',
      name: 'Read one receipt after the other',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each receipt up to n known lines are taken away and up to n are tidied, with n numbers each. For 100 receipts that is two million steps.',
      idea: [
        'Keep a small list of what is known. Each of its lines belongs to one fruit: it has 1 piece of it, and no other line has any. For example, 1 pear and 6 plums show 5.',
        'When a new receipt comes, take the known lines away from it until none of their fruits is left. If a number falls below 0, add `p` until it does not, for the till that is the same. Now look at what remains. If there is still fruit on it, the receipt tells something new. Bring one fruit to a single piece, and note the line.',
        'If nothing remains and the till shows 0, the receipt was only a mix of the ones before. If nothing remains and it shows another number, it contradicts them, and you can stop at once.',
      ],
      right: 'A receipt stays true if another true one is taken away from it, and the step can be undone. So the known lines always say exactly as much as the receipts read so far. With `n` lines each line is about one fruit only, and shows its price. With fewer, at least one price can be chosen freely, and the others follow from it.',
      use: 'When the receipts come in one by one, or when you want to know which one is the first that does not fit.',
      views: { table: { type: 'grid', label: 'the known lines, and below a new receipt' } },
      *steps({ amounts, shown, p }) {
        const n = amounts.length, known = Array(n).fill(null), top = [...FRUIT.slice(0, n), 'shown'], blank = Array(n + 1).fill('')
        let count = 0
        const vars = () => ({ p, known: count })
        for (let i = 0; i < n; i++) {
          let line = [...amounts[i], shown[i]], has = 'It has'
          const draw = (look, tone = {}) => ({ rows: [...known.map((x) => x ?? blank), line], top, left: [...known.map(() => ''), `no. ${i + 1}`], tone: { [look]: cells(n, 0, n + 1), ...tone } })
          const text = line.slice(0, n).flatMap((x, j) => (x ? [some(x, j)] : []))
          yield { at: 'take', say: `Receipt ${i + 1} has ${text.length > 1 ? `${text.slice(0, -1).join(', ')} and ${text.at(-1)}` : text[0] ?? 'no fruit'} and shows ${line[n]}.${i ? '' : ' Nothing is known before.'}`, vars: vars(), table: draw('now') }
          for (let j = 0; j < n; j++) {
            if (!line[j] || !known[j]) continue
            const k = line[j], old = line, c = known[j].findIndex((x, i) => x && i !== j && i < n)
            has = 'It still has'
            line = line.map((x, c) => mod(x - k * known[j][c], p))
            yield { at: 'put', say: `The ${ONE[j]} line is known. Here ${k === 1 ? 'is' : 'are'} ${some(k, j)}, so take that line away ${often(k)}. ${c < 0 ? '' : `${taken(old[c] ? Name(c) : `It had no ${FRUIT[c]}`, old[c], k, known[j][c], p)} `}${taken('Shown', old[n], k, known[j][n], p)}`, vars: vars(), table: draw('now', { pair: cells(j, 0, n + 1) }) }
          }
          const j = line.findIndex((x) => x > 0)
          if (j === n) {
            yield { at: ['look', 'clash'], say: `No fruit is left, but the receipt shows ${line[n]}. That would mean 0 = ${line[n]}. Receipt ${i + 1} contradicts the ones before, so no prices fit.`, vars: vars(), table: draw('bad') }
            return []
          }
          if (j < 0) {
            yield { at: 'look', say: `No fruit is left, and the receipt shows 0. 0 = 0 is true for all prices, so receipt ${i + 1} tells nothing new.`, vars: vars(), table: draw('gone') }
            continue
          }
          const k = line[j], times = inverse(k, p)
          if (times > 1) yield { at: 'look', say: `${has} ${k} ${FRUIT[j]}, and no line has them yet. How often must it be taken to have 1? Try 1, 2, 3 and so on: ${k} · ${times} = ${k * times} shows as 1.`, vars: vars(), table: draw('now') }
          const before = line, c = line.findIndex((x, i) => x && i !== j && i < n)
          line = line.map((x) => (x * times) % p)
          if (times > 1) yield { at: 'one', say: `So take the receipt ${often(times)}, and it has 1 ${ONE[j]}. ${c < 0 ? '' : `${Name(c)}: ${before[c]} · ${times} = ${shows(before[c] * times, p)}. `}Shown: ${before[n]} · ${times} = ${shows(before[n] * times, p)}.`, vars: vars(), table: draw('now') }
          known[j] = line
          count++
          const others = known.flatMap((x, r) => (x && r !== j && x[j] ? [r] : []))
          const last = others.at(-1), first = others.length ? taken('', known[last][n], known[last][j], line[n], p).slice(2) : ''
          for (const r of others) { const m = known[r][j]; known[r] = known[r].map((x, c) => mod(x - m * line[c], p)) }
          yield { at: [...(times > 1 ? [] : ['look']), ...(others.length ? ['tidy'] : []), 'note'], say: `${times > 1 ? 'So' : `${has} 1 ${ONE[j]}, and no line has one yet. So`} it becomes the ${ONE[j]} line${others.length ? '' : ' above'}.${others.length ? ` Take it away from ${others.length > 1 ? `the others, too. The ${ONE[last]} line now shows` : `the ${ONE[last]} line, too, which now shows`} ${first}` : ''}`, vars: vars(), table: draw('kept', { good: cells(j, 0, n + 1), ...(others.length && { pair: others.flatMap((r) => cells(r, 0, n + 1)) }) }) }
        }
        if (count < n) {
          const open = known.flatMap((x, j) => (x ? [] : [FRUIT[j]]))
          yield { at: 'end', say: `Only ${count} of ${n} lines are filled. ${open.length > 1 ? `The prices of ${open.slice(0, -1).join(', ')} and ${open.at(-1)}` : `The price of ${open[0]}`} can be anything, so more than one list fits.`, vars: vars() }
          return [-1]
        }
        yield { at: 'end', say: n > 1 ? `Each line has 1 piece of one fruit now, and the last column shows the prices: ${known.map((x) => x[n]).join(', ')}.` : `The line has 1 pear, and it shows the price: ${known[0][1]}.`, vars: vars(), table: { rows: known, top, left: known.map(() => ''), tone: { good: known.map((_, r) => [r, n]) } } }
        return known.map((x) => x[n])
      },
      code: {
        python: `
def price_list(amounts, shown, p):
    n = len(shown)
    known = [None] * n

    def take_away(line, other, times):
        for c in range(n + 1):
            line[c] = (line[c] - times * other[c]) % p

    for i in range(n):
        line = amounts[i] + [shown[i]]              #@ take
        for j in range(n):
            if known[j] and line[j]:
                take_away(line, known[j], line[j])  #@ put
        j = 0
        while j <= n and line[j] == 0:              #@ look
            j += 1
        if j == n:
            return []                               #@ clash
        if j > n:
            continue
        times = pow(line[j], p - 2, p)              #@ one
        line = [x * times % p for x in line]        #@ one
        for other in known:
            if other and other[j]:
                take_away(other, line, other[j])    #@ tidy
        known[j] = line                             #@ note
    if None in known:
        return [-1]                                 #@ end
    return [line[n] for line in known]              #@ end
`,
        js: `
function priceList(amounts, shown, p) {
  const n = shown.length, known = Array(n).fill(null);
  function takeAway(line, other, times) {
    for (let c = 0; c <= n; c++) line[c] = (line[c] + (p - times) * other[c]) % p;
  }
  for (let i = 0; i < n; i++) {
    let line = [...amounts[i], shown[i]];              //@ take
    for (let j = 0; j < n; j++) {
      if (known[j] && line[j]) takeAway(line, known[j], line[j]);   //@ put
    }
    const j = line.findIndex((x) => x > 0);            //@ look
    if (j === n) return [];                            //@ clash
    if (j < 0) continue;
    const times = power(line[j], p - 2, p);            //@ one
    line = line.map((x) => x * times % p);             //@ one
    for (const other of known) {
      if (other && other[j]) takeAway(other, line, other[j]);       //@ tidy
    }
    known[j] = line;                                   //@ note
  }
  return known.includes(null) ? [-1] : known.map((line) => line[n]);   //@ end
}

function power(x, e, p) {
  let result = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % p;
    x = x * x % p;
  }
  return result;
}
`,
        java: `
class Solution {
  static long power(long x, int e, int p) {
    long result = 1;
    for (; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * x % p;
      x = x * x % p;
    }
    return result;
  }

  static void takeAway(long[] line, long[] other, long times, int p) {
    for (int c = 0; c < line.length; c++) line[c] = (line[c] + (p - times) * other[c]) % p;
  }

  static int[] priceList(int[][] amounts, int[] shown, int p) {
    int n = shown.length, count = 0;
    long[][] known = new long[n][];
    for (int i = 0; i < n; i++) {
      long[] line = new long[n + 1];                   //@ take
      for (int c = 0; c < n; c++) line[c] = amounts[i][c];
      line[n] = shown[i];
      for (int j = 0; j < n; j++) {
        if (known[j] != null && line[j] > 0) takeAway(line, known[j], line[j], p);   //@ put
      }
      int j = 0;
      while (j <= n && line[j] == 0) j++;              //@ look
      if (j == n) return new int[0];                   //@ clash
      if (j > n) continue;
      long times = power(line[j], p - 2, p);           //@ one
      for (int c = 0; c <= n; c++) line[c] = line[c] * times % p;   //@ one
      for (long[] other : known) {
        if (other != null && other[j] > 0) takeAway(other, line, other[j], p);   //@ tidy
      }
      known[j] = line;                                 //@ note
      count++;
    }
    if (count < n) return new int[] {-1};              //@ end
    int[] prices = new int[n];
    for (int j = 0; j < n; j++) prices[j] = (int) known[j][n];
    return prices;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long power(long long x, int e, int p) {
  long long result = 1;
  for (; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * x % p;
    x = x * x % p;
  }
  return result;
}

void takeAway(vector<long long>& line, const vector<long long>& other,
              long long times, int p) {
  int size = line.size();
  for (int c = 0; c < size; c++) line[c] = (line[c] + (p - times) * other[c]) % p;
}

vector<int> priceList(vector<vector<int>> amounts, vector<int> shown, int p) {
  int n = shown.size(), known_lines = 0;
  vector<vector<long long>> known(n);
  for (int i = 0; i < n; i++) {
    vector<long long> line(amounts[i].begin(), amounts[i].end());   //@ take
    line.push_back(shown[i]);
    for (int j = 0; j < n; j++) {
      if (!known[j].empty() && line[j] > 0) takeAway(line, known[j], line[j], p);   //@ put
    }
    int j = 0;
    while (j <= n && line[j] == 0) j++;                //@ look
    if (j == n) return {};                             //@ clash
    if (j > n) continue;
    long long times = power(line[j], p - 2, p);        //@ one
    for (long long& x : line) x = x * times % p;       //@ one
    for (auto& other : known) {
      if (!other.empty() && other[j] > 0) takeAway(other, line, other[j], p);   //@ tidy
    }
    known[j] = line;                                   //@ note
    known_lines++;
  }
  if (known_lines < n) return {-1};                    //@ end
  vector<int> prices;
  for (auto& line : known) prices.push_back(line[n]);
  return prices;                                       //@ end
}
`,
      },
    },
    {
      id: 'column-by-column',
      name: 'Clear the table column by column',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each of the n columns one line is taken away from all others, with n numbers each. For 100 receipts that is a million small steps.',
      idea: [
        'Write all receipts below each other as a table, the shown numbers in the last column. The aim is that each line has one piece of one fruit only. Then the price stands beside it.',
        'Go through the columns. For the pears find a receipt that has some and is not used yet, and put it on top. Bring it to 1 pear. That is a division, and by a prime it is done by multiplying: with 7 the 2 becomes 1 if you take it 4 times, because 8 shows as 1.',
        'Now take this line away from every other receipt as often as that one has pears. If a number falls below 0, add `p` until it does not. Their column is empty then, and it stays empty, because the lines used later have no pears.',
        'In the end some lines may have no fruit left. If one of them shows a 3, it says 0 = 3, and no prices can fit. If all of them say 0 = 0, they are true but useless, and the prices are not settled.',
      ],
      right: 'Changing the order, multiplying a line by a number other than 0 and taking one line away from another can all be undone. So the table fits the same prices before and after each step. In the last table you can read them. A column without a line of its own is a price that can be chosen freely, but only if no empty line shows something other than 0.',
      use: 'The usual way. The same steps solve equations with fractions or decimal numbers, only that there you really divide.',
      views: { table: { type: 'grid', label: 'each line is a receipt' } },
      *steps({ amounts, shown, p }) {
        const n = amounts.length, rows = amounts.map((line, i) => [...line, shown[i]]), top = [...FRUIT.slice(0, n), 'shown'], left = range(1, n + 1), ready = []
        let done = 0
        const draw = (tone = {}) => ({ rows: rows.map((r) => [...r]), top, left: [...left], tone: { good: ready.map(([r, c]) => [r, c]), ...tone } })
        const vars = () => ({ p, done })
        for (let j = 0; j < n; j++) {
          const from = rows.findIndex((r, i) => i >= done && r[j] > 0)
          if (from < 0) {
            yield { at: 'find', say: `No unused receipt has ${FRUIT[j]}. So no line can settle this price, and it stays open.`, vars: vars(), table: draw({ now: range(done, n).map((r) => [r, j]) }) }
            continue
          }
          const no = left[from], before = left[done]
          ;[rows[from], rows[done]] = [rows[done], rows[from]]
          ;[left[from], left[done]] = [left[done], left[from]]
          const k = rows[done][j], times = inverse(k, p), old = rows[done], c = old.findIndex((x, i) => x && i !== j && i < n)
          yield { at: 'find', say: from === done ? `Look at the ${FRUIT[j]}. Receipt ${no} has ${k} of them and is not used yet, so take it.` : `Look at the ${FRUIT[j]}. Receipt ${before} has none, but receipt ${no} has ${k}. So the two change places.`, vars: vars(), table: draw({ now: cells(done, 0, n + 1) }) }
          if (times > 1) {
            rows[done] = rows[done].map((x) => (x * times) % p)
            yield { at: 'one', say: `${k} · ${times} = ${k * times} shows as 1. So ${times} times receipt ${no} has just 1 ${ONE[j]}. ${c < 0 ? '' : `${Name(c)}: ${old[c]} · ${times} = ${shows(old[c] * times, p)}. `}Shown: ${old[n]} · ${times} = ${shows(old[n] * times, p)}.`, vars: vars(), table: draw({ now: cells(done, 0, n + 1) }) }
          }
          for (let r = 0; r < n; r++) {
            const m = rows[r][j]
            if (r === done || !m) continue
            const was = rows[r], c = rows[done].findIndex((x, i) => x && i !== j && i < n)
            rows[r] = rows[r].map((x, c) => mod(x - m * rows[done][c], p))
            yield { at: 'clear', say: `Receipt ${left[r]} has ${some(m, j)}. Take receipt ${no} away from it ${often(m)}, and no ${FRUIT[j]} are left. ${c < 0 ? '' : `${taken(Name(c), was[c], m, rows[done][c], p)} `}${taken('Shown', was[n], m, rows[done][n], p)}`, vars: vars(), table: draw({ now: cells(done, 0, n + 1), pair: cells(r, 0, n + 1) }) }
          }
          ready.push([done, j])
          done++
        }
        for (let r = done; r < n; r++) {
          if (rows[r][n]) {
            yield { at: 'empty', say: `Receipt ${left[r]} has no fruit left, but it shows ${rows[r][n]}. That would mean 0 = ${rows[r][n]}, so no prices fit.`, vars: vars(), table: draw({ bad: cells(r, 0, n + 1) }) }
            return []
          }
        }
        if (done < n) {
          yield { at: ['empty', 'many'], say: `${n - done === 1 ? 'One receipt has' : `${n - done} receipts have`} no fruit left and ${n - done === 1 ? 'shows' : 'show'} 0. 0 = 0 is always true and tells nothing, so more than one list of prices fits.`, vars: vars(), table: draw({ gone: range(done, n).flatMap((r) => cells(r, 0, n + 1)) }) }
          return [-1]
        }
        yield { at: 'end', say: n > 1 ? `Each line has 1 piece of one fruit now, and its price stands at the end: ${rows.map((r) => r[n]).join(', ')}.` : `The line has 1 pear, and its price stands at the end: ${rows[0][1]}.`, vars: vars(), table: draw({ good: rows.map((_, r) => [r, n]) }) }
        return rows.map((r) => r[n])
      },
      code: {
        python: `
def price_list(amounts, shown, p):
    n = len(shown)
    rows = [amounts[i] + [shown[i]] for i in range(n)]
    done = 0
    for j in range(n):
        i = done
        while i < n and rows[i][j] == 0:            #@ find
            i += 1
        if i == n:
            continue
        rows[i], rows[done] = rows[done], rows[i]   #@ find
        times = pow(rows[done][j], p - 2, p)              #@ one
        rows[done] = [x * times % p for x in rows[done]]  #@ one
        for k in range(n):
            m = rows[k][j]
            if k != done and m != 0:
                rows[k] = [(x - m * y) % p for x, y in zip(rows[k], rows[done])]   #@ clear
        done += 1
    for i in range(done, n):
        if rows[i][n] != 0:                         #@ empty
            return []
    if done < n:
        return [-1]                                 #@ many
    return [row[n] for row in rows]                 #@ end
`,
        js: `
function priceList(amounts, shown, p) {
  const n = shown.length, rows = amounts.map((line, i) => [...line, shown[i]]);
  let done = 0;
  for (let j = 0; j < n; j++) {
    let i = done;
    while (i < n && rows[i][j] === 0) i++;             //@ find
    if (i === n) continue;
    [rows[i], rows[done]] = [rows[done], rows[i]];     //@ find
    const times = power(rows[done][j], p - 2, p);      //@ one
    rows[done] = rows[done].map((x) => x * times % p); //@ one
    for (let k = 0; k < n; k++) {
      const m = rows[k][j];
      if (k === done || m === 0) continue;
      for (let c = 0; c <= n; c++) {
        rows[k][c] = (rows[k][c] + (p - m) * rows[done][c]) % p;   //@ clear
      }
    }
    done++;
  }
  for (let i = done; i < n; i++) {
    if (rows[i][n] !== 0) return [];                   //@ empty
  }
  if (done < n) return [-1];                           //@ many
  return rows.map((row) => row[n]);                    //@ end
}

function power(x, e, p) {
  let result = 1;
  for (; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * x % p;
    x = x * x % p;
  }
  return result;
}
`,
        java: `
class Solution {
  static long power(long x, int e, int p) {
    long result = 1;
    for (; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * x % p;
      x = x * x % p;
    }
    return result;
  }

  static int[] priceList(int[][] amounts, int[] shown, int p) {
    int n = shown.length, done = 0;
    long[][] rows = new long[n][n + 1];
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < n; j++) rows[i][j] = amounts[i][j];
      rows[i][n] = shown[i];
    }
    for (int j = 0; j < n; j++) {
      int i = done;
      while (i < n && rows[i][j] == 0) i++;            //@ find
      if (i == n) continue;
      long[] line = rows[i];
      rows[i] = rows[done];
      rows[done] = line;                               //@ find
      long times = power(line[j], p - 2, p);           //@ one
      for (int c = 0; c <= n; c++) line[c] = line[c] * times % p;   //@ one
      for (int k = 0; k < n; k++) {
        long m = rows[k][j];
        if (k == done || m == 0) continue;
        for (int c = 0; c <= n; c++) rows[k][c] = (rows[k][c] + (p - m) * line[c]) % p;   //@ clear
      }
      done++;
    }
    for (int i = done; i < n; i++) {
      if (rows[i][n] != 0) return new int[0];          //@ empty
    }
    if (done < n) return new int[] {-1};               //@ many
    int[] prices = new int[n];
    for (int i = 0; i < n; i++) prices[i] = (int) rows[i][n];
    return prices;                                     //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long power(long long x, int e, int p) {
  long long result = 1;
  for (; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * x % p;
    x = x * x % p;
  }
  return result;
}

vector<int> priceList(vector<vector<int>> amounts, vector<int> shown, int p) {
  int n = shown.size(), done = 0;
  vector<vector<long long>> rows(n);
  for (int i = 0; i < n; i++) {
    rows[i].assign(amounts[i].begin(), amounts[i].end());
    rows[i].push_back(shown[i]);
  }
  for (int j = 0; j < n; j++) {
    int i = done;
    while (i < n && rows[i][j] == 0) i++;              //@ find
    if (i == n) continue;
    swap(rows[i], rows[done]);                         //@ find
    long long times = power(rows[done][j], p - 2, p);  //@ one
    for (long long& x : rows[done]) x = x * times % p; //@ one
    for (int k = 0; k < n; k++) {
      long long m = rows[k][j];
      if (k == done || m == 0) continue;
      for (int c = 0; c <= n; c++) {
        rows[k][c] = (rows[k][c] + (p - m) * rows[done][c]) % p;   //@ clear
      }
    }
    done++;
  }
  for (int i = done; i < n; i++) {
    if (rows[i][n] != 0) return {};                    //@ empty
  }
  if (done < n) return {-1};                           //@ many
  vector<int> prices;
  for (auto& row : rows) prices.push_back(row[n]);
  return prices;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives up on a column if the next receipt has a 0 there',
      js: `
function priceList(amounts, shown, p) {
  const n = shown.length, rows = amounts.map((line, i) => [...line, shown[i]]);
  const inverse = (x) => { let r = 1, b = x; for (let e = p - 2; e > 0; e = Math.floor(e / 2)) { if (e % 2) r = r * b % p; b = b * b % p; } return r; };
  let done = 0;
  for (let j = 0; j < n; j++) {
    if (rows[done][j] === 0) continue;
    const times = inverse(rows[done][j]);
    rows[done] = rows[done].map((x) => x * times % p);
    for (let k = 0; k < n; k++) {
      const m = rows[k][j];
      if (k !== done) rows[k] = rows[k].map((x, c) => (x + (p - m) * rows[done][c]) % p);
    }
    done++;
  }
  for (let i = done; i < n; i++) if (rows[i][n] !== 0) return [];
  return done < n ? [-1] : rows.map((row) => row[n]);
}
`,
    },
    {
      name: 'Divides as with ordinary numbers and rounds',
      js: `
function priceList(amounts, shown, p) {
  const n = shown.length, rows = amounts.map((line, i) => [...line, shown[i]]);
  let done = 0;
  for (let j = 0; j < n; j++) {
    let i = done;
    while (i < n && rows[i][j] === 0) i++;
    if (i === n) continue;
    [rows[i], rows[done]] = [rows[done], rows[i]];
    const by = rows[done][j];
    rows[done] = rows[done].map((x) => Math.floor(x / by));
    for (let k = 0; k < n; k++) {
      const m = rows[k][j];
      if (k !== done) rows[k] = rows[k].map((x, c) => (x + (p - m) * rows[done][c]) % p);
    }
    done++;
  }
  for (let i = done; i < n; i++) if (rows[i][n] !== 0) return [];
  return done < n ? [-1] : rows.map((row) => row[n]);
}
`,
    },
    {
      name: 'Says none as soon as a receipt has no fruit left',
      js: `
function priceList(amounts, shown, p) {
  const n = shown.length, rows = amounts.map((line, i) => [...line, shown[i]]);
  const inverse = (x) => { let r = 1, b = x; for (let e = p - 2; e > 0; e = Math.floor(e / 2)) { if (e % 2) r = r * b % p; b = b * b % p; } return r; };
  let done = 0;
  for (let j = 0; j < n; j++) {
    let i = done;
    while (i < n && rows[i][j] === 0) i++;
    if (i === n) return [];
    [rows[i], rows[done]] = [rows[done], rows[i]];
    const times = inverse(rows[done][j]);
    rows[done] = rows[done].map((x) => x * times % p);
    for (let k = 0; k < n; k++) {
      const m = rows[k][j];
      if (k !== done) rows[k] = rows[k].map((x, c) => (x + (p - m) * rows[done][c]) % p);
    }
    done++;
  }
  return rows.map((row) => row[n]);
}
`,
    },
    {
      name: 'Asks for open prices before contradictions',
      js: `
function priceList(amounts, shown, p) {
  const n = shown.length, rows = amounts.map((line, i) => [...line, shown[i]]);
  const inverse = (x) => { let r = 1, b = x; for (let e = p - 2; e > 0; e = Math.floor(e / 2)) { if (e % 2) r = r * b % p; b = b * b % p; } return r; };
  let done = 0;
  for (let j = 0; j < n; j++) {
    let i = done;
    while (i < n && rows[i][j] === 0) i++;
    if (i === n) return [-1];
    [rows[i], rows[done]] = [rows[done], rows[i]];
    const times = inverse(rows[done][j]);
    rows[done] = rows[done].map((x) => x * times % p);
    for (let k = 0; k < n; k++) {
      const m = rows[k][j];
      if (k !== done) rows[k] = rows[k].map((x, c) => (x + (p - m) * rows[done][c]) % p);
    }
    done++;
  }
  return rows.map((row) => row[n]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a 0 for the end of the matter', text: 'Receipt 1 has no pears, so it cannot be used for the pears. But receipt 2 has some. Before you leave a column out, look through all receipts that are not used yet.', wrong: 'Gives up on a column if the next receipt has a 0 there', shows: { amounts: [[0, 1], [1, 0]], shown: [2, 3], p: 5 } },
    { title: 'Dividing as on paper', text: 'Three pears show 5. Dividing 5 by 3 and rounding gives 1, but with pears for 1 the till would show 3. By 7 the 3 is undone by the 5, because 15 shows as 1. So the price is 5 · 5 = 25, and that shows as 4.', wrong: 'Divides as with ordinary numbers and rounds', shows: { amounts: [[3]], shown: [5], p: 7 } },
    { title: 'Mixing up nothing new and nothing possible', text: 'A receipt without fruit that shows 0 is true. It says too little, not something wrong. Only one that shows another number rules all prices out.', wrong: 'Says none as soon as a receipt has no fruit left', shows: { amounts: [[1, 2], [3, 6]], shown: [3, 2], p: 7 } },
    { title: 'Stopping at the first open price', text: 'If no receipt is left for a fruit, its price can be chosen freely, but only if all the others fit. A contradiction may still come. So look at the empty lines first and count the open prices after that.', wrong: 'Asks for open prices before contradictions', shows: { amounts: [[1, 2], [3, 6]], shown: [3, 5], p: 7 } },
    { title: 'Getting numbers below 0', text: 'In JavaScript, Java and C++ the rest of -4 by 7 is -4 and not 3. Then a later comparison with a shown number fails. Instead of taking a line away `m` times, add it `p - m` times. That is the same, and nothing gets below 0.' },
  ],
  questions: [
    { q: 'What is this way called?', a: 'Gaussian elimination, after Carl Friedrich Gauss. It is much older, though: a Chinese book solved such tables with counting rods some 2,000 years ago. The number that is brought to 1 in each column is called the pivot.' },
    { q: 'How many lists of prices fit if there is more than one?', a: 'Each open price can take `p` values, and all others follow. So it is `p` for one open price, `p · p` for two and so on. Unlike with ordinary numbers there are never infinitely many.' },
    { q: 'Why does p have to be a prime?', a: 'With `p` = 6 two pears might show 4. Then a pear costs 2 or 5, and no multiple of the receipt is about a single pear, because all multiples of 2 are even and so is 6. By a prime each number except 0 has an inverse, and dividing always works.' },
    { q: 'What if there are fewer receipts than kinds of fruit, or more?', a: 'Nothing changes in the steps, the table is only wider or higher. With fewer receipts at least one price stays open, unless they contradict each other. With more of them at least one receipt ends without fruit.' },
    { q: 'Where is this used?', a: 'In codes that repair scratched discs and damaged square codes: the lost parts are the unknown numbers, and the check numbers are the receipts. Their numbers divide by other rules, but the steps are these. With `p` = 2 it solves puzzles with lamps, where each switch turns several lamps on or off.' },
  ],
  related: ['inverse-for-dividing-with-remainders', 'whole-numbers-that-solve-an-equation', 'largest-xor-of-a-selection', 'number-from-its-remainders'],
}
