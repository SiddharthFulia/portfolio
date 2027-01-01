const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const seconds = (k) => (k === 1 ? '1 second' : `${k} seconds`)
const FIRST = [[0, 1, 2], [2, 0, 4], [1, 2, 2], [1, 3, 1], [4, 2, 1], [3, 4, 3], [3, 5, 2], [5, 4, 1]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 0.7], [1, 0], [1, 1.4], [2.2, 0], [2.2, 1.4], [3.2, 0.7]] } : {})
const picture = (roads, notes) => ({ nodes: notes.map((_, v) => v), edges: roads, notes, ...spots(roads) })
// Seconds to wait at a light when one comes at a certain time
const waitAt = ([green, red, shift], time) => { const phase = (time + shift) % (green + red); return phase < green ? 0 : green + red - phase }
// The stretches of green up to a certain second, one row for each crossing but the last
function greens(lights, until) {
  const bars = [], row = []
  for (const [v, [green, red, shift]] of lights.slice(0, -1).entries()) {
    if (!red) { bars.push([0, until, `${v}`]); row.push(v); continue }
    for (let from = -shift; from < until; from += green + red) if (from + green > 0) { bars.push([Math.max(0, from), Math.min(until, from + green), `${v}`]); row.push(v) }
  }
  return { bars, row }
}
// Earliest arrivals in a small town
function arrivals(lights, roads) {
  const at = lights.map(() => Infinity)
  at[0] = 0
  for (let round = 0; round < lights.length; round++) for (const [a, b, s] of roads) for (const [u, v] of [[a, b], [b, a]]) if (at[u] < Infinity) at[v] = Math.min(at[v], at[u] + waitAt(lights[u], at[u]) + s)
  return at
}
const anyLight = (r, most) => { const green = r.int(1, most), red = r.int(0, most); return [green, red, r.int(0, green + red - 1)] }
// A long town: each crossing is joined to some that lie a little nearer to crossing 0
function longTown(r, n, m) {
  const roads = range(1, n).map((v) => [Math.max(0, v - r.int(1, 3)), v, r.int(1, 1000)])
  while (roads.length < m) { const a = r.int(0, n - 2); roads.push([a, Math.min(n - 1, a + r.int(1, 3)), r.int(1, 1000)]) }
  return r.shuffle(roads)
}
// All crossings in a row, the roads listed from the far end, each several times
const row = (n, m, length) => range(0, m).map((i) => { const a = n - 2 - Math.floor((i * (n - 1)) / m); return [a, a + 1, length(i)] })
// The best solution with some lines changed, for the wrong answers
const changed = ({ turn = 'green + red - phase', shift = 'shift', stop = 'phase >= green', who = 'true', end = 'time', back = 'near[b].push([a, s]);' }) => `
function earliestArrival(lights, roads) {
  const n = lights.length, near = lights.map(() => []), arrive = Array(n).fill(Infinity), heap = [[0, 0]];
  for (const [a, b, s] of roads) { near[a].push([b, s]); ${back} }
  arrive[0] = 0;
  while (heap.length) {
    const top = heap[0], last = heap.pop(), a = top[1];
    let time = top[0];
    if (heap.length) {
      heap[0] = last;
      for (let i = 0, kid; (kid = 2 * i + 1) < heap.length; i = kid) {
        if (kid + 1 < heap.length && heap[kid + 1][0] < heap[kid][0]) kid++;
        if (heap[i][0] <= heap[kid][0]) break;
        [heap[i], heap[kid]] = [heap[kid], heap[i]];
      }
    }
    if (time > arrive[a]) continue;
    const [green, red, shift] = lights[a], phase = (time + ${shift}) % (green + red);
    if (a === n - 1) return ${end};
    if (${stop} && ${who}) time += ${turn};
    for (const [b, s] of near[a]) {
      if (time + s >= arrive[b]) continue;
      arrive[b] = time + s;
      let i = heap.push([arrive[b], b]) - 1;
      for (let up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
    }
  }
  return -1;
}
`

