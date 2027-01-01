const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const daysOf = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
const bookingsOf = (n) => `${n} ${n === 1 ? 'booking' : 'bookings'}`
// Runs of free days as [first, last]
function runsOf(days) {
  const runs = []
  days.forEach((free, i) => { if (!free) return; if (i && days[i - 1]) runs.at(-1)[1] = i; else runs.push([i, i]) })
  return runs
}
// A bar for each booking that ends on day `last`, the longest on top, with its number of days. Day i lies between i and i + 1.
const endingOn = (first, last) => ({ bars: range(first, last + 1).map((i) => [i, last + 1, `${last + 1 - i}`]), row: range(0, last - first + 1) })

export default {
  rank: 4010,
  title: 'Count stretches of ones only',
  also: ['number of substrings with only 1s', 'number of zero-filled subarrays', 'count subarrays of equal ones'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'count-subarrays', arrays: 'all-stretches' },
  tags: ['sliding window', 'counting'],
  topics: ['arrays'],
  about: 'In a row of zeros and ones, count all runs of neighbours that hold nothing but ones, each by its two ends.',

  task: [
    'A hut by a lake is let for whole days. The list `days` has a 1 for each day on which the hut is free and a 0 for each day on which it is taken.',
    'A booking has a first and a last day, and the hut has to be free on both and on every day between them. One single day is a booking as well. Return how many different bookings are possible. Two bookings are different if their first or their last day is different.',
  ],
  call: {
    name: 'possibleBookings',
    takes: { days: { type: 'int[]', label: 'Days, 1 free, 0 taken', min: 0, max: 1, least: 1, upTo: 200000, most: 10 } },
    gives: 'long',
  },
  examples: [
    { in: { days: [1, 0, 1, 1, 1, 1, 0, 1, 1] }, out: 14, why: 'The single free day allows 1 booking. The four free days allow 4 of one day, 3 of two, 2 of three and 1 of four days, that is 10. The two at the end allow 3.' },
    { in: { days: [0, 0] }, out: 0, why: 'The hut is never free.' },
    { in: { days: [1, 1, 1] }, out: 6, why: 'Three single days, two pairs of days and all three.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'If all of them are free, there are 20,000,100,000 bookings. Counting one by one takes too long, and the number does not fit into 32 bits.' },
  ],
  hints: [
    'Say that a booking ends today. On which days can it have begun?',
    'If the hut has been free for three days in a row, today included, exactly three bookings end today.',
    'So carry one number along: how many days the hut has been free without a break. What happens to it on a taken day?',
  ],
  asks: {
    views: { days: { type: 'row', label: 'days, 1 is free' }, bookings: { type: 'intervals', label: 'bookings' } },
    *steps({ days }) {
      const draw = (say, tone = {}, bars = [], row = bars.map((_, i) => i), tones = {}) => ({ say, days: { cells: days, tone }, bookings: { bars: bars.map(([a, b, name = '']) => [a, b, name]), row, tone: tones } })
      yield draw('Nine days. On two of them the hut is taken.', { bad: [1, 6] })
      yield draw('The first day is free on its own. That allows one booking.', { good: [0] }, [[0, 1]], [0], { good: [0] })
      yield draw('A booking over a taken day is not possible.', { bad: [1], now: [0, 2] }, [[0, 3]], [0], { bad: [0] })
      yield draw('These days allow bookings of every length from one day to four.', { good: [2, 3, 4, 5] }, [[2, 3], [2, 4], [2, 5], [2, 6]], [0, 1, 2, 3], { good: [0, 1, 2, 3] })
      yield draw('They may also begin later, such as these three, which all end on the same day.', { good: [3, 4, 5] }, [[3, 6], [4, 6], [5, 6]], [0, 1, 2], { good: [0, 1, 2] })
      yield draw('In all there are 14 bookings: 1 + 10 + 3.', { good: [0, 2, 3, 4, 5, 7, 8] }, [[0, 1, '1'], [2, 6, '10'], [7, 9, '3']], [0, 0, 0], { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'One free day', in: { days: [1] }, breaks: 'Waiting for a taken day before anything is counted. The row ends with a free day.', catches: ['Loses the free days at the end'] },
    { name: 'One taken day', in: { days: [0] }, breaks: 'Beginning to count with 1. No booking is possible here.' },
    { name: 'A taken day between', in: { days: [1, 1, 0, 1] }, breaks: 'Going on with the old count behind a taken day. The third free day does not touch the other two.', catches: ['Does not begin again after a taken day'] },
    { name: 'Free at the end', in: { days: [0, 1, 1] }, breaks: 'Adding a run of free days only when a taken day ends it. The last run is ended by nothing.', catches: ['Loses the free days at the end', 'Counts the free days', 'Counts the runs'] },
    { name: 'Only single days', in: { days: [1, 0, 1, 0, 1, 0] }, breaks: 'Asking for two different days. A booking may begin and end on the same day, and here all three do.', catches: ['Wants two different days', 'Does not begin again after a taken day'] },
    { name: 'Five in a row', in: { days: [0, 1, 1, 1, 1, 1, 0] }, breaks: 'Counting only what begins on the first free day. Besides those five there are ten more.', catches: ['Counts the free days', 'Counts the runs'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Small slips that add up: there are thousands of short runs of free days.', catches: ['Counts the free days', 'Wants two different days'] },
    { name: 'Largest size, all free', size: 200000, make: 'worst', want: ({ days: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Walking on from every day, and a count in 32 bits: 20,000,100,000 bookings are possible.', catches: ['from-every-day', 'Counts in 32 bits', 'Loses the free days at the end'] },
    { name: 'Largest size, one day taken', size: 200000, make: (r, n) => ({ days: range(0, n).map((i) => (i === n >> 1 ? 0 : 1)) }), want: ({ days: { length: n } }, a = n >> 1, b = n - a - 1) => (a * (a + 1)) / 2 + (b * (b + 1)) / 2, breaks: 'Carrying the count over the one taken day in the middle, and a total in 32 bits.', catches: ['from-every-day', 'Does not begin again after a taken day', 'Counts in 32 bits'] },
    { name: 'Largest size, three long runs', size: 200000, make: (r, n, gap = Math.max(2, Math.ceil(n / 3))) => ({ days: range(0, n).map((i) => (i % gap === gap - 1 ? 0 : 1)) }), breaks: 'Multiplying the length of a run with the next number in 32 bits. Each run has more than 60,000 days.', catches: ['from-every-day', 'Counts in 32 bits'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ days: r.list(n, () => (r.chance(n > 10 ? 0.9 : 0.65) ? 1 : 0)) }),
  worst: (n) => ({ days: Array(n).fill(1) }),

  approaches: [
    {
      id: 'from-every-day',
      name: 'Walk on from every first day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each step of the walk is one booking. So the time grows with the answer itself, and that can be 20 billion.',
      idea: 'Take each free day as the first day of a booking. Walk on as long as the hut is free: every day you reach can be the last one and counts as one booking.',
      right: 'A booking is fixed by its first and its last day. For a given first day, the last days that work are exactly those up to the next taken day, and the walk meets each of them once.',
      use: 'To check a quick way, or when you need the bookings themselves and not only their number.',
      views: { days: { type: 'row', label: 'days' }, bookings: { type: 'intervals', label: 'bookings that begin here, with their days' } },
      *steps({ days }) {
        const n = days.length
        let count = 0
        yield { at: 'begin', say: `Each of the ${daysOf(n)} is the first day once.`, vars: { count }, days: { cells: days }, bookings: { bars: [], row: [] } }
        for (let first = 0; first < n; first++) {
          if (!days[first]) continue
          let end = first
          while (end < n && days[end]) end++
          const size = end - first
          count += size
          yield { at: 'walk', say: `Day ${first + 1} is free, ${size === 1 ? (end < n ? 'but the next one is taken' : 'and it is the last one') : size === 2 ? 'and so is the next' : `and so are the next ${size - 1}`}. ${bookingsOf(size)} ${size === 1 ? 'begins' : 'begin'} here.`, vars: { count }, days: { cells: days, tone: { now: [first], good: range(first + 1, end), bad: end < n ? [end] : [] } }, bookings: { bars: range(first, end).map((i) => [first, i + 1, `${i + 1 - first}`]), row: range(0, size), tone: { good: range(0, size) } } }
        }
        yield { at: 'end', say: `All first days are done: ${bookingsOf(count)}.`, vars: { count }, days: { cells: days }, bookings: { bars: [], row: [] } }
        return count
      },
      code: {
        python: `
def possible_bookings(days):
    n, count = len(days), 0                          #@ begin
    for first in range(n):
        end = first
        while end < n and days[end] == 1:
            count += 1                               #@ walk
            end += 1                                 #@ walk
    return count                                     #@ end
`,
        js: `
function possibleBookings(days) {
  const n = days.length;                             //@ begin
  let count = 0;                                     //@ begin
  for (let first = 0; first < n; first++) {
    for (let end = first; end < n && days[end] === 1; end++) {
      count++;                                       //@ walk
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static long possibleBookings(int[] days) {
    int n = days.length;                             //@ begin
    long count = 0;                                  //@ begin
    for (int first = 0; first < n; first++) {
      for (int end = first; end < n && days[end] == 1; end++) {
        count++;                                     //@ walk
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long possibleBookings(const vector<int>& days) {
  int n = days.size();                               //@ begin
  long long count = 0;                               //@ begin
  for (int first = 0; first < n; first++) {
    for (int end = first; end < n && days[end] == 1; end++) {
      count++;                                       //@ walk
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'whole-runs',
      name: 'Measure each run of free days',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each day is looked at once, and each run needs one multiplication.',
      idea: [
        'Cut the row at the taken days. What is left are runs of free days, and no booking can reach from one into another. So count each run by itself and add up.',
        'In a run of `m` days there are `m` bookings of one day, `m − 1` of two days, and so on down to 1 of all days. Together that is `m · (m + 1) / 2`.',
      ],
      right: 'A booking of d days fits into a run of m days at m − d + 1 places. Added up for all lengths this is m + … + 2 + 1. Write the same sum backwards below it: each column makes m + 1, there are m columns, and everything is there twice. Hence the half.',
      use: 'When the runs are known already, for example as their lengths. Then the days are not needed at all.',
      views: { days: { type: 'row', label: 'days' }, bookings: { type: 'intervals', label: 'runs, with the number of bookings in them' } },
      *steps({ days }) {
        const runs = runsOf(days), n = days.length, done = []
        let count = 0
        yield { at: 'begin', say: runs.length ? `The taken days cut the row into ${runs.length} ${runs.length === 1 ? 'run' : 'runs'}.` : 'No day is free, so there is no run.', vars: { count }, days: { cells: days, tone: { bad: range(0, n).filter((i) => !days[i]) } }, bookings: { bars: [], row: [] } }
        for (const [a, b] of runs) {
          const m = b - a + 1, more = (m * (m + 1)) / 2
          count += more
          done.push([a, b + 1, `${more}`])
          yield { at: ['run', 'add'], say: `A run of ${daysOf(m)}: ${m} · ${m + 1} / 2 = ${bookingsOf(more)}.`, vars: { run: m, count }, days: { cells: days, span: { run: [a, b] }, tone: { good: range(a, b + 1) } }, bookings: { bars: [...done], row: done.map(() => 0), tone: { good: [done.length - 1], kept: range(0, done.length - 1) } } }
        }
        yield { at: 'end', say: `All runs together: ${bookingsOf(count)}.`, vars: { count }, days: { cells: days }, bookings: { bars: [...done], row: done.map(() => 0) } }
        return count
      },
      code: {
        python: `
def possible_bookings(days):
    n, count, i = len(days), 0, 0                    #@ begin
    while i < n:
        run = 0
        while i + run < n and days[i + run] == 1:
            run += 1                                 #@ run
        count += run * (run + 1) // 2                #@ add
        i += run + 1                                 #@ add
    return count                                     #@ end
`,
        js: `
function possibleBookings(days) {
  const n = days.length;                             //@ begin
  let count = 0, i = 0;                              //@ begin
  while (i < n) {
    let run = 0;
    while (i + run < n && days[i + run] === 1) run++;  //@ run
    count += run * (run + 1) / 2;                    //@ add
    i += run + 1;                                    //@ add
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static long possibleBookings(int[] days) {
    int n = days.length, i = 0;                      //@ begin
    long count = 0;                                  //@ begin
    while (i < n) {
      int run = 0;
      while (i + run < n && days[i + run] == 1) run++;  //@ run
      count += (long) run * (run + 1) / 2;           //@ add
      i += run + 1;                                  //@ add
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long possibleBookings(const vector<int>& days) {
  int n = days.size(), i = 0;                        //@ begin
  long long count = 0;                               //@ begin
  while (i < n) {
    int run = 0;
    while (i + run < n && days[i + run] == 1) run++; //@ run
    count += (long long)run * (run + 1) / 2;         //@ add
    i += run + 1;                                    //@ add
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'ending-today',
      name: 'Count the bookings that end today',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each day one comparison and two additions, and only two numbers have to be kept.',
      idea: [
        'Go through the days and ask on each: how many bookings end today? They can begin today, yesterday, the day before, as far back as the hut has been free without a break.',
        'So this is the number of free days in a row up to today. It grows by 1 on a free day and falls to 0 on a taken one. Add it to the total every day.',
      ],
      right: 'Every booking has exactly one last day, so it is counted on that day and on no other. On this day all first days within the unbroken run work, and none before it, because a taken day would lie between. So the length of the run is exactly the number that has to be added.',
      use: 'The way to remember: nearly every question that counts stretches is solved by asking how many end **here**. A window then says how far back the beginning may lie.',
      views: { days: { type: 'row', label: 'days' }, bookings: { type: 'intervals', label: 'bookings that end today, with their days' } },
      *steps({ days }) {
        let run = 0, count = 0
        yield { at: 'begin', say: 'On each day, ask how many bookings end there.', vars: { run, count }, days: { cells: days }, bookings: { bars: [], row: [] } }
        for (let i = 0; i < days.length; i++) {
          run = days[i] ? run + 1 : 0
          count += run
          const ends = endingOn(i - run + 1, i)
          yield { at: [days[i] ? 'free' : 'taken', 'add'], say: days[i] ? `Free, the ${run === 1 ? 'first day' : `${['', '', 'second', 'third', 'fourth', 'fifth'][run] ?? `${run}th`} day`} in a row. ${bookingsOf(run)} ${run === 1 ? 'ends' : 'end'} today, ${count} in all.` : 'Taken. No booking ends today, and the count of free days begins again.', vars: { run, count }, days: { cells: days, span: run ? { run: [i - run + 1, i] } : {}, tone: days[i] ? { now: [i], good: range(i - run + 1, i) } : { bad: [i] } }, bookings: { ...ends, tone: { good: range(0, run) } } }
        }
        yield { at: 'end', say: `Every booking was counted on its last day: ${bookingsOf(count)}.`, vars: { count }, days: { cells: days }, bookings: { bars: [], row: [] } }
        return count
      },
      code: {
        python: `
def possible_bookings(days):
    run = count = 0                                  #@ begin
    for free in days:
        if free == 1:
            run += 1                                 #@ free
        else:
            run = 0                                  #@ taken
        count += run                                 #@ add
    return count                                     #@ end
`,
        js: `
function possibleBookings(days) {
  let run = 0, count = 0;                            //@ begin
  for (const free of days) {
    if (free === 1) run++;                           //@ free
    else run = 0;                                    //@ taken
    count += run;                                    //@ add
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static long possibleBookings(int[] days) {
    long run = 0, count = 0;                         //@ begin
    for (int free : days) {
      if (free == 1) run++;                          //@ free
      else run = 0;                                  //@ taken
      count += run;                                  //@ add
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long possibleBookings(const vector<int>& days) {
  long long run = 0, count = 0;                      //@ begin
  for (int free : days) {
    if (free == 1) run++;                            //@ free
    else run = 0;                                    //@ taken
    count += run;                                    //@ add
  }
  return count;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the free days',
      js: `
function possibleBookings(days) {
  let count = 0;
  for (const free of days) if (free === 1) count++;
  return count;
}
`,
    },
    {
      name: 'Counts the runs',
      js: `
function possibleBookings(days) {
  let count = 0;
  for (let i = 0; i < days.length; i++) {
    if (days[i] === 1 && (i === 0 || days[i - 1] === 0)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Does not begin again after a taken day',
      js: `
function possibleBookings(days) {
  let run = 0, count = 0;
  for (const free of days) {
    if (free === 1) {
      run++;
      count += run;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Loses the free days at the end',
      js: `
function possibleBookings(days) {
  let run = 0, count = 0;
  for (const free of days) {
    if (free === 1) {
      run++;
    } else {
      count += run * (run + 1) / 2;
      run = 0;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Wants two different days',
      js: `
function possibleBookings(days) {
  let run = 0, count = 0;
  for (const free of days) {
    if (free === 1) {
      count += run;
      run++;
    } else {
      run = 0;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function possibleBookings(days) {
  let run = 0, count = 0;
  for (const free of days) {
    run = free === 1 ? run + 1 : 0;
    count = (count + run) | 0;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting runs or days', text: 'Four free days in a row are one run and four days, but ten bookings. Each pair of a first and a last day counts for itself.', wrong: 'Counts the free days', shows: { days: [0, 1, 1, 1, 1, 1, 0] } },
    { title: 'Losing the last run', text: 'If a run is added only when a taken day comes, the free days at the end of the row are never added. Add the last run behind the loop, or add on every day.', wrong: 'Loses the free days at the end', shows: { days: [0, 1, 1] } },
    { title: 'Going on over a gap', text: 'On a taken day the count has to fall to 0. Just skipping the day joins two runs that do not touch.', wrong: 'Does not begin again after a taken day', shows: { days: [1, 1, 0, 1] } },
    { title: 'Forgetting bookings of one day', text: 'Add the run **after** it has grown, not before. The booking that begins and ends today belongs to it.', wrong: 'Wants two different days', shows: { days: [1, 0, 1, 0, 1, 0] } },
  ],
  questions: [
    { q: 'Why do both quick ways give the same number?', a: 'In a run of m days the numbers 1, 2, 3 up to m are added one after the other. Their sum is m · (m + 1) / 2, the formula for the whole run.' },
    { q: 'How do I count stretches of equal values, not only of ones?', a: 'Compare each value with the one before. If it is the same, the run grows, otherwise it begins again with 1, because the new value starts a run of its own.' },
    { q: 'How do I count the stretches with at least one zero?', a: 'Take all stretches, n · (n + 1) / 2, and subtract those that hold only ones. That is much easier than counting them directly.' },
    { q: 'What if a booking needs at least three days?', a: 'On each day add `run − 2` if the run is that long, otherwise nothing. The last two beginnings are too late for three days.' },
  ],
  related: ['count-stretches-with-small-product', 'longest-run-of-equal-values', 'sum-of-all-stretches', 'count-stretches-with-k-odd-numbers'],
}
