const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[5, 0], [2, 4], [2, 0], [3, 4], [1, 5]]
const spots = (rules) => (String(rules) === String(FIRST) ? { pos: [[2, 0.2], [0, 0], [1, 0.9], [1, 1.8], [2, 1.5], [1, 0]] } : {})
const plan = (n, rules, tone = {}, paths = {}) => ({ nodes: range(0, n), edges: rules, ...spots(rules), tone, paths })
const unlike = (rules) => [...new Map(rules.map((x) => [String(x), x])).values()]

const LISTS = `
function beforeOf(n, rules) {
  const before = Array.from({ length: n }, () => []);
  for (const [a, b] of rules) before[b].push(a);
  return before;
}
`
// From one end to the other, always with the smallest or the largest task that is free, for the wrong answers
const oneByOne = ({ from, to, better, first, step, end }) => `
function giveTurns(n, rules) {
  const next = Array.from({ length: n }, () => []), open = Array(n).fill(0), turns = Array(n).fill(0), heap = [];
  for (const rule of rules) { next[rule[${from}]].push(rule[${to}]); open[rule[${to}]]++; }
  const ahead = (x, y) => x ${better} y;
  const push = (x) => { let i = heap.push(x) - 1; for (; i > 0 && ahead(x, heap[(i - 1) >> 1]); i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1]; heap[i] = x; };
  const pop = () => {
    const top = heap[0], x = heap.pop();
    let i = 0;
    for (let c = 1; c < heap.length; c = 2 * i + 1) { if (c + 1 < heap.length && ahead(heap[c + 1], heap[c])) c++; if (!ahead(heap[c], x)) break; heap[i] = heap[c]; i = c; }
    if (heap.length) heap[i] = x;
    return top;
  };
  for (let x = 0; x < n; x++) if (open[x] === 0) push(x);
  let turn = ${first}, done = 0;
  while (heap.length) {
    const task = pop();
    turns[task] = turn;
    turn += ${step};
    done++;
    for (const other of next[task]) if (--open[other] === 0) push(other);
  }
  ${end}
}
`

