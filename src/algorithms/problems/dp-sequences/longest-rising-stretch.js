const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const days = (n) => (n === 1 ? '1 day' : `${n} days`)

export default {
  rank: 144,
  title: 'Longest rising stretch',
  also: ['longest continuous increasing subsequence', 'longest increasing subarray', 'longest increasing run'],
  level: 'easy',
  tags: ['dynamic programming'],
  topics: ['dp-lis', 'arrays'],
  about: 'Find the longest run of neighbours in a list in which each number is larger than the one before it.',

  task: [
    'The level of a river is read off every morning. `levels` holds the values in centimetres, one for each day. A stretch is a number of days in a row, and it rises when the level is higher on each day than on the day before.',
    'Return the number of days in the longest stretch that rises. A single day counts as a stretch of 1.',
  ],
  call: {
    name: 'longestRisingStretch',
    takes: { levels: { type: 'int[]', label: 'Level on each day', min: 0, max: 10000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { levels: [4, 6, 7, 3, 5, 8, 9, 9] }, out: 4, why: '3, 5, 8 and 9 rise. The second 9 is not higher than the first, so the stretch ends before it.' },
    { in: { levels: [6, 2, 3, 5] }, out: 3, why: '2, 3, 5 is the longest one, and it goes on up to the last day.' },
    { in: { levels: [8, 8, 7] }, out: 1, why: 'The level never rises, so no stretch has more than one day.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'If the level rises for 10,000 days on end, again and again, starting on every day takes 500 million steps. One walk takes 100,000.' },
    { is: 'Levels from 0 to 10,000 cm', so: 'Equal levels on neighbouring days happen, and they do not rise.' },
  ],
  hints: [
    'Begin on some day and count how long the level goes on rising. Which days are read a second time when you begin on the next day?',
    'Let each day have a number: how long is the rising stretch that ends exactly on this day? What do you need to know to find it?',
    'If the level is higher than on the day before, the number is one more than that of the day before. What is it otherwise?',
  ],
  asks: {
    views: { levels: { type: 'row', label: 'levels', bars: true } },
    *steps({ levels }) {
      const draw = (say, tone = {}, span) => ({ say, levels: { cells: levels, tone, span: span ? { stretch: span } : {} } })
      yield draw('The level of a river on eight days, in centimetres.')
      yield draw('4, 6, 7 rises. That is a stretch of 3 days.', { pair: [0, 1, 2] }, [0, 2])
      yield draw('4, 6, 7, 8, 9 rises too, but there are other days in between. A stretch has no gaps.', { bad: [0, 1, 2, 5, 6] })
      yield draw('3, 5, 8, 9 rises for 4 days in a row.', { good: [3, 4, 5, 6] }, [3, 6])
      yield draw('The next 9 is not higher than the one before, so it does not belong to it.', { good: [3, 4, 5, 6], bad: [7] }, [3, 6])
      yield draw('No stretch is longer. Return the number of days: 4.', { good: [3, 4, 5, 6] }, [3, 6])
    },
  },
  cases: [
    { name: 'One day', in: { levels: [7] } },
    { name: 'Rising every day', in: { levels: [1, 2, 4, 8, 16] } },
    { name: 'Falling every day', in: { levels: [9, 6, 4, 1] } },
    { name: 'The same level every day', in: { levels: [5, 5, 5, 5] } },
    { name: 'The longest one is at the front', in: { levels: [1, 2, 3, 4, 2, 3] } },
    { name: 'The longest one is at the end', in: { levels: [3, 4, 1, 2, 5, 6] } },
    { name: 'A pause in the middle', in: { levels: [1, 2, 3, 3, 4, 5] } },
    { name: 'Up and down in turn', in: { levels: [2, 6, 1, 7, 3, 8] } },
    { name: 'Lowest and highest level', in: { levels: [0, 10000, 0, 10000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ levels: r.ints(n, 0, n > 10 ? 10000 : r.pick([4, 9, 20])) }),
  // Rises for 10,000 days at a time
  worst: (n) => ({ levels: range(0, n).map((i) => i % 10001) }),

  approaches: [
    {
      id: 'start-on-every-day',
      name: 'Start on every day and count',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each day the count goes on as long as the level rises. If it rises all the time, that is n + (n − 1) + … + 1 steps, about n² / 2.',
      idea: [
        'A stretch has to begin somewhere. So begin on each day in turn, go to the right as long as the level is higher than the day before, and count the days.',
        'Keep the largest count.',
      ],
      right: 'The longest stretch begins on some day, and this day is tried like all others. From there the count does not stop before the stretch ends, and it does not go past its end. No other start gives a larger number, because every count belongs to a stretch that really rises.',
      use: 'For short lists, and to see what can be saved.',
      views: { levels: { type: 'row', label: 'levels' } },
      *steps({ levels }) {
        let best = 0
        for (let start = 0; start < levels.length; start++) {
          let end = start
          while (end + 1 < levels.length && levels[end + 1] > levels[end]) end++
          const count = end - start + 1, more = count > best
          best = Math.max(best, count)
          const stop = end + 1 === levels.length ? 'the list ends' : `${levels[end + 1]} is not higher than ${levels[end]}`
          yield { at: more ? ['start', 'count', 'best'] : ['start', 'count'], say: `From day ${start}: ${levels.slice(start, end + 1).join(', ')}, then ${stop}. ${days(count)}${more ? ', the most so far.' : `, not more than ${best}.`}`, vars: { start, count, best }, levels: { cells: levels, at: { start }, span: { stretch: [start, end] }, tone: { [more ? 'good' : 'pair']: range(start, end + 1), bad: end + 1 < levels.length ? [end + 1] : [] } } }
        }
        yield { at: 'end', say: `Every day was a start once. The longest stretch has ${days(best)}.`, vars: { best }, levels: { cells: levels, at: {}, tone: {}, span: {} } }
        return best
      },
      code: {
        python: `
def longest_rising_stretch(levels):
    best = 0
    for start in range(len(levels)):             #@ start
        end = start
        while end + 1 < len(levels) and levels[end + 1] > levels[end]:   #@ count
            end += 1                             #@ count
        best = max(best, end - start + 1)        #@ best
    return best                                  #@ end
`,
        js: `
function longestRisingStretch(levels) {
  let best = 0;
  for (let start = 0; start < levels.length; start++) {            //@ start
    let end = start;
    while (end + 1 < levels.length && levels[end + 1] > levels[end]) end++;   //@ count
    best = Math.max(best, end - start + 1);                        //@ best
  }
  return best;                                                     //@ end
}
`,
        java: `
class Solution {
  static int longestRisingStretch(int[] levels) {
    int best = 0;
    for (int start = 0; start < levels.length; start++) {          //@ start
      int end = start;
      while (end + 1 < levels.length && levels[end + 1] > levels[end]) end++;   //@ count
      best = Math.max(best, end - start + 1);                      //@ best
    }
    return best;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRisingStretch(const vector<int>& levels) {
  int n = levels.size(), best = 0;
  for (int start = 0; start < n; start++) {                        //@ start
    int end = start;
    while (end + 1 < n && levels[end + 1] > levels[end]) end++;    //@ count
    best = max(best, end - start + 1);                             //@ best
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'length-for-each-day',
      name: 'A length for each day',
      time: 'O(n)', space: 'O(n)',
      cost: 'One comparison with the day before for each day. The list of lengths is as long as the input.',
      idea: [
        'Ask a smaller question for each day: how long is the rising stretch that ends exactly here? Write the answers into a second list `length`.',
        'If the level is higher than the day before, the stretch from yesterday goes on, so the number is one more. If not, a new stretch begins with 1. The largest number in the list is the answer.',
      ],
      right: 'A stretch that ends on day i and has more than one day contains the day before, and without its last day it is a stretch that ends there. So the longest one for day i is the longest one for the day before plus one day, or it is day i alone. Each stretch ends on some day, so the largest entry covers all of them.',
      use: 'When you need the length for each day, for example to mark the days on which it rose for the third time in a row.',
      views: { levels: { type: 'row', label: 'levels' }, length: { type: 'row', label: 'length: rising stretch that ends here' } },
      *steps({ levels }) {
        const length = [1]
        const draw = (at, say, i, tone, inLength) => ({ at, say, vars: { i, 'length[i]': length[i] }, levels: { cells: levels, at: { i }, tone }, length: { cells: length, at: { i }, tone: inLength } })
        yield draw('first', `Day 0 has nothing before it. The stretch that ends here is the day itself: 1.`, 0, { now: [0] }, { good: [0] })
        for (let i = 1; i < levels.length; i++) {
          const rises = levels[i] > levels[i - 1]
          length.push(rises ? length[i - 1] + 1 : 1)
          yield draw(rises ? ['look', 'longer'] : ['look', 'again'], rises ? `${levels[i]} is higher than ${levels[i - 1]}. The stretch of the day before goes on: ${length[i - 1]} + 1 = ${length[i]}.` : `${levels[i]} is not higher than ${levels[i - 1]}. A new stretch begins with 1.`, i, { [rises ? 'good' : 'bad']: [i], pair: [i - 1] }, { good: [i], pair: rises ? [i - 1] : [] })
        }
        const best = Math.max(...length), end = length.indexOf(best)
        yield { at: 'end', say: `The largest entry is ${best}, on day ${end}. Its stretch goes from day ${end - best + 1} to day ${end}.`, vars: { best }, levels: { cells: levels, at: {}, tone: { good: range(end - best + 1, end + 1) } }, length: { cells: length, at: {}, tone: { good: [end] } } }
        return best
      },
      code: {
        python: `
def longest_rising_stretch(levels):
    length = [1] * len(levels)                   #@ first
    for i in range(1, len(levels)):
        if levels[i] > levels[i - 1]:            #@ look
            length[i] = length[i - 1] + 1        #@ longer
        else:
            length[i] = 1                        #@ again
    return max(length)                           #@ end
`,
        js: `
function longestRisingStretch(levels) {
  const length = [1];                            //@ first
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1]) {             //@ look
      length.push(length[i - 1] + 1);            //@ longer
    } else {
      length.push(1);                            //@ again
    }
  }
  return length.reduce((a, b) => Math.max(a, b));   //@ end
}
`,
        java: `
class Solution {
  static int longestRisingStretch(int[] levels) {
    int[] length = new int[levels.length];
    length[0] = 1;                               //@ first
    int best = 1;
    for (int i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1]) {           //@ look
        length[i] = length[i - 1] + 1;           //@ longer
      } else {
        length[i] = 1;                           //@ again
      }
      best = Math.max(best, length[i]);
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRisingStretch(const vector<int>& levels) {
  vector<int> length(levels.size(), 1);          //@ first
  for (size_t i = 1; i < levels.size(); i++) {
    if (levels[i] > levels[i - 1]) {             //@ look
      length[i] = length[i - 1] + 1;             //@ longer
    } else {
      length[i] = 1;                             //@ again
    }
  }
  return *max_element(length.begin(), length.end());   //@ end
}
`,
      },
    },
    {
      id: 'one-counter',
      name: 'Keep only the last length',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with one comparison for each day. Two numbers are kept, for a week as for a hundred years.',
      idea: [
        'In the second way each entry of the list is read only once, by the day right after it. So a single number `run` is enough: the length up to today.',
        'If the level rises, add 1. If not, set it back to 1. After each day compare it with the best one so far, because the longest stretch may be over long before the list is.',
      ],
      right: 'After each day `run` is exactly the entry that the list would have there, because it is changed by the same rule. And `best` is compared with every one of these numbers, so at the end it is the largest of them.',
      use: 'The usual answer. It also works when the values arrive one by one and are not stored.',
      views: { levels: { type: 'row', label: 'levels', bars: true } },
      *steps({ levels }) {
        let run = 1, best = 1, end = 0
        const draw = (at, say, i, tone) => ({ at, say, vars: { run, best }, levels: { cells: levels, at: { i }, tone, span: { best: [end - best + 1, end, 'kept'] } } })
        yield draw('begin', `Begin with day 0 alone: run and best are 1.`, 0, { now: [0] })
        for (let i = 1; i < levels.length; i++) {
          const rises = levels[i] > levels[i - 1]
          run = rises ? run + 1 : 1
          const more = run > best
          if (more) { best = run; end = i }
          yield draw(rises ? ['longer', 'best'] : ['again', 'best'], rises ? `${levels[i]} is higher than ${levels[i - 1]}, so run grows to ${run}.${more ? ' That is a new best.' : ` The best stays ${best}.`}` : `${levels[i]} is not higher than ${levels[i - 1]}, so run goes back to 1. The best stays ${best}.`, i, { [rises ? 'good' : 'bad']: rises ? range(i - run + 1, i + 1) : [i] })
        }
        yield { at: 'end', say: `The last day is done. The longest stretch has ${days(best)}.`, vars: { best }, levels: { cells: levels, at: {}, tone: { good: range(end - best + 1, end + 1) }, span: { best: [end - best + 1, end, 'kept'] } } }
        return best
      },
      code: {
        python: `
def longest_rising_stretch(levels):
    run = best = 1                               #@ begin
    for before, today in zip(levels, levels[1:]):
        if today > before:
            run += 1                             #@ longer
        else:
            run = 1                              #@ again
        best = max(best, run)                    #@ best
    return best                                  #@ end
`,
        js: `
function longestRisingStretch(levels) {
  let run = 1, best = 1;                         //@ begin
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1]) {
      run++;                                     //@ longer
    } else {
      run = 1;                                   //@ again
    }
    best = Math.max(best, run);                  //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestRisingStretch(int[] levels) {
    int run = 1, best = 1;                       //@ begin
    for (int i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1]) {
        run++;                                   //@ longer
      } else {
        run = 1;                                 //@ again
      }
      best = Math.max(best, run);                //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRisingStretch(const vector<int>& levels) {
  int run = 1, best = 1;                         //@ begin
  for (size_t i = 1; i < levels.size(); i++) {
    if (levels[i] > levels[i - 1]) {
      run++;                                     //@ longer
    } else {
      run = 1;                                   //@ again
    }
    best = max(best, run);                       //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves days out in between',
      js: `
function longestRisingStretch(levels) {
  const best = levels.map(() => 1);
  for (let i = 0; i < levels.length; i++) {
    for (let j = 0; j < i; j++) if (levels[j] < levels[i]) best[i] = Math.max(best[i], best[j] + 1);
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Compares with the best only when a stretch breaks off',
      js: `
function longestRisingStretch(levels) {
  let run = 1, best = 1;
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1]) run++;
    else { best = Math.max(best, run); run = 1; }
  }
  return best;
}
`,
    },
    {
      name: 'Lets an equal level count as higher',
      js: `
function longestRisingStretch(levels) {
  let run = 1, best = 1;
  for (let i = 1; i < levels.length; i++) {
    run = levels[i] >= levels[i - 1] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the length of the last stretch',
      js: `
function longestRisingStretch(levels) {
  let run = 1;
  for (let i = 1; i < levels.length; i++) run = levels[i] > levels[i - 1] ? run + 1 : 1;
  return run;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the stretch at the end', text: 'If the best is only updated when the level falls, a stretch that goes on until the last day is never compared. Update it after every day, or once more behind the loop.', wrong: 'Compares with the best only when a stretch breaks off', shows: { levels: [2, 3, 5] } },
    { title: 'Counting equal levels', text: 'Two mornings with the same level are no rise. The comparison is `>`, not `>=`.', wrong: 'Lets an equal level count as higher', shows: { levels: [4, 4] } },
    { title: 'Leaving out days', text: 'If days may be skipped, it is a different and harder question, the longest increasing subsequence. Here the days have to follow one another.', wrong: 'Leaves days out in between', shows: { levels: [2, 5, 1, 8] } },
    { title: 'Counting the rises instead of the days', text: 'Four days in a row have only three rises between them. That is why the counter begins with 1 and goes back to 1, not to 0.' },
  ],
  questions: [
    { q: 'How do I return the days and not only their number?', a: 'Remember the day on which the best run ended. The stretch begins `best - 1` days before it. If several are equally long, `>` keeps the first one and `>=` the last one.' },
    { q: 'Is this already dynamic programming?', a: 'In its smallest form, yes. The answer for one day is made of the answer for the day before, and each is worked out once. That only one earlier answer is needed makes the table shrink to a single number.' },
    { q: 'How does it differ from the longest increasing subsequence?', a: 'There numbers may be crossed out, so each number can follow any earlier smaller one, and all of them have to be considered. Here only the direct neighbour counts. That is the reason why one walk is enough.' },
    { q: 'What if the stretch may rise or fall?', a: 'Keep two counters, one for rising and one for falling. Each day at most one of them grows, and the other goes back to 1. Equal levels set both back.' },
    { q: 'Can the start be skipped ahead in the slow version?', a: 'Yes. If a stretch from day 3 ends on day 6, the starts on days 4 to 6 give shorter pieces of it. So the next start can be the day behind the end, and then every day is read about once.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-stretch-without-repeats'],
}
