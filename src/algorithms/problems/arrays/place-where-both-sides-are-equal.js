const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (list) => list.reduce((sum, x) => sum + x, 0)

export default {
  rank: 179,
  title: 'Place where both sides weigh the same',
  also: ['equilibrium index', 'pivot index', 'find pivot index', 'balance point of an array'],
  level: 'easy',
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'Find the first place of a list where the numbers before it add up to as much as those after it.',

  task: [
    'A cash book has one entry per day. Money that came in is written above 0, money that went out below 0. You get the entries as a list `entries`.',
    'Find the first day for which the entries before it and the entries after it add up to the same amount. The entry of the day itself counts on neither side.',
    'Return the place of that day, counted from 0, or -1 if there is none. Before the first day and after the last one stands nothing, and nothing adds up to 0.',
  ],
  call: {
    name: 'balancedDay',
    takes: { entries: { type: 'int[]', label: 'Entries, one per day', min: -1000, max: 1000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { entries: [4, -2, 3, -5, 4, -1, 4] }, out: 2, why: 'Before day 2 stand 4 and −2, together 2. After it stand −5, 4, −1 and 4, also 2. Day 5 fits as well, but day 2 comes first.' },
    { in: { entries: [6, 4, -9, 5] }, out: 0, why: 'Nothing stands before day 0, so that side is 0. The three entries after it, 4, −9 and 5, make 0 too.' },
    { in: { entries: [1, 8, 2] }, out: -1, why: 'Day 1 comes closest with 1 on the left and 2 on the right, but the same amount is wanted.' },
  ],
  limits: [
    { is: '1 to 100,000 entries', so: 'Adding up both sides anew for each day would be up to 10 billion additions.' },
    { is: 'Each entry between -1,000 and 1,000', so: 'No sum goes beyond 100 million, so 32 bits are enough.' },
  ],
  hints: [
    'Go from one day to the next. How much of the work for the two sides is the same as a moment ago?',
    'The sum on the left changes by a single entry per day. Can you get the right side without adding anything up, if you know the sum of the whole book?',
  ],
  asks: {
    views: { entries: { type: 'row', label: 'entries' } },
    *steps({ entries }) {
      const draw = (say, tone = {}, span = {}) => ({ say, entries: { cells: entries, tone, span } })
      yield draw('You get the entries of seven days. Money came in on some of them and went out on others.')
      yield draw('Choose one day, here day 1. It cuts the book into the entries before it and those after it.', { now: [1] }, { before: [0, 0], after: [2, 6] })
      yield draw('Before day 1 stands 4, after it 3 − 5 + 4 − 1 + 4 = 5. The sides differ, so day 1 is not it.', { bad: [1] }, { before: [0, 0], after: [2, 6] })
      yield draw('Day 5 has 4 on both sides. It would fit, but asked for is the first day that does.', { bad: [5] }, { before: [0, 4], after: [6, 6] })
      yield draw('Day 2 has 4 − 2 = 2 before it and −5 + 4 − 1 + 4 = 2 after it. Its own 3 counts nowhere.', { good: [2] }, { before: [0, 1], after: [3, 6] })
      yield draw('The answer is the place, 2. If no day fitted, it would be -1.', { good: [2] })
    },
  },
  hidden: [
    { name: 'One entry', in: { entries: [7] }, breaks: 'Code that leaves out the first and the last day.', catches: ['Counts the day itself on the left side', 'Leaves out the first and the last day'] },
    { name: 'Two entries', in: { entries: [5, 5] }, breaks: 'Code that counts the day itself on the left side.', catches: ['Counts the day itself on the left side'] },
    { name: 'Only the first day fits', in: { entries: [9, 2, 1, -3] }, breaks: 'Code that leaves out the first and the last day, or that counts the day itself on the left side.', catches: ['Counts the day itself on the left side', 'Leaves out the first and the last day'] },
    { name: 'Only the last day fits', in: { entries: [5, -7, 2, 8] }, breaks: 'Code that leaves out the first and the last day, or that counts the day itself on the left side.', catches: ['Counts the day itself on the left side', 'Leaves out the first and the last day'] },
    { name: 'All zeros', in: { entries: [0, 0, 0, 0] }, breaks: 'Code that goes on to the last day that fits.', catches: ['Leaves out the first and the last day', 'Goes on to the last day that fits'] },
    { name: 'The left side is larger, then falls back', in: { entries: [6, 1, -5, 3, 2] }, breaks: 'Code that gives up as soon as the left side is larger.', catches: ['Counts the day itself on the left side', 'Gives up as soon as the left side is larger'] },
    { name: 'The right side is below 0 at first', in: { entries: [9, -4, -2, 1, 3] }, breaks: 'Code that gives up as soon as the left side is larger, or that counts the day itself on the left side.', catches: ['Counts the day itself on the left side', 'Gives up as soon as the left side is larger'] },
    { name: 'The two halves are equal, no day is', in: { entries: [3, 1, 1, 3] }, breaks: 'Code that counts the day itself on the left side.', catches: ['Counts the day itself on the left side'] },
    { name: 'Largest numbers', in: { entries: [1000, 1000, -1000, 1000, 1000] }, breaks: 'Code that goes on to the last day that fits, or that counts the day itself on the left side.', catches: ['Counts the day itself on the left side', 'Goes on to the last day that fits'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Add up both sides for each day” runs out of time here in some languages.', catches: ['add-up-both: js, python', 'Counts the day itself on the left side', 'Goes on to the last day that fits', 'Gives up as soon as the left side is larger'], near: ['add-up-both: java, cpp'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Add up both sides for each day” runs out of time here in some languages.', catches: ['add-up-both: js, python, cpp'], near: ['add-up-both: java'] },
  ],
  random(r, n = r.int(1, 8)) {
    const far = n > 8 ? 1000 : 4
    if (r.chance(0.4)) return { entries: r.ints(n, -far, far) }
    // The same entries on both sides, in another order
    const side = r.ints((n - 1) >> 1, -far, far)
    return { entries: [...side, ...r.ints(n - 2 * side.length, 0, 1), ...r.shuffle(side)] }
  },
  worst: (n) => ({ entries: Array.from({ length: n }, (_, i) => (i === n - 1 ? 999 : 1000)) }),

  approaches: [
    {
      id: 'add-up-both',
      name: 'Add up both sides for each day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n days all other n − 1 entries are added up. Only the two sums are kept.',
      idea: [
        'Do what the question says. Take a day out, add up everything before it, add up everything after it, and compare the two sums.',
        'Begin with day 0 and stop at the first day that fits.',
      ],
      right: 'Every day is tested with its two true sums, so no day that fits is passed over. The days are tried from left to right, so the first hit is the first day that fits.',
      use: 'Good enough for a few thousand entries. Its answers are also what the faster ways are checked against.',
      views: { entries: { type: 'row', label: 'entries' } },
      *steps({ entries }) {
        const n = entries.length
        for (let day = 0; day < n; day++) {
          const before = add(entries.slice(0, day)), after = add(entries.slice(day + 1))
          const vars = { day, before, after }, view = (tone) => ({ entries: { cells: entries, at: { day }, tone, span: { before: [0, day - 1], after: [day + 1, n - 1] } } })
          yield { at: ['day', 'sides'], say: `Take out day ${day}. ${day ? `The entries before it make ${before}` : 'Nothing stands before it, so that side is 0'}. ${day < n - 1 ? `Those after it make ${after}` : 'Nothing stands after it, so that side is 0'}.`, vars, ...view({ now: [day] }) }
          if (before === after) {
            yield { at: 'found', say: `Both sides make ${before}. No earlier day did, so the answer is ${day}.`, vars, ...view({ good: [day] }) }
            return day
          }
          yield { at: 'compare', say: `${before} and ${after} are not the same. Day ${day} is not it.`, vars, ...view({ bad: [day] }) }
        }
        yield { at: 'none', say: 'All days are tried and none has equal sides. The answer is -1.', vars: {}, entries: { cells: entries, tone: { gone: range(0, n) } } }
        return -1
      },
      code: {
        python: `
def balanced_day(entries):
    n = len(entries)
    for day in range(n):                   #@ day
        before = after = 0                 #@ day
        for i in range(day):
            before += entries[i]           #@ sides
        for i in range(day + 1, n):
            after += entries[i]            #@ sides
        if before == after:                #@ compare
            return day                     #@ found
    return -1                              #@ none
`,
        js: `
function balancedDay(entries) {
  const n = entries.length;
  for (let day = 0; day < n; day++) {                       //@ day
    let before = 0, after = 0;                              //@ day
    for (let i = 0; i < day; i++) before += entries[i];     //@ sides
    for (let i = day + 1; i < n; i++) after += entries[i];  //@ sides
    if (before === after) {                                 //@ compare
      return day;                                           //@ found
    }
  }
  return -1;                                                //@ none
}
`,
        java: `
class Solution {
  static int balancedDay(int[] entries) {
    int n = entries.length;
    for (int day = 0; day < n; day++) {                       //@ day
      int before = 0, after = 0;                              //@ day
      for (int i = 0; i < day; i++) before += entries[i];     //@ sides
      for (int i = day + 1; i < n; i++) after += entries[i];  //@ sides
      if (before == after) {                                  //@ compare
        return day;                                           //@ found
      }
    }
    return -1;                                                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int balancedDay(const vector<int>& entries) {
  int n = entries.size();
  for (int day = 0; day < n; day++) {                       //@ day
    int before = 0, after = 0;                              //@ day
    for (int i = 0; i < day; i++) before += entries[i];     //@ sides
    for (int i = day + 1; i < n; i++) after += entries[i];  //@ sides
    if (before == after) {                                  //@ compare
      return day;                                           //@ found
    }
  }
  return -1;                                                //@ none
}
`,
      },
    },
    {
      id: 'two-lists-of-sums',
      name: 'Write down both sums for every day',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks fill the two lists with one addition per day, a third walk compares them. The lists need room for 2n numbers.',
      idea: [
        'The sums of neighbouring days are nearly the same. What stands before day 5 is what stands before day 4 plus the entry of day 4. So one walk from the left gives the sum before every day.',
        'A walk from the right does the same for the sums after every day. Then the two lists are laid side by side, and the first place where they agree is the answer.',
      ],
      right: 'Each sum is the neighbouring sum plus the one entry that has come over to this side, so no entry is forgotten or counted twice. The first and the last sum are 0, because nothing stands outside the book.',
      use: 'When you want to see both sides at once, or have more questions about the same book.',
      views: { entries: { type: 'row', label: 'entries' }, before: { type: 'row', label: 'before: sum of all earlier entries', index: false }, after: { type: 'row', label: 'after: sum of all later entries', index: false } },
      *steps({ entries }) {
        const n = entries.length, before = Array(n).fill(''), after = Array(n).fill('')
        before[0] = 0
        yield { at: 'first', say: 'For each day write down what comes before it, then what comes after it. Before day 0 there is nothing, so its left sum is 0.', vars: {}, entries: { cells: entries, tone: { now: [0] } }, before: { cells: before, tone: { good: [0] } }, after: { cells: after } }
        for (let day = 1; day < n; day++) {
          before[day] = before[day - 1] + entries[day - 1]
          yield { at: 'fromLeft', say: `Day ${day}: the ${entries[day - 1]} of day ${day - 1} now stands before it too. The left sum goes from ${before[day - 1]} to ${before[day]}.`, vars: { day }, entries: { cells: entries, at: { day }, tone: { pair: range(0, day) } }, before: { cells: before, tone: { now: [day - 1], good: [day] } } }
        }
        after[n - 1] = 0
        yield { at: 'last', say: `Now from the other end. Nothing stands after day ${n - 1}, so its right sum is 0.`, vars: {}, entries: { cells: entries, tone: { now: [n - 1] } }, before: { cells: before }, after: { cells: after, tone: { good: [n - 1] } } }
        for (let day = n - 2; day >= 0; day--) {
          after[day] = after[day + 1] + entries[day + 1]
          yield { at: 'fromRight', say: `Day ${day}: the ${entries[day + 1]} of day ${day + 1} is new on the right. The right sum goes from ${after[day + 1]} to ${after[day]}.`, vars: { day }, entries: { cells: entries, at: { day }, tone: { pair: range(day + 1, n) } }, after: { cells: after, tone: { now: [day + 1], good: [day] } } }
        }
        for (let day = 0; day < n; day++) {
          const same = before[day] === after[day], tone = same ? { good: [day] } : { bad: [day] }, vars = { day }
          yield { at: same ? 'found' : 'compare', say: same ? `Day ${day}: ${before[day]} on both sides. That is the first day that fits.` : `Day ${day}: ${before[day]} before it, ${after[day]} after it. That does not match.`, vars, entries: { cells: entries, at: { day }, tone }, before: { cells: before, tone }, after: { cells: after, tone } }
          if (same) return day
        }
        yield { at: 'none', say: 'The two lists agree nowhere. The answer is -1.', vars: {}, entries: { cells: entries }, before: { cells: before }, after: { cells: after } }
        return -1
      },
      code: {
        python: `
def balanced_day(entries):
    n = len(entries)
    before = [0] * n                                      #@ first
    for day in range(1, n):
        before[day] = before[day - 1] + entries[day - 1]  #@ fromLeft
    after = [0] * n                                       #@ last
    for day in range(n - 2, -1, -1):
        after[day] = after[day + 1] + entries[day + 1]    #@ fromRight
    for day in range(n):
        if before[day] == after[day]:                     #@ compare
            return day                                    #@ found
    return -1                                             #@ none
`,
        js: `
function balancedDay(entries) {
  const n = entries.length;
  const before = Array(n).fill(0);                    //@ first
  for (let day = 1; day < n; day++) {
    before[day] = before[day - 1] + entries[day - 1]; //@ fromLeft
  }
  const after = Array(n).fill(0);                     //@ last
  for (let day = n - 2; day >= 0; day--) {
    after[day] = after[day + 1] + entries[day + 1];   //@ fromRight
  }
  for (let day = 0; day < n; day++) {
    if (before[day] === after[day]) {                 //@ compare
      return day;                                     //@ found
    }
  }
  return -1;                                          //@ none
}
`,
        java: `
class Solution {
  static int balancedDay(int[] entries) {
    int n = entries.length;
    int[] before = new int[n];                          //@ first
    for (int day = 1; day < n; day++) {
      before[day] = before[day - 1] + entries[day - 1]; //@ fromLeft
    }
    int[] after = new int[n];                           //@ last
    for (int day = n - 2; day >= 0; day--) {
      after[day] = after[day + 1] + entries[day + 1];   //@ fromRight
    }
    for (int day = 0; day < n; day++) {
      if (before[day] == after[day]) {                  //@ compare
        return day;                                     //@ found
      }
    }
    return -1;                                          //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int balancedDay(const vector<int>& entries) {
  int n = entries.size();
  vector<int> before(n, 0);                           //@ first
  for (int day = 1; day < n; day++) {
    before[day] = before[day - 1] + entries[day - 1]; //@ fromLeft
  }
  vector<int> after(n, 0);                            //@ last
  for (int day = n - 2; day >= 0; day--) {
    after[day] = after[day + 1] + entries[day + 1];   //@ fromRight
  }
  for (int day = 0; day < n; day++) {
    if (before[day] == after[day]) {                  //@ compare
      return day;                                     //@ found
    }
  }
  return -1;                                          //@ none
}
`,
      },
    },
    {
      id: 'total-and-left',
      name: 'One total and one running sum',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk for the total and one for the comparison. Whatever the length of the book, only two sums are kept.',
      idea: [
        'The whole book falls into three parts: the left side, the day itself and the right side. If you know the total, the left side and the entry of the day, the right side is what remains: `total − before − entry`.',
        'The total stays the same for all days, so work it out once. The left side grows by one entry per day, so carry it along. The right side never has to be added up.',
      ],
      right: 'Total = left side + entry + right side holds for every day, with negative entries as well. So the subtraction gives exactly the sum that adding up the right side would give. `before` takes in the entry of a day only after that day was tested, so the day counts on neither side.',
      use: 'The usual choice. Two short walks, no extra list.',
      views: { entries: { type: 'row', label: 'entries' }, sums: { type: 'map', label: 'the two sides' } },
      *steps({ entries }) {
        const n = entries.length, total = add(entries)
        let before = 0
        yield { at: 'total', say: `Add up the whole book once: ${total}. Who knows the total and the left side can work out the right side without adding it up. The left side starts at 0.`, vars: { total, before }, entries: { cells: entries, tone: { pair: range(0, n) } }, sums: { pairs: [['before', 0], ['after', '?']] } }
        for (let day = 0; day < n; day++) {
          const entry = entries[day], after = total - before - entry, same = before === after, vars = { total, day, before, after }
          const look = { entries: { cells: entries, at: { day }, tone: same ? { good: [day] } : { now: [day], kept: range(0, day) }, span: { before: [0, day - 1] } } }
          yield { at: 'rest', say: `Day ${day}: of the total ${total}, ${before} stands on the left and ${entry} is the day itself. So ${after} is left for the right side${day ? '' : ', and nobody has to add up the grey part'}.`, vars, ...look, entries: { ...look.entries, tone: { now: [day], kept: range(0, day), gone: range(day + 1, n) } }, sums: { pairs: [['before', before], ['after', after]], tone: { now: ['after'] } } }
          if (same) {
            yield { at: 'found', say: `${before} on both sides. Day ${day} is the first that fits, and nothing after it was read a second time.`, vars, ...look, sums: { pairs: [['before', before], ['after', after]], tone: { good: ['before', 'after'] } } }
            return day
          }
          before += entry
          yield { at: 'move', say: `${after} is not ${before - entry}. Day ${day} goes over to the left side, which now holds ${before}.`, vars: { total, day, before }, entries: { cells: entries, at: { day }, tone: { kept: range(0, day + 1) }, span: { before: [0, day] } }, sums: { pairs: [['before', before], ['after', '?']], tone: { kept: ['before'] } } }
        }
        yield { at: 'none', say: 'The walk is over and the sides were never equal. The answer is -1.', vars: { total }, entries: { cells: entries, tone: { gone: range(0, n) } }, sums: { pairs: [['before', before], ['after', '?']] } }
        return -1
      },
      code: {
        python: `
def balanced_day(entries):
    total = sum(entries)                #@ total
    before = 0                          #@ total
    for day, entry in enumerate(entries):
        after = total - before - entry  #@ rest
        if before == after:
            return day                  #@ found
        before += entry                 #@ move
    return -1                           #@ none
`,
        js: `
function balancedDay(entries) {
  let total = 0, before = 0;                       //@ total
  for (const entry of entries) total += entry;     //@ total
  for (let day = 0; day < entries.length; day++) {
    const after = total - before - entries[day];   //@ rest
    if (before === after) return day;              //@ found
    before += entries[day];                        //@ move
  }
  return -1;                                       //@ none
}
`,
        java: `
class Solution {
  static int balancedDay(int[] entries) {
    int total = 0, before = 0;                       //@ total
    for (int entry : entries) total += entry;        //@ total
    for (int day = 0; day < entries.length; day++) {
      int after = total - before - entries[day];     //@ rest
      if (before == after) return day;               //@ found
      before += entries[day];                        //@ move
    }
    return -1;                                       //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int balancedDay(const vector<int>& entries) {
  int total = 0, before = 0;                         //@ total
  for (int entry : entries) total += entry;          //@ total
  for (int day = 0; day < (int)entries.size(); day++) {
    int after = total - before - entries[day];       //@ rest
    if (before == after) return day;                 //@ found
    before += entries[day];                          //@ move
  }
  return -1;                                         //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the day itself on the left side',
      js: `
function balancedDay(entries) {
  const total = entries.reduce((a, b) => a + b, 0);
  let before = 0;
  for (let day = 0; day < entries.length; day++) {
    before += entries[day];
    if (before === total - before) return day;
  }
  return -1;
}
`,
    },
    {
      name: 'Leaves out the first and the last day',
      js: `
function balancedDay(entries) {
  const total = entries.reduce((a, b) => a + b, 0);
  let before = entries[0];
  for (let day = 1; day < entries.length - 1; day++) {
    if (before === total - before - entries[day]) return day;
    before += entries[day];
  }
  return -1;
}
`,
    },
    {
      name: 'Goes on to the last day that fits',
      js: `
function balancedDay(entries) {
  const total = entries.reduce((a, b) => a + b, 0);
  let before = 0, answer = -1;
  for (let day = 0; day < entries.length; day++) {
    if (before === total - before - entries[day]) answer = day;
    before += entries[day];
  }
  return answer;
}
`,
    },
    {
      name: 'Gives up as soon as the left side is larger',
      js: `
function balancedDay(entries) {
  const total = entries.reduce((a, b) => a + b, 0);
  let before = 0;
  for (let day = 0; day < entries.length; day++) {
    const after = total - before - entries[day];
    if (before === after) return day;
    if (before > after) return -1;
    before += entries[day];
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the entry before the comparison', text: 'Then the day counts on the left side, and you look for a cut between two days, not for a day. Compare first, add afterwards.', wrong: 'Counts the day itself on the left side', shows: { entries: [3, 1, 1, 3] } },
    { title: 'Forgetting the two ends', text: 'The first day has an empty left side and the last day an empty right side. Both sums are 0, and both days can be the answer.', wrong: 'Leaves out the first and the last day', shows: { entries: [9, 2, 1, -3] } },
    { title: 'Not stopping at the first hit', text: 'Several days can fit when some entries are negative or 0. Asked for is the first one, so return at once.', wrong: 'Goes on to the last day that fits', shows: { entries: [0, 0, 0, 0] } },
    { title: 'Believing that the left side only grows', text: 'With only positive entries it does, and a left side that is too large would settle the matter. A negative entry makes it smaller again, so a later day can still fit.', wrong: 'Gives up as soon as the left side is larger', shows: { entries: [6, 1, -5, 3, 2] } },
  ],
  questions: [
    { q: 'What is an equilibrium index?', a: 'Another name for the place asked for here: the numbers to its left add up to the same as the numbers to its right, and the number at the place itself is left out.' },
    { q: 'Can I search for the place by halving?', a: 'Only when no number is negative. Then the left side never falls and the right side never grows, so the difference has a clear direction. With negative numbers it goes up and down, and the walk has to see every place.' },
    { q: 'What if the place itself should belong to a side?', a: 'Then you look for a cut between two numbers. The total has to be split into two equal parts, so walk until the running sum is exactly half of it.' },
    { q: 'Why not divide the total by 2?', a: 'Because the number at the place is left out, and it is another one each time. What does work is multiplying: the place fits when 2 · before + entry is the total.' },
  ],
}
