const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => [...list].sort((a, b) => a - b)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const pushesOf = (n) => `${n} ${n === 1 ? 'push' : 'pushes'}`
const groupsOf = (n) => `${n} ${n === 1 ? 'group' : 'groups'}`
const clocksOf = (n) => `${n} ${n === 1 ? 'clock' : 'clocks'}`
const show = (n) => (n < 0 ? `−${-n}` : `${n}`)
const listed = (list) => (list.length < 2 ? show(list[0]) : `${list.slice(0, -1).map(show).join(', ')} and ${show(list.at(-1))}`)
const priceOf = (group) => { const s = rising(group), middle = s[s.length >> 1]; return sumOf(s.map((c) => Math.abs(c - middle))) }
const pricesOf = (clocks, x) => range(0, clocks.length - x + 1).map((i) => priceOf(clocks.slice(i, i + x)))
// A row of the table: fewest pushes for one group more, among the first 0, 1, 2 … clocks
const nextRow = (best, prices, x) => { const row = Array(best.length).fill(Infinity); for (let end = x; end < best.length; end++) row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]); return row }
// Where the groups of the best choice begin
function chosen(prices, x, k, n) {
  const rows = [Array(n + 1).fill(0)]
  for (let j = 0; j < k; j++) rows.push(nextRow(rows[j], prices, x))
  const firsts = []
  for (let j = k, end = n; j > 0; j--) { while (rows[j][end - 1] === rows[j][end]) end--; end -= x; firsts.unshift(end) }
  return firsts
}
const spansOf = (firsts, x) => Object.fromEntries(firsts.map((f, i) => [firsts.length === 1 ? 'group' : `group ${i + 1}`, [f, f + x - 1]]))
const inside = (firsts, x) => firsts.flatMap((f) => range(f, f + x))
// The same table in both ways: prices on top, one line for each number of groups. The columns are for the first x, x + 1 … clocks
function tableOf(n, x, k, prices, rows, tone = {}, arrows = []) {
  const line = (list) => range(x, n + 1).map((end) => (list === undefined || list[end] === undefined ? '' : list[end] === Infinity ? '–' : list[end]))
  return { rows: [range(x, n + 1).map((end) => prices[end - x] ?? ''), ...range(1, k + 1).map((j) => line(rows[j]))], top: range(x, n + 1), left: ['price', ...range(1, k + 1).map((j) => groupsOf(j))], tone, arrows }
}
// The choice, told cell by cell. Both ways with a table share it
function* fill(clocks, x, k, prices, first) {
  const n = clocks.length, rows = [Array(n + 1).fill(0)]
  const draw = (tone, arrows) => tableOf(n, x, k, prices, rows, tone, arrows)
  rows.push(nextRow(rows[0], prices, x))
  yield { at: ['begin table', 'cell'], say: `One group is the cheapest price so far: ${rows[1].slice(x).join(', ')}.`, vars: { k }, clocks: { cells: clocks }, table: draw({ now: range(0, n - x + 1).map((c) => [1, c]) }), ...first }
  for (let j = 2; j <= k; j++) {
    const full = nextRow(rows[j - 1], prices, x), row = Array(n + 1).fill(undefined)
    rows.push(row)
    for (let end = j * x; end <= n; end++) {
      const price = prices[end - x], before = rows[j - 1][end - x], left = end > j * x ? full[end - 1] : Infinity, total = before + price, better = total < left
      row[end] = full[end]
      yield { at: 'cell', say: `The first ${clocksOf(end)}, ${groupsOf(j)}. The last group on ${listed(clocks.slice(end - x, end))}: ${price} + ${before} = ${total}.${left === Infinity ? '' : better ? ` Better than ${left} without the ${show(clocks[end - 1])}.` : ` Without the ${show(clocks[end - 1])} it is ${left}, which stays.`}`, vars: { k }, clocks: { cells: clocks, span: { 'last group': [end - x, end - 1] }, tone: { now: range(end - x, end), pair: range(0, end - x), gone: range(end, n) } }, table: draw({ [better ? 'good' : 'kept']: [[j, end - x]], now: [[0, end - x]], pair: [[j - 1, end - 2 * x]] }, [[[j - 1, end - 2 * x], [j, end - x]]]), ...first }
    }
    for (let end = 0; end < j * x; end++) row[end] = Infinity
  }
  const firsts = chosen(prices, x, k, n), best = rows[k][n]
  yield { at: 'end', say: `The last cell holds the answer: ${pushesOf(best)} for ${groupsOf(k)}.`, vars: { k }, clocks: { cells: clocks, span: spansOf(firsts, x), tone: { good: inside(firsts, x) } }, table: draw({ good: [[k, n - x]] }), ...first }
  return best
}

