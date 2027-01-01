const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const often = (k) => ['never', 'once', 'twice'][k] ?? `${k} times`
const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh']
// Pumpkins are called by their weight, 1 to n. Which places of an order ring the bell?
const ringing = (order) => range(0, order.length).filter((i) => order.slice(0, i).every((x) => x < order[i]))
const ordersOf = (n) => (n ? ordersOf(n - 1).flatMap((o) => range(0, n).map((i) => [...o.slice(0, i), n, ...o.slice(i)])) : [[]])
const sorted = (n) => ordersOf(n).sort((a, b) => a.join('').localeCompare(b.join('')))
// waysOf(n, k)[m][b]: orders of m pumpkins with b bells
const waysOf = (n, k) => {
  const rows = [range(0, k + 1).map((b) => (b ? 0 : 1))]
  for (let m = 1; m <= n; m++) rows.push(range(0, k + 1).map((b) => (b ? rows[m - 1][b - 1] + (m - 1) * rows[m - 1][b] : 0)))
  return rows
}
// An order of m pumpkins with b bells in which the heaviest stands at a place
const orderWith = (m, b, place) => {
  const behind = m - 1 - place, front = range(behind + 1, m), low = place - (b - 1) + 1
  const first = b > 1 ? [front[low - 1], ...front.slice(0, low - 1), ...front.slice(low)] : []
  return [...first, m, ...range(1, behind + 1).reverse()]
}
const bells = (order, extra = {}) => ({ cells: order, tone: { good: ringing(order) }, ...extra })

