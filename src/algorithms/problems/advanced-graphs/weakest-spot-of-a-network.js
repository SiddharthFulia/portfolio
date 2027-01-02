const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const nameOf = (lump) => lump.join('+')
// The raft of sample 1: three barrels on the left, four on the right, two thin ropes between them
const RAFTS = { '7;0,3,5;3,5,4;5,1,2;0,5,3;1,2,4;6,2,5;4,6,3;2,3,1;1,4,6;6,1,2': [[0, 1], [2.9, 2], [2.9, 0], [1.2, 0], [4.3, 2], [1.2, 2], [4.3, 0]] }
const raftOf = (barrels, ropes) => (tone = {}, paths = {}) => {
  const pos = RAFTS[[barrels, ...ropes].join(';')]
  return { nodes: upTo(barrels), edges: ropes, ...(pos ? { pos } : {}), tone, paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map(([a, b]) => [a, b])])) }
}
const RAFT = { type: 'graph', label: 'the raft: strength of each rope' }
const between = (ropes, side) => ropes.filter(([a, b]) => side.includes(a) !== side.includes(b))
const within = (ropes, lumps) => ropes.filter(([a, b]) => lumps.some((l) => l.includes(a) && l.includes(b)))
const sum = (ropes) => ropes.reduce((s, r) => s + r[2], 0)
const tieOf = (n, ropes) => { const tie = upTo(n).map(() => Array(n).fill(0)); for (const [a, b, s] of ropes) { tie[a][b] += s; tie[b][a] += s } return tie }
/** What can flow from s to t at most, and the side of s when the full ropes are cut. */
function flow(tie, s, t) {
  const room = tie.map((row) => [...row]), n = tie.length
  for (let total = 0; ;) {
    const before = Array(n).fill(-1), todo = [s]
    before[s] = s
    for (const x of todo) for (let y = 0; y < n; y++) if (before[y] < 0 && room[x][y] > 0) { before[y] = x; todo.push(y) }
    if (before[t] < 0) return { total, side: todo.sort((a, b) => a - b) }
    let more = Infinity
    for (let y = t; y !== s; y = before[y]) more = Math.min(more, room[before[y]][y])
    for (let y = t; y !== s; y = before[y]) { room[before[y]][y] -= more; room[y][before[y]] += more }
    total += more
  }
}

