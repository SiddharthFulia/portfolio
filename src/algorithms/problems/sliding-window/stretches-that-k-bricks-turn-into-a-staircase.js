const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const bricksOf = (n) => `${n} ${n === 1 ? 'brick' : 'bricks'}`
const towersOf = (n) => `${n} ${n === 1 ? 'tower' : 'towers'}`
const stretchesOf = (n) => `${n} ${n === 1 ? 'stretch' : 'stretches'}`
// Heights after the bricks: the highest so far, from `left` to `right`, the others as they are
function raised(towers, left, right) {
  let top = 0
  return towers.map((h, i) => (i < left || i > right ? h : (top = Math.max(top, h))))
}
const priceOf = (towers, left, right) => sumOf(raised(towers, left, right)) - sumOf(towers)

export default {
  rank: 4031,
  title: 'Stretches that k bricks turn into a staircase',
  also: ['count non-decreasing subarrays after k operations', 'subarrays that become sorted with k increments', 'count subarrays by cost of running maximum'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'arrays'],
  parts: { 'sliding-window': 'count-subarrays', 'stacks-and-queues': 'next-larger', arrays: 'all-stretches' },
  tags: ['sliding window', 'monotonic stack', 'two pointers', 'prefix sums', 'binary search'],
  topics: ['stacks', 'queues', 'arrays'],
  about: 'One brick makes one tower one higher. Count the stretches that at most k bricks turn into towers that never fall.',

  task: [
    'In a playroom stands a row of towers built of bricks, and `towers` says how many bricks each one has. A box holds `k` more. Each brick from the box can be put on top of one tower. Nothing is ever taken off.',
    'Take some towers that stand side by side. They make a **staircase** if going from left to right never leads down; equal heights are fine. Count the stretches that can be made a staircase with the bricks of the box. A single tower is a stretch too.',
    'Each stretch is looked at by itself, with the towers as they stand now and with a full box.',
  ],
  call: {
    name: 'countStaircases',
    takes: {
      towers: { type: 'int[]', label: 'Heights of the towers', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'long', label: 'Bricks in the box k', min: 0, max: 100000000000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { towers: [5, 3, 1, 6, 4, 5, 4], k: 4 }, out: 19, why: 'For 3, 1, 6, 4 the box is just enough: two bricks for the 1, two for the 4. For 5, 3, 1 it is not, because both have to reach the 5, and that takes 2 + 4 bricks.' },
    { in: { towers: [5, 1, 3], k: 5 }, out: 5, why: 'All stretches but the whole row. There the 1 needs four bricks, and the 3 needs two as well, since it stands behind a 5.' },
    { in: { towers: [3, 3, 2, 4], k: 0 }, out: 6, why: 'Without bricks only what never falls counts: the four single towers, 3, 3 and 2, 4.' },
  ],
  limits: [
    { is: '1 to 100,000 towers', so: 'There are up to 5,000,050,000 stretches. Looking at each one is too slow, and their number does not fit into 32 bits.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'The bricks for one stretch can go far beyond 32 bits too.' },
    { is: 'k from 0 to 100,000,000,000,000', so: 'The largest box is enough for every stretch there can be.' },
  ],
  hints: [
    'How high does a tower have to be in the end, if as few bricks as possible are used? It depends on more than its left neighbour. Draw the heights after the bricks for 5, 1, 3.',
    'If a stretch is too dear, every longer one with the same left end is too. So for each left end there is a last right end that works. How does it move when the left end moves by one?',
    'Let the window grow on the **left**. After the bricks, the towers form steps of equal height. A new tower on the left lifts all lower steps to its own height. What does it cost to lift a step, and what is saved when the last tower on the right goes?',
  ],
  asks: {
    views: { towers: { type: 'row', bars: true, label: 'towers now' }, done: { type: 'row', bars: true, label: 'after the bricks' } },
    *steps({ towers }) {
      const draw = (say, left, right, tone = {}, after = {}) => ({ say, towers: { cells: towers, tone, span: left === undefined ? {} : { stretch: [left, right] } }, done: { cells: left === undefined ? towers.map(() => null) : raised(towers, left, right).map((h, i) => (i < left || i > right ? null : h)), tone: after } })
      yield draw('Seven towers and a box with four bricks. Which stretches can become a staircase?')
      yield draw('3, 1, 6, 4 falls twice. Two bricks lift the 1 to 3, two lift the 4 to 6.', 1, 4, { bad: [2, 4] }, { good: [2, 4] })
      yield draw('Now nothing falls: 3, 3, 6, 6. The box is empty, and this stretch counts.', 1, 4, {}, { good: [1, 2, 3, 4] })
      yield draw('5, 3, 1 is too dear. The 1 stands behind a 5, so it needs four bricks, not two. That makes six.', 0, 2, { bad: [1, 2] }, { bad: [1, 2] })
      yield draw('Taking bricks off the 5 is not allowed. So this one does not count.', 0, 2, { bad: [0] })
      yield draw('Of the 28 stretches, 19 need four bricks or fewer. Return 19.')
    },
  },
  hidden: [
    { name: 'One tower', in: { towers: [5], k: 0 }, breaks: 'Needing at least two towers. A single one never falls and costs nothing.' },
    { name: 'The second one behind a high tower', in: { towers: [9, 1, 8], k: 8 }, breaks: 'Comparing each tower with its left neighbour as it stands now. The 8 has to reach the 9 too.', catches: ['Counts against the old height of the neighbour'] },
    { name: 'One tower lifts three steps', in: { towers: [7, 2, 4, 6], k: 6 }, breaks: 'Lifting only the first step behind the new tower. Here 2, 4 and 6 are all lower than the 7.', catches: ['Lifts only the nearest step'] },
    { name: 'Three of equal height', in: { towers: [2, 2, 2], k: 0 }, breaks: 'Asking for a real step up. Equal heights never lead down, so all six stretches count.', catches: ['Wants every step to rise'] },
    { name: 'The high one stays behind', in: { towers: [8, 1, 1, 1, 2], k: 7 }, breaks: 'Taking away the left tower and only its own bricks. Without the 8 the others need none at all.', catches: ['Drops the left tower, not its water line'] },
    { name: 'An empty place', in: { towers: [1, 0, 1, 0, 0], k: 2 }, breaks: 'Treating 0 as the end of the row. An empty place is a tower of height 0 and can get bricks.', catches: ['Counts against the old height of the neighbour'] },
    { name: 'More than 32 bits', in: { towers: [1000000000, 0, 0, 0, 0, 0], k: 3000000000 }, breaks: 'Counting bricks in 32 bits. Three towers need 3,000,000,000, and the fourth one is too much.', catches: ['Counts bricks in 32 bits'] },
    { name: 'A wide step', in: { towers: [1000000000, 5, 4, 3, 2, 1], k: 4999999984 }, breaks: 'Multiplying height and width in 32 bits. Five towers are lifted by 999,999,995 at once, and the box is one brick short.', catches: ['Counts bricks in 32 bits'] },
    { name: 'Bricks for everything', in: { towers: [4, 3, 2, 1], k: 100000000000000 }, breaks: 'A window that never has to be cut. All ten stretches count.' },
    { name: 'Largest size, a small box', size: 100000, make: (r, n) => ({ towers: r.ints(n, 0, 1000), k: 20000 }), breaks: 'Small slips that need many steps: the window is about 45 towers long and is cut at nearly every turn.', catches: ['Lifts only the nearest step', 'Counts against the old height of the neighbour', 'Drops the left tower, not its water line'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Walking on from every left end. About 40,000 towers fit into the window here.', catches: ['each-left-end', 'Counts bricks in 32 bits'] },
    { name: 'Largest size, down all the way', size: 100000, make: (r, n) => ({ towers: range(0, n).map((i) => n - i), k: 100000000000000 }), want: ({ towers: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Counting in 32 bits: 5,000,050,000 stretches. And every new tower lifts all that stand behind it.', catches: ['each-left-end'] },
    { name: 'Largest size, no fall at all', size: 100000, make: (r, n) => ({ towers: range(0, n).map((i) => i >> 1), k: 0 }), want: ({ towers: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Lifting step by step although nothing is to be lifted. All 100,000 towers lie in the queue as steps of their own here.', catches: ['each-left-end', 'Wants every step to rise'] },
  ],
  random: (r, n = r.int(1, 8)) => (n > 10 ? { towers: r.ints(n, 0, 1000000000), k: 20000000000000 } : { towers: r.ints(n, 0, r.pick([3, 6, 9])), k: r.int(0, 10) }),
  worst: (n) => ({ towers: Array.from({ length: n }, (_, i) => (n - i) * 1000 + ((i * 7919) % 5000)), k: 100000000000000 }),

  approaches: [
    {
      id: 'each-left-end',
      name: 'Walk on from every left end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each left end you walk right until the box is empty. If it is never empty, these are n²/2 steps, 5 billion for the largest row.',
      idea: [
        'Fix the left end and walk to the right. Remember the highest tower so far. Each tower you meet has to be lifted to that height, and the difference is what it costs.',
        'Count every tower you can pay for, each is a new stretch. Stop at the first one that costs more than is left.',
      ],
      right: 'In a staircase each tower is at least as high as all in front of it, so at least as high as the highest of them. Lifting it exactly that far is enough: then it is as high as the one before or higher. So the price is the fewest bricks. It never falls when the stretch gets longer, and therefore you may stop.',
      use: 'When the box is small and the stretches stay short. And it shows what a stretch costs: a water line at the highest tower so far, filled up with bricks.',
      views: { towers: { type: 'row', bars: true, label: 'towers now' }, done: { type: 'row', bars: true, label: 'after the bricks' } },
      *steps({ towers, k }) {
        const n = towers.length
        let count = 0
        yield { at: 'begin', say: `Each of the ${towersOf(n)} is the left end once, always with a full box of ${k}.`, vars: { k, count }, towers: { cells: towers }, done: { cells: towers.map(() => null) } }
        for (let left = 0; left < n; left++) {
          let right = left
          while (right + 1 < n && priceOf(towers, left, right + 1) <= k) right++
          const price = priceOf(towers, left, right), size = right - left + 1, line = raised(towers, left, right)
          count += size
          const stop = right + 1 < n ? `The ${towers[right + 1]} would make it ${priceOf(towers, left, right + 1)}.` : 'The row ends here.'
          yield { at: ['walk', 'count'], say: `From ${towers[left]}: ${size === 1 ? 'the tower alone' : `${towersOf(size)} for ${bricksOf(price)}`}. ${stop} ${stretchesOf(size)} more.`, vars: { left, count }, towers: { cells: towers, span: { stretch: [left, right] }, tone: { kept: range(left, right + 1), bad: right + 1 < n ? [right + 1] : [], gone: range(0, left) } }, done: { cells: line.map((h, i) => (i < left || i > right ? null : h)), tone: { now: range(left, right + 1).filter((i) => line[i] > towers[i]) } } }
        }
        yield { at: 'end', say: `All left ends together: ${stretchesOf(count)}.`, vars: { count }, towers: { cells: towers }, done: { cells: towers.map(() => null) } }
        return count
      },
      code: {
        python: `
def count_staircases(towers, k):
    count = 0                                    #@ begin
    for left in range(len(towers)):
        top, bricks = 0, 0                       #@ walk
        for i in range(left, len(towers)):       #@ walk
            top = max(top, towers[i])            #@ walk
            bricks += top - towers[i]            #@ walk
            if bricks > k:                       #@ walk
                break
            count += 1                           #@ count
    return count                                 #@ end
`,
        js: `
function countStaircases(towers, k) {
  let count = 0;                                     //@ begin
  for (let left = 0; left < towers.length; left++) {
    let top = 0, bricks = 0;                         //@ walk
    for (let i = left; i < towers.length; i++) {     //@ walk
      if (towers[i] > top) top = towers[i];          //@ walk
      bricks += top - towers[i];                     //@ walk
      if (bricks > k) break;                         //@ walk
      count++;                                       //@ count
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static long countStaircases(int[] towers, long k) {
    long count = 0;                                  //@ begin
    for (int left = 0; left < towers.length; left++) {
      int top = 0;                                   //@ walk
      long bricks = 0;                               //@ walk
      for (int i = left; i < towers.length; i++) {   //@ walk
        top = Math.max(top, towers[i]);              //@ walk
        bricks += top - towers[i];                   //@ walk
        if (bricks > k) break;                       //@ walk
        count++;                                     //@ count
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countStaircases(const vector<int>& towers, long long k) {
  long long count = 0;                               //@ begin
  int n = towers.size();
  for (int left = 0; left < n; left++) {
    int top = 0;                                     //@ walk
    long long bricks = 0;                            //@ walk
    for (int i = left; i < n; i++) {                 //@ walk
      top = max(top, towers[i]);                     //@ walk
      bricks += top - towers[i];                     //@ walk
      if (bricks > k) break;                         //@ walk
      count++;                                       //@ count
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'stack-and-two-searches',
      name: 'Prices on a stack, and two searches',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each tower goes onto the stack once and off it once. For every left end two searches halve their range, about 2 · 17 steps in the largest row.',
      idea: [
        'From a left end, the water line stays at its height up to the next higher tower. There it jumps to that one, and so on. These jumps are exactly the towers on a stack that is kept from right to left, the nearest on top.',
        'Let `cost[i]` be the bricks for everything from tower `i` to the end of the row. It is the price up to the next higher tower, with the help of prefix sums, and that tower’s own cost. The part from `left` up to some jump `m` then costs `cost[left] − cost[m]`.',
        'On the stack the costs rise towards the top. So halving finds the last jump you can still pay for. Between this jump and the next one the line is level, and a second search finds the last tower there.',
      ],
      right: [
        'At a jump `m` a tower stands that is higher than all before it in the stretch. What lies in front has no influence on the towers behind `m`. So the prices of both parts can be added and subtracted.',
        'The price grows with the right end, and along the stack as well, so both searches look for the last place where a growing number is still at most `k`. All right ends up to there count, all further ones are too dear.',
      ],
      use: 'When the question comes with another box for each left end. The window of the next way needs one box for all, this one does not.',
      views: { towers: { type: 'row', bars: true, label: 'towers now' }, high: { type: 'map', label: 'stack: tower → bricks from there to the end' }, done: { type: 'row', bars: true, label: 'after the bricks' } },
      *steps({ towers, k }) {
        const n = towers.length, high = [n], cost = [0], sums = [0]
        let count = 0
        for (const h of towers) sums.push(sums.at(-1) + h)
        const pairs = () => [...high.map((i, p) => [i === n ? 'end' : i, cost[p]])].reverse()
        yield { at: 'begin', say: `Go from right to left. The end of the row lies at the bottom of the stack and costs 0.`, vars: { k, count }, towers: { cells: towers }, high: { pairs: pairs() }, done: { cells: towers.map(() => null) } }
        for (let left = n - 1; left >= 0; left--) {
          const h = towers[left], out = []
          while (high.at(-1) < n && towers[high.at(-1)] <= h) { out.push(high.pop()); cost.pop() }
          const jump = high.at(-1), own = h * (jump - left) - (sums[jump] - sums[left]), total = own + cost.at(-1)
          high.push(left); cost.push(total)
          yield { at: [...(out.length ? ['pop'] : []), 'price'], say: `${out.length ? `${out.map((i) => towers[i]).join(' and ')} ${out.length === 1 ? 'is' : 'are'} not higher than ${h}, off the stack. ` : ''}${jump === n ? `No tower is higher than ${h}: ${bricksOf(own)} to the end.` : `The line of ${h} goes up to tower ${jump}: ${bricksOf(own)}, then ${cost.at(-2)}. In all ${total}.`}`, vars: { left, count }, towers: { cells: towers, at: jump < n ? { next: jump } : {}, span: { level: [left, jump - 1] }, tone: { now: [left], pair: jump < n ? [jump] : [], bad: out } }, high: { pairs: pairs(), tone: { now: [left] } }, done: { cells: raised(towers, left, n - 1).map((x, i) => (i < left ? null : x)) } }
          const p = cost.findIndex((c) => c >= total - k), m = high[p]
          let right = n - 1
          if (m < n) { right = m; while (right + 1 < high[p - 1] && priceOf(towers, left, right + 1) <= k) right++ }
          const price = priceOf(towers, left, right)
          count += right - left + 1
          yield { at: ['jump', ...(m < n ? ['level'] : ['all']), 'count'], say: m === n ? `${total ? `All ${total} can be paid` : 'Nothing has to be paid'}, so the right end is the end of the row. ${stretchesOf(right - left + 1)}.` : `${m === left ? `No jump can be paid: ${total} − ${cost[p - 1]} is over ${k}.` : `Up to the jump at ${m} it costs ${total} − ${cost[p]} = ${total - cost[p]}.`} On this level the box lasts up to tower ${right}, with ${bricksOf(price)} in all. ${stretchesOf(right - left + 1)}.`, vars: { left, count }, towers: { cells: towers, span: { stretch: [left, right] }, tone: { kept: range(left, right + 1), bad: right + 1 < n ? [right + 1] : [] } }, high: { pairs: pairs(), tone: { good: [m === n ? 'end' : m] } }, done: { cells: raised(towers, left, right).map((x, i) => (i < left || i > right ? null : x)), tone: { now: range(left, right + 1).filter((i) => raised(towers, left, right)[i] > towers[i]) } } }
        }
        yield { at: 'end', say: `The left end has reached the first tower: ${stretchesOf(count)}.`, vars: { count }, towers: { cells: towers }, high: { pairs: pairs() }, done: { cells: towers.map(() => null) } }
        return count
      },
      code: {
        python: `
from bisect import bisect_left

def count_staircases(towers, k):
    n, count, sums = len(towers), 0, [0]             #@ begin
    for h in towers:                                 #@ begin
        sums.append(sums[-1] + h)                    #@ begin
    high, cost = [n], [0]                            #@ begin
    for left in range(n - 1, -1, -1):
        h = towers[left]
        while high[-1] < n and towers[high[-1]] <= h:
            high.pop()                               #@ pop
            cost.pop()                               #@ pop
        jump = high[-1]                              #@ price
        own = h * (jump - left) - (sums[jump] - sums[left])   #@ price
        total = own + cost[-1]                       #@ price
        high.append(left)                            #@ price
        cost.append(total)                           #@ price
        p = bisect_left(cost, total - k)             #@ jump
        m = high[p]                                  #@ jump
        if m == n:
            right = n - 1                            #@ all
        else:
            rest = k - (total - cost[p])             #@ level
            right, last = m, high[p - 1] - 1         #@ level
            while right < last:                      #@ level
                mid = (right + last + 1) // 2        #@ level
                if towers[m] * (mid - m + 1) - (sums[mid + 1] - sums[m]) <= rest:
                    right = mid
                else:
                    last = mid - 1
        count += right - left + 1                    #@ count
    return count                                     #@ end
`,
        js: `
function countStaircases(towers, k) {
  const n = towers.length, sums = [0], high = [n], cost = [0];   //@ begin
  for (let i = 0; i < n; i++) sums.push(sums[i] + towers[i]);    //@ begin
  let count = 0;                                                 //@ begin
  for (let left = n - 1; left >= 0; left--) {
    const h = towers[left];
    while (high[high.length - 1] < n && towers[high[high.length - 1]] <= h) {
      high.pop();                                                //@ pop
      cost.pop();                                                //@ pop
    }
    const jump = high[high.length - 1];                          //@ price
    const own = h * (jump - left) - (sums[jump] - sums[left]);   //@ price
    const total = own + cost[cost.length - 1];                   //@ price
    high.push(left);                                             //@ price
    cost.push(total);                                            //@ price
    let p = 0, top = cost.length - 1;                            //@ jump
    while (p < top) {                                            //@ jump
      const mid = (p + top) >> 1;                                //@ jump
      if (cost[mid] >= total - k) top = mid;                     //@ jump
      else p = mid + 1;
    }
    const m = high[p];                                           //@ jump
    let right = n - 1;                                           //@ all
    if (m < n) {
      const rest = k - (total - cost[p]);                        //@ level
      let last = high[p - 1] - 1;                                //@ level
      right = m;                                                 //@ level
      while (right < last) {                                     //@ level
        const mid = (right + last + 1) >> 1;                     //@ level
        if (towers[m] * (mid - m + 1) - (sums[mid + 1] - sums[m]) <= rest) right = mid;
        else last = mid - 1;
      }
    }
    count += right - left + 1;                                   //@ count
  }
  return count;                                                  //@ end
}
`,
        java: `
class Solution {
  static long countStaircases(int[] towers, long k) {
    int n = towers.length, size = 1;                             //@ begin
    long[] sums = new long[n + 1], cost = new long[n + 1];       //@ begin
    int[] high = new int[n + 1];                                 //@ begin
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + towers[i];   //@ begin
    high[0] = n;                                                 //@ begin
    long count = 0;                                              //@ begin
    for (int left = n - 1; left >= 0; left--) {
      long h = towers[left];
      while (high[size - 1] < n && towers[high[size - 1]] <= h) {
        size--;                                                  //@ pop
      }
      int jump = high[size - 1];                                 //@ price
      long own = h * (jump - left) - (sums[jump] - sums[left]);  //@ price
      long total = own + cost[size - 1];                         //@ price
      high[size] = left;                                         //@ price
      cost[size++] = total;                                      //@ price
      int p = 0, top = size - 1;                                 //@ jump
      while (p < top) {                                          //@ jump
        int mid = (p + top) / 2;                                 //@ jump
        if (cost[mid] >= total - k) top = mid;                   //@ jump
        else p = mid + 1;
      }
      int m = high[p], right = n - 1;                            //@ jump all
      if (m < n) {
        long rest = k - (total - cost[p]);                       //@ level
        int last = high[p - 1] - 1;                              //@ level
        right = m;                                               //@ level
        while (right < last) {                                   //@ level
          int mid = (right + last + 1) / 2;                      //@ level
          long price = (long) towers[m] * (mid - m + 1) - (sums[mid + 1] - sums[m]);  //@ level
          if (price <= rest) right = mid;                        //@ level
          else last = mid - 1;
        }
      }
      count += right - left + 1;                                 //@ count
    }
    return count;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countStaircases(const vector<int>& towers, long long k) {
  int n = towers.size();                                         //@ begin
  vector<long long> sums(n + 1, 0), cost = {0};                  //@ begin
  vector<int> high = {n};                                        //@ begin
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + towers[i];  //@ begin
  long long count = 0;                                           //@ begin
  for (int left = n - 1; left >= 0; left--) {
    long long h = towers[left];
    while (high.back() < n && towers[high.back()] <= h) {
      high.pop_back();                                           //@ pop
      cost.pop_back();                                           //@ pop
    }
    int jump = high.back();                                      //@ price
    long long own = h * (jump - left) - (sums[jump] - sums[left]);  //@ price
    long long total = own + cost.back();                         //@ price
    high.push_back(left);                                        //@ price
    cost.push_back(total);                                       //@ price
    int p = lower_bound(cost.begin(), cost.end(), total - k) - cost.begin();  //@ jump
    int m = high[p], right = n - 1;                              //@ jump all
    if (m < n) {
      long long rest = k - (total - cost[p]);                    //@ level
      int last = high[p - 1] - 1;                                //@ level
      right = m;                                                 //@ level
      while (right < last) {                                     //@ level
        int mid = (right + last + 1) / 2;                        //@ level
        long long price = (long long)towers[m] * (mid - m + 1) - (sums[mid + 1] - sums[m]);  //@ level
        if (price <= rest) right = mid;                          //@ level
        else last = mid - 1;
      }
    }
    count += right - left + 1;                                   //@ count
  }
  return count;                                                  //@ end
}
`,
      },
    },
    {
      id: 'window-of-steps',
      name: 'A window of steps, grown on the left',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each tower begins one step, each step is swallowed at most once, and each tower is cut off at most once. No search and no prefix sums.',
      idea: [
        'After the bricks, the towers of the window form steps of equal height, rising to the right. Keep only these steps, each with its height and its width. And keep the price of the whole window.',
        'Add a tower on the left. Every lower step behind it is lifted to its height: that costs the difference times the width, and the steps melt into one. At the first step that is higher it stops, for what is behind has a water line of its own.',
        'If the price is above `k`, cut towers off on the right. The last tower takes its own bricks with it, the height of the last step minus its own, and nothing else changes. Then the window holds all right ends that work for this left end.',
      ],
      right: [
        'The water line at a tower is the highest one from the left end up to it. A tower on the right has no influence on the line of those before it, so it can go without changing anything else. On the left it is the other way round: a tower that leaves there could lower everything behind it. That is why the window grows on the left and is cut on the right.',
        'One more tower on the left never makes a stretch cheaper. So a right end that was too dear stays too dear, and the cut only ever moves to the left. What remains in the window is the longest stretch for this left end, and each of its beginnings works as well.',
      ],
      use: 'When a window resists because one end is easy to take away and the other is not: turn it round, so that only the easy end has to go.',
      views: { towers: { type: 'row', bars: true, label: 'towers now' }, done: { type: 'row', bars: true, label: 'the window after the bricks' }, steps: { type: 'queue', label: 'steps, height × width' } },
      *steps({ towers, k }) {
        const n = towers.length, steps = []
        let right = n - 1, bricks = 0, count = 0
        const draw = (left, now = []) => {
          const line = raised(towers, left, right)
          return { vars: { bricks, k, count }, done: { cells: line.map((h, i) => (i < left || i > right ? null : h)), tone: { now, pair: range(left, right + 1).filter((i) => line[i] > towers[i] && !now.includes(i)) } }, steps: { cells: steps.map(([h, w]) => `${h} × ${w}`), tone: { now: left < n ? [0] : [] } } }
        }
        yield { at: 'begin', say: 'The window is empty and begins at the right end of the row. It will grow to the left.', towers: { cells: towers }, ...draw(n) }
        for (let left = n - 1; left >= 0; left--) {
          const h = towers[left], eaten = []
          let width = 1
          while (steps.length && steps[0][0] < h) { const [low, wide] = steps.shift(); bricks += (h - low) * wide; width += wide; eaten.push([low, wide]) }
          steps.unshift([h, width])
          yield { at: ['enter', ...(eaten.length ? ['lift'] : [])], say: !eaten.length ? `${h} comes in on the left. ${steps.length > 1 ? `The next step is ${steps[1][0]}, not lower` : 'It is the first step'}, so nothing is lifted.` : `${h} comes in and lifts ${eaten.map(([low, wide]) => `${low} × ${wide}`).join(' and ')}. That costs ${eaten.map(([low, wide]) => `${h - low} · ${wide}`).join(' + ')}, in all ${bricks}.`, towers: { cells: towers, span: { window: [left, right] }, tone: { now: [left], gone: range(right + 1, n) } }, ...draw(left, range(left, left + width).filter((i) => i <= right)) }
          if (bricks > k) {
            const cut = []
            while (bricks > k) { const last = steps.at(-1); bricks -= last[0] - towers[right]; cut.push([right, last[0] - towers[right]]); last[1]--; if (!last[1]) steps.pop(); right-- }
            yield { at: 'cut', say: `That is over ${k}. ${cut.length > 2 ? `The last ${cut.length} towers go and give back ${sumOf(cut.map(([, save]) => save))}` : cut.map(([i, save]) => `The ${towers[i]} on the right goes and gives back ${save}`).join('. ')}. Now it is ${bricks}.`, towers: { cells: towers, span: { window: [left, right] }, tone: { bad: cut.map(([i]) => i), gone: range(cut[0][0] + 1, n) } }, ...draw(left) }
          }
          const size = right - left + 1
          count += size
          yield { at: 'count', say: `${bricksOf(bricks)} for ${towersOf(size)}. So with ${h} on the left, ${stretchesOf(size)} ${size === 1 ? 'works' : 'work'}.`, towers: { cells: towers, span: { window: [left, right] }, tone: { good: range(left, right + 1), gone: range(right + 1, n) } }, ...draw(left) }
        }
        yield { at: 'end', say: `Every tower was the left end once. Together that makes ${stretchesOf(count)}.`, towers: { cells: towers }, ...draw(0) }
        return count
      },
      code: {
        python: `
from collections import deque

def count_staircases(towers, k):
    steps = deque()                              #@ begin
    right, bricks, count = len(towers) - 1, 0, 0 #@ begin
    for left in range(len(towers) - 1, -1, -1):
        height, width = towers[left], 1          #@ enter
        while steps and steps[0][0] < height:
            low, wide = steps.popleft()          #@ lift
            bricks += (height - low) * wide      #@ lift
            width += wide                        #@ lift
        steps.appendleft([height, width])        #@ enter
        while bricks > k:
            last = steps[-1]                     #@ cut
            bricks -= last[0] - towers[right]    #@ cut
            right -= 1                           #@ cut
            last[1] -= 1                         #@ cut
            if last[1] == 0:                     #@ cut
                steps.pop()
        count += right - left + 1                #@ count
    return count                                 #@ end
`,
        js: `
function countStaircases(towers, k) {
  // The left end of the window is the end of both lists, its right end is at \`back\`
  const heights = [], widths = [];                           //@ begin
  let back = 0, right = towers.length - 1, bricks = 0, count = 0;  //@ begin
  for (let left = right; left >= 0; left--) {
    const height = towers[left];                             //@ enter
    let width = 1;                                           //@ enter
    while (heights.length > back && heights[heights.length - 1] < height) {
      const wide = widths.pop();                             //@ lift
      bricks += (height - heights.pop()) * wide;             //@ lift
      width += wide;                                         //@ lift
    }
    heights.push(height);                                    //@ enter
    widths.push(width);                                      //@ enter
    while (bricks > k) {
      bricks -= heights[back] - towers[right];               //@ cut
      right--;                                               //@ cut
      widths[back]--;                                        //@ cut
      if (widths[back] === 0) back++;                        //@ cut
    }
    count += right - left + 1;                               //@ count
  }
  return count;                                              //@ end
}
`,
        java: `
class Solution {
  static long countStaircases(int[] towers, long k) {
    int n = towers.length, right = n - 1;                    //@ begin
    // The left end of the window is at front, its right end at back
    int[] heights = new int[n], widths = new int[n];         //@ begin
    int back = 0, front = -1;                                //@ begin
    long bricks = 0, count = 0;                              //@ begin
    for (int left = n - 1; left >= 0; left--) {
      int height = towers[left], width = 1;                  //@ enter
      while (front >= back && heights[front] < height) {
        bricks += (long) (height - heights[front]) * widths[front];  //@ lift
        width += widths[front--];                            //@ lift
      }
      heights[++front] = height;                             //@ enter
      widths[front] = width;                                 //@ enter
      while (bricks > k) {
        bricks -= heights[back] - towers[right--];           //@ cut
        if (--widths[back] == 0) back++;                     //@ cut
      }
      count += right - left + 1;                             //@ count
    }
    return count;                                            //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <utility>
#include <vector>
using namespace std;

long long countStaircases(const vector<int>& towers, long long k) {
  deque<pair<int, int>> steps;  // height and width          //@ begin
  int right = (int)towers.size() - 1;                        //@ begin
  long long bricks = 0, count = 0;                           //@ begin
  for (int left = right; left >= 0; left--) {
    int height = towers[left], width = 1;                    //@ enter
    while (!steps.empty() && steps.front().first < height) {
      auto [low, wide] = steps.front();                      //@ lift
      bricks += (long long)(height - low) * wide;            //@ lift
      width += wide;                                         //@ lift
      steps.pop_front();                                     //@ lift
    }
    steps.push_front({height, width});                       //@ enter
    while (bricks > k) {
      auto& [high, wide] = steps.back();                     //@ cut
      bricks -= high - towers[right--];                      //@ cut
      if (--wide == 0) steps.pop_back();                     //@ cut
    }
    count += right - left + 1;                               //@ count
  }
  return count;                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts against the old height of the neighbour',
      js: `
function countStaircases(towers, k) {
  let count = 0, bricks = 0, left = 0;
  for (let right = 0; right < towers.length; right++) {
    if (right > 0) bricks += Math.max(0, towers[right - 1] - towers[right]);
    while (bricks > k) {
      bricks -= Math.max(0, towers[left] - towers[left + 1]);
      left++;
    }
    count += right - left + 1;
  }
  return count;
}
`,
    },
    {
      name: 'Drops the left tower, not its water line',
      js: `
function countStaircases(towers, k) {
  let count = 0, bricks = 0, left = 0, top = 0;
  const filled = [];
  for (let right = 0; right < towers.length; right++) {
    top = Math.max(top, towers[right]);
    filled.push(top - towers[right]);
    bricks += filled[right];
    while (bricks > k) bricks -= filled[left++];
    if (left > right) top = 0;
    count += right - left + 1;
  }
  return count;
}
`,
    },
    {
      name: 'Lifts only the nearest step',
      js: `
function countStaircases(towers, k) {
  const steps = [];
  let back = 0, right = towers.length - 1, bricks = 0, count = 0;
  for (let left = right; left >= 0; left--) {
    const step = [towers[left], 1];
    if (steps.length > back && steps[steps.length - 1][0] < step[0]) {
      const [low, wide] = steps.pop();
      bricks += (step[0] - low) * wide;
      step[1] += wide;
    }
    steps.push(step);
    while (bricks > k) {
      bricks -= Math.max(0, steps[back][0] - towers[right]);
      right--;
      if (--steps[back][1] === 0) back++;
    }
    count += right - left + 1;
  }
  return count;
}
`,
    },
    {
      name: 'Wants every step to rise',
      js: `
// Steps of at least 1 upwards are the same as no fall at all once every place is taken off its tower.
function countStaircases(towers, k) {
  const slopes = towers.map((h, i) => h - i), steps = [];
  let back = 0, right = towers.length - 1, bricks = 0, count = 0;
  for (let left = right; left >= 0; left--) {
    const step = [slopes[left], 1];
    while (steps.length > back && steps[steps.length - 1][0] < step[0]) {
      const [low, wide] = steps.pop();
      bricks += (step[0] - low) * wide;
      step[1] += wide;
    }
    steps.push(step);
    while (bricks > k) {
      bricks -= steps[back][0] - slopes[right];
      right--;
      if (--steps[back][1] === 0) back++;
    }
    count += right - left + 1;
  }
  return count;
}
`,
    },
    {
      name: 'Counts bricks in 32 bits',
      js: `
function countStaircases(towers, k) {
  const steps = [];
  let back = 0, right = towers.length - 1, bricks = 0, count = 0;
  for (let left = right; left >= 0; left--) {
    const step = [towers[left], 1];
    while (steps.length > back && steps[steps.length - 1][0] < step[0]) {
      const [low, wide] = steps.pop();
      bricks = (bricks + (step[0] - low) * wide) | 0;
      step[1] += wide;
    }
    steps.push(step);
    while (bricks > k && right > left) {
      bricks = (bricks - (steps[back][0] - towers[right])) | 0;
      right--;
      if (--steps[back][1] === 0) back++;
    }
    count += right - left + 1;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the left neighbour only', text: 'A tower that has been lifted stands higher than before, and the next one has to follow. In 9, 1, 8 the 8 comes after a 1, but behind the bricks it comes after a 9. What counts is the highest tower of the stretch so far.', wrong: 'Counts against the old height of the neighbour', shows: { towers: [9, 1, 8], k: 8 } },
    { title: 'Moving the window the usual way', text: 'Growing on the right and dropping on the left looks natural. But when the left tower goes, the line behind it may sink, and all those bricks would have to be given back. Taking off only its own bricks leaves a price that is too high.', wrong: 'Drops the left tower, not its water line', shows: { towers: [8, 1, 1, 1, 2], k: 7 } },
    { title: 'Stopping after the first step', text: 'A high tower can lift more than one step. Go on while the nearest step is lower than the new tower, and add up the widths on the way.', wrong: 'Lifts only the nearest step', shows: { towers: [7, 2, 4, 6], k: 6 } },
    { title: 'Numbers that are too small', text: 'One step can be almost 100,000 towers wide and be lifted by 1,000,000,000. In Java and C++ the product has to be computed in 64 bits before it is added, not after.' },
  ],
  questions: [
    { q: 'Does lifting a tower further than needed ever help?', a: 'No. Every tower behind it would have to be at least as high, so none of them gets cheaper. The water line at the highest tower so far is the lowest staircase above the row.' },
    { q: 'Why is the price of the last tower so easy to take back?', a: 'Nobody stands behind it in the window, so no other height depends on it. Its bricks are the height of the last step minus its own height.' },
    { q: 'What if bricks may also be taken off?', a: 'Then each stretch asks for the nearest staircase, with steps at middle values instead of maximums. That needs two heaps or blocks that are merged, and no longer fits into this window.' },
    { q: 'How would the other direction work, towers that never rise?', a: 'Turn the row round. A staircase that never falls from left to right never rises from right to left, and the number of stretches stays the same.' },
  ],
  related: ['count-stretches-with-small-product', 'rain-that-stays-between-the-bars', 'largest-value-in-every-window'],
}