export default {
  rank: 21017,
  title: 'Orders with k new records',
  known: ['Stirling numbers of the first kind', 'left-to-right maximum'],
  also: ['permutations with k records', 'left to right maxima', 'rearrange sticks with k visible', 'unsigned stirling numbers'],
  level: 'medium',
  sections: ['number-theory'],
  parts: { 'dp-advanced': 'counting-permutations', 'number-theory': 'combinatorics' },
  tags: ['dynamic programming', 'combinations', 'counting', 'remainders'],
  topics: [],
  about: 'A bell rings for each pumpkin that is heavier than all before it. In how many orders does it ring exactly k times?',

  task: [
    'At a harvest fair `pumpkins` pumpkins are put on the scales one after the other, and no two weigh the same. Whenever one is heavier than all that were weighed before it, somebody rings a bell. For the first pumpkin the bell always rings.',
    'In how many orders can the pumpkins be weighed so that the bell rings exactly `bells` times? The number soon gets very long, so return its remainder after dividing by 1,000,000,007. If no order fits, return 0.',
  ],
  call: {
    name: 'ordersWithBells',
    takes: {
      pumpkins: { type: 'int', label: 'Pumpkins', min: 1, max: 3000, most: 6 },
      bells: { type: 'int', label: 'Times the bell rings', min: 1, max: 3000, most: 7 },
    },
    gives: 'int',
  },
  examples: [
    { in: { pumpkins: 4, bells: 2 }, out: 11, why: 'Call the pumpkins 1 to 4 by their weight. 6 of these orders begin with 3, 3 with 2 and 2 with 1. None begins with 4, because after the heaviest one the bell stays silent.' },
    { in: { pumpkins: 6, bells: 5 }, out: 15, why: 'Exactly one pumpkin stays silent, so it must come right after a heavier one. There are 15 such orders among all 720.' },
    { in: { pumpkins: 3, bells: 5 }, out: 0, why: 'Three pumpkins ring the bell three times at most.' },
  ],
  limits: [
    { is: '1 to 3,000 pumpkins', so: 'Already 15 pumpkins have more than a million times a million orders. Nobody can try them all.' },
    { is: '1 to 3,000 bells', so: 'A table with a cell for each number of pumpkins and of bells has 9 million cells, and half of them stay empty.' },
  ],
  hints: [
    'You need not know all weights. Of some pumpkins it only counts which one is the heaviest. Where in the order is it easiest to say whether the bell rings?',
    'Look at the pumpkin that is weighed last. When does it ring the bell, and how many of the others could stand there in silence?',
    'Take the last pumpkin away. The ones before it are one pumpkin fewer, and they have to ring either as often as before or once less. That is a table with one row for each number of pumpkins.',
  ],
  asks: {
    views: { order: { type: 'row', label: 'weights, the first one on the left', bars: true, index: false } },
    *steps({ pumpkins: n, bells: k }) {
      const show = (say, cells, tone = {}) => ({ say, order: { cells, tone } })
      yield show(`${n} pumpkins are weighed from left to right. We call them by their weight, 1 to ${n}.`, [2, 1, 4, 3])
      yield show('The first one is heavier than all before it, because there are none. The bell rings.', [2, 1, 4, 3], { good: [0] })
      yield show('The 1 is lighter than the 2. Silence.', [2, 1, 4, 3], { good: [0], bad: [1] })
      yield show('The 4 beats both before it, so the bell rings again.', [2, 1, 4, 3], { good: [0, 2] })
      yield show(`The 3 beats the 2 and the 1, but not the 4. Silence. So this order rings ${often(k)} and counts.`, [2, 1, 4, 3], { good: [0, 2], bad: [3] })
      yield show('This order rings three times: for the 1, the 3 and the 4. It does not count.', [1, 3, 2, 4], { bad: [0, 1, 3] })
      yield show(`Of all ${ordersOf(n).length} orders ${waysOf(n, k)[n][k]} ring exactly ${often(k)}. Return ${waysOf(n, k)[n][k]}.`, [3, 1, 2, 4], { good: [0, 3] })
    },
  },
  hidden: [
    { name: 'One pumpkin, one bell', in: { pumpkins: 1, bells: 1 }, breaks: 'A table whose first row is never filled. With one pumpkin there is exactly one order, and it rings once.' },
    { name: 'One bell too many', in: { pumpkins: 4, bells: 5 }, breaks: 'A list as long as the number of pumpkins, in which the bells are looked up. Place 5 is not there.', catches: ['Makes the list as long as the row of pumpkins'] },
    { name: 'Only the first one rings', in: { pumpkins: 5, bells: 1 }, breaks: 'Allowing all 5 pumpkins at a silent place. The heaviest is never silent, so each place has one choice less.', catches: ['Lets every pumpkin be the silent one'] },
    { name: 'A bell for every pumpkin', in: { pumpkins: 6, bells: 6 }, breaks: 'Adding up orders with fewer bells as well. Only the order from light to heavy rings six times.', catches: ['Counts the orders with fewer bells too'] },
    { name: 'Five pumpkins, two bells', in: { pumpkins: 5, bells: 2 }, breaks: 'Counting only after which places the bell rings. Here that gives 4, but each pattern stands for many orders.', catches: ['Counts patterns of the bell, not orders', 'Multiplies by the bells, as for groups'] },
    { name: 'Six pumpkins, three bells', in: { pumpkins: 6, bells: 3 }, breaks: 'One list that is filled from the left. Then a cell is made from its neighbour of the same row, not of the row before.', catches: ['Fills its only list from the left'] },
    { name: 'Two pumpkins, 3,000 bells', in: { pumpkins: 2, bells: 3000 }, breaks: 'Code that reads a cell which was never made. The answer is 0, however large the second number is.', catches: ['Makes the list as long as the row of pumpkins'] },
    { name: '22 pumpkins', size: 22, make: (r, n) => ({ pumpkins: n, bells: 2 }), breaks: 'Taking the remainder only at the end. The count has 21 digits here, and a plain number drops the last ones.', catches: ['Takes the remainder only at the end', 'every-order'] },
    { name: '300 pumpkins', size: 300, make: (r, n) => ({ pumpkins: n, bells: n >> 1 }), breaks: 'Trying orders one by one, and every sum that gets too long before its remainder is taken.', catches: ['Takes the remainder only at the end', 'every-order'] },
    { name: 'Largest size, one bell', size: 3000, make: (r, n) => ({ pumpkins: n, bells: 1 }), breaks: 'A remainder that is taken too late. 2,999 numbers are multiplied with each other.', catches: ['Takes the remainder only at the end', 'every-order'] },
    { name: 'Largest size, half as many bells', size: 3000, make: 'worst', breaks: 'Adding up all places of the heaviest pumpkin for every cell: about 4 billion products.', catches: ['place-of-the-heaviest', 'every-order'] },
    { name: 'Largest size, all ring', size: 3000, make: (r, n) => ({ pumpkins: n, bells: n }), want: () => 1, breaks: 'The same sums over all places, now with as many bells as pumpkins. Besides, only one order fits.', catches: ['Counts the orders with fewer bells too', 'place-of-the-heaviest', 'every-order'] },
  ],
  random: (r, n) => (n ? { pumpkins: n, bells: r.int(Math.ceil(n / 3), Math.ceil(n / 2)) } : { pumpkins: r.int(1, 6), bells: r.int(1, 7) }),
  worst: (n) => ({ pumpkins: n, bells: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Weigh them in every order',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'n pumpkins have 1 · 2 · 3 · … · n orders, written n!. Ten pumpkins have 3.6 million of them, and 15 have 1,307 billion.',
      idea: [
        'Put any pumpkin on the scales first, then any of those that are left, and so on. Two numbers go along: the heaviest so far, and how often the bell has rung.',
        'When no pumpkin is left, compare the rings with `bells`. If they are equal, this is one more order.',
      ],
      right: 'At every place each pumpkin that is left gets its turn, so every order is made, and made once. Whether the bell rings depends only on the heaviest one so far, and that is carried along.',
      use: 'For up to nine or ten pumpkins, and to check a table.',
      views: { order: { type: 'row', label: 'weights in this order', bars: true, index: false } },
      *steps({ pumpkins: n, bells: k }) {
        const all = sorted(n), one = n > 2 ? [2, 1, ...range(3, n + 1).reverse()] : range(1, n + 1)
        let found = 0
        for (const i of range(0, n)) {
          const x = one[i], top = Math.max(0, ...one.slice(0, i)), rings = ringing(one.slice(0, i + 1)), now = rings.length
          const last = i === n - 1 ? (now === k ? ` All are weighed: ${many(now, 'bell')}, so it counts.` : ` All are weighed: ${many(now, 'bell')}, not ${k}.`) : ''
          yield { at: ['next', ...(last ? ['done'] : [])], say: `${i ? `The ${x} is next. The heaviest so far is ${top}: ${x > top ? 'the bell rings' : 'silence'}.` : `Begin with the ${x}. The first one always rings.`}${last}`, vars: { rings: now }, order: { cells: one.map((y, j) => (j <= i ? y : '')), tone: { good: rings, now: rings.includes(i) ? [] : [i] } } }
        }
        for (const f of range(1, n + 1)) {
          const mine = all.filter((o) => o[0] === f), fit = mine.filter((o) => ringing(o).length === k), shown = fit[0] ?? mine[0]
          found += fit.length
          yield { at: ['next', 'done'], say: `${many(mine.length, 'order')} ${mine.length === 1 ? 'begins' : 'begin'} with the ${f}. ${fit.length ? `${fit.length === mine.length && fit.length > 1 ? `All ${fit.length}` : `${fit.length} of them`} ${fit.length === 1 ? 'rings' : 'ring'} ${often(k)}, such as this one.` : `None of them rings ${often(k)}.`}`, vars: { found }, order: { cells: shown, tone: fit.length ? { good: ringing(shown) } : { gone: range(0, n) } } }
        }
        yield { at: 'end', say: `All ${many(all.length, 'order')} are tried, and ${found} ${found === 1 ? 'fits' : 'fit'}.`, vars: { found }, order: { cells: all.find((o) => ringing(o).length === k) ?? all[0], tone: {} } }
        return found
      },
      code: {
        python: `
def orders_with_bells(pumpkins, bells):
    weighed = [False] * (pumpkins + 1)

    def weigh(placed, heaviest, rings):
        if placed == pumpkins:
            return 1 if rings == bells else 0                         #@ done
        orders = 0
        for weight in range(1, pumpkins + 1):
            if not weighed[weight]:
                weighed[weight] = True
                louder = rings + (1 if weight > heaviest else 0)      #@ next
                orders += weigh(placed + 1, max(heaviest, weight), louder)
                weighed[weight] = False
        return orders

    return weigh(0, 0, 0) % 1_000_000_007                             #@ end
`,
        js: `
function ordersWithBells(pumpkins, bells) {
  const weighed = new Array(pumpkins + 1).fill(false);

  function weigh(placed, heaviest, rings) {
    if (placed === pumpkins) return rings === bells ? 1 : 0;     //@ done
    let orders = 0;
    for (let weight = 1; weight <= pumpkins; weight++) {
      if (weighed[weight]) continue;
      weighed[weight] = true;
      const louder = rings + (weight > heaviest ? 1 : 0);        //@ next
      orders += weigh(placed + 1, Math.max(heaviest, weight), louder);
      weighed[weight] = false;
    }
    return orders;
  }

  return weigh(0, 0, 0) % 1000000007;                            //@ end
}
`,
        java: `
class Solution {
  static int ordersWithBells(int pumpkins, int bells) {
    boolean[] weighed = new boolean[pumpkins + 1];
    return (int) (weigh(weighed, 0, 0, 0, bells) % 1000000007);  //@ end
  }

  static long weigh(boolean[] weighed, int placed, int heaviest, int rings, int bells) {
    int pumpkins = weighed.length - 1;
    if (placed == pumpkins) return rings == bells ? 1 : 0;       //@ done
    long orders = 0;
    for (int weight = 1; weight <= pumpkins; weight++) {
      if (weighed[weight]) continue;
      weighed[weight] = true;
      int louder = rings + (weight > heaviest ? 1 : 0);          //@ next
      orders += weigh(weighed, placed + 1, Math.max(heaviest, weight), louder, bells);
      weighed[weight] = false;
    }
    return orders;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long weigh(vector<char>& weighed, int placed, int heaviest, int rings, int bells) {
  const int pumpkins = weighed.size() - 1;
  if (placed == pumpkins) return rings == bells ? 1 : 0;         //@ done
  long long orders = 0;
  for (int weight = 1; weight <= pumpkins; weight++) {
    if (weighed[weight]) continue;
    weighed[weight] = 1;
    int louder = rings + (weight > heaviest ? 1 : 0);            //@ next
    orders += weigh(weighed, placed + 1, max(heaviest, weight), louder, bells);
    weighed[weight] = 0;
  }
  return orders;
}

int ordersWithBells(int pumpkins, int bells) {
  vector<char> weighed(pumpkins + 1, 0);
  return weigh(weighed, 0, 0, 0, bells) % 1000000007;            //@ end
}
`,
      },
    },
    {
      id: 'place-of-the-heaviest',
      name: 'Ask where the heaviest one stands',
      time: 'O(n² · k)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of pumpkins, k the number of bells. Each of the n · k cells adds up one product for every place the heaviest can have. For 3,000 and 1,500 these are about 4 billion.',
      idea: [
        'The heaviest pumpkin always rings, and behind it the bell stays silent for good. So it cuts the order in two: the part in front has to ring once less than asked, and the part behind may stand in any order.',
        'Try each place for it. Fill the places behind it one by one from the back: with 4 pumpkins the last place has 3 choices, the one before it 2. What is left stands in front, and for those pumpkins the table already knows in how many orders they ring once less.',
        'One row of the table holds the counts for a fixed number of bells. The next row, with one bell more, needs only this one.',
      ],
      right: 'The heaviest stands at exactly one place in every order, so no order is counted for two places. Its ring is the last one, whatever stands behind it. And for the part in front only the order by weight matters, so the count for that many pumpkins is right for any of them.',
      use: 'When you want to know more about the last ring, for example how often it comes at the fifth place.',
      views: { order: { type: 'row', label: 'such an order, the heaviest framed', index: false }, table: { type: 'grid', label: 'orders: bells down, pumpkins across' } },
      *steps({ pumpkins: n, bells: k }) {
        const full = waysOf(n, k), rows = range(1, k + 1).map(() => Array(n).fill(''))
        const table = (tone = {}) => ({ rows: rows.map((x) => [...x]), top: range(1, n + 1), left: range(1, k + 1), tone })
        const show = (at, say, order, place, tone, vars = {}) => ({ at, say, vars, order: { ...bells(order), span: place === undefined ? {} : { heaviest: [place, place] } }, table: table(tone) })
        for (const m of range(1, n + 1)) rows[0][m - 1] = full[m][1]
        yield show(['front', 'cell'], `One bell: the heaviest comes first and all others behind it, in any order. ${n === 1 ? 'With one pumpkin that is 1 order.' : `For 1 to ${n} pumpkins these are ${range(1, n + 1).map((m) => full[m][1]).join(', ')} orders.`}`, orderWith(n, 1, 0), 0, { good: range(0, n).map((c) => [0, c]) })
        for (const b of range(2, k + 1)) for (const m of range(1, n + 1)) {
          if (m < b) {
            rows[b - 1][m - 1] = 0
            if (m === Math.min(n, b - 1)) yield show('begin', `${b} bells need ${b} pumpkins. With fewer there is no order.`, n < b ? range(1, n + 1) : orderWith(n, b, b - 1), undefined, { bad: range(0, m).map((c) => [b - 1, c]) })
            continue
          }
          let total = 0, behind = 1
            for (let front = m - 1; front >= b - 1; front--) {
            const part = full[front][b - 1]
            total += part * behind
            rows[b - 1][m - 1] = total
            const rest = m - 1 - front
            yield show('front', `${rest ? `The ${m} at the ${PLACE[front]} place` : `${m} pumpkins, ${b} bells, the ${m} at the end`}: the ${front > 1 ? `${front} ` : 'one '}before it ${front > 1 ? 'ring' : 'rings'} ${often(b - 1)} in ${many(part, 'order')}${rest ? `. Behind it there are ${many(behind, 'choice')}, so ${part} · ${behind} more: ${total}` : ''}.`, orderWith(m, b, front), front, { now: [[b - 1, m - 1]], pair: [[b - 2, front - 1]] })
            behind *= front
          }
        }
        const answer = full[n][k]
        yield { at: 'end', say: `${many(n, 'pumpkin')} ${n === 1 ? 'rings' : 'ring'} the bell ${often(k)} in ${many(answer, 'order')}.`, vars: {}, table: table({ good: [[k - 1, n - 1]] }) }
        return answer
      },
      code: {
        python: `
def orders_with_bells(pumpkins, bells):
    mod = 1_000_000_007
    ways = [1] + [0] * pumpkins
    for b in range(1, bells + 1):
        following = [0] * (pumpkins + 1)                           #@ begin
        for m in range(b, pumpkins + 1):
            total, behind = 0, 1
            for front in range(m - 1, b - 2, -1):
                total = (total + ways[front] * behind) % mod       #@ front
                behind = behind * front % mod
            following[m] = total                                   #@ cell
        ways = following
    return ways[pumpkins]                                          #@ end
`,
        js: `
const MOD = 1000000007;
// A product of two remainders is too long for a plain number, so b comes in two halves.
const times = (a, b) => ((a * (b >>> 15)) % MOD * 32768 + a * (b & 32767)) % MOD;

function ordersWithBells(pumpkins, bells) {
  let ways = new Array(pumpkins + 1).fill(0);
  ways[0] = 1;
  for (let b = 1; b <= bells; b++) {
    const following = new Array(pumpkins + 1).fill(0);             //@ begin
    for (let m = b; m <= pumpkins; m++) {
      let total = 0, behind = 1;
      for (let front = m - 1; front >= b - 1; front--) {
        total = (total + times(ways[front], behind)) % MOD;        //@ front
        behind = (behind * front) % MOD;
      }
      following[m] = total;                                        //@ cell
    }
    ways = following;
  }
  return ways[pumpkins];                                           //@ end
}
`,
        java: `
class Solution {
  static int ordersWithBells(int pumpkins, int bells) {
    final long mod = 1000000007;
    long[] ways = new long[pumpkins + 1];
    ways[0] = 1;
    for (int b = 1; b <= bells; b++) {
      long[] following = new long[pumpkins + 1];                   //@ begin
      for (int m = b; m <= pumpkins; m++) {
        long total = 0, behind = 1;
        for (int front = m - 1; front >= b - 1; front--) {
          total = (total + ways[front] * behind) % mod;            //@ front
          behind = behind * front % mod;
        }
        following[m] = total;                                      //@ cell
      }
      ways = following;
    }
    return (int) ways[pumpkins];                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int ordersWithBells(int pumpkins, int bells) {
  const long long mod = 1000000007;
  vector<long long> ways(pumpkins + 1, 0);
  ways[0] = 1;
  for (int b = 1; b <= bells; b++) {
    vector<long long> following(pumpkins + 1, 0);                  //@ begin
    for (int m = b; m <= pumpkins; m++) {
      long long total = 0, behind = 1;
      for (int front = m - 1; front >= b - 1; front--) {
        total = (total + ways[front] * behind) % mod;              //@ front
        behind = behind * front % mod;
      }
      following[m] = total;                                        //@ cell
    }
    ways = following;
  }
  return ways[pumpkins];                                           //@ end
}
`,
      },
    },
    {
      id: 'the-last-on-the-scales',
      name: 'Ask only who is weighed last',
      time: 'O(n · k)', space: 'O(k)',
      growth: false,
      cost: 'n is the number of pumpkins, k the number of bells. Each cell takes one product and one sum. For 3,000 and 1,500 that is about 3.4 million cells, and one row is enough.',
      idea: [
        'Look at the end of the order. The last pumpkin rings only if it is the heaviest of all, and that is 1 pumpkin. Each of the others would stay silent there, and with m pumpkins these are m - 1.',
        'Take the last one away. The m - 1 before it are again pumpkins of different weight. If the last one rings, they have to ring once less. If it is silent, they have to ring just as often as asked.',
        'So a cell comes from two cells of the row above: the one on the left once, and the one straight above m - 1 times. Fill the row from the right, then the old numbers are still there when they are needed.',
      ],
      right: 'Every order has exactly one last pumpkin, so it is counted in one of the two groups and once. Which one was taken away does not matter for the others: their weights are different, and the bell only compares. So for each choice of the last one the count for m - 1 pumpkins holds, and it is right by the row before. One pumpkin rings once, which begins the table.',
      use: 'Always here. Taking away what comes last is the first thing to try whenever orders are counted.',
      views: { rings: { type: 'row', label: 'the last one rings', index: false }, silent: { type: 'row', label: 'the last one is silent', index: false }, table: { type: 'grid', label: 'orders: pumpkins down, bells across' } },
      *steps({ pumpkins: n, bells: k }) {
        const full = waysOf(n, k), rows = range(1, n + 1).map(() => Array(k).fill(''))
        const blank = (m) => ({ cells: Array(m).fill(''), tone: {}, span: {} })
        const last = (order) => ({ ...bells(order), span: { last: [order.length - 1, order.length - 1] } })
        rows[0] = range(1, k + 1).map((b) => (b === 1 ? 1 : 0))
        const table = (tone = {}, arrows = []) => ({ rows: rows.map((x) => [...x]), top: range(1, k + 1), left: range(1, n + 1), tone, arrows })
        yield { at: 'begin', say: `One pumpkin rings once, and that is its only order.${k > 1 ? ' More bells are not possible with it.' : ''}`, vars: {}, rings: last([1]), silent: blank(1), table: table({ good: [[0, 0]] }) }
        for (const m of range(2, n + 1)) {
          for (let b = k; b > m; b--) rows[m - 1][b - 1] = 0
          for (let b = Math.min(m, k); b >= 1; b--) {
            const loud = b > 1 ? full[m - 1][b - 1] : 0, quiet = full[m - 1][b]
            rows[m - 1][b - 1] = full[m][b]
            const first = b === 1 ? 'A bell at the end would be the second one' : `With the ${m} at the end, the others ring ${often(b - 1)}: ${many(loud, 'order')}`
            const then = quiet ? `${m === 2 ? 'The lighter one is' : `Each of the ${m - 1} lighter ones is`} silent there: ${m - 1} · ${quiet}` : `A silent one cannot be last, for ${many(m - 1, 'pumpkin')} cannot ring ${often(b)}`
            yield {
              at: 'cell', say: `${m} pumpkins, ${many(b, 'bell')}. ${first}. ${then}. Together ${full[m][b]}.`, vars: { m, b },
              rings: b > 1 ? last(orderWith(m, b, m - 1)) : blank(m), silent: quiet ? last(orderWith(m, b, b > 1 ? m - 2 : 0)) : blank(m),
              table: table({ now: [[m - 1, b - 1]], pair: [...(b > 1 ? [[m - 2, b - 2]] : []), [m - 2, b - 1]] }, [...(b > 1 ? [[[m - 2, b - 2], [m - 1, b - 1]]] : []), [[m - 2, b - 1], [m - 1, b - 1]]]),
            }
          }
        }
        const answer = full[n][k]
        yield { at: 'end', say: `The last cell holds the answer: ${many(answer, 'order')} ${answer === 1 ? 'rings' : 'ring'} ${often(k)}.`, vars: {}, table: table({ good: [[n - 1, k - 1]] }) }
        return answer
      },
      code: {
        python: `
def orders_with_bells(pumpkins, bells):
    mod = 1_000_000_007
    ways = [0, 1] + [0] * bells                                    #@ begin
    for m in range(2, pumpkins + 1):
        for b in range(min(m, bells), 0, -1):
            ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % mod      #@ cell
    return ways[bells]                                             #@ end
`,
        js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;                                                     //@ begin
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) {
      ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % MOD;           //@ cell
    }
  }
  return ways[bells];                                              //@ end
}
`,
        java: `
class Solution {
  static int ordersWithBells(int pumpkins, int bells) {
    final long mod = 1000000007;
    long[] ways = new long[bells + 1];
    ways[1] = 1;                                                   //@ begin
    for (int m = 2; m <= pumpkins; m++) {
      for (int b = Math.min(m, bells); b >= 1; b--) {
        ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % mod;         //@ cell
      }
    }
    return (int) ways[bells];                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int ordersWithBells(int pumpkins, int bells) {
  const long long mod = 1000000007;
  vector<long long> ways(bells + 1, 0);
  ways[1] = 1;                                                     //@ begin
  for (int m = 2; m <= pumpkins; m++) {
    for (int b = min(m, bells); b >= 1; b--) {
      ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % mod;           //@ cell
    }
  }
  return ways[bells];                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts patterns of the bell, not orders',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) ways[b] = (ways[b - 1] + ways[b]) % MOD;
  }
  return ways[bells];
}
`,
    },
    {
      name: 'Lets every pumpkin be the silent one',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) ways[b] = (ways[b - 1] + m * ways[b]) % MOD;
  }
  return ways[bells];
}
`,
    },
    {
      name: 'Multiplies by the bells, as for groups',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) ways[b] = (ways[b - 1] + b * ways[b]) % MOD;
  }
  return ways[bells];
}
`,
    },
    {
      name: 'Fills its only list from the left',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = 1; b <= Math.min(m, bells); b++) ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % MOD;
  }
  return ways[bells];
}
`,
    },
    {
      name: 'Counts the orders with fewer bells too',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % MOD;
  }
  return bells > pumpkins ? 0 : ways.reduce((a, b) => (a + b) % MOD, 0);
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function ordersWithBells(pumpkins, bells) {
  const ways = new Array(bells + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = Math.min(m, bells); b >= 1; b--) ways[b] = ways[b - 1] + (m - 1) * ways[b];
  }
  return ways[bells] % 1000000007;
}
`,
    },
    {
      name: 'Makes the list as long as the row of pumpkins',
      js: `
