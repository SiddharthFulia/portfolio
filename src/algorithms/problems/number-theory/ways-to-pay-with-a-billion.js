const P = 1000003
const MOST = 1000000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const waysOf = (n) => `${n} ${n === 1 ? 'way' : 'ways'}`
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const TWELVE = [827, 828, 829, 830, 831, 832, 833, 834, 835, 836, 837, 848]

// How many selections of different coins have each sum
const asideOf = (coins) => coins.reduce((row, c) => range(0, row.length + c).map((s) => (row[s] ?? 0) + (row[s - c] ?? 0)), [1])
// A map from prices to numbers as a table, the highest price first and eight to a line
const LINE = 8
const sheet = (map, name, tone = {}) => {
  const prices = Object.keys(map).map(Number).sort((a, b) => b - a), lines = range(0, Math.max(1, Math.ceil(prices.length / LINE)))
  const cells = (i, f) => range(0, Math.min(LINE, Math.max(1, prices.length))).map((k) => (prices[i * LINE + k] === undefined ? '' : f(prices[i * LINE + k])))
  return { rows: lines.flatMap((i) => [cells(i, (p) => p), cells(i, (p) => map[p])]), left: lines.flatMap(() => ['price', name]), tone: Object.fromEntries(Object.entries(tone).map(([t, test]) => [t, prices.flatMap((p, k) => (test(p) ? [[2 * Math.floor(k / LINE), k % LINE], [2 * Math.floor(k / LINE) + 1, k % LINE]] : []))])) }
}

// A second way to the same number, for the largest tests. The answer is one coefficient of a fraction with 1 above
// and the product of all 1 - x^coin below. Both are multiplied by the lower part with changed signs, then every
// second coefficient is enough. The products go through long numbers with 14 hexadecimal digits for each place.
const product = (a, b, from) => {
  const long = (row) => BigInt(`0x${[...row].reverse().map((x) => x.toString(16).padStart(14, '0')).join('')}`)
  const text = (long(a) * long(b)).toString(16).padStart(14 * (a.length + b.length), '0'), out = []
  for (let i = from; i < a.length + b.length - 1; i += 2) out.push(Number(BigInt(`0x${text.slice(text.length - 14 * (i + 1), text.length - 14 * i)}`) % BigInt(P)))
  return out
}
const byFraction = ({ coins, price }) => {
  let above = [1], below = coins.reduce((row, c) => range(0, row.length + c).map((s) => ((row[s] ?? 0) - (row[s - c] ?? 0)) % P), [1]).map((x) => (x + P) % P)
  for (let n = price; n > 0; n = Math.floor(n / 2)) {
    const mirror = below.map((x, i) => (i % 2 && x ? P - x : x))
    above = product(above, mirror, n % 2)
    below = product(below, mirror, 0)
  }
  return above[0] ?? 0
}

// The quick way in JavaScript, with a place for each slip
const quick = ({ aside = 'wide[j] += need[j]; wide[j + coin] += need[j];', first = 'price % 2', rest = '% P', until = '0', last = 'need[0]' } = {}) => `
const P = 1000003;
function waysToPay(coins, price) {
  let need = [1];
  while (price > ${until}) {
    for (const coin of coins) {
      const wide = new Array(need.length + coin).fill(0);
      for (let j = 0; j < need.length; j++) { ${aside} }
      need = wide;
    }
    const half = [];
    for (let j = ${first}; j < need.length; j += 2) half.push(need[j] ${rest});
    need = half;
    price = Math.floor(price / 2);
  }
  return ${last};
}
`