export default {
  rank: 17025,
  title: 'Weakest spot of a network',
  known: ['global minimum cut', 'Stoer–Wagner algorithm'],
  also: ['minimum cut of an undirected graph', 'min cut without source and sink', 'edge connectivity with weights'],
  level: 'very hard',
  sections: ['graph-search', 'heaps'],
  parts: { 'advanced-graphs': 'flow-and-cut', heaps: 'greedy' },
  tags: ['graph', 'flow', 'greedy'],
  topics: ['graphs'],
  about: 'A raft of barrels is tied together with ropes of different strength. At which place does the sea need the least force to tear it in two?',

  task: [
    'A raft is made of `barrels` barrels, numbered from 0 to `barrels - 1`. They are tied together with ropes. An entry `[a, b, s]` of `ropes` is a rope of strength `s` between the barrels `a` and `b`. Two barrels can be tied by several ropes, and then their strengths add up.',
    'The sea tears the raft into **two parts, no matter which**. Each part has at least one barrel. For that, every rope between the two parts has to break, and the force it takes is the sum of their strengths.',
    'Return the smallest force with which the raft can be torn in two. If some barrels are not tied to the others at all, that is 0.',
  ],
  call: {
    name: 'weakestSpot',
    takes: {
      barrels: { type: 'int', label: 'Barrels', min: 2, max: 300, most: 7 },
      ropes: { type: 'int[][]', label: 'Ropes (from, to, strength)', min: 0, max: 1000000, least: 0, upTo: 50000, most: 12 },
    },
    gives: 'long',
    valid({ barrels, ropes }) {
      if (ropes.some((r) => r.length !== 3)) return 'Each rope needs two barrels and a strength, such as [0, 3, 5].'
      for (const [a, b, s] of ropes) {
        if (a >= barrels || b >= barrels) return `There is no barrel ${Math.max(a, b)}. With ${barrels} barrels the last one is ${barrels - 1}.`
        if (a === b) return 'A rope has to tie two different barrels.'
        if (s < 1) return 'A rope has a strength of at least 1.'
      }
    },
  },
  examples: [
    { in: { barrels: 7, ropes: [[0, 3, 5], [3, 5, 4], [5, 1, 2], [0, 5, 3], [1, 2, 4], [6, 2, 5], [4, 6, 3], [2, 3, 1], [1, 4, 6], [6, 1, 2]] }, out: 3, why: 'Between 0, 3, 5 and 1, 2, 4, 6 there are only the ropes of strength 2 and 1. To tear off a single barrel takes at least 8.' },
    { in: { barrels: 4, ropes: [[2, 0, 4], [0, 1, 2], [1, 2, 3], [3, 1, 9]] }, out: 5, why: 'Barrel 3 is tied very strongly to 1. So 1 and 3 stay together, and the ropes of strength 2 and 3 break.' },
    { in: { barrels: 5, ropes: [[1, 4, 7], [0, 2, 3], [2, 3, 6], [3, 0, 2]] }, out: 0, why: 'Barrels 1 and 4 drift away by themselves. No rope holds them to the others.' },
  ],
  limits: [
    { is: '2 to 300 barrels', so: 'There are more than 10 to the power of 89 ways to split 300 barrels. Three nested loops over 300 are fine.' },
    { is: '0 to 50,000 ropes', so: 'Between two barrels there can be many. Add them up first, and the number of ropes does not matter any more.' },
    { is: 'Strengths from 1 to 1,000,000', so: '50,000 of the strongest ropes hold with 50 billion, far beyond 32 bits.', met: ({ ropes }) => ropes.some((r) => r[2] === 1) },
  ],
  hints: [
    'Fix one barrel, and it lies in one of the two parts. For a second one that should lie in the other part, the force needed is a question of flow. But that makes 299 flows.',
    'Begin with one barrel and always pull in the one that is tied most strongly to the lump so far. Look at the very last one. How strongly is it held, and what does that say about it and the one pulled in just before?',
    'The last two are either torn apart at the cost of the last one alone, or they stay together. In the second case they can be treated as a single barrel from now on.',
  ],
  asks: {
    views: { raft: RAFT },
    *steps({ barrels, ropes }) {
      const draw = raftOf(barrels, ropes)
      yield { say: 'Seven barrels, tied with ropes. The number on a rope is its strength.', raft: draw() }
      yield { say: 'To tear off barrel 0 alone, two ropes have to break: 5 + 3 = 8.', raft: draw({ bad: [0] }, { bad: between(ropes, [0]) }) }
      yield { say: 'The rope between 3 and 2 is the thinnest. If only that one breaks, nothing is torn in two: 5 and 1 still hold the raft together.', raft: draw({ now: [5, 1] }, { bad: [[2, 3]], pair: [[5, 1]] }) }
      yield { say: 'If both thin ropes break, the raft falls into two parts. Force 2 + 1 = 3, and no other split is that cheap.', raft: draw({ good: [0, 3, 5], kept: [1, 2, 4, 6] }, { bad: between(ropes, [0, 3, 5]) }) }
    },
  },
  hidden: [
    { name: 'Two barrels, two ropes', in: { barrels: 2, ropes: [[0, 1, 3], [1, 0, 4]] }, breaks: 'Keeping only one rope for two barrels. Both have to break here, 3 and 4.', catches: ['Keeps only the last rope between two barrels'] },
    { name: 'Nothing is tied', in: { barrels: 3, ropes: [] }, breaks: 'Code that takes at least one rope for granted. Here nothing has to break.' },
    { name: 'Four in a row', in: { barrels: 4, ropes: [[0, 1, 6], [1, 2, 2], [2, 3, 7]] }, breaks: 'Tearing off single barrels only. The thinnest rope is in the middle, with two barrels on each side.', catches: ['Tears off single barrels only', 'Melts the last one into the first'] },
    { name: 'The first and the last stay together', in: { barrels: 4, ropes: [[0, 3, 8], [1, 2, 5], [1, 0, 1], [2, 3, 1]] }, breaks: 'Asking only what holds barrel 0 and the last one together. Here those two are the most strongly tied of all.', catches: ['Looks only between the first and the last barrel'] },
    { name: 'Many thin ropes', in: { barrels: 5, ropes: [[0, 1, 4], [0, 2, 3], [1, 2, 3], [0, 3, 3], [3, 1, 2], [2, 3, 1], [4, 2, 5], [3, 4, 3]] }, breaks: 'Pulling in the barrel with the thickest single rope. What counts is the sum of its ropes to the lump.', catches: ['Pulls in by the thickest single rope'] },
    { name: 'One thick rope, three middling ones', in: { barrels: 4, ropes: [[0, 3, 8], [1, 3, 8], [2, 1, 1], [1, 2, 9], [1, 0, 9]] }, breaks: 'Comparing single ropes. 2 hangs on 1 by ropes of 9 and 1, and that makes 10, more than the 9 of the thickest rope alone.', catches: ['Pulls in by the thickest single rope'] },
    { name: 'The first barrel is loose', in: { barrels: 5, ropes: [[1, 0, 1], [0, 3, 2], [1, 2, 6], [2, 3, 5], [3, 4, 6], [4, 1, 7]] }, breaks: 'Stopping one round too early. Only the last round, with two lumps left, says that barrel 0 hangs on ropes of 1 and 2.' },
    { name: 'The spot shows up late', in: { barrels: 6, ropes: [[0, 1, 2], [1, 2, 9], [0, 2, 1], [3, 4, 9], [4, 5, 8], [5, 3, 7], [3, 0, 7], [0, 5, 2]] }, breaks: 'Stopping after the first round. It only says what the last barrel costs.', catches: ['Stops after the first round'] },
    { name: 'Middle size, by chance', size: 50, make: (r, n) => byChance(r, n, 6 * n), breaks: 'Going through all splits. 50 barrels have more than 500 trillion of them.', catches: ['try-every-split', 'Ropes of a melted barrel get lost'] },
    { name: 'Only two barrels, all the ropes', size: 50000, make: (r, n) => ({ barrels: 2, ropes: upTo(n).map((i) => (i % 2 ? [0, 1, 1000000] : [1, 0, 1000000])) }), want: ({ ropes }) => ropes.length * 1000000, breaks: 'Adding up in 32 bits. 50,000 ropes of strength 1,000,000 hold with 50 billion.', catches: ['Keeps only the last rope between two barrels'] },
    { name: 'As strong as it gets', size: 30, make: (r, n) => ({ barrels: n, ropes: upTo(n).flatMap((a) => upTo(a).flatMap((b) => Array(50).fill([a, b, 1000000]))) }), want: ({ barrels }) => (barrels - 1) * 50000000, breaks: 'Adding up in 32 bits inside. The answer fits, but two lumps of 15 barrels hold with more than 11 billion.', catches: ['try-every-split', 'Keeps only the last rope between two barrels'] },
    { name: 'Largest size, two halves', size: 300, make: (r, n) => layers(r, n), want: ({ ropes }) => sum(ropes.filter((x) => x[2] <= 1000)), breaks: 'Sending a flow to each of the 299 others. Each of them searches hundreds of times, and a search looks at up to 90,000 pairs.', catches: ['try-every-split', 'flow-to-every-other', 'Tears off single barrels only', 'Stops after the first round'] },
    { name: 'Largest size, by chance', size: 300, make: (r, n) => byChance(r, n, 50000), breaks: 'Searching all pairs of barrels for every single step. With 300 barrels n³ is all there is time for.', catches: ['try-every-split', 'flow-to-every-other'] },
  ],
  random(r, n) {
    if (n) return byChance(r, n, 4 * n)
    const barrels = r.int(2, 6), ropes = []
    for (let a = 0; a < barrels; a++) for (let b = a + 1; b < barrels; b++) if (r.chance(barrels > 4 ? 0.6 : 0.8)) ropes.push(r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])
    if (ropes.length && r.chance(0.3)) { const [a, b] = r.pick(ropes); ropes.push([b, a, r.int(1, 9)]) }
    return { barrels, ropes: r.shuffle(ropes).slice(0, 12) }
  },
  worst: (n) => ({ barrels: n, ropes: upTo(n).flatMap((a) => upTo(a).map((b) => [a, b, 1 + ((a * 7 + b * 13) % 10)])) }),

  approaches: [
    {
      id: 'try-every-split',
      name: 'Try every split into two parts',
      time: 'O(2ⁿ · m)', space: 'O(n)',
      cost: 'Barrel 0 stays on one side, each of the others can lie on either one. That makes 2ⁿ⁻¹ − 1 splits, and for each you add up the ropes between the sides. With 40 barrels it takes days.',
      idea: [
        'Two parts are told apart by one mark for each barrel: here or there. Begin with all barrels here and count through the marks like a counter with the digits 0 and 1.',
        'For each split go through the ropes and add up those with one end here and one there. The smallest sum is the answer.',
      ],
      right: 'It does not matter which of the two parts is called “here”, so barrel 0 can always lie there. The counter then goes through all marks of the others, and that is every split exactly once. Only the one with nobody on the other side is no split, and the counter starts behind it.',
      use: 'Up to about 20 barrels, and to check a faster program.',
      views: { raft: { type: 'graph', label: 'red: ropes that have to break' } },
      *steps({ barrels, ropes }) {
        const draw = raftOf(barrels, ropes)
        let best = Infinity, tries = 0, old = 0
        yield { at: 'begin', say: `Barrel 0 always lies on the near side. The other ${barrels - 1} can lie here or there, which makes ${2 ** (barrels - 1) - 1} splits.`, vars: {}, raft: draw({ good: [0] }) }
        for (let mask = 1; mask < 2 ** (barrels - 1); mask++) {
          const there = upTo(barrels).filter((x) => x && (mask >> (x - 1)) & 1), cut = between(ropes, there), force = sum(cut)
          tries++
          if (force >= best) continue
          const skipped = tries - old - 1
          old = tries
          best = force
          yield { at: ['add', 'best'], say: `${skipped ? `${skipped === 1 ? 'One split was' : `${skipped} splits were`} no better. ` : ''}Split ${tries}: ${list(there)} on the far side. ${cut.length ? `The force is ${cut.map((c) => c[2]).join(' + ')}${cut.length > 1 ? ` = ${force}` : ''}` : 'No rope has to break'}. The best so far.`, vars: { best }, raft: draw({ kept: there, good: upTo(barrels).filter((x) => !there.includes(x)) }, { bad: cut }) }
        }
        yield { at: 'end', say: `${tries === 1 ? 'There is no other split.' : `All ${tries} splits are tried.`} The smallest force is ${best}.`, vars: { best }, raft: draw() }
        return best
      },
      code: {
        python: `
def weakest_spot(barrels, ropes):
    there = [0] * barrels                            #@ begin
    best = float('inf')
    while True:
        x = 1
        while x < barrels and there[x] == 1:
            there[x] = 0
            x += 1
        if x == barrels:
            return best                              #@ end
        there[x] = 1
        force = 0                                    #@ add
        for a, b, s in ropes:
            if there[a] != there[b]:
                force += s
        if force < best:                             #@ add
            best = force                             #@ best
`,
        js: `
function weakestSpot(barrels, ropes) {
  const there = Array(barrels).fill(0);              //@ begin
  let best = Infinity;
  while (true) {
    let x = 1;
    while (x < barrels && there[x] === 1) there[x++] = 0;
    if (x === barrels) return best;                  //@ end
    there[x] = 1;
    let force = 0;                                   //@ add
    for (const [a, b, s] of ropes) {
      if (there[a] !== there[b]) force += s;
    }
    if (force < best) best = force;                  //@ add best
  }
}
`,
        java: `
class Solution {
  static long weakestSpot(int barrels, int[][] ropes) {
    int[] there = new int[barrels];                  //@ begin
    long best = Long.MAX_VALUE;
    while (true) {
      int x = 1;
      while (x < barrels && there[x] == 1) there[x++] = 0;
      if (x == barrels) return best;                 //@ end
      there[x] = 1;
      long force = 0;                                //@ add
      for (int[] rope : ropes) {
        if (there[rope[0]] != there[rope[1]]) force += rope[2];
      }
      if (force < best) best = force;                //@ add best
    }
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

long long weakestSpot(int barrels, const vector<vector<int>>& ropes) {
  vector<int> there(barrels, 0);                     //@ begin
  long long best = LLONG_MAX;
  while (true) {
    int x = 1;
    while (x < barrels && there[x] == 1) there[x++] = 0;
    if (x == barrels) return best;                   //@ end
    there[x] = 1;
    long long force = 0;                             //@ add
    for (const auto& rope : ropes) {
      if (there[rope[0]] != there[rope[1]]) force += rope[2];
    }
    if (force < best) best = force;                  //@ add best
  }
}
`,
      },
    },
    {
      id: 'flow-to-every-other',
      name: 'A flow from barrel 0 to every other one',
      time: 'O(n² · m²)', space: 'O(n²)',
      growth: false,
      cost: 'For one pair of barrels ways are searched until none is left, each time in up to n² steps. And that for n − 1 pairs: 299 flows for 300 barrels, with hundreds of ways each.',
      idea: [
        'For two fixed barrels the question is well known: the force that separates them is the largest flow between them, if each rope lets as much through as it is strong. Both directions are allowed.',
        'Barrel 0 lies in one part. Some other barrel lies in the other part, but nobody knows which. So try each of them as the goal and keep the smallest flow.',
      ],
      right: 'Take the best split of all. Some barrel x is not on the side of barrel 0. This split separates 0 from x, so the flow from 0 to x is at most that force. And no flow can be smaller than the best split, because the ropes that limit it are a split themselves. So the smallest of all the flows is the answer.',
      use: 'When you have a program for flows at hand and the network is small. It also works with arrows, if you send a flow back as well.',
      views: { raft: { type: 'graph', label: 'red: ropes that separate 0 from the goal' } },
      *steps({ barrels, ropes }) {
        const draw = raftOf(barrels, ropes), tie = tieOf(barrels, ropes)
        let best = Infinity
        yield { at: 'tie', say: 'Barrel 0 lies in one part. Ask for each other barrel: what does it take to separate the two?', vars: {}, raft: draw({ now: [0] }) }
        for (let goal = 1; goal < barrels; goal++) {
          const { total, side } = flow(tie, 0, goal), cut = between(ropes, side), less = total < best
          if (less) best = total
          yield { at: ['flow', ...(less ? ['best'] : [])], say: `From 0 to ${goal}: ${total ? `${total} can flow, and then the red ropes are full.` : 'nothing can flow, there is no way.'} ${less ? 'The smallest so far.' : `The best stays ${best}.`}`, vars: { best, goal }, raft: draw({ now: [0], pair: [goal], good: side.filter((x) => x) }, { bad: cut }) }
        }
        yield { at: 'end', say: `Every barrel was the goal once. The smallest flow is ${best}.`, vars: { best }, raft: draw() }
        return best
      },
      code: {
        python: `
def weakest_spot(barrels, ropes):
    tie = [[0] * barrels for _ in range(barrels)]
    for a, b, s in ropes:
        tie[a][b] += s
        tie[b][a] += s

    def flow(goal):
        room = [row[:] for row in tie]
        total = 0
        while True:
            before = [-1] * barrels
            before[0] = 0
            todo = [0]
            for x in todo:
                for y in range(barrels):
                    if before[y] < 0 and room[x][y] > 0:
                        before[y] = x
                        todo.append(y)
            if before[goal] < 0:
                return total
            more, y = room[before[goal]][goal], goal
            while y != 0:
                more = min(more, room[before[y]][y])
                y = before[y]
            y = goal
            while y != 0:
                room[before[y]][y] -= more
                room[y][before[y]] += more
                y = before[y]
            total += more

    best = float('inf')                  #@ tie
    for goal in range(1, barrels):
        total = flow(goal)               #@ flow
        if total < best:                 #@ flow
            best = total                 #@ best
    return best                          #@ end
`,
        js: `
function weakestSpot(barrels, ropes) {
  const tie = Array.from({ length: barrels }, () => Array(barrels).fill(0));
  for (const [a, b, s] of ropes) {
    tie[a][b] += s;
    tie[b][a] += s;
  }

  function flow(goal) {
    const room = tie.map((row) => [...row]);
    let total = 0;
    while (true) {
      const before = Array(barrels).fill(-1), todo = [0];
      before[0] = 0;
      for (const x of todo) {
        for (let y = 0; y < barrels; y++) {
          if (before[y] < 0 && room[x][y] > 0) {
            before[y] = x;
            todo.push(y);
          }
        }
      }
      if (before[goal] < 0) return total;
      let more = Infinity;
      for (let y = goal; y !== 0; y = before[y]) more = Math.min(more, room[before[y]][y]);
      for (let y = goal; y !== 0; y = before[y]) {
        room[before[y]][y] -= more;
        room[y][before[y]] += more;
      }
      total += more;
    }
  }

  let best = Infinity;                   //@ tie
  for (let goal = 1; goal < barrels; goal++) {
    const total = flow(goal);            //@ flow
    if (total < best) best = total;      //@ flow best
  }
  return best;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long flow(long[][] tie, int goal) {
    int n = tie.length;
    long[][] room = new long[n][];
    for (int x = 0; x < n; x++) room[x] = tie[x].clone();
    long total = 0;
    while (true) {
      int[] before = new int[n], todo = new int[n];
      Arrays.fill(before, -1);
      before[0] = 0;
      int count = 1;
      for (int i = 0; i < count; i++) {
        int x = todo[i];
        for (int y = 0; y < n; y++) {
          if (before[y] < 0 && room[x][y] > 0) {
            before[y] = x;
            todo[count++] = y;
          }
        }
      }
      if (before[goal] < 0) return total;
      long more = Long.MAX_VALUE;
      for (int y = goal; y != 0; y = before[y]) more = Math.min(more, room[before[y]][y]);
      for (int y = goal; y != 0; y = before[y]) {
        room[before[y]][y] -= more;
        room[y][before[y]] += more;
      }
      total += more;
    }
  }

  static long weakestSpot(int barrels, int[][] ropes) {
    long[][] tie = new long[barrels][barrels];
    for (int[] rope : ropes) {
      tie[rope[0]][rope[1]] += rope[2];
      tie[rope[1]][rope[0]] += rope[2];
    }
    long best = Long.MAX_VALUE;            //@ tie
    for (int goal = 1; goal < barrels; goal++) {
      long total = flow(tie, goal);        //@ flow
      if (total < best) best = total;      //@ flow best
    }
    return best;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long flow(const vector<vector<long long>>& tie, int goal) {
  int n = tie.size();
  vector<vector<long long>> room = tie;
  long long total = 0;
  while (true) {
    vector<int> before(n, -1), todo = {0};
    before[0] = 0;
    for (int i = 0; i < (int)todo.size(); i++) {
      int x = todo[i];
      for (int y = 0; y < n; y++) {
        if (before[y] < 0 && room[x][y] > 0) {
          before[y] = x;
          todo.push_back(y);
        }
      }
    }
    if (before[goal] < 0) return total;
    long long more = LLONG_MAX;
    for (int y = goal; y != 0; y = before[y]) more = min(more, room[before[y]][y]);
    for (int y = goal; y != 0; y = before[y]) {
      room[before[y]][y] -= more;
      room[y][before[y]] += more;
    }
    total += more;
  }
}

long long weakestSpot(int barrels, const vector<vector<int>>& ropes) {
  vector<vector<long long>> tie(barrels, vector<long long>(barrels, 0));
  for (const auto& rope : ropes) {
    tie[rope[0]][rope[1]] += rope[2];
    tie[rope[1]][rope[0]] += rope[2];
  }
  long long best = LLONG_MAX;              //@ tie
  for (int goal = 1; goal < barrels; goal++) {
    long long total = flow(tie, goal);     //@ flow
    if (total < best) best = total;        //@ flow best
  }
  return best;                             //@ end
}
`,
      },
    },
    {
      id: 'gather-and-melt',
      name: 'Gather a lump, then melt the last two',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Each round melts two barrels into one, so there are n − 1 rounds. In a round each barrel is pulled in once, and that takes one look at all that are still outside. For 300 barrels it is about 9 million looks.',
      idea: [
        'Begin with one barrel as the lump. Always pull in the barrel that is held most strongly **by the whole lump**, the strengths of all its ropes to it added up. When only one is left outside, write down how strongly it is held: that is the force that tears it off alone.',
        'This number says even more. It is the smallest force of **all** splits that separate the last barrel from the one pulled in just before it.',
        'So this pair is settled. Every split that could still be better keeps the two together. Melt them into one barrel, add up their ropes, and gather again, until only one barrel is left.',
      ],
      right: [
        'Why is the last one alone the cheapest way to part the last two? Take any split between them, and mark each barrel that lies on another side than the one pulled in just before it. Say v is marked, and u is the next marked one. When v was pulled in, the lump held v at least as strongly as u. All that came from v up to u lies opposite u, so its ropes to u break anyway.',
        'So from mark to mark, what holds the marked barrel is never more than what has broken up to there. The last barrel is marked. Hence every such split costs at least what holds it. In each round the best split is either written down or survives the melting.',
      ],
      use: 'Whenever a network without directions is to be split and no two points are fixed. For one fixed pair a single flow is enough.',
      views: { raft: { type: 'graph', label: 'amber: the lump, violet ropes: melted' }, held: { type: 'map', label: 'held by the lump with' } },
      *steps({ barrels, ropes }) {
        const draw = raftOf(barrels, ropes), tie = tieOf(barrels, ropes), lump = upTo(barrels).map((x) => [x])
        let left = upTo(barrels), best = Infinity, bestSide = [], round = 0
        const all = (xs) => xs.flatMap((x) => lump[x]), melted = () => ({ kept: within(ropes, left.map((x) => lump[x]).filter((l) => l.length > 1)) })
        while (left.length > 1) {
          round++
          const held = [...tie[left[0]]], inside = [left[0]], slow = round === 1
          let rest = left.slice(1)
          const table = (now) => ({ pairs: rest.map((y) => [nameOf(lump[y]), held[y]]), tone: now === undefined ? {} : { now: [nameOf(lump[now])] } })
          if (slow) yield { at: 'begin', say: `Round 1 begins with barrel ${left[0]} as the lump. The table says how strongly it holds each of the others.`, vars: {}, raft: draw({ now: [left[0]] }), held: table() }
          while (rest.length) {
            let x = rest[0]
            for (const y of rest) if (held[y] > held[x]) x = y
            const only = rest.length === 1, up = rest.filter((y) => y !== x && tie[x][y] > 0), old = table(x)
            if (slow && !only) {
              const was = Object.fromEntries(up.map((y) => [y, held[y]]))
              rest = rest.filter((y) => y !== x)
              for (const y of rest) held[y] += tie[x][y]
              inside.push(x)
              yield { at: 'pull', say: `${x} is held most strongly, with ${old.pairs.find(([k]) => k === String(x))[1]}. Pull it in. ${up.length ? `Its ropes count now too: ${list(up.slice(0, 3).map((y) => `${y} from ${was[y]} to ${held[y]}`))}.` : 'It has no rope to the others.'}`, vars: {}, raft: draw({ now: [...inside] }), held: { ...table(), tone: { now: up.map(String) } } }
            } else {
              rest = rest.filter((y) => y !== x)
              for (const y of rest) held[y] += tie[x][y]
              inside.push(x)
            }
          }
          const last = inside.at(-1), before = inside.at(-2), force = held[last], less = force < best
          if (less) { best = force; bestSide = lump[last] }
          const shown = { pairs: [[nameOf(lump[last]), force]], tone: { bad: [nameOf(lump[last])] } }
          yield { at: ['cut', ...(less ? ['best'] : [])], say: slow ? `Only ${last} is left outside. To tear it off alone takes ${force}, the best so far.` : `Round ${round}: ${left.length > 2 ? `the order is ${inside.map((x) => nameOf(lump[x])).join(', ')}. ` : ''}To tear off ${nameOf(lump[last])} takes ${force}. ${less ? 'That is the best so far.' : `The best stays ${best}.`}`, vars: { best }, raft: draw({ bad: lump[last], now: all(left.filter((x) => x !== last)) }, { ...melted(), bad: between(ropes, lump[last]) }), held: shown }
          for (const y of left) { tie[before][y] += tie[last][y]; tie[y][before] = tie[before][y] }
          const names = [nameOf(lump[before]), nameOf(lump[last])]
          lump[before] = [...lump[before], ...lump[last]]
          left = left.filter((x) => x !== last)
          if (left.length > 1) yield { at: 'melt', say: slow ? `If ${names[0]} and ${names[1]} are ever parted, that costs at least ${force}. So from now on they stay together, as one barrel.` : `${names[0]} and ${names[1]} become one. ${left.length} ${left.length === 1 ? 'is' : 'are'} left.`, vars: { best }, raft: draw({ pair: lump[before] }, melted()), held: { pairs: [] } }
        }
        yield { at: 'end', say: `One barrel is left, so no split is open any more. The weakest spot holds with ${best}.`, vars: { best }, raft: draw({ kept: bestSide, good: upTo(barrels).filter((x) => !bestSide.includes(x)) }, { bad: between(ropes, bestSide) }), held: { pairs: [] } }
        return best
      },
      code: {
        python: `
def weakest_spot(barrels, ropes):
    tie = [[0] * barrels for _ in range(barrels)]
    for a, b, s in ropes:
        tie[a][b] += s
        tie[b][a] += s
    left = list(range(barrels))
    best = float('inf')
    while len(left) > 1:
        held = tie[left[0]][:]                          #@ begin
        rest = left[1:]
        before = last = left[0]
        while rest:
            before, last = last, max(rest, key=held.__getitem__)   #@ pull
            rest.remove(last)                           #@ pull
            row = tie[last]
            for y in rest:
                held[y] += row[y]                       #@ pull
        if held[last] < best:                           #@ cut
            best = held[last]                           #@ best
        for y in left:
            tie[before][y] += tie[last][y]              #@ melt
            tie[y][before] = tie[before][y]             #@ melt
        left.remove(last)                               #@ melt
    return best                                         #@ end
`,
        js: `
function weakestSpot(barrels, ropes) {
  const tie = Array.from({ length: barrels }, () => Array(barrels).fill(0));
  for (const [a, b, s] of ropes) {
    tie[a][b] += s;
    tie[b][a] += s;
  }
  let left = Array.from({ length: barrels }, (_, x) => x), best = Infinity;
  while (left.length > 1) {
    const held = [...tie[left[0]]], rest = left.slice(1);   //@ begin
    let before = left[0], last = left[0];
    while (rest.length > 0) {
      let k = 0;
      for (let i = 1; i < rest.length; i++) if (held[rest[i]] > held[rest[k]]) k = i;   //@ pull
      before = last;
      last = rest[k];                                   //@ pull
      rest.splice(k, 1);                                //@ pull
      for (const y of rest) held[y] += tie[last][y];    //@ pull
    }
    if (held[last] < best) best = held[last];           //@ cut best
    for (const y of left) {
      tie[before][y] += tie[last][y];                   //@ melt
      tie[y][before] = tie[before][y];                  //@ melt
    }
    left = left.filter((x) => x !== last);              //@ melt
  }
  return best;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long weakestSpot(int barrels, int[][] ropes) {
    long[][] tie = new long[barrels][barrels];
    for (int[] rope : ropes) {
      tie[rope[0]][rope[1]] += rope[2];
      tie[rope[1]][rope[0]] += rope[2];
    }
    List<Integer> left = new ArrayList<>();
    for (int x = 0; x < barrels; x++) left.add(x);
    long best = Long.MAX_VALUE;
    while (left.size() > 1) {
      long[] held = tie[left.get(0)].clone();             //@ begin
      List<Integer> rest = new ArrayList<>(left.subList(1, left.size()));
      int before = left.get(0), last = left.get(0);
      while (!rest.isEmpty()) {
        int k = 0;
        for (int i = 1; i < rest.size(); i++) {
          if (held[rest.get(i)] > held[rest.get(k)]) k = i;   //@ pull
        }
        before = last;
        last = rest.remove(k);                            //@ pull
        for (int y : rest) held[y] += tie[last][y];       //@ pull
      }
      if (held[last] < best) best = held[last];           //@ cut best
      for (int y : left) {
        tie[before][y] += tie[last][y];                   //@ melt
        tie[y][before] = tie[before][y];                  //@ melt
      }
      left.remove(Integer.valueOf(last));                 //@ melt
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long weakestSpot(int barrels, const vector<vector<int>>& ropes) {
  vector<vector<long long>> tie(barrels, vector<long long>(barrels, 0));
  for (const auto& rope : ropes) {
    tie[rope[0]][rope[1]] += rope[2];
    tie[rope[1]][rope[0]] += rope[2];
  }
  vector<int> left;
  for (int x = 0; x < barrels; x++) left.push_back(x);
  long long best = LLONG_MAX;
  while (left.size() > 1) {
    vector<long long> held = tie[left[0]];              //@ begin
    vector<int> rest(left.begin() + 1, left.end());
    int before = left[0], last = left[0];
    while (!rest.empty()) {
      int k = 0;
      for (int i = 1; i < (int)rest.size(); i++) if (held[rest[i]] > held[rest[k]]) k = i;   //@ pull
      before = last;
      last = rest[k];                                   //@ pull
      rest.erase(rest.begin() + k);                     //@ pull
      for (int y : rest) held[y] += tie[last][y];       //@ pull
    }
    if (held[last] < best) best = held[last];           //@ cut best
    for (int y : left) {
      tie[before][y] += tie[last][y];                   //@ melt
      tie[y][before] = tie[before][y];                  //@ melt
    }
    left.erase(find(left.begin(), left.end(), last));   //@ melt
  }
  return best;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tears off single barrels only',
      js: `
function weakestSpot(barrels, ropes) {
  const force = Array(barrels).fill(0);
  for (const [a, b, s] of ropes) {
    force[a] += s;
    force[b] += s;
  }
  return Math.min(...force);
}
`,
    },
    {
      name: 'Looks only between the first and the last barrel',
      js: `
function weakestSpot(barrels, ropes) {
  const room = Array.from({ length: barrels }, () => Array(barrels).fill(0)), goal = barrels - 1;
  for (const [a, b, s] of ropes) {
    room[a][b] += s;
    room[b][a] += s;
  }
  for (let total = 0; ;) {
    const before = Array(barrels).fill(-1), todo = [0];
    before[0] = 0;
    for (const x of todo) {
      for (let y = 0; y < barrels; y++) if (before[y] < 0 && room[x][y] > 0) { before[y] = x; todo.push(y); }
    }
    if (before[goal] < 0) return total;
    let more = Infinity;
    for (let y = goal; y !== 0; y = before[y]) more = Math.min(more, room[before[y]][y]);
    for (let y = goal; y !== 0; y = before[y]) {
      room[before[y]][y] -= more;
      room[y][before[y]] += more;
    }
    total += more;
  }
}
`,
    },
    {
      name: 'Keeps only the last rope between two barrels',
      js: gatherWith({ add: 'tie[a][b] = tie[b][a] = s;' }),
    },
    {
      name: 'Pulls in by the thickest single rope',
      js: gatherWith({ grow: 'for (const y of rest) { held[y] += tie[last][y]; thick[y] = Math.max(thick[y], tie[last][y]); }', by: 'thick' }),
    },
    {
      name: 'Stops after the first round',
      js: gatherWith({ rounds: 'for (let round = 0; round < 1; round++)' }),
    },
    {
      name: 'Ropes of a melted barrel get lost',
      js: gatherWith({ melt: '' }),
    },
    {
      name: 'Melts the last one into the first',
      js: gatherWith({ into: 'left[0]' }),
    },
  ],
  mistakes: [
    { title: 'Tearing off one barrel', text: 'The barrel with the weakest ropes is a good first guess, and often right. But a whole group can hang on fewer ropes than any of its barrels. Then the weakest spot runs between two groups.', wrong: 'Tears off single barrels only', shows: { barrels: 4, ropes: [[0, 1, 5], [1, 3, 1], [3, 2, 4]] } },
    { title: 'Comparing single ropes', text: 'For the cheapest network that connects everything you look at one link at a time. Here a barrel that hangs on the lump by three thin ropes can be held more strongly than one with a single thick rope. Only the sum counts.', wrong: 'Pulls in by the thickest single rope', shows: { barrels: 4, ropes: [[3, 1, 8], [2, 3, 8], [0, 1, 3], [0, 2, 5], [0, 3, 7]] } },
    { title: 'Forgetting ropes when two barrels melt', text: 'The new barrel has the ropes of both. If both are tied to the same third one, these strengths are added up. Only the rope between the two disappears.', wrong: 'Ropes of a melted barrel get lost', shows: { barrels: 3, ropes: [[0, 1, 4], [1, 2, 4], [0, 2, 3]] } },
    { title: 'Melting the wrong two', text: 'The round says something about the last barrel and the one just before it, and about no other pair. To melt the last one into the first looks just as good, but the split between those two can still be the best of all.', wrong: 'Melts the last one into the first', shows: { barrels: 4, ropes: [[0, 1, 5], [1, 3, 1], [3, 2, 4]] } },
  ],
  questions: [
    { q: 'What is the difference to a minimum cut with a source and a sink?', a: 'There two points are fixed that have to end up in different parts. Here any split counts. One flow answers the first question, and for the second one you would need n − 1 of them. Gathering and melting needs no flow at all.' },
    { q: 'Does it matter with which barrel a round begins?', a: 'No. The proof never uses the first barrel. You may begin each round with another one, and the order of the barrels can change, but the smallest number over all rounds stays the same.' },
    { q: 'Can it be faster with a heap?', a: 'With a heap a round takes O(m + n · log n) instead of n² steps. That pays off when each barrel has only a few ropes. With 300 barrels the plain loop is short and quick enough.' },
    { q: 'Does this work with arrows as well?', a: 'No. The proof uses that a rope holds in both directions. For one-way links you need flows: from one point to each other one, and back from each of them.' },
    { q: 'How do I get the two parts, and not only the force?', a: 'Keep for each barrel the list of those that were melted into it. When a round gives a new best number, store the list of the last barrel. That is one part, and all others are the other one.' },
  ],
  related: ['cheapest-roads-to-close', 'links-that-hold-the-network-together', 'how-much-flows-through', 'ways-that-share-no-road'],
}

// The best solution with one thing changed, for the answers that are wrong
function gatherWith({ add = 'tie[a][b] += s; tie[b][a] += s;', grow = 'for (const y of rest) held[y] += tie[last][y];', by = 'held', rounds = 'while (left.length > 1)', into = 'before', melt = `tie[${into}][y] += tie[last][y]; tie[y][${into}] = tie[${into}][y];` }) {
  return `
function weakestSpot(barrels, ropes) {
  const tie = Array.from({ length: barrels }, () => Array(barrels).fill(0));
  for (const [a, b, s] of ropes) { ${add} }
  let left = Array.from({ length: barrels }, (_, x) => x), best = Infinity;
  ${rounds} {
    const held = [...tie[left[0]]], thick = [...held], rest = left.slice(1);
    let before = left[0], last = left[0];
    while (rest.length > 0) {
      let k = 0;
      for (let i = 1; i < rest.length; i++) if (${by}[rest[i]] > ${by}[rest[k]]) k = i;
      before = last;
      last = rest[k];
      rest.splice(k, 1);
      ${grow}
    }
    if (held[last] < best) best = held[last];
    for (const y of left) { ${melt} }
    left = left.filter((x) => x !== last);
  }
  return best;
}
`
}
function byChance(r, n, count) {
  const ropes = upTo(n - 1).map((i) => [i + 1, r.int(0, i), r.int(1, 1000000)])
  while (ropes.length < count) { const a = r.int(0, n - 1), b = r.int(0, n - 2); ropes.push([a, b < a ? b : b + 1, r.int(1, 1000000)]) }
  return { barrels: n, ropes: r.shuffle(ropes).slice(0, 50000) }
}
// Layers of thirty barrels behind each other, tied strongly. Only in the middle the ropes between two layers are thin
function layers(r, n) {
  const wide = Math.min(30, n >> 2) || 1, at = r.shuffle(upTo(n)), layer = (x) => Math.floor(x / wide), middle = layer(n - 1) >> 1, ropes = []
  for (let x = 0; x < n; x++) for (let y = 0; y < x; y++) {
    const d = layer(x) - layer(y)
    if (d > 1 || (d === 1 && x % wide === y % wide && wide > 1 && r.chance(0.2))) continue
    ropes.push([at[x], at[y], d && layer(y) === middle ? r.int(1, 1000) : r.int(500000, 1000000)])
  }
  return { barrels: n, ropes: r.shuffle(ropes) }
}
