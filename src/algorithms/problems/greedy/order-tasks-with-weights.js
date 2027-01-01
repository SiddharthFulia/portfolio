const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const boatsOf = (boats) => boats.map(([days, fee], i) => ({ days, fee, name: NAMES[i] ?? `${i}` }))
const round = (x) => `${Math.round(x * 100) / 100}`
const daysOf = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
// When each boat is ready, if they are repaired in this order
const readyOf = (list) => { let day = 0; return list.map((b) => (day += b.days)) }
const costOf = (list) => { const ready = readyOf(list); return list.reduce((s, b, i) => s + b.fee * ready[i], 0) }
// The time line and the table under it. Of the last two rows only the first `done` columns are filled in.
const dock = (list, tone, share, done = list.length) => {
  const ready = readyOf(list), show = (f) => list.map((b, i) => (i < done ? f(b, i) : ''))
  const cells = Object.fromEntries(Object.entries(tone).map(([name, at]) => [name, at.flatMap((c) => [[0, c], [1, c]])]))
  return {
    time: { bars: list.map((b, i) => [ready[i] - b.days, ready[i], b.name]), row: list.map(() => 0), tone },
    table: { top: list.map((b) => b.name), left: ['days', 'fee', ...(share ? ['fee / days'] : []), 'ready', 'costs'], rows: [list.map((b) => b.days), list.map((b) => b.fee), ...(share ? [list.map((b) => round(b.fee / b.days))] : []), show((b, i) => ready[i]), show((b, i) => b.fee * ready[i])], tone: cells },
  }
}
const VIEWS = { time: { type: 'intervals', label: 'in the dock, day by day' }, table: { type: 'grid', label: 'boats in this order' } }

