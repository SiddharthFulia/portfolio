const FAR = Infinity
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const sentence = ([a, b, d]) => (d < 0 ? `${b} starts at least ${-d} before ${a}` : d ? `${b} starts at most ${d} after ${a}` : `${b} does not start after ${a}`)
const FIRST = '1,2,-30,0,1,-20,1,4,-10,2,3,10,3,4,-5,4,1,30'
const map = (n, rules, more = {}) => ({ nodes: upTo(n), edges: rules, ...(String(rules) === FIRST ? { pos: [[3.1, 0.15], [1.75, 0.45], [0.1, 0.15], [0.75, 1.35], [2.4, 1.35]] } : {}), ...more })
// A bar for each job, from its start to 0, when the guests come
const day = (start, tone = {}) => ({ bars: start.map((t, i) => [t, 0, `job ${i}`]), tone })

export default {
  rank: 454,
  title: 'Times that respect all distances',
  known: ['difference constraints', 'Bellman-Ford algorithm', 'negative cycle detection'],
  also: ['system of difference constraints', 'simple temporal network', 'scheduling with minimum and maximum time lags'],
  level: 'hard',
  tags: ['shortest path', 'graph', 'matrix'],
  topics: ['dijkstra-bellman', 'floyd-warshall', 'graphs'],
  about: 'The dough needs half an hour, the sauce must not get cold. When does each job in the kitchen begin, if everything starts as late as it can?',

  task: [
    'Guests come at minute 0. Before that there are `n` jobs to begin in the kitchen, numbered from 0 to `n - 1`. No job starts later than minute 0, so the times are 0 or negative: -20 means 20 minutes before the guests.',
    'A rule `[a, b, d]` says: job `b` starts at most `d` minutes after job `a`. If `d` is negative, `b` has to start at least that many minutes before `a`. So `[0, 1, -20]` means that job 1 starts 20 minutes before job 0, or earlier.',
    'Everything should be fresh. Return the latest possible start for every job, in the order of their numbers. If the rules contradict each other, return an empty list.',
  ],
  call: {
    name: 'latestStarts',
    takes: {
      n: { type: 'int', label: 'Jobs', min: 1, max: 500, most: 6 },
      rules: { type: 'int[][]', label: 'Rules (a, b, d)', min: -1000, max: 1000, least: 0, upTo: 4000, most: 8 },
    },
    gives: 'int[]',
    valid({ n, rules }) {
      for (const rule of rules) {
        if (rule.length !== 3) return 'Each rule needs two jobs and the minutes, such as [0, 1, -20].'
        const [a, b] = rule, no = [a, b].find((x) => x < 0 || x >= n)
        if (no !== undefined) return `There is no job ${no}. With ${n} jobs the last one is ${n - 1}.`
        if (a === b) return `The rule [${rule.join(', ')}] compares job ${a} with itself.`
      }
    },
  },
  examples: [
    { in: { n: 5, rules: [[1, 2, -30], [0, 1, -20], [1, 4, -10], [2, 3, 10], [3, 4, -5], [4, 1, 30]] }, out: [0, -20, -50, -40, -45], why: 'Job 1 starts 20 before job 0 and job 2 another 30 earlier, at -50. Job 3 may follow 10 after that at most, and job 4 comes 5 before job 3.' },
    { in: { n: 3, rules: [[0, 1, -10], [1, 2, -10], [2, 0, 15]] }, out: [], why: 'Job 2 has to start at least 20 before job 0. But job 0 may start at most 15 after job 2. Both together cannot be.' },
    { in: { n: 3, rules: [[0, 1, 5], [1, 2, -5]] }, out: [0, 0, -5], why: 'Job 1 could start 5 after job 0, but nothing starts after the guests are there.' },
  ],
  limits: [
    { is: '1 to 500 jobs, 0 to 4,000 rules', so: 'You can go over all rules once for each job: that is 2 million small steps.' },
    { is: 'Minutes from -1,000 to 1,000', met: ({ rules }) => rules.some((r) => r[2] === -1000), so: 'No job starts more than 500,000 minutes before the guests, so 32 bits are enough.' },
  ],
  hints: [
    'Two rules can be joined: 1 is at least 20 before 0, and 2 at least 30 before 1. What does this tell you about 2 and 0?',
    'Let every job start at 0 and look at the rules one after the other. If one is broken, which of its two jobs do you have to move, and to where?',
    'Draw a rule as an arrow with a length. What do the joined rules look like then, and what is a contradiction?',
  ],
  asks: {
    views: { rules: { type: 'graph', label: 'arrow from a to b with d', directed: true }, day: { type: 'intervals', label: 'from the start of the job to minute 0' } },
    *steps({ n, rules }) {
      const start = [0, -20, -50, -40, -45]
      const draw = (say, times, jobs = [], arrows = [], look = 'pair') => ({ say, rules: map(n, rules, { tone: { [look]: jobs }, paths: { [look]: arrows } }), day: day(times, { [look]: jobs }) })
      yield draw('Five jobs, all at minute 0 for now. Each arrow is a rule about two of them.', [0, 0, 0, 0, 0])
      yield draw('The arrow -20 from 0 to 1: job 1 starts at least 20 minutes before job 0.', [0, -20, 0, 0, 0], [1], [[0, 1]])
      yield draw('The arrow -30 from 1 to 2: job 2 starts at least 30 before job 1, so not later than -50.', [0, -20, -50, 0, 0], [2], [[1, 2]])
      yield draw('The arrow 10 from 2 to 3 is of the other kind. Job 3 must not wait longer than 10 minutes after job 2, so it cannot stay at 0.', [0, -20, -50, -40, 0], [3], [[2, 3]])
      yield draw('Two rules want job 4 earlier: 10 before job 1 would be -30, but 5 before job 3 is -45. The earlier one counts.', start, [4], [[1, 4], [3, 4]])
      yield draw('The last rule holds: job 1 is 25 after job 4, and up to 30 are allowed. No job can start later. The answer is [0, -20, -50, -40, -45].', start, [0, 1, 2, 3, 4], [], 'good')
    },
  },
  cases: [
    { name: 'No rules', in: { n: 3, rules: [] } },
    { name: 'One job', in: { n: 1, rules: [] } },
    { name: 'Two rules for the same jobs', in: { n: 2, rules: [[0, 1, -7], [0, 1, -4]] } },
    { name: 'A round that just fits', in: { n: 3, rules: [[0, 1, -10], [1, 2, -10], [2, 0, 20]] } },
    { name: 'Two rules against each other', in: { n: 2, rules: [[0, 1, -5], [1, 0, 4]] } },
    { name: 'Exactly at the same time', in: { n: 4, rules: [[2, 0, 0], [0, 2, 0], [3, 2, -8], [1, 3, -4]] } },
    { name: 'Rules in the wrong order', in: { n: 5, rules: [[3, 4, -1], [2, 3, -1], [1, 2, -1], [0, 1, -1]] } },
    { name: 'The largest minutes', in: { n: 4, rules: [[0, 1, -1000], [1, 2, -1000], [2, 3, 1000]] } },
    { name: 'A contradiction far from job 0', in: { n: 6, rules: [[0, 1, -3], [2, 3, 6], [3, 4, -9], [4, 5, 5], [5, 2, -3], [1, 2, 50]] } },
    { name: 'Three jobs that wait for each other', in: { n: 3, rules: [[0, 1, 0], [1, 2, 0], [2, 0, -1]] } },
  ],
  large: [60, 500],
  random(r, n = r.int(2, 6)) {
    const big = n > 8, hidden = upTo(n).map(() => -r.int(0, big ? 900 : 20)), rules = [], known = new Set()
    for (let i = 0; i < (big ? 8 * n : r.int(1, 8)); i++) {
      const a = r.int(0, n - 1), b = r.int(0, n - 1)
      if (a === b || known.has(`${a} ${b}`)) continue
      known.add(`${a} ${b}`)
      rules.push([a, b, Math.min(1000, hidden[b] - hidden[a] + r.int(big || r.chance(0.85) ? 0 : -6, big ? 120 : 9))])
    }
    return { n, rules }
  },
  worst: (n) => ({ n, rules: [...upTo(7 * n).filter((i) => i % n !== (i * 3 + 1) % n).map((i) => [i % n, (i * 3 + 1) % n, i % n < (i * 3 + 1) % n ? 1000 - (i % 200) : 1000]), ...upTo(n - 1).reverse().map((i) => [i, i + 1, i ? -1 : -1000]), [n - 1, 0, 1000]] }),

  approaches: [
    {
      id: 'join-the-rules',
      name: 'Join rules until nothing gets stricter',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'The table has a cell for every two jobs, and each of the n jobs is once the link between all others.',
      idea: [
        'Two rules can be joined. If 1 starts at least 20 before 0, and 2 at least 30 before 1, then 2 starts at least 50 before 0. The numbers are added up: -20 and -30 make -50.',
        'Write into a table, for every two jobs, the strictest rule between them. Then take one job after the other as the link: does the way over it give a smaller number than the one that stands there?',
        'If a job ends up with a negative number to itself, it would have to start before itself. Then the rules contradict each other. Otherwise the smallest number in the column of a job is its start.',
      ],
      right: 'After job `v` was the link, the table knows every joined rule that passes only through jobs up to `v`. If rules contradict each other, they form a circle with a negative sum, and it shows at the largest job of the circle before that one becomes the link. Without such a circle, no job can start later than its column says, and these times keep all rules.',
      use: 'When there are few jobs and you also want to know how strictly any two of them are tied together.',
      views: { table: { type: 'grid', label: 'strictest number, row a to column b' } },
      *steps({ n, rules }) {
        const most = upTo(n).map((i) => upTo(n).map((j) => (i === j ? 0 : FAR)))
        for (const [a, b, d] of rules) most[a][b] = Math.min(most[a][b], d)
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, table: { rows: most.map((row) => row.map((x) => (x === FAR ? '' : x))), top: upTo(n), left: upTo(n), tone } })
        yield draw('begin', 'Every rule [a, b, d] stands in row a and column b. An empty cell means: no rule for these two so far.')
        for (let via = 0; via < n; via++) {
          if (most[via][via] < 0) { yield draw('against', `Job ${via} would have to start ${-most[via][via]} before itself. The rules contradict each other, the answer is an empty list.`, { bad: [[via, via]] }, { via }); return [] }
          let any = false
          for (let a = 0; a < n; a++) {
            if (most[a][via] === FAR || a === via) continue
            const fresh = [], first = most[a][via]
            for (let b = 0; b < n; b++) if (first + most[via][b] < most[a][b]) { most[a][b] = first + most[via][b]; fresh.push(b) }
            if (!fresh.length) continue
            any = true
            yield draw('join', `Link ${via}: from ${a} to ${via} it is ${first}. Add row ${via}: ${fresh.map((b) => `${first} ${most[via][b] < 0 ? '-' : '+'} ${Math.abs(most[via][b])} = ${most[a][b]} for ${b}`).slice(0, 3).join(', ')}${fresh.length > 3 ? ' and more' : ''}.`, { pair: [[a, via], ...fresh.map((b) => [via, b])], now: fresh.map((b) => [a, b]) }, { via, a })
          }
          if (!any) yield draw('link', `Job ${via} as the link makes no rule stricter.`, { kept: upTo(n).flatMap((i) => [[via, i], [i, via]]) }, { via })
        }
        const start = upTo(n).map((b) => Math.min(...most.map((row) => row[b])))
        yield draw('column', `No job is before itself, so the rules fit. The smallest number of each column is the start: ${start.join(', ')}.`, { good: start.map((t, b) => [most.findIndex((row) => row[b] === t), b]) })
        return start
      },
      code: {
        python: `
def latest_starts(n, rules):
    far = float("inf")
    most = [[far] * n for _ in range(n)]          #@ begin
    for i in range(n):
        most[i][i] = 0
    for a, b, d in rules:
        most[a][b] = min(most[a][b], d)           #@ begin

    for via in range(n):                          #@ link
        if most[via][via] < 0:                    #@ against
            return []                             #@ against
        for a in range(n):
            first = most[a][via]
            if first == far:
                continue
            for b in range(n):
                if first + most[via][b] < most[a][b]:
                    most[a][b] = first + most[via][b]   #@ join
    return [min(row[b] for row in most) for b in range(n)]   #@ column
`,
        js: `
function latestStarts(n, rules) {
  const most = Array.from({ length: n }, () => Array(n).fill(Infinity));   //@ begin
  for (let i = 0; i < n; i++) most[i][i] = 0;
  for (const [a, b, d] of rules) most[a][b] = Math.min(most[a][b], d);   //@ begin

  for (let via = 0; via < n; via++) {             //@ link
    if (most[via][via] < 0) return [];            //@ against
    const onward = most[via];
    for (let a = 0; a < n; a++) {
      const first = most[a][via], row = most[a];
      if (first === Infinity) continue;
      for (let b = 0; b < n; b++) {
        if (first + onward[b] < row[b]) row[b] = first + onward[b];   //@ join
      }
    }
  }

  const start = Array(n).fill(0);
  for (const row of most) {
    for (let b = 0; b < n; b++) if (row[b] < start[b]) start[b] = row[b];   //@ column
  }
  return start;                                   //@ column
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE / 2;

  static int[] latestStarts(int n, int[][] rules) {
    int[][] most = new int[n][n];                 //@ begin
    for (int i = 0; i < n; i++) {
      Arrays.fill(most[i], FAR);
      most[i][i] = 0;
    }
    for (int[] rule : rules) {
      most[rule[0]][rule[1]] = Math.min(most[rule[0]][rule[1]], rule[2]);   //@ begin
    }

    for (int via = 0; via < n; via++) {           //@ link
      if (most[via][via] < 0) return new int[0];  //@ against
      for (int a = 0; a < n; a++) {
        int first = most[a][via];
        if (first == FAR) continue;
        for (int b = 0; b < n; b++) {
          if (most[via][b] == FAR) continue;
          most[a][b] = Math.min(most[a][b], first + most[via][b]);   //@ join
        }
      }
    }

    int[] start = new int[n];
    for (int[] row : most) {
      for (int b = 0; b < n; b++) start[b] = Math.min(start[b], row[b]);   //@ column
    }
    return start;                                 //@ column
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> latestStarts(int n, const vector<vector<int>>& rules) {
  const int FAR_AWAY = INT_MAX / 2;
  vector<vector<int>> most(n, vector<int>(n, FAR_AWAY));   //@ begin
  for (int i = 0; i < n; i++) most[i][i] = 0;
  for (const auto& rule : rules) {
    most[rule[0]][rule[1]] = min(most[rule[0]][rule[1]], rule[2]);   //@ begin
  }

  for (int via = 0; via < n; via++) {             //@ link
    if (most[via][via] < 0) return {};            //@ against
    for (int a = 0; a < n; a++) {
      int first = most[a][via];
      if (first == FAR_AWAY) continue;
      for (int b = 0; b < n; b++) {
        if (most[via][b] == FAR_AWAY) continue;
        most[a][b] = min(most[a][b], first + most[via][b]);   //@ join
      }
    }
  }

  vector<int> start(n, 0);
  for (const auto& row : most) {
    for (int b = 0; b < n; b++) start[b] = min(start[b], row[b]);   //@ column
  }
  return start;                                   //@ column
}
`,
      },
    },
    {
      id: 'push-earlier',
      name: 'Start at 0 and push jobs earlier',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'm is the number of rules. One round looks at each of them once, and n rounds are enough.',
      idea: [
        'Let every job start at 0, the latest time there is. Then go over the rules. If job `b` starts too late for the rule `[a, b, d]`, push it earlier, to `start[a] + d`, and not a minute more than needed.',
        'A push can break another rule, so go over all rules again, round after round. If a whole round moves nothing, all rules hold.',
        'If something still moves in round `n`, it will never end: the jobs push each other in a circle. Then the rules contradict each other.',
      ],
      right: 'No push is too much: `b` really cannot start later, because `a` cannot either. So when nothing moves any more, the times keep all rules and none of them could be later. After round `i` all chains of up to `i` rules are taken into account. A chain without a circle has at most `n - 1` rules, so a move in round `n` can only come from a circle that gets earlier each time.',
      use: 'The usual way for rules about differences. It is the Bellman-Ford algorithm: a rule is an arrow with a length, and a start time is the shortest way.',
      views: { rules: { type: 'graph', label: 'start times beside the jobs', directed: true }, day: { type: 'intervals', label: 'from the start of the job to minute 0' } },
      *steps({ n, rules }) {
        const start = Array(n).fill(0)
        const draw = (at, say, vars = {}, tone = {}, rule, look) => ({ at, say, vars, rules: map(n, rules, { notes: start, tone, paths: rule ? { [look]: [rule.slice(0, 2)] } : {} }), day: day(start, tone) })
        yield draw('begin', 'All jobs start at 0, as late as possible. Now look at the rules, one after the other.')
        for (let round = 1; round <= n; round++) {
          if (rules.every(([a, b, d]) => start[b] <= start[a] + d)) { yield draw('quiet', `Round ${round} moves nothing. All rules hold, and no job was pushed further than it had to be.`, { round }, { good: upTo(n) }); return start }
          for (const rule of rules) {
            const [a, b, d] = rule, had = start[b], can = start[a] + d
            if (had > can) { start[b] = can; yield draw('push', `Round ${round}. ${sentence(rule)}: ${start[a]} ${d < 0 ? '-' : '+'} ${Math.abs(d)} = ${can}. Push job ${b} from ${had} to ${can}.`, { round }, { kept: [a], now: [b] }, rule, 'now') } else yield draw('holds', `Round ${round}. ${sentence(rule)}. ${a} starts at ${start[a]} and ${b} at ${had}, so this holds.`, { round }, { kept: [a, b] }, rule, 'kept')
          }
        }
        yield draw('against', `There are ${n} jobs, and even round ${n} moved something. The jobs push each other in a circle, so the answer is an empty list.`, {}, { bad: upTo(n) })
        return []
      },
      code: {
        python: `
def latest_starts(n, rules):
    start = [0] * n                               #@ begin
    for _ in range(n):
        moved = False
        for a, b, d in rules:
            if start[b] > start[a] + d:           #@ holds
                start[b] = start[a] + d           #@ push
                moved = True
        if not moved:                             #@ quiet
            return start                          #@ quiet
    return []                                     #@ against
`,
        js: `
function latestStarts(n, rules) {
  const start = Array(n).fill(0);                 //@ begin
  for (let round = 1; round <= n; round++) {
    let moved = false;
    for (const [a, b, d] of rules) {
      if (start[b] <= start[a] + d) continue;     //@ holds
      start[b] = start[a] + d;                    //@ push
      moved = true;
    }
    if (!moved) return start;                     //@ quiet
  }
  return [];                                      //@ against
}
`,
        java: `
class Solution {
  static int[] latestStarts(int n, int[][] rules) {
    int[] start = new int[n];                     //@ begin
    for (int round = 1; round <= n; round++) {
      boolean moved = false;
      for (int[] rule : rules) {
        int a = rule[0], b = rule[1], d = rule[2];
        if (start[b] <= start[a] + d) continue;   //@ holds
        start[b] = start[a] + d;                  //@ push
        moved = true;
      }
      if (!moved) return start;                   //@ quiet
    }
    return new int[0];                            //@ against
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> latestStarts(int n, const vector<vector<int>>& rules) {
  vector<int> start(n, 0);                        //@ begin
  for (int round = 1; round <= n; round++) {
    bool moved = false;
    for (const auto& rule : rules) {
      int a = rule[0], b = rule[1], d = rule[2];
      if (start[b] <= start[a] + d) continue;     //@ holds
      start[b] = start[a] + d;                    //@ push
      moved = true;
    }
    if (!moved) return start;                     //@ quiet
  }
  return {};                                      //@ against
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes over the rules only once',
      js: `
function latestStarts(n, rules) {
  const start = Array(n).fill(0);
  for (const [a, b, d] of rules) start[b] = Math.min(start[b], start[a] + d);
  return rules.every(([a, b, d]) => start[b] <= start[a] + d) || rules.length > n ? start : [];
}
`,
    },
    {
      name: 'Never notices a contradiction',
      js: `
function latestStarts(n, rules) {
  const start = Array(n).fill(0);
  for (let round = 0; round < n; round++) for (const [a, b, d] of rules) start[b] = Math.min(start[b], start[a] + d);
  return start;
}
`,
    },
    {
      name: 'Gives up one round too early',
      js: `
function latestStarts(n, rules) {
  const start = Array(n).fill(0);
  for (let round = 1; round < n; round++) {
    let moved = false;
    for (const [a, b, d] of rules) if (start[b] > start[a] + d) { start[b] = start[a] + d; moved = true; }
    if (!moved) return start;
  }
  return rules.length ? [] : start;
}
`,
    },
    {
      name: 'Lets jobs start after the guests are there',
      js: `
function latestStarts(n, rules) {
  const start = Array(n).fill(Infinity);
  start[0] = 0;
  for (let round = 1; round <= n; round++) {
    let moved = false;
    for (const [a, b, d] of rules) if (start[b] > start[a] + d) { start[b] = start[a] + d; moved = true; }
    if (!moved) return start.map((t) => (t === Infinity ? 0 : t));
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at each rule only once', text: 'When a job is pushed earlier, rules that you have already checked may be broken again. One round is only enough if the rules happen to stand in a lucky order.', wrong: 'Goes over the rules only once', shows: { n: 3, rules: [[1, 2, -5], [0, 1, -5]] } },
    { title: 'Not noticing rules that contradict each other', text: 'With a contradiction the jobs push each other earlier for ever. If you stop after n rounds and return what stands there, the times look sensible and break a rule.', wrong: 'Never notices a contradiction', shows: { n: 2, rules: [[0, 1, -5], [1, 0, 3]] } },
    { title: 'Taking the last quiet round for a contradiction', text: 'With n jobs, up to n - 1 rounds can move something without any contradiction. Only a move in round n proves one. So you need one more round to see that nothing moves.', wrong: 'Gives up one round too early', shows: { n: 2, rules: [[0, 1, -5]] } },
    { title: 'Forgetting minute 0', text: 'Not every job is tied to job 0, and a rule with a positive number allows a start after it. The limit 0 holds for every job, so all of them begin with 0 and not only the first.', wrong: 'Lets jobs start after the guests are there', shows: { n: 2, rules: [[0, 1, 6]] } },
  ],
  questions: [
    { q: 'What do times have to do with shortest ways?', a: 'A rule says `start[b] ≤ start[a] + d`. The length of a shortest way obeys the same line for each arrow from a to b with the length d. So the lengths of the shortest ways are times that keep all rules.' },
    { q: 'How do I write "b exactly 10 after a"?', a: 'With two rules: `[a, b, 10]` says at most 10 after, and `[b, a, -10]` says that a is at least 10 before b. Together only exactly 10 is left.' },
    { q: 'Why not take the method with the heap, which is faster?', a: "Dijkstra's algorithm needs lengths that are not negative. Here every \"at least so long before\" is a negative one, and a job that is taken as finished could still be pushed earlier." },
    { q: 'What if everything should start as early as possible?', a: 'Then there must be a first minute. Start all jobs there and push them later when a rule is broken: from the rule for a and b you read the earliest start of a, `start[b] - d`.' },
    { q: 'How do I find the rules that contradict each other?', a: 'Remember for each job which rule pushed it last. If round n still moves a job, go back over these rules n times. Then you stand on the circle, and one more walk around it names all its rules.' },
  ],
  related: ['find-a-negative-circle', 'shortest-path-with-negative-lengths', 'shortest-paths-between-all-pairs'],
}