export default {
  rank: 4035,
  title: 'Make k groups of equal neighbours at the lowest cost',
  also: ['minimum operations to make elements within k subarrays equal', 'k non-overlapping windows with equal elements', 'sliding window median cost and dp'],
  level: 'very hard',
  sections: ['heaps', 'dp-sequences'],
  parts: { 'sliding-window': 'window-with-a-table', heaps: 'median', 'dp-sequences': 'split-a-string' },
  tags: ['sliding window', 'two heaps', 'dynamic programming', 'heap', 'sorting'],
  topics: ['heaps', 'sorting', 'arrays'],
  about: 'Steps of one turn neighbours into equal numbers. Find the fewest steps for k separate groups of x equal neighbours.',

  task: [
    'Clocks hang side by side in the window of a clock shop, and none of them is right. `clocks` says for each how many minutes it is fast. A negative number means that it is slow.',
    'For a photograph there should be at least `k` groups of `x` neighbouring clocks each, and within a group all clocks show the same time. That time may be any, and it may be another one in each group. No clock belongs to two groups, but two groups may hang right next to each other, even with the same time.',
    'One push at a button moves one clock one minute forward or back. Return the fewest pushes that are enough. There are always enough clocks for `k` groups.',
  ],
  call: {
    name: 'fewestPushes',
    takes: {
      clocks: { type: 'int[]', label: 'Minutes fast', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 9 },
      x: { type: 'int', label: 'Clocks in a group x', min: 1, max: 100000, most: 9 },
      k: { type: 'int', label: 'Groups k', min: 1, max: 15, most: 3 },
    },
    gives: 'long',
    valid: ({ clocks, x, k }) => (x * k > clocks.length ? `${groupsOf(k)} of ${clocksOf(x)} need ${x * k} clocks, and there ${clocks.length === 1 ? 'is only 1' : `are only ${clocks.length}`}.` : undefined),
  },
  examples: [
    { in: { clocks: [9, -2, 4, 5, 1, 0, -1, -3], x: 3, k: 2 }, out: 7, why: '4, 5 and 1 meet at 4 after 1 + 3 pushes, 0, −1 and −3 meet at −1 after 1 + 2. The cheapest single group is 1, 0, −1 with 2 pushes, but the best one beside it costs 7.' },
    { in: { clocks: [6, 6, 6, 6, -1], x: 2, k: 2 }, out: 0, why: 'The first two are a group, and so are the next two. They touch and show the same time, which is allowed.' },
    { in: { clocks: [3, -4], x: 2, k: 1 }, out: 7, why: 'Wherever the two meet between −4 and 3, they need 7 pushes together.' },
  ],
  limits: [
    { is: '1 to 100,000 clocks, x · k not more than that', so: 'With groups of 12,500 there are 87,501 windows to price. Sorting each of them anew takes far too long.', met: ({ clocks }) => clocks.length === 100000 },
    { is: 'k from 1 to 15', so: 'A line of a table for each number of groups is no problem. Trying all ways to place them is hopeless.' },
    { is: 'Each clock from -1,000,000 to 1,000,000', so: 'The answer can reach 100,000,000,000 and needs 64 bits.' },
  ],
  hints: [
    'Two questions are mixed here. What does it cost to make one certain window of `x` clocks equal? And which `k` windows do you take, so that none of them overlap? Treat them one after the other.',
    'Suppose you know the price of every window. Look at the last clock: either it is in no group, or the last group ends with it. What is left to solve in each of the two cases?',
    'Now the prices. The cheapest meeting point is the middle one of the sorted window, so a price is the sum of the larger half without the sum of the smaller half. What changes in the halves when the window moves on by one clock?',
  ],
  asks: {
    views: { clocks: { type: 'row', label: 'minutes fast' } },
    *steps({ clocks }) {
      const draw = (say, cells = clocks, tone = {}, span = {}) => ({ say, clocks: { cells, tone, span } })
      yield draw('Eight clocks. We want two groups of three neighbours that show the same time.')
      yield draw('1, 0 and −1 are close together. Two pushes, and all three stand at 0.', [9, -2, 4, 5, 0, 0, 0, -3], { pair: [4, 5, 6] }, { group: [4, 6] })
      yield draw('The second group must not share a clock with it. Only 9, −2, 4, 5 are left, and the best costs 7 there.', [9, 4, 4, 4, 0, 0, 0, -3], { bad: [1, 2, 3], pair: [4, 5, 6] }, { 'group 1': [1, 3], 'group 2': [4, 6] })
      yield draw('That makes 9 pushes. Another choice is better: 4, 5, 1 and 0, −1, −3.', clocks, { now: range(2, 8) }, { 'group 1': [2, 4], 'group 2': [5, 7] })
      yield draw('4 pushes for the first group and 3 for the second. Each group has a time of its own.', [9, -2, 4, 4, 4, -1, -1, -1], { good: range(2, 8) }, { 'group 1': [2, 4], 'group 2': [5, 7] })
      yield draw('No choice needs fewer. Return 7.', [9, -2, 4, 4, 4, -1, -1, -1], { good: range(2, 8) }, { 'group 1': [2, 4], 'group 2': [5, 7] })
    },
  },
  hidden: [
    { name: 'One clock', in: { clocks: [-5], x: 1, k: 1 }, breaks: 'Wanting the clock to be right. A group of one shows the same time as itself, so nothing has to be pushed.' },
    { name: 'The cheapest one is in the way', in: { clocks: [9, -2, 0, 0, -1, 1, -3, 8], x: 3, k: 2 }, breaks: 'Taking the cheapest window first. It leaves no cheap one beside it, and the total is twice as high.', catches: ['Takes the cheapest window first', 'Adds the cheapest windows, even if they overlap'] },
    { name: 'Cheap windows that overlap', in: { clocks: [2, 2, 2, 7, 1], x: 2, k: 2 }, breaks: 'Using the 2 in the middle for two groups. Both windows cost nothing, but they share a clock.', catches: ['Adds the cheapest windows, even if they overlap'] },
    { name: 'No clock is left over', in: { clocks: [3, -6, -6, 8, 8, 3], x: 2, k: 3 }, breaks: 'Using the two pairs that are equal already. They leave single clocks over, and there is only one way to place three groups.', catches: ['Takes the cheapest window first', 'Leaves a clock between two groups'] },
    { name: 'One clock is far off', in: { clocks: [0, 0, 12, 0, 1], x: 5, k: 1 }, breaks: 'Meeting at the average, which is 3 here. The four that nearly agree would all have to move because of one.', catches: ['Meets at the average'] },
    { name: 'Groups in the middle', in: { clocks: [4, -3, -3, 5, 5, 0], x: 2, k: 2 }, breaks: 'Cutting the row into blocks of two from the left. The good groups begin at the second and the fourth clock.', catches: ['Cuts the row into blocks'] },
    { name: 'No room for the third', in: { clocks: [4, 9, 9, 3, 0, 0, 7], x: 2, k: 3 }, breaks: 'Taking both pairs that are equal. Between and beside them no two free clocks hang side by side.', catches: ['Takes the cheapest window first', 'Adds the cheapest windows, even if they overlap'] },
    { name: 'Equal groups that touch', in: { clocks: [7, 1, 1, 1, 1, 9], x: 2, k: 2 }, breaks: 'Seeing four equal clocks as a single group. They are two groups of two, and no push is needed.', catches: ['Leaves a clock between two groups', 'Cuts the row into blocks'] },
    { name: 'Largest size, groups of three', size: 100000, make: (r, n) => ({ clocks: r.ints(n, -1000000, 1000000), x: 3, k: Math.min(15, Math.floor(n / 3)) }), breaks: 'Trying every way to place 15 groups. Their number has more than 60 digits.', catches: ['every-choice'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting 12,500 clocks again for each of 87,501 windows.', catches: ['every-choice', 'sort-and-table'] },
    { name: 'Largest size, slower and slower', size: 100000, make: (r, n) => ({ clocks: range(0, n).map((i) => 1000000 - 20 * i), x: Math.max(1, n >> 2), k: Math.min(3, n) }), want: ({ x, k }) => Math.floor((x * x) / 4) * 20 * k, breaks: 'Keeping old clocks at the top of a heap. What leaves the window is always the largest one here.', catches: ['every-choice', 'sort-and-table: python, js, cpp', 'Counts in 32 bits'], near: ['sort-and-table: java'] },
    { name: 'Largest size, fifteen wild groups', size: 100000, make: (r, n) => ({ clocks: range(0, n).map((i) => (i % 2 ? 1000000 : -1000000)), x: Math.max(1, 2 * Math.floor(n / 32)), k: Math.min(15, n) }), want: ({ x, k }) => (x / 2) * 2000000 * k, breaks: 'Totals in 32 bits. Each group costs 6,250,000,000 pushes, and there are fifteen of them.', catches: ['every-choice', 'sort-and-table: python, js, cpp', 'Counts in 32 bits'], near: ['sort-and-table: java'] },
    { name: 'Largest size, all clocks one group', size: 100000, make: (r, n) => ({ clocks: r.shuffle(range(0, n).map((i) => (i % 2 ? 1000000 : -1000000))), x: n, k: 1 }), want: ({ x }) => Math.floor(x / 2) * 2000000, breaks: 'The largest answer there can be, 100,000,000,000, in a number with 32 bits.', catches: ['Counts in 32 bits'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 12) return { clocks: r.ints(n, -1000000, 1000000), x: n >> 3, k: 5 }
    const x = r.int(1, Math.min(n, 4)), top = r.pick([2, 5, 9])
    return { clocks: r.ints(n, -top, top), x, k: r.int(1, Math.min(3, Math.floor(n / x))) }
  },
  worst: (n) => ({ clocks: range(0, n).map((i) => ((i * 7919) % 2000001) - 1000000), x: Math.max(1, n >> 3), k: 3 }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Price every window, then try every choice',
      time: 'O(n · x · log x + nᵏ)', space: 'O(n)', growth: false,
      cost: 'Sorting each window costs x log x steps. Then there are about n choices for the first group, n for the second, and so on. Already for k = 4 and 1,000 clocks that is a number with eleven digits.',
      idea: [
        'The price of a window does not depend on what happens elsewhere. So work out all prices first. Sort the window and take the clock in the middle: all others move to its time.',
        'Then choose. The first group can begin at any place that leaves room for the rest. Behind it the same question comes again, with one group less.',
      ],
      right: 'The middle clock of the sorted window is the best meeting point: a step to either side brings at most half of the clocks closer and takes at least half of them farther away. More than `k` groups are never cheaper than `k`, because a group too many can be left as it is. So it is enough to look at all ways to place exactly `k` of them.',
      use: 'For a handful of clocks. It follows the task word by word, which makes it a good judge for the other two.',
      views: { clocks: { type: 'row', label: 'minutes fast' }, prices: { type: 'row', label: 'price of the group that begins there' } },
      *steps({ clocks, x, k }) {
        const n = clocks.length, prices = pricesOf(clocks, x), group = rising(clocks.slice(0, x))
        let best = Infinity, tried = 0
        yield { at: 'prices', say: `Price each window of ${x}. The first, sorted, is ${listed(group)}: ${x === 1 ? 'alone it costs nothing' : `all go to ${show(group[x >> 1])}, for ${prices[0]}`}.`, vars: { x, k }, clocks: { cells: clocks, span: { window: [0, x - 1] }, tone: { now: range(0, x) } }, prices: { cells: prices, tone: { now: [0] } } }
        const choices = []
        const go = (first, left, list) => { if (!left) { choices.push(list); return } for (let i = first; i <= n - left * x; i++) go(i + x, left - 1, [...list, i]) }
        go(0, k, [])
        for (const list of choices.slice(0, 60)) {
          const total = sumOf(list.map((i) => prices[i])), better = total < best
          if (better) best = total
          tried++
          yield { at: 'choose', say: `Begin at ${listed(list)}: ${list.map((i) => prices[i]).join(' + ')}${list.length > 1 ? ` = ${total}` : ''}.${better ? (tried > 1 ? ' That is the best so far.' : '') : total === best ? ' As good, but no better.' : ''}`, vars: { x, k, best }, clocks: { cells: clocks, span: spansOf(list, x), tone: { [better ? 'good' : 'pair']: inside(list, x) } }, prices: { cells: prices, tone: { [better ? 'good' : 'pair']: list } } }
        }
        const firsts = chosen(prices, x, k, n)
        best = sumOf(firsts.map((i) => prices[i]))
        yield { at: 'end', say: `${choices.length === 1 ? 'There was only this one way' : `All ${choices.length} ways are tried`}. The cheapest takes ${pushesOf(best)}.`, vars: { x, k, best }, clocks: { cells: clocks, span: spansOf(firsts, x), tone: { good: inside(firsts, x) } }, prices: { cells: prices, tone: { good: firsts } } }
        return best
      },
      code: {
        python: `
def fewest_pushes(clocks, x, k):
    n, prices = len(clocks), []                  #@ prices
    for first in range(n - x + 1):               #@ prices
        group = sorted(clocks[first:first + x])  #@ prices
        middle = group[x // 2]                   #@ prices
        prices.append(sum(abs(clock - middle) for clock in group))  #@ prices

    def choose(first, left):
        if left == 0:
            return 0
        fewest = float('inf')
        for i in range(first, n - left * x + 1):   #@ choose
            fewest = min(fewest, prices[i] + choose(i + x, left - 1))  #@ choose
        return fewest

    return choose(0, k)                          #@ end
`,
        js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, prices = [];              //@ prices
  for (let first = 0; first + x <= n; first++) {     //@ prices
    const group = clocks.slice(first, first + x).sort((a, b) => a - b);  //@ prices
    const middle = group[x >> 1];                    //@ prices
    let price = 0;                                   //@ prices
    for (const clock of group) price += Math.abs(clock - middle);  //@ prices
    prices.push(price);                              //@ prices
  }
  const choose = (first, left) => {
    if (left === 0) return 0;
    let fewest = Infinity;
    for (let i = first; i <= n - left * x; i++) {    //@ choose
      fewest = Math.min(fewest, prices[i] + choose(i + x, left - 1));  //@ choose
    }
    return fewest;
  };
  return choose(0, k);                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long fewestPushes(int[] clocks, int x, int k) {
    long[] prices = new long[clocks.length - x + 1]; //@ prices
    for (int first = 0; first < prices.length; first++) {  //@ prices
      int[] group = Arrays.copyOfRange(clocks, first, first + x);  //@ prices
      Arrays.sort(group);                            //@ prices
      int middle = group[x / 2];                     //@ prices
      for (int clock : group) prices[first] += Math.abs(clock - middle);  //@ prices
    }
    return choose(prices, clocks.length, x, 0, k);   //@ end
  }

  static long choose(long[] prices, int n, int x, int first, int left) {
    if (left == 0) return 0;
    long fewest = Long.MAX_VALUE;
    for (int i = first; i <= n - left * x; i++) {    //@ choose
      fewest = Math.min(fewest, prices[i] + choose(prices, n, x, i + x, left - 1));  //@ choose
    }
    return fewest;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

long long choose(const vector<long long>& prices, int n, int x, int first, int left) {
  if (left == 0) return 0;
  long long fewest = LLONG_MAX;
  for (int i = first; i <= n - left * x; i++) {      //@ choose
    fewest = min(fewest, prices[i] + choose(prices, n, x, i + x, left - 1));  //@ choose
  }
  return fewest;
}

long long fewestPushes(const vector<int>& clocks, int x, int k) {
  int n = clocks.size();                             //@ prices
  vector<long long> prices;                          //@ prices
  for (int first = 0; first + x <= n; first++) {     //@ prices
    vector<int> group(clocks.begin() + first, clocks.begin() + first + x);  //@ prices
    sort(group.begin(), group.end());                //@ prices
    long long price = 0;                             //@ prices
    for (int clock : group) price += abs(clock - group[x / 2]);  //@ prices
    prices.push_back(price);                         //@ prices
  }
  return choose(prices, n, x, 0, k);                 //@ end
}
`,
      },
    },
    {
      id: 'sort-and-table',
      name: 'Choose the groups with a table',
      time: 'O(n · x · log x + n · k)', space: 'O(n)', growth: false,
      cost: 'The choice now takes one cell for each clock and each number of groups, at most 1.5 million cells. What is left is the sorting: 87,501 windows of 12,500 clocks are a billion clocks to sort.',
      idea: [
        'Whoever tries all choices solves the same small question again and again: the cheapest way to have `j` groups among the first clocks. Write each of these answers down once.',
        'For the first `end` clocks there are two cases. The last of them is in no group, then the answer is the one for `end − 1`. Or the last group ends with it, then it costs the price of this group plus the best for `j − 1` groups among the first `end − x` clocks.',
      ],
      right: 'If the last clock is in a group, that group is the last one and covers exactly the last `x` clocks. All others lie among the first `end − x`, so they cannot overlap it, and they should be as cheap as possible. The two cases cover everything, and both look only at cells that are filled already.',
      use: 'When the windows are small, say up to a hundred clocks. Then sorting each one costs little, and the code is short.',
      views: { clocks: { type: 'row', label: 'minutes fast' }, table: { type: 'grid', look: 'table', label: 'best among the first … clocks' } },
      *steps({ clocks, x, k }) {
        const n = clocks.length, all = pricesOf(clocks, x), prices = []
        for (let first = 0; first + x <= n; first++) {
          const group = clocks.slice(first, first + x)
          prices.push(all[first])
          yield { at: 'prices', say: `${listed(group)} ${x === 1 ? 'is alone' : `meet at ${show(rising(group)[x >> 1])}`}: ${pushesOf(all[first])}.`, vars: { x, k }, clocks: { cells: clocks, span: { window: [first, first + x - 1] }, tone: { now: range(first, first + x) } }, table: tableOf(n, x, k, prices, [], { now: [[0, first]] }) }
        }
        return yield* retold(fill(clocks, x, k, prices, {}))
      },
      code: {
        python: `
def fewest_pushes(clocks, x, k):
    n, prices = len(clocks), []                  #@ prices
    for first in range(n - x + 1):               #@ prices
        group = sorted(clocks[first:first + x])  #@ prices
        middle = group[x // 2]                   #@ prices
        prices.append(sum(abs(clock - middle) for clock in group))  #@ prices
    best = [0] * (n + 1)                         #@ table
    for _ in range(k):                           #@ table
        row = [float('inf')] * (n + 1)           #@ table
        for end in range(x, n + 1):              #@ cell
            row[end] = min(row[end - 1], best[end - x] + prices[end - x])  #@ cell
        best = row
    return best[n]                               #@ end
`,
        js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, prices = [];              //@ prices
  for (let first = 0; first + x <= n; first++) {     //@ prices
    const group = clocks.slice(first, first + x).sort((a, b) => a - b);  //@ prices
    const middle = group[x >> 1];                    //@ prices
    let price = 0;                                   //@ prices
    for (const clock of group) price += Math.abs(clock - middle);  //@ prices
    prices.push(price);                              //@ prices
  }
  let best = new Array(n + 1).fill(0);               //@ table
  for (let j = 0; j < k; j++) {                      //@ table
    const row = new Array(n + 1).fill(Infinity);     //@ table
    for (let end = x; end <= n; end++) {             //@ cell
      row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
    }
    best = row;
  }
  return best[n];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long fewestPushes(int[] clocks, int x, int k) {
    int n = clocks.length;                           //@ prices
    long[] prices = new long[n - x + 1];             //@ prices
    for (int first = 0; first + x <= n; first++) {   //@ prices
      int[] group = Arrays.copyOfRange(clocks, first, first + x);  //@ prices
      Arrays.sort(group);                            //@ prices
      int middle = group[x / 2];                     //@ prices
      for (int clock : group) prices[first] += Math.abs(clock - middle);  //@ prices
    }
    long[] best = new long[n + 1];                   //@ table
    for (int j = 0; j < k; j++) {                    //@ table
      long[] row = new long[n + 1];                  //@ table
      Arrays.fill(row, Long.MAX_VALUE / 2);          //@ table
      for (int end = x; end <= n; end++) {           //@ cell
        row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
      }
      best = row;
    }
    return best[n];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestPushes(const vector<int>& clocks, int x, int k) {
  int n = clocks.size();                             //@ prices
  vector<long long> prices;                          //@ prices
  for (int first = 0; first + x <= n; first++) {     //@ prices
    vector<int> group(clocks.begin() + first, clocks.begin() + first + x);  //@ prices
    sort(group.begin(), group.end());                //@ prices
    long long price = 0;                             //@ prices
    for (int clock : group) price += abs(clock - group[x / 2]);  //@ prices
    prices.push_back(price);                         //@ prices
  }
  vector<long long> best(n + 1, 0);                  //@ table
  for (int j = 0; j < k; j++) {                      //@ table
    vector<long long> row(n + 1, LLONG_MAX / 2);     //@ table
    for (int end = x; end <= n; end++) {             //@ cell
      row[end] = min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
    }
    best = row;
  }
  return best[n];                                    //@ end
}
`,
      },
    },
    {
      id: 'heaps-and-table',
      name: 'Two heaps for the prices, then the table',
      time: 'O(n · (log n + k))', space: 'O(n)', growth: false,
      cost: 'Each clock goes into a heap at most three times and out again as often, about 17 steps each time. The table adds at most 15 cells per clock. Together that is a few million steps.',
      idea: [
        'Sorting throws away what the last window knew. Keep it: the smaller half of the window in one heap with its largest on top, the larger half in another with its smallest on top. Next to each heap stands the sum of its half.',
        'The price is the larger sum without the smaller one. For every clock that comes in, at most two clocks cross the border between the heaps, and the sums follow. The clock that leaves is taken off its sum at once. In the heap it may stay until it comes to the top.',
        'With all prices at hand, the table chooses the groups as before.',
      ],
      right: [
        'Every clock above the middle needs its distance from the middle, and every one below it too. Add that up, and the middle itself cancels out: it is taken off as often as it is added. What is left is the difference of the two sums. With an odd x the middle clock lies in the smaller half without costing anything, so it is added once more.',
        'A new clock goes to the smaller half first, and the largest from there moves over. So no clock in the smaller half is above one in the larger half, and the tops are the border. Clocks that have left are thrown away before a top is used, so they never count as the border.',
      ],
      use: 'When both numbers are large. The two parts also work alone: the heaps for prices of moving windows, the table for any k separate windows whose prices are known.',
      views: { clocks: { type: 'row', label: 'minutes fast' }, halves: { type: 'row', label: 'the window in its two halves', index: false }, table: { type: 'grid', look: 'table', label: 'best among the first … clocks' } },
      *steps({ clocks, x, k }) {
        const n = clocks.length, all = pricesOf(clocks, x), prices = []
        for (let i = 0; i < n; i++) {
          const first = i - x + 1, window = rising(clocks.slice(Math.max(0, first), i + 1)), low = (window.length + 1) >> 1, full = first >= 0
          const small = sumOf(window.slice(0, low)), large = sumOf(window.slice(low)), odd = x % 2 === 1
          if (full) prices.push(all[first])
          const halves = { cells: window, tone: { pair: range(0, low), now: range(low, window.length) }, span: { smaller: [0, low - 1], ...(window.length > low ? { larger: [low, window.length - 1] } : {}) } }
          yield { at: ['come', ...(full ? ['price'] : [])], say: `${show(clocks[i])} comes in${i >= x ? `, ${show(clocks[i - x])} goes out` : ''}. ${full ? `Larger ${show(large)}, smaller ${show(small)}${odd ? `, middle ${show(window[low - 1])}` : ''}: ${show(large)} − ${small < 0 ? `(${show(small)})` : small}${odd ? ` + ${window[low - 1] < 0 ? `(${show(window[low - 1])})` : window[low - 1]}` : ''} = ${pushesOf(all[first])}.` : `The window has ${window.length} of ${clocksOf(x)}.`}`, vars: { x, k }, clocks: { cells: clocks, span: { window: [Math.max(0, first), i] }, tone: { now: [i], ...(i >= x ? { bad: [i - x], gone: range(0, i - x) } : {}) } }, halves, table: tableOf(n, x, k, prices, [], full ? { now: [[0, first]] } : {}) }
        }
        return yield* retold(fill(clocks, x, k, prices, { halves: { cells: rising(clocks.slice(n - x)) } }))
      },
      code: {
        python: `
from heapq import heappop, heappush, heappushpop

def fewest_pushes(clocks, x, k):
    n, low, high, prices = len(clocks), [], [], []
    in_low = [False] * n
    low_sum = high_sum = low_many = 0
    for i, clock in enumerate(clocks):
        if i >= x:                               #@ come
            if in_low[i - x]:
                low_sum -= clocks[i - x]
                low_many -= 1
            else:
                high_sum -= clocks[i - x]
        clean(low, i - x)                        #@ come
        minus, place = heappushpop(low, (-clock, i))   #@ come
        in_low[i] = True                         #@ come
        in_low[place] = False                    #@ come
        low_sum += clock + minus                 #@ come
        high_sum -= minus                        #@ come
        heappush(high, (-minus, place))          #@ come
        if low_many < (min(i + 1, x) + 1) // 2:  #@ come
            clean(high, i - x)
            down, place = heappop(high)
            heappush(low, (-down, place))
            in_low[place] = True
            low_sum += down
            high_sum -= down
            low_many += 1
        if i >= x - 1:
            clean(low, i - x)                    #@ price
            middle = -low[0][0] if x % 2 else 0  #@ price
            prices.append(high_sum - low_sum + middle)   #@ price
    best = [0] * (n + 1)                         #@ table
    for _ in range(k):                           #@ table
        row = [float('inf')] * (n + 1)           #@ table
        for end in range(x, n + 1):              #@ cell
            row[end] = min(row[end - 1], best[end - x] + prices[end - x])  #@ cell
        best = row
    return best[n]                               #@ end

def clean(heap, old):
    while heap and heap[0][1] <= old:
        heappop(heap)
`,
        js: `
// An entry is one number, (clock + 1,000,000) · n + place.
// The smaller half stores it with a minus, so that its largest is on top.
const SHIFT = 1000000;

function fewestPushes(clocks, x, k) {
  const n = clocks.length, low = [], high = [], prices = [];
  const inLow = new Array(n).fill(false);
  let lowSum = 0, highSum = 0, lowMany = 0;
  const clean = (heap, old) => {
    while (heap.length && Math.abs(heap[0]) % n <= old) take(heap);
  };
  for (let i = 0; i < n; i++) {
    if (i >= x) {                                    //@ come
      if (inLow[i - x]) { lowSum -= clocks[i - x]; lowMany--; }
      else highSum -= clocks[i - x];
    }
    clean(low, i - x);                               //@ come
    put(low, -((clocks[i] + SHIFT) * n + i));        //@ come
    const up = -take(low), place = up % n;           //@ come
    inLow[i] = true;                                 //@ come
    inLow[place] = false;                            //@ come
    lowSum += clocks[i] - clocks[place];             //@ come
    highSum += clocks[place];                        //@ come
    put(high, up);                                   //@ come
    if (lowMany < (Math.min(i + 1, x) + 1) >> 1) {   //@ come
      clean(high, i - x);
      const down = take(high), at = down % n;
      put(low, -down);
      inLow[at] = true;
      lowSum += clocks[at];
      highSum -= clocks[at];
      lowMany++;
    }
    if (i < x - 1) continue;
    clean(low, i - x);                               //@ price
    const middle = x % 2 ? clocks[-low[0] % n] : 0;  //@ price
    prices.push(highSum - lowSum + middle);          //@ price
  }
  let best = new Array(n + 1).fill(0);               //@ table
  for (let j = 0; j < k; j++) {                      //@ table
    const row = new Array(n + 1).fill(Infinity);     //@ table
    for (let end = x; end <= n; end++) {             //@ cell
      row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
    }
    best = row;
  }
  return best[n];                                    //@ end
}

function put(heap, entry) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] > entry) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = entry;
}

function take(heap) {
  const top = heap[0], entry = heap.pop(), size = heap.length;
  if (size === 0) return top;
  let i = 0;
  for (let kid = 1; kid < size; kid = 2 * i + 1) {
    if (kid + 1 < size && heap[kid + 1] < heap[kid]) kid++;
    if (heap[kid] >= entry) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = entry;
  return top;
}
`,
        java: `
import java.util.Arrays;
import java.util.PriorityQueue;

class Solution {
  static long fewestPushes(int[] clocks, int x, int k) {
    int n = clocks.length, lowMany = 0;
    // Both heaps hold places, the minutes are looked up
    PriorityQueue<Integer> low = new PriorityQueue<>((a, b) -> clocks[b] - clocks[a]);
    PriorityQueue<Integer> high = new PriorityQueue<>((a, b) -> clocks[a] - clocks[b]);
    boolean[] inLow = new boolean[n];
    long[] prices = new long[n - x + 1];
    long lowSum = 0, highSum = 0;
    for (int i = 0; i < n; i++) {
      if (i >= x) {                                  //@ come
        if (inLow[i - x]) { lowSum -= clocks[i - x]; lowMany--; }
        else highSum -= clocks[i - x];
      }
      clean(low, i - x);                             //@ come
      low.add(i);                                    //@ come
      int up = low.poll();                           //@ come
      inLow[i] = true;                               //@ come
      inLow[up] = false;                             //@ come
      lowSum += clocks[i] - clocks[up];              //@ come
      highSum += clocks[up];                         //@ come
      high.add(up);                                  //@ come
      if (lowMany < (Math.min(i + 1, x) + 1) / 2) {  //@ come
        clean(high, i - x);
        int down = high.poll();
        low.add(down);
        inLow[down] = true;
        lowSum += clocks[down];
        highSum -= clocks[down];
        lowMany++;
      }
      if (i < x - 1) continue;
      clean(low, i - x);                             //@ price
      int middle = x % 2 == 1 ? clocks[low.peek()] : 0;  //@ price
      prices[i - x + 1] = highSum - lowSum + middle; //@ price
    }
    long[] best = new long[n + 1];                   //@ table
    for (int j = 0; j < k; j++) {                    //@ table
      long[] row = new long[n + 1];                  //@ table
      Arrays.fill(row, Long.MAX_VALUE / 2);          //@ table
      for (int end = x; end <= n; end++) {           //@ cell
        row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
      }
      best = row;
    }
    return best[n];                                  //@ end
  }

  static void clean(PriorityQueue<Integer> heap, int old) {
    while (!heap.isEmpty() && heap.peek() <= old) heap.poll();
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Heap = priority_queue<pair<int, int>>;

void clean(Heap& heap, int old) {
  while (!heap.empty() && heap.top().second <= old) heap.pop();
}

long long fewestPushes(const vector<int>& clocks, int x, int k) {
  int n = clocks.size(), lowMany = 0;
  Heap low, high;  // high holds the minutes with the other sign
  vector<bool> inLow(n, false);
  vector<long long> prices;
  long long lowSum = 0, highSum = 0;
  for (int i = 0; i < n; i++) {
    if (i >= x) {                                    //@ come
      if (inLow[i - x]) { lowSum -= clocks[i - x]; lowMany--; }
      else highSum -= clocks[i - x];
    }
    clean(low, i - x);                               //@ come
    low.push({clocks[i], i});                        //@ come
    int up = low.top().second;                       //@ come
    low.pop();                                       //@ come
    inLow[i] = true;                                 //@ come
    inLow[up] = false;                               //@ come
    lowSum += clocks[i] - clocks[up];                //@ come
    highSum += clocks[up];                           //@ come
    high.push({-clocks[up], up});                    //@ come
    if (lowMany < (min(i + 1, x) + 1) / 2) {         //@ come
      clean(high, i - x);
      int down = high.top().second;
      high.pop();
      low.push({clocks[down], down});
      inLow[down] = true;
      lowSum += clocks[down];
      highSum -= clocks[down];
      lowMany++;
    }
    if (i < x - 1) continue;
    clean(low, i - x);                               //@ price
    int middle = x % 2 ? low.top().first : 0;        //@ price
    prices.push_back(highSum - lowSum + middle);     //@ price
  }
  vector<long long> best(n + 1, 0);                  //@ table
  for (int j = 0; j < k; j++) {                      //@ table
    vector<long long> row(n + 1, LLONG_MAX / 2);     //@ table
    for (int end = x; end <= n; end++) {             //@ cell
      row[end] = min(row[end - 1], best[end - x] + prices[end - x]);  //@ cell
    }
    best = row;
  }
  return best[n];                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the cheapest window first',
      js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, prices = [];
  for (let first = 0; first + x <= n; first++) {
    const group = clocks.slice(first, first + x).sort((a, b) => a - b), middle = group[x >> 1];
    prices.push(group.reduce((sum, clock) => sum + Math.abs(clock - middle), 0));
  }
  const taken = [];
  let total = 0;
  for (let round = 0; round < k; round++) {
    let best = -1;
    for (let i = 0; i < prices.length; i++) {
      if (taken.some((t) => Math.abs(t - i) < x)) continue;
      if (best < 0 || prices[i] < prices[best]) best = i;
    }
    if (best < 0) return -1;
    taken.push(best);
    total += prices[best];
  }
  return total;
}
`,
    },
    {
      name: 'Adds the cheapest windows, even if they overlap',
      js: `
function fewestPushes(clocks, x, k) {
  const prices = [];
  for (let first = 0; first + x <= clocks.length; first++) {
    const group = clocks.slice(first, first + x).sort((a, b) => a - b), middle = group[x >> 1];
    prices.push(group.reduce((sum, clock) => sum + Math.abs(clock - middle), 0));
  }
  return prices.sort((a, b) => a - b).slice(0, k).reduce((sum, price) => sum + price, 0);
}
`,
    },
    {
      name: 'Meets at the average',
      js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, prices = [];
  for (let first = 0; first + x <= n; first++) {
    const group = clocks.slice(first, first + x);
    const meet = Math.round(group.reduce((sum, clock) => sum + clock, 0) / x);
    prices.push(group.reduce((sum, clock) => sum + Math.abs(clock - meet), 0));
  }
  let best = new Array(n + 1).fill(0);
  for (let j = 0; j < k; j++) {
    const row = new Array(n + 1).fill(Infinity);
    for (let end = x; end <= n; end++) row[end] = Math.min(row[end - 1], best[end - x] + prices[end - x]);
    best = row;
  }
  return best[n];
}
`,
    },
    {
      name: 'Leaves a clock between two groups',
      js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, prices = [];
  for (let first = 0; first + x <= n; first++) {
    const group = clocks.slice(first, first + x).sort((a, b) => a - b), middle = group[x >> 1];
    prices.push(group.reduce((sum, clock) => sum + Math.abs(clock - middle), 0));
  }
  let best = new Array(n + 1).fill(0);
  for (let j = 0; j < k; j++) {
    const row = new Array(n + 1).fill(Infinity);
    for (let end = x; end <= n; end++) row[end] = Math.min(row[end - 1], best[Math.max(0, end - x - 1)] + prices[end - x]);
    best = row;
  }
  return best[n] === Infinity ? -1 : best[n];
}
`,
    },
    {
      name: 'Cuts the row into blocks',
      js: `
function fewestPushes(clocks, x, k) {
  const prices = [];
  for (let first = 0; first + x <= clocks.length; first += x) {
    const group = clocks.slice(first, first + x).sort((a, b) => a - b), middle = group[x >> 1];
    prices.push(group.reduce((sum, clock) => sum + Math.abs(clock - middle), 0));
  }
  return prices.sort((a, b) => a - b).slice(0, k).reduce((sum, price) => sum + price, 0);
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function fewestPushes(clocks, x, k) {
  const n = clocks.length, sorted = clocks.map((clock, i) => [clock, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const rank = new Array(n), many = new Array(n + 1).fill(0), sums = new Array(n + 1).fill(0), prices = [];
  sorted.forEach((entry, i) => { rank[entry[1]] = i + 1; });
  const change = (i, by) => {
    for (let r = rank[i]; r <= n; r += r & -r) {
      many[r] += by;
      sums[r] += by * clocks[i];
    }
  };
  const smallest = (count) => {
    let place = 0, left = count, sum = 0;
    for (let step = 1 << 17; step > 0; step >>= 1) {
      if (place + step > n || many[place + step] > left) continue;
      place += step;
      left -= many[place];
      sum += sums[place];
    }
    return sum;
  };
  let total = 0;
  for (let i = 0; i < n; i++) {
    change(i, 1);
    total += clocks[i];
    if (i >= x) {
      change(i - x, -1);
      total -= clocks[i - x];
    }
    if (i >= x - 1) prices.push((total - smallest(x - (x >> 1)) - smallest(x >> 1)) | 0);
  }
  let best = new Array(n + 1).fill(0);
  for (let j = 0; j < k; j++) {
    const row = new Array(n + 1).fill(Infinity);
    for (let end = x; end <= n; end++) row[end] = Math.min(row[end - 1], (best[end - x] + prices[end - x]) | 0);
    best = row;
  }
  return best[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the cheapest window first', text: 'A cheap window blocks all windows that share a clock with it, on both sides. Two that are a little dearer but fit side by side can beat it together. That is why the choice needs a table and not a sorted list of prices.', wrong: 'Takes the cheapest window first', shows: { clocks: [9, -2, 0, 0, -1, 1, -3, 8], x: 3, k: 2 } },
    { title: 'Meeting at the average', text: 'The average makes the squares of the distances small, not the distances. A single clock that is far off drags it away from where most of the others stand.', wrong: 'Meets at the average', shows: { clocks: [0, 0, 12, 0, 1], x: 5, k: 1 } },
    { title: 'Treating groups that touch as one', text: 'Four equal clocks are two groups of two. In the table this means to look at `end − x` and not one cell further left: the group before may end right where this one begins.', wrong: 'Leaves a clock between two groups', shows: { clocks: [7, 1, 1, 1, 1, 9], x: 2, k: 2 } },
    { title: 'Writing the new line over the old one', text: 'The line for `j` groups needs the line for `j − 1` groups at a place `x` cells to the left. If both share one list and it is filled from the left, that cell has been changed already, and a clock can be used for too many groups. Keep two lists.' },
  ],
  questions: [
    { q: 'Why is exactly k enough, if the task says at least k?', a: 'Every choice with more groups contains one with exactly k. Leave out the pushes for the others, and it only gets cheaper or stays the same.' },
    { q: 'How do I find out which groups were chosen?', a: 'Keep all lines of the table. Begin in the last cell. If the cell to its left has the same number, go there. Otherwise a group ends here: note it, go up one line and x cells to the left.' },
    { q: 'What would I do if k could be large as well?', a: 'With k up to n / x the table grows to n · k cells. The best total for k groups bends only one way as k grows, so a trick helps: give every group a fixed bonus, choose freely with one line, and find by halving the bonus that leads to k groups.' },
    { q: 'Can the prices be found without heaps?', a: 'Yes. Sort all clocks once and give each its rank. Two Fenwick trees over the ranks, one with counts and one with sums, give the sum of the smaller half with a walk of 17 steps.' },
  ],
  related: ['cost-to-even-out-every-window', 'three-separate-windows-with-the-largest-sum', 'middle-of-every-window', 'cut-a-row-into-pieces-pay-the-largest-of-each'],
}

// The marks of the table part: two of its lines belong to the first step only
function* retold(steps) {
  for (let step = steps.next(); ; step = steps.next()) {
    if (step.done) return step.value
    yield { ...step.value, at: [step.value.at].flat().flatMap((mark) => (mark === 'begin table' ? ['table'] : [mark])) }
  }
}
