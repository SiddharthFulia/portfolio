const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const waits = (minutes, order) => order.map((_, k) => sum(order.slice(0, k).map((i) => minutes[i])))
// One line for each person, in the order at the tap. The bar is their own time, all before it is waiting.
const TAP = { type: 'intervals', label: 'time at the tap, first in line on top' }
const line = (minutes, order, tone = {}) => ({ bars: order.map((i, k) => { const start = waits(minutes, order)[k]; return [start, start + minutes[i], LETTERS[i]] }), tone })
const PEOPLE = { type: 'grid', label: 'minutes that each person needs' }
// `tone` names places in `list`, a list of people
const people = (minutes, tone = {}, list = range(0, minutes.length)) => ({ rows: list.length ? [list.map((i) => minutes[i])] : [], top: list.map((i) => LETTERS[i]), tone: Object.fromEntries(Object.entries(tone).map(([t, places]) => [t, places.map((k) => [0, k])])) })

export default {
  rank: 365,
  title: 'Shortest total waiting time',
  known: ['shortest job first'],
  also: ['minimum waiting time', 'one counter, many customers'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['greedy', 'sorting'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'One tap, many people, and each of them needs it for a different time. In which order do all together wait the least?',

  task: [
    'A camp site has a single water tap. In the morning everybody comes at once, and `minutes[i]` says how long person `i` needs the tap. Only one person can use it at a time, and nobody is interrupted.',
    'Whoever stands in line waits until it is their turn. Their own time at the tap is not waiting. Choose the order so that the waiting times of all people **together** are as small as possible, and return this total. If nobody comes, it is 0.',
  ],
  call: {
    name: 'leastWaiting',
    takes: { minutes: { type: 'int[]', label: 'Minutes', min: 1, max: 100000000, least: 0, upTo: 10000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { minutes: [5, 2, 8, 3] }, out: 17, why: 'In the order 2, 3, 5, 8 the four wait 0, 2, 5 and 10 minutes.' },
    { in: { minutes: [1, 10] }, out: 1, why: 'If the quick one goes first, the other waits 1 minute. The other way round it would be 10.' },
    { in: { minutes: [4, 4, 4] }, out: 12, why: 'All orders are equal here: 0 + 4 + 8.' },
  ],
  limits: [
    { is: '0 to 10,000 people', so: 'Twenty people already have more orders than anyone could try in a lifetime. Comparing each two is 50 million looks, sorting far less.' },
    { is: 'Each needs from 1 to 100,000,000 minutes', so: 'No tap runs that long, but it tests your types: with eight people the total can already exceed 32 bits. Take a `long`, in C++ a `long long`.' },
  ],
  hints: [
    'Take two people who stand one behind the other and let them swap. For whom does the waiting time change, and by how much?',
    'Everyone who stands further back waits for the person at the front. So who should stand there?',
    'Put them in this order and keep two numbers: how long the tap has been busy so far, and the sum of all waiting times.',
  ],
  asks: {
    views: { people: PEOPLE, tap: TAP },
    *steps({ minutes }) {
      const draw = (say, order = [], tone = {}, mark = {}) => ({ say, people: people(minutes, mark), tap: line(minutes, order, tone) })
      yield draw('Four people, A to D. A needs the tap for 5 minutes, B for 2, C for 8 and D for 3.')
      yield draw('In this order A begins at once, B waits 5 minutes, C waits 7 and D waits 15. Together 27.', [0, 1, 2, 3], { bad: [1, 2, 3] })
      yield draw('C first, to get the long one out of the way? Then three people wait for C: 0 + 8 + 13 + 16 = 37.', [2, 0, 3, 1], { bad: [1, 2, 3], now: [0] }, { now: [2] })
      yield draw('In the order B, D, A, C the waiting times are 0, 2, 5 and 10. That is 17, and no order has less.', [1, 3, 0, 2], { good: range(0, 4) })
      yield draw('The tap is busy for 18 minutes in any order. Only the time that people spend waiting changes.', [1, 3, 0, 2], { pair: range(0, 4) })
    },
  },
  cases: [
    { name: 'Nobody', in: { minutes: [] } },
    { name: 'One person never waits', in: { minutes: [7] } },
    { name: 'Already in the best order', in: { minutes: [1, 2, 3, 4, 5] } },
    { name: 'Exactly the wrong way round', in: { minutes: [9, 6, 4, 1] } },
    { name: 'Some need the same time', in: { minutes: [3, 1, 3, 1, 2] } },
    { name: 'One, two and three digits', in: { minutes: [100, 9, 20, 3, 11] } },
    { name: 'One very long, many short', in: { minutes: [500, 1, 1, 1, 1, 1, 1] } },
    { name: 'Too much for 32 bits', in: { minutes: range(0, 8).map((i) => 100000000 - 7 * i) } },
  ],
  large: [1000, 10000],
  random: (r, n = null) => ({ minutes: r.ints(n ?? r.int(0, 6), 1, n ? 100000000 : r.pick([9, 30])) }),
  worst: (n) => ({ minutes: range(0, n).map((i) => 1 + ((i * 7919) % 100003)) }),

  approaches: [
    {
      id: 'all-orders',
      name: 'Try every order',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'The number of orders is the product of all numbers from 1 to n. Ten people already have 3.6 million, and for each order n waiting times are added up.',
      idea: 'Put each person on the first place once, then each of the others on the second place, and so on. For every finished order work out who waits how long. The smallest total is the answer.',
      right: 'Nothing is left out: every order of the people comes up, and the total of each is worked out just as the question describes it.',
      use: 'To find the rule. Write down the best orders for a few small lists and look at what they have in common.',
      views: { people: PEOPLE, tap: TAP },
      *steps({ minutes }) {
        const n = minutes.length, order = range(0, n), name = (list) => list.map((i) => LETTERS[i]).join(', ')
        let best = Infinity, seen = 0
        const draw = (at, say, list = [], tone = {}) => ({ at, say, vars: { best: best === Infinity ? 'none' : best }, people: people(minutes), tap: line(minutes, list, tone) })
        yield draw('place', n ? `Looked for is the order with the smallest total. ${n === 1 ? 'One person has only one.' : `${n} people have ${range(1, n + 1).reverse().join(' · ')} = ${range(1, n + 1).reduce((a, b) => a * b, 1)} orders.`}` : 'Nobody is there, so nobody waits.')
        const shots = []
        const fill = (k) => {
          if (k === n) { const w = waits(minutes, order), all = sum(w), better = all < best; if (better) best = all; seen++; if (n && (better || seen <= 24)) shots.push([[...order], w, all, better, best]); return }
          for (let i = k; i < n; i++) { [order[k], order[i]] = [order[i], order[k]]; fill(k + 1); [order[k], order[i]] = [order[i], order[k]] }
        }
        fill(0)
        const least = best
        for (const [list, w, all, better, so] of shots) {
          best = so
          yield draw('count', `${name(list)}: ${n === 1 ? 'no waiting' : `${w.join(' + ')} = ${all}`}${better ? ', the best so far.' : `. The best stays ${so}.`}`, list, { [better ? 'good' : 'bad']: range(0, n) })
        }
        best = least
        if (n) yield draw('best', `${seen > shots.length ? 'All other orders were tried as well, none of them is better. ' : 'All orders are tried. '}The smallest total is ${least}.`, shots.findLast((s) => s[3])[0], { good: range(0, n) })
        return least
      },
      code: {
        python: `
def least_waiting(minutes):
    order = list(minutes)

    def fill(place):
        if place == len(order):
            total = passed = 0
            for own in order:
                total += passed                                       #@ count
                passed += own                                         #@ count
            return total
        best = float("inf")
        for i in range(place, len(order)):
            order[place], order[i] = order[i], order[place]           #@ place
            best = min(best, fill(place + 1))                         #@ best
            order[place], order[i] = order[i], order[place]
        return best

    return fill(0)
`,
        js: `
function leastWaiting(minutes) {
  const order = [...minutes];
  const swap = (a, b) => ([order[a], order[b]] = [order[b], order[a]]);
  const fill = (place) => {
    if (place === order.length) {
      let total = 0, passed = 0;
      for (const own of order) {
        total += passed;                                              //@ count
        passed += own;                                                //@ count
      }
      return total;
    }
    let best = Infinity;
    for (let i = place; i < order.length; i++) {
      swap(place, i);                                                 //@ place
      best = Math.min(best, fill(place + 1));                         //@ best
      swap(place, i);
    }
    return best;
  };
  return fill(0);
}
`,
        java: `
class Solution {
  static long leastWaiting(int[] minutes) {
    return fill(minutes.clone(), 0);
  }

  static long fill(int[] order, int place) {
    if (place == order.length) {
      long total = 0, passed = 0;
      for (int own : order) {
        total += passed;                                              //@ count
        passed += own;                                                //@ count
      }
      return total;
    }
    long best = Long.MAX_VALUE;
    for (int i = place; i < order.length; i++) {
      swap(order, place, i);                                          //@ place
      best = Math.min(best, fill(order, place + 1));                  //@ best
      swap(order, place, i);
    }
    return best;
  }

  static void swap(int[] order, int a, int b) {
    int old = order[a];
    order[a] = order[b];
    order[b] = old;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long fill(vector<int>& order, size_t place) {
  if (place == order.size()) {
    long long total = 0, passed = 0;
    for (int own : order) {
      total += passed;                                                //@ count
      passed += own;                                                  //@ count
    }
    return total;
  }
  long long best = LLONG_MAX;
  for (size_t i = place; i < order.size(); i++) {
    swap(order[place], order[i]);                                     //@ place
    best = min(best, fill(order, place + 1));                         //@ best
    swap(order[place], order[i]);
  }
  return best;
}

long long leastWaiting(const vector<int>& minutes) {
  vector<int> order = minutes;
  return fill(order, 0);
}
`,
      },
    },
    {
      id: 'every-two-people',
      name: 'Look at every two people',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each person is compared with all who stand before them in the list. That makes n · (n - 1) / 2 pairs.',
      idea: [
        'Waiting is always waiting for somebody. Of any two people, one waits for the other, so each pair adds the time of **one** of the two to the total. At best that is the shorter one.',
        'So go through all pairs and add the smaller of the two times. No order has to be worked out for that.',
      ],
      right: 'The waiting time of a person is the sum of the times of all who go first. So the total has one part for each pair, the time of the one who goes before the other, and that is at least the smaller of the two. If the quicker person goes first in every pair, the smallest value is reached in all pairs at once. Such an order exists: from the shortest time to the longest.',
      use: 'To see why the quick ones go first, and to check the result of the last way.',
      views: { people: PEOPLE, pairs: { type: 'grid', label: 'what each pair adds: the smaller of two times' } },
      *steps({ minutes }) {
        const n = minutes.length, names = range(0, n).map((i) => LETTERS[i])
        let total = 0
        const draw = (at, say, upTo, mark = {}, tone = {}) => ({ at, say, vars: { total }, people: people(minutes, tone), pairs: { rows: range(0, n).map((i) => range(0, n).map((j) => (j < i && i <= upTo ? Math.min(minutes[i], minutes[j]) : ''))), left: names, top: names, tone: mark } })
        yield draw('begin', n > 1 ? 'Looked for is the smallest total. In any order, of each two people one waits for the other. `total` adds up what each pair costs at least.' : n ? 'There is no pair, so nobody waits for anybody.' : 'Nobody is there, so nobody waits.', 0)
        for (let i = 1; i < n; i++) {
          const parts = range(0, i).map((j) => Math.min(minutes[i], minutes[j])), slower = range(0, i).filter((j) => minutes[j] > minutes[i]), quicker = range(0, i).filter((j) => minutes[j] <= minutes[i])
          const said = [quicker.length ? `waits for ${words(quicker.map((j) => LETTERS[j]))}` : '', slower.length ? `goes before ${words(slower.map((j) => LETTERS[j]))}` : ''].filter(Boolean).join(' and ')
          total += sum(parts)
          yield draw('pair', `${LETTERS[i]} needs ${minutes[i]}, so ${LETTERS[i]} ${said}. The smaller times: ${parts.join(' + ')}${parts.length > 1 ? ` = ${sum(parts)}` : ''}. The total is ${total}.`, i, { now: range(0, i).map((j) => [i, j]) }, { now: [i], pair: range(0, i) })
        }
        yield draw('end', n > 1 ? `Every pair is counted once. The smallest total is ${total}.` : `The total is ${total}.`, n, { good: range(0, n).flatMap((i) => range(0, i).map((j) => [i, j])) })
        return total
      },
      code: {
        python: `
def least_waiting(minutes):
    total = 0                                   #@ begin
    for i in range(len(minutes)):
        for j in range(i):                      #@ pair
            total += min(minutes[i], minutes[j])          #@ pair
    return total                                #@ end
`,
        js: `
function leastWaiting(minutes) {
  let total = 0;                                //@ begin
  for (let i = 0; i < minutes.length; i++) {
    for (let j = 0; j < i; j++) {               //@ pair
      total += minutes[i] < minutes[j] ? minutes[i] : minutes[j];   //@ pair
    }
  }
  return total;                                 //@ end
}
`,
        java: `
class Solution {
  static long leastWaiting(int[] minutes) {
    long total = 0;                             //@ begin
    for (int i = 0; i < minutes.length; i++) {
      for (int j = 0; j < i; j++) {             //@ pair
        total += Math.min(minutes[i], minutes[j]);        //@ pair
      }
    }
    return total;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long leastWaiting(const vector<int>& minutes) {
  long long total = 0;                          //@ begin
  for (size_t i = 0; i < minutes.size(); i++) {
    for (size_t j = 0; j < i; j++) {            //@ pair
      total += min(minutes[i], minutes[j]);     //@ pair
    }
  }
  return total;                                 //@ end
}
`,
      },
    },
    {
      id: 'quickest-first',
      name: 'The quickest goes first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. Then every person is looked at once.',
      idea: [
        'Whoever goes first is waited for by **everybody else**, the second by all but one, and the last by nobody. So the short times belong to the front. Sort the list.',
        'Then go through it with two numbers. `passed` is how long the tap has been busy so far, and just that long the next person waits. Add it to the total, then add their own time to `passed`.',
      ],
      right: [
        'Suppose a slower person stands right before a quicker one. Let these two swap. The quicker one waits less, by the time of the slower one, and the slower one waits more, but only by the time of the quicker one. For all others nothing changes. So the total gets smaller.',
        'An order in which such a pair is left can therefore not be the best. The only orders without one are those from short to long, and people with equal times may swap as they like. So letting the quickest go first can never turn out to be a mistake later.',
      ],
      use: 'As a rule, when all are there from the beginning. The same order is good for print jobs or for a list of small errands.',
      views: { sorted: { type: 'grid', label: 'minutes, from short to long' }, tap: TAP },
      *steps({ minutes }) {
        const n = minutes.length, order = range(0, n).sort((a, b) => minutes[a] - minutes[b] || a - b), cells = order.map((i) => minutes[i])
        let total = 0, passed = 0
        const draw = (at, say, done, tone = {}, mark = {}) => ({ at, say, vars: { passed, total }, sorted: people(minutes, tone, order), tap: line(minutes, order.slice(0, done), mark) })
        yield draw('sort', n ? `Looked for is the smallest total. Sort by the time needed: ${order.map((i) => LETTERS[i]).join(', ')}. \`passed\` is how long the tap was busy so far, \`total\` adds up all waiting.` : 'Nobody is there, so nobody waits.', 0)
        for (let k = 0; k < n; k++) {
          const own = cells[k], before = passed, behind = n - 1 - k
          total += before; passed += own
          yield draw(['wait', 'pass'], `${LETTERS[order[k]]} waits ${before}${k ? `, the total is ${total}` : ', the tap is free'}. Then the tap is busy for ${own} more. ${behind ? `${behind} ${behind === 1 ? 'person waits' : 'people wait'} for that, so it is good that nobody left needs less.` : 'Nobody has to wait for the longest time.'}`, k + 1, { now: [k], kept: range(0, k) }, { now: [k], kept: range(0, k) })
        }
        if (n) yield draw('end', `Everybody has water. All together waited ${n > 1 ? `${waits(minutes, order).join(' + ')} = ` : ''}${total} minutes.`, n, { good: range(0, n) }, { good: range(0, n) })
        return total
      },
      code: {
        python: `
def least_waiting(minutes):
    total = passed = 0
    for own in sorted(minutes):                 #@ sort
        total += passed                         #@ wait
        passed += own                           #@ pass
    return total                                #@ end
`,
        js: `
function leastWaiting(minutes) {
  const order = [...minutes].sort((a, b) => a - b);       //@ sort
  let total = 0, passed = 0;
  for (const own of order) {
    total += passed;                            //@ wait
    passed += own;                              //@ pass
  }
  return total;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long leastWaiting(int[] minutes) {
    int[] order = minutes.clone();
    Arrays.sort(order);                         //@ sort
    long total = 0, passed = 0;
    for (int own : order) {
      total += passed;                          //@ wait
      passed += own;                            //@ pass
    }
    return total;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long leastWaiting(vector<int> minutes) {
  sort(minutes.begin(), minutes.end());         //@ sort
  long long total = 0, passed = 0;
  for (int own : minutes) {
    total += passed;                            //@ wait
    passed += own;                              //@ pass
  }
  return total;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Serves them in the order of the list',
      js: `
function leastWaiting(minutes) {
  let total = 0, passed = 0;
  for (const own of minutes) {
    total += passed;
    passed += own;
  }
  return total;
}
`,
    },
    {
      name: 'Counts the own time at the tap as waiting',
      js: `
function leastWaiting(minutes) {
  let total = 0, passed = 0;
  for (const own of [...minutes].sort((a, b) => a - b)) {
    passed += own;
    total += passed;
  }
  return total;
}
`,
    },
    {
      name: 'Sorts the numbers as text',
      js: `
function leastWaiting(minutes) {
  let total = 0, passed = 0;
  for (const own of [...minutes].sort()) {
    total += passed;
    passed += own;
  }
  return total;
}
`,
    },
    {
      name: 'Returns only how long the last one waits',
      js: `
function leastWaiting(minutes) {
  const order = [...minutes].sort((a, b) => a - b);
  return order.slice(0, -1).reduce((sum, own) => sum + own, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Getting the long one out of the way', text: 'It is tempting to finish the big thing first. But then everybody else waits for it. With 9, 1 and 1 that means 0 + 9 + 10 = 19 minutes. With 9 at the end it is 0 + 1 + 2 = 3.', wrong: 'Serves them in the order of the list', shows: { minutes: [9, 1, 1] } },
    { title: 'Adding before the turn is over', text: 'A person waits only for those in front. So add `passed` to the total first and the own time to `passed` after that. The other way round each own time is counted as well.', wrong: 'Counts the own time at the tap as waiting', shows: { minutes: [4, 6] } },
    { title: 'Letting JavaScript sort by letters', text: 'Without a comparison `sort()` compares numbers as text, and then 10 stands before 9. Write `sort((a, b) => a - b)`.', wrong: 'Sorts the numbers as text', shows: { minutes: [9, 10] } },
    { title: 'Mixing up the total and the end', text: 'How long the last person waits is only one of the waiting times. Asked for is the sum of all of them.', wrong: 'Returns only how long the last one waits', shows: { minutes: [1, 2, 3] } },
  ],
  questions: [
    { q: 'Is the average waiting time smallest in the same order?', a: 'Yes. The average is the total divided by the number of people, and that number does not depend on the order.' },
    { q: 'Is this order fair?', a: 'Not for those who need long. If quick ones keep coming, somebody with a long time may never have their turn. Real systems therefore let the waiting time count as well.' },
    { q: 'What if some people are more important than others?', a: 'Then each waiting time counts with a weight. Sort by time divided by weight, the smallest first. The swap of two neighbours shows it in the same way. In Java and C++ divide as decimals, because `3 / 2` and `2 / 2` are both 1 there.' },
    { q: 'What if there are two taps?', a: 'Sort in the same way and always send the next person to the tap that gets free first. A heap with the times at which the taps get free finds it.' },
    { q: 'What if people arrive one after the other?', a: 'Without interruptions it gets hard, because it can pay to leave the tap empty for a moment. If somebody at the tap may be interrupted, let the one with the least time left go first.' },
  ],
  related: ['join-ropes-at-the-lowest-cost', 'most-things-for-the-money', 'tasks-with-a-pause-between-equal-ones', 'match-sizes-to-wishes'],
}
