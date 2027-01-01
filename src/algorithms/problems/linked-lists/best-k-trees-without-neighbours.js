const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const trees = (n) => (n === 1 ? '1 tree' : `${n} trees`)
const sum = (list) => list.reduce((a, b) => a + b, 0)
/** A sum as one writes it: 5 − 1 + 3. */
const plus = (list) => list.map((x, i) => (i ? `${x < 0 ? '−' : '+'} ${Math.abs(x)}` : text(x))).join(' ')
const named = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
/** The places stand on a circle, the first one at the top. */
const circle = (n) => range(0, n).map((i) => [Math.sin((2 * Math.PI * i) / n), -Math.cos((2 * Math.PI * i) / n)])

/** The fast way in short, with one part changed: the wrong answers are made of it. */
const withHeap = ({ row = false, skip = true, back = 'value[a] + value[b] - value[i]', stop = '', add = 'total + value[i]', arrows = 'right[left[i]] = i; left[right[i]] = i;' }) => `
function bestGain(gains, k) {
  const n = gains.length, value = [...gains, -1e13, -1e13], gone = Array(n + 2).fill(false), heap = [];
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
  gains.forEach((x, i) => push(x, i));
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
  title: 'Best k trees without neighbours',
  also: ['maximum sum of k non adjacent numbers in a circle', 'planting trees greedy with undo', 'greedy with regret heap', 'choose exactly k elements no two adjacent'],
  level: 'very hard',
  sections: ['heaps', 'greedy'],
  parts: { 'linked-lists': 'neighbours-that-change', heaps: 'undo-and-combine', greedy: 'neighbours' },
  tags: ['greedy', 'heap', 'linked list', 'dynamic programming', 'binary search'],
  topics: ['linked-lists', 'heaps'],
  about: 'Plant exactly k trees around a lake, never two side by side, so that they bring the most together.',

  task: [
    'A path runs around a lake, with places for trees along it. `gains[i]` says what a tree at place `i` brings: shade for a bench counts up, a long way for the water counts down. So a gain can be negative.',
    'Two trees must not stand side by side, because they would take each other\'s light. The path is a ring: the last place lies next to the first.',
    'The town has promised exactly `k` trees. Return the largest total gain they can bring.',
  ],
  call: {
    name: 'bestGain',
    takes: {
      gains: { type: 'int[]', label: 'Gain of each place', min: -1000000, max: 1000000, least: 3, upTo: 60000, most: 8 },
      k: { type: 'int', label: 'Number of trees', min: 1, max: 30000 },
    },
    gives: 'long',
    valid: ({ gains, k }) => (2 * k <= gains.length ? undefined : 'At most half of the places can get a tree.'),
  },
  examples: [
    { in: { gains: [5, 8, 9, 8, 1, 2], k: 2 }, out: 16, why: '8 + 8. Whoever plants at the 9 first loses both 8s and gets no further than 9 + 5 = 14.' },
    { in: { gains: [9, 1, 1, 8], k: 2 }, out: 10, why: '9 and 8 stand side by side, because the path is a ring. What is left is 9 + 1 or 1 + 8.' },
    { in: { gains: [-4, -1, -3, -2, -6], k: 2 }, out: -3, why: 'Every tree costs something here, but two are promised. −1 and −2 cost the least.' },
  ],
  limits: [
    { is: '3 to 60,000 places, k at most half of them', so: 'A table with one row for each number of trees has up to 1.8 billion cells.' },
    { is: 'Each gain between -1,000,000 and 1,000,000', so: 'The total can reach 30 billion, more than 32 bits hold. And a further tree can cost more than any single gain.' },
  ],
  hints: [
    'Always planting at the best free place is fast, but a large gain may block two that are nearly as large. What would it cost to change your mind later?',
    'Say you planted at 9 between 8 and 8. Digging it out and planting both neighbours instead gives one tree more. What does this step bring?',
    'So 8 + 8 − 9 = 7 is an offer like any other. Put it where the three places were. What are its neighbours now, and what if you take this offer too?',
  ],
  asks: {
    views: { lake: { type: 'graph', label: 'gains around the lake' } },
    *steps({ gains }) {
      const n = gains.length, lake = { nodes: gains.map(text), edges: range(0, n).map((i) => [i, (i + 1) % n]), pos: circle(n) }
      const draw = (say, tone = {}) => ({ say, lake: { ...lake, tone } })
      yield draw('Six places lie around a lake. Exactly 2 trees are to be planted, and never two side by side.')
      yield draw('The 9 is the largest gain. But a tree there keeps both places beside it empty.', { good: [2], bad: [1, 3] })
      yield draw('The best that goes with it is the 5. That makes 14.', { good: [2, 0], gone: [1, 3, 4, 5] })
      yield draw('Without the 9 both 8s are free: 8 + 8 = 16. Nothing is better, so this is the answer.', { good: [1, 3], gone: [0, 2, 4, 5] })
    },
  },
  hidden: [
    { name: 'The smallest lake', in: { gains: [9, 4, 7], k: 1 }, breaks: 'A table that needs at least four places, or a loop that leaves out the first one. All three places are neighbours here, and the first is the best.' },
    { name: 'The two best at the seam', in: { gains: [9, 2, 3, 8], k: 2 }, breaks: 'Treating the ring as a row. 9 and 8 are its ends and look far apart, but they are neighbours.', catches: ['Treats the ring as a row'] },
    { name: 'The best place is a trap', in: { gains: [1, 9, 10, 9, 2, 3], k: 2 }, breaks: 'Keeping the 10 for good. It blocks both 9s, and 10 + 3 is less than 9 + 9.', catches: ['Always plants at the best free place', 'Adds the neighbours and keeps the middle'] },
    { name: 'A change of mind, and one more', in: { gains: [1, 8, 9, 10, 9, 8, 1], k: 3 }, breaks: 'Old entries in the heap. After the 10 is taken, the two 9s beside it are on offer still, and both would be planted next to it.', catches: ['Takes places that have been swallowed'] },
    { name: 'Every tree costs', in: { gains: [-7, -3, -9, -4, -5], k: 2 }, breaks: 'Leaving out a tree that costs something. Two are promised, and together they cost at least 7.', catches: ['Stops when a tree would cost something'] },
    { name: 'Every second place', in: { gains: [9, -5, 8, -6, -7, 6, -4, 7], k: 4 }, breaks: 'Starting with the 9 and the 8 and looking for free places after that. With four trees on eight places only two ways exist, beginning with the first place or the second.', catches: ['Always plants at the best free place'] },
    { name: 'All the same', in: { gains: [5, 5, 5, 5, 5, 5, 5], k: 2 }, breaks: 'Looking for a price at which exactly two trees pay. At a price of 5 no tree and three trees are worth the same, and two never show up.', catches: ['Gives the price back for the wrong number of trees'] },
    { name: 'Equally good plans', in: { gains: [3, 3, 1, 3, 3, 1], k: 1 }, breaks: 'Going by the number of trees that the price search happens to find. At a price of 3 one tree and two trees are worth the same.', catches: ['Gives the price back for the wrong number of trees'] },
    { name: 'One melting beside the other', in: { gains: [8, 6, 3, 8, 3, 1, 5, 7], k: 4 }, breaks: 'Setting three arrows after a melting and not the fourth. The place before then still leads to one that was swallowed, and the total comes out as 24, not 22.', catches: ['Forgets one arrow back to the melted place'] },
    { name: 'The last tree costs the most', in: { gains: [1000000, -1000000, 1000000, -1000000, -1000000, 1000000, -1000000, 1000000], k: 4 }, breaks: 'Taking -1,000,000 as the worst that a further tree can bring. Three trees bring 3,000,000 and four bring 0, because nearly all of them have to move.', catches: ['Stops when a tree would cost something'] },
    { name: 'Largest size, all the same', size: 60000, make: (r, n) => ({ gains: Array(n).fill(1000000), k: Math.floor((n * 2) / 5) }), want: ({ gains, k }) => k * gains[0], breaks: 'A total in 32 bits: 24,000 trees bring 24,000,000,000. And a table with 24,000 rows.', catches: ['table', 'Adds up in 32 bits', 'Gives the price back for the wrong number of trees'] },
    { name: 'Largest size, every second place', size: 60000, make: 'worst', want: ({ gains }) => Math.max(...[0, 1].map((odd) => sum(gains.filter((_, i) => i % 2 === odd)))), breaks: 'Filling the table row by row: 30,000 numbers of trees times 60,000 places. All the best places have to be given up again here, too.', catches: ['table', 'Always plants at the best free place'] },
    { name: 'Largest size, every tree costs', size: 60000, make: (r, n) => ({ gains: r.ints(n, -1000000, -1), k: Math.floor((n * 5) / 12) }), breaks: 'Anything that plants fewer trees than promised, and sums that do not fit into 32 bits.', catches: ['table', 'Stops when a tree would cost something', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'The plain greedy way. In thousands of places the largest gain stands between two that are better together.', catches: ['table', 'Always plants at the best free place', 'Takes places that have been swallowed', 'Adds the neighbours and keeps the middle', 'Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(3, 8)) => (n > 8 ? { gains: r.ints(n, -1000000, 1000000), k: r.int(Math.ceil(n / 4), Math.floor((n * 2) / 5)) } : { gains: r.ints(n, r.pick([-9, 1]), r.pick([9, 20])), k: r.int(1, Math.floor(n / 2)) }),
  worst: (n) => ({ gains: range(0, n - (n % 2)).map((i) => ((i * 48271) % 2000001) - 1000000), k: Math.floor(n / 2) }),

  approaches: [
    {
      id: 'table',
      name: 'Table over places and trees',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: '`n` is the number of places, `k` the number of trees. Every place looks at every number of trees once, in two rounds. For 60,000 places and 30,000 trees that is 3.6 billion cells.',
      idea: [
        'Cut the ring open. First and last place never both have a tree, so one of them is empty in the best plan. Leave out the first place, solve the rest as a row, then do the same without the last place. The better of the two is the answer.',
        'In a row, go from place to place and keep for each number of trees the best total so far. Either the place stays empty, and nothing changes. Or it gets a tree: then the place before it is empty, and what counts is the best total up to two places back, with one tree less.',
      ],
      right: 'Every plan for a row either has no tree at its last place or one there. In the first case it is a plan for the row without this place, in the second a plan with one tree less for the row without the last two. Both bests are in the table already. And no plan for the ring is missed, because at least one end of the seam is empty in each of them.',
      use: 'For up to a few thousand places, or as a check for the faster ways. It also works if each place has rules of its own.',
      views: { grid: { type: 'grid', label: 'best total up to each place' } },
      *steps({ gains, k }) {
        const n = gains.length, found = []
        for (const [name, from, to] of [['first', 1, n], ['last', 0, n - 1]]) {
          const row = gains.slice(from, to), rows = range(0, k + 1).map((t) => row.map(() => ''))
          const at = (t, c) => (t < 0 ? -Infinity : c < 0 ? (t ? -Infinity : 0) : rows[t][c] === '' ? -Infinity : rows[t][c])
          const draw = (tone = {}) => ({ rows: rows.map((r) => r.map((x) => (x === '' ? '' : text(x)))), top: row.map(text), left: range(0, k + 1).map(trees), tone })
          yield { at: [name, 'begin'], say: `Round ${from ? 1 : 2}: the ${name} place stays empty. Above the table stand the gains of the others.`, vars: {}, grid: draw() }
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
            const leave = at(t, c - 1), plant = at(t - 1, c - 2) + row[c], pair = [...(c ? [[t, c - 1]] : []), ...(c > 1 && t ? [[t - 1, c - 2]] : [])].filter(([a, b]) => rows[a][b] !== '')
            yield { at: 'fill', say: `Gain ${text(row[c])}. Best with ${trees(t)}: ${t === 0 ? '0' : `${text(at(t - 1, c - 2))} ${row[c] < 0 ? '−' : '+'} ${Math.abs(row[c])} = ${text(plant)} with a tree here, ${leave === -Infinity ? 'and without it there is no way' : `${text(leave)} without`}`}.`, vars: { gain: row[c] }, grid: draw({ now, pair }) }
          }
          found.push(at(k, row.length - 1))
          yield { at: 'round', say: `With ${trees(k)} this round reaches ${text(found[found.length - 1])}.`, vars: {}, grid: draw({ good: [[k, row.length - 1]] }) }
          if (found.length === 2) {
            const best = Math.max(...found)
            yield { at: 'end', say: found[0] === found[1] ? `Both rounds reach ${text(best)}. Return it.` : `The rounds reach ${text(found[0])} and ${text(found[1])}. Return the larger one, ${text(best)}.`, vars: { best }, grid: draw(found[1] === best ? { good: [[k, row.length - 1]] } : {}) }
            return best
          }
        }
      },
      code: {
        python: `
