const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const entries = (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`

export default {
  rank: 188,
  title: 'Longest stretch with as many zeros as ones',
  also: ['contiguous array', 'equal number of 0 and 1', 'longest balanced run of zeros and ones'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['prefix sums', 'hash map', 'sorting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Find how long a run in a list of zeros and ones can be when it has to hold equally many of both.',

  task: [
    'The door of a library writes a `log`. Each time somebody comes in it notes a 1, each time somebody leaves it notes a 0. People were inside before the log began, so it may start with zeros.',
    'Look for a stretch of neighbouring entries in which as many people came in as went out. Return how many entries the longest such stretch has. If there is none, return 0.',
  ],
  call: {
    name: 'longestEven',
    takes: { log: { type: 'int[]', label: 'Log', min: 0, max: 1, least: 0, upTo: 100000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { log: [1, 0, 0, 1, 1, 1, 0, 1] }, out: 6, why: 'The entries at places 1 to 6 are 0, 0, 1, 1, 1, 0, three of each. All eight together hold five ones and only three zeros.' },
    { in: { log: [0, 1, 1, 1, 1, 0] }, out: 2, why: 'There are two zeros, but between them lie four ones. A stretch with both zeros has too many ones, so 0, 1 at the start is as good as it gets.' },
    { in: { log: [0, 0, 1, 1] }, out: 4, why: 'The whole log is even: two went out, then two came in.' },
    { in: { log: [1, 1, 1] }, out: 0, why: 'Nobody left. A stretch without a zero can never be even.' },
  ],
  limits: [
    { is: '0 to 100,000 entries', so: 'There are up to 5 billion stretches. Looking at each of them is too slow, so one walk has to do.' },
    { is: 'Each entry is 0 or 1', so: 'After each entry the difference between ones and zeros moves by exactly one, up or down.' },
  ],
  hints: [
    'Imagine how many people are in the library after each entry. What is special about that number at the two ends of an even stretch?',
    'If the number inside is the same at two moments, as many came as went in between. For one moment, which earlier one with the same number do you want?',
    'The earliest. So write down for each number inside when it occurred for the first time, and never change that note. Do not forget the moment before the first entry.',
  ],
  asks: {
    views: { log: { type: 'row', label: 'log' } },
    *steps({ log }) {
      const draw = (say, tone = {}, span) => ({ say, log: { cells: log, tone, span: span ? { stretch: span } : {} } })
      yield draw('The door notes a 1 for everybody who comes in and a 0 for everybody who leaves.')
      yield draw('Places 0 and 1: one in, one out. This stretch is even and 2 entries long.', { good: [0, 1] }, [0, 1])
      yield draw('Places 3 to 6: three ones and one zero. That is not even, so it does not count.', { bad: [3, 4, 5, 6] }, [3, 6])
      yield draw('Three zeros and three ones picked from anywhere are no stretch. The entries have to be neighbours.', { bad: [0, 1, 2, 3, 4, 6] })
      yield draw('Places 1 to 6: three zeros and three ones, side by side. No even stretch is longer.', { good: range(1, 7) }, [1, 6])
      yield draw('Asked for is the number of entries, here 6. Where the stretch lies does not matter.', { good: range(1, 7) }, [1, 6])
    },
  },
  cases: [
    { name: 'Empty log', in: { log: [] } },
    { name: 'One entry', in: { log: [0] } },
    { name: 'Two that differ', in: { log: [1, 0] } },
    { name: 'Only zeros', in: { log: [0, 0, 0, 0] } },
    { name: 'In turns, odd length', in: { log: [1, 0, 1, 0, 1] } },
    { name: 'Even at the very end', in: { log: [0, 0, 0, 0, 1, 1] } },
    { name: 'Two even parts that join', in: { log: [1, 1, 0, 0, 0, 1] } },
    { name: 'Many ones far from the zeros', in: { log: [0, 0, 1, 1, 1, 1, 1, 1, 1, 0] } },
    { name: 'Rises, falls, rises again', in: { log: [1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 9)) => { const much = r.pick([0.3, 0.5, 0.5, 0.7]); return { log: r.list(n, () => (r.chance(much) ? 1 : 0)) } },
  worst: (n) => ({ log: Array.from({ length: n }, (_, i) => (i < n / 2 ? 1 : 0)) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Read on from every place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each start the walk goes on to the end of the log, n · (n + 1) / 2 entries in all. Only a few numbers are kept.',
      idea: ['Begin at each place once and read to the right. Keep a balance: add 1 for each one, take 1 away for each zero.', 'Whenever the balance is 0, the stretch from the start up to here holds as many ones as zeros. Remember the longest.'],
      right: 'A stretch is fixed by its first and its last entry, and the two loops come to each such pair once. At that moment the balance is the number of ones minus the number of zeros of just this stretch, so it is 0 exactly for the even ones.',
      use: 'For logs of up to a few thousand entries, or as a check for the fast way.',
      views: { log: { type: 'row', label: 'log' } },
      *steps({ log }) {
        const n = log.length
        let best = 0, win = []
        yield { at: 'begin', say: 'Wanted is the longest even stretch, that means one with as many ones as zeros. None is known yet, so the best length is 0.', vars: { best }, log: { cells: log } }
        for (let start = 0; start < n; start++) {
          let balance = 0, even = 0
          for (let end = start; end < n; end++) {
            balance += log[end] === 1 ? 1 : -1
            const length = end - start + 1
            if (balance !== 0) continue
            even++
            const more = length > best
            if (more) { best = length; win = [start, end + 1] }
            yield {
              at: more ? ['add', 'longer'] : 'add',
              say: `From place ${start} to ${end} the balance is back at 0: ${length / 2} in, ${length / 2} out. ${more ? `${length} entries are the best so far.` : `But ${length} is not more than ${best}.`}`,
              vars: { start, end, balance, best },
              log: { cells: log, at: { start, end }, span: { even: [start, end] }, tone: { gone: range(0, start), [more ? 'good' : 'kept']: range(start, end + 1) } },
            }
          }
          if (!even || balance) yield {
            at: ['start', 'add'],
            say: even ? `From place ${start} on, the balance ends at ${balance}. There is no further even stretch from here.` : `From place ${start} on, the balance never comes back to 0. Nothing even begins here.`,
            vars: { start, balance, best },
            log: { cells: log, at: { start }, tone: { gone: range(0, start), bad: range(start, n) } },
          }
        }
        yield { at: 'end', say: `Every place was a start once. The longest even stretch has ${entries(best)}.`, vars: { best }, log: { cells: log, tone: { good: range(...win) } } }
        return best
      },
      code: {
        python: `
def longest_even(log):
    best = 0                                  #@ begin
    for start in range(len(log)):             #@ start
        balance = 0                           #@ start
        for end in range(start, len(log)):
            balance += 1 if log[end] else -1  #@ add
            length = end - start + 1
            if balance == 0 and length > best:  #@ add
                best = length                 #@ longer
    return best                               #@ end
`,
        js: `
function longestEven(log) {
  let best = 0;                                        //@ begin
  for (let start = 0; start < log.length; start++) {   //@ start
    let balance = 0;                                   //@ start
    for (let end = start; end < log.length; end++) {
      balance += log[end] === 1 ? 1 : -1;              //@ add
      const length = end - start + 1;
      if (balance === 0 && length > best) {            //@ add
        best = length;                                 //@ longer
      }
    }
  }
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static int longestEven(int[] log) {
    int best = 0;                                        //@ begin
    for (int start = 0; start < log.length; start++) {   //@ start
      int balance = 0;                                   //@ start
      for (int end = start; end < log.length; end++) {
        balance += log[end] == 1 ? 1 : -1;               //@ add
        int length = end - start + 1;
        if (balance == 0 && length > best) {             //@ add
          best = length;                                 //@ longer
        }
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestEven(const vector<int>& log) {
  int n = log.size(), best = 0;                  //@ begin
  for (int start = 0; start < n; start++) {      //@ start
    int balance = 0;                             //@ start
    for (int end = start; end < n; end++) {
      balance += log[end] == 1 ? 1 : -1;         //@ add
      int length = end - start + 1;
      if (balance == 0 && length > best) {       //@ add
        best = length;                           //@ longer
      }
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'sort-the-moments',
      name: 'Sort the moments by their balance',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Writing down the balances and going through the groups takes n steps each. Sorting the n + 1 moments takes the most time.',
      idea: [
        'Let the balance run over the whole log: ones minus zeros so far. Write it down for every moment, that is after 0, 1, 2 and so on entries.',
        'Two moments with the same balance have an even stretch between them. Sort the moments by balance, and equal ones stand side by side, the earliest in front.',
        'In each group the first moment and a later one give a stretch. Remember the largest distance.',
      ],
      right: 'Between two moments the balance changes by the ones minus the zeros read in between. So the two balances are equal exactly when that stretch is even, and every even stretch joins two moments of one group. Within a group no distance is larger than one that starts at its earliest moment.',
      use: 'Good for seeing the idea, and when the balances are to be looked at in groups anyway. For the plain answer the next way saves the sorting.',
      views: { log: { type: 'row', label: 'log' }, balances: { type: 'row', label: 'balance', index: false }, moments: { type: 'row', label: 'after how many entries', index: false } },
      *steps({ log }) {
        const balance = [0]
        for (const entry of log) balance.push(balance.at(-1) + (entry === 1 ? 1 : -1))
        const order = balance.map((_, m) => m)
        const rows = (tone = {}) => ({ balances: { cells: order.map((m) => balance[m]), ids: order.map((m) => `b${m}`), tone }, moments: { cells: [...order], ids: order.map((m) => `m${m}`), tone } })
        yield { at: 'write', say: `The balance is the ones minus the zeros so far. Write it down after 0, 1, 2 and so on entries. It ends with ${balance.at(-1)}. Where it is equal twice, the part between is even.`, vars: {}, log: { cells: log }, ...rows() }
        order.sort((a, b) => balance[a] - balance[b] || a - b)
        yield { at: 'sort', say: 'Sort the moments by balance. Those with the same balance are neighbours now, the earliest first.', vars: {}, ...rows() }
        let best = 0, start = 0, win = []
        for (let j = 0; j < order.length; j++) {
          const now = balance[order[j]]
          if (balance[order[start]] !== now || !j) {
            start = j
            yield { at: j ? 'group' : 'first', say: `Balance ${now} came first after ${entries(order[j])}. Its even stretches begin there.`, vars: { best }, log: { cells: log }, ...rows({ gone: range(0, j), now: [j] }) }
            continue
          }
          const from = order[start], length = order[j] - from, more = length > best
          if (more) { best = length; win = [from, order[j]] }
          yield {
            at: more ? ['length', 'longer'] : 'length',
            say: `Balance ${now} again after ${entries(order[j])}, ${length} later. ${more ? 'This even stretch is the longest so far.' : `Not more than ${best}.`}`,
            vars: { best, length },
            log: { cells: log, span: { even: [from, order[j] - 1] }, tone: { [more ? 'good' : 'kept']: range(from, order[j]) } },
            ...rows({ gone: range(0, start), [more ? 'good' : 'pair']: [start, j] }),
          }
        }
        yield { at: 'end', say: `All groups are through. The longest even stretch has ${entries(best)}.`, vars: { best }, log: { cells: log, tone: { good: range(...win) } }, ...rows({ good: win.map((m) => order.indexOf(m)) }) }
        return best
      },
      code: {
        python: `
def longest_even(log):
    balance = [0]                                       #@ write
    for entry in log:                                   #@ write
        balance.append(balance[-1] + (1 if entry else -1))  #@ write
    order = sorted(range(len(balance)), key=lambda m: (balance[m], m))  #@ sort
    best = 0
    start = order[0]                                    #@ first
    for moment in order:
        if balance[moment] != balance[start]:
            start = moment                              #@ group
        length = moment - start                         #@ length
        if length > best:                               #@ length
            best = length                               #@ longer
    return best                                         #@ end
`,
        js: `
function longestEven(log) {
  const balance = [0];                                             //@ write
  for (const entry of log) {                                       //@ write
    balance.push(balance[balance.length - 1] + (entry ? 1 : -1));  //@ write
  }
  const order = balance.map((_, moment) => moment);
  order.sort((a, b) => balance[a] - balance[b] || a - b);          //@ sort
  let best = 0, start = order[0];                                  //@ first
  for (const moment of order) {
    if (balance[moment] !== balance[start]) start = moment;        //@ group
    const length = moment - start;                                 //@ length
    if (length > best) best = length;                              //@ longer
  }
  return best;                                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestEven(int[] log) {
    int[] balance = new int[log.length + 1];                       //@ write
    Integer[] order = new Integer[log.length + 1];
    order[0] = 0;
    for (int i = 0; i < log.length; i++) {
      balance[i + 1] = balance[i] + (log[i] == 1 ? 1 : -1);        //@ write
      order[i + 1] = i + 1;
    }
    Arrays.sort(order, (a, b) -> balance[a] != balance[b]          //@ sort
        ? Integer.compare(balance[a], balance[b]) : Integer.compare(a, b));
    int best = 0, start = order[0];                                //@ first
    for (int moment : order) {
      if (balance[moment] != balance[start]) start = moment;       //@ group
      int length = moment - start;                                 //@ length
      if (length > best) best = length;                            //@ longer
    }
    return best;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int longestEven(const vector<int>& log) {
  vector<pair<int, int>> order = {{0, 0}};                         //@ write
  for (int entry : log) {
    int balance = order.back().first + (entry ? 1 : -1);           //@ write
    order.push_back({balance, (int)order.size()});                 //@ write
  }
  sort(order.begin(), order.end());                                //@ sort
  int best = 0;
  pair<int, int> start = order[0];                                 //@ first
  for (auto [balance, moment] : order) {
    if (balance != start.first) start = {balance, moment};         //@ group
    int length = moment - start.second;                            //@ length
    if (length > best) best = length;                              //@ longer
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'first-time',
      name: 'Note when each balance came first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk with one lookup for each entry. The map holds at most one note for each different balance, n + 1 of them.',
      idea: [
        'Nobody has to wait until all balances are written down. After each entry the only question is: was the balance the same at some earlier moment?',
        'If so, everybody who came in between has been matched by somebody who left, and all entries since then form an even stretch.',
        'A map notes for each balance after how many entries it came first. A balance that comes again leaves the note as it is, because the early moment gives the longer stretch.',
      ],
      right: 'Take the longest even stretch and look at its two ends: the balance there is the same. When the walk reaches its last entry, the map knows this balance already. The noted moment cannot be later than the start of the stretch, because notes are made at the first occasion and never changed. So this length is found.',
      use: 'The usual way. It works for every question that can be turned into “the running total is the same at both ends”.',
      views: { log: { type: 'row', label: 'log' }, balances: { type: 'row', label: 'balance after 0, 1, 2 … entries' }, first: { type: 'map', label: 'first: balance → entries read' } },
      *steps({ log }) {
        const first = new Map([[0, 0]]), balances = [0]
        let balance = 0, best = 0, win = []
        yield { at: 'begin', say: 'The balance is the ones minus the zeros so far. When a balance comes back, the entries since then are even. At the start it is 0, so note 0 after 0 entries.', vars: { balance, best }, log: { cells: log }, balances: { cells: balances, tone: { kept: [0] } }, first: { pairs: first, tone: { kept: [0] } } }
        for (let i = 0; i < log.length; i++) {
          balance += log[i] === 1 ? 1 : -1
          balances.push(balance)
          const vars = () => ({ i, balance, best }), move = `${log[i]}: one ${log[i] ? 'in' : 'out'}, the balance is ${balance}.`
          if (!first.has(balance)) {
            first.set(balance, i + 1)
            yield { at: ['read', 'note'], say: `${move} That is new, so note that it came after ${entries(i + 1)}.`, vars: vars(), log: { cells: log, at: { i }, tone: { now: [i] } }, balances: { cells: balances, tone: { kept: [i + 1] } }, first: { pairs: first, tone: { kept: [balance] } } }
            continue
          }
          const from = first.get(balance), length = i + 1 - from, more = length > best
          if (more) { best = length; win = [from, i + 1] }
          yield {
            at: more ? ['read', 'again', 'longer'] : ['read', 'again'],
            say: `${move} It was ${balance} after ${entries(from)} too, so the ${length} since then are even. ${more ? 'The best so far.' : `Not more than ${best}.`}`,
            vars: vars(),
            log: { cells: log, at: { i }, span: { even: [from, i] }, tone: { [more ? 'good' : 'kept']: range(from, i + 1) } },
            balances: { cells: balances, tone: { [more ? 'good' : 'pair']: [from, i + 1] } },
            first: { pairs: first, tone: { [more ? 'good' : 'pair']: [balance] } },
          }
        }
        yield { at: 'end', say: `The log is through. The longest even stretch has ${entries(best)}.`, vars: { best }, log: { cells: log, span: {}, tone: { good: range(...win) } }, balances: { cells: balances, tone: { good: win } }, first: { pairs: first } }
        return best
      },
      code: {
        python: `
def longest_even(log):
    first = {0: 0}                                   #@ begin
    balance = best = 0                               #@ begin
    for i, entry in enumerate(log):
        balance += 1 if entry else -1                #@ read
        if balance not in first:
            first[balance] = i + 1                   #@ note
        elif i + 1 - first[balance] > best:          #@ again
            best = i + 1 - first[balance]            #@ longer
    return best                                      #@ end
`,
        js: `
function longestEven(log) {
  const first = new Map([[0, 0]]);                   //@ begin
  let balance = 0, best = 0;                         //@ begin
  for (let i = 0; i < log.length; i++) {
    balance += log[i] === 1 ? 1 : -1;                //@ read
    if (!first.has(balance)) {
      first.set(balance, i + 1);                     //@ note
    } else if (i + 1 - first.get(balance) > best) {  //@ again
      best = i + 1 - first.get(balance);             //@ longer
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestEven(int[] log) {
    Map<Integer, Integer> first = new HashMap<>();
    first.put(0, 0);                                   //@ begin
    int balance = 0, best = 0;                         //@ begin
    for (int i = 0; i < log.length; i++) {
      balance += log[i] == 1 ? 1 : -1;                 //@ read
      if (!first.containsKey(balance)) {
        first.put(balance, i + 1);                     //@ note
      } else if (i + 1 - first.get(balance) > best) {  //@ again
        best = i + 1 - first.get(balance);             //@ longer
      }
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int longestEven(const vector<int>& log) {
  unordered_map<int, int> first = {{0, 0}};          //@ begin
  int balance = 0, best = 0;                         //@ begin
  for (int i = 0; i < (int)log.size(); i++) {
    balance += log[i] == 1 ? 1 : -1;                 //@ read
    if (!first.count(balance)) {
      first[balance] = i + 1;                        //@ note
    } else if (i + 1 - first[balance] > best) {      //@ again
      best = i + 1 - first[balance];                 //@ longer
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Notes the last time of a balance, not the first',
      js: `
function longestEven(log) {
  const seen = new Map([[0, 0]]);
  let balance = 0, best = 0;
  for (let i = 0; i < log.length; i++) {
    balance += log[i] === 1 ? 1 : -1;
    if (seen.has(balance)) best = Math.max(best, i + 1 - seen.get(balance));
    seen.set(balance, i + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the moment before the first entry',
      js: `
function longestEven(log) {
  const first = new Map();
  let balance = 0, best = 0;
  for (let i = 0; i < log.length; i++) {
    balance += log[i] === 1 ? 1 : -1;
    if (first.has(balance)) best = Math.max(best, i - first.get(balance));
    else first.set(balance, i);
  }
  return best;
}
`,
    },
    {
      name: 'Takes twice the rarer value of the whole log',
      js: `
function longestEven(log) {
  const ones = log.filter((x) => x === 1).length;
  return 2 * Math.min(ones, log.length - ones);
}
`,
    },
    {
      name: 'Looks only for zeros in a row next to ones in a row',
      js: `
function longestEven(log) {
  let before = 0, run = 0, best = 0;
  for (let i = 0; i < log.length; i++) {
    if (i > 0 && log[i] === log[i - 1]) run++;
    else { before = run; run = 1; }
    best = Math.max(best, 2 * Math.min(before, run));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing over the note', text: 'When a balance comes again, its old note has to stay. With the later moment in the map the next stretch begins too late and comes out too short.', wrong: 'Notes the last time of a balance, not the first', shows: { log: [1, 0, 1, 0] } },
    { title: 'Leaving out the start', text: 'The balance is 0 before anything was read. Without this note no stretch can begin at place 0, and a log that is even as a whole gives too little.', wrong: 'Forgets the moment before the first entry', shows: { log: [0, 1] } },
    { title: 'Counting over the whole log', text: 'Three zeros and three ones somewhere in the log do not make a stretch of six. Entries in between that belong to neither side get in the way.', wrong: 'Takes twice the rarer value of the whole log', shows: { log: [0, 1, 1, 1, 0] } },
    { title: 'Expecting tidy blocks', text: 'In an even stretch zeros and ones may alternate as they like. Whoever measures only blocks finds two entries in 1, 0, 1, 0 and misses the four.', wrong: 'Looks only for zeros in a row next to ones in a row', shows: { log: [1, 0, 1, 0] } },
    { title: 'Trying a window that grows and shrinks', text: 'A longer stretch can be more even or less even, both happens. So there is no rule that tells a window which end to move, and the usual sliding window gets stuck.' },
  ],
  questions: [
    { q: 'Why count a zero as minus one?', a: 'Then “as many zeros as ones” becomes “the sum is 0”, and a sum is easy to carry along. With the plain values 0 and 1 the zeros would leave no trace in the total.' },
    { q: 'Can I do it without a hash map?', a: 'Yes. The balance always lies between -n and n, so a list with 2n + 1 places does the same job. Balance b has its note at place b + n. That is often quicker, but it takes the full room also for short climbs.' },
    { q: 'How do I return the stretch itself?', a: 'Whenever a longer one is found, keep `first[balance]` and `i` as well. The stretch begins at the first of these places and ends at the second.' },
    { q: 'What if I want to count all even stretches?', a: 'Then the first moment is not enough. Count in the map how often each balance has occurred, and add that number each time the balance comes again.' },
    { q: 'Does it work with three kinds of entries?', a: 'Yes, with two differences instead of one, for example a minus b and b minus c. Use the pair as the key. Both have to be the same at the start and at the end of the stretch.' },
  ],
  related: ['count-stretches-with-given-sum', 'longest-run-of-ones-with-k-flips', 'longest-stretch-without-repeats'],
}
