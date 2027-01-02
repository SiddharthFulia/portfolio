const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const hoursText = (n) => (n === 1 ? '1 hour' : `${n} hours`)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)

export default {
  rank: 237,
  title: 'Slowest rate that finishes in time',
  known: ['binary search on the answer'],
  also: ['minimum eating speed', 'koko', 'smallest divisor given a threshold', 'parametric search'],
  level: 'medium',
  tags: ['binary search', 'heap'],
  topics: ['searching', 'heaps'],
  about: 'Several piles are worked off one per hour, a fixed amount at a time. Find the smallest amount that still meets the deadline.',

  task: [
    'A mill grinds several kinds of grain, and `loads` says how many kilograms there are of each kind. At every full hour the miller fills in up to `rate` kilograms of one kind. Two kinds never share an hour, because the flour must not mix, even if the mill then runs half empty.',
    'The mill is quieter the less is filled in, so `rate` should be small. Everything has to be ground within `hours` hours. Return the smallest whole number of kilograms per hour with which that works.',
  ],
  call: {
    name: 'slowestRate',
    takes: {
      loads: { type: 'int[]', label: 'Kilograms of each kind', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      hours: { type: 'int', label: 'Hours', min: 1, max: 1000000, most: 40 },
    },
    gives: 'int',
    valid: ({ loads, hours }) => hours < loads.length ? `Hours: ${loads.length} kinds of grain need at least ${loads.length} hours, one for each.` : undefined,
  },
  examples: [
    { in: { loads: [13, 3, 9, 7], hours: 8 }, out: 5, why: 'With 5 kilograms an hour the kinds take 3, 1, 2 and 2 hours, which is 8 in all. With 4 they would take 4, 1, 3 and 2, and that is 10.' },
    { in: { loads: [10, 6], hours: 2 }, out: 10, why: 'There is one hour for each kind, so the larger one has to go in at once.' },
    { in: { loads: [4, 2, 3], hours: 20 }, out: 1, why: 'Time enough: one kilogram an hour takes 9 hours.' },
  ],
  limits: [
    { is: '1 to 100,000 kinds of grain', so: 'Working out the hours for one rate takes one step per kind. That is cheap once, but not for a billion different rates.' },
    { is: '1 to 1,000,000,000 kilograms each', so: 'The answer can be that large too. For slow rates the sum of the hours does not fit into 32 bits.' },
    { is: 'Up to 1,000,000 hours, at least one per kind', so: 'So there always is an answer: if each kind is filled in as a whole, every kind takes one hour.' },
  ],
  hints: [
    'How many hours does a kind with 13 kilograms take at 5 an hour? Mind the last hour, in which the mill is not full.',
    'If 5 kilograms an hour are enough, what about 6? If 4 are too few, what about 3?',
    'So the rates answer the question “is it done in time?” with no up to some rate and with yes from there on. You need not try all of them to find the first yes.',
  ],
  asks: {
    views: { table: { type: 'grid', look: 'table', label: 'each kind of grain' } },
    *steps({ loads, hours }) {
      const at = (rate) => loads.map((x) => Math.ceil(x / rate))
      const draw = (say, times, tone = {}, vars = {}) => ({ say, vars: { hours, ...vars }, table: { rows: [loads, times ?? Array(4).fill('')], left: ['kg', 'hours'], tone } })
      yield draw('There are four kinds of grain with 13, 3, 9 and 7 kilograms, and 8 hours of time.')
      yield draw('With 5 kilograms an hour the 13 take three hours: 5, 5 and then the last 3.', [3, '', '', ''], { now: [[0, 0], [1, 0]] }, { rate: 5 })
      yield draw('In that third hour 2 kilograms more would fit in. Another kind may not use this room.', [3, '', '', ''], { bad: [[1, 0]] }, { rate: 5 })
      yield draw('All four together take 3 + 1 + 2 + 2 = 8 hours. That is just in time.', at(5), { good: range(0, 4).map((i) => [1, i]) }, { rate: 5 })
      yield draw('6 an hour would be in time as well. It does not count, because a smaller rate works too.', at(6), { bad: range(0, 4).map((i) => [1, i]) }, { rate: 6 })
      yield draw('With 4 an hour it would take 10 hours. So 5 is the smallest rate: return 5.', at(5), { good: range(0, 4).map((i) => [1, i]) }, { rate: 5 })
    },
  },
  hidden: [
    { name: 'One kind, one hour', in: { loads: [7], hours: 1 }, breaks: 'Code that does not count an hour in which the mill is not full.', catches: ['Does not count an hour in which the mill is not full'] },
    { name: 'One kind, some hours', in: { loads: [10], hours: 4 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One kind, four rates that fit', in: { loads: [9], hours: 2 }, breaks: 'Code that stops at the first rate that takes exactly the given hours. Here every rate from 5 to 8 takes two hours.', catches: ['Stops at the first rate that takes exactly the given hours'] },
    { name: 'One hour more than kinds', in: { loads: [8, 5, 9], hours: 4 }, breaks: 'Code that gives every kind the same number of hours.', catches: ['Divides all kilograms by the hours', 'Does not count an hour in which the mill is not full', 'Gives every kind the same number of hours'] },
    { name: 'All kinds alike', in: { loads: [6, 6, 6, 6], hours: 10 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One large kind among small ones', in: { loads: [1, 1, 30, 1, 1], hours: 10 }, breaks: 'Code that divides all kilograms by the hours.', catches: ['Divides all kilograms by the hours', 'Does not count an hour in which the mill is not full', 'Gives every kind the same number of hours'] },
    { name: 'The even share fits exactly', in: { loads: [4, 8, 12], hours: 6 }, breaks: 'Code that gives every kind the same number of hours.', catches: ['Gives every kind the same number of hours'] },
    { name: 'One kilogram each', in: { loads: [1, 1, 1], hours: 3 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Three of the largest loads', in: { loads: [1000000000, 1000000000, 1000000000], hours: 1000000 }, breaks: 'Code that divides all kilograms by the hours, or that does not count an hour in which the mill is not full.', catches: ['Divides all kilograms by the hours', 'Does not count an hour in which the mill is not full'] },
    { name: 'More time than anybody needs', in: { loads: [5, 2], hours: 1000000 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try one rate after the other” runs out of time here.', catches: ['rate-after-rate', 'Divides all kilograms by the hours', 'Does not count an hour in which the mill is not full', 'Stops at the first rate that takes exactly the given hours', 'Gives every kind the same number of hours'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try one rate after the other” runs out of time here in Python.', catches: ['rate-after-rate: python', 'Divides all kilograms by the hours', 'Does not count an hour in which the mill is not full', 'Gives every kind the same number of hours'], near: ['rate-after-rate: js, java, cpp', 'hand-out-spare-hours: python'] },
  ],
  random(r, n) {
    if (!n) { const loads = r.ints(r.int(1, 5), 1, 20); return { loads, hours: loads.length + r.int(0, 9) } }
    return { loads: r.ints(n, 1, n > 10000 ? 1000000000 : 1000000), hours: n + r.int(0, 3 * n) }
  },
  // Ten hours for each kind: many to hand out one by one
  worst: (n) => ({ loads: range(0, n).map((i) => 100000 - i), hours: 10 * n }),

  approaches: [
    {
      id: 'rate-after-rate',
      name: 'Try one rate after the other',
      time: 'O(n · M)', space: 'O(1)', growth: false,
      cost: 'M is the largest load. Each rate costs one division per kind, and the answer can be as large as M. With a billion kilograms that is out of reach.',
      idea: [
        'Take a rate and work out how long it takes. A kind with `load` kilograms needs `load / rate` hours, rounded up, because the rest of a kind takes an hour as well.',
        'Start with 1 kilogram an hour and go up by one until the hours are enough.',
      ],
      right: 'The rates are tried from below, and none is left out. The first one that is in time is therefore the smallest. The loop ends at the latest at the largest load, where every kind takes a single hour.',
      use: 'When the loads are small. It is also a good first draft, because the last approach takes over the calculation of the hours as it is.',
      views: { table: { type: 'grid', look: 'table', label: 'hours for each kind' } },
      *steps({ loads, hours }) {
        for (let rate = 1; ; rate++) {
          const times = loads.map((x) => Math.ceil(x / rate)), needed = sum(times), enough = needed <= hours, all = range(0, loads.length).map((i) => [1, i])
          const time = loads.length > 1 && loads.length < 6 ? `${times.join(' + ')} = ${hoursText(needed)}` : hoursText(needed)
          yield { at: enough ? 'done' : 'more', say: enough ? `With ${rate} kg an hour it takes ${time}. That is in time, and all smaller rates were too slow. The answer is ${rate}.` : `With ${rate} kg an hour it takes ${time}. There ${hours === 1 ? 'is' : 'are'} only ${hours}, so try one kilogram more.`, vars: { hours, rate, needed }, table: { rows: [loads, times], left: ['kg', 'hours'], tone: { [enough ? 'good' : 'bad']: all } } }
          if (enough) return rate
        }
      },
      code: {
        python: `
def slowest_rate(loads, hours):
    rate = 1
    while hours_needed(loads, rate) > hours:
        rate += 1                             #@ more
    return rate                               #@ done

def hours_needed(loads, rate):
    return sum((load + rate - 1) // rate for load in loads)
`,
        js: `
function slowestRate(loads, hours) {
  let rate = 1;
  while (hoursNeeded(loads, rate) > hours) {
    rate++;                                   //@ more
  }
  return rate;                                //@ done
}

function hoursNeeded(loads, rate) {
  let needed = 0;
  for (const load of loads) {
    needed += Math.ceil(load / rate);
  }
  return needed;
}
`,
        java: `
class Solution {
  static int slowestRate(int[] loads, int hours) {
    int rate = 1;
    while (hoursNeeded(loads, rate) > hours) {
      rate++;                                 //@ more
    }
    return rate;                              //@ done
  }

  static long hoursNeeded(int[] loads, int rate) {
    long needed = 0;
    for (int load : loads) needed += (load - 1) / rate + 1;
    return needed;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long hoursNeeded(const vector<int>& loads, int rate) {
  long long needed = 0;
  for (int load : loads) needed += (load - 1) / rate + 1;
  return needed;
}

int slowestRate(const vector<int>& loads, int hours) {
  int rate = 1;
  while (hoursNeeded(loads, rate) > hours) {
    rate++;                                   //@ more
  }
  return rate;                                //@ done
}
`,
      },
    },
    {
      id: 'hand-out-spare-hours',
      name: 'Hand out the spare hours one by one',
      time: 'O(h log n)', space: 'O(n)', growth: false,
      cost: 'h is the number of hours. Each spare hour changes the top of a heap with n kinds, which costs log n steps. How heavy the loads are plays no part.',
      idea: [
        'Every kind gets one hour to begin with. Then the heaviest one sets the rate, because it has to be ground in a single hour.',
        'Give each spare hour to the kind that asks for the highest rate at that moment. Its load is now spread over one hour more, so it asks for less. A heap keeps the kind with the highest demand on top.',
        'When all hours are given away, the highest demand that is left is the answer.',
      ],
      right: 'Think of the smallest rate that works, and call it R. A kind that asks for more than R has not got the hours it needs for R yet, so an hour given to it is not wasted. As long as somebody asks for more than R, the hour goes to such a kind. The hours for R are there in total, so in the end nobody asks for more.',
      use: 'When there are few hours and the loads are huge, or when it matters how the hours are spread over the kinds: this approach gives you that as well.',
      views: { table: { type: 'grid', look: 'table', label: 'hours given, and the rate each kind asks for' }, heap: { type: 'heap', label: 'rates asked for, the highest on top' } },
      *steps({ loads, hours }) {
        const n = loads.length, given = Array(n).fill(1), asks = [...loads]
        const heap = range(0, n).sort((a, b) => loads[b] - loads[a])
        const draw = (at, say, spare, tone, top) => ({ at, say, vars: { spare }, table: { rows: [loads, given, asks], left: ['kg', 'hours', 'rate'], tone }, heap: { cells: heap.map((i) => asks[i]), tone: top } })
        let spare = hours - n
        yield draw('begin', `Look for the smallest rate by giving hours to the kinds, one for each at first. The ${loads[heap[0]]} kg would then ask for a rate of ${loads[heap[0]]}. ${spare === 1 ? '1 hour is' : `${spare} hours are`} to spare.`, spare, { now: [[2, heap[0]]] }, { now: [0] })
        for (; spare > 0 && asks[heap[0]] > 1; spare--) {
          const kind = heap[0], old = asks[kind]
          given[kind]++
          asks[kind] = Math.ceil(loads[kind] / given[kind])
          let i = 0
          for (;;) {
            let child = 2 * i + 1
            if (child + 1 < n && asks[heap[child + 1]] > asks[heap[child]]) child++
            if (child >= n || asks[heap[child]] <= asks[heap[i]]) break
            ;[heap[i], heap[child]] = [heap[child], heap[i]]
            i = child
          }
          yield draw('give', `The ${loads[kind]} kg ask for the highest rate, ${old}, so they get the next hour. In ${given[kind]} hours ${asks[kind]} kg an hour will do.`, spare - 1, { now: [[1, kind], [2, kind]] }, { now: [heap.indexOf(kind)] })
        }
        const answer = asks[heap[0]]
        yield draw('done', `${spare ? 'A rate of 1 is as low as it gets' : 'All hours are given away'}. The highest rate anybody still asks for is ${answer}. That is the answer.`, spare, { good: asks.flatMap((x, i) => (x === answer ? [[2, i]] : [])) }, { good: [0] })
        return answer
      },
      code: {
        python: `
import heapq

def slowest_rate(loads, hours):
    heap = [(-load, load, 1) for load in loads]   #@ begin
    heapq.heapify(heap)                       #@ begin
    spare = hours - len(loads)                #@ begin
    while spare > 0 and heap[0][0] < -1:
        _, load, given = heap[0]
        given += 1                            #@ give
        rate = (load + given - 1) // given    #@ give
        heapq.heapreplace(heap, (-rate, load, given))   #@ give
        spare -= 1
    return -heap[0][0]                        #@ done
`,
        js: `
function slowestRate(loads, hours) {
  // From the largest to the smallest is a heap already
  const heap = [...loads].sort((a, b) => b - a);   //@ begin
  const kinds = heap.map((load) => ({ load, given: 1, rate: load }));   //@ begin
  let spare = hours - loads.length;           //@ begin
  while (spare > 0 && kinds[0].rate > 1) {
    const top = kinds[0];
    top.given++;                              //@ give
    top.rate = Math.ceil(top.load / top.given);   //@ give
    sink(kinds);                              //@ give
    spare--;
  }
  return kinds[0].rate;                       //@ done
}

function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1].rate > heap[child].rate) child++;
    if (child >= heap.length || heap[child].rate <= heap[i].rate) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int slowestRate(int[] loads, int hours) {
    // Each entry: the rate asked for, the load, the hours given
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> b[0] - a[0]);   //@ begin
    for (int load : loads) heap.add(new int[] {load, load, 1});   //@ begin
    int spare = hours - loads.length;         //@ begin
    while (spare > 0 && heap.peek()[0] > 1) {
      int[] top = heap.poll();
      top[2]++;                               //@ give
      top[0] = (top[1] - 1) / top[2] + 1;     //@ give
      heap.add(top);                          //@ give
      spare--;
    }
    return heap.peek()[0];                    //@ done
  }
}
`,
        cpp: `
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int slowestRate(const vector<int>& loads, int hours) {
  // Each entry: the rate asked for, the load, the hours given
  priority_queue<tuple<int, int, int>> heap;  //@ begin
  for (int load : loads) heap.push({load, load, 1});   //@ begin
  int spare = hours - (int)loads.size();      //@ begin
  while (spare > 0 && get<0>(heap.top()) > 1) {
    auto [rate, load, given] = heap.top();
    heap.pop();
    given++;                                  //@ give
    rate = (load - 1) / given + 1;            //@ give
    heap.push({rate, load, given});           //@ give
    spare--;
  }
  return get<0>(heap.top());                  //@ done
}
`,
      },
    },
    {
      id: 'halve-the-rates',
      name: 'Halve the range of rates',
      time: 'O(n log M)', space: 'O(1)',
      cost: 'M is the largest load. Each try goes through all kinds once, and then half of the rates are left. For loads of a billion that is 30 tries.',
      idea: [
        'Keep two rates: `lo` is known to be too slow, `hi` is known to be in time. Nothing gets done at rate 0, and with the largest load as the rate every kind takes one hour. These two are the start.',
        'Work out the hours for the rate in the middle. In time: it becomes `hi`. Too slow: it becomes `lo`. When the two are neighbours, `hi` is the answer.',
      ],
      right: 'If more is filled in each hour, no kind takes longer. So all rates below some value are too slow, and all from there on are in time. One try therefore decides about every rate on one side of it. `lo` stays too slow and `hi` stays in time, and when no rate is left between them, `hi` is the smallest that works.',
      use: 'Whenever you can check an answer quickly, and a larger one is never worse. The smallest ship that carries everything in d days or the shortest cable that serves all houses are found the same way.',
      views: { rates: { type: 'line', label: 'rates still possible' }, table: { type: 'grid', look: 'table', label: 'hours at the rate in the middle' } },
      *steps({ loads, hours }) {
        const all = range(0, loads.length).map((i) => [1, i])
        let lo = 0, hi = Math.max(...loads)
        const scale = { from: 0, to: hi }
        const draw = (at, say, vars, rates, rate, tone = {}) => ({ at, say, vars: { hours, lo, hi, ...vars }, rates: { ...scale, ...rates }, table: { rows: [loads, loads.map((x) => (rate ? Math.ceil(x / rate) : ''))], left: ['kg', 'hours'], tone } })
        yield draw('begin', `Look for the smallest rate that is in time. lo = 0 is too slow, nothing gets done. hi = ${hi} is in time: each kind takes one hour, and there are enough for that.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, hi)
        while (hi - lo > 1) {
          const rate = Math.floor((lo + hi) / 2), times = loads.map((x) => Math.ceil(x / rate)), needed = sum(times), enough = needed <= hours, was = { lo, hi }
          if (enough) hi = rate; else lo = rate
          yield draw(enough ? 'enough' : 'slow', `With ${rate} kg an hour it takes ${hoursText(needed)}. ${enough ? `That is in time, and so is every higher rate: hi moves down to ${hi}` : `That is too long, and lower rates take no less: lo moves up to ${lo}`}.`, { rate, needed },
            { at: { rate }, points: [was.lo, rate, was.hi], span: { open: [was.lo, was.hi] }, tone: { bad: enough ? [was.lo] : [was.lo, rate], good: enough ? [rate, was.hi] : [was.hi] } }, rate, { [enough ? 'good' : 'bad']: all })
        }
        yield draw('done', `${lo ? `${lo} is too slow` : 'Rate 0 is too slow'} and ${hi} is in time, with nothing in between. The answer is ${hi}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, hi, { good: all })
        return hi
      },
      code: {
        python: `
def slowest_rate(loads, hours):
    lo, hi = 0, max(loads)                    #@ begin
    while hi - lo > 1:
        rate = (lo + hi) // 2
        if hours_needed(loads, rate) <= hours:
            hi = rate                         #@ enough
        else:
            lo = rate                         #@ slow
    return hi                                 #@ done

def hours_needed(loads, rate):
    return sum((load - 1) // rate for load in loads) + len(loads)
`,
        js: `
function slowestRate(loads, hours) {
  let lo = 0, hi = 0;                         //@ begin
  for (const load of loads) if (load > hi) hi = load;   //@ begin
  while (hi - lo > 1) {
    const rate = Math.floor((lo + hi) / 2);
    if (hoursNeeded(loads, rate) <= hours) hi = rate;   //@ enough
    else lo = rate;                           //@ slow
  }
  return hi;                                  //@ done
}

function hoursNeeded(loads, rate) {
  let needed = 0;
  for (const load of loads) {
    needed += Math.ceil(load / rate);
  }
  return needed;
}
`,
        java: `
class Solution {
  static int slowestRate(int[] loads, int hours) {
    int lo = 0, hi = 0;                       //@ begin
    for (int load : loads) hi = Math.max(hi, load);   //@ begin
    while (hi - lo > 1) {
      int rate = (lo + hi) / 2;
      if (hoursNeeded(loads, rate) <= hours) hi = rate;   //@ enough
      else lo = rate;                         //@ slow
    }
    return hi;                                //@ done
  }

  static long hoursNeeded(int[] loads, int rate) {
    long needed = 0;
    for (int load : loads) needed += (load - 1) / rate + 1;
    return needed;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long hoursNeeded(const vector<int>& loads, int rate) {
  long long needed = 0;
  for (int load : loads) needed += (load - 1) / rate + 1;
  return needed;
}

int slowestRate(const vector<int>& loads, int hours) {
  int lo = 0, hi = 0;                         //@ begin
  for (int load : loads) hi = max(hi, load);  //@ begin
  while (hi - lo > 1) {
    int rate = (lo + hi) / 2;
    if (hoursNeeded(loads, rate) <= hours) hi = rate;   //@ enough
    else lo = rate;                           //@ slow
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides all kilograms by the hours',
      js: `
function slowestRate(loads, hours) {
  let total = 0;
  for (const load of loads) total += load;
  return Math.ceil(total / hours);
}
`,
    },
    {
      name: 'Does not count an hour in which the mill is not full',
      js: `
function slowestRate(loads, hours) {
  let lo = 0, hi = 0;
  for (const load of loads) hi = Math.max(hi, load);
  while (hi - lo > 1) {
    const rate = Math.floor((lo + hi) / 2);
    let needed = 0;
    for (const load of loads) needed += Math.floor(load / rate);
    if (needed <= hours) hi = rate; else lo = rate;
  }
  return hi;
}
`,
    },
    {
      name: 'Stops at the first rate that takes exactly the given hours',
      js: `
function slowestRate(loads, hours) {
  let lo = 0, hi = 0;
  for (const load of loads) hi = Math.max(hi, load);
  while (hi - lo > 1) {
    const rate = Math.floor((lo + hi) / 2);
    let needed = 0;
    for (const load of loads) needed += Math.ceil(load / rate);
    if (needed === hours) return rate;
    if (needed < hours) hi = rate; else lo = rate;
  }
  return hi;
}
`,
    },
    {
      name: 'Gives every kind the same number of hours',
      js: `
function slowestRate(loads, hours) {
  let largest = 0;
  for (const load of loads) largest = Math.max(largest, load);
  return Math.ceil(largest / Math.floor(hours / loads.length));
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing the total by the hours', text: 'That would be right if the kinds could share an hour. Because each of them ends with an hour of its own, some room stays unused, and the rate has to be higher.', wrong: 'Divides all kilograms by the hours', shows: { loads: [3, 3], hours: 3 } },
    { title: 'Rounding down', text: '13 kilograms at 5 an hour take three hours, not two and a bit. In whole numbers this is `(load - 1) / rate + 1`. With a plain division the last hour of nearly every kind is lost.', wrong: 'Does not count an hour in which the mill is not full', shows: { loads: [5, 5], hours: 4 } },
    { title: 'Waiting for the exact number of hours', text: 'Several rates can take the same time, and some numbers of hours never come up. So do not stop when the hours match. Keep the rate as `hi` and look whether a smaller one is in time too.', wrong: 'Stops at the first rate that takes exactly the given hours', shows: { loads: [13, 3, 9, 7], hours: 8 } },
    { title: 'Sharing the hours evenly', text: 'A small kind may be done after one hour, while a large one needs the time that is left over. What counts is the sum of the hours, not that everybody gets the same.', wrong: 'Gives every kind the same number of hours', shows: { loads: [2, 9], hours: 4 } },
    { title: 'Adding up the hours in 32 bits', text: 'At 1 kilogram an hour three loads of a billion take three billion hours. In an `int` this turns negative and looks as if it were in time, so a loop that begins with rate 1 stops at once. In Java and C++ add up in 64 bits.' },
  ],
  questions: [
    { q: 'Why does the search start at 0 and not at 1?', a: 'Because `lo` has to be a rate that is known to be too slow. For 1 that is not known, it may even be the answer. The 0 itself is never tried, so there is no division by zero.' },
    { q: 'Can the range be smaller at the start?', a: 'Yes. All kilograms divided by all hours is a rate that can never be beaten, so `lo` may start just below it. That saves a few tries, no more.' },
    { q: 'How do I know that halving is allowed here?', a: 'Ask whether “enough” can ever turn back into “not enough” when the number grows. Here it cannot: a higher rate never makes a kind take longer. This single property is what the search needs, no list has to be sorted.' },
    { q: 'What if there are fewer hours than kinds?', a: 'Then there is no answer, however much goes in at once, because each kind takes an hour of its own. The task rules it out. Otherwise test for it first.' },
    { q: 'What if the rate may be a decimal number?', a: 'The smallest rate is then some load divided by a whole number of hours. Handing out the spare hours gives it exactly if you leave out the rounding and the stop at rate 1. Halving comes as close as you like, but needs a fixed number of rounds instead of the test for neighbours.' },
  ],
  related: ['split-a-list-so-the-largest-part-is-small', 'largest-distance-between-k-places', 'first-yes-after-all-the-nos'],
}
