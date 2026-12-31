const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const dayText = (k) => (k === 1 ? '1 day' : `${k} days`)
// The tasks of the first sample, from the left to the right
const SPOTS = { '[[0,2],[1,2],[1,3],[2,4],[4,5],[3,5]]': [[0, 0], [0, 1.6], [1, 0], [1.5, 1.6], [2, 0], [3, 0.8]] }
const spotsOf = (rules) => SPOTS[JSON.stringify(rules)]
const lists = (n, pairs) => { const out = Array.from({ length: n }, () => []); for (const [a, b] of pairs) out[a].push(b); return out }
// The tasks in an order in which every rule holds, or fewer than n when there is a circle
function inOrder(n, rules) {
  const next = lists(n, rules), waits = Array(n).fill(0)
  for (const [, b] of rules) waits[b]++
  const line = waits.flatMap((w, i) => (w ? [] : [i]))
  for (const x of line) for (const y of next[x]) if (--waits[y] === 0) line.push(y)
  return line
}
// First day and last day of every task
function planOf(days, rules) {
  const begins = days.map(() => 0), next = lists(days.length, rules)
  for (const a of inOrder(days.length, rules)) for (const b of next[a]) begins[b] = Math.max(begins[b], begins[a] + days[a])
  return begins.map((x, i) => [x, x + days[i]])
}
// The bars of some tasks, each task in its own line
const barsOf = (plan, tasks, tone = {}, clock) => ({
  bars: tasks.map((t) => [...plan[t], String(t)]), row: [...tasks],
  tone: Object.fromEntries(Object.entries(tone).map(([k, ts]) => [k, ts.map((t) => tasks.indexOf(t)).filter((i) => i >= 0)])),
  ...(clock === undefined ? {} : { at: { now: clock } }),
})

