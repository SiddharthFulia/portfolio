const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const jobs = (n) => (n === 1 ? '1 job' : `${n} jobs`)
const isOrder = (got, { n, rules }) => {
  const place = Array(n).fill(-1)
  got.forEach((job, i) => { place[job] = i })
  return got.length === n && !place.includes(-1) && rules.every(([before, after]) => place[before] < place[after])
}

export default {
  rank: 32,
  title: 'Order tasks by what they need first',
  known: ['topological sort', "Kahn's algorithm"],
  also: ['course schedule', 'dependency order', 'build order'],
  level: 'medium',
  tags: ['topological order', 'graph', 'queue', 'depth-first search'],
  topics: ['topological-sort', 'graph-traversal', 'graphs'],
  about: 'Some jobs have to be finished before others can start. Find an order that respects every rule, or say that none exists.',

  task: [
    'Somebody builds a wooden boat. There are `n` jobs, numbered from 0 to `n - 1`, and only one job is done at a time. A rule `[a, b]` says that job `a` has to be finished before job `b` can start.',
    'Return all jobs in an order that breaks no rule. If several orders are possible, any of them is right. If there is none, because some jobs wait for each other in a circle, return an empty list.',
  ],
  call: {
    name: 'orderJobs',
    takes: {
      n: { type: 'int', label: 'Jobs', min: 1, max: 50000, most: 8 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'int[]',
    valid({ n, rules }) {
      if (rules.some((r) => r.length !== 2)) return 'Each rule needs two jobs, such as [0, 3].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no job ${far}. With ${n} jobs the last one is ${n - 1}.`
      if (rules.some(([a, b]) => a === b)) return 'A rule needs two different jobs.'
    },
  },
  examples: [
    { in: { n: 6, rules: [[3, 0], [0, 1], [3, 4], [4, 1], [1, 5], [2, 0]] }, out: [2, 3, 0, 4, 1, 5], why: 'Jobs 2 and 3 need nothing. After them 0 and 4 are possible, then 1, and 5 comes last. 3, 4, 2, 0, 1, 5 would be right too.' },
    { in: { n: 4, rules: [[0, 1], [1, 2], [2, 3], [3, 1]] }, out: [], why: '1 has to come before 2, 2 before 3, and 3 before 1. None of the three can ever be the first.' },
    { in: { n: 3, rules: [[2, 1]] }, out: [0, 2, 1], why: 'No rule names job 0, but it has to be in the list as well. It may stand anywhere.' },
  ],
  limits: [
    { is: '1 to 50,000 jobs', so: 'Going through all rules again for every single job would be 2.5 billion steps.' },
    { is: '0 to 50,000 rules', so: 'Count, cross off, follow once: whatever you do with a rule, do it a fixed number of times.' },
    { is: 'The same rule may be there twice', met: ({ rules }) => new Set(rules.map(String)).size < rules.length },
  ],
  hints: [
    'Which jobs could be the very first one? What do they have in common?',
    'After a job is done, its rules are fulfilled. Which other jobs can that set free, and which ones surely not?',
    'Keep a number for each job: how many of its rules are still open. When does the number of a job have to be changed?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'a rule is an arrow: first this, later that', directed: true }, order: { type: 'row', label: 'one possible order', index: false } },
    *steps({ n, rules }) {
      const nodes = Array.from({ length: n }, (_, i) => i)
      const draw = (say, cells = [], tone = {}, paths = {}, marks = {}) => ({ say, graph: { nodes, edges: rules, tone, paths }, order: { cells, tone: marks } })
      yield draw(`There are ${n} jobs and ${rules.length} rules. Each rule is an arrow.`)
      yield draw('The arrow from 3 to 0 says: finish 3 before you start 0.', [], { pair: [3, 0] }, { pair: [[3, 0]] })
      yield draw('Job 0 needs 2 as well. It can start only after both of them.', [], { pair: [2, 3], now: [0] }, { pair: [[3, 0], [2, 0]] })
      yield draw('This order is not allowed: 5 comes before 1, but 1 has to be finished first.', [2, 3, 4, 5, 0, 1], { bad: [1, 5] }, { bad: [[1, 5]] }, { bad: [3, 5] })
      yield draw('Here every arrow leads from a job to one further to the right. That is what you are asked for.', [2, 3, 0, 4, 1, 5], { good: nodes }, { good: rules }, { good: nodes })
      yield draw('0 and 4 have nothing to do with each other. If they swap places, the order is still right.', [2, 3, 4, 0, 1, 5], { good: nodes, pair: [0, 4] }, { good: rules }, { good: nodes, pair: [2, 3] })
    },
  },
  cases: [
    { name: 'One job', in: { n: 1, rules: [] } },
    { name: 'No rules', in: { n: 4, rules: [] } },
    { name: 'A chain against the numbers', in: { n: 5, rules: [[1, 0], [2, 1], [3, 2], [4, 3]] } },
    { name: 'Two jobs wait for each other', in: { n: 2, rules: [[0, 1], [1, 0]] } },
    { name: 'The same rule twice', in: { n: 3, rules: [[2, 0], [2, 0], [0, 1]] } },
    { name: 'One needs all the others', in: { n: 6, rules: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] } },
    { name: 'A short and a long way to a job', in: { n: 5, rules: [[0, 4], [0, 1], [1, 2], [2, 3], [3, 4]] } },
    { name: 'A circle at the end of a chain', in: { n: 5, rules: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 2]] } },
    { name: 'One group has a circle', in: { n: 6, rules: [[0, 1], [1, 2], [3, 4], [4, 5], [5, 3]] } },
  ],
  large: [2000, 50000],
  random(r, n) {
    if (n) { const mix = r.shuffle(r.list(n, (i) => i)); return { n, rules: r.list(n, () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + 50))]] }) } }
    n = r.int(2, 7)
    const mix = r.shuffle(r.list(n, (i) => i)), rules = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (rules.length < 9 && r.chance(0.42)) rules.push([mix[a], mix[b]])
    if (n > 2 && r.chance(0.2)) { const [a, b] = r.shuffle(r.list(n, (i) => i)); rules.push([a, b]) }
    return { n, rules: r.shuffle(rules) }
  },
  worst: (n) => ({ n, rules: Array.from({ length: n }, (_, i) => (i ? [i, i - 1] : [n - 1, 0])) }),
  same: (got, want, input) => Array.isArray(got) && (got.length ? isOrder(got, input) : !want.length),

  approaches: [
    {
      id: 'look-again-and-again',
      name: 'Look for a free job again and again',
      time: 'O(n · (n + m))', space: 'O(n)',
      cost: 'With m rules: there are n rounds, one for each job. Every round goes through all rules and then through the jobs.',
      idea: [
        'Do it the way you would on paper. A job is blocked as long as some rule names an unfinished job before it. All others are free.',
        'In each round, go through the rules and mark the blocked jobs. Take the first job that is neither done nor blocked, write it down, and begin the next round. If every job that is left is blocked, there is no order.',
      ],
      right: 'A job is written down only when everything it needs stands in the list already, so no rule can be broken. It never matters which free job you take: the others stay free, because a finished job blocks nobody. And if all jobs that are left are blocked, each waits for another one of them, so none of them could ever go first.',
      use: 'For a handful of jobs, or to check a faster solution. It needs no lists of neighbours, only the rules as they come.',
      views: { graph: { type: 'graph', label: 'jobs and rules', directed: true }, order: { type: 'row', label: 'order so far', index: false } },
      *steps({ n, rules }) {
        const nodes = Array.from({ length: n }, (_, i) => i), done = Array(n).fill(false), order = []
        const draw = (at, say, tone = {}, fresh = []) => ({
          at, say,
          graph: { nodes, edges: rules, tone: { good: order, ...tone }, paths: { gone: rules.filter(([a]) => done[a]) } },
          order: { cells: order, tone: { good: order.map((_, i) => i), now: fresh } },
        })
        yield draw('begin', `No job is done yet. All ${n} have to get into the list.`)
        while (order.length < n) {
          const blocked = Array(n).fill(false)
          for (const [before, after] of rules) if (!done[before]) blocked[after] = true
          const closed = nodes.filter((i) => blocked[i]), free = nodes.filter((i) => !done[i] && !blocked[i])
          yield draw(closed.length ? ['look', 'block'] : 'look', closed.length ? `Round ${order.length + 1}: go through all rules. ${list(closed)} still ${closed.length === 1 ? 'needs' : 'need'} a job that is not done.` : `Round ${order.length + 1}: go through all rules. None of them blocks a job any more.`, { bad: closed, pair: free })
          if (!free.length) {
            yield draw('stuck', `Every job that is left is blocked, and always by another one that is left. So there is no order.`, { bad: closed })
            return []
          }
          const job = free[0]
          done[job] = true
          order.push(job)
          yield draw('take', free.length > 1 ? `${list(free)} are free. Take ${job}, the first of them. Its arrows no longer block anybody.` : `Only ${job} is free, so it comes next. Its arrows no longer block anybody.`, { bad: closed, now: [job] }, [order.length - 1])
        }
        yield draw('end', `All ${jobs(n)} are in the list, each after everything it needs.`)
        return order
      },
      code: {
        python: `
def order_jobs(n, rules):
    done = [False] * n                         #@ begin
    order = []                                 #@ begin

    while len(order) < n:
        blocked = [False] * n                  #@ look
        for before, after in rules:            #@ look
            if not done[before]:               #@ look
                blocked[after] = True          #@ block

        job = 0                                #@ take
        while job < n and (done[job] or blocked[job]):   #@ take
            job += 1                           #@ take
        if job == n:                           #@ stuck
            return []                          #@ stuck
        done[job] = True                       #@ take
        order.append(job)                      #@ take

    return order                               #@ end
`,
        js: `
function orderJobs(n, rules) {
  const done = Array(n).fill(false);           //@ begin
  const order = [];                            //@ begin

  while (order.length < n) {
    const blocked = Array(n).fill(false);      //@ look
    for (const [before, after] of rules) {     //@ look
      if (!done[before]) blocked[after] = true;   //@ look block
    }

    let job = 0;                               //@ take
    while (job < n && (done[job] || blocked[job])) job++;   //@ take
    if (job === n) return [];                  //@ stuck
    done[job] = true;                          //@ take
    order.push(job);                           //@ take
  }

  return order;                                //@ end
}
`,
        java: `
class Solution {
  static int[] orderJobs(int n, int[][] rules) {
    boolean[] done = new boolean[n];           //@ begin
    int[] order = new int[n];                  //@ begin
    int size = 0;                              //@ begin

    while (size < n) {
      boolean[] blocked = new boolean[n];      //@ look
      for (int[] rule : rules) {               //@ look
        if (!done[rule[0]]) blocked[rule[1]] = true;   //@ look block
      }

      int job = 0;                             //@ take
      while (job < n && (done[job] || blocked[job])) job++;   //@ take
      if (job == n) return new int[0];         //@ stuck
      done[job] = true;                        //@ take
      order[size++] = job;                     //@ take
    }

    return order;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> orderJobs(int n, const vector<vector<int>>& rules) {
  vector<bool> done(n, false);                 //@ begin
  vector<int> order;                           //@ begin

  while ((int)order.size() < n) {
    vector<bool> blocked(n, false);            //@ look
    for (const auto& rule : rules) {           //@ look
      if (!done[rule[0]]) blocked[rule[1]] = true;   //@ look block
    }

    int job = 0;                               //@ take
    while (job < n && (done[job] || blocked[job])) job++;   //@ take
    if (job == n) return {};                   //@ stuck
    done[job] = true;                          //@ take
    order.push_back(job);                      //@ take
  }

  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'count-open-needs',
      name: 'Count what each job still needs',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each job enters the queue once and leaves it once. Each of the m rules is counted once at the start and crossed off once.',
      idea: [
        'A job becomes free at one single moment: when the last job it needs is finished. So give each job a number, how many rules still hold it back.',
        'Jobs with the number 0 go into a queue. Take one out, write it down, and lower the number of every job that needs it. When a number drops to 0, that job joins the queue. If the queue runs empty too early, the remaining jobs wait for each other in a circle.',
      ],
      right: 'The number of a job is 0 exactly when all jobs before it are written down, because each rule is crossed off when its first job is done. So no job comes too early. If jobs are left at the end, each of them still needs another one that is left. Go from one to the next and you have to come back to one you passed: a circle.',
      use: 'The usual choice. The queue always shows what could be done right now, so several people could share the work.',
      views: { graph: { type: 'graph', label: 'jobs and rules', directed: true }, needs: { type: 'row', label: 'for each job: how many rules hold it back' }, free: { type: 'queue', label: 'free jobs' } },
      *steps({ n, rules }) {
        const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), nodes = later.map((_, i) => i), order = [], crossed = []
        for (const [before, after] of rules) { later[before].push(after); needs[after]++ }
        const free = nodes.filter((i) => !needs[i])
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say, vars: { order },
          graph: { nodes, edges: rules, tone: { good: order, pair: free, ...tone }, paths: { gone: crossed, ...paths } },
          needs: { cells: needs, tone: { good: order, pair: free, ...tone } }, free: { cells: free, tone: { pair: free.map((_, i) => i) } },
        })
        yield { ...draw('count', `Count for each job how many arrows end at it. So many rules hold it back. Job 0 gets the number ${needs[0]}.`, { pair: [] }), free: { cells: [] } }
        yield draw('free', free.length ? `${list(free)} ${free.length === 1 ? 'needs' : 'need'} nothing, so ${free.length === 1 ? 'it waits' : 'they wait'} in the queue of free jobs.` : 'No job has the number 0, so nothing can go into the queue.')
        while (free.length) {
          const job = free.shift()
          order.push(job)
          yield draw('take', `Take ${job} from the front of the queue and write it down. ${later[job].length ? 'Now look who was waiting for it.' : 'No other job was waiting for it.'}`, { now: [job] })
          for (const after of later[job]) {
            needs[after]--
            crossed.push([job, after])
            if (!needs[after]) free.push(after)
            yield draw(needs[after] ? 'cross' : ['cross', 'ready'], needs[after] ? `Cross off the arrow from ${job} to ${after}. ${needs[after] === 1 ? 'One more rule holds' : `${needs[after]} more rules hold`} ${after} back, so it has to wait.` : `Cross off the arrow from ${job} to ${after}. Nothing holds ${after} back any more, so it joins the queue.`, { now: [after] }, { now: [[job, after]] })
          }
        }
        const left = nodes.filter((i) => needs[i])
        yield draw('end', left.length ? `The queue is empty, but ${list(left)} still wait for each other. So there is no order.` : `The queue is empty and all ${jobs(n)} are written down.`, { bad: left })
        return left.length ? [] : order
      },
      code: {
        python: `
from collections import deque

def order_jobs(n, rules):
    later = [[] for _ in range(n)]             #@ count
    needs = [0] * n                            #@ count
    for before, after in rules:                #@ count
        later[before].append(after)            #@ count
        needs[after] += 1                      #@ count

    free = deque(job for job in range(n) if needs[job] == 0)   #@ free
    order = []
    while free:
        job = free.popleft()                   #@ take
        order.append(job)                      #@ take
        for after in later[job]:               #@ cross
            needs[after] -= 1                  #@ cross
            if needs[after] == 0:              #@ cross
                free.append(after)             #@ ready

    return order if len(order) == n else []    #@ end
`,
        js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []);   //@ count
  const needs = Array(n).fill(0);              //@ count
  for (const [before, after] of rules) {       //@ count
    later[before].push(after);                 //@ count
    needs[after]++;                            //@ count
  }

  const order = [];                            //@ free
  for (let job = 0; job < n; job++) {          //@ free
    if (needs[job] === 0) order.push(job);     //@ free
  }
  // What stands behind \`next\` is the queue.
  for (let next = 0; next < order.length; next++) {
    const job = order[next];                   //@ take
    for (const after of later[job]) {          //@ cross
      needs[after]--;                          //@ cross
      if (needs[after] === 0) order.push(after);   //@ cross ready
    }
  }

  return order.length === n ? order : [];      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] orderJobs(int n, int[][] rules) {
    List<List<Integer>> later = new ArrayList<>();   //@ count
    for (int i = 0; i < n; i++) later.add(new ArrayList<>());   //@ count
    int[] needs = new int[n];                  //@ count
    for (int[] rule : rules) {                 //@ count
      later.get(rule[0]).add(rule[1]);         //@ count
      needs[rule[1]]++;                        //@ count
    }

    Deque<Integer> free = new ArrayDeque<>();  //@ free
    for (int job = 0; job < n; job++) {        //@ free
      if (needs[job] == 0) free.add(job);      //@ free
    }
    int[] order = new int[n];
    int size = 0;
    while (!free.isEmpty()) {
      int job = free.poll();                   //@ take
      order[size++] = job;                     //@ take
      for (int after : later.get(job)) {       //@ cross
        needs[after]--;                        //@ cross
        if (needs[after] == 0) free.add(after);   //@ cross ready
      }
    }

    return size == n ? order : new int[0];     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> orderJobs(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> later(n);                //@ count
  vector<int> needs(n, 0);                     //@ count
  for (const auto& rule : rules) {             //@ count
    later[rule[0]].push_back(rule[1]);         //@ count
    needs[rule[1]]++;                          //@ count
  }

  queue<int> free;                             //@ free
  for (int job = 0; job < n; job++) {          //@ free
    if (needs[job] == 0) free.push(job);       //@ free
  }
  vector<int> order;
  while (!free.empty()) {
    int job = free.front();                    //@ take
    free.pop();                                //@ take
    order.push_back(job);                      //@ take
    for (int after : later[job]) {             //@ cross
      needs[after]--;                          //@ cross
      if (needs[after] == 0) free.push(after); //@ cross ready
    }
  }

  if ((int)order.size() < n) return {};        //@ end
  return order;                                //@ end
}
`,
      },
    },
    {
      id: 'write-down-on-the-way-back',
      name: 'Follow the arrows, write down on the way back',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each job is entered once and left once, and each of the m rules is followed once.',
      idea: [
        'Turn the question round: which job may stand last? One that nobody waits for any more. So follow the arrows from any job as far as they go. Where they end, write that job down and step back.',
        'A job is written down when all jobs behind its arrows are written down. The list therefore grows from the end of the order to its beginning, and has to be reversed at the very end.',
        'A stack holds the way you came. An arrow that leads back to a job on this way closes a circle, and then there is no order.',
      ],
      right: 'Take any rule from a to b. When a is written down, b is there already: the walk either came to b from a, or b was finished before. The third possibility, that b is still open on the way, is a circle and ends the search. So in the list b always comes before a, and after reversing it a comes before b.',
      use: 'When you walk through the graph anyway, or only need the jobs that lead to one goal: start there and follow the rules backwards.',
      views: { graph: { type: 'graph', label: 'jobs and rules', directed: true }, path: { type: 'stack', label: 'the way you came' }, order: { type: 'row', label: 'written down', index: false } },
      *steps({ n, rules }) {
        const later = Array.from({ length: n }, () => []), state = Array(n).fill('new'), nodes = later.map((_, i) => i), order = [], path = [], used = []
        for (const [before, after] of rules) later[before].push(after)
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say,
          graph: { nodes, edges: rules, tone: { good: order, pair: path, ...tone }, paths: { gone: used, pair: path.slice(1).map((b, i) => [path[i], b]), ...paths } },
          path: { cells: path, tone: { pair: path.map((_, i) => i) } }, order: { cells: order, tone: { good: order.map((_, i) => i) } },
        })
        yield draw('begin', 'Write down for each job where its arrows lead. No job has been visited.')
        for (const start of nodes) {
          if (state[start] !== 'new') continue
          state[start] = 'open'
          path.push(start)
          yield draw('start', order.length ? `${start} was not visited yet. Begin a new way there.` : `Begin at ${start}. Where you begin does not matter.`, { now: [start] })
          while (path.length) {
            const job = path.at(-1)
            if (!later[job].length) {
              path.pop()
              state[job] = 'done'
              order.push(job)
              yield draw('back', used.some(([a]) => a === job) ? `All arrows from ${job} are followed, so whoever needs ${job} is written down already. Write down ${job} and step back.` : `No arrow leaves ${job}, so nobody waits for it. Write it down and step back.`, { now: [job] })
              continue
            }
            const after = later[job].pop()
            used.push([job, after])
            if (state[after] === 'open') {
              yield draw('circle', `The arrow from ${job} leads to ${after}, and ${after} is on the way you came. That is a circle, so there is no order.`, { bad: path.slice(path.indexOf(after)) }, { bad: [[job, after]] })
              return []
            }
            if (state[after] === 'done') { yield draw('next', `The arrow from ${job} leads to ${after}. It is written down already, so there is nothing to do.`, { now: [job] }, { now: [[job, after]] }); continue }
            state[after] = 'open'
            path.push(after)
            yield draw(['next', 'go'], `Follow the arrow from ${job} to ${after}. Job ${after} is new, so go on from there.`, { now: [after] })
          }
        }
        order.reverse()
        yield { ...draw('end', 'Everything was written down with the last job first. Now the list is turned round, and it reads from the first job to the last.'), order: { cells: order, tone: { good: nodes } } }
        return order
      },
      code: {
        python: `
def order_jobs(n, rules):
    later = [[] for _ in range(n)]             #@ begin
    for before, after in rules:                #@ begin
        later[before].append(after)            #@ begin

    state = ["new"] * n                        #@ begin
    order = []
    for start in range(n):
        if state[start] != "new":
            continue
        state[start] = "open"                  #@ start
        path = [start]                         #@ start
        while path:
            job = path[-1]
            if not later[job]:
                path.pop()                     #@ back
                state[job] = "done"            #@ back
                order.append(job)              #@ back
                continue
            after = later[job].pop()           #@ next
            if state[after] == "open":         #@ circle
                return []                      #@ circle
            if state[after] == "new":
                state[after] = "open"          #@ go
                path.append(after)             #@ go

    order.reverse()                            #@ end
    return order                               #@ end
`,
        js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []);   //@ begin
  for (const [before, after] of rules) later[before].push(after);   //@ begin

  const state = Array(n).fill("new");          //@ begin
  const order = [];
  for (let start = 0; start < n; start++) {
    if (state[start] !== "new") continue;
    state[start] = "open";                     //@ start
    const path = [start];                      //@ start
    while (path.length > 0) {
      const job = path[path.length - 1];
      if (later[job].length === 0) {
        path.pop();                            //@ back
        state[job] = "done";                   //@ back
        order.push(job);                       //@ back
        continue;
      }
      const after = later[job].pop();          //@ next
      if (state[after] === "open") return [];  //@ circle
      if (state[after] === "new") {
        state[after] = "open";                 //@ go
        path.push(after);                      //@ go
      }
    }
  }

  return order.reverse();                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int NEW = 0, OPEN = 1, DONE = 2;

  static int[] orderJobs(int n, int[][] rules) {
    List<Deque<Integer>> later = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) later.add(new ArrayDeque<>());   //@ begin
    for (int[] rule : rules) later.get(rule[0]).push(rule[1]);   //@ begin

    int[] state = new int[n];                  //@ begin
    int[] order = new int[n];
    int place = n;
    for (int start = 0; start < n; start++) {
      if (state[start] != NEW) continue;
      state[start] = OPEN;                     //@ start
      Deque<Integer> path = new ArrayDeque<>();   //@ start
      path.push(start);                        //@ start
      while (!path.isEmpty()) {
        int job = path.peek();
        if (later.get(job).isEmpty()) {
          path.pop();                          //@ back
          state[job] = DONE;                   //@ back
          order[--place] = job;                //@ back
          continue;
        }
        int after = later.get(job).pop();      //@ next
        if (state[after] == OPEN) return new int[0];   //@ circle
        if (state[after] == NEW) {
          state[after] = OPEN;                 //@ go
          path.push(after);                    //@ go
        }
      }
    }

    return order;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

