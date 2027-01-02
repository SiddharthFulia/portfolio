const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lit = (length, [a, b]) => (b - a + length) % length
// Lamps whose light begins and ends in the same order, so none lies inside another. `more` is how many further ones each light reaches
function ringOf(r, n, length, more) {
  if (n === 1) { const x = r.int(0, length - 1); return [[x, (x + r.int(1, length - 1)) % length]] }
  const pick = () => { const s = new Set(); while (s.size < n) s.add(r.int(0, length - 1)); return [...s].sort((a, b) => a - b) }
  const a = pick(), b = pick(), end = (i) => b[i % n] + Math.floor(i / n) * length
  let shift = 0
  for (let i = 0, j = 0; i < n; i++) { while (end(j) <= a[i]) j++; shift = Math.max(shift, j - i) }
  const fits = (s) => a.every((x, i) => end(i + s) < x + length)
  let s = shift + more
  while (s > shift && !fits(s)) s = (s + shift) >> 1
  return fits(s) ? a.map((x, i) => [x, end(i + s) % length]) : a.map((x, i) => [x, a[(i + 1) % n]])
}
// Each light reaches the next lamp, and sometimes the one after it
function shortLights(r, n) {
  const over = Array(n).fill(0)
  over[n - 1] = r.int(0, 4)
  for (let i = n - 2; i >= 0; i--) over[i] = r.int(0, Math.min(9, 4 + over[i + 1]))
  if (over[n - 1] > 4 + over[0]) over[n - 1] = 4
  return { length: 5 * n, lamps: r.shuffle(range(0, n).map((i) => [5 * i, (5 * (i + 1) + over[i]) % (5 * n)])) }
}
// What every picture needs: the lamps in the order of the path, with their letters, and how many lamps further each light reaches
function prepare(length, lamps) {
  const order = range(0, lamps.length).sort((a, b) => lamps[a][0] - lamps[b][0]), n = order.length
  const names = order.map((i) => 'ABCDEFGHIJ'[i] ?? `${i}`), at = (j) => lamps[order[j % n]][0] + Math.floor(j / n) * length, end = (j) => at(j) + lit(length, lamps[order[j % n]])
  const steps = range(0, n).map((i) => { let j = i; while (at(j + 1) <= end(i)) j++; return j - i })
  return { n, order, names, at, end, steps, bars: range(0, n).map((j) => [at(j), end(j), names[j]]) }
}
const LAMPS = { type: 'intervals', label: 'lights, on into the second lap' }
const CHAIN = { type: 'intervals', label: 'one lap, from where this lamp begins' }
const chainOf = ({ n, steps, at, end, names }, i) => { const list = []; let gone = 0; while (gone < n && list.length < 9) { list.push(i + gone); gone += steps[(i + gone) % n] } return { bars: list.map((j) => [at(j) - at(i), end(j) - at(i), names[j % n]]), row: list.map((_, k) => k), list, gone } }
const ALONE = 'the path stays dark behind'