export default {
  rank: 305,
  title: 'The day on which the project is done',
  known: ['critical path method'],
  also: ['longest path in a DAG with weights on the nodes', 'parallel tasks with dependencies and durations'],
  level: 'medium',
  tags: ['topological order', 'dynamic programming', 'graph', 'heap', 'simulation'],
  topics: ['topological-sort', 'heaps'],
  about: 'Every task takes some days, and some have to wait for others. With enough helpers, on which day is all the work finished?',

  task: [
    'A village builds a stage for its summer party. There are several tasks, numbered from 0, and task `i` takes `days[i]` days. Enough people help, so any number of tasks can be worked on at the same time.',
    'But some tasks need others. A rule `[a, b]` says: task `b` can only begin when task `a` is finished. If a task needs several others, all of them have to be finished.',
    'Work begins at once, and nobody waits longer than necessary. After how many days is the last task finished? The rules never go round in a circle.',
  ],
  call: {
    name: 'projectDays',
    takes: {
      days: { type: 'int[]', label: 'Days for each task', min: 1, max: 1000, least: 1, upTo: 50000, most: 7 },
      rules: { type: 'int[][]', label: 'Rules (first, then)', min: 0, max: 49999, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'int',
    valid({ days, rules }) {
      if (rules.some((r) => r.length !== 2)) return 'Each rule needs two tasks, such as [0, 3].'
      const far = rules.flat().find((x) => x >= days.length)
      if (far !== undefined) return `There is no task ${far}. With ${days.length} ${days.length === 1 ? 'task' : 'tasks'} the last one is ${days.length - 1}.`
      if (inOrder(days.length, rules).length < days.length) return 'The rules go round in a circle, so some tasks could never begin.'
    },
  },
  examples: [
    { in: { days: [3, 2, 4, 7, 1, 2], rules: [[0, 2], [1, 2], [1, 3], [2, 4], [4, 5], [3, 5]] }, out: 11, why: 'Task 1 takes 2 days, then task 3 takes 7, then task 5 takes 2. These three cannot overlap, and everything else fits in beside them.' },
    { in: { days: [4, 9, 2], rules: [[0, 2]] }, out: 9, why: 'Task 1 needs nobody and alone takes 9 days. Tasks 0 and 2 are finished after 6.' },
    { in: { days: [1, 1, 5, 1], rules: [[3, 1], [1, 0], [2, 0]] }, out: 6, why: 'Task 0 has to wait for task 2, until day 5. That tasks 3 and 1 are ready after 2 days does not help.' },
  ],
  limits: [
    { is: '1 to 50,000 tasks of 1 to 1,000 days', so: 'The answer can reach 50 million days. Do not count the days one by one.' },
    { is: '0 to 100,000 rules', so: 'The number of chains can be astronomical, the number of rules is not. Look at each rule once.' },
  ],
  hints: [
    'On which day can a task begin that needs three others? Which of the three matters?',
    'If you know for each task on which day it ends, where do you find the answer?',
    'You can only say when a task begins if the days of all tasks it needs are known. In which order do you have to go through the tasks?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'an arrow: finish this one first (days below)', directed: true }, plan: { type: 'intervals', label: 'one bar for each task, from first to last day' } },
    *steps({ days, rules }) {
      const nodes = days.map((_, i) => i), pos = spotsOf(rules), plan = planOf(days, rules)
      const draw = (say, tasks, tone = {}, paths = {}) => ({ say, net: { nodes, edges: rules, pos, notes: days, tone, paths }, plan: barsOf(plan, tasks, tone) })
      yield draw('Six tasks. The number below each says how many days it takes. An arrow means: the second one cannot begin before the first is finished.', [])
      yield draw('Wanted is the day on which the last task is finished.', [], { kept: [5] })
      yield draw('Tasks 0 and 1 need nobody. Both begin at once, side by side.', [0, 1], { now: [0, 1] })
      yield draw('Task 2 needs both. Task 1 is ready after 2 days, task 0 only after 3. So task 2 begins after 3 days.', [0, 1, 2], { now: [2], pair: [0, 1] }, { now: [[0, 2], [1, 2]] })
      yield draw('Task 3 needs only task 1. It begins after 2 days and works until day 9.', [0, 1, 2, 3], { now: [3], pair: [1] }, { now: [[1, 3]] })
      yield draw('Task 5 needs 4 and 3. Task 4 is ready after 8 days, but task 3 only after 9.', [0, 1, 2, 3, 4, 5], { now: [5], pair: [3, 4] }, { now: [[3, 5], [4, 5]] })
      yield draw('So the end comes after 11 days: 2 + 7 + 2 along 1, 3, 5. A quicker task 0 would not help, a quicker task 3 would.', [0, 1, 2, 3, 4, 5], { good: [1, 3, 5] }, { good: [[1, 3], [3, 5]] })
    },
  },
  cases: [
    { name: 'One task', in: { days: [6], rules: [] } },
    { name: 'No rules at all', in: { days: [3, 8, 5, 8], rules: [] } },
    { name: 'One long chain', in: { days: [2, 3, 1, 4], rules: [[3, 0], [0, 2], [2, 1]] } },
    { name: 'Many short ones against one long one', in: { days: [1, 1, 1, 1, 10, 1], rules: [[0, 1], [1, 2], [2, 3], [3, 5], [4, 5]] } },
    { name: 'The same rule twice', in: { days: [2, 5, 3], rules: [[0, 1], [0, 1], [1, 2]] } },
    { name: 'One waits for all', in: { days: [4, 1, 6, 2, 3], rules: [[1, 0], [2, 0], [3, 0], [4, 0]] } },
    { name: 'A rule that changes nothing', in: { days: [3, 3, 3], rules: [[0, 1], [1, 2], [0, 2]] } },
    { name: 'Two separate halves', in: { days: [5, 5, 7, 4, 1], rules: [[0, 1], [2, 3], [3, 4]] } },
  ],
  large: [500, 50000],
  random(r, n) {
    const size = n || r.int(1, 7), mix = r.shuffle(r.list(size, (i) => i)), days = r.list(size, () => r.int(1, n ? 1000 : 9)), rules = []
    if (n) {
      const reach = Math.ceil(n / 10)
      return { days, rules: r.list(2 * n, () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + reach))]] }) }
    }
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) if (rules.length < 10 && r.chance(0.35)) rules.push([mix[a], mix[b]])
    return { days, rules: r.shuffle(rules) }
  },
  // Layers of tasks, each needs two of the layer before
  worst(n) {
    const wide = Math.max(2, Math.floor(Math.sqrt(n))), rules = []
    for (let i = 0; i < n; i++) for (const step of [0, 1]) {
      const next = (Math.floor(i / wide) + 1) * wide + ((i + step) % wide)
      if (next < n) rules.push([n - 1 - i, n - 1 - next])
    }
    return { days: Array.from({ length: n }, (_, i) => 1 + ((i * 37) % 1000)), rules }
  },

  approaches: [
    {
      id: 'ask-back-along-every-chain',
      name: 'Ask back along every chain',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'A task that others need is asked again by each of them, and it asks all its own needs again. With two needs each, the questions can double at every level.',
      idea: [
        'Begin with the end. A task that nobody waits for could be the last one of the project. When is it finished? Its own days, plus the day on which the latest of its needs is finished.',
        'So ask each need the same question, and they ask theirs in turn. A task without needs answers at once: it is finished after its own days.',
        'The project is done when the latest of these last tasks is done.',
      ],
      right: 'A task begins on the day its latest need ends, not earlier because of the rule, and not later because nobody waits longer than necessary. As the rules have no circle, the questions always arrive at tasks that need nobody.',
      use: 'For a handful of tasks, and as the plain wording of the rule. The two other ways work with the same rule, but ask only once.',
      views: { net: { type: 'graph', label: 'the number: finished after so many days', directed: true }, path: { type: 'stack', label: 'tasks that wait for an answer' } },
      *steps({ days, rules }) {
        const n = days.length, nodes = days.map((_, i) => i), pos = spotsOf(rules), needs = lists(n, rules.map(([a, b]) => [b, a])), ends = Array(n).fill(''), path = [], asked = Array(n).fill(0)
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, net: { nodes, edges: rules, pos, notes: ends, tone: { pair: path, ...tone }, paths: { pair: path.slice(1).map((a, i) => [a, path[i]]), ...paths } }, path: { cells: path } })
        const last = nodes.filter((t) => !rules.some(([a]) => a === t))
        yield draw('begin', `Wanted is the day on which the last task is finished. Nobody waits for ${list(last)}, so ${last.length === 1 ? 'this task comes' : 'one of these comes'} last. Ask back from there.`, { now: last })
        const ask = function* (task) {
          path.push(task)
          asked[task]++
          const own = [...new Set(needs[task])], many = asked[task] > 1
          if (own.length) yield draw('ask', `When is task ${task} finished?${many ? ' It was asked before, but nobody wrote it down.' : ''} That depends on ${own.length === 1 ? 'what it needs' : 'the latest of its needs'}: ask ${list(own)}.`, { now: [task] })
          let ready = 0
          const parts = []
          for (const need of needs[task]) { const end = yield* ask(need); parts.push(end); ready = Math.max(ready, end) }
          path.pop()
          ends[task] = ready + days[task]
          const others = parts.filter((x) => x < ready).length
          yield draw('add', own.length ? `Task ${task}: its needs are finished after ${list([...new Set(parts)])}${others ? `, and only the latest counts: ${ready}` : ''}. Then ${dayText(days[task])} of its own: ${ready} + ${days[task]} = ${ends[task]}.` : `Task ${task} needs nobody. It begins at once and is finished after ${dayText(days[task])}.${many ? ' The same answer as before.' : ''}`, { now: [task] }, own.length ? { now: rules.filter(([, b]) => b === task) } : {})
          return ends[task]
        }
        let answer = 0
        for (const task of last) answer = Math.max(answer, yield* ask(task))
        yield draw('begin', last.length === 1 ? `Task ${last[0]} is the last one, so the project is done after ${dayText(answer)}.` : `The last tasks are finished after ${list(last.map((t) => ends[t]))}. The latest one counts: ${dayText(answer)}.`, { good: last.filter((t) => ends[t] === answer) })
        return answer
      },
      code: {
        python: `
def project_days(days, rules):
    n = len(days)
    needs = [[] for _ in range(n)]
    is_last = [True] * n
    for a, b in rules:
        needs[b].append(a)
        is_last[a] = False

    def done_after(task):
        ready = 0
        for need in needs[task]:               #@ ask
            ready = max(ready, done_after(need))   #@ ask
        return ready + days[task]              #@ add

    return max(done_after(task) for task in range(n) if is_last[task])   #@ begin
`,
        js: `
function projectDays(days, rules) {
  const n = days.length;
  const needs = Array.from({ length: n }, () => []);
  const isLast = Array(n).fill(true);
  for (const [a, b] of rules) {
    needs[b].push(a);
    isLast[a] = false;
  }

  function doneAfter(task) {
    let ready = 0;
    for (const need of needs[task]) {          //@ ask
      ready = Math.max(ready, doneAfter(need));   //@ ask
    }
    return ready + days[task];                 //@ add
  }

  let answer = 0;
  for (let task = 0; task < n; task++) {
    if (isLast[task]) answer = Math.max(answer, doneAfter(task));   //@ begin
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> needs;

  static int doneAfter(int task, int[] days) {
    int ready = 0;
    for (int need : needs.get(task)) {         //@ ask
      ready = Math.max(ready, doneAfter(need, days));   //@ ask
    }
    return ready + days[task];                 //@ add
  }

  static int projectDays(int[] days, int[][] rules) {
    int n = days.length;
    needs = new ArrayList<>();
    for (int i = 0; i < n; i++) needs.add(new ArrayList<>());
    boolean[] hasNext = new boolean[n];
    for (int[] rule : rules) {
      needs.get(rule[1]).add(rule[0]);
      hasNext[rule[0]] = true;
    }

    int answer = 0;
    for (int task = 0; task < n; task++) {
      if (!hasNext[task]) answer = Math.max(answer, doneAfter(task, days));   //@ begin
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int doneAfter(const vector<vector<int>>& needs, const vector<int>& days, int task) {
  int ready = 0;
  for (int need : needs[task]) {               //@ ask
    ready = max(ready, doneAfter(needs, days, need));   //@ ask
  }
  return ready + days[task];                   //@ add
}

int projectDays(const vector<int>& days, const vector<vector<int>>& rules) {
  int n = days.size();
  vector<vector<int>> needs(n);
  vector<bool> isLast(n, true);
  for (const auto& rule : rules) {
    needs[rule[1]].push_back(rule[0]);
    isLast[rule[0]] = false;
  }

  int answer = 0;
  for (int task = 0; task < n; task++) {
    if (isLast[task]) answer = max(answer, doneAfter(needs, days, task));   //@ begin
  }
  return answer;
}
`,
      },
    },
    {
      id: 'let-the-clock-run',
      name: 'Let the clock run from end to end',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Each of the n tasks goes into the heap once and comes out once, for log n each. Each of the m rules is ticked off once.',
      idea: [
        'Play the project through. On the first day all tasks begin that need nobody. Then nothing changes until the next task is finished, so the clock can jump right to that day.',
        'The running tasks lie in a heap, sorted by the day they end. That is a store which always hands out the smallest entry quickly. Take out the task that ends first and set the clock to its day.',
        '`waits` counts for each task how many needs are still unfinished. The finished task takes one off for everybody who waited for it. Who comes to 0 begins on this very day.',
      ],
      right: 'The clock only moves forward, because the task that ends first is always next and every new one ends later. When `waits` of a task comes to 0, its last need ends on just this day, so it begins neither too early nor too late. The task taken out last ends last.',
      use: 'When you want to see what happens on each day, and above all when helpers are few: then only as many tasks go into the heap as there are people.',
      views: { plan: { type: 'intervals', label: 'one bar for each task, the line is the clock' }, waits: { type: 'row', label: 'waits: needs of each task still unfinished' } },
      *steps({ days, rules }) {
        const n = days.length, nodes = days.map((_, i) => i), next = lists(n, rules), waits = Array(n).fill(0), plan = [], begun = [], done = [], running = []
        for (const [, b] of rules) waits[b]++
        let clock = 0
        const start = (t) => { plan[t] = [clock, clock + days[t]]; begun.push(t); running.push(t) }
        const draw = (at, say, tone = {}) => ({ at, say, vars: { clock }, plan: barsOf(plan, begun, { good: done, pair: running, ...tone }, clock), waits: { cells: waits, tone: { good: done, pair: running, ...tone } } })
        yield draw('begin', `Wanted is the day on which the last task is finished. \`waits\` says how many other tasks each one still has to wait for.`)
        const free = nodes.filter((t) => !waits[t])
        free.forEach(start)
        yield draw('free', `${list(free.map((t) => `Task ${t}`)).replace(/ Task/g, ' task')} ${free.length === 1 ? 'waits' : 'wait'} for nobody and ${free.length === 1 ? 'begins' : 'begin'} at once. Until one is finished nothing can change, so let the clock jump.`, { now: free })
        while (running.length) {
          running.sort((a, b) => plan[a][1] - plan[b][1] || a - b)
          const task = running.shift(), fresh = [], less = []
          clock = plan[task][1]
          for (const other of next[task]) if (--waits[other] === 0) fresh.push(other); else less.push(other)
          fresh.forEach(start)
          done.push(task)
          const told = [...new Set(less)].filter((t) => !fresh.includes(t))
          yield draw(['jump', ...(next[task].length ? ['less'] : []), ...(fresh.length ? ['next'] : [])], `${done.length === 1 && running.length > fresh.length ? `Task ${task} ends first of all at work, so jump to day ${clock}.` : `Day ${clock}: task ${task} is finished.`} ${fresh.length ? `${list(fresh.map((t) => `Task ${t}`)).replace(/ Task/g, ' task')} waited only for this and ${fresh.length === 1 ? 'begins' : 'begin'} now.` : told.length ? `${list(told.map((t) => `Task ${t}`)).replace(/ Task/g, ' task')} still ${told.length === 1 ? 'has' : 'have'} to wait for others.` : 'Nobody waited for it.'}`, { now: [task] })
        }
        yield draw('end', `Nobody is at work any more, and every task had its turn. The clock shows the answer: ${dayText(clock)}.`)
        return clock
      },
      code: {
        python: `
import heapq

def project_days(days, rules):
    n = len(days)
    later = [[] for _ in range(n)]
    waits = [0] * n                            #@ begin
    for a, b in rules:
        later[a].append(b)
        waits[b] += 1                          #@ begin

    running = [(days[task], task) for task in range(n) if waits[task] == 0]   #@ free
    heapq.heapify(running)                     #@ free
    clock = 0
    while running:
        clock, task = heapq.heappop(running)   #@ jump
        for other in later[task]:
            waits[other] -= 1                  #@ less
            if waits[other] == 0:              #@ next
                heapq.heappush(running, (clock + days[other], other))   #@ next
    return clock                               #@ end
`,
        js: `
function projectDays(days, rules) {
  const n = days.length;
  const later = Array.from({ length: n }, () => []);
  const waits = Array(n).fill(0);              //@ begin
  for (const [a, b] of rules) {
    later[a].push(b);
    waits[b]++;                                //@ begin
  }

  const running = [];
  for (let task = 0; task < n; task++) {
    if (waits[task] === 0) add(running, [days[task], task]);   //@ free
  }
  let clock = 0;
  while (running.length > 0) {
    const [end, task] = takeSmallest(running); //@ jump
    clock = end;                               //@ jump
    for (const other of later[task]) {
      waits[other]--;                          //@ less
      if (waits[other] === 0) add(running, [clock + days[other], other]);   //@ next
    }
  }
  return clock;                                //@ end
}

// JavaScript has no heap of its own, so here is a small one.
function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int projectDays(int[] days, int[][] rules) {
    int n = days.length;
    List<List<Integer>> later = new ArrayList<>();
    for (int i = 0; i < n; i++) later.add(new ArrayList<>());
    int[] waits = new int[n];                  //@ begin
    for (int[] rule : rules) {
      later.get(rule[0]).add(rule[1]);
      waits[rule[1]]++;                        //@ begin
    }

    PriorityQueue<int[]> running = new PriorityQueue<>((a, b) -> a[0] - b[0]);
    for (int task = 0; task < n; task++) {
      if (waits[task] == 0) running.add(new int[] {days[task], task});   //@ free
    }
    int clock = 0;
    while (!running.isEmpty()) {
      int[] first = running.poll();            //@ jump
      clock = first[0];                        //@ jump
      for (int other : later.get(first[1])) {
        waits[other]--;                        //@ less
        if (waits[other] == 0) running.add(new int[] {clock + days[other], other});   //@ next
      }
    }
    return clock;                              //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int projectDays(const vector<int>& days, const vector<vector<int>>& rules) {
  int n = days.size();
  vector<vector<int>> later(n);
  vector<int> waits(n, 0);                     //@ begin
  for (const auto& rule : rules) {
    later[rule[0]].push_back(rule[1]);
    waits[rule[1]]++;                          //@ begin
  }

  using Entry = pair<int, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> running;
  for (int task = 0; task < n; task++) {
    if (waits[task] == 0) running.push({days[task], task});   //@ free
  }
  int clock = 0;
  while (!running.empty()) {
    int task = running.top().second;           //@ jump
    clock = running.top().first;               //@ jump
    running.pop();
    for (int other : later[task]) {
      waits[other]--;                          //@ less
      if (waits[other] == 0) running.push({clock + days[other], other});   //@ next
    }
  }
  return clock;                                //@ end
}
`,
      },
    },
    {
      id: 'tell-the-next-ones',
      name: 'Tell the next ones in the order of the rules',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the n tasks has one turn, and each of the m rules is used once. Nothing has to be sorted.',
      idea: [
        'The clock is not needed. For the first day of a task it only matters when the latest of its needs ends, and not in which order the others finish.',
        '`begins[t]` is the earliest day on which task `t` can begin, as far as we know, and it starts at 0. When a task has its turn, its end is certain: `begins[t] + days[t]`. It tells this day to everybody who waits for it, and each keeps the **largest** number it has heard.',
        'A task may only have its turn when all its needs have told it their day. `waits` counts how many are missing. Tasks with 0 stand in a line, in any order.',
      ],
      right: 'When a task has its turn, it has heard from all its needs, so `begins` holds the latest of their ends and never changes again. No task is forgotten: if some were left over, each of them would wait for another one of them, and that would be a circle.',
      use: 'The usual way to plan work with rules. Go through the tasks a second time from back to front, and you also learn how many days each task may be late.',
      views: { net: { type: 'graph', label: 'the number: begins, as far as known', directed: true }, plan: { type: 'intervals', label: 'one bar for each task whose days are certain' } },
      *steps({ days, rules }) {
        const n = days.length, nodes = days.map((_, i) => i), pos = spotsOf(rules), next = lists(n, rules), waits = Array(n).fill(0), begins = Array(n).fill(0), done = [], from = Array(n).fill(-1)
        for (const [, b] of rules) waits[b]++
        const line = nodes.filter((t) => !waits[t])
        let answer = 0
        const sure = () => nodes.map((t) => [begins[t], begins[t] + days[t]])
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { answer }, net: { nodes, edges: rules, pos, notes: begins, tone: { good: done, pair: line, ...tone }, paths }, plan: barsOf(sure(), done, { good: done, ...tone }) })
        yield draw('begin', `Wanted is the day on which the last task is finished. \`begins\` is the earliest first day of each task, as far as known. All start at 0.`, { pair: [] })
        yield draw('free', `${list(line.map((t) => `Task ${t}`)).replace(/ Task/g, ' task')} ${line.length === 1 ? 'needs' : 'need'} nobody. For ${line.length === 1 ? 'it the 0 is' : 'them the 0 is'} certain, so ${line.length === 1 ? 'it goes' : 'they go'} first. All others have to hear from their needs.`)
        while (line.length) {
          const task = line.shift(), end = begins[task] + days[task], later = [], kept = [], fresh = []
          const later2 = [...new Set(next[task])]
          for (const other of later2) { if (end > begins[other]) { begins[other] = end; from[other] = task; later.push(other) } else kept.push(other) }
          for (const other of next[task]) if (--waits[other] === 0) { fresh.push(other); line.push(other) }
          const longer = end > answer
          answer = Math.max(answer, end)
          done.push(task)
          const sum = begins[task] ? `${begins[task]} + ${days[task]} = ${end}` : `${end}`
          const told = [later.length ? ` Tell ${list(later)}: not before that day.` : '', kept.length ? ` ${kept.length === 1 ? `Task ${kept[0]} has` : `Tasks ${list(kept)} have`} heard a day at least as late, so nothing changes there.` : ''].join('')
          yield draw(['turn', ...(later2.length ? ['tell'] : []), ...(fresh.length ? ['next'] : [])], `Task ${task} ${done.length === 1 || !later2.length ? 'has heard from all its needs, so its end is certain' : 'has heard from all, its end is certain'}: ${sum}.${told || (longer ? ' Nobody waits for it. It is the latest end so far.' : ' Nobody waits for it.')}`, { now: [task] }, { now: later2.map((b) => [task, b]) })
        }
        const chain = []
        for (let t = nodes.find((x) => begins[x] + days[x] === answer); t >= 0; t = from[t]) chain.unshift(t)
        yield draw('end', `The latest end is the answer: ${dayText(answer)}.${chain.length > 1 && chain.length < 5 ? ` It comes from the chain ${list(chain)}: ${chain.map((t) => days[t]).join(' + ')}. If one of these is late, the whole project is late.` : ''}`, { good: chain }, { good: chain.slice(1).map((b, i) => [chain[i], b]) })
        return answer
      },
      code: {
        python: `
def project_days(days, rules):
    n = len(days)
    later = [[] for _ in range(n)]
    waits = [0] * n
    for a, b in rules:
        later[a].append(b)
        waits[b] += 1

    begins = [0] * n                           #@ begin
    answer = 0
    line = [task for task in range(n) if waits[task] == 0]   #@ free
    for task in line:
        end = begins[task] + days[task]        #@ turn
        answer = max(answer, end)              #@ turn
        for other in later[task]:
            begins[other] = max(begins[other], end)   #@ tell
            waits[other] -= 1
            if waits[other] == 0:              #@ next
                line.append(other)             #@ next
    return answer                              #@ end
`,
        js: `
function projectDays(days, rules) {
  const n = days.length;
  const later = Array.from({ length: n }, () => []);
  const waits = Array(n).fill(0);
  for (const [a, b] of rules) {
    later[a].push(b);
    waits[b]++;
  }

  const begins = Array(n).fill(0);             //@ begin
  let answer = 0;
  const line = [];
  for (let task = 0; task < n; task++) if (waits[task] === 0) line.push(task);   //@ free
  for (const task of line) {
    const end = begins[task] + days[task];     //@ turn
    answer = Math.max(answer, end);            //@ turn
    for (const other of later[task]) {
      begins[other] = Math.max(begins[other], end);   //@ tell
      waits[other]--;
      if (waits[other] === 0) line.push(other);   //@ next
    }
  }
  return answer;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int projectDays(int[] days, int[][] rules) {
    int n = days.length;
    List<List<Integer>> later = new ArrayList<>();
    for (int i = 0; i < n; i++) later.add(new ArrayList<>());
    int[] waits = new int[n];
    for (int[] rule : rules) {
      later.get(rule[0]).add(rule[1]);
      waits[rule[1]]++;
    }

    int[] begins = new int[n];                 //@ begin
    int answer = 0;
    Deque<Integer> line = new ArrayDeque<>();
    for (int task = 0; task < n; task++) if (waits[task] == 0) line.add(task);   //@ free
    while (!line.isEmpty()) {
      int task = line.poll();
      int end = begins[task] + days[task];     //@ turn
      answer = Math.max(answer, end);          //@ turn
      for (int other : later.get(task)) {
        begins[other] = Math.max(begins[other], end);   //@ tell
        waits[other]--;
        if (waits[other] == 0) line.add(other);   //@ next
      }
    }
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

int projectDays(const vector<int>& days, const vector<vector<int>>& rules) {
  int n = days.size();
  vector<vector<int>> later(n);
  vector<int> waits(n, 0);
  for (const auto& rule : rules) {
    later[rule[0]].push_back(rule[1]);
    waits[rule[1]]++;
  }

  vector<int> begins(n, 0);                    //@ begin
  int answer = 0;
  queue<int> line;
  for (int task = 0; task < n; task++) if (waits[task] == 0) line.push(task);   //@ free
  while (!line.empty()) {
    int task = line.front();
    line.pop();
    int end = begins[task] + days[task];       //@ turn
    answer = max(answer, end);                 //@ turn
    for (int other : later[task]) {
      begins[other] = max(begins[other], end); //@ tell
      waits[other]--;
      if (waits[other] == 0) line.push(other); //@ next
    }
  }
  return answer;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up all days',
      js: `
function projectDays(days, rules) {
  return days.reduce((sum, d) => sum + d, 0);
}
`,
    },
    {
      name: 'Takes the chain with the most tasks',
      js: `
function projectDays(days, rules) {
  const n = days.length, later = days.map(() => []), waits = Array(n).fill(0), long = Array(n).fill(1), sum = [...days];
  for (const [a, b] of rules) { later[a].push(b); waits[b]++; }
  const line = [...waits.keys()].filter((t) => !waits[t]);
  for (const t of line) for (const o of later[t]) {
    if (long[t] + 1 > long[o]) { long[o] = long[t] + 1; sum[o] = sum[t] + days[o]; }
    if (--waits[o] === 0) line.push(o);
  }
  const most = Math.max(...long);
  return Math.max(...sum.filter((_, t) => long[t] === most));
}
`,
    },
    {
      name: 'Begins as soon as one need is finished',
      js: `
function projectDays(days, rules) {
  const n = days.length, needs = days.map(() => []);
  for (const [a, b] of rules) needs[b].push(a);
  const known = Array(n).fill(-1);
  const end = (t) => known[t] >= 0 ? known[t] : (known[t] = days[t] + (needs[t].length ? Math.min(...needs[t].map(end)) : 0));
  return Math.max(...days.map((_, t) => end(t)));
}
`,
    },
    {
      name: 'Works in rounds and waits for the slowest of each round',
      js: `
function projectDays(days, rules) {
  const later = days.map(() => []), waits = days.map(() => 0);
  for (const [a, b] of rules) { later[a].push(b); waits[b]++; }
  let round = [...waits.keys()].filter((t) => !waits[t]), sum = 0;
  while (round.length) {
    sum += Math.max(...round.map((t) => days[t]));
    const next = [];
    for (const t of round) for (const o of later[t]) if (--waits[o] === 0) next.push(o);
    round = next;
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the first need decide', text: 'A task with several needs waits for the last of them. In the code that is one word, the largest instead of the smallest, or a value that is overwritten instead of compared.', wrong: 'Begins as soon as one need is finished', shows: { days: [1, 5, 1], rules: [[0, 2], [1, 2]] } },
    { title: 'Working in rounds', text: 'Going round by round is right when all tasks take equally long. With different days, a task would wait for others of its round that it does not need at all.', wrong: 'Works in rounds and waits for the slowest of each round', shows: { days: [1, 9, 4], rules: [[0, 2]] } },
    { title: 'Counting tasks instead of days', text: 'The chain that decides is the one with the most days. Three long tasks can take longer than five short ones.', wrong: 'Takes the chain with the most tasks', shows: { days: [1, 1, 8], rules: [[0, 1]] } },
    { title: 'Adding everything up', text: 'That is right for one single person who does all the work alone. Here everybody who need not wait works at the same time.', wrong: 'Adds up all days', shows: { days: [3, 4], rules: [] } },
  ],
  questions: [
    { q: 'What is the critical path?', a: 'The chain of tasks that decides about the end, in the first sample 1, 3, 5. None of its tasks can be late without making the whole project late. The method was worked out in the late 1950s for building and repairing large plants.' },
    { q: 'How many days may a task be late without harm?', a: 'Go through the tasks from back to front and note for each the latest day on which it could end without delaying anybody. The difference to its real end is what it has to spare. On the critical path that is 0.' },
    { q: 'What if there are only three helpers?', a: 'Then it matters whom you send where, and finding the best plan is a hard problem: no fast method is known. In practice a good rule is used, for example to begin with the task that has the longest chain behind it.' },
    { q: 'Finding the longest path is said to be hard. Why is it easy here?', a: 'Because there are no circles. Every task has a fixed place behind its needs, so its number is final when its turn comes. In a network with circles a longest path without repeated points is hard to find.' },
    { q: 'What happens if the rules do go round in a circle?', a: 'Then some tasks never come to `waits` 0. Count the tasks that had their turn: if there are fewer than n, the project cannot be done as planned.' },
  ],
  related: ['fewest-rounds-for-all-tasks', 'order-tasks-by-what-they-need', 'count-the-ways-through-arrows'],
}
