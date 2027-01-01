const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
const field = ([r, c]) => `(${r}, ${c})`
const fields = (n) => `${n} ${n === 1 ? 'field' : 'fields'}`

// The part of the yard that has to be drawn: up to the last row and column with a job.
const yardOf = (jobs) => {
  const rows = Math.max(2, ...jobs.map((j) => j[0] + 1)), cols = Math.max(3, ...jobs.map((j) => j[1] + 1))
  return { top: range(0, cols), left: range(0, rows), put: (cells) => range(0, rows).map((r) => range(0, cols).map((c) => cells.get(`${r} ${c}`) ?? '')) }
}
const numbers = (jobs, upTo = jobs.length) => {
  const cells = new Map()
  jobs.slice(0, upTo).forEach((j, i) => { const key = j.join(' '); cells.set(key, cells.has(key) ? `${cells.get(key)},${i + 1}` : `${i + 1}`) })
  return cells
}
const routes = (jobs, split) => ['A', 'B'].map((who) => jobs.filter((_, i) => split[i] === who))
const hops = (route) => route.slice(1).map((j, i) => [route[i], j]).filter(([a, b]) => way(a, b) > 0)

export default {
  rank: 19019,
  title: 'Two cranes work off a list',
  also: ['two servers problem offline', 'minimum distance with two fingers', 'serve requests with two workers'],
  level: 'hard',
  sections: ['dp-grids'],
  parts: { 'dp-sequences': 'house-robber' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'The jobs in a container yard have a fixed order, and two cranes share them. Who goes where, so that both together drive least?',

  task: [
    'A container yard has ten rows with ten fields each, and two cranes work there. `jobs` is the list for today: for each job the row and the column of its field, both counted from 0. The jobs have to be done one after the other in exactly this order. For each one you choose which of the two cranes drives there.',
    'Cranes drive only along rows and columns. From (2, 1) to (4, 0) it is 2 + 1 = 3 fields. Each crane stays where its last job was. Before the first job you may place both wherever you like, so the first job of each crane costs nothing. The two never get in each other’s way, and both may stand on one field.',
    'Return the smallest number of fields that the two cranes drive together.',
  ],
  call: {
    name: 'leastDriving',
    takes: { jobs: { type: 'int[][]', label: 'Row and column of each job', min: 0, max: 9, least: 1, upTo: 50000, most: 9 } },
    gives: 'int',
    valid: ({ jobs }) => (jobs.every((j) => j.length === 2) ? undefined : 'Each job needs two numbers, a row and a column.'),
  },
  examples: [
    { in: { jobs: [[2, 4], [3, 5], [2, 0], [3, 0], [1, 4], [0, 5]] }, out: 8, why: 'One crane takes the jobs 1, 2, 5 and 6 on the right and drives 2 + 3 + 2. The other one takes 3 and 4 on the left and drives 1.' },
    { in: { jobs: [[9, 0], [0, 9], [5, 7]] }, out: 7, why: 'The first two jobs cost nothing, one for each crane. To (5, 7) the crane at (0, 9) drives 5 + 2 = 7. The other one would drive 4 + 7 = 11.' },
    { in: { jobs: [[7, 2], [7, 2], [7, 2]] }, out: 0, why: 'All jobs lie on one field. Whoever stands there stays.' },
  ],
  limits: [
    { is: '1 to 50,000 jobs', so: 'With each job the number of ways to share them doubles. Comparing each job with all earlier ones makes 1,250 million steps, and that is too slow as well.' },
    { is: 'Rows and columns from 0 to 9', so: 'There are only 100 fields. However long the list gets, a crane can stand on no more than these.' },
  ],
  hints: [
    'Right after a job you know where one of the cranes stands. What else do you need to know to go on?',
    'The place of the other crane. For each place it could be at, keep only the least driving so far.',
    'For the next job there are two cases: the crane at the last job drives on, and the other one stays. Or the other one drives, and then the waiting crane is the one at the last job.',
  ],
  asks: {
    views: { yard: { type: 'grid', label: 'number of the job on each field' } },
    *steps({ jobs }) {
      const { top, left, put } = yardOf(jobs), rows = put(numbers(jobs))
      const draw = (say, tone = {}, arrows = []) => ({ say, yard: { rows, top, left, tone, arrows } })
      yield draw('Six jobs on the yard. They have to be done in the order of their numbers.')
      yield draw('One crane alone drives 2 + 6 + 1 + 6 + 2 = 17 fields.', { now: jobs }, hops(jobs))
      yield draw('Two cranes. Always sending the nearer one costs 10: job 2 then belongs to the second crane, for nothing.', { now: [jobs[0], jobs[2], jobs[3]], pair: [jobs[1], jobs[4], jobs[5]] }, [...hops([jobs[0], jobs[2], jobs[3]]), ...hops([jobs[1], jobs[4], jobs[5]])])
      const [a, b] = routes(jobs, 'AABBAA')
      yield draw('Better: one crane stays on the right with 2 + 3 + 2, the other one on the left with 1. Return 8.', { now: a, pair: b }, [...hops(a), ...hops(b)])
    },
  },
  hidden: [
    { name: 'One job', in: { jobs: [[4, 4]] }, breaks: 'A start in a corner of the yard. The crane is placed at the job at once, so the answer is 0.' },
    { name: 'Two jobs far apart', in: { jobs: [[0, 0], [9, 9]] }, breaks: 'Placing only one crane for free. The second one has a first job too, and it costs nothing.', catches: ['Only one crane works', 'The second crane starts at the first job'] },
    { name: 'The nearer one is wrong', in: { jobs: [[0, 0], [0, 5], [0, 3], [0, 5], [0, 3]] }, breaks: 'Sending the nearer crane each time. It drives back and forth between column 5 and 3 for 6 in all, and the other one could come once for 3.', catches: ['Sends the nearer crane'] },
    { name: 'One crane takes two jobs in a row', in: { jobs: [[1, 1], [1, 2], [8, 8], [8, 9]] }, breaks: 'Cranes that take turns. Here each one does two jobs one after the other, and together they drive 2 fields.', catches: ['The cranes take turns', 'Only one crane works'] },
    { name: 'Across the corner', in: { jobs: [[0, 0], [9, 0], [3, 3]] }, breaks: 'Counting a slanted way as one move for a row and a column together. From (0, 0) to (3, 3) a crane drives 6 fields and not 3.', catches: ['Drives across the corner'] },
    { name: 'Fourteen jobs', make: (r) => ({ jobs: range(0, 14).map(() => r.ints(2, 0, 9)) }), breaks: 'Small mistakes that only add up over many jobs, such as a waiting crane that is remembered at the wrong field.', catches: ['Sends the nearer crane', 'The cranes take turns', 'The second crane starts at the first job'] },
    { name: 'Two thousand jobs', size: 2000, make: 'random', breaks: 'Trying every way to share the jobs. The number of ways has 603 digits.', catches: ['every-split', 'Sends the nearer crane'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Comparing each job with all earlier ones. That makes 1,250 million steps, and there are only 100 fields.', catches: ['every-split', 'last-job'] },
    { name: 'Largest size, from corner to corner', size: 50000, make: (r, n) => ({ jobs: range(0, n).map((i) => [[0, 0], [9, 9], [0, 9]][i % 3]) }), want: ({ jobs }) => Math.max(0, jobs.length - 2 - Math.floor((jobs.length - 1) / 3)) * 9, breaks: 'Hoping that two cranes never have to move for long. With three corners one of them has to drive 9 fields for two jobs out of three.',
 catches: ['every-split', 'last-job', 'Only one crane works'] },
    { name: 'Largest size, two places', size: 50000, make: (r, n) => ({ jobs: range(0, n).map(() => (r.int(0, 1) ? [9, 9] : [0, 0])) }), want: () => 0, breaks: 'Cranes that take turns. The jobs jump between two corners by chance, and one crane in each corner never has to drive.', catches: ['every-split', 'last-job', 'The cranes take turns', 'Only one crane works'] },
  ],
  random: (r, n = null) => ({ jobs: range(0, n ?? r.int(1, 8)).map(() => (n ? r.ints(2, 0, 9) : r.ints(2, 0, 4))) }),
  worst: (n) => ({ jobs: range(0, n).map((i) => [(i * 7) % 10, (i * 3 + (i >> 3)) % 10]) }),

  approaches: [
    {
      id: 'every-split',
      name: 'Try every way to share the jobs',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Two choices for each job. 20 jobs make a million ways, 40 jobs a million times as many.',
      idea: [
        'Go through the list. For each job try both cranes: this one drives there or that one, and then the rest of the list. Take the cheaper of the two.',
        'What you hand on is the next job and the places of both cranes. A crane that has not worked yet has no place, and its first way costs nothing.',
      ],
      right: 'Every way to share the jobs is a row of such choices, and all of them are tried. What the rest of the list costs depends only on where the two cranes stand now, so adding it to the way just driven gives the whole price.',
      use: 'For up to 20 jobs, and to check the faster ways.',
      views: { yard: { type: 'grid', label: 'best way to share the jobs so far' } },
      *steps({ jobs }) {
        const n = jobs.length, { top, left, put } = yardOf(jobs), rows = put(numbers(jobs))
        const draw = (at, say, vars, split) => {
          const [a, b] = split ? routes(jobs, split) : [[], []]
          return { at, say, vars, yard: { rows, top, left, tone: { now: a, pair: b }, arrows: [...hops(a), ...hops(b)] } }
        }
        const list = (split, who) => range(0, n).filter((i) => split[i] === who).map((i) => i + 1).join(', ')
        yield draw('over', `${n === 1 ? '1 job' : `${n} jobs`} and two cranes: ${2 ** n} ways to share them. Try them all.`, {})
        let best = Infinity, kept = '', since = 0
        for (let code = 0; code < 2 ** n; code++) {
          const split = range(0, n).map((i) => ((code >> (n - 1 - i)) & 1 ? 'B' : 'A')).join('')
          const [a, b] = routes(jobs, split).map((route) => route.slice(1).reduce((s, j, i) => s + way(route[i], j), 0))
          if (a + b >= best) { since++; continue }
          const first = best === Infinity
          best = a + b; kept = split
          yield draw(['drive', 'share'], `${first ? '' : `${since ? `${since} more ${since === 1 ? 'was' : 'were'} no better. ` : ''}Now `}${first ? 'O' : 'o'}ne crane takes ${list(split, 'A') || 'nothing'}, the other one ${list(split, 'B') || 'nothing'}: ${a} + ${b} = ${best}.`, { best }, split)
          since = 0
        }
        yield draw('end', `All ${2 ** n} ways are tried. The best one costs ${fields(best)}.`, { best }, kept)
        return best
      },
      code: {
        python: `
def least_driving(jobs):
    def way(a, b):
        return abs(a[0] - b[0]) + abs(a[1] - b[1]) if a else 0  #@ drive

    def rest(i, one, two):
        if i == len(jobs):
            return 0                                   #@ over
        job = jobs[i]
        best = min(                                    #@ share
            way(one, job) + rest(i + 1, job, two),     #@ share
            way(two, job) + rest(i + 1, one, job),     #@ share
        )
        return best

    return rest(0, None, None)                         #@ end
`,
        js: `
function leastDriving(jobs) {
  const way = (a, b) => (a ? Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) : 0);  //@ drive

  function rest(i, one, two) {
    if (i === jobs.length) return 0;                   //@ over
    const job = jobs[i];
    const best = Math.min(                             //@ share
      way(one, job) + rest(i + 1, job, two),           //@ share
      way(two, job) + rest(i + 1, one, job),           //@ share
    );
    return best;
  }

  return rest(0, null, null);                          //@ end
}
`,
        java: `
class Solution {
  static int leastDriving(int[][] jobs) {
    return rest(jobs, 0, null, null);                  //@ end
  }

  static int way(int[] a, int[] b) {
    if (a == null) return 0;
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);  //@ drive
  }

  static int rest(int[][] jobs, int i, int[] one, int[] two) {
    if (i == jobs.length) return 0;                    //@ over
    int[] job = jobs[i];
    int best = Math.min(                               //@ share
        way(one, job) + rest(jobs, i + 1, job, two),   //@ share
        way(two, job) + rest(jobs, i + 1, one, job));  //@ share
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

using Jobs = vector<vector<int>>;

int way(const Jobs& jobs, int a, int b) {
  if (a < 0) return 0;
  return abs(jobs[a][0] - jobs[b][0]) + abs(jobs[a][1] - jobs[b][1]);  //@ drive
}

// one and two are the last jobs of the cranes, -1 for none.
int rest(const Jobs& jobs, int i, int one, int two) {
  if (i == (int)jobs.size()) return 0;                 //@ over
  int best = min(way(jobs, one, i) + rest(jobs, i + 1, i, two),  //@ share
                 way(jobs, two, i) + rest(jobs, i + 1, one, i));  //@ share
  return best;
}

int leastDriving(vector<vector<int>> jobs) {
  return rest(jobs, 0, -1, -1);                        //@ end
}
`,
      },
    },
    {
      id: 'last-job',
      name: 'Remember the last job of the waiting crane',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For job number i there are i cases. 2,000 jobs make 2 million and are done at once, but 50,000 jobs make 1,250 million, and that is too slow in every language.',
      idea: [
        'One crane surely stands at the job that was done last. The other one waits at an earlier job, or it has not worked yet. So one number for each earlier job is enough: the least driving so far if the other crane waits there.',
        'Then comes the next job. Either the crane at the last job drives on. The waiting one stays where it is, so every number grows by this way. Or the waiting crane comes: take its number, add its way, and look for the smallest sum. After that the crane at the last job is the one that waits.',
      ],
      right: 'After each job the numbers cover all cases, since one crane is at this job and the other one must be at an earlier job or unused. Of all ways that lead to the same two places only the cheapest matters, because from there on all of them can go on in the same way. Each step tries both cranes, and nothing else can happen.',
      use: 'When the places are not limited to a few, for example jobs anywhere on a map.',
      views: { waits: { type: 'grid', label: 'least driving if the other crane waits at job' } },
      *steps({ jobs }) {
        const n = jobs.length, none = Infinity
        let free = 0
        const waits = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, waits: { rows: [[...range(0, n).map((i) => waits[i] ?? ''), free]], top: [...range(1, n + 1), 'none'], left: ['cost'], tone, arrows } })
        yield draw('first', 'Job 1 costs nothing. The other crane has not worked yet.', {}, { now: [[0, n]] })
        for (let i = 1; i < n; i++) {
          const on = way(jobs[i - 1], jobs[i])
          let come = free, from = n
          for (let j = 0; j < i - 1; j++) if (waits[j] + way(jobs[j], jobs[i]) < come) { come = waits[j] + way(jobs[j], jobs[i]); from = j }
          for (let j = 0; j < i - 1; j++) waits[j] += on
          free += on
          waits.push(come)
          const who = from === n ? 'the other one takes it as its first job' : `the other one comes from job ${from + 1}`
          yield draw(['stay', 'swap'], `Job ${i + 1}. The same crane drives on for ${on}. Or ${who}, ${come} in all, and then job ${i} is where one waits.`, { on, come }, { now: [...range(0, i - 1).map((j) => [0, j]), [0, n]], good: [[0, i - 1]] })
        }
        const best = Math.min(free, ...waits, none), at = waits.indexOf(best)
        yield draw('end', `The smallest number in the row is ${best}. Return it.`, {}, { good: [[0, at < 0 ? n : at]] })
        return best
      },
      code: {
        python: `
def least_driving(jobs):
    waits = []            # waits[j]: the other crane is at job j
    free = 0              # the other crane has not worked yet #@ first
    for i in range(1, len(jobs)):
        r, c = jobs[i]
        on = abs(jobs[i - 1][0] - r) + abs(jobs[i - 1][1] - c)
        come = free
        for (a, b), cost in zip(jobs, waits):
            come = min(come, cost + abs(a - r) + abs(b - c))
        waits = [cost + on for cost in waits]          #@ stay
        free += on                                     #@ stay
        waits.append(come)                             #@ swap
    return min([free] + waits)                         #@ end
`,
        js: `
function leastDriving(jobs) {
  const n = jobs.length;
  const rows = Int32Array.from(jobs, (job) => job[0]);
  const cols = Int32Array.from(jobs, (job) => job[1]);
  const waits = new Int32Array(n);    // waits[j]: the other crane is at job j
  let free = 0;                       // the other crane has not worked yet //@ first
  for (let i = 1; i < n; i++) {
    const r = rows[i], c = cols[i];
    const on = Math.abs(rows[i - 1] - r) + Math.abs(cols[i - 1] - c);
    let come = free;
    for (let j = 0; j < i - 1; j++) {
      const cost = waits[j] + Math.abs(rows[j] - r) + Math.abs(cols[j] - c);
      if (cost < come) come = cost;
      waits[j] += on;                                  //@ stay
    }
    free += on;                                        //@ stay
    waits[i - 1] = come;                               //@ swap
  }
  let best = free;                                     //@ end
  for (let j = 0; j < n - 1; j++) best = Math.min(best, waits[j]);  //@ end
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static int leastDriving(int[][] jobs) {
    int n = jobs.length;
    int[] waits = new int[n];   // waits[j]: the other crane is at job j
    int free = 0;               // the other crane has not worked yet //@ first
    for (int i = 1; i < n; i++) {
      int r = jobs[i][0], c = jobs[i][1];
      int on = Math.abs(jobs[i - 1][0] - r) + Math.abs(jobs[i - 1][1] - c);
      int come = free;
      for (int j = 0; j < i - 1; j++) {
        int cost = waits[j] + Math.abs(jobs[j][0] - r) + Math.abs(jobs[j][1] - c);
        come = Math.min(come, cost);
        waits[j] += on;                                //@ stay
      }
      free += on;                                      //@ stay
      waits[i - 1] = come;                             //@ swap
    }
    int best = free;                                   //@ end
    for (int j = 0; j < n - 1; j++) best = Math.min(best, waits[j]);  //@ end
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int leastDriving(vector<vector<int>> jobs) {
  int n = jobs.size();
  vector<int> waits(n);   // waits[j]: the other crane is at job j
  int free = 0;         // the other crane has not worked yet //@ first
  for (int i = 1; i < n; i++) {
    int r = jobs[i][0], c = jobs[i][1];
    int on = abs(jobs[i - 1][0] - r) + abs(jobs[i - 1][1] - c);
    int come = free;
    for (int j = 0; j < i - 1; j++) {
      come = min(come, waits[j] + abs(jobs[j][0] - r) + abs(jobs[j][1] - c));
      waits[j] += on;                                  //@ stay
    }
    free += on;                                      //@ stay
    waits[i - 1] = come;                               //@ swap
  }
  int best = free;                                   //@ end
  for (int j = 0; j < n - 1; j++) best = min(best, waits[j]);  //@ end
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'waiting-field',
      name: 'Remember the field of the waiting crane',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most 101 places for each job: the 100 fields, and “not used yet”. 50,000 jobs take 5 million steps.',
      idea: [
        'It makes no difference at which job the other crane waits. Only its field counts, and there are just 100 of them. Two jobs on the same field share one number, the smaller one.',
        'So keep a table of the yard. On each field stands the least driving so far if the other crane waits there. A field where no job has been yet stays empty.',
        'For the next job all numbers grow by the way from the last job. Then the field of the last job gets a second chance: the waiting crane may have come instead, and the other one waits here now.',
      ],
      right: 'All the ways that leave one crane at the last job and the other one on the same field have the same future. So the smallest number per field is enough. Both choices for the next job are in the table: every old entry with the crane that drives on, and one new entry for the crane that came. The new entry can be larger than what the field has already, for example after two jobs on one field, and then the smaller one stays.',
      use: 'Whenever many steps lead through few places. Ask what the future depends on, and make the table as small as that.',
      views: { yard: { type: 'grid', label: 'least driving if the other crane waits here' } },
      *steps({ jobs }) {
        const n = jobs.length, { top, left, put } = yardOf(jobs), waits = new Map()
        let free = 0
        const show = (at, say, vars, now, tone = {}, arrows = []) => ({ at, say, vars, yard: { rows: put(waits), top, left, tone: { ...(now && { now: [now] }), ...tone }, arrows } })
        yield show('first', `Job 1 on ${field(jobs[0])} costs nothing. The other crane is still unused, so no field has a number.`, { free: 0 }, jobs[0])
        for (let i = 1; i < n; i++) {
          const last = jobs[i - 1], job = jobs[i], on = way(last, job)
          let come = free, from = null
          for (const [key, cost] of waits) { const at = key.split(' ').map(Number); if (cost + way(at, job) < come) { come = cost + way(at, job); from = at } }
          for (const [key, cost] of waits) waits.set(key, cost + on)
          free += on
          const here = last.join(' '), old = waits.get(here) ?? Infinity
          waits.set(here, Math.min(old, come))
          const say = `Job ${i + 1} on ${field(job)}: ${on} more if the same crane drives${waits.size > 1 ? ', so the numbers grow' : ''}. ${from ? `From ${field(from)} the other one makes it ${come}` : 'An unused one makes it 0 more'}, and then ${field(last)} waits${old <= come ? `, but ${old} there is ${old === come ? 'as good' : 'better'}` : ''}.`
          yield show(['stay', 'swap'], from ? say : say.replace('makes it 0 more', `makes it ${come}`), { on, come, free }, job, { good: [last].filter((l) => l.join() !== job.join()) })
        }
        let best = free, spot = null
        for (const [key, cost] of waits) if (cost < best) { best = cost; spot = key.split(' ').map(Number) }
        yield show('end', `The smallest number is ${best}${spot ? `: one crane ends at ${field(jobs[n - 1])} and the other one at ${field(spot)}` : ''}. Return ${best}.`, { free }, jobs[n - 1], spot ? { good: [spot] } : {})
        return best
      },
      code: {
        python: `
from operator import add

def least_driving(jobs):
    fields = [(r, c) for r in range(10) for c in range(10)]
    way = {(r, c): [abs(a - r) + abs(b - c) for a, b in fields] for r, c in fields}
    waits = [10 ** 9] * 100        # the other crane is on this field
    free = 0                       # the other crane has not worked yet #@ first
    last = jobs[0][0] * 10 + jobs[0][1]
    for r, c in jobs[1:]:
        ways = way[r, c]
        on = ways[last]
        come = min(free, min(map(add, waits, ways)))
        waits = [cost + on for cost in waits]          #@ stay
        free += on                                     #@ stay
        waits[last] = min(waits[last], come)           #@ swap
        last = r * 10 + c
    return min(free, min(waits))                       #@ end
`,
        js: `
function leastDriving(jobs) {
  const waits = new Array(100).fill(Infinity);  // the other crane is on this field
  let free = 0;                       // the other crane has not worked yet //@ first
  for (let i = 1; i < jobs.length; i++) {
    const [lastRow, lastCol] = jobs[i - 1];
    const [r, c] = jobs[i];
    const on = Math.abs(lastRow - r) + Math.abs(lastCol - c);
    let come = free;
    for (let f = 0; f < 100; f++) {
      const drive = Math.abs(Math.floor(f / 10) - r) + Math.abs((f % 10) - c);
      come = Math.min(come, waits[f] + drive);
      waits[f] += on;                                  //@ stay
    }
    free += on;                                        //@ stay
    const last = lastRow * 10 + lastCol;
    waits[last] = Math.min(waits[last], come);         //@ swap
  }
  return Math.min(free, ...waits);                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int leastDriving(int[][] jobs) {
    int[] waits = new int[100];   // the other crane is on this field
    Arrays.fill(waits, 1_000_000_000);
    int free = 0;                 // the other crane has not worked yet //@ first
    for (int i = 1; i < jobs.length; i++) {
      int[] last = jobs[i - 1], job = jobs[i];
      int on = Math.abs(last[0] - job[0]) + Math.abs(last[1] - job[1]);
      int come = free;
      for (int f = 0; f < 100; f++) {
        int drive = Math.abs(f / 10 - job[0]) + Math.abs(f % 10 - job[1]);
        come = Math.min(come, waits[f] + drive);
        waits[f] += on;                                //@ stay
      }
      free += on;                                      //@ stay
      int here = last[0] * 10 + last[1];
      waits[here] = Math.min(waits[here], come);       //@ swap
    }
    return Math.min(free, Arrays.stream(waits).min().getAsInt());  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int leastDriving(vector<vector<int>> jobs) {
  vector<int> waits(100, 1000000000);   // the other crane is on this field
  int free = 0;                       // the other crane has not worked yet //@ first
  for (size_t i = 1; i < jobs.size(); i++) {
    const auto &last = jobs[i - 1], &job = jobs[i];
    int on = abs(last[0] - job[0]) + abs(last[1] - job[1]);
    int come = free;
    for (int f = 0; f < 100; f++) {
      come = min(come, waits[f] + abs(f / 10 - job[0]) + abs(f % 10 - job[1]));
      waits[f] += on;                                  //@ stay
    }
    free += on;                                      //@ stay
    int& here = waits[last[0] * 10 + last[1]];
    here = min(here, come);                            //@ swap
  }
  return min(free, *min_element(waits.begin(), waits.end()));  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sends the nearer crane',
      js: `
function leastDriving(jobs) {
  const at = [null, null];
  let total = 0;
  for (const job of jobs) {
    const [a, b] = at.map((p) => (p ? Math.abs(p[0] - job[0]) + Math.abs(p[1] - job[1]) : 0));
    total += Math.min(a, b);
    at[a <= b ? 0 : 1] = job;
  }
  return total;
}
`,
    },
    {
      name: 'Only one crane works',
      js: `
function leastDriving(jobs) {
  let total = 0;
  for (let i = 1; i < jobs.length; i++) {
    total += Math.abs(jobs[i][0] - jobs[i - 1][0]) + Math.abs(jobs[i][1] - jobs[i - 1][1]);
  }
  return total;
}
`,
    },
    {
      name: 'The cranes take turns',
      js: `
function leastDriving(jobs) {
  let total = 0;
  for (let i = 2; i < jobs.length; i++) {
    total += Math.abs(jobs[i][0] - jobs[i - 2][0]) + Math.abs(jobs[i][1] - jobs[i - 2][1]);
  }
  return total;
}
`,
    },
    {
      name: 'The second crane starts at the first job',
      js: `
function leastDriving(jobs) {
  const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  let waits = new Map([[jobs[0].join(','), 0]]);
  for (let i = 1; i < jobs.length; i++) {
    const on = way(jobs[i - 1], jobs[i]);
    let come = Infinity;
    const next = new Map();
    for (const [key, cost] of waits) {
      come = Math.min(come, cost + way(key.split(',').map(Number), jobs[i]));
      next.set(key, cost + on);
    }
    const last = jobs[i - 1].join(',');
    next.set(last, Math.min(next.get(last) ?? Infinity, come));
    waits = next;
  }
  return Math.min(...waits.values());
}
`,
    },
    {
      name: 'Drives across the corner',
      js: `
function leastDriving(jobs) {
  const waits = new Array(100).fill(Infinity);
  const way = (r, c, job) => Math.max(Math.abs(r - job[0]), Math.abs(c - job[1]));
  let free = 0;
  for (let i = 1; i < jobs.length; i++) {
    const [r, c] = jobs[i - 1];
    const on = way(r, c, jobs[i]);
    let come = free;
    for (let f = 0; f < 100; f++) {
      come = Math.min(come, waits[f] + way(Math.floor(f / 10), f % 10, jobs[i]));
      waits[f] += on;
    }
    free += on;
    waits[r * 10 + c] = Math.min(waits[r * 10 + c], come);
  }
  return Math.min(free, ...waits);
}
`,
    },
  ],
  mistakes: [
    { title: 'Sending the nearer crane', text: 'The nearer crane is cheaper for this job. But it leaves a place where it may be needed next, and its way back costs more than the other crane would have.', wrong: 'Sends the nearer crane', shows: { jobs: [[0, 0], [0, 5], [0, 3], [0, 5], [0, 3]] } },
    { title: 'Giving only one crane a free start', text: 'Both may be placed before the work begins. So the first job of the second crane costs nothing as well, no matter how late it comes. That needs a case of its own: the crane is not used yet.', wrong: 'The second crane starts at the first job', shows: { jobs: [[0, 0], [9, 9]] } },
    { title: 'Measuring the way like a bird', text: 'Cranes drive along rows and columns. The two differences are added, and the larger one alone is too little.', wrong: 'Drives across the corner', shows: { jobs: [[0, 0], [9, 0], [3, 3]] } },
    { title: 'Letting the cranes take turns', text: 'The same crane may do many jobs in a row while the other one waits. Often that is the whole point.', wrong: 'The cranes take turns', shows: { jobs: [[1, 1], [1, 2], [8, 8], [8, 9]] } },
  ],
  questions: [
    { q: 'Why not keep the places of both cranes?', a: 'You can. With 100 fields each that makes 10,000 pairs for every job, 200 million in all. But one of the two always stands at the last job, so its place is known, and 100 are enough.' },
    { q: 'How do I find out which crane does which job?', a: 'Write down for each job and each field whether the crane drove on or the other one came, and from where. Then walk back from the smallest number at the end. This takes memory for all the jobs, not only for the last one.' },
    { q: 'What changes with three cranes?', a: 'One stands at the last job, the other two can be on any two fields. That makes about 5,000 pairs for each job. With many cranes a flow through a network is the better tool.' },
    { q: 'What if the jobs come in one by one and I have to decide at once?', a: 'Then nobody can promise the best answer, since a later job may prove any choice wrong. Here the whole list is known in the morning, and that is why a best plan can be found.' },
  ],
  related: ['two-production-lines', 'never-the-same-crop-two-years-running', 'largest-sum-without-neighbours', 'paint-a-row-of-houses'],
}
