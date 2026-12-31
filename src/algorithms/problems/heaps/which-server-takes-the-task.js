const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const minutesOf = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
// One line for each machine. `runs` are [machine, from, to, load], in the order in which they began
const plan = (runs, machines, time, tone = {}) => ({ bars: runs.map(([, from, to, load]) => [from, to, `${load}`]), row: runs.map((r) => r[0]), at: { time }, tone })
const byNumber = (a, b) => a < b
const bySoonest = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function put(heap, x, before) {
  let i = heap.push(x) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function takeTop(heap, before) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const PLAN = { type: 'intervals', label: 'one line for each machine, with its loads' }

export default {
  rank: 565,
  title: 'Which machine takes the task',
  also: ['process tasks using servers', 'assign jobs to the free server with the smallest index'],
  level: 'medium',
  tags: ['heap', 'simulation'],
  topics: ['heaps'],
  about: 'One task comes in every minute and goes to the free machine with the smallest number. Say which machine gets which task.',

  task: [
    'A launderette has `machines` washing machines, numbered from 0. Every minute one customer comes in with one load: load `i` arrives at minute `i` and has to run for `minutes[i]` minutes.',
    'A load goes into the free machine with the **smallest number**. A machine that finishes in this very minute is free already. If all are running, the customers wait in line, and as soon as a machine is free, the first in line takes it. If several are free at that moment, again the smallest number is chosen. Return for each load the number of its machine.',
  ],
  call: {
    name: 'machineOfEach',
    takes: {
      machines: { type: 'int', label: 'Machines', min: 1, max: 10000, most: 5 },
      minutes: { type: 'int[]', label: 'Minutes of each load', min: 1, max: 10000, least: 0, upTo: 10000, most: 9 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { machines: 3, minutes: [3, 1, 5, 4, 6, 2, 1, 3] }, out: [0, 1, 1, 0, 2, 0, 1, 1], why: 'At minute 3 load 3 goes into machine 0, though machine 2 has been empty all the time. Load 5 comes at minute 5 and has to wait until 7, then 0 and 1 are free at once.' },
    { in: { machines: 1, minutes: [4, 2, 2] }, out: [0, 0, 0], why: 'With one machine there is nothing to choose. The loads begin at minute 0, 4 and 6.' },
    { in: { machines: 2, minutes: [5, 5, 1, 1] }, out: [0, 1, 0, 0], why: 'Load 2 waits until minute 5 for machine 0. Load 3 waits until 6. In this minute both machines finish, so it takes the smaller number.' },
  ],
  limits: [
    { is: '1 to 10,000 machines', so: 'Asking all of them for each load can take 100 million steps.' },
    { is: '0 to 10,000 loads', so: 'One comes in every minute, so the number of the load is also the minute in which it arrives.' },
    { is: 'Each runs 1 to 10,000 minutes', so: 'With a single machine the last load may begin after 100 million minutes. Do not count minute by minute.', met: ({ minutes }) => minutes.includes(10000) && minutes.includes(1) },
  ],
  hints: [
    'Write down for each machine from when on it is free. With that alone you can answer the question for one load. How long does it take?',
    'Two different questions are asked: which free machine has the smallest number, and which running one is finished next? One order cannot answer both.',
    'Keep the free ones and the running ones apart. By what is each of the two groups sorted, and when does a machine change from one to the other?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ machines }) {
      const all = [[0, 0, 3, 0], [1, 1, 2, 1], [1, 2, 7, 2], [0, 3, 7, 3], [2, 4, 10, 4], [0, 7, 9, 5], [1, 7, 8, 6], [1, 8, 11, 7]]
      const draw = (say, n, time, tone = {}, runs = all.slice(0, n)) => ({ say, vars: { time }, plan: plan(runs, machines, time, tone) })
      yield draw('Three machines, one line for each. Load 0 comes at minute 0, goes into machine 0 and runs until 3.', 1, 0, { now: [0] })
      yield draw('Load 1 comes at minute 1. Machine 0 is running, so it goes into machine 1, the smallest number that is free.', 2, 1, { now: [1] })
      yield draw('At minute 3 load 3 comes. Machine 0 finishes in this very minute, so it counts as free and gets the load.', 4, 3, { now: [3] })
      yield draw('Giving it to machine 2 would be wrong, even if that one has not done anything yet. Only the number counts.', 4, 3, { bad: [3] }, [...all.slice(0, 3), [2, 3, 7, 3]])
      yield draw('Load 5 comes at minute 5, and all three are running. It waits until 7. Then 0 and 1 are free, and it takes 0.', 6, 7, { now: [5] })
      yield draw('All loads are placed. Wanted is the machine of each load, in the order of the loads: 0, 1, 1, 0, 2, 0, 1, 1.', 8, 11, { good: range(0, 8) })
    },
  },
  cases: [
    { name: 'No loads', in: { machines: 4, minutes: [] } },
    { name: 'More machines than loads', in: { machines: 5, minutes: [9, 9, 9] } },
    { name: 'Each is done before the next one comes', in: { machines: 3, minutes: [1, 1, 1, 1] } },
    { name: 'Free in the very minute of arrival', in: { machines: 2, minutes: [2, 1, 2, 4, 1] } },
    { name: 'Long idle, but the larger number', in: { machines: 4, minutes: [2, 2, 1, 1, 1, 3, 1] } },
    { name: 'Several free at once, several in line', in: { machines: 3, minutes: [8, 7, 6, 2, 5, 1, 4, 3] } },
    { name: 'The line gets longer and longer', in: { machines: 2, minutes: [5, 9, 4, 7, 3, 8, 2, 6] } },
    { name: 'One very long load', in: { machines: 2, minutes: [10000, 2, 3, 1, 1, 4] } },
    { name: 'Ten loads, six machines', in: { machines: 6, minutes: [9, 4, 7, 12, 3, 10, 2, 6, 5, 8] } },
    { name: 'Nine loads, five machines', in: { machines: 5, minutes: [6, 4, 9, 6, 11, 2, 6, 4, 11] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    if (n) { const machines = Math.max(1, Math.round(n / 20)); return { machines, minutes: r.ints(n, 1, Math.min(10000, 2 * machines)) } }
    const machines = r.int(1, 5)
    return { machines, minutes: r.ints(r.int(0, 9), 1, r.pick([3, 2 * machines + 1])) }
  },
  worst: (n) => ({ machines: Math.min(10000, n), minutes: range(0, n).map((i) => 1 + ((i * 7919) % 10000)) }),

  approaches: [
    {
      id: 'ask-every-machine',
      name: 'Ask every machine for each load',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'For each of the n loads up to m machines are looked at. If all are running, there is no way to stop earlier.',
      idea: [
        'Write down one number for each machine: the minute from which it is free. When load i comes, go through the machines from 0 on. The first one that is free by minute i gets it.',
        'If none is free, take the one with the smallest number written down, as it is finished first. The load begins then and not when it arrived. In both cases write down the new end.',
      ],
      right: 'The machines are looked at from the smallest number on, so the first free one is the one the rule asks for. If none is free, the load has to wait for the earliest end, and among equal ends the first one seen has the smallest number. Those who came before have been placed already, so nobody is overtaken.',
      use: 'With a few dozen machines this is short, clear and quick enough.',
      views: { plan: PLAN, free: { type: 'row', label: 'each machine is free from minute …' } },
      *steps({ machines, minutes }) {
        const freeAt = Array(machines).fill(0), runs = [], out = [], all = range(0, machines)
        const draw = (at, say, time, tone = {}, row = {}) => ({ at, say, vars: { time }, plan: plan(runs, machines, time, tone), free: { cells: freeAt, tone: row } })
        yield draw('begin', `${machines === 1 ? 'The machine is' : `All ${machines} machines are`} free from minute 0. ${minutes.length ? `${minutes.length === 1 ? 'One load comes' : `${minutes.length} loads come`} in, one each minute.` : 'But no load comes in.'}`, 0)
        for (let i = 0; i < minutes.length; i++) {
          const first = freeAt.findIndex((x) => x <= i), need = minutes[i]
          let best = first
          if (first >= 0) yield draw('look', `Minute ${i}, load ${i} comes. Ask from 0 on: ${first ? `${words(range(0, first))} ${first === 1 ? 'is' : 'are'} still running, ${first} is free` : 'machine 0 is free at once'}.`, i, {}, { bad: range(0, first), now: [first] })
          else {
            best = freeAt.indexOf(Math.min(...freeAt))
            const same = all.filter((m) => freeAt[m] === freeAt[best])
            yield draw(best ? ['wait', 'sooner'] : 'wait', `Minute ${i}, load ${i} comes, but ${machines === 1 ? 'the machine is' : `all ${machines} are`} running. It waits until minute ${freeAt[best]}, ${same.length > 1 ? `when ${words(same)} are free, and takes ${best}` : `when machine ${best} is free`}.`, i, {}, { bad: all.filter((m) => m !== best), now: [best] })
          }
          const start = Math.max(i, freeAt[best])
          freeAt[best] = start + need
          runs.push([best, start, start + need, i])
          out.push(best)
          yield draw('run', `Load ${i} runs in machine ${best} for ${minutesOf(need)}, from ${start} to ${start + need}. So this machine is free from ${start + need} on.`, start, { now: [runs.length - 1] }, { now: [best] })
        }
        yield draw('end', minutes.length ? `All loads are placed. Their machines are ${out.join(', ')}.` : 'The answer is the empty list.', Math.max(0, ...runs.map((r) => r[1])), { good: range(0, runs.length) })
        return out
      },
      code: {
        python: `
def machine_of_each(machines, minutes):
    free_at = [0] * machines                              #@ begin
    result = []
    for i, need in enumerate(minutes):
        best = 0
        for m in range(machines):                         #@ look
            if free_at[m] <= i:                           #@ look
                best = m                                  #@ look
                break
            if free_at[m] < free_at[best]:                #@ wait
                best = m                                  #@ sooner
        free_at[best] = max(i, free_at[best]) + need      #@ run
        result.append(best)                               #@ run
    return result                                         #@ end
`,
        js: `
function machineOfEach(machines, minutes) {
  const freeAt = new Array(machines).fill(0);             //@ begin
  const result = [];
  for (let i = 0; i < minutes.length; i++) {
    let best = 0;
    for (let m = 0; m < machines; m++) {                  //@ look
      if (freeAt[m] <= i) {                               //@ look
        best = m;                                         //@ look
        break;
      }
      if (freeAt[m] < freeAt[best]) best = m;             //@ wait sooner
    }
    freeAt[best] = Math.max(i, freeAt[best]) + minutes[i];             //@ run
    result.push(best);                                    //@ run
  }
  return result;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] machineOfEach(int machines, int[] minutes) {
    int[] freeAt = new int[machines];                     //@ begin
    int[] result = new int[minutes.length];
    for (int i = 0; i < minutes.length; i++) {
      int best = 0;
      for (int m = 0; m < machines; m++) {                //@ look
        if (freeAt[m] <= i) {                             //@ look
          best = m;                                       //@ look
          break;
        }
        if (freeAt[m] < freeAt[best]) best = m;           //@ wait sooner
      }
      freeAt[best] = Math.max(i, freeAt[best]) + minutes[i];           //@ run
      result[i] = best;                                   //@ run
    }
    return result;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> machineOfEach(int machines, const vector<int>& minutes) {
  vector<int> freeAt(machines, 0), result;                //@ begin
  for (int i = 0; i < (int)minutes.size(); i++) {
    int best = 0;
    for (int m = 0; m < machines; m++) {                  //@ look
      if (freeAt[m] <= i) {                               //@ look
        best = m;                                         //@ look
        break;
      }
      if (freeAt[m] < freeAt[best]) best = m;             //@ wait sooner
    }
    freeAt[best] = max(i, freeAt[best]) + minutes[i];     //@ run
    result.push_back(best);                               //@ run
  }
  return result;                                          //@ end
}
`,
      },
    },
    {
      id: 'two-heaps-free-and-running',
      name: 'Two heaps: the free ones and the running ones',
      time: 'O((n + m) log m)', space: 'O(m)', growth: false,
      cost: 'Each load moves one machine to the running ones and later back again. That is a fixed number of heap steps for each load, each about log m long.',
      idea: [
        'The two questions need two different orders. So keep two **heaps**. In one are the free machines, the smallest number on top. In the other are the running ones, the earliest end on top.',
        'When a load comes, first move all machines whose end is reached back to the free ones. If there is still no free one, set the clock to the earliest end and move back all that end then. Now the top of the free heap is the machine for this load. It goes to the running ones, with its new end.',
      ],
      right: [
        'Each machine is in exactly one of the two heaps. Before a load is placed, all whose end is reached have gone back, and as the running heap has the earliest end on top, you can stop at the first one that is still running.',
        'So the free heap holds just the free machines, and its top has the smallest number. When the clock jumps, it jumps to the first moment in which anything is free at all, and the load that waits longest is the one being placed.',
      ],
      use: 'In every pool where things are lent and come back: connections to a database, tables in a restaurant, trolleys at the airport.',
      views: { plan: PLAN, free: { type: 'heap', label: 'free: number' }, running: { type: 'heap', label: 'running: end, number' } },
      *steps({ machines, minutes }) {
        const free = range(0, machines), running = [], runs = [], out = []
        let time = 0
        const draw = (at, say, tone = {}, f = {}, r = {}) => ({ at, say, vars: { time }, plan: plan(runs, machines, time, tone), free: { cells: free, tone: f }, running: { cells: running.map((x) => x.join(',')), tone: r } })
        const comeBack = () => { const back = []; while (running.length && running[0][0] <= time) { const m = takeTop(running, bySoonest)[1]; back.push(m); put(free, m, byNumber) } return back }
        const lit = (back) => ({ now: free.flatMap((m, k) => (back.includes(m) ? [k] : [])) })
        yield draw('begin', `All machines are free. The numbers from 0 on are sorted, and a sorted list is already a heap. Nothing is running.`)
        for (let i = 0; i < minutes.length; i++) {
          const need = minutes[i]
          time = Math.max(time, i)
          let back = comeBack()
          if (back.length) yield draw('back', `Minute ${time}: the running heap shows ${back.length === 1 ? 'an end that is reached' : 'ends that are reached'}. ${back.length === 1 ? 'Machine' : 'Machines'} ${words(back)} ${back.length === 1 ? 'goes' : 'go'} back to the free ones.`, {}, lit(back))
          if (!free.length) {
            const from = time
            time = running[0][0]
            yield draw('wait', `Load ${i} finds no free machine at minute ${from}. The top of the running heap says that the next end is ${time}. Set the clock to it.`, {}, {}, { pair: [0] })
            back = comeBack()
            yield draw('back', `Minute ${time}: ${back.length === 1 ? 'machine' : 'machines'} ${words(back)} ${back.length === 1 ? 'is' : 'are'} done and ${back.length === 1 ? 'goes' : 'go'} back to the free ones.`, {}, lit(back))
          }
          const m = takeTop(free, byNumber)
          put(running, [time + need, m], bySoonest)
          runs.push([m, time, time + need, i])
          out.push(m)
          yield draw('run', `Load ${i}: the top of the free heap is machine ${m}. It runs for ${minutesOf(need)}, so it goes to the running ones with the end ${time + need}.`, { now: [runs.length - 1] }, {}, { now: running.flatMap((x, k) => (x[1] === m ? [k] : [])) })
        }
        yield draw('end', minutes.length ? `All loads are placed. Their machines are ${out.join(', ')}.` : 'No load comes in, so the answer is the empty list.', { good: range(0, runs.length) })
        return out
      },
      code: {
        python: `
import heapq

def machine_of_each(machines, minutes):
    free = list(range(machines))                          #@ begin
    running, result, time = [], [], 0                     #@ begin
    for i, need in enumerate(minutes):
        time = max(time, i)
        if not free:
            time = max(time, running[0][0])               #@ wait
        while running and running[0][0] <= time:          #@ back
            heapq.heappush(free, heapq.heappop(running)[1])            #@ back
        m = heapq.heappop(free)                           #@ run
        heapq.heappush(running, (time + need, m))         #@ run
        result.append(m)                                  #@ run
    return result                                         #@ end
`,
        js: `
function machineOfEach(machines, minutes) {
  const smaller = (a, b) => a < b;
  const sooner = (a, b) => (a[0] === b[0] ? a[1] < b[1] : a[0] < b[0]);
  const free = Array.from({ length: machines }, (_, m) => m);          //@ begin
  const running = [], result = [];                        //@ begin
  let time = 0;
  minutes.forEach((need, i) => {
    time = Math.max(time, i);
    if (free.length === 0) time = Math.max(time, running[0][0]);       //@ wait
    while (running.length > 0 && running[0][0] <= time) {              //@ back
      add(free, takeTop(running, sooner)[1], smaller);    //@ back
    }
    const m = takeTop(free, smaller);                     //@ run
    add(running, [time + need, m], sooner);               //@ run
    result.push(m);                                       //@ run
  });
  return result;                                          //@ end
}

function add(heap, x, before) {
  let i = heap.push(x) - 1;
  while (i > 0 && before(heap[i], heap[(i - 1) >> 1])) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeTop(heap, before) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (child >= heap.length || !before(heap[child], heap[i])) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] machineOfEach(int machines, int[] minutes) {
    PriorityQueue<Integer> free = new PriorityQueue<>();
    for (int m = 0; m < machines; m++) free.add(m);       //@ begin
    PriorityQueue<int[]> running = new PriorityQueue<>((a, b) ->       //@ begin
        a[0] == b[0] ? a[1] - b[1] : a[0] - b[0]);
    int[] result = new int[minutes.length];
    int time = 0;
    for (int i = 0; i < minutes.length; i++) {
      time = Math.max(time, i);
      if (free.isEmpty()) time = Math.max(time, running.peek()[0]);    //@ wait
      while (!running.isEmpty() && running.peek()[0] <= time) {        //@ back
        free.add(running.poll()[1]);                      //@ back
      }
      int m = free.poll();                                //@ run
      running.add(new int[] {time + minutes[i], m});      //@ run
      result[i] = m;                                      //@ run
    }
    return result;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> machineOfEach(int machines, const vector<int>& minutes) {
  using Pair = pair<int, int>;    // end, number
  priority_queue<int, vector<int>, greater<int>> free;
  priority_queue<Pair, vector<Pair>, greater<Pair>> running;           //@ begin
  for (int m = 0; m < machines; m++) free.push(m);        //@ begin
  vector<int> result;
  int time = 0;
  for (int i = 0; i < (int)minutes.size(); i++) {
    time = max(time, i);
    if (free.empty()) time = max(time, running.top().first);           //@ wait
    while (!running.empty() && running.top().first <= time) {          //@ back
      free.push(running.top().second);                    //@ back
      running.pop();                                      //@ back
    }
    int m = free.top();                                   //@ run
    free.pop();                                           //@ run
    running.push({time + minutes[i], m});                 //@ run
    result.push_back(m);
  }
  return result;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives the loads to the machines in turn',
      js: `
function machineOfEach(machines, minutes) {
  return minutes.map((_, i) => i % machines);
}
`,
    },
    {
      name: 'Takes the machine that has been free the longest',
      js: `
function machineOfEach(machines, minutes) {
  const freeAt = new Array(machines).fill(0);
  return minutes.map((need, i) => {
    const m = freeAt.indexOf(Math.min(...freeAt));
    freeAt[m] = Math.max(i, freeAt[m]) + need;
    return m;
  });
}
`,
    },
    {
      name: 'Lets a load that waited end as if it had begun on arrival',
      js: `
function machineOfEach(machines, minutes) {
  const freeAt = new Array(machines).fill(0);
  return minutes.map((need, i) => {
    let m = freeAt.findIndex((x) => x <= i);
    if (m < 0) m = freeAt.indexOf(Math.min(...freeAt));
    freeAt[m] = i + need;
    return m;
  });
}
`,
    },
    {
      name: 'Counts a machine that finishes this minute as still running',
      js: `
function machineOfEach(machines, minutes) {
  const freeAt = new Array(machines).fill(-1);
  return minutes.map((need, i) => {
    let m = freeAt.findIndex((x) => x < i);
    if (m < 0) m = freeAt.indexOf(Math.min(...freeAt));
    freeAt[m] = Math.max(i, freeAt[m]) + need;
    return m;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'One heap for everything', text: 'With all machines in a single heap by their end, the top is the one that has been free the longest. The rule asks for the smallest number among **all** that are free. That is a second order, so it needs a second heap.', wrong: 'Takes the machine that has been free the longest', shows: { machines: 3, minutes: [1, 1] } },
    { title: 'Counting the end from the arrival', text: 'A load that had to wait begins later, so it also ends later. The new end is the time of the beginning plus its minutes, not `i` plus its minutes.', wrong: 'Lets a load that waited end as if it had begun on arrival', shows: { machines: 2, minutes: [3, 2, 1, 2] } },
    { title: 'Giving back too late', text: 'A machine that finishes at minute 5 can take a load at minute 5. So compare the end with `<=`, and do it before you look for a free one.', wrong: 'Counts a machine that finishes this minute as still running', shows: { machines: 2, minutes: [1, 1] } },
    { title: 'Taking turns', text: 'That is fair to the machines, but not the rule here. As soon as a load is short, a small number is free again and has to be used first.', wrong: 'Gives the loads to the machines in turn', shows: { machines: 2, minutes: [1, 1] } },
    { title: 'Moving back only one machine', text: 'When the clock jumps to an end, several machines may finish in the same minute. All of them have to go back before the choice, otherwise a larger number may win.' },
  ],
  questions: [
    { q: 'Why does it pay to use the smallest number?', a: 'The work gathers in the first machines, and those with large numbers stand idle for long. They could be switched off. Whoever wants equal wear on all of them would choose the one that has been free the longest.' },
    { q: 'Does the clock have to be kept from load to load?', a: 'Yes, with the two heaps it does. If a load waited until minute 7, the next one cannot begin before 7 either, even if it came at minute 6. In the first way this comes out by itself, because all machines are running until then.' },
    { q: 'Why are the free machines not kept in a sorted list?', a: 'Taking the smallest from it would be quick, but putting one back in its place could move thousands of others. In a heap both take only about as many steps as the tree has levels.' },
    { q: 'What if some machines are better than others?', a: 'Then the free heap is sorted by quality first and by number only among equals. The list it starts with has to be sorted that way too. The running heap stays as it is, it only cares about the end.' },
    { q: 'How do I find out how many machines are needed so that nobody waits?', a: 'Give each load a new machine when none is free, and count. That number is the largest crowd of loads that run at the same time.' },
  ],
  related: ['shortest-task-first', 'how-many-rooms-are-needed', 'build-a-min-heap'],
}