export default {
  rank: 26017,
  title: 'Ways to pay with a billion',
  known: ['Bostan-Mori algorithm', 'generating function'],
  also: ['coin change', 'coin change with a huge amount', 'number of ways to make change for 10^15', 'nth term of a rational generating function', 'partitions into given parts'],
  level: 'very hard',
  sections: ['dp-grids', 'dp-advanced'],
  parts: { 'number-theory': 'polynomials' },
  tags: ['maths', 'counting', 'remainders', 'divide and conquer'],
  topics: [],
  about: 'A palace is paid in coins, and its price has 15 digits. In how many ways can that be done, if a table up to the price is out of the question?',

  task: [
    'A palace costs `price` thalers, and it is paid in coins. The list `coins` says which kinds there are. Each number is the value of a kind, and no two are the same. The treasury has as many coins of every kind as anybody could need.',
    'In how many ways can the price be paid exactly? Two ways are different if they use some kind a different number of times. The order of the coins does not matter, and a kind may be left out. The price 0 is paid in one way, with nothing.',
    'This number can have more than a hundred digits. Return its remainder by 1,000,003.',
  ],
  call: {
    name: 'waysToPay',
    takes: {
      coins: { type: 'int[]', label: 'Kinds of coins', min: 1, max: 10000, least: 1, upTo: 12, most: 4 },
      price: { type: 'long', label: 'Price', min: 0, max: MOST, most: 30 },
    },
    gives: 'int',
    valid: ({ coins }) => (new Set(coins).size < coins.length ? 'No kind of coin may stand in the list twice.' : total(coins) > 10000 ? 'All kinds together may be worth at most 10,000.' : undefined),
  },
  examples: [
    { in: { coins: [2, 3, 7], price: 24 }, out: 11, why: 'Without a 7 there are 5 ways, from twelve 2s to eight 3s. With one 7 there are 3 more, with two 7s 2 more, and with three 7s the last one: 7 + 7 + 7 + 3.' },
    { in: { coins: [5, 1], price: 13 }, out: 3, why: 'No 5, one 5 or two of them, and the rest in 1s.' },
    { in: { coins: [6, 4, 10], price: 27 }, out: 0, why: 'All kinds are even, so no odd price can be paid.' },
  ],
  limits: [
    { is: 'A price from 0 to 1,000,000,000,000,000', so: 'Going through all prices up to there would take months, even at a billion of them in a second.' },
    { is: '1 to 12 kinds of coins', so: 'From them one can choose 4,096 different selections with at most one coin of each kind.' },
    { is: 'All kinds together are worth at most 10,000', so: 'A list with a place for each sum up to there is small.', met: ({ coins }) => total(coins) === 10000 },
    { is: 'The answer is a remainder by 1,000,003', so: 'If a remainder is doubled 12 times before the next one is taken, it stays below 5 billion. That is exact in JavaScript, but too much for 32 bits.', met: ({ coins, price }) => coins.length === 12 && price > 1e14 },
  ],
  hints: [
    'Take any way to pay. From each kind that is used an odd number of times, put one coin aside. What can you do with the rest?',
    'The rest can be dealt into two equal heaps. So the ways for 24 come from the ways for 12, or for a bit less than 12, depending on what was put aside. How many coins of a kind can lie aside, and how many different sums can that be?',
    'Halve 50 times and only 0 is left. In each round the prices you still need lie close together, in a strip no wider than all kinds of coins together. So one number for each of them is enough: how often it is needed.',
  ],
  asks: {
    views: { ways: { type: 'grid', label: 'some of the ways, coins of each kind' } },
    *steps() {
      const draw = (say, rows, tone = {}, vars = {}) => ({ say, vars, ways: { rows: [...rows, ...Array(5 - rows.length).fill(['', '', ''])], top: ['2', '3', '7'], tone } })
      yield draw('The price is 24, and there are coins of 2, 3 and 7. Twelve 2s are one way to pay.', [[12, 0, 0]], { now: [[0, 0]] })
      yield draw('Three 2s can be changed into two 3s, again and again. Without a 7 that makes 5 ways.', [[12, 0, 0], [9, 2, 0], [6, 4, 0], [3, 6, 0], [0, 8, 0]], { good: range(0, 5).flatMap((r) => [[r, 0], [r, 1]]) })
      yield draw('With one 7 there are 17 left for the 2s and 3s. That goes in 3 ways.', [[7, 1, 1], [4, 3, 1], [1, 5, 1]], { now: [[0, 2], [1, 2], [2, 2]] })
      yield draw('With two 7s there are 10 left, which makes 2 ways, and with three 7s only 3, one way.', [[5, 0, 2], [2, 2, 2], [0, 1, 3]], { now: [[0, 2], [1, 2], [2, 2]] })
      yield draw('5 + 3 + 2 + 1 = 11. Return 11. For a real palace such a list would never end.', [[5, 0, 2], [2, 2, 2], [0, 1, 3]], {}, { answer: 11 })
    },
  },
  hidden: [
    { name: 'Nothing to pay', in: { coins: [5, 3], price: 0 }, breaks: 'Saying 0. Paying nothing is one way, and all other ways grow out of it.' },
    { name: 'The price is a coin', in: { coins: [9, 4, 13], price: 13 }, breaks: 'Stopping when the price is 1. Then the last coins that were put aside are never counted.', catches: ['Stops when the price is 1'] },
    { name: 'Two kinds odd at once', in: { coins: [1, 3], price: 4 }, breaks: 'Putting only one coin aside. For 1 + 3 it has to be one of each kind.', catches: ['Puts only one coin aside'] },
    { name: 'Odd all the way down', in: { coins: [1, 4, 6], price: 31 }, breaks: 'Keeping the even places also when the price is odd. 31, 15, 7, 3 and 1 all need the odd ones.', catches: ['Always keeps the even places', 'Stops when the price is 1'] },
    { name: 'More than one of a kind', in: { coins: [3, 5, 8], price: 48 }, breaks: 'Using each kind once at most. All three coins together are only worth 16.', catches: ['Uses each kind at most once', 'Counts every order of the coins'] },
    { name: 'As many ways as the prime', in: { coins: [1, 2], price: 2000004 }, breaks: 'Forgetting the remainder. There are exactly 1,000,003 ways, so 0 is left.' },
    { name: 'A longer price', in: { coins: [1, 5, 10, 25, 50, 100], price: 200000 }, breaks: 'Taking the remainder only at the end. In each round the numbers can get 64 times as large, and after nine rounds they are above 2^53.', catches: ['Takes the remainder only at the end'] },
    { name: 'The dearest palace, one large coin', size: MOST, make: (r, n) => ({ coins: [10000], price: n - (n % 10000) }), want: () => 1, breaks: 'Going from price to price, though there is only one way.', catches: ['price-by-price'] },
    { name: 'The dearest palace in 1, 2 and 3', size: MOST, make: (r, n) => ({ coins: [3, 1, 2], price: n }), want: ({ price }) => Number(((BigInt(price) + 3n) ** 2n + 6n) / 12n % BigInt(P)), breaks: 'Going from price to price. The number of ways has 29 digits before the remainder is taken.', catches: ['price-by-price', 'Takes the remainder only at the end'] },
    { name: 'A large price that is never met', size: MOST - 1, make: (r, n) => ({ coins: [2, 4, 6, 10, 200], price: n - 1 + (n % 2) }), want: () => 0, breaks: 'Keeping the even places for an odd price. It cannot be paid with even coins.', catches: ['price-by-price', 'Always keeps the even places'] },
    { name: 'Some kinds by chance, a large price', size: MOST, make: (r, n) => { const coins = new Set(); while (coins.size < 5) coins.add(r.int(1, 60)); return { coins: [...coins], price: r.int(Math.floor(n / 2), n) } }, want: byFraction, breaks: 'Whatever goes wrong only after many rounds.', catches: ['price-by-price', 'Takes the remainder only at the end'] },
    { name: 'The dearest palace, twelve kinds', size: MOST, make: (r, n) => ({ coins: TWELVE, price: n }), want: byFraction, breaks: 'Asking for each price alone. In every round there are up to 10,000 prices, and each one asks for thousands of others.', catches: ['price-by-price', 'ask-for-the-halves'] },
  ],
  random: (r, n = r.int(0, 30)) => {
    const coins = new Set(), kinds = r.int(1, 4)
    while (coins.size < kinds) coins.add(r.int(1, 12))
    return { coins: [...coins], price: Math.min(n, 5000) }
  },

  approaches: [
    {
      id: 'price-by-price',
      name: 'Go from price to price',
      time: 'O(k · n)', space: 'O(D)',
      growth: false,
      cost: 'With k kinds and the price n that is k additions for each price up to n. For n = 1,000,000 it is done at once, for a price with 15 digits it takes months. D is what all kinds together are worth.',
      idea: [
        'Take the kinds one after the other. With the first i kinds, a price m is either paid without kind i, or with at least one coin of it. Take this coin away, and the rest is a way for `m - coin` with the same kinds.',
        'So for each price add two numbers that are known already, once for every kind. Of each kind only the last `coin` prices have to be remembered, in a ring that is written over again and again.',
      ],
      right: 'Each way to pay has a fixed number of coins of kind i: none, or at least one. Both cases are counted, and no way is in both. At the price 0 there is the one way with nothing, and all others grow out of it.',
      use: 'For prices up to some ten million, or if the ways for all smaller prices are wanted as well.',
      views: { ways: { type: 'grid', look: 'map', label: 'ways for 0, 1, 2 …, ten prices in a row' } },
      *steps({ coins, price }) {
        const ways = range(0, price + 1).map((m) => (m ? 0 : 1)), last = coins.at(-1), lines = Math.floor(price / 10) + 1
        for (const c of coins) for (let m = c; m <= price; m++) ways[m] += ways[m - c]
        const grid = (upTo, tone = {}) => ({ rows: range(0, lines).map((r) => range(0, 10).map((c) => (10 * r + c <= upTo ? ways[10 * r + c] : ''))), top: range(0, 10), tone: Object.fromEntries(Object.entries(tone).map(([t, ms]) => [t, ms.map((m) => [Math.floor(m / 10), m % 10])])) })
        yield { at: ['rings', 'first'], say: 'The price 0 is paid in one way, with nothing.', vars: { m: 0, ways: 1 }, ways: grid(0, { now: [0] }) }
        for (let m = 1; m < price;) {
          const to = Math.min(price - 1, m + 9 - (m % 10)), some = range(m, to + 1)
          yield { at: 'add', say: `${some.length > 1 ? `The prices ${m} to ${to}` : `The price ${m}`}: for each kind add the ways that were there one such coin earlier.`, vars: { m: to, ways: ways[to] }, ways: grid(to, { now: some }) }
          m = to + 1
        }
        if (price > 0) {
          const with7 = price >= last ? ways[price - last] : 0
          yield { at: 'add', say: `${price} without a ${last}: ${waysOf(ways[price] - with7)}. With at least one: ${price >= last ? `take it away, and ${price - last} can be paid in ${waysOf(with7)}` : 'it is too large for that, so none'}.`, vars: { m: price, ways: ways[price] }, ways: grid(price, { now: [price], ...(price >= last && { pair: [price - last] }) }) }
        }
        yield { at: 'end', say: `So there ${ways[price] === 1 ? 'is' : 'are'} ${waysOf(ways[price])} to pay ${price}. Return ${ways[price]}.`, vars: { ways: ways[price] }, ways: grid(price, { good: [price] }) }
        return ways[price]
      },
      code: {
        python: `
P = 1000003

def ways_to_pay(coins, price):
    rings = [[0] * coin for coin in coins]           #@ rings
    ways = 0
    for m in range(price + 1):
        ways = 1 if m == 0 else 0                    #@ first
        for coin, ring in zip(coins, rings):
            ways = (ways + ring[m % coin]) % P       #@ add
            ring[m % coin] = ways                    #@ add
    return ways                                      #@ end
`,
        js: `
const P = 1000003;

function waysToPay(coins, price) {
  const rings = coins.map((coin) => new Array(coin).fill(0));   //@ rings
  let ways = 0;
  for (let m = 0; m <= price; m++) {
    ways = m === 0 ? 1 : 0;                          //@ first
    for (let i = 0; i < coins.length; i++) {
      const place = m % coins[i];
      ways = (ways + rings[i][place]) % P;           //@ add
      rings[i][place] = ways;                        //@ add
    }
  }
  return ways;                                       //@ end
}
`,
        java: `
class Solution {
  static final int P = 1000003;

  static int waysToPay(int[] coins, long price) {
    int[][] rings = new int[coins.length][];         //@ rings
    for (int i = 0; i < coins.length; i++) rings[i] = new int[coins[i]];   //@ rings
    int ways = 0;
    for (long m = 0; m <= price; m++) {
      ways = m == 0 ? 1 : 0;                         //@ first
      for (int i = 0; i < coins.length; i++) {
        int place = (int) (m % coins[i]);
        ways = (ways + rings[i][place]) % P;         //@ add
        rings[i][place] = ways;                      //@ add
      }
    }
    return ways;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 1000003;

int waysToPay(const vector<int>& coins, long long price) {
  vector<vector<int>> rings;                         //@ rings
  for (int coin : coins) rings.push_back(vector<int>(coin, 0));   //@ rings
  int ways = 0;
  for (long long m = 0; m <= price; m++) {
    ways = m == 0 ? 1 : 0;                           //@ first
    for (size_t i = 0; i < coins.size(); i++) {
      int place = m % coins[i];
      ways = (ways + rings[i][place]) % P;           //@ add
      rings[i][place] = ways;                        //@ add
    }
  }
  return ways;                                       //@ end
}
`,
      },
    },
    {
      id: 'ask-for-the-halves',
      name: 'Put coins aside and ask for the halves',
      time: 'O(D² log n)', space: 'O(D log n)',
      growth: false,
      cost: 'There are about 50 rounds of halving, and in each up to D prices, where D is what all kinds together are worth. Each price asks for up to D / 2 others. For D = 300 that is a few million steps, for 10,000 over two billion.',
      idea: [
        'Take one way to pay and put one coin aside of **each kind that is used an odd number of times**. Of every kind an even number is left, so the rest can be dealt into two equal heaps.',
        'What lies aside is a selection with at most one coin of each kind. If it is worth s, each of the two heaps is a way to pay `(m - s) / 2`.',
        'So first count how many selections are worth each s. Then the ways for m are the sum over all s that leave an even rest. Remember each price, because many others ask for it again.',
      ],
      right: 'A way to pay m gives exactly one selection and one heap, and from both you get the way back: twice the heap and the coins that were aside. So ways on the one side and pairs of selection and heap on the other are equally many. The prices at least halve each time, so after about 50 questions in a row 0 is reached.',
      use: 'When the kinds are small together, or when several large prices are asked for the same kinds.',
      views: { aside: { type: 'grid', label: 'selections that can lie aside' }, known: { type: 'grid', label: 'prices that are known' } },
      *steps({ coins, price }) {
        const aside = asideOf(coins), few = aside.flatMap((times, s) => (times && s <= Math.max(price, 1) ? [[s, times]] : []))
        const pile = (m = null, used = []) => { const map = Object.fromEntries(few), drawn = sheet(map, 'times', m === null ? {} : { pair: (s) => used.includes(s) }); return { ...drawn, left: drawn.left.map((name) => (name === 'price' ? 'worth' : name)) } }
        const known = { 0: 1 }, order = []
        const ways = (m) => {
          if (known[m] === undefined) {
            const parts = few.filter(([s]) => s <= m && (m - s) % 2 === 0).map(([s, times]) => [s, times, ways((m - s) / 2)])
            known[m] = total(parts.map(([, times, w]) => times * w))
            order.push([m, parts, { ...known }])
          }
          return known[m]
        }
        ways(price)
        yield { at: 'aside', say: `How many selections are worth each sum? Of ${coins.length === 1 ? 'the kind' : 'each kind'} there is one coin in it or none.`, vars: { price }, aside: pile(), known: sheet({ 0: 1 }, 'ways') }
        for (const [m, parts, sofar] of order) {
          const halves = parts.map(([s]) => (m - s) / 2), sum = parts.map(([, times, w]) => (times > 1 ? `${times} · ${w}` : w)).join(' + ')
          const say = !parts.length ? `${m}: nothing that can lie aside leaves an even rest. So there is no way.`
            : parts.length > 6 ? `${m}: put aside ${parts[0][0]}, ${parts[1][0]} … ${parts.at(-1)[0]}, halve the rest, and add the ways for ${halves[0]} down to ${halves.at(-1)}. That makes ${sofar[m]}.`
              : `${m}: put aside ${listed(parts.map(([s]) => s))}. The halves are ${listed(halves)}. ${parts.length > 1 || parts[0][1] > 1 ? `${sum} = ${sofar[m]}` : `That makes ${sofar[m]}`}.`
          yield { at: parts.length ? ['half', 'note'] : 'note', say, vars: { m, sum: sofar[m] }, aside: pile(m, parts.map(([s]) => s)), known: sheet(sofar, 'ways', { now: (p) => p === m, good: (p) => p !== m && halves.includes(p) }) }
        }
        yield { at: 'end', say: `Return the ways for ${price}: ${known[price]}.`, vars: { price }, aside: pile(), known: sheet(known, 'ways', { good: (p) => p === price }) }
        return known[price]
      },
      code: {
        python: `
P = 1000003

def ways_to_pay(coins, price):
    aside = [1]                                      #@ aside
    for coin in coins:                               #@ aside
        aside = [a + b for a, b in zip(aside + [0] * coin, [0] * coin + aside)]   #@ aside
    known = {0: 1}

    def ways(m):
        if m in known:
            return known[m]
        sum = 0
        for s in range(m % 2, min(m, len(aside) - 1) + 1, 2):
            if aside[s] > 0:
                sum += aside[s] * ways((m - s) // 2)   #@ half
        known[m] = sum % P                           #@ note
        return known[m]                              #@ note

    return ways(price)                               #@ end
`,
        js: `
const P = 1000003;

function waysToPay(coins, price) {
  let aside = [1];                                   //@ aside
  for (const coin of coins) {
    const wide = new Array(aside.length + coin).fill(0);
    for (let s = 0; s < aside.length; s++) {
      wide[s] += aside[s];                           //@ aside
      wide[s + coin] += aside[s];                    //@ aside
    }
    aside = wide;                                    //@ aside
  }
  const known = new Map([[0, 1]]);

  function ways(m) {
    if (known.has(m)) return known.get(m);
    let sum = 0;
    for (let s = m % 2; s <= m && s < aside.length; s += 2) {
      if (aside[s] > 0) sum += aside[s] * ways((m - s) / 2);   //@ half
    }
    known.set(m, sum % P);                           //@ note
    return sum % P;                                  //@ note
  }

  return ways(price);                                //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final int P = 1000003;
  static long[] aside;
  static Map<Long, Long> known;

  static long ways(long m) {
    Long before = known.get(m);
    if (before != null) return before;
    long sum = 0;
    for (int s = (int) (m % 2); s <= m && s < aside.length; s += 2) {
      if (aside[s] > 0) sum += aside[s] * ways((m - s) / 2);   //@ half
    }
    known.put(m, sum % P);                           //@ note
    return sum % P;                                  //@ note
  }

  static int waysToPay(int[] coins, long price) {
    aside = new long[] {1};                          //@ aside
    for (int coin : coins) {
      long[] wide = new long[aside.length + coin];
      for (int s = 0; s < aside.length; s++) {
        wide[s] += aside[s];                         //@ aside
        wide[s + coin] += aside[s];                  //@ aside
      }
      aside = wide;                                  //@ aside
    }
    known = new HashMap<>();
    known.put(0L, 1L);
    return (int) ways(price);                        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

const int P = 1000003;

long long ways(long long m, const vector<long long>& aside,
               unordered_map<long long, long long>& known) {
  auto before = known.find(m);
  if (before != known.end()) return before->second;
  long long sum = 0;
  for (long long s = m % 2; s <= m && s < (long long)aside.size(); s += 2) {
    if (aside[s] > 0) sum += aside[s] * ways((m - s) / 2, aside, known);   //@ half
  }
  known[m] = sum % P;                                //@ note
  return sum % P;                                    //@ note
}

int waysToPay(const vector<int>& coins, long long price) {
  vector<long long> aside = {1};                     //@ aside
  for (int coin : coins) {
    vector<long long> wide(aside.size() + coin, 0);
    for (size_t s = 0; s < aside.size(); s++) {
      wide[s] += aside[s];                           //@ aside
      wide[s + coin] += aside[s];                    //@ aside
    }
    aside = wide;                                    //@ aside
  }
  unordered_map<long long, long long> known = {{0, 1}};
  return ways(price, aside, known);                  //@ end
}
`,
      },
    },
    {
      id: 'halve-one-row',
      name: 'Keep how often each price is needed',
      time: 'O(k · D · log n)', space: 'O(D)',
      growth: false,
      cost: 'For a price with 15 digits there are 50 rounds. In each of them the row of at most D = 10,000 places is added to itself once for every kind, at most k = 12 times. That is some ten million additions, and no products at all.',
      idea: [
        'As before, put one coin aside of each kind that is used an odd number of times, and halve the rest. But do not ask for the prices one by one. Write down for **all prices of a round together** how often their ways are needed.',
        'Begin with the price itself, needed once. For each kind, every price stays as it is, for “no coin aside”, and is also needed `coin` lower, for “one aside”. That is the row added to itself, moved by `coin` places.',
        'After all kinds only even prices can be halved, so every second place of the row goes away. The others move together. The price is half as large now, and the row is not wider than before.',
        'At the end only the price 0 is left, which can be paid in one way. So the answer is how often it is needed.',
      ],
      right: [
        'Before each round the answer is the sum over the row: how often a price is needed, times the ways to pay it. Putting coins aside kind by kind and halving replaces each of these prices by prices with equally many ways in all. So the sum stays the same.',
        'Place j stands for `price - j`. That is even exactly if j is as odd or even as the price, and after the halving it is place j / 2, rounded down. Prices below 0 can be in the row too. They never come back to 0 and cannot be paid, so they do no harm.',
        'A row with D places is at most 2 · D wide after all kinds, and D after the halving. So it never grows beyond that.',
      ],
      use: 'For a single very large price. The same halving finds any far member of a row in which each number follows from the last ones by a fixed rule.',
      views: { need: { type: 'grid', label: 'prices still to pay, and how often' } },
      *steps({ coins, price }) {
        let left = price, need = { [price]: 1 }, round = 0
        yield { at: 'begin', say: `Only the ways for ${price} are needed, and once.`, vars: { price }, need: sheet(need, 'times', { now: () => true }) }
        const put = (map, coin) => { const out = { ...map }; for (const [p, times] of Object.entries(map)) if (p - coin >= 0) out[p - coin] = (out[p - coin] ?? 0) + times; return out }
        while (left > 0) {
          const before = Object.keys(need).length
          for (const [i, coin] of coins.entries()) {
            const old = need
            need = put(need, coin)
            const added = (p) => need[p] !== old[p]
            if (round === 0) yield { at: 'aside', say: Object.keys(need).some(added) ? `The ${coin}: none aside leaves each price as it is, one aside makes it ${coin} lower. ${i ? 'So add the row to itself, moved.' : 'Both are needed.'}` : `The ${coin} is too large to lie aside for any of these prices.`, vars: { price: left }, need: sheet(need, 'times', { now: added }) }
          }
          if (round > 0) yield { at: 'aside', say: `Again put one coin of each kind aside or none, for ${before === 1 ? 'this price' : 'all these prices'}.`, vars: { price: left }, need: sheet(need, 'times', { good: (p) => p % 2 === 0, gone: (p) => p % 2 === 1 }) }
          const odd = Object.keys(need).filter((p) => p % 2).length
          need = Object.fromEntries(Object.entries(need).filter(([p]) => p % 2 === 0).map(([p, times]) => [p / 2, times]))
          const was = left
          left = Math.floor(left / 2)
          round++
          yield { at: 'halve', say: Object.keys(need).length ? `The rest has to be two equal heaps. ${odd ? 'So the odd prices go, and the' : 'The'} even ones are halved. ${was === 1 ? 'Only 0 is left.' : `Now they go up to ${Math.max(...Object.keys(need).map(Number))}.`}` : 'All these prices are odd, and none can be halved. So no way is left.', vars: { price: left }, need: sheet(need, 'times', { now: () => true }) }
        }
        const answer = need[0] ?? 0
        yield { at: 'end', say: answer ? `0 is paid in one way, with nothing, and it is needed ${answer === 1 ? 'once' : `${answer} times`}. Return ${answer}.` : 'The price 0 is never needed. Return 0.', vars: { price: 0 }, need: sheet(need, 'times', { good: () => true }) }
        return answer
      },
      code: {
        python: `
P = 1000003

def ways_to_pay(coins, price):
    need = [1]                                       # place j: how often price - j is needed   #@ begin
    while price > 0:
        for coin in coins:
            none, one = need + [0] * coin, [0] * coin + need
            need = [a + b for a, b in zip(none, one)]   #@ aside
        need = [times % P for times in need[price % 2::2]]   #@ halve
        price //= 2                                  #@ halve
    return need[0]                                   #@ end
`,
        js: `
const P = 1000003;

function waysToPay(coins, price) {
  let need = [1];                                    // place j: how often price - j is needed   //@ begin
  while (price > 0) {
    for (const coin of coins) {
      const wide = new Array(need.length + coin).fill(0);
      for (let j = 0; j < need.length; j++) {
        wide[j] += need[j];                          //@ aside
        wide[j + coin] += need[j];                   //@ aside
      }
      need = wide;
    }
    const half = [];
    for (let j = price % 2; j < need.length; j += 2) {
      half.push(need[j] % P);                        //@ halve
    }
    need = half;                                     //@ halve
    price = Math.floor(price / 2);                   //@ halve
  }
  return need[0];                                    //@ end
}
`,
        java: `
class Solution {
  static final int P = 1000003;

  static int waysToPay(int[] coins, long price) {
    long[] need = {1};                               // place j: how often price - j is needed   //@ begin
    while (price > 0) {
      for (int coin : coins) {
        long[] wide = new long[need.length + coin];
        for (int j = 0; j < need.length; j++) {
          wide[j] += need[j];                        //@ aside
          wide[j + coin] += need[j];                 //@ aside
        }
        need = wide;
      }
      int odd = (int) (price % 2);
      long[] half = new long[(need.length - odd + 1) / 2];
      for (int j = 0; j < half.length; j++) {
        half[j] = need[2 * j + odd] % P;             //@ halve
      }
      need = half;                                   //@ halve
      price /= 2;                                    //@ halve
    }
    return (int) need[0];                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 1000003;

int waysToPay(const vector<int>& coins, long long price) {
  vector<long long> need = {1};                      // place j: how often price - j is needed   //@ begin
  while (price > 0) {
    for (int coin : coins) {
      vector<long long> wide(need.size() + coin, 0);
      for (size_t j = 0; j < need.size(); j++) {
        wide[j] += need[j];                          //@ aside
        wide[j + coin] += need[j];                   //@ aside
      }
      need = wide;
    }
    vector<long long> half;
    for (size_t j = price % 2; j < need.size(); j += 2) {
      half.push_back(need[j] % P);                   //@ halve
    }
    need = half;                                     //@ halve
    price /= 2;                                      //@ halve
  }
  return need[0];                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts every order of the coins',
      js: `
function waysToPay(coins, price) {
  const last = new Array(10000).fill(0);
  let ways = 1;
  last[0] = 1;
  for (let m = 1; m <= price; m++) {
    ways = 0;
    for (const coin of coins) if (coin <= m) ways += last[(m - coin) % 10000];
    ways %= 1000003;
    last[m % 10000] = ways;
  }
  return ways;
}
`,
    },
    {
      name: 'Uses each kind at most once',
      js: `
function waysToPay(coins, price) {
  let aside = [1];
  for (const coin of coins) {
    const wide = new Array(aside.length + coin).fill(0);
    for (let s = 0; s < aside.length; s++) { wide[s] += aside[s]; wide[s + coin] += aside[s]; }
    aside = wide;
  }
  return aside[price] ?? 0;
}
`,
    },
    {
      name: 'Puts only one coin aside',
      js: `
const P = 1000003;
function waysToPay(coins, price) {
  const most = Math.max(...coins);
  let need = [1];
  while (price > 0) {
    const wide = new Array(need.length + most).fill(0);
    for (let j = 0; j < need.length; j++) {
      wide[j] += need[j];
      for (const coin of coins) wide[j + coin] += need[j];
    }
    need = [];
    for (let j = price % 2; j < wide.length; j += 2) need.push(wide[j] % P);
    price = Math.floor(price / 2);
  }
  return need[0];
}
`,
    },
    { name: 'Always keeps the even places', js: quick({ first: '0' }) },
    { name: 'Stops when the price is 1', js: quick({ until: '1' }) },
    { name: 'Takes the remainder only at the end', js: quick({ rest: '', last: 'need[0] % P' }) },
  ],
  mistakes: [
    { title: 'The order of the coins', text: 'If every price asks each kind to be the last coin, 2 + 3 and 3 + 2 are both counted. Take the kinds one after the other instead, and no order comes up.', wrong: 'Counts every order of the coins', shows: { coins: [2, 3], price: 8 } },
    { title: 'Only one coin aside', text: 'Every kind can be used an odd number of times, all of them at once as well. So there is not one coin aside at most, but one of each kind.', wrong: 'Puts only one coin aside', shows: { coins: [2, 6, 5], price: 21 } },
    { title: 'Even places for an odd price', text: 'Place j stands for the price minus j. If the price is odd, this is even at the odd places, so those have to stay.', wrong: 'Always keeps the even places', shows: { coins: [1, 2], price: 11 } },
    { title: 'Stopping at the price 1', text: 'There may still be a coin of 1 to be put aside. Only when the price is 0 can nothing more be needed.', wrong: 'Stops when the price is 1', shows: { coins: [1, 3], price: 6 } },
    { title: 'No remainder on the way', text: 'With 12 kinds the numbers can get 4,096 times as large in one round, and there are 50 rounds. So take the remainder after each halving.' },
    { title: 'A table up to the price', text: 'It is the first thing one thinks of, and it is right. But it needs a place for each price, and a million billion of them fit into no computer.' },
  ],
  questions: [
    { q: 'What does this have to do with polynomials?', a: 'The ways for all prices are the coefficients of a fraction: 1 above, and below the product of 1 − x^coin for all kinds. Multiplying above and below by 1 + x^coin turns 1 − x^coin into 1 − x^(2 · coin). Below, only even powers are left, and it looks as before if x² is called x. The row is what stands above.' },
    { q: 'Does it also work for other rules, like the Fibonacci numbers?', a: 'Yes. Each of them is such a fraction. Multiply above and below by the lower part with changed signs at the odd powers, and below only even powers are left. There it changes from round to round, though, so real products are needed.' },
    { q: 'Could I use powers of a matrix?', a: 'Each price follows from the last D ones by a fixed rule, so yes. But the matrix has D rows and columns, and one product of two such matrices takes D³ steps. For D = 10,000 that is a trillion, and there would be 50 of them.' },
    { q: 'Why does nobody ask that 1,000,003 is a prime?', a: 'Because nothing is ever divided. There are only additions, and with them any number is fine for the remainder.' },
    { q: 'What if there are only a few coins of some kind?', a: 'If all kinds are limited, prices above their sum cannot be paid, and a table is enough. If only some are, first list what these few can be worth together, and ask for the remaining prices with the other kinds.' },
  ],
  related: ['ways-to-pay-an-amount', 'multiply-polynomials-fast', 'largest-amount-that-cannot-be-paid', 'a-very-long-staircase'],
}
