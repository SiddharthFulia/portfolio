const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const shopsSaid = (list) => `${list.length === 1 ? 'Shop' : 'Shops'} ${words(list)}`
const unique = (list) => [...new Set(list)].sort((a, b) => a - b)
// One bar for each delivery, over the shelves it reaches
const bars = (deliveries) => ({ bars: deliveries.map(([first, last, amount], d) => [first, last, `${d + 1}: +${amount}`]), row: deliveries.map((_, d) => d) })
// What the deliveries with the numbers a to b bring to one shelf
const brought = (deliveries, shelf, a, b) => deliveries.slice(a - 1, b).reduce((sum, [first, last, amount]) => sum + (first <= shelf && shelf <= last ? amount : 0), 0)
const shelfTable = (shops, cells, name, tone = {}, top = range(0, shops.length)) => ({ rows: [shops, cells], top, left: ['shop', name], tone })
const shopTable = (wishes, rows, left, tone = {}) => ({ rows: [wishes, ...rows], top: range(0, wishes.length), left: ['wish', ...left], tone })
const minus = (x) => (x < 0 ? '−1' : x)
// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const halving = ({ had = 'had[shop]', nights = 'deliveries.length + 1', none = '-1', cut = '' }) => `
function enoughAfter(shops, wishes, deliveries) {
  const answers = wishes.map(() => ${none}), had = wishes.map(() => 0), got = wishes.map(() => 0);
  const halve = (low, high, group, cuts) => {
    if (!group.length) return;
    if (low + 1 === high) {
      if (high <= deliveries.length) for (const shop of group) answers[shop] = high;
      return;
    }
    const mid = (low + high) >> 1, change = new Array(group.length + 1).fill(0);
    for (const [number, start, stop, amount] of cuts) {
      if (number <= mid) { change[start] += amount; change[stop] -= amount; }
    }
    for (const shop of group) got[shop] = ${had};
    for (let i = 0, water = 0; i < group.length; i++) {
      water += change[i];
      got[group[i]] = (got[group[i]] + water)${cut};
    }
    const early = [], late = [], before = [0], a = [], b = [];
    for (const shop of group) {
      if (got[shop] >= wishes[shop]) early.push(shop); else { late.push(shop); had[shop] = got[shop]; }
      before.push(early.length);
    }
    for (const [number, start, stop, amount] of cuts) {
      const x = before[start], y = before[stop];
      if (number <= mid) a.push([number, x, y, amount]); else b.push([number, start - x, stop - y, amount]);
    }
    halve(low, mid, early, a);
    halve(mid, high, late, b);
  };
  const cuts = deliveries.map(([first, last, amount], d) => [d + 1, first, last + 1, amount]);
  halve(0, ${nights}, shops, cuts);
  return answers;
}
`

export default {
  rank: 29025,
  title: 'After which delivery has everybody enough',
  known: ['parallel binary search', 'divide and conquer', 'difference array'],
  also: ['whole binary search', 'parallel bisection', 'first moment when each group reaches its target', 'range updates with many deadlines'],
  level: 'very hard',
  sections: ['binary-search', 'range-queries'],
  parts: { 'offline-methods': 'many-questions-at-once' },
  tags: ['offline queries', 'binary search', 'divide and conquer', 'difference array', 'prefix sums'],
  topics: ['divide-conquer', 'searching', 'arrays'],
  about: 'Deliveries fill stretches of a long row of shelves that many shops share. Find the delivery with which each shop has what it wishes.',

  task: [
    'Many shops share the shelves of a market hall. They stand in one long row, numbered from 0, and shelf `i` belongs to the shop `shops[i]`. The shops have numbers from 0 too, and the shelves of a shop may stand far apart.',
    'Every night a delivery comes. The one that is given as `[first, last, amount]` puts `amount` crates on each shelf from `first` to `last`, both included. Nothing is ever taken away.',
    'Shop `k` has enough as soon as all its shelves together hold at least `wishes[k]` crates. Return for each shop after how many deliveries that is the case, or -1 if it never is. A shop may have no shelf at all.',
  ],
  call: {
    name: 'enoughAfter',
    takes: {
      shops: { type: 'int[]', label: 'Shop of each shelf', min: 0, max: 99999, least: 1, upTo: 100000, most: 7 },
      wishes: { type: 'int[]', label: 'Wish of each shop', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 4 },
      deliveries: { type: 'int[][]', label: 'Deliveries: first, last, amount', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ shops, wishes, deliveries }) {
      if (shops.some((k) => k >= wishes.length)) return `Shops: there are only ${wishes.length} wishes, so the last shop has the number ${wishes.length - 1}.`
      for (const d of deliveries) {
        if (d.length !== 3) return 'Deliveries: each one needs three numbers, first, last and amount.'
        if (d[0] > d[1]) return `Deliveries: ${d[0]} to ${d[1]} ends before it begins.`
        if (d[1] >= shops.length) return `Deliveries: there is no shelf ${d[1]}. The last one is ${shops.length - 1}.`
        if (d[2] < 1) return 'Deliveries: the amount has to be at least 1.'
      }
    },
  },
  examples: [
    { in: { shops: [0, 1, 0, 2, 1, 0], wishes: [9, 7, 6], deliveries: [[1, 4, 2], [0, 2, 3], [3, 5, 1], [2, 5, 2]] }, out: [3, 2, -1], why: 'Shop 0 owns shelves 0, 2 and 5. It gets 2 crates, then 3 + 3, then 1, and that makes 9. Shop 1 has 4 after the first delivery and 7 after the second. Shop 2 owns only shelf 3 and ends with 5 crates, one too few.' },
    { in: { shops: [1, 1], wishes: [1, 6], deliveries: [[0, 1, 3]] }, out: [-1, 1], why: 'Shop 0 has no shelf, so nothing ever reaches it. Shop 1 gets 3 crates on each of its two shelves, exactly the 6 it wishes.' },
  ],
  limits: [
    { is: '1 to 100,000 shelves, shops and deliveries', so: 'Putting every crate on its shelf takes up to 10 billion steps. Following each shop by itself takes as many.' },
    { is: 'Amounts and wishes up to 1,000,000,000', so: 'All deliveries together can bring 10 to the power of 19 crates to one shop. That does not fit into 64 bits, so do not add up everything that ever comes.' },
  ],
  time: 2000,
  hints: [
    'For a single shop you could guess a number of deliveries, work out what it has by then, and go on with the earlier or the later half. What does one guess cost?',
    'A guess costs a walk over the deliveries and the shelves, and it tells you about all shops at once if they guess the same number. In the first round they can: everybody guesses the middle.',
    'After the first round the shops fall into two groups, early and late. Each group needs only its own shelves and one half of the deliveries. What does a late shop have to remember from the first half?',
  ],
  asks: {
    views: { deliveries: { type: 'intervals', label: 'deliveries over the shelves 0, 1, 2 …' }, shelves: { type: 'grid', look: 'table', label: 'shelves: whose they are, what they hold' }, totals: { type: 'grid', look: 'table', label: 'one column for each shop' } },
    *steps({ shops, wishes, deliveries }) {
      const draw = (say, d, tone = {}, low = {}) => {
        const held = shops.map((_, i) => brought(deliveries, i, 1, d)), has = wishes.map((_, k) => shops.reduce((sum, shop, i) => sum + (shop === k ? held[i] : 0), 0))
        return { say, deliveries: { ...bars(deliveries), tone: d ? { now: [d - 1] } : {} }, shelves: shelfTable(shops, held, 'holds', tone), totals: shopTable(wishes, [has], ['has'], low) }
      }
      const reached = (d) => range(0, shops.length).filter((i) => deliveries[d - 1][0] <= i && i <= deliveries[d - 1][1]).map((i) => [1, i])
      yield draw('Six shelves, three shops. Shop 0 owns shelves 0, 2 and 5 and wishes 9 crates in all.', 0, { pair: [[0, 0], [0, 2], [0, 5]] })
      yield draw('The first delivery puts 2 crates on each of the shelves 1 to 4.', 1, { now: reached(1) })
      yield draw('Shop 1 owns two of these shelves. So it gets 4 crates, not 2.', 1, { good: [[1, 1], [1, 4]] }, { now: [[1, 1]] })
      yield draw('After the second delivery shop 1 has 7 and wishes 7. That is enough, so its answer is 2.', 2, { now: reached(2) }, { good: [[0, 1], [1, 1]] })
      yield draw('The third one brings a single crate to shop 0, and with 9 it has enough.', 3, { now: reached(3) }, { good: [[0, 0], [1, 0]] })
      yield draw('Shop 2 ends with 5 and wishes 6. It never has enough: −1.', 4, { now: reached(4) }, { bad: [[0, 2], [1, 2]] })
    },
  },
  hidden: [
    { name: 'One shelf, one delivery', in: { shops: [0], wishes: [5], deliveries: [[0, 0, 5]] }, breaks: 'Waiting for more than the wish. Five crates are exactly enough here, with the first delivery.', catches: ['Waits for more than the wish'] },
    { name: 'Three shelves at once', in: { shops: [0, 1, 0, 0], wishes: [6, 9], deliveries: [[0, 3, 2], [0, 3, 2]] }, breaks: 'Counting a delivery once for each shop. Shop 0 owns three shelves, so one delivery brings it three times the amount.', catches: ['Counts a delivery once for each shop'] },
    { name: 'At the last shelf of a stretch', in: { shops: [1, 1, 0], wishes: [4, 9], deliveries: [[0, 2, 4], [2, 2, 1]] }, breaks: 'Stopping one shelf too early. The only shelf of shop 0 is the last one of the stretch.', catches: ['Leaves out the last shelf'] },
    { name: 'A bit from each half', in: { shops: [0], wishes: [10], deliveries: [[0, 0, 4], [0, 0, 1], [0, 0, 5], [0, 0, 3]] }, breaks: 'Going on with the later half and forgetting what the first one has brought. The 5 crates from before are needed.', catches: ['Forgets the first half'] },
    { name: 'One crate short', in: { shops: [0, 1], wishes: [7, 3], deliveries: [[0, 1, 3], [0, 0, 3]] }, breaks: 'Answering with the last delivery when it never is enough. Shop 0 ends with 6 of 7.', catches: ['Names the last delivery instead of −1'] },
    { name: 'Billions in one night', in: { shops: [0, 0, 0], wishes: [1000000000], deliveries: [[0, 2, 1000000000], [0, 2, 1000000000]] }, breaks: 'Adding up in 32 bits. 3 billion crates turn into a negative number, and the shop seems to have nothing.', catches: ['Adds up in 32 bits'] },
    { name: 'A shop without a shelf', in: { shops: [2, 0], wishes: [1, 1, 1], deliveries: [[0, 0, 1], [1, 1, 1]] }, breaks: 'Code that expects every shop to have a shelf. Shop 1 has none and must be −1.', catches: ['Names the last delivery instead of −1'] },
    { name: 'Largest size, a shop for each shelf', size: 100000, make: (r, n) => ({ shops: r.shuffle(range(0, n)), wishes: range(0, n).map(() => r.int(1, n + (n >> 2))), deliveries: range(0, n).map(() => [0, n - 1, 1]) }), want: ({ wishes, deliveries }) => wishes.map((w) => (w <= deliveries.length ? w : -1)), breaks: 'Putting every crate on its shelf, and also following each shop by itself. Every night all 100,000 shelves get one.', catches: ['shelf-by-shelf', 'shop-by-shop', 'Names the last delivery instead of −1'] },
    { name: 'Largest size, a single large shop', size: 100000, make: (r, n) => ({ shops: range(0, n).map((i) => +(i === n - 1)), wishes: [1000000000, 1], deliveries: range(0, n).map(() => [0, n - 2, 1000000000]) }), want: () => [1, -1], breaks: 'Adding up all that ever arrives. Nearly 10 to the power of 19 crates come to one shop, too many for 64 bits. And the other shop makes you wait for the last night.', catches: ['shelf-by-shelf', 'Names the last delivery instead of −1'] },
    { name: 'Largest size, short stretches', size: 100000, make: (r, n) => ({ shops: r.shuffle(range(0, n)), wishes: r.ints(n, 1, 400), deliveries: range(0, n).map(() => { const a = r.int(0, n - 1); return [a, Math.min(n - 1, a + r.int(0, 9)), r.int(1, 100)] }) }), breaks: 'A walk over all deliveries for every shop. Most of them never come near its only shelf.', catches: ['shop-by-shop', 'Forgets the first half'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Giving each shop a halving of its own. That makes 17 guesses for each of 30,000 shops, and every guess needs a walk over the deliveries.', catches: ['shelf-by-shelf', 'shop-by-shop', 'Forgets the first half'] },
  ],
  random(r, n = r.int(1, 7)) {
    const big = n > 8, count = big ? Math.max(1, Math.floor(n * 0.3)) : r.int(1, 4), nights = big ? n : r.int(1, 6), top = big ? 1000 : 4
    const deliveries = r.list(nights, () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b), r.int(1, top)] })
    const most = Math.max(2, Math.floor((top * nights * n) / count / 4))
    return { shops: r.ints(n, 0, count - 1), wishes: r.ints(count, 1, Math.min(1000000000, most)), deliveries }
  },
  worst: (n) => ({ shops: range(0, n), wishes: range(0, n).map((i) => 1 + ((i * 7919) % (n + 3))), deliveries: range(0, n).map(() => [0, n - 1, 1]) }),

  approaches: [
    {
      id: 'shelf-by-shelf',
      name: 'Put every crate on its shelf',
      time: 'O(n · m)', space: 'O(s)', growth: false,
      cost: 'A delivery can reach all n shelves, and there are m of them. For 100,000 of both that is 10 billion additions. Kept is only one total for each of the s shops.',
      idea: [
        'Do what happens in the hall. For each delivery go along its shelves, look up whose shelf it is, and add the amount to the total of this shop.',
        'The moment when a total reaches the wish for the first time is the answer for the shop. Write down the number of the delivery, and do not change it any more.',
      ],
      right: 'The totals are those of the real hall after every single delivery. They only grow, so the first time a wish is reached is the earliest one, and from then on the shop has enough for good.',
      use: 'When the stretches are short. Then it is even the quickest way, because it only touches the shelves that get something.',
      views: { deliveries: { type: 'intervals', label: 'deliveries over the shelves 0, 1, 2 …' }, shelves: { type: 'grid', look: 'table', label: 'whose shelf it is, and what comes now' }, totals: { type: 'grid', look: 'table', label: 'one column for each shop' } },
      *steps({ shops, wishes, deliveries }) {
        const got = wishes.map(() => 0), answers = wishes.map(() => -1)
        const show = (tone = {}) => shopTable(wishes, [[...got], answers.map(minus)], ['has', 'answer'], tone)
        yield { at: 'begin', say: 'Every shop has a total of 0, and no answer yet.', vars: {}, deliveries: bars(deliveries), shelves: shelfTable(shops, shops.map(() => null), 'gets'), totals: show() }
        for (let d = 0; d < deliveries.length; d++) {
          const [first, last, amount] = deliveries[d], here = range(first, last + 1), full = []
          for (const i of here) { got[shops[i]] += amount; if (got[shops[i]] >= wishes[shops[i]] && answers[shops[i]] < 0) { answers[shops[i]] = d + 1; full.push(shops[i]) } }
          const touched = unique(here.map((i) => shops[i]))
          yield { at: ['add', ...(full.length ? ['full'] : [])], say: `Delivery ${d + 1} puts ${amount} on ${here.length === 1 ? 'one shelf' : `${here.length} shelves`}. ${full.length ? `${shopsSaid(unique(full))} ${full.length === 1 ? 'has' : 'have'} enough now.` : 'Nobody reaches the wish with it.'}`, vars: { amount }, deliveries: { ...bars(deliveries), tone: { now: [d] } }, shelves: shelfTable(shops, shops.map((_, i) => (here.includes(i) ? amount : null)), 'gets', { now: here.map((i) => [1, i]) }), totals: show({ now: touched.filter((k) => !full.includes(k)).map((k) => [1, k]), good: full.flatMap((k) => [[1, k], [2, k]]) }) }
        }
        yield { at: 'end', say: 'No delivery is left. Who has no answer by now keeps −1.', vars: {}, deliveries: bars(deliveries), shelves: shelfTable(shops, shops.map(() => null), 'gets'), totals: show() }
        return answers
      },
      code: {
        python: `