function ordersWithBells(pumpkins, bells) {
  const MOD = 1000000007, ways = new Array(pumpkins + 1).fill(0);
  ways[1] = 1;
  for (let m = 2; m <= pumpkins; m++) {
    for (let b = m; b >= 1; b--) ways[b] = (ways[b - 1] + (m - 1) * ways[b]) % MOD;
  }
  return ways[bells];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only where the bell rings', text: 'Ring, silence, ring is one pattern, but several orders make it. Each silent place can hold any pumpkin except the heaviest so far, and these choices have to be multiplied.', wrong: 'Counts patterns of the bell, not orders', shows: { pumpkins: 3, bells: 1 } },
    { title: 'One choice too many at a silent place', text: 'The last of m pumpkins is silent if it is not the heaviest. That leaves m - 1 of them. With m instead, even two pumpkins and one bell give 2 orders, though only heavy before light is right.', wrong: 'Lets every pumpkin be the silent one', shows: { pumpkins: 2, bells: 1 } },
    { title: 'Taking the rule for groups', text: 'Splitting people into k groups has nearly the same table, but there a newcomer picks one of the k groups. Here the silent one is picked among the pumpkins, so the factor grows from row to row.', wrong: 'Multiplies by the bells, as for groups', shows: { pumpkins: 4, bells: 2 } },
    { title: 'Filling one list from the left', text: 'Each cell needs its left neighbour from the row before. Going from left to right, that neighbour has just been replaced. Go from right to left, or keep two lists.', wrong: 'Fills its only list from the left', shows: { pumpkins: 3, bells: 2 } },
  ],
  questions: [
    { q: 'What are these numbers called?', a: 'Stirling numbers of the first kind, without their sign. They also count the orders of n things that fall into exactly k circles when each thing points to the one that stands at its place.' },
    { q: 'How often does the bell ring on average?', a: 'The pumpkin at place m is the heaviest of the first m in one of m cases. So it is 1 + 1/2 + 1/3 and so on up to 1/n, about 8.6 rings for 3,000 pumpkins.' },
    { q: 'Why does it not matter which pumpkin was taken away?', a: 'The bell only compares. If you number the remaining ones anew by weight, 1 to m - 1, each comparison comes out the same. So three pumpkins of 2, 5 and 9 kilos ring like three of 1, 2 and 3.' },
    { q: 'Can I put the lightest one in last instead?', a: 'Yes, and it gives the same table. The lightest rings only at the very front. At each of the m - 1 places behind another pumpkin it is silent, and it changes nothing for the others.' },
  ],
  related: ['orders-with-exactly-k-inversions', 'ways-to-form-k-groups', 'orders-that-follow-up-and-down-signs', 'nobody-gets-their-own'],
}
