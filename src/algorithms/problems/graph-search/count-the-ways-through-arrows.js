const LAST = 10000
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ways = (k) => (k === 1 ? '1 way' : `${k} ways`)
// The run of the first sample, from the left to the right
const SPOTS = { '[[0,6],[2,0],[3,1],[2,4],[0,3],[6,5],[4,3],[7,4],[3,6],[1,5]]': [[1, 0], [3.1, 2], [0, 0.9], [2.1, 1.1], [1, 2], [4.1, 1], [3.1, 0], [0, 2.6]] }
const spotsOf = (tubes) => SPOTS[JSON.stringify(tubes)]
const outOf = (n, tubes) => { const out = Array.from({ length: n }, () => []); for (const [a, b] of tubes) out[a].push(b); return out }
// The bowls in an order in which every tube leads on, or fewer than n when there is a circle
function inOrder(n, tubes) {
  const out = outOf(n, tubes), waits = Array(n).fill(0)
  for (const [, b] of tubes) waits[b]++
  const line = waits.flatMap((w, i) => (w ? [] : [i]))
  for (const x of line) for (const y of out[x]) if (--waits[y] === 0) line.push(y)
  return line
}

export default {
  rank: 303,
  title: 'Count the ways through arrows',
  known: ['counting paths in a DAG'],
  also: ['number of paths in a directed acyclic graph', 'all paths from source to target count'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['topological order', 'dynamic programming', 'graph', 'memoization', 'depth-first search'],
  topics: ['topological-sort', 'graph-traversal'],
  about: 'A marble run with forks and tubes that only lead down. In how many different ways can a marble get from start to goal?',

  task: [
    'A marble run has `n` bowls, numbered from 0 to `n - 1`, and `tubes` between them. A tube `[a, b]` takes a marble from bowl `a` down to bowl `b`, never back. So nowhere can a marble run in a circle.',
    'A marble lies in the bowl `start`. In every bowl it may leave through any of the tubes there. Count the different ways it can take to the bowl `goal`. Two ways are different if they do not use the same tubes.',
    'The number can get very long. Return only its remainder after dividing by 10,000, that is its last four digits. If `start` and `goal` are the same bowl, there is one way: staying where you are.',
  ],
  call: {
    name: 'countWays',
    takes: {
      n: { type: 'int', label: 'Bowls', min: 1, max: 50000, most: 8 },
      tubes: { type: 'int[][]', label: 'Tubes (from, to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
      start: { type: 'int', label: 'Start', min: 0, max: 49999, most: 7 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 49999, most: 7 },
    },
    gives: 'int',
    valid({ n, tubes, start, goal }) {
      if (tubes.some((t) => t.length !== 2)) return 'Each tube needs two bowls, such as [0, 3].'
      const far = [...tubes.flat(), start, goal].find((x) => x >= n)
      if (far !== undefined) return `There is no bowl ${far}. With ${n} ${n === 1 ? 'bowl' : 'bowls'} the last one is ${n - 1}.`
      if (inOrder(n, tubes).length < n) return 'The tubes lead round in a circle. Every tube has to lead down.'
    },
  },
  examples: [
    { in: { n: 8, tubes: [[0, 6], [2, 0], [3, 1], [2, 4], [0, 3], [6, 5], [4, 3], [7, 4], [3, 6], [1, 5]], start: 2, goal: 5 }, out: 5, why: 'Over 0 there are three ways: straight to 6, or over 3 to 6 or to 1. Over 4 there are two: over 3 to 6 or to 1.' },
    { in: { n: 4, tubes: [[1, 0], [1, 0], [0, 3], [1, 3], [0, 2]], start: 1, goal: 3 }, out: 3, why: 'Two tubes lead from 1 to 0, so there are two ways over 0. The third way is the direct tube. Bowl 2 is a dead end.' },
    { in: { n: 5, tubes: [[4, 2], [2, 3], [0, 3], [0, 1]], start: 4, goal: 1 }, out: 0, why: 'From 4 a marble comes to 2 and 3 only. No tube leads on from there to 1.' },
  ],
  limits: [
    { is: '1 to 50,000 bowls', so: 'With two tubes in each bowl, 50 bowls in a row can already give more than a million billion ways.' },
    { is: '0 to 100,000 tubes', so: 'Use each tube once or a few times, not once for every way that runs through it.' },
    { is: 'Several tubes may lead from one bowl to the same other one', met: ({ tubes }) => new Set(tubes.map(String)).size < tubes.length },
  ],
  hints: [
    'Suppose you know for each bowl right above the goal how many ways lead there. How do you get the number for the goal?',
    'The same bowl is reached over many ways, but what can happen behind it is always the same. What would you write down, so that you never have to find it out twice?',
    'A bowl may pass its number on only when it is complete. What must have happened with the tubes that lead into it?',
  ],
  asks: {
    views: { run: { type: 'graph', label: 'the marble run, every tube leads one way', directed: true } },
    *steps({ n, tubes }) {
      const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(tubes)
      const draw = (say, tone = {}, way = [], colour = 'good') => ({ say, run: { nodes, edges: tubes, pos, tone: { ...tone, [colour]: way.length ? way : tone[colour] ?? [] }, paths: { [colour]: way.slice(1).map((b, i) => [way[i], b]) } } })
      yield draw('A marble run with 8 bowls. A marble rolls through the tubes in the direction of the arrows, never back.')
      yield draw('Wanted is the number of different ways from bowl 2 to bowl 5.', { now: [2], kept: [5] })
      yield draw('One way: 2, 0, 6, 5.', {}, [2, 0, 6, 5])
      yield draw('Another one: 2, 0, 3, 6, 5. It shares some tubes with the first, but not all, so it counts as well.', {}, [2, 0, 3, 6, 5])
      yield draw('A marble from 7 would also come to 5. That does not count, because the way has to begin in 2.', {}, [7, 4, 3, 1, 5], 'bad')
      yield draw('Over 4 there are two more ways, and over 0, 3 and 1 one more. That makes 5.', {}, [2, 4, 3, 1, 5])
      yield draw('Return the number 5. If it had more than four digits, only the last four are asked for.', { good: [2, 5] })
    },
  },
  cases: [
    { name: 'Already at the goal', in: { n: 3, tubes: [[0, 1], [1, 2]], start: 1, goal: 1 } },
    { name: 'The goal lies above the start', in: { n: 3, tubes: [[2, 1], [1, 0]], start: 0, goal: 2 } },
    { name: 'One bowl', in: { n: 1, tubes: [], start: 0, goal: 0 } },
    { name: 'More than four digits', in: { n: 15, tubes: Array.from({ length: 28 }, (_, i) => [i >> 1, (i >> 1) + 1]), start: 0, goal: 14 } },
    { name: 'Exactly 10,000 ways', in: { n: 9, tubes: [5, 5, 5, 5, 2, 2, 2, 2].flatMap((k, i) => Array(k).fill([i, i + 1])), start: 0, goal: 8 } },
    { name: 'A shortcut into a long chain', in: { n: 6, tubes: [[0, 4], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], start: 0, goal: 5 } },
    { name: 'A second run flows in', in: { n: 6, tubes: [[1, 2], [0, 2], [3, 2], [2, 4], [2, 5], [5, 4]], start: 0, goal: 4 } },
    { name: 'The way goes on behind the goal', in: { n: 5, tubes: [[3, 1], [3, 0], [0, 1], [1, 4], [1, 2], [2, 4]], start: 3, goal: 1 } },
  ],
  large: [500, 50000],
  random(r, n) {
    if (n) {
      const mix = r.shuffle(r.list(n, (i) => i)), reach = Math.ceil(n / 10)
      return { n, tubes: r.list(2 * n, () => { const a = r.int(0, n - 2); return [mix[a], mix[r.int(a + 1, Math.min(n - 1, a + reach))]] }), start: mix[0], goal: mix[n - 1] }
    }
    n = r.int(2, 8)
    const mix = r.shuffle(r.list(n, (i) => i)), tubes = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (tubes.length < 12 && r.chance(n < 5 ? 0.7 : 0.45)) tubes.push([mix[a], mix[b]])
    if (tubes.length && tubes.length < 12 && r.chance(0.2)) tubes.push(r.pick(tubes))
    const a = r.int(0, n >> 1)
    return { n, tubes: r.shuffle(tubes), start: mix[a], goal: mix[r.chance(0.7) ? n - 1 : r.int(a, n - 1)] }
  },
  // Layers of bowls, each with two tubes to the next layer
  worst(n) {
    const wide = Math.max(2, Math.floor(Math.sqrt(n))), tubes = []
    for (let i = 0; i < n; i++) for (const step of [0, 1]) {
      const next = (Math.floor(i / wide) + 1) * wide + ((i + step) % wide)
      if (next < n) tubes.push([n - 1 - i, n - 1 - next])
    }
    return { n, tubes, start: n - 1, goal: n - 1 - (Math.floor(n / wide) - 1) * wide }
  },

  approaches: [
    {
      id: 'roll-every-way',
      name: 'Roll down every single way',
      time: 'O(2ᵐ)', space: 'O(n + m)',
      cost: 'm is the number of tubes. Each fork can double the number of ways, and every way is walked to its end. With 30 forks in a row there are a billion. The lists of tubes take n + m places.',
      idea: [
        'Let the marble try everything. In each bowl take the first tube and follow it to the end, then come back and take the next one. Each time you arrive at the goal, count one more.',
        'As a function: the number of ways from a bowl is the sum of the numbers from all bowls its tubes lead to. The goal itself counts as one.',
      ],
      right: 'Two ways part in some bowl, where they take different tubes. Every tube of every bowl on a way is tried once, so each way is walked exactly once. The walks end because no tube leads back up.',
      use: 'When there are only a few ways, or when you want to see each of them and not only their number.',
      views: { run: { type: 'graph', label: 'the marble and the way it took', directed: true }, path: { type: 'stack', label: 'the way so far' } },
      *steps({ n, tubes, start, goal }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(tubes), out = outOf(n, tubes), path = [], entered = Array(n).fill(0)
        let found = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { arrived: found % LAST }, run: { nodes, edges: tubes, pos, tone: { kept: [goal], pair: path, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]) } }, path: { cells: path } })
        yield draw('begin', `Wanted is the number of ways from ${start} to ${goal}. So count how often the marble arrives. It starts in ${start}.`, { now: [start] })
        const roll = function* (bowl) {
          path.push(bowl)
          entered[bowl]++
          if (bowl === goal) {
            found++
            yield draw('goal', `The marble arrives in ${goal}: ${found === 1 ? 'the first way' : `way number ${found}`}. Go back to the last bowl with a tube that was not tried.`, { good: [...path] })
            path.pop()
            return
          }
          if (bowl !== start) yield draw('tube', entered[bowl] > 1 ? entered.reduce((s, x, i) => s + (x > 1 && i !== goal ? x - 1 : 0), 0) > 1 ? `Bowl ${bowl} again, for the ${entered[bowl] === 2 ? 'second' : entered[bowl] === 3 ? 'third' : `${entered[bowl]}th`} time. All of it is walked once more.` : `Bowl ${bowl} again, now over another way. What lies behind it was walked before, but nobody wrote it down. So walk it once more.` : out[bowl].length ? `Roll into bowl ${bowl}. ${out[bowl].length === 1 ? 'One tube leads' : `${out[bowl].length} tubes lead`} on from here.` : `Roll into bowl ${bowl}. No tube leads on, a dead end. Go back.`, { now: [bowl] })
          for (const to of out[bowl]) yield* roll(to)
          path.pop()
        }
        yield* roll(start)
        yield draw('begin', `Every tube was tried in every situation. The marble arrived ${found === 1 ? 'once' : `${found} times`}${found >= LAST ? `, so the answer is ${found % LAST}` : ''}.`)
        return found % LAST
      },
      code: {
        python: `
def count_ways(n, tubes, start, goal):
    out = [[] for _ in range(n)]
    for a, b in tubes:
        out[a].append(b)

    def roll(bowl):
        if bowl == goal:                       #@ goal
            return 1                           #@ goal
        found = 0
        for to in out[bowl]:                   #@ tube
            found += roll(to)                  #@ tube
        return found

    return roll(start) % 10000                 #@ begin
`,
        js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);

  function roll(bowl) {
    if (bowl === goal) return 1;               //@ goal
    let found = 0;
    for (const to of out[bowl]) {              //@ tube
      found += roll(to);                       //@ tube
    }
    return found;
  }

  return roll(start) % 10000;                  //@ begin
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;

  static int roll(int bowl, int goal) {
    if (bowl == goal) return 1;                //@ goal
    int found = 0;
    for (int to : out.get(bowl)) {             //@ tube
      found += roll(to, goal);                 //@ tube
    }
    return found;
  }

  static int countWays(int n, int[][] tubes, int start, int goal) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] tube : tubes) out.get(tube[0]).add(tube[1]);

    return roll(start, goal) % 10000;          //@ begin
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int roll(const vector<vector<int>>& out, int bowl, int goal) {
  if (bowl == goal) return 1;                  //@ goal
  int found = 0;
  for (int to : out[bowl]) {                   //@ tube
    found += roll(out, to, goal);              //@ tube
  }
  return found;
}

