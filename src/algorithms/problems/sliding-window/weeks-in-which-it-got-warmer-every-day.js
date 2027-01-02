const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const weeksOf = (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`
const daysOf = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

export default {
  rank: 4014,
  title: 'Weeks in which it got warmer every day',
  also: ['count increasing subarrays of size k', 'windows of length k that are strictly increasing', 'streak counter'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'count-subarrays', arrays: 'all-stretches' },
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'Count the stretches of k days in which each day was warmer than the day before, in one walk over the list.',

  task: [
    'Stars are born in cold clouds of gas. Before that happens, the cloud slowly gets warmer. A radio telescope watches such a cloud, and `temps` holds its temperature for each day, in kelvin.',
    'A week of the telescope has `k` days in a row, and it can begin on any day. It is a warm week when every day in it was warmer than the day before, as far as that day belongs to the week too. A week of one single day is always a warm one.',
    'Return the number of warm weeks. If the list is shorter than `k`, there are none.',
  ],
  call: {
    name: 'warmWeeks',
    takes: {
      temps: { type: 'int[]', label: 'Temperature of each day', min: 1, max: 1000000, least: 1, upTo: 300000, most: 10 },
      k: { type: 'int', label: 'Days in a week k', min: 1, max: 300000, most: 12 },
    },
    gives: 'int',
  },
  examples: [
    { in: { temps: [14, 11, 12, 13, 15, 17, 12, 13, 13], k: 3 }, out: 3, why: 'From 11 to 17 it gets warmer four times in a row. The weeks 11, 12, 13 and 12, 13, 15 and 13, 15, 17 lie in there. At the end 13 follows 13, which is not warmer.' },
    { in: { temps: [20, 18, 15], k: 1 }, out: 3, why: 'In a week of one day there is no day before. Each of the three days counts.' },
    { in: { temps: [10, 12, 19], k: 4 }, out: 0, why: 'There are only three days, so no week fits.' },
  ],
  limits: [
    { is: '1 to 300,000 days', so: 'If it gets warmer all the time and k is 150,000, checking each week by itself takes 22.5 billion comparisons.', met: ({ temps }) => temps.length === 300000 },
    { is: 'k from 1 to 300,000', so: 'k can be larger than the number of days. Then the answer is 0.' },
    { is: 'Each temperature from 1 to 1,000,000', so: 'Only the order counts. How much warmer it gets plays no part.' },
  ],
  hints: [
    'How many times must it get warmer within a week of k days? It is not k times.',
    'Suppose you know for today how many days in a row it has been getting warmer, today included. How do you see from this one number whether a warm week ends today?',
  ],
  asks: {
    views: { temps: { type: 'row', label: 'kelvin' } },
    *steps({ temps }) {
      const draw = (say, tone = {}, week) => ({ say, temps: { cells: temps, tone, span: week ? { week } : {} } })
      yield draw('Nine days and their temperatures. A week has three days here.')
      yield draw('14, 11, 12: on the second day it got colder. This week does not count.', { bad: [1], pair: [0, 2] }, [0, 2])
      yield draw('11, 12, 13: each day is warmer than the one before. That is a warm week.', { good: [1, 2, 3] }, [1, 3])
      yield draw('The next week begins one day later. 12, 13, 15 is warm as well, and so is 13, 15, 17.', { good: [3, 4, 5] }, [3, 5])
      yield draw('12, 13, 13: the last day is just as warm as the one before, and not warmer.', { bad: [8], pair: [6, 7] }, [6, 8])
      yield draw('Three weeks were warm. Return 3.', { good: range(1, 6) })
    },
  },
  hidden: [
    { name: 'One day', in: { temps: [17], k: 1 }, breaks: 'Beginning with the second day. The first one is a whole week here.', catches: ['Starts counting on the second day'] },
    { name: 'Two days, one week', in: { temps: [11, 16], k: 2 }, breaks: 'Waiting until it got warmer k times. Two days have only one step between them.', catches: ['Waits for k rises'] },
    { name: 'The same every day', in: { temps: [15, 15, 15, 15], k: 2 }, breaks: 'Asking whether it was at least as warm. Not colder is not the same as warmer.', catches: ['Lets equal days pass'] },
    { name: 'Up and down', in: { temps: [10, 13, 11, 14, 12, 16], k: 3 }, breaks: 'Comparing only the first and the last day of a week. It got warmer in the end, but not every day.', catches: ['Compares only the two ends', 'Never starts again'] },
    { name: 'Colder in between', in: { temps: [11, 12, 10, 13, 14], k: 3 }, breaks: 'Going on with the old count after a colder day. It has to begin again with that day.', catches: ['Never starts again'] },
    { name: 'Warmer all the time', in: { temps: [11, 13, 14, 18, 20, 21, 25], k: 4 }, breaks: 'Starting at 0 again after each warm week. The weeks overlap, and there are four of them.', catches: ['Counts each run once', 'Moves on by a whole week'] },
    { name: 'The week at the end', in: { temps: [19, 12, 14, 15], k: 3 }, breaks: 'Ending the loop one day too early. The only warm week ends on the last day.', catches: ['Leaves out the last day'] },
    { name: 'A week longer than the list', in: { temps: [12, 13, 14, 15], k: 9 }, breaks: 'Reading beyond the end of the list, or counting a week that is not complete.' },
    { name: 'Colder every day', in: { temps: [1000000, 500, 20, 3, 1], k: 2 }, breaks: 'Counting falls as well as rises. Nothing gets warmer here.' },
    { name: 'Largest size, warmer all the time', size: 300000, make: 'worst', want: ({ temps, k }) => temps.length - k + 1, breaks: 'Checking each week from its first day. All 150,001 weeks are warm, so no check ends early.', catches: ['each-week-anew', 'Waits for k rises', 'Counts each run once'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Small slips at the edge of a week, in 300,000 days with warm runs of every length.', catches: ['Lets equal days pass', 'Never starts again', 'Counts each run once'] },
    { name: 'Largest size, one week', size: 300000, make: (r, n) => ({ temps: range(0, n).map((i) => 3 * i + 1), k: 300000 }), want: ({ temps, k }) => (temps.length === k ? 1 : 0), breaks: 'Missing the only week there is. It takes up all 300,000 days.', catches: ['Waits for k rises', 'Leaves out the last day'] },
  ],
  random: (r, n = r.int(1, 10)) => (n > 10 ? { temps: range(0, n).map((i) => (i % 40) * 5 + r.int(1, 12)), k: 3 } : { temps: r.ints(n, 10, r.pick([13, 19])), k: r.int(1, 4) }),
  worst: (n) => ({ temps: range(0, n).map((i) => i + 1), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'each-week-anew',
      name: 'Check every week by itself',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'There are n − k + 1 weeks with k − 1 comparisons each. A week can be given up at the first day that is not warmer, but if it gets warmer all the time, that never happens: 150,001 times 149,999 comparisons.',
      idea: [
        'Let a week begin on each day from which `k` days are left. Then compare each day in it with the one before, beginning with the second day of the week.',
        'If one of them is not warmer, the week is out. If all are, it counts.',
      ],
      right: 'Every possible first day has its turn, and for each one exactly the `k − 1` steps inside the week are checked. The step from the day before the week does not matter, and it is not looked at.',
      use: 'For short weeks. With k = 7 it makes six comparisons per day at most.',
      views: { temps: { type: 'row', label: 'kelvin' } },
      *steps({ temps, k }) {
        const n = temps.length
        let weeks = 0
        yield { at: 'begin', say: n < k ? `The list has ${daysOf(n)}, and a week needs ${k}. No week fits.` : `${daysOf(n)} have room for ${weeksOf(n - k + 1)}.`, vars: { k, weeks }, temps: { cells: temps } }
        for (let first = 0; first + k <= n; first++) {
          let day = first + 1
          while (day < first + k && temps[day] > temps[day - 1]) day++
          const warm = day === first + k
          if (warm) weeks++
          yield { at: ['check', ...(warm ? ['count'] : [])], say: k === 1 ? `Day ${first} is a week of its own. It counts.` : warm ? `From day ${first}: ${k > 6 ? `${daysOf(k)}` : temps.slice(first, first + k).join(', ')}. Warmer every day.` : `From day ${first}: after ${temps[day - 1]} comes ${temps[day]}, which is ${temps[day] === temps[day - 1] ? 'the same' : 'colder'}. Out.`, vars: { k, weeks }, temps: { cells: temps, span: { week: [first, first + k - 1] }, tone: warm ? { good: range(first, first + k) } : { pair: range(first, day), bad: [day] } } }
        }
        yield { at: 'end', say: `${weeks || 'No'} warm ${weeks === 1 ? 'week' : 'weeks'} in all.`, vars: { k, weeks }, temps: { cells: temps } }
        return weeks
      },
      code: {
        python: `
def warm_weeks(temps, k):
    weeks = 0                                    #@ begin
    for first in range(len(temps) - k + 1):
        day = first + 1                          #@ check
        while day < first + k and temps[day] > temps[day - 1]:   #@ check
            day += 1                             #@ check
        if day == first + k:                     #@ check
            weeks += 1                           #@ count
    return weeks                                 #@ end
`,
        js: `
function warmWeeks(temps, k) {
  let weeks = 0;                                     //@ begin
  for (let first = 0; first + k <= temps.length; first++) {
    let day = first + 1;                             //@ check
    while (day < first + k && temps[day] > temps[day - 1]) day++;  //@ check
    if (day === first + k) {                         //@ check
      weeks++;                                       //@ count
    }
  }
  return weeks;                                      //@ end
}
`,
        java: `
class Solution {
  static int warmWeeks(int[] temps, int k) {
    int weeks = 0;                                   //@ begin
    for (int first = 0; first + k <= temps.length; first++) {
      int day = first + 1;                           //@ check
      while (day < first + k && temps[day] > temps[day - 1]) day++;  //@ check
      if (day == first + k) {                        //@ check
        weeks++;                                     //@ count
      }
    }
    return weeks;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int warmWeeks(const vector<int>& temps, int k) {
  int weeks = 0, n = temps.size();                   //@ begin
  for (int first = 0; first + k <= n; first++) {
    int day = first + 1;                             //@ check
    while (day < first + k && temps[day] > temps[day - 1]) day++;  //@ check
    if (day == first + k) {                          //@ check
      weeks++;                                       //@ count
    }
  }
  return weeks;                                      //@ end
}
`,
      },
    },
    {
      id: 'days-in-a-row',
      name: 'Carry one number along: warm days in a row',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison with yesterday and one with k for each day. That makes 600,000 comparisons for the longest list, whatever k is.',
      idea: [
        'For each day keep `run`, the number of days up to today in which it got warmer without a break. Today itself belongs to it, so it is never below 1.',
        'If today is warmer than yesterday, `run` grows by one. If not, a new run begins with today, and `run` is 1.',
        'A warm week ends today exactly when `run` is at least `k`. So count such days.',
      ],
      right: 'Every week is known by its last day, so each warm week is counted on one day only. The week that ends today lies wholly inside the run if the run has `k` days or more. If the run is shorter, the day on which it began lies inside the week, and this day was not warmer than the one before.',
      use: 'Whenever a stretch is good because every step in it is good. Then the length of the good run is all you need to know.',
      views: { temps: { type: 'row', label: 'kelvin' } },
      *steps({ temps, k }) {
        let run = 0, weeks = 0
        yield { at: 'begin', say: 'No day seen yet, so no run and no week.', vars: { k, run, weeks }, temps: { cells: temps } }
        for (let day = 0; day < temps.length; day++) {
          const up = day > 0 && temps[day] > temps[day - 1]
          run = up ? run + 1 : 1
          const warm = run >= k
          if (warm) weeks++
          const why = day === 0 ? `The first day begins a run: ${run}.` : up ? `${temps[day]} is warmer than ${temps[day - 1]}: ${daysOf(run)} in a row.` : `${temps[day]} is ${temps[day] === temps[day - 1] ? `just as warm as ${temps[day - 1]}` : `colder than ${temps[day - 1]}`}. A new run begins.`
          yield { at: [up ? 'longer' : 'again', ...(warm ? ['count'] : [])], say: `${why}${warm ? ` A warm week ends here, number ${weeks}.` : ''}`, vars: { k, run, weeks }, temps: { cells: temps, span: { run: [day - run + 1, day] }, tone: warm ? { good: range(day - k + 1, day + 1) } : up ? { now: [day], pair: range(day - run + 1, day) } : { now: [day] } } }
        }
        yield { at: 'end', say: `The last day is done: ${weeksOf(weeks)}.`, vars: { k, run, weeks }, temps: { cells: temps } }
        return weeks
      },
      code: {
        python: `
def warm_weeks(temps, k):
    run = weeks = 0                              #@ begin
    for day, temp in enumerate(temps):
        if day > 0 and temp > temps[day - 1]:
            run += 1                             #@ longer
        else:
            run = 1                              #@ again
        if run >= k:
            weeks += 1                           #@ count
    return weeks                                 #@ end
`,
        js: `
function warmWeeks(temps, k) {
  let run = 0, weeks = 0;                            //@ begin
  for (let day = 0; day < temps.length; day++) {
    if (day > 0 && temps[day] > temps[day - 1]) {
      run++;                                         //@ longer
    } else {
      run = 1;                                       //@ again
    }
    if (run >= k) weeks++;                           //@ count
  }
  return weeks;                                      //@ end
}
`,
        java: `
class Solution {
  static int warmWeeks(int[] temps, int k) {
    int run = 0, weeks = 0;                          //@ begin
    for (int day = 0; day < temps.length; day++) {
      if (day > 0 && temps[day] > temps[day - 1]) {
        run++;                                       //@ longer
      } else {
        run = 1;                                     //@ again
      }
      if (run >= k) weeks++;                         //@ count
    }
    return weeks;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int warmWeeks(const vector<int>& temps, int k) {
  int run = 0, weeks = 0, days = temps.size();       //@ begin
  for (int day = 0; day < days; day++) {
    if (day > 0 && temps[day] > temps[day - 1]) {
      run++;                                         //@ longer
    } else {
      run = 1;                                       //@ again
    }
    if (run >= k) weeks++;                           //@ count
  }
  return weeks;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Waits for k rises',
      js: `
function warmWeeks(temps, k) {
  let rises = 0, weeks = 0;
  for (let day = 1; day < temps.length; day++) {
    rises = temps[day] > temps[day - 1] ? rises + 1 : 0;
    if (rises >= k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Starts counting on the second day',
      js: `
function warmWeeks(temps, k) {
  let run = 1, weeks = 0;
  for (let day = 1; day < temps.length; day++) {
    run = temps[day] > temps[day - 1] ? run + 1 : 1;
    if (run >= k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Lets equal days pass',
      js: `
function warmWeeks(temps, k) {
  let run = 0, weeks = 0;
  for (let day = 0; day < temps.length; day++) {
    run = day > 0 && temps[day] >= temps[day - 1] ? run + 1 : 1;
    if (run >= k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Never starts again',
      js: `
function warmWeeks(temps, k) {
  let run = 1, weeks = k === 1 ? 1 : 0;
  for (let day = 1; day < temps.length; day++) {
    if (temps[day] > temps[day - 1]) run++;
    if (run >= k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Counts each run once',
      js: `
function warmWeeks(temps, k) {
  let run = 0, weeks = 0;
  for (let day = 0; day < temps.length; day++) {
    run = day > 0 && temps[day] > temps[day - 1] ? run + 1 : 1;
    if (run === k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Compares only the two ends',
      js: `
function warmWeeks(temps, k) {
  let weeks = 0;
  for (let first = 0; first + k <= temps.length; first++) {
    if (k === 1 || temps[first + k - 1] > temps[first]) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Moves on by a whole week',
      js: `
function warmWeeks(temps, k) {
  let weeks = 0;
  for (let first = 0; first + k <= temps.length; first += k) {
    let day = first + 1;
    while (day < first + k && temps[day] > temps[day - 1]) day++;
    if (day === first + k) weeks++;
  }
  return weeks;
}
`,
    },
    {
      name: 'Leaves out the last day',
      js: `
function warmWeeks(temps, k) {
  let run = 0, weeks = 0;
  for (let day = 0; day < temps.length - 1; day++) {
    run = day > 0 && temps[day] > temps[day - 1] ? run + 1 : 1;
    if (run >= k) weeks++;
  }
  return weeks;
}
`,
    },
  ],
  mistakes: [
    { title: 'One rise too many', text: 'Between k days there are only k − 1 steps. Whoever counts rises has to wait for k − 1 of them, whoever counts days waits for k. Mixing the two misses the first week of every run.', wrong: 'Waits for k rises', shows: { temps: [11, 16], k: 2 } },
    { title: 'Counting a long run only once', text: 'If the count is compared with “equal to k”, the day on which the run reaches k is found, but not the days after it. Each of them ends a week of its own.', wrong: 'Counts each run once', shows: { temps: [11, 13, 14, 18, 20, 21, 25], k: 4 } },
    { title: 'Not starting again', text: 'After a colder day, or one that is just as warm, all weeks that contain this step are spoiled. The run has to begin with today, at 1.', wrong: 'Never starts again', shows: { temps: [11, 12, 10, 13, 14], k: 3 } },
  ],
  questions: [
    { q: 'Can the answer be worked out from the lengths of the runs alone?', a: 'Yes. A run of L days holds L − k + 1 warm weeks if L is at least k, and none otherwise. Add that up over all runs. It is the same count, only collected at the end of each run.' },
    { q: 'What if one day per week may be an exception?', a: 'Then a run alone is not enough. Keep a window of k days and the number of bad steps inside it. A step comes in on the right and goes out on the left, and the week counts while there is at most one.' },
    { q: 'Why does `run` begin with 1 and not with 0 after a colder day?', a: 'Because this day can be the first day of a new week. It only spoils the weeks in which it stands behind the warmer day before it.' },
  ],
  related: ['longest-rising-stretch', 'count-stretches-of-ones-only', 'how-many-windows-reach-the-average', 'largest-sum-of-k-neighbours'],
}
