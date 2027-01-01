const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const pairsSaid = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const SALES = { type: 'row', label: 'sales' }
const highestBetween = (sales, i, j) => Math.max(0, ...sales.slice(i + 1, j))

// Two large shapes whose answer is known without a search. Tall stalls stand at the even places, small ones between them.
const TALL = 500000000, STEP = 12000
const tallAndSmall = (r, n, rankOf) => ({ sales: range(0, n).map((i) => (i % 2 ? r.int(1, 240000000) : TALL + STEP * rankOf(i / 2, Math.ceil(n / 2)))) })
const falling = (q, p) => p - 1 - q
const valley = (q, p) => (q < p >> 1 ? 2 * ((p >> 1) - q) - 1 : 2 * (q - (p >> 1)))
// All tall pairs fit, no small pair does. A small one fits every tall one from `first` up, and below it those that it can lift
const countTallAndSmall = (sales, firstOf) => {
  const p = Math.ceil(sales.length / 2)
  return range(0, sales.length - p).reduce((sum, q) => sum + firstOf(Math.floor(sales[2 * q + 1] / STEP), q, p), (p * (p - 1)) / 2)
}

// Both halves of a stretch: what each stall lacks to reach the highest one from itself to the cut
function lacksOf(sales, start, mid, end) {
  return sales.map((x, i) => (i < start || i >= end ? '' : Math.max(...(i < mid ? sales.slice(i, mid) : sales.slice(mid, i + 1))) - x))
}

// The usual mistakes in the plain walk differ in one line each. This is what they share
const wrongWalk = ({ fits = 'sales[i] + sales[j] >= highest', otherwise = '', grow = 'highest = Math.max(highest, sales[j]);' }) => `
function strongPairs(sales) {
  let count = 0;
  for (let i = 0; i < sales.length; i++) {
    let highest = 0;
    for (let j = i + 1; j < sales.length; j++) {
      if (${fits}) count++;
      ${otherwise}
      ${grow}
    }
  }
  return count;
}
`

const CUT_JS = `
function strongPairs(sales) {
  const order = sales.map((_, i) => i).sort((a, b) => sales[a] - sales[b]);  //@ order
  return pairsIn(sales, 0, sales.length, order, Array(sales.length).fill(0));  //@ end
}

function pairsIn(sales, start, end, order, lacks) {
  if (end - start < 3) return end - start - 1;            //@ small
  const mid = (start + end) >> 1;                         //@ cut
  const left = order.filter((i) => i < mid), right = order.filter((i) => i >= mid);  //@ cut
  for (let i = mid - 1, top = 0; i >= start; i--) {
    top = Math.max(top, sales[i]);                        //@ cut
    lacks[i] = top - sales[i];                            //@ cut
  }
  for (let i = mid, top = 0; i < end; i++) {
    top = Math.max(top, sales[i]);                        //@ cut
    lacks[i] = top - sales[i];                            //@ cut
  }
  const size = left.length, tree = Array(size + 1).fill(0);  //@ cut
  const waiting = left.map((i, rank) => [lacks[i], rank + 1]).sort((a, b) => a[0] - b[0]);  //@ cut
  let inside = 0, count = 0;                              //@ cut
  for (const j of right) {
    while (inside < size && waiting[inside][0] <= sales[j]) {
      add(tree, waiting[inside][1]);                      //@ enter
      inside++;                                           //@ enter
    }
    count += inside - upTo(tree, smaller(sales, left, lacks[j]));  //@ ask
  }
  count += pairsIn(sales, start, mid, left, lacks);
  count += pairsIn(sales, mid, end, right, lacks);
  return count;
}

function smaller(sales, left, limit) {
  let low = 0, high = left.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sales[left[middle]] < limit) low = middle + 1;
    else high = middle;
  }
  return low;
}

function add(tree, rank) {
  for (; rank < tree.length; rank += rank & -rank) tree[rank]++;
}

function upTo(tree, rank) {
  let total = 0;
  for (; rank > 0; rank -= rank & -rank) total += tree[rank];
  return total;
}
`