int countWays(int n, const vector<vector<int>>& tubes, int start, int goal) {
  vector<vector<int>> out(n);
  for (const auto& tube : tubes) out[tube[0]].push_back(tube[1]);

  return roll(out, start, goal) % 10000;       //@ begin
}
`,
      },
    },
    {
      id: 'write-the-number-down',
      name: 'Write down the number for each bowl',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the n bowls is worked out once, and then each of its tubes is asked once. All tubes together are m.',
      idea: [
        'Nothing that happens behind a bowl depends on how the marble came there. So the number of ways from a bowl to the goal is always the same, and it is enough to find it out once.',
        'Keep it in `known`. When a bowl is asked for its number, look there first. If nothing is written yet, ask all bowls its tubes lead to, add up their answers, and write the sum down before you pass it on.',
      ],
      right: 'A bowl can only answer when all bowls below it have answered, and as no tube leads back up, this chain of questions always comes to an end. The sum counts every way once, because each way leaves the bowl through exactly one tube.',
      use: 'When the function is written already: two more lines make it fast. On very long runs the calls lie thousands deep, and then the way in the order of the arrows is safer.',
      views: { run: { type: 'graph', label: 'the number is known: ways from here to the goal', directed: true }, path: { type: 'stack', label: 'bowls that wait for an answer' } },
      *steps({ n, tubes, start, goal }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(tubes), out = outOf(n, tubes), known = Array(n).fill(''), path = []
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, run: { nodes, edges: tubes, pos, notes: Object.fromEntries(known.map((k, i) => [i, k])), tone: { good: nodes.filter((i) => known[i] !== ''), pair: path, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]), ...paths } }, path: { cells: path } })
        known[goal] = 1
        yield draw('begin', `Wanted is the number of ways from ${start} to ${goal}. \`known\` holds the number of ways from a bowl to the goal, written beside it. From ${goal} itself it is 1.`)
        const ask = function* (bowl) {
          path.push(bowl)
          yield draw(out[bowl].length ? ['look', 'ask'] : 'look', out[bowl].length ? `Ask bowl ${bowl}. Nothing is written there yet, so it has to ask the bowls below: ${list([...new Set(out[bowl])])}.` : `Ask bowl ${bowl}. No tube leads on from here, so there is no way to the goal.`, { now: [bowl] })
          const parts = []
          for (const to of out[bowl]) {
            if (known[to] === '') yield* ask(to)
            else yield draw(['look', 'ask'], to === goal ? `${bowl} asks ${to}: that is the goal, so 1 way.` : `${bowl} asks ${to}. Its number is known: ${known[to]}. Nothing behind ${to} has to be walked again.`, { now: [bowl, to] }, { now: [[bowl, to]] })
            parts.push(known[to])
          }
          path.pop()
          known[bowl] = parts.reduce((s, x) => (s + x) % LAST, 0)
          yield draw('write', parts.length > 1 ? `Bowl ${bowl} has all its answers: ${parts.join(' + ')} = ${parts.reduce((s, x) => s + x, 0)}. Write ${known[bowl]} down, so that nobody has to ask further than here.` : parts.length ? `Bowl ${bowl} has its only answer: ${parts[0]}. Write it down.` : `Bowl ${bowl} is a dead end: write down 0.`, { now: [bowl] })
        }
        if (known[start] === '') yield* ask(start)
        yield draw('begin', start === goal ? `Start and goal are the same bowl, so the answer is ${known[start]}.` : `The number at the start is the answer: ${ways(known[start])}.${known.includes('') ? ` Nobody asked ${list(nodes.filter((i) => known[i] === ''))}, because no way from ${start} needs it.` : ' Every bowl was worked out once.'}`, { now: [start] })
        return known[start]
      },
      code: {
        python: `
def count_ways(n, tubes, start, goal):
    out = [[] for _ in range(n)]
    for a, b in tubes:
        out[a].append(b)

    known = {goal: 1}                          #@ begin

    def ask(bowl):
        if bowl not in known:                  #@ look
            found = 0
            for to in out[bowl]:               #@ look
                found += ask(to)               #@ ask
            known[bowl] = found % 10000        #@ write
        return known[bowl]

    return ask(start)                          #@ begin
`,
        js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);

  const known = new Map([[goal, 1]]);          //@ begin

  function ask(bowl) {
    if (!known.has(bowl)) {                    //@ look
      let found = 0;
      for (const to of out[bowl]) {            //@ look
        found += ask(to);                      //@ ask
      }
      known.set(bowl, found % 10000);          //@ write
    }
    return known.get(bowl);
  }

  return ask(start);                           //@ begin
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] known;

  static int ask(int bowl) {
    if (known[bowl] < 0) {                     //@ look
      int found = 0;
      for (int to : out.get(bowl)) {           //@ look
        found = (found + ask(to)) % 10000;     //@ ask
      }
      known[bowl] = found;                     //@ write
    }
    return known[bowl];
  }

  static int countWays(int n, int[][] tubes, int start, int goal) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] tube : tubes) out.get(tube[0]).add(tube[1]);

    known = new int[n];                        //@ begin
    Arrays.fill(known, -1);
    known[goal] = 1;                           //@ begin
    return ask(start);                         //@ begin
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int ask(const vector<vector<int>>& out, vector<int>& known, int bowl) {
  if (known[bowl] < 0) {                       //@ look
    int found = 0;
    for (int to : out[bowl]) {                 //@ look
      found = (found + ask(out, known, to)) % 10000;   //@ ask
    }
    known[bowl] = found;                       //@ write
  }
  return known[bowl];
}

