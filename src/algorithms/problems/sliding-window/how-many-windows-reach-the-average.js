const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

export default {
  rank: 4001,
  title: 'How many windows reach the average',
  also: ['subarrays of size k with average at least a threshold', 'count windows by average', 'moving average count'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'fixed-size', arrays: 'prefix-sums' },
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Count the stretches of exactly k neighbours in a list whose average is at least as large as a goal.',

  task: [
    'A small museum writes down how many `visitors` come each day. The town pays a bonus for every stretch of exactly `k` days in a row in which, on average, at least `goal` visitors came per day.',
    'Stretches may overlap, and each of them counts. Return how many stretches bring the bonus.',
  ],
  call: {
    name: 'countStretches',
    takes: {
      visitors: { type: 'int[]', label: 'Visitors per day', min: 0, max: 100000, least: 1, upTo: 300000, most: 10 },
      k: { type: 'int', label: 'Days in a stretch k', min: 1, max: 300000, most: 10 },
      goal: { type: 'int', label: 'Average to reach', min: 0, max: 100000, most: 9999 },
    },
    gives: 'int',
    valid: ({ visitors, k }) => (k > visitors.length ? `Days in a stretch k: the list has only ${days(visitors.length)}, so k can be ${visitors.length} at most.` : undefined),
  },
  examples: [
    { in: { visitors: [5, 9, 4, 5, 8, 6, 2], k: 3, goal: 6 }, out: 3, why: 'The sums of three days are 18, 18, 17, 19 and 16. An average of 6 needs 18, and three stretches have that. 17 is an average of 5.67, which is too little.' },
    { in: { visitors: [2, 9], k: 2, goal: 5 }, out: 1, why: 'The first day alone stays below 5, but both together have an average of 5.5.' },
    { in: { visitors: [3, 1, 2], k: 1, goal: 4 }, out: 0, why: 'With k = 1 each day stands alone, and none has 4 visitors.' },
  ],
  limits: [
    { is: '1 to 300,000 days, k from 1 to their number', so: 'If each stretch has 150,000 days, there are 150,001 of them. Adding up all would take 22.5 billion additions.', met: ({ visitors, k }) => visitors.length === 300000 && k === 150000 },
    { is: '0 to 100,000 visitors a day, and the same for the goal', so: 'One stretch can have 30 billion visitors, which is more than 32 bits hold.' },
  ],
  hints: [
    'An average is a sum divided by k. How large does the sum have to be, if the average is to reach the goal? That number is the same for every stretch.',
    'The stretch that begins one day later shares all days but two with the one before. Which one do you take off the sum, and which one do you add?',
  ],
  asks: {
    views: { visitors: { type: 'row', label: 'visitors per day' } },
    *steps({ visitors, k, goal }) {
      const draw = (say, tone = {}, stretch) => ({ say, vars: { k, goal }, visitors: { cells: visitors, tone, span: stretch ? { stretch } : {} } })
      yield draw('Seven days with their visitors. A stretch has three days, and the goal is an average of 6.')
      yield draw('5, 9 and 4 make 18 visitors, 6 a day. That is enough for the bonus.', { good: [0, 1, 2] }, [0, 2])
      yield draw('The next stretch begins one day later. 9, 4 and 5 make 18 as well.', { good: [1, 2, 3] }, [1, 3])
      yield draw('4, 5 and 8 make 17, which is 5.67 a day. Close to 6 does not count.', { bad: [2, 3, 4] }, [2, 4])
      yield draw('5, 8 and 6 make 19. Here the average is above the goal.', { good: [3, 4, 5] }, [3, 5])
      yield draw('8, 6 and 2 make 16, too few. So three stretches bring the bonus.', { bad: [4, 5, 6] }, [4, 6])
    },
  },
  hidden: [
    { name: 'Nobody came and nobody had to', in: { visitors: [0], k: 1, goal: 0 }, breaks: 'Asking for more than the goal. An average of 0 reaches a goal of 0.', catches: ['Asks for more than the goal'] },
    { name: 'One visitor too few', in: { visitors: [5, 6, 6], k: 3, goal: 6 }, breaks: 'Rounding the average. 17 visitors on 3 days are 5.67 a day, and that is not 6.', catches: ['Rounds the average'] },
    { name: 'The first stretch is the only one', in: { visitors: [7, 7, 1, 1], k: 2, goal: 7 }, breaks: 'Starting to compare only after the window has moved. The two days with 7 come right at the beginning.', catches: ['Forgets the first stretch'] },
    { name: 'The last stretch is the only one', in: { visitors: [1, 1, 7, 9], k: 2, goal: 8 }, breaks: 'A loop that ends one stretch too early.', catches: ['Stops before the last stretch'] },
    { name: 'A strong first day', in: { visitors: [9, 0, 0, 0], k: 3, goal: 3 }, breaks: 'Comparing before the window is full. The first day alone has the 9 visitors, but it is no stretch of three days.', catches: ['Counts before the window is full'] },
    { name: 'Good days between weak ones', in: { visitors: [1, 8, 8, 1], k: 2, goal: 8 }, breaks: 'Cutting the days into blocks of two. The good stretch begins in the middle of a block.', catches: ['Cuts the days into blocks'] },
    { name: 'The same every day', in: { visitors: [4, 4, 4, 4, 4], k: 3, goal: 4 }, breaks: 'Asking for more than the goal where all three stretches meet it exactly.', catches: ['Asks for more than the goal'] },
    { name: 'One day makes up for the others', in: { visitors: [0, 9, 0, 1, 9], k: 3, goal: 3 }, breaks: 'Asking every single day to reach the goal. Only the average counts.' },
    { name: 'Thirds that make a whole', in: { visitors: [1, 2, 4, 3], k: 3, goal: 3 }, breaks: 'Moving the average instead of the sum. Each step adds and takes a third that is not quite exact, and 9 visitors on 3 days end up just below 3.', catches: ['Moves the average, not the sum'] },
    { name: 'Exact after a better one', in: { visitors: [9, 8, 4, 3], k: 3, goal: 5 }, breaks: 'Fractions again: 8, 4 and 3 are 15 and meet the goal to the point, but the tiny error is left over from the stretch before.', catches: ['Moves the average, not the sum'] },
    { name: 'Largest size, twenty days each', size: 300000, make: (r, n) => ({ visitors: r.ints(n, 0, 10), k: Math.min(20, n), goal: 5 }), breaks: 'Small slips at the edges of the window, on 299,981 stretches. Thousands of them meet the goal exactly.', catches: ['Cuts the days into blocks', 'Moves the average, not the sum', 'Asks for more than the goal'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Adding up 150,000 days again for each of the 150,001 stretches.', catches: ['add-up-each', 'Keeps the sum in 32 bits'] },
    { name: 'Largest size, full house every day', size: 300000, make: (r, n) => ({ visitors: Array(n).fill(100000), k: n >> 1, goal: 100000 }), want: ({ k }) => k + 1, breaks: 'A sum in 32 bits. Here every stretch has 15 billion visitors.', catches: ['add-up-each', 'Keeps the sum in 32 bits', 'Asks for more than the goal'] },
    { name: 'Largest size, one stretch for all', size: 300000, make: (r, n) => ({ visitors: Array(n).fill(100000), k: n, goal: 100000 }), want: () => 1, breaks: 'The largest sum of all, 30 billion, and a window that never moves.', catches: ['Keeps the sum in 32 bits', 'Forgets the first stretch'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n <= 10) return { visitors: r.ints(n, 0, 9), k: r.int(1, n), goal: r.int(2, 6) }
    // A goal in the middle of all days, so that some stretches reach it and some don't
    const visitors = r.ints(n, 0, 100000)
    return { visitors, k: n >> 1, goal: Math.floor(visitors.reduce((a, b) => a + b, 0) / n) }
  },
  worst: (n) => ({ visitors: Array.from({ length: n }, (_, i) => (i * 7919) % 100001), k: Math.max(1, n >> 1), goal: 50000 }),

  approaches: [
    {
      id: 'add-up-each',
      name: 'Add up every stretch',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'Each of the n − k + 1 stretches costs k additions. With 7 days and k = 3 that is 15 in all, with half of 300,000 days it is 22.5 billion.',
      idea: [
        'Begin a stretch at the first day, then at the second, and so on, as long as `k` days fit. Add up the visitors of each stretch on its own.',
        'There is no need to divide: the average is at least `goal` exactly when the sum is at least `goal · k`.',
      ],
      right: 'A stretch is fixed by its first day, and every first day that leaves room for `k` days is tried once. Multiplying both sides of “sum divided by k is at least the goal” by `k` changes nothing, because `k` is positive.',
      use: 'When `k` is small, or to check the quicker way.',
      views: { visitors: { type: 'row', label: 'visitors per day' }, sums: { type: 'row', label: 'sum of each stretch, by its first day' } },
      *steps({ visitors, k, goal }) {
        const n = visitors.length, need = goal * k, sums = Array(n - k + 1).fill(null), good = [], bad = []
        yield { at: 'begin', say: `An average of ${goal} over ${days(k)} needs a sum of ${need}. Compare sums, and nothing has to be divided.`, vars: { need, count: 0 }, visitors: { cells: visitors }, sums: { cells: [...sums] } }
        for (let start = 0; start + k <= n; start++) {
          const stretch = visitors.slice(start, start + k), sum = stretch.reduce((a, b) => a + b, 0), hit = sum >= need
          sums[start] = sum
          ;(hit ? good : bad).push(start)
          yield { at: ['add', ...(hit ? ['hit'] : [])], say: `From day ${start}: ${k > 1 && k < 6 ? `${stretch.join(' + ')} = ${sum}` : `the sum is ${sum}`}. ${hit ? `That reaches ${need}.` : `${need - sum} too few.`}`, vars: { need, count: good.length }, visitors: { cells: visitors, at: { start }, span: { stretch: [start, start + k - 1] }, tone: { [hit ? 'good' : 'bad']: range(start, start + k) } }, sums: { cells: [...sums], tone: { good: [...good], bad: [...bad] } } }
        }
        yield { at: 'end', say: `${good.length} of the ${n - k + 1} ${n === k ? 'stretch' : 'stretches'} ${good.length === 1 ? 'reaches' : 'reach'} the goal.`, vars: { need, count: good.length }, visitors: { cells: visitors }, sums: { cells: sums, tone: { good, bad } } }
        return good.length
      },
      code: {
        python: `
def count_stretches(visitors, k, goal):
    need, count = goal * k, 0                    #@ begin
    for start in range(len(visitors) - k + 1):
        total = 0                                #@ add
        for i in range(start, start + k):        #@ add
            total += visitors[i]                 #@ add
        if total >= need:
            count += 1                           #@ hit
    return count                                 #@ end
`,
        js: `
function countStretches(visitors, k, goal) {
  const need = goal * k;                             //@ begin
  let count = 0;                                     //@ begin
  for (let start = 0; start + k <= visitors.length; start++) {
    let sum = 0;                                     //@ add
    for (let i = start; i < start + k; i++) {        //@ add
      sum += visitors[i];                            //@ add
    }
    if (sum >= need) count++;                        //@ hit
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int countStretches(int[] visitors, int k, int goal) {
    long need = (long) goal * k;                     //@ begin
    int count = 0;                                   //@ begin
    for (int start = 0; start + k <= visitors.length; start++) {
      long sum = 0;                                  //@ add
      for (int i = start; i < start + k; i++) {      //@ add
        sum += visitors[i];                          //@ add
      }
      if (sum >= need) count++;                      //@ hit
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countStretches(const vector<int>& visitors, int k, int goal) {
  long long need = (long long)goal * k;              //@ begin
  int count = 0, n = visitors.size();                //@ begin
  for (int start = 0; start + k <= n; start++) {
    long long sum = 0;                               //@ add
    for (int i = start; i < start + k; i++) {        //@ add
      sum += visitors[i];                            //@ add
    }
    if (sum >= need) count++;                        //@ hit
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'moving-sum',
      name: 'Carry the sum along',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every day is added once and taken off at most once. For 300,000 days these are fewer than 600,000 steps, whatever `k` is.',
      idea: [
        'Keep the sum of the current stretch. Moving on by one day changes only two things: a new day comes in on the right, and the oldest day goes out on the left.',
        'So add the new one, take the old one off, and compare with `goal · k`. The days in between stay in the sum and need not be looked at again.',
      ],
      right: 'After the day `i` has come in and the day `i − k` has gone out, the sum holds exactly the days `i − k + 1` to `i`, which is a stretch of `k` days. From `k − 1` on every `i` ends one such stretch, and no two end on the same day. So each is compared exactly once.',
      use: 'For every question about the sum or the average of a window with a fixed width.',
      views: { visitors: { type: 'row', label: 'visitors per day' }, sums: { type: 'row', label: 'sum of each stretch, by its first day' } },
      *steps({ visitors, k, goal }) {
        const n = visitors.length, need = goal * k, sums = Array(n - k + 1).fill(null), good = [], bad = []
        let sum = 0
        yield { at: 'begin', say: `The goal of ${goal} a day becomes a sum: ${goal} · ${k} = ${need}.`, vars: { need, sum, count: 0 }, visitors: { cells: visitors }, sums: { cells: [...sums] } }
        for (let i = 0; i < n; i++) {
          const before = sum, first = i - k + 1, full = first >= 0
          sum += visitors[i]
          if (i >= k) sum -= visitors[i - k]
          const hit = full && sum >= need
          if (full) { sums[first] = sum; (hit ? good : bad).push(first) }
          const verdict = hit ? `That is enough, one more stretch.` : full ? `That is ${need - sum} too few.` : ''
          yield { at: ['enter', ...(i >= k ? ['leave'] : []), ...(hit ? ['hit'] : [])], say: i >= k ? `${visitors[i]} comes in, ${visitors[i - k]} goes out: ${before} + ${visitors[i]} − ${visitors[i - k]} = ${sum}. ${verdict}` : full ? `${visitors[i]} makes the window full, with a sum of ${sum}. ${verdict}` : `Add ${visitors[i]}. The sum is ${sum}, of ${i + 1} ${i ? 'days' : 'day'} only, so there is nothing to compare yet.`, vars: { need, sum, count: good.length }, visitors: { cells: visitors, span: { window: [Math.max(0, first), i] }, tone: { now: [i], ...(i >= k ? { bad: [i - k], gone: range(0, i - k) } : {}) } }, sums: { cells: [...sums], tone: { good: [...good], bad: [...bad] } } }
        }
        yield { at: 'end', say: `One walk was enough. ${good.length === 1 ? '1 stretch reaches' : `${good.length} stretches reach`} a sum of ${need}.`, vars: { need, sum, count: good.length }, visitors: { cells: visitors }, sums: { cells: sums, tone: { good, bad } } }
        return good.length
      },
      code: {
        python: `
def count_stretches(visitors, k, goal):
    need = goal * k                              #@ begin
    total = count = 0                            #@ begin
    for i, today in enumerate(visitors):
        total += today                           #@ enter
        if i >= k:
            total -= visitors[i - k]             #@ leave
        if i >= k - 1 and total >= need:
            count += 1                           #@ hit
    return count                                 #@ end
`,
        js: `
function countStretches(visitors, k, goal) {
  const need = goal * k;                             //@ begin
  let sum = 0, count = 0;                            //@ begin
  for (let i = 0; i < visitors.length; i++) {
    sum += visitors[i];                              //@ enter
    if (i >= k) sum -= visitors[i - k];              //@ leave
    if (i >= k - 1 && sum >= need) count++;          //@ hit
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int countStretches(int[] visitors, int k, int goal) {
    long need = (long) goal * k, sum = 0;            //@ begin
    int count = 0;                                   //@ begin
    for (int i = 0; i < visitors.length; i++) {
      sum += visitors[i];                            //@ enter
      if (i >= k) sum -= visitors[i - k];            //@ leave
      if (i >= k - 1 && sum >= need) count++;        //@ hit
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countStretches(const vector<int>& visitors, int k, int goal) {
  long long need = (long long)goal * k, sum = 0;     //@ begin
  int count = 0, n = visitors.size();                //@ begin
  for (int i = 0; i < n; i++) {
    sum += visitors[i];                              //@ enter
    if (i >= k) sum -= visitors[i - k];              //@ leave
    if (i >= k - 1 && sum >= need) count++;          //@ hit
  }
  return count;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Rounds the average',
      js: `
function countStretches(visitors, k, goal) {
  let sum = 0, count = 0;
  for (let i = 0; i < visitors.length; i++) {
    sum += visitors[i];
    if (i >= k) sum -= visitors[i - k];
    if (i >= k - 1 && Math.round(sum / k) >= goal) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Asks for more than the goal',
      js: `
function countStretches(visitors, k, goal) {
  let sum = 0, count = 0;
  for (let i = 0; i < visitors.length; i++) {
    sum += visitors[i];
    if (i >= k) sum -= visitors[i - k];
    if (i >= k - 1 && sum > goal * k) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the first stretch',
      js: `
function countStretches(visitors, k, goal) {
  let sum = 0, count = 0;
  for (let i = 0; i < k; i++) sum += visitors[i];
  for (let i = k; i < visitors.length; i++) {
    sum += visitors[i] - visitors[i - k];
    if (sum >= goal * k) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Stops before the last stretch',
      js: `
function countStretches(visitors, k, goal) {
  let count = 0;
  for (let start = 0; start < visitors.length - k; start++) {
    let sum = 0;
    for (let i = start; i < start + k; i++) sum += visitors[i];
    if (sum >= goal * k) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts before the window is full',
      js: `
function countStretches(visitors, k, goal) {
  let sum = 0, count = 0;
  for (let i = 0; i < visitors.length; i++) {
    sum += visitors[i];
    if (i >= k) sum -= visitors[i - k];
    if (sum >= goal * k) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Cuts the days into blocks',
      js: `
function countStretches(visitors, k, goal) {
  let count = 0;
  for (let start = 0; start + k <= visitors.length; start += k) {
    let sum = 0;
    for (let i = start; i < start + k; i++) sum += visitors[i];
    if (sum >= goal * k) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Moves the average, not the sum',
      js: `
function countStretches(visitors, k, goal) {
  let average = 0, count = 0;
  for (let i = 0; i < visitors.length; i++) {
    average += visitors[i] / k;
    if (i >= k) average -= visitors[i - k] / k;
    if (i >= k - 1 && average >= goal) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Keeps the sum in 32 bits',
      js: `
function countStretches(visitors, k, goal) {
  let sum = 0, count = 0;
  for (let i = 0; i < visitors.length; i++) {
    sum = (sum + visitors[i]) | 0;
    if (i >= k) sum = (sum - visitors[i - k]) | 0;
    if (i >= k - 1 && sum >= goal * k) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Rounding the average', text: 'With 17 visitors on three days the average is 5.67. Rounded it is 6, and the stretch would count although it has one visitor too few. Compare the sum with `goal · k` instead.', wrong: 'Rounds the average', shows: { visitors: [5, 6, 6], k: 3, goal: 6 } },
    { title: 'Moving the average along', text: 'Adding today and taking away the old day, both divided by `k`, looks like the same thing. But a third has no exact place in the computer, and the small errors stay in the window. A stretch that meets the goal to the point can then fall below it.', wrong: 'Moves the average, not the sum', shows: { visitors: [1, 2, 4, 3], k: 3, goal: 3 } },
    { title: 'Leaving out the first stretch', text: 'If the first `k` days are added up in a loop of their own, their sum has to be compared before the window moves. Otherwise a list with only good first days gives 0.', wrong: 'Forgets the first stretch', shows: { visitors: [7, 7, 1, 1], k: 2, goal: 7 } },
    { title: 'Comparing too early', text: 'While the window is filling up, its sum belongs to fewer than `k` days. One very good day can then pass for a stretch.', wrong: 'Counts before the window is full', shows: { visitors: [9, 0, 0, 0], k: 3, goal: 3 } },
    { title: 'A product that does not fit', text: 'In Java and C++ the product of `goal` and `k` is worked out in 32 bits if both are `int`, even when the result goes into a longer type. Turn one of them into the longer type first.' },
  ],
  questions: [
    { q: 'Is it wrong to divide and throw away the rest?', a: 'For a whole number as the goal it happens to work: if the sum divided by k and rounded down is at least the goal, so is the exact average. It fails as soon as the goal has digits behind the point, and rounding to the nearest number is always risky.' },
    { q: 'What if every stretch of at least k days should count?', a: 'Then a moving window is not enough, because the length is free. Take the goal off every day and count the pairs of prefix sums that lie at least k apart, with the later one not smaller.' },
    { q: 'Could I use prefix sums here?', a: 'Yes. With the sums of the first 0, 1, 2 … days at hand, each stretch is one subtraction. That is just as fast, but it keeps n + 1 numbers, while the moving sum keeps one.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'average-of-the-last-k', 'best-k-cards-from-both-ends', 'different-values-in-every-window'],
}
