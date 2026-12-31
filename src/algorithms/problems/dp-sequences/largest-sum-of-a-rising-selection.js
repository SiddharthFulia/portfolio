const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const added = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${sumOf(xs)}` : `${xs[0]} alone`)
// The cells of a Fenwick tree: those that make up the ranks 1 to r, and those that cover rank r
const before = (r) => { const out = []; for (; r > 0; r -= r & -r) out.push(r); return out }
const covering = (r, m) => { const out = []; for (; r <= m; r += r & -r) out.push(r); return out }

export default {
  rank: 146,
  title: 'Largest sum of a rising selection',
  also: ['maximum sum increasing subsequence', 'heaviest increasing subsequence'],
  level: 'medium',
  tags: ['dynamic programming', 'fenwick tree', 'coordinate compression', 'recursion'],
  topics: ['dp-lis', 'fenwick-trees'],
  about: 'Choose numbers from a list that rise from left to right, and make their total as large as possible.',

  task: [
    'Weights lie in a row on the floor of a gym. You walk along the row once, from left to right, and lift some of them. Each weight you lift has to be heavier than the one you lifted before. You cannot go back.',
    '`weights` names them in kilos, in the order in which they lie there. Return the largest total you can lift.',
  ],
  call: {
    name: 'heaviestRise',
    takes: { weights: { type: 'int[]', label: 'Weights', min: 1, max: 50000, least: 1, upTo: 20000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { weights: [5, 1, 12, 2, 10, 11, 8] }, out: 26, why: '5 + 10 + 11 = 26. The longest rise is 1, 2, 10, 11, but it brings only 24.' },
    { in: { weights: [9, 4, 3] }, out: 9, why: 'After any of them nothing heavier follows. So take the heaviest one alone.' },
    { in: { weights: [3, 3, 4] }, out: 7, why: 'Only one of the two 3 counts, because equal is not heavier.' },
  ],
  limits: [
    { is: '1 to 20,000 weights', so: 'Looking back at all earlier weights for each one is 200 million steps. That is fine in C++ and too slow in Python.' },
    { is: 'Each weight from 1 to 50,000', so: 'No total is larger than about 800 million, so 32 bits are enough.' },
  ],
  hints: [
    'Say which weight you lift last. What is the most you can have lifted before it?',
    'Give each place a number: the largest total of a rise that ends exactly with this weight. Which earlier places are allowed to stand before it?',
    'For each weight you need the largest number among all lighter weights that came earlier. Is there a structure that answers this without looking at all of them?',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights' } },
    *steps({ weights }) {
      const draw = (say, tone = {}) => ({ say, weights: { cells: weights, tone } })
      yield draw('Seven weights in a row. You walk from left to right and lift some of them.')
      yield draw('12 and then 10 is not allowed. The next one has to be heavier.', { bad: [2, 4] })
      yield draw('1, 2, 10, 11 rises. The total is 24.', { pair: [1, 3, 4, 5] })
      yield draw('5, 10, 11 rises too. These are only three weights, but the total is 26.', { good: [0, 4, 5] })
      yield draw('No other rise is heavier. Return the total 26, not the number of weights.', { good: [0, 4, 5] })
    },
  },
  cases: [
    { name: 'One weight', in: { weights: [7] } },
    { name: 'Rising all the way', in: { weights: [1, 2, 3, 4, 5] } },
    { name: 'All equal', in: { weights: [6, 6, 6] } },
    { name: 'One heavy weight beats many', in: { weights: [1, 2, 3, 50, 4, 5] } },
    { name: 'Two heavy ones before three light ones', in: { weights: [30, 31, 1, 2, 3] } },
    { name: 'The best one ends early', in: { weights: [10, 20, 30, 1, 2, 3] } },
    { name: 'Two rises that cross', in: { weights: [10, 1, 11, 2, 12, 3] } },
    { name: 'Lightest and heaviest', in: { weights: [1, 50000, 2, 49999] } },
    { name: 'An equal weight comes later', in: { weights: [4, 9, 4, 6, 9] } },
  ],
  large: [1000, 20000],
  random: (r, n = r.int(1, 8)) => ({ weights: r.ints(n, 1, n > 8 ? 50000 : r.pick([5, 12, 30])) }),
  worst: (n) => ({ weights: range(1, n + 1) }),

  approaches: [
    {
      id: 'every-rise',
      name: 'Try every rising selection',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If the weights rise all the way, every selection is allowed, and there are 2ⁿ of them. With 30 weights that is already a billion.',
      idea: [
        'Walk along the row and decide at each weight: lift it, if it is heavier than the last one, or walk past. Two answers at each place give all the rises there are.',
        'The function needs to know two things: at which place you are, and how heavy the last weight was.',
      ],
      right: 'Every rise is a row of yes and no answers, one for each weight, and at no point is a yes given that the rule forbids. The function goes through exactly these rows. It returns the larger one of both answers at each place, so in the end the largest total of all.',
      use: 'For up to 20 weights, and to check the faster ways.',
      views: { weights: { type: 'row', label: 'weights' } },
      *steps({ weights }) {
        const n = weights.length
        let tried = 0, top = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { tried, 'best so far': top }, weights: { cells: weights, tone } })
        yield draw('take', 'At each weight, first lift it and walk on. Later come back and walk past it instead.')
        function* from(i, chosen, mark) {
          if (i === n) return 0
          const last = chosen.length ? weights[chosen.at(-1)] : 0
          let best = 0
          if (weights[i] > last) {
            const now = [...chosen, i], total = sumOf(now.map((k) => weights[k])), more = total > top
            tried++
            top = Math.max(top, total)
            yield draw(mark ? ['leave', 'take'] : 'take', `${added(now.map((k) => weights[k]))}.${more ? ' That is the most so far.' : ` The best stays ${top}.`}`, { [more ? 'good' : 'pair']: now, gone: range(0, i).filter((k) => !chosen.includes(k)) })
            best = weights[i] + (yield* from(i + 1, now, false))
          }
          return Math.max(best, yield* from(i + 1, chosen, true))
        }
        const answer = yield* from(0, [], false)
        yield draw('end', `There were ${tried} ${tried === 1 ? 'rise' : 'rises'} to try. The heaviest one brings ${answer}.`)
        return answer
      },
      code: {
        python: `
