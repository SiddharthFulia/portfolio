const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const added = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${xs.reduce((s, x) => s + x, 0)}` : `${xs[0] ?? 0}`)
const byStart = (jobs) => [...jobs].sort((a, b) => a[0] - b[0])
const hours = ([a, b]) => `${a} to ${b}`
const bars = (jobs) => ({ bars: jobs.map(([a, b, pay]) => [a, b, `${pay}`]), row: jobs.map((_, i) => i) })
// The first job behind job i that begins when i is over, or later
const nextOf = (jobs, i) => { let j = i + 1; while (j < jobs.length && jobs[j][0] < jobs[i][1]) j++; return j }

export default {
  rank: 341,
  title: 'Best-paid jobs without overlap',
  known: ['weighted interval scheduling'],
  also: ['maximum profit in job scheduling', 'weighted job scheduling'],
  level: 'hard',
  sections: ['sorting', 'binary-search'],
  tags: ['dynamic programming', 'sorting', 'binary search', 'intervals'],
  topics: ['greedy-intervals', 'searching'],
  about: 'One crane, many requests with a start, an end and a pay. Accept jobs that do not overlap and earn as much as possible.',

  task: [
    'You rent out a crane. Each request in `jobs` is a list `[start, end, pay]`: the crane would be needed from hour `start` to hour `end` and would bring in `pay`. You can accept a request or turn it down, but not shorten it.',
    'The crane does only one job at a time. When a job ends at hour 7, the next one may begin at hour 7. Return the largest sum of money that can be earned.',
  ],
  call: {
    name: 'bestPay',
    takes: { jobs: { type: 'int[][]', label: 'Jobs as [start, end, pay]', min: 0, max: 100000, least: 1, upTo: 5000, most: 6 } },
    gives: 'int',
    valid({ jobs }) {
      if (jobs.some((j) => j.length !== 3)) return 'Each job needs three numbers: start, end and pay.'
      if (jobs.some(([a, b]) => a >= b)) return 'Each job has to end later than it starts.'
      if (jobs.some((j) => j[2] > 1000)) return 'The pay of a job can be up to 1,000.'
    },
  },
  examples: [
    { in: { jobs: [[4, 8, 9], [0, 2, 6], [5, 9, 7], [2, 7, 7], [7, 11, 4], [3, 6, 1]] }, out: 17, why: '6 + 7 + 4 = 17, from 0 to 2, 2 to 7 and 7 to 11. The best-paid job, the one for 9, is turned down.' },
    { in: { jobs: [[1, 9, 10], [1, 3, 4], [4, 6, 4]] }, out: 10, why: 'The two short jobs bring 8 together. The long one alone is worth more.' },
    { in: { jobs: [[2, 5, 3], [2, 5, 8], [3, 4, 5]] }, out: 8, why: 'All three overlap, so only one can be accepted.' },
  ],
  limits: [
    { is: '1 to 5,000 jobs', so: 'Looking through all later jobs for each one takes up to 12.5 million steps. Going through all selections is hopeless.' },
    { is: 'A pay from 0 to 1,000', so: 'The sum is at most 5 million, so 32 bits are enough.', met: ({ jobs }) => jobs.some((j) => j[2] === 1000) },
  ],
  hints: [
    'If all jobs were paid the same, you would always take the one that ends first. Why is that wrong here?',
    'Sort the jobs by their start and look at the first one. Either you turn it down, or you take it. What is left to decide in each case?',
    'What is left is always the end of the sorted list, from some job on. How many different ends are there, and in which order can you solve them?',
  ],
  asks: {
    views: { jobs: { type: 'intervals', label: 'requests from hour to hour, with their pay' } },
    *steps({ jobs }) {
      const draw = (say, tone = {}) => ({ say, jobs: { ...bars(jobs), tone } })
      yield draw('Six requests for the crane. A bar shows from when to when, and the number in it is the pay.')
      yield draw('The job from 4 to 8 pays most, 9. But four others overlap with it on the left or on the right.', { pair: [0], bad: [2, 3, 4, 5] })
      yield draw('Beside the 9 only the 6 fits. Even the 4 does not, for it begins at 7 and the 9 ends at 8. That makes 9 + 6 = 15.', { pair: [0, 1], bad: [4] })
      yield draw('Without the 9 three jobs fit behind each other: 6 + 7 + 4 = 17.', { good: [1, 3, 4] })
      yield draw('One ends at 2 and the next begins at 2, that is allowed. There is nothing better, so return 17.', { good: [1, 3, 4] })
    },
  },
  cases: [
    { name: 'One job', in: { jobs: [[3, 5, 7]] } },
    { name: 'All fit behind each other', in: { jobs: [[4, 6, 2], [0, 2, 3], [2, 4, 5]] } },
    { name: 'All overlap', in: { jobs: [[0, 9, 4], [1, 8, 6], [2, 7, 5]] } },
    { name: 'Many small ones beat a large one', in: { jobs: [[0, 10, 9], [0, 3, 4], [3, 6, 4], [6, 10, 4]] } },
    { name: 'A short well-paid one in the middle', in: { jobs: [[0, 5, 8], [4, 6, 6], [5, 10, 8]] } },
    { name: 'The first to end is badly paid', in: { jobs: [[0, 2, 1], [1, 5, 9], [5, 7, 3]] } },
    { name: 'A gap between the jobs', in: { jobs: [[8, 9, 5], [0, 3, 5], [2, 9, 9]] } },
    { name: 'A job without pay', in: { jobs: [[0, 4, 0], [2, 6, 1000]] } },
    { name: 'One job fills the whole time', in: { jobs: [[0, 100000, 1000], [0, 1, 1]] } },
  ],
  large: [5000],
  random(r, n = null) {
    if (!n) return { jobs: range(0, r.int(1, 6)).map(() => { const a = r.int(0, 9); return [a, a + r.int(1, 5), r.int(1, 9)] }) }
    return { jobs: range(0, n).map(() => { const a = r.int(0, 90000); return [a, a + r.int(1, r.pick([50, 2000, 9000])), r.int(0, 1000)] }) }
  },
  worst: (n) => ({ jobs: range(0, n).map((i) => [i, 50000 + i, (i * 7919) % 1001]) }),

  approaches: [
    {
      id: 'take-it-or-turn-it-down',
      name: 'Take it or turn it down',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If no jobs overlap, all selections are allowed: over a thousand million for 30 jobs. The space is for the calls that wait.',
      idea: [
        'Sort the jobs by their start and decide one after the other. If you turn a job down, go on with the next one.',
        'If you take it, all jobs that begin before its end drop out. Because of the sorting they stand right behind it, so go on with the first one that begins at its end or later.',
      ],
      right: 'Each allowed selection says yes or no to every job, and the function can go exactly these ways. A job that begins before the end of a taken one overlaps with it, and one that begins later does not, nor do those behind it. So only the end of the last taken job has to be kept in mind.',
      use: 'To find the rule, and to check a faster way with up to about 20 jobs.',
      views: { jobs: { type: 'intervals', label: 'jobs by start, with their pay' } },
      *steps({ jobs }) {
        const sorted = byStart(jobs), n = sorted.length, asked = range(0, n + 1).map(() => 0)
        let best = -1, tried = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { tried, best: Math.max(0, best) }, jobs: { ...bars(sorted), tone } })
        yield draw('sort', 'Sorted by start, from top to bottom. Decide about each job: turn it down or take it. First turn down as many as possible, then come back and take them.')
        function* from(i, taken, mark) {
          asked[i]++
          if (i === n) {
            const pay = taken.reduce((s, k) => s + sorted[k][2], 0), more = pay > best
            tried++
            best = Math.max(best, pay)
            yield draw([mark, 'over'].filter(Boolean), `${taken.length ? `Take ${taken.map((k) => hours(sorted[k])).join(', ')}: ${added(taken.map((k) => sorted[k][2]))}.` : 'Turn all of them down: 0.'} ${more ? 'That is the most so far.' : `The most stays ${best}.`}`, { [more ? 'good' : 'pair']: taken, gone: range(0, n).filter((k) => !taken.includes(k)) })
            return 0
          }
          const leave = yield* from(i + 1, taken, 'leave')
          return Math.max(leave, sorted[i][2] + (yield* from(nextOf(sorted, i), [...taken, i], 'take')))
        }
        const answer = yield* from(0, []), most = asked.indexOf(Math.max(...asked.slice(0, n)))
        yield draw('start', `${tried} selections were tried, the best brings ${answer}.${asked[most] > 1 ? ` What can be earned from the job ${hours(sorted[most])} on was worked out ${asked[most] === 2 ? 'twice' : `${asked[most]} times`}, with the same result each time.` : ''}`, asked[most] > 1 ? { now: [most] } : {})
        return answer
      },
      code: {
        python: `
