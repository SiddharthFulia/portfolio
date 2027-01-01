const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const num = (x, places = 2) => `${+x.toFixed(places) || 0}`.replace('-', '−')
const days = (n) => (n === 1 ? '1 day' : `${n} days`)
const sumOf = (list, a, b) => list.slice(a, b).reduce((s, x) => s + x, 0)

export default {
  rank: 8009,
  title: 'Stretch with the best average',
  known: ['binary search on the answer'],
  also: ['maximum average subarray of length at least k', 'largest mean of a contiguous part', 'maximum density segment'],
  level: 'hard',
  sections: ['sliding-window', 'arrays'],
  parts: { 'binary-search': 'with-decimals', arrays: 'best-subarray' },
  tags: ['binary search', 'prefix sums'],
  topics: ['searching', 'arrays'],
  about: 'Of all stretches with at least k values, find the best average. A longer stretch can beat every one of exactly k.',

  task: [
    'A bakery writes down what it earns each day. `profits` holds these amounts, and a loss is a negative number. For a loan the bank wants to see the best average per day over some days in a row, and there must be at least `k` of them.',
    'The bakery may choose where this stretch begins and how long it is, as long as it has `k` days or more. Return the largest average it can show.',
    'The answer can have decimals. It is right when it is off by no more than a millionth, or by a millionth part of its own size when that is larger than 1.',
  ],
  call: {
    name: 'bestAverage',
    takes: {
      profits: { type: 'int[]', label: 'Profit of each day', min: -10000, max: 10000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Fewest days, k', min: 1, max: 100000, most: 8 },
    },
    gives: 'double',
    valid: ({ profits, k }) => (k <= profits.length ? undefined : `Fewest days: there are only ${days(profits.length)} in the list.`),
  },
  examples: [
    { in: { profits: [5, 1, 9, 3, 2, 8], k: 3 }, out: 5.5, why: 'The last four days make 22, which is 5.5 a day. The best three days in a row, 5, 1 and 9, only reach 5.' },
    { in: { profits: [-2, -6, -5, -1], k: 2 }, out: -3, why: 'Every stretch loses money. The last two days lose 6 together, 3 a day, and nothing is better than that.' },
    { in: { profits: [1, 4, 4, 0, 3], k: 1 }, out: 4, why: 'One day is enough here, so it is the best single day.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'On the first day alone 100,000 stretches begin. All days together make about 5 billion.' },
    { is: 'Profits from -10,000 to 10,000', so: 'The average lies between the worst and the best day. So you know where to search before you begin.' },
    { is: 'k from 1 to 100,000, never more than there are days', so: 'A short stretch and nearly the whole list have to be handled by the same code.' },
  ],
  hints: [
    'Somebody claims that the bakery can show an average of 7. Is there a quicker way to check this one claim than to find the best average?',
    'Take 7 away from every day. What does an average of at least 7 mean for the sum of what is left?',
    'You look for a stretch of at least k days whose sum is not below 0. Running totals help: for each last day you want the lowest total that lies at least k days back.',
  ],
  asks: {
    views: { profits: { type: 'row', label: 'profits' } },
    *steps({ profits, k }) {
      const draw = (say, tone = {}, span) => ({ say, vars: { k }, profits: { cells: profits, tone, span: span ?? {} } })
      yield draw('Six days of a bakery. On the second day it earned almost nothing.')
      yield draw('k = 3: at least three days in a row. The single 9 is too short.', { bad: [2] })
      yield draw('Three days: 5 + 1 + 9 = 15, divided by 3 that is 5. No other three are better.', { pair: [0, 1, 2] }, { '5 a day': [0, 2] })
      yield draw('All six days earn the most, 28 together. But that is only 4.67 a day.', { bad: range(0, 6) }, { '4.67 a day': [0, 5] })
      yield draw('Four days are allowed too: 9 + 3 + 2 + 8 = 22, and 22 / 4 = 5.5. That is the best average.', { good: [2, 3, 4, 5] }, { '5.5 a day': [2, 5] })
    },
  },
  hidden: [
    { name: 'A single day', in: { profits: [-3], k: 1 }, breaks: 'Beginning with a best average of 0. The only stretch there is loses 3.', catches: ['Begins with a best average of 0'] },
    { name: 'All days are needed', in: { profits: [4, -1, 6, 2], k: 4 }, breaks: 'A window that stops one day too early. Only the whole list has four days, 11 / 4 = 2.75.', catches: ['Lets in a stretch of k − 1 days'] },
    { name: 'A weak day in the middle', in: { profits: [1, 5, 5, 0, 5, 5, 1], k: 3 }, breaks: 'Stopping at the best three days, 11 / 3 = 3.67. The five days in the middle make 4 a day, although one of them earns nothing.', catches: ['Tries only stretches of exactly k days', 'Takes the stretch with the largest sum', 'Adds days only while the average grows'] },
    { name: 'Two good days with a gap', in: { profits: [1, 7, 1, 7, 1], k: 2 }, breaks: 'Growing the best two days by neighbours that help. Both neighbours are weak, but behind one of them stands another 7.', catches: ['Adds days only while the average grows'] },
    { name: 'Largest profit and loss', in: { profits: [10000, -10000, 10000], k: 2 }, breaks: 'Two days always cancel out here. Only all three leave something over, 10,000 / 3.', catches: ['Tries only stretches of exactly k days'] },
    { name: 'Largest size, k is small', size: 100000, make: 'random', breaks: 'Trying every stretch from every day, 5 billion of them, although k is small.', catches: ['every-stretch'] },
    { name: 'Largest size, k is a third of it', size: 100000, make: (r, n) => ({ profits: r.ints(n, -10000, 10000), k: Math.floor(n / 3) }), breaks: 'Trying all lengths from k to 2k. That is quick for a small k, here it makes more than a billion sums.', catches: ['every-stretch', 'up-to-twice-k'] },
    { name: 'Largest size, better every day', size: 100000, make: (r, n) => ({ profits: range(0, n).map((i) => Math.floor(i / 5) - 10000), k: n >> 1 }), want: ({ profits, k }) => sumOf(profits, profits.length - k, profits.length) / k, breaks: 'A search that stops before it has seen the end. The last half of the days is the best stretch.', catches: ['every-stretch', 'up-to-twice-k'] },
    { name: 'Largest size, one more or one less', size: 100000, make: 'worst', want: ({ k }) => 1 / k, breaks: 'Ending the halving too early. Profit and loss of 1 take turns, and the best average is as small as 0.00003.', catches: ['every-stretch', 'up-to-twice-k', 'Stops halving too early'] },
    { name: 'Largest size, all days needed', size: 100000, make: (r, n) => ({ profits: r.ints(n, -10000, 10000), k: n }), want: ({ profits }) => sumOf(profits, 0, profits.length) / profits.length, breaks: 'Starting from days that leave no room for k more. Only one stretch has all 100,000 days, and it begins on the very first day.', catches: ['every-stretch', 'up-to-twice-k'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n > 8) return { profits: r.ints(n, -10000, 10000), k: r.int(5, Math.min(12, n)) }
    const high = r.pick([3, 9]), low = r.chance(0.2) ? -1 : high
    return { profits: r.ints(n, -9, low), k: r.int(1, r.chance(0.5) ? n : Math.ceil(n / 2)) }
  },
  // +1 and −1 in turn, and an odd k: no guess above 1 / k can be reached
  worst(n) { return { profits: range(0, n).map((i) => (i % 2 ? -1 : 1)), k: Math.floor(n / 6) * 2 + 1 } },

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try every stretch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each of the n days a stretch can reach to each later day. For 100,000 days that is 5 billion sums, each made from the one before by one addition.',
      idea: [
        'Take each day as the first one. Add the following days one by one, and as soon as there are k or more, divide the sum by their number. Remember the largest result.',
      ],
      right: 'Every stretch has a first and a last day, and every such pair is tried. All allowed ones are compared, and those with fewer than k days are left out. So the largest average among them is found.',
      use: 'For lists of up to a few thousand days, and to check the quicker ways against.',
      views: { profits: { type: 'row', label: 'profits' } },
      *steps({ profits, k }) {
        const n = profits.length
        let best = -Infinity
        yield { at: 'begin', say: `Take each day as the first one, and add days as long as there are any. From ${days(k)} on it counts.`, vars: { k }, profits: { cells: profits } }
        for (let start = 0; start < n; start++) {
          const found = []
          let sum = 0, end = -1
          for (let i = start; i < n; i++) { sum += profits[i]; const many = i - start + 1; if (many >= k) { found.push([many, sum / many]); if (sum / many > best) { best = sum / many; end = i } } }
          if (!found.length) { yield { at: 'add', say: `From day ${start} on there are fewer than ${days(k)}. Nothing counts any more.`, vars: { k, best: num(best) }, profits: { cells: profits, at: { start }, tone: { gone: range(0, start) }, span: {} } }; break }
          const [many, top] = found.reduce((a, b) => (b[1] > a[1] ? b : a)), list = found.map(([m, a]) => `${m} days ${num(a)}`).join(', ').replace(/^1 days/, '1 day')
          yield { at: ['add', 'divide', ...(end >= 0 ? ['better'] : [])], say: `From day ${start}: ${found.length < 5 ? list : `${found.length} lengths, the best is ${num(top)} with ${days(many)}`}. ${end >= 0 ? `${num(best)} is the best so far.` : `The best stays ${num(best)}.`}`, vars: { k, start, best: num(best) }, profits: { cells: profits, at: { start }, tone: { gone: range(0, start), [end >= 0 ? 'good' : 'now']: range(start, start + many) }, span: { [`${num(top)} a day`]: [start, start + many - 1] } } }
        }
        yield { at: 'done', say: `All stretches of at least ${days(k)} are compared. The best average is ${num(best)}.`, vars: { k, best: num(best) }, profits: { cells: profits, tone: {}, span: {} } }
        return best
      },
      code: {
        python: `
def best_average(profits, k):
    best = float("-inf")                       #@ begin
    for start in range(len(profits)):
        total = 0
        for end in range(start, len(profits)):
            total += profits[end]              #@ add
            many = end - start + 1
            if many >= k and total / many > best:   #@ divide
                best = total / many            #@ better
    return best                                #@ done
`,
        js: `
function bestAverage(profits, k) {
  let best = -Infinity;                        //@ begin
  for (let start = 0; start < profits.length; start++) {
    let total = 0;
    for (let end = start; end < profits.length; end++) {
      total += profits[end];                   //@ add
      const many = end - start + 1;
      if (many >= k && total / many > best) {  //@ divide
        best = total / many;                   //@ better
      }
    }
  }
  return best;                                 //@ done
}
`,
        java: `
class Solution {
  static double bestAverage(int[] profits, int k) {
    double best = Double.NEGATIVE_INFINITY;      //@ begin
    for (int start = 0; start < profits.length; start++) {
      double total = 0;
      for (int end = start; end < profits.length; end++) {
        total += profits[end];                   //@ add
        int many = end - start + 1;
        if (many >= k && total / many > best) {  //@ divide
          best = total / many;                   //@ better
        }
      }
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

double bestAverage(const vector<int>& profits, int k) {
  int n = profits.size();
  double best = -1e18;                         //@ begin
  for (int start = 0; start < n; start++) {
    double total = 0;
    for (int end = start; end < n; end++) {
      total += profits[end];                   //@ add
      int many = end - start + 1;
      if (many >= k && total / many > best) {  //@ divide
        best = total / many;                   //@ better
      }
    }
  }
  return best;                                 //@ done
}
`,
      },
    },
    {
      id: 'up-to-twice-k',
      name: 'Try only lengths from k to 2k − 1',
      time: 'O(n · k)', space: 'O(1)',
      growth: false,
      cost: 'From each day at most 2k − 1 others are added. With k = 10 that is 2 million additions for 100,000 days. With k = 33,333 it is billions again.',
      idea: [
        'A stretch of 2k days or more can be cut into two parts with at least k days each. Both parts are allowed themselves.',
        'The average of the whole lies between the averages of the two parts. So one of them is at least as good as the whole. Cut again as long as the part is that long, and you never lose anything.',
        'So lengths from 2k on need not be tried. The loop stays the same, it only ends earlier.',
      ],
      right: 'Let A be the average of the whole stretch. If both parts had an average below A, their sums together would be smaller than A times all days, but together they are exactly that. So one part reaches A. Cutting ends at a part with k to 2k − 1 days that is at least as good, and this one is tried.',
      use: 'When k is small, up to about a hundred. The result is exact, with a single division, and not only close.',
      views: { profits: { type: 'row', label: 'profits' } },
      *steps({ profits, k }) {
        const n = profits.length
        let best = -Infinity
        if (n >= 2 * k) {
          const [a, b, all] = [sumOf(profits, 0, k) / k, sumOf(profits, k, 2 * k) / k, sumOf(profits, 0, 2 * k) / (2 * k)], [x, y] = [num(a), num(b)]
          yield { at: 'begin', say: `Cut ${days(2 * k)} into ${k} and ${k}. Together they reach ${num(all)} a day, the parts ${x} and ${y}. ${a === b ? 'The parts are just as good.' : 'One part is better than the whole.'}`, vars: { k }, profits: { cells: profits, tone: { [a >= b ? 'good' : 'bad']: range(0, k), [a >= b ? 'pair' : 'good']: range(k, 2 * k) }, span: { ...(k > 1 || x !== y ? { [`${x}${x === y ? ' left' : ''}`]: [0, k - 1], [`${y}${x === y ? ' right' : ''}`]: [k, 2 * k - 1] } : {}) } } }
          yield { at: 'begin', say: `That is so for every stretch of ${2 * k} or more. So try only ${k === 1 ? 'single days' : `${k} to ${2 * k - 1} days`} from each start.`, vars: { k }, profits: { cells: profits, tone: {}, span: {} } }
        } else yield { at: 'begin', say: `The list has ${days(n)}, fewer than twice ${k}. So no stretch can be cut into two allowed ones.`, vars: { k }, profits: { cells: profits } }
        for (let start = 0; start < n; start++) {
          const found = [], stop = Math.min(n, start + 2 * k - 1)
          let sum = 0, more = false
          for (let i = start; i < stop; i++) { sum += profits[i]; const many = i - start + 1; if (many >= k) { found.push([many, sum / many]); if (sum / many > best) { best = sum / many; more = true } } }
          if (!found.length) { yield { at: 'add', say: `From day ${start} on fewer than ${days(k)} are left. Nothing counts any more.`, vars: { k, best: num(best) }, profits: { cells: profits, at: { start }, tone: { gone: range(0, start) }, span: {} } }; break }
          const [many, top] = found.reduce((a, b) => (b[1] > a[1] ? b : a))
          yield { at: ['add', 'divide', ...(more ? ['better'] : [])], say: `Day ${start}: ${found.length === 1 ? `${days(found[0][0])} to try` : `${found[0][0]} to ${found.at(-1)[0]} days to try`}, the best is ${num(top)} with ${days(many)}. ${more ? 'That is a new best.' : `The best stays ${num(best)}.`}`, vars: { k, start, stop, best: num(best) }, profits: { cells: profits, at: { start }, tone: { gone: [...range(0, start), ...range(stop, n)], [more ? 'good' : 'now']: range(start, start + many) }, span: { [`${num(top)} a day`]: [start, start + many - 1] } } }
        }
        yield { at: 'done', say: `No day is left to start from. The best average is ${num(best)}.`, vars: { k, best: num(best) }, profits: { cells: profits, tone: {}, span: {} } }
        return best
      },
      code: {
        python: `
def best_average(profits, k):
    best = float("-inf")                       #@ begin
    for start in range(len(profits)):
        total = 0
        stop = min(len(profits), start + 2 * k - 1)
        for end in range(start, stop):
            total += profits[end]              #@ add
            many = end - start + 1
            if many >= k and total / many > best:   #@ divide
                best = total / many            #@ better
    return best                                #@ done
`,
        js: `
function bestAverage(profits, k) {
  let best = -Infinity;                        //@ begin
  for (let start = 0; start < profits.length; start++) {
    const stop = Math.min(profits.length, start + 2 * k - 1);
    let total = 0;
    for (let end = start; end < stop; end++) {
      total += profits[end];                   //@ add
      const many = end - start + 1;
      if (many >= k && total / many > best) {  //@ divide
        best = total / many;                   //@ better
      }
    }
  }
  return best;                                 //@ done
}
`,
        java: `
class Solution {
  static double bestAverage(int[] profits, int k) {
    double best = Double.NEGATIVE_INFINITY;      //@ begin
    for (int start = 0; start < profits.length; start++) {
      int stop = Math.min(profits.length, start + 2 * k - 1);
      double total = 0;
      for (int end = start; end < stop; end++) {
        total += profits[end];                   //@ add
        int many = end - start + 1;
        if (many >= k && total / many > best) {  //@ divide
          best = total / many;                   //@ better
        }
      }
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

double bestAverage(const vector<int>& profits, int k) {
  int n = profits.size();
  double best = -1e18;                         //@ begin
  for (int start = 0; start < n; start++) {
    int stop = min(n, start + 2 * k - 1);
    double total = 0;
    for (int end = start; end < stop; end++) {
      total += profits[end];                   //@ add
      int many = end - start + 1;
      if (many >= k && total / many > best) {  //@ divide
        best = total / many;                   //@ better
      }
    }
  }
  return best;                                 //@ done
}
`,
      },
    },
    {
      id: 'guess-the-average',
      name: 'Guess the average and take it away',
      time: 'O(n · log V)', space: 'O(1)',
      cost: 'V is the range of the profits divided by the accuracy. 40 halvings shrink a range of 20,000 to less than a ten-millionth. Each one is a single walk, so 100,000 days make 4 million steps.',
      idea: [
        'Do not look for the best stretch, guess its average. Is there a stretch of at least k days with an average of `guess` or more? Take the guess away from every day, and the question becomes: is there a stretch whose sum is not below 0?',
        'Keep a running total. The sum of a stretch is the total at its end minus the total before its beginning. So for each last day you want the lowest earlier total that lies at least k days back, and that is one number you carry along.',
        'If the answer is yes, a better average may exist: move `lo` up to the guess. If it is no, move `hi` down. With decimals the two never meet, so halve a fixed number of times and stop.',
      ],
      right: 'A stretch has an average of at least x exactly when its days, each less x, add up to 0 or more. And when an average of x can be reached, so can every smaller one. So the answers are yes up to the best average and no above it, and the halving closes in on this border. In the walk the lowest total leaves the largest sum for each last day, and if even that is below 0, no stretch that ends there will do.',
      use: 'Whenever the largest ratio is asked for and a guess turns it into a question about a sum. The k-th value, the cheapest mean cost and the best price per weight are searched like this.',
      views: { average: { type: 'line', label: 'the best average: between lo and hi' }, less: { type: 'row', label: 'each day less the guess' }, total: { type: 'row', label: 'running total of this', index: false } },
      *steps({ profits, k }) {
        const n = profits.length, none = Array(n).fill('')
        let lo = Math.min(...profits), hi = Math.max(...profits)
        const scale = { from: lo, to: Math.max(hi, lo + 1) }, near = (a, b) => Math.abs(a - b) < 0.02 * (scale.to - scale.from)
        const line = (more = {}) => ({ ...scale, points: [...new Set([lo, hi])], at: near(lo, hi) ? { lo } : { lo, hi }, span: { open: [lo, hi] }, ...more })
        yield { at: 'begin', say: `The average of any stretch lies between the worst day, ${num(lo)}, and the best one, ${num(hi)}.`, vars: { k, lo: num(lo), hi: num(hi) }, average: line(), less: { cells: profits.map((x) => num(x)) }, total: { cells: none } }
        let shown = 0
        for (let round = 0; round < 40; round++) {
          const guess = (lo + hi) / 2, less = profits.map((x) => x - guess), totals = [], cells = less.map((x) => num(x, 1)), walk = round < 2
          let total = 0, early = 0, lowest = 0, from = 0, found = null
          const show = () => totals.map((x) => num(x, 1)).concat(none.slice(totals.length))
          if (walk) yield { at: 'guess', say: `Guess ${num(guess, 3)} and take it away from every day. Is there a stretch of ${days(k)} or more with a sum of 0 or more?`, vars: { k, guess: num(guess, 3) }, average: line({ points: [...new Set([lo, guess, hi])], at: { guess }, tone: { now: [guess] } }), less: { cells, tone: {}, span: {} }, total: { cells: none } }
          for (let i = 0; i < n; i++) {
            total += less[i]
            totals.push(total)
            const before = lowest
            if (i >= k) { early += less[i - k]; if (early < lowest) { lowest = early; from = i - k + 1 } }
            if (i >= k - 1 && total >= lowest) { found = [from, i]; break }
            if (walk && round && i >= k - 1) yield { at: ['add', ...(i >= k ? ['early'] : []), ...(lowest < before ? ['lower'] : []), 'found'], say: `Up to day ${i} the total is ${num(total)}. The lowest one that is ${k} days back is ${num(lowest)}${from ? `, after day ${from - 1}` : ', before the first day'}. ${num(total)} is lower, so no.`, vars: { k, guess: num(guess, 3), total: num(total), lowest: num(lowest) }, less: { cells, tone: { now: range(from, i + 1) }, span: { [`sum ${num(total - lowest)}`]: [from, i] } }, total: { cells: show(), tone: { now: [i], kept: from ? [from - 1] : [] } } }
          }
          const was = { lo, hi }
          if (found) lo = guess; else hi = guess
          const points = [...new Set([was.lo, guess, was.hi])]
          const same = near(was.lo, was.hi)
          if (round < 7 && !same) {
            shown++
            yield { at: [...(walk ? [] : ['guess']), found ? 'yes' : 'no'], say: `${walk ? '' : `Guess ${num(guess, 3)}. `}${found ? `Yes: days ${found[0]} to ${found[1]} add up to ${num(total - lowest, 3)}, which is not below 0. So the best average is ${num(guess, 3)} or more.` : `No stretch of ${days(k)} or more gets there. So the best average is below ${num(guess, 3)}.`}`.replace(/days (\d+) to \1 add/, 'day $1 adds'), vars: { k, lo: num(lo, 3), hi: num(hi, 3) }, average: line({ points, at: { guess }, tone: found ? { good: [guess] } : { bad: [guess] } }), less: { cells, tone: found ? { good: range(found[0], found[1] + 1) } : {}, span: found ? { stretch: found } : {} }, total: { cells: show() } }
          }
        }
        yield { at: 'done', say: `${shown < 40 ? `${shown ? `After ${40 - shown} more rounds` : `After 40 rounds`} lo and hi agree` : 'lo and hi agree'} to more than six decimals. The best average is ${num(lo, 6)}.`, vars: { k, lo: num(lo, 6), hi: num(hi, 6) }, average: line({ points: [lo], at: { lo }, tone: { good: [lo] }, span: {} }), less: { cells: profits.map((x) => num(x)), tone: {}, span: {} }, total: { cells: none } }
        return lo
      },
      code: {
        python: `
def best_average(profits, k):
    lo, hi = min(profits), max(profits)          #@ begin
    for _ in range(40):
        guess = (lo + hi) / 2                    #@ guess
        if can_reach(profits, k, guess):
            lo = guess                           #@ yes
        else:
            hi = guess                           #@ no
    return lo                                    #@ done

def can_reach(profits, k, guess):
    total = early = lowest = 0.0
    for i, profit in enumerate(profits):
        total += profit - guess                  #@ add
        if i >= k:
            early += profits[i - k] - guess      #@ early
            if early < lowest:
                lowest = early                   #@ lower
        if i >= k - 1 and total >= lowest:       #@ found
            return True
    return False
`,
        js: `
function bestAverage(profits, k) {
  let lo = Infinity, hi = -Infinity;               //@ begin
  for (const profit of profits) {
    lo = Math.min(lo, profit);                     //@ begin
    hi = Math.max(hi, profit);                     //@ begin
  }
  for (let round = 0; round < 40; round++) {
    const guess = (lo + hi) / 2;                   //@ guess
    if (canReach(profits, k, guess)) lo = guess;   //@ yes
    else hi = guess;                               //@ no
  }
  return lo;                                       //@ done
}

function canReach(profits, k, guess) {
  let total = 0, early = 0, lowest = 0;
  for (let i = 0; i < profits.length; i++) {
    total += profits[i] - guess;                   //@ add
    if (i >= k) {
      early += profits[i - k] - guess;             //@ early
      if (early < lowest) lowest = early;          //@ lower
    }
    if (i >= k - 1 && total >= lowest) return true;   //@ found
  }
  return false;
}
`,
        java: `
class Solution {
  static double bestAverage(int[] profits, int k) {
    double lo = 10000, hi = -10000;                  //@ begin
    for (int profit : profits) {
      lo = Math.min(lo, profit);                     //@ begin
      hi = Math.max(hi, profit);                     //@ begin
    }
    for (int round = 0; round < 40; round++) {
      double guess = (lo + hi) / 2;                  //@ guess
      if (canReach(profits, k, guess)) lo = guess;   //@ yes
      else hi = guess;                               //@ no
    }
    return lo;                                       //@ done
  }

  static boolean canReach(int[] profits, int k, double guess) {
    double total = 0, early = 0, lowest = 0;
    for (int i = 0; i < profits.length; i++) {
      total += profits[i] - guess;                   //@ add
      if (i >= k) {
        early += profits[i - k] - guess;             //@ early
        if (early < lowest) lowest = early;          //@ lower
      }
      if (i >= k - 1 && total >= lowest) return true;   //@ found
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canReach(const vector<int>& profits, int k, double guess) {
  double total = 0, early = 0, lowest = 0;
  for (int i = 0; i < (int)profits.size(); i++) {
    total += profits[i] - guess;                   //@ add
    if (i >= k) {
      early += profits[i - k] - guess;             //@ early
      if (early < lowest) lowest = early;          //@ lower
    }
    if (i >= k - 1 && total >= lowest) return true;   //@ found
  }
  return false;
}

double bestAverage(const vector<int>& profits, int k) {
  double lo = *min_element(profits.begin(), profits.end());   //@ begin
  double hi = *max_element(profits.begin(), profits.end());   //@ begin
  for (int round = 0; round < 40; round++) {
    double guess = (lo + hi) / 2;                  //@ guess
    if (canReach(profits, k, guess)) lo = guess;   //@ yes
    else hi = guess;                               //@ no
  }
  return lo;                                       //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Tries only stretches of exactly k days',
      js: `
function bestAverage(profits, k) {
  let total = 0, best = -Infinity;
  for (let i = 0; i < profits.length; i++) {
    total += profits[i];
    if (i >= k) total -= profits[i - k];
    if (i >= k - 1) best = Math.max(best, total / k);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the stretch with the largest sum',
      js: `
function bestAverage(profits, k) {
  let most = -Infinity, average = 0;
  for (let start = 0; start < profits.length; start++) {
    let total = 0;
    for (let end = start; end < profits.length; end++) {
      total += profits[end];
      if (end - start + 1 >= k && total > most) {
        most = total;
        average = total / (end - start + 1);
      }
    }
  }
  return average;
}
`,
    },
    {
      name: 'Adds days only while the average grows',
      js: `
function bestAverage(profits, k) {
  let total = 0, most = -Infinity, left = 0;
  for (let i = 0; i < profits.length; i++) {
    total += profits[i];
    if (i >= k) total -= profits[i - k];
    if (i >= k - 1 && total > most) { most = total; left = i - k + 1; }
  }
  let right = left + k - 1, sum = most;
  while (true) {
    const average = sum / (right - left + 1);
    if (left > 0 && profits[left - 1] > average) sum += profits[--left];
    else if (right + 1 < profits.length && profits[right + 1] > average) sum += profits[++right];
    else return average;
  }
}
`,
    },
    {
      name: 'Begins with a best average of 0',
      js: `
function bestAverage(profits, k) {
  let best = 0;
  for (let start = 0; start < profits.length; start++) {
    let total = 0;
    for (let end = start; end < profits.length; end++) {
      total += profits[end];
      if (end - start + 1 >= k) best = Math.max(best, total / (end - start + 1));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Lets in a stretch of k − 1 days',
      js: `
function bestAverage(profits, k) {
  let lo = -10000, hi = 10000;
  for (let round = 0; round < 50; round++) {
    const guess = (lo + hi) / 2, totals = [0];
    let lowest = Infinity, found = false;
    for (let i = 0; i < profits.length && !found; i++) {
      totals.push(totals[i] + profits[i] - guess);
      if (i + 1 >= k - 1) lowest = Math.min(lowest, totals[i + 1 - Math.max(1, k - 1)]);
      found = totals[i + 1] >= lowest;
    }
    if (found) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
    {
      name: 'Stops halving too early',
      js: `
function bestAverage(profits, k) {
  let lo = -10000, hi = 10000;
  while (hi - lo > 0.00005) {
    const guess = (lo + hi) / 2;
    let total = 0, early = 0, lowest = 0, found = false;
    for (let i = 0; i < profits.length && !found; i++) {
      total += profits[i] - guess;
      if (i >= k) {
        early += profits[i - k] - guess;
        lowest = Math.min(lowest, early);
      }
      found = i >= k - 1 && total >= lowest;
    }
    if (found) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trying only k days', text: 'More days can pull the average up, when a good one comes right behind a weak one. In the first sample four days beat every three. “At least k” has to be taken seriously.', wrong: 'Tries only stretches of exactly k days', shows: { profits: [5, 1, 9, 3, 2, 8], k: 3 } },
    { title: 'Looking for the largest sum', text: 'Every extra day with a small profit makes the sum larger and the average smaller. So the stretch with the largest sum is often far too long.', wrong: 'Takes the stretch with the largest sum', shows: { profits: [5, 1, 9, 3, 2, 8], k: 3 } },
    { title: 'Waiting until lo and hi are equal', text: 'Numbers with decimals come closer and closer, but `while (lo < hi)` may never end, because the middle of two neighbouring numbers is one of the two. Count the rounds instead.' },
    { title: 'Stopping as soon as it looks close', text: 'A rest of 0.00005 between `lo` and `hi` seems small, but the answer may be off by that much. Work out how many rounds the accuracy needs: each one halves the rest, and 40 are cheap.', wrong: 'Stops halving too early', shows: { profits: [1, 1, 0], k: 3 } },
    { title: 'Growing the best short stretch', text: 'Starting from the best k days and adding neighbours that help misses everything behind a weak day. The best stretch need not contain the best k days at all.', wrong: 'Adds days only while the average grows', shows: { profits: [1, 7, 1, 7, 1], k: 2 } },
  ],
  questions: [
    { q: 'How many rounds of halving are enough?', a: 'The range is 20,000 wide at most, and each round halves it. After 40 rounds it is 20,000 divided by about a trillion, which is 0.00000002. The answer has to be right to a millionth, so there is room to spare.' },
    { q: 'Why not use a sliding window?', a: 'A window of fixed length works for exactly k days. Here the length is free, and no rule says which end to move: a day that hurts now may be needed to reach a good one behind it.' },
    { q: 'Is there a way without guessing?', a: 'Yes. Draw the running totals as points over the days. The average of a stretch is the slope between two points, and only points on the lower edge of the earlier ones matter. Keeping this edge gives O(n) and an exact result, but it is harder to get right.' },
    { q: 'How do I find the stretch itself?', a: 'Remember, whenever the check says yes, the day at which it stopped and the place of the lowest total. After the last round these are the two ends of a best stretch.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'largest-sum-of-a-stretch'],
}