def heaviest_rise(weights):
    def best_from(i, last):
        if i == len(weights):
            return 0
        best = 0
        if weights[i] > last:
            best = weights[i] + best_from(i + 1, weights[i])   #@ take
        return max(best, best_from(i + 1, last))               #@ leave

    return best_from(0, 0)                                     #@ end
`,
        js: `
function heaviestRise(weights) {
  function bestFrom(i, last) {
    if (i === weights.length) return 0;
    let best = 0;
    if (weights[i] > last) best = weights[i] + bestFrom(i + 1, weights[i]);   //@ take
    return Math.max(best, bestFrom(i + 1, last));              //@ leave
  }
  return bestFrom(0, 0);                                       //@ end
}
`,
        java: `
class Solution {
  static int heaviestRise(int[] weights) {
    return bestFrom(weights, 0, 0);                            //@ end
  }

  static int bestFrom(int[] weights, int i, int last) {
    if (i == weights.length) return 0;
    int best = 0;
    if (weights[i] > last) best = weights[i] + bestFrom(weights, i + 1, weights[i]);   //@ take
    return Math.max(best, bestFrom(weights, i + 1, last));     //@ leave
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<int>& weights, size_t i, int last) {
  if (i == weights.size()) return 0;
  int best = 0;
  if (weights[i] > last) best = weights[i] + bestFrom(weights, i + 1, weights[i]);   //@ take
  return max(best, bestFrom(weights, i + 1, last));            //@ leave
}

int heaviestRise(const vector<int>& weights) {
  return bestFrom(weights, 0, 0);                              //@ end
}
`,
      },
    },
    {
      id: 'best-total-ending-here',
      name: 'The best total that ends with each weight',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each weight all earlier ones are compared. For 20,000 weights that is 200 million comparisons.',
      idea: [
        'Ask for each weight: how much can I have lifted at most when this one is the last? Before it stands a lighter one that came earlier, or nothing. So take the largest answer among these and add the weight itself.',
        'Going from left to right, all the earlier answers are already in the list `best`. The largest entry of the whole list is the result.',
      ],
      right: 'Cut the last weight off the best rise that ends here. What is left ends with an earlier, lighter weight, and it must be the best rise that ends there, or a better one could take its place. All lighter weights before this one are compared, so that one is among them.',
      use: 'Easy to write, and it is enough for a few thousand weights. If you want the weights themselves, remember for each place which earlier one it was built on.',
      views: { weights: { type: 'row', label: 'weights' }, best: { type: 'row', label: 'best: largest total that ends here' } },
      *steps({ weights }) {
        const best = [], from = []
        const chain = (i) => { const way = []; while (i !== undefined) { way.push(i); i = from[i] } return way }
        for (let i = 0; i < weights.length; i++) {
          const fit = range(0, i).filter((j) => weights[j] < weights[i]), j = fit.reduce((a, b) => (a === undefined || best[b] > best[a] ? b : a), undefined)
          best.push(weights[i] + (j === undefined ? 0 : best[j]))
          from[i] = j
          yield { at: ['look', 'write'], say: fit.length ? `Lighter than ${weights[i]} and earlier: ${spoken(fit.map((k) => weights[k]))}. The best total among them is ${best[j]}, so ${best[j]} + ${weights[i]} = ${best[i]}.` : `Nothing lighter stands before ${weights[i]}, so it is lifted alone: ${best[i]}.`, vars: { i, 'best[i]': best[i] }, weights: { cells: weights, at: { i }, tone: { pair: fit, good: [i] } }, best: { cells: best, at: { i }, tone: { pair: j === undefined ? [] : [j], good: [i] } } }
        }
        const top = Math.max(...best), end = best.indexOf(top)
        yield { at: 'end', say: `The largest entry is ${top}. It came from ${spoken(chain(end).reverse().map((k) => weights[k]))}.`, vars: { heaviest: top }, weights: { cells: weights, at: {}, tone: { good: chain(end) } }, best: { cells: best, at: {}, tone: { good: [end] } } }
        return top
      },
      code: {
        python: `
def heaviest_rise(weights):
    best = []
    for i, weight in enumerate(weights):
        lighter = 0
        for j in range(i):                                 #@ look
            if weights[j] < weight and best[j] > lighter:  #@ look
                lighter = best[j]
        best.append(lighter + weight)                      #@ write
    return max(best)                                       #@ end
`,
        js: `
function heaviestRise(weights) {
  const best = [];
  for (let i = 0; i < weights.length; i++) {
    let lighter = 0;
    for (let j = 0; j < i; j++) {                          //@ look
      if (weights[j] < weights[i] && best[j] > lighter) lighter = best[j];   //@ look
    }
    best.push(lighter + weights[i]);                       //@ write
  }
  return best.reduce((a, b) => Math.max(a, b));            //@ end
}
`,
        java: `
class Solution {
  static int heaviestRise(int[] weights) {
    int[] best = new int[weights.length];
    int answer = 0;
    for (int i = 0; i < weights.length; i++) {
      int lighter = 0;
      for (int j = 0; j < i; j++) {                        //@ look
        if (weights[j] < weights[i] && best[j] > lighter) lighter = best[j];   //@ look
      }
      best[i] = lighter + weights[i];                      //@ write
      answer = Math.max(answer, best[i]);
    }
    return answer;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int heaviestRise(const vector<int>& weights) {
  vector<int> best;
  for (size_t i = 0; i < weights.size(); i++) {
    int lighter = 0;
    for (size_t j = 0; j < i; j++) {                       //@ look
      if (weights[j] < weights[i] && best[j] > lighter) lighter = best[j];   //@ look
    }
    best.push_back(lighter + weights[i]);                  //@ write
  }
  return *max_element(best.begin(), best.end());           //@ end
}
`,
      },
    },
    {
      id: 'fenwick-tree-of-best-totals',
      name: 'Ask a Fenwick tree for the best lighter one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting, and then for each weight one question and one change of the tree. Both touch at most log₂ n cells, that is 15 for 20,000 weights.',
      idea: [
        'The slow part is always the same question: what is the best total among all lighter weights so far? Sort the different weights once and give each its rank, 1 for the lightest. Then the question reads: what is the largest value among the ranks below mine?',
        'A Fenwick tree answers just that. Cell r covers a stretch of ranks that ends with r, and holds the largest total in it. A few cells laid side by side make up all ranks from 1 to any number. A new total goes into each cell that covers its rank.',
      ],
      right: 'The weights are taken from left to right, so the tree only knows weights that came earlier. Asking for the ranks below the own one leaves out equal and heavier weights. What comes back is the same number that the loop over all earlier places would find. A total in the tree only ever gets larger, so keeping the maximum in each cell is enough.',
      use: 'For long lists. The same tree finds the longest rise if you add 1 instead of the weight.',
      views: { weights: { type: 'row', label: 'weights' }, tree: { type: 'grid', label: 'tree: one cell for each rank' } },
      *steps({ weights }) {
        const sorted = [...new Set(weights)].sort((a, b) => a - b), m = sorted.length, tree = Array(m + 1).fill(0)
        const columns = (cells) => cells.map((r) => [1, r - 1])
        const draw = (at, say, i, vars, tone = {}) => ({ at, say, vars, weights: { cells: weights, at: { i: i ?? null }, tone: i === undefined ? {} : { gone: range(0, i), now: [i] } }, tree: { rows: [sorted, tree.slice(1)], top: range(1, m + 1).map(String), left: ['kilos', 'best'], tone } })
        yield draw('rank', `Sorted, the different weights get the ranks 1 to ${m}. The tree has a cell for each and holds only zeros yet.`, undefined, {})
        let answer = 0
        for (let i = 0; i < weights.length; i++) {
          const rank = sorted.indexOf(weights[i]) + 1, asked = before(rank - 1), lighter = Math.max(0, ...asked.map((r) => tree[r]))
          yield draw(rank === 1 ? 'ask' : ['ask', 'cells'], rank === 1 ? `${weights[i]} has rank 1. Nothing is lighter, so nothing can come before it.` : `${weights[i]} has rank ${rank}. ${asked.length === 1 ? `Cell ${asked[0]} covers` : `The cells ${spoken(asked)} together cover`} ${rank === 2 ? 'rank 1' : `the ranks 1 to ${rank - 1}`}. The best total there is ${lighter}.`, i, { rank, lighter }, { now: [[0, rank - 1]], pair: columns(asked) })
          const total = lighter + weights[i], put = covering(rank, m)
          for (const r of put) tree[r] = Math.max(tree[r], total)
          answer = Math.max(answer, total)
          yield draw(['total', 'write'], `${lighter} + ${weights[i]} = ${total}. ${put.length === 1 ? `Only cell ${put[0]} covers rank ${rank}` : `The cells ${spoken(put)} cover rank ${rank}`}, so ${put.length === 1 ? 'it gets' : 'they get'} ${total} if that is more.`, i, { rank, total, answer }, { now: [[0, rank - 1]], good: columns(put) })
        }
        yield draw('end', `All weights are done. The largest total was ${answer}.`, undefined, { answer })
        return answer
      },
      code: {
        python: `
def heaviest_rise(weights):
    rank = {w: r for r, w in enumerate(sorted(set(weights)), 1)}   #@ rank
    tree = [0] * (len(rank) + 1)
    answer = 0
    for weight in weights:
        lighter, r = 0, rank[weight] - 1
        while r > 0:                             #@ ask
            lighter = max(lighter, tree[r])      #@ cells
            r -= r & -r                          #@ cells
        total = lighter + weight                 #@ total
        answer = max(answer, total)
        r = rank[weight]
        while r < len(tree):                     #@ write
            tree[r] = max(tree[r], total)        #@ write
            r += r & -r
    return answer                                #@ end
`,
        js: `
function heaviestRise(weights) {
  const sorted = [...new Set(weights)].sort((a, b) => a - b);    //@ rank
  const rank = new Map(sorted.map((w, i) => [w, i + 1]));        //@ rank
  const tree = new Array(sorted.length + 1).fill(0);
  let answer = 0;
  for (const weight of weights) {
    let lighter = 0;
    for (let r = rank.get(weight) - 1; r > 0; r -= r & -r) {     //@ ask
      lighter = Math.max(lighter, tree[r]);                      //@ cells
    }
    const total = lighter + weight;                              //@ total
    answer = Math.max(answer, total);
    for (let r = rank.get(weight); r < tree.length; r += r & -r) {   //@ write
      tree[r] = Math.max(tree[r], total);                        //@ write
    }
  }
  return answer;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int heaviestRise(int[] weights) {
    int[] sorted = Arrays.stream(weights).distinct().sorted().toArray();   //@ rank
    int[] tree = new int[sorted.length + 1];
    int answer = 0;
    for (int weight : weights) {
      int rank = Arrays.binarySearch(sorted, weight) + 1;
      int lighter = 0;
      for (int r = rank - 1; r > 0; r -= r & -r) {               //@ ask
        lighter = Math.max(lighter, tree[r]);                    //@ cells
      }
      int total = lighter + weight;                              //@ total
      answer = Math.max(answer, total);
      for (int r = rank; r < tree.length; r += r & -r) {         //@ write
        tree[r] = Math.max(tree[r], total);                      //@ write
      }
    }
    return answer;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int heaviestRise(const vector<int>& weights) {
  vector<int> sorted = weights;
  sort(sorted.begin(), sorted.end());                            //@ rank
  sorted.erase(unique(sorted.begin(), sorted.end()), sorted.end());   //@ rank
  vector<int> tree(sorted.size() + 1, 0);
  int answer = 0, cells = tree.size();
  for (int weight : weights) {
    int rank = lower_bound(sorted.begin(), sorted.end(), weight) - sorted.begin() + 1;
    int lighter = 0;
    for (int r = rank - 1; r > 0; r -= r & -r) {                 //@ ask
      lighter = max(lighter, tree[r]);                           //@ cells
    }
    int total = lighter + weight;                                //@ total
    answer = max(answer, total);
    for (int r = rank; r < cells; r += r & -r) {                 //@ write
      tree[r] = max(tree[r], total);                             //@ write
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the total of the longest rising selection',
      js: `
function heaviestRise(weights) {
  const count = weights.map(() => 1), total = [...weights];
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < i; j++) {
      if (weights[j] >= weights[i]) continue;
      if (count[j] + 1 > count[i] || (count[j] + 1 === count[i] && total[j] + weights[i] > total[i])) {
        count[i] = count[j] + 1;
        total[i] = total[j] + weights[i];
      }
    }
  }
  const longest = Math.max(...count);
  return Math.max(...total.filter((_, i) => count[i] === longest));
}
`,
    },
    {
      name: 'Lifts every weight that is heavier than the last one lifted',
      js: `
function heaviestRise(weights) {
  let last = 0, total = 0;
  for (const weight of weights) if (weight > last) { total += weight; last = weight; }
  return total;
}
`,
    },
    {
      name: 'Returns the best total that ends with the last weight',
      js: `
function heaviestRise(weights) {
  const best = [...weights];
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < i; j++) if (weights[j] < weights[i]) best[i] = Math.max(best[i], best[j] + weights[i]);
  }
  return best[weights.length - 1];
}
`,
    },
    {
      name: 'Lets an equal weight follow',
      js: `
function heaviestRise(weights) {
  const best = [...weights];
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < i; j++) if (weights[j] <= weights[i]) best[i] = Math.max(best[i], best[j] + weights[i]);
  }
  return Math.max(...best);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the longest rise', text: 'More weights do not mean more kilos. A single heavy weight can beat a long row of light ones, so compare the totals and not the counts.', wrong: 'Takes the total of the longest rising selection', shows: { weights: [1, 9, 2, 3] } },
    { title: 'Lifting whatever is heavier', text: 'A heavy weight at the front blocks everything lighter that follows. Whether that is worth it is only known at the end.', wrong: 'Lifts every weight that is heavier than the last one lifted', shows: { weights: [7, 5, 6] } },
    { title: 'Returning the last entry', text: 'The best rise can end anywhere. The answer is the largest entry of the list, not the last one.', wrong: 'Returns the best total that ends with the last weight', shows: { weights: [8, 1] } },
    { title: 'Asking the tree for the own rank as well', text: 'The question goes to `rank - 1`. With `rank` an equal weight that came earlier would be counted, and equal is not heavier.', wrong: 'Lets an equal weight follow', shows: { weights: [3, 3] } },
  ],
  questions: [
    { q: 'Why does the fast method for the longest rise not work here?', a: 'That method keeps one smallest end for each length. Here two rises of the same length can have different totals, and the one with the heavier end may be the better one. So one number for each length is not enough, and the question goes over the values instead.' },
    { q: 'Why ranks and not the weights themselves?', a: 'The tree needs one cell for each possible number. With ranks it has as many cells as there are different weights, however large they are. Only the order matters, and the ranks keep it.' },
    { q: 'What if weights could be negative?', a: 'Then a rise with a total below 0 must not be carried on, starting afresh is better. The start value 0 of `lighter` already sees to that. Only `answer` would have to begin with the first weight instead of 0.' },
    { q: 'How do I get the weights and not only the total?', a: 'Store in each cell also the place at which its total ended, and for each place the one it was built on. From the place with the largest total walk back along these.' },
    { q: 'Can a segment tree do the same?', a: 'Yes. It finds the maximum of any stretch, not only of beginnings, and takes about twice the memory. Since the question always starts with rank 1, the shorter Fenwick tree is enough.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-rising-stretch', 'piles-in-a-game-of-patience'],
}