enum State { NEW, OPEN, DONE };

vector<int> orderJobs(int n, const vector<vector<int>>& rules) {
  vector<vector<int>> later(n);                //@ begin
  for (const auto& rule : rules) later[rule[0]].push_back(rule[1]);   //@ begin

  vector<State> state(n, NEW);                 //@ begin
  vector<int> order;
  for (int start = 0; start < n; start++) {
    if (state[start] != NEW) continue;
    state[start] = OPEN;                       //@ start
    vector<int> path{start};                   //@ start
    while (!path.empty()) {
      int job = path.back();
      if (later[job].empty()) {
        path.pop_back();                       //@ back
        state[job] = DONE;                     //@ back
        order.push_back(job);                  //@ back
        continue;
      }
      int after = later[job].back();           //@ next
      later[job].pop_back();                   //@ next
      if (state[after] == OPEN) return {};     //@ circle
      if (state[after] == NEW) {
        state[after] = OPEN;                   //@ go
        path.push_back(after);                 //@ go
      }
    }
  }

  reverse(order.begin(), order.end());         //@ end
  return order;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes a job down when it is reached, not when it is left',
      js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []), seen = Array(n).fill(0), order = [];
  let circle = false;
  for (const [a, b] of rules) later[a].push(b);
  const visit = (job) => {
    seen[job] = 1;
    order.push(job);
    for (const next of later[job]) { if (seen[next] === 1) circle = true; else if (!seen[next]) visit(next); }
    seen[job] = 2;
  };
  for (let job = 0; job < n; job++) if (!seen[job]) visit(job);
  return circle ? [] : order;
}
`,
    },
    {
      name: 'Returns the jobs it could place when a circle stops it',
      js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  for (let job = 0; job < n; job++) if (!needs[job]) order.push(job);
  for (const job of order) for (const next of later[job]) if (--needs[next] === 0) order.push(next);
  return order;
}
`,
    },
    {
      name: 'Sorts the jobs by the number of rules in front of them',
      js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), queue = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  const open = [...needs];
  for (let job = 0; job < n; job++) if (!open[job]) queue.push(job);
  for (const job of queue) for (const next of later[job]) if (--open[next] === 0) queue.push(next);
  if (queue.length < n) return [];
  return [...needs.keys()].sort((a, b) => needs[a] - needs[b]);
}
`,
    },
    {
      name: 'Frees a job as soon as one of its needs is done',
      js: `
