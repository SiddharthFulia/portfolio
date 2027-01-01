const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const stands = (n) => (n === 1 ? '1 stand' : `${n} stands`)
const sum = (list) => list.reduce((a, b) => a + b, 0)
/** A sum as one writes it: 5 − 1 + 3. */
const plus = (list) => list.map((x, i) => (i ? `${x < 0 ? '−' : '+'} ${Math.abs(x)}` : text(x))).join(' ')
const named = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
/** The places stand on a circle, the first one at the top. */
const circle = (n) => range(0, n).map((i) => [Math.sin((2 * Math.PI * i) / n), -Math.cos((2 * Math.PI * i) / n)])

/** The fast way in short, with one part changed: the wrong answers are made of it. */
const withHeap = ({ row = false, skip = true, back = 'value[a] + value[b] - value[i]', stop = '', add = 'total + value[i]', arrows = 'right[left[i]] = i; left[right[i]] = i;' }) => `
function bestProfit(profits, k) {
  const n = profits.length, value = [...profits, -1e13, -1e13], gone = Array(n + 2).fill(false), heap = [];
  const left = value.map((_, i) => (i + n - 1) % n), right = value.map((_, i) => (i + 1) % n);
  ${row ? 'left[0] = left[n] = n; right[n] = 0; right[n - 1] = right[n + 1] = n + 1; left[n + 1] = n - 1;' : ''}
  const push = (x, i) => {
    let at = heap.length;
    for (let up; at && heap[up = (at - 1) >> 1][0] < x; at = up) heap[at] = heap[up];
    heap[at] = [x, i];
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (!heap.length) return top[1];
    let at = 0;
    for (;;) {
      let down = 2 * at + 1;
      if (down + 1 < heap.length && heap[down + 1][0] > heap[down][0]) down++;
      if (down >= heap.length || heap[down][0] <= last[0]) break;
      heap[at] = heap[down];
      at = down;
    }
    heap[at] = last;
    return top[1];
  };
  profits.forEach((x, i) => push(x, i));
  let total = 0;
  for (let t = 0; t < k; t++) {
    ${skip ? 'while (gone[heap[0][1]]) pop();' : ''}
    const i = pop(), a = left[i], b = right[i];
    ${stop}
    total = ${add};
    value[i] = ${back};
    gone[a] = gone[b] = true;
    left[i] = left[a]; right[i] = right[b];
    ${arrows}
    push(value[i], i);
  }
  return total;
}
`

