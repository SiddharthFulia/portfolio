const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const months = (n) => (n === 1 ? '1 month' : `${n} months`)

export default {
  rank: 677,
  title: 'Farthest pair that does not fall',
  also: ['maximum width ramp', 'maximum j minus i with a[j] at least a[i]', 'longest distance between a smaller and a larger element'],
  level: 'medium',
  sections: ['two-pointers', 'stacks-and-queues'],
  tags: ['monotonic stack', 'two pointers', 'sorting'],
  topics: ['arrays', 'stacks'],
  about: 'Find two places in a list as far apart as possible, so that the later number is not below the earlier one.',

  task: [
    'A shop has written down its sales month by month: `sales[i]` belongs to month `i`. The owner wants to print on a poster: “Our sales have not gone down in so many months.”',
    'He compares only two months, an earlier one `i` and a later one `j`. The poster is allowed if `sales[j]` is at least as large as `sales[i]`. What happened in between, he does not say.',
    'Return the largest number of months `j - i` he can print. Return 0 if every later month was worse than all months before it.',
  ],
  call: {
    name: 'longestClaim',
    takes: { sales: { type: 'int[]', label: 'Sales per month', min: 0, max: 100000, least: 1, upTo: 50000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { sales: [6, 8, 3, 5, 2, 7, 4, 1] }, out: 5, why: 'Month 0 had 6 and month 5 had 7. Month 1 with 8 is out of reach, and from month 2 it goes on to month 6: that is only 4.' },
    { in: { sales: [9, 7, 4, 2] }, out: 0, why: 'It only went down. There is no honest pair of two months.' },
    { in: { sales: [5, 1, 1, 1, 5] }, out: 4, why: 'The last month was as good as the first. That is not less, so the poster may say 4 months.' },
    { in: { sales: [7, 2, 9, 3, 1] }, out: 2, why: 'From the 7 to the 9 it is 2 months, and from the 2 to the 3 as well. Nothing reaches further.' },
  ],
  limits: [
    { is: '1 to 50,000 months', so: 'There are 1.25 billion pairs of months. Looking at each takes seconds.' },
    { is: 'Sales from 0 to 100,000', so: 'Small numbers, and equal ones will come up. Equal counts as not fallen.' },
  ],
  hints: [
    'Think about the earlier month of the pair. Month 0 had 6 and month 1 had 8. Can month 1 ever be a better start than month 0?',
    'Only a month that is lower than all months before it is worth trying as a start. These months go down from left to right.',
    'Now walk through the ends, from the last month backwards. If a start has found its partner, can an end further left still help this start?',
  ],
  asks: {
    views: { sales: { type: 'row', label: 'sales of each month', bars: true } },
    *steps({ sales }) {
      const draw = (say, tone = {}, span) => ({ say, sales: { cells: sales, tone, span: span ? { claim: span } : {} } })
      yield draw('Sales of eight months. On the whole it went down.')
      yield draw('From month 2 to month 3 they rose from 3 to 5. The poster may say 1 month, but that sounds poor.', { pair: [2, 3] }, [2, 3])
      yield draw('Months 0 and 7 are the farthest apart, but 1 is less than 6. That would be a lie.', { bad: [0, 7] }, [0, 7])
      yield draw('Month 5 had 7, and that is at least the 6 of month 0. “Not gone down in 5 months.”', { good: [0, 5] }, [0, 5])
      yield draw('In between there were bad months. The poster does not mention them. The answer is 5.', { good: [0, 5], bad: [2, 3, 4] }, [0, 5])
    },
  },
  hidden: [
    { name: 'A single month', in: { sales: [4] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All months the same', in: { sales: [3, 3, 3, 3] }, breaks: 'Code that wants the later month to be larger.', catches: ['Wants the later month to be larger'] },
    { name: 'Always up', in: { sales: [1, 2, 4, 8] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'The first month was the best', in: { sales: [9, 2, 5, 1, 6, 3] }, breaks: 'Code that starts only from the first month.', catches: ['Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down', 'Starts only from the first month'] },
    { name: 'The last month was the worst', in: { sales: [5, 6, 7, 4, 1] }, breaks: 'Code that goes from the worst month to the best month behind it.', catches: ['Goes from the worst month to the best month behind it'] },
    { name: 'The lowest month is not the best start', in: { sales: [4, 6, 3, 5, 0, 2] }, breaks: 'Code that takes the longest time without any month going down.', catches: ['Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down'] },
    { name: 'The best month is not the best end', in: { sales: [2, 9, 4, 3, 2] }, breaks: 'Code that wants the later month to be larger, or that takes the longest time without any month going down.', catches: ['Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down', 'Wants the later month to be larger'] },
    { name: 'Only the last step goes up', in: { sales: [8, 6, 5, 0, 1] }, breaks: 'Code that starts only from the first month.', catches: ['Starts only from the first month'] },
    { name: 'Zeros at both ends', in: { sales: [0, 5, 3, 0] }, breaks: 'Code that goes from the worst month to the best month behind it, or that wants the later month to be larger.', catches: ['Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down', 'Wants the later month to be larger'] },
    { name: 'The largest numbers', in: { sales: [100000, 0, 99999, 100000, 1] }, breaks: 'Code that takes the longest time without any month going down, or that goes from the worst month to the best month behind it.', catches: ['Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Compare every pair of months” runs out of time here in Python.', catches: ['every-pair: python', 'Goes from the worst month to the best month behind it', 'Takes the longest time without any month going down', 'Starts only from the first month'], near: ['every-pair: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare every pair of months” runs out of time here in Python.', catches: ['every-pair: python'], near: ['every-pair: js, java, cpp'] },
  ],
  // On the whole downwards, otherwise the first and the last month are nearly always the answer
  random: (r, n = r.int(1, 9)) => {
    const top = n > 9 ? 100000 : 9, rough = n > 9 ? r.pick([200, 5000, 30000]) : 4
    return { sales: range(0, n).map((i) => Math.max(0, Math.min(top, Math.round(top * (1 - i / n)) + r.int(-rough, rough)))) }
  },
  worst: (n) => ({ sales: range(0, n).map((i) => 2 * (n - i) - 2) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair of months',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each month is compared with all months behind it, which makes n · (n − 1) / 2 comparisons.',
      idea: 'Take each month as the start, and look at all later months. Whenever a later one is at least as large, measure the distance and keep the largest.',
      right: 'Every pair of an earlier and a later month is looked at once, so the farthest honest one is among them. If none is honest, the 0 from the beginning stays.',
      use: 'For lists of a few thousand numbers, or to check the faster ways.',
      views: { sales: { type: 'row', label: 'sales of each month', bars: true } },
      *steps({ sales }) {
        const n = sales.length
        let best = 0, pair = []
        yield { at: 'begin', say: 'Nothing has been found yet, so the claim is 0 months.', vars: { best }, sales: { cells: sales } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const fits = sales[j] >= sales[i], better = fits && j - i > best
          if (better) { best = j - i; pair = [i, j] }
          yield {
            at: better ? ['look', 'best'] : 'look',
            say: `Months ${i} and ${j}: ${sales[j]} is ${fits ? 'not less' : 'less'} than ${sales[i]}.${better ? ` That is ${months(best)}, the best so far.` : fits ? ` But ${months(j - i)} ${j - i === 1 ? 'is' : 'are'} not more than ${best}.` : ''}`,
            vars: { best }, sales: { cells: sales, at: { i, j }, tone: { [better ? 'good' : fits ? 'pair' : 'bad']: [i, j] }, span: { [better ? 'claim' : 'pair']: [i, j] } },
          }
        }
        yield { at: 'end', say: best ? `All pairs were compared. The poster may say ${months(best)}, from ${pair[0]} to ${pair[1]}.` : 'All pairs were compared, and none is honest. The answer is 0.', vars: { best }, sales: { cells: sales, tone: { good: pair }, span: best ? { claim: pair } : {} } }
        return best
      },
      code: {
        python: `
def longest_claim(sales):
    best = 0                                  #@ begin
    for i in range(len(sales)):
        for j in range(i + 1, len(sales)):
            if sales[j] >= sales[i] and j - i > best:   #@ look
                best = j - i                  #@ best
    return best                               #@ end
`,
        js: `
function longestClaim(sales) {
  let best = 0;                               //@ begin
  for (let i = 0; i < sales.length; i++) {
    for (let j = i + 1; j < sales.length; j++) {
      if (sales[j] >= sales[i] && j - i > best) {   //@ look
        best = j - i;                         //@ best
      }
    }
  }
  return best;                                //@ end
}
`,
        java: `
class Solution {
  static int longestClaim(int[] sales) {
    int best = 0;                             //@ begin
    for (int i = 0; i < sales.length; i++) {
      for (int j = i + 1; j < sales.length; j++) {
        if (sales[j] >= sales[i] && j - i > best) {   //@ look
          best = j - i;                       //@ best
        }
      }
    }
    return best;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestClaim(const vector<int>& sales) {
  int n = sales.size();
  int best = 0;                               //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (sales[j] >= sales[i] && j - i > best) {   //@ look
        best = j - i;                         //@ best
      }
    }
  }
  return best;                                //@ end
}
`,
      },
    },
    {
      id: 'from-worst-to-best',
      name: 'Go from the worst month to the best',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the months takes the most time. After it one walk over them is enough.',
      idea: 'Sort the months by their sales, the worst first. Months with equal sales stay in the order of time. If you walk along this row, all months you have passed sold no more than the current one. So each of them could be its start, and the earliest one of them is the best.',
      right: 'For the current month as the end, the honest starts are exactly the earlier months with the same or lower sales, and they all stand before it in the sorted row. The earliest month seen so far is the farthest one. If it is later than the current month, the distance is negative and changes nothing.',
      use: 'When the months are sorted by sales anyway, or when you do not think of the pile.',
      views: { sales: { type: 'row', label: 'sales of each month', bars: true }, order: { type: 'row', label: 'months, from the worst to the best', index: false } },
      *steps({ sales }) {
        const n = sales.length, order = range(0, n).sort((a, b) => sales[a] - sales[b] || a - b)
        let best = 0, first = order[0], pair = []
        yield { at: 'sort', say: `The months sorted by their sales. Month ${order[0]} was the worst with ${sales[order[0]]}, month ${order[n - 1]} the best with ${sales[order[n - 1]]}.`, vars: { best }, sales: { cells: sales }, order: { cells: order } }
        for (let k = 0; k < n; k++) {
          const j = order[k], earlier = j < first || k === 0, better = !earlier && j - first > best, from = first
          if (earlier) first = j
          if (better) { best = j - first; pair = [first, j] }
          yield {
            at: better ? ['first', 'best'] : 'first',
            say: k === 0 ? `Month ${j} comes first. So far it is also the earliest month we know.` : earlier ? `Month ${j} is earlier than month ${from}. From now on it is the better start.` : `Month ${j} with ${sales[j]}. The earliest one so far is month ${first}: ${months(j - first)}${better ? ', the best so far.' : `, not more than ${best}.`}`,
            vars: { first, best }, sales: { cells: sales, tone: earlier ? { now: [j] } : { [better ? 'good' : 'pair']: [first, j] }, span: earlier ? {} : { [better ? 'claim' : 'pair']: [first, j] } },
            order: { cells: order, tone: { kept: range(0, k), [better ? 'good' : earlier ? 'now' : 'pair']: earlier ? [k] : [order.indexOf(first), k] } },
          }
        }
        yield { at: 'end', say: best ? `Every month was tried as the end. The poster may say ${months(best)}, from ${pair[0]} to ${pair[1]}.` : 'Every month was tried as the end, and none had an honest start. The answer is 0.', vars: { first, best }, sales: { cells: sales, tone: { good: pair }, span: best ? { claim: pair } : {} }, order: { cells: order } }
        return best
      },
      code: {
        python: `
def longest_claim(sales):
    order = sorted(range(len(sales)), key=lambda i: sales[i])   #@ sort
    first = order[0]
    best = 0
    for j in order:
        first = min(first, j)                 #@ first
        if j - first > best:
            best = j - first                  #@ best
    return best                               #@ end
`,
        js: `
function longestClaim(sales) {
  const order = [...sales.keys()].sort((a, b) => sales[a] - sales[b] || a - b);   //@ sort
  let first = order[0], best = 0;
  for (const j of order) {
    first = Math.min(first, j);               //@ first
    if (j - first > best) {
      best = j - first;                       //@ best
    }
  }
  return best;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestClaim(int[] sales) {
    Integer[] order = new Integer[sales.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(sales[a], sales[b]));   //@ sort
    int first = order[0], best = 0;
    for (int j : order) {
      first = Math.min(first, j);             //@ first
      if (j - first > best) {
        best = j - first;                     //@ best
      }
    }
    return best;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int longestClaim(const vector<int>& sales) {
  vector<int> order(sales.size());
  iota(order.begin(), order.end(), 0);
  auto worse = [&](int a, int b) { return sales[a] < sales[b]; };
  stable_sort(order.begin(), order.end(), worse);   //@ sort
  int first = order[0], best = 0;
  for (int j : order) {
    first = min(first, j);                    //@ first
    if (j - first > best) {
      best = j - first;                       //@ best
    }
  }
  return best;                                //@ end
}
`,
      },
    },
    {
      id: 'only-new-lows',
      name: 'Keep only the starts that can win',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each month is put on the pile at most once and taken off at most once. So the inner loop makes at most n steps in all.',
      idea: [
        '**Which months are useful as a start?** Month 1 had 8 and month 0 had 6. Every end that is good for the 8 is good for the 6 too, and month 0 is earlier. So month 1 can never win. Only a month lower than all before it is worth keeping. Put these on a pile: the lowest is on top.',
        '**Which ends are useful?** Come from the right, because late ends are the far ones. If the current month is at least the top of the pile, the two make an honest pair, and it is the best one for this start: every other end for it is further left. Measure, and take the start off.',
        'Then look at the next start on the pile, which is earlier and higher. Perhaps the current month is enough for that one too. If not, go one month to the left.',
      ],
      right: 'A month that is not a new low has an earlier one at its left that is not higher, and that one is always the better start. So the best start is on the pile. Each start is taken off by the first month from the right that reaches it, and that is its farthest partner. A higher start waits below it, and no month that has passed could have been enough for it, because it was not even enough for the lower one on top.',
      use: 'The fastest way, for long lists. The idea to throw away candidates that can never win helps in many other tasks.',
      views: { sales: { type: 'row', label: 'sales of each month', bars: true }, pile: { type: 'stack', label: 'pile: months that are useful as a start' } },
      *steps({ sales }) {
        const n = sales.length, pile = []
        let best = 0, pair = []
        for (let i = 0; i < n; i++) {
          const low = !pile.length || sales[i] < sales[pile.at(-1)], top = pile.at(-1)
          if (low) pile.push(i)
          yield {
            at: low ? ['low', 'keep'] : 'low',
            say: i === 0 ? `Month 0 with ${sales[0]} is a useful start. Nothing is earlier.` : low ? `Month ${i}: ${sales[i]} is lower than all before it. A useful start.` : `Month ${i}: ${sales[i]} is not below the ${sales[top]} of month ${top}, which is earlier. As a start it can never win.`,
            vars: {}, sales: { cells: sales, at: { i }, tone: { kept: pile.filter((p) => p !== i), [low ? 'now' : 'bad']: [i] } },
            pile: { cells: [...pile], tone: low ? { now: [pile.length - 1] } : {} },
          }
        }
        for (let j = n - 1; j >= 0 && pile.length; j--) {
          const top = pile.at(-1)
          if (sales[top] > sales[j]) {
            yield { at: 'end-at', say: `Now from the right. Month ${j} has ${sales[j]}, less than the ${sales[top]} on top. No start is low enough for it.`, vars: { best }, sales: { cells: sales, at: { j }, tone: { kept: pile, bad: [j] } }, pile: { cells: [...pile], tone: { bad: [pile.length - 1] } } }
            continue
          }
          while (pile.length && sales[pile.at(-1)] <= sales[j]) {
            const i = pile.at(-1), better = j - i > best
            if (better) { best = j - i; pair = [i, j] }
            yield {
              at: ['end-at', 'match'],
              say: i === j ? `Month ${j} meets itself, that is 0 months. Take it off the pile.` : `Month ${j} has ${sales[j]}, at least the ${sales[i]} of month ${i}: ${months(j - i)}${better ? ', the best so far' : `, not more than ${best}`}. Month ${i} is done.`,
              vars: { best }, sales: { cells: sales, at: { j }, tone: { kept: pile.slice(0, -1), [better ? 'good' : 'pair']: [...new Set([i, j])] }, span: i === j ? {} : { [better ? 'claim' : 'pair']: [i, j] } },
              pile: { cells: [...pile], tone: { [better ? 'good' : 'pair']: [pile.length - 1] } },
            }
            pile.pop()
          }
        }
        yield { at: 'end', say: best ? `No start is left. The poster may say ${months(best)}, from ${pair[0]} to ${pair[1]}.` : 'No start is left, and each one only met itself. The answer is 0.', vars: { best }, sales: { cells: sales, tone: { good: pair }, span: best ? { claim: pair } : {} }, pile: { cells: [] } }
        return best
      },
      code: {
        python: `
def longest_claim(sales):
    pile = []
    for i, amount in enumerate(sales):
        if not pile or amount < sales[pile[-1]]:       #@ low
            pile.append(i)                             #@ keep
    best = 0
    for j in range(len(sales) - 1, -1, -1):
        while pile and sales[pile[-1]] <= sales[j]:    #@ end-at
            best = max(best, j - pile.pop())           #@ match
    return best                                        #@ end
`,
        js: `
function longestClaim(sales) {
  const pile = [];
  for (let i = 0; i < sales.length; i++) {
    if (!pile.length || sales[i] < sales[pile.at(-1)]) {   //@ low
      pile.push(i);                                    //@ keep
    }
  }
  let best = 0;
  for (let j = sales.length - 1; j >= 0; j--) {
    while (pile.length && sales[pile.at(-1)] <= sales[j]) {       //@ end-at
      best = Math.max(best, j - pile.pop());           //@ match
    }
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestClaim(int[] sales) {
    Deque<Integer> pile = new ArrayDeque<>();
    for (int i = 0; i < sales.length; i++) {
      if (pile.isEmpty() || sales[i] < sales[pile.peek()]) {       //@ low
        pile.push(i);                                  //@ keep
      }
    }
    int best = 0;
    for (int j = sales.length - 1; j >= 0; j--) {
      while (!pile.isEmpty() && sales[pile.peek()] <= sales[j]) {  //@ end-at
        best = Math.max(best, j - pile.pop());         //@ match
      }
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestClaim(const vector<int>& sales) {
  int n = sales.size();
  vector<int> pile;
  for (int i = 0; i < n; i++) {
    if (pile.empty() || sales[i] < sales[pile.back()]) {       //@ low
      pile.push_back(i);                               //@ keep
    }
  }
  int best = 0;
  for (int j = n - 1; j >= 0; j--) {
    while (!pile.empty() && sales[pile.back()] <= sales[j]) {  //@ end-at
      best = max(best, j - pile.back());               //@ match
      pile.pop_back();
    }
  }
  return best;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes from the worst month to the best month behind it',
      js: `
function longestClaim(sales) {
  let low = 0;
  for (let i = 1; i < sales.length; i++) if (sales[i] < sales[low]) low = i;
  let top = low;
  for (let j = low + 1; j < sales.length; j++) if (sales[j] >= sales[top]) top = j;
  return top - low;
}
`,
    },
    {
      name: 'Takes the longest time without any month going down',
      js: `
function longestClaim(sales) {
  let best = 0, start = 0;
  for (let i = 1; i < sales.length; i++) {
    if (sales[i] < sales[i - 1]) start = i;
    best = Math.max(best, i - start);
  }
  return best;
}
`,
    },
    {
      name: 'Starts only from the first month',
      js: `
function longestClaim(sales) {
  let j = sales.length - 1;
  while (sales[j] < sales[0]) j--;
  return j;
}
`,
    },
    {
      name: 'Wants the later month to be larger',
      js: `
function longestClaim(sales) {
  let best = 0;
  const pile = [];
  for (let i = 0; i < sales.length; i++) if (!pile.length || sales[i] < sales[pile[pile.length - 1]]) pile.push(i);
  for (let j = sales.length - 1; j >= 0; j--) {
    while (pile.length && (sales[pile[pile.length - 1]] < sales[j] || pile[pile.length - 1] >= j)) best = Math.max(best, j - pile.pop());
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Worst month to best month', text: 'That pair has the largest rise, but nobody asked for a large rise. A tiny one, or none at all, over a longer time is better here.', wrong: 'Goes from the worst month to the best month behind it', shows: { sales: [5, 1, 9, 5] } },
    { title: 'Looking at the months in between', text: 'The poster compares two months only. In between the sales may fall as deep as they like, so a row of months that never falls is a different question.', wrong: 'Takes the longest time without any month going down', shows: { sales: [4, 1, 6] } },
    { title: 'Only the first month as a start', text: 'The earliest start is tempting. But if month 0 was a very good one, hardly any later month reaches it, and a lower start gets further.', wrong: 'Starts only from the first month', shows: { sales: [9, 2, 3, 4] } },
    { title: 'Forgetting equal months', text: 'If sales are the same, they have not gone down. So the comparison needs `<=` and not `<`.', wrong: 'Wants the later month to be larger', shows: { sales: [5, 1, 5] } },
  ],
  questions: [
    { q: 'What does this teach about posters?', a: 'Be careful when somebody picks both dates himself. In the first example the sales fell from 6 to 1, and still “not gone down in 5 months” is true, word for word. Ask for the whole curve.' },
    { q: 'Why do the ends come from the right?', a: 'Because then the first end that reaches a start is its farthest one. From the left it would be the nearest one, and the start would have to stay on the pile and be compared again and again.' },
    { q: 'Can I thin out the ends as well?', a: 'Yes. A useful end is a month higher than all behind it. Two pointers can walk over the useful starts and the useful ends together. It is as fast as the pile, and some find it easier to see.' },
    { q: 'How do I also get the two months?', a: 'Remember `i` and `j` whenever the best distance grows. If the task wants the earliest such pair: the first way meets it first, so there keep the pair you have when a distance is equal. The other two ways meet the later pairs first, so there take the new one.' },
    { q: 'Why can the loop stop when the pile is empty?', a: 'Every start has then found its farthest partner. The months that are left can only be nearer ends. The code goes on anyway, because an empty pile costs almost nothing.' },
  ],
  related: ['next-larger-value-to-the-right', 'best-day-to-buy-and-sell', 'longest-increasing-subsequence'],
}
