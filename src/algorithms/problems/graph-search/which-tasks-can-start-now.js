const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[1, 2], [5, 6], [2, 3], [0, 4], [4, 3], [0, 6]]
// Two lines that meet in task 3, and below them the tables with the flowers
const spotsOf = (rules) => (JSON.stringify(rules) === JSON.stringify(FIRST) ? [[0, 0.45], [0, 0], [1, 0], [2, 0.22], [1, 0.45], [0, 0.9], [1, 0.9]] : undefined)
const plan = (n, rules, tone = {}, paths = {}) => ({ nodes: upTo(n), edges: rules, pos: spotsOf(rules), tone, paths })
const needsOf = (rules, task) => [...new Set(rules.filter(([, b]) => b === task).map(([a]) => a))].sort((a, b) => a - b)
const into = (rules, task, fit = () => true) => rules.filter(([a, b]) => b === task && fit(a))
const answerOf = (xs) => (xs.length ? `[${xs.join(', ')}]` : 'an empty list')

export default {
  rank: 447,
  title: 'Which tasks can start now',
  known: ['ready tasks', 'topological sort, one step'],
  also: ['available tasks', 'tasks without open dependencies', 'find the ready set'],
  level: 'easy',
  tags: ['graph', 'topological order', 'hash set'],
  topics: ['topological-sort', 'graphs'],
  about: 'Ten o\'clock in the kitchen, the wedding is at two. Some things are done, others wait for them. What can the cooks begin with right now?',

  task: [
    'A kitchen prepares a wedding dinner. There are `n` tasks, numbered from 0 to `n - 1`. A rule `[a, b]` says that task `a` has to be finished before task `b` can begin: the dough first, then the cake.',
    'The list `done` holds the tasks that are finished, in any order. The cooks have kept to the rules so far, so everything a finished task needed is finished too.',
    'Return the numbers of all tasks that can begin right now, from small to large. That is every task that is not done yet and has all it needs. If there is none, return an empty list.',
  ],
  call: {
    name: 'startNow',
    takes: {
      n: { type: 'int', label: 'Tasks', min: 1, max: 5000, most: 8 },
      rules: { type: 'int[][]', label: 'Rules (first, then)', min: 0, max: 4999, least: 0, upTo: 10000, most: 10 },
      done: { type: 'int[]', label: 'Finished tasks', min: 0, max: 4999, least: 0, upTo: 5000, most: 8 },
    },
    gives: 'int[]',
    valid({ n, rules, done }) {
      if (rules.some((x) => x.length !== 2)) return 'Each rule needs two tasks, such as [0, 3].'
      const far = [...rules.flat(), ...done].find((x) => x >= n), ready = new Set(done)
      if (far !== undefined) return `There is no task ${far}. With ${n} tasks the last one is ${n - 1}.`
      if (rules.some(([a, b]) => a === b)) return 'A task cannot wait for itself.'
      if (ready.size < done.length) return 'Each finished task is in the list only once.'
      const early = rules.find(([a, b]) => ready.has(b) && !ready.has(a))
      if (early) return `Task ${early[1]} is finished, so task ${early[0]} has to be finished too: ${early[1]} needed it.`
    },
  },
  examples: [
    { in: { n: 7, rules: FIRST, done: [1, 0] }, out: [2, 4, 5], why: '2 needs only 1, and 4 needs only 0. Both are done. 5 needs nothing at all. But 6 needs 0 and 5, and 5 is not done yet.' },
    { in: { n: 4, rules: [[2, 0], [3, 2], [0, 1]], done: [] }, out: [3], why: 'Nothing is done yet. 1 waits for 0, 0 for 2 and 2 for 3. Only 3 waits for nothing.' },
    { in: { n: 3, rules: [[0, 2], [1, 2]], done: [2, 0, 1] }, out: [], why: 'Everything is finished, so there is nothing to begin with.' },
  ],
  limits: [
    { is: '1 to 5,000 tasks', so: 'Searching through the list of finished tasks again and again adds up to many million looks.' },
    { is: '0 to 10,000 rules', so: 'A single walk through all rules is no work at all. So the aim is to look at each of them only once.' },
    { is: 'All tasks or none may be finished', met: ({ n, done }) => done.length === n || !done.length },
  ],
  hints: [
    'Take one task that is not finished. What do you have to check before you can say that it may begin?',
    'A single missing thing is enough to hold a task back. So look for the rules whose first task is not done. What do they tell you?',
    'You often ask whether a task is done. How do you get the answer with one look instead of a search through the list?',
  ],
  asks: {
    views: { plan: { type: 'graph', label: 'an arrow: this one first, then that one', directed: true } },
    *steps({ n, rules, done }) {
      const draw = (say, tone, paths) => ({ say, plan: plan(n, rules, { kept: done, ...tone }, paths) })
      yield draw('Seven tasks in the kitchen. An arrow says what has to come first: 1 is the dough, 2 is the cake.', { kept: [], now: [1, 2] }, { now: [[1, 2]] })
      yield draw('0 and 1 are finished. What can begin now?')
      yield draw('2 needs only 1, and 4 needs only 0. Both can begin.', { good: [2, 4] }, { good: [[1, 2], [0, 4]] })
      yield draw('5 needs nothing at all, so it can begin at any time. It is easy to forget.', { good: [2, 4, 5] })
      yield draw('6 needs 0 and 5. One of them is done, but that is not enough: 5 is missing.', { good: [2, 4, 5], bad: [6] }, { kept: [[0, 6]], bad: [[5, 6]] })
      yield draw('3 has to wait for 2 and 4, which can only begin now.', { good: [2, 4, 5], bad: [3, 6] }, { bad: [[2, 3], [4, 3]] })
      yield draw('So the answer is [2, 4, 5]. Finished tasks do not belong in it.', { good: [2, 4, 5] })
    },
  },
  cases: [
    { name: 'One task, nothing done', in: { n: 1, rules: [], done: [] } },
    { name: 'No rules at all', in: { n: 5, rules: [], done: [3, 1] } },
    { name: 'Only the last need is missing', in: { n: 5, rules: [[0, 4], [1, 4], [2, 4], [3, 4]], done: [2, 0, 1] } },
    { name: 'Only the first need is missing', in: { n: 5, rules: [[0, 4], [1, 4], [2, 4], [3, 4]], done: [3, 1, 2] } },
    { name: 'All needs are done', in: { n: 5, rules: [[0, 4], [1, 4], [2, 4], [3, 4]], done: [3, 0, 1, 2] } },
    { name: 'Two tasks wait for each other', in: { n: 3, rules: [[0, 1], [1, 0], [2, 0]], done: [2] } },
    { name: 'The same rule twice', in: { n: 4, rules: [[3, 0], [3, 0], [1, 2], [1, 2]], done: [3] } },
    { name: 'Rules against the order of the numbers', in: { n: 6, rules: [[5, 4], [4, 3], [3, 2], [5, 1], [1, 0]], done: [4, 5] } },
  ],
  large: [500, 5000],
  random(r, n) {
    const size = n || r.int(2, 7), order = r.shuffle(upTo(size)), rules = [], share = r.pick([0.2, 0.5, 0.8])
    const count = size > 1 ? (n ? size * 2 : r.int(1, Math.min(9, size + 2))) : 0, needs = upTo(size).map(() => [])
    for (let k = 0; k < count; k++) {
      const b = r.int(1, size - 1), a = r.int(Math.max(0, b - 6), b - 1)
      if (!n && needs[order[b]].includes(order[a])) continue
      rules.push([order[a], order[b]])
      needs[order[b]].push(order[a])
    }
    const done = new Set()
    for (const task of order) if (needs[task].every((a) => done.has(a)) && r.chance(share)) done.add(task)
    return { n: size, rules, done: r.shuffle([...done]) }
  },
  // Everything is finished, and the list of finished tasks is as long as it can be
  worst: (n) => ({ n, rules: n > 1 ? upTo(2 * n).map((i) => [i % (n - 1), n - 1]) : [], done: upTo(n).reverse() }),

  approaches: [
    {
      id: 'check-task-by-task',
      name: 'Check one task after the other',
      time: 'O(n · (n + m))', space: 'O(1)', growth: false,
      cost: 'm is the number of rules. For each of the n tasks you read all m rules and search the list of finished tasks, which can have up to n entries.',
      idea: [
        'Do it like a cook with a list on the wall. Take a task. If it is in the list `done`, go on to the next one.',
        'Otherwise read through all rules and pick those that end at this task. For each of them look into `done`: is the first task there? If one is missing, this task has to wait. If none is missing, it goes into the answer.',
      ],
      right: 'Each task is checked for exactly what is asked: it is not done, and none of its rules has an unfinished first task. The tasks come up from small to large, so the answer is sorted by itself.',
      use: 'For a dozen tasks, or once by hand. With thousands of tasks the same rules and the same list are read again and again.',
      views: { plan: { type: 'graph', label: 'an arrow: this one first, then that one', directed: true }, answer: { type: 'row', label: 'can begin now', index: false } },
      *steps({ n, rules, done }) {
        const answer = []
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, plan: plan(n, rules, { kept: done, ...tone }, paths), answer: { cells: [...answer], tone: {} } })
        yield draw('begin', `Wanted are the tasks that can begin now. ${done.length ? `${list([...done].sort((a, b) => a - b))} ${done.length > 1 ? 'are' : 'is'} finished.` : 'Nothing is finished yet.'} Go through all tasks from 0 to ${n - 1}.`)
        for (const task of upTo(n)) {
          const needs = needsOf(rules, task), open = needs.filter((a) => !done.includes(a))
          if (done.includes(task)) { yield draw('done', `${task} is in the list of finished tasks. Go on.`, { kept: done.filter((x) => x !== task), now: [task] }); continue }
          if (!open.length) answer.push(task)
          yield draw(open.length ? ['rule', 'wait'] : ['rule', 'free'], needs.length ? `${task} needs ${list(needs)}. ${open.length ? `${list(open)} ${open.length > 1 ? 'are' : 'is'} not finished, so ${task} has to wait.` : `${needs.length > 1 ? 'All of that is' : 'That is'} finished, so ${task} can begin.`}` : `No rule ends at ${task}. It needs nothing and can begin.`, { [open.length ? 'bad' : 'good']: [task], pair: open }, { kept: into(rules, task, (a) => done.includes(a)), bad: into(rules, task, (a) => !done.includes(a)) })
        }
        yield draw('end', `All tasks have been checked. The answer is ${answerOf(answer)}.`, { good: answer })
        return answer
      },
      code: {
        python: `
def start_now(n, rules, done):
    answer = []                                #@ begin
    for task in range(n):
        if task in done:                       #@ done
            continue
        free = True
        for first, then in rules:              #@ rule
            if then == task and first not in done:
                free = False                   #@ wait
                break
        if free:
            answer.append(task)                #@ free
    return answer                              #@ end
`,
        js: `
function startNow(n, rules, done) {
  const answer = [];                           //@ begin
  for (let task = 0; task < n; task++) {
    if (done.includes(task)) continue;         //@ done
    let free = true;
    for (const [first, then] of rules) {       //@ rule
      if (then === task && !done.includes(first)) {
        free = false;                          //@ wait
        break;
      }
    }
    if (free) answer.push(task);               //@ free
  }
  return answer;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] startNow(int n, int[][] rules, int[] done) {
    List<Integer> answer = new ArrayList<>();  //@ begin
    for (int task = 0; task < n; task++) {
      if (has(done, task)) continue;           //@ done
      boolean free = true;
      for (int[] rule : rules) {               //@ rule
        if (rule[1] == task && !has(done, rule[0])) {
          free = false;                        //@ wait
          break;
        }
      }
      if (free) answer.add(task);              //@ free
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }

  static boolean has(int[] list, int task) {
    for (int x : list) if (x == task) return true;
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> startNow(int n, const vector<vector<int>>& rules, const vector<int>& done) {
  auto has = [&](int task) { return find(done.begin(), done.end(), task) != done.end(); };
  vector<int> answer;                          //@ begin
  for (int task = 0; task < n; task++) {
    if (has(task)) continue;                   //@ done
    bool free = true;
    for (auto& rule : rules) {                 //@ rule
      if (rule[1] == task && !has(rule[0])) {
        free = false;                          //@ wait
        break;
      }
    }
    if (free) answer.push_back(task);          //@ free
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'mark-who-has-to-wait',
      name: 'Mark who has to wait',
      time: 'O(n + m)', space: 'O(n)',
      growth: false,
      cost: 'm is the number of rules. The finished tasks are marked once, each rule is read once, and at the end you go through the n tasks once.',
      idea: [
        'Turn the question round. Do not ask for each task what it needs, but for each rule whom it **holds back**. A rule holds back its second task if the first one is not finished.',
        'For that you have to know at once whether a task is finished. So put a mark on each finished task first. Then a single look is enough, no matter how long the list is.',
        'Then read all rules once and mark everybody who has to wait. The answer is all tasks that have neither mark: not done and not waiting.',
      ],
      right: 'A task has to wait if at least one of its rules has an unfinished first task, and just such a rule sets the mark. No other rule sets one. So a task without a mark has everything it needs, also if it never appears in a rule.',
      use: 'The usual choice. It is the first round of a topological sort: finish these tasks, ask again, and you get an order for everything.',
      views: { plan: { type: 'graph', label: 'an arrow: this one first, then that one', directed: true }, marks: { type: 'grid', label: 'x: this task has the mark', look: 'table' } },
      *steps({ n, rules, done }) {
        const ready = Array(n).fill(false), waits = Array(n).fill(false), past = []
        const waiting = () => upTo(n).filter((x) => waits[x])
        const draw = (at, say, tone = {}, paths = {}, cells = {}) => ({ at, say, plan: plan(n, rules, { kept: done, ...tone }, paths), marks: { rows: [ready, waits].map((row) => row.map((x) => (x ? 'x' : ''))), top: upTo(n), left: ['done', 'waits'], tone: { kept: upTo(n).filter((x) => ready[x]).map((x) => [0, x]), ...cells } } })
        for (const task of done) ready[task] = true
        yield draw('mark', `Wanted are the tasks that can begin now. First put a mark on each finished task${done.length ? `: ${list([...done].sort((a, b) => a - b))}` : '. There is none yet'}.`)
        for (const [a, b] of rules) {
          const had = waits[b]
          if (!ready[a]) waits[b] = true
          const others = waiting().filter((x) => x !== b).map((x) => [1, x])
          yield draw(ready[a] ? 'rule' : ['rule', 'wait'], ready[a] ? `Rule ${a} before ${b}: ${a} is finished, so this rule holds nobody back.` : `Rule ${a} before ${b}: ${a} is not finished. ${had ? `${b} has the mark already.` : `So ${b} has to wait.`}`, { kept: done.filter((x) => x !== a && x !== b), now: [a], pair: ready[a] && !waits[b] && !ready[b] ? [b] : [], bad: waiting().filter((x) => x !== a), ...(ready[b] && { kept: done.filter((x) => x !== a) }) }, { gone: [...past], [ready[a] ? 'kept' : 'bad']: [[a, b]] }, { ...(ready[a] ? { now: [[0, a]], bad: others, kept: done.filter((x) => x !== a).map((x) => [0, x]) } : { now: [[0, a]], bad: [...others, [1, b]] }) })
          past.push([a, b])
        }
        const answer = upTo(n).filter((x) => !ready[x] && !waits[x])
        yield draw('pick', `All rules are read. ${answer.length ? `${list(answer)} ${answer.length > 1 ? 'have' : 'has'} no mark` : 'Every task has a mark'}: ${answer.length ? 'not done, and held back by nobody' : 'done, or held back'}. The answer is ${answerOf(answer)}.`, { good: answer, bad: waiting() }, {}, { good: answer.flatMap((x) => [[0, x], [1, x]]), bad: waiting().map((x) => [1, x]) })
        return answer
      },
      code: {
        python: `
def start_now(n, rules, done):
    ready = [False] * n
    for task in done:                          #@ mark
        ready[task] = True                     #@ mark

    waits = [False] * n
    for first, then in rules:                  #@ rule
        if not ready[first]:                   #@ rule
            waits[then] = True                 #@ wait

    return [task for task in range(n) if not ready[task] and not waits[task]]           #@ pick
`,
        js: `
function startNow(n, rules, done) {
  const ready = Array(n).fill(false);
  for (const task of done) ready[task] = true; //@ mark

  const waits = Array(n).fill(false);
  for (const [first, then] of rules) {         //@ rule
    if (!ready[first]) waits[then] = true;     //@ rule wait
  }

  const answer = [];
  for (let task = 0; task < n; task++) {
    if (!ready[task] && !waits[task]) answer.push(task); //@ pick
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] startNow(int n, int[][] rules, int[] done) {
    boolean[] ready = new boolean[n];
    for (int task : done) ready[task] = true;  //@ mark

    boolean[] waits = new boolean[n];
    for (int[] rule : rules) {                 //@ rule
      if (!ready[rule[0]]) waits[rule[1]] = true;        //@ rule wait
    }

    List<Integer> answer = new ArrayList<>();
    for (int task = 0; task < n; task++) {
      if (!ready[task] && !waits[task]) answer.add(task);          //@ pick
    }
    return answer.stream().mapToInt(x -> x).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> startNow(int n, const vector<vector<int>>& rules, const vector<int>& done) {
  vector<bool> ready(n, false);
  for (int task : done) ready[task] = true;    //@ mark

  vector<bool> waits(n, false);
  for (auto& rule : rules) {                   //@ rule
    if (!ready[rule[0]]) waits[rule[1]] = true;          //@ rule wait
  }

  vector<int> answer;
  for (int task = 0; task < n; task++) {
    if (!ready[task] && !waits[task]) answer.push_back(task);      //@ pick
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the finished tasks into the answer too',
      js: `
function startNow(n, rules, done) {
  const ready = new Set(done), waits = new Set();
  for (const [first, then] of rules) if (!ready.has(first)) waits.add(then);
  return Array.from({ length: n }, (_, task) => task).filter((task) => !waits.has(task));
}
`,
    },
    {
      name: 'Is content when one of the needs is done',
      js: `
function startNow(n, rules, done) {
  const ready = new Set(done), needs = new Set(), some = new Set();
  for (const [first, then] of rules) { needs.add(then); if (ready.has(first)) some.add(then); }
  return Array.from({ length: n }, (_, task) => task).filter((task) => !ready.has(task) && (!needs.has(task) || some.has(task)));
}
`,
    },
    {
      name: 'Looks only at tasks that come after a finished one',
      js: `
function startNow(n, rules, done) {
  const ready = new Set(done), next = new Set(), waits = new Set();
  for (const [first, then] of rules) if (ready.has(first)) next.add(then); else waits.add(then);
  return [...next].filter((task) => !ready.has(task) && !waits.has(task)).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Reads the rules the wrong way round',
      js: `
function startNow(n, rules, done) {
  const ready = new Set(done), waits = new Set();
  for (const [then, first] of rules) if (!ready.has(first)) waits.add(then);
  return Array.from({ length: n }, (_, task) => task).filter((task) => !ready.has(task) && !waits.has(task));
}
`,
    },
  ],
  mistakes: [
    { title: 'Offering finished tasks again', text: 'A finished task has everything it needs, so it passes the test for the rules. But nobody bakes the same cake twice. It has to be left out by a check of its own.', wrong: 'Puts the finished tasks into the answer too', shows: { n: 2, rules: [[0, 1]], done: [0] } },
    { title: 'Being content with one finished need', text: 'If a task needs three things, all three have to be there. So a single unfinished one decides, and no finished one can make up for it.', wrong: 'Is content when one of the needs is done', shows: { n: 3, rules: [[0, 2], [1, 2]], done: [0] } },
    { title: 'Forgetting the tasks without a rule', text: 'Whoever only follows the arrows from the finished tasks never comes to a task that needs nothing. Such a task can begin at any time.', wrong: 'Looks only at tasks that come after a finished one', shows: { n: 2, rules: [], done: [0] } },
    { title: 'Mixing up first and then', text: 'In some lists `[a, b]` means that `a` needs `b`, here it is the other way round. Take one rule of the sample and say it aloud before you write the loop.', wrong: 'Reads the rules the wrong way round', shows: { n: 2, rules: [[0, 1]], done: [] } },
  ],
  questions: [
    { q: 'Do I have to look at the needs of the needs?', a: 'No. A need that is finished had everything it needed, that is what the task says. And if it is not finished, the task has to wait anyway, whatever lies behind it.' },
    { q: 'How do I get from here to an order for all tasks?', a: 'Finish the tasks you have found, add them to `done` and ask again. When nothing is left, you have an order. That works, but reads all rules in each round. Counting the open needs of each task saves that.' },
    { q: 'What if a task is finished every minute and I want the new list each time?', a: 'Keep a counter of open needs for each task. When a task is finished, lower the counter of all that wait for it. Whoever gets to 0 can begin. Then a change costs only as much as there are tasks that wait for the finished one.' },
    { q: 'What does it mean if the answer is empty?', a: 'Either everything is finished, or the tasks that are left wait for each other in a circle. Then no order exists, and the rules have to be changed.' },
    { q: 'Where is this used?', a: 'A build tool asks this question after each file that is finished, to keep all processors busy. Package managers and calendars for projects do the same.' },
  ],
  related: ['order-tasks-by-what-they-need', 'fewest-rounds-for-all-tasks', 'smallest-order-of-the-tasks', 'is-there-a-circle-of-arrows'],
}