const STEPS = {
  python: `
def next_steps(length, lamps, order):
    n = len(order)
    start = [lamps[i][0] for i in order]
    start += [s + length for s in start]
    steps, j = [], 0
    for i in range(n):
        end = start[i] + (lamps[order[i]][1] - start[i]) % length   #@ reach
        j = max(j, i)
        while start[j + 1] <= end:                     #@ reach
            j += 1                                     #@ reach
        steps.append(j - i)                            #@ reach
    return steps
`,
  js: `
function nextSteps(length, lamps, order) {
  const n = order.length, steps = [];
  const start = (k) => (k < n ? lamps[order[k]][0] : lamps[order[k - n]][0] + length);
  let j = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = lamps[order[i]];                    //@ reach
    const end = a + (b - a + length) % length;         //@ reach
    if (j < i) j = i;
    while (start(j + 1) <= end) j++;                   //@ reach
    steps.push(j - i);                                 //@ reach
  }
  return steps;
}
`,
  java: `
  static int[] nextSteps(int length, int[][] lamps, Integer[] order) {
    int n = order.length, j = 0;
    int[] start = new int[2 * n], steps = new int[n];
    for (int i = 0; i < n; i++) {
      start[i] = lamps[order[i]][0];
      start[i + n] = start[i] + length;
    }
    for (int i = 0; i < n; i++) {
      int end = start[i] + (lamps[order[i]][1] - start[i] + length) % length;   //@ reach
      j = Math.max(j, i);
      while (start[j + 1] <= end) j++;                 //@ reach
      steps[i] = j - i;                                //@ reach
    }
    return steps;
  }

  static Integer[] sorted(int[][] lamps) {
    Integer[] order = new Integer[lamps.length];       //@ order
    for (int i = 0; i < order.length; i++) order[i] = i;   //@ order
    Arrays.sort(order, (a, b) -> Integer.compare(lamps[a][0], lamps[b][0]));   //@ order
    return order;                                      //@ order
  }
}
`,
  cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> sorted(const vector<vector<int>>& lamps) {
  vector<int> order(lamps.size());                     //@ order
  iota(order.begin(), order.end(), 0);                 //@ order
  sort(order.begin(), order.end(),                     //@ order
       [&](int a, int b) { return lamps[a][0] < lamps[b][0]; });   //@ order
  return order;                                        //@ order
}

vector<int> nextSteps(int length, const vector<vector<int>>& lamps,
                      const vector<int>& order) {
  const int n = order.size();
  vector<int> start(2 * n), steps(n);
  for (int i = 0; i < n; i++) {
    start[i] = lamps[order[i]][0];
    start[i + n] = start[i] + length;
  }
  for (int i = 0, j = 0; i < n; i++) {
    int end = start[i] + (lamps[order[i]][1] - start[i] + length) % length;   //@ reach
    j = max(j, i);
    while (start[j + 1] <= end) j++;                   //@ reach
    steps[i] = j - i;                                  //@ reach
  }
  return steps;
}
`,
}
const WALK = `
function walkAll(steps, order, n) {
  const answer = Array(n).fill(-1);
  if (steps.includes(0)) return answer;
  for (let i = 0; i < n; i++) {
    let gone = 0, count = 0;
    while (gone < n) {
      gone += steps[(i + gone) % n];
      count++;
    }
    answer[order[i]] = count;
  }
  return answer;
}
`
const SORTED = 'const order = lamps.map((_, i) => i).sort((a, b) => lamps[a][0] - lamps[b][0]), n = order.length;'

export default {
  rank: 22006,
  title: 'Fewest lamps round the lake, for every lamp',
  known: ['Binary lifting on a circle'],
  also: ['circular interval cover', 'cover a circle with arcs', 'arc cover containing each arc', 'jump pointers on a ring'],
  level: 'very hard',
  sections: ['two-pointers', 'offline-methods'],
  parts: { greedy: 'interval-scheduling', 'two-pointers': 'side-by-side', 'offline-methods': 'many-questions-at-once' },
  tags: ['greedy', 'two pointers', 'binary lifting', 'intervals', 'sorting'],
  topics: ['greedy-intervals'],
  about: 'Lamps light pieces of the path round a lake. Find for each lamp how many are needed at least to light the whole path when this one is on.',

  task: [
    'A path of `length` metres leads round a lake. Each lamp is given as `[begin, end]`: walking on from metre `begin`, you have its light until metre `end`. When `end` is the smaller number, the light goes on over the start of the path, where metre 0 is.',
    'No lamp is useless beside another one: the light of a lamp never lies completely inside that of another. Where one light ends and the next begins at the same metre, the path is not dark.',
    'Return a number for each lamp, in the order of the list: how many lamps have to be on at least so that the whole path is lit and **this lamp** is one of them. If even all lamps together leave something dark, return -1 for each.',
  ],
  call: {
    name: 'fewestLamps',
    takes: {
      length: { type: 'int', label: 'Length of the path', min: 2, max: 1000000000 },
      lamps: { type: 'int[][]', label: 'Lamps, begin and end', min: 0, max: 999999999, least: 1, upTo: 150000, most: 7 },
    },
    gives: 'int[]',
    valid({ length, lamps }) {
      const odd = lamps.find((l) => l.length !== 2 || l[0] >= length || l[1] >= length || l[0] === l[1])
      if (odd) return `[${odd.join(', ')}] is no lamp for this path. Write two different metres from 0 to ${length - 1}.`
      const s = [...lamps].sort((a, b) => a[0] - b[0]), end = (j) => s[j % s.length][0] + lit(length, s[j % s.length]) + (j >= s.length ? length : 0)
      for (let i = 0; i < s.length && s.length > 1; i++) {
        const [a, b] = [s[i], s[(i + 1) % s.length]]
        if (a[0] === b[0] || end(i) >= end(i + 1)) return `The light of one of the lamps [${a.join(', ')}] and [${b.join(', ')}] lies inside that of the other one.`
      }
    },
  },
  examples: [
    { in: { length: 20, lamps: [[14, 1], [2, 11], [1, 6], [4, 15], [18, 3], [19, 5]] }, out: [3, 4, 3, 3, 4, 3], why: 'The first, the fourth and the last lamp light the whole path. So do the first, the third and the fourth. With the second lamp, 2 to 11, it takes four.' },
    { in: { length: 12, lamps: [[7, 2], [1, 6]] }, out: [-1, -1], why: 'Between metre 6 and metre 7 it stays dark, even with both lamps on.' },
    { in: { length: 9, lamps: [[3, 8], [8, 3]] }, out: [2, 2], why: 'The two lights meet at 8 and at 3, and that is enough.' },
  ],
  limits: [
    { is: '1 to 150,000 lamps', so: 'If all are needed, a walk round the lake for each of them is more than 20 billion steps.' },
    { is: 'A path of up to 1,000,000,000 metres', so: 'Nothing can be counted metre by metre. In the second lap the numbers reach 2 billion, which just fits into 32 bits.' },
  ],
  hints: [
    'Say one lamp is on, and you walk on to the end of its light. Which lamp is the best one to switch on next?',
    'This best next lamp is the same for everybody who comes by. So write it down once for each lamp. What can you prepare so that nobody has to go lamp by lamp?',
    'Or compare two answers. Take the smallest set of all that lights the path, and add any lamp you like. What does that say about its answer?',
  ],
  asks: {
    views: { lamps: LAMPS, answer: { type: 'grid', label: 'fewest lamps, with this one on' } },
    *steps({ length, lamps }) {
      const p = prepare(length, lamps), rows = range(0, p.n), name = lamps.map((_, i) => 'ABCDEFGHIJ'[i])
      const draw = (say, tone, cells = lamps.map(() => ''), hit = []) => ({ say, lamps: { bars: p.bars, row: rows, tone }, answer: { rows: [cells], top: name, left: ['lamps'], tone: { good: hit.map((i) => [0, i]) } } })
      const of = (letters) => [...letters].map((c) => p.names.indexOf(c))
      yield draw('Six lamps on a path of 20 metres. After 20 comes the start again, so A lights 14 to 20 and then 0 to 1.', {})
      yield draw('A, D and F light everything. D goes from 4 to 15, A on to 21, that is 1, and F from 19 to 25, that is 5.', { good: of('ADF') })
      yield draw('B is not among them. It is not enough to say how many are needed at all.', { good: of('ADF'), bad: of('B') })
      yield draw('With B on, no set of three lights the path. B, D, A and F do it, so the answer for B is 4.', { now: of('B'), good: of('ADF') }, ['', 4, '', '', '', ''], [1])
      yield draw('Each lamp gets a number like this, in the order of the list.', {}, [3, 4, 3, 3, 4, 3], rows)
    },
  },
  hidden: [
    { name: 'One lamp, one dark metre', in: { length: 2, lamps: [[0, 1]] }, breaks: 'Code that walks on from lamp to lamp and never ends. There is no second one, and a metre stays dark.' },
    { name: 'Lights that only touch', in: { length: 30, lamps: [[10, 20], [0, 10], [20, 0], [5, 15]] }, breaks: 'Asking for an overlap. Three of the lights only meet at their ends, and that is enough.', catches: ['Asks for lights that overlap'] },
    { name: 'The list begins anywhere', in: { length: 16, lamps: [[12, 4], [15, 9], [3, 11], [8, 14]] }, breaks: 'Going along the sorted list up to its last lamp before the next lap may begin. A light can reach from the third lamp over the start at once.', catches: ['Goes to the last lamp of the list first'] },
    { name: 'The first lamp needs one more', in: { length: 15, lamps: [[5, 7], [6, 10], [12, 5], [7, 14], [2, 6]] }, breaks: 'Counting for one lamp and taking its number as the smallest. The lamp at metre 2 needs four, and three others need only three.', catches: ['The fewest of all, for every lamp'] },
    { name: 'The longest is not the best', in: { length: 20, lamps: [[5, 12], [7, 19], [11, 0], [18, 6]] }, breaks: 'Choosing the longest light that touches. It begins early and ends before another one that is shorter.', catches: ['Takes the longest light that touches'] },
    { name: 'Two best sets', in: { length: 12, lamps: [[0, 4], [2, 6], [4, 8], [6, 10], [8, 0], [10, 2]] }, breaks: 'Finding one best set and giving every other lamp one more. Here two sets of three are equally good, and each lamp is in one of them.', catches: ['Gives the low number only to one best set'] },
    { name: 'Everybody lights nearly everything', in: { length: 7, lamps: range(0, 7).map((i) => [(i * 3) % 7, (i * 3 + 6) % 7]) }, breaks: 'A search for the next lamp that runs past the lamp it started from. Each light leaves out a single metre.' },
    { name: 'Far out, with large numbers', in: { length: 1000000000, lamps: [[999999999, 999999997], [999999998, 999999996], [0, 999999998], [500000000, 499999998]] }, breaks: 'Sums that do not fit. The light of the first lamp ends close to metre 2 billion when it is counted on.' },
    { name: 'A dark metre far back', in: { length: 1000000000, lamps: [[0, 400000000], [300000000, 700000000], [700000001, 0]] }, breaks: 'Comparing by rounded numbers, or only looking at whether enough metres are lit in all. Between two lights one metre is dark.' },
    { name: 'A few hundred lamps', size: 400, make: 'random', breaks: 'Whatever is right only for a few lamps. All three ways have to agree here.', catches: ['The fewest of all, for every lamp', 'Gives the low number only to one best set'] },
    { name: 'Largest size, by chance', size: 150000, make: (r, n) => ({ length: 5000 * n, lamps: r.shuffle(ringOf(r, n, 5000 * n, n >> 2)) }), breaks: 'Searching the next lamp from the beginning for every lamp. Each light reaches tens of thousands of others.' },
    { name: 'Largest size, every lamp is needed', size: 150000, make: (r, n) => ({ length: 3 * n, lamps: r.shuffle(range(0, n).map((i) => [3 * i, (3 * i + 3) % (3 * n)])) }), want: ({ lamps }) => lamps.map(() => lamps.length), breaks: 'A walk round the lake for each lamp. Every light just reaches the next one, so each walk has 150,000 steps.', catches: ['walk-round'] },
    { name: 'Largest size, more than half are needed', size: 150000, make: shortLights, breaks: 'A walk round the lake for each lamp again, and jumps that are right only when all lights are alike. Here some reach one lamp further and some two.', catches: ['walk-round'] },
    { name: 'Largest size, dark at one place', size: 150000, make: (r, n) => ({ length: 4 * n, lamps: r.shuffle(range(0, n).map((i) => [4 * i, 4 * i + (i === n >> 1 ? 3 : 4)].map((x) => x % (4 * n)))) }), want: ({ lamps }) => lamps.map(() => -1), breaks: 'Noticing the gap only on the way. Whoever comes to it stands still and never gets round.' },
    { name: 'Largest size, two are enough', size: 150000, make: (r, n) => ({ length: n, lamps: r.shuffle(range(0, n).map((i) => [i, (i + n - 1) % n])) }), want: ({ lamps }) => lamps.map(() => 2), breaks: 'Trying all lamps that touch. Each light touches all the others, which makes more than 20 billion pairs.' },
  ],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { length: 50 * n, lamps: r.shuffle(ringOf(r, n, 50 * n, r.int(1, Math.max(1, n >> 4)))) }
    const length = r.int(n + 1, 20)
    return { length, lamps: r.shuffle(ringOf(r, n, length, r.int(0, 3))) }
  },
  worst: (n) => ({ length: 3 * n, lamps: range(0, n).map((i) => [3 * ((i * 7) % n), (3 * ((i * 7) % n) + 3) % (3 * n)]).filter((l, i, all) => n % 7 || i < all.length / 7) }),

  approaches: [
    {
      id: 'walk-round',
      name: 'Walk round the lake from every lamp',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'The best next lamp is found for all together in one go round. Then each of the n lamps makes as many steps as its answer k says. With 1,000 lamps and answers around 20 that is nothing, with 150,000 lamps that are all needed it is more than 20 billion steps.',
      idea: [
        'Sort the lamps by where they begin. No light lies inside another, so they end in the same order. A lamp that begins later always shines further.',
        'So after the lamp that is on, the best next one is the **last** that begins before its light ends, or just there. Any other lamp that touches ends earlier. Two pointers find it for all lamps in one go, because for the next lamp it never lies further back.',
        'Then walk from each lamp to the best next one, and again, until you are back at the first lamp or beyond it. The lamps on the way are the answer.',
      ],
      right: 'Take any set that lights the path and has this lamp. The one that lights the metre where its light ends can be changed for the last lamp that begins before this metre: it shines at least as far, so nothing gets dark. Then do the same at the end of the new one. In the end the set is the walk, and no lamp has been added.',
      use: 'When a few lamps are enough for the whole path, or only one lamp is asked about.',
      views: { lamps: LAMPS, chain: CHAIN },
      *steps({ length, lamps }) {
        const p = prepare(length, lamps), { n, names, steps } = p, rows = range(0, n), answer = Array(n)
        const draw = (tone = {}) => ({ bars: p.bars, row: rows, tone })
        yield { at: 'order', say: `Sort the lamps by their beginning. ${n === 1 ? 'There is only one.' : 'Then they end in this order as well.'}`, vars: {}, lamps: draw(), chain: { bars: [], row: [] } }
        const dark = steps.indexOf(0)
        if (dark >= 0) { yield { at: ['reach', 'dark'], say: `No other lamp begins before the light of ${names[dark]} ends, so ${ALONE} it. −1 for all.`, vars: {}, lamps: draw({ bad: [dark] }) }; return Array(n).fill(-1) }
        const to = (i) => names[(i + steps[i]) % n]
        yield { at: 'reach', say: `The light of ${names[0]} ends at ${p.end(0)}. The last lamp that begins by then is ${to(0)}. So it is the best one after ${names[0]}.`, vars: {}, lamps: draw({ now: [0], pair: [steps[0] % n] }) }
        if (n > 2) yield { at: 'reach', say: `The same for the others: ${range(1, n).map((i) => `${names[i]} to ${to(i)}`).join(', ')}.`, vars: {}, lamps: draw() }
        for (let i = 0; i < n; i++) {
          const c = chainOf(p, i), last = c.list.length - 1
          answer[p.order[i]] = c.list.length
          yield { at: 'walk', say: `From ${names[i]}: ${c.list.map((j) => names[j % n]).join(', ')}. ${names[c.list[last] % n]} shines until ${c.bars[last][1]}, and one lap is ${length}. ${c.list.length} lamps.`, vars: { count: c.list.length }, lamps: draw({ now: [i], good: c.list.slice(1).map((j) => j % n) }), chain: { bars: c.bars, row: c.row, at: { round: length }, tone: { now: [0], good: c.row.slice(1) } } }
        }
        yield { at: 'end', say: `In the order of the list the answers are ${answer.join(', ')}.`, vars: {}, lamps: draw() }
        return answer
      },
      code: {
        python: `
def fewest_lamps(length, lamps):
    n = len(lamps)
    order = sorted(range(n), key=lambda i: lamps[i][0])   #@ order
    steps, answer = next_steps(length, lamps, order), [-1] * n
    if 0 in steps:                                     #@ dark
        return answer                                  #@ dark
    for i in range(n):
        gone = count = 0                               #@ walk
        while gone < n:                                #@ walk
            gone += steps[(i + gone) % n]              #@ walk
            count += 1                                 #@ walk
        answer[order[i]] = count                       #@ walk
    return answer                                      #@ end

${STEPS.python.trimStart()}`,
        js: `
function fewestLamps(length, lamps) {
  const order = lamps.map((_, i) => i).sort((a, b) => lamps[a][0] - lamps[b][0]);   //@ order
  const n = order.length, steps = nextSteps(length, lamps, order);
  const answer = Array(n).fill(-1);
  if (steps.includes(0)) return answer;                //@ dark
  for (let i = 0; i < n; i++) {
    let gone = 0, count = 0;                           //@ walk
    while (gone < n) {                                 //@ walk
      gone += steps[(i + gone) % n];                   //@ walk
      count++;                                         //@ walk
    }
    answer[order[i]] = count;                          //@ walk
  }
  return answer;                                       //@ end
}

${STEPS.js.trimStart()}`,
        java: `
import java.util.*;

class Solution {
  static int[] fewestLamps(int length, int[][] lamps) {
    Integer[] order = sorted(lamps);                   //@ order
    int[] steps = nextSteps(length, lamps, order);
    int n = steps.length;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);
    for (int step : steps) if (step == 0) return answer;   //@ dark
    for (int i = 0; i < n; i++) {
      int gone = 0, count = 0;                         //@ walk
      while (gone < n) {                               //@ walk
        gone += steps[(i + gone) % n];                 //@ walk
        count++;                                       //@ walk
      }
      answer[order[i]] = count;                        //@ walk
    }
    return answer;                                     //@ end
  }
${STEPS.java}`,
        cpp: `${STEPS.cpp}
vector<int> fewestLamps(int length, const vector<vector<int>>& lamps) {
  vector<int> order = sorted(lamps), steps = nextSteps(length, lamps, order);
  const int n = steps.size();
  vector<int> answer(n, -1);
  if (count(steps.begin(), steps.end(), 0)) return answer;   //@ dark
  for (int i = 0; i < n; i++) {
    int gone = 0, used = 0;                            //@ walk
    while (gone < n) {                                 //@ walk
      gone += steps[(i + gone) % n];                   //@ walk
      used++;                                          //@ walk
    }
    answer[order[i]] = used;                           //@ walk
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'longer-jumps',
      name: 'Prepare jumps of 1, 2, 4, 8 lamps',
      time: 'O(n log n)', space: 'O(n log n)',
      cost: 'For 150,000 lamps there are 18 rows of jumps, from 1 lamp to 131,072. Filling them takes 2.7 million steps, and each lamp looks once into every row.',
      idea: [
        'To go from a lamp to the best next one is a jump, and it is the same jump for everybody. So two jumps in a row can be written down as well, for each lamp: the jump of the lamp, and then the jump of the one where you land. From two jumps come four, from four come eight.',
        'Each entry says how many lamps further you are then. Once it is n or more, you are round the lake.',
        'For a lamp go through the rows from the longest jump to the shortest, and take a jump only if you are not round with it. That is how you come as far as possible without closing the ring. One more jump closes it.',
      ],
      right: 'More jumps never bring you less far. So there is a largest number of jumps with which you are not round yet, and it is found bit by bit, like a number put together from 1, 2, 4 and 8: a long jump is either part of it or too much. The lamp itself and all lamps landed on up to there are exactly the ones needed.',
      use: 'When questions of this kind come one by one, also about parts of the path: the rows are made once and answer each in a few steps.',
      views: { lamps: LAMPS, jumps: { type: 'grid', look: 'table', label: 'lamps further, a row for 1, 2, 4 jumps' }, chain: CHAIN },
      *steps({ length, lamps }) {
        const p = prepare(length, lamps), { n, names, steps } = p, rows = range(0, n), answer = Array(n), jumps = [steps]
        const draw = (tone = {}) => ({ bars: p.bars, row: rows, tone })
        const table = (tone = {}) => ({ rows: jumps.map((row) => row.map((g) => (g >= n ? `${n}+` : g))), top: names, left: jumps.map((_, k) => `${2 ** k}`), tone })
        const dark = steps.indexOf(0)
        if (dark >= 0) { yield { at: ['order', 'reach', 'dark'], say: `${names[dark]} has nobody to jump to, because no light begins where its own ends. Every ring has a gap there: −1 for all.`, vars: {}, lamps: draw({ bad: [dark] }), jumps: table({ bad: [[0, dark]] }), chain: { bars: [], row: [] } }; return Array(n).fill(-1) }
        yield { at: ['order', 'reach'], say: `One jump goes to the last lamp that begins before the light ends. From ${names[0]} to ${names[steps[0] % n]}, that is ${steps[0]} ${steps[0] === 1 ? 'lamp' : 'lamps'} further in the sorted row.`, vars: {}, lamps: draw({ now: [0], pair: [steps[0] % n] }), jumps: table({ now: [[0, 0]] }), chain: { bars: [], row: [] } }
        while (1 << jumps.length < n) {
          const last = jumps.at(-1), k = jumps.length
          jumps.push(last.map((g, i) => Math.min(n, g + last[(i + g) % n])))
          const i = Math.max(0, jumps[k].findIndex((g) => g < n)), over = jumps[k][i] >= n, mid = (i + last[i]) % n
          yield { at: 'double', say: last[i] >= n ? `${2 ** k} jumps: whoever was round before stays so.` : `${2 ** k} jumps are ${k === 1 ? 'one and one more' : `${2 ** (k - 1)} and ${2 ** (k - 1)} more`}. From ${names[i]} first ${last[i]}, from there ${last[mid] >= n ? 'round' : last[mid]}: ${over ? `${n} or more, so round` : jumps[k][i]}.`, vars: {}, lamps: draw(), jumps: table({ now: [[k, i]], pair: [[k - 1, i], [k - 1, mid]] }) }
        }
        for (let i = 0; i < n; i++) {
          let gone = 0, count = 1
          const took = []
          for (let k = jumps.length - 1; k >= 0; k--) { const further = gone + jumps[k][(i + gone) % n]; if (further < n) { took.push([k, (i + gone) % n]); gone = further; count += 1 << k } }
          const c = chainOf(p, i)
          answer[p.order[i]] = count
          yield { at: 'look', say: `${names[i]}: ${took.length ? `${took.map(([k]) => 2 ** k).join(' and ')} ${took.length === 1 && took[0][0] === 0 ? 'jump' : 'jumps'} bring it ${gone} further, and ${n} would be round` : 'each jump goes round already'}. With the lamp itself that makes ${count}.`, vars: { gone, count }, lamps: draw({ now: [i] }), jumps: table({ good: took }), chain: { bars: c.bars, row: c.row, at: { round: length }, tone: { now: [0], good: c.row.slice(1) } } }
        }
        yield { at: 'end', say: `Back in the order of the list: ${answer.join(', ')}.`, vars: {}, lamps: draw(), jumps: table() }
        return answer
      },
      code: {
        python: `
def fewest_lamps(length, lamps):
    n = len(lamps)
    order = sorted(range(n), key=lambda i: lamps[i][0])   #@ order
    steps, answer = next_steps(length, lamps, order), [-1] * n
    if 0 in steps:                                     #@ dark
        return answer                                  #@ dark
    jumps = [steps]
    while 1 << len(jumps) < n:
        last = jumps[-1]                               #@ double
        jumps.append([min(n, g + last[(i + g) % n]) for i, g in enumerate(last)])   #@ double
    longest_first = [(1 << k, row) for k, row in enumerate(jumps)][::-1]
    for i in range(n):
        gone, count = 0, 1                             #@ look
        for many, row in longest_first:                #@ look
            further = gone + row[(i + gone) % n]       #@ look
            if further < n:                            #@ look
                gone = further
                count += many
        answer[order[i]] = count                       #@ look
    return answer                                      #@ end

${STEPS.python.trimStart()}`,
        js: `
function fewestLamps(length, lamps) {
  const order = lamps.map((_, i) => i).sort((a, b) => lamps[a][0] - lamps[b][0]);   //@ order
  const n = order.length, steps = nextSteps(length, lamps, order);
  const answer = Array(n).fill(-1);
  if (steps.includes(0)) return answer;                //@ dark
  const jumps = [steps];
  while (1 << jumps.length < n) {
    const last = jumps[jumps.length - 1];              //@ double
    jumps.push(last.map((g, i) => Math.min(n, g + last[(i + g) % n])));   //@ double
  }
  for (let i = 0; i < n; i++) {
    let gone = 0, count = 1;                           //@ look
    for (let k = jumps.length - 1; k >= 0; k--) {      //@ look
      const further = gone + jumps[k][(i + gone) % n];   //@ look
      if (further < n) {                               //@ look
        gone = further;
        count += 1 << k;
      }
    }
    answer[order[i]] = count;                          //@ look
  }
  return answer;                                       //@ end
}

${STEPS.js.trimStart()}`,
        java: `
import java.util.*;

class Solution {
  static int[] fewestLamps(int length, int[][] lamps) {
    Integer[] order = sorted(lamps);                   //@ order
    int[] steps = nextSteps(length, lamps, order);
    int n = steps.length;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);
    for (int step : steps) if (step == 0) return answer;   //@ dark
    List<int[]> jumps = new ArrayList<>();
    jumps.add(steps);
    while (1 << jumps.size() < n) {
      int[] last = jumps.get(jumps.size() - 1), row = new int[n];   //@ double
      for (int i = 0; i < n; i++) row[i] = Math.min(n, last[i] + last[(i + last[i]) % n]);   //@ double
      jumps.add(row);                                  //@ double
    }
    for (int i = 0; i < n; i++) {
      int gone = 0, count = 1;                         //@ look
      for (int k = jumps.size() - 1; k >= 0; k--) {    //@ look
        int further = gone + jumps.get(k)[(i + gone) % n];   //@ look
        if (further < n) {                             //@ look
          gone = further;
          count += 1 << k;
        }
      }
      answer[order[i]] = count;                        //@ look
    }
    return answer;                                     //@ end
  }
${STEPS.java}`,
        cpp: `${STEPS.cpp}
vector<int> fewestLamps(int length, const vector<vector<int>>& lamps) {
  vector<int> order = sorted(lamps), steps = nextSteps(length, lamps, order);
  const int n = steps.size();
  vector<int> answer(n, -1);
  if (count(steps.begin(), steps.end(), 0)) return answer;   //@ dark
  vector<vector<int>> jumps = {steps};
  while (1 << jumps.size() < n) {
    vector<int> row(n);                                //@ double
    const vector<int>& last = jumps.back();            //@ double
    for (int i = 0; i < n; i++) row[i] = min(n, last[i] + last[(i + last[i]) % n]);   //@ double
    jumps.push_back(row);                              //@ double
  }
  for (int i = 0; i < n; i++) {
    int gone = 0, used = 1;                            //@ look
    for (int k = (int)jumps.size() - 1; k >= 0; k--) {   //@ look
      int further = gone + jumps[k][(i + gone) % n];   //@ look
      if (further < n) {                               //@ look
        gone = further;
        used += 1 << k;
      }
    }
    answer[order[i]] = used;                           //@ look
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-more-at-most',
      name: 'Count once, then let all jump together',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk for the first lamp, at most n steps. Then the jumps are doubled about 17 times for 150,000 lamps, and only two rows are kept, never the whole table.',
      idea: [
        'Take the smallest set of all that lights the path, say k lamps, and switch on any other lamp as well. Then k + 1 lamps are on, the path is lit, and your lamp is among them. So each answer is k or k + 1, and two answers never lie further apart than 1.',
        'So walk round once, for the first lamp only, and call its answer `first`. All others have one less, the same, or one more.',
        'Now let all lamps make `first` − 1 jumps at the same moment. Who is round by then has one less. Who gets round with the next jump has the same. Everybody else has one more.',
      ],
      right: 'The best next lamp is always the right choice, so the number of jumps until a lamp is round is its answer. And no answer is smaller than `first` − 1 or larger than `first` + 1, so two looks tell the three cases apart. Many jumps for all are put together from doubled ones, and the order does not matter, because it is the same jump each time.',
      use: 'When only the answers for all lamps are wanted. It needs no large table, and the thought that all answers are nearly equal helps in many tasks on a ring.',
      views: { lamps: LAMPS, far: { type: 'grid', label: 'how many lamps further each one is' } },
      *steps({ length, lamps }) {
        const p = prepare(length, lamps), { n, names, steps } = p, rows = range(0, n), answer = Array(n)
        const draw = (tone = {}) => ({ bars: p.bars, row: rows, tone }), cell = (g) => (g === '' ? '' : g >= n ? `${n}+` : g)
        const grid = (far, next, count, tone = {}) => ({ rows: [far.map(cell), next.map(cell), count], top: names, left: ['far', '+ 1', 'lamps'], tone }), none = Array(n).fill('')
        const dark = steps.indexOf(0)
        if (dark >= 0) { yield { at: ['order', 'reach', 'dark'], say: `Where the light of ${names[dark]} ends, no lamp takes over. Nobody gets round, −1 for each.`, vars: {}, lamps: draw({ bad: [dark] }), far: grid(none, none, none) }; return Array(n).fill(-1) }
        yield { at: ['order', 'reach'], say: `Each lamp knows its best next one: ${rows.map((i) => `${names[i]} to ${names[(i + steps[i]) % n]}`).join(', ')}.`, vars: {}, lamps: draw(), far: grid(none, steps, none) }
        const c = chainOf(p, 0), first = c.list.length
        yield { at: 'first', say: `Walk round once, for ${names[0]} only: ${c.list.map((j) => names[j % n]).join(', ')}. ${first} lamps. So every answer is ${first === 2 ? '2 or 3' : `${first - 1}, ${first} or ${first + 1}`}.`, vars: { first }, lamps: draw({ now: [0], good: c.list.slice(1).map((j) => j % n) }), far: grid(none, none, rows.map((i) => (i ? '' : first)), { now: [[2, 0]] }) }
        const far = rows.map((i) => { let g = 0; for (let k = 1; k < first; k++) g += steps[(i + g) % n]; return g }), early = rows.filter((i) => far[i] >= n)
        yield { at: 'all', say: `All lamps make ${first - 1} ${first === 2 ? 'jump' : 'jumps'} at once. ${early.length ? `${early.map((i) => names[i]).join(' and ')} ${early.length === 1 ? 'is' : 'are'} round already: ${first - 1} lamps.` : `Nobody is round, so no answer is ${first - 1}.`}`, vars: { first }, lamps: draw(), far: grid(far, none, rows.map((i) => (far[i] >= n ? first - 1 : '')), { now: rows.map((i) => [0, i]), good: early.map((i) => [2, i]) }) }
        const then = rows.map((i) => (far[i] >= n ? '' : far[i] + steps[(i + far[i]) % n])), now = rows.filter((i) => then[i] !== '' && then[i] >= n), late = rows.filter((i) => then[i] !== '' && then[i] < n)
        rows.forEach((i) => { answer[p.order[i]] = far[i] >= n ? first - 1 : then[i] >= n ? first : first + 1 })
        const count = rows.map((i) => answer[p.order[i]])
        yield { at: 'last', say: `One more jump. ${now.map((i) => names[i]).join(', ')} ${now.length === 1 ? 'is' : 'are'} round now: ${first} lamps. ${late.length ? `${late.map((i) => names[i]).join(' and ')} ${late.length === 1 ? 'needs' : 'need'} another one: ${first + 1}.` : 'Nobody is left.'}`, vars: { first }, lamps: draw(), far: grid(far, then, count, { good: now.flatMap((i) => [[1, i], [2, i]]), pair: late.flatMap((i) => [[1, i], [2, i]]) }) }
        yield { at: 'end', say: `Put back into the order of the list, that is ${answer.join(', ')}.`, vars: { first }, lamps: draw(), far: grid(far, then, count) }
        return answer
      },
      code: {
        python: `
def fewest_lamps(length, lamps):
    n = len(lamps)
    order = sorted(range(n), key=lambda i: lamps[i][0])   #@ order
    steps, answer = next_steps(length, lamps, order), [-1] * n
    if 0 in steps:                                     #@ dark
        return answer                                  #@ dark
    first = gone = 0                                   #@ first
    while gone < n:                                    #@ first
        gone += steps[gone % n]                        #@ first
        first += 1                                     #@ first
    far, jump, left = [0] * n, steps, first - 1        #@ all
    while left > 0:                                    #@ all
        if left % 2 == 1:                              #@ all
            far = [g + jump[(i + g) % n] for i, g in enumerate(far)]   #@ all
        jump = [g + jump[(i + g) % n] for i, g in enumerate(jump)]   #@ all
        left //= 2                                     #@ all
    for i, g in enumerate(far):
        if g >= n:                                     #@ last
            answer[order[i]] = first - 1
        else:
            closed = g + steps[(i + g) % n] >= n       #@ last
            answer[order[i]] = first if closed else first + 1   #@ last
    return answer                                      #@ end

${STEPS.python.trimStart()}`,
        js: `
function fewestLamps(length, lamps) {
  const order = lamps.map((_, i) => i).sort((a, b) => lamps[a][0] - lamps[b][0]);   //@ order
  const n = order.length, steps = nextSteps(length, lamps, order);
  const answer = Array(n).fill(-1);
  if (steps.includes(0)) return answer;                //@ dark
  let first = 0;                                       //@ first
  for (let gone = 0; gone < n; first++) gone += steps[gone % n];   //@ first
  let far = Array(n).fill(0), jump = steps;            //@ all
  for (let left = first - 1; left > 0; left >>= 1) {   //@ all
    const last = jump;                                 //@ all
    if (left & 1) far = far.map((g, i) => g + last[(i + g) % n]);   //@ all
    jump = last.map((g, i) => g + last[(i + g) % n]);   //@ all
  }
  for (let i = 0; i < n; i++) {
    const g = far[i];
    if (g >= n) {                                      //@ last
      answer[order[i]] = first - 1;
    } else {
      const closed = g + steps[(i + g) % n] >= n;      //@ last
      answer[order[i]] = closed ? first : first + 1;   //@ last
    }
  }
  return answer;                                       //@ end
}

${STEPS.js.trimStart()}`,
        java: `
import java.util.*;

class Solution {
  static int[] fewestLamps(int length, int[][] lamps) {
    Integer[] order = sorted(lamps);                   //@ order
    int[] steps = nextSteps(length, lamps, order);
    int n = steps.length, first = 0;
    int[] answer = new int[n];
    Arrays.fill(answer, -1);
    for (int step : steps) if (step == 0) return answer;   //@ dark
    for (int gone = 0; gone < n; first++) gone += steps[gone % n];   //@ first
    int[] far = new int[n], jump = steps;              //@ all
    for (int left = first - 1; left > 0; left >>= 1) {   //@ all
      int[] twice = new int[n];                        //@ all
      for (int i = 0; i < n; i++) {                    //@ all
        if ((left & 1) == 1) far[i] += jump[(i + far[i]) % n];   //@ all
        twice[i] = jump[i] + jump[(i + jump[i]) % n];  //@ all
      }
      jump = twice;                                    //@ all
    }
    for (int i = 0; i < n; i++) {
      int g = far[i];
      if (g >= n) {                                    //@ last
        answer[order[i]] = first - 1;
      } else {
        boolean closed = g + steps[(i + g) % n] >= n;  //@ last
        answer[order[i]] = closed ? first : first + 1;   //@ last
      }
    }
    return answer;                                     //@ end
  }
${STEPS.java}`,
        cpp: `${STEPS.cpp}
vector<int> fewestLamps(int length, const vector<vector<int>>& lamps) {
  vector<int> order = sorted(lamps), steps = nextSteps(length, lamps, order);
  const int n = steps.size();
  vector<int> answer(n, -1);
  if (count(steps.begin(), steps.end(), 0)) return answer;   //@ dark
  int first = 0;                                       //@ first
  for (int gone = 0; gone < n; first++) gone += steps[gone % n];   //@ first
  vector<int> far(n, 0), jump = steps, twice(n);       //@ all
  for (int left = first - 1; left > 0; left >>= 1) {   //@ all
    for (int i = 0; i < n; i++) {                      //@ all
      if (left & 1) far[i] += jump[(i + far[i]) % n];  //@ all
      twice[i] = jump[i] + jump[(i + jump[i]) % n];    //@ all
    }
    swap(jump, twice);                                 //@ all
  }
  for (int i = 0; i < n; i++) {
    int g = far[i];
    if (g >= n) {                                      //@ last
      answer[order[i]] = first - 1;
    } else {
      bool closed = g + steps[(i + g) % n] >= n;       //@ last
      answer[order[i]] = closed ? first : first + 1;   //@ last
    }
  }
  return answer;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'The fewest of all, for every lamp',
      js: `
function fewestLamps(length, lamps) {
  ${SORTED}
  const answer = walkAll(nextSteps(length, lamps, order), order, n);
  const least = answer.reduce((a, b) => Math.min(a, b));
  return answer.map(() => least);
}
${WALK}${STEPS.js.replace(/ *\/\/@ \w+/g, '')}`,
    },
    {
      name: 'Gives the low number only to one best set',
      js: `
function fewestLamps(length, lamps) {
  ${SORTED}
  const steps = nextSteps(length, lamps, order), all = walkAll(steps, order, n);
  const least = all.reduce((a, b) => Math.min(a, b));
  if (least < 0) return all;
  const answer = Array(n).fill(least + 1), best = order.findIndex((i) => all[i] === least);
  for (let gone = 0; gone < n; gone += steps[(best + gone) % n]) answer[order[(best + gone) % n]] = least;
  return answer;
}
${WALK}${STEPS.js.replace(/ *\/\/@ \w+/g, '')}`,
    },
    {
      name: 'Takes the longest light that touches',
      js: `
function fewestLamps(length, lamps) {
  ${SORTED}
  const light = (k) => (lamps[order[k % n]][1] - lamps[order[k % n]][0] + length) % length;
  const steps = nextSteps(length, lamps, order).map((most, i) => {
    let best = most;
    for (let k = most - 1; k > 0; k--) if (light(i + k) > light(i + best)) best = k;
    return best;
  });
  return walkAll(steps, order, n);
}
${WALK}${STEPS.js.replace(/ *\/\/@ \w+/g, '')}`,
    },
    {
      name: 'Asks for lights that overlap',
      js: `
function fewestLamps(length, lamps) {
  ${SORTED}
  return walkAll(nextSteps(length, lamps, order), order, n);
}
${WALK}${STEPS.js.replace(/ *\/\/@ \w+/g, '').replace('<= end', '< end')}`,
    },
    {
      name: 'Goes to the last lamp of the list first',
      js: `
function fewestLamps(length, lamps) {
  ${SORTED}
  const steps = nextSteps(length, lamps, order).map((most, i) => (i < n - 1 ? Math.min(most, n - 1 - i) : most));
  return walkAll(steps, order, n);
}
${WALK}${STEPS.js.replace(/ *\/\/@ \w+/g, '')}`,
    },
  ],
  mistakes: [
    { title: 'One number for all lamps', text: 'The fewest lamps of all is a well-known question, and its answer is right for the lamps of that set. Who is not in any best set needs one more.', wrong: 'The fewest of all, for every lamp', shows: { length: 30, lamps: [[10, 20], [0, 10], [20, 0], [5, 15]] } },
    { title: 'Trusting a single best set', text: 'One more for everybody who is not in the set you found sounds right. But there may be several best sets, and a lamp that is missing here may be part of another one.', wrong: 'Gives the low number only to one best set', shows: { length: 12, lamps: [[0, 4], [2, 6], [4, 8], [6, 10], [8, 0], [10, 2]] } },
    { title: 'The longest light next', text: 'A long light is only worth as much as what it adds at the far end. The last lamp that begins in time ends last, however short it is.', wrong: 'Takes the longest light that touches', shows: { length: 20, lamps: [[5, 12], [7, 19], [11, 0], [18, 6]] } },
    { title: 'Cutting the ring at metre 0', text: 'In the sorted list there is a last lamp, on the path there is none. Who stops at the end of the list before the second lap begins switches on a lamp too many.', wrong: 'Goes to the last lamp of the list first', shows: { length: 16, lamps: [[12, 4], [15, 9], [3, 11], [8, 14]] } },
  ],
  questions: [
    { q: 'What if a light may lie inside another one?', a: 'For all other lamps the small one is useless, so leave it out of the jumps. Its own answer still needs a walk: begin with its own light, then the best lamp after it, and go on with the jumps of the others. The count begins one higher for it.' },
    { q: 'Why does nobody need three different answers?', a: 'Because one extra lamp is always enough. The best set of all lights the path without you, so you only add yourself. That is why a second number, one higher, covers everybody else.' },
    { q: 'Can it be done without the factor of log n?', a: 'After sorting, yes. Lay two laps in a row. Every lamp points to a later one, so the pointers form a tree, and while you go through it you can keep the way up to the root in a list. The lamp k steps up is then a single look.' },
    { q: 'What if each lamp costs something?', a: 'Then the last lamp in time is no longer the best, because a shorter and cheaper one may do. The ring is cut open at one lamp, and a table over the metres, or a search for the cheapest way, takes the place of the jumps.' },
  ],
  related: ['cover-a-line-with-few-pieces', 'cut-a-necklace-into-k-even-arcs', 'k-stands-on-a-round-market-never-side-by-side', 'even-out-a-ring-of-heaps'],
}