int countWays(int n, const vector<vector<int>>& tubes, int start, int goal) {
  vector<vector<int>> out(n);
  for (const auto& tube : tubes) out[tube[0]].push_back(tube[1]);

  vector<int> known(n, -1);                    //@ begin
  known[goal] = 1;                             //@ begin
  return ask(out, known, start);               //@ begin
}
`,
      },
    },
    {
      id: 'pass-the-numbers-down',
      name: 'Pass the numbers down in the order of the tubes',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the n bowls has one turn, and each of the m tubes passes a number on exactly once.',
      idea: [
        'Now count from the other side: `ways[b]` is the number of ways from the start to bowl `b`. The start has 1, all others begin with 0. A bowl passes its number on through each of its tubes, and every bowl adds up what comes in.',
        'A bowl may only pass on a finished number, so it has to wait until all tubes into it have delivered. `waits` counts how many are still missing. Bowls with 0 stand in a line and take their turn one after the other.',
        'Take the remainder at each addition. That keeps all numbers small, and the last four digits come out the same.',
      ],
      right: 'Every way to a bowl comes in through its last tube, so the ways to a bowl are the sum over the tubes that lead into it. When `waits` is 0, all these parts are in and the number never changes again. No bowl waits for ever, as there is no circle of tubes.',
      use: 'The usual choice, also for runs with a hundred thousand bowls. The same order works when you want the longest or the cheapest way instead of the number of ways.',
      views: { run: { type: 'graph', label: 'the number is ways: from the start to here', directed: true }, waits: { type: 'row', label: 'waits: tubes into each bowl still to deliver' } },
      *steps({ n, tubes, start, goal }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(tubes), out = outOf(n, tubes), waits = Array(n).fill(0), sums = Array(n).fill(0), done = [], used = []
        for (const [, b] of tubes) waits[b]++
        sums[start] = 1
        const line = nodes.filter((i) => !waits[i])
        const draw = (at, say, tone = {}, now = []) => ({ at, say, run: { nodes, edges: tubes, pos, notes: Object.fromEntries(sums.map((k, i) => [i, k])), tone: { good: done, pair: line, ...tone }, paths: { gone: used, now } }, waits: { cells: waits, tone: { good: done, pair: line, ...tone } } })
        yield draw('begin', `Wanted is the number of ways from ${start} to ${goal}. \`ways\` counts the ways from ${start} to each bowl, written beside it. ${start} itself has 1, all others have 0 so far.`, { pair: [], now: [start] })
        yield draw('free', `\`waits\` counts the tubes that lead into each bowl. ${list(line)} ${line.length === 1 ? 'has' : 'have'} none, so ${line.length === 1 ? 'its number is final and it goes' : 'their numbers are final and they go'} first.`)
        while (line.length) {
          const bowl = line.shift(), passes = out[bowl].map((to) => [bowl, to]), fresh = []
          for (const to of out[bowl]) { sums[to] = (sums[to] + sums[bowl]) % LAST; if (--waits[to] === 0) { fresh.push(to); line.push(to) } }
          const to = [...new Set(out[bowl])], say = `Bowl ${bowl} waits for nothing more, so its ${sums[bowl]} is final. `
          yield draw(fresh.length ? ['pass', 'add', 'next'] : to.length ? ['pass', 'add'] : 'pass', to.length ? `${say}${sums[bowl] ? `Add ${sums[bowl]} to ${list(to)}${out[bowl].length > to.length ? ', once for each tube' : ''}.` : `No marble from ${start} comes here, so ${list(to)} ${to.length === 1 ? 'gets' : 'get'} nothing.`}${fresh.length ? ` ${list(fresh)} ${fresh.length === 1 ? 'has' : 'have'} got everything now.` : ''}` : `${say}No tube leads on, so there is nothing to pass on.`, { now: [bowl] }, passes)
          done.push(bowl)
          used.push(...passes)
        }
        yield draw('end', `Every bowl had its turn, and no number changes any more. ${sums[goal] === 0 ? `No way leads to ${goal}: 0.` : `The answer is ${sums[goal]}, the number at bowl ${goal}.`}`, { good: [goal] })
        return sums[goal]
      },
      code: {
        python: `
def count_ways(n, tubes, start, goal):
    out = [[] for _ in range(n)]
    waits = [0] * n
    for a, b in tubes:
        out[a].append(b)
        waits[b] += 1

    ways = [0] * n                             #@ begin
    ways[start] = 1                            #@ begin
    line = [bowl for bowl in range(n) if waits[bowl] == 0]   #@ free
    for bowl in line:
        for to in out[bowl]:                   #@ pass
            ways[to] = (ways[to] + ways[bowl]) % 10000   #@ add
            waits[to] -= 1
            if waits[to] == 0:                 #@ next
                line.append(to)                #@ next
    return ways[goal]                          #@ end
`,
        js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []);
  const waits = Array(n).fill(0);
  for (const [a, b] of tubes) {
    out[a].push(b);
    waits[b]++;
  }

  const ways = Array(n).fill(0);               //@ begin
  ways[start] = 1;                             //@ begin
  const line = [];
  for (let bowl = 0; bowl < n; bowl++) if (waits[bowl] === 0) line.push(bowl);   //@ free
  for (const bowl of line) {
    for (const to of out[bowl]) {              //@ pass
      ways[to] = (ways[to] + ways[bowl]) % 10000;   //@ add
      waits[to]--;
      if (waits[to] === 0) line.push(to);      //@ next
    }
  }
  return ways[goal];                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countWays(int n, int[][] tubes, int start, int goal) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    int[] waits = new int[n];
    for (int[] tube : tubes) {
      out.get(tube[0]).add(tube[1]);
      waits[tube[1]]++;
    }

    int[] ways = new int[n];                   //@ begin
    ways[start] = 1;                           //@ begin
    Deque<Integer> line = new ArrayDeque<>();
    for (int bowl = 0; bowl < n; bowl++) if (waits[bowl] == 0) line.add(bowl);   //@ free
    while (!line.isEmpty()) {
      int bowl = line.poll();
      for (int to : out.get(bowl)) {           //@ pass
        ways[to] = (ways[to] + ways[bowl]) % 10000;   //@ add
        waits[to]--;
        if (waits[to] == 0) line.add(to);      //@ next
      }
    }
    return ways[goal];                         //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int countWays(int n, const vector<vector<int>>& tubes, int start, int goal) {
  vector<vector<int>> out(n);
  vector<int> waits(n, 0);
  for (const auto& tube : tubes) {
    out[tube[0]].push_back(tube[1]);
    waits[tube[1]]++;
  }

  vector<int> ways(n, 0);                      //@ begin
  ways[start] = 1;                             //@ begin
  queue<int> line;
  for (int bowl = 0; bowl < n; bowl++) if (waits[bowl] == 0) line.push(bowl);   //@ free
  while (!line.empty()) {
    int bowl = line.front();
    line.pop();
    for (int to : out[bowl]) {                 //@ pass
      ways[to] = (ways[to] + ways[bowl]) % 10000;   //@ add
      waits[to]--;
      if (waits[to] == 0) line.push(to);       //@ next
    }
  }
  return ways[goal];                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Enters every bowl only once, as in a search',
      js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []), seen = new Set([start]), line = [start];
  for (const [a, b] of tubes) out[a].push(b);
  let found = start === goal ? 1 : 0;
  for (const bowl of line) for (const to of out[bowl]) {
    if (to === goal) found++;
    if (!seen.has(to)) { seen.add(to); line.push(to); }
  }
  return found;
}
`,
    },
    {
      name: 'Passes a number on before it is complete',
      js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []), ways = Array(n).fill(0), seen = new Set([start]), line = [start];
  for (const [a, b] of tubes) out[a].push(b);
  ways[start] = 1;
  for (const bowl of line) for (const to of out[bowl]) {
    ways[to] = (ways[to] + ways[bowl]) % 10000;
    if (!seen.has(to)) { seen.add(to); line.push(to); }
  }
  return ways[goal];
}
`,
    },
    {
      name: 'Lets a marble start in every bowl without a tube into it',
      js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []), waits = Array(n).fill(0);
  for (const [a, b] of tubes) { out[a].push(b); waits[b]++; }
  const ways = waits.map((w) => (w ? 0 : 1)), line = [...waits.keys()].filter((i) => !waits[i]);
  ways[start] = 1;
  for (const bowl of line) for (const to of out[bowl]) { ways[to] = (ways[to] + ways[bowl]) % 10000; if (--waits[to] === 0) line.push(to); }
  return ways[goal];
}
`,
    },
    {
      name: 'Forgets the remainder',
      js: `
