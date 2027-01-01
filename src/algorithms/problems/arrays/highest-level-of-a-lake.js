const levelsOf = (changes) => changes.reduce((list, c) => [...list, list.at(-1) + c], [0])
const curve = (levels, last = levels.length - 1) => ({ points: levels.map((y, i) => [i, y]), lines: levels.slice(1).map((_, i) => (i < last ? [i, i + 1] : [i, i + 1, 'gone'])) })
const t = (x) => `${x}`.replace('-', '−')
const before = (i) => Array.from({ length: i }, (_, k) => k)
const tops = (levels, best) => levels.flatMap((y, i) => (y === best ? [i] : []))

export default {
  rank: 1002,
  title: 'Highest level of a lake',
  also: ['largest prefix sum', 'maximum running total', 'highest value of a running sum', 'highest altitude'],
  level: 'easy',
  parts: { arrays: 'first-steps' },
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'A gauge writes down only how much the water rose or fell each day. Find the highest level the lake ever had.',

  task: [
    'On the day a gauge is set up at a lake, the water stands at its mark 0. From then on it writes down once a day by how many centimetres the water has risen since the day before, or fallen when the number is negative. These numbers are the list `changes`.',
    'Return the highest level the lake ever had. The day at the mark counts as well: if the water never rises above the mark, the answer is 0.',
  ],
  call: {
    name: 'highestLevel',
    takes: { changes: { type: 'int[]', label: 'Rise or fall of each day', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { changes: [4, -2, 5, -9, 3, 1] }, out: 7, why: 'The levels are 0, 4, 2, 7, −2, 1 and 2. After the third change the water stands at 7, and it never comes that high again.' },
    { in: { changes: [-3, 1, -2, 4] }, out: 0, why: 'The levels are 0, −3, −2, −4 and 0. In the end the water is back at the mark, but it was never above it.' },
    { in: { changes: [2, 0, 3, 1] }, out: 6, why: 'The water never falls, so the last level is the highest: 2 + 0 + 3 + 1.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'Whoever adds up from the first day again for each level needs about 20 billion additions.' },
    { is: 'Between -10,000 and 10,000 centimetres a day', so: 'The level stays between −2 and 2 billion, so 32 bits are enough.' },
  ],
  hints: [
    'None of the numbers is a level. Draw the water of sample 1 on paper, day by day, and begin at the mark.',
    'You know yesterday’s level and today’s change. Do you need any of the older numbers for today’s level?',
    'Carry two numbers from day to day: the level now and the highest one so far. What are both before the first change?',
  ],
  asks: {
    views: { changes: { type: 'row', index: false, label: 'changes' }, water: { type: 'plane', label: 'the water: day, level' } },
    *steps({ changes }) {
      const levels = levelsOf(changes), draw = (say, tone = {}, cells = {}) => ({ say, changes: { cells: changes, tone: cells }, water: { ...curve(levels), tone } })
      yield draw('The gauge has written down six changes. On the day it is set up the water stands at 0, on the left.', { now: [0] })
      yield draw('First the water rises by 4. Then it stands at 4.', { now: [1] }, { now: [0] })
      yield draw('On the next day it falls by 2. That leaves it at 2.', { now: [2] }, { now: [1] })
      yield draw('5 is the largest number of the list, but no level. It only says how much the water rose on that day.', { now: [3] }, { bad: [2] })
      yield draw('The highest point of the curve lies at 7. Return 7.', { good: [3] })
    },
  },
  hidden: [
    { name: 'One day, rising', in: { changes: [7] }, breaks: 'Comparing the level only before each change. The level after the last one is then never looked at.', catches: ['Looks before each change and never at the end'] },
    { name: 'One day, falling', in: { changes: [-4] }, breaks: 'Beginning with the level after the first change. The water stood at 0 before, and that was higher.', catches: ['Forgets the day at the mark'] },
    { name: 'A long dry summer', in: { changes: [-3, -1, -6, -2] }, breaks: 'The same mistake over several days. Every level after the mark lies below 0.', catches: ['Forgets the day at the mark'] },
    { name: 'The last day decides', in: { changes: [5, -2, 1, 3] }, breaks: 'Stopping one day too early. The water is at its highest after the very last change.', catches: ['Looks before each change and never at the end'] },
    { name: 'The flood is long over', in: { changes: [6, 3, -8, 2, 1] }, breaks: 'Returning the level of the last day. The water stood higher than that on the way.', catches: ['Returns the last level'] },
    { name: 'Many small rises', in: { changes: [-9, 8, 1, 1, 1, 1] }, breaks: 'Returning the largest single rise. These 8 centimetres begin far below the mark.', catches: ['Returns the largest rise'] },
    { name: 'Below the mark for a while', in: { changes: [2, -6, 5, -4, 6] }, breaks: 'Setting the level back to 0 when it falls below the mark. That is right for the best stretch of a list, not here.', catches: ['Begins again at 0 below the mark'] },
    { name: 'Largest size, rising every day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(10000) }), want: ({ changes }) => changes.length * 10000, breaks: 'Adding up from the first day for every level. 20 billion additions take far too long.', catches: ['from-the-first-day'] },
    { name: 'Largest size, falling every day', size: 200000, make: (r, n) => ({ changes: Array(n).fill(-10000) }), want: () => 0, breaks: 'A highest level that starts at the smallest number of the language, with the 0 of the mark left out.', catches: ['Forgets the day at the mark', 'from-the-first-day'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Whatever goes wrong only after many ups and downs, and adding up from the first day again.', catches: ['Begins again at 0 below the mark', 'from-the-first-day'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ changes: r.ints(n, n > 8 ? -10000 : -6, n > 8 ? 10000 : 6) }),
  worst: (n) => ({ changes: Array.from({ length: n }, (_, i) => (i % 2 ? -3 : 5)) }),

  approaches: [
    {
      id: 'from-the-first-day',
      name: 'Add up from the first day for every level',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The level after day i takes i additions. For all days together that is n · (n + 1) / 2, about 20 billion for 200,000 days.',
      idea: [
        'The level of a day is the sum of all changes up to it. So take one day after the other, and add up everything from the first change to this day.',
        'Keep the largest sum that comes out. It starts at 0, the level of the day on which the gauge was set up.',
      ],
      right: 'The lake has one level at the mark and one after each change. The level after a change is the sum of this change and all before it, which is what the inner loop adds up. Each of these levels is compared with the highest one once, so the highest one is found.',
      use: 'To check the quick way on short lists. It is fine up to some thousand days.',
      views: { changes: { type: 'row', index: false, label: 'changes' }, water: { type: 'plane', label: 'the water: day, level' } },
      *steps({ changes }) {
        const levels = levelsOf(changes)
        let best = 0
        yield { at: 'begin', say: 'The gauge starts at the mark, so the highest level so far is 0.', vars: { best }, changes: { cells: changes }, water: { ...curve(levels, 0), tone: { now: [0] } } }
        for (let day = 0; day < changes.length; day++) {
          const level = levels[day + 1], more = level > best
          const sum = changes.slice(0, day + 1).map((c, i) => (i ? (c < 0 ? `− ${-c}` : `+ ${c}`) : t(c))).join(' ')
          if (more) best = level
          yield {
            at: ['add', ...(more ? ['best'] : [])],
            say: `Day ${day + 1}: ${day ? `once more from the first change on, ${sum} = ${t(level)}` : `there is only one change, so the level is ${t(level)}`}. ${more ? 'The water was never higher before.' : `The highest level stays ${best}.`}`,
            vars: { best, level }, changes: { cells: changes, span: { added: [0, day] }, tone: { now: [day], pair: before(day) } }, water: { ...curve(levels, day + 1), tone: more ? { good: [day + 1] } : { now: [day + 1] } },
          }
        }
        yield { at: 'end', say: `Every day has its level now. The highest one is ${best}.`, vars: { best }, changes: { cells: changes }, water: { ...curve(levels), tone: { good: tops(levels, best) } } }
        return best
      },
      code: {
        python: `
def highest_level(changes):
    best = 0                               #@ begin
    for day in range(len(changes)):
        level = 0                          #@ add
        for i in range(day + 1):           #@ add
            level += changes[i]            #@ add
        if level > best:                   #@ add
            best = level                   #@ best
    return best                            #@ end
`,
        js: `
function highestLevel(changes) {
  let best = 0;                                          //@ begin
  for (let day = 0; day < changes.length; day++) {
    let level = 0;                                       //@ add
    for (let i = 0; i <= day; i++) level += changes[i];  //@ add
    if (level > best) best = level;                      //@ add best
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int highestLevel(int[] changes) {
    int best = 0;                                          //@ begin
    for (int day = 0; day < changes.length; day++) {
      int level = 0;                                       //@ add
      for (int i = 0; i <= day; i++) level += changes[i];  //@ add
      if (level > best) best = level;                      //@ add best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int highestLevel(const vector<int>& changes) {
  int best = 0;                                          //@ begin
  for (int day = 0; day < (int)changes.size(); day++) {
    int level = 0;                                       //@ add
    for (int i = 0; i <= day; i++) level += changes[i];  //@ add
    if (level > best) best = level;                      //@ add best
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'from-day-to-day',
      name: 'Take the level along from day to day',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each day takes one addition and one comparison. Two numbers are enough, for a week as for 500 years.',
      idea: [
        'Today’s level is yesterday’s level and today’s change. Everything older is in yesterday’s level already, so nobody has to add it up again.',
        'So follow the water: one number is the level now, the other the highest level so far. After each change compare the two.',
      ],
      right: 'Before the first change the level is 0, which is what the gauge shows. If the number is right on one evening, it is right on the next one too, because the water has moved by exactly the change of that day. So the true level of every day passes by once, and the highest of them is kept.',
      use: 'Always. A total that is carried along is called a running total or prefix sum, and many questions about lists begin with it.',
      views: { changes: { type: 'row', index: false, label: 'changes' }, water: { type: 'plane', label: 'the water: day, level' } },
      *steps({ changes }) {
        const levels = levelsOf(changes)
        let level = 0, best = 0
        yield { at: 'begin', say: 'Before the first change the water stands at the mark. Level 0 is also the highest so far.', vars: { level, best }, changes: { cells: changes }, water: { ...curve(levels, 0), tone: { now: [0] } } }
        for (let i = 0; i < changes.length; i++) {
          const old = level, change = changes[i], more = old + change > best
          level += change
          if (more) best = level
          yield {
            at: ['step', ...(more ? ['best'] : [])],
            say: `The water stood at ${t(old)} and ${change ? `${change < 0 ? 'falls' : 'rises'} by ${Math.abs(change)}` : 'does not move'}: ${t(level)}. ${more ? 'That is a new highest level.' : `The highest stays ${best}.`}`,
            vars: { level, best }, changes: { cells: changes, tone: { now: [i], gone: before(i) } }, water: { ...curve(levels, i + 1), tone: more ? { good: [i + 1] } : { now: [i + 1] } },
          }
        }
        yield { at: 'end', say: `No change is left. The lake was never higher than ${best}.`, vars: { level, best }, changes: { cells: changes }, water: { ...curve(levels), tone: { good: tops(levels, best) } } }
        return best
      },
      code: {
        python: `
def highest_level(changes):
    level = best = 0          #@ begin
    for change in changes:
        level += change       #@ step
        if level > best:      #@ step
            best = level      #@ best
    return best               #@ end
`,
        js: `
function highestLevel(changes) {
  let level = 0, best = 0;           //@ begin
  for (const change of changes) {
    level += change;                 //@ step
    if (level > best) best = level;  //@ step best
  }
  return best;                       //@ end
}
`,
        java: `
class Solution {
  static int highestLevel(int[] changes) {
    int level = 0, best = 0;           //@ begin
    for (int change : changes) {
      level += change;                 //@ step
      if (level > best) best = level;  //@ step best
    }
    return best;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int highestLevel(const vector<int>& changes) {
  int level = 0, best = 0;           //@ begin
  for (int change : changes) {
    level += change;                 //@ step
    if (level > best) best = level;  //@ step best
  }
  return best;                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Returns the largest rise',
      js: `
function highestLevel(changes) {
  return Math.max(0, changes.reduce((a, b) => Math.max(a, b), 0));
}
`,
    },
    {
      name: 'Forgets the day at the mark',
      js: `
function highestLevel(changes) {
  let level = changes[0], best = changes[0];
  for (let i = 1; i < changes.length; i++) {
    level += changes[i];
    best = Math.max(best, level);
  }
  return best;
}
`,
    },
    {
      name: 'Returns the last level',
      js: `
function highestLevel(changes) {
  let level = 0;
  for (const change of changes) level += change;
  return Math.max(0, level);
}
`,
    },
    {
      name: 'Looks before each change and never at the end',
      js: `
function highestLevel(changes) {
  let level = 0, best = 0;
  for (const change of changes) {
    best = Math.max(best, level);
    level += change;
  }
  return best;
}
`,
    },
    {
      name: 'Begins again at 0 below the mark',
      js: `
function highestLevel(changes) {
  let level = 0, best = 0;
  for (const change of changes) {
    level = Math.max(0, level + change);
    best = Math.max(best, level);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the numbers as levels', text: 'The gauge writes down how far the water moved, not where it stands. The largest number is the strongest rise of one day. A level only appears when you add up.', wrong: 'Returns the largest rise', shows: { changes: [2, 0, 3, 1] } },
    { title: 'Beginning with the first change', text: 'If the water falls from the first day on, the mark was the highest level. A best value that starts with the level after the first change ends below 0 then. Start it at 0.', wrong: 'Forgets the day at the mark', shows: { changes: [-4] } },
    { title: 'Resetting the level below the mark', text: 'In the search for the best stretch of a list, a total below 0 is thrown away. A lake does not forget that it is low: every later level builds on it.', wrong: 'Begins again at 0 below the mark', shows: { changes: [-3, 1, -2, 4] } },
  ],
  questions: [
    { q: 'What is a prefix sum?', a: 'The sum of a list from its first number up to some place. The levels of this lake are the prefix sums of its changes, with the 0 of the empty beginning in front.' },
    { q: 'How do I find the day of the highest level too?', a: 'Keep the number of the day together with the new highest level. With a strict comparison you get the first of several equally high days, with “greater or equal” the last one.' },
    { q: 'Why is this easier than the largest sum of a stretch?', a: 'Every level here is a sum that begins on the first day. For the best stretch the beginning is free too, so the lowest level so far has to be remembered as well.' },
  ],
  related: ['largest-sum-of-a-stretch', 'sum-of-a-range-many-questions', 'place-where-both-sides-are-equal'],
}