export default {
  rank: 9030,
  title: 'K stands on a round market, never side by side',
  also: ['maximum sum of k non adjacent numbers in a circle', 'greedy with undo', 'greedy with regret heap', 'choose exactly k elements no two adjacent'],
  level: 'very hard',
  sections: ['heaps', 'greedy'],
  parts: { 'linked-lists': 'neighbours-that-change', heaps: 'undo-and-combine', greedy: 'neighbours' },
  tags: ['greedy', 'heap', 'linked list', 'dynamic programming', 'binary search'],
  topics: ['linked-lists', 'heaps'],
  about: 'Open exactly k stands on a round market, never two side by side, so that they earn the most together.',

  task: [
    'The places of a round market lie in a ring. `profits[i]` says what a stand at place `i`, counted from 0, earns on a market day when the rent is paid. Some places are dear and hard to find, so a profit can be negative.',
    'Two stands must not be side by side, because the customers need room to pass. And it is a ring: the last place lies next to the first.',
    'The town has promised exactly `k` stands. Return the largest total profit they can make.',
  ],
  call: {
    name: 'bestProfit',
    takes: {
      profits: { type: 'int[]', label: 'Profit at each place', min: -1000000, max: 1000000, least: 3, upTo: 60000, most: 8 },
      k: { type: 'int', label: 'Number of stands', min: 1, max: 30000 },
    },
    gives: 'long',
    valid: ({ profits, k }) => (2 * k <= profits.length ? undefined : 'At most half of the places can get a stand.'),
  },
  examples: [
    { in: { profits: [5, 8, 9, 8, 1, 2], k: 2 }, out: 16, why: '8 + 8. Whoever takes the 9 first loses both 8s and gets no further than 9 + 5 = 14.' },
    { in: { profits: [9, 1, 1, 8], k: 2 }, out: 10, why: '9 and 8 lie side by side, because the market is a ring. What is left is 9 + 1 or 1 + 8.' },
    { in: { profits: [-4, -1, -3, -2, -6], k: 2 }, out: -3, why: 'Every stand loses money here, but two are promised. −1 and −2 lose the least.' },
  ],
  limits: [
    { is: '3 to 60,000 places, k at most half of them', so: 'A table with one row for each number of stands has up to 1.8 billion cells.' },
    { is: 'Each profit between -1,000,000 and 1,000,000', so: 'The total can reach 30 billion, more than 32 bits hold. And a further stand can cost more than any single profit.' },
  ],
  hints: [
    'Always opening at the best free place is fast, but a large profit may block two that are nearly as large. What would it cost to change your mind later?',
    'Say you opened a stand at 9 between 8 and 8. Closing it and opening both neighbours instead gives one stand more. What does this step bring?',
    'So 8 + 8 − 9 = 7 is an offer like any other. Put it where the three places were. What are its neighbours now, and what if you take this offer too?',
  ],
  asks: {
    views: { market: { type: 'graph', label: 'profits around the market' } },
    *steps({ profits }) {
      const n = profits.length, market = { nodes: profits.map(text), edges: range(0, n).map((i) => [i, (i + 1) % n]), pos: circle(n) }
      const draw = (say, tone = {}) => ({ say, market: { ...market, tone } })
      yield draw('A round market with six places. Exactly 2 stands are to open, and never two side by side.')
      yield draw('The 9 is the largest profit. But a stand there keeps both places beside it empty.', { good: [2], bad: [1, 3] })
      yield draw('The best that goes with it is the 5. That makes 14.', { good: [2, 0], gone: [1, 3, 4, 5] })
      yield draw('Without the 9 both 8s are free: 8 + 8 = 16. Nothing is better, so this is the answer.', { good: [1, 3], gone: [0, 2, 4, 5] })
    },
  },
  hidden: [
    { name: 'The smallest market', in: { profits: [9, 4, 7], k: 1 }, breaks: 'A table that needs at least four places, or a loop that leaves out the first one. All three places are neighbours here, and the first is the best.' },
    { name: 'The two best at the seam', in: { profits: [9, 2, 3, 8], k: 2 }, breaks: 'Treating the ring as a row. 9 and 8 are its ends and look far apart, but they are neighbours.', catches: ['Treats the ring as a row'] },
    { name: 'The best place is a trap', in: { profits: [1, 9, 10, 9, 2, 3], k: 2 }, breaks: 'Keeping the 10 for good. It blocks both 9s, and 10 + 3 is less than 9 + 9.', catches: ['Always opens at the best free place', 'Adds the neighbours and keeps the middle'] },
    { name: 'A change of mind, and one more', in: { profits: [1, 8, 9, 10, 9, 8, 1], k: 3 }, breaks: 'Old entries in the heap. After the 10 is taken, the two 9s beside it are on offer still, and both stands would open next to it.', catches: ['Takes places that have been swallowed'] },
    { name: 'Every stand loses money', in: { profits: [-7, -3, -9, -4, -5], k: 2 }, breaks: 'Leaving out a stand that loses money. Two are promised, and together they lose at least 7.', catches: ['Stops when a stand would lose money'] },
    { name: 'Every second place', in: { profits: [9, -5, 8, -6, -7, 6, -4, 7], k: 4 }, breaks: 'Starting with the 9 and the 8 and looking for free places after that. With four stands on eight places only two ways exist, beginning with the first place or the second.', catches: ['Always opens at the best free place'] },
    { name: 'All the same', in: { profits: [5, 5, 5, 5, 5, 5, 5], k: 2 }, breaks: 'Looking for a price at which exactly two stands pay. At a price of 5 no stand and three stands are worth the same, and two never show up.', catches: ['Gives the price back for the wrong number of stands'] },
    { name: 'Equally good plans', in: { profits: [3, 3, 1, 3, 3, 1], k: 1 }, breaks: 'Going by the number of stands that the price search happens to find. At a price of 3 one stand and two stands are worth the same.', catches: ['Gives the price back for the wrong number of stands'] },
    { name: 'One melting beside the other', in: { profits: [8, 6, 3, 8, 3, 1, 5, 7], k: 4 }, breaks: 'Setting three arrows after a melting and not the fourth. The place before then still leads to one that was swallowed, and the total comes out as 24, not 22.', catches: ['Forgets one arrow back to the melted place'] },
    { name: 'The last stand costs the most', in: { profits: [1000000, -1000000, 1000000, -1000000, -1000000, 1000000, -1000000, 1000000], k: 4 }, breaks: 'Taking -1,000,000 as the worst that a further stand can bring. Three stands earn 3,000,000 and four earn 0, because nearly all of them have to move.', catches: ['Stops when a stand would lose money'] },
    { name: 'Largest size, all the same', size: 60000, make: (r, n) => ({ profits: Array(n).fill(1000000), k: Math.floor((n * 2) / 5) }), want: ({ profits, k }) => k * profits[0], breaks: 'A total in 32 bits: 24,000 stands earn 24,000,000,000. And a table with 24,000 rows.', catches: ['table', 'Adds up in 32 bits', 'Gives the price back for the wrong number of stands'] },
    { name: 'Largest size, every second place', size: 60000, make: 'worst', want: ({ profits }) => Math.max(...[0, 1].map((odd) => sum(profits.filter((_, i) => i % 2 === odd)))), breaks: 'Filling the table row by row: 30,000 numbers of stands times 60,000 places. All the best places have to be given up again here, too.', catches: ['table', 'Always opens at the best free place'] },
    { name: 'Largest size, every stand loses', size: 60000, make: (r, n) => ({ profits: r.ints(n, -1000000, -1), k: Math.floor((n * 5) / 12) }), breaks: 'Anything that opens fewer stands than promised, and sums that do not fit into 32 bits.', catches: ['table', 'Stops when a stand would lose money', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'The plain greedy way. In thousands of places the largest profit lies between two that are better together.', catches: ['table', 'Always opens at the best free place', 'Takes places that have been swallowed', 'Adds the neighbours and keeps the middle', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(3, 8)) => (n > 8 ? { profits: r.ints(n, -1000000, 1000000), k: r.int(Math.ceil(n / 4), Math.floor((n * 2) / 5)) } : { profits: r.ints(n, r.pick([-9, 1]), r.pick([9, 20])), k: r.int(1, Math.floor(n / 2)) }),
  worst: (n) => ({ profits: range(0, n - (n % 2)).map((i) => ((i * 48271) % 2000001) - 1000000), k: Math.floor(n / 2) }),

  approaches: [
    {
      id: 'table',
      name: 'Table over places and stands',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: '`n` is the number of places, `k` the number of stands. Every place looks at every number of stands once, in two rounds. For 60,000 places and 30,000 stands that is 3.6 billion cells.',
      idea: [
        'Cut the ring open. First and last place never both have a stand, so one of them is empty in the best plan. Leave out the first place, solve the rest as a row, then do the same without the last place. The better of the two is the answer.',
        'In a row, go from place to place and keep for each number of stands the best total so far. Either the place stays empty, and nothing changes. Or it gets a stand: then the place before it is empty, and what counts is the best total up to two places back, with one stand less.',
      ],
      right: 'Every plan for a row either has no stand at its last place or one there. In the first case it is a plan for the row without this place, in the second a plan with one stand less for the row without the last two. Both bests are in the table already. And no plan for the ring is missed, because at least one end of the seam is empty in each of them.',
      use: 'For up to a few thousand places, or as a check for the faster ways. It also works if each place has rules of its own.',
      views: { grid: { type: 'grid', label: 'best total up to each place' } },
      *steps({ profits, k }) {
        const n = profits.length, found = []
        for (const [name, from, to] of [['first', 1, n], ['last', 0, n - 1]]) {
          const row = profits.slice(from, to), rows = range(0, k + 1).map((t) => row.map(() => ''))
          const at = (t, c) => (t < 0 ? -Infinity : c < 0 ? (t ? -Infinity : 0) : rows[t][c] === '' ? -Infinity : rows[t][c])
          const draw = (tone = {}) => ({ rows: rows.map((r) => r.map((x) => (x === '' ? '' : text(x)))), top: row.map(text), left: range(0, k + 1).map(stands), tone })
          yield { at: [name, 'begin'], say: `Round ${from ? 1 : 2}: the ${name} place stays empty. Above the table are the profits of the others.`, vars: {}, grid: draw() }
          for (let c = 0; c < row.length; c++) {
            const now = []
            let t = 0
            for (let j = 0; j <= k; j++) {
              const best = Math.max(at(j, c - 1), j ? at(j - 1, c - 2) + row[c] : -Infinity)
              if (best === -Infinity) continue
              rows[j][c] = best
              now.push([j, c])
              t = j
            }
            const leave = at(t, c - 1), plan = at(t - 1, c - 2) + row[c], pair = [...(c ? [[t, c - 1]] : []), ...(c > 1 && t ? [[t - 1, c - 2]] : [])].filter(([a, b]) => rows[a][b] !== '')
            yield { at: 'fill', say: `Profit ${text(row[c])}. Best with ${stands(t)}: ${t === 0 ? '0' : `${text(at(t - 1, c - 2))} ${row[c] < 0 ? '−' : '+'} ${Math.abs(row[c])} = ${text(plan)} with a stand here, ${leave === -Infinity ? 'and without it there is no way' : `${text(leave)} without`}`}.`, vars: { profit: row[c] }, grid: draw({ now, pair }) }
          }
          found.push(at(k, row.length - 1))
          yield { at: 'round', say: `With ${stands(k)} this round reaches ${text(found[found.length - 1])}.`, vars: {}, grid: draw({ good: [[k, row.length - 1]] }) }
          if (found.length === 2) {
            const best = Math.max(...found)
            yield { at: 'end', say: found[0] === found[1] ? `Both rounds reach ${text(best)}. Return it.` : `The rounds reach ${text(found[0])} and ${text(found[1])}. Return the larger one, ${text(best)}.`, vars: { best }, grid: draw(found[1] === best ? { good: [[k, row.length - 1]] } : {}) }
            return best
          }
        }
      },
      code: {
        python: `
def best_profit(profits, k):
    def best_in(row):
        before = [0] + [float('-inf')] * k             #@ begin
        best = before                                  #@ begin
        for profit in row:                             #@ fill
            here = [0]                                 #@ fill
            for t in range(1, k + 1):                  #@ fill
                here.append(max(best[t], before[t - 1] + profit))   #@ fill
            before, best = best, here                  #@ fill
        return best[k]                                 #@ round

    without_first = best_in(profits[1:])               #@ first
    without_last = best_in(profits[:-1])               #@ last
    return max(without_first, without_last)            #@ end
`,
        js: `
function bestProfit(profits, k) {
  function bestIn(from, to) {
    let before = Array(k + 1).fill(-Infinity), best = before.slice();   //@ begin
    before[0] = best[0] = 0;                           //@ begin
    for (let i = from; i < to; i++) {                  //@ fill
      const here = [0];                                //@ fill
      for (let t = 1; t <= k; t++) {                   //@ fill
        here.push(Math.max(best[t], before[t - 1] + profits[i]));   //@ fill
      }
      before = best;                                   //@ fill
      best = here;                                     //@ fill
    }
    return best[k];                                    //@ round
  }
  const withoutFirst = bestIn(1, profits.length);      //@ first
  const withoutLast = bestIn(0, profits.length - 1);   //@ last
  return Math.max(withoutFirst, withoutLast);          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestIn(int[] profits, int from, int to, int k) {
    long[] before = new long[k + 1];                   //@ begin
    Arrays.fill(before, 1, k + 1, Long.MIN_VALUE / 2);   //@ begin
    long[] best = before.clone();                      //@ begin
    for (int i = from; i < to; i++) {                  //@ fill
      long[] here = new long[k + 1];                   //@ fill
      for (int t = 1; t <= k; t++) {                   //@ fill
        here[t] = Math.max(best[t], before[t - 1] + profits[i]);   //@ fill
      }
      before = best;                                   //@ fill
      best = here;                                     //@ fill
    }
    return best[k];                                    //@ round
  }

  static long bestProfit(int[] profits, int k) {
    long withoutFirst = bestIn(profits, 1, profits.length, k);   //@ first
    long withoutLast = bestIn(profits, 0, profits.length - 1, k); //@ last
    return Math.max(withoutFirst, withoutLast);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestIn(vector<int>& profits, int from, int to, int k) {
  vector<long long> before(k + 1, -4000000000000000LL);   //@ begin
  before[0] = 0;                                       //@ begin
  vector<long long> best = before, here = before;      //@ begin
  for (int i = from; i < to; i++) {                    //@ fill
    for (int t = 1; t <= k; t++) {                     //@ fill
      here[t] = max(best[t], before[t - 1] + profits[i]);   //@ fill
    }
    swap(before, best);                                //@ fill
    swap(best, here);                                  //@ fill
  }
  return best[k];                                      //@ round
}

long long bestProfit(vector<int>& profits, int k) {
  long long withoutFirst = bestIn(profits, 1, profits.size(), k);  //@ first
  long long withoutLast = bestIn(profits, 0, profits.size() - 1, k);   //@ last
  return max(withoutFirst, withoutLast);               //@ end
}
`,
      },
    },
    {
      id: 'price-for-a-stand',
      name: 'Search the right price for a stand',
      time: 'O(n log S)', space: 'O(1)', growth: false,
      cost: '`S` is the sum of all profits without their signs, at most 60 billion here. Halving the range of prices takes up to 36 rounds, and each of them walks along the places twice.',
      idea: [
        'Forget the number `k` and let every stand cost a price instead. Then you open as many as you like, and one walk over the places finds the best plan: per place only “best so far” and “best up to the place before” count.',
        'A high price leaves few stands, a low or even negative price many. Halve the range of prices until you have the highest one at which `k` stands still pay. If two plans are worth the same, the one with more stands wins.',
        'At the end give the price back `k` times. The ring is cut open as before: once without the first place, once without the last.',
      ],
      right: 'Each further stand brings at most as much as the one before it: the steps of the take-back way show this, where an offer never is larger than the last one taken. So at a price `p` exactly those stands pay that bring at least `p`, one after the other. The highest price at which `k` stands still pay is what the `k`-th stand brings. At this price the best plan for `k` stands is among the best of all plans, even if another number of stands reaches the same value. Its value plus `k · p` is therefore the largest total for `k`.',
      use: 'When “exactly k” makes a question hard that is easy without it, and each further piece brings less than the one before. Then no heap and no list are needed.',
      views: { grid: { type: 'grid', label: 'profits, and what is left after the price' } },
      *steps({ profits, k }) {
        const n = profits.length
        const plan = (price) => {
          let top = null
          for (const [from, to] of [[1, n], [0, n - 1]]) {
            let before = [0, []], best = [0, []]
            for (let i = from; i < to; i++) {
              const more = [before[0] + profits[i] - price, [...before[1], i]]
              before = best
              if (more[0] > best[0] || (more[0] === best[0] && more[1].length > best[1].length)) best = more
            }
            if (!top || best[0] > top[0] || (best[0] === top[0] && best[1].length > top[1].length)) top = best
          }
          return top
        }
        const draw = (price, set = []) => ({ rows: [profits.map(text), profits.map((x) => (price === null ? '' : text(x - price)))], left: ['profit', 'left'], tone: { good: set.flatMap((i) => [[0, i], [1, i]]) } })
        let low = -sum(profits.map(Math.abs)), high = Math.max(...profits)
        yield { at: 'begin', say: `A stand brings at most ${text(high)}, and a further one costs at most ${-low}. The price lies between ${text(low)} and ${text(high)}.`, vars: { low, high }, grid: draw(null) }
        while (low < high) {
          const price = low + Math.floor((high - low + 1) / 2), [, set] = plan(price), enough = set.length >= k
          const was = { low, high }
          if (enough) low = price
          else high = price - 1
          yield { at: ['half', 'plan', enough ? 'low' : 'high'], say: `Price ${text(price)}: ${stands(set.length)} ${set.length === 1 ? 'pays' : 'pay'}. ${enough ? `That is enough for ${k}, so try a higher price.` : `Too few, so the price has to go down.`}`, vars: { ...was, price }, grid: draw(price, set) }
        }
        const [value, set] = plan(low), total = value + low * k
        yield { at: ['plan', 'end'], say: `The price is ${text(low)}, and the best plan is worth ${text(value)} after it. Give it back ${k === 1 ? 'once' : `${k} times`}: ${text(value)} ${low < 0 ? '−' : '+'} ${Math.abs(low * k)} = ${text(total)}.`, vars: { price: low, total }, grid: draw(low, set) }
        return total
      },
      code: {
        python: `
def best_profit(profits, k):
    big = len(profits) + 1                             #@ begin
    low, high = -sum(map(abs, profits)), max(profits)  #@ begin

    def plan(price):
        # value and number of stands in one number: value * big + stands
        worth = [(profit - price) * big + 1 for profit in profits]   #@ plan
        found = []                                     #@ plan
        for row in (worth[1:], worth[:-1]):            #@ plan
            before = best = 0                          #@ plan
            for stand in row:                          #@ plan
                more = before + stand                  #@ plan
                before = best                          #@ plan
                if more > best:                        #@ plan
                    best = more                        #@ plan
            found.append(best)                         #@ plan
        return max(found)                              #@ plan

    while low < high:                                  #@ half
        price = low + (high - low + 1) // 2            #@ half
        if plan(price) % big >= k:                     #@ half
            low = price                                #@ low
        else:
            high = price - 1                           #@ high
    return plan(low) // big + low * k                  #@ end
`,
        js: `
function bestProfit(profits, k) {
  const n = profits.length;                            //@ begin
  let low = 0, high = -Infinity;                       //@ begin
  for (const profit of profits) {                      //@ begin
    low -= Math.abs(profit);                           //@ begin
    high = Math.max(high, profit);                     //@ begin
  }
  function plan(price) {
    const top = { value: 0, stands: 0 };               //@ plan
    for (let from = 0; from < 2; from++) {             //@ plan
      let before = 0, standsBefore = 0, best = 0, stands = 0;   //@ plan
      for (let i = from; i < from + n - 1; i++) {      //@ plan
        const more = before + profits[i] - price, count = standsBefore + 1;   //@ plan
        before = best;                                 //@ plan
        standsBefore = stands;                         //@ plan
        if (more > best || (more === best && count > stands)) {   //@ plan
          best = more;                                 //@ plan
          stands = count;                              //@ plan
        }
      }
      if (best > top.value || (best === top.value && stands > top.stands)) {   //@ plan
        top.value = best;                              //@ plan
        top.stands = stands;                           //@ plan
      }
    }
    return top;                                        //@ plan
  }
  while (low < high) {                                 //@ half
    const price = low + Math.floor((high - low + 1) / 2);   //@ half
    if (plan(price).stands >= k) low = price;          //@ half low
    else high = price - 1;                             //@ high
  }
  return plan(low).value + low * k;                    //@ end
}
`,
        java: `
class Solution {
  // value and number of stands of the best plan at this price
  static long[] plan(int[] profits, long price) {
    long[] top = {0, 0};                               //@ plan
    for (int from = 0; from < 2; from++) {             //@ plan
      long before = 0, standsBefore = 0, best = 0, stands = 0;   //@ plan
      for (int i = from; i < from + profits.length - 1; i++) {   //@ plan
        long more = before + profits[i] - price, count = standsBefore + 1;   //@ plan
        before = best;                                 //@ plan
        standsBefore = stands;                         //@ plan
        if (more > best || (more == best && count > stands)) {   //@ plan
          best = more;                                 //@ plan
          stands = count;                              //@ plan
        }
      }
      if (best > top[0] || (best == top[0] && stands > top[1])) {   //@ plan
        top = new long[] {best, stands};               //@ plan
      }
    }
    return top;                                        //@ plan
  }

  static long bestProfit(int[] profits, int k) {
    long low = 0, high = Long.MIN_VALUE;               //@ begin
    for (int profit : profits) {                       //@ begin
      low -= Math.abs(profit);                         //@ begin
      high = Math.max(high, profit);                   //@ begin
    }
    while (low < high) {                               //@ half
      long price = low + (high - low + 1) / 2;         //@ half
      if (plan(profits, price)[1] >= k) low = price;   //@ half low
      else high = price - 1;                           //@ high
    }
    return plan(profits, low)[0] + low * k;            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

// value and number of stands of the best plan at this price
pair<long long, int> plan(vector<int>& profits, long long price) {
  pair<long long, int> top = {0, 0};                   //@ plan
  int n = profits.size();                              //@ plan
  for (int from = 0; from < 2; from++) {               //@ plan
    pair<long long, int> before = {0, 0}, best = {0, 0};   //@ plan
    for (int i = from; i < from + n - 1; i++) {        //@ plan
      pair<long long, int> more = {before.first + profits[i] - price, before.second + 1};   //@ plan
      before = best;                                   //@ plan
      best = max(best, more);                          //@ plan
    }
    top = max(top, best);                              //@ plan
  }
  return top;                                          //@ plan
}

long long bestProfit(vector<int>& profits, int k) {
  long long low = 0, high = -1000000;                  //@ begin
  for (int profit : profits) {                         //@ begin
    low -= abs(profit);                                //@ begin
    high = max(high, (long long)profit);               //@ begin
  }
  while (low < high) {                                 //@ half
    long long price = low + (high - low + 1) / 2;      //@ half
    if (plan(profits, price).second >= k) low = price;   //@ half low
    else high = price - 1;                             //@ high
  }
  return plan(profits, low).first + low * k;           //@ end
}
`,
      },
    },
    {
      id: 'leave-a-way-back',
      name: 'Take the best and leave a way back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The heap is filled once. Then each of the k stands costs one look for the best, a few arrows in the ring and one new entry. Every old entry is thrown away at most once.',
      idea: [
        'Open a stand at the best place `i`. It may turn out later that both neighbours would have been better. So do not cross the three places off. Let them melt into one node that is worth **left + right − middle**.',
        'If this node is the best one later on, take it like any other. That means: close the middle, open left and right. It is one stand more, and the total is right again.',
        'The new node may melt with its neighbours once more, and is then a whole stretch in which stands and gaps change places. A linked ring tells who is beside whom after all this melting, and a heap tells which node is the best. Entries of swallowed nodes are skipped when they come up.',
      ],
      right: [
        'Compare the best plan A for some number of stands with the best plan B for one more. Places that only one of them uses lie in stretches where A and B take turns. In the end B has one stand more, so there is a stretch where it has one more, and the other stretches together come out even. Turning those round cannot help A, or A would not be the best. So turning one single stretch leads from A to a plan as good as B.',
        'Such a stretch begins and ends with a gap whose outer neighbour is a gap too. These are exactly the nodes of the ring, and the value of a node is what turning it brings. So the best node is the best step.',
      ],
      use: 'When you may choose k things that block their neighbours. The same way back works for k separate stretches of a row, and for buying and selling k times.',
      views: { ring: { type: 'graph', label: 'nodes of the ring' }, open: { type: 'row', label: 'stands now' } },
      *steps({ profits, k }) {
        const n = profits.length, value = [...profits], left = range(0, n).map((i) => (i + n - 1) % n), right = range(0, n).map((i) => (i + 1) % n)
        const gone = Array(n).fill(false), notes = Array(n).fill(''), on = range(0, n).map((i) => [i]), off = range(0, n).map(() => [])
        const pos = circle(n)
        let set = [], total = 0, heap = range(0, n).map((i) => [value[i], i])
        const sort = () => heap.sort((a, b) => b[0] - a[0] || a[1] - b[1])
        const draw = (tone = {}, row = {}) => {
          const live = range(0, n).filter((i) => !gone[i])
          const edges = live.length < 2 ? [] : live.map((i) => [i, right[i]]).filter(([a, b]) => live.length > 2 || a < b)
          return { ring: { nodes: value.map(text), edges, pos, notes: [...notes], tone: { ...tone, gone: range(0, n).filter((i) => gone[i]) } }, open: { cells: profits.map(text), tone: { good: set.filter((i) => !(row.now ?? []).includes(i)), ...row } } }
        }
        yield { at: 'begin', say: 'Each place is a node that knows its left and its right neighbour. All of them lie in the heap.', vars: { total }, ...draw() }
        for (let t = 1; t <= k; t++) {
          sort()
          const old = []
          while (gone[heap[0][1]]) old.push(heap.shift()[0])
          const i = heap.shift()[1]
          total += value[i]
          set = [...set.filter((x) => !off[i].includes(x)), ...on[i]].sort((a, b) => a - b)
          const skipped = old.length ? `Skip the swallowed ${named(old.map(text))}. ` : ''
          const does = off[i].length ? `Close ${named(off[i].map((x) => text(profits[x])))}, open ${named(on[i].map((x) => text(profits[x])))}` : 'Open a stand there'
          yield { at: [...(old.length ? ['skip'] : []), 'take'], say: `${skipped}The best node is worth ${text(value[i])}. ${does}: ${stands(t)}, total ${text(total)}.`, vars: { total }, ...draw({ now: [i] }, { now: on[i], ...(off[i].length ? { bad: off[i] } : {}) }) }
          if (t === k) break
          const a = left[i], b = right[i], was = value[i]
          value[i] = value[a] + value[b] - was
          notes[i] = plus([value[a], value[b], -was]).replaceAll(' ', '')
          const swap = [on[i], off[i]]
          on[i] = [...new Set([...on[a], ...on[b], ...swap[1]])].sort((x, y) => x - y)
          off[i] = [...new Set([...off[a], ...off[b], ...swap[0]])].sort((x, y) => x - y)
          gone[a] = gone[b] = true
          left[i] = left[a]; right[i] = right[b]
          right[left[i]] = i; left[right[i]] = i
          heap.push([value[i], i])
          yield { at: 'back', say: `It swallows its neighbours ${text(value[a])} and ${text(value[b])}. The way back is worth ${plus([value[a], value[b], -was])} = ${text(value[i])}.`, vars: { total }, ...draw({ pair: [i] }) }
        }
        yield { at: 'end', say: `${stands(k)} ${k === 1 ? 'is' : 'are'} open. Return the total, ${text(total)}.`, vars: { total }, ...draw() }
        return total
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def best_profit(profits, k):
    n, total = len(profits), 0                         #@ begin
    value = profits[:]                                 #@ begin
    left = [(i - 1) % n for i in range(n)]             #@ begin
    right = [(i + 1) % n for i in range(n)]            #@ begin
    gone = [False] * n                                 #@ begin
    heap = [(-profit, i) for i, profit in enumerate(profits)]   #@ begin
    heapify(heap)                                      #@ begin
    for _ in range(k):
        while gone[heap[0][1]]:
            heappop(heap)                              #@ skip
        i = heappop(heap)[1]                           #@ take
        total += value[i]                              #@ take
        a, b = left[i], right[i]                       #@ back
        value[i] = value[a] + value[b] - value[i]      #@ back
        gone[a] = gone[b] = True                       #@ back
        left[i], right[i] = left[a], right[b]          #@ back
        right[left[i]] = left[right[i]] = i            #@ back
        heappush(heap, (-value[i], i))                 #@ back
    return total                                       #@ end
`,
        js: `
function bestProfit(profits, k) {
  const n = profits.length, value = profits.slice(), heap = [];   //@ begin
  const left = profits.map((_, i) => (i + n - 1) % n);   //@ begin
  const right = profits.map((_, i) => (i + 1) % n);    //@ begin
  const gone = Array(n).fill(false);                   //@ begin
  function push(i) {
    let at = heap.length;
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (value[heap[up]] >= value[i]) break;
      heap[at] = heap[up];
      at = up;
    }
    heap[at] = i;
  }
  function pop() {
    const top = heap[0], last = heap.pop();
    let at = 0;
    if (!heap.length) return top;
    for (;;) {
      let down = 2 * at + 1;
      if (down + 1 < heap.length && value[heap[down + 1]] > value[heap[down]]) down++;
      if (down >= heap.length || value[heap[down]] <= value[last]) break;
      heap[at] = heap[down];
      at = down;
    }
    heap[at] = last;
    return top;
  }
  for (let i = 0; i < n; i++) push(i);                 //@ begin
  let total = 0;                                       //@ begin
  for (let stands = 0; stands < k; stands++) {
    while (gone[heap[0]]) pop();                       //@ skip
    const i = pop();                                   //@ take
    total += value[i];                                 //@ take
    const a = left[i], b = right[i];                   //@ back
    value[i] = value[a] + value[b] - value[i];         //@ back
    gone[a] = gone[b] = true;                          //@ back
    left[i] = left[a];                                 //@ back
    right[i] = right[b];                               //@ back
    right[left[i]] = left[right[i]] = i;               //@ back
    push(i);                                           //@ back
  }
  return total;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestProfit(int[] profits, int k) {
    int n = profits.length;                            //@ begin
    long total = 0;                                    //@ begin
    long[] value = new long[n];                        //@ begin
    int[] left = new int[n], right = new int[n];       //@ begin
    boolean[] gone = new boolean[n];                   //@ begin
    PriorityQueue<Integer> heap =                      //@ begin
        new PriorityQueue<>((x, y) -> Long.compare(value[y], value[x]));   //@ begin
    for (int i = 0; i < n; i++) {                      //@ begin
      value[i] = profits[i];                           //@ begin
      left[i] = (i + n - 1) % n;                       //@ begin
      right[i] = (i + 1) % n;                          //@ begin
      heap.add(i);                                     //@ begin
    }
    for (int stands = 0; stands < k; stands++) {
      while (gone[heap.peek()]) heap.poll();           //@ skip
      int i = heap.poll();                             //@ take
      total += value[i];                               //@ take
      int a = left[i], b = right[i];                   //@ back
      value[i] = value[a] + value[b] - value[i];       //@ back
      gone[a] = gone[b] = true;                        //@ back
      left[i] = left[a];                               //@ back
      right[i] = right[b];                             //@ back
      right[left[i]] = i;                              //@ back
      left[right[i]] = i;                              //@ back
      heap.add(i);                                     //@ back
    }
    return total;                                      //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long bestProfit(vector<int>& profits, int k) {
  int n = profits.size();                              //@ begin
  long long total = 0;                                 //@ begin
  vector<long long> value(profits.begin(), profits.end());   //@ begin
  vector<int> left(n), right(n);                       //@ begin
  vector<bool> gone(n, false);                         //@ begin
  priority_queue<pair<long long, int>> heap;           //@ begin
  for (int i = 0; i < n; i++) {                        //@ begin
    left[i] = (i + n - 1) % n;                         //@ begin
    right[i] = (i + 1) % n;                            //@ begin
    heap.push({value[i], i});                          //@ begin
  }
  for (int stands = 0; stands < k; stands++) {
    while (gone[heap.top().second]) heap.pop();        //@ skip
    int i = heap.top().second;                         //@ take
    heap.pop();                                        //@ take
    total += value[i];                                 //@ take
    int a = left[i], b = right[i];                     //@ back
    value[i] = value[a] + value[b] - value[i];         //@ back
    gone[a] = gone[b] = true;                          //@ back
    left[i] = left[a];                                 //@ back
    right[i] = right[b];                               //@ back
    right[left[i]] = i;                                //@ back
    left[right[i]] = i;                                //@ back
    heap.push({value[i], i});                          //@ back
  }
  return total;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always opens at the best free place',
      js: `
function bestProfit(profits, k) {
  const n = profits.length, taken = Array(n).fill(false);
  let total = 0, count = 0;
  for (const i of profits.map((_, i) => i).sort((a, b) => profits[b] - profits[a])) {
    if (count === k) break;
    if (taken[i] || taken[(i + 1) % n] || taken[(i + n - 1) % n]) continue;
    taken[i] = true;
    total += profits[i];
    count++;
  }
  return total;
}
`,
    },
    { name: 'Treats the ring as a row', js: withHeap({ row: true }) },
    { name: 'Stops when a stand would lose money', js: withHeap({ stop: 'if (value[i] < 0) break;' }) },
    { name: 'Takes places that have been swallowed', js: withHeap({ skip: false }) },
    { name: 'Adds the neighbours and keeps the middle', js: withHeap({ back: 'value[a] + value[b]' }) },
    { name: 'Forgets one arrow back to the melted place', js: withHeap({ arrows: 'left[right[i]] = i;' }) },
    { name: 'Adds up in 32 bits', js: withHeap({ add: '(total + value[i]) | 0' }) },
    {
      name: 'Gives the price back for the wrong number of stands',
      js: `
function bestProfit(profits, k) {
  const n = profits.length;
  let low = 0, high = -Infinity;
  for (const profit of profits) { low -= Math.abs(profit); high = Math.max(high, profit); }
  function plan(price) {
    let top = [0, 0];
    for (let from = 0; from < 2; from++) {
      let a = 0, stands = 0, b = 0, count = 0;
      for (let i = from; i < from + n - 1; i++) {
        const more = a + profits[i] - price, c = stands + 1;
        a = b; stands = count;
        if (more > b || (more === b && c > count)) { b = more; count = c; }
      }
      if (b > top[0] || (b === top[0] && count > top[1])) top = [b, count];
    }
    return top;
  }
  while (low < high) {
    const price = low + Math.floor((high - low + 1) / 2);
    if (plan(price)[1] >= k) low = price;
    else high = price - 1;
  }
  const [value, count] = plan(low);
  return value + low * count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Never changing your mind', text: 'The best single place can block two that earn more together. Sorting the places and opening wherever it is still allowed cannot repair that, and with many stands it even runs out of free places.', wrong: 'Always opens at the best free place', shows: { profits: [4, 7, 8, 7, 1, 1], k: 2 } },
    { title: 'Forgetting the seam', text: 'The first and the last place are neighbours. In the linked ring this comes for free: left of the first place is the last one. In a table it takes two rounds.', wrong: 'Treats the ring as a row', shows: { profits: [6, 1, 2, 7], k: 2 } },
    { title: 'Leaving swallowed places in play', text: 'The heap still holds the entries of the two neighbours. Mark them as gone and skip them when they come up. Otherwise a stand opens right beside another one.', wrong: 'Takes places that have been swallowed', shows: { profits: [1, 6, 7, 6, 1, 2], k: 2 } },
    { title: 'Opening at most k stands', text: 'The question says exactly `k`. If nothing but losses is left, the smallest loss has to be taken.', wrong: 'Stops when a stand would lose money', shows: { profits: [5, -1, -2, -3], k: 2 } },
    { title: 'Mixing up the arrows while melting', text: 'Read the outer neighbours from the two swallowed nodes before anything is overwritten, and then set four arrows: two in the new node, and one in each outer neighbour that leads back to it.', wrong: 'Forgets one arrow back to the melted place', shows: { profits: [8, 6, 3, 8, 3, 1, 5, 7], k: 4 } },
  ],
  questions: [
    { q: 'How do I find out which places get a stand?', a: 'Let each node remember the two nodes it swallowed. At the end, unfold the nodes that were taken: one that was taken an odd number of times gives its stand to the middle, otherwise to both sides. Or keep a list of the steps and replay them.' },
    { q: 'What if at most k stands are allowed?', a: 'Then stop as soon as the best node is worth less than 0. Each later offer would be worth no more than this one.' },
    { q: 'Why does an offer never become larger than the last one?', a: 'The node taken was the best, so neither neighbour is worth more than it. Left + right − middle is then at most the middle itself. That is also why the way over the price works.' },
    { q: 'What changes for a row with two ends?', a: 'Put a node with a hopeless value, such as −10¹³, at each end. A melting that reaches the end becomes hopeless too, and nobody takes it.' },
    { q: 'And if two stands need two empty places between them?', a: 'Then this way back is no longer enough, because a stand blocks four places and the stretches overlap. The table still works: look three places back instead of two.' },
  ],
  related: ['largest-sum-without-neighbours-in-a-ring', 'merge-neighbouring-piles', 'trees-that-take-each-others-water', 'turn-the-wheels-of-a-lock-in-stretches'],
}
