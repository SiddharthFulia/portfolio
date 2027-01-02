const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const unique = (list) => [...new Set(list)]
const times = (k) => (k === 1 ? 'one panel' : `${k} panels`)
// The parts that are left, each as [first, last], for a row of panels of which some work
function partsOf(works) {
  const parts = []
  works.forEach((ok, i) => { if (ok && works[i - 1]) parts.at(-1)[1] = i; else if (ok) parts.push([i, i]) })
  return parts
}
const powerOf = (power, [first, last]) => sum(power.slice(first, last + 1))
// The roof: a broken panel is an empty place, and the strongest part is marked
function roof(power, works, more = {}) {
  const parts = partsOf(works), best = parts.reduce((top, p) => (!top || powerOf(power, p) > powerOf(power, top) ? p : top), null)
  const good = best ? range(best[0], best[1] + 1).filter((i) => !Object.values(more).flat().includes(i)) : []
  return { cells: power.map((x, i) => (works[i] ? x : null)), tone: { good, ...more } }
}

// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ order = 'answers', works = 'works[j]', begin = 'if (!fails.has(i)) put(i);', cut = '', gain = 'total[a]' }) => `
function strongestPart(power, failures) {
  const n = power.length, parent = power.map((_, i) => i), total = [...power], works = new Array(n).fill(false);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let best = 0;
  const put = (i) => {
    works[i] = true;
    for (const j of [i - 1, i + 1]) {
      if (j < 0 || j >= n || !${works}) continue;
      const a = top(j), b = top(i);
      if (a === b) continue;
      parent[a] = b;
      total[b] = (total[b] + total[a])${cut};
    }
    const a = top(i);
    best = Math.max(best, ${gain});
  };
  const fails = new Set(failures), answers = new Array(failures.length).fill(0);
  for (let i = 0; i < n; i++) ${begin}
  for (let k = failures.length - 1; k >= 0; k--) {
    answers[k] = best;
    put(failures[k]);
  }
  return ${order};
}
`

export default {
  rank: 29017,
  title: 'Largest rest after each removal',
  known: ['union-find', 'reverse processing'],
  also: ['maximum segment sum after removals', 'destroy array', 'offline deletion with dsu', 'largest remaining segment'],
  level: 'medium',
  sections: ['arrays', 'graph-search'],
  parts: { 'offline-methods': 'offline-union-find' },
  tags: ['union-find', 'offline queries', 'prefix sums'],
  topics: ['dsu', 'arrays'],
  about: 'Solar panels on a roof break one after the other, and each gap cuts the row. How strong is the best part after each failure?',

  task: [
    'Solar panels stand in one long row on a roof, and panel `i` gives `power[i]` watts. Panels that work and stand side by side form a part, and a part gives as much as its panels together.',
    'Over the years panels break, one after the other: `failures` holds their places, counted from 0, in the order in which it happens. No panel breaks twice, and some may never break. A broken panel gives nothing and separates the panels on its left from those on its right.',
    'Return after each failure how many watts the strongest part gives. If no panel works any more, that is 0.',
  ],
  call: {
    name: 'strongestPart',
    takes: {
      power: { type: 'int[]', label: 'Power of each panel', min: 1, max: 1000000000, least: 1, upTo: 150000, most: 9 },
      failures: { type: 'int[]', label: 'Places, in the order of failure', min: 0, max: 149999, least: 1, upTo: 150000, most: 9 },
    },
    gives: 'long[]',
    valid({ power, failures }) {
      const far = failures.find((i) => i >= power.length)
      if (far !== undefined) return `Failures: there is no panel ${far}. The last one is ${power.length - 1}.`
      if (new Set(failures).size < failures.length) return 'Failures: a panel breaks only once.'
    },
  },
  examples: [
    { in: { power: [4, 2, 7, 1, 5, 3, 8], failures: [3, 5, 2, 0, 6] }, out: [16, 13, 8, 8, 5], why: 'Without panel 3 the parts give 4 + 2 + 7 = 13 and 5 + 3 + 8 = 16. Then panel 5 breaks, and 13 is the best. After panel 2 the parts give 6, 5 and 8, and after panel 0 they give 2, 5 and 8. At the end panels 1 and 4 are left.' },
    { in: { power: [8, 8], failures: [1, 0] }, out: [8, 0], why: 'After the second failure nothing works.' },
  ],
  limits: [
    { is: '1 to 150,000 panels, and up to as many failures', so: 'A walk over the whole roof after each failure takes more than 20 billion steps.' },
    { is: 'Each panel gives 1 to 1,000,000,000 watts', so: 'A part can reach 150 trillion watts, so use 64 bits.' },
  ],
  hints: [
    'When a part breaks, you need the sums of two new parts, and perhaps another part is the best now. What would be easier: cutting parts or joining them?',
    'Play the years backwards. Which panels work at the very end? And what happens to the strongest part when a panel comes back?',
    'A panel that comes back joins the part on its left and the part on its right, if they are there. The best value can only grow. So write down the answers from the last one to the first.',
  ],
  asks: {
    views: { panels: { type: 'row', label: 'watts, strongest part in green' }, answers: { type: 'row', label: 'answers' } },
    *steps({ power, failures }) {
      const works = power.map(() => true), answers = []
      yield { say: `All ${power.length} panels work and form a single part with ${sum(power)} watts.`, panels: roof(power, works), answers: { cells: [] } }
      for (const i of failures.slice(0, 6)) {
        works[i] = false
        const parts = partsOf(works), all = parts.map((p) => powerOf(power, p))
        answers.push(Math.max(0, ...all))
        yield { say: `Panel ${i} breaks. ${all.length > 1 ? `The parts give ${words(all)}, so the answer is ${answers.at(-1)}.` : all.length ? `One part is left, with ${all[0]} watts.` : 'Nothing works any more, so the answer is 0.'}`, panels: roof(power, works, { now: [i] }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
      }
    },
  },
  hidden: [
    { name: 'The only panel', in: { power: [3], failures: [0] }, breaks: 'Writing down the strongest part before the panel is gone. After the failure nothing is left, so the answer is 0.' },
    { name: 'The strongest one goes first', in: { power: [2, 8, 1], failures: [1, 0, 2] }, breaks: 'Collecting the answers backwards and returning them like that. The first failure leaves 2 watts, and the last one leaves 0.', catches: ['Returns the answers from last to first'] },
    { name: 'Another part takes over', in: { power: [5, 1, 9, 1], failures: [1, 2] }, breaks: 'Looking only at the two halves of the part that breaks. After panel 2 the best one is the 5 at the other end.', catches: ['Looks only at the two halves'] },
    { name: 'Broken on both sides', in: { power: [2, 6, 3, 9], failures: [1, 2, 3, 0] }, breaks: 'Joining a panel that comes back with both neighbours, although they are still broken at this time.', catches: ['Joins with panels that are still broken'] },
    { name: 'Most of them never break', in: { power: [3, 4, 5, 2, 6], failures: [2] }, breaks: 'Beginning at the end with an empty roof. Four panels never break, and they work from the first step backwards.', catches: ['Begins with an empty roof'] },
    { name: 'Short but strong', in: { power: [1, 1, 1, 5, 20], failures: [3] }, breaks: 'Taking the part with the most panels. Here three panels give 3 watts, and a single one gives 20.', catches: ['Takes the longest part'] },
    { name: 'Strong at the edge', in: { power: [50, 1, 2, 3, 4], failures: [1, 3] }, breaks: 'Counting panels instead of watts. Panel 0 stands alone after the first failure and is stronger than the three others together.', catches: ['Takes the longest part'] },
    { name: 'Three billion watts', in: { power: [1000000000, 1000000000, 1000000000, 7], failures: [3, 0] }, breaks: 'Adding up in 32 bits. Three panels with a billion each are already too much.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, from left to right', size: 150000, make: (r, n) => ({ power: r.ints(n, 1, 10000000), failures: range(0, n) }), want: ({ power }) => { const out = []; let rest = 0; for (let i = power.length - 1; i >= 0; i--) { out.push(rest); rest += power[i] } return out.reverse() }, breaks: 'A walk over the roof after each failure. All 150,000 panels break, and the long rest is added up again each time.', catches: ['walk-over-the-roof', 'Adds up in 32 bits'] },
    { name: 'Largest size, every second one', size: 150000, make: (r, n) => ({ power: Array(n).fill(1000000000), failures: r.shuffle(range(0, n).filter((i) => i % 2)) }), breaks: 'Beginning at the end with an empty roof. Half of the panels never break, and each of them stands alone in the end.', catches: ['walk-over-the-roof', 'Begins with an empty roof'] },
    { name: 'Largest size, by chance', size: 150000, make: 'random', breaks: 'A walk over the roof after each failure. Some panels break early, some late, and the strongest part is somewhere else each time.', catches: ['walk-over-the-roof', 'Joins with panels that are still broken'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 9), top = size ? 1000000000 : 9, all = r.shuffle(range(0, n))
    return { power: r.ints(n, 1, top), failures: all.slice(0, size ? n : r.int(1, n)) }
  },
  worst: (n) => ({ power: range(0, n).map((i) => 1 + ((i * 7919) % 1000003)), failures: range(0, n).map((i) => (i % 2 ? n - 1 - (i >> 1) : i >> 1)) }),

  approaches: [
    {
      id: 'walk-over-the-roof',
      name: 'Walk over the roof after each failure',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'Each of the q failures is followed by a walk over all n panels. With 150,000 of both that is more than 20 billion steps.',
      idea: [
        'Mark the panel as broken. Then go along the row with a running sum: a panel that works adds its power, a broken one sets the sum back to 0.',
        'The largest value of the running sum is the answer. Do the same after the next failure.',
      ],
      right: 'Between two broken panels the running sum grows from 0 to the power of the whole part, and all values are positive. So its largest value is the power of the strongest part.',
      use: 'For a few failures. It needs nothing but the row itself.',
      views: { panels: { type: 'row', label: 'watts, strongest part in green' }, running: { type: 'row', label: 'running sum' }, answers: { type: 'row', label: 'answers' } },
      *steps({ power, failures }) {
        const works = power.map(() => true), answers = []
        yield { at: 'begin', say: 'All panels work.', vars: {}, panels: roof(power, works), running: { cells: power.map(() => null) }, answers: { cells: [] } }
        for (const i of failures) {
          works[i] = false
          let run = 0
          const running = power.map((x, j) => (run = works[j] ? run + x : 0)), best = Math.max(...running)
          answers.push(best)
          yield { at: ['break', 'walk', 'note'], say: `Panel ${i} breaks. Walk over all ${power.length} places again: the running sum goes up to ${best}.`, vars: { i, best }, panels: roof(power, works, { now: [i] }), running: { cells: running, tone: best ? { good: [running.indexOf(best)] } : {} }, answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'That was the last failure.', vars: {}, panels: roof(power, works), running: { cells: power.map(() => null) }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def strongest_part(power, failures):
    works, answers = [True] * len(power), []          #@ begin
    for i in failures:
        works[i] = False                              #@ break
        best = running = 0                            #@ walk
        for j, watts in enumerate(power):             #@ walk
            running = running + watts if works[j] else 0  #@ walk
            best = max(best, running)                 #@ walk
        answers.append(best)                          #@ note
    return answers                                    #@ end
`,
        js: `
function strongestPart(power, failures) {
  const works = power.map(() => true);                //@ begin
  return failures.map((i) => {                        //@ end
    works[i] = false;                                 //@ break
    let best = 0, running = 0;                        //@ walk
    for (let j = 0; j < power.length; j++) {          //@ walk
      running = works[j] ? running + power[j] : 0;    //@ walk
      best = Math.max(best, running);                 //@ walk
    }
    return best;                                      //@ note
  });
}
`,
        java: `
class Solution {
  static long[] strongestPart(int[] power, int[] failures) {
    boolean[] broken = new boolean[power.length];     //@ begin
    long[] answers = new long[failures.length];       //@ begin
    for (int k = 0; k < failures.length; k++) {
      broken[failures[k]] = true;                     //@ break
      long best = 0, running = 0;                     //@ walk
      for (int j = 0; j < power.length; j++) {        //@ walk
        running = broken[j] ? 0 : running + power[j]; //@ walk
        best = Math.max(best, running);               //@ walk
      }
      answers[k] = best;                              //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> strongestPart(const vector<int>& power, const vector<int>& failures) {
  vector<char> works(power.size(), 1);                //@ begin
  vector<long long> answers;                          //@ begin
  for (int i : failures) {
    works[i] = 0;                                     //@ break
    long long best = 0, running = 0;                  //@ walk
    for (size_t j = 0; j < power.size(); j++) {       //@ walk
      running = works[j] ? running + power[j] : 0;    //@ walk
      best = max(best, running);                      //@ walk
    }
    answers.push_back(best);                          //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'backwards-with-groups',
      name: 'Go backwards and join groups',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'Each of the n panels comes back once and is joined with two neighbours at most. Finding the top of a group takes log n steps at the very most, and hardly more than two or three in practice.',
      idea: [
        'Begin at the end, when all failures have happened. Put up the panels that never break, and remember the strongest part.',
        'Now go through the failures from the last to the first. The strongest part right now is the answer for this failure. Then the panel comes back: join it with the group on its left and the one on its right, if they work, and add up their power.',
        'A part that grows can become the best one. No part ever shrinks, so one number is enough to remember the best.',
      ],
      right: 'Before the panel of failure k comes back, exactly the panels work that were left after this failure. So the best value at this moment is its answer. Going backwards parts only join, and all powers are positive, so the best value never goes down.',
      use: 'When things are taken apart and only joining is quick. It works in the same way for networks, where a part has more than two ends.',
      views: { panels: { type: 'row', label: 'watts, strongest part in green' }, groups: { type: 'map', label: 'groups and their power' }, answers: { type: 'row', label: 'answers' } },
      *steps({ power, failures }) {
        const broken = new Set(failures), works = power.map((_, i) => !broken.has(i)), answers = failures.map(() => null)
        const best = () => Math.max(0, ...partsOf(works).map((p) => powerOf(power, p)))
        const named = ([a, b]) => (a === b ? `${a}` : `${a}–${b}`), groups = (tone = []) => ({ pairs: partsOf(works).map((p) => [named(p), powerOf(power, p)]), tone: { now: tone } })
        const left = range(0, power.length).filter((i) => works[i])
        yield { at: 'begin', say: left.length ? `After the last failure ${left.length === 1 ? `panel ${left[0]} is` : `panels ${words(left)} are`} left. The strongest part gives ${best()}.` : 'After the last failure nothing is left, and the best value is 0.', vars: { best: best() }, panels: roof(power, works), groups: groups(), answers: { cells: [...answers] } }
        for (let k = failures.length - 1; k >= 0; k--) {
          const i = failures[k], now = best()
          answers[k] = now
          const sides = [i - 1, i + 1].filter((j) => works[j])
          works[i] = true
          const part = partsOf(works).find(([a, b]) => a <= i && i <= b), total = powerOf(power, part)
          yield { at: ['note', 'back', ...(sides.length ? ['join'] : []), 'best'], say: `Answer ${k} is ${now}. Then panel ${i} comes back. ${sides.length ? `It joins the ${sides.length === 2 ? 'parts on both sides' : `part on its ${sides[0] < i ? 'left' : 'right'}`}, and together they give ${total}.` : `Nobody works beside it, so it is alone with ${total}.`}`, vars: { k, i, best: best() }, panels: roof(power, works, { now: [i] }), groups: groups([named(part)]), answers: { cells: [...answers], tone: { good: [k] } } }
        }
        yield { at: 'end', say: 'All panels are back, and every answer is written down.', vars: {}, panels: roof(power, works), groups: groups(), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def strongest_part(power, failures):
    n, best = len(power), 0                           #@ begin
    parent, total, works = list(range(n)), list(power), [False] * n  #@ begin

    def top(x):
        while parent[x] != x:                         #@ join
            parent[x] = parent[parent[x]]             #@ join
            x = parent[x]                             #@ join
        return x

    def put(i):
        nonlocal best
        works[i] = True                               #@ back
        for j in (i - 1, i + 1):
            if 0 <= j < n and works[j]:
                a, b = top(j), top(i)                 #@ join
                parent[a] = b                         #@ join
                total[b] += total[a]                  #@ join
        best = max(best, total[top(i)])               #@ best

    broken, answers = set(failures), [0] * len(failures)  #@ begin
    for i in range(n):                                #@ begin
        if i not in broken:                           #@ begin
            put(i)                                    #@ begin
    for k in range(len(failures) - 1, -1, -1):
        answers[k] = best                             #@ note
        put(failures[k])                              #@ back
    return answers                                    #@ end
`,
        js: `
function strongestPart(power, failures) {
  const n = power.length, parent = power.map((_, i) => i), total = [...power];  //@ begin
  const works = new Array(n).fill(false);             //@ begin
  let best = 0;                                       //@ begin
  const top = (x) => {
    while (parent[x] !== x) x = parent[x] = parent[parent[x]];  //@ join
    return x;
  };
  const put = (i) => {
    works[i] = true;                                  //@ back
    for (const j of [i - 1, i + 1]) {
      if (!works[j]) continue;
      const a = top(j), b = top(i);                   //@ join
      parent[a] = b;                                  //@ join
      total[b] += total[a];                           //@ join
    }
    best = Math.max(best, total[top(i)]);             //@ best
  };
  const broken = new Set(failures), answers = new Array(failures.length).fill(0);  //@ begin
  for (let i = 0; i < n; i++) if (!broken.has(i)) put(i);  //@ begin
  for (let k = failures.length - 1; k >= 0; k--) {
    answers[k] = best;                                //@ note
    put(failures[k]);                                 //@ back
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] parent;
  static long[] total;
  static boolean[] works;
  static long best;

  static int top(int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];  //@ join
    return x;
  }

  static void put(int i) {
    works[i] = true;                                  //@ back
    for (int j = i - 1; j <= i + 1; j += 2) {
      if (j < 0 || j >= works.length || !works[j]) continue;
      int a = top(j), b = top(i);                     //@ join
      parent[a] = b;                                  //@ join
      total[b] += total[a];                           //@ join
    }
    best = Math.max(best, total[top(i)]);             //@ best
  }

  static long[] strongestPart(int[] power, int[] failures) {
    int n = power.length;                             //@ begin
    parent = new int[n];                              //@ begin
    total = new long[n];                              //@ begin
    works = new boolean[n];                           //@ begin
    best = 0;                                         //@ begin
    boolean[] broken = new boolean[n];                //@ begin
    for (int i : failures) broken[i] = true;          //@ begin
    for (int i = 0; i < n; i++) {                     //@ begin
      parent[i] = i;                                  //@ begin
      total[i] = power[i];                            //@ begin
    }
    for (int i = 0; i < n; i++) if (!broken[i]) put(i);  //@ begin
    long[] answers = new long[failures.length];
    for (int k = failures.length - 1; k >= 0; k--) {
      answers[k] = best;                              //@ note
      put(failures[k]);                               //@ back
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> strongestPart(const vector<int>& power, const vector<int>& failures) {
  const int n = power.size();                         //@ begin
  vector<int> parent(n);                              //@ begin
  iota(parent.begin(), parent.end(), 0);              //@ begin
  vector<long long> total(power.begin(), power.end()), answers(failures.size());  //@ begin
  vector<char> works(n), broken(n);                   //@ begin
  long long best = 0;                                 //@ begin
  auto top = [&](int x) {
    while (parent[x] != x) x = parent[x] = parent[parent[x]];  //@ join
    return x;
  };
  auto put = [&](int i) {
    works[i] = 1;                                     //@ back
    for (int j : {i - 1, i + 1}) {
      if (j < 0 || j >= n || !works[j]) continue;
      int a = top(j), b = top(i);                     //@ join
      parent[a] = b;                                  //@ join
      total[b] += total[a];                           //@ join
    }
    best = max(best, total[top(i)]);                  //@ best
  };
  for (int i : failures) broken[i] = 1;               //@ begin
  for (int i = 0; i < n; i++) if (!broken[i]) put(i); //@ begin
  for (int k = (int)failures.size() - 1; k >= 0; k--) {
    answers[k] = best;                                //@ note
    put(failures[k]);                                 //@ back
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'only-the-ends-know',
      name: 'Go backwards, and let only the ends know',
      time: 'O(n + q)', space: 'O(n)', growth: false,
      cost: 'Each of the n panels comes back once, and that takes a fixed number of steps: look at two neighbours, write two ends, subtract two running totals.',
      idea: [
        'In a row a part has only two ends. A panel that comes back touches nothing but ends: its left neighbour is the last of a part, its right neighbour the first of one. So no groups are needed.',
        'Let each end know the other one: `other[first] = last` and `other[last] = first`. A panel that is still broken has −1. What stands in the middle of a part is never read again.',
        'The power of a part comes from running totals: what lies before `last + 1`, without what lies before `first`.',
      ],
      right: 'When a panel comes back, its new part begins where the left one began, or at the panel itself, and the same holds on the right. Both new ends get the right entry. A neighbour of a broken panel is always an end, so old entries in the middle do no harm.',
      use: 'For parts of a row, where it is the shortest and the quickest. In a network with branches only the groups help.',
      views: { panels: { type: 'row', label: 'watts, strongest part in green' }, other: { type: 'row', label: 'other: where the part of this end is over' }, answers: { type: 'row', label: 'answers' } },
      *steps({ power, failures }) {
        const n = power.length, other = power.map(() => -1), works = power.map(() => false), answers = failures.map(() => null), broken = new Set(failures)
        let best = 0
        const put = (i) => {
          const first = works[i - 1] ? other[i - 1] : i, last = works[i + 1] ? other[i + 1] : i
          works[i] = true
          other[i] = i
          other[first] = last
          other[last] = first
          best = Math.max(best, powerOf(power, [first, last]))
          return [first, last]
        }
        for (let i = 0; i < n; i++) if (!broken.has(i)) put(i)
        yield { at: 'begin', say: `Put up what never breaks. ${best ? `The strongest part gives ${best}.` : 'That is nothing here.'} A −1 stands for a broken panel.`, vars: { best }, panels: roof(power, works), other: { cells: [...other] }, answers: { cells: [...answers] } }
        for (let k = failures.length - 1; k >= 0; k--) {
          const i = failures[k]
          answers[k] = best
          const [first, last] = put(i), total = powerOf(power, [first, last])
          yield { at: ['note', 'back', 'ends', 'best'], say: `Answer ${k} is ${answers[k]}. Panel ${i} comes back. ${first === last ? `It is a part of its own, with ${total}.` : `Its part goes from ${first} to ${last}: ${times(last - first + 1)} with ${total}.`}`, vars: { k, i, first, last, best }, panels: roof(power, works, { now: [i] }), other: { cells: [...other], tone: { now: unique([first, last]) } }, answers: { cells: [...answers], tone: { good: [k] } } }
        }
        yield { at: 'end', say: `The whole row is one part again${failures.length ? ', and every answer is there' : ''}.`, vars: {}, panels: roof(power, works), other: { cells: [...other] }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
from itertools import accumulate

def strongest_part(power, failures):
    n, best = len(power), 0                           #@ begin
    before = [0] + list(accumulate(power))            #@ begin
    other = [-1] * (n + 2)                            #@ begin

    def put(i):
        nonlocal best
        first = other[i - 1] if other[i - 1] >= 0 else i  #@ back
        last = other[i + 1] if other[i + 1] >= 0 else i   #@ back
        other[i] = i                                  #@ ends
        other[first], other[last] = last, first       #@ ends
        best = max(best, before[last + 1] - before[first])  #@ best

    broken, answers = set(failures), [0] * len(failures)  #@ begin
    for i in range(n):                                #@ begin
        if i not in broken:                           #@ begin
            put(i)                                    #@ begin
    for k in range(len(failures) - 1, -1, -1):
        answers[k] = best                             #@ note
        put(failures[k])                              #@ back
    return answers                                    #@ end
`,
        js: `
function strongestPart(power, failures) {
  const n = power.length, before = [0], other = new Array(n).fill(-1);  //@ begin
  for (const watts of power) before.push(before[before.length - 1] + watts);  //@ begin
  let best = 0;                                       //@ begin
  const put = (i) => {
    const first = i > 0 && other[i - 1] >= 0 ? other[i - 1] : i;     //@ back
    const last = i < n - 1 && other[i + 1] >= 0 ? other[i + 1] : i;  //@ back
    other[i] = i;                                     //@ ends
    other[first] = last;                              //@ ends
    other[last] = first;                              //@ ends
    best = Math.max(best, before[last + 1] - before[first]);  //@ best
  };
  const broken = new Set(failures), answers = new Array(failures.length).fill(0);  //@ begin
  for (let i = 0; i < n; i++) if (!broken.has(i)) put(i);  //@ begin
  for (let k = failures.length - 1; k >= 0; k--) {
    answers[k] = best;                                //@ note
    put(failures[k]);                                 //@ back
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] other;
  static long[] before;
  static long best;

  static void put(int i) {
    int first = i > 0 && other[i - 1] >= 0 ? other[i - 1] : i;  //@ back
    int last = i + 1 < other.length && other[i + 1] >= 0 ? other[i + 1] : i;  //@ back
    other[i] = i;                                     //@ ends
    other[first] = last;                              //@ ends
    other[last] = first;                              //@ ends
    best = Math.max(best, before[last + 1] - before[first]);  //@ best
  }

  static long[] strongestPart(int[] power, int[] failures) {
    int n = power.length;                             //@ begin
    before = new long[n + 1];                         //@ begin
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + power[i];  //@ begin
    other = new int[n];                               //@ begin
    Arrays.fill(other, -1);                           //@ begin
    best = 0;                                         //@ begin
    boolean[] broken = new boolean[n];                //@ begin
    for (int i : failures) broken[i] = true;          //@ begin
    for (int i = 0; i < n; i++) if (!broken[i]) put(i);  //@ begin
    long[] answers = new long[failures.length];
    for (int k = failures.length - 1; k >= 0; k--) {
      answers[k] = best;                              //@ note
      put(failures[k]);                               //@ back
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> strongestPart(const vector<int>& power, const vector<int>& failures) {
  const int n = power.size();                         //@ begin
  vector<long long> before(n + 1), answers(failures.size());  //@ begin
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + power[i];  //@ begin
  vector<int> other(n, -1);                           //@ begin
  vector<char> broken(n);                             //@ begin
  long long best = 0;                                 //@ begin
  auto put = [&](int i) {
    int first = i > 0 && other[i - 1] >= 0 ? other[i - 1] : i;     //@ back
    int last = i < n - 1 && other[i + 1] >= 0 ? other[i + 1] : i;  //@ back
    other[i] = i;                                     //@ ends
    other[first] = last;                              //@ ends
    other[last] = first;                              //@ ends
    best = max(best, before[last + 1] - before[first]);  //@ best
  };
  for (int i : failures) broken[i] = 1;               //@ begin
  for (int i = 0; i < n; i++) if (!broken[i]) put(i); //@ begin
  for (int k = (int)failures.size() - 1; k >= 0; k--) {
    answers[k] = best;                                //@ note
    put(failures[k]);                                 //@ back
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the two halves',
      js: `