function orderJobs(n, rules) {
  const later = Array.from({ length: n }, () => []), needs = Array(n).fill(0), order = [];
  for (const [a, b] of rules) { later[a].push(b); needs[b]++; }
  const seen = needs.map((x) => x === 0);
  for (let job = 0; job < n; job++) if (seen[job]) order.push(job);
  for (const job of order) for (const next of later[job]) if (!seen[next]) { seen[next] = true; order.push(next); }
  return order.length === n ? order : [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing a job down when you reach it', text: 'On a walk along the arrows you may come to a job over a short way, although a longer way to it has not been walked. Write it down when you leave it, and reverse the list.', wrong: 'Writes a job down when it is reached, not when it is left', shows: { n: 3, rules: [[0, 2], [1, 2]] } },
    { title: 'Not noticing the circle', text: 'With a circle the queue runs empty early, and the list then holds only some of the jobs. Compare its length with `n` before you return it.', wrong: 'Returns the jobs it could place when a circle stops it', shows: { n: 3, rules: [[0, 1], [1, 2], [2, 1]] } },
    { title: 'Sorting by the number of needs', text: 'A job with a single rule can still stand far back, if the job it needs has to wait itself. The count only helps when it is lowered step by step.', wrong: 'Sorts the jobs by the number of rules in front of them', shows: { n: 4, rules: [[1, 0], [2, 0], [0, 3]] } },
    { title: 'Freeing a job too early', text: 'When one of its needs is done, a job may still wait for others. Only when its number has come down to 0 does it go into the queue.', wrong: 'Frees a job as soon as one of its needs is done', shows: { n: 4, rules: [[0, 1], [0, 2], [2, 3], [3, 1]] } },
  ],
  questions: [
    { q: 'What is a topological sort?', a: 'An order of the points of a graph in which every arrow leads from an earlier point to a later one. It exists exactly when the arrows form no circle. The word sort is a little misleading: there are often many right orders.' },
    { q: 'How do I get the smallest order by number?', a: 'Use a heap instead of the queue and always take the free job with the smallest number. Each step then costs O(log n), and the result is the first of all right orders in the dictionary sense.' },
    { q: 'How can I tell whether there is only one order?', a: 'Look at the queue. If there are ever two jobs in it at the same time, they may swap places, so there is more than one order. If it never holds more than one, the order is forced.' },
    { q: 'Should I count needs or follow the arrows?', a: 'Both take the same time. Counting shows at each moment what is possible right now. Following the arrows is handy when you only want the part that belongs to one goal.' },
    { q: 'Where is this used?', a: 'Wherever things build on each other: tools that compile a program, sheets that work out their cells, the installation of packages, or the plan of a building site.' },
  ],
  related: ['fewest-rounds-for-all-tasks', 'does-the-order-break-a-rule', 'is-there-a-circle-of-arrows', 'neighbour-lists-from-links'],
}