export default {
  rank: 15015,
  title: 'Small numbers for the early tasks',
  known: ['topological order from the back', 'greedy'],
  also: ['minimal labels', 'labeling balls', 'lexicographically smallest numbering of a dag'],
  level: 'hard',
  sections: ['heaps', 'greedy'],
  parts: { 'graph-search': 'topological-order' },
  tags: ['topological order', 'heap', 'greedy', 'graph'],
  topics: ['topological-sort', 'heaps', 'graphs'],
  about: 'First come, first served, but some work has to wait for other work. Which turn does every task of a repair shop get?',

  task: [
    'A repair shop has `n` tasks, numbered from 0 to `n - 1` in the order in which they came in. They are done one after the other, so each of them gets a turn from 1 to `n`, and no turn is given twice. A rule `[a, b]` says that task `a` has to be done before task `b`.',
    'The shop is fair to those who came early. Task 0 gets the smallest turn that the rules allow. Among all plans that give task 0 this turn, task 1 gets the smallest one possible, then task 2, and so on.',
    'Return the turns: first the turn of task 0, then that of task 1, up to task `n - 1`. If the rules run in a circle, there is no plan at all, and the answer is an empty list.',
  ],
  call: {
    name: 'giveTurns',
    takes: {
      n: { type: 'int', label: 'Tasks', min: 1, max: 100000, most: 8 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 99999, least: 0, upTo: 100000, most: 9 },
    },
    gives: 'int[]',
    valid({ n, rules }) {
      if (rules.some((x) => x.length !== 2)) return 'Each rule needs two tasks, such as [3, 0].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no task ${far}. With ${n} of them the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, rules: FIRST }, out: [4, 1, 2, 5, 6, 3], why: 'Task 0 waits for 5 and 2, and 5 waits for 1. So three tasks come before it, and turn 4 is the best it can get. Of these three, 1 and 2 go first. Then 3 is done before 4.' },
    { in: { n: 4, rules: [[3, 1]] }, out: [1, 3, 4, 2], why: 'Task 0 waits for nobody. Task 1 needs 3, so 3 has its turn right after 0, although 2 came in earlier than 3.' },
    { in: { n: 4, rules: [[2, 3], [1, 2], [3, 1]] }, out: [], why: '1 waits for 3, 3 for 2, and 2 for 1. None of them can ever begin.' },
  ],
  limits: [
    { is: '1 to 100,000 tasks', so: 'Searching for everything that has to come before a task, for each task anew, can take billions of steps.' },
    { is: '0 to 100,000 rules', so: 'Each rule should be looked at only a few times.' },
    { is: 'The same rule may stand there twice, and a rule may name one task twice', met: ({ rules }) => rules.some(([a, b]) => a === b) || unlike(rules).length < rules.length, so: 'A task that has to be done before itself is a circle too.' },
  ],
  hints: [
    'Take the first example and always do the free task with the smallest number first. Which turn does task 0 get that way, and who stood in its way for no reason?',
    'From the front it is hard to see whom an early task needs, as that can lead over many others. Think about the very last turn instead. Who can have it at all?',
    'Several tasks may have nobody waiting for them. One of them has to take the last turn. Who should it be, and why does no other task lose anything by that?',
  ],
  asks: {
    views: { rules: { type: 'graph', directed: true, label: 'an arrow: this one first' }, one: { type: 'row', label: 'turns in one plan, task 0 on the left' }, other: { type: 'row', label: 'turns in another plan' } },
    *steps({ n, rules }) {
      const draw = (say, one, other, tone = {}, a = {}, b = {}, paths = {}) => ({ say, rules: plan(n, rules, tone, paths), one: { cells: one, tone: a }, other: { cells: other, tone: b } })
      const bad = [6, 1, 2, 3, 4, 5], good = [4, 1, 2, 5, 6, 3]
      yield draw('Six tasks and five rules. The arrow from 5 to 0 says: do 5 before 0. Each task gets a turn from 1 to 6.', [], [], { pair: [5, 0] }, {}, {}, { pair: [[5, 0]] })
      yield draw('A plan: 1, 2, 3, 4, 5, 0. It keeps all rules. Below the picture stands the turn of each task, and task 0 has the last one.', bad, [], { now: [0] }, { now: [0] }, {}, { good: rules })
      yield draw('Another plan: 1, 2, 5, 0, 3, 4. Here task 0 has turn 4. That decides, because task 0 came in first.', bad, good, { now: [0] }, { bad: [0] }, { good: [0] }, { good: rules })
      yield draw('That 3 and 4 get later turns than before does not count. They came in after task 0.', bad, good, { gone: [3, 4] }, { gone: [3, 4] }, { gone: [3, 4] })
      yield draw('Turn 3 is out of reach for task 0: 1, 2 and 5 have to come before it.', bad, good, { now: [0], pair: [1, 2, 5] }, {}, { pair: [1, 2, 5], now: [0] }, { pair: [[1, 5], [5, 0], [2, 0]] })
      yield draw('And 1 and 2 cannot do better than turns 1 and 2. So the answer is [4, 1, 2, 5, 6, 3].', [], good, { good: range(0, n) }, {}, { good: range(0, n) })
    },
  },
  hidden: [
    { name: 'One task', in: { n: 1, rules: [] }, breaks: 'Counting the turns from 0. The only task has turn 1.' },
    { name: 'A free task in between', in: { n: 3, rules: [[2, 0]] }, breaks: 'Doing the smallest free task first. That is 1, and it pushes task 0 back to turn 3, which could have had turn 2.', catches: ['Does the smallest free task first'] },
    { name: 'Turns, not an order', in: { n: 3, rules: [[1, 2], [2, 0]] }, breaks: 'Returning the order 1, 2, 0 in which the tasks are done. Asked for are the turns: 3 for task 0, 1 for task 1, 2 for task 2.', catches: ['Returns the order of the tasks'] },
    { name: 'A need behind a need', in: { n: 4, rules: [[2, 0], [3, 0], [1, 3]] }, breaks: 'Looking only at what task 0 needs directly, 2 and then 3. Task 1 has to come before 3, so it is in the way in any case and may go before 2.', catches: ['Goes through the direct needs only'] },
    { name: 'No rules', in: { n: 4, rules: [] }, breaks: 'Giving the last turn to the smallest task that nobody waits for. Without rules every task just keeps its place.', catches: ['Gives the last turn to the smallest'] },
    { name: 'A circle in front', in: { n: 4, rules: [[1, 2], [2, 3], [3, 2]] }, breaks: 'Returning a list with holes. 2 and 3 wait for each other, so there is no plan, although 0 and 1 could be done.', catches: ['Overlooks a circle'] },
    { name: 'A task before itself', in: { n: 2, rules: [[1, 1]] }, breaks: 'Skipping a rule that names one task twice. Task 1 would have to be done before it is done.', catches: ['Overlooks a circle'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Doing the smallest free task first. With so many rules nearly every early task is pushed back by others that could have waited.', catches: ['Does the smallest free task first', 'Goes through the direct needs only'], near: ['clear-the-way: cpp'] },
    { name: 'Largest size, a chain to task 0', size: 100000, make: (r, n) => ({ n, rules: r.shuffle(range(1, n)).map((x) => [x, x - 1]) }), want: ({ n }) => range(0, n).map((x) => n - x), breaks: 'Searching for all that has to come before, again for every task. Task 0 waits for all others, directly or not. A function that calls itself goes 100,000 deep.', catches: ['clear-the-way'] },
    { name: 'Largest size, task 0 needs all others', size: 100000, make: (r, n) => ({ n, rules: r.shuffle(range(1, n)).map((x) => [x, 0]) }), want: ({ n }) => range(0, n).map((x) => x || n), breaks: 'Looking through all needs of task 0 for each turn: 100,000 times up to 100,000 tasks.', catches: ['clear-the-way'] },
    { name: 'Largest size, pairs the wrong way round', size: 100000, make: (r, n, half = n >> 1) => ({ n, rules: r.shuffle(range(0, half)).map((x) => [n - 1 - x, x]) }), breaks: 'Doing the smallest free task first. In the first half every task needs one from the far end, and the free ones in the middle would all be done before.', catches: ['Does the smallest free task first', 'Gives the last turn to the smallest'] },
    { name: 'Largest size, no rules', size: 100000, make: (r, n) => ({ n, rules: [] }), breaks: 'Searching a plain list for the largest free task. All 100,000 are free at once, so that is billions of looks.', catches: ['Gives the last turn to the smallest'] },
    { name: 'Largest size, one large circle', size: 100000, make: (r, n, at = r.shuffle(range(0, n))) => ({ n, rules: r.shuffle(at.map((x, i) => [x, at[(i + 1) % n]])) }), want: () => [], breaks: 'Waiting for a task that is free. There is none, so nobody gets a turn.', catches: ['Overlooks a circle'] },
  ],
  random(r, n = r.int(1, 7)) {
    const name = r.shuffle(range(0, n)), rings = n < 9 && r.chance(0.2)
    return { n, rules: range(0, n < 2 ? 0 : n > 8 ? n : r.int(0, n + 1)).map(() => { if (rings) return [r.int(0, n - 1), r.int(0, n - 1)]; const i = r.int(0, n - 2); return [name[i], name[r.int(i + 1, n - 1)]] }) }
  },
  worst: (n) => ({ n, rules: range(1, n).map((x) => [x, x - 1]) }),

  approaches: [
    {
      id: 'clear-the-way',
      name: 'Serve task 0 first, with all it needs',
      time: 'O(n² · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'For each of the n turns the search may hop from task to task up to n times, and every hop looks at all tasks and rules in front of it. When the needs form one long chain, 1,000 tasks already take hundreds of millions of steps.',
      idea: [
        'Act as the shop would. Task 0 is to have its turn as soon as possible, so only what **has to** come before it may come before it, directly or over others. Everybody else waits.',
        'Among those, the one with the smallest number is to go first. But it may need something itself. So hop on: to the smallest task that has to come before this one, and so on, until a task needs nothing that is still open. It gets the next turn.',
        'Then begin again at task 0. Once it has its turn, go on with the first task that has none. If a task turns up among its own needs, there is a circle.',
      ],
      right: 'Exactly the open tasks in front of task 0 have to be done before it, so its turn is the smallest possible one. They do not get in the way of each other either: what the smallest of them needs is needed by task 0 as well, so it may be served in the same manner first. The same thought holds for the next task that has no turn yet.',
      use: 'For up to a few hundred tasks. It also shows for one task alone which turn it can get at best: one more than the number of tasks in front of it.',
      views: { rules: { type: 'graph', directed: true, label: 'an arrow: this one first' }, turns: { type: 'row', label: 'turn of each task' } },
      *steps({ n, rules }) {
        const before = range(0, n).map(() => []), turns = Array(n).fill(0)
        for (const [a, b] of rules) before[b].push(a)
        const needs = (task) => { const open = new Set(); const waiting = [task]; while (waiting.length) for (const other of before[waiting.pop()]) if (!turns[other] && !open.has(other)) { open.add(other); waiting.push(other) } return [...open].sort((a, b) => a - b) }
        const draw = (at, say, now, pair, marks = {}) => ({ at, say, vars: {}, rules: plan(n, rules, { now, pair: pair.filter((x) => !now.includes(x)), gone: range(0, n).filter((x) => turns[x] && !now.includes(x)) }), turns: { cells: turns.map((t) => t || ''), tone: marks } })
        let given = 0
        for (let task = 0; task < n; task++) {
          while (!turns[task]) {
            let first = task, open = needs(first)
            const hops = []
            while (open.length && !open.includes(first)) { hops.push(`${first} needs ${list(open)}`); first = open[0]; open = needs(first) }
            if (open.length) { yield draw(['ask', 'circle'], `${first} has to be done before itself${open.length > 1 ? `, over ${list(open.filter((x) => x !== first))}` : ''}. That is a circle, so there is no plan.`, [first], open); return [] }
            const front = needs(task)
            turns[first] = ++given
            const way = hops.length ? `${hops.join('. ')}.` : ''
            yield draw(['ask', ...(hops.length ? ['hop'] : []), 'give'], `${hops.length ? `${way} Nothing open is in front of ${first}: turn ${given}.` : `${task} has nothing open in front of it, so it gets turn ${given}.`}`, [first], [task, ...front], { now: [first] })
          }
        }
        yield draw('end', `All ${n} have a turn. Nobody had to wait for a task that came later, unless a rule asked for it.`, [], [], { good: range(0, n) })
        return turns
      },
      code: {
        python: `
def give_turns(n, rules):
    before = [[] for _ in range(n)]
    for a, b in rules:
        before[b].append(a)
    turns, given = [0] * n, 0

    def needs(task):
        found, waiting = set(), [task]
        while waiting:
            for other in before[waiting.pop()]:
                if turns[other] == 0 and other not in found:
                    found.add(other)
                    waiting.append(other)
        return found

    for task in range(n):
        while turns[task] == 0:
            first = task
            found = needs(first)                       #@ ask
            while found:
                if first in found:
                    return []                          #@ circle
                first = min(found)                     #@ hop
                found = needs(first)                   #@ hop
            given += 1                                 #@ give
            turns[first] = given                       #@ give
    return turns                                       #@ end
`,
        js: `
${LISTS.trim()}

function giveTurns(n, rules) {
  const before = beforeOf(n, rules), turns = Array(n).fill(0);
  const needs = (task) => {
    const found = new Set(), waiting = [task];
    while (waiting.length > 0) {
      for (const other of before[waiting.pop()]) {
        if (turns[other] > 0 || found.has(other)) continue;
        found.add(other);
        waiting.push(other);
      }
    }
    return found;
  };
  let given = 0;
  for (let task = 0; task < n; task++) {
    while (turns[task] === 0) {
      let first = task;
      let found = needs(first);                        //@ ask
      while (found.size > 0) {
        if (found.has(first)) return [];               //@ circle
        first = n;
        for (const other of found) if (other < first) first = other;    //@ hop
        found = needs(first);                          //@ hop
      }
      given++;                                         //@ give
      turns[first] = given;                            //@ give
    }
  }
  return turns;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static Set<Integer> needs(List<List<Integer>> before, int[] turns, int task) {
    Set<Integer> found = new HashSet<>();
    Deque<Integer> waiting = new ArrayDeque<>(List.of(task));
    while (!waiting.isEmpty()) {
      for (int other : before.get(waiting.pop())) {
        if (turns[other] == 0 && found.add(other)) waiting.push(other);
      }
    }
    return found;
  }

  static int[] giveTurns(int n, int[][] rules) {
    List<List<Integer>> before = new ArrayList<>();
    for (int i = 0; i < n; i++) before.add(new ArrayList<>());
    for (int[] rule : rules) before.get(rule[1]).add(rule[0]);
    int[] turns = new int[n];
    int given = 0;
    for (int task = 0; task < n; task++) {
      while (turns[task] == 0) {
        int first = task;
        Set<Integer> found = needs(before, turns, first);    //@ ask
        while (!found.isEmpty()) {
          if (found.contains(first)) return new int[0];      //@ circle
          first = Collections.min(found);              //@ hop
          found = needs(before, turns, first);         //@ hop
        }
        given++;                                       //@ give
        turns[first] = given;                          //@ give
      }
    }
    return turns;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

using Lists = vector<vector<int>>;

unordered_set<int> needs(const Lists& before, const vector<int>& turns, int task) {
  unordered_set<int> found;
  vector<int> waiting = {task};
  while (!waiting.empty()) {
    const int last = waiting.back();
    waiting.pop_back();
    for (int other : before[last]) {
      if (turns[other] == 0 && found.insert(other).second) waiting.push_back(other);
    }
  }
  return found;
}

vector<int> giveTurns(int n, const vector<vector<int>>& rules) {
  Lists before(n);
  for (const auto& rule : rules) before[rule[1]].push_back(rule[0]);
  vector<int> turns(n, 0);
  int given = 0;
  for (int task = 0; task < n; task++) {
    while (turns[task] == 0) {
      int first = task;
      auto found = needs(before, turns, first);        //@ ask
      while (!found.empty()) {
        if (found.count(first)) return {};             //@ circle
        first = *min_element(found.begin(), found.end());    //@ hop
        found = needs(before, turns, first);           //@ hop
      }
      given++;                                         //@ give
      turns[first] = given;                            //@ give
    }
  }
  return turns;                                        //@ end
}
`,
      },
    },
    {
      id: 'from-the-last-turn',
      name: 'Give away the last turn first',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      growth: false,
      cost: 'Each task goes into the heap once and comes out once, which takes about 17 steps for 100,000 of them. Each rule is looked at twice.',
      idea: [
        'From the front nobody can see which small task is waiting far behind. So begin at the other end, with turn `n`. Only a task that **nobody waits for** can have it.',
        'If there are several, give it to the one that came in last. One of them has to take it, and the latest task has the least right to an early turn.',
        'Cross this task out. Now some other task may have nobody left that waits for it. Go on with turn n − 1 in the same way, down to turn 1. A heap hands out the largest number each time.',
        'If no such task is left although some have no turn, these run in a circle.',
      ],
      right: 'Let z be the latest task that nobody waits for, and take a plan in which z is not the last. Move z to the end, and all behind it one turn forward. No rule is broken, as nobody waits for z. Every task that stood behind z now has a smaller turn. Among them is the one that was last, and nobody waits for that one either, so it came in before z. So the earliest task whose turn has changed is better off now, and the first plan was not the fairest. That means z has the last turn, and the same holds for the rest without z.',
      use: 'Whenever the **numbers** of the small ones are to be small. When the list itself should begin with small ones, go from the front.',
      views: { rules: { type: 'graph', directed: true, label: 'an arrow: this one first' }, free: { type: 'set', label: 'nobody waits for these' }, turns: { type: 'row', label: 'turn of each task' } },
      *steps({ n, rules }) {
        const before = range(0, n).map(() => []), waiting = Array(n).fill(0), turns = Array(n).fill(0), free = new Set()
        for (const [a, b] of rules) { before[b].push(a); waiting[a]++ }
        for (let x = 0; x < n; x++) if (!waiting[x]) free.add(x)
        const draw = (at, say, now, pair, lit = [], marks = {}) => ({ at, say, vars: {}, rules: plan(n, rules, { now, pair: pair.filter((x) => !now.includes(x)), gone: range(0, n).filter((x) => turns[x] && !now.includes(x)) }, { now: lit, gone: rules.filter(([, b]) => turns[b] && !now.includes(b)) }), free: { cells: [...free].sort((a, b) => a - b), tone: {} }, turns: { cells: turns.map((t) => t || ''), tone: marks } })
        yield draw('begin', free.size ? `An arrow that leaves a task means that somebody waits for it. Nobody waits for ${list([...free])}.` : 'Somebody waits for every single task.', [], [...free])
        for (let turn = n; turn > 0; turn--) {
          if (!free.size) { yield draw('circle', `Turn ${turn} is still open, but for every task that is left somebody waits. They run in a circle, so the list is empty.`, [], range(0, n).filter((x) => !turns[x])); return [] }
          const all = [...free].sort((a, b) => a - b), task = all.at(-1)
          free.delete(task)
          turns[task] = turn
          const fresh = []
          for (const other of before[task]) if (--waiting[other] === 0) { free.add(other); fresh.push(other) }
          yield draw(['take', ...(fresh.length ? ['free'] : [])], `${all.length > 1 ? `${list(all)} could have turn ${turn}. ${task} came in last, so it takes it.` : `Only ${task} can have turn ${turn}.`}${fresh.length ? ` Nobody waits for ${list(fresh.sort((a, b) => a - b))} any more.` : ''}`, [task], [...free], before[task].map((a) => [a, task]), { now: [task] })
        }
        yield draw('end', `All turns are given away. Task 0 has turn ${turns[0]}, the best it can get.`, [], [], [], { good: range(0, n) })
        return turns
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def give_turns(n, rules):
    before, waiting = [[] for _ in range(n)], [0] * n
    for a, b in rules:
        before[b].append(a)
        waiting[a] += 1
    free = [-x for x in range(n) if waiting[x] == 0]   #@ begin
    heapify(free)                                      #@ begin
    turns = [0] * n
    for turn in range(n, 0, -1):
        if not free:
            return []                                  #@ circle
        task = -heappop(free)                          #@ take
        turns[task] = turn                             #@ take
        for other in before[task]:
            waiting[other] -= 1
            if waiting[other] == 0:
                heappush(free, -other)                 #@ free
    return turns                                       #@ end
`,
        js: `
// The largest number lies on top
function push(heap, x) {
  let i = heap.push(x) - 1;
  for (let up = (i - 1) >> 1; i > 0 && heap[up] < x; up = (i - 1) >> 1) {
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = x;
}

function pop(heap) {
  const top = heap[0], x = heap.pop();
  if (heap.length === 0) return top;
  let i = 0;
  for (let down = 1; down < heap.length; down = 2 * i + 1) {
    if (down + 1 < heap.length && heap[down + 1] > heap[down]) down++;
    if (heap[down] <= x) break;
    heap[i] = heap[down];
    i = down;
  }
  heap[i] = x;
  return top;
}

function giveTurns(n, rules) {
  const before = Array.from({ length: n }, () => []), waiting = Array(n).fill(0);
  for (const [a, b] of rules) {
    before[b].push(a);
    waiting[a]++;
  }
  const free = [], turns = Array(n).fill(0);
  for (let x = 0; x < n; x++) if (waiting[x] === 0) push(free, x);    //@ begin
  for (let turn = n; turn > 0; turn--) {
    if (free.length === 0) return [];                  //@ circle
    const task = pop(free);                            //@ take
    turns[task] = turn;                                //@ take
    for (const other of before[task]) {
      waiting[other]--;
      if (waiting[other] === 0) push(free, other);     //@ free
    }
  }
  return turns;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] giveTurns(int n, int[][] rules) {
    List<List<Integer>> before = new ArrayList<>();
    int[] waiting = new int[n], turns = new int[n];
    for (int i = 0; i < n; i++) before.add(new ArrayList<>());
    for (int[] rule : rules) {
      before.get(rule[1]).add(rule[0]);
      waiting[rule[0]]++;
    }
    PriorityQueue<Integer> free = new PriorityQueue<>(Collections.reverseOrder());
    for (int x = 0; x < n; x++) if (waiting[x] == 0) free.add(x);    //@ begin
    for (int turn = n; turn > 0; turn--) {
      if (free.isEmpty()) return new int[0];           //@ circle
      int task = free.poll();                          //@ take
      turns[task] = turn;                              //@ take
      for (int other : before.get(task)) {
        waiting[other]--;
        if (waiting[other] == 0) free.add(other);      //@ free
      }
    }
    return turns;                                      //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> giveTurns(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> before(n);
  vector<int> waiting(n, 0), turns(n, 0);
  for (const auto& rule : rules) {
    before[rule[1]].push_back(rule[0]);
    waiting[rule[0]]++;
  }
  priority_queue<int> free;
  for (int x = 0; x < n; x++) if (waiting[x] == 0) free.push(x);    //@ begin
  for (int turn = n; turn > 0; turn--) {
    if (free.empty()) return {};                       //@ circle
    const int task = free.top();                       //@ take
    free.pop();                                        //@ take
    turns[task] = turn;                                //@ take
    for (int other : before[task]) {
      waiting[other]--;
      if (waiting[other] == 0) free.push(other);       //@ free
    }
  }
  return turns;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Does the smallest free task first', js: oneByOne({ from: 0, to: 1, better: '<', first: 1, step: 1, end: 'return done === n ? turns : [];' }) },
    { name: 'Gives the last turn to the smallest', js: oneByOne({ from: 1, to: 0, better: '<', first: 'n', step: -1, end: 'return done === n ? turns : [];' }) },
    { name: 'Returns the order of the tasks', js: oneByOne({ from: 1, to: 0, better: '>', first: 'n', step: -1, end: 'if (done < n) return [];\n  const order = Array(n);\n  turns.forEach((t, x) => { order[t - 1] = x + 1; });\n  return order;' }) },
    { name: 'Overlooks a circle', js: oneByOne({ from: 1, to: 0, better: '>', first: 'n', step: -1, end: 'return turns;' }) },
    {
      name: 'Goes through the direct needs only',
      js: `${LISTS}
function giveTurns(n, rules) {
  const before = beforeOf(n, rules).map((needs) => needs.sort((a, b) => a - b)), turns = Array(n).fill(0), state = Array(n).fill(0);
  let given = 0;
  for (let task = 0; task < n; task++) {
    if (state[task]) continue;
    const way = [[task, 0]];
    state[task] = 1;
    while (way.length) {
      const top = way[way.length - 1], [x, i] = top;
      if (i === before[x].length) { way.pop(); state[x] = 2; turns[x] = ++given; continue; }
      top[1]++;
      const other = before[x][i];
      if (state[other] === 1) return [];
      if (state[other] === 0) { state[other] = 1; way.push([other, 0]); }
    }
  }
  return turns;
}
`,
    },
  ],
  mistakes: [
    { title: 'The smallest free task first', text: 'It sounds fair, but the free task in front is not always the one that matters. A later task may hold up an earlier one, and then that one has to go ahead. From the front you do not see it.', wrong: 'Does the smallest free task first', shows: { n: 4, rules: [[3, 0]] } },
    { title: 'Turns and order mixed up', text: 'The order says which task is done first, second, third. The turns say for each task when it is done. One is the other turned inside out, and only in small examples do they often look the same.', wrong: 'Returns the order of the tasks', shows: { n: 4, rules: [[2, 0]] } },
    { title: 'From the back, but with the smallest', text: 'The last turn is the worst one. Whoever gives it to the smallest free task punishes those who came first.', wrong: 'Gives the last turn to the smallest', shows: { n: 3, rules: [[1, 2]] } },
    { title: 'Serving only the direct needs', text: 'If task 0 needs 2 and 3, it seems right to do 2 first. But 3 may need 1, and then 1 has to be done before task 0 as well. So it is better to do 1 before 2.', wrong: 'Goes through the direct needs only', shows: { n: 5, rules: [[3, 0], [4, 0], [1, 4]] } },
  ],
  questions: [
    { q: 'How does this differ from the smallest order of the tasks?', a: 'There the list of tasks is compared from its beginning: the smallest possible task stands first. Here the turns are compared: task 0 is to come early, even if a large number has to be done first for that. With the single rule that 2 comes before 0, the smallest order is 1, 2, 0, but the fair turns belong to the order 2, 0, 1.' },
    { q: 'Why does going from the back see what the front does not?', a: 'From the front you would have to know whether a free task holds up an early one, maybe over many others. From the back the question is only who can wait longest. That is seen at once: nobody waits for it, and it came in last.' },
    { q: 'Could several plans be equally fair?', a: 'No. Two different plans give some task different turns. At the first task where they differ, one of the two is better. So there is exactly one best plan whenever there is a plan at all.' },
    { q: 'How is a circle noticed?', a: 'In a circle somebody waits for every member, so none of them ever becomes free. When the heap is empty before all turns are given away, the tasks that are left contain a circle or come before one.' },
    { q: 'Is there a way without a heap?', a: 'The largest free number has to be found again and again while new ones turn up, and that is what a heap is for. A plain list would be searched from end to end for each turn, which is billions of looks when many tasks are free.' },
  ],
  related: ['smallest-order-of-the-tasks', 'order-tasks-by-what-they-need', 'rebuild-the-line-by-height', 'order-tasks-so-that-teams-stay-together', 'fewest-rounds-for-all-tasks'],
}