def best_pay(jobs):
    jobs = sorted(jobs, key=lambda job: job[0])      #@ sort
    n = len(jobs)

    def pay_from(i):
        if i == n:
            return 0                                 #@ over
        leave = pay_from(i + 1)                      #@ leave
        after = i + 1                                #@ take
        while after < n and jobs[after][0] < jobs[i][1]:   #@ take
            after += 1                               #@ take
        return max(leave, jobs[i][2] + pay_from(after))    #@ take

    return pay_from(0)                               #@ start
`,
        js: `
function bestPay(jobs) {
  const sorted = [...jobs].sort((a, b) => a[0] - b[0]);   //@ sort
  const n = sorted.length;
  function payFrom(i) {
    if (i === n) return 0;                           //@ over
    const leave = payFrom(i + 1);                    //@ leave
    let after = i + 1;                               //@ take
    while (after < n && sorted[after][0] < sorted[i][1]) after++;   //@ take
    return Math.max(leave, sorted[i][2] + payFrom(after));   //@ take
  }
  return payFrom(0);                                 //@ start
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bestPay(int[][] jobs) {
    int[][] sorted = jobs.clone();                   //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);      //@ sort
    return payFrom(sorted, 0);                       //@ start
  }

  static int payFrom(int[][] jobs, int i) {
    if (i == jobs.length) return 0;                  //@ over
    int leave = payFrom(jobs, i + 1);                //@ leave
    int after = i + 1;                               //@ take
    while (after < jobs.length && jobs[after][0] < jobs[i][1]) after++;   //@ take
    return Math.max(leave, jobs[i][2] + payFrom(jobs, after));   //@ take
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int payFrom(const vector<vector<int>>& jobs, size_t i) {
  if (i == jobs.size()) return 0;                    //@ over
  int leave = payFrom(jobs, i + 1);                  //@ leave
  size_t after = i + 1;                              //@ take
  while (after < jobs.size() && jobs[after][0] < jobs[i][1]) after++;   //@ take
  return max(leave, jobs[i][2] + payFrom(jobs, after));   //@ take
}

int bestPay(vector<vector<int>> jobs) {
  sort(jobs.begin(), jobs.end());                    //@ sort
  return payFrom(jobs, 0);                           //@ start
}
`,
      },
    },
    {
      id: 'fill-a-table-from-the-back',
      name: 'Fill a table from the back',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each job the later ones are looked through until one fits. If many jobs overlap, that is nearly all of them each time.',
      idea: [
        'The recursion has only n different questions, one for each job. So write the answers down: `best[i]` is the largest sum that can be earned with the jobs from i on, in the order of their starts.',
        'Begin with the last job, then everything that is needed is already there. Turning job i down gives `best[i + 1]`. Taking it gives its pay plus the entry of the first job that begins at its end or later. The larger one counts.',
      ],
      right: 'What can be earned from a certain job on does not depend on what was taken before, as long as the crane is free by then. So one number for each job is enough. Each of them needs only entries further back in the list, and these were filled in earlier.',
      use: 'Short and quick enough for some thousand jobs. It is also a good step on the way to the fast version.',
      views: { jobs: { type: 'intervals', label: 'jobs by start, with their pay' }, best: { type: 'row', label: 'best: most money from job i on' } },
      *steps({ jobs }) {
        const sorted = byStart(jobs), n = sorted.length, best = range(0, n + 1).map(() => ''), after = range(0, n).map((i) => nextOf(sorted, i))
        best[n] = 0
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, jobs: { ...bars(sorted), tone }, best: { cells: best, tone: look } })
        yield draw(['sort', 'begin'], `Sorted by start. An entry says how much can be earned with this job and all behind it in the list. Behind the last job there is nothing left: best[${n}] is 0.`, {}, {}, { good: [n] })
        for (let i = n - 1; i >= 0; i--) {
          const pay = sorted[i][2], j = after[i], leave = best[i + 1], take = pay + best[j], skipped = range(i + 1, j)
          best[i] = Math.max(leave, take)
          const next = j < n ? `the first job that begins at ${sorted[i][1]} or later is job ${j}` : `no job begins at ${sorted[i][1]} or later`
          yield draw(['look', 'write'], `Job ${i}, ${hours(sorted[i])}: ${next}. Taking it brings ${pay} + ${best[j]} = ${take}, turning it down ${leave}. So ${best[i]}.`, { i, after: j, 'best[i]': best[i] }, { now: [i], bad: skipped, ...(j < n && { pair: [j] }), gone: range(0, i) }, { pair: [i + 1, j].filter((k, x, all) => all.indexOf(k) === x), good: [i] })
        }
        const taken = []
        for (let i = 0; i < n;) if (best[i] === best[i + 1]) i++; else { taken.push(i); i = after[i] }
        yield draw('end', `The answer is ${best[0]}. From the front: where an entry is larger than the next, take the job and jump to the first one that fits behind it: ${taken.length ? added(taken.map((k) => sorted[k][2])) : 0}.`, { answer: best[0] }, { good: taken }, { good: taken.length ? taken : [0] })
        return best[0]
      },
      code: {
        python: `
def best_pay(jobs):
    jobs = sorted(jobs, key=lambda job: job[0])      #@ sort
    n = len(jobs)
    best = [0] * (n + 1)                             #@ begin
    for i in range(n - 1, -1, -1):
        end, after = jobs[i][1], i + 1               #@ look
        while after < n and jobs[after][0] < end:    #@ look
            after += 1                               #@ look
        best[i] = max(best[i + 1], jobs[i][2] + best[after])   #@ write
    return best[0]                                   #@ end
`,
        js: `
function bestPay(jobs) {
  const sorted = [...jobs].sort((a, b) => a[0] - b[0]);   //@ sort
  const n = sorted.length;
  const best = new Array(n + 1).fill(0);             //@ begin
  for (let i = n - 1; i >= 0; i--) {
    let after = i + 1;                               //@ look
    while (after < n && sorted[after][0] < sorted[i][1]) after++;   //@ look
    best[i] = Math.max(best[i + 1], sorted[i][2] + best[after]);    //@ write
  }
  return best[0];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bestPay(int[][] jobs) {
    int[][] sorted = jobs.clone();                   //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);      //@ sort
    int n = sorted.length;
    int[] best = new int[n + 1];                     //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int after = i + 1;                             //@ look
      while (after < n && sorted[after][0] < sorted[i][1]) after++;   //@ look
      best[i] = Math.max(best[i + 1], sorted[i][2] + best[after]);    //@ write
    }
    return best[0];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestPay(vector<vector<int>> jobs) {
  sort(jobs.begin(), jobs.end());                    //@ sort
  int n = jobs.size();
  vector<int> best(n + 1, 0);                        //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int after = i + 1;                               //@ look
    while (after < n && jobs[after][0] < jobs[i][1]) after++;   //@ look
    best[i] = max(best[i + 1], jobs[i][2] + best[after]);       //@ write
  }
  return best[0];                                    //@ end
}
`,
      },
    },
    {
      id: 'find-the-next-job-by-halving',
      name: 'Find the next job by halving',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting, and one binary search for each job. For 5,000 jobs a search takes at most 13 looks.',
      idea: [
        'The only slow part of the table is the search for the next job that fits. But the jobs are sorted by start, so the starts rise from left to right. In such a list the first start that is not before a given hour can be found by halving.',
        'Look at the middle of the open part, from `low` to `high`. If this job begins too early, all before it do too. If it begins late enough, it may be the one, or one before it is. The rest is as before.',
      ],
      right: 'The binary search finds the same job as looking through one by one: the starts never fall, so on the left are only those that are too early and on the right only those that fit. All entries of the table are therefore the same, only found faster.',
      use: 'The usual answer. It stays quick for hundreds of thousands of jobs.',
      views: { starts: { type: 'row', label: 'starts, in order' }, best: { type: 'row', label: 'best: most money from job i on' } },
      *steps({ jobs }) {
        const sorted = byStart(jobs), n = sorted.length, starts = sorted.map((j) => j[0]), best = range(0, n + 1).map(() => '')
        best[n] = 0
        const draw = (at, say, vars, tone = {}, open = [1, 0], look = {}) => ({ at, say, vars, starts: { cells: starts, tone, span: { open } }, best: { cells: best, tone: look } })
        yield draw(['sort', 'begin'], 'The same table from the back. But the first job that begins late enough is found by halving, because the starts are in order.', {}, {}, [1, 0], { good: [n] })
        for (let i = n - 1; i >= 0; i--) {
          const [, end, pay] = sorted[i]
          let low = i + 1, high = n
          while (low < high) {
            const mid = (low + high) >> 1, early = starts[mid] < end, was = [low, high - 1]
            if (early) low = mid + 1
            else high = mid
            yield draw('look', `Job ${i} ends at ${end}. Job ${mid} in the middle begins at ${starts[mid]}: ${early ? `too early, and so are all open ones before it` : `late enough${low === high ? '' : '. Perhaps an earlier one is too'}`}. ${low === high ? (low < n ? `So job ${low} is the next one.` : 'So none is left that fits.') : ''}`.trim(), { i, low, high }, { now: [i], [early ? 'bad' : 'pair']: [mid], gone: range(0, i) }, was, {})
          }
          const leave = best[i + 1], take = pay + best[low]
          best[i] = Math.max(leave, take)
          yield draw('write', `Taking job ${i} brings ${pay} + ${best[low]} = ${take}, turning it down ${leave}. So best[${i}] is ${best[i]}.`, { i, after: low, 'best[i]': best[i] }, { now: [i], ...(low < n && { pair: [low] }), gone: range(0, i) }, [1, 0], { pair: [i + 1, low].filter((k, x, all) => all.indexOf(k) === x), good: [i] })
        }
        yield draw('end', `Job 0 and all that follow bring ${best[0]} at most. That is the answer.`, { answer: best[0] }, {}, [1, 0], { good: [0] })
        return best[0]
      },
      code: {
        python: `
from bisect import bisect_left

def best_pay(jobs):
    jobs = sorted(jobs, key=lambda job: job[0])      #@ sort
    starts = [job[0] for job in jobs]                #@ sort
    n = len(jobs)
    best = [0] * (n + 1)                             #@ begin
    for i in range(n - 1, -1, -1):
        after = bisect_left(starts, jobs[i][1], i + 1)   #@ look
        best[i] = max(best[i + 1], jobs[i][2] + best[after])   #@ write
    return best[0]                                   #@ end
`,
        js: `
function bestPay(jobs) {
  const sorted = [...jobs].sort((a, b) => a[0] - b[0]);   //@ sort
  const n = sorted.length;
  const best = new Array(n + 1).fill(0);             //@ begin
  for (let i = n - 1; i >= 0; i--) {
    let low = i + 1, high = n;                       //@ look
    while (low < high) {                             //@ look
      const mid = (low + high) >> 1;                 //@ look
      if (sorted[mid][0] < sorted[i][1]) low = mid + 1;   //@ look
      else high = mid;                               //@ look
    }
    best[i] = Math.max(best[i + 1], sorted[i][2] + best[low]);   //@ write
  }
  return best[0];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bestPay(int[][] jobs) {
    int[][] sorted = jobs.clone();                   //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);      //@ sort
    int n = sorted.length;
    int[] best = new int[n + 1];                     //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int low = i + 1, high = n;                     //@ look
      while (low < high) {                           //@ look
        int mid = (low + high) / 2;                  //@ look
        if (sorted[mid][0] < sorted[i][1]) low = mid + 1;   //@ look
        else high = mid;                             //@ look
      }
      best[i] = Math.max(best[i + 1], sorted[i][2] + best[low]);   //@ write
    }
    return best[0];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestPay(vector<vector<int>> jobs) {
  sort(jobs.begin(), jobs.end());                    //@ sort
  int n = jobs.size();
  vector<int> best(n + 1, 0);                        //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int low = i + 1, high = n;                       //@ look
    while (low < high) {                             //@ look
      int mid = (low + high) / 2;                    //@ look
      if (jobs[mid][0] < jobs[i][1]) low = mid + 1;  //@ look
      else high = mid;                               //@ look
    }
    best[i] = max(best[i + 1], jobs[i][2] + best[low]);   //@ write
  }
  return best[0];                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the best-paid job that still fits',
      js: `
function bestPay(jobs) {
  const taken = [];
  for (const j of [...jobs].sort((a, b) => b[2] - a[2])) {
    if (taken.every((t) => t[1] <= j[0] || j[1] <= t[0])) taken.push(j);
  }
  return taken.reduce((s, j) => s + j[2], 0);
}
`,
    },
    {
      name: 'Takes as many jobs as possible, always the first to end',
      js: `
function bestPay(jobs) {
  let free = 0, pay = 0;
  for (const [a, b, p] of [...jobs].sort((x, y) => x[1] - y[1])) if (a >= free) { free = b; pay += p; }
  return pay;
}
`,
    },
    {
      name: 'Counts jobs that only touch as overlapping',
      js: `
function bestPay(jobs) {
  const sorted = [...jobs].sort((a, b) => a[0] - b[0]), n = sorted.length, best = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let after = i + 1;
    while (after < n && sorted[after][0] <= sorted[i][1]) after++;
    best[i] = Math.max(best[i + 1], sorted[i][2] + best[after]);
  }
  return best[0];
}
`,
    },
    {
      name: 'Goes by the pay for each hour',
      js: `
function bestPay(jobs) {
  const taken = [], rate = (j) => j[2] / (j[1] - j[0]);
  for (const j of [...jobs].sort((a, b) => rate(b) - rate(a))) {
    if (taken.every((t) => t[1] <= j[0] || j[1] <= t[0])) taken.push(j);
  }
  return taken.reduce((s, j) => s + j[2], 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the best-paid job first', text: 'One well-paid job can block two that bring more together. Whether it is worth it can only be said when the best without it is known as well.', wrong: 'Always takes the best-paid job that still fits', shows: { jobs: [[0, 4, 5], [3, 6, 6], [5, 9, 5]] } },
    { title: 'Using the rule for equal pay', text: 'Taking the job that ends first gives the largest number of jobs, not the most money. As soon as the pay differs, a long job can be worth more than two short ones.', wrong: 'Takes as many jobs as possible, always the first to end', shows: { jobs: [[1, 9, 10], [1, 3, 4], [4, 6, 4]] } },
    { title: 'Leaving no room for touching jobs', text: 'If one job ends at 2 and the next begins at 2, both are possible. So search for the first start that is not smaller than the end, and not for one that is larger.', wrong: 'Counts jobs that only touch as overlapping', shows: { jobs: [[0, 2, 3], [2, 4, 5]] } },
    { title: 'Comparing the pay for each hour', text: 'A short job with a high pay for each hour can leave the crane idle before and after it. The idle hours do not show in this number.', wrong: 'Goes by the pay for each hour', shows: { jobs: [[0, 9, 9], [3, 4, 5]] } },
  ],
  questions: [
    { q: 'Can the jobs be sorted by their end instead?', a: 'Yes, then everything runs the other way round. An entry says what can be earned with the first k jobs, and for each job you look for the last one that ends when it begins or earlier. The result is the same.' },
    { q: 'How do I find out which jobs to accept?', a: 'Walk through the finished table from the front. If an entry is the same as the next one, the job is not needed. If it is larger, accept the job and jump to the first one that begins at its end or later.' },
    { q: 'What if I have two cranes?', a: 'Then one number for each job is not enough, because the times at which both cranes get free count. For a few cranes a flow in a network with costs solves it, and that is a much larger tool.' },
    { q: 'Does this also solve the question with equal pay?', a: 'Yes, give every job the pay 1. But then the rule that takes the first one to end is shorter and needs no table. It pays to notice when a question is the easier one.' },
  ],
  related: ['most-ranges-without-overlap', 'how-many-rooms-are-needed'],
}