export default {
  rank: 545,
  title: 'Cheapest order for tasks with weights',
  known: ["Smith's rule"],
  also: ['weighted shortest processing time', 'minimum weighted completion time', 'order jobs by weight and length'],
  level: 'hard',
  sections: ['sorting'],
  tags: ['greedy', 'sorting'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'Every task takes some days and costs a fee for each day until it is done. In which order is the total smallest?',

  task: [
    'A boatyard has a single dock, so the boats are repaired one after another, without a break. Boat `i` is given as `[days, fee]`: its repair takes `days` days, and until it is **ready** the yard pays its owner `fee` for every day, from the very first day on.',
    'If a boat is ready after 7 days and its fee is 6, it costs 42, no matter how long its own repair took. You choose the order. Return the smallest amount that the yard has to pay for all boats together.',
  ],
  call: {
    name: 'smallestCost',
    takes: { boats: { type: 'int[][]', label: 'Boats, days and fee', min: 1, max: 1000, least: 1, upTo: 20000, most: 6 } },
    gives: 'long',
    valid({ boats }) {
      const odd = boats.find((x) => x.length !== 2)
      if (odd) return `[${odd.join(', ')}] is no boat. Write two numbers, the days and the fee.`
    },
  },
  examples: [
    { in: { boats: [[1, 2], [3, 3], [2, 8], [4, 6]] }, out: 94, why: 'The order [2, 8], [1, 2], [4, 6], [3, 3]. They are ready after 2, 3, 7 and 10 days: 16 + 6 + 42 + 30.' },
    { in: { boats: [[4, 1], [1, 1], [2, 1]] }, out: 11, why: 'With equal fees the shortest repair goes first: 1 + 3 + 7.' },
    { in: { boats: [[2, 4], [1, 2]] }, out: 14, why: 'Here both orders cost the same, 8 + 6 or 2 + 12.' },
  ],
  limits: [
    { is: '1 to 20,000 boats', so: 'With 12 boats there are 479 million orders already. So the right order has to follow from a rule.' },
    { is: '1 to 1,000 days, fee from 1 to 1,000', so: 'The total can reach 200 trillion. That does not fit into 32 bits, so Java and C++ need 64.' },
  ],
  hints: [
    'What would you do if all fees were equal? And if all repairs took equally long? Now you need one rule for both.',
    'Look at two boats that follow each other, and swap them. Which boats are ready on another day now, and which are not?',
    'If A comes right before B, then B waits the days of A, which costs A.days · B.fee. The other way round it is B.days · A.fee. Keep the cheaper one of the two.',
  ],
  asks: {
    views: VIEWS,
    *steps({ boats }) {
      const list = boatsOf(boats), [a, b, c, d] = list
      yield { say: 'Four boats, one dock. The number of days tells how long the repair takes, the fee is paid for each day until the boat is ready.', vars: {}, ...dock(list, {}, false, 0) }
      yield { say: 'In the order given, A is ready after 1 day, B after 4, C after 6 and D after 10. Fee times days gives 2 + 12 + 48 + 60 = 122.', vars: { total: costOf(list) }, ...dock(list, {}) }
      yield { say: 'C is expensive: 8 for every day. Two boats before it mean that the fee is paid for 4 days in which nobody works on C.', vars: { total: costOf(list) }, ...dock(list, { bad: [2] }) }
      yield { say: 'The shortest first gives 104. The small boat A gets ready early, but the quick repairs are not always the ones with a high fee.', vars: { total: costOf([a, c, b, d]) }, ...dock([a, c, b, d], { now: [0] }) }
      yield { say: 'The highest fee first gives 99. C is ready early now, but D with its 4 days holds up the others.', vars: { total: costOf([c, d, b, a]) }, ...dock([c, d, b, a], { now: [0] }) }
      yield { say: 'This order costs 94. None of the 24 orders is cheaper, so the answer is 94. Only the number is asked for.', vars: { total: costOf([c, a, d, b]) }, ...dock([c, a, d, b], { good: [0, 1, 2, 3] }) }
    },
  },
  cases: [
    { name: 'One boat', in: { boats: [[5, 3]] } },
    { name: 'All equally long', in: { boats: [[2, 1], [2, 5], [2, 3]] } },
    { name: 'All alike', in: { boats: [[3, 2], [3, 2], [3, 2]] } },
    { name: 'A long one with a high fee', in: { boats: [[1, 1], [6, 9], [2, 2]] } },
    { name: 'Close together', in: { boats: [[5, 8], [3, 5], [8, 13], [2, 3]] } },
    { name: 'More days than fee', in: { boats: [[7, 2], [9, 5], [8, 3], [6, 5]] } },
    { name: 'In the right order from the start', in: { boats: [[1, 9], [2, 8], [3, 6], [5, 5], [7, 1]] } },
    { name: 'In the wrong order from the start', in: { boats: [[7, 1], [5, 5], [3, 6], [2, 8], [1, 9]] } },
    { name: 'The largest and the smallest numbers', in: { boats: [[1000, 1000], [1, 1000], [1000, 1], [1, 1], [999, 1000]] } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(3, 6)) {
    const [d, f] = n > 6 ? [1000, 1000] : [7, 9]
    return { boats: r.list(n, () => [r.int(1, d), r.int(1, f)]) }
  },
  worst: (n) => ({ boats: Array.from({ length: n }, (_, i) => [1 + ((i * 7919) % 997), 1 + Math.floor((i * 990) / n)]) }),

  approaches: [
    {
      id: 'swap-neighbours',
      name: 'Swap neighbours as long as it gets cheaper',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A boat that comes in at the end may have to move past all the others. With many boats that is about n² / 4 swaps.',
      idea: [
        'Two boats, A right before B. What does it change if they swap? The boats before them are ready on the same days as before, and those behind them too. Only A and B themselves are ready on another day.',
        'If A is first, B waits the days of A as well: that costs A.days · B.fee. If B is first, A waits the days of B: B.days · A.fee. So **two products** tell which of the two belongs first. Take the boats one by one and move each forward as long as such a swap makes it cheaper.',
      ],
      right: [
        'Each swap makes the total smaller by exactly the difference of the two products, so it never gets worse. In the end no two neighbours are in the wrong order.',
        'That is enough. A boat with a larger fee for each of its days never stands behind one with a smaller fee for each of its days, otherwise there would be two neighbours of that kind somewhere in between. All orders in which this holds differ only in boats with the same quotient, and swapping those changes nothing.',
      ],
      use: 'When an order exists already and a boat comes in now and then. It then moves to its place with a few swaps.',
      views: VIEWS,
      *steps({ boats }) {
        const list = boatsOf(boats), n = list.length
        const draw = (at, say, tone = {}) => ({ at, say, vars: { [at === 'sum' ? 'total' : 'cost now']: costOf(list) }, ...dock(list, tone) })
        yield draw('start', `Looked for is the cheapest order. In the order given, the boats cost ${costOf(list)} together. Now compare neighbours.`)
        for (let i = 1; i < n; i++) {
          for (let j = i; j > 0; j--) {
            const a = list[j - 1], b = list[j], now = a.days * b.fee, then = b.days * a.fee, why = `${a.name} before ${b.name}: ${b.name} waits ${daysOf(a.days)} more, ${a.days} · ${b.fee} = ${now}. The other way round ${a.name} waits ${b.days}, ${b.days} · ${a.fee} = ${then}.`
            if (now <= then) { yield draw('compare', `${why} ${now === then ? 'No difference, so leave it' : 'Leave it as it is'}.`, { now: [j - 1, j] }); break }
            ;[list[j - 1], list[j]] = [b, a]
            yield draw(['compare', 'swap'], `${why} Swap, that saves ${now - then}.`, { good: [j - 1], pair: [j] })
          }
        }
        const total = costOf(list)
        yield draw('sum', `No swap of two neighbours helps any more. The order ${list.map((b) => b.name).join(', ')} costs ${total}, and that is the answer.`, { good: list.map((_, i) => i) })
        return total
      },
      code: {
        python: `
def smallest_cost(boats):
    order = list(boats)                                      #@ start
    for i in range(1, len(order)):
        j = i
        while j > 0:
            (a_days, a_fee), (b_days, b_fee) = order[j - 1], order[j]
            if a_days * b_fee <= b_days * a_fee:             #@ compare
                break
            order[j - 1], order[j] = order[j], order[j - 1]  #@ swap
            j -= 1
    total = day = 0
    for days, fee in order:
        day += days                                          #@ sum
        total += fee * day                                   #@ sum
    return total                                             #@ sum
`,
        js: `
function smallestCost(boats) {
  const order = [...boats];                                  //@ start
  for (let i = 1; i < order.length; i++) {
    for (let j = i; j > 0; j--) {
      const a = order[j - 1], b = order[j];
      if (a[0] * b[1] <= b[0] * a[1]) break;                 //@ compare
      order[j - 1] = b;                                      //@ swap
      order[j] = a;                                          //@ swap
    }
  }
  let total = 0, day = 0;
  for (const [days, fee] of order) {
    day += days;                                             //@ sum
    total += fee * day;                                      //@ sum
  }
  return total;                                              //@ sum
}
`,
        java: `
class Solution {
  static long smallestCost(int[][] boats) {
    int[][] order = boats.clone();                           //@ start
    for (int i = 1; i < order.length; i++) {
      for (int j = i; j > 0; j--) {
        int[] a = order[j - 1], b = order[j];
        if (a[0] * b[1] <= b[0] * a[1]) break;               //@ compare
        order[j - 1] = b;                                    //@ swap
        order[j] = a;                                        //@ swap
      }
    }
    long total = 0, day = 0;
    for (int[] boat : order) {
      day += boat[0];                                        //@ sum
      total += boat[1] * day;                                //@ sum
    }
    return total;                                            //@ sum
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long smallestCost(vector<vector<int>> order) {
  int n = order.size();                                      //@ start
  for (int i = 1; i < n; i++) {
    for (int j = i; j > 0; j--) {
      auto &a = order[j - 1], &b = order[j];
      if (a[0] * b[1] <= b[0] * a[1]) break;                 //@ compare
      swap(a, b);                                            //@ swap
    }
  }
  long long total = 0, day = 0;
  for (auto& boat : order) {
    day += boat[0];                                          //@ sum
    total += boat[1] * day;                                  //@ sum
  }
  return total;                                              //@ sum
}
`,
      },
    },
    {
      id: 'sort-by-fee-per-day',
      name: 'Sort by fee divided by days',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes the most time. Adding up the fees afterwards is one walk through the boats.',
      idea: [
        'The comparison of two neighbours can be written differently: A belongs before B if A.fee / A.days is larger than B.fee / B.days. That is one number for each boat, and it does not depend on the others. So sort by it, the largest first.',
        'The number says how much a day of work on this boat is worth: with a fee of 8 and 2 days, each day of work brings the yard 4 closer to getting rid of a fee. For sorting there is no need to divide. Compare the two products instead, then nothing is rounded.',
      ],
      right: [
        'Take any order in which some boat stands behind one with a smaller quotient. Then there are also two **neighbours** like that. Swap them: both lie in the dock for the same days together as before, all others are not touched, and the total gets smaller. So this order was not the cheapest one.',
        'Only orders sorted by the quotient are left. If two boats have the same one, both products are equal, and it does not matter which goes first. So all sorted orders cost the same, and that is the smallest total.',
      ],
      use: 'The usual way. The same thought helps wherever a swap of two neighbours changes only those two.',
      views: VIEWS,
      *steps({ boats }) {
        const given = boatsOf(boats), list = [...given].sort((a, b) => a.days * b.fee - b.days * a.fee), n = list.length
        let total = 0, day = 0
        yield { at: 'compare', say: 'Looked for is the cheapest order. Work out fee / days for each boat: that is what one day of work on it is worth.', vars: { day, total }, ...dock(given, {}, true, 0) }
        yield { at: 'sort', say: `Sort by that number, the largest first: ${list.map((b) => b.name).join(', ')}. If two neighbours stood the other way round, swapping them would save something.`, vars: { day, total }, ...dock(list, { now: list.map((_, i) => i) }, true, 0) }
        for (const [i, b] of list.entries()) {
          day += b.days; total += b.fee * day
          yield { at: 'sum', say: `${b.name} takes ${daysOf(b.days)} and is ready after ${daysOf(day)}. Until then it costs ${b.fee} a day, that is ${b.fee * day}. The total is ${total}.`, vars: { day, total }, ...dock(list, { good: [i], kept: list.map((_, k) => k).filter((k) => k < i) }, true, i + 1) }
        }
        yield { at: 'end', say: `All ${n === 1 ? 'is' : 'boats are'} ready after ${daysOf(day)}. The smallest total is ${total}.`, vars: { day, total }, ...dock(list, { good: list.map((_, i) => i) }, true) }
        return total
      },
      code: {
        python: `
from functools import cmp_to_key

def smallest_cost(boats):
    def compare(a, b):                                       #@ compare
        return a[0] * b[1] - b[0] * a[1]                     #@ compare
    order = sorted(boats, key=cmp_to_key(compare))           #@ sort
    total = day = 0
    for days, fee in order:
        day += days                                          #@ sum
        total += fee * day                                   #@ sum
    return total                                             #@ end
`,
        js: `
function smallestCost(boats) {
  const compare = (a, b) => a[0] * b[1] - b[0] * a[1];       //@ compare
  const order = [...boats].sort(compare);                    //@ sort
  let total = 0, day = 0;
  for (const [days, fee] of order) {
    day += days;                                             //@ sum
    total += fee * day;                                      //@ sum
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long smallestCost(int[][] boats) {
    Comparator<int[]> compare = (a, b) -> a[0] * b[1] - b[0] * a[1];     //@ compare
    int[][] order = boats.clone();
    Arrays.sort(order, compare);                             //@ sort
    long total = 0, day = 0;
    for (int[] boat : order) {
      day += boat[0];                                        //@ sum
      total += boat[1] * day;                                //@ sum
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long smallestCost(vector<vector<int>> order) {
  auto compare = [](const vector<int>& a, const vector<int>& b) {
    return a[0] * b[1] < b[0] * a[1];                        //@ compare
  };
  sort(order.begin(), order.end(), compare);                 //@ sort
  long long total = 0, day = 0;
  for (auto& boat : order) {
    day += boat[0];                                          //@ sum
    total += boat[1] * day;                                  //@ sum
  }
  return total;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the shortest repair first',
      js: `
function smallestCost(boats) {
  let day = 0, total = 0;
  for (const [days, fee] of [...boats].sort((a, b) => a[0] - b[0])) { day += days; total += fee * day; }
  return total;
}
`,
    },
    {
      name: 'Takes the highest fee first',
      js: `
function smallestCost(boats) {
  let day = 0, total = 0;
  for (const [days, fee] of [...boats].sort((a, b) => b[1] - a[1])) { day += days; total += fee * day; }
  return total;
}
`,
    },
    {
      name: 'Sorts by fee minus days',
      js: `
function smallestCost(boats) {
  let day = 0, total = 0;
  for (const [days, fee] of [...boats].sort((a, b) => b[1] - b[0] - (a[1] - a[0]))) { day += days; total += fee * day; }
  return total;
}
`,
    },
    {
      name: 'Divides without the part after the point',
      js: `
function smallestCost(boats) {
  const worth = ([days, fee]) => Math.floor(fee / days);
  let day = 0, total = 0;
  for (const [days, fee] of [...boats].sort((a, b) => worth(b) - worth(a))) { day += days; total += fee * day; }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at only one of the two numbers', text: 'The shortest first is right if all fees are equal, the highest fee first if all repairs take equally long. Mixed boats need both numbers. Here the shortest first costs 104 and not 94.', wrong: 'Takes the shortest repair first', shows: { boats: [[1, 2], [3, 3], [2, 8], [4, 6]] } },
    { title: 'Taking the difference in place of the quotient', text: 'Fee minus days mixes two units: if you count in hours, the order changes, although the boats are the same. The quotient does not have this fault. Test a rule on small examples before you trust it.', wrong: 'Sorts by fee minus days', shows: { boats: [[1, 2], [3, 3], [2, 8], [4, 6]] } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ `fee / days` drops everything after the point, so 3 / 2 and 1 / 1 look alike. Compare the two products instead. They are whole numbers and exact.', wrong: 'Divides without the part after the point', shows: { boats: [[1, 2], [3, 3], [2, 8], [4, 6]] } },
  ],
  questions: [
    { q: 'Why is it enough to look at neighbours?', a: 'Because every order can be sorted by swapping neighbours only, and each of these swaps can be judged on its own. If boats that are far apart are swapped, everything in between is ready on other days, and the calculation gets long.' },
    { q: 'What is left of it when all fees are equal?', a: 'Then the quotient is largest for the shortest repair, so the shortest goes first. This is the rule for the smallest total waiting time.' },
    { q: 'What if a boat arrives only after some days?', a: 'Then it may pay to keep the dock empty for a day and wait for an expensive one. The swap argument fails, and no quick method is known that always finds the best order.' },
    { q: 'What if there are two docks?', a: 'With equal fees the shortest first still works, always on the dock that is free first. With different fees the question becomes hard, because the boats have to be shared out well between the docks.' },
    { q: 'Could the products get too large?', a: 'Not here: 1,000 times 1,000 is a million. With numbers up to a billion, the products need 64 bits, and so does the comparison. A subtraction that is squeezed into 32 bits would then give a wrong sign.' },
  ],
  related: ['shortest-total-waiting-time', 'fill-a-bag-with-parts-of-items', 'best-paid-tasks-with-deadlines', 'join-numbers-to-the-largest-one'],
}
