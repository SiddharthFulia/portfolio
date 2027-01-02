const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const totalsOf = (list) => list.reduce((t, x) => [...t, t.at(-1) + x], [0])
const signed = (x) => (x < 0 ? `− ${-x}` : `+ ${x}`)
const days = (first, last) => (first === last ? `day ${first}` : `days ${first} to ${last}`)
// The list of corrections as a table. `used` are lines that count for the question, `skipped` the others
const table = (list, tone = {}) => ({ rows: list.length ? list.map((l) => [...l]) : [[null, null]], top: ['day', 'change'], tone: Object.fromEntries(Object.entries(tone).map(([name, lines]) => [name, lines.flatMap((k) => [[k, 0], [k, 1]])])) })

// The best way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ change = 'y - now[x]', keep = 'now[x] = y;', inside = 'day >= x && day <= y', early = '', late = 'fixes.push([x, ${change}]); ${keep}' }) => `
function askTheBook(takings, events) {
  const now = [...takings], before = [0], fixes = [], answers = [];
  for (const amount of takings) before.push(before[before.length - 1] + amount);
  ${early}
  for (const [kind, x, y] of events) {
    if (kind === 0) {
      ${late.replace('${change}', change).replace('${keep}', keep)}
      continue;
    }
    let total = before[y + 1] - before[x];
    for (const [day, change] of fixes) if (${inside}) total += change;
    answers.push(total);
  }
  return answers;
}
`

export default {
  rank: 29008,
  title: 'Sums while only a few values change',
  known: ['prefix sums with a change log'],
  also: ['range sum with few updates', 'batch updates', 'lazy rebuild', 'sqrt decomposition on queries'],
  level: 'easy',
  sections: ['range-queries'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['prefix sums', 'simulation', 'square root blocks'],
  topics: ['arrays'],
  about: 'A bakery asks its cash book for sums all day long, and once in a while an entry is corrected. Running totals can stay as they are.',

  task: [
    'A bakery keeps a cash book: `takings[i]` is the money of day `i`, counted from 0. Two things happen to it, one after the other, in the order of the list `events`.',
    '`[0, day, amount]` corrects an entry: from now on the book says `amount` for this day. `[1, first, last]` is a question: how much was taken from day `first` to day `last`, both included? Corrections are rare, there are at most 50 in the whole list.',
    'Return the answers to all questions in the order in which they are asked. Each uses the book as it is at that moment.',
  ],
  call: {
    name: 'askTheBook',
    takes: {
      takings: { type: 'int[]', label: 'Takings of each day', min: 0, max: 1000000, least: 1, upTo: 100000, most: 7 },
      events: { type: 'int[][]', label: 'Events: kind and two numbers', min: 0, max: 1000000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'long[]',
    valid({ takings, events }) {
      const last = takings.length - 1
      if (events.some((e) => e.length !== 3)) return 'Events: each one has three numbers, such as [1, 0, 4].'
      if (events.some(([kind]) => kind > 1)) return 'Events: the first number is 0 for a correction or 1 for a question.'
      if (events.some(([kind, x, y]) => x > last || (kind === 1 && y > last))) return `Events: the last day in the book is ${last}.`
      if (events.some(([kind, x, y]) => kind === 1 && x > y)) return 'Events: a question cannot end before it begins.'
      if (events.filter(([kind]) => kind === 0).length > 50) return 'Events: at most 50 of them are corrections.'
    },
  },
  examples: [
    { in: { takings: [4, 7, 2, 9, 5, 3], events: [[1, 1, 4], [0, 2, 6], [1, 1, 4], [0, 2, 3], [0, 5, 8], [1, 0, 2]] }, out: [23, 27, 14], why: 'At first days 1 to 4 give 7 + 2 + 9 + 5 = 23. Then day 2 is corrected from 2 to 6, and the same question gives 27. Later day 2 goes down to 3. So days 0 to 2 give 4 + 7 + 3 = 14, and the new amount of day 5 does not matter.' },
    { in: { takings: [10, 20], events: [[0, 0, 0], [1, 0, 1]] }, out: [20], why: 'The entry of day 0 is corrected to nothing, so only the 20 of day 1 are left.' },
  ],
  limits: [
    { is: '1 to 100,000 days and 1 to 100,000 events', so: 'Adding up every day for each question takes up to 10 billion steps.' },
    { is: 'At most 50 corrections', met: ({ events }) => events.filter(([kind]) => kind === 0).length === 50, so: 'Going through all of them for each question makes only 5 million steps.' },
    { is: 'Takings from 0 to 1,000,000 on a day', so: 'A sum can reach 100 billion, so use 64 bits.' },
  ],
  hints: [
    'Without any correction running totals would answer each question with one subtraction. What exactly is wrong with them after a single correction?',
    'Say day 2 goes from 2 to 6. Which answers change, and by how much? Could you note that somewhere and leave the totals alone?',
  ],
  asks: {
    views: { takings: { type: 'row', label: 'cash book' }, answers: { type: 'row', label: 'answers' } },
    *steps({ takings, events }) {
      const now = [...takings], answers = []
      yield { say: `The cash book has ${takings.length} ${takings.length === 1 ? 'day' : 'days'}.`, takings: { cells: [...now] }, answers: { cells: [] } }
      for (const [kind, x, y] of events.slice(0, 7)) {
        if (kind === 0) {
          const was = now[x]
          now[x] = y
          yield { say: `Correction: day ${x} says ${y} instead of ${was}.`, takings: { cells: [...now], tone: { now: [x] } }, answers: { cells: [...answers] } }
        } else {
          answers.push(sum(now.slice(x, y + 1)))
          yield { say: `Question: ${days(x, y)}. The answer is ${answers.at(-1)}.`, takings: { cells: [...now], tone: { pair: range(x, y + 1) } }, answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
        }
      }
    },
  },
  hidden: [
    { name: 'One day, one question', in: { takings: [1000000], events: [[1, 0, 0]] }, breaks: 'Leaving out the last day. First and last are the same here, and the day counts.' },
    { name: 'The same day twice', in: { takings: [5, 5, 5], events: [[0, 1, 9], [0, 1, 7], [1, 0, 2]] }, breaks: 'Comparing both corrections with the first amount. The second one goes from 9 to 7, and not from 5 to 7.', catches: ['Compares with the first amount'] },
    { name: 'A new amount is no difference', in: { takings: [8, 3], events: [[0, 0, 6], [1, 0, 1], [1, 0, 0]] }, breaks: 'Adding the new amount to the totals. Day 0 has lost 2, so the sum goes down.', catches: ['Adds the new amount'] },
    { name: 'Corrections beside the question', in: { takings: [1, 2, 3, 4, 5], events: [[0, 0, 10], [0, 4, 50], [1, 1, 3], [1, 0, 0], [1, 4, 4]] }, breaks: 'Using every correction for every question. Days 0 and 4 lie outside of days 1 to 3.', catches: ['Uses corrections outside of the days'] },
    { name: 'Asked before the correction', in: { takings: [2, 2, 0], events: [[1, 0, 2], [0, 1, 1000000], [1, 0, 2]] }, breaks: 'Using a correction that comes later. The first question is asked while the book still says 2.', catches: ['Uses corrections that come later'] },
    { name: 'Largest size, nearly the whole book', size: 100000, make: (r, n) => { const c = Math.min(50, n >> 2), edge = n >> 4; return { takings: Array(n).fill(1000000), events: [...range(0, c).map((i) => [0, 0, i * 1000]), ...r.list(n - c, () => [1, r.int(0, edge), n - 1 - r.int(0, edge)])] } }, breaks: 'Adding up day after day. Each question covers more than 87,000 days. And day 0 is corrected 50 times.', catches: ['add-up-every-time', 'Compares with the first amount'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Adding up day after day. The corrections come at any time between the questions, so the order counts as well.', catches: ['add-up-every-time: python', 'Uses corrections that come later', 'Uses corrections outside of the days'], near: ['add-up-every-time: js, java, cpp'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 6), m = size ?? r.int(1, 7), top = size ? 1000000 : 9
    const fixed = new Set(size ? r.list(50, () => r.int(0, m - 1)) : range(0, m).filter(() => r.int(0, 1)))
    return { takings: r.ints(n, 0, top), events: range(0, m).map((i) => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return fixed.has(i) ? [0, a, r.int(0, top)] : [1, Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ takings: range(0, n).map((i) => 1 + (i % 1000000)), events: range(0, n).map((i) => (i < Math.min(50, n >> 1) ? [0, i, 7] : [1, 0, n - 1])) }),

  approaches: [
    {
      id: 'add-up-every-time',
      name: 'Correct the book and add up every time',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'A correction is one step, but each of the q questions walks over up to n days. With 100,000 of both that is 10 billion steps.',
      idea: [
        'Keep a copy of the book. A correction writes the new amount over the old one.',
        'For a question add up all days from first to last. The copy always shows the book as it is at the moment, so there is nothing else to think of.',
      ],
      right: 'The events are played in their order, so each question sees all corrections before it and none that come later. Its sum holds every day of the range once.',
      use: 'When questions are rare, or cover only a few days each.',
      views: { now: { type: 'row', label: 'book at this moment' }, answers: { type: 'row', label: 'answers' } },
      *steps({ takings, events }) {
        const now = [...takings], answers = []
        yield { at: 'begin', say: 'Take a copy of the book.', vars: {}, now: { cells: [...now] }, answers: { cells: [] } }
        for (const [kind, x, y] of events) {
          if (kind === 0) {
            now[x] = y
            yield { at: 'fix', say: `Write ${y} for day ${x}.`, vars: { kind, x, y }, now: { cells: [...now], tone: { now: [x] } }, answers: { cells: [...answers] } }
          } else {
            const part = now.slice(x, y + 1)
            answers.push(sum(part))
            yield { at: 'ask', say: `Add up ${days(x, y)}: ${part.length > 1 ? `${part.join(' + ')} = ` : ''}${answers.at(-1)}.`, vars: { kind, x, y }, now: { cells: [...now], tone: { pair: range(x, y + 1) } }, answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
          }
        }
        yield { at: 'end', say: 'The list of events is over.', vars: {}, now: { cells: [...now] }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def ask_the_book(takings, events):
    now, answers = list(takings), []                  #@ begin
    for kind, x, y in events:
        if kind == 0:
            now[x] = y                                #@ fix
        else:
            answers.append(sum(now[x:y + 1]))         #@ ask
    return answers                                    #@ end
`,
        js: `
function askTheBook(takings, events) {
  const now = [...takings], answers = [];             //@ begin
  for (const [kind, x, y] of events) {
    if (kind === 0) {
      now[x] = y;                                     //@ fix
    } else {
      let total = 0;                                  //@ ask
      for (let day = x; day <= y; day++) total += now[day];  //@ ask
      answers.push(total);                            //@ ask
    }
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] askTheBook(int[] takings, int[][] events) {
    int[] now = takings.clone();                      //@ begin
    long[] answers = new long[events.length];         //@ begin
    int asked = 0;                                    //@ begin
    for (int[] e : events) {
      int x = e[1], y = e[2];
      if (e[0] == 0) {
        now[x] = y;                                   //@ fix
      } else {
        long total = 0;                               //@ ask
        for (int day = x; day <= y; day++) total += now[day];  //@ ask
        answers[asked++] = total;                     //@ ask
      }
    }
    return Arrays.copyOf(answers, asked);             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> askTheBook(const vector<int>& takings,
                             const vector<vector<int>>& events) {
  vector<int> now = takings;                          //@ begin
  vector<long long> answers;                          //@ begin
  for (const auto& e : events) {
    int x = e[1], y = e[2];
    if (e[0] == 0) {
      now[x] = y;                                     //@ fix
    } else {
      long long total = 0;                            //@ ask
      for (int day = x; day <= y; day++) total += now[day];  //@ ask
      answers.push_back(total);                       //@ ask
    }
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'totals-and-a-short-list',
      name: 'Old totals and a short list of corrections',
      time: 'O(n + q · c)', space: 'O(n)', growth: false,
      cost: 'The running totals cost one walk over n days. Each of the q questions then takes one subtraction and a look at c ≤ 50 corrections, together at most 5 million steps.',
      idea: [
        'Add up the book once: `before[i]` is the money of all days before day i. Then `before[last + 1] − before[first]` is the sum of a range, as long as nothing was corrected.',
        'Leave these totals alone for good. For a correction note only the day and by how much it changed, the new amount minus the one that was there until now.',
        'A question takes its sum from the old totals and adds the changes of all corrected days that lie in its range. If a day was corrected twice, both changes are in the list, and together they lead to its latest amount.',
      ],
      right: 'The amount of a day is its first amount plus all its changes so far, since each change is the step from the amount before to the next one. Added up over the range this is the old sum plus every change inside it, and that is what the question adds.',
      use: 'When corrections are rare. If the list grows long, build the totals anew and empty the list: with about √n corrections in between, both costs are in balance.',
      views: { before: { type: 'row', label: 'before: totals, never renewed' }, fixes: { type: 'grid', look: 'table', label: 'corrections' }, answers: { type: 'row', label: 'answers' } },
      *steps({ takings, events }) {
        const now = [...takings], before = totalsOf(takings), fixes = [], answers = []
        yield { at: 'begin', say: 'Add up the book once. Each cell holds the money of all days before it.', vars: {}, before: { cells: before }, fixes: table([]), answers: { cells: [] } }
        for (const [kind, x, y] of events) {
          if (kind === 0) {
            const change = y - now[x]
            fixes.push([x, change])
            yield { at: 'fix', say: `Day ${x} goes from ${now[x]} to ${y}. Note the change ${String(change).replace('-', '−')}, and leave the totals as they are.`, vars: { kind, x, y }, before: { cells: before }, fixes: table(fixes, { now: [fixes.length - 1] }), answers: { cells: [...answers] } }
            now[x] = y
            continue
          }
          const old = before[y + 1] - before[x], used = range(0, fixes.length).filter((k) => fixes[k][0] >= x && fixes[k][0] <= y), total = old + sum(used.map((k) => fixes[k][1]))
          answers.push(total)
          yield { at: fixes.length ? ['ask', 'look', 'note'] : ['ask', 'note'], say: `${days(x, y)[0].toUpperCase()}${days(x, y).slice(1)}: the totals say ${before[y + 1]} − ${before[x]} = ${old}. ${used.length ? `With the corrections inside it is ${old} ${used.map((k) => signed(fixes[k][1])).join(' ')} = ${total}.` : fixes.length ? 'No corrected day lies inside, so that is the answer.' : 'Nothing was corrected so far.'}`, vars: { kind, x, y, total }, before: { cells: before, tone: { pair: [x, y + 1] } }, fixes: table(fixes, { good: used, gone: range(0, fixes.length).filter((k) => !used.includes(k)) }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'All questions are answered, and the totals were built only once.', vars: {}, before: { cells: before }, fixes: table(fixes), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
from itertools import accumulate

def ask_the_book(takings, events):
    now, fixes, answers = list(takings), [], []       #@ begin
    before = [0] + list(accumulate(takings))          #@ begin
    for kind, x, y in events:
        if kind == 0:
            fixes.append((x, y - now[x]))             #@ fix
            now[x] = y                                #@ fix
        else:
            total = before[y + 1] - before[x]         #@ ask
            for day, change in fixes:
                if x <= day <= y:                     #@ look
                    total += change                   #@ look
            answers.append(total)                     #@ note
    return answers                                    #@ end
`,
        js: `
function askTheBook(takings, events) {
  const now = [...takings], before = [0], fixes = [], answers = [];  //@ begin
  for (const amount of takings) before.push(before[before.length - 1] + amount);  //@ begin
  for (const [kind, x, y] of events) {
    if (kind === 0) {
      fixes.push([x, y - now[x]]);                    //@ fix
      now[x] = y;                                     //@ fix
    } else {
      let total = before[y + 1] - before[x];          //@ ask
      for (const [day, change] of fixes) {
        if (day >= x && day <= y) total += change;    //@ look
      }
      answers.push(total);                            //@ note
    }
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] askTheBook(int[] takings, int[][] events) {
    int n = takings.length, asked = 0;                //@ begin
    int[] now = takings.clone();                      //@ begin
    long[] before = new long[n + 1], answers = new long[events.length];  //@ begin
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + takings[i];  //@ begin
    List<int[]> fixes = new ArrayList<>();            //@ begin
    for (int[] e : events) {
      int x = e[1], y = e[2];
      if (e[0] == 0) {
        fixes.add(new int[] {x, y - now[x]});         //@ fix
        now[x] = y;                                   //@ fix
      } else {
        long total = before[y + 1] - before[x];       //@ ask
        for (int[] fix : fixes) {
          if (fix[0] >= x && fix[0] <= y) total += fix[1];  //@ look
        }
        answers[asked++] = total;                     //@ note
      }
    }
    return Arrays.copyOf(answers, asked);             //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<long long> askTheBook(const vector<int>& takings,
                             const vector<vector<int>>& events) {
  vector<int> now = takings;                          //@ begin
  vector<long long> before{0}, answers;               //@ begin
  for (int amount : takings) before.push_back(before.back() + amount);  //@ begin
  vector<pair<int, int>> fixes;                       //@ begin
  for (const auto& e : events) {
    int x = e[1], y = e[2];
    if (e[0] == 0) {
      fixes.push_back({x, y - now[x]});               //@ fix
      now[x] = y;                                     //@ fix
    } else {
      long long total = before[y + 1] - before[x];    //@ ask
      for (auto [day, change] : fixes) {
        if (day >= x && day <= y) total += change;    //@ look
      }
      answers.push_back(total);                       //@ note
    }
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Adds the new amount', js: slip({ change: 'y' }) },
    { name: 'Compares with the first amount', js: slip({ keep: '' }) },
    { name: 'Uses corrections outside of the days', js: slip({ inside: 'true' }) },
    { name: 'Uses corrections that come later', js: slip({ early: 'for (const [kind, x, y] of events) if (kind === 0) { fixes.push([x, y - now[x]]); now[x] = y; }', late: '' }) },
  ],
  mistakes: [
    { title: 'The amount or the change', text: 'The old amount is already part of the totals. So the list must hold the difference between new and old, which can be negative.', wrong: 'Adds the new amount', shows: { takings: [3, 6], events: [[0, 1, 4], [1, 0, 1]] } },
    { title: 'A day corrected twice', text: 'The second change begins at the amount of the first correction. If you compare with the book of the morning, the first change is counted twice.', wrong: 'Compares with the first amount', shows: { takings: [1], events: [[0, 0, 5], [0, 0, 2], [1, 0, 0]] } },
    { title: 'Corrections beside the question', text: 'A correction counts only if its day lies between first and last, both included. All others stay out.', wrong: 'Uses corrections outside of the days', shows: { takings: [4, 1, 1], events: [[0, 0, 9], [1, 1, 2]] } },
    { title: 'Reading ahead', text: 'If you collect all corrections first, early questions already see later ones. Play the events in their order, and the list holds just what has happened so far.', wrong: 'Uses corrections that come later', shows: { takings: [7, 2], events: [[1, 0, 1], [0, 1, 5]] } },
  ],
  questions: [
    { q: 'Why not build new totals after each correction?', a: 'With 50 corrections that works as well: 50 walks over 100,000 days are 5 million steps, and each question is a single subtraction then. It gets slow when corrections are as frequent as questions.' },
    { q: 'What if there are thousands of corrections?', a: 'Mix both ideas. Collect corrections in the list, and when it holds about √n of them, build the totals anew and empty it. Then no question reads a long list, and the totals are seldom renewed.' },
    { q: 'And if every second event is a correction?', a: 'Then use a structure made for it. A Fenwick tree needs about 17 steps for a correction and for a question on 100,000 days, and no balance has to be found.' },
  ],
  related: ['range-sums-while-values-change', 'sums-of-blocks-of-equal-size', 'sum-of-a-range-many-questions'],
}
