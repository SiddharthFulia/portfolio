const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const tokens = (n) => (n === 1 ? '1 token' : `${n} tokens`)
const FAR = Infinity
// The fewest tokens for every amount from 0 on
const allOf = (red, blue, amount) => {
  const fewest = [0]
  for (let v = 1; v <= amount; v++) fewest.push(1 + Math.min(fewest[v - red] ?? FAR, fewest[v - blue] ?? FAR))
  return fewest
}
// Tokens laid end to end on a line that is as long as the amount
const laid = (amount, large, k, small, n) => {
  const bars = [...upTo(k).map((i) => [i * large, (i + 1) * large, String(large)]), ...upTo(n).map((i) => [k * large + i * small, k * large + (i + 1) * small, String(small)])], end = k * large + n * small
  return { bars: [[0, amount, `amount ${amount}`], ...bars, ...(end < amount ? [[end, amount, String(amount - end)]] : [])], row: [0, ...bars.map(() => 1), ...(end < amount ? [1] : [])] }
}
const both = (large, k, small, n) => [k ? `${k} × ${large}` : '', n ? `${n} × ${small}` : ''].filter(Boolean).join(' + ')

export default {
  rank: 20005,
  title: 'Pay with two kinds of coins',
  also: ['coin change with two coins', 'fewest coins for two values', 'two denominations', 'a x + b y = n with the smallest x + y'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-grids': 'coin-change' },
  tags: ['dynamic programming', 'maths', 'remainders', 'greedy'],
  topics: [],
  about: 'Red and blue tokens, as many of each as you like, and nobody gives change. How few of them make an amount exactly?',

  task: [
    'At a fair everything is paid with tokens. A red one is worth `red` points and a blue one `blue` points, and you have plenty of both. The two values may also be the same.',
    'The stalls give nothing back, so `amount` has to be paid exactly. You may use both colours or only one. Return the fewest tokens that do it.',
    'If the amount cannot be paid with these tokens, return -1. For the amount 0 no token is needed.',
  ],
  call: {
    name: 'fewestTokens',
    takes: {
      red: { type: 'int', label: 'Value of a red token', min: 1, max: 1000, most: 12 },
      blue: { type: 'int', label: 'Value of a blue token', min: 1, max: 1000, most: 12 },
      amount: { type: 'int', label: 'Amount to pay', min: 0, max: 100000, most: 24 },
    },
    gives: 'int',
  },
  examples: [
    { in: { red: 5, blue: 6, amount: 21 }, out: 4, why: 'One blue and three red ones: 6 + 15 = 21. With three blue ones 3 points are left, and with two blue ones 9. No red tokens make that.' },
    { in: { red: 3, blue: 8, amount: 24 }, out: 3, why: 'Three blue tokens. Eight red ones pay the same amount, but those are more.' },
    { in: { red: 6, blue: 4, amount: 15 }, out: -1, why: 'Both values are even, so every sum is even too. 15 is not.' },
    { in: { red: 7, blue: 2, amount: 0 }, out: 0, why: 'There is nothing to pay, and no token does it.' },
  ],
  limits: [
    { is: 'Amounts up to 100,000', so: 'A table with a place for every amount is small. But all pairs of numbers of red and blue tokens can be 5 thousand million.' },
    { is: 'Tokens worth 1 to 1,000 points', so: 'With tokens of 1 point the answer can be as large as the amount.' },
  ],
  hints: [
    'Suppose you already know the last token that is put down. What is left to pay, and how does that help?',
    'Or begin with the more valuable colour. If you decide how many of those you take, do you still have a choice for the other colour?',
    'Two payments for the same amount differ in the number of valuable tokens. Which of the two needs fewer tokens in all? Then in which order should you try?',
  ],
  asks: {
    views: { line: { type: 'intervals', label: 'tokens laid end to end along the amount' } },
    *steps({ red, blue, amount }) {
      const draw = (say, k, n, tone) => { const l = laid(amount, blue, k, red, n); return { say, line: { ...l, tone: { [tone]: upTo(l.bars.length).slice(1, 1 + k + n), ...(l.bars.length > 1 + k + n && k + n ? { bad: [1 + k + n] } : { gone: l.bars.length > 1 + k + n ? [1 + k + n] : [] }) } } } }
      yield draw(`${amount} points have to be paid. Red tokens are worth ${red}, blue ones ${blue}.`, 0, 0, 'now')
      yield draw('Three blue tokens make 18. The last 3 points cannot be paid, and a token too many is not given back.', 3, 0, 'now')
      yield draw('Four red ones make 20, and 1 point is missing.', 0, 4, 'now')
      yield draw('One blue and three red tokens fit exactly: 6 + 5 + 5 + 5 = 21.', 1, 3, 'good')
      yield draw('No other mixture makes 21. Return 4, the number of tokens.', 1, 3, 'good')
    },
  },
  hidden: [
    { name: 'Nothing to pay', in: { red: 1, blue: 1, amount: 0 }, breaks: 'Taking an answer of 0 for “not found” and giving back -1. Zero tokens are the right way to pay nothing.', catches: ['Takes 0 for not found'] },
    { name: 'One token is enough', in: { red: 9, blue: 4, amount: 4 }, breaks: 'Looking only at the red tokens, or asking for at least one of each colour. One blue token pays this alone.', catches: ['Needs one of each colour'] },
    { name: 'The small ones have to help', in: { red: 7, blue: 3, amount: 20 }, breaks: 'Using only one colour. Neither 7 nor 3 divides 20, but two tokens of each pay it: 14 + 6.' },
    { name: 'One valuable token fewer', in: { red: 3, blue: 5, amount: 11 }, breaks: 'Taking as many valuable tokens as fit and giving up if the rest does not work out. 5 + 5 leaves 1, but 5 leaves 6.', catches: ['Takes as many valuable ones as fit'] },
    { name: 'Two ways that fit', in: { red: 2, blue: 6, amount: 12 }, breaks: 'Trying the number of valuable tokens from 0 upwards and keeping the first way that fits. Six small tokens fit first, but two large ones are fewer.', catches: ['Begins with the cheap ones', 'Thinks that red is worth more'] },
    { name: 'Too small for any token', in: { red: 4, blue: 3, amount: 2 }, breaks: 'Giving back the large start value of the search when nothing fits. The task asks for -1.', catches: ['Gives back the start value'] },
    { name: 'Two equal tokens', in: { red: 5, blue: 5, amount: 15 }, breaks: 'Sorting out the larger and the smaller value with two strict comparisons. If both are equal, neither is found.' },
    { name: 'Not as many of each', in: { red: 9, blue: 6, amount: 21 }, breaks: 'Dividing by the sum of both values. 21 is no multiple of 15, but 9 + 6 + 6 pays it.' },
    { name: 'Largest amount, tokens of 1', size: 100000, make: (r, n) => ({ red: 1, blue: 1, amount: n }), want: ({ amount }) => amount, breaks: 'Trying every pair of numbers. There are 5 thousand million pairs that stay within the amount.', catches: ['every-pair'] },
    { name: 'Largest amount, no way to pay it', size: 100000, make: (r, n) => ({ red: 20, blue: 30, amount: n - 1 }), breaks: 'Ending the search only when something fits. Every sum is a multiple of 10 here, and the amount is not.', catches: ['Gives back the start value'] },
    { name: 'Largest amount, 1 and 1,000', size: 100000, make: (r, n) => ({ red: 1, blue: 1000, amount: n }), want: ({ amount }) => Math.floor(amount / 1000) + (amount % 1000), breaks: 'Counting the valuable tokens from 0 upwards. 100,000 tokens of 1 point fit at once, but 100 of the others are enough.', catches: ['Begins with the cheap ones', 'Thinks that red is worth more'] },
    { name: 'Only the smaller ones fit', size: 98901, make: (r, n) => ({ red: 1000, blue: 999, amount: n }), breaks: 'Giving up after the first few tries. Only the very last one, without a token of 1,000, works out.', catches: ['Takes as many valuable ones as fit'] },
    { name: 'Largest amount, by chance', size: 100000, make: 'random', breaks: 'Stopping when the largest number of valuable tokens leaves a rest. Most of the time some of them have to go.', catches: ['Takes as many valuable ones as fit'] },
  ],
  random: (r, n) => (n ? { red: r.int(20, 60), blue: r.int(61, 200), amount: n } : { red: r.int(1, 9), blue: r.int(1, 9), amount: r.int(0, 24) }),
  worst: (n) => ({ red: 2, blue: 4, amount: 2 * (n >> 1) + 1 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of numbers',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n is the amount. There can be up to n red and up to n blue tokens, and every pair that does not go beyond the amount is looked at. For 100,000 and tokens of 1 point those are 5 thousand million pairs.',
      idea: [
        'A payment is nothing but two numbers: how many red tokens and how many blue ones. Go through all numbers of red ones that fit into the amount, and for each of them through all numbers of blue ones.',
        'Whenever the two together make the amount exactly, compare the number of tokens with the best one so far.',
      ],
      right: 'The order in which the tokens are put down makes no difference to the sum. So two numbers describe every payment, and as each token is worth at least 1, no number can be larger than the amount. All of these pairs are tried.',
      use: 'For small amounts, or to check the other two.',
      views: { sums: { type: 'grid', label: 'sum for each pair: red down, blue across' } },
      *steps({ red, blue, amount }) {
        const R = upTo(Math.floor(amount / red) + 1), B = upTo(Math.floor(amount / blue) + 1), rows = R.map(() => B.map(() => ''))
        let best = -1, where = []
        // Ten rows and twelve columns are shown at once, and the rows move along
        const draw = (at, say, vars, { now = [], good = [] } = {}) => {
          const first = Math.max(0, (now[0] ?? good[0] ?? [0])[0] - 9), place = (list) => list.filter(([x, y]) => y < 12 && x >= first && x < first + 10).map(([x, y]) => [x - first, y])
          return { at, say, vars, sums: { rows: rows.slice(first, first + 10).map((row) => row.slice(0, 12)), top: B.slice(0, 12), left: R.slice(first, first + 10), tone: { now: place(now), good: place(good) } } }
        }
        yield draw('begin', `At most ${R.length - 1} red and at most ${B.length - 1} blue tokens fit into ${amount}.`, { red, blue, amount })
        for (const x of R) {
          const row = B.map((y) => x * red + y * blue), here = row.indexOf(amount)
          rows[x] = row.map((s) => (s <= amount ? s : ''))
          const better = here >= 0 && (best < 0 || x + here < best)
          if (better) { best = x + here; where = [[x, here]] }
          const next = row.find((s) => s > amount) ?? x * red + B.length * blue
          yield draw(['pair', ...(better ? ['best'] : [])], `${x === 0 ? 'No red token' : `${x} red`}: ${row.filter((s) => s <= amount).slice(0, 6).join(', ')}${row.filter((s) => s <= amount).length > 6 ? ' …' : ''}. ${here >= 0 ? `${amount} is there, with ${x} + ${here} = ${tokens(x + here)}${better ? '' : ', and that is not fewer'}.` : `The next one, ${next}, is too much.`}`, { x, best }, { now: B.filter((y) => row[y] <= amount).map((y) => [x, y]), good: where })
        }
        yield draw('end', best < 0 ? `${amount} is nowhere in the table, so it cannot be paid: -1.` : `${amount} is there with ${tokens(best)} at best.`, { best }, { good: where })
        return best
      },
      code: {
        python: `
def fewest_tokens(red, blue, amount):
    best = -1                                              #@ begin
    for x in range(amount // red + 1):
        for y in range((amount - x * red) // blue + 1):
            if x * red + y * blue == amount:               #@ pair
                if best < 0 or x + y < best:
                    best = x + y                           #@ best
    return best                                            #@ end
`,
        js: `
function fewestTokens(red, blue, amount) {
  let best = -1;                                           //@ begin
  for (let x = 0; x * red <= amount; x++) {
    for (let y = 0; x * red + y * blue <= amount; y++) {
      if (x * red + y * blue === amount) {                 //@ pair
        if (best < 0 || x + y < best) best = x + y;        //@ best
      }
    }
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int fewestTokens(int red, int blue, int amount) {
    int best = -1;                                         //@ begin
    for (int x = 0; x * red <= amount; x++) {
      for (int y = 0; x * red + y * blue <= amount; y++) {
        if (x * red + y * blue == amount) {                //@ pair
          if (best < 0 || x + y < best) best = x + y;      //@ best
        }
      }
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
int fewestTokens(int red, int blue, int amount) {
  int best = -1;                                           //@ begin
  for (int x = 0; x * red <= amount; x++) {
    for (int y = 0; x * red + y * blue <= amount; y++) {
      if (x * red + y * blue == amount) {                  //@ pair
        if (best < 0 || x + y < best) best = x + y;        //@ best
      }
    }
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'table-of-amounts',
      name: 'The fewest tokens for every amount',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the amount. Every amount from 1 to n looks back at two others. 100,000 points make 200,000 looks.',
      idea: [
        'Think of the last token that is put down. It is a red one or a blue one. Before it the smaller amount `v - red` or `v - blue` was paid, and with as few tokens as possible.',
        'So work out the fewest tokens for 1, 2, 3 and so on. Each amount looks at these two earlier ones, takes the better one and adds 1. If neither can be paid, this one cannot either.',
      ],
      right: 'Every payment for `v` has some token that is put down last. Without it, it is a payment for one of the two smaller amounts, and it cannot have fewer tokens than the best one there. Both numbers are in the table already, because the amounts are filled in from small to large.',
      use: 'When there are more than two kinds of tokens: with ten kinds each amount looks back at ten others, and nothing else changes.',
      views: { fewest: { type: 'grid', label: 'fewest tokens for each amount, ten in a line' } },
      *steps({ red, blue, amount }) {
        const all = allOf(red, blue, amount), cols = Math.min(10, amount + 1), lines = upTo(Math.ceil((amount + 1) / 10)), cell = (v) => [Math.floor(v / 10), v % 10]
        const draw = (at, say, vars, done, tone = {}, arrows = []) => ({ at, say, vars, fewest: { rows: lines.map((t) => upTo(cols).map((k) => { const v = 10 * t + k; return v > amount ? '' : v > done ? '' : all[v] === FAR ? '–' : all[v] })), top: upTo(cols), left: lines.length > 1 ? lines.map((t) => 10 * t) : undefined, tone: { ...tone, gone: upTo(10 * lines.length).slice(amount + 1).filter((v) => v % 10 < cols).map(cell) }, arrows } })
        yield draw('begin', 'The amount 0 needs 0 tokens. All others are still open.', { red, blue, amount }, 0, { good: [[0, 0]] })
        for (let v = 1; v <= amount; v++) {
          let to = v
          if (all[v] === FAR) {
            while (to < amount && all[to + 1] === FAR) to++
            yield draw('look', `${v === to ? v : `${v} ${to === v + 1 ? 'and' : 'to'} ${to}`}: whichever token comes last, what was paid before is not possible. A dash.`, { v: to }, to, { bad: upTo(to - v + 1).map((i) => cell(v + i)) })
            v = to
            continue
          }
          const from = [v - red, v - blue], [a, b] = from.map((u) => all[u] ?? FAR), pick = a <= b ? from[0] : from[1], two = red !== blue && a !== FAR && b !== FAR
          yield draw('look', `${v}: ${two ? `${a === b ? `the last token comes after ${from[0]} or ${from[1]}, both with ${a}, so ${a} + 1` : `after ${from[0]} (${a}) or ${from[1]} (${b}). The ${a < b ? 'first' : 'second'} one is better: ${Math.min(a, b)} + 1`}` : `one more token after ${pick}, so ${all[pick]} + 1`} = ${all[v]}.`, { v }, v, { now: [cell(v)], pair: from.filter((u) => u >= 0 && all[u] !== FAR).map(cell) }, [[cell(pick), cell(v)]])
        }
        yield draw('end', all[amount] === FAR ? `${amount} has a dash. It cannot be paid: -1.` : `The place ${amount} says ${all[amount]}.`, {}, amount, { [all[amount] === FAR ? 'bad' : 'good']: [cell(amount)] })
        return all[amount] === FAR ? -1 : all[amount]
      },
      code: {
        python: `
def fewest_tokens(red, blue, amount):
    far = amount + 1
    fewest = [0] + [far] * amount                          #@ begin
    for v in range(1, amount + 1):
        if v >= red:                                       #@ look
            fewest[v] = min(fewest[v], fewest[v - red] + 1)
        if v >= blue:                                      #@ look
            fewest[v] = min(fewest[v], fewest[v - blue] + 1)
    return fewest[amount] if fewest[amount] < far else -1  #@ end
`,
        js: `
function fewestTokens(red, blue, amount) {
  const far = amount + 1;
  const fewest = new Array(amount + 1).fill(far);
  fewest[0] = 0;                                           //@ begin
  for (let v = 1; v <= amount; v++) {
    if (v >= red) fewest[v] = Math.min(fewest[v], fewest[v - red] + 1);     //@ look
    if (v >= blue) fewest[v] = Math.min(fewest[v], fewest[v - blue] + 1);   //@ look
  }
  return fewest[amount] < far ? fewest[amount] : -1;       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestTokens(int red, int blue, int amount) {
    int far = amount + 1;
    int[] fewest = new int[amount + 1];
    Arrays.fill(fewest, far);
    fewest[0] = 0;                                         //@ begin
    for (int v = 1; v <= amount; v++) {
      if (v >= red) fewest[v] = Math.min(fewest[v], fewest[v - red] + 1);     //@ look
      if (v >= blue) fewest[v] = Math.min(fewest[v], fewest[v - blue] + 1);   //@ look
    }
    return fewest[amount] < far ? fewest[amount] : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestTokens(int red, int blue, int amount) {
  int far = amount + 1;
  vector<int> fewest(amount + 1, far);
  fewest[0] = 0;                                           //@ begin
  for (int v = 1; v <= amount; v++) {
    if (v >= red) fewest[v] = min(fewest[v], fewest[v - red] + 1);     //@ look
    if (v >= blue) fewest[v] = min(fewest[v], fewest[v - blue] + 1);   //@ look
  }
  return fewest[amount] < far ? fewest[amount] : -1;       //@ end
}
`,
      },
    },
    {
      id: 'choose-the-valuable-ones',
      name: 'Choose the valuable ones, check the rest',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the amount. Each possible number of valuable tokens is one try with one division. With tokens of 999 and 1,000 points at most 101 tries are enough for any amount up to 100,000.',
      idea: [
        'Once the number of valuable tokens is fixed, there is no choice left. The rest has to come from the other colour alone, and that works exactly when its value divides the rest.',
        'So try only the numbers of valuable tokens. Begin with as many as fit, then one fewer, and so on down to none.',
        'The first try that works out is the answer. Nobody has to look at the others.',
      ],
      right: 'Take away a valuable token, and its points have to be paid with cheaper ones. That takes at least as many tokens as before. So among all payments for the same amount the one with the most valuable tokens has the fewest tokens, and going down from the top finds this one first.',
      use: 'For two kinds of tokens the best way: no memory, and even an amount with a dozen digits is no problem if one value is large.',
      views: { line: { type: 'intervals', label: 'valuable tokens first, then the rest' } },
      *steps({ red, blue, amount }) {
        const large = Math.max(red, blue), small = Math.min(red, blue), most = Math.floor(amount / large)
        const draw = (at, say, vars, k, n, tone) => { const l = laid(amount, large, k, small, n); return { at, say, vars, line: { ...l, tone: { ...tone, kept: [0] } } } }
        yield draw('begin', `The valuable token is worth ${large}, the other one ${small}. ${most === 1 ? 'One valuable one fits' : `${most} valuable ones fit`} into ${amount} at most.`, { large, small }, 0, 0, { gone: amount ? [1] : [] })
        for (let k = most; k >= 0; k--) {
          const rest = amount - k * large, n = Math.floor(rest / small), fits = rest % small === 0
          yield draw('try', `${k ? `${k} × ${large} = ${k * large}` : `Without the ${large}`}, and ${rest} ${rest === 1 ? 'is' : 'are'} left. ${rest === 0 ? 'Nothing is missing.' : `Does ${small} divide ${rest}?${fits ? '' : ` No, ${rest % small} would be over.`}`}`, { k, rest }, k, 0, { pair: upTo(k).map((i) => i + 1), ...(rest ? { [fits ? 'now' : 'bad']: [k + 1] } : {}) })
          if (fits) {
            yield draw('fits', `${rest ? `Yes: ${n} × ${small} = ${rest}. ` : ''}${k} + ${n} = ${tokens(k + n)}. Fewer valuable ones would only mean more tokens, so stop here.`, { k, rest }, k, n, { pair: upTo(k).map((i) => i + 1), good: upTo(n).map((i) => k + i + 1) })
            return k + n
          }
        }
        yield draw('none', `No number of valuable tokens works out. ${amount} cannot be paid: -1.`, {}, 0, 0, { bad: amount ? [1] : [] })
        return -1
      },
      code: {
        python: `
def fewest_tokens(red, blue, amount):
    large, small = max(red, blue), min(red, blue)          #@ begin
    for k in range(amount // large, -1, -1):
        rest = amount - k * large                          #@ try
        if rest % small == 0:                              #@ try
            return k + rest // small                       #@ fits
    return -1                                              #@ none
`,
        js: `
function fewestTokens(red, blue, amount) {
  const large = Math.max(red, blue), small = Math.min(red, blue);   //@ begin
  for (let k = Math.floor(amount / large); k >= 0; k--) {
    const rest = amount - k * large;                       //@ try
    if (rest % small === 0) {                              //@ try
      return k + rest / small;                             //@ fits
    }
  }
  return -1;                                               //@ none
}
`,
        java: `
class Solution {
  static int fewestTokens(int red, int blue, int amount) {
    int large = Math.max(red, blue), small = Math.min(red, blue);   //@ begin
    for (int k = amount / large; k >= 0; k--) {
      int rest = amount - k * large;                       //@ try
      if (rest % small == 0) {                             //@ try
        return k + rest / small;                           //@ fits
      }
    }
    return -1;                                             //@ none
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int fewestTokens(int red, int blue, int amount) {
  int large = max(red, blue), small = min(red, blue);      //@ begin
  for (int k = amount / large; k >= 0; k--) {
    int rest = amount - k * large;                         //@ try
    if (rest % small == 0) {                               //@ try
      return k + rest / small;                             //@ fits
    }
  }
  return -1;                                               //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes as many valuable ones as fit',
      js: `
function fewestTokens(red, blue, amount) {
  const large = Math.max(red, blue), small = Math.min(red, blue);
  const k = Math.floor(amount / large), rest = amount % large;
  return rest % small === 0 ? k + rest / small : -1;
}
`,
    },
    {
      name: 'Begins with the cheap ones',
      js: `
function fewestTokens(red, blue, amount) {
  const large = Math.max(red, blue), small = Math.min(red, blue);
  for (let k = 0; k * large <= amount; k++) {
    const rest = amount - k * large;
    if (rest % small === 0) return k + rest / small;
  }
  return -1;
}
`,
    },
    {
      name: 'Thinks that red is worth more',
      js: `
function fewestTokens(red, blue, amount) {
  for (let k = Math.floor(amount / red); k >= 0; k--) {
    const rest = amount - k * red;
    if (rest % blue === 0) return k + rest / blue;
  }
  return -1;
}
`,
    },
    {
      name: 'Needs one of each colour',
      js: `
function fewestTokens(red, blue, amount) {
  if (amount === 0) return 0;
  let best = -1;
  for (let x = 1; x * red < amount; x++) {
    const rest = amount - x * red;
    if (rest % blue === 0 && (best < 0 || x + rest / blue < best)) best = x + rest / blue;
  }
  return best;
}
`,
    },
    {
      name: 'Gives back the start value',
      js: `
function fewestTokens(red, blue, amount) {
  const fewest = new Array(amount + 1).fill(Infinity);
  fewest[0] = 0;
  for (let v = 1; v <= amount; v++) {
    if (v >= red) fewest[v] = Math.min(fewest[v], fewest[v - red] + 1);
    if (v >= blue) fewest[v] = Math.min(fewest[v], fewest[v - blue] + 1);
  }
  return fewest[amount] === Infinity ? amount + 1 : fewest[amount];
}
`,
    },
    {
      name: 'Takes 0 for not found',
      why: 'Only the amount 0 shows it, and the values of the tokens do not matter there.',
      js: `
function fewestTokens(red, blue, amount) {
  const large = Math.max(red, blue), small = Math.min(red, blue);
  let best = 0;
  for (let k = Math.floor(amount / large); k >= 0 && !best; k--) {
    const rest = amount - k * large;
    if (rest % small === 0) best = k + rest / small;
  }
  return best || -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving up after the first rest', text: 'As many valuable tokens as fit is the right place to begin, but not the only try. If the rest does not work out, take one of them back. The rest gets larger and may be divisible then.', wrong: 'Takes as many valuable ones as fit', shows: { red: 3, blue: 4, amount: 9 } },
    { title: 'Forgetting which value is larger', text: 'Nothing says that the red tokens are worth more. Whoever counts down the red ones without looking finds a payment, but perhaps the one with the most tokens.', wrong: 'Thinks that red is worth more', shows: { red: 2, blue: 5, amount: 10 } },
    { title: 'Counting the valuable ones upwards', text: 'From 0 upwards the first payment that fits has the fewest valuable tokens, and so the most tokens of all. Either count down, or compare all payments.', wrong: 'Begins with the cheap ones', shows: { red: 1, blue: 3, amount: 3 } },
    { title: 'Confusing 0 tokens with no answer', text: 'The amount 0 is paid with 0 tokens. Code that uses 0 for “nothing found yet”, or asks `if (best)` at the end, turns this into -1.', wrong: 'Takes 0 for not found', shows: { red: 3, blue: 4, amount: 0 } },
  ],
  questions: [
    { q: 'How can I see at once that an amount cannot be paid?', a: 'Find the largest number that divides both values. If it does not divide the amount, there is no way. If it does, small amounts can still fail: with 5 and 6 you cannot pay 19, but everything from 20 on.' },
    { q: 'Does the search have to go down to 0 valuable tokens?', a: 'Not always. After as many tries as the small value the remainders begin to repeat, and then nothing new can come. With values of 2 and 1,000 two tries are enough. If you stop there, the number of tries never goes far beyond the square root of the amount.' },
    { q: 'Why is the same trick not enough for three kinds?', a: 'With three kinds more valuable tokens do not always mean fewer tokens. With 1, 5 and 8 points the amount 15 takes three tokens of 5, but with an 8 it takes at least four. Then the table for all amounts is the safe way.' },
    { q: 'What if I want the number of ways and not the fewest tokens?', a: 'Go through all numbers of valuable tokens and count how often the rest is divisible. Each such number is one way, because the rest leaves no choice.' },
    { q: 'And if only a few tokens of each colour are left?', a: 'Then begin with as many valuable ones as fit and as there are. If the rest works out but there are too few cheap ones for it, stop: with fewer valuable ones even more cheap ones would be needed.' },
  ],
  related: ['pay-with-the-fewest-coins', 'largest-amount-that-cannot-be-paid', 'ways-to-pay-an-amount'],
}