function countWays(n, tubes, start, goal) {
  const out = Array.from({ length: n }, () => []), waits = Array(n).fill(0), ways = Array(n).fill(0);
  for (const [a, b] of tubes) { out[a].push(b); waits[b]++; }
  ways[start] = 1;
  const line = [...waits.keys()].filter((i) => !waits[i]);
  for (const bowl of line) for (const to of out[bowl]) { ways[to] += ways[bowl]; if (--waits[to] === 0) line.push(to); }
  return ways[goal] > 1e15 ? -1 : ways[goal];
}
`,
    },
  ],
  mistakes: [
    { title: 'Marking bowls as visited', text: 'A search that enters every bowl once finds out whether there is a way, not how many. Here the same bowl counts once for each way that leads to it.', wrong: 'Enters every bowl only once, as in a search', shows: { n: 4, tubes: [[0, 1], [0, 1], [1, 2], [2, 3]], start: 0, goal: 3 } },
    { title: 'Passing a number on too early', text: 'A short way can reach a bowl long before a longer one does. If the bowl passes its number on at once, what comes in later is lost for all bowls behind it.', wrong: 'Passes a number on before it is complete', shows: { n: 4, tubes: [[0, 2], [0, 1], [1, 2], [2, 3]], start: 0, goal: 3 } },
    { title: 'Starting everywhere', text: 'All bowls without a tube into them go first, but only `start` begins with 1. The others pass on a 0, and that is needed as well: otherwise the bowls behind them would wait for ever.', wrong: 'Lets a marble start in every bowl without a tube into it', shows: { n: 3, tubes: [[0, 2], [1, 2]], start: 0, goal: 2 } },
    { title: 'Taking the remainder only at the end', text: 'By then the number may have thousands of digits, and an `int` has long since run over. Take the remainder after each addition. The last four digits of a sum depend only on the last four digits of its parts. Fourteen bowls in a row with two tubes each already give 16,384 ways, so the answer there is 6384.' },
  ],
  questions: [
    { q: 'Why does this only work without circles?', a: 'On a circle a marble could go round as often as it likes, and there would be endlessly many ways. Also no order would exist: every bowl on the circle would wait for another one.' },
    { q: 'What if the ways must not visit a point twice, but circles exist?', a: 'Then the problem gets much harder. What can happen behind a point now depends on which points were visited before, so one number for each point is no longer enough. For large networks no fast method is known.' },
    { q: 'How do I list the ways instead of counting them?', a: 'With the walk that tries everything, keeping the way so far on a stack. It takes at least as long as the list is, so do it only when the number is small. Count first, then decide.' },
    { q: 'Does it matter whether I count from the start or from the goal?', a: 'The answer is the same. From the goal you learn the number of ways from every point, from the start the number of ways to every point. Multiply the two at a point and you get the ways that lead through it.' },
    { q: 'Why is a large number divided at every step?', a: 'So that it always fits into a normal number type. For sums and products you may take the remainder at any time without changing the remainder of the result. For divisions this is not true.' },
  ],
  related: ['order-tasks-by-what-they-need', 'is-there-a-circle-of-arrows', 'fewest-rounds-for-all-tasks'],
}