export default {
  rank: 16014,
  title: 'Way with traffic lights',
  also: ['time-dependent shortest path', 'earliest arrival with periodic signals', 'Dijkstra with waiting times'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['shortest path', 'heap', 'remainders', 'graph'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'An ice cream van must be at the beach as early as possible, and at every crossing stands a light. When may it go on, and which way is the quickest?',

  task: [
    'An ice cream van leaves the factory at crossing 0 at second 0 and wants to be at the beach, the **last** crossing, as early as possible. Crossings are numbered from 0. An entry `[a, b, s]` of `roads` is a road between two crossings that takes `s` seconds in either direction.',
    'At crossing `v` stands a light with `lights[v] = [green, red, shift]`. It is green for `green` seconds, then red for `red` seconds, then green again, and so on. At second 0 it has been `shift` seconds in this cycle already. With `[4, 5, 6]` the 4 green seconds are over at the start, and 2 of the 5 red ones.',
    'The van may leave a crossing only while its light is green, and this holds for the factory as well. In the very second in which the red begins it has to wait. At the beach it need not wait. Return the second in which it arrives, or -1 if no way leads there.',
  ],
  call: {
    name: 'earliestArrival',
    takes: {
      lights: { type: 'int[][]', label: 'Lights (green, red, shift)', min: 0, max: 999, least: 1, upTo: 20000, most: 6 },
      roads: { type: 'int[][]', label: 'Roads (two crossings, seconds)', min: 0, max: 19999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ lights, roads }) {
      const n = lights.length
      for (const light of lights) {
        if (light.length !== 3) return 'Each light needs its green seconds, its red seconds and its shift, such as [4, 5, 0].'
        if (light[0] < 1 || light[0] > 500 || light[1] > 500) return 'A light is green for 1 to 500 seconds and red for 0 to 500.'
        if (light[2] >= light[0] + light[1]) return `The shift ${light[2]} is not inside the cycle of ${light[0] + light[1]} seconds.`
      }
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two crossings and its seconds, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no crossing ${Math.max(road[0], road[1])}. With ${n} lights the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from crossing ${road[0]} to itself.`
        if (road[2] < 1 || road[2] > 1000) return 'A road takes 1 to 1,000 seconds.'
      }
    },
  },
  examples: [
    { in: { lights: [[4, 5, 6], [5, 2, 0], [2, 5, 6], [4, 4, 4], [3, 1, 2], [4, 5, 2]], roads: FIRST }, out: 11, why: 'The van waits 3 seconds at 0 and is at crossing 2 at second 7. After 1 second more it goes on and is at 4 at second 9. There it waits 1 second again and arrives at 11. Over 1 and 3 the roads are shorter, but the lights make it 14.' },
    { in: { lights: [[3, 2, 0], [2, 4, 1], [1, 9, 4]], roads: [[1, 0, 4], [2, 1, 5]] }, out: 10, why: 'The light at 0 is green. At second 4 the van is at crossing 1, where it is red for 1 second more. It goes on at 5 and arrives at 10. The last light is red then, but that does not matter.' },
    { in: { lights: [[2, 2, 0], [2, 2, 0], [2, 2, 0]], roads: [[0, 1, 3]] }, out: -1, why: 'No road leads to crossing 2.' },
  ],
  limits: [
    { is: '1 to 20,000 crossings' },
    { is: '0 to 100,000 roads', so: 'Going through all roads once for every crossing on the way would be up to 2 billion steps, each with a division.' },
    { is: 'Green lasts 1 to 500 seconds, red 0 to 500', so: 'A light with 0 red seconds is always green. No wait is longer than 500 seconds.', met: ({ lights }) => lights.some((l) => l[0] === 500) && lights.some((l) => l[1] === 500) },
    { is: 'Each road takes 1 to 1,000 seconds', so: 'Even with all waiting the arrival stays below 30,000,000.', met: ({ roads }) => roads.some((x) => x[2] === 1000) },
  ],
  hints: [
    'You come to a light at second t. How do you find out with one division where in its cycle it is, and how long you have to wait?',
    'Can it ever pay to come to a crossing later than necessary? Compare two vans at the same light, one a little earlier than the other.',
    'If being early is never bad, one number for each crossing is enough: the earliest arrival. What does the usual method for shortest ways need to know besides?',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'crossings and roads with their seconds' }, green: { type: 'intervals', label: 'when the light of each crossing is green' } },
    *steps({ lights, roads }) {
      const wide = greens(lights, 15), draw = (say, now, tone = {}, paths = {}, bars = {}) => ({ say, vars: { time: now }, town: { ...picture(roads, lights.map(() => '')), tone: { kept: [5], ...tone }, paths }, green: { ...wide, at: { now }, tone: bars } })
      const of = (v) => range(0, wide.row.length).filter((i) => wide.row[i] === v)
      yield draw('Each row below shows one light. Green is where a bar is, and in the gaps it is red.', 0)
      yield draw('At second 0 the light at crossing 0 is red. The van has to wait until second 3.', 3, { now: [0] }, {}, { now: of(0) })
      yield draw('Over crossing 1 it is there at second 5. In this very second the red begins, so it waits until 7.', 5, { bad: [1] }, { now: [[0, 1]] }, { bad: of(1) })
      yield draw('Over crossing 2 it is there at 7 and waits for 1 second. At second 8 it goes on to 4.', 7, { now: [2] }, { now: [[2, 0]] }, { now: of(2) })
      yield draw('At crossing 4 it is second 9, and it is red for 1 second. At 10 the van goes on to the beach.', 9, { now: [4] }, { now: [[2, 0], [4, 2]] }, { now: of(4) })
      yield draw('At second 11 it arrives. The way over 1 and 3 takes 5 seconds of driving, but it ends at second 14.', 11, { good: [0, 2, 4, 5] }, { good: [[2, 0], [4, 2], [5, 4]], bad: [[0, 1], [1, 3], [3, 5]] })
    },
  },
  hidden: [
    { name: 'The factory is at the beach', in: { lights: [[1, 9, 5]], roads: [] }, breaks: 'Waiting for green although the van has arrived. With one crossing the answer is 0.', catches: ['Waits at the beach, too'] },
    { name: 'Red at the start', in: { lights: [[3, 4, 3], [5, 0, 0]], roads: [[0, 1, 2]] }, breaks: 'Driving off at second 0 without looking. The light at crossing 0 has just turned red, and it stays so for 4 seconds.', catches: ['Does not look at the first light'] },
    { name: 'Just as the red begins', in: { lights: [[9, 1, 0], [6, 3, 0], [1, 0, 0]], roads: [[0, 1, 6], [1, 2, 1]] }, breaks: 'Driving on in the second in which green ends. The green seconds are those from 0 to 5, and at 6 it is red.', catches: ['Drives in the first red second'] },
    { name: 'One second before green', in: { lights: [[500, 500, 999], [1, 0, 0]], roads: [[0, 1, 5]] }, breaks: 'Waiting for 500 seconds, or for a whole cycle. At second 0 the last red second runs, so the van goes on at second 1.', catches: ['Waits for the whole red phase'] },
    { name: 'Half of the red is over', in: { lights: [[9, 1, 0], [2, 6, 0], [1, 0, 0]], roads: [[0, 1, 5], [1, 2, 1]] }, breaks: 'Waiting for all red seconds. At second 5 three of the six are over, so only three are left.', catches: ['Waits for the whole red phase'] },
    { name: 'The light began earlier', in: { lights: [[9, 1, 0], [3, 5, 4], [1, 0, 0]], roads: [[0, 1, 4], [1, 2, 1]] }, breaks: 'Forgetting the shift. At second 4 the light is at the beginning of its cycle, not in the middle.', catches: ['Forgets the shift'] },
    { name: 'The shorter road, the longer wait', in: { lights: [[9, 1, 0], [1, 9, 0], [5, 0, 0], [1, 0, 0]], roads: [[0, 1, 1], [1, 3, 1], [0, 2, 4], [2, 3, 4]] }, breaks: 'Choosing the way by the roads alone. Over 1 it is 2 seconds of driving, but 9 of waiting.', catches: ['Finds the shortest way first, then waits'] },
    { name: 'Roads named from the far end', in: { lights: [[5, 5, 0], [5, 5, 0], [5, 5, 0]], roads: [[2, 1, 2], [1, 0, 2]] }, breaks: 'Driving each road from its first crossing to its second only.', catches: ['Uses each road in one direction only'] },
    { name: 'Largest size, a round square', size: 100000, make: (r, m) => { const n = Math.min(20000, Math.max(3, Math.floor(m / 5))); return { lights: r.list(n, () => anyLight(r, 500)), roads: range(0, m).map((i) => (i < n - 1 ? [0, i + 1, i === n - 2 ? 1000 : r.int(1, 400)] : [1 + (i % (n - 1)), 1 + ((i + 1 + (i % 7)) % (n - 1)), r.int(1, 400)])).filter((p) => p[0] !== p[1]) } }, breaks: 'Forgetting a light somewhere. All crossings lie around one square, and the quickest way leads over several of them.', catches: ['Forgets the shift'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Choosing the way by the roads alone. With thousands of lights on the way this is far from the best.', catches: ['rounds', 'Finds the shortest way first, then waits'] },
    { name: 'Largest size, all in a row', size: 100000, make: (r, m) => { const n = Math.min(20000, Math.max(2, Math.floor(m / 5))); return { lights: r.list(n, () => anyLight(r, 500)), roads: row(n, m, () => r.int(1, 1000)) } }, breaks: 'Going over all roads in rounds. They are listed from the far end, so each round gets one crossing further.', catches: ['rounds', 'Waits for the whole red phase'] },
    { name: 'Largest size, always the full red', size: 100000, make: (r, m) => { const n = Math.min(20000, Math.max(2, Math.floor(m / 5))); return { lights: range(0, n).map((v) => [500, 500, v % 2 ? 0 : 500]), roads: row(n, m, () => 1000) } }, want: ({ lights }) => (lights.length - 1) * 1500, breaks: 'Driving on in the second in which the red begins. That happens at each of the 19,999 lights on the way.', catches: ['rounds', 'Drives in the first red second'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(20000, Math.max(3, Math.floor(n / 5))); return { lights: r.list(size, () => anyLight(r, 500)), roads: longTown(r, size, n) } }
    const few = r.int(3, 6), pairs = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(few - 1, 8))
    return { lights: r.list(few, () => anyLight(r, 4)), roads: pairs.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 5)] : [b, a, r.int(1, 5)])) }
  },
  worst: (n) => ({ lights: range(0, n).map((v) => [2, 3, v % 5]), roads: row(n, 2 * n, () => 2) }),

  approaches: [
    {
      id: 'rounds',
      name: 'Improve the arrivals in rounds',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'Each round looks at every road in both directions. If the roads are listed in a bad order, a round carries the van one crossing further, so up to 20,000 rounds with 200,000 looks are needed.',
      idea: [
        'Write a function that says when a van that comes to a light at second `t` can go on. Its place in the cycle is `(t + shift) % (green + red)`. If that is less than `green`, it goes on at once. Otherwise it waits for the rest of the cycle.',
        'Keep the earliest arrival found so far for every crossing. In each round go through all roads, work out the arrival over each, and write down what is earlier. Stop when a round brings nothing new.',
      ],
      right: 'After k rounds every crossing has an arrival at least as early as the best way with k roads. This uses that coming earlier never means going on later: whoever comes earlier either drives off at once or waits at most for the same green. So only the earliest arrival at a crossing matters, and a best way comes to none twice.',
      use: 'For small towns, or to check a quicker program.',
      views: { town: { type: 'graph', label: 'earliest arrival beside each crossing' }, green: { type: 'intervals', label: 'when the light of each crossing is green' } },
      *steps({ lights, roads }) {
        const n = lights.length, final = arrivals(lights, roads), until = Math.max(6, ...final.filter((x) => x < Infinity)) + 3, wide = greens(lights, until), arrive = lights.map(() => Infinity)
        const draw = (at, say, vars, now, tone = {}, paths = {}) => ({ at, say, vars, town: { ...picture(roads, [...arrive]), tone, paths }, green: { ...wide, at: now === undefined ? {} : { now } } })
        arrive[0] = 0
        yield draw('begin', 'The van is at crossing 0 at second 0. Nothing is known about the others.', {}, 0, { now: [0] })
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          const better = new Set(), over = []
          for (const [a, b, s] of roads) for (const [u, v] of [[a, b], [b, a]]) {
            if (arrive[u] === Infinity) continue
            const t = arrive[u] + waitAt(lights[u], arrive[u]) + s
            if (t < arrive[v]) { arrive[v] = t; changed = true; better.add(v); over.push([a, b]) }
          }
          yield draw(changed ? ['look', 'better'] : ['look', 'still'], changed ? `Round ${round}: each road, with the wait before it. Earlier now: ${[...better].map((v) => `${v} at ${arrive[v]}`).join(', ')}.` : `Round ${round} brings nothing new, so all arrivals are final.`, { changed }, undefined, { now: [...better] }, { now: over })
        }
        const answer = arrive[n - 1] === Infinity ? -1 : arrive[n - 1]
        yield draw('end', answer < 0 ? `Crossing ${n - 1} was never reached, so the answer is -1.` : `The beach is crossing ${n - 1}. The van arrives at second ${answer}, whatever its light says.`, {}, answer < 0 ? undefined : answer, { [answer < 0 ? 'bad' : 'good']: [n - 1] })
        return answer
      },
      code: {
        python: `
def go_on(light, time):
    green, red, shift = light                        #@ look
    phase = (time + shift) % (green + red)           #@ look
    return time if phase < green else time + green + red - phase


def earliest_arrival(lights, roads):
    far = float("inf")
    arrive = [far] * len(lights)                     #@ begin
    arrive[0] = 0                                    #@ begin
    changed = True
    while changed:
        changed = False                              #@ still
        for a, b, s in roads:                        #@ look
            for u, v in (a, b), (b, a):
                if arrive[u] == far:
                    continue
                time = go_on(lights[u], arrive[u]) + s         #@ look
                if time < arrive[v]:                 #@ look
                    arrive[v] = time                 #@ better
                    changed = True                   #@ better
    return arrive[-1] if arrive[-1] < far else -1    #@ end
`,
        js: `
function goOn([green, red, shift], time) {           //@ look
  const phase = (time + shift) % (green + red);      //@ look
  return phase < green ? time : time + green + red - phase;    //@ look
}

function earliestArrival(lights, roads) {
  const n = lights.length;
  const arrive = Array(n).fill(Infinity);            //@ begin
  arrive[0] = 0;                                     //@ begin
  const drive = (u, v, s) => {
    if (arrive[u] === Infinity) return false;
    const time = goOn(lights[u], arrive[u]) + s;     //@ look
    if (time >= arrive[v]) return false;             //@ look
    arrive[v] = time;                                //@ better
    return true;                                     //@ better
  };

  let changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (const [a, b, s] of roads) {                 //@ look
      if (drive(a, b, s)) changed = true;
      if (drive(b, a, s)) changed = true;
    }
  }
  return arrive[n - 1] < Infinity ? arrive[n - 1] : -1;        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 1_000_000_000;
  static int[] arrive;

  static int goOn(int[] light, int time) {           //@ look
    int green = light[0], cycle = green + light[1];  //@ look
    int phase = (time + light[2]) % cycle;           //@ look
    return phase < green ? time : time + cycle - phase;        //@ look
  }

  static boolean drive(int[][] lights, int u, int v, int s) {
    if (arrive[u] == FAR) return false;
    int time = goOn(lights[u], arrive[u]) + s;       //@ look
    if (time >= arrive[v]) return false;             //@ look
    arrive[v] = time;                                //@ better
    return true;                                     //@ better
  }

  static int earliestArrival(int[][] lights, int[][] roads) {
    int n = lights.length;
    arrive = new int[n];
    Arrays.fill(arrive, FAR);                        //@ begin
    arrive[0] = 0;                                   //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                               //@ still
      for (int[] road : roads) {                     //@ look
        changed |= drive(lights, road[0], road[1], road[2]);
        changed |= drive(lights, road[1], road[0], road[2]);
      }
    }
    return arrive[n - 1] < FAR ? arrive[n - 1] : -1; //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int goOn(const vector<int>& light, int time) {       //@ look
  int green = light[0], cycle = green + light[1];    //@ look
  int phase = (time + light[2]) % cycle;             //@ look
  return phase < green ? time : time + cycle - phase;          //@ look
}

int earliestArrival(const vector<vector<int>>& lights, const vector<vector<int>>& roads) {
  const int FAR = 1000000000;
  vector<int> arrive(lights.size(), FAR);            //@ begin
  arrive[0] = 0;                                     //@ begin
  bool changed = true;
  auto drive = [&](int u, int v, int s) {
    if (arrive[u] == FAR) return;
    int time = goOn(lights[u], arrive[u]) + s;       //@ look
    if (time >= arrive[v]) return;                   //@ look
    arrive[v] = time;                                //@ better
    changed = true;                                  //@ better
  };

  while (changed) {
    changed = false;                                 //@ still
    for (const auto& road : roads) {                 //@ look
      drive(road[0], road[1], road[2]);
      drive(road[1], road[0], road[2]);
    }
  }
  return arrive.back() < FAR ? arrive.back() : -1;   //@ end
}
`,
      },
    },
    {
      id: 'earliest-first',
      name: 'Earliest arrival first, and wait on the way out',
      time: 'O(m log n)', space: 'O(n + m)',
      cost: 'Each road goes into the heap at most once from each side, 200,000 entries at most. The light costs one division for each crossing.',
      idea: [
        'Use the method with the heap: always take the crossing that is reached earliest. What is new is a small step between arriving and driving off. Look at the light, and if it is red, move the time on to the next green.',
        'Then try all roads from there with this later time. What goes into the heap is the second of the arrival, without any wait. So at the beach nothing is added.',
      ],
      right: [
        'The method relies on one thing: an arrival found later must never lead to an earlier one further on. That is true here. Of two vans at the same light, the later one cannot drive off first. Either the early one goes at once, or both wait for the same green, or the late one comes after this green has begun.',
        'So for each crossing only the earliest arrival counts, and waiting there longer than necessary brings nothing. And as every road takes at least 1 second, the earliest of all arrivals still waiting in the heap cannot be beaten by the others.',
      ],
      use: 'Whenever the cost of a road depends on the time at which you take it, as with trains, ferries or rush hours, as long as nobody can overtake by starting later.',
      views: { town: { type: 'graph', label: 'earliest arrival beside each crossing' }, green: { type: 'intervals', label: 'when the light of each crossing is green' }, heap: { type: 'heap', label: 'second: crossing' } },
      *steps({ lights, roads }) {
        const n = lights.length, final = arrivals(lights, roads), until = Math.max(6, ...final.filter((x) => x < Infinity)) + 3, wide = greens(lights, until), near = lights.map(() => []), arrive = lights.map(() => Infinity), heap = [], done = []
        for (const [a, b, s] of roads) { near[a].push([b, s, [a, b]]); near[b].push([a, s, [a, b]]) }
        const less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1])
        const push = (item) => { let i = heap.push(item) - 1; while (i && less(heap[i], heap[(i - 1) >> 1])) { [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]; i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(heap[kid + 1], heap[kid])) kid++; if (kid >= heap.length || !less(heap[kid], heap[i])) break; [heap[i], heap[kid]] = [heap[kid], heap[i]]; i = kid } } return top }
        const draw = (at, say, vars, now, tone = {}, paths = {}, bars = {}) => ({ at, say, vars, town: { ...picture(roads, [...arrive]), tone: { kept: done.filter((v) => !Object.values(tone).flat().includes(v)), ...tone }, paths }, green: { ...wide, at: { now }, tone: bars }, heap: { cells: heap.map(([t, v]) => `${t}: ${v}`) } })
        arrive[0] = 0
        push([0, 0])
        yield draw('begin', 'The van is at crossing 0 at second 0. That is the first entry in the heap.', {}, 0, { now: [0] })
        while (heap.length) {
          let [time, a] = pop()
          if (time > arrive[a]) { yield draw(['take', 'old'], `An old entry: crossing ${a} at second ${time}. It was reached at ${arrive[a]} already.`, { time, a }, time, { bad: [a] }); continue }
          if (a === n - 1) { yield draw(['take', 'end'], `The earliest entry is the beach, at second ${time}. Its light does not matter any more.`, { time, a }, time, { good: [a] }); return time }
          done.push(a)
          const came = time, wait = waitAt(lights[a], time), [green, red, shift] = lights[a], phase = (time + shift) % (green + red), gains = [], over = []
          time += wait
          for (const [b, s, road] of near[a]) if (time + s < arrive[b]) { arrive[b] = time + s; push([time + s, b]); gains.push(`${b} at ${time + s}`); over.push(road) }
          yield draw(['take', 'light', ...(wait ? ['wait'] : []), ...(gains.length ? ['better'] : [])], `Crossing ${a} at second ${came}. ${wait ? `Red for ${seconds(wait)} more, so go on at ${time}.` : 'Green, so go on at once.'} ${gains.length ? `Reached: ${gains.join(', ')}.` : 'No road leads to an earlier arrival.'}`, { a, phase, time }, time, { now: [a] }, { now: over }, { now: range(0, wide.row.length).filter((i) => wide.row[i] === a) })
        }
        yield draw('none', `The heap is empty, and crossing ${n - 1} was never in it. So the answer is -1.`, {}, 0, { bad: [n - 1] })
        return -1
      },
      code: {
        python: `
import heapq


def earliest_arrival(lights, roads):
    near = [[] for _ in lights]
    for a, b, s in roads:
        near[a].append((b, s))
        near[b].append((a, s))

    arrive = [float("inf")] * len(lights)            #@ begin
    arrive[0] = 0                                    #@ begin
    heap = [(0, 0)]                                  #@ begin
    while heap:
        time, a = heapq.heappop(heap)                #@ take
        if time > arrive[a]:
            continue                                 #@ old
        if a == len(lights) - 1:
            return time                              #@ end
        green, red, shift = lights[a]                #@ light
        phase = (time + shift) % (green + red)       #@ light
        if phase >= green:
            time += green + red - phase              #@ wait
        for b, s in near[a]:
            if time + s < arrive[b]:
                arrive[b] = time + s                 #@ better
                heapq.heappush(heap, (time + s, b))  #@ better
    return -1                                        #@ none
`,
        js: `
// A small heap of pairs, the earliest second on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeEarliest(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function earliestArrival(lights, roads) {
  const near = lights.map(() => []);
  for (const [a, b, s] of roads) {
    near[a].push([b, s]);
    near[b].push([a, s]);
  }

  const arrive = Array(lights.length).fill(Infinity);          //@ begin
  arrive[0] = 0;                                     //@ begin
  const heap = [[0, 0]];                             //@ begin
  while (heap.length) {
    let [time, a] = takeEarliest(heap);              //@ take
    if (time > arrive[a]) continue;                  //@ old
    if (a === lights.length - 1) return time;        //@ end
    const [green, red, shift] = lights[a];           //@ light
    const phase = (time + shift) % (green + red);    //@ light
    if (phase >= green) {
      time += green + red - phase;                   //@ wait
    }
    for (const [b, s] of near[a]) {
      if (time + s >= arrive[b]) continue;
      arrive[b] = time + s;                          //@ better
      add(heap, [time + s, b]);                      //@ better
    }
  }
  return -1;                                         //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int earliestArrival(int[][] lights, int[][] roads) {
    int n = lights.length;
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int[] arrive = new int[n];
    Arrays.fill(arrive, Integer.MAX_VALUE);          //@ begin
    arrive[0] = 0;                                   //@ begin
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    heap.add(new int[] {0, 0});                      //@ begin
    while (!heap.isEmpty()) {
      int[] top = heap.poll();                       //@ take
      int time = top[0], a = top[1];                 //@ take
      if (time > arrive[a]) continue;                //@ old
      if (a == n - 1) return time;                   //@ end
      int green = lights[a][0], cycle = green + lights[a][1];  //@ light
      int phase = (time + lights[a][2]) % cycle;     //@ light
      if (phase >= green) {
        time += cycle - phase;                       //@ wait
      }
      for (int[] road : near.get(a)) {
        int b = road[0], then = time + road[1];
        if (then >= arrive[b]) continue;
        arrive[b] = then;                            //@ better
        heap.add(new int[] {then, b});               //@ better
      }
    }
    return -1;                                       //@ none
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int earliestArrival(const vector<vector<int>>& lights, const vector<vector<int>>& roads) {
  int n = lights.size();
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> arrive(n, INT_MAX);                    //@ begin
  arrive[0] = 0;                                     //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
  heap.push({0, 0});                                 //@ begin
  while (!heap.empty()) {
    auto [time, a] = heap.top();                     //@ take
    heap.pop();                                      //@ take
    if (time > arrive[a]) continue;                  //@ old
    if (a == n - 1) return time;                     //@ end
    int green = lights[a][0], cycle = green + lights[a][1];    //@ light
    int phase = (time + lights[a][2]) % cycle;       //@ light
    if (phase >= green) {
      time += cycle - phase;                         //@ wait
    }
    for (auto [b, s] : near[a]) {
      if (time + s >= arrive[b]) continue;
      arrive[b] = time + s;                          //@ better
      heap.push({time + s, b});                      //@ better
    }
  }
  return -1;                                         //@ none
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Finds the shortest way first, then waits', js: `
function earliestArrival(lights, roads) {
  const n = lights.length, near = lights.map(() => []), far = Array(n).fill(Infinity), by = [];
  for (const [a, b, s] of roads) { near[a].push([b, s]); near[b].push([a, s]); }
  const buckets = [[0]];
  far[0] = 0;
  for (let d = 0; d < buckets.length; d++) for (const a of buckets[d] || []) {
    if (far[a] < d) continue;
    for (const [b, s] of near[a]) if (d + s < far[b]) { far[b] = d + s; by[b] = [a, s]; (buckets[d + s] ||= []).push(b); }
  }
  if (far[n - 1] === Infinity) return -1;
  const way = [];
  for (let v = n - 1; v !== 0; v = by[v][0]) way.unshift(by[v]);
  let time = 0;
  for (const [a, s] of way) {
    const [green, red, shift] = lights[a], phase = (time + shift) % (green + red);
    time += s + (phase < green ? 0 : green + red - phase);
  }
  return time;
}
` },
    { name: 'Waits at the beach, too', js: changed({ end: `time + (${'phase < green ? 0 : green + red - phase'})` }) },
    { name: 'Does not look at the first light', js: changed({ who: 'a > 0' }) },
    { name: 'Drives in the first red second', js: changed({ stop: 'phase > green' }) },
    { name: 'Waits for the whole red phase', js: changed({ turn: 'red' }) },
    { name: 'Forgets the shift', js: changed({ shift: '0' }) },
    { name: 'Uses each road in one direction only', js: changed({ back: '' }) },
  ],
  mistakes: [
    { title: 'Adding the lights afterwards', text: 'The shortest way by roads can end at a light that has just turned red. Waiting belongs to the cost of each road, and it depends on the second in which you come. So look at the light during the search, not after it.', wrong: 'Finds the shortest way first, then waits', shows: { lights: [[8, 1, 0], [2, 7, 0], [6, 0, 0], [3, 3, 0]], roads: [[0, 1, 3], [1, 3, 1], [0, 2, 4], [2, 3, 2]] } },
    { title: 'Mixing up the end of green', text: 'With 4 green seconds the van may go in the seconds 0, 1, 2 and 3 of the cycle. In second 4 it is red. So the test is "less than green", not "at most".', wrong: 'Drives in the first red second', shows: { lights: [[2, 2, 2], [1, 0, 0]], roads: [[0, 1, 5]] } },
    { title: 'Waiting for all of the red', text: 'The van may come in the middle of the red. What is left is the whole cycle minus the seconds of it that are over, not the length of the red phase.', wrong: 'Waits for the whole red phase', shows: { lights: [[2, 4, 5], [1, 0, 0]], roads: [[1, 0, 3]] } },
    { title: 'Putting the wait into the arrival', text: 'If the time in the heap already contains the wait at the crossing, the beach gets one as well, and the answer is too late.', wrong: 'Waits at the beach, too', shows: { lights: [[4, 1, 0], [1, 6, 0]], roads: [[0, 1, 2]] } },
  ],
  questions: [
    { q: 'What if one could overtake by starting later?', a: 'Then this method fails. Think of a slow ferry now and a fast one in ten minutes. If the time of a road depends on the start in such a way, you have to ask for the best second to leave, and keep more than one arrival for each place.' },
    { q: 'Why is the wait not stored in the table?', a: 'The table holds arrivals, as these can be compared fairly. When a crossing comes out of the heap its arrival is final, so its wait is worked out only once, for the one time that matters.' },
    { q: 'Could I make a place for each crossing and second of the cycle?', a: 'Yes, and it would be right, but with cycles of up to 1,000 seconds that is a thousand times as many places. As being earlier is never worse, one arrival for each crossing holds all you need.' },
    { q: 'How would I print the way?', a: 'Remember for each crossing from which one its best arrival came. Go back from the beach to the factory and turn the list round.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'cheapest-hike-with-a-small-bottle', 'when-has-everybody-heard-it'],
}