def enough_after(shops, wishes, deliveries):
    got, answers = [0] * len(wishes), [-1] * len(wishes)       #@ begin
    for number, (first, last, amount) in enumerate(deliveries, 1):
        for shelf in range(first, last + 1):                   #@ add
            shop = shops[shelf]                                #@ add
            got[shop] += amount                                #@ add
            if got[shop] >= wishes[shop] and answers[shop] < 0:
                answers[shop] = number                         #@ full
    return answers                                             #@ end
`,
        js: `
function enoughAfter(shops, wishes, deliveries) {
  const got = new Array(wishes.length).fill(0), answers = new Array(wishes.length).fill(-1);  //@ begin
  for (let d = 0; d < deliveries.length; d++) {
    const [first, last, amount] = deliveries[d];                                   //@ add
    for (let shelf = first; shelf <= last; shelf++) {                              //@ add
      const shop = shops[shelf];                                                   //@ add
      got[shop] += amount;                                                         //@ add
      if (got[shop] >= wishes[shop] && answers[shop] < 0) answers[shop] = d + 1;   //@ full
    }
  }
  return answers;                                                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] enoughAfter(int[] shops, int[] wishes, int[][] deliveries) {
    long[] got = new long[wishes.length];                                              //@ begin
    int[] answers = new int[wishes.length];                                            //@ begin
    Arrays.fill(answers, -1);                                                          //@ begin
    for (int d = 0; d < deliveries.length; d++) {
      int last = deliveries[d][1], amount = deliveries[d][2];                          //@ add
      for (int shelf = deliveries[d][0]; shelf <= last; shelf++) {                     //@ add
        int shop = shops[shelf];                                                       //@ add
        got[shop] += amount;                                                           //@ add
        if (got[shop] >= wishes[shop] && answers[shop] < 0) answers[shop] = d + 1;     //@ full
      }
    }
    return answers;                                                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> enoughAfter(const vector<int>& shops, const vector<int>& wishes,
                        const vector<vector<int>>& deliveries) {
  vector<unsigned long long> got(wishes.size());                                       //@ begin
  vector<int> answers(wishes.size(), -1);                                              //@ begin
  for (int d = 0; d < (int)deliveries.size(); d++) {
    int last = deliveries[d][1], amount = deliveries[d][2];                            //@ add
    for (int shelf = deliveries[d][0]; shelf <= last; shelf++) {                       //@ add
      int shop = shops[shelf];                                                         //@ add
      got[shop] += amount;                                                             //@ add
      if (got[shop] >= (unsigned)wishes[shop] && answers[shop] < 0) answers[shop] = d + 1;  //@ full
    }
  }
  return answers;                                                                      //@ end
}
`,
      },
    },
    {
      id: 'shop-by-shop',
      name: 'Follow one shop after the other',
      time: 'O(s · (n + m))', space: 'O(n)', growth: false,
      cost: 'Each of the s shops walks along the n shelves once and then through the m deliveries. For three shops that is nothing, for 100,000 it makes 20 billion steps.',
      idea: [
        'Look at a single shop. Of a delivery it only has to know how many of its shelves lie in the stretch. So number its shelves from left to right: `own[i]` says how many of them stand before shelf `i`.',
        'Then a delivery is one subtraction and one multiplication: `(own[last + 1] − own[first]) · amount`, however long the stretch is. Add that up until the wish is reached.',
      ],
      right: 'The shelves of the shop from first to last are those that stand before last + 1, without those that stand before first. Each of them gets the amount, so the product is exactly what the shop receives in this night. The walk stops at the first delivery with which the sum reaches the wish.',
      use: 'For a few shops with many shelves each. One shop alone cannot be done quicker, since every delivery may matter.',
      views: { deliveries: { type: 'intervals', label: 'deliveries over the shelves 0, 1, 2 …' }, shelves: { type: 'grid', look: 'table', label: 'shelves of the shop in green' }, answers: { type: 'row', label: 'answers, shop by shop' } },
      *steps({ shops, wishes, deliveries }) {
        const answers = wishes.map(() => null)
        for (let shop = 0; shop < wishes.length; shop++) {
          const mine = range(0, shops.length).filter((i) => shops[i] === shop), own = shops.map((_, i) => mine.filter((x) => x < i).length)
          const draw = (tone = {}) => shelfTable(shops, own, 'own', { good: mine.map((i) => [0, i]), ...tone })
          let total = 0, found = -1
          yield { at: 'number', say: `Shop ${shop} wishes ${wishes[shop]} and has ${mine.length ? `${mine.length === 1 ? 'one shelf' : `${mine.length} shelves`}` : 'no shelf'}. Count for each place how many of them stand before it.`, vars: { shop, total }, deliveries: bars(deliveries), shelves: draw(), answers: { cells: [...answers], tone: { now: [shop] } } }
          for (let d = 0; d < deliveries.length && found < 0; d++) {
            const [first, last, amount] = deliveries[d], hit = mine.filter((i) => first <= i && i <= last).length
            total += hit * amount
            if (total >= wishes[shop]) { found = d + 1; answers[shop] = found }
            yield { at: ['bring', ...(found > 0 ? ['full'] : [])], say: `Delivery ${d + 1} reaches ${hit ? `${hit} of them` : 'none of them'} with ${amount}: ${total} of ${wishes[shop]} so far.${found > 0 ? ' That is enough.' : ''}`, vars: { shop, total }, deliveries: { ...bars(deliveries), tone: { now: [d], gone: range(0, d) } }, shelves: draw({ now: mine.filter((i) => first <= i && i <= last).map((i) => [0, i]), good: mine.filter((i) => i < first || i > last).map((i) => [0, i]) }), answers: { cells: [...answers], tone: { [found > 0 ? 'good' : 'now']: [shop] } } }
          }
          if (found < 0) answers[shop] = -1
        }
        yield { at: 'end', say: 'Every shop has walked through the deliveries by itself.', vars: {}, deliveries: bars(deliveries), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
from itertools import accumulate

def enough_after(shops, wishes, deliveries):
    answers = [-1] * len(wishes)
    for shop, wish in enumerate(wishes):
        own = [0] + list(accumulate(int(s == shop) for s in shops))    #@ number
        total = 0                                                      #@ number
        for number, (first, last, amount) in enumerate(deliveries, 1):
            total += (own[last + 1] - own[first]) * amount             #@ bring
            if total >= wish:                                          #@ bring
                answers[shop] = number                                 #@ full
                break                                                  #@ full
    return answers                                                     #@ end
`,
        js: `
function enoughAfter(shops, wishes, deliveries) {
  const n = shops.length, own = new Array(n + 1).fill(0);
  return wishes.map((wish, shop) => {                                                //@ end
    for (let i = 0; i < n; i++) own[i + 1] = own[i] + (shops[i] === shop ? 1 : 0);   //@ number
    let total = 0;                                                                   //@ number
    for (let d = 0; d < deliveries.length; d++) {
      const delivery = deliveries[d];                                                //@ bring
      total += (own[delivery[1] + 1] - own[delivery[0]]) * delivery[2];              //@ bring
      if (total >= wish) return d + 1;                                               //@ full
    }
    return -1;
  });
}
`,
        java: `
class Solution {
  static int[] enoughAfter(int[] shops, int[] wishes, int[][] deliveries) {
    int n = shops.length;
    int[] own = new int[n + 1], answers = new int[wishes.length];
    for (int shop = 0; shop < wishes.length; shop++) {
      for (int i = 0; i < n; i++) own[i + 1] = own[i] + (shops[i] == shop ? 1 : 0);  //@ number
      long total = 0;                                                                //@ number
      answers[shop] = -1;
      for (int d = 0; d < deliveries.length; d++) {
        int[] delivery = deliveries[d];                                              //@ bring
        total += (long) (own[delivery[1] + 1] - own[delivery[0]]) * delivery[2];     //@ bring
        if (total >= wishes[shop]) {                                                 //@ bring
          answers[shop] = d + 1;                                                     //@ full
          break;                                                                     //@ full
        }
      }
    }
    return answers;                                                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> enoughAfter(const vector<int>& shops, const vector<int>& wishes,
                        const vector<vector<int>>& deliveries) {
  const int n = shops.size(), s = wishes.size();
  vector<int> own(n + 1), answers(s, -1);
  for (int shop = 0; shop < s; shop++) {
    for (int i = 0; i < n; i++) own[i + 1] = own[i] + (shops[i] == shop);            //@ number
    long long total = 0;                                                             //@ number
    for (int d = 0; d < (int)deliveries.size(); d++) {
      const auto& delivery = deliveries[d];                                          //@ bring
      total += (long long)(own[delivery[1] + 1] - own[delivery[0]]) * delivery[2];   //@ bring
      if (total >= wishes[shop]) {                                                   //@ bring
        answers[shop] = d + 1;                                                       //@ full
        break;                                                                       //@ full
      }
    }
  }
  return answers;                                                                    //@ end
}
`,
      },
    },
    {
      id: 'halve-the-nights-for-all',
      name: 'Halve the nights for all shops together',
      time: 'O((n + m) log m)', space: 'O(n log m + m)', growth: false,
      cost: 'Every shelf is in one group of each round, and every delivery in one half. So a round costs n + m steps, and after 17 rounds each group has a single night left. That is about 3.4 million steps, not 20 billion.',
      idea: [
        'Ask all shops the same question: do you have enough after the middle delivery? One walk answers it for everybody. Write `+amount` where a stretch begins and `−amount` behind its end, add up along the shelves, and each shelf knows what the first half brings.',
        'Who has enough belongs to the early group: the answer lies in the first half, and the later deliveries do not matter. Who has not belongs to the late group. It remembers what it has got, and then the earlier deliveries do not matter any more.',
        'Now each group is the same task again, only smaller: fewer shelves, half the nights. Before going on, push the shelves of a group together. A stretch then begins and ends at the places that these shelves have in the shorter row, and a running count tells them.',
      ],
      right: 'For each group this stays true: after `low` deliveries nobody in it has enough, after `high` everybody has, where a `high` one behind the last delivery stands for never. The totals only grow, so looking at the middle is enough to move one of the two borders. A late shop takes along what it has, so nothing of the first half is lost. Pushing the shelves together changes no sum, because only shelves of other shops are left out. When `low` and `high` are neighbours, `high` is the first delivery with which it is enough.',
      use: 'When many askers look for a moment each, and trying a moment is expensive but costs the same for one as for all.',
      views: { deliveries: { type: 'intervals', label: 'deliveries over the shelves 0, 1, 2 …' }, shelves: { type: 'grid', look: 'table', label: 'only the shelves of this group' }, totals: { type: 'grid', look: 'table', label: 'one column for each shop' } },
      *steps({ shops, wishes, deliveries }) {
        const m = deliveries.length, n = shops.length, had = wishes.map(() => 0), answers = wishes.map(() => -1)
        const low = wishes.map(() => 0), high = wishes.map(() => m + 1), span = (k) => (low[k] + 1 === high[k] ? (high[k] > m ? 'never' : high[k]) : high[k] > m ? `${low[k] + 1}+` : `${low[k] + 1}–${high[k]}`)
        const table = (has, tone = {}) => shopTable(wishes, [has, wishes.map((_, k) => (shops.includes(k) ? span(k) : 'never'))], ['has', 'night'], tone)
        const out = []
        yield { at: 'begin', say: `Nobody has anything yet. The night may be any from 1 to ${m}, or never.`, vars: {}, deliveries: bars(deliveries), shelves: shelfTable(shops, shops.map(() => null), 'gets'), totals: table([...had]) }
        function* halve(lo, hi, shelves) {
          if (!shelves.length) return
          const group = unique(shelves.map((i) => shops[i])), owners = shelves.map((i) => shops[i]), nights = range(lo, Math.min(hi, m))
          const away = range(0, m).filter((d) => !nights.includes(d))
          if (lo + 1 === hi) {
            const never = hi > m
            if (!never) for (const k of group) answers[k] = hi
            yield { at: ['alone', ...(never ? [] : ['answer'])], say: never ? `${shopsSaid(group)}: not enough after the last delivery. It stays −1.` : `${shopsSaid(group)}: not enough after ${lo}, enough after ${hi}. So the answer is ${hi}.`, vars: { low: lo, high: hi }, deliveries: { ...bars(deliveries), tone: { gone: range(0, m).filter((d) => d !== hi - 1), ...(never ? {} : { good: [hi - 1] }) } }, shelves: shelfTable(owners, owners.map(() => null), 'gets', {}, shelves), totals: table([...had], { [never ? 'bad' : 'good']: group.map((k) => [2, k]) }) }
            return
          }
          const mid = Math.floor((lo + hi) / 2), first = range(lo, mid), gets = shelves.map((i) => brought(deliveries, i, lo + 1, mid))
          yield { at: ['middle', 'pour'], say: `${shopsSaid(group)}: try the middle, night ${mid}. Pour out ${first.length === 1 ? `delivery ${mid}` : `deliveries ${lo + 1} to ${mid}`} over ${shelves.length === n ? 'all shelves' : shelves.length === 1 ? 'the one shelf' : `these ${shelves.length} shelves`}.`, vars: { low: lo, high: hi, mid }, deliveries: { ...bars(deliveries), tone: { now: first, gone: away } }, shelves: shelfTable(owners, gets, 'gets', { now: gets.flatMap((x, i) => (x ? [[1, i]] : [])) }, shelves), totals: table([...had], { pair: group.map((k) => [2, k]) }) }
          const got = [...had]
          shelves.forEach((i, x) => { got[shops[i]] += gets[x] })
          const early = group.filter((k) => got[k] >= wishes[k]), late = group.filter((k) => !early.includes(k))
          for (const k of early) high[k] = mid
          for (const k of late) { had[k] = got[k]; low[k] = mid }
          const side = (list, x) => shelves.filter((i) => list.includes(shops[i])).length ? x : []
          yield { at: ['add', ...side(early, ['early']), ...side(late, ['late'])], say: `${early.length ? `${shopsSaid(early)} ${early.length === 1 ? 'has' : 'have'} enough: night ${mid} or before.` : ''}${early.length && late.length ? ' ' : ''}${late.length ? `${shopsSaid(late)} ${late.length === 1 ? 'has' : 'have'} ${words(late.map((k) => got[k]))} and ${late.length === 1 ? 'needs' : 'need'} a later night.` : ''}`, vars: { low: lo, high: hi, mid }, deliveries: { ...bars(deliveries), tone: { now: first, gone: away } }, shelves: shelfTable(owners, gets, 'gets', { good: owners.flatMap((k, x) => (early.includes(k) ? [[0, x]] : [])), bad: owners.flatMap((k, x) => (late.includes(k) ? [[0, x]] : [])) }, shelves), totals: table(got, { good: early.map((k) => [1, k]), bad: late.map((k) => [1, k]) }) }
          for (const k of early) got[k] = had[k]
          yield* halve(lo, mid, shelves.filter((i) => early.includes(shops[i])))
          yield* halve(mid, hi, shelves.filter((i) => late.includes(shops[i])))
        }
        yield* halve(0, m + 1, range(0, n))
        out.push(...answers)
        yield { at: 'end', say: 'Every group has only one night left, and with that every shop has its answer.', vars: {}, deliveries: bars(deliveries), shelves: shelfTable(shops, shops.map(() => null), 'gets'), totals: table([...had], { good: wishes.flatMap((_, k) => (answers[k] > 0 ? [[2, k]] : [])) }) }
        return out
      },
      code: {
        python: `
def enough_after(shops, wishes, deliveries):
    answers, had = [-1] * len(wishes), [0] * len(wishes)              #@ begin
    got = [0] * len(wishes)                                           #@ begin

    def halve(low, high, group, cuts):
        if not group:
            return
        if low + 1 == high:                                           #@ alone
            if high <= len(deliveries):                               #@ alone
                for shop in group:                                    #@ answer
                    answers[shop] = high                              #@ answer
            return
        mid = (low + high) // 2                                       #@ middle
        change = [0] * (len(group) + 1)                               #@ pour
        for number, start, stop, amount in cuts:                      #@ pour
            if number <= mid:                                         #@ pour
                change[start] += amount                               #@ pour
                change[stop] -= amount                                #@ pour
        for shop in group:                                            #@ add
            got[shop] = had[shop]                                     #@ add
        water = 0                                                     #@ add
        for i, shop in enumerate(group):                              #@ add
            water += change[i]                                        #@ add
            got[shop] += water                                        #@ add
        early, late, before = [], [], [0]
        for shop in group:
            if got[shop] >= wishes[shop]:
                early.append(shop)                                    #@ early
            else:
                late.append(shop)                                     #@ late
                had[shop] = got[shop]                                 #@ late
            before.append(len(early))
        early_cuts, late_cuts = [], []
        for number, start, stop, amount in cuts:
            a, b = before[start], before[stop]
            if number <= mid:
                if a < b:
                    early_cuts.append((number, a, b, amount))
            elif start - a < stop - b:
                late_cuts.append((number, start - a, stop - b, amount))
        halve(low, mid, early, early_cuts)
        halve(mid, high, late, late_cuts)

    cuts = [(number, first, last + 1, amount)
            for number, (first, last, amount) in enumerate(deliveries, 1)]
    halve(0, len(deliveries) + 1, shops, cuts)
    return answers                                                    #@ end
`,
        js: `
function enoughAfter(shops, wishes, deliveries) {
  const answers = new Array(wishes.length).fill(-1);               //@ begin
  const had = new Array(wishes.length).fill(0), got = [...had];    //@ begin

  const halve = (low, high, group, cuts) => {
    if (!group.length) return;
    if (low + 1 === high) {                                        //@ alone
      if (high <= deliveries.length) {                             //@ alone
        for (const shop of group) answers[shop] = high;            //@ answer
      }
      return;
    }
    const mid = (low + high) >> 1;                                 //@ middle
    const change = new Array(group.length + 1).fill(0);            //@ pour
    for (const [number, start, stop, amount] of cuts) {            //@ pour
      if (number > mid) continue;
      change[start] += amount;                                     //@ pour
      change[stop] -= amount;                                      //@ pour
    }
    for (const shop of group) got[shop] = had[shop];               //@ add
    for (let i = 0, water = 0; i < group.length; i++) {            //@ add
      water += change[i];                                          //@ add
      got[group[i]] += water;                                      //@ add
    }
    const early = [], late = [], before = [0];
    for (const shop of group) {
      if (got[shop] >= wishes[shop]) early.push(shop);             //@ early
      else {
        late.push(shop);                                           //@ late
        had[shop] = got[shop];                                     //@ late
      }
      before.push(early.length);
    }
    const earlyCuts = [], lateCuts = [];
    for (const [number, start, stop, amount] of cuts) {
      const a = before[start], b = before[stop];
      if (number <= mid) {
        if (a < b) earlyCuts.push([number, a, b, amount]);
      } else if (start - a < stop - b) {
        lateCuts.push([number, start - a, stop - b, amount]);
      }
    }
    halve(low, mid, early, earlyCuts);
    halve(mid, high, late, lateCuts);
  };

  const cuts = deliveries.map(([first, last, amount], d) => {
    return [d + 1, first, last + 1, amount];
  });
  halve(0, deliveries.length + 1, shops, cuts);
  return answers;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] wishes, answers;
  static long[] had, got;
  static int nights;

  static int[] enoughAfter(int[] shops, int[] wished, int[][] deliveries) {
    wishes = wished;
    nights = deliveries.length;
    answers = new int[wishes.length];                                 //@ begin
    Arrays.fill(answers, -1);                                         //@ begin
    had = new long[wishes.length];                                    //@ begin
    got = new long[wishes.length];                                    //@ begin
    List<int[]> cuts = new ArrayList<>();
    for (int d = 0; d < nights; d++) {
      cuts.add(new int[] {d + 1, deliveries[d][0], deliveries[d][1] + 1, deliveries[d][2]});
    }
    halve(0, nights + 1, shops, cuts);
    return answers;                                                   //@ end
  }

  static void halve(int low, int high, int[] group, List<int[]> cuts) {
    if (group.length == 0) return;
    if (low + 1 == high) {                                            //@ alone
      if (high <= nights) {                                           //@ alone
        for (int shop : group) answers[shop] = high;                  //@ answer
      }
      return;
    }
    int mid = (low + high) / 2;                                       //@ middle
    long[] change = new long[group.length + 1];                       //@ pour
    for (int[] cut : cuts) {                                          //@ pour
      if (cut[0] > mid) continue;
      change[cut[1]] += cut[3];                                       //@ pour
      change[cut[2]] -= cut[3];                                       //@ pour
    }
    for (int shop : group) got[shop] = had[shop];                     //@ add
    long water = 0;                                                   //@ add
    for (int i = 0; i < group.length; i++) {                          //@ add
      water += change[i];                                             //@ add
      got[group[i]] += water;                                         //@ add
    }
    int[] early = new int[group.length], late = new int[group.length];
    int[] before = new int[group.length + 1];
    int x = 0, y = 0;
    for (int shop : group) {
      if (got[shop] >= wishes[shop]) early[x++] = shop;               //@ early
      else {
        late[y++] = shop;                                             //@ late
        had[shop] = got[shop];                                        //@ late
      }
      before[x + y] = x;
    }
    List<int[]> earlyCuts = new ArrayList<>(), lateCuts = new ArrayList<>();
    for (int[] cut : cuts) {
      int a = before[cut[1]], b = before[cut[2]];
      if (cut[0] <= mid) {
        if (a < b) earlyCuts.add(new int[] {cut[0], a, b, cut[3]});
      } else if (cut[1] - a < cut[2] - b) {
        lateCuts.add(new int[] {cut[0], cut[1] - a, cut[2] - b, cut[3]});
      }
    }
    halve(low, mid, Arrays.copyOf(early, x), earlyCuts);
    halve(mid, high, Arrays.copyOf(late, y), lateCuts);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Cut { int number, start, stop, amount; };
struct Halving {
  const vector<int>& wishes;
  int nights;
  vector<int> answers;
  vector<long long> had, got;

  void halve(int low, int high, const vector<int>& group, const vector<Cut>& cuts) {
    if (group.empty()) return;
    if (low + 1 == high) {                                            //@ alone
      if (high <= nights) {                                           //@ alone
        for (int shop : group) answers[shop] = high;                  //@ answer
      }
      return;
    }
    int mid = (low + high) / 2;                                       //@ middle
    vector<long long> change(group.size() + 1);                       //@ pour
    for (const Cut& c : cuts) {                                       //@ pour
      if (c.number > mid) continue;
      change[c.start] += c.amount;                                    //@ pour
      change[c.stop] -= c.amount;                                     //@ pour
    }
    for (int shop : group) got[shop] = had[shop];                     //@ add
    long long water = 0;                                              //@ add
    for (size_t i = 0; i < group.size(); i++) {                       //@ add
      water += change[i];                                             //@ add
      got[group[i]] += water;                                         //@ add
    }
    vector<int> early, late, before(1, 0);
    for (int shop : group) {
      if (got[shop] >= wishes[shop]) early.push_back(shop);           //@ early
      else {
        late.push_back(shop);                                         //@ late
        had[shop] = got[shop];                                        //@ late
      }
      before.push_back(early.size());
    }
    vector<Cut> earlyCuts, lateCuts;
    for (const Cut& c : cuts) {
      int a = before[c.start], b = before[c.stop];
      if (c.number <= mid) {
        if (a < b) earlyCuts.push_back({c.number, a, b, c.amount});
      } else if (c.start - a < c.stop - b) {
        lateCuts.push_back({c.number, c.start - a, c.stop - b, c.amount});
      }
    }
    halve(low, mid, early, earlyCuts);
    halve(mid, high, late, lateCuts);
  }
};

vector<int> enoughAfter(const vector<int>& shops, const vector<int>& wishes,
                        const vector<vector<int>>& deliveries) {
  const int nights = deliveries.size(), s = wishes.size();
  vector<long long> none(s);                                          //@ begin
  Halving all{wishes, nights, vector<int>(s, -1), none, none};        //@ begin
  vector<Cut> cuts;
  for (int d = 0; d < nights; d++) {
    cuts.push_back({d + 1, deliveries[d][0], deliveries[d][1] + 1, deliveries[d][2]});
  }
  all.halve(0, nights + 1, shops, cuts);
  return all.answers;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a delivery once for each shop',
      js: `
function enoughAfter(shops, wishes, deliveries) {
  return wishes.map((wish, shop) => {
    const own = [0];
    for (const s of shops) own.push(own[own.length - 1] + (s === shop ? 1 : 0));
    let total = 0;
    for (let d = 0; d < deliveries.length; d++) {
      const [first, last, amount] = deliveries[d];
      if (own[last + 1] > own[first]) total += amount;
      if (total >= wish) return d + 1;
    }
    return -1;
  });
}
`,
    },
    {
      name: 'Waits for more than the wish',
      js: `
function enoughAfter(shops, wishes, deliveries) {
  const got = wishes.map(() => 0), answers = wishes.map(() => -1);
  deliveries.forEach(([first, last, amount], d) => {
    for (let i = first; i <= last; i++) got[shops[i]] += amount;
    wishes.forEach((wish, k) => { if (answers[k] < 0 && got[k] > wish) answers[k] = d + 1; });
  });
  return answers;
}
`,
    },
    {
      name: 'Leaves out the last shelf',
      js: `
function enoughAfter(shops, wishes, deliveries) {
  const got = wishes.map(() => 0), answers = wishes.map(() => -1);
  deliveries.forEach(([first, last, amount], d) => {
    for (let i = first; i < last; i++) {
      const k = shops[i];
      got[k] += amount;
      if (answers[k] < 0 && got[k] >= wishes[k]) answers[k] = d + 1;
    }
  });
  return answers;
}
`,
    },
    { name: 'Forgets the first half', js: halving({ had: '0' }) },
    { name: 'Names the last delivery instead of −1', js: halving({ nights: 'deliveries.length', none: 'deliveries.length' }) },
    { name: 'Adds up in 32 bits', js: halving({ cut: ' | 0' }), why: 'Only a sum beyond 2,147,483,647 can show it, and that takes amounts far larger than those of a small test.' },
  ],
  mistakes: [
    { title: 'One amount for each shop', text: 'The amount is for every shelf in the stretch. A shop with three shelves there gets it three times. So count shelves, not shops.', wrong: 'Counts a delivery once for each shop', shows: { shops: [0, 0], wishes: [8], deliveries: [[0, 1, 4]] } },
    { title: 'Starting the late group at zero', text: 'The late group looks only at the later deliveries. What came before must not get lost, so each late shop keeps its amount and goes on from there.', wrong: 'Forgets the first half', shows: { shops: [0], wishes: [10], deliveries: [[0, 0, 6], [0, 0, 5]] } },
    { title: 'No place for never', text: 'If the search runs from 1 to the last delivery, it always ends at one of them, also for a shop that never has enough. Let it run one further, and read this extra place as −1.', wrong: 'Names the last delivery instead of −1', shows: { shops: [0], wishes: [4], deliveries: [[0, 0, 3]] } },
    { title: 'A walk for every guess', text: 'Halving the nights for each shop by itself sounds quick: 17 guesses. But each guess needs the deliveries up to there, and with 100,000 shops that is as slow as following them one by one. The guesses have to be shared.' },
    { title: 'Too small a total', text: 'Three shelves with a billion crates each are more than 32 bits hold. Use 64 bits, and keep only what a late shop has, which is always less than its wish.' },
  ],
  questions: [
    { q: 'What is parallel binary search?', a: 'Many askers each look for a border by halving, and testing one value costs a long walk. Instead of a walk for each test, all askers of a round share one. With m possible values there are only about log m rounds, however many askers there are.' },
    { q: 'I know it with a Fenwick tree. Is that the same?', a: 'It is the usual form. In each round all shops are sorted by their guess, one walk goes through all deliveries, and a tree tells the crates on a shelf at any moment. That costs one more factor of log n. Splitting the shelves together with the nights saves it, because each group needs only one sum for each shelf.' },
    { q: 'Why can the shelves be pushed together?', a: 'A group only cares about its own shelves. The stretch from `start` to `stop` covers the same of them after the others are gone, only at earlier places. `before` counts how many early shelves stand in front, and the rest are the late ones.' },
    { q: 'Does it work if goods are taken away too?', a: 'No. Halving needs totals that only grow. With amounts that go down a shop can have enough, lose it, and have enough again, and then the middle tells nothing about the halves.' },
    { q: 'How large can the numbers get?', a: 'The first round adds up half of the deliveries: 50,000 times a billion crates on 100,000 shelves, 5 times 10 to the power of 18. This just fits into 64 bits with a sign. In later rounds there are fewer deliveries, and a late shop has less than its wish.' },
  ],
  related: ['k-th-smallest-in-a-range', 'add-to-many-ranges', 'smaller-in-three-ways', 'links-that-come-and-go'],
}
