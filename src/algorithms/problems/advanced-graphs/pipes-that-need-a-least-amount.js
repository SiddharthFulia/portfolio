const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The house of sample 1, so that no two pipes cross
const SPOTS = { '4,2;3,4;3,2;1,0;2,0;3,1;0,3': [[0, 0], [0, 2], [2.4, 0], [2, 2], [4.2, 1.1]] }
/** The house as a network. `label(i)` is what stands at pipe i, `over` what each point has too much (+) or too little (−). */
const house = ({ points, pipes }) => {
  const pos = SPOTS[pipes.map(([a, b]) => `${a},${b}`).join(';')]
  return (label, over = null, tone = {}, paths = {}) => ({
    nodes: upTo(points), edges: pipes.map(([a, b], i) => [a, b, label(i)]), ...(pos ? { pos } : {}), tone,
    ...(over ? { notes: Object.fromEntries(over.map((x, p) => [p, x > 0 ? `+${x}` : x ? `−${-x}` : '0'])) } : {}),
    paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map((i) => pipes[i].slice(0, 2))])),
  })
}
const LIMITS = { type: 'graph', directed: true, label: 'at each pipe: least and largest amount' }
const TRIED = { type: 'graph', directed: true, label: 'one number: chosen, two: still open' }
const MENDED = { type: 'graph', directed: true, label: 'now/largest, points: + too much, − too little' }

/** How much each point has too much when pipe i carries x[i]. */
function surplus(points, pipes, x) {
  const over = Array(points).fill(0)
  pipes.forEach(([a, b], i) => { over[a] -= x[i]; over[b] += x[i] })
  return over
}