export default {
  rank: 3019,
  title: 'Pairs whose sum beats everything between them',
  also: ['count pairs by the maximum between them', 'ends that add up to at least the maximum', 'divide and conquer over the maximum', 'sum of both ends against the range maximum'],
  level: 'very hard',
  sections: ['arrays', 'range-queries'],
  parts: { 'two-pointers': 'two-walkers', arrays: 'all-stretches', 'range-queries': 'count-and-rank' },
  tags: ['divide and conquer', 'two pointers', 'fenwick tree', 'sorting'],
  topics: ['divide-conquer', 'fenwick-trees', 'sorting'],
  about: 'Two stalls of a market may team up if together they sell at least as much as each stall between them. Count such pairs.',

  task: [
    'The stalls of a market stand in one long row. `sales[i]` tells how much the stall at place i has sold.',
    'Two stalls may team up if their sales added together are at least as high as the sales of every single stall that stands between them. Two neighbours always may, since nobody stands between them.',
    'Return how many pairs of stalls may team up.',
  ],
  call: {
    name: 'strongPairs',
    takes: { sales: { type: 'int[]', label: 'Sales of each stall', min: 1, max: 1000000000, least: 2, upTo: 80000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { sales: [5, 1, 9, 2, 7, 4] }, out: 10, why: 'Five pairs are neighbours. The others are 5 and 9, 5 and 7, 5 and 4, 9 and 7, 9 and 4. So 5 and 4 reach the 9 between them exactly, but 5 and 2 do not.' },
    { in: { sales: [3, 3, 3, 3] }, out: 6, why: 'Any two stalls make 6 together, and no stall between them sold more than 3.' },
    { in: { sales: [2, 8, 1, 3] }, out: 4, why: 'Three pairs are neighbours, and 8 and 3 fit as well. The other two pairs have the 8 between them and reach only 3 and 5.' },
  ],
  limits: [
    { is: '2 to 80,000 stalls', so: 'There can be 3,199,960,000 pairs. That is too many for 32 bits, and too many to look at each of them.' },
    { is: 'Sales from 1 to 1,000,000,000', so: 'Two stalls together have at most 2,000,000,000. That still fits into 32 bits.' },
  ],
  hints: [
    'Cut the row in the middle. Pairs inside one half are the same question again, only smaller. What about a pair with one stall on each side?',
    'The highest stall between the two stands left or right of the cut. So their sum has to reach two numbers: the highest from the one stall to the cut, and the highest from the cut to the other.',
    'For each stall write down what it lacks to reach the highest one on its own side of the cut. Its partner has to bring at least that, and the other way round as well.',
  ],
  asks: {
    views: { sales: SALES },
    *steps({ sales }) {
      const draw = (say, tone = {}) => ({ say, sales: { cells: sales, tone } })
      yield draw('Six stalls and what they have sold. 1 and 9 are neighbours, so they may team up.', { good: [1, 2] })
      yield draw('5 and 2 make 7. The 9 between them sold more, so these two may not.', { bad: [0, 3], pair: [2] })
      yield draw('5 and 7 stand further apart and may all the same: 12 is more than 1, 9 and 2, each taken alone.', { good: [0, 4], pair: [1, 2, 3] })
      yield draw('5 and 4 make 9. That is just as much as the highest between them, and it is enough.', { good: [0, 5], pair: [2] })
      yield draw('Ten of the fifteen pairs may team up. Return 10.')
    },
  },
  hidden: [
    { name: 'Only two stalls', in: { sales: [4, 9] }, breaks: 'Waiting for a stall between the two. There is none, so nothing can be higher, and the one pair counts.' },
    { name: 'Exactly as much', in: { sales: [3, 8, 5] }, breaks: 'Asking for more than the highest stall between. 3 and 5 make 8, and that is enough.', catches: ['Asks for more than the highest one'] },
    { name: 'The highest stands right of the middle', in: { sales: [4, 1, 9, 2] }, breaks: 'Comparing only with the highest stall left of the cut. For 4 and 2 the 9 stands on the right side.', catches: ['Looks only left of the cut'] },
    { name: 'The highest stands left of the middle', in: { sales: [2, 9, 1, 4] }, breaks: 'Comparing only with the highest stall right of the cut. For 2 and 4 the 9 stands on the left side.', catches: ['Remembers only the last stall passed'] },
    { name: 'Two peaks of the same height', in: { sales: [3, 7, 2, 7, 5] }, breaks: 'Counting a pair once for each highest stall between them. 3 and 5 have two such stalls and are still one pair.', catches: ['Counts a pair for each highest stall'] },
    { name: 'No, and later yes again', in: { sales: [5, 9, 1, 6] }, breaks: 'Ending the walk at the first stall that does not fit. 5 and 1 stay below the 9, but 5 and 6 further right do not.', catches: ['Ends at the first pair that does not fit'] },
    { name: 'Many low ones between', in: { sales: [4, 3, 3, 3, 4] }, breaks: 'Adding up the stalls between the two. Together they have 9, but each one alone has only 3.', catches: ['Adds up all stalls between'] },
    { name: 'The smallest and the largest number', in: { sales: [1, 1000000000, 1, 1000000000, 1000000000] }, breaks: 'Sums that run over, or a start for the highest stall that is not low enough. The two largest make 2,000,000,000.' },
    { name: 'Largest size, sorted', size: 80000, make: (r, n) => ({ sales: range(0, n).map((i) => 3 * i + 1) }), want: ({ sales }) => (sales.length * (sales.length - 1)) / 2, breaks: 'An answer in 32 bits. The right stall of each pair is higher than all between them, so all 3,199,960,000 pairs count.', catches: ['walk-from-every-stall', 'The answer runs over at 32 bits'] },
    { name: 'Largest size, all the same', size: 80000, make: (r, n) => ({ sales: Array(n).fill(700000000) }), want: ({ sales }) => (sales.length * (sales.length - 1)) / 2, breaks: 'Counting a pair again for every stall that is the highest. Here all are equally high, and each pair still counts once.', catches: ['walk-from-every-stall', 'The answer runs over at 32 bits'] },
    { name: 'Largest size, high ones falling', size: 80000, make: (r, n) => tallAndSmall(r, n, falling), want: ({ sales }) => countTallAndSmall(sales, (lift, q, p) => q + 1 + Math.min(p - 1 - q, lift + 1)), breaks: 'Sorting both sides of every high stall. Each of them has one stall on its left and all the rest on its right.', catches: ['walk-from-every-stall', 'sort-both-sides-of-each-peak'] },
    { name: 'Largest size, a valley', size: 80000, make: (r, n) => tallAndSmall(r, n, valley), want: ({ sales }) => countTallAndSmall(sales, (lift, q, p) => { const k = valley(q < p >> 1 ? q + 1 : q, p); return p - k + Math.min(k, lift) }), breaks: 'Sorting both sides of every high stall again. The high ones rise to both ends in turn, so both halves matter for nearly every pair.', catches: ['walk-from-every-stall', 'sort-both-sides-of-each-peak'] },
    { name: 'Largest size, by chance', size: 80000, make: 'random', breaks: 'Walking from every stall to all others on its right. That makes more than 3 billion steps.', catches: ['walk-from-every-stall'] },
  ],
  random: (r, n) => ({ sales: n === undefined ? r.ints(r.int(2, 8), 1, 9) : r.ints(n, 1, 1000000000) }),
  worst: (n) => ({ sales: range(0, n).map((i) => (i % 2 ? ((i * 37) % 101) + 1 : 5 * (n - i) + 300)) }),

  approaches: [
    {
      id: 'walk-from-every-stall',
      name: 'Walk from every stall to the right',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each pair is looked at once, and the highest stall between the two is known without a search. Still, 80,000 stalls make more than 3 billion pairs.',
      idea: [
        'Stand at a stall and walk to the right. On the way remember the highest sales you have passed.',
        'At each stall compare: do your own sales and its sales together reach that highest number? If so, count the pair. Only then does this stall belong to those you have passed.',
      ],
      right: 'When the walk arrives at a stall, `highest` is the largest of all stalls between the two ends, without the ends themselves. That is the number the sum has to reach. Every pair comes up once, when the walk begins at its left stall.',
      use: 'For up to some thousand stalls, and to check the faster ways.',
      views: { sales: SALES, highest: { type: 'row', label: 'highest stall passed before this one', index: false } },
      *steps({ sales }) {
        const n = sales.length
        let count = 0
        yield { at: 'begin', say: 'Walk from each stall to the right and remember the highest one you have passed.', vars: { count }, sales: { cells: sales }, highest: { cells: sales.map(() => '') } }
        for (let i = 0; i < n - 1; i++) {
          const js = range(i + 1, n), yes = js.filter((j) => sales[i] + sales[j] >= highestBetween(sales, i, j)), no = js.filter((j) => !yes.includes(j))
          count += yes.length
          const why = no.length ? ` ${list(no.map((j) => sales[j]))} ${no.length === 1 ? 'does' : 'do'} not: ${sales[i]} + ${sales[no[0]]} is less than ${highestBetween(sales, i, no[0])}.` : ''
          yield { at: ['look', 'count'], say: `From ${sales[i]} on: ${list(yes.map((j) => sales[j]))} ${yes.length === 1 ? 'fits' : 'fit'}.${why} count is ${count}.`, vars: { count }, sales: { cells: sales, tone: { gone: range(0, i), now: [i], good: yes, bad: no } }, highest: { cells: sales.map((_, j) => (j > i + 1 ? highestBetween(sales, i, j) : '')), tone: { bad: no } } }
        }
        yield { at: 'end', say: `Every stall was the left one once. Return ${count}.`, vars: { count }, sales: { cells: sales }, highest: { cells: sales.map(() => '') } }
        return count
      },
      code: {
        python: `
def strong_pairs(sales):
    count = 0                                             #@ begin
    for i in range(len(sales)):
        highest = 0
        for j in range(i + 1, len(sales)):
            if sales[i] + sales[j] >= highest:            #@ look
                count += 1                                #@ count
            highest = max(highest, sales[j])              #@ look
    return count                                          #@ end
`,
        js: `
function strongPairs(sales) {
  let count = 0;                                          //@ begin
  for (let i = 0; i < sales.length; i++) {
    let highest = 0;
    for (let j = i + 1; j < sales.length; j++) {
      if (sales[i] + sales[j] >= highest) count++;        //@ look count
      highest = Math.max(highest, sales[j]);              //@ look
    }
  }
  return count;                                           //@ end
}
`,
        java: `
class Solution {
  static long strongPairs(int[] sales) {
    long count = 0;                                       //@ begin
    for (int i = 0; i < sales.length; i++) {
      int highest = 0;
      for (int j = i + 1; j < sales.length; j++) {
        if (sales[i] + sales[j] >= highest) count++;      //@ look count
        highest = Math.max(highest, sales[j]);            //@ look
      }
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long strongPairs(const vector<int>& sales) {
  const int n = sales.size();
  long long count = 0;                                    //@ begin
  for (int i = 0; i < n; i++) {
    int highest = 0;
    for (int j = i + 1; j < n; j++) {
      if (sales[i] + sales[j] >= highest) count++;        //@ look count
      highest = max(highest, sales[j]);                   //@ look
    }
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'sort-both-sides-of-each-peak',
      name: 'Sort both sides of each peak',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'It depends on the order of the stalls. By chance the stretches get short quickly, and about n · log² n steps do. But if the high ones fall from left to right, each of them sorts all the rest again.',
      idea: [
        'Every pair has one highest stall, if you look at the stretch from one to the other with both ends. If several are equally high, take the leftmost. Call it the peak of the pair.',
        'For one peak the pairs reach left up to the next stall that is as high, and right up to the next higher one. Both borders come from a stack.',
        'If the peak is an end of the pair, the pair always fits. Otherwise one stall stands left and one right. Sort both sides, go up on the left and down on the right: the larger the left one, the smaller its partner may be.',
      ],
      right: 'A pair has exactly one peak, so it is counted once. Between the borders nothing is higher than the peak, so the peak is the only number the sum has to reach. When the left value grows, every partner that was enough before stays enough. So the pointer on the right only moves down.',
      use: 'When the order of the stalls is a matter of chance. The code is short and quick then.',
      views: { sales: SALES, left: { type: 'row', label: 'left of the peak, sorted', index: false }, right: { type: 'row', label: 'right of the peak, sorted', index: false } },
      *steps({ sales }) {
        const n = sales.length
        let count = 0
        const none = { left: { cells: [] }, right: { cells: [] } }
        yield { at: 'begin', say: 'Each stall becomes the peak once. Find the stretch in which it is the highest.', vars: { count }, sales: { cells: sales }, ...none }
        for (let m = 0; m < n; m++) {
          let a = m - 1, b = m + 1
          while (a >= 0 && sales[a] < sales[m]) a--
          while (b < n && sales[b] <= sales[m]) b++
          const up = (x, y) => x - y, left = sales.slice(a + 1, m).sort(up), right = sales.slice(m + 1, b).sort(up), ends = left.length + right.length
          const sides = (x = [], y = []) => ({ left: { cells: left, tone: { now: x } }, right: { cells: right, tone: { good: y } } })
          count += ends
          const draw = { cells: sales, span: { stretch: [a + 1, b - 1] }, tone: { now: [m] } }
          yield { at: 'peak', say: `${sales[m]} is the highest ${ends ? `of ${ends + 1} stalls here. With the peak as one end there ${ends === 1 ? 'is 1 pair' : `are ${ends} pairs`}, so count is ${count}.` : 'only of itself. That gives no pair.'}`, vars: { count }, sales: draw, ...sides() }
          if (!left.length || !right.length) continue
          for (const [i, x] of left.entries()) {
            const fit = right.flatMap((y, j) => (x + y >= sales[m] ? [j] : []))
            count += fit.length
            yield { at: ['sort', 'pair'], say: `${x} on the left needs at least ${sales[m] - x} on the right. ${fit.length ? `${list(fit.map((j) => right[j]))} ${fit.length === 1 ? 'is' : 'are'} enough, so count is ${count}.` : 'Nobody has that much.'}`, vars: { count }, sales: draw, ...sides([i], fit) }
          }
        }
        yield { at: 'end', say: `Every stall was the peak once. Return ${count}.`, vars: { count }, sales: { cells: sales }, ...none }
        return count
      },
      code: {
        python: `
def strong_pairs(sales):
    n, stack = len(sales), []                             #@ begin
    before, after = [-1] * n, [n] * n                     #@ begin
    for i in range(n):
        while stack and sales[stack[-1]] < sales[i]:
            after[stack.pop()] = i                        #@ begin
        if stack:
            before[i] = stack[-1]                         #@ begin
        stack.append(i)                                   #@ begin
    count = 0                                             #@ begin
    for m in range(n):
        count += after[m] - before[m] - 2                 #@ peak
        if before[m] + 1 == m or m + 1 == after[m]:
            continue
        left = sorted(sales[before[m] + 1:m])             #@ sort
        right = sorted(sales[m + 1:after[m]])             #@ sort
        high = len(right)                                 #@ sort
        for x in left:
            while high > 0 and x + right[high - 1] >= sales[m]:  #@ pair
                high -= 1
            count += len(right) - high                    #@ pair
    return count                                          #@ end
`,
        js: `
function strongPairs(sales) {
  const n = sales.length, stack = [], up = (a, b) => a - b;  //@ begin
  const before = Array(n).fill(-1), after = Array(n).fill(n);  //@ begin
  for (let i = 0; i < n; i++) {
    while (stack.length && sales[stack.at(-1)] < sales[i]) after[stack.pop()] = i;  //@ begin
    if (stack.length) before[i] = stack.at(-1);           //@ begin
    stack.push(i);                                        //@ begin
  }
  let count = 0;                                          //@ begin
  for (let m = 0; m < n; m++) {
    count += after[m] - before[m] - 2;                    //@ peak
    if (before[m] + 1 === m || m + 1 === after[m]) continue;
    const left = sales.slice(before[m] + 1, m).sort(up);  //@ sort
    const right = sales.slice(m + 1, after[m]).sort(up);  //@ sort
    let high = right.length;                              //@ sort
    for (const x of left) {
      while (high > 0 && x + right[high - 1] >= sales[m]) high--;  //@ pair
      count += right.length - high;                       //@ pair
    }
  }
  return count;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long strongPairs(int[] sales) {
    int n = sales.length, top = 0;                        //@ begin
    int[] before = new int[n], after = new int[n], stack = new int[n];  //@ begin
    Arrays.fill(after, n);                                //@ begin
    for (int i = 0; i < n; i++) {
      while (top > 0 && sales[stack[top - 1]] < sales[i]) after[stack[--top]] = i;  //@ begin
      before[i] = top > 0 ? stack[top - 1] : -1;          //@ begin
      stack[top++] = i;                                   //@ begin
    }
    long count = 0;                                       //@ begin
    for (int m = 0; m < n; m++) {
      count += after[m] - before[m] - 2;                  //@ peak
      if (before[m] + 1 == m || m + 1 == after[m]) continue;
      int[] left = Arrays.copyOfRange(sales, before[m] + 1, m);  //@ sort
      int[] right = Arrays.copyOfRange(sales, m + 1, after[m]);  //@ sort
      Arrays.sort(left);                                  //@ sort
      Arrays.sort(right);                                 //@ sort
      int high = right.length;                            //@ sort
      for (int x : left) {
        while (high > 0 && x + right[high - 1] >= sales[m]) high--;  //@ pair
        count += right.length - high;                     //@ pair
      }
    }
    return count;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long strongPairs(const vector<int>& sales) {
  const int n = sales.size();                             //@ begin
  vector<int> before(n, -1), after(n, n), stack;          //@ begin
  for (int i = 0; i < n; i++) {
    while (!stack.empty() && sales[stack.back()] < sales[i]) {
      after[stack.back()] = i;                            //@ begin
      stack.pop_back();                                   //@ begin
    }
    if (!stack.empty()) before[i] = stack.back();         //@ begin
    stack.push_back(i);                                   //@ begin
  }
  long long count = 0;                                    //@ begin
  for (int m = 0; m < n; m++) {
    count += after[m] - before[m] - 2;                    //@ peak
    if (before[m] + 1 == m || m + 1 == after[m]) continue;
    vector<int> left(sales.begin() + before[m] + 1, sales.begin() + m);  //@ sort
    vector<int> right(sales.begin() + m + 1, sales.begin() + after[m]);  //@ sort
    sort(left.begin(), left.end());                       //@ sort
    sort(right.begin(), right.end());                     //@ sort
    int high = right.size();                              //@ sort
    for (int x : left) {
      while (high > 0 && x + right[high - 1] >= sales[m]) high--;  //@ pair
      count += (int)right.size() - high;                  //@ pair
    }
  }
  return count;                                           //@ end
}
`,
      },
    },
    {
      id: 'cut-in-the-middle',
      name: 'Cut in the middle, compare what each lacks',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'The row is halved about 16 times, and on each level every stall is sorted in and then enters a Fenwick tree or asks it once. Both take up to log n steps, whatever the order of the stalls.',
      idea: [
        'Cut the row in the middle. Pairs inside one half are the same question again. For a pair across the cut, the sum has to reach the highest stall on the left part of the way and the highest on the right part.',
        'Say a stall has sold x, and the highest from it up to the cut, itself included, has sold t. Then it lacks t - x. Two stalls fit if each has sold at least what the other one lacks.',
        'Let the right stalls come from small to large. The more such a stall has, the more left ones it can help: a pointer over the left stalls, sorted by what they lack, lets them in. A Fenwick tree then tells how many of those inside have enough for the right one.',
      ],
      right: 'If x + y is at least t, then y is at least t - x. So the sum reaches the highest on the left exactly if the right stall has what the left one lacks, and the same holds the other way round. The ends may be counted among the highest, because a sum is never below one of its parts. Every pair is cut apart exactly once, so it is counted once.',
      use: 'For any order of the stalls. The cut helps whenever the largest value between two places decides, because it makes two simple conditions out of one that is hard to grasp.',
      views: { sales: SALES, lacks: { type: 'row', label: 'lacks to the highest up to the cut', index: false } },
      *steps({ sales }) {
        const n = sales.length, blank = { cells: sales.map(() => '') }
        yield { at: 'order', say: 'Sort the places by sales once. Later the halves only pick theirs out of this order.', sales: { cells: sales }, lacks: blank }
        let parts = ''
        function* across(start, end) {
          if (end - start < 2) return 0
          if (end - start === 2) {
            yield { at: 'small', say: `Only ${sales[start]} and ${sales[start + 1]} are left here. Neighbours always fit, that is 1 pair.`, sales: { cells: sales, tone: { gone: [...range(0, start), ...range(end, n)], good: [start, start + 1] } }, lacks: blank }
            return 1
          }
          const mid = (start + end) >> 1, lacks = lacksOf(sales, start, mid, end), by = (a, b) => sales[a] - sales[b]
          const gone = [...range(0, start), ...range(end, n)], span = { left: [start, mid - 1], right: [mid, end - 1] }
          let count = 0
          yield { at: 'cut', say: `Cut ${sales.slice(start, mid).join(' ')} from ${sales.slice(mid, end).join(' ')}. Below each stall stands what it lacks to the highest one between it and the cut.`, sales: { cells: sales, span, tone: { gone } }, lacks: { cells: lacks } }
          let before = 0
          for (const j of range(mid, end).sort(by)) {
            const inside = range(start, mid).filter((i) => lacks[i] <= sales[j]), fit = inside.filter((i) => sales[i] >= lacks[j]), entered = inside.length > before
            before = inside.length
            count += fit.length
            const first = inside.length ? `${sales[j]} covers what ${list(inside.map((i) => sales[i]))} ${inside.length === 1 ? 'lacks' : 'lack'}.` : `${sales[j]} covers what nobody on the left lacks.`
            const second = !inside.length ? '' : !fit.length ? ` But it lacks ${lacks[j]} itself, and that is too much.` : lacks[j] ? ` It lacks ${lacks[j]} itself, and ${list(fit.map((i) => sales[i]))} ${fit.length === 1 ? 'has' : 'have'} that.` : ' It lacks nothing itself.'
            yield { at: [...(entered ? ['enter'] : []), 'ask'], say: `${first}${second} ${pairsSaid(fit.length)}, count is ${count}.`, sales: { cells: sales, span, tone: { gone, now: [j], good: fit } }, lacks: { cells: lacks, tone: { pair: inside, now: [j] } } }
          }
          const inLeft = yield* across(start, mid), inRight = yield* across(mid, end)
          if (end - start === n) parts = `${count} across the first cut, ${inLeft} in the left half, ${inRight} in the right half. `
          return count + inLeft + inRight
        }
        const count = yield* across(0, n)
        yield { at: 'end', say: `${parts}Return ${count}.`, sales: { cells: sales }, lacks: blank }
        return count
      },
      code: {
        python: `
from bisect import bisect_left


def strong_pairs(sales):
    order = sorted(range(len(sales)), key=lambda i: sales[i])  #@ order
    return pairs_in(sales, 0, len(sales), order, [0] * len(sales))  #@ end


def pairs_in(sales, start, end, order, lacks):
    if end - start < 3:
        return end - start - 1                            #@ small
    mid = (start + end) // 2                              #@ cut
    left = [i for i in order if i < mid]                  #@ cut
    right = [i for i in order if i >= mid]                #@ cut
    for side in (range(mid - 1, start - 1, -1), range(mid, end)):
        top = 0
        for i in side:
            if sales[i] > top:
                top = sales[i]                            #@ cut
            lacks[i] = top - sales[i]                     #@ cut
    size = len(left)                                      #@ cut
    has = [sales[i] for i in left]                        #@ cut
    lack = [lacks[i] for i in left]                       #@ cut
    waiting = sorted(range(size), key=lack.__getitem__)   #@ cut
    tree = [0] * (size + 1)                               #@ cut
    inside = count = 0                                    #@ cut
    for j in right:
        while inside < size and lack[waiting[inside]] <= sales[j]:
            rank = waiting[inside] + 1                    #@ enter
            inside += 1                                   #@ enter
            while rank <= size:
                tree[rank] += 1                           #@ enter
                rank += rank & -rank                      #@ enter
        count += inside                                   #@ ask
        rank = bisect_left(has, lacks[j])                 #@ ask
        while rank:
            count -= tree[rank]
            rank &= rank - 1
    count += pairs_in(sales, start, mid, left, lacks)
    count += pairs_in(sales, mid, end, right, lacks)
    return count
`,
        js: CUT_JS,
        java: `
import java.util.Arrays;

class Solution {
  static long strongPairs(int[] sales) {
    int n = sales.length;
    long[] keys = new long[n];                            //@ order
    for (int i = 0; i < n; i++) keys[i] = (long) sales[i] * n + i;  //@ order
    Arrays.sort(keys);                                    //@ order
    int[] order = new int[n];                             //@ order
    for (int r = 0; r < n; r++) order[r] = (int) (keys[r] % n);  //@ order
    return pairsIn(sales, 0, n, order, new int[n]);       //@ end
  }

  static long pairsIn(int[] sales, int start, int end, int[] order, int[] lacks) {
    if (end - start < 3) return end - start - 1;          //@ small
    int mid = (start + end) / 2, size = mid - start, a = 0, b = 0;  //@ cut
    int[] left = new int[size], right = new int[end - mid], tree = new int[size + 1];  //@ cut
    for (int i : order) {
      if (i < mid) left[a++] = i;                         //@ cut
      else right[b++] = i;                                //@ cut
    }
    for (int i = mid - 1, top = 0; i >= start; i--) {
      top = Math.max(top, sales[i]);                      //@ cut
      lacks[i] = top - sales[i];                          //@ cut
    }
    for (int i = mid, top = 0; i < end; i++) {
      top = Math.max(top, sales[i]);                      //@ cut
      lacks[i] = top - sales[i];                          //@ cut
    }
    long[] waiting = new long[size];                      //@ cut
    for (int r = 0; r < size; r++) waiting[r] = (long) lacks[left[r]] * size + r;  //@ cut
    Arrays.sort(waiting);                                 //@ cut
    int inside = 0;                                       //@ cut
    long count = 0;                                       //@ cut
    for (int j : right) {
      while (inside < size && waiting[inside] / size <= sales[j]) {
        int rank = (int) (waiting[inside++] % size) + 1;  //@ enter
        for (; rank <= size; rank += rank & -rank) tree[rank]++;  //@ enter
      }
      count += inside;                                    //@ ask
      for (int r = smaller(sales, left, lacks[j]); r > 0; r -= r & -r) count -= tree[r];  //@ ask
    }
    count += pairsIn(sales, start, mid, left, lacks);
    count += pairsIn(sales, mid, end, right, lacks);
    return count;
  }

  static int smaller(int[] sales, int[] left, int limit) {
    int low = 0, high = left.length;
    while (low < high) {
      int middle = (low + high) / 2;
      if (sales[left[middle]] < limit) low = middle + 1;
      else high = middle;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

using List = vector<int>;

long long pairsIn(const List& sales, int start, int end, const List& order, List& lacks) {
  if (end - start < 3) return end - start - 1;            //@ small
  int mid = (start + end) / 2, size = mid - start;        //@ cut
  vector<int> left, right, has, tree(size + 1);           //@ cut
  for (int i : order) (i < mid ? left : right).push_back(i);  //@ cut
  for (int i = mid - 1, top = 0; i >= start; i--) {
    top = max(top, sales[i]);                             //@ cut
    lacks[i] = top - sales[i];                            //@ cut
  }
  for (int i = mid, top = 0; i < end; i++) {
    top = max(top, sales[i]);                             //@ cut
    lacks[i] = top - sales[i];                            //@ cut
  }
  vector<pair<int, int>> waiting;                         //@ cut
  for (int i : left) {
    has.push_back(sales[i]);                              //@ cut
    waiting.push_back({lacks[i], (int)has.size()});       //@ cut
  }
  sort(waiting.begin(), waiting.end());                   //@ cut
  int inside = 0;                                         //@ cut
  long long count = 0;                                    //@ cut
  for (int j : right) {
    while (inside < size && waiting[inside].first <= sales[j]) {
      int rank = waiting[inside++].second;                //@ enter
      for (; rank <= size; rank += rank & -rank) tree[rank]++;  //@ enter
    }
    int rank = lower_bound(has.begin(), has.end(), lacks[j]) - has.begin();  //@ ask
    count += inside;                                      //@ ask
    for (; rank > 0; rank -= rank & -rank) count -= tree[rank];  //@ ask
  }
  count += pairsIn(sales, start, mid, left, lacks);
  count += pairsIn(sales, mid, end, right, lacks);
  return count;
}

long long strongPairs(const vector<int>& sales) {
  const int n = sales.size();
  vector<int> order(n), lacks(n);                         //@ order
  iota(order.begin(), order.end(), 0);                    //@ order
  sort(order.begin(), order.end(), [&](int a, int b) { return sales[a] < sales[b]; });  //@ order
  return pairsIn(sales, 0, n, order, lacks);              //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Adds up all stalls between', js: wrongWalk({ grow: 'highest += sales[j];' }) },
    { name: 'Asks for more than the highest one', js: wrongWalk({ fits: 'sales[i] + sales[j] > highest' }) },
    { name: 'Ends at the first pair that does not fit', js: wrongWalk({ otherwise: 'if (sales[i] + sales[j] < highest) break;' }) },
    { name: 'Remembers only the last stall passed', js: wrongWalk({ grow: 'highest = sales[j];' }) },
    {
      name: 'Looks only left of the cut',
      js: `
function strongPairs(sales, start = 0, end = sales.length) {
  if (end - start < 2) return 0;
  const mid = (start + end) >> 1;
  let count = strongPairs(sales, start, mid) + strongPairs(sales, mid, end), highest = 0;
  for (let i = mid - 1; i >= start; i--) {
    highest = Math.max(highest, sales[i]);
    for (let j = mid; j < end; j++) if (sales[i] + sales[j] >= highest) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts a pair for each highest stall',
      js: `
function strongPairs(sales) {
  const n = sales.length;
  let count = 0;
  for (let m = 0; m < n; m++) {
    let before = m - 1, after = m + 1;
    while (before >= 0 && sales[before] <= sales[m]) before--;
    while (after < n && sales[after] <= sales[m]) after++;
    for (let i = before + 1; i <= m; i++) {
      for (let j = Math.max(i + 1, m); j < after; j++) if (sales[i] + sales[j] >= sales[m]) count++;
    }
  }
  return count;
}
`,
    },
    { name: 'The answer runs over at 32 bits', js: CUT_JS.replace(/ *\/\/@.*$/gm, '').replace(', Array(sales.length).fill(0));', ', Array(sales.length).fill(0)) | 0;'), why: 'It takes more than 2,147,483,647 pairs, and that needs over 65,000 stalls of which most fit together.' },
  ],
  mistakes: [
    { title: 'One side of the cut is forgotten', text: 'It is tempting to take only the highest stall from the left one to the cut. But the highest of all may stand behind the cut. Both parts of the way have to be reached, so there are two conditions.', wrong: 'Looks only left of the cut', shows: { sales: [3, 1, 8, 2] } },
    { title: 'Stopping too early', text: 'A stall that does not fit says nothing about those behind it. The highest number between stays the same or grows, but the partner can be much larger than the one before.', wrong: 'Ends at the first pair that does not fit', shows: { sales: [4, 7, 2, 5] } },
    { title: 'Equally high peaks', text: 'With two highest stalls in a stretch, the pair must belong to only one of them. Let the border be "as high" on the left and "higher" on the right, then the leftmost one gets it.', wrong: 'Counts a pair for each highest stall', shows: { sales: [6, 6] } },
    { title: 'Each alone, not all together', text: 'The sum is compared with every single stall between the two, so with the highest one. What the stalls between them have sold together does not matter.', wrong: 'Adds up all stalls between', shows: { sales: [2, 2, 2, 2, 2] } },
    { title: 'Enough is enough', text: 'The sum may be equal to the highest number. In the last solution this means: a left stall comes in when its lack is not larger than what the right one has, and only those with less than the lack are taken off.', wrong: 'Asks for more than the highest one', shows: { sales: [1, 3, 2] } },
  ],
  questions: [
    { q: 'Why may the two ends be counted among the highest?', a: 'All sales are positive, so a sum is always larger than each of its two parts. If the highest stall of the stretch is one of the ends, the pair fits anyway. With negative numbers this would be wrong, and the lack would have to leave out the stall itself.' },
    { q: 'Where are the two pointers?', a: 'One goes over the right stalls, sorted by what they have. The other goes over the left stalls, sorted by what they lack. Both only move forward, so one cut costs a single walk, apart from sorting and the tree.' },
    { q: 'Can the way with the peaks be saved?', a: 'Yes. Walk only over the shorter side of each peak, and ask a structure how many on the longer side have enough. A stall is on the shorter side at most log n times, because the stretch at least doubles each time. That is O(n log² n) as well.' },
    { q: 'Could I return the pairs themselves?', a: 'Only if there are few. In a sorted row all 3,199,960,000 pairs fit, and no list can hold them. So the question asks for the number.' },
    { q: 'What changes if the sum has to stay below the highest stall?', a: 'Those are just the pairs that do not fit. There are n · (n - 1) / 2 pairs in all, so subtract.' },
  ],
  related: ['count-stretches-with-at-least-k-pairs-out-of-order', 'count-the-inversions', 'count-pairs-below-a-limit', 'rain-that-stays-between-the-bars', 'numbers-above-x-in-a-range'],
}
