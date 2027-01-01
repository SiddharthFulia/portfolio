const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const days = (k) => (k === 1 ? '1 day' : `${k} days`)
const reads = (levels) => ({ calls: levels.map((level) => ['read', level]) })
const levelsOf = (calls) => calls.map(([, level]) => level)
// Rises from -1,000 to 10,000 in n days
const rising = (n) => range(0, n).map((i) => Math.floor((i * 11000) / n) - 1000)

export default {
  rank: 10011,
  title: 'Since when was the river not higher',
  known: ['monotonic stack'],
  also: ['online stock span', 'stock span problem', 'days since a higher value', 'previous greater element'],
  level: 'medium',
  sections: ['design'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['monotonic stack', 'stack', 'design'],
  topics: ['stacks'],
  about: 'A gauge at a bridge is read every morning. Say at once for how many days in a row the water has not stood higher than today.',

  task: [
    'Every morning somebody reads the water level at an old bridge. The newspaper wants to print beside it: “For so many days the river has not been higher.”',
    'Build a class `RiverGauge`. `read(level)` takes the level of a new day in centimetres and returns how many days in a row, counted back from today, the level was not higher than today. Today counts as well, so the answer is at least 1. A day with the same level is not higher, so it does not end the row.',
    'Each answer has to be there before the next level comes. The mark 0 was painted on the bridge long ago, and in dry summers the water stands below it. So a level can be negative.',
  ],
  call: {
    kind: 'class',
    name: 'RiverGauge',
    takes: { calls: { type: 'calls', label: 'Levels, one each morning', min: -1000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    does: { read: { takes: { level: 'int' }, gives: 'int' } },
  },
  examples: [
    { in: reads([112, 140, 125, 125, 131, 118, 131, 145]), out: [1, 2, 1, 2, 3, 1, 5, 8], why: 'The second 131 looks back over 118, 131, 125 and 125. The 140 is higher and ends the row, so with today that makes 5 days. Nothing was ever higher than the 145.' },
    { in: reads([60, 45, 30, -5]), out: [1, 1, 1, 1], why: 'The water only falls. Each day the day before was higher, so only today counts.' },
    { in: reads([-20, -20, -12]), out: [1, 2, 3], why: 'All three levels lie below the mark. The same level again is not higher, so the row goes on.' },
  ],
  limits: [
    { is: 'Up to 200,000 readings', so: 'If each of them looks back over all days before, that can be 20 billion looks.' },
    { is: 'Each level between -1,000 and 10,000', so: 'No level is free as a sign for “nothing there”. Ask whether the stack is empty.' },
  ],
  hints: [
    'Say it was 125 yesterday and 131 today. Will the 125 ever be the day that ends somebody’s row from now on?',
    'So a lower day before today can be forgotten, once its days are counted. What do you have to keep of it?',
    'Keep groups of days, each with its highest level and its number of days. Which groups does a new level swallow, and where do they lie?',
  ],
  asks: {
    views: { levels: { type: 'row', bars: true, label: 'levels so far' }, answers: { type: 'row', label: 'days in a row, not higher than today', index: false } },
    *steps({ calls }) {
      const all = levelsOf(calls), out = [1, 2, 1, 2, 3, 1, 5, 8]
      const draw = (say, n, tone = {}, span = {}) => ({ say, levels: { cells: all.slice(0, n), tone, span }, answers: { cells: out.slice(0, n), tone: { good: [n - 1] } } })
      yield draw('The first morning: 112. Only today counts, so the answer is 1.', 1, { now: [0] }, { row: [0, 0] })
      yield draw('140 comes. Yesterday was not higher, so there are 2 days now.', 2, { now: [1], good: [0] }, { row: [0, 1] })
      yield draw('After two days with 125 the water rises to 131. Three days were not higher.', 5, { now: [4], good: [2, 3], bad: [1] }, { row: [2, 4] })
      yield draw('The 112 is lower than 131 too. But the 140 stands between, and the row ends there.', 5, { now: [4], good: [2, 3], bad: [1], gone: [0] }, { row: [2, 4] })
      yield draw('131 again. The 131 two days ago was the same, not higher. So the row goes on past it: 5 days.', 7, { now: [6], good: [2, 3, 4, 5], bad: [1] }, { row: [2, 6] })
      yield draw('145 is the highest level so far. All 8 days count.', 8, { now: [7], good: range(0, 7) }, { row: [0, 7] })
    },
  },
  hidden: [
    { name: 'One day below the mark', in: reads([-37]), breaks: 'Forgetting that today counts as well. On the very first day the answer is 1.' },
    { name: 'The same level for five days', in: reads([80, 80, 80, 80, 80]), breaks: 'Taking an equal level for a higher one. Nothing is higher here, so the row grows by one each day.', catches: ['Stops at an equal level'] },
    { name: 'Down and up again', in: reads([52, 31, 52]), breaks: 'Following only how the water changes from day to day. The fall to 31 does not end the row of the last day.', catches: ['Swallows one group only', 'Stops at an equal level'] },
    { name: 'Three steps up', in: reads([14, 23, 35]), breaks: 'Throwing away the lower days without counting them. The 23 stands for two days when the 35 comes.', catches: ['Forgets the days of the groups it swallows'] },
    { name: 'One day swallows two groups', in: reads([50, 20, 10, 30]), breaks: 'Looking at the top group once and not again. 10 and 20 are two groups, and the 30 is not lower than either.', catches: ['Swallows one group only'] },
    { name: 'A lower day behind a high one', in: reads([10, 90, 15]), breaks: 'Counting every earlier day that was not higher. The 90 ends the row, and the 10 before it does not count.', catches: ['Counts all earlier days that were not higher'] },
    { name: 'A second high day', in: reads([90, 20, 60, 10, 40]), breaks: 'Going back to the highest level of all. For the 40 the row ends at the 60 already.', catches: ['Goes back to the highest level of all'] },
    { name: 'Lowest and highest in turns', in: reads([-1000, 10000, -1000, 10000, -1000]), breaks: 'A level such as -1 or 0 that stands for an empty stack. Real levels are lower than that.', catches: ['Stops at an equal level', 'Swallows one group only'] },
    { name: 'Largest size, rising all the time', size: 200000, make: 'worst', want: ({ calls }) => calls.map((_, i) => i + 1), breaks: 'Looking back day by day. Every day here looks back to the first one, 20 billion looks in all.', catches: ['look-back', 'Forgets the days of the groups it swallows'] },
    { name: 'Largest size, always the same', size: 200000, make: (r, n) => reads(Array(n).fill(10000)), want: ({ calls }) => calls.map((_, i) => i + 1), breaks: 'Keeping equal days apart and walking over them one by one. 200,000 days lie in a single group here.', catches: ['look-back', 'Stops at an equal level'] },
    { name: 'Largest size, a drought and a flood', size: 200000, make: (r, n) => { const fall = rising(n >> 1).reverse(); return reads([...fall, ...rising(n - (n >> 1))]) }, breaks: 'A group that is looked at again after it was swallowed. The groups pile up while the water falls, and the flood takes them one after the other.', catches: ['look-back', 'Swallows one group only'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going back to the highest level of all. In a long list nearly every row ends much earlier.', catches: ['Goes back to the highest level of all', 'Swallows one group only'] },
  ],
  random: (r, n = r.int(1, 8)) => { const most = n > 8 ? 10000 : r.pick([4, 9, 60]), least = n > 8 ? -1000 : r.pick([0, -4]); return reads(r.ints(n, least, most)) },
  worst: (n) => reads(rising(n)),

  approaches: [
    {
      id: 'look-back',
      name: 'Look back day by day',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n readings in total. If the water rises all the time, day number i looks back over i days, and that makes n · (n − 1) / 2 looks.',
      idea: 'Write all levels into a list. For a new day walk back from yesterday and count, until a higher level comes or the list begins.',
      right: 'The walk passes only days that were not higher, and it passes them without a gap, beginning with yesterday. The day at which it stops was higher, so the row really ends there.',
      use: 'For a few thousand readings, or when a higher day is never far back.',
      views: { levels: { type: 'row', bars: true, label: 'levels' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ calls }) {
        const levels = [], out = []
        yield { at: 'begin', say: 'The list of levels is empty. Each new day walks back through it.', levels: { cells: [] }, answers: { cells: [] } }
        for (const level of levelsOf(calls)) {
          const i = levels.push(level) - 1
          let j = i - 1
          while (j >= 0 && levels[j] <= level) j--
          const passed = i - 1 - j
          out.push(i - j)
          yield {
            at: ['add', 'look', ...(passed ? ['pass'] : []), 'answer'],
            say: `${level}: ${passed ? `${passed === 1 ? 'one day before was' : `${passed} days before were`} not higher` : i ? 'yesterday was higher' : 'nothing lies before the first day'}${passed ? (j < 0 ? ', and there the list begins' : `, then comes ${levels[j]}`) : ''}. So ${days(i - j)}.`,
            vars: { i, j }, levels: { cells: levels, at: { i, ...(j >= 0 ? { j } : {}) }, tone: { now: [i], good: range(j + 1, i), bad: j >= 0 ? [j] : [] } }, answers: { cells: out, tone: { good: [i] } },
          }
        }
        yield { at: [], say: 'Every day has walked back on its own, often over the same days as the one before.', levels: { cells: levels }, answers: { cells: out } }
        return out
      },
      code: {
        python: `
class RiverGauge:
    def __init__(self):
        self.levels = []                         #@ begin

    def read(self, level):
        i = len(self.levels)                     #@ add
        self.levels.append(level)                #@ add
        j = i - 1
        while j >= 0 and self.levels[j] <= level:   #@ look
            j -= 1                               #@ pass
        return i - j                             #@ answer
`,
        js: `
class RiverGauge {
  constructor() {
    this.levels = [];                            //@ begin
  }
  read(level) {
    const i = this.levels.length;                //@ add
    this.levels.push(level);                     //@ add
    let j = i - 1;
    while (j >= 0 && this.levels[j] <= level) {  //@ look
      j--;                                       //@ pass
    }
    return i - j;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class RiverGauge {
  private final List<Integer> levels = new ArrayList<>();   //@ begin

  int read(int level) {
    int i = levels.size();                       //@ add
    levels.add(level);                           //@ add
    int j = i - 1;
    while (j >= 0 && levels.get(j) <= level) {   //@ look
      j--;                                       //@ pass
    }
    return i - j;                                //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RiverGauge {
  vector<int> levels;                            //@ begin

 public:
  int read(int level) {
    int i = levels.size();                       //@ add
    levels.push_back(level);                     //@ add
    int j = i - 1;
    while (j >= 0 && levels[j] <= level) {       //@ look
      j--;                                       //@ pass
    }
    return i - j;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'jump-over-old-answers',
      name: 'Jump back over the old answers',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n readings in total. A jump lands on a day that no later day will land on again, because from now on today lies in front of it. So there are at most n jumps.',
      idea: [
        'The answers of the days before are known, and they can carry you. If yesterday was not higher than today, then the days in yesterday’s row were not higher either. So jump over all of them at once.',
        'You land on the day that was higher than yesterday. Compare it with today and jump again, until a day is higher than today or the list begins.',
      ],
      right: 'The days of a jump were not higher than the day you jump from, and that day was not higher than today. So none of them can end the row. The day where you land is the first one that could, and it is compared. Nothing is passed without a reason.',
      use: 'When all levels are kept anyway. Then the list of answers does the work of a stack.',
      views: { levels: { type: 'row', bars: true, label: 'levels' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ calls }) {
        const levels = [], out = []
        yield { at: 'begin', say: 'Keep the levels and the answers. Old answers say how far a jump may go.', levels: { cells: [] }, answers: { cells: [] } }
        for (const level of levelsOf(calls)) {
          const i = levels.push(level) - 1
          let j = i - 1
          out.push(null)
          while (j >= 0 && levels[j] <= level) {
            const far = out[j]
            yield { at: ['look', 'jump'], say: `${level}: the ${levels[j]} was not higher, and its answer is ${far}. So jump back over ${far === 1 ? 'this day' : `these ${far} days`}.`, vars: { i, j }, levels: { cells: levels, at: { i, j }, tone: { now: [i], pair: range(j - far + 1, j + 1), good: range(j + 1, i) } }, answers: { cells: out, tone: { pair: [j] } } }
            j -= far
          }
          out[i] = i - j
          yield { at: ['look', 'answer'], say: `${j < 0 ? (i ? `${level}: there are no more days, so nothing was higher.` : `${level} is the first level, nothing lies before it.`) : `${level}: the ${levels[j]} was higher and ends the row.`} That makes ${days(i - j)}.`, vars: { i, j }, levels: { cells: levels, at: { i, ...(j >= 0 ? { j } : {}) }, tone: { now: [i], good: range(j + 1, i), bad: j >= 0 ? [j] : [] } }, answers: { cells: out, tone: { good: [i] } } }
        }
        yield { at: [], say: 'Each day was the start of one jump at most.', levels: { cells: levels }, answers: { cells: out } }
        return out
      },
      code: {
        python: `
class RiverGauge:
    def __init__(self):
        self.levels = []                         #@ begin
        self.answers = []                        #@ begin

    def read(self, level):
        i = len(self.levels)
        j = i - 1
        while j >= 0 and self.levels[j] <= level:   #@ look
            j -= self.answers[j]                 #@ jump
        self.levels.append(level)
        self.answers.append(i - j)               #@ answer
        return i - j                             #@ answer
`,
        js: `
class RiverGauge {
  constructor() {
    this.levels = [];                            //@ begin
    this.answers = [];                           //@ begin
  }
  read(level) {
    const i = this.levels.length;
    let j = i - 1;
    while (j >= 0 && this.levels[j] <= level) {  //@ look
      j -= this.answers[j];                      //@ jump
    }
    this.levels.push(level);
    this.answers.push(i - j);                    //@ answer
    return i - j;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class RiverGauge {
  private final List<Integer> levels = new ArrayList<>();    //@ begin
  private final List<Integer> answers = new ArrayList<>();   //@ begin

  int read(int level) {
    int i = levels.size();
    int j = i - 1;
    while (j >= 0 && levels.get(j) <= level) {   //@ look
      j -= answers.get(j);                       //@ jump
    }
    levels.add(level);
    answers.add(i - j);                          //@ answer
    return i - j;                                //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RiverGauge {
  vector<int> levels;                            //@ begin
  vector<int> answers;                           //@ begin

 public:
  int read(int level) {
    int i = levels.size();
    int j = i - 1;
    while (j >= 0 && levels[j] <= level) {       //@ look
      j -= answers[j];                           //@ jump
    }
    levels.push_back(level);
    answers.push_back(i - j);                    //@ answer
    return i - j;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'stack-of-groups',
      name: 'Keep groups of days on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n readings in total. Each day puts one group on the stack, and each group is swallowed at most once. Only the groups that can still end a row are kept, a few dozen if the levels come by chance.',
      idea: [
        'When a level comes that is not lower than yesterday’s, yesterday will never end a row again: today stands in front of it and is at least as high. So only the number of its days has to be kept.',
        'Put groups on a stack, each with a level and a number of days. A new level starts with one day, its own. As long as the group on top is not higher, take it off and add its days. Then put the new group on top.',
        'The number of days in the new group is the answer.',
      ],
      right: 'The groups on the stack together hold all days, without a gap, and the level of a group is the highest in it, on its last day. From bottom to top the levels fall, because a group that is not higher is swallowed before the new one is laid down. So the swallowed groups are exactly the days that were not higher, back to the first higher one. That one stays on top and ends the row.',
      use: 'The usual way for readings that arrive one by one. What is no longer needed is thrown away, so the memory stays small in most cases.',
      views: { levels: { type: 'row', bars: true, label: 'levels, and the group of today' }, groups: { type: 'stack', label: 'groups: highest level × number of days' } },
      *steps({ calls }) {
        const levels = [], groups = [], out = []
        const cells = () => groups.map(([level, k]) => `${level} ×${k}`)
        yield { at: 'begin', say: 'No groups yet. Each group will keep its highest level and how many days it covers.', vars: {}, levels: { cells: [] }, groups: { cells: [] } }
        for (const level of levelsOf(calls)) {
          const i = levels.push(level) - 1
          let count = 1
          while (groups.length && groups.at(-1)[0] <= level) {
            const [low, k] = groups.at(-1)
            yield { at: ['look', 'swallow'], say: `${level} comes. The group on top with ${low} is not higher, so it is swallowed with its ${days(k)}: ${count} + ${k} = ${count + k}.`, vars: { days: count + k }, levels: { cells: levels, tone: { now: [i], pair: range(i - count - k + 1, i - count + 1), good: range(i - count + 1, i) } }, groups: { cells: cells(), tone: { pair: [groups.length - 1] } } }
            groups.pop()
            count += k
          }
          const over = groups.at(-1)
          groups.push([level, count])
          out.push(count)
          yield { at: ['look', 'lay'], say: `${over ? `The ${over[0]} on top is higher and stays.` : 'The stack is empty.'} ${level} goes on it with ${days(count)}, and that is the answer.`, vars: { days: count }, levels: { cells: levels, tone: { now: [i], good: range(i - count + 1, i), bad: over ? [i - count] : [] }, span: { group: [i - count + 1, i] } }, groups: { cells: cells(), tone: { now: [groups.length - 1], bad: over ? [groups.length - 2] : [] } } }
        }
        yield { at: [], say: `All ${levels.length === 1 ? 'is' : `${levels.length} days are`} answered. ${groups.length === 1 ? 'One group is left, and only its level can' : `${groups.length} groups are left, and only their levels can`} still end a row.`.replace('All is answered', 'The one day is answered'), vars: {}, levels: { cells: levels }, groups: { cells: cells() } }
        return out
      },
      code: {
        python: `
class RiverGauge:
    def __init__(self):
        self.groups = []                         #@ begin

    def read(self, level):
        days = 1
        while self.groups and self.groups[-1][0] <= level:   #@ look
            days += self.groups.pop()[1]         #@ swallow
        self.groups.append((level, days))        #@ lay
        return days                              #@ lay
`,
        js: `
class RiverGauge {
  constructor() {
    this.groups = [];                            //@ begin
  }
  read(level) {
    let days = 1;
    while (this.groups.length && this.groups.at(-1).level <= level) {   //@ look
      days += this.groups.pop().days;            //@ swallow
    }
    this.groups.push({ level, days });           //@ lay
    return days;                                 //@ lay
  }
}
`,
        java: `
import java.util.*;

class RiverGauge {
  private final Deque<int[]> groups = new ArrayDeque<>();   //@ begin

  int read(int level) {
    int days = 1;
    while (!groups.isEmpty() && groups.peek()[0] <= level) {   //@ look
      days += groups.pop()[1];                   //@ swallow
    }
    groups.push(new int[]{level, days});         //@ lay
    return days;                                 //@ lay
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class RiverGauge {
  vector<pair<int, int>> groups;                 //@ begin

 public:
  int read(int level) {
    int days = 1;
    while (!groups.empty() && groups.back().first <= level) {   //@ look
      days += groups.back().second;              //@ swallow
      groups.pop_back();                         //@ swallow
    }
    groups.push_back({level, days});             //@ lay
    return days;                                 //@ lay
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stops at an equal level',
      js: `
class RiverGauge {
  constructor() { this.groups = []; }
  read(level) {
    let days = 1;
    while (this.groups.length && this.groups.at(-1).level < level) days += this.groups.pop().days;
    this.groups.push({ level, days });
    return days;
  }
}
`,
    },
    {
      name: 'Forgets the days of the groups it swallows',
      js: `
class RiverGauge {
  constructor() { this.levels = []; }
  read(level) {
    let days = 1;
    while (this.levels.length && this.levels.at(-1) <= level) {
      this.levels.pop();
      days++;
    }
    this.levels.push(level);
    return days;
  }
}
`,
    },
    {
      name: 'Swallows one group only',
      js: `
class RiverGauge {
  constructor() { this.groups = []; }
  read(level) {
    let days = 1;
    if (this.groups.length && this.groups.at(-1).level <= level) days += this.groups.pop().days;
    this.groups.push({ level, days });
    return days;
  }
}
`,
    },
    {
      name: 'Counts all earlier days that were not higher',
      js: `
class RiverGauge {
  constructor() { this.count = new Int32Array(11001); }
  read(level) {
    this.count[level + 1000]++;
    let days = 0;
    for (let i = 0; i <= level + 1000; i++) days += this.count[i];
    return days;
  }
}
`,
    },
    {
      name: 'Goes back to the highest level of all',
      js: `
class RiverGauge {
  constructor() { this.day = 0; this.high = -Infinity; this.when = -1; }
  read(level) {
    const day = this.day++;
    if (level >= this.high) {
      this.high = level;
      this.when = day;
      return day + 1;
    }
    return day - this.when;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing days away with their levels', text: 'The level of a lower day is not needed any more, but the day itself is. The next high day has to count it. So each group carries the number of its days along.', wrong: 'Forgets the days of the groups it swallows', shows: reads([3, 4, 5]) },
    { title: 'Writing if instead of while', text: 'After one group is swallowed, the next one may be low enough as well. In a long dry time many groups pile up, and one flood takes them all.', wrong: 'Swallows one group only', shows: reads([9, 5, 2, 6]) },
    { title: 'Comparing with < instead of <=', text: 'The question is since when the river was not higher. A day with the same level was not higher, so it belongs to the row.', wrong: 'Stops at an equal level', shows: reads([40, 40]) },
    { title: 'Remembering only the highest level', text: 'One number is not enough. The highest level of all ends some rows, but between it and today there can be lower days that are still higher than today.', wrong: 'Goes back to the highest level of all', shows: reads([9, 4, 6, 1, 5]) },
  ],
  questions: [
    { q: 'Why is it fast although one reading may swallow thousands of groups?', a: 'Because these groups are gone afterwards. Each reading lays down one group, so over 200,000 readings at most 200,000 can be swallowed. One single morning can take long, but all mornings together are quick.' },
    { q: 'What do I change to ask for days that were really lower?', a: 'Only the comparison: `<` instead of `<=`. Then a day with the same level ends the row, and equal levels stay on the stack as groups of their own.' },
    { q: 'How do I also say on which day the river was last higher?', a: 'The group that stays on top after the swallowing is the one that ends the row, and it is higher. Store the number of its last day with it, or take today’s number and subtract the answer.' },
    { q: 'How much memory do I need?', a: 'In the worst case, when the water only falls, one group for each day. With levels by chance only a few stay, because each high day clears away what lies before it.' },
    { q: 'How is this different from the next larger value?', a: 'There each number looks ahead and has to wait for its answer. Here each one looks back, so the answer is there at once. The stack is the same, only the moment of reading off the answer is another one.' },
  ],
  related: ['next-larger-value-to-the-right', 'numbers-larger-than-all-to-the-right', 'average-of-the-last-k', 'groups-on-a-narrow-road', 'farthest-pair-that-does-not-fall'],
}
