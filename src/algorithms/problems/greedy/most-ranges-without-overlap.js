const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const span = ([a, b]) => `${a} to ${b}`

export default {
  rank: 95,
  title: 'Most ranges without overlap',
  known: ['activity selection', 'interval scheduling'],
  also: ['maximum number of non-overlapping intervals', 'unweighted interval scheduling'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting', 'dynamic programming'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'One hall, many requests for it, each with a beginning and an end. Accept as many as possible so that no two overlap.',

  task: [
    'A hall can be used by one group at a time. Every group has asked for a fixed time: `ranges` holds a pair `[from, to]` for each of them, with `from < to`.',
    'Return the largest number of requests that can be accepted so that no two of them overlap. A group may begin at the very moment when another one ends. Only the number of accepted groups counts, not how long they stay.',
  ],
  call: {
    name: 'mostRanges',
    takes: { ranges: { type: 'int[][]', label: 'Requests', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 } },
    gives: 'int',
    valid({ ranges }) {
      const odd = ranges.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no request. Write two numbers, the beginning before the end.`
    },
  },
  examples: [
    { in: { ranges: [[0, 11], [4, 6], [1, 5], [7, 13], [5, 9], [12, 15], [9, 14]] }, out: 3, why: '1 to 5, 5 to 9 and 9 to 14 follow each other without a gap. Four do not fit in any way.' },
    { in: { ranges: [[1, 6], [5, 8], [7, 12]] }, out: 2, why: 'The short one in the middle gets in the way of both others. Without it two fit.' },
    { in: { ranges: [[3, 9], [2, 8], [4, 10]] }, out: 1, why: 'Every two of them overlap, so only one can be accepted.' },
  ],
  limits: [
    { is: '0 to 20,000 requests', so: 'Even with 50 of them there are more than a million billion selections. Trying them all is out of the question.' },
    { is: 'Each time between 0 and 1,000,000', so: 'Whole numbers. Two requests can have the same end, then either of them may come first.' },
  ],
  hints: [
    'It is about how many, not how long. What do you lose if you accept a very long request early?',
    'Look at the first group in a good plan. The sooner it leaves, the more time remains. Does anything else about it matter for the rest?',
    'So go through the requests by their ends. When may the next one be accepted, and what do you have to remember for that?',
  ],
  asks: {
    views: { ranges: { type: 'intervals', label: 'requests' } },
    *steps({ ranges }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, ranges: { bars: ranges, tone } })
      yield draw('Seven groups want the same hall. Each bar shows from when to when.')
      yield draw('0 to 11 and 4 to 6 overlap. At most one of the two can be accepted.', { bad: [0, 1] })
      yield draw('1 to 5 and 5 to 9 only touch. That is allowed: one group leaves, the next one comes.', { good: [2, 4] })
      yield draw('0 to 11 with 12 to 15 fills the hall for 14 hours. That does not count, it is only two groups.', { bad: [0, 5] }, { groups: 2 })
      yield draw('1 to 5, 5 to 9 and 9 to 14 are three groups, and no selection has four.', { good: [2, 4, 6] }, { groups: 3 })
      yield draw('Asked for is this number, 3. With 12 to 15 as the last group it would be three as well.', { good: [2, 4, 5] }, { groups: 3 })
    },
  },
  cases: [
    { name: 'No request', in: { ranges: [] } },
    { name: 'One request', in: { ranges: [[2, 7]] } },
    { name: 'A long one that begins first', in: { ranges: [[0, 20], [1, 3], [4, 6], [7, 9]] } },
    { name: 'A short one between two others', in: { ranges: [[0, 10], [9, 11], [10, 20]] } },
    { name: 'All one after another', in: { ranges: [[6, 8], [2, 4], [4, 6], [0, 2]] } },
    { name: 'The same request three times', in: { ranges: [[3, 5], [3, 5], [3, 5]] } },
    { name: 'Inside each other', in: { ranges: [[0, 9], [1, 8], [2, 7], [3, 6]] } },
    { name: 'Skipped ones must not block', in: { ranges: [[0, 4], [3, 8], [5, 9], [7, 12]] } },
    { name: 'One, two and three digits', in: { ranges: [[9, 10], [100, 101], [10, 100]] } },
    { name: 'First and last possible time', in: { ranges: [[0, 1000000], [0, 1], [999999, 1000000]] } },
  ],
  large: [20000],
  random: (r, n = r.int(0, 8)) => ({ ranges: r.list(n, () => { const a = r.int(0, n > 8 ? 900000 : 20); return [a, a + r.int(1, n > 8 ? 400 : r.pick([4, 12]))] }) }),
  worst: (n) => ({ ranges: range(0, n).map((i) => (i * 7919) % n).map((k) => [3 * k, 3 * k + 4]) }),

  approaches: [
    {
      id: 'try-all-selections',
      name: 'Try every selection',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'Each request can be in or out, so the number of selections doubles with every one of them.',
      idea: [
        'Go through the requests one after another. For each one there are two ways to go on: accept it, if it overlaps none of the accepted ones, or leave it out.',
        'Follow both ways to the end and count how many were accepted. The largest number is the answer.',
      ],
      right: 'Every possible selection is one row of such decisions, and all rows are followed. Only those are cut off that contain an overlap, and they are not allowed anyway.',
      use: 'For about 20 requests, and to check a faster rule. It also shows that a rule is wrong when the two disagree.',
      views: { ranges: { type: 'intervals', label: 'requests' } },
      *steps({ ranges }) {
        const n = ranges.length, taken = [], fits = (i) => taken.every((k) => ranges[i][1] <= ranges[k][0] || ranges[k][1] <= ranges[i][0])
        let record = 0
        const draw = (at, say, tone, vars) => ({ at, say, vars, ranges: { bars: ranges, tone } })
        yield draw('leave', n ? `${n} ${n === 1 ? 'request' : 'requests'}. Decide for each one: in or out.` : 'There is no request to decide about.', {}, { accepted: 0 })
        function* decide(i) {
          if (i === n) {
            if (taken.length > record) {
              record = taken.length
              yield draw('count', `All are decided: ${record} accepted, ${words(taken.map((k) => span(ranges[k])))}. That is the best so far.`, { good: taken }, { accepted: record, 'best so far': record })
            }
            return
          }
          if (fits(i)) {
            taken.push(i)
            yield draw('take', taken.length === 1 ? `Accept ${span(ranges[i])} and see what still fits.` : `Beside ${words(taken.slice(0, -1).map((k) => span(ranges[k])))} there is room for ${span(ranges[i])}. That makes ${taken.length}.`, { kept: taken.slice(0, -1), now: [i], gone: range(0, i).filter((k) => !taken.includes(k)) }, { accepted: taken.length, 'best so far': record })
            yield* decide(i + 1)
            taken.pop()
          }
          yield* decide(i + 1)
        }
        yield* decide(0)
        yield draw('leave', `Every selection was tried. The largest one has ${record}.`, {}, { 'best so far': record })
        return record
      },
      code: {
        python: `
def most_ranges(ranges):
    taken = []

    def fits(start, end):                               #@ take
        return all(end <= a or b <= start for a, b in taken)   #@ take

    def decide(i):
        if i == len(ranges):                            #@ count
            return len(taken)                           #@ count
        best = 0
        if fits(*ranges[i]):                            #@ take
            taken.append(ranges[i])                     #@ take
            best = decide(i + 1)
            taken.pop()
        return max(best, decide(i + 1))                 #@ leave

    return decide(0)
`,
        js: `
function mostRanges(ranges) {
  const taken = [];

  function fits([from, to]) {                           //@ take
    return taken.every(([a, b]) => to <= a || b <= from);   //@ take
  }

  function decide(i) {
    if (i === ranges.length) return taken.length;       //@ count
    let best = 0;
    if (fits(ranges[i])) {                              //@ take
      taken.push(ranges[i]);                            //@ take
      best = decide(i + 1);
      taken.pop();
    }
    return Math.max(best, decide(i + 1));               //@ leave
  }

  return decide(0);
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRanges(int[][] ranges) {
    return decide(ranges, 0, new ArrayList<>());
  }

  static boolean fits(int[] next, List<int[]> taken) {  //@ take
    for (int[] old : taken) {                           //@ take
      if (next[0] < old[1] && old[0] < next[1]) return false;   //@ take
    }
    return true;                                        //@ take
  }

  static int decide(int[][] ranges, int i, List<int[]> taken) {
    if (i == ranges.length) return taken.size();        //@ count
    int best = 0;
    if (fits(ranges[i], taken)) {                       //@ take
      taken.add(ranges[i]);                             //@ take
      best = decide(ranges, i + 1, taken);
      taken.remove(taken.size() - 1);
    }
    return Math.max(best, decide(ranges, i + 1, taken));   //@ leave
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool fits(const vector<int>& next, const vector<vector<int>>& taken) {   //@ take
  for (const auto& old : taken) {                       //@ take
    if (next[0] < old[1] && old[0] < next[1]) return false;   //@ take
  }
  return true;                                          //@ take
}

int decide(const vector<vector<int>>& ranges, size_t i, vector<vector<int>>& taken) {
  if (i == ranges.size()) return taken.size();          //@ count
  int best = 0;
  if (fits(ranges[i], taken)) {                         //@ take
    taken.push_back(ranges[i]);                         //@ take
    best = decide(ranges, i + 1, taken);
    taken.pop_back();
  }
  return max(best, decide(ranges, i + 1, taken));       //@ leave
}

int mostRanges(const vector<vector<int>>& ranges) {
  vector<vector<int>> taken;
  return decide(ranges, 0, taken);
}
`,
      },
    },
    {
      id: 'best-with-each-as-last',
      name: 'For each one: the best plan that ends with it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Sorting is quick. After it, each request is compared with all that end earlier.',
      idea: [
        'Sort the requests by their ends. Then ask for each one: if it is the last group of the day, how many can there be in total?',
        'Before it only those come into question that end no later than it begins. Take the best number among them and add one. If there is none, the number is 1. The largest of all numbers is the answer.',
      ],
      right: 'Some request has to be the last in the best plan. What comes before it is again a best plan for the one before, or it could be replaced by a better one. All that can come before end earlier, so their numbers are known already.',
      use: 'When the requests are worth different amounts of money. Then you add up values where this one adds 1, and the shorter way below does not work any more.',
      views: { ranges: { type: 'intervals', label: 'requests, sorted by their ends' }, best: { type: 'row', label: 'most groups with this one as the last' } },
      *steps({ ranges }) {
        const list = [...ranges].sort((x, y) => x[1] - y[1]), best = []
        let record = 0
        const draw = (at, say, tone, cellTone = {}, vars = {}) => ({ at, say, vars, ranges: { bars: list, tone }, best: { cells: best, tone: cellTone } })
        yield draw('sort', list.length ? 'Sort the requests by their ends, the earliest end first.' : 'There is no request, so there is nothing to sort.', {})
        for (let i = 0; i < list.length; i++) {
          const before = range(0, i).filter((j) => list[j][1] <= list[i][0]), top = Math.max(0, ...before.map((j) => best[j])), via = before.find((j) => best[j] === top)
          best.push(top + 1)
          record = Math.max(record, top + 1)
          yield draw(via === undefined ? 'look' : ['look', 'more'], via === undefined ? `${span(list[i])}: no other request ends by ${list[i][0]}. So it can only be the first one, number 1.` : `${span(list[i])}: ${before.length === 1 ? 'one request ends' : `${before.length} requests end`} by ${list[i][0]}. The best number among them is ${top}, plus this one makes ${top + 1}.`, { now: [i], pair: before.filter((j) => j !== via), ...(via === undefined ? {} : { good: [via] }) }, { now: [i], ...(via === undefined ? {} : { good: [via] }) }, { from: list[i][0], best: record })
        }
        yield draw('end', `The largest number in the row is the answer: ${record}.`, {}, { good: record ? [best.indexOf(record)] : [] }, { best: record })
        return record
      },
      code: {
        python: `
def most_ranges(ranges):
    ordered = sorted(ranges, key=lambda r: r[1])       #@ sort
    best = []
    for i, (start, end) in enumerate(ordered):         #@ look
        most = 0                                       #@ look
        for j in range(i):                             #@ look
            if ordered[j][1] <= start and best[j] > most:   #@ look
                most = best[j]                         #@ more
        best.append(most + 1)                          #@ look
    return max(best, default=0)                        #@ end
`,
        js: `
function mostRanges(ranges) {
  const sorted = [...ranges].sort((x, y) => x[1] - y[1]);   //@ sort
  const ends = sorted.map((r) => r[1]);
  const best = [];
  let answer = 0;
  for (let i = 0; i < sorted.length; i++) {            //@ look
    const from = sorted[i][0];                         //@ look
    let most = 0;                                      //@ look
    for (let j = 0; j < i; j++) {                      //@ look
      if (ends[j] <= from && best[j] > most) most = best[j];   //@ look more
    }
    best.push(most + 1);                               //@ look
    answer = Math.max(answer, most + 1);
  }
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRanges(int[][] ranges) {
    int[][] sorted = ranges.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[1], y[1]));   //@ sort
    int[] best = new int[sorted.length];
    int answer = 0;
    for (int i = 0; i < sorted.length; i++) {          //@ look
      int from = sorted[i][0], most = 0;               //@ look
      for (int j = 0; j < i; j++) {                    //@ look
        if (sorted[j][1] <= from && best[j] > most) most = best[j];   //@ look more
      }
      best[i] = most + 1;                              //@ look
      answer = Math.max(answer, best[i]);
    }
    return answer;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostRanges(vector<vector<int>> ranges) {
  sort(ranges.begin(), ranges.end(),                   //@ sort
       [](const vector<int>& x, const vector<int>& y) { return x[1] < y[1]; });   //@ sort
  int n = ranges.size(), answer = 0;
  vector<int> best(n);
  for (int i = 0; i < n; i++) {                        //@ look
    int from = ranges[i][0], most = 0;                 //@ look
    for (int j = 0; j < i; j++) {                      //@ look
      if (ranges[j][1] <= from && best[j] > most) most = best[j];   //@ look more
    }
    best[i] = most + 1;                                //@ look
    answer = max(answer, best[i]);
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'earliest-end-first',
      name: 'Always accept the one that ends first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is the expensive part. The walk afterwards compares each request once with a single number.',
      idea: [
        'Sort the requests by their ends and walk through them. Remember only when the hall becomes free again.',
        'If a request begins at that moment or later, accept it, and the hall is free again at its end. If it begins earlier, it overlaps the last accepted one and is left out for good.',
      ],
      right: [
        'Take the request A that ends first of all, and any best plan. If A is not in it, swap the first group of the plan for A. A ends no later than that group did, so everything after it still fits, and the number stays the same. So there is always a best plan that begins with A, and accepting it can do no harm.',
        'After A only the requests are left that begin when A has ended or later. For them it is the same question again, with the same answer: take the one that ends first.',
      ],
      use: 'Whenever each request counts the same. The same walk tells you how many have to be cancelled: all minus this number.',
      views: { ranges: { type: 'intervals', label: 'requests, sorted by their ends' } },
      *steps({ ranges }) {
        const list = [...ranges].sort((x, y) => x[1] - y[1]), taken = [], out = []
        let free = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { free, count: taken.length }, ranges: { bars: list, tone: { good: taken, gone: out, ...tone }, at: { free: taken.length ? free : null } } })
        yield draw('sort', list.length ? 'Sort the requests by their ends. Nothing is accepted yet, and the hall is free from the start.' : 'There is no request. The answer is 0.')
        for (let i = 0; i < list.length; i++) {
          const [from, to] = list[i], before = free
          if (from >= free) {
            free = to
            taken.push(i)
            yield draw('take', taken.length > 1 ? `${from} to ${to} begins ${from === before ? 'just when' : 'after'} the hall ${from === before ? 'becomes free' : `became free at ${before}`}. Accept it. Free again at ${to}.` : `${from} to ${to} ends first of all, so it leaves the most time for others. Accept it. Free again at ${to}.`, { good: taken.slice(0, -1), now: [i] })
          } else {
            yield draw('skip', `${from} to ${to} begins at ${from}, but the hall is taken until ${free}. Leave it out.`, { bad: [i] })
            out.push(i)
          }
        }
        yield draw('end', `${taken.length} ${taken.length === 1 ? 'request is' : 'requests are'} accepted. No other plan can have more.`)
        return taken.length
      },
      code: {
        python: `
def most_ranges(ranges):
    count = 0
    free = 0
    for start, end in sorted(ranges, key=lambda r: r[1]):   #@ sort
        if start < free:                                    #@ skip
            continue                                        #@ skip
        count += 1                                          #@ take
        free = end                                          #@ take
    return count                                            #@ end
`,
        js: `
function mostRanges(ranges) {
  const sorted = [...ranges].sort((x, y) => x[1] - y[1]);   //@ sort
  let count = 0, free = 0;
  for (const [from, to] of sorted) {
    if (from < free) continue;                              //@ skip
    count++;                                                //@ take
    free = to;                                              //@ take
  }
  return count;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRanges(int[][] ranges) {
    int[][] sorted = ranges.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[1], y[1]));   //@ sort
    int count = 0, free = 0;
    for (int[] next : sorted) {
      if (next[0] < free) continue;                         //@ skip
      count++;                                              //@ take
      free = next[1];                                       //@ take
    }
    return count;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostRanges(vector<vector<int>> ranges) {
  sort(ranges.begin(), ranges.end(),                        //@ sort
       [](const vector<int>& x, const vector<int>& y) { return x[1] < y[1]; });   //@ sort
  int count = 0, free = 0;
  for (const auto& next : ranges) {
    if (next[0] < free) continue;                           //@ skip
    count++;                                                //@ take
    free = next[1];                                         //@ take
  }
  return count;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always accepts the one that begins first',
      js: `
function mostRanges(ranges) {
  let count = 0, free = 0;
  for (const [from, to] of [...ranges].sort((x, y) => x[0] - y[0])) if (from >= free) { count++; free = to; }
  return count;
}
`,
    },
    {
      name: 'Always accepts the shortest one',
      js: `
function mostRanges(ranges) {
  const taken = [];
  for (const [from, to] of [...ranges].sort((x, y) => x[1] - x[0] - (y[1] - y[0]))) {
    if (taken.every(([a, b]) => to <= a || b <= from)) taken.push([from, to]);
  }
  return taken.length;
}
`,
    },
    {
      name: 'Wants a pause between two groups',
      js: `
function mostRanges(ranges) {
  let count = 0, free = -1;
  for (const [from, to] of [...ranges].sort((x, y) => x[1] - y[1])) if (from > free) { count++; free = to; }
  return count;
}
`,
    },
    {
      name: 'Compares with the neighbour, even if it was left out',
      js: `
function mostRanges(ranges) {
  const sorted = [...ranges].sort((x, y) => x[1] - y[1]);
  return sorted.filter(([from], i) => i === 0 || from >= sorted[i - 1][1]).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Accepting whoever begins first', text: 'An early beginning says nothing about the end. If the first group stays until the evening, it alone fills the day, while three short ones would have fitted.', wrong: 'Always accepts the one that begins first', shows: { ranges: [[0, 20], [1, 3], [4, 6], [7, 9]] } },
    { title: 'Accepting the shortest first', text: 'It sounds clever, because a short group needs little time. But it can lie across the border between two others and push both out: one group in place of two.', wrong: 'Always accepts the shortest one', shows: { ranges: [[0, 10], [9, 11], [10, 20]] } },
    { title: 'Asking for a gap', text: 'Here one group may begin when the other ends. So the test is `from >= free`, with the equals sign. Read the task again if you are not sure, both kinds exist.', wrong: 'Wants a pause between two groups', shows: { ranges: [[1, 3], [3, 5]] } },
    { title: 'Comparing with a group that was turned away', text: 'A request that was left out does not occupy the hall. Compare with the end of the last **accepted** one and leave that number alone when you skip something.', wrong: 'Compares with the neighbour, even if it was left out', shows: { ranges: [[0, 4], [3, 8], [5, 9]] } },
  ],
  questions: [
    { q: 'Why does the earliest end win and not the earliest beginning?', a: 'After accepting a group, the only thing that matters for all the others is when the hall is free again. The earliest end makes that moment as early as it can be. The beginning only matters for whether the group fits at all.' },
    { q: 'How do I know that a greedy rule is right?', a: 'Try to swap: take any best plan and replace its first choice with yours. If the plan is still allowed and not worse, your choice was safe, and the same argument holds for the rest. If you cannot show that, look for a small example where the rule fails.' },
    { q: 'Would it work from the back?', a: 'Yes, as a mirror image: sort by the beginnings from late to early and always accept the one that begins last. It leaves the most time before it.' },
    { q: 'What if the groups pay different prices?', a: 'Then one long group can be worth more than three short ones, and the swap no longer works. Use the second solution and add up prices, or speed it up by finding the last fitting request with a binary search.' },
    { q: 'What if there are several halls?', a: 'If all groups have to be placed, the question is how many halls are needed, which is a task of its own. If the number of halls is fixed, sort by the ends as here and give each group the hall that became free last but in time.' },
  ],
}
