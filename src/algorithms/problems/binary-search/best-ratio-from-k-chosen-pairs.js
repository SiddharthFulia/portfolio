const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const num = (x, places = 2) => `${+x.toFixed(places) || 0}`.replace('-', '−')
const total = (list, places) => places.reduce((s, i) => s + list[i], 0)
const names = (places) => { const p = [...places].sort((a, b) => a - b); return p.length === 1 ? `order ${p[0]}` : `orders ${p.slice(0, -1).join(', ')} and ${p.at(-1)}` }
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const time = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const column = (places, row) => places.map((i) => [row, i])
const both = (places) => [...column(places, 0), ...column(places, 1)]
const bestK = (surplus, k) => range(0, surplus.length).sort((a, b) => surplus[b] - surplus[a]).slice(0, k)
const table = (gains, minutes, surplus, more = {}) => ({ rows: [gains, minutes, ...(surplus ? [surplus.map((x) => (x === '' ? '' : num(x, 1)))] : [])], left: ['gain', 'min', ...(surplus ? ['plus'] : [])], top: range(0, gains.length).map(String), tone: {}, ...more })

export default {
  rank: 8012,
  title: 'Best ratio from k chosen pairs',
  known: ["Dinkelbach's method", 'binary search on the answer'],
  also: ['maximum ratio of sums', 'fractional programming', 'best average with exactly k items', 'maximise sum a over sum b'],
  level: 'hard',
  sections: ['greedy', 'sorting'],
  parts: { 'binary-search': 'with-decimals' },
  tags: ['binary search', 'greedy', 'sorting'],
  topics: ['searching', 'sorting'],
  about: 'Choose exactly k orders so that all gains divided by all minutes is as large as possible. The k best single rates are often the wrong ones.',

  task: [
    'A workshop has a list of orders. Order `i`, counted from 0, brings `gains[i]` euros and takes `minutes[i]` minutes. Exactly `k` of them will be accepted, no more and no fewer.',
    'Return the largest rate the workshop can reach: the gains of these `k` orders together, divided by their minutes together.',
    'The rate may have decimals. An answer counts when it misses the true one by at most 0.000001, or, for rates above 1, by at most a millionth of the rate.',
  ],
  call: {
    name: 'bestRate',
    takes: {
      gains: { type: 'int[]', label: 'Gain of each order', min: 1, max: 1000000, least: 1, upTo: 50000, most: 7 },
      minutes: { type: 'int[]', label: 'Minutes of each order', min: 1, max: 1000000, least: 1, upTo: 50000, most: 7 },
      k: { type: 'int', label: 'Orders to accept, k', min: 1, max: 50000, most: 7 },
    },
    gives: 'double',
    valid: ({ gains, minutes, k }) => (gains.length !== minutes.length ? 'Each order needs a gain and its minutes, so both lists must be equally long.' : k > gains.length ? 'There are fewer orders than should be accepted.' : undefined),
  },
  examples: [
    { in: { gains: [40, 4, 60, 18, 2], minutes: [8, 1, 10, 6, 1], k: 3 }, out: 5.5, why: 'Orders 1, 2 and 4, counted from 0, bring 66 euros in 12 minutes. Order 0 alone has a better rate than order 1 or 4, but with its 8 minutes it pulls the whole down to 104 / 19.' },
    { in: { gains: [9, 1], minutes: [1, 9], k: 2 }, out: 1, why: 'Both have to be taken: 10 euros in 10 minutes. The average of the single rates, 9 and 0.11, has nothing to do with it.' },
    { in: { gains: [30, 20, 50], minutes: [6, 5, 8], k: 1 }, out: 6.25, why: 'With a single order the best rate wins, 50 / 8.' },
  ],
  limits: [
    { is: '1 to 50,000 orders', so: 'Trying all groups of k is hopeless. Sorting the whole list a few dozen times is fine.' },
    { is: 'Gains and minutes from 1 to 1,000,000', so: 'Every rate lies between a millionth and a million. The sums reach 50 billion and need more than 32 bits.' },
    { is: 'k from 1 to 50,000, and there are at least k orders', so: 'When all orders have to be taken, there is nothing left to choose.' },
  ],
  hints: [
    'An order with a poor rate can still be a good choice when it takes hardly any time. So the rate of a single order is the wrong thing to sort by.',
    'Somebody claims that 5 euros a minute are possible. Then each order has to pay 5 for each of its minutes. What does it have left over, or what is it short of?',
    'For this one claim the orders no longer depend on each other: take the k with the most left over. If these sum up to at least 0, the claim is true.',
  ],
  asks: {
    views: { orders: { type: 'grid', label: 'the orders: gain and minutes', look: 'table' } },
    *steps({ gains, minutes, k }) {
      const draw = (say, tone = {}) => ({ say, vars: { k }, orders: table(gains, minutes, null, { tone }) })
      yield draw('Five orders. Above is what each one brings, below how many minutes it takes.')
      yield draw('k = 3: accept exactly three. What counts is all their euros divided by all their minutes.')
      yield draw('The first three orders pay 5, 4 and 6 a minute, the best three rates. Together: 104 in 19 minutes, that is 5.47.', { bad: both([0, 1, 2]) })
      yield draw('The last order pays only 2 a minute. But it takes a single minute, so it hardly does any harm.', { now: both([4]) })
      yield draw('Orders 1, 2 and 4, counted from 0, bring 66 in 12 minutes, 5.5 a minute. No other three reach that.', { good: both([1, 2, 4]) })
    },
  },
  hidden: [
    { name: 'A single order', in: { gains: [1], minutes: [3], k: 1 }, breaks: 'Halving too few times. The answer 0.333333… has to be right to six decimals.', catches: ['Halves only 30 times'] },
    { name: 'All orders must be taken', in: { gains: [50, 3, 20], minutes: [5, 9, 10], k: 3 }, breaks: 'Leaving out the order that spoils the rate. It says exactly k, so all three count: 73 / 24.', catches: ['Leaves out orders that lower the rate', 'Averages the k best rates'] },
    { name: 'A long order with a large gain', in: { gains: [90, 12, 10], minutes: [60, 2, 2], k: 2 }, breaks: 'Going by the gain alone. 90 euros look good, but they take an hour.', catches: ['Takes the k largest gains'] },
    { name: 'The best pair is a trap', in: { gains: [26, 22, 3, 17, 29], minutes: [2, 5, 2, 4, 6], k: 3 }, breaks: 'Building the group one order at a time. The best pair is 26 and 3, but no third order brings it up to 6 a minute.', catches: ['Adds the next best order each time', 'Takes the k best single rates'] },
    { name: 'A small order looks good', in: { gains: [28, 7, 24, 28, 5], minutes: [1, 8, 7, 8, 4], k: 3 }, breaks: 'Keeping what was chosen first. 5 euros in 4 minutes go well with the best order, and still do not belong to the best three.', catches: ['Adds the next best order each time'] },
    { name: 'One euro in two minutes', in: { gains: [27, 23, 1, 21, 1, 24], minutes: [6, 9, 4, 5, 2, 1], k: 3 }, breaks: 'Giving a place to an order of 1 euro, because it is the best second one. The best three are 24, 27 and 21.', catches: ['Adds the next best order each time'] },
    { name: 'Two corrections are needed', in: { gains: [8, 13, 20], minutes: [2, 5, 14], k: 1 }, breaks: 'Stopping after the second group. The guess climbs from 1.43 to 2.6, and only then to 4.', catches: ['Corrects the guess only once'] },
    { name: 'Lowest and highest rate', in: { gains: [1, 1000000], minutes: [1000000, 1], k: 1 }, breaks: 'A search that begins with an upper end that is too small. One order pays a million a minute.' },
    { name: 'Equal orders', in: { gains: [7, 7, 7, 7], minutes: [2, 2, 2, 2], k: 3 }, breaks: 'A loop that waits for a better group and never ends. All groups have the same rate, 3.5.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Going through all groups of k orders. There are more of them than anybody could count.', catches: ['all-groups', 'Takes the k best single rates'] },
    { name: 'Largest size, every second order', size: 50000, make: 'worst', breaks: 'A group that grows one order at a time. Each time all 50,000 are looked at again.', catches: ['all-groups'] },
    { name: 'Largest size, all with a million', size: 50000, make: (r, n) => ({ gains: Array(n).fill(1000000), minutes: r.ints(n, 999990, 1000000), k: n }), want: ({ gains, minutes }) => (gains.length * 1000000) / total(minutes, range(0, minutes.length)), breaks: 'Sums in 32 bits. Gains and minutes each add up to about 50 billion.', catches: ['all-groups'] },
    { name: 'Largest size, one order', size: 50000, make: (r, n) => ({ gains: r.ints(n, 1, 1000000), minutes: r.ints(n, 1, 1000000), k: 1 }), want: ({ gains, minutes }) => gains.reduce((best, g, i) => Math.max(best, g / minutes[i]), 0), breaks: 'A group that is not exactly k. Here the best single rate is the answer, and it can be far above all others.', catches: ['all-groups'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { gains: r.ints(n, 1, 1000000), minutes: r.ints(n, 1, 1000000), k: r.int(Math.floor(n / 4), Math.floor(n / 2)) }
    const long = r.pick([3, 10, 20])
    return { gains: r.ints(n, 1, 40), minutes: r.ints(n, 1, long), k: r.int(1, n) }
  },
  // gains and minutes that jump up and down without a pattern
  worst(n) { return { gains: range(0, n).map((i) => 1 + ((i * 7919 + 13) % 1000003) % 1000000), minutes: range(0, n).map((i) => 1 + ((i * 104729 + 7) % 999983)), k: Math.ceil(n / 2) } },

  approaches: [
    {
      id: 'all-groups',
      name: 'Try every group of k orders',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each order is either taken or left out. For 30 orders and k = 15 there are 155 million groups, and each further order nearly doubles that.',
      idea: [
        'Go through the orders one by one. Each is taken once and left out once, and the rest is solved for both cases. When `k` orders are chosen, divide their gains by their minutes.',
        'The better of the two cases goes back up. In the end the best of all groups arrives at the top.',
      ],
      right: 'Every group of k orders comes from exactly one row of decisions, take it or leave it. All rows that can still reach k orders are followed to the end. So each group is measured once, and the largest rate among them is returned.',
      use: 'For up to about 20 orders, or to check another solution with small lists.',
      views: { orders: { type: 'grid', label: 'the orders: gain and minutes', look: 'table' } },
      *steps({ gains, minutes, k }) {
        const n = gains.length
        let best = 0, count = 0
        yield { at: 'begin', say: `Form every group of ${k} out of ${n} order${n === 1 ? '' : 's'} and work out its rate.`, vars: { k }, orders: table(gains, minutes) }
        const groups = []
        const choose = (i, chosen) => { if (chosen.length === k) { groups.push(chosen); return } if (n - i < k - chosen.length) return; choose(i + 1, [...chosen, i]); choose(i + 1, chosen) }
        choose(0, [])
        for (const g of groups) {
          const gain = total(gains, g), minute = total(minutes, g), rate = gain / minute, more = rate > best
          count++
          if (more) best = rate
          yield { at: 'group', say: `${cap(names(g))}: ${gain} in ${time(minute)}, ${num(rate)} a minute. ${more ? (count === 1 ? 'The first one is the best so far.' : 'That is a new best.') : `Not above ${num(best)}.`}`, vars: { group: count, best: num(best) }, orders: table(gains, minutes, null, { tone: { [more ? 'good' : 'now']: both(g) } }) }
        }
        yield { at: 'better', say: `${count === 1 ? 'There is only one group' : `All ${count} groups are compared`}. The best rate is ${num(best, 6)}.`, vars: { best: num(best, 6) }, orders: table(gains, minutes) }
        return best
      },
      code: {
        python: `
def best_rate(gains, minutes, k):
    def choose(i, left, gain, time):
        if left == 0:
            return gain / time                     #@ group
        if len(gains) - i < left:
            return 0.0
        taken = choose(i + 1, left - 1, gain + gains[i], time + minutes[i])
        skipped = choose(i + 1, left, gain, time)
        return max(taken, skipped)                 #@ better

    return choose(0, k, 0, 0)                      #@ begin
`,
        js: `
function bestRate(gains, minutes, k) {
  function choose(i, left, gain, time) {
    if (left === 0) return gain / time;            //@ group
    if (gains.length - i < left) return 0;
    const taken = choose(i + 1, left - 1, gain + gains[i], time + minutes[i]);
    const skipped = choose(i + 1, left, gain, time);
    return Math.max(taken, skipped);               //@ better
  }
  return choose(0, k, 0, 0);                       //@ begin
}
`,
        java: `
class Solution {
  static double bestRate(int[] gains, int[] minutes, int k) {
    return choose(gains, minutes, 0, k, 0, 0);     //@ begin
  }

  static double choose(int[] gains, int[] minutes, int i, int left, long gain, long time) {
    if (left == 0) return (double) gain / time;    //@ group
    if (gains.length - i < left) return 0;
    long more = gain + gains[i], longer = time + minutes[i];
    double taken = choose(gains, minutes, i + 1, left - 1, more, longer);
    double skipped = choose(gains, minutes, i + 1, left, gain, time);
    return Math.max(taken, skipped);               //@ better
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double choose(const vector<int>& gains, const vector<int>& minutes,
              int i, int left, long long gain, long long time) {
  if (left == 0) return (double)gain / time;       //@ group
  if ((int)gains.size() - i < left) return 0;
  long long more = gain + gains[i], longer = time + minutes[i];
  double taken = choose(gains, minutes, i + 1, left - 1, more, longer);
  double skipped = choose(gains, minutes, i + 1, left, gain, time);
  return max(taken, skipped);                      //@ better
}

double bestRate(const vector<int>& gains, const vector<int>& minutes, int k) {
  return choose(gains, minutes, 0, k, 0, 0);       //@ begin
}
`,
      },
    },
    {
      id: 'guess-the-rate',
      name: 'Guess the rate and halve',
      time: 'O(n log n · log V)', space: 'O(n)',
      cost: 'V is the range of the rates divided by the accuracy. 45 halvings are enough for it, and each one sorts the list once. For 50,000 orders that makes about 35 million steps.',
      idea: [
        'Claim a rate x. Then every order has to pay x for each of its minutes. What it brings beyond that is its **surplus**, `gain − x · minutes`, and it may be negative.',
        'A group reaches the rate x when its surpluses add up to 0 or more. And now each order stands for itself: the best group is made of the k largest surpluses.',
        'The claim is true up to the best rate and false above it. So halve between the worst and the best single rate, as often as the accuracy asks for.',
      ],
      right: 'Minutes are positive, so gains / minutes ≥ x says the same as gains − x · minutes ≥ 0. The left side is the sum of the surpluses of the group. No group has a larger sum than the k largest surpluses, so if these stay below 0, no group reaches x. Otherwise one does. A group that reaches x reaches every smaller rate too, so halving is allowed.',
      use: 'Whenever a sum divided by a sum is to be as large or as small as possible. It works with any rule for the group, as long as the best sum can be found.',
      views: { rate: { type: 'line', label: 'the best rate: between lo and hi' }, orders: { type: 'grid', label: 'the orders: gain, minutes and surplus', look: 'table' } },
      *steps({ gains, minutes, k }) {
        const n = gains.length, rates = gains.map((g, i) => g / minutes[i]), none = Array(n).fill('')
        let lo = Math.min(...rates), hi = Math.max(...rates)
        const scale = { from: Math.floor(lo), to: Math.ceil(hi) + (Math.ceil(hi) === Math.floor(lo) ? 1 : 0) }, near = (a, b) => Math.abs(a - b) < 0.03 * (scale.to - scale.from)
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: near(lo, hi) ? { lo } : { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: 'begin', say: `The rate of a group lies between the worst single rate, ${num(lo)}, and the best one, ${num(hi)}.`, vars: { k, lo: num(lo), hi: num(hi) }, rate: line(), orders: table(gains, minutes, none) }
        let shown = 0
        for (let round = 0; round < 45; round++) {
          const guess = (lo + hi) / 2, surplus = gains.map((g, i) => g - guess * minutes[i]), chosen = bestK(surplus, k), left = total(surplus, chosen)
          const was = { lo, hi }, show = round < 7 && !near(lo, hi)
          if (show && round < 2) yield { at: ['guess', 'surplus'], say: `${round ? 'Now guess' : 'Guess'} ${num(guess, 3)} a minute. ${round ? 'The surpluses get smaller, most of all for the long orders.' : `Each order keeps what it brings beyond that: ${gains[0]} − ${num(guess, 3)} · ${minutes[0]} = ${num(surplus[0])} for order 0.`}`, vars: { k, guess: num(guess, 3) }, rate: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }), orders: table(gains, minutes, surplus, { tone: { now: column(range(0, n), 2) } }) }
          if (left >= 0) lo = guess; else hi = guess
          if (show) {
            shown++
            const sum = chosen.map((i) => num(surplus[i])).join(' + ').replaceAll('+ −', '− '), short = k > 1 && k < 4 && chosen.every((i) => Math.abs(surplus[i] * 100 - Math.round(surplus[i] * 100)) < 1e-9)
            yield { at: [...(round < 2 ? [] : ['guess', 'surplus']), 'choose', left >= 0 ? 'yes' : 'no'], say: `${round < 2 ? '' : `Guess ${num(guess, 3)}. `}The ${k === 1 ? 'largest surplus is' : `${k} largest make`} ${short ? `${sum} = ` : ''}${num(left)}. ${left >= 0 ? `Not below 0, so ${num(guess, 3)} can be reached: lo goes up.` : `Below 0, so no ${k === 1 ? 'order' : 'group'} reaches ${num(guess, 3)}: hi comes down.`}`, vars: { k, lo: num(lo, 3), hi: num(hi, 3) }, rate: line({ points: [...new Set([was.lo, guess, was.hi])], at: { guess }, tone: left >= 0 ? { good: [guess] } : { bad: [guess] } }), orders: table(gains, minutes, surplus, { tone: { [left >= 0 ? 'good' : 'bad']: column(chosen, 2), pair: both(chosen) } }) }
          }
        }
        yield { at: 'done', say: `${shown && shown < 45 ? `${45 - shown} more rounds, and lo and hi` : 'lo and hi'} are the same to six decimals. The best rate is ${num(lo, 6)}.`, vars: { k, lo: num(lo, 6), hi: num(hi, 6) }, rate: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }), orders: table(gains, minutes, none) }
        return lo
      },
      code: {
        python: `
def best_rate(gains, minutes, k):
    rates = [gain / time for gain, time in zip(gains, minutes)]
    lo, hi = min(rates), max(rates)                       #@ begin
    for _ in range(45):
        guess = (lo + hi) / 2                             #@ guess
        if can_reach(gains, minutes, k, guess):
            lo = guess                                    #@ yes
        else:
            hi = guess                                    #@ no
    return lo                                             #@ done

def can_reach(gains, minutes, k, guess):
    surplus = [gain - guess * time for gain, time in zip(gains, minutes)]   #@ surplus
    surplus.sort()                                        #@ choose
    return sum(surplus[-k:]) >= 0                         #@ choose
`,
        js: `
function bestRate(gains, minutes, k) {
  let lo = Infinity, hi = 0;                              //@ begin
  for (let i = 0; i < gains.length; i++) {
    lo = Math.min(lo, gains[i] / minutes[i]);             //@ begin
    hi = Math.max(hi, gains[i] / minutes[i]);             //@ begin
  }
  for (let round = 0; round < 45; round++) {
    const guess = (lo + hi) / 2;                          //@ guess
    if (canReach(gains, minutes, k, guess)) lo = guess;   //@ yes
    else hi = guess;                                      //@ no
  }
  return lo;                                              //@ done
}

function canReach(gains, minutes, k, guess) {
  const n = gains.length, surplus = new Float64Array(n);
  for (let i = 0; i < n; i++) surplus[i] = gains[i] - guess * minutes[i];   //@ surplus
  surplus.sort();                                         //@ choose
  let sum = 0;
  for (let i = n - k; i < n; i++) sum += surplus[i];      //@ choose
  return sum >= 0;                                        //@ choose
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double bestRate(int[] gains, int[] minutes, int k) {
    double lo = 1e9, hi = 0;                                //@ begin
    for (int i = 0; i < gains.length; i++) {
      lo = Math.min(lo, (double) gains[i] / minutes[i]);    //@ begin
      hi = Math.max(hi, (double) gains[i] / minutes[i]);    //@ begin
    }
    for (int round = 0; round < 45; round++) {
      double guess = (lo + hi) / 2;                         //@ guess
      if (canReach(gains, minutes, k, guess)) lo = guess;   //@ yes
      else hi = guess;                                      //@ no
    }
    return lo;                                              //@ done
  }

  static boolean canReach(int[] gains, int[] minutes, int k, double guess) {
    int n = gains.length;
    double[] surplus = new double[n];
    for (int i = 0; i < n; i++) surplus[i] = gains[i] - guess * minutes[i];   //@ surplus
    Arrays.sort(surplus);                                   //@ choose
    double sum = 0;
    for (int i = n - k; i < n; i++) sum += surplus[i];      //@ choose
    return sum >= 0;                                        //@ choose
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canReach(const vector<int>& gains, const vector<int>& minutes, int k, double guess) {
  int n = gains.size();
  vector<double> surplus(n);
  for (int i = 0; i < n; i++) surplus[i] = gains[i] - guess * minutes[i];   //@ surplus
  sort(surplus.begin(), surplus.end());                   //@ choose
  double sum = 0;
  for (int i = n - k; i < n; i++) sum += surplus[i];      //@ choose
  return sum >= 0;                                        //@ choose
}

double bestRate(const vector<int>& gains, const vector<int>& minutes, int k) {
  double lo = 1e9, hi = 0;                                //@ begin
  for (size_t i = 0; i < gains.size(); i++) {
    lo = min(lo, (double)gains[i] / minutes[i]);          //@ begin
    hi = max(hi, (double)gains[i] / minutes[i]);          //@ begin
  }
  for (int round = 0; round < 45; round++) {
    double guess = (lo + hi) / 2;                         //@ guess
    if (canReach(gains, minutes, k, guess)) lo = guess;   //@ yes
    else hi = guess;                                      //@ no
  }
  return lo;                                              //@ done
}
`,
      },
    },
    {
      id: 'let-the-group-guess',
      name: 'Let the chosen group give the next guess',
      time: 'O(n log n · r)', space: 'O(n)',
      growth: false,
      cost: 'r is the number of rounds. Each round sorts the orders once, and the guess comes closer so fast that even 50,000 orders need about half a dozen rounds instead of 45.',
      idea: [
        'The k largest surpluses tell more than yes or no. They name a real group, and this group has a rate of its own. So do not halve: take the rate of the group as the next guess.',
        'Begin with a rate of 0. Choose the k largest surpluses, work out what these orders really reach, and go on from there. The guess only ever goes up.',
        'When the chosen group does not beat the guess any more, no group does. Then the guess is the answer, and exactly so, since it is one sum divided by another.',
      ],
      right: 'Each guess after the first is the rate of a real group, so it is never above the best rate R. As long as it is below R, the best group has a surplus above 0 at this guess. Then the group with the largest surplus has one above 0 as well, and so its rate is higher than the guess. That means the guess rises until it is R. There are only so many groups, so this comes to an end.',
      use: 'When the best group itself is wanted and not only its rate, or when every round is expensive. Halving is the safer choice if the check can only say yes or no.',
      views: { rate: { type: 'line', label: 'the guess climbs' }, orders: { type: 'grid', label: 'the orders: gain, minutes and surplus', look: 'table' } },
      *steps({ gains, minutes, k }) {
        const n = gains.length, top = Math.ceil(Math.max(...gains.map((g, i) => g / minutes[i]))), seen = [0]
        const line = (at, tone = {}) => ({ from: 0, to: top, points: [...new Set(seen)], at, tone: { kept: seen.slice(0, -1), ...tone } })
        let rate = 0, before = ''
        for (let round = 0; ; round++) {
          const surplus = gains.map((g, i) => g - rate * minutes[i])
          yield { at: round ? 'surplus' : ['begin', 'surplus'], say: round ? `Take ${num(rate, 3)} off for every minute. ${round === 1 ? 'Long orders lose the most, short ones hardly anything.' : 'What is left are the new surpluses.'}` : 'Begin with a rate of 0. The minutes cost nothing yet, so the surplus of an order is all it brings.', vars: { k, rate: num(rate, 3) }, rate: line({ rate }, { now: [rate] }), orders: table(gains, minutes, surplus, { tone: { now: column(range(0, n), 2) } }) }
          const chosen = bestK(surplus, k), gain = total(gains, chosen), minute = total(minutes, chosen), next = gain / minute, who = names(chosen)
          if (!(next > rate)) {
            yield { at: ['choose', 'next', 'done'], say: `The most is left at ${who}, and they reach ${num(next, 3)}. ${who === before ? 'The guess stays where it is' : 'That is no more than the guess'}, so no group does better. The answer is ${num(rate, 6)}.`, vars: { k, rate: num(rate, 6), next: num(next, 3) }, rate: line({ rate }, { good: [rate] }), orders: table(gains, minutes, surplus, { tone: { good: [...both(chosen), ...column(chosen, 2)] } }) }
            return rate
          }
          seen.push(next)
          yield { at: ['choose', 'next', 'up'], say: `${k === 1 ? 'The largest surplus has' : `The ${k} largest surpluses have`} ${who}: ${gain} in ${time(minute)}. That is a rate of ${num(next, 3)}, so go on with it.`, vars: { k, rate: num(rate, 3), next: num(next, 3) }, rate: line({ next }, { good: [next] }), orders: table(gains, minutes, surplus, { tone: { good: column(chosen, 2), pair: both(chosen) } }) }
          rate = next
          before = who
        }
      },
      code: {
        python: `
def best_rate(gains, minutes, k):
    n = len(gains)
    rate = 0.0                                                        #@ begin
    while True:
        surplus = [gains[i] - rate * minutes[i] for i in range(n)]    #@ surplus
        order = sorted(range(n), key=surplus.__getitem__, reverse=True)   #@ choose
        gain = sum(gains[i] for i in order[:k])
        time = sum(minutes[i] for i in order[:k])
        next_rate = gain / time                                       #@ next
        if next_rate <= rate:
            return rate                                               #@ done
        rate = next_rate                                              #@ up
`,
        js: `
function bestRate(gains, minutes, k) {
  const n = gains.length, order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  let rate = 0;                                              //@ begin
  while (true) {
    const surplus = gains.map((gain, i) => gain - rate * minutes[i]);   //@ surplus
    order.sort((a, b) => surplus[b] - surplus[a]);           //@ choose
    let gain = 0, time = 0;
    for (let i = 0; i < k; i++) {
      gain += gains[order[i]];
      time += minutes[order[i]];
    }
    const nextRate = gain / time;                            //@ next
    if (nextRate <= rate) return rate;                       //@ done
    rate = nextRate;                                         //@ up
  }
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double bestRate(int[] gains, int[] minutes, int k) {
    int n = gains.length;
    Integer[] order = new Integer[n];
    for (int i = 0; i < n; i++) order[i] = i;
    double rate = 0;                                           //@ begin
    while (true) {
      double[] surplus = new double[n];
      for (int i = 0; i < n; i++) surplus[i] = gains[i] - rate * minutes[i];   //@ surplus
      Arrays.sort(order, (a, b) -> Double.compare(surplus[b], surplus[a]));    //@ choose
      long gain = 0, time = 0;
      for (int i = 0; i < k; i++) {
        gain += gains[order[i]];
        time += minutes[order[i]];
      }
      double nextRate = (double) gain / time;                  //@ next
      if (nextRate <= rate) return rate;                       //@ done
      rate = nextRate;                                         //@ up
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double bestRate(const vector<int>& gains, const vector<int>& minutes, int k) {
  int n = gains.size();
  vector<int> order(n);
  for (int i = 0; i < n; i++) order[i] = i;
  double rate = 0;                                           //@ begin
  while (true) {
    vector<double> surplus(n);
    for (int i = 0; i < n; i++) surplus[i] = gains[i] - rate * minutes[i];   //@ surplus
    sort(order.begin(), order.end(),
         [&](int a, int b) { return surplus[a] > surplus[b]; });   //@ choose
    long long gain = 0, time = 0;
    for (int i = 0; i < k; i++) {
      gain += gains[order[i]];
      time += minutes[order[i]];
    }
    double nextRate = (double)gain / time;                   //@ next
    if (nextRate <= rate) return rate;                       //@ done
    rate = nextRate;                                         //@ up
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the k best single rates',
      js: `
function bestRate(gains, minutes, k) {
  const order = gains.map((_, i) => i).sort((a, b) => gains[b] / minutes[b] - gains[a] / minutes[a]);
  let gain = 0, time = 0;
  for (const i of order.slice(0, k)) { gain += gains[i]; time += minutes[i]; }
  return gain / time;
}
`,
    },
    {
      name: 'Averages the k best rates',
      js: `
function bestRate(gains, minutes, k) {
  const rates = gains.map((gain, i) => gain / minutes[i]).sort((a, b) => b - a);
  return rates.slice(0, k).reduce((sum, rate) => sum + rate, 0) / k;
}
`,
    },
    {
      name: 'Takes the k largest gains',
      js: `
function bestRate(gains, minutes, k) {
  const order = gains.map((_, i) => i).sort((a, b) => gains[b] - gains[a] || minutes[a] - minutes[b]);
  let gain = 0, time = 0;
  for (const i of order.slice(0, k)) { gain += gains[i]; time += minutes[i]; }
  return gain / time;
}
`,
    },
    {
      name: 'Adds the next best order each time',
      js: `
function bestRate(gains, minutes, k) {
  const used = gains.map(() => false);
  let gain = 0, time = 0;
  for (let round = 0; round < k; round++) {
    let best = -1, rate = 0;
    for (let i = 0; i < gains.length; i++) {
      if (used[i]) continue;
      const now = (gain + gains[i]) / (time + minutes[i]);
      if (now > rate) { rate = now; best = i; }
    }
    used[best] = true;
    gain += gains[best];
    time += minutes[best];
  }
  return gain / time;
}
`,
    },
    {
      name: 'Leaves out orders that lower the rate',
      js: `
function bestRate(gains, minutes, k) {
  let lo = 0, hi = 1000000;
  for (let round = 0; round < 60; round++) {
    const guess = (lo + hi) / 2;
    const surplus = gains.map((gain, i) => gain - guess * minutes[i]).sort((a, b) => b - a);
    let sum = 0;
    for (let i = 0; i < k; i++) if (surplus[i] > 0) sum += surplus[i];
    if (sum > 0) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
    {
      name: 'Corrects the guess only once',
      js: `
function bestRate(gains, minutes, k) {
  const pick = (rate) => {
    const order = gains.map((_, i) => i);
    order.sort((a, b) => gains[b] - rate * minutes[b] - (gains[a] - rate * minutes[a]));
    let gain = 0, time = 0;
    for (const i of order.slice(0, k)) { gain += gains[i]; time += minutes[i]; }
    return gain / time;
  };
  return pick(pick(0));
}
`,
    },
    {
      name: 'Halves only 30 times',
      js: `
function bestRate(gains, minutes, k) {
  let lo = 0, hi = 1000000;
  for (let round = 0; round < 30; round++) {
    const guess = (lo + hi) / 2;
    const surplus = gains.map((gain, i) => gain - guess * minutes[i]).sort((a, b) => b - a);
    let sum = 0;
    for (let i = 0; i < k; i++) sum += surplus[i];
    if (sum >= 0) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting by the single rates', text: 'The minutes decide how much an order weighs in the whole. A long one with a fair rate can do more harm than a short one with a bad rate. In the first sample the last order has the worst rate of all and belongs to the answer.', wrong: 'Takes the k best single rates', shows: { gains: [40, 4, 60, 18, 2], minutes: [8, 1, 10, 6, 1], k: 3 } },
    { title: 'Averaging the rates', text: 'A rate for the whole is one sum divided by another. The average of the single rates counts an order of one minute as much as one of nine.', wrong: 'Averages the k best rates', shows: { gains: [9, 1], minutes: [1, 9], k: 2 } },
    { title: 'Growing the group one order at a time', text: 'The best three need not contain the best pair. Next to one very good order a tiny one does the least harm, but as soon as a third is added, two longer ones are better.', wrong: 'Adds the next best order each time', shows: { gains: [26, 22, 3, 17, 29], minutes: [2, 5, 2, 4, 6], k: 3 } },
    { title: 'Counting only what is above 0', text: 'Skipping negative surpluses answers another question, with at most k orders instead of exactly k. All k have to be added up, also those that pull the sum down.', wrong: 'Leaves out orders that lower the rate', shows: { gains: [50, 3, 20], minutes: [5, 9, 10], k: 3 } },
    { title: 'Adding up in 32 bits', text: '50,000 orders with a million each make 50 billion, for the gains and for the minutes. In Java and C++ add up in `long` or `long long`, and turn one of the sums into a `double` before you divide.' },
  ],
  questions: [
    { q: 'Why does a guess turn the ratio into a sum?', a: 'Because G / M ≥ x is the same as G − x · M ≥ 0 when M is positive. G and M are sums over the chosen orders, so the left side falls apart into one number per order. A ratio does not fall apart like that.' },
    { q: 'Why is greedy right here, when sorting by rates is wrong?', a: 'For a fixed guess the surplus of an order does not depend on what else is chosen, so the k largest are the best. The rate of a group has no such parts: how good an order is depends on the others.' },
    { q: 'How many rounds does the second way need?', a: 'Few. The guess comes closer the way Newton’s method does, each round roughly doubles the digits that are right. With 50,000 orders by chance it takes about half a dozen rounds.' },
    { q: 'Does the list have to be sorted each time?', a: 'No, only the k largest have to be found, in any order. Quickselect does that in O(n) on average, and a heap of size k in O(n log k). Sorting is the shortest to write and fast enough here.' },
    { q: 'What if the smallest ratio is wanted?', a: 'Turn the comparison around: take the k smallest surpluses and ask whether their sum is 0 or less. The smallest cost per kilometre or the lowest price per litre are found like this.' },
  ],
  related: ['stretch-with-the-best-average', 'fill-a-bag-with-parts-of-items', 'most-things-for-the-money'],
}
