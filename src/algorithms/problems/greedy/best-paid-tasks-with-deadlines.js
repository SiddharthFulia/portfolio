const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const jobsOf = (repairs) => repairs.map(([last, pay], i) => ({ last, pay, name: NAMES[i] ?? `${i}` }))
const both = (list) => list.flatMap((i) => [[0, i], [1, i]])
const LIST = (order) => ({ type: 'grid', label: `repairs, ${order}` })
const drawList = (list, tone = {}) => (list.length ? { rows: [list.map((x) => x.pay), list.map((x) => x.last)], top: list.map((x) => x.name), left: ['pay', 'by day'], tone: Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, both(v)])) } : { rows: [['none']] })
const daysOf = (list) => Math.max(1, ...list.map((x) => Math.min(x.last, list.length)))
const range = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 539,
  title: 'Best-paid tasks with deadlines',
  known: ['job sequencing with deadlines'],
  also: ['job sequencing problem', 'unit tasks with penalties'],
  level: 'medium',
  sections: ['offline-methods'],
  tags: ['greedy', 'sorting', 'union-find', 'heap'],
  topics: ['greedy-knapsack', 'dsu', 'heaps'],
  about: 'Each task takes a day, has a last day and brings in money. One task per day: which ones do you do to earn the most?',

  task: [
    'A workshop mends bicycles, one per day. Each of the `repairs` is a pair `[last, pay]`: the owner needs the bicycle by the end of day `last` and pays `pay` for it. The first day is day 1, and every repair takes exactly one day.',
    'A bicycle that is not ready in time brings in nothing, so then you do not have to begin with it at all. You may do the repairs in any order. Return the largest amount of money that can be earned.',
  ],
  call: {
    name: 'mostMoney',
    takes: { repairs: { type: 'int[][]', label: 'Repairs, last day and pay', min: 1, max: 1000000, least: 0, upTo: 50000, most: 7 } },
    gives: 'int',
    valid({ repairs }) {
      const odd = repairs.find((x) => x.length !== 2)
      if (odd) return `[${odd.join(', ')}] is no repair. Write the last day and the pay.`
      const dear = repairs.find((x) => x[1] > 10000)
      if (dear) return `Nobody pays ${dear[1]}. The pay goes up to 10,000.`
    },
  },
  examples: [
    { in: { repairs: [[4, 9], [2, 2], [4, 8], [2, 6], [5, 7], [5, 4], [4, 5]] }, out: 35, why: 'Five days are enough for 5, 6, 8, 9 and 7, in this order. The repairs for 2 and 4 are left out.' },
    { in: { repairs: [[1, 5], [1, 9], [3, 2]] }, out: 11, why: 'Only one bicycle can be ready by day 1, so take the 9. The 2 has time until day 3.' },
    { in: { repairs: [[3, 4], [1, 6], [2, 5]] }, out: 15, why: 'There is time for all three: 6 on day 1, 5 on day 2 and 4 on day 3.' },
  ],
  limits: [
    { is: '0 to 50,000 repairs', so: 'Even with 40 repairs there are a trillion selections. A search for a free day through all days can take more than a billion steps.' },
    { is: 'Last days from 1 to 1,000,000', so: 'More days than repairs are never needed. Whoever keeps a list of days can cut it off there.' },
    { is: 'Pay from 1 to 10,000', met: ({ repairs }) => repairs.some((x) => x[1] === 10000) && repairs.some((x) => x[1] === 1), so: 'The total is at most 500 million and fits into 32 bits.' },
  ],
  hints: [
    'The repair with the best pay should be done, no doubt. But on which day? Think of the others that also want a day.',
    'A day further back is of less use to the others than an early one, because an early day suits everybody. So where do you put the best-paid repair?',
    'Go through the repairs from the best pay down and give each the latest day that is still free and not too late. If there is none, leave it out. How can you find that day without looking at all the others?',
  ],
  asks: {
    views: { repairs: LIST('in the order given'), days: { type: 'grid', label: 'plan, day by day' } },
    *steps({ repairs }) {
      const list = jobsOf(repairs), plan = (names) => ({ rows: [range(5).map((i) => names[i] ?? '')], top: range(5).map((i) => `${i + 1}`), left: ['day'], tone: { good: range(5).filter((i) => names[i]).map((i) => [0, i]) } })
      const draw = (say, tone, names = []) => ({ say, repairs: drawList(list, tone), days: plan(names) })
      yield draw('Seven bicycles are waiting. A brings in 9 and has to be ready by the end of day 4.', { now: [0] })
      yield draw('Each repair takes one day, and only one can be done per day. A may be done on day 1, 2, 3 or 4, the money is the same.', { good: [0] }, ['', '', 'A'])
      yield draw('B and D both have to be ready by day 2. That works: one on day 1, the other on day 2.', { good: [1, 3] }, ['B', 'D'])
      yield draw('With G, D, C and A the first four days are full. That leaves no day for B, which had to be ready by day 2. So B brings in nothing.', { good: [0, 2, 3, 6], bad: [1] }, ['G', 'D', 'C', 'A'])
      yield draw('E can wait until day 5. That makes 5 + 6 + 8 + 9 + 7 = 35, and no other plan earns more. Asked for is only this number.', { good: [0, 2, 3, 4, 6], gone: [1, 5] }, ['G', 'D', 'C', 'A', 'E'])
    },
  },
  cases: [
    { name: 'No repairs', in: { repairs: [] } },
    { name: 'One repair', in: { repairs: [[3, 8]] } },
    { name: 'All by the first day', in: { repairs: [[1, 4], [1, 7], [1, 6]] } },
    { name: 'All the same', in: { repairs: [[2, 3], [2, 3], [2, 3], [2, 3]] } },
    { name: 'The best one can wait', in: { repairs: [[2, 9], [1, 8]] } },
    { name: 'A small one has to go again', in: { repairs: [[1, 1], [2, 5], [2, 6], [3, 4]] } },
    { name: 'Days on which nothing is left to do', in: { repairs: [[1, 3], [1, 2], [6, 5], [6, 4]] } },
    { name: 'Two have to go, one after the other', in: { repairs: [[3, 3], [3, 9], [3, 7], [6, 4], [2, 1], [2, 5]] } },
    { name: 'Far more days than repairs', in: { repairs: [[1000000, 10000], [1000000, 1], [1, 10000]] } },
  ],
  large: [1000, 50000],
  random: (r, n = null) => ({ repairs: r.list(n ?? r.int(1, 7), () => [r.int(1, n ? n : 6), r.int(1, n ? 10000 : 9)]) }),
  worst: (n) => ({ repairs: Array.from({ length: n }, (_, i) => [n, 1 + ((i * 7919) % 10000)]) }),

  approaches: [
    {
      id: 'latest-free-day',
      name: 'Best pay first, on the latest free day',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each repair the days are searched backwards from its last day. If they are full, that takes up to n steps each time.',
      idea: [
        'Go through the repairs from the best pay to the smallest. Each one gets a day if there is still one for it: the **latest** free day that is not after its last day.',
        'Why the latest? An early day is good for everybody, a late one only for those who can wait. So the early days stay open as long as possible for those in a hurry. If no day is free up to the last one, the repair is left out.',
      ],
      right: [
        'Putting something on the latest free day never does harm: every plan that uses an earlier day for it can swap the two days, and what moves forward is still in time.',
        'If a repair finds no day, all days up to its last one are taken by repairs that pay at least as much. To bring it in, one of them would have to go, and that earns nothing more. And if it does find a day, a plan without it can be improved, or changed without loss, by putting it in for a repair that comes later in the order.',
      ],
      use: 'For some hundred tasks, or when the plan itself is wanted: here it is at once clear what is done on which day.',
      views: { repairs: LIST('from the best pay down'), days: { type: 'grid', label: 'plan, day by day' } },
      *steps({ repairs }) {
        const list = jobsOf(repairs).sort((x, y) => y.pay - x.pay), n = list.length, D = daysOf(list), plan = Array(D + 1).fill(''), taken = [], out = []
        let total = 0
        const draw = (at, say, i, tone = {}, mark = {}) => ({ at, say, vars: { total }, repairs: drawList(list, { kept: taken.filter((k) => k !== i), gone: out.filter((k) => k !== i), ...tone }), days: { rows: [plan.slice(1)], top: range(D).map((d) => `${d + 1}`), left: ['day'], tone: { kept: range(D).filter((d) => plan[d + 1] && !Object.values(mark).flat().includes(d)).map((d) => [0, d]), ...Object.fromEntries(Object.entries(mark).map(([k, v]) => [k, v.map((d) => [0, d])])) } } })
        yield draw('sort', 'Looked for is the largest total pay. Sort the repairs by their pay, the best first. No day is given away yet.')
        for (let i = 0; i < n; i++) {
          const { name, pay, last } = list[i], from = Math.min(last, n)
          let day = from
          while (day > 0 && plan[day]) day--
          const passed = range(from - day).map((k) => from - k), full = passed.length === 1 ? `Day ${passed[0]} is` : `Days ${words(passed)} are`
          if (!day) {
            out.push(i)
            yield draw(passed.length ? ['look', 'out'] : 'out', `${name} pays ${pay} and has to be ready by day ${last}. All days up to there are taken, by repairs that pay at least as much. Leave ${name} out.`, i, { bad: [i] }, { bad: passed.map((d) => d - 1) })
            continue
          }
          plan[day] = name; total += pay; taken.push(i)
          yield draw(passed.length ? ['look', 'take'] : 'take', `${name} pays ${pay} and has to be ready by day ${last}. ${passed.length ? `${full} taken, day ${day} is the latest that is free.` : from < last ? `More than ${n} days are never needed, so take day ${day}.` : `That day is free. Take it and keep the earlier ones for others.`} The total is ${total}.`, i, { good: [i] }, { good: [day - 1], bad: passed.map((d) => d - 1) })
        }
        yield draw('end', `${taken.length} of ${n} repairs have a day. Together they bring in ${total}.`)
        return total
      },
      code: {
        python: `
def most_money(repairs):
    n = len(repairs)
    taken = [False] * (n + 1)
    total = 0
    for last, pay in sorted(repairs, key=lambda r: -r[1]):   #@ sort
        day = min(last, n)
        while day > 0 and taken[day]:                        #@ look
            day -= 1                                         #@ look
        if day > 0:                                          #@ take out
            taken[day] = True                                #@ take
            total += pay                                     #@ take
    return total                                             #@ end
`,
        js: `
function mostMoney(repairs) {
  const n = repairs.length, taken = new Array(n + 1).fill(false);
  const sorted = [...repairs].sort((a, b) => b[1] - a[1]);   //@ sort
  let total = 0;
  for (const [last, pay] of sorted) {
    let day = Math.min(last, n);
    while (day > 0 && taken[day]) day--;                     //@ look
    if (day > 0) {                                           //@ take out
      taken[day] = true;                                     //@ take
      total += pay;                                          //@ take
    }
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostMoney(int[][] repairs) {
    int n = repairs.length, total = 0;
    boolean[] taken = new boolean[n + 1];
    int[][] sorted = repairs.clone();
    Arrays.sort(sorted, (a, b) -> b[1] - a[1]);              //@ sort
    for (int[] repair : sorted) {
      int day = Math.min(repair[0], n);
      while (day > 0 && taken[day]) day--;                   //@ look
      if (day > 0) {                                         //@ take out
        taken[day] = true;                                   //@ take
        total += repair[1];                                  //@ take
      }
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostMoney(vector<vector<int>> repairs) {
  int n = repairs.size(), total = 0;
  vector<bool> taken(n + 1, false);
  sort(repairs.begin(), repairs.end(),
       [](const auto& a, const auto& b) { return a[1] > b[1]; });   //@ sort
  for (const auto& repair : repairs) {
    int day = min(repair[0], n);
    while (day > 0 && taken[day]) day--;                     //@ look
    if (day > 0) {                                           //@ take out
      taken[day] = true;                                     //@ take
      total += repair[1];                                    //@ take
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
    {
      id: 'signs-to-a-free-day',
      name: 'The same, with signs that lead to a free day',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Because every search shortens the way for the next ones, a search takes hardly more than a few steps on average. The sorting is what counts.',
      idea: [
        'Walking back over the same taken days again and again is a waste. So put up a sign on each taken day: “not here, go to day x”. A free day has a sign that points to itself.',
        'When day 4 is given away, its sign points to day 3. Whoever asks for day 4 follows the signs until one points to itself. Day 0 stands for “nothing free any more”.',
        'After a search all signs on the way are turned to the free day that was found, so the next one gets there at once. This is the structure called **union-find**: days that lead to the same free day form a group.',
      ],
      right: 'A sign on a taken day points to an earlier day, and all days between the two are taken as well. That is so at the start, it stays so when a day is given away, and also when the signs on a way are turned to its end. So the first sign that points to itself stands on the latest free day. It is the same day that the search backwards would find.',
      use: 'When there are many tasks and the plan itself is wanted. The signs help in the same way with other questions about the next free place.',
      views: { repairs: LIST('from the best pay down'), days: { type: 'grid', label: 'plan, and where the sign of each day points' } },
      *steps({ repairs }) {
        const list = jobsOf(repairs).sort((x, y) => y.pay - x.pay), n = list.length, D = daysOf(list), plan = Array(n + 1).fill(''), sign = range(n + 1), taken = [], out = []
        let total = 0
        const draw = (at, say, i, tone = {}, mark = {}) => ({ at, say, vars: { total }, repairs: drawList(list, { kept: taken.filter((k) => k !== i), gone: out.filter((k) => k !== i), ...tone }), days: { rows: [plan.slice(0, D + 1), sign.slice(0, D + 1)], top: range(D + 1).map((d) => `${d}`), left: ['done', 'go to'], tone: { kept: range(D + 1).filter((d) => plan[d] && !mark.good?.includes(d)).map((d) => [0, d]), ...Object.fromEntries(Object.entries(mark).map(([k, v]) => [k, v.flatMap((d) => (k === 'good' ? [[0, d], [1, d]] : [[1, d]]))])) } } })
        yield draw('sort', 'Looked for is the largest total pay. Sort the repairs by pay. All days are free, so each sign points to its own day. Day 0 means: none.')
        for (let i = 0; i < n; i++) {
          const { name, pay, last } = list[i], from = Math.min(last, n), way = [from]
          let day = from
          while (sign[day] !== day) { day = sign[day]; way.push(day) }
          const turned = way.length > 2, route = way.length > 1 ? `The signs lead ${way.join(' → ')}. ` : ''
          if (!day) {
            out.push(i)
            yield draw(turned ? ['find', 'follow', 'turn', 'out'] : ['find', 'follow', 'out'], `${name} pays ${pay}, ready by day ${last}. ${route}Day 0 means that no day is free up to ${last}. Leave ${name} out${turned ? ' and turn the signs on the way to 0' : ''}.`, i, { bad: [i] }, { bad: way })
            for (const d of way) sign[d] = day
            continue
          }
          yield draw(turned ? ['find', 'follow', 'turn'] : way.length > 1 ? ['find', 'follow'] : 'find', `${name} pays ${pay}, ready by day ${last}. ${route || (from < last ? `More than ${n} days are never needed. ` : '')}${turned ? `Day ${day} is free. Turn all signs on the way to ${day}, then the next search is shorter.` : `The sign on day ${day} points to itself, so this day is free.`}`, i, { now: [i] }, { now: [day], pair: way.slice(0, -1) })
          for (const d of way) sign[d] = day
          plan[day] = name; sign[day] = day - 1; total += pay; taken.push(i)
          yield draw('take', `Do ${name} on day ${day}. Its sign now points to day ${day - 1}, so nobody stops here any more. The total is ${total}.`, i, { good: [i] }, { good: [day] })
        }
        yield draw('end', `${taken.length} of ${n} repairs have a day. Together they bring in ${total}.`)
        return total
      },
      code: {
        python: `
def most_money(repairs):
    n = len(repairs)
    sign = list(range(n + 1))
    total = 0
    for last, pay in sorted(repairs, key=lambda r: -r[1]):   #@ sort
        day = min(last, n)
        way = []
        while sign[day] != day:                              #@ find
            way.append(day)
            day = sign[day]                                  #@ follow
        for d in way:                                        #@ turn
            sign[d] = day                                    #@ turn
        if day > 0:                                          #@ take out
            sign[day] = day - 1                              #@ take
            total += pay                                     #@ take
    return total                                             #@ end
`,
        js: `
function mostMoney(repairs) {
  const n = repairs.length, sign = Array.from({ length: n + 1 }, (_, day) => day);
  const sorted = [...repairs].sort((a, b) => b[1] - a[1]);   //@ sort
  let total = 0;
  for (const [last, pay] of sorted) {
    let day = Math.min(last, n);
    const way = [];
    while (sign[day] !== day) {                              //@ find
      way.push(day);
      day = sign[day];                                       //@ follow
    }
    for (const d of way) sign[d] = day;                      //@ turn
    if (day > 0) {                                           //@ take out
      sign[day] = day - 1;                                   //@ take
      total += pay;                                          //@ take
    }
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostMoney(int[][] repairs) {
    int n = repairs.length, total = 0;
    int[] sign = new int[n + 1];
    for (int day = 0; day <= n; day++) sign[day] = day;
    int[][] sorted = repairs.clone();
    Arrays.sort(sorted, (a, b) -> b[1] - a[1]);              //@ sort
    for (int[] repair : sorted) {
      int start = Math.min(repair[0], n), day = start;
      while (sign[day] != day) day = sign[day];              //@ find follow
      for (int d = start; d != day; ) {                      //@ turn
        int next = sign[d];
        sign[d] = day;                                       //@ turn
        d = next;
      }
      if (day > 0) {                                         //@ take out
        sign[day] = day - 1;                                 //@ take
        total += repair[1];                                  //@ take
      }
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int mostMoney(vector<vector<int>> repairs) {
  int n = repairs.size(), total = 0;
  vector<int> sign(n + 1);
  iota(sign.begin(), sign.end(), 0);
  sort(repairs.begin(), repairs.end(),
       [](const auto& a, const auto& b) { return a[1] > b[1]; });   //@ sort
  for (const auto& repair : repairs) {
    int start = min(repair[0], n), day = start;
    while (sign[day] != day) day = sign[day];                //@ find follow
    for (int d = start; d != day; ) {                        //@ turn
      int next = sign[d];
      sign[d] = day;                                         //@ turn
      d = next;
    }
    if (day > 0) {                                           //@ take out
      sign[day] = day - 1;                                   //@ take
      total += repair[1];                                    //@ take
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
    {
      id: 'throw-out-the-cheapest',
      name: 'By last day, and throw out the cheapest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting by the last day, and at most two moves in the heap for every repair. A list of the days, with its long searches, is not needed any more.',
      idea: [
        'Go through the repairs by their **last day** and take in every one for the time being. Only one thing is checked: up to day 4 there are four days, so among the repairs that must be ready by then at most four can be done.',
        'If there is one too many, one has to go again, and it is the one that pays least. A heap with the smallest pay on top always has it at hand. It does not matter that it was taken in long ago.',
      ],
      right: [
        'What has been taken in can always be done: sorted by last days, the repair in place k has a last day of k or later, because the check has held at each earlier day too.',
        'When there are d + 1 repairs for d days, every plan has to do without one of them. Without the cheapest the least money is lost. And the choice does not hurt later on, because whichever one goes, the same number of days is taken up.',
      ],
      use: 'The shortest code when only the amount is asked for and the language has a heap ready. JavaScript has none. The same idea of taking things in and throwing out the worst helps with many plans that have deadlines.',
      views: { repairs: LIST('sorted by their last day'), heap: { type: 'heap', label: 'taken in, the smallest pay on top' } },
      *steps({ repairs }) {
        const list = jobsOf(repairs).sort((x, y) => x.last - y.last), heap = [], out = []
        const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }, less = (a, b) => list[heap[a]].pay < list[heap[b]].pay
        const push = (p) => { let i = heap.push(p) - 1; while (i > 0 && less(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (!heap.length) return top; heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(kid + 1, kid)) kid++; if (kid >= heap.length || !less(kid, i)) return top; swap(i, kid); i = kid } }
        let total = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { total, taken: heap.length - (mark.bad?.length ?? 0) }, repairs: drawList(list, { kept: heap.filter((i) => !Object.values(tone).flat().includes(i)), gone: out.filter((i) => !Object.values(tone).flat().includes(i)), ...tone }), heap: { cells: heap.map((i) => `${list[i].name} ${list[i].pay}`), tone: mark } })
        yield draw('sort', 'Looked for is the largest total pay. Sort the repairs by their last day, the most urgent first.')
        for (let i = 0; i < list.length; i++) {
          const { name, pay, last } = list[i], days = last === 1 ? 'is 1 day' : `are ${last} days`
          push(i); total += pay
          if (heap.length <= last) { yield draw('add', `Take in ${name} for ${pay}. By day ${last} there ${days}, and ${heap.length} ${heap.length > 1 ? 'repairs are' : 'repair is'} taken in. That fits. The total is ${total}.`, { now: [i] }, { now: [heap.indexOf(i)] }); continue }
          yield draw('add', `Take in ${name} for ${pay}. By day ${last} there ${days}, but now ${heap.length} repairs are taken in. One is too many.`, { now: [i] }, { now: [heap.indexOf(i)] })
          const top = heap[0], left = heap.length - 1
          total -= list[top].pay
          yield draw('drop', `${list[top].name} is on top and pays least, ${list[top].pay}. ${top === i ? `So ${name} goes out again at once.` : `Without it there is room for ${name}.`} ${left === 1 ? '1 repair stays' : `${left} repairs stay`} in, and the total is ${total}.`, { bad: [top] }, { bad: [0] })
          pop(); out.push(top)
        }
        yield draw('end', `All repairs have been looked at. What is left in the heap can be done in time and brings in ${total}.`, {}, { good: range(heap.length) })
        return total
      },
      code: {
        python: `
from heapq import heappush, heappop

def most_money(repairs):
    heap = []
    total = 0
    for last, pay in sorted(repairs):                        #@ sort
        heappush(heap, pay)                                  #@ add
        total += pay                                         #@ add
        if len(heap) > last:                                 #@ drop
            total -= heappop(heap)                           #@ drop
    return total                                             #@ end
`,
        js: `
function mostMoney(repairs) {
  const sorted = [...repairs].sort((a, b) => a[0] - b[0]);   //@ sort
  const heap = [];
  let total = 0;
  for (const [last, pay] of sorted) {
    push(heap, pay);                                         //@ add
    total += pay;                                            //@ add
    if (heap.length > last) total -= pop(heap);              //@ drop
  }
  return total;                                              //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostMoney(int[][] repairs) {
    int[][] sorted = repairs.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);              //@ sort
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    int total = 0;
    for (int[] repair : sorted) {
      heap.add(repair[1]);                                   //@ add
      total += repair[1];                                    //@ add
      if (heap.size() > repair[0]) total -= heap.poll();     //@ drop
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int mostMoney(vector<vector<int>> repairs) {
  sort(repairs.begin(), repairs.end());                      //@ sort
  priority_queue<int, vector<int>, greater<int>> heap;
  int total = 0;
  for (const auto& repair : repairs) {
    heap.push(repair[1]);                                    //@ add
    total += repair[1];                                      //@ add
    if ((int)heap.size() > repair[0]) {                      //@ drop
      total -= heap.top();                                   //@ drop
      heap.pop();
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does the best-paid repair first, day after day',
      js: `
function mostMoney(repairs) {
  let day = 0, total = 0;
  for (const [last, pay] of [...repairs].sort((a, b) => b[1] - a[1])) {
    if (day + 1 <= last) { day++; total += pay; }
  }
  return total;
}
`,
    },
    {
      name: 'Takes the most urgent first and whatever still fits',
      js: `
function mostMoney(repairs) {
  let day = 0, total = 0;
  for (const [last, pay] of [...repairs].sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
    if (day + 1 <= last) { day++; total += pay; }
  }
  return total;
}
`,
    },
    {
      name: 'Takes only the best repair of each last day',
      js: `
function mostMoney(repairs) {
  const best = new Map();
  for (const [last, pay] of repairs) best.set(last, Math.max(best.get(last) ?? 0, pay));
  return [...best.values()].reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Takes as many of the best as there are days',
      js: `
function mostMoney(repairs) {
  const days = Math.max(0, ...repairs.map((x) => x[0]));
  return repairs.map((x) => x[1]).sort((a, b) => b - a).slice(0, days).reduce((a, b) => a + b, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Doing the best-paid repair at once', text: 'That it should be done is right, only not today. If the best one has time until day 2 and another must be ready by day 1, beginning with the best one costs you the other. Put it as late as it may be.', wrong: 'Does the best-paid repair first, day after day', shows: { repairs: [[2, 9], [1, 8]] } },
    { title: 'Always doing the most urgent one', text: 'Then a small repair can use up a day that a better one needs. Being urgent is no merit. In the order of the last days it only works if you may throw things out again.', wrong: 'Takes the most urgent first and whatever still fits', shows: { repairs: [[1, 1], [2, 5], [2, 6]] } },
    { title: 'One repair for each last day', text: 'Two repairs with the same last day do not shut each other out. By day 4 there are four days, so up to four repairs with last day 4 can be done.', wrong: 'Takes only the best repair of each last day', shows: { repairs: [[2, 4], [2, 5]] } },
    { title: 'Making a list as long as the last day', text: 'A last day of a million with three repairs would need a list with a million places. With n repairs you never need more than n days, so `min(last, n)` is enough.' },
  ],
  questions: [
    { q: 'Why is the latest free day the right one?', a: 'Because it is the day that is of least use to all others. Whoever could use it could also use an earlier one, but not the other way round. So you give away the day that is missed least.' },
    { q: 'How do I get the plan out of the version with the heap?', a: 'Keep the repairs in the heap, not only their pay. At the end sort what is left by last days and do them in this order, one per day. Each is then ready in time.' },
    { q: 'What if a repair takes longer than one day?', a: 'Then the rule fails, because a long one uses up more days than a short one. With pay as well it becomes a problem of filling a bag, and a table over the days solves it. If only the number of tasks counts, throwing out the longest one is right again.' },
    { q: 'What if every task has to be done, and a late one costs a penalty?', a: 'It is the same question. Add up all penalties first. Each task that is ready in time saves its own, so look for the tasks with the largest penalties that can all be in time. The late ones follow afterwards in any order.' },
    { q: 'And if two people work in the shop?', a: 'Then up to day d there is room for 2 · d repairs. In the version with the heap only the check changes, it asks whether more than `2 * last` have been taken in.' },
  ],
  related: ['best-paid-jobs-without-overlap', 'shortest-total-waiting-time', 'tasks-with-a-pause-between-equal-ones', 'count-connected-groups'],
}