function strongestPart(power, failures) {
  let first = 0, last = power.length - 1;
  const sum = (a, b) => { let s = 0; for (let i = a; i <= b; i++) s += power[i]; return s; };
  return failures.map((i) => {
    if (i >= first && i <= last) {
      if (sum(first, i - 1) > sum(i + 1, last)) last = i - 1; else first = i + 1;
    }
    return sum(first, last);
  });
}
`,
    },
    { name: 'Returns the answers from last to first', js: slip({ order: 'answers.reverse()' }) },
    { name: 'Joins with panels that are still broken', js: slip({ works: 'true' }) },
    { name: 'Begins with an empty roof', js: slip({ begin: 'works[i] = false;' }) },
    {
      name: 'Takes the longest part',
      js: `
function strongestPart(power, failures) {
  const works = power.map(() => true);
  return failures.map((i) => {
    works[i] = false;
    let length = 0, sum = 0, longest = 0, best = 0;
    for (let j = 0; j < power.length; j++) {
      length = works[j] ? length + 1 : 0;
      sum = works[j] ? sum + power[j] : 0;
      if (length > longest || (length === longest && sum > best)) { longest = length; best = sum; }
    }
    return best;
  });
}
`,
    },
    { name: 'Adds up in 32 bits', js: slip({ cut: ' | 0' }) },
  ],
  mistakes: [
    { title: 'Following the best part only', text: 'If the strongest part breaks, one of its halves is often the new best, but not always. A part that was second all the time may take over.', wrong: 'Looks only at the two halves', shows: { power: [6, 2, 3, 2, 5], failures: [1, 3] } },
    { title: 'One answer too early', text: 'The answer belongs to the time after the failure. Going backwards this is the moment before the panel comes back. So first write down the best value, then put up the panel.' },
    { title: 'The list is upside down', text: 'The walk backwards finds the last answer first. Write each one to the place of its failure, or turn the list round at the end.', wrong: 'Returns the answers from last to first', shows: { power: [3, 9, 4], failures: [0, 1] } },
    { title: 'Panels that never break', text: 'The list of failures need not hold all panels. Those that are missing in it work at the end, and they have to stand before the walk backwards begins.', wrong: 'Begins with an empty roof', shows: { power: [2, 1, 4], failures: [1] } },
    { title: 'Joining without asking', text: 'A neighbour may break earlier than the panel that comes back now. Then it is still broken at this time, and its power must not be added.', wrong: 'Joins with panels that are still broken', shows: { power: [5, 1, 2], failures: [1, 0, 2] } },
  ],
  questions: [
    { q: 'Can it be done forwards too?', a: 'Yes, with a sorted set of the broken places and a heap of all parts. Each failure finds its neighbours in the set, adds two parts to the heap, and drops parts from the top that are cut already. That costs log n for each failure and works while the failures come in one by one.' },
    { q: 'Why does a part always join at its ends?', a: 'The panel that comes back was a gap. What stands beside a gap is the last panel of a part or the first one. So the middle of a part is never touched.' },
    { q: 'What changes if the power can be negative?', a: 'Then a part may get weaker when it grows, and one number for the best is not enough. Keep all sums in a heap or a sorted list, take out the two old ones and put in the new one.' },
    { q: 'What if I need the longest part, not the strongest?', a: 'Take the number of panels instead of their power, for example by giving each panel a power of 1. Nothing else changes.' },
  ],
  related: ['last-colour-after-many-strokes', 'groups-while-links-are-cut', 'islands-while-the-water-rises', 'largest-group-after-each-link'],
}