export default {
  rank: 17031,
  title: 'Heating pipes that must not freeze',
  known: ['circulation with lower bounds', 'feasible circulation'],
  also: ['pipes that need a least amount', 'flow with lower bounds', 'flow without source and sink', 'flow with demands'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'flow-and-cut', 'graph-search': 'fewest-steps' },
  tags: ['flow', 'graph', 'breadth-first search'],
  topics: ['graphs'],
  about: 'Water runs in circles through the heating of a house. Every pipe needs a least amount and bears a largest one. Can all of them be kept at once?',

  task: [
    'The heating of a large house is filled once, and then the water runs in circles. There are `points` points, numbered from 0, and `pipes[i] = [from, to, least, most]` is a pipe in which water runs only from `from` to `to`. Several pipes can join the same two points.',
    'With less than `least` litres a minute the pipe freezes, with more than `most` it bursts. Nowhere is water added or taken away, so at every point **exactly as much leaves as arrives**.',
    'Return a whole number of litres for every pipe, in the order of the list, so that all of this is kept. If that is impossible, return an empty list. Often several answers are right, and every one of them counts.',
  ],
  call: {
    name: 'litresPerPipe',
    takes: {
      points: { type: 'int', label: 'Points', min: 2, max: 200, most: 6 },
      pipes: { type: 'int[][]', label: 'Pipes: from, to, least, most', min: 0, max: 1000000, least: 1, upTo: 5000, most: 9 },
    },
    gives: 'int[]',
    valid({ points, pipes }) {
      for (const p of pipes) {
        if (p.length !== 4) return 'Each pipe needs four numbers, such as [0, 1, 2, 5].'
        if (p[0] >= points || p[1] >= points) return `There is no point ${Math.max(p[0], p[1])}. The last one is ${points - 1}.`
        if (p[0] === p[1]) return 'A pipe has to lead to another point.'
        if (p[2] > p[3]) return 'The least amount cannot be above the largest one.'
      }
    },
  },
  same(got, want, { points, pipes }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    if (!want.length) return true
    return got.every((x, i) => Number.isInteger(x) && x >= pipes[i][2] && x <= pipes[i][3]) && surplus(points, pipes, got).every((x) => x === 0)
  },
  examples: [
    { in: { points: 5, pipes: [[4, 2, 0, 3], [3, 4, 2, 3], [3, 2, 0, 2], [1, 0, 3, 4], [2, 0, 2, 4], [3, 1, 2, 3], [0, 3, 4, 5]] }, out: [2, 2, 0, 3, 2, 3, 5], why: 'At point 3, for example, 5 litres arrive from point 0. From there 2 go to point 4, 0 to point 2 and 3 to point 1.' },
    { in: { points: 3, pipes: [[0, 1, 3, 5], [1, 2, 1, 2], [2, 0, 0, 4]] }, out: [], why: 'At least 3 litres arrive at point 1, but only 2 can leave it.' },
    { in: { points: 3, pipes: [[0, 1, 1, 2], [0, 1, 3, 6], [1, 2, 5, 6], [2, 0, 0, 9]] }, out: [2, 3, 5, 5], why: 'Two pipes lead from 0 to 1, and together they carry what runs on from 1 to 2. `[1, 5, 6, 6]` is right as well.' },
  ],
  limits: [
    { is: '2 to 200 points', so: 'A search through the whole house takes few steps, so there can be thousands of searches.' },
    { is: '1 to 5,000 pipes', so: 'Trying amounts pipe by pipe is out of the question. Even with only two choices each there would be far too many.' },
    { is: 'Amounts from 0 to 1,000,000', so: 'Do not send litre by litre. At one point up to five billion litres can come together, more than fits into 32 bits.' },
  ],
  hints: [
    'The largest amounts are easy to keep: let nothing run at all. So the least amounts are what makes it hard. What happens if you begin with exactly the least amount in every pipe?',
    'Then no pipe freezes, but at some points more arrives than leaves, and at others less. Send the water that is too much at one point to another one that has too little. Which pipes can still take more?',
    'On such a way you can also go against a pipe: then it carries less than before, but never less than its least amount. If a point has too much and no way leads to one with too little, what do you know about the pipes around the part you have reached?',
  ],
  asks: {
    views: { house: LIMITS },
    *steps({ points, pipes }) {
      const draw = house({ points, pipes }), limits = (i) => `${pipes[i][2]}–${pipes[i][3]}`, x = [2, 2, 0, 3, 2, 3, 5]
      yield { say: 'Five points and seven pipes. In the pipe from 0 to 3 at least 4 and at most 5 litres have to run.', house: draw(limits, null, {}, { now: [6] }) }
      yield { say: 'Everywhere the least amount would be a start, but it does not fit: at point 4 then 2 litres arrive and none leaves.', house: draw((i) => `${pipes[i][2]}`, null, { bad: [4] }, { now: [0, 1] }) }
      yield { say: 'These amounts fit. Each lies within its two limits, and at every point as much leaves as arrives.', house: draw((i) => `${x[i]}`, null, { good: upTo(points) }) }
    },
  },
  hidden: [
    { name: 'Nothing has to run', in: { points: 4, pipes: [[0, 1, 0, 3], [2, 1, 0, 2]] }, breaks: 'Taking a list of zeros for “impossible”. Here 0 litres everywhere is the only right answer.' },
    { name: 'A single pipe', in: { points: 2, pipes: [[1, 0, 1, 5]] }, breaks: 'Water that arrives somewhere and never comes back. One pipe alone can only stay empty, and this one may not.', catches: ['Does not notice that something is left'] },
    { name: 'A dead end', in: { points: 3, pipes: [[0, 1, 1, 4], [1, 0, 1, 4], [1, 2, 1, 1]] }, breaks: 'Looking only at the two limits. One litre has to run to point 2, and from there nothing leads on.', catches: ['Does not notice that something is left', 'Looks only at the largest amounts'] },
    { name: 'Two pipes side by side', in: { points: 3, pipes: [[1, 0, 2, 2], [0, 2, 6, 8], [2, 1, 0, 9], [1, 0, 1, 4]] }, breaks: 'Keeping one pipe for every two points in a table. The next one between the same points wipes out the first.', catches: ['Keeps one pipe for each two points'] },
    { name: 'A pipe in each direction', in: { points: 3, pipes: [[0, 1, 2, 5], [1, 0, 0, 1], [1, 2, 0, 3], [2, 0, 0, 3]] }, breaks: 'Mixing up a pipe with the one that runs back. Both are there, and each has limits of its own.', catches: ['Gives up when the least amounts do not fit'] },
    { name: 'Somebody has to give way', in: { points: 4, pipes: [[0, 1, 1, 3], [0, 2, 0, 1], [2, 3, 0, 1], [1, 3, 0, 1], [3, 0, 2, 2]] }, breaks: 'Never taking anything back. Whoever first sends water along 0, 1 and 3 blocks the only way for point 1, and has to give way through point 2.', catches: ['Never takes anything back'] },
    { name: 'Giving way has an end', in: { points: 4, pipes: [[0, 1, 2, 2], [1, 2, 1, 3], [2, 0, 0, 1], [1, 3, 0, 2], [3, 0, 1, 2]] }, breaks: 'Taking back more than is allowed. From 1 to 2 at least one litre has to go on running.', catches: ['Gives up when the least amounts do not fit', 'Takes back more than allowed'] },
    { name: 'Too narrow for a whole group', in: { points: 5, pipes: [[0, 1, 3, 5], [1, 2, 0, 9], [2, 1, 0, 9], [2, 3, 0, 1], [1, 3, 0, 1], [3, 4, 0, 9], [4, 0, 0, 9]] }, breaks: 'Checking each point for itself. Points 1 and 2 both look fine, but together they take in 3 and can pass on only 2.', catches: ['Does not notice that something is left', 'Looks only at the largest amounts'] },
    { name: 'Middle size, by chance', size: 40, make: 'random', breaks: 'Trying amounts pipe by pipe. With 1,000 pipes that never comes to an end.', catches: ['try-every-amount', 'Looks only at the largest amounts'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Trying amounts pipe by pipe, or keeping only one of several pipes between the same points.', catches: ['try-every-amount', 'Keeps one pipe for each two points'] },
    { name: 'Largest size, room for one litre each', size: 200, make: (r, n) => layers(r, n), breaks: 'Searching the whole house for every litre without stopping at the goal. Hundreds of searches are needed here.', catches: ['try-every-amount', 'Gives up when the least amounts do not fit'] },
    { name: 'Largest size, one litre too much', size: 200, make: (r, n) => twoParts(r, n), want: () => [], breaks: 'Finding the one place that does not fit only by trying. One litre too much comes into one half of the house.', catches: ['try-every-amount', 'Does not notice that something is left'] },
    { name: 'Largest size, many small circles', size: 200, make: (r, n) => manyParts(r, n), breaks: 'Following the water from one point only. The heating has 50 parts that do not touch, and in each of them somebody has to give way.', catches: ['Never takes anything back', 'Takes back more than allowed'] },
    { name: 'Largest amounts, all through one point', size: 200, make: (r, n) => hub(n), want: ({ pipes }) => pipes.map(() => 1000000), breaks: 'Counting what is left at a point in 32 bits, or sending one litre at a time. 2.5 billion litres arrive at point 0 and have to leave it again.', catches: ['try-every-amount', 'Gives up when the least amounts do not fit'] },
    { name: 'Largest amounts, one long circle', size: 200, make: (r, n) => circle(n), want: ({ pipes }) => pipes.map(() => 1000000), breaks: 'Sending one litre at a time. A million litres have to go round the whole house.', catches: ['try-every-amount', 'Looks only at the largest amounts'] },
  ],
  random(r, n) {
    if (n) return rings(r, upTo(n), 25 * n)
    // The picture has room for two pipes between the same points, not for more
    const points = r.int(2, 5), few = (pipes) => pipes.filter(([a, b], i) => pipes.slice(0, i).filter((p) => p.slice(0, 2).sort().join() === [a, b].sort().join()).length < 2)
    if (r.int(0, 2)) return { points, pipes: few(rings(r, upTo(points), r.int(2, 7), 3, 2).pipes) }
    return { points, pipes: few(r.list(r.int(1, 7), () => { const [a, b] = r.shuffle(upTo(points)), least = r.int(0, 2); return [a, b, least, least + r.int(0, 3)] })) }
  },
  worst: (n) => circle(n),

  approaches: [
    {
      id: 'try-every-amount',
      name: 'Try an amount for each pipe in turn',
      time: 'O(wᵐ)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of pipes and w the number of amounts a pipe can have. Each pipe multiplies the number of cases. Ten pipes with ten amounts each already make ten billion.',
      idea: [
        'Give the first pipe its least amount, then the second one, and so on. For every point, write down how much more arrives than leaves.',
        'As soon as the last pipe of a point has its amount, this difference must be 0. If it is not, try the next larger amount. If there is none, go back to the pipe before and change that one.',
      ],
      right: 'If there is an answer, its amounts are among those tried, and no case is dropped before one of its points is complete and does not fit. Such a point cannot be saved by later pipes, because none of them touches it. If all cases have failed, there is no answer.',
      use: 'For a handful of pipes with small limits, and to check a faster program.',
      views: { house: TRIED },
      *steps({ points, pipes }) {
        const draw = house({ points, pipes }), last = Array(points).fill(-1), over = Array(points).fill(0), chosen = []
        pipes.forEach(([a, b], i) => { last[a] = last[b] = i })
        const label = (i) => (i < chosen.length ? `${chosen[i]}` : `${pipes[i][2]}–${pipes[i][3]}`)
        const stack = [pipes[0][2]]
        let fails = 0
        // stack[i] is the amount that pipe i gets next
        while (stack.length) {
          const i = stack.length - 1, x = stack[i], [a, b, , most] = pipes[i]
          if (x > most) {
            stack.pop()
            if (chosen.length) { const y = chosen.pop(), [c, d] = pipes[i - 1]; over[c] += y; over[d] -= y; stack[i - 1]++ }
            continue
          }
          over[a] -= x
          over[b] += x
          const bad = [a, b].filter((p) => last[p] === i && over[p])
          chosen.push(x)
          if (bad.length) {
            if (++fails <= 12) yield { at: 'fail', say: `${i ? `Pipes 0 ${i > 1 ? 'to' : 'and'} ${i} have ${chosen.length > 9 ? 'their amounts' : list(chosen)}` : `Pipe 0 has ${x}`}. That was the last pipe at point ${bad[0]}, and ${over[bad[0]] > 0 ? `${over[bad[0]]} too many arrive there` : `${-over[bad[0]]} too few arrive there`}. Try the next amount.`, vars: { i, amount: x }, house: draw(label, null, { bad }, { now: [i] }) }
            else if (fails === 13) yield { at: 'fail', say: 'And so on. From here on only the end is shown.', vars: { i, amount: x }, house: draw(label, null, { bad }, { now: [i] }) }
            chosen.pop()
            over[a] += x
            over[b] -= x
            stack[i]++
            continue
          }
          if (i + 1 === pipes.length) break
          stack.push(pipes[i + 1][2])
        }
        yield { at: 'end', say: chosen.length ? `All pipes have an amount, and every point fits: ${chosen.join(', ')}.` : 'Every case has failed. There is no answer, so the list stays empty.', vars: {}, house: draw(label, null, chosen.length ? { good: upTo(points) } : {}) }
        return chosen
      },
      code: {
        python: `
def litres_per_pipe(points, pipes):
    last, over = [-1] * points, [0] * points
    for i, (a, b, _, _) in enumerate(pipes):
        last[a] = last[b] = i
    chosen = []

    def choose(i):
        if i == len(pipes):
            return True
        a, b, least, most = pipes[i]
        for amount in range(least, most + 1):
            over[a] -= amount
            over[b] += amount
            chosen.append(amount)
            fits = all(last[p] != i or over[p] == 0 for p in (a, b))   #@ fail
            if fits and choose(i + 1):         #@ fail
                return True
            chosen.pop()
            over[a] += amount
            over[b] -= amount
        return False

    choose(0)
    return chosen                              #@ end
`,
        js: `
function litresPerPipe(points, pipes) {
  const last = Array(points).fill(-1), over = Array(points).fill(0);
  pipes.forEach(([a, b], i) => { last[a] = last[b] = i; });
  const chosen = [];

  function choose(i) {
    if (i === pipes.length) return true;
    const [a, b, least, most] = pipes[i];
    for (let amount = least; amount <= most; amount++) {
      over[a] -= amount;
      over[b] += amount;
      chosen.push(amount);
      const fits = [a, b].every((p) => last[p] !== i || over[p] === 0);   //@ fail
      if (fits && choose(i + 1)) return true;  //@ fail
      chosen.pop();
      over[a] += amount;
      over[b] -= amount;
    }
    return false;
  }

  choose(0);
  return chosen;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] last, chosen;
  static long[] over;

  static boolean choose(int[][] pipes, int i) {
    if (i == pipes.length) return true;
    int a = pipes[i][0], b = pipes[i][1];
    for (int amount = pipes[i][2]; amount <= pipes[i][3]; amount++) {
      over[a] -= amount;
      over[b] += amount;
      chosen[i] = amount;
      boolean fits = (last[a] != i || over[a] == 0) && (last[b] != i || over[b] == 0);   //@ fail
      if (fits && choose(pipes, i + 1)) return true;   //@ fail
      over[a] += amount;
      over[b] -= amount;
    }
    return false;
  }

  static int[] litresPerPipe(int points, int[][] pipes) {
    last = new int[points];
    over = new long[points];
    chosen = new int[pipes.length];
    for (int i = 0; i < pipes.length; i++) last[pipes[i][0]] = last[pipes[i][1]] = i;
    return choose(pipes, 0) ? chosen : new int[0];   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct House {
  const vector<vector<int>>& pipes;
  vector<int> last, chosen;
  vector<long long> over;

  bool choose(int i) {
    if (i == (int)pipes.size()) return true;
    int a = pipes[i][0], b = pipes[i][1];
    for (int amount = pipes[i][2]; amount <= pipes[i][3]; amount++) {
      over[a] -= amount;
      over[b] += amount;
      chosen.push_back(amount);
      bool fits = (last[a] != i || over[a] == 0) && (last[b] != i || over[b] == 0);   //@ fail
      if (fits && choose(i + 1)) return true;  //@ fail
      chosen.pop_back();
      over[a] += amount;
      over[b] -= amount;
    }
    return false;
  }
};

vector<int> litresPerPipe(int points, const vector<vector<int>>& pipes) {
  House house{pipes, vector<int>(points, -1), {}, vector<long long>(points, 0)};
  for (int i = 0; i < (int)pipes.size(); i++) {
    house.last[pipes[i][0]] = house.last[pipes[i][1]] = i;
  }
  house.choose(0);
  return house.chosen;                         //@ end
}
`,
      },
    },
    {
      id: 'from-too-much-to-too-little',
      name: 'Begin with the least amounts and mend the points',
      time: 'O(n · m²)', space: 'O(n + m)',
      growth: false,
      cost: 'A search looks at every pipe twice at most, once in each direction. There are n · m searches at most, whatever the amounts are. In real houses a few hundred are enough, so it is a few million steps.',
      idea: [
        'Let exactly the least amount run in every pipe. No pipe freezes and none bursts, but the points do not fit: some have **too much**, others **too little**. All surpluses and all gaps add up to the same number.',
        'From a point with too much, search for the nearest point with too little. You may go along a pipe that can take more, and against a pipe that carries more than its least amount. Along the way one pipe takes more, or the other one less.',
        'Send as much as possible: what is too much, what is missing at the goal, and what the narrowest pipe allows. Every point in between still fits as before. Go on until no point has too much.',
      ],
      right: [
        'If nothing is too much any more, nothing is missing either, and no pipe has ever left its limits. So the amounts are an answer.',
        'If a search ends without a goal, look at the group of points it has reached. Every pipe that leads out of it is full, and every pipe that leads into it carries only its least amount. Still more arrives in the group than leaves it. So **even the best choice** of amounts could not save it, and there is no answer.',
      ],
      use: 'For every network with least amounts. If there is a source and a goal as well, lead an unlimited pipe from the goal back to the source, and the task looks like this one.',
      views: { house: MENDED },
      *steps({ points, pipes }) {
        const draw = house({ points, pipes }), now = pipes.map((p) => p[2]), over = surplus(points, pipes, now), out = upTo(points).map(() => [])
        pipes.forEach(([a, b], i) => { out[a].push([b, i, 1]); out[b].push([a, i, -1]) })
        const room = (i, way) => (way > 0 ? pipes[i][3] - now[i] : now[i] - pipes[i][2]), label = (i) => `${now[i]}/${pipes[i][3]}`
        const colours = () => ({ pair: upTo(points).filter((p) => over[p] > 0), bad: upTo(points).filter((p) => over[p] < 0) })
        const much = upTo(points).filter((p) => over[p] > 0), little = upTo(points).filter((p) => over[p] < 0)
        yield { at: 'least', say: much.length ? `Every pipe carries its least amount. Now ${much.length > 1 ? 'points' : 'point'} ${list(much)} ${much.length > 1 ? 'have' : 'has'} too much, and ${little.length > 1 ? 'points' : 'point'} ${list(little)} ${little.length > 1 ? 'have' : 'has'} too little.` : 'Every pipe carries its least amount, and by luck every point fits already.', vars: {}, house: draw(label, over, colours()) }
        for (let start = 0; start < points; start++) {
          while (over[start] > 0) {
            const came = Array(points).fill(null), queue = [start], seen = new Set([start])
            let goal = -1
            for (const p of queue) {
              if (over[p] < 0) { goal = p; break }
              for (const [q, i, way] of out[p]) if (room(i, way) > 0 && !seen.has(q)) { seen.add(q); came[q] = [p, i, way]; queue.push(q) }
            }
            if (goal < 0) {
              yield { at: 'stuck', say: `From point ${start} you get to ${queue.length > 1 ? list(queue) : 'no other point'}, and nobody there has too little. All pipes out of this group are full, those into it at their least. It is impossible.`, vars: { start }, house: draw(label, over, { bad: queue }) }
              return []
            }
            const way = []
            for (let p = goal; p !== start; p = came[p][0]) way.unshift(came[p])
            const amount = Math.min(over[start], -over[goal], ...way.map(([, i, w]) => room(i, w))), back = way.filter(([, , w]) => w < 0).map(([, i]) => i), had = over[start], gap = -over[goal]
            for (const [, i, w] of way) now[i] += w * amount
            over[start] -= amount
            over[goal] += amount
            const names = [...way.map(([p]) => p), goal]
            yield { at: ['find', 'send'], say: `Point ${start} has ${had} too much, and point ${goal} lacks ${gap}. Send ${amount} along ${names.join(', ')}.${back.length ? ` From ${names[way.findIndex(([, , w]) => w < 0)]} to ${names[way.findIndex(([, , w]) => w < 0) + 1]} it goes against the arrow, so ${amount} less runs there.` : ''}`, vars: { start, goal, amount }, house: draw(label, over, { now: [start], good: [goal] }, { good: way.filter(([, , w]) => w > 0).map(([, i]) => i), bad: back }) }
          }
        }
        yield { at: 'end', say: `No point has too much any more, so none has too little. The amounts are ${now.join(', ')}.`, vars: {}, house: draw(label, over, { good: upTo(points) }) }
        return now
      },
      code: {
        python: `
def litres_per_pipe(points, pipes):
    out, over = [[] for _ in range(points)], [0] * points
    to, room = [], []                          # line 2 * i is pipe i, 2 * i + 1 goes against it
    for a, b, least, most in pipes:
        out[a].append(len(to))
        out[b].append(len(to) + 1)
        to += [b, a]
        room += [most - least, 0]
        over[a] -= least                       #@ least
        over[b] += least                       #@ least

    def find(start):
        came = [-1] * points
        came[start] = -2
        queue = [start]
        for p in queue:
            if over[p] < 0:
                return p, came
            for e in out[p]:
                if room[e] > 0 and came[to[e]] == -1:   #@ find
                    came[to[e]] = e            #@ find
                    queue.append(to[e])
        return -1, came

    for start in range(points):
        while over[start] > 0:
            goal, came = find(start)
            if goal < 0:
                return []                      #@ stuck
            way, p = [], goal
            while p != start:
                way.append(came[p])
                p = to[came[p] ^ 1]
            amount = min(over[start], -over[goal], min(room[e] for e in way))
            over[start] -= amount              #@ send
            over[goal] += amount               #@ send
            for e in way:
                room[e] -= amount              #@ send
                room[e ^ 1] += amount          #@ send
    return [least + room[2 * i + 1] for i, (_, _, least, _) in enumerate(pipes)]   #@ end
`,
        js: `
function litresPerPipe(points, pipes) {
  const out = Array.from({ length: points }, () => []), over = Array(points).fill(0);
  const to = [], room = [];                    // line 2 * i is pipe i, 2 * i + 1 goes against it
  for (const [a, b, least, most] of pipes) {
    out[a].push(to.length);
    out[b].push(to.length + 1);
    to.push(b, a);
    room.push(most - least, 0);
    over[a] -= least;                          //@ least
    over[b] += least;                          //@ least
  }

  function find(start) {
    const came = Array(points).fill(-1), queue = [start];
    came[start] = -2;
    for (const p of queue) {
      if (over[p] < 0) return { goal: p, came };
      for (const e of out[p]) {
        if (room[e] === 0 || came[to[e]] !== -1) continue;   //@ find
        came[to[e]] = e;                       //@ find
        queue.push(to[e]);
      }
    }
    return { goal: -1, came };
  }

  for (let start = 0; start < points; start++) {
    while (over[start] > 0) {
      const { goal, came } = find(start);
      if (goal < 0) return [];                 //@ stuck
      const way = [];
      for (let p = goal; p !== start; p = to[came[p] ^ 1]) way.push(came[p]);
      const amount = Math.min(over[start], -over[goal], ...way.map((e) => room[e]));
      over[start] -= amount;                   //@ send
      over[goal] += amount;                    //@ send
      for (const e of way) {
        room[e] -= amount;                     //@ send
        room[e ^ 1] += amount;                 //@ send
      }
    }
  }
  return pipes.map(([, , least], i) => least + room[2 * i + 1]);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] to, room, came;
  static long[] over;

  static int find(int start) {
    Arrays.fill(came, -1);
    came[start] = -2;
    int[] queue = new int[came.length];
    queue[0] = start;
    for (int head = 0, end = 1; head < end; head++) {
      int p = queue[head];
      if (over[p] < 0) return p;
      for (int e : out.get(p)) {
        if (room[e] == 0 || came[to[e]] != -1) continue;   //@ find
        came[to[e]] = e;                       //@ find
        queue[end++] = to[e];
      }
    }
    return -1;
  }

  static int[] litresPerPipe(int points, int[][] pipes) {
    int m = pipes.length;
    out = new ArrayList<>();
    for (int p = 0; p < points; p++) out.add(new ArrayList<>());
    to = new int[2 * m];                       // line 2 * i is pipe i, 2 * i + 1 goes against it
    room = new int[2 * m];
    came = new int[points];
    over = new long[points];
    for (int i = 0; i < m; i++) {
      int a = pipes[i][0], b = pipes[i][1];
      out.get(a).add(2 * i);
      out.get(b).add(2 * i + 1);
      to[2 * i] = b;
      to[2 * i + 1] = a;
      room[2 * i] = pipes[i][3] - pipes[i][2];
      over[a] -= pipes[i][2];                  //@ least
      over[b] += pipes[i][2];                  //@ least
    }

    for (int start = 0; start < points; start++) {
      while (over[start] > 0) {
        int goal = find(start);
        if (goal < 0) return new int[0];       //@ stuck
        long most = Math.min(over[start], -over[goal]);
        for (int p = goal; p != start; p = to[came[p] ^ 1]) {
          most = Math.min(most, room[came[p]]);
        }
        int amount = (int) most;
        over[start] -= amount;                 //@ send
        over[goal] += amount;                  //@ send
        for (int p = goal; p != start; p = to[came[p] ^ 1]) {
          room[came[p]] -= amount;             //@ send
          room[came[p] ^ 1] += amount;         //@ send
        }
      }
    }
    int[] litres = new int[m];
    for (int i = 0; i < m; i++) litres[i] = pipes[i][2] + room[2 * i + 1];   //@ end
    return litres;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct House {
  vector<vector<int>> out;
  vector<int> to, room, came;                  // line 2 * i is pipe i, 2 * i + 1 goes against it
  vector<long long> over;

  int find(int start) {
    came.assign(out.size(), -1);
    came[start] = -2;
    vector<int> queue = {start};
    for (size_t head = 0; head < queue.size(); head++) {
      int p = queue[head];
      if (over[p] < 0) return p;
      for (int e : out[p]) {
        if (room[e] == 0 || came[to[e]] != -1) continue;   //@ find
        came[to[e]] = e;                       //@ find
        queue.push_back(to[e]);
      }
    }
    return -1;
  }
};

vector<int> litresPerPipe(int points, const vector<vector<int>>& pipes) {
  House house;
  auto& [out, to, room, came, over] = house;
  out.resize(points);
  over.assign(points, 0);
  for (const auto& pipe : pipes) {
    int a = pipe[0], b = pipe[1], e = to.size();
    out[a].push_back(e);
    out[b].push_back(e + 1);
    to.insert(to.end(), {b, a});
    room.insert(room.end(), {pipe[3] - pipe[2], 0});
    over[a] -= pipe[2];                        //@ least
    over[b] += pipe[2];                        //@ least
  }

  for (int start = 0; start < points; start++) {
    while (over[start] > 0) {
      int goal = house.find(start);
      if (goal < 0) return {};                 //@ stuck
      long long amount = min(over[start], -over[goal]);
      for (int p = goal; p != start; p = to[came[p] ^ 1]) {
        amount = min(amount, (long long)room[came[p]]);
      }
      over[start] -= amount;                   //@ send
      over[goal] += amount;                    //@ send
      for (int p = goal; p != start; p = to[came[p] ^ 1]) {
        room[came[p]] -= amount;               //@ send
        room[came[p] ^ 1] += amount;           //@ send
      }
    }
  }
  vector<int> litres;
  for (size_t i = 0; i < pipes.size(); i++) litres.push_back(pipes[i][2] + room[2 * i + 1]);   //@ end
  return litres;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks only at the largest amounts', js: `
function litresPerPipe(points, pipes) {
  return pipes.map(() => 0);
}
` },
    { name: 'Gives up when the least amounts do not fit', js: `
function litresPerPipe(points, pipes) {
  const over = Array(points).fill(0);
  for (const [a, b, least] of pipes) { over[a] -= least; over[b] += least; }
  return over.every((x) => x === 0) ? pipes.map((p) => p[2]) : [];
}
` },
    { name: 'Does not notice that something is left', js: mendWith({ stuck: 'break' }) },
    { name: 'Never takes anything back', js: mendWith({ use: 'e % 2 === 0 && ' }) },
    { name: 'Takes back more than allowed', js: mendWith({ back: 'least' }) },
    { name: 'Keeps one pipe for each two points', js: mendWith({ name: 'mend' }) + `
function litresPerPipe(points, pipes) {
  const table = new Map(pipes.map((p) => [p[0] + ',' + p[1], p])), keys = [...table.keys()];
  const litres = mend(points, [...table.values()]);
  return litres.length ? pipes.map((p) => litres[keys.indexOf(p[0] + ',' + p[1])]) : [];
}
` },
  ],
  mistakes: [
    { title: 'Forgetting to look whether something is left', text: 'If no way is found, some water is still too much at a point. Then the amounts are within their limits, but they do not fit together. The answer is the empty list.', wrong: 'Does not notice that something is left', shows: { points: 2, pipes: [[0, 1, 3, 4], [1, 0, 1, 2]] } },
    { title: 'Sending water forward only', text: 'An earlier way can block a later one. A search has to be allowed to go against a pipe and take back what was sent through it. Without that you call houses impossible that are not.', wrong: 'Never takes anything back', shows: { points: 4, pipes: [[0, 1, 1, 2], [0, 2, 0, 1], [2, 3, 0, 1], [1, 3, 0, 1], [3, 0, 2, 2]] } },
    { title: 'Taking back the least amount too', text: 'Against a pipe you may send only what runs in it **beyond** its least amount. At the start that is 0, not the least amount. Otherwise the pipe freezes, and the points look fine all the same.', wrong: 'Takes back more than allowed', shows: { points: 3, pipes: [[0, 1, 2, 3], [1, 0, 1, 1]] } },
    { title: 'One number for each two points', text: 'Two pipes between the same points are two pipes, each with limits of its own. Number the pipes, and keep the amounts by number, not in a table of points.', wrong: 'Keeps one pipe for each two points', shows: { points: 3, pipes: [[0, 1, 1, 1], [0, 1, 2, 2], [1, 2, 3, 3], [2, 0, 3, 3]] } },
  ],
  questions: [
    { q: 'How do books describe this?', a: 'They add a helper source with a pipe to every point that has too much, and a helper goal with a pipe from every point that has too little. Then they look for the largest flow between the two. If all pipes of the source are full, the sum of both amounts is an answer. It is the same calculation.' },
    { q: 'Could it be faster?', a: 'Yes, with a plan of levels that serves many ways at once (Dinic’s algorithm). For 200 points that is not needed. With 10,000 points it would be worth the effort.' },
    { q: 'What if water comes in at one point and leaves at another?', a: 'Add a pipe from the outlet back to the inlet, with the least amount 0 and no upper limit. Now the water runs in circles again. Its amount is what passes through the house.' },
    { q: 'How can I prove to somebody that it is impossible?', a: 'Show the group of points from the last search. Add up the least amounts of the pipes that lead into it and the largest amounts of those that lead out. The first sum is larger, and anybody can check that.' },
  ],
  related: ['how-much-flows-through', 'weakest-spot-of-a-network', 'machines-and-orders-that-pay-off', 'is-the-flow-allowed'],
}

// Circles of water laid over each other, and limits round about what runs then: so there is always an answer
function rings(r, places, count, top = 20000, slack = 9000) {
  const runs = []
  while (runs.length < count) {
    const left = count - runs.length, long = Math.min(r.int(2, 7), places.length, left)
    if (left < 2) break
    // Not a single pipe may be left over in the end, so such a circle is one longer
    const at = r.shuffle(places).slice(0, left - long === 1 ? long + 1 : long), x = r.int(0, top)
    at.forEach((p, i) => runs.push([p, at[(i + 1) % at.length], x]))
  }
  return { points: places.length, pipes: r.shuffle(runs).map(([a, b, x]) => [a, b, Math.max(0, x - r.int(0, slack)), x + r.int(0, slack)]) }
}
// The points stand in layers, each joined with all points of the next one by pipes for one litre. From the last layer everything has to come back.
function layers(r, n) {
  const wide = Math.max(1, n >> 3), deep = Math.floor(n / wide), mix = r.shuffle(upTo(n)), at = (k, i) => mix[k * wide + i]
  const pipes = upTo(deep - 1).flatMap((k) => upTo(wide).flatMap((i) => upTo(wide).map((j) => [at(k, i), at(k + 1, j), 0, 1])))
  return { points: n, pipes: r.shuffle([...pipes, ...upTo(wide).map((i) => [at(deep - 1, i), at(0, i), wide, wide])]) }
}
// Two halves of the house, each with circles of its own. What has to come over is one litre more than what can go back.
function twoParts(r, n) {
  const mix = r.shuffle(upTo(n)), half = n >> 1, left = mix.slice(0, half), right = mix.slice(half)
  const across = upTo(Math.min(20, n)).map(() => [r.pick(left), r.pick(right), 0, r.int(1, 40000)]), sum = across.reduce((s, p) => s + p[3], 0)
  return { points: n, pipes: r.shuffle([...rings(r, left, 12 * n).pipes, ...rings(r, right, 12 * n).pipes, ...across, [right[0], left[0], sum + 1, 1000000]]) }
}
// Groups of four points. In each one the nearest way for the first point blocks the only way for the second one.
function manyParts(r, n) {
  const parts = upTo(Math.max(1, n >> 2)).map((k) => [[0, 1, 1, 3], [0, 2, 0, 1], [2, 3, 0, 1], [1, 3, 0, 1], [3, 0, 2, 2]].map(([a, b, x, y]) => [4 * k + a, 4 * k + b, x, y]))
  return { points: Math.max(4, n), pipes: r.shuffle(parts).flat() }
}
// One circle through all points. The last pipe needs a million litres, so all the others do.
function circle(n) {
  return { points: n, pipes: upTo(n).map((i) => [i, (i + 1) % n, i < n - 1 ? 0 : 1000000, 1000000]) }
}
// Half of the pipes bring a million litres each to point 0. The other half can just carry all of it away again.
function hub(n) {
  const other = (i) => 1 + (i % (n - 1))
  return { points: n, pipes: [...upTo(2500).map((i) => [other(i), 0, 1000000, 1000000]), ...upTo(2500).map((i) => [0, other(i), 0, 1000000])] }
}
// The good way with one thing changed, for the answers that are wrong
function mendWith({ stuck = 'return []', use = '', back = '0', name = 'litresPerPipe' }) {
  return `
function ${name}(points, pipes) {
  const out = Array.from({ length: points }, () => []), over = Array(points).fill(0), to = [], room = [];
  for (const [a, b, least, most] of pipes) {
    out[a].push(to.length); out[b].push(to.length + 1);
    to.push(b, a); room.push(most - least, ${back});
    over[a] -= least; over[b] += least;
  }
  const first = [...room];
  for (let start = 0; start < points; start++) {
    while (over[start] > 0) {
      const came = Array(points).fill(-1), queue = [start];
      let goal = -1;
      came[start] = -2;
      for (const p of queue) {
        if (over[p] < 0) { goal = p; break; }
        for (const e of out[p]) if (${use}room[e] > 0 && came[to[e]] === -1) { came[to[e]] = e; queue.push(to[e]); }
      }
      if (goal < 0) ${stuck};
      const way = [];
      for (let p = goal; p !== start; p = to[came[p] ^ 1]) way.push(came[p]);
      const amount = Math.min(over[start], -over[goal], ...way.map((e) => room[e]));
      over[start] -= amount; over[goal] += amount;
      for (const e of way) { room[e] -= amount; room[e ^ 1] += amount; }
    }
  }
  return pipes.map(([, , least], i) => least + first[2 * i] - room[2 * i]);
}
`
}
