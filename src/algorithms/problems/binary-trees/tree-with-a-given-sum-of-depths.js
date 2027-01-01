const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// Smallest and largest sum of n falling times.
const lowest = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += 31 - Math.clz32(i); return s }
const highest = (n) => (n * (n - 1)) / 2
// Who knocks over whom, when many[t] dominoes fall in second t. They are numbered in the order in which they fall.
function joined(many) {
  const before = [-1]
  let first = 0
  for (const count of many.slice(1)) { const start = before.length; for (let k = 0; k < count; k++) before.push(first + (k >> 1)); first = start }
  return before
}
// The picture of such a line-up: every domino shows the second in which it falls.
function drawn(before, cells) {
  const kids = before.map(() => [null, null]), second = [0]
  before.forEach((up, i) => { if (i) { kids[up][kids[up][0] === null ? 0 : 1] = i; second[i] = second[up] + 1 } })
  return { cells: cells ?? second, kids, root: 0 }
}
const times = (n) => `${n} ${n === 1 ? 'second' : 'seconds'}`

export default {
  rank: 12020,
  title: 'Tree with a given sum of depths',
  also: ['construct a binary tree with given sum of depths', 'total path length', 'internal path length', 'build a tree with an exact depth sum'],
  level: 'hard',
  sections: ['greedy'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['tree', 'greedy', 'maths'],
  topics: ['trees'],
  about: 'Every falling domino knocks over at most two more. Line them up so that all falling times add up to a given sum.',

  task: [
    'For a show you line up `n` dominoes, numbered from 0. Domino 0 is pushed in second 0. Every domino that falls can knock over **at most two others**, and those fall one second later. In the end all of them have to lie down.',
    'Add up the seconds in which the dominoes fall. This sum has to be exactly `seconds`.',
    'Return a list `before` with n entries: `before[i]` is the number of the domino that knocks over domino i, and `before[0]` is -1. If several line-ups fit, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'lineUp',
    takes: {
      n: { type: 'int', label: 'Dominoes', min: 1, max: 100000, most: 9 },
      seconds: { type: 'long', label: 'Sum of all falling times', min: 0, max: 10000000000, most: 40 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 7, seconds: 12 }, out: [-1, 0, 0, 1, 1, 3, 3], why: 'Domino 0 knocks over 1 and 2, domino 1 then 3 and 4, and domino 3 then 5 and 6. They fall in the seconds 0, 1, 1, 2, 2, 3, 3, and that makes 12.' },
    { in: { n: 5, seconds: 5 }, out: [], why: 'Even if each one falls as early as possible, the seconds are 0, 1, 1, 2, 2. That is 6, so 5 cannot be reached.' },
    { in: { n: 4, seconds: 6 }, out: [-1, 0, 1, 2], why: 'One long line: 0 + 1 + 2 + 3 is 6.' },
  ],
  same(got, want, { n, seconds }) {
    if (seconds < lowest(n) || seconds > highest(n)) return Array.isArray(got) && got.length === 0
    if (!Array.isArray(got) || got.length !== n || got[0] !== -1) return false
    const next = Array.from({ length: n }, () => [])
    for (let i = 1; i < n; i++) { if (!Number.isInteger(got[i]) || got[i] < 0 || got[i] >= n || next[got[i]].push(i) > 2) return false }
    let total = 0, fallen = 0
    for (let row = [0], t = 0; row.length; t++) { total += t * row.length; fallen += row.length; row = row.flatMap((i) => next[i]) }
    return fallen === n && total === seconds
  },
  limits: [
    { is: '1 to 100,000 dominoes', so: 'Nobody can try out all line-ups: with 20 dominoes there are over six billion shapes already. Moving each one second by second is too slow as well.' },
    { is: 'A sum from 0 to 10,000,000,000', so: 'One line of 100,000 dominoes has the sum 4,999,950,000. That does not fit into 32 bits, so use a 64-bit number in Java and C++.' },
  ],
  hints: [
    'How must the dominoes stand for the largest sum, and how for the smallest one? What is not between these two is impossible.',
    'Begin with one long line. Take only the last domino and let it fall a second earlier. What happens to the sum, and when is there no place for it?',
    'You need not go second by second. Which seconds have a free place, and how far may the last domino jump so that the sum does not get too small?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'each domino with its second' }, row: { type: 'row', label: 'how many fall in second 0, 1, 2 …' } },
    *steps() {
      const draw = (many, say, tone, extra) => ({ say, tree: { ...drawn(joined(many)), tone }, row: { cells: extra ?? many, tone: {} } })
      yield draw([1, 2, 2, 2], 'Seven dominoes. The first one falls in second 0 and knocks over two, which fall in second 1.', { now: [0], pair: [1, 2] })
      yield draw([1, 2, 2, 2], 'Here only one of them goes on. A domino may knock over two others, one or none.', { now: [1], pair: [3, 4], kept: [2] })
      yield draw([1, 2, 2, 2], '0 + 1 + 1 + 2 + 2 + 3 + 3 is 12, as asked. So this line-up is a right answer.', { good: range(0, 7) })
      yield draw([1, 2, 4], 'This one is over sooner, and its sum is only 10. No line-up of seven has less.', { kept: range(0, 7) })
      yield { say: 'Three at once are not allowed. This sum would be 12 too, but it does not count.', tree: { cells: [0, 1, 1, 1, 2, 3, 4], kids: [[1, 2, 3], [4], [], [], [5], [6], []], root: 0, tone: { now: [0], bad: [1, 2, 3] } }, row: { cells: [1, 3, 1, 1, 1], tone: { bad: [1] } } }
    },
  },
  hidden: [
    { name: 'One domino', in: { n: 1, seconds: 0 }, breaks: 'Counting the first second as 1. The only domino falls in second 0, and the sum is 0.', catches: ['Counts from second 1'] },
    { name: 'One domino, one second', in: { n: 1, seconds: 1 }, breaks: 'Returning a line-up for every sum. With a single domino the sum is always 0.' },
    { name: 'As early as possible', in: { n: 6, seconds: 8 }, breaks: 'Letting a domino knock over a third one. Here second 1 has only two places and second 2 the other three.', catches: ['Lets one knock over three'] },
    { name: 'Nobody can fall that early', in: { n: 6, seconds: 7 }, breaks: 'Returning the line-up with the smallest sum when even that is too large. It has 8.', catches: ['Takes the earliest line-up if the sum is too small', 'Lets one knock over three'] },
    { name: 'One line', in: { n: 5, seconds: 10 }, breaks: 'Always knocking over two. Only one line of five reaches this sum.' },
    { name: 'One more than a line', in: { n: 5, seconds: 11 }, breaks: 'Forgetting that there is a largest sum. Nobody can fall later than in second 4.' },
    { name: 'One less than a line', in: { n: 5, seconds: 9 }, breaks: 'Moving the last domino as far forward as possible. It may fall just one second earlier here.', catches: ['Always jumps to the first free second'] },
    { name: 'Two long jumps and a short one', in: { n: 8, seconds: 17 }, breaks: 'Giving up when a whole jump is too far. After the first two only 1 second is left to save.', catches: ['Always jumps to the first free second'] },
    { name: 'Largest sum there is', in: { n: 100000, seconds: 10000000000 }, want: () => [], breaks: 'Starting to build before looking at the largest sum. Even one line of 100,000 has only half of it.' },
    { name: 'Largest size, smallest sum', size: 100000, make: (r, n) => ({ n, seconds: lowest(n) }), breaks: 'Moving every domino second by second. Together that is almost 5 billion seconds to save.', catches: ['second-by-second', 'Lets one knock over three', 'Adds up in 32 bits'] },
    { name: 'Largest size, one too few', size: 100000, make: (r, n) => ({ n, seconds: lowest(n) - 1 }), want: () => [], breaks: 'Searching for a line-up that does not exist. Each second is full, and the sum is still one too large.', catches: ['second-by-second', 'Takes the earliest line-up if the sum is too small'] },
    { name: 'Largest size, one line', size: 100000, make: (r, n) => ({ n, seconds: highest(n) }), breaks: 'Adding up in 32 bits. The sum is 4,999,950,000, and a number of 32 bits ends at 2,147,483,647.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ n, seconds: r.int(lowest(n), Math.min(highest(n), lowest(n) * 20)) }), breaks: 'Small mistakes when the last jump ends between two seconds that are in use.', catches: ['second-by-second', 'Always jumps to the first free second', 'Adds up in 32 bits'] },
  ],
  random(r, n) {
    const many = n ?? r.int(1, 9), low = lowest(many), high = highest(many)
    return { n: many, seconds: n || r.chance(0.85) ? r.int(low, high) : Math.max(0, r.pick([low - 1, low - 2, high + 1, high + 2])) }
  },
  worst: (n) => ({ n, seconds: lowest(n) }),

  approaches: [
    {
      id: 'second-by-second',
      name: 'Move the last one second by second',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Every step saves one second. From one line of 100,000 dominoes down to the smallest sum there are almost 5 billion seconds to save.',
      idea: [
        'Put all dominoes into one line. Then one falls in each second, and no other line-up has a larger sum. If even that is too small, there is no answer.',
        'Now take the domino that falls last and let it fall one second earlier, then one more, and so on. Each time the sum gets smaller by exactly 1. It can go on as long as the second before has a free place: there fall at most twice as many as in the one before that. If it cannot move any further, take the domino that is the last one now.',
      ],
      right: 'The sum goes down in steps of 1, so it cannot jump over the wanted number. The steps end only when no domino can fall earlier: then second 1 has two, second 2 has four and so on, and that is the smallest sum there is. So every number between the smallest and the largest sum is met on the way, and no other one is possible.',
      use: 'To see that no sum in between is missing. For a small show it is also quick enough.',
      views: { tree: { type: 'tree', label: 'each domino with its second' }, many: { type: 'row', label: 'how many fall in second 0, 1, 2 …' } },
      *steps({ n, seconds }) {
        const many = Array(n).fill(1)
        let total = highest(n), last = n - 1
        const index = (t) => many.slice(0, t + 1).reduce((a, b) => a + b, 0) - 1
        const draw = (at, say, tone, row = {}) => ({ at, say, vars: { total, seconds }, tree: { ...drawn(joined(many)), tone }, many: { cells: [...many], tone: row } })
        if (seconds > total) { yield draw(['line', 'large'], `One line has the sum ${total}, and no line-up has more. So ${seconds} is impossible.`, { bad: range(0, n) }); return [] }
        yield draw('line', `One line of ${n}: the sum is ${total}. ${total === seconds ? 'That is the wanted one.' : `${times(total - seconds)} too many.`}`, { now: [n - 1] })
        while (total > seconds) {
          let goal = last
          while (total > seconds && goal > 1 && many[goal - 1] < 2 * many[goal - 2]) {
            many[goal]--; many[goal - 1]++; goal--; total--
            yield draw('earlier', `The last one falls in second ${goal} now, 1 earlier. The sum is ${total}${total === seconds ? ', as wanted' : ''}.`, { now: [index(goal)] }, { now: [goal] })
          }
          if (goal === last) { yield draw('small', `The last one has no free place before it, and the sum is still ${total}. So ${seconds} is too small.`, { bad: [index(last)] }, { bad: [goal] }); return [] }
          last--
          if (total > seconds) yield draw('next', `${goal === 1 ? 'In second 0 only the first one falls' : `Second ${goal - 1} is full`}, so it stays. Now the last one is the one in second ${last}.`, { now: [index(last)], kept: [index(goal)] }, { now: [last], kept: [goal] })
        }
        const before = joined(many)
        yield { ...draw('join', 'Number them in the order in which they fall, and let each one knock over the next two that are free.', { good: range(0, n) }), tree: { ...drawn(before, range(0, n)), tone: { good: range(0, n) } } }
        return before
      },
      code: {
        python: `
def line_up(n, seconds):
    many = [1] * n                                                   #@ line
    total, last = n * (n - 1) // 2, n - 1                            #@ line
    if seconds > total:
        return []                                                    #@ large
    while total > seconds:
        goal = last
        while total > seconds and goal > 1 and many[goal - 1] < 2 * many[goal - 2]:
            many[goal] -= 1                                          #@ earlier
            many[goal - 1] += 1                                      #@ earlier
            goal -= 1                                                #@ earlier
            total -= 1                                               #@ earlier
        if goal == last:
            return []                                                #@ small
        last -= 1                                                    #@ next
    before, first = [-1], 0
    for count in many[1:]:
        start = len(before)
        for k in range(count):
            before.append(first + k // 2)                            #@ join
        first = start
    return before
`,
        js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);                                 //@ line
  let total = (n * (n - 1)) / 2, last = n - 1;                       //@ line
  if (seconds > total) return [];                                    //@ large
  while (total > seconds) {
    let goal = last;
    while (total > seconds && goal > 1 && many[goal - 1] < 2 * many[goal - 2]) {
      many[goal]--;                                                  //@ earlier
      many[goal - 1]++;                                              //@ earlier
      goal--;                                                        //@ earlier
      total--;                                                       //@ earlier
    }
    if (goal === last) return [];                                    //@ small
    last--;                                                          //@ next
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) {
      before.push(first + (k >> 1));                                 //@ join
    }
    first = start;
  }
  return before;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lineUp(int n, long seconds) {
    int[] many = new int[n];
    Arrays.fill(many, 1);                                            //@ line
    long total = (long) n * (n - 1) / 2;                             //@ line
    int last = n - 1;                                                //@ line
    if (seconds > total) return new int[0];                          //@ large
    while (total > seconds) {
      int goal = last;
      while (total > seconds && goal > 1 && many[goal - 1] < 2 * many[goal - 2]) {
        many[goal]--;                                                //@ earlier
        many[goal - 1]++;                                            //@ earlier
        goal--;                                                      //@ earlier
        total--;                                                     //@ earlier
      }
      if (goal == last) return new int[0];                           //@ small
      last--;                                                        //@ next
    }
    int[] before = new int[n];
    before[0] = -1;
    int first = 0, next = 1;
    for (int t = 1; t < n; t++) {
      int start = next;
      for (int k = 0; k < many[t]; k++) {
        before[next++] = first + k / 2;                              //@ join
      }
      first = start;
    }
    return before;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lineUp(int n, long long seconds) {
  vector<int> many(n, 1);                                            //@ line
  long long total = (long long)n * (n - 1) / 2;                      //@ line
  int last = n - 1;                                                  //@ line
  if (seconds > total) return {};                                    //@ large
  while (total > seconds) {
    int goal = last;
    while (total > seconds && goal > 1 && many[goal - 1] < 2 * many[goal - 2]) {
      many[goal]--;                                                  //@ earlier
      many[goal - 1]++;                                              //@ earlier
      goal--;                                                        //@ earlier
      total--;                                                       //@ earlier
    }
    if (goal == last) return {};                                     //@ small
    last--;                                                          //@ next
  }
  vector<int> before = {-1};
  int first = 0;
  for (int t = 1; t < n; t++) {
    int start = before.size();
    for (int k = 0; k < many[t]; k++) {
      before.push_back(first + k / 2);                               //@ join
    }
    first = start;
  }
  return before;
}
`,
      },
    },
    {
      id: 'share-with-two',
      name: 'Share dominoes and seconds between two',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each domino you count up to the size of the smaller of its two groups. A domino is in the smaller group at most 16 times, so that makes at most 16 counts for each of them.',
      idea: [
        'Look at it from the first domino. It knocks over two others, and each of these brings down a group of its own. All n − 1 others fall at least one second later than the first. Take these n − 1 seconds away, and the rest is shared between two smaller shows that begin in second 0 again.',
        'For m dominoes you know the smallest sum `low[m]` and the largest one, m(m − 1)/2. Let the first group be empty and make it larger one by one, until both groups together can get down to the rest. Then give the first group as few seconds as the second one allows, and do the same with both groups.',
      ],
      right: 'The steps of the first way show that a group of m dominoes can have every sum from `low[m]` to m(m − 1)/2. So two groups can have every sum from the two smallest to the two largest ones together. If one domino changes to the first group, the new largest sum is at most 1 below the old smallest one, so no number lies in a gap. With two halves you reach the smallest sum of all, so a fitting size is always found.',
      use: 'When each part of a tree gets a task of its own, with a number to share out. The pattern also works for trees with other rules, if you know which sums a part can have.',
      views: { tree: { type: 'tree', label: 'below: dominoes in the group, their seconds' } },
      *steps({ n, seconds }) {
        const low = [0, 0]
        for (let m = 2; m <= n; m++) low.push(low[m - 1] + 31 - Math.clz32(m))
        const before = Array(n).fill(-1), notes = { 0: `${n}, ${seconds}` }, pile = [[0, n, seconds]], done = [], ready = [0]
        let next = 1
        const draw = (at, say, tone) => { const kids = range(0, next).map(() => [null, null]); range(1, next).forEach((i) => { const k = kids[before[i]]; k[k[0] === null ? 0 : 1] = i }); return { at, say, vars: {}, tree: { cells: range(0, next), kids, root: 0, tone, notes: { ...notes } } } }
        if (seconds < low[n] || seconds > highest(n)) { yield draw(['table', 'none'], `${n} dominoes can have every sum from ${low[n]} to ${highest(n)}. ${seconds} is not among them.`, { bad: [0] }); return [] }
        yield draw('table', `${n} dominoes can have every sum from ${low[n]} to ${highest(n)}. So ${seconds} is possible.`, { now: [0] })
        while (pile.length) {
          const [me, count, sum] = pile.pop(), others = count - 1, rest = sum - others
          let a = 0
          while (low[a] + low[others - a] > rest) a++
          const b = others - a, forA = Math.max(low[a], rest - highest(b)), parts = [[a, forA], [b, rest - forA]].filter(([c]) => c)
          done.push(me)
          if (!others) { notes[me] = ''; continue }
          const fresh = []
          for (const [c, s] of parts) { before[next] = me; notes[next] = `${c}, ${s}`; pile.push([next, c, s]); fresh.push(next); ready.push(next); next++ }
          notes[me] = ''
          yield draw(['take', ...(a ? ['more'] : []), 'hang'], `${me} starts a group of ${count} with ${sum}. The ${others === 1 ? 'other one takes 1 second' : `${others} others take ${others} seconds`} off, ${rest} ${rest === 1 ? 'is' : 'are'} left. ${parts.length === 2 ? `Groups: ${parts[0][0]} with ${parts[0][1]}, ${parts[1][0]} with ${parts[1][1]}.` : `All go into one group of ${b}.`}`, { now: [me], pair: fresh })
        }
        yield draw('end', 'Every group is down to one domino. Each of them knows who knocks it over.', { good: range(0, n) })
        return before
      },
      code: {
        python: `
def line_up(n, seconds):
    low = [0, 0]                                             #@ table
    for m in range(2, n + 1):
        low.append(low[-1] + m.bit_length() - 1)             #@ table
    if seconds < low[n] or seconds > n * (n - 1) // 2:
        return []                                            #@ none
    before, free, pile = [-1] * n, 1, [(0, n, seconds)]
    while pile:
        me, count, total = pile.pop()                        #@ take
        others, rest = count - 1, total - (count - 1)        #@ take
        a = 0
        while low[a] + low[others - a] > rest:
            a += 1                                           #@ more
        b = others - a
        part = max(low[a], rest - b * (b - 1) // 2)
        for size, share in ((a, part), (b, rest - part)):
            if size > 0:
                before[free] = me                            #@ hang
                pile.append((free, size, share))             #@ hang
                free += 1                                    #@ hang
    return before                                            #@ end
`,
        js: `
function lineUp(n, seconds) {
  const low = [0, 0];                                        //@ table
  for (let m = 2; m <= n; m++) {
    low.push(low[m - 1] + 31 - Math.clz32(m));               //@ table
  }
  if (seconds < low[n] || seconds > (n * (n - 1)) / 2) return []; //@ none
  const before = new Array(n).fill(-1), pile = [[0, n, seconds]];
  let free = 1;
  while (pile.length > 0) {
    const [me, count, total] = pile.pop();                   //@ take
    const others = count - 1, rest = total - others;         //@ take
    let a = 0;
    while (low[a] + low[others - a] > rest) a++;             //@ more
    const b = others - a, part = Math.max(low[a], rest - (b * (b - 1)) / 2);
    for (const [size, share] of [[a, part], [b, rest - part]]) {
      if (size === 0) continue;
      before[free] = me;                                     //@ hang
      pile.push([free, size, share]);                        //@ hang
      free++;                                                //@ hang
    }
  }
  return before;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lineUp(int n, long seconds) {
    long[] low = new long[n + 1];                            //@ table
    for (int m = 2; m <= n; m++) {
      low[m] = low[m - 1] + 31 - Integer.numberOfLeadingZeros(m); //@ table
    }
    if (seconds < low[n] || seconds > (long) n * (n - 1) / 2) return new int[0]; //@ none
    int[] before = new int[n];
    before[0] = -1;
    Deque<long[]> pile = new ArrayDeque<>();
    pile.push(new long[] {0, n, seconds});
    int free = 1;
    while (!pile.isEmpty()) {
      long[] group = pile.pop();                             //@ take
      int others = (int) group[1] - 1, a = 0;                //@ take
      long rest = group[2] - others;                         //@ take
      while (low[a] + low[others - a] > rest) a++;           //@ more
      int b = others - a;
      long part = Math.max(low[a], rest - (long) b * (b - 1) / 2);
      for (long[] next : new long[][] {{a, part}, {b, rest - part}}) {
        if (next[0] == 0) continue;
        before[free] = (int) group[0];                       //@ hang
        pile.push(new long[] {free, next[0], next[1]});      //@ hang
        free++;                                              //@ hang
      }
    }
    return before;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

vector<int> lineUp(int n, long long seconds) {
  vector<long long> low(n + 1, 0);                           //@ table
  for (int m = 2; m <= n; m++) {
    low[m] = low[m - 1] + 31 - __builtin_clz(m);             //@ table
  }
  if (seconds < low[n] || seconds > (long long)n * (n - 1) / 2) return {}; //@ none
  vector<int> before(n, -1);
  vector<array<long long, 3>> pile = {{0, n, seconds}};
  int free = 1;
  while (!pile.empty()) {
    auto [me, count, total] = pile.back();                   //@ take
    pile.pop_back();
    long long others = count - 1, rest = total - others, a = 0; //@ take
    while (low[a] + low[others - a] > rest) a++;             //@ more
    long long b = others - a, part = max(low[a], rest - b * (b - 1) / 2);
    for (array<long long, 2> next : {array<long long, 2>{a, part}, {b, rest - part}}) {
      if (next[0] == 0) continue;
      before[free] = me;                                     //@ hang
      pile.push_back({free, next[0], next[1]});              //@ hang
      free++;                                                //@ hang
    }
  }
  return before;                                             //@ end
}
`,
      },
    },
    {
      id: 'jump',
      name: 'Let the last domino jump',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each domino jumps at most once. The first free second only moves forward, by 16 at the most. At the end every domino is joined once to the one that knocks it over.',
      idea: [
        'Begin with one long line again. Only the number of dominoes in each second counts, `many`. Who knocks over whom can wait until the end.',
        'The last domino need not go second by second. It can go straight to the first second with a free place. **Between there and the end one domino falls in each second, so there is room for a second one everywhere.** If the whole jump would save too much, let it stop earlier, just where the sum is right.',
      ],
      right: 'A domino that falls alone can knock over two, and only one of them is there. So every second behind the first free one takes the jumping domino, and a jump can save any number from 1 up to its full length. So the last jump hits the sum exactly. If the first free second is not before the last domino, nobody can fall earlier. Then the sum is the smallest one, and a smaller one is impossible.',
      use: 'When many small steps in one direction can be taken at once. Ask how far the next thing can go before the rule or the goal stops it.',
      views: { tree: { type: 'tree', label: 'each domino with its second' }, many: { type: 'row', label: 'how many fall in second 0, 1, 2 …' } },
      *steps({ n, seconds }) {
        const many = Array(n).fill(1)
        let total = highest(n), free = 1
        const index = (t) => many.slice(0, t + 1).reduce((a, b) => a + b, 0) - 1
        const draw = (at, say, vars, tone, row = {}) => ({ at, say, vars, tree: { ...drawn(joined(many)), tone }, many: { cells: [...many], tone: row } })
        if (seconds > total) { yield draw(['line', 'large'], `One line has the sum ${total}, the largest there is. ${seconds} is too much.`, { total }, { bad: range(0, n) }); return [] }
        yield draw('line', `One line of ${n} has the sum ${total}. ${total === seconds ? 'It is the wanted one already.' : `Wanted is ${seconds}, so save ${times(total - seconds)}.`}`, { total }, { now: [n - 1] })
        for (let last = n - 1; total > seconds; last--) {
          const was = free
          while (many[free] === 2 * many[free - 1]) free++
          const moved = free > was ? ['free'] : []
          if (free >= last) { yield draw([...moved, 'small'], `All seconds are full up to the last one, and the sum is still ${total}. Nobody can fall earlier, so ${seconds} is impossible.`, { total, last, free }, { bad: range(0, n) }); return [] }
          const open = range(free, last), need = total - seconds
          yield draw(['check', ...moved], `The last one falls in second ${last}. ${times(need)[0].toUpperCase()}${times(need).slice(1)} have to go.${free > was ? ` Second ${was} is full.` : ''} The first free place is in second ${free}, ${last - free} earlier.`.replace('1 second have', '1 second has'), { last, free }, { now: [index(last)] }, { now: [last], pair: open })
          const goal = Math.max(free, last - need)
          many[last]--; many[goal]++; total -= last - goal
          yield draw(['goal', 'move'], goal === free ? `It jumps all the way to second ${goal}. The sum is ${total}${total === seconds ? ', as wanted' : ''}.` : `A full jump would save too much. It stops in second ${goal}, where the sum is ${total}.`, { total, last, goal }, { good: [index(goal)] }, { good: [goal] })
        }
        const before = joined(many)
        yield { ...draw('join', 'Number them in the order in which they fall. Each one knocks over the next two that are free.', { total }, { good: range(0, n) }), tree: { ...drawn(before, range(0, n)), tone: { good: range(0, n) } } }
        return before
      },
      code: {
        python: `
def line_up(n, seconds):
    many = [1] * n                                           #@ line
    total, last, free = n * (n - 1) // 2, n - 1, 1           #@ line
    if seconds > total:
        return []                                            #@ large
    while total > seconds:                                   #@ check
        while many[free] == 2 * many[free - 1]:
            free += 1                                        #@ free
        if free >= last:
            return []                                        #@ small
        goal = max(free, last - (total - seconds))           #@ goal
        many[last] -= 1                                      #@ move
        many[goal] += 1                                      #@ move
        total -= last - goal                                 #@ move
        last -= 1
    before, first = [-1], 0
    for count in many[1:]:
        start = len(before)
        for k in range(count):
            before.append(first + k // 2)                    #@ join
        first = start
    return before
`,
        js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);                         //@ line
  let total = (n * (n - 1)) / 2, last = n - 1, free = 1;     //@ line
  if (seconds > total) return [];                            //@ large
  while (total > seconds) {                                  //@ check
    while (many[free] === 2 * many[free - 1]) free++;        //@ free
    if (free >= last) return [];                             //@ small
    const goal = Math.max(free, last - (total - seconds));   //@ goal
    many[last]--;                                            //@ move
    many[goal]++;                                            //@ move
    total -= last - goal;                                    //@ move
    last--;
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) {
      before.push(first + (k >> 1));                         //@ join
    }
    first = start;
  }
  return before;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lineUp(int n, long seconds) {
    int[] many = new int[n];
    Arrays.fill(many, 1);                                    //@ line
    long total = (long) n * (n - 1) / 2;                     //@ line
    int last = n - 1, free = 1;                              //@ line
    if (seconds > total) return new int[0];                  //@ large
    while (total > seconds) {                                //@ check
      while (many[free] == 2 * many[free - 1]) free++;       //@ free
      if (free >= last) return new int[0];                   //@ small
      int goal = (int) Math.max(free, last - (total - seconds)); //@ goal
      many[last]--;                                          //@ move
      many[goal]++;                                          //@ move
      total -= last - goal;                                  //@ move
      last--;
    }
    int[] before = new int[n];
    before[0] = -1;
    int first = 0, next = 1;
    for (int t = 1; t < n; t++) {
      int start = next;
      for (int k = 0; k < many[t]; k++) {
        before[next++] = first + k / 2;                      //@ join
      }
      first = start;
    }
    return before;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> lineUp(int n, long long seconds) {
  vector<int> many(n, 1);                                    //@ line
  long long total = (long long)n * (n - 1) / 2;              //@ line
  int last = n - 1, free = 1;                                //@ line
  if (seconds > total) return {};                            //@ large
  while (total > seconds) {                                  //@ check
    while (many[free] == 2 * many[free - 1]) free++;         //@ free
    if (free >= last) return {};                             //@ small
    int goal = max<long long>(free, last - (total - seconds)); //@ goal
    many[last]--;                                            //@ move
    many[goal]++;                                            //@ move
    total -= last - goal;                                    //@ move
    last--;
  }
  vector<int> before = {-1};
  int first = 0;
  for (int t = 1; t < n; t++) {
    int start = before.size();
    for (int k = 0; k < many[t]; k++) {
      before.push_back(first + k / 2);                       //@ join
    }
    first = start;
  }
  return before;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets one knock over three',
      js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);
  let total = (n * (n - 1)) / 2;
  if (seconds > total) return [];
  for (let last = n - 1; total > seconds; last--) {
    if (last <= 1) return [];
    const goal = Math.max(1, last - (total - seconds));
    many[last]--; many[goal]++;
    total -= last - goal;
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length, above = many[t - 1];
    for (let k = 0; k < many[t]; k++) before.push(first + Math.min(above - 1, k >> 1));
    first = start;
  }
  return before;
}
`,
    },
    {
      name: 'Always jumps to the first free second',
      js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);
  let total = (n * (n - 1)) / 2, free = 1;
  for (let last = n - 1; total > seconds; last--) {
    while (many[free] === 2 * many[free - 1]) free++;
    if (free >= last) return [];
    many[last]--; many[free]++;
    total -= last - free;
  }
  if (total !== seconds) return [];
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) before.push(first + (k >> 1));
    first = start;
  }
  return before;
}
`,
    },
    {
      name: 'Takes the earliest line-up if the sum is too small',
      js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);
  let total = (n * (n - 1)) / 2, free = 1;
  if (seconds > total) return [];
  for (let last = n - 1; total > seconds; last--) {
    while (many[free] === 2 * many[free - 1]) free++;
    if (free >= last) break;
    const goal = Math.max(free, last - (total - seconds));
    many[last]--; many[goal]++;
    total -= last - goal;
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) before.push(first + (k >> 1));
    first = start;
  }
  return before;
}
`,
    },
    {
      name: 'Counts from second 1',
      js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);
  let total = (n * (n + 1)) / 2, free = 1;
  if (seconds > total) return [];
  for (let last = n - 1; total > seconds; last--) {
    while (many[free] === 2 * many[free - 1]) free++;
    if (free >= last) return [];
    const goal = Math.max(free, last - (total - seconds));
    many[last]--; many[goal]++;
    total -= last - goal;
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) before.push(first + (k >> 1));
    first = start;
  }
  return before;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function lineUp(n, seconds) {
  const many = new Array(n).fill(1);
  let total = (Math.imul(n, n - 1) / 2) | 0, free = 1;
  if (seconds > total) return [];
  for (let last = n - 1; total > seconds; last--) {
    while (many[free] === 2 * many[free - 1]) free++;
    if (free >= last) return [];
    const goal = Math.max(free, last - (total - seconds));
    many[last]--; many[goal]++;
    total -= last - goal;
  }
  const before = [-1];
  let first = 0;
  for (let t = 1; t < n; t++) {
    const start = before.length;
    for (let k = 0; k < many[t]; k++) before.push(first + (k >> 1));
    first = start;
  }
  return before;
}
`,
    },
  ],
  mistakes: [
    { title: 'Three in one go', text: 'Second 1 looks like the best place for everybody, because it saves most. But only two dominoes fit there, four in second 2 and eight in second 3.', wrong: 'Lets one knock over three', shows: { n: 8, seconds: 13 } },
    { title: 'Always jumping the whole way', text: 'The last jump is usually shorter than possible. If you allow only whole jumps, the sum drops below the wanted one, and you report that no line-up exists.', wrong: 'Always jumps to the first free second', shows: { n: 4, seconds: 5 } },
    { title: 'Not checking the lower end', text: 'There is a smallest sum as well. When no place before the last domino is free and the sum is still too large, the answer is the empty list.', wrong: 'Takes the earliest line-up if the sum is too small', shows: { n: 3, seconds: 1 } },
    { title: 'A sum that leaves 32 bits', text: 'With 65,537 dominoes in one line the sum passes the largest 32-bit number, and the product n(n − 1) does so from 46,342 on. In Java and C++ turn n into a 64-bit number before you multiply.' },
  ],
  questions: [
    { q: 'What is the smallest possible sum?', a: 'Two dominoes fall in second 1, four in second 2, eight in second 3, until all are used. For 100,000 dominoes that is 1,468,946. In a binary tree this is the sum of all depths, and the tree is as flat as possible.' },
    { q: 'Is the answer unique?', a: 'Hardly ever. Even one long line can be numbered in several ways, and most sums belong to many shapes. Every line-up that keeps the rules is accepted.' },
    { q: 'What if each domino may knock over three others?', a: 'Then the seconds have 3, 9 and 27 places. Only the line that asks whether a second is full changes, and the joining at the end. All sums between the smallest and the largest one are possible here too.' },
    { q: 'Why count only how many fall in each second?', a: 'The sum depends on nothing else. And if no second has more than twice as many as the one before, you can always join them at the end: the first two belong to the first domino, the next two to the second one.' },
  ],
  related: ['height-from-a-list-of-parents', 'count-the-nodes-of-a-full-tree', 'the-k-th-tree-of-all-shapes'],
}