def best_gain(gains, k):
    def best_in(row):
        before = [0] + [float('-inf')] * k             #@ begin
        best = before                                  #@ begin
        for gain in row:                               #@ fill
            here = [0]                                 #@ fill
            for t in range(1, k + 1):                  #@ fill
                here.append(max(best[t], before[t - 1] + gain))   #@ fill
            before, best = best, here                  #@ fill
        return best[k]                                 #@ round

    without_first = best_in(gains[1:])                 #@ first
    without_last = best_in(gains[:-1])                 #@ last
    return max(without_first, without_last)            #@ end
`,
        js: `
function bestGain(gains, k) {
  function bestIn(from, to) {
    let before = Array(k + 1).fill(-Infinity), best = before.slice();   //@ begin
    before[0] = best[0] = 0;                           //@ begin
    for (let i = from; i < to; i++) {                  //@ fill
      const here = [0];                                //@ fill
      for (let t = 1; t <= k; t++) {                   //@ fill
        here.push(Math.max(best[t], before[t - 1] + gains[i]));   //@ fill
      }
      before = best;                                   //@ fill
      best = here;                                     //@ fill
    }
    return best[k];                                    //@ round
  }
  const withoutFirst = bestIn(1, gains.length);        //@ first
  const withoutLast = bestIn(0, gains.length - 1);     //@ last
  return Math.max(withoutFirst, withoutLast);          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestIn(int[] gains, int from, int to, int k) {
    long[] before = new long[k + 1];                   //@ begin
    Arrays.fill(before, 1, k + 1, Long.MIN_VALUE / 2); //@ begin
    long[] best = before.clone();                      //@ begin
    for (int i = from; i < to; i++) {                  //@ fill
      long[] here = new long[k + 1];                   //@ fill
      for (int t = 1; t <= k; t++) {                   //@ fill
        here[t] = Math.max(best[t], before[t - 1] + gains[i]);   //@ fill
      }
      before = best;                                   //@ fill
      best = here;                                     //@ fill
    }
    return best[k];                                    //@ round
  }

  static long bestGain(int[] gains, int k) {
    long withoutFirst = bestIn(gains, 1, gains.length, k);       //@ first
    long withoutLast = bestIn(gains, 0, gains.length - 1, k);    //@ last
    return Math.max(withoutFirst, withoutLast);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestIn(vector<int>& gains, int from, int to, int k) {
  vector<long long> before(k + 1, -4000000000000000LL);   //@ begin
  before[0] = 0;                                       //@ begin
  vector<long long> best = before, here = before;      //@ begin
  for (int i = from; i < to; i++) {                    //@ fill
    for (int t = 1; t <= k; t++) {                     //@ fill
      here[t] = max(best[t], before[t - 1] + gains[i]);   //@ fill
    }
    swap(before, best);                                //@ fill
    swap(best, here);                                  //@ fill
  }
  return best[k];                                      //@ round
}

long long bestGain(vector<int>& gains, int k) {
  long long withoutFirst = bestIn(gains, 1, gains.size(), k);      //@ first
  long long withoutLast = bestIn(gains, 0, gains.size() - 1, k);   //@ last
  return max(withoutFirst, withoutLast);               //@ end
}
`,
      },
    },
    {
      id: 'price-for-a-tree',
      name: 'Search the right price for a tree',
      time: 'O(n log S)', space: 'O(1)', growth: false,
      cost: '`S` is the sum of all gains without their signs, at most 60 billion here. Halving the range of prices takes up to 36 rounds, and each of them walks along the places twice.',
      idea: [
        'Forget the number `k` and let every tree cost a price instead. Then you plant as many as you like, and one walk over the places finds the best plan: per place only “best so far” and “best up to the place before” count.',
        'A high price leaves few trees, a low or even negative price many. Halve the range of prices until you have the highest one at which `k` trees still pay. If two plans are worth the same, the one with more trees wins.',
        'At the end give the price back `k` times. The ring is cut open as before: once without the first place, once without the last.',
      ],
      right: 'Each further tree brings at most as much as the one before it: the steps of the take-back way show this, where an offer never is larger than the last one taken. So at a price `p` exactly those trees pay that bring at least `p`, one after the other. The highest price at which `k` trees still pay is what the `k`-th tree brings. At this price the best plan for `k` trees is among the best of all plans, even if another number of trees reaches the same value. Its value plus `k · p` is therefore the largest total for `k`.',
      use: 'When “exactly k” makes a question hard that is easy without it, and each further piece brings less than the one before. Then no heap and no list are needed.',
      views: { grid: { type: 'grid', label: 'gains, and what is left after the price' } },
      *steps({ gains, k }) {
        const n = gains.length
        const plant = (price) => {
          let top = null
          for (const [from, to] of [[1, n], [0, n - 1]]) {
            let before = [0, []], best = [0, []]
            for (let i = from; i < to; i++) {
              const more = [before[0] + gains[i] - price, [...before[1], i]]
              before = best
              if (more[0] > best[0] || (more[0] === best[0] && more[1].length > best[1].length)) best = more
            }
            if (!top || best[0] > top[0] || (best[0] === top[0] && best[1].length > top[1].length)) top = best
          }
          return top
        }
        const draw = (price, set = []) => ({ rows: [gains.map(text), gains.map((x) => (price === null ? '' : text(x - price)))], left: ['gain', 'left'], tone: { good: set.flatMap((i) => [[0, i], [1, i]]) } })
        let low = -sum(gains.map(Math.abs)), high = Math.max(...gains)
        yield { at: 'begin', say: `A tree brings at most ${text(high)}, and a further one costs at most ${-low}. The price lies between ${text(low)} and ${text(high)}.`, vars: { low, high }, grid: draw(null) }
        while (low < high) {
          const price = low + Math.floor((high - low + 1) / 2), [, set] = plant(price), enough = set.length >= k
          const was = { low, high }
          if (enough) low = price
          else high = price - 1
          yield { at: ['half', 'plant', enough ? 'low' : 'high'], say: `Price ${text(price)}: ${trees(set.length)} ${set.length === 1 ? 'pays' : 'pay'}. ${enough ? `That is enough for ${k}, so try a higher price.` : `Too few, so the price has to go down.`}`, vars: { ...was, price }, grid: draw(price, set) }
        }
        const [value, set] = plant(low), total = value + low * k
        yield { at: ['plant', 'end'], say: `The price is ${text(low)}, and the best plan is worth ${text(value)} after it. Give it back ${k === 1 ? 'once' : `${k} times`}: ${text(value)} ${low < 0 ? '−' : '+'} ${Math.abs(low * k)} = ${text(total)}.`, vars: { price: low, total }, grid: draw(low, set) }
        return total
      },
      code: {
        python: `
def best_gain(gains, k):
    big = len(gains) + 1                               #@ begin
    low, high = -sum(map(abs, gains)), max(gains)      #@ begin

    def plant(price):
        # value and number of trees in one number: value * big + trees
        worth = [(gain - price) * big + 1 for gain in gains]   #@ plant
        found = []                                     #@ plant
        for row in (worth[1:], worth[:-1]):            #@ plant
            before = best = 0                          #@ plant
            for tree in row:                           #@ plant
                more = before + tree                   #@ plant
                before = best                          #@ plant
                if more > best:                        #@ plant
                    best = more                        #@ plant
            found.append(best)                         #@ plant
        return max(found)                              #@ plant

    while low < high:                                  #@ half
        price = low + (high - low + 1) // 2            #@ half
        if plant(price) % big >= k:                    #@ half
            low = price                                #@ low
        else:
            high = price - 1                           #@ high
    return plant(low) // big + low * k                 #@ end
`,
        js: `
function bestGain(gains, k) {
  const n = gains.length;                              //@ begin
  let low = 0, high = -Infinity;                       //@ begin
  for (const gain of gains) {                          //@ begin
    low -= Math.abs(gain);                             //@ begin
    high = Math.max(high, gain);                       //@ begin
  }
  function plant(price) {
    const top = { value: 0, trees: 0 };                //@ plant
    for (let from = 0; from < 2; from++) {             //@ plant
      let before = 0, treesBefore = 0, best = 0, trees = 0;   //@ plant
      for (let i = from; i < from + n - 1; i++) {      //@ plant
        const more = before + gains[i] - price, count = treesBefore + 1;   //@ plant
        before = best;                                 //@ plant
        treesBefore = trees;                           //@ plant
        if (more > best || (more === best && count > trees)) {   //@ plant
          best = more;                                 //@ plant
          trees = count;                               //@ plant
        }
      }
      if (best > top.value || (best === top.value && trees > top.trees)) {   //@ plant
        top.value = best;                              //@ plant
        top.trees = trees;                             //@ plant
      }
    }
    return top;                                        //@ plant
  }
  while (low < high) {                                 //@ half
    const price = low + Math.floor((high - low + 1) / 2);   //@ half
    if (plant(price).trees >= k) low = price;          //@ half low
    else high = price - 1;                             //@ high
  }
  return plant(low).value + low * k;                   //@ end
}
`,
        java: `
class Solution {
  // value and number of trees of the best plan at this price
  static long[] plant(int[] gains, long price) {
    long[] top = {0, 0};                               //@ plant
    for (int from = 0; from < 2; from++) {             //@ plant
      long before = 0, treesBefore = 0, best = 0, trees = 0;   //@ plant
      for (int i = from; i < from + gains.length - 1; i++) {   //@ plant
        long more = before + gains[i] - price, count = treesBefore + 1;   //@ plant
        before = best;                                 //@ plant
        treesBefore = trees;                           //@ plant
        if (more > best || (more == best && count > trees)) {   //@ plant
          best = more;                                 //@ plant
          trees = count;                               //@ plant
        }
      }
      if (best > top[0] || (best == top[0] && trees > top[1])) {   //@ plant
        top = new long[] {best, trees};                //@ plant
      }
    }
    return top;                                        //@ plant
  }

  static long bestGain(int[] gains, int k) {
    long low = 0, high = Long.MIN_VALUE;               //@ begin
    for (int gain : gains) {                           //@ begin
      low -= Math.abs(gain);                           //@ begin
      high = Math.max(high, gain);                     //@ begin
    }
    while (low < high) {                               //@ half
      long price = low + (high - low + 1) / 2;         //@ half
      if (plant(gains, price)[1] >= k) low = price;    //@ half low
      else high = price - 1;                           //@ high
    }
    return plant(gains, low)[0] + low * k;             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

// value and number of trees of the best plan at this price
pair<long long, int> plant(vector<int>& gains, long long price) {
  pair<long long, int> top = {0, 0};                   //@ plant
  int n = gains.size();                                //@ plant
  for (int from = 0; from < 2; from++) {               //@ plant
    pair<long long, int> before = {0, 0}, best = {0, 0};   //@ plant
    for (int i = from; i < from + n - 1; i++) {        //@ plant
      pair<long long, int> more = {before.first + gains[i] - price, before.second + 1};   //@ plant
      before = best;                                   //@ plant
      best = max(best, more);                          //@ plant
    }
    top = max(top, best);                              //@ plant
  }
  return top;                                          //@ plant
}

long long bestGain(vector<int>& gains, int k) {
  long long low = 0, high = -1000000;                  //@ begin
  for (int gain : gains) {                             //@ begin
    low -= abs(gain);                                  //@ begin
    high = max(high, (long long)gain);                 //@ begin
  }
  while (low < high) {                                 //@ half
    long long price = low + (high - low + 1) / 2;      //@ half
    if (plant(gains, price).second >= k) low = price;  //@ half low
    else high = price - 1;                             //@ high
  }
  return plant(gains, low).first + low * k;            //@ end
}
`,
      },
    },
    {
      id: 'leave-a-way-back',
      name: 'Take the best and leave a way back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The heap is filled once. Then each of the k trees costs one look for the best, a few arrows in the ring and one new entry. Every old entry is thrown away at most once.',
      idea: [
        'Plant at the best place `i`. It may turn out later that both neighbours would have been better. So do not cross the three places off. Let them melt into one node that is worth **left + right − middle**.',
        'If this node is the best one later on, take it like any other. That means: dig out the middle, plant left and right. It is one tree more, and the total is right again.',
        'The new node may melt with its neighbours once more, and then stands for a whole stretch in which trees and gaps change places. A linked ring tells who is beside whom after all this melting, and a heap tells which node is the best. Entries of swallowed nodes are skipped when they come up.',
      ],
      right: [
        'Compare the best plan A for some number of trees with the best plan B for one more. Places that only one of them uses lie in stretches where A and B take turns. In the end B has one tree more, so there is a stretch where it has one more, and the other stretches together come out even. Turning those round cannot help A, or A would not be the best. So turning one single stretch leads from A to a plan as good as B.',
        'Such a stretch begins and ends with a gap whose outer neighbour is a gap too. These are exactly the nodes of the ring, and the value of a node is what turning it brings. So the best node is the best step.',
      ],
      use: 'When you may choose k things that block their neighbours. The same way back works for k separate stretches of a row, and for buying and selling k times.',
      views: { ring: { type: 'graph', label: 'nodes of the ring' }, planted: { type: 'row', label: 'trees now' } },
      *steps({ gains, k }) {
        const n = gains.length, value = [...gains], left = range(0, n).map((i) => (i + n - 1) % n), right = range(0, n).map((i) => (i + 1) % n)
        const gone = Array(n).fill(false), notes = Array(n).fill(''), on = range(0, n).map((i) => [i]), off = range(0, n).map(() => [])
        const pos = circle(n)
        let set = [], total = 0, heap = range(0, n).map((i) => [value[i], i])
        const sort = () => heap.sort((a, b) => b[0] - a[0] || a[1] - b[1])
        const draw = (tone = {}, row = {}) => {
          const live = range(0, n).filter((i) => !gone[i])
          const edges = live.length < 2 ? [] : live.map((i) => [i, right[i]]).filter(([a, b]) => live.length > 2 || a < b)
          return { ring: { nodes: value.map(text), edges, pos, notes: [...notes], tone: { ...tone, gone: range(0, n).filter((i) => gone[i]) } }, planted: { cells: gains.map(text), tone: { good: set.filter((i) => !(row.now ?? []).includes(i)), ...row } } }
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
          const does = off[i].length ? `Dig out ${named(off[i].map((x) => text(gains[x])))}, plant ${named(on[i].map((x) => text(gains[x])))}` : 'Plant there'
          yield { at: [...(old.length ? ['skip'] : []), 'take'], say: `${skipped}The best node is worth ${text(value[i])}. ${does}: ${trees(t)}, total ${text(total)}.`, vars: { total }, ...draw({ now: [i] }, { now: on[i], ...(off[i].length ? { bad: off[i] } : {}) }) }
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
        yield { at: 'end', say: `${trees(k)} ${k === 1 ? 'stands' : 'stand'}. Return the total, ${text(total)}.`, vars: { total }, ...draw() }
        return total
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def best_gain(gains, k):
    n, total = len(gains), 0                           #@ begin
    value = gains[:]                                   #@ begin
    left = [(i - 1) % n for i in range(n)]             #@ begin
    right = [(i + 1) % n for i in range(n)]            #@ begin
    gone = [False] * n                                 #@ begin
    heap = [(-gain, i) for i, gain in enumerate(gains)]   #@ begin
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
function bestGain(gains, k) {
  const n = gains.length, value = gains.slice(), heap = [];   //@ begin
  const left = gains.map((_, i) => (i + n - 1) % n);   //@ begin
  const right = gains.map((_, i) => (i + 1) % n);      //@ begin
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
  for (let trees = 0; trees < k; trees++) {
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
  static long bestGain(int[] gains, int k) {
    int n = gains.length;                              //@ begin
    long total = 0;                                    //@ begin
    long[] value = new long[n];                        //@ begin
    int[] left = new int[n], right = new int[n];       //@ begin
    boolean[] gone = new boolean[n];                   //@ begin
    PriorityQueue<Integer> heap =                      //@ begin
        new PriorityQueue<>((x, y) -> Long.compare(value[y], value[x]));   //@ begin
    for (int i = 0; i < n; i++) {                      //@ begin
      value[i] = gains[i];                             //@ begin
      left[i] = (i + n - 1) % n;                       //@ begin
      right[i] = (i + 1) % n;                          //@ begin
      heap.add(i);                                     //@ begin
    }
    for (int trees = 0; trees < k; trees++) {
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

long long bestGain(vector<int>& gains, int k) {
  int n = gains.size();                                //@ begin
  long long total = 0;                                 //@ begin
  vector<long long> value(gains.begin(), gains.end()); //@ begin
  vector<int> left(n), right(n);                       //@ begin
  vector<bool> gone(n, false);                         //@ begin
  priority_queue<pair<long long, int>> heap;           //@ begin
  for (int i = 0; i < n; i++) {                        //@ begin
    left[i] = (i + n - 1) % n;                         //@ begin
    right[i] = (i + 1) % n;                            //@ begin
    heap.push({value[i], i});                          //@ begin
  }
  for (int trees = 0; trees < k; trees++) {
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
      name: 'Always plants at the best free place',
      js: `
function bestGain(gains, k) {
  const n = gains.length, taken = Array(n).fill(false);
  let total = 0, count = 0;
  for (const i of gains.map((_, i) => i).sort((a, b) => gains[b] - gains[a])) {
    if (count === k) break;
    if (taken[i] || taken[(i + 1) % n] || taken[(i + n - 1) % n]) continue;
    taken[i] = true;
    total += gains[i];
    count++;
  }
  return total;
}
`,
    },
    { name: 'Treats the ring as a row', js: withHeap({ row: true }) },
    { name: 'Stops when a tree would cost something', js: withHeap({ stop: 'if (value[i] < 0) break;' }) },
    { name: 'Takes places that have been swallowed', js: withHeap({ skip: false }) },
    { name: 'Adds the neighbours and keeps the middle', js: withHeap({ back: 'value[a] + value[b]' }) },
    { name: 'Forgets one arrow back to the melted place', js: withHeap({ arrows: 'left[right[i]] = i;' }) },
    { name: 'Adds up in 32 bits', js: withHeap({ add: '(total + value[i]) | 0' }) },
    {
      name: 'Gives the price back for the wrong number of trees',
      js: `
function bestGain(gains, k) {
  const n = gains.length;
  let low = 0, high = -Infinity;
  for (const gain of gains) { low -= Math.abs(gain); high = Math.max(high, gain); }
  function plant(price) {
    let top = [0, 0];
    for (let from = 0; from < 2; from++) {
      let a = 0, trees = 0, b = 0, count = 0;
      for (let i = from; i < from + n - 1; i++) {
        const more = a + gains[i] - price, c = trees + 1;
        a = b; trees = count;
        if (more > b || (more === b && c > count)) { b = more; count = c; }
      }
      if (b > top[0] || (b === top[0] && count > top[1])) top = [b, count];
    }
    return top;
  }
  while (low < high) {
    const price = low + Math.floor((high - low + 1) / 2);
    if (plant(price)[1] >= k) low = price;
    else high = price - 1;
  }
  const [value, count] = plant(low);
  return value + low * count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Never changing your mind', text: 'The best single place can block two that bring more together. Sorting the places and planting wherever it is still allowed cannot repair that, and with many trees it even runs out of free places.', wrong: 'Always plants at the best free place', shows: { gains: [4, 7, 8, 7, 1, 1], k: 2 } },
    { title: 'Forgetting the seam', text: 'The first and the last place are neighbours. In the linked ring this comes for free: left of the first place is the last one. In a table it takes two rounds.', wrong: 'Treats the ring as a row', shows: { gains: [6, 1, 2, 7], k: 2 } },
    { title: 'Leaving swallowed places in play', text: 'The heap still holds the entries of the two neighbours. Mark them as gone and skip them when they come up. Otherwise a tree is planted right beside another one.', wrong: 'Takes places that have been swallowed', shows: { gains: [1, 6, 7, 6, 1, 2], k: 2 } },
    { title: 'Planting at most k trees', text: 'The question says exactly `k`. If nothing but losses is left, the smallest loss has to be taken.', wrong: 'Stops when a tree would cost something', shows: { gains: [5, -1, -2, -3], k: 2 } },
    { title: 'Mixing up the arrows while melting', text: 'Read the outer neighbours from the two swallowed nodes before anything is overwritten, and then set four arrows: two in the new node, and one in each outer neighbour that leads back to it.', wrong: 'Forgets one arrow back to the melted place', shows: { gains: [8, 6, 3, 8, 3, 1, 5, 7], k: 4 } },
  ],
  questions: [
    { q: 'How do I find out which places get a tree?', a: 'Let each node remember the two nodes it swallowed. At the end, unfold the nodes that were taken: one that was taken an odd number of times gives its tree to the middle, otherwise to both sides. Or keep a list of the steps and replay them.' },
    { q: 'What if at most k trees are allowed?', a: 'Then stop as soon as the best node is worth less than 0. Each later offer would be worth no more than this one.' },
    { q: 'Why does an offer never become larger than the last one?', a: 'The node taken was the best, so neither neighbour is worth more than it. Left + right − middle is then at most the middle itself. That is also why the way over the price works.' },
    { q: 'What changes for a row with two ends?', a: 'Put a node with a hopeless value, such as −10¹³, at each end. A melting that reaches the end becomes hopeless too, and nobody takes it.' },
    { q: 'And if two trees need two empty places between them?', a: 'Then this way back is no longer enough, because a planted tree blocks four places and the stretches overlap. The table still works: look three places back instead of two.' },
  ],
  related: ['largest-sum-without-neighbours-in-a-ring', 'merge-neighbouring-piles', 'rounds-of-a-duel-in-a-row', 'turn-the-wheels-of-a-lock-in-stretches'],
}
