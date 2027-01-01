const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const once = (xs) => [...new Set(xs)]

export default {
  rank: 138,
  title: 'Fewest rounds for all tasks',
  known: ['critical path', 'longest path in a graph without circles'],
  also: ['parallel courses', 'minimum number of semesters', 'topological levels'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['topological order', 'graph', 'breadth-first search', 'dynamic programming'],
  topics: ['topological-sort', 'graph-traversal', 'graphs'],
  about: 'A theatre builds a stage set. Many jobs can be done in the same shift, but some have to wait for others.',

  task: [
    'A theatre builds a new stage set. There are `n` jobs, numbered from 0 to `n - 1`, and each takes one shift. There are enough people to do any number of jobs in the same shift.',
    'Some jobs have to wait. The rule `[a, b]` says that job `b` can only be done in a later shift than job `a`. Paint does not go on wood that is still being sawn.',
    'Return the smallest number of shifts in which the set can be finished. If the rules make it impossible, return -1.',
  ],
  call: {
    name: 'fewestShifts',
    takes: {
      n: { type: 'int', label: 'Jobs', min: 1, max: 50000, most: 8 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'int',
    valid({ n, rules }) {
      if (rules.some((r) => r.length !== 2)) return 'Each rule needs two jobs, such as [0, 3].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no job ${far}. With ${n} jobs the last one is ${n - 1}.`
      const same = rules.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a rule needs two different jobs.`
    },
  },
  examples: [
    { in: { n: 7, rules: [[4, 2], [6, 2], [6, 3], [2, 5], [3, 0], [5, 0]] }, out: 4, why: 'First shift: 1, 4 and 6. Second: 2 and 3. Third: 5. Fourth: 0, which has to wait for 5 although 3 is long done.' },
    { in: { n: 3, rules: [[0, 1], [1, 2], [2, 1]] }, out: -1, why: '1 waits for 2, and 2 waits for 1. Neither can ever begin.' },
    { in: { n: 4, rules: [[2, 0], [2, 1], [2, 3]] }, out: 2, why: '2 in the first shift, and all the others together in the second.' },
  ],
  limits: [
    { is: '1 to 50,000 jobs', so: 'If each has to wait for the one before, there are 50,000 shifts. Do not go through everything again for each of them.' },
    { is: '0 to 50,000 rules', so: 'Every rule is settled once, in the moment when its first job is done. That is all the work there has to be.' },
    { is: 'The rules may contradict each other', met: ({ rules }) => { const seen = new Set(rules.map(([a, b]) => `${a} ${b}`)); return rules.some(([a, b]) => seen.has(`${b} ${a}`)) } },
  ],
  hints: [
    'Which jobs can be done in the first shift? And is there any reason to leave one of them for later?',
    'After a shift some jobs no longer have to wait. How do you find just these, without testing all the others?',
    'Count for each job how many it still waits for. A finished job lowers the count of those behind it. What does it mean if jobs are left, but none of them is free?',
  ],
  asks: {
    views: { jobs: { type: 'graph', label: 'an arrow leads to the job that has to wait', directed: true } },
    *steps({ n, rules }) {
      const draw = (say, tone = {}, paths = {}, shift) => ({ say, vars: shift ? { shift } : {}, jobs: { nodes: nodesOf(n), edges: rules, tone, paths } })
      yield draw('Seven jobs for a stage set. The job at the head of an arrow waits for the one at its tail.')
      yield draw('In the first shift you can do 1, 4 and 6. They wait for nothing.', { now: [1, 4, 6] }, {}, 1)
      yield draw('Now 2 and 3 are free. Both fit into the second shift.', { good: [1, 4, 6], now: [2, 3] }, { gone: [[4, 2], [6, 2], [6, 3]] }, 2)
      yield draw('5 comes in the third shift. 0 cannot join it, because it has to wait for 5 as well.', { good: [1, 4, 6, 2, 3], now: [5], bad: [0] }, { gone: [[4, 2], [6, 2], [6, 3], [2, 5], [3, 0]], bad: [[5, 0]] }, 3)
      yield draw('0 follows in the fourth. The answer is 4.', { good: [1, 4, 6, 2, 3, 5], now: [0] }, { gone: rules }, 4)
      yield draw('The chain from 4 over 2 and 5 to 0 shows why three shifts cannot be enough.', { good: [4, 2, 5, 0] }, { good: [[4, 2], [2, 5], [5, 0]] })
    },
  },
  cases: [
    { name: 'One job', in: { n: 1, rules: [] } },
    { name: 'No rules', in: { n: 5, rules: [] } },
    { name: 'A chain against the numbers', in: { n: 5, rules: [[4, 3], [3, 2], [2, 1], [1, 0]] } },
    { name: 'A short way and a long one', in: { n: 5, rules: [[0, 4], [0, 1], [1, 2], [2, 3], [3, 4]] } },
    { name: 'One job waits for all others', in: { n: 6, rules: [[0, 5], [1, 5], [2, 5], [3, 5], [4, 5]] } },
    { name: 'All jobs in a circle', in: { n: 4, rules: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
    { name: 'A circle at the end of a chain', in: { n: 6, rules: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2], [4, 5]] } },
    { name: 'The same rule twice', in: { n: 3, rules: [[0, 1], [0, 1], [1, 2]] } },
    { name: 'Two chains of different length', in: { n: 7, rules: [[0, 1], [2, 3], [3, 4], [4, 5], [5, 6]] } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), mix = r.shuffle(nodesOf(n))
    const rules = r.list(size ?? r.int(1, 9), () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + 50))]] })
    if (!size && r.chance(0.25)) rules.push([...r.pick(rules)].reverse())
    return { n, rules }
  },
  worst: (n) => ({ n, rules: nodesOf(n - 1).map((i) => [n - 2 - i, n - 1 - i]) }),

  approaches: [
    {
      id: 'look-who-is-free-each-shift',
      name: 'Look at the start of each shift who is free',
      time: 'O(n · (n + m))', space: 'O(n)',
      cost: 'With m rules: there are up to n shifts, and before each of them all rules and all jobs are looked at once.',
      idea: [
        'Before a shift begins, go through all rules. If the first job of a rule is not done yet, the later one is blocked. Every job that is neither done nor blocked is free.',
        'Do all free jobs in this shift. Mark them as done only when the list is complete, so that none of them frees another one within the same shift.',
        'If jobs are left but none is free, they block each other for good. Then the answer is -1.',
      ],
      right: 'A free job gains nothing by waiting, and doing it early can only free others sooner. So each job is done in the first shift that is possible for it, and the last one ends as early as it can.',
      use: 'When there are few jobs, or when the rules change between the shifts and have to be read anew anyway.',
      views: { jobs: { type: 'graph', label: 'green jobs are done', directed: true } },
      *steps({ n, rules }) {
        const nodes = nodesOf(n), done = []
        let shifts = 0
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { shifts, left: n - done.length - (tone.now?.length ?? 0) }, jobs: { nodes, edges: rules, tone: { good: done, ...tone }, paths: { gone: rules.filter(([a]) => done.includes(a)), ...paths } } })
        yield draw('begin', `${n === 1 ? 'One job is' : `All ${n} jobs are`} still to be done.`)
        while (done.length < n) {
          const holding = rules.filter(([a]) => !done.includes(a)), blocked = once(holding.map((r) => r[1]))
          const ready = nodes.filter((x) => !done.includes(x) && !blocked.includes(x))
          yield draw('block', blocked.length ? `Before shift ${shifts + 1}: go through the rules. ${list(blocked)} ${blocked.length === 1 ? 'is' : 'are'} blocked by jobs that are not done.` : `Before shift ${shifts + 1}: no rule blocks anything any more.`, { bad: blocked }, { bad: holding })
          if (!ready.length) { yield draw('stuck', `${n - done.length} jobs are left, and all of them are blocked. This will never change, so the answer is -1.`, { bad: blocked }); return -1 }
          shifts++
          yield draw('shift', `Shift ${shifts}: ${ready.length === 1 ? `only ${ready[0]} is free. Do it.` : `${list(ready)} are free. Do them all.`}`, { now: ready })
          done.push(...ready)
        }
        yield draw('end', `All jobs are done after ${shifts === 1 ? 'one shift' : `${shifts} shifts`}.`)
        return shifts
      },
      code: {
        python: `
def fewest_shifts(n, rules):
    done = [False] * n                         #@ begin
    left, shifts = n, 0                        #@ begin
    while left > 0:
        blocked = [False] * n                  #@ block
        for a, b in rules:                     #@ block
            if not done[a]:                    #@ block
                blocked[b] = True              #@ block

        ready = [job for job in range(n) if not done[job] and not blocked[job]]   #@ shift
        if not ready:                          #@ stuck
            return -1                          #@ stuck
        for job in ready:                      #@ shift
            done[job] = True                   #@ shift
        left -= len(ready)                     #@ shift
        shifts += 1                            #@ shift
    return shifts                              #@ end
`,
        js: `
function fewestShifts(n, rules) {
  const done = Array(n).fill(false);           //@ begin
  let left = n, shifts = 0;                    //@ begin
  while (left > 0) {
    const blocked = Array(n).fill(false);      //@ block
    for (const [a, b] of rules) {              //@ block
      if (!done[a]) blocked[b] = true;         //@ block
    }

    const ready = [];                          //@ shift
    for (let job = 0; job < n; job++) {        //@ shift
      if (!done[job] && !blocked[job]) ready.push(job);   //@ shift
    }
    if (ready.length === 0) return -1;         //@ stuck
    for (const job of ready) done[job] = true; //@ shift
    left -= ready.length;                      //@ shift
    shifts++;                                  //@ shift
  }
  return shifts;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestShifts(int n, int[][] rules) {
    boolean[] done = new boolean[n];           //@ begin
    int left = n, shifts = 0;                  //@ begin
    while (left > 0) {
      boolean[] blocked = new boolean[n];      //@ block
      for (int[] rule : rules) {               //@ block
        if (!done[rule[0]]) blocked[rule[1]] = true;   //@ block
      }

      List<Integer> ready = new ArrayList<>(); //@ shift
      for (int job = 0; job < n; job++) {      //@ shift
        if (!done[job] && !blocked[job]) ready.add(job);   //@ shift
      }
      if (ready.isEmpty()) return -1;          //@ stuck
      for (int job : ready) done[job] = true;  //@ shift
      left -= ready.size();                    //@ shift
      shifts++;                                //@ shift
    }
    return shifts;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestShifts(int n, const vector<vector<int>>& rules) {
  vector<bool> done(n, false);                 //@ begin
  int left = n, shifts = 0;                    //@ begin
  while (left > 0) {
    vector<bool> blocked(n, false);            //@ block
    for (const auto& rule : rules) {           //@ block
      if (!done[rule[0]]) blocked[rule[1]] = true;   //@ block
    }

    vector<int> ready;                         //@ shift
    for (int job = 0; job < n; job++) {        //@ shift
      if (!done[job] && !blocked[job]) ready.push_back(job);   //@ shift
    }
    if (ready.empty()) return -1;              //@ stuck
    for (int job : ready) done[job] = true;    //@ shift
    left -= ready.size();                      //@ shift
    shifts++;                                  //@ shift
  }
  return shifts;                               //@ end
}
`,
      },
    },
    {
      id: 'the-longest-chain',
      name: 'Find the longest chain of waiting jobs',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each job is worked out once, and each of the m rules is followed once to see what comes before.',
      idea: [
        'Ask each job: in which shift can you be done at the earliest? If it waits for nothing, in the first. Otherwise one shift after the latest of those it waits for. The largest of all these numbers is the answer.',
        'To know the number of a job, you need the numbers of the jobs before it. So put these on a stack and work them out first. Each number is kept, so that no job is worked out twice.',
        'A job that is opened but not finished lies on the way to where you are. If you meet it again as something you wait for, the rules run in a circle.',
      ],
      right: 'No job can be done before the latest of its needs is finished, so its number cannot be smaller. And it need not be larger, because right after that nothing holds it back. The largest number belongs to the longest chain, and a chain needs a shift for each of its jobs.',
      use: 'If you also want to know which jobs must not be late: those on a longest chain. Planners call it the critical path.',
      views: { jobs: { type: 'graph', label: 'who waits for whom', directed: true }, shift: { type: 'row', label: 'for each job: its earliest shift' }, stack: { type: 'stack', label: 'to be worked out' } },
      *steps({ n, rules }) {
        const before = nodesOf(n).map(() => []), nodes = nodesOf(n), shift = Array(n).fill(null), stack = [], open = []
        for (const [a, b] of rules) before[b].push(a)
        const draw = (at, say, tone = {}, paths = {}) => { const all = { good: nodes.filter((x) => shift[x] !== null), pair: open, ...tone }; return { at, say, jobs: { nodes, edges: rules, tone: all, paths }, shift: { cells: shift.map((x) => x ?? '–'), tone: all }, stack: { cells: stack, tone: { pair: places(stack).filter((i) => open.includes(stack[i])) } } } }
        yield draw('begin', 'List for each job what it waits for. No number is known yet.')
        for (const last of nodes) {
          if (shift[last] !== null) continue
          stack.push(last)
          while (stack.length) {
            const job = stack.at(-1), needs = once(before[job])
            if (shift[job] !== null) { stack.pop(); continue }
            if (open.includes(job)) {
              open.splice(open.indexOf(job), 1)
              stack.pop()
              const latest = Math.max(...needs.map((x) => shift[x]))
              shift[job] = latest + 1
              yield draw('number', `Everything ${job} waits for is known. The latest is shift ${latest}, so ${job} comes in shift ${latest + 1}.`, { now: [job] }, { now: needs.map((x) => [x, job]) })
              continue
            }
            if (!needs.length) {
              stack.pop()
              shift[job] = 1
              yield draw(['open', 'number'], `${job} waits for nothing. It can be done in shift 1.`, { now: [job] })
              continue
            }
            const round = needs.find((x) => open.includes(x))
            open.push(job)
            if (round !== undefined) { yield draw(['open', 'circle'], `${job} waits for ${round}, but ${round} is still open and waits for ${job}, directly or over others. A circle: the answer is -1.`, { bad: [job, round] }, { bad: [[round, job]] }); return -1 }
            const unknown = needs.filter((x) => shift[x] === null)
            stack.push(...unknown)
            yield draw(unknown.length ? ['open', 'first'] : 'open', `${job} waits for ${list(needs)}. ${unknown.length ? `First work out ${list(unknown)}.` : `${needs.length === 1 ? 'That number is' : 'These numbers are'} known already.`}`, { now: [job] }, { now: needs.map((x) => [x, job]) })
          }
        }
        const answer = Math.max(...shift)
        yield draw('end', `Every job has its number. The largest is ${answer}, and that is the answer.`, { now: nodes.filter((x) => shift[x] === answer) })
        return answer
      },
      code: {
        python: `
def fewest_shifts(n, rules):
    before = [[] for _ in range(n)]            #@ begin
    for a, b in rules:                         #@ begin
        before[b].append(a)                    #@ begin

    shift = [0] * n  # 0: not known, -1: open   #@ begin
    for last in range(n):
        stack = [last]
        while stack:
            job = stack[-1]
            if shift[job] > 0:
                stack.pop()
            elif shift[job] == 0:
                shift[job] = -1                #@ open
                for need in before[job]:       #@ open
                    if shift[need] == -1:      #@ circle
                        return -1              #@ circle
                    if shift[need] == 0:       #@ first
                        stack.append(need)     #@ first
            else:
                latest = max((shift[need] for need in before[job]), default=0)   #@ number
                shift[job] = latest + 1        #@ number
                stack.pop()                    #@ number

    return max(shift)                          #@ end
`,
        js: `
function fewestShifts(n, rules) {
  const before = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of rules) before[b].push(a);   //@ begin

  const shift = Array(n).fill(0);   // 0: not known, -1: open   //@ begin
  let answer = 0;
  for (let last = 0; last < n; last++) {
    const stack = [last];
    while (stack.length > 0) {
      const job = stack[stack.length - 1];
      if (shift[job] > 0) {
        stack.pop();
      } else if (shift[job] === 0) {
        shift[job] = -1;                       //@ open
        for (const need of before[job]) {      //@ open
          if (shift[need] === -1) return -1;   //@ circle
          if (shift[need] === 0) stack.push(need);   //@ first
        }
      } else {
        let latest = 0;                        //@ number
        for (const need of before[job]) latest = Math.max(latest, shift[need]);   //@ number
        shift[job] = latest + 1;               //@ number
        stack.pop();                           //@ number
      }
    }
    answer = Math.max(answer, shift[last]);    //@ end
  }

  return answer;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestShifts(int n, int[][] rules) {
    List<List<Integer>> before = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) before.add(new ArrayList<>());   //@ begin
    for (int[] rule : rules) before.get(rule[1]).add(rule[0]);   //@ begin

    int[] shift = new int[n];   // 0: not known, -1: open   //@ begin
    int answer = 0;
    for (int last = 0; last < n; last++) {
      Deque<Integer> stack = new ArrayDeque<>();
      stack.push(last);
      while (!stack.isEmpty()) {
        int job = stack.peek();
        if (shift[job] > 0) {
          stack.pop();
        } else if (shift[job] == 0) {
          shift[job] = -1;                     //@ open
          for (int need : before.get(job)) {   //@ open
            if (shift[need] == -1) return -1;  //@ circle
            if (shift[need] == 0) stack.push(need);   //@ first
          }
        } else {
          int latest = 0;                      //@ number
          for (int need : before.get(job)) latest = Math.max(latest, shift[need]);   //@ number
          shift[job] = latest + 1;             //@ number
          stack.pop();                         //@ number
        }
      }
      answer = Math.max(answer, shift[last]);  //@ end
    }

    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestShifts(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> before(n);               //@ begin
  for (const auto& rule : rules) before[rule[1]].push_back(rule[0]);   //@ begin

  vector<int> shift(n, 0);   // 0: not known, -1: open   //@ begin
  int answer = 0;
  for (int last = 0; last < n; last++) {
    vector<int> stack{last};
    while (!stack.empty()) {
      int job = stack.back();
      if (shift[job] > 0) {
        stack.pop_back();
      } else if (shift[job] == 0) {
        shift[job] = -1;                       //@ open
        for (int need : before[job]) {         //@ open
          if (shift[need] == -1) return -1;    //@ circle
          if (shift[need] == 0) stack.push_back(need);   //@ first
        }
      } else {
        int latest = 0;                        //@ number
        for (int need : before[job]) latest = max(latest, shift[need]);   //@ number
        shift[job] = latest + 1;               //@ number
        stack.pop_back();                      //@ number
      }
    }
    answer = max(answer, shift[last]);         //@ end
  }

  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'count-down-shift-by-shift',
      name: 'Count down what each job waits for',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'All shifts together hold n jobs. Finishing one of them only touches the rules that begin with it, so over all shifts these are the m rules, one time each.',
      idea: [
        'Count for each job how many rules hold it back. Those with 0 make up the first shift.',
        'When a shift is over, go through its jobs. Each one lowers the count of the jobs that wait for it. Whoever comes down to 0 goes on the list for the **next** shift, not into the one that has just ended.',
        'Then the next shift begins with the new list. When a list is empty, compare: if all jobs are done, the number of shifts is the answer. Otherwise the rest waits in a circle.',
      ],
      right: 'A count reaches 0 exactly when the last need is done, and the job is on the list for the very next shift. So nobody waits longer than necessary. If jobs are left at the end, each of them waits for another one that is left, and that can only be so if there is a circle.',
      use: 'The usual way. It also gives you the plan itself, the list of jobs for every shift.',
      views: { jobs: { type: 'graph', label: 'green jobs are done', directed: true }, waits: { type: 'row', label: 'for each job: rules that hold it back' }, ready: { type: 'set', label: 'the list for the next shift' } },
      *steps({ n, rules }) {
        const next = nodesOf(n).map(() => []), waits = Array(n).fill(0), nodes = nodesOf(n), done = [], gone = []
        for (const [a, b] of rules) { next[a].push(b); waits[b]++ }
        let ready = nodes.filter((x) => !waits[x]), shifts = 0, count = 0
        const draw = (at, say, coming, tone = {}, paths = {}) => { const all = { good: done, pair: coming, ...tone }; return { at, say, vars: { shifts, done: count }, jobs: { nodes, edges: rules, tone: all, paths: { gone, ...paths } }, waits: { cells: waits, tone: all }, ready: { cells: coming, tone: { pair: coming } } } }
        yield draw('count', 'Count for each job the arrows that lead to it.', [])
        yield draw('first', ready.length ? `${list(ready)} ${ready.length === 1 ? 'has' : 'have'} a 0 and ${ready.length === 1 ? 'comes' : 'come'} first.` : 'No job has a 0, so nothing can begin.', ready)
        while (ready.length) {
          shifts++
          count += ready.length
          yield draw('shift', `Shift ${shifts}: do ${list(ready)}${ready.length === 1 ? '' : ready.length === 2 ? ', both at the same time' : ', all at the same time'}.`, [], { now: ready })
          const freed = []
          done.push(...ready)
          for (const job of ready) {
            if (!next[job].length) continue
            const down = []
            for (const other of next[job]) { waits[other]--; if (!waits[other]) { freed.push(other); down.push(other) } }
            const still = once(next[job]).filter((x) => waits[x])
            yield draw(down.length ? ['tick', 'free'] : 'tick', `${job} is done, so count down ${list(once(next[job]))}.${down.length ? ` Now ${list(down)} ${down.length === 1 ? 'is' : 'are'} at 0 and on the list for the next shift.` : ''}${still.length ? ` But ${list(still)} still ${still.length === 1 ? 'waits' : 'wait'} for more.` : ''}`, freed, { now: [job] }, { now: next[job].map((x) => [job, x]) })
            gone.push(...next[job].map((x) => [job, x]))
          }
          ready = freed
        }
        const left = nodes.filter((x) => !done.includes(x))
        yield draw('end', left.length ? `The list is empty, but ${list(left)} ${left.length === 1 ? 'is' : 'are'} not done. They wait in a circle: -1.` : `The list is empty and all jobs are done. It took ${shifts === 1 ? 'one shift' : `${shifts} shifts`}.`, [], { bad: left })
        return left.length ? -1 : shifts
      },
      code: {
        python: `
def fewest_shifts(n, rules):
    after = [[] for _ in range(n)]             #@ count
    waits = [0] * n                            #@ count
    for a, b in rules:                         #@ count
        after[a].append(b)                     #@ count
        waits[b] += 1                          #@ count

    ready = [job for job in range(n) if waits[job] == 0]   #@ first
    shifts = done = 0                          #@ first
    while ready:
        shifts += 1                            #@ shift
        done += len(ready)                     #@ shift
        freed = []                             #@ shift
        for job in ready:                      #@ tick
            for other in after[job]:           #@ tick
                waits[other] -= 1              #@ tick
                if waits[other] == 0:          #@ tick
                    freed.append(other)        #@ free
        ready = freed                          #@ tick

    return shifts if done == n else -1         #@ end
`,
        js: `
function fewestShifts(n, rules) {
  const after = Array.from({ length: n }, () => []);   //@ count
  const waits = Array(n).fill(0);              //@ count
  for (const [a, b] of rules) {                //@ count
    after[a].push(b);                          //@ count
    waits[b]++;                                //@ count
  }

  let ready = [];                              //@ first
  for (let job = 0; job < n; job++) {          //@ first
    if (waits[job] === 0) ready.push(job);     //@ first
  }
  let shifts = 0, done = 0;                    //@ first
  while (ready.length > 0) {
    shifts++;                                  //@ shift
    done += ready.length;                      //@ shift
    const freed = [];                          //@ shift
    for (const job of ready) {                 //@ tick
      for (const other of after[job]) {        //@ tick
        waits[other]--;                        //@ tick
        if (waits[other] === 0) freed.push(other);   //@ tick free
      }
    }
    ready = freed;                             //@ tick
  }

  return done === n ? shifts : -1;             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestShifts(int n, int[][] rules) {
    List<List<Integer>> after = new ArrayList<>();   //@ count
    for (int i = 0; i < n; i++) after.add(new ArrayList<>());   //@ count
    int[] waits = new int[n];                  //@ count
    for (int[] rule : rules) {                 //@ count
      after.get(rule[0]).add(rule[1]);         //@ count
      waits[rule[1]]++;                        //@ count
    }

    List<Integer> ready = new ArrayList<>();   //@ first
    for (int job = 0; job < n; job++) {        //@ first
      if (waits[job] == 0) ready.add(job);     //@ first
    }
    int shifts = 0, done = 0;                  //@ first
    while (!ready.isEmpty()) {
      shifts++;                                //@ shift
      done += ready.size();                    //@ shift
      List<Integer> freed = new ArrayList<>(); //@ shift
      for (int job : ready) {                  //@ tick
        for (int other : after.get(job)) {     //@ tick
          waits[other]--;                      //@ tick
          if (waits[other] == 0) freed.add(other);   //@ tick free
        }
      }
      ready = freed;                           //@ tick
    }

    return done == n ? shifts : -1;            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestShifts(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> after(n);                //@ count
  vector<int> waits(n, 0);                     //@ count
  for (const auto& rule : rules) {             //@ count
    after[rule[0]].push_back(rule[1]);         //@ count
    waits[rule[1]]++;                          //@ count
  }

  vector<int> ready;                           //@ first
  for (int job = 0; job < n; job++) {          //@ first
    if (waits[job] == 0) ready.push_back(job); //@ first
  }
  int shifts = 0, done = 0;                    //@ first
  while (!ready.empty()) {
    shifts++;                                  //@ shift
    done += ready.size();                      //@ shift
    vector<int> freed;                         //@ shift
    for (int job : ready) {                    //@ tick
      for (int other : after[job]) {           //@ tick
        waits[other]--;                        //@ tick
        if (waits[other] == 0) freed.push_back(other);   //@ tick free
      }
    }
    ready = freed;                             //@ tick
  }

  return done == n ? shifts : -1;              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a job begin after the first of its needs',
      js: `
function fewestShifts(n, rules) {
  const after = Array.from({ length: n }, () => []), shift = Array(n).fill(0), waits = Array(n).fill(0);
  for (const [a, b] of rules) { after[a].push(b); waits[b]++; }
  const queue = [];
  for (let job = 0; job < n; job++) if (!waits[job]) { shift[job] = 1; queue.push(job); }
  for (const job of queue) for (const other of after[job]) if (!shift[other]) { shift[other] = shift[job] + 1; queue.push(other); }
  return queue.length === n ? shift.reduce((x, y) => Math.max(x, y), 0) : -1;
}
`,
    },
    {
      name: 'Does freed jobs in the same shift',
      js: `
function fewestShifts(n, rules) {
  const before = Array.from({ length: n }, () => []), done = Array(n).fill(false);
  for (const [a, b] of rules) before[b].push(a);
  let left = n, shifts = 0;
  while (left > 0) {
    const old = left;
    for (let job = 0; job < n; job++) if (!done[job] && before[job].every((a) => done[a])) { done[job] = true; left--; }
    if (left === old) return -1;
    shifts++;
  }
  return shifts;
}
`,
    },
    {
      name: 'Does not notice a circle',
      js: `
function fewestShifts(n, rules) {
  const after = Array.from({ length: n }, () => []), waits = Array(n).fill(0);
  for (const [a, b] of rules) { after[a].push(b); waits[b]++; }
  let ready = waits.map((_, i) => i).filter((i) => !waits[i]), shifts = 0;
  while (ready.length) {
    shifts++;
    const freed = [];
    for (const job of ready) for (const other of after[job]) if (--waits[other] === 0) freed.push(other);
    ready = freed;
  }
  return shifts;
}
`,
    },
    {
      name: 'Counts the arrows of the longest chain',
      js: `
function fewestShifts(n, rules) {
  const after = Array.from({ length: n }, () => []), waits = Array(n).fill(0), far = Array(n).fill(0);
  for (const [a, b] of rules) { after[a].push(b); waits[b]++; }
  const queue = waits.map((_, i) => i).filter((i) => !waits[i]);
  for (const job of queue) for (const other of after[job]) {
    far[other] = Math.max(far[other], far[job] + 1);
    if (--waits[other] === 0) queue.push(other);
  }
  return queue.length === n ? far.reduce((x, y) => Math.max(x, y), 0) : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting a job after its first need', text: 'A plain walk from near to far gives a job its number when it is reached for the first time. Here the last need counts, not the first one. So a job may only go on the list when its count is down to 0.', wrong: 'Lets a job begin after the first of its needs', shows: { n: 4, rules: [[0, 3], [0, 1], [1, 2], [2, 3]] } },
    { title: 'Mixing two shifts', text: 'If a freed job goes into the list you are just working through, it is done in the same shift as the job it waited for. Collect the freed ones in a new list and swap the lists when the shift is over.', wrong: 'Does freed jobs in the same shift', shows: { n: 2, rules: [[0, 1]] } },
    { title: 'Forgetting to count the finished jobs', text: 'With a circle the list becomes empty too, only earlier. Without comparing the number of finished jobs with `n` you return the shifts of the part that was possible.', wrong: 'Does not notice a circle', shows: { n: 3, rules: [[1, 2], [2, 1]] } },
    { title: 'Being off by one', text: 'A chain of 4 jobs has only 3 arrows, but it needs 4 shifts. Begin with 1 for a job that waits for nothing, or count shifts and not steps between them.', wrong: 'Counts the arrows of the longest chain', shows: { n: 3, rules: [] } },
  ],
  questions: [
    { q: 'How do I get the plan and not only its length?', a: 'Keep the lists. The list you work through in round `k` is the plan for shift `k`. In the way with chains, group the jobs by their number.' },
    { q: 'What if only three jobs fit into a shift?', a: 'Then you have to choose, and the choice matters. For two places a fast method is known that always finds the best plan. For three or more nobody has found one yet. Good plans often take the jobs with the longest chain behind them first.' },
    { q: 'What if the jobs take different times?', a: 'Then add up times instead of counting shifts: a job ends at the latest end among its needs plus its own time. The counts tell you when it is ready to be worked out. The largest end is the answer.' },
    { q: 'Finding the longest way is said to be very hard. Why not here?', a: 'It is hard if there are circles, because you have to remember where you have been. Here the arrows lead forward only, so the best number of a job depends just on those before it, and each one is worked out once.' },
    { q: 'Which jobs may start later without harm?', a: 'Work out the latest possible shift too, going backwards from the end. If it is later than the earliest one, the job has room. Jobs where both are equal lie on a longest chain.' },
  ],
  related: ['order-tasks-by-what-they-need', 'does-the-order-break-a-rule', 'is-there-a-circle-of-arrows', 'walk-a-graph-in-rings'],
}
