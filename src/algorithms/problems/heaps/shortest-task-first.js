const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const minutesOf = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
// One column for each task, in the order of `list`
const table = (tasks, tone = {}, list = range(0, tasks.length)) => ({ rows: list.length ? [list.map((i) => tasks[i][0]), list.map((i) => tasks[i][1])] : [], top: list, left: list.length ? ['comes', 'needs'] : [], tone: Object.fromEntries(Object.entries(tone).map(([t, some]) => [t, some.flatMap((i) => [[0, list.indexOf(i)], [1, list.indexOf(i)]])])) })
// One line for each task: first it waits, then it is printed. `begin[i]` is missing as long as it waits.
function plan(tasks, begin, time, last) {
  const all = []
  tasks.forEach(([comes, needs], i) => {
    const start = begin[i], until = start ?? time
    if (until > comes) all.push({ i, from: comes, to: until, name: start === undefined ? `${i}` : '', look: 'pair' })
    if (start !== undefined) all.push({ i, from: start, to: start + needs, name: `${i}`, look: i === last ? 'now' : 'good' })
  })
  // In the order in which they appear, so that each bar keeps its place in the list
  all.sort((a, b) => a.from - b.from || (a.look === 'pair') - (b.look === 'pair'))
  const tone = {}
  all.forEach((bar, k) => (tone[bar.look] ??= []).push(k))
  return { bars: all.map((b) => [b.from, b.to, b.name]), row: all.map((b) => b.i), tone, at: { time } }
}
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function put(heap, x) {
  let i = heap.push(x) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function takeTop(heap) {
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
const TABLE = { type: 'grid', label: 'tasks' }
const PLAN = { type: 'intervals', label: 'one line for each task: it waits, then it prints' }

export default {
  rank: 562,
  title: 'Shortest waiting task first',
  known: ['shortest job first'],
  also: ['single threaded cpu', 'process scheduling with arrival times'],
  level: 'medium',
  tags: ['heap', 'sorting', 'simulation'],
  topics: ['heaps', 'sorting'],
  about: 'Tasks arrive at different times. Whenever the machine is free, it takes the shortest one that waits. Find the order.',

  task: [
    'A library has one 3D printer for everybody. Task `i` is handed in at minute `tasks[i][0]` and needs the printer for `tasks[i][1]` minutes. A task that has begun is never interrupted.',
    'Whenever the printer is free, it takes the task that needs the **fewest minutes** among those handed in by then, also those of this very minute. If two need the same, the one with the smaller number goes first. If none is there, the printer rests until the next one comes. Return the numbers of the tasks in the order in which they are printed.',
  ],
  call: {
    name: 'printOrder',
    takes: { tasks: { type: 'int[][]', label: 'Arrival and minutes of each task', min: 0, max: 1000000, least: 0, upTo: 10000, most: 8 } },
    gives: 'int[]',
    valid({ tasks }) {
      const odd = tasks.findIndex((t) => t.length !== 2), bad = tasks.findIndex((t) => t[1] < 1 || t[1] > 10000)
      if (odd >= 0) return `Task ${odd} has to be two numbers, arrival and minutes.`
      return bad >= 0 ? `Task ${bad} needs ${tasks[bad][1]} minutes. From 1 to 10,000 are allowed.` : undefined
    },
  },
  examples: [
    { in: { tasks: [[1, 5], [0, 3], [2, 6], [2, 2], [4, 2], [20, 3]] }, out: [1, 3, 4, 0, 2, 5], why: 'Task 3 needs only 2 minutes, but at minute 0 it is not there yet. So task 1 begins, and at minute 3 task 3 passes 0 and 2, which have been waiting longer.' },
    { in: { tasks: [[0, 4], [0, 1], [0, 4], [0, 2]] }, out: [1, 3, 0, 2], why: 'All are there from the start, so they are done from the shortest to the longest. Of the two with 4 minutes the smaller number goes first.' },
    { in: { tasks: [[9, 1], [3, 8]] }, out: [1, 0], why: 'The printer begins at minute 3, as nothing else is there. Task 0 is much shorter, but it comes at minute 9 and has to wait until 11.' },
  ],
  limits: [
    { is: '0 to 10,000 tasks', so: 'Going through all tasks each time the printer is free takes up to 100 million steps.' },
    { is: 'Arrival from minute 0 to 1,000,000', so: 'There can be long gaps without any task. Do not count through them minute by minute.', met: ({ tasks }) => tasks.some((t) => t[0] === 1000000) },
    { is: 'Each needs 1 to 10,000 minutes', so: 'So the printer is busy for at most 100 million minutes, and an ordinary whole number holds the time.', met: ({ tasks }) => tasks.some((t) => t[1] === 10000) && tasks.some((t) => t[1] === 1) },
  ],
  hints: [
    'Only at some moments there is something to decide. Which moments are these, and what do you have to know at each of them?',
    'While one task is printed, others are handed in. It is enough to look at them when the printer is free again. How do you find them without going through all tasks?',
    'Of all that are waiting you only ever need the shortest. In what do you keep them, so that adding one and taking the shortest are both quick?',
  ],
  asks: {
    views: { tasks: TABLE, plan: PLAN },
    *steps({ tasks }) {
      const draw = (say, begin, time, tone = {}, last) => ({ say, vars: { time }, tasks: table(tasks, tone), plan: plan(tasks, begin, time, last) })
      yield draw('Six tasks, numbered from 0. Task 0 comes at minute 1 and needs the printer for 5 minutes.', {}, 0, { now: [0] })
      yield draw('At minute 0 only task 1 is there. The printer does not know what will come, so it begins with it.', { 1: 0 }, 0, { now: [1] }, 1)
      yield draw('At minute 3 it is free again. By now 0, 2 and 3 are waiting. The next one is 3, because it needs the fewest minutes.', { 1: 0, 3: 3 }, 3, { good: [1], pair: [0, 2], now: [3] }, 3)
      yield draw('Taking 0 because it came first would be wrong here. Who waits longest does not matter.', { 1: 0, 0: 3 }, 3, { good: [1], bad: [0] }, 0)
      yield draw('The whole plan. From minute 18 to 20 nobody is there, so the printer rests. The answer is 1, 3, 4, 0, 2, 5.', { 1: 0, 3: 3, 4: 5, 0: 7, 2: 12, 5: 20 }, 23, { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'No tasks', in: { tasks: [] } },
    { name: 'One task that comes late', in: { tasks: [[1000000, 1]] } },
    { name: 'All come at the same time', in: { tasks: [[5, 5], [5, 1], [5, 3], [5, 2], [5, 9], [5, 6], [5, 7]] } },
    { name: 'All need the same', in: { tasks: [[3, 4], [1, 4], [2, 4], [0, 4], [1, 4]] } },
    { name: 'Comes just when the printer is free', in: { tasks: [[0, 3], [1, 5], [3, 2]] } },
    { name: 'Comes one minute too late', in: { tasks: [[0, 3], [1, 5], [4, 2]] } },
    { name: 'Each comes when the one before is done', in: { tasks: [[0, 2], [0, 9], [2, 3], [5, 1], [6, 8], [14, 4]] } },
    { name: 'A long one waits until the end', in: { tasks: [[0, 1], [0, 10000], [1, 2], [3, 2], [5, 2], [7, 2]] } },
    { name: 'The later one has the smaller number', in: { tasks: [[2, 5], [1, 5], [0, 4], [30, 1]] } },
    { name: 'Many wait behind a long one', in: { tasks: [[0, 20], [1, 9], [2, 6], [3, 8], [4, 1], [5, 3], [6, 2]] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    if (n) return { tasks: r.list(n, () => [r.int(0, Math.min(1000000, 40 * n)), r.int(1, 100)]) }
    const late = r.pick([0, 8, 25])
    return { tasks: r.list(r.int(0, 8), () => [r.int(0, late), r.int(1, 7)]) }
  },
  worst: (n) => ({ tasks: range(0, n).map((i) => [i % 7, 1 + ((n - i) % 9973)]) }),

  approaches: [
    {
      id: 'look-at-all-each-time',
      name: 'Look at all tasks whenever the printer is free',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The printer becomes free n times, and each time all n tasks are looked at, also those that are done and those that come much later.',
      idea: [
        'Play the day through. When the printer is free, go through all tasks. Leave out those that are done and those that are not there yet, and of the rest take the one with the fewest minutes. If two are equal, keep the first one you saw, as it has the smaller number.',
        'If none is there, set the clock to the moment when the next one comes. After each task the clock goes on by its minutes.',
      ],
      right: 'It does exactly what the rule says at each moment when something is decided. In between nothing is decided, because a task that has begun is not interrupted, so it is right to let the clock jump.',
      use: 'For a handful of tasks, or when the rule for the choice changes all the time and no order can be prepared.',
      views: { tasks: TABLE, plan: PLAN },
      *steps({ tasks }) {
        const n = tasks.length, begin = {}, order = [], all = range(0, n)
        let time = 0
        const draw = (at, say, tone = {}, last) => ({ at, say, vars: { time }, tasks: table(tasks, tone), plan: plan(tasks, begin, time, last) })
        yield draw('begin', n ? `The clock starts at minute 0, and nothing is done yet. ${n === 1 ? 'One task has' : `${n} tasks have`} to be printed.` : 'There is no task, so there is nothing to print.')
        while (order.length < n) {
          const open = all.filter((i) => begin[i] === undefined)
          const there = open.filter((i) => tasks[i][0] <= time)
          if (!there.length) {
            const from = time
            time = Math.min(...open.map((i) => tasks[i][0]))
            yield draw('rest', `At minute ${from} nobody is waiting. Look through all for the next one: it comes at minute ${time}. Set the clock to it.`, { good: order })
            continue
          }
          const best = there.reduce((a, b) => (tasks[b][1] < tasks[a][1] ? b : a)), needs = tasks[best][1]
          const equal = there.filter((i) => i !== best && tasks[i][1] === needs)
          yield draw('look', `The printer is free at minute ${time}. Look at all ${n}: ${there.length === 1 ? `only ${best} is there` : `${words(there)} are there`} and not done. ${there.length === 1 ? 'So it is next.' : `The shortest is ${best} with ${minutesOf(needs)}${equal.length ? ', the smaller number of equal ones' : ''}.`}`, { good: order, pair: there.filter((i) => i !== best), now: [best] })
          begin[best] = time
          order.push(best)
          time += needs
          yield draw('print', `Print task ${best} from minute ${time - needs} to ${time}. Then look at all again.`, { good: order.slice(0, -1), pair: there.filter((i) => i !== best), now: [best] }, best)
        }
        yield draw('end', n ? `All are done. The order is ${order.join(', ')}.` : 'The answer is the empty list.', { good: all })
        return order
      },
      code: {
        python: `
def print_order(tasks):
    n, time, order = len(tasks), 0, []                    #@ begin
    done = [False] * n
    while len(order) < n:
        best = -1
        for i, (comes, needs) in enumerate(tasks):        #@ look
            if not done[i] and comes <= time:             #@ look
                if best < 0 or needs < tasks[best][1]:    #@ look
                    best = i
        if best < 0:
            time = min(tasks[i][0] for i in range(n) if not done[i])   #@ rest
            continue
        done[best] = True                                 #@ print
        order.append(best)                                #@ print
        time += tasks[best][1]                            #@ print
    return order                                          #@ end
`,
        js: `
function printOrder(tasks) {
  const n = tasks.length, order = [];                     //@ begin
  const done = new Array(n).fill(false);
  let time = 0;                                           //@ begin
  while (order.length < n) {
    let best = -1, next = Infinity;
    for (let i = 0; i < n; i++) {                         //@ look
      if (done[i]) continue;                              //@ look
      if (tasks[i][0] > time) next = Math.min(next, tasks[i][0]);
      else if (best < 0 || tasks[i][1] < tasks[best][1]) best = i;     //@ look
    }
    if (best < 0) {
      time = next;                                        //@ rest
      continue;
    }
    done[best] = true;                                    //@ print
    order.push(best);                                     //@ print
    time += tasks[best][1];                               //@ print
  }
  return order;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] printOrder(int[][] tasks) {
    int n = tasks.length, time = 0, count = 0;            //@ begin
    int[] order = new int[n];
    boolean[] done = new boolean[n];
    while (count < n) {
      int best = -1, next = Integer.MAX_VALUE;
      for (int i = 0; i < n; i++) {                       //@ look
        if (done[i]) continue;                            //@ look
        if (tasks[i][0] > time) next = Math.min(next, tasks[i][0]);
        else if (best < 0 || tasks[i][1] < tasks[best][1]) best = i;   //@ look
      }
      if (best < 0) {
        time = next;                                      //@ rest
        continue;
      }
      done[best] = true;                                  //@ print
      order[count++] = best;                              //@ print
      time += tasks[best][1];                             //@ print
    }
    return order;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> printOrder(const vector<vector<int>>& tasks) {
  int n = tasks.size(), time = 0;                         //@ begin
  vector<int> order;                                      //@ begin
  vector<bool> done(n, false);
  while ((int)order.size() < n) {
    int best = -1, next = INT_MAX;
    for (int i = 0; i < n; i++) {                         //@ look
      if (done[i]) continue;                              //@ look
      if (tasks[i][0] > time) next = min(next, tasks[i][0]);
      else if (best < 0 || tasks[i][1] < tasks[best][1]) best = i;     //@ look
    }
    if (best < 0) {
      time = next;                                        //@ rest
      continue;
    }
    done[best] = true;                                    //@ print
    order.push_back(best);                                //@ print
    time += tasks[best][1];                               //@ print
  }
  return order;                                           //@ end
}
`,
      },
    },
    {
      id: 'heap-of-waiting-tasks',
      name: 'Sort by arrival, heap of those that wait',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n. Then every task goes into the heap once and comes out once, each time for about log n steps.',
      idea: [
        'Two questions come up again and again: who has arrived in the meantime, and who of those waiting is the shortest? Give each question its own store.',
        'For the first one, sort the numbers of the tasks by **arrival** and keep a pointer on the next one to come. For the second one, use a **heap** with the pair (minutes, number), the smallest on top. When the printer is free, let in everybody who has come by now, then take the top. If the heap is empty, set the clock to the arrival of the next one.',
      ],
      right: [
        'Before each choice the pointer has passed all tasks with an arrival up to now, and no others. So the heap holds just those that are there and not done.',
        'Pairs are compared by minutes first and by number only if the minutes are equal. So the top is the task that the rule asks for, ties included. Nobody has to know the order of the others, and that is why a heap is enough.',
      ],
      use: 'In every plan where things come in over time and the best one goes next: print queues, build servers, kitchens.',
      views: { tasks: { type: 'grid', label: 'tasks, sorted by arrival' }, plan: PLAN, heap: { type: 'heap', label: 'waiting: minutes, number' } },
      *steps({ tasks }) {
        const n = tasks.length, begin = {}, order = [], heap = [], line = range(0, n).sort((a, b) => tasks[a][0] - tasks[b][0])
        let time = 0, next = 0
        const draw = (at, say, tone = {}, last, mark = {}) => ({ at, say, vars: { time }, tasks: table(tasks, tone, line), plan: plan(tasks, begin, time, last), heap: { cells: heap.map((pair) => pair.join(',')), tone: mark } })
        const waiting = () => heap.map((pair) => pair[1])
        yield draw('sort', n ? `Sort the numbers by arrival: ${line.join(', ')}. The heap is empty, the clock shows minute 0.` : 'There is no task, so there is nothing to print.')
        while (order.length < n) {
          if (!heap.length && tasks[line[next]][0] > time) {
            const from = time
            time = tasks[line[next]][0]
            yield draw('rest', `At minute ${from} the heap is empty, so nobody waits. The next in the sorted row is ${line[next]}, it comes at minute ${time}. Set the clock to it.`, { good: order })
          }
          const fresh = []
          while (next < n && tasks[line[next]][0] <= time) { const i = line[next++]; fresh.push(i); put(heap, [tasks[i][1], i]) }
          yield draw('open', fresh.length ? `${fresh.length === 1 ? 'Task' : 'Tasks'} ${words(fresh)} ${fresh.length === 1 ? 'has' : 'have'} come by minute ${time}. Put ${fresh.length === 1 ? 'it' : 'them'} into the heap with ${fresh.length === 1 ? 'its minutes' : 'their minutes'}.` : `Nobody new has come by minute ${time}. The heap still knows who waits.`, { good: order, pair: waiting().filter((i) => !fresh.includes(i)), now: fresh }, undefined, { now: heap.flatMap((pair, k) => (fresh.includes(pair[1]) ? [k] : [])) })
          const [needs, i] = takeTop(heap)
          begin[i] = time
          order.push(i)
          time += needs
          yield draw('print', `The top is task ${i} with ${minutesOf(needs)}. Print it from ${time - needs} to ${time}.${heap.length ? ` ${words(waiting().sort((a, b) => a - b))} stay${heap.length === 1 ? 's' : ''} in the heap.` : ''}`, { good: order.slice(0, -1), pair: waiting(), now: [i] }, i)
        }
        yield draw('end', n ? `All are done. The order is ${order.join(', ')}.` : 'The answer is the empty list.', { good: range(0, n) })
        return order
      },
      code: {
        python: `
import heapq

def print_order(tasks):
    line = sorted(range(len(tasks)), key=lambda i: tasks[i][0])        #@ sort
    waiting, order, time, k = [], [], 0, 0                #@ sort
    while len(order) < len(tasks):
        if not waiting:
            time = max(time, tasks[line[k]][0])           #@ rest
        while k < len(line) and tasks[line[k]][0] <= time:             #@ open
            heapq.heappush(waiting, (tasks[line[k]][1], line[k]))      #@ open
            k += 1                                        #@ open
        needs, i = heapq.heappop(waiting)                 #@ print
        order.append(i)                                   #@ print
        time += needs                                     #@ print
    return order                                          #@ end
`,
        js: `
function printOrder(tasks) {
  const line = tasks.map((_, i) => i).sort((a, b) => tasks[a][0] - tasks[b][0]);   //@ sort
  const waiting = [], order = [];                         //@ sort
  let time = 0, k = 0;
  while (order.length < tasks.length) {
    if (waiting.length === 0) time = Math.max(time, tasks[line[k]][0]);            //@ rest
    while (k < line.length && tasks[line[k]][0] <= time) {             //@ open
      add(waiting, [tasks[line[k]][1], line[k]]);         //@ open
      k++;                                                //@ open
    }
    const [needs, i] = takeTop(waiting);                  //@ print
    order.push(i);                                        //@ print
    time += needs;                                        //@ print
  }
  return order;                                           //@ end
}

// fewer minutes first, then the smaller number
const before = (a, b) => (a[0] === b[0] ? a[1] < b[1] : a[0] < b[0]);

function add(heap, pair) {
  let i = heap.push(pair) - 1;
  while (i > 0 && before(heap[i], heap[(i - 1) >> 1])) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeTop(heap) {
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
  static int[] printOrder(int[][] tasks) {
    int n = tasks.length, time = 0, k = 0;
    Integer[] line = new Integer[n];
    for (int i = 0; i < n; i++) line[i] = i;
    Arrays.sort(line, (a, b) -> Integer.compare(tasks[a][0], tasks[b][0]));        //@ sort
    // fewer minutes first, then the smaller number
    PriorityQueue<Integer> waiting = new PriorityQueue<>((a, b) ->
        tasks[a][1] == tasks[b][1] ? a - b : tasks[a][1] - tasks[b][1]);
    int[] order = new int[n];                             //@ sort
    for (int count = 0; count < n; count++) {
      if (waiting.isEmpty()) time = Math.max(time, tasks[line[k]][0]);             //@ rest
      while (k < n && tasks[line[k]][0] <= time) {        //@ open
        waiting.add(line[k++]);                           //@ open
      }
      int i = waiting.poll();                             //@ print
      order[count] = i;                                   //@ print
      time += tasks[i][1];                                //@ print
    }
    return order;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

vector<int> printOrder(const vector<vector<int>>& tasks) {
  int n = tasks.size(), time = 0, k = 0;
  vector<int> line(n), order;
  iota(line.begin(), line.end(), 0);
  sort(line.begin(), line.end(),                          //@ sort
       [&](int a, int b) { return tasks[a][0] < tasks[b][0]; });       //@ sort
  using Pair = pair<int, int>;    // minutes, number
  priority_queue<Pair, vector<Pair>, greater<Pair>> waiting;
  while ((int)order.size() < n) {
    if (waiting.empty()) time = max(time, tasks[line[k]][0]);          //@ rest
    while (k < n && tasks[line[k]][0] <= time) {          //@ open
      waiting.push({tasks[line[k]][1], line[k]});         //@ open
      k++;                                                //@ open
    }
    auto [needs, i] = waiting.top();                      //@ print
    waiting.pop();
    order.push_back(i);                                   //@ print
    time += needs;                                        //@ print
  }
  return order;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts all tasks by their minutes',
      js: `
function printOrder(tasks) {
  return tasks.map((_, i) => i).sort((a, b) => tasks[a][1] - tasks[b][1] || a - b);
}
`,
    },
    {
      name: 'Takes them in the order of arrival',
      js: `
function printOrder(tasks) {
  return tasks.map((_, i) => i).sort((a, b) => tasks[a][0] - tasks[b][0] || tasks[a][1] - tasks[b][1] || a - b);
}
`,
    },
    {
      name: 'Gives equal ones to the task that came first',
      js: `
function printOrder(tasks) {
  const left = tasks.map((_, i) => i), order = [];
  let time = 0;
  while (left.length) {
    time = Math.max(time, Math.min(...left.map((i) => tasks[i][0])));
    const there = left.filter((i) => tasks[i][0] <= time);
    const best = there.sort((a, b) => tasks[a][1] - tasks[b][1] || tasks[a][0] - tasks[b][0] || a - b)[0];
    left.splice(left.indexOf(best), 1);
    order.push(best);
    time += tasks[best][1];
  }
  return order;
}
`,
    },
    {
      name: 'Does not see a task that comes in this very minute',
      js: `
function printOrder(tasks) {
  const left = tasks.map((_, i) => i), order = [];
  let time = 0;
  while (left.length) {
    let there = left.filter((i) => tasks[i][0] < time);
    if (!there.length) { time = Math.max(time, Math.min(...left.map((i) => tasks[i][0]))); there = left.filter((i) => tasks[i][0] <= time); }
    const best = there.sort((a, b) => tasks[a][1] - tasks[b][1] || a - b)[0];
    left.splice(left.indexOf(best), 1);
    order.push(best);
    time += tasks[best][1];
  }
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting everything by length', text: 'That is right only if all tasks are there from the start. Here a short one may come when a long one has already begun, and the printer does not wait for it.', wrong: 'Sorts all tasks by their minutes', shows: { tasks: [[0, 5], [1, 2]] } },
    { title: 'Letting in too few', text: 'All tasks that have come while the printer was busy have to go into the heap before the next choice, those of this very minute too. So compare with `<=`, and in a loop, not with a single `if`.', wrong: 'Does not see a task that comes in this very minute', shows: { tasks: [[0, 3], [1, 5], [3, 2]] } },
    { title: 'A wrong winner among equal ones', text: 'If only the minutes are compared, the heap returns any of the equal ones. Take the number into the comparison as well. The time of arrival has no say here.', wrong: 'Gives equal ones to the task that came first', shows: { tasks: [[2, 5], [1, 5], [0, 4]] } },
    { title: 'Counting the clock up minute by minute', text: 'With gaps of a million minutes that takes far longer than the work itself. Between two decisions nothing happens, so the clock may jump to the end of the task or to the next arrival.' },
    { title: 'Taking from an empty heap', text: 'An empty heap does not mean that all is done. Perhaps the next task just has not come yet. Then set the clock to its arrival first, and let it in.' },
  ],
  questions: [
    { q: 'Why would a printer take the shortest one first?', a: 'Because then few people wait for long. With a long task first, everybody behind it waits all that time. With a short one first, they wait only a little more.' },
    { q: 'Can a long task wait forever?', a: 'Yes, if short ones keep coming in. That is the weak side of this rule. In practice a task often gains rank the longer it waits, so that its turn comes at some time.' },
    { q: 'Would it sometimes be better not to begin at once?', a: 'Yes. If a very short task comes in a minute, waiting for it may save time for all. But for that you have to know what will come, and a machine rarely does.' },
    { q: 'What if a running task may be interrupted?', a: 'Then something is decided at each arrival as well: if the new one needs less than what is left of the running one, they swap. The running one goes back into the heap with its remaining minutes.' },
    { q: 'What changes with several printers?', a: 'You need a second heap for the printers, with the minute in which each is free again. The one that is free first takes the next task. If its minute lies before the clock, the clock stays: it never goes back. The heap of waiting tasks stays as it is.' },
  ],
  related: ['shortest-total-waiting-time', 'tasks-with-a-pause-between-equal-ones', 'how-many-rooms-are-needed'],
}
