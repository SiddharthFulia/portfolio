const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const steps = (way) => way.slice(1).map((h, k) => Math.abs(h - way[k]))
const filled = (rows) => { const most = Math.max(1, ...rows.map((row) => row.length)); return rows.map((row) => [...row, ...Array(most - row.length).fill('')]) }
const named = (ways) => ({ left: ways.map((_, i) => `way ${i}`), top: range(0, Math.max(1, ...ways.map((way) => way.length))) })
const between = (ways) => ({ rows: filled(ways.map(steps)), left: ways.map((_, i) => `way ${i}`) })
// Flat all the way, and one high step at the very end
const late = (size, high) => [...Array(size - 1).fill(0), high]
// The best solution with some lines changed, for the wrong answers
const changed = ({ begin = '0', take = 'Math.max(highest, step)', step = 'Math.abs(way[k] - way[k - 1])', better = 'highest < least' }) => `
function gentlestWay(ways) {
  let best = 0, least = Infinity;
  ways.forEach((way, i) => {
    let highest = ${begin};
    for (let k = 1; k < way.length; k++) { const step = ${step}; highest = ${take}; }
    if (${better}) { best = i; least = highest; }
  });
  return best;
}
`

export default {
  rank: 16008,
  title: 'Which way has the lowest highest step',
  also: ['smallest maximum difference', 'minimax of given paths', 'bottleneck of a path'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'shortest-paths': 'bottleneck-paths' },
  tags: ['graph', 'counting'],
  topics: ['arrays', 'graphs'],
  about: 'Several ways of stone steps lead through an old town. Find the one on which the highest single step is as low as possible.',

  task: [
    'Several ways of stone steps lead from the harbour to the old town. `ways[i]` lists the heights of the stones on way `i` in centimetres, in the order in which you walk over them.',
    'Your grandfather has a bad knee. How long a way is does not bother him, and neither do many small steps. What hurts is the **highest single step** of the way, and going down is as hard as going up. The height of a step is the difference between two stones that follow one another.',
    'Return the number of the way whose highest step is the lowest, counted from 0. If several ways are equally good, return the first of them. A way with a single stone has no step at all, so its highest step is 0.',
  ],
  call: {
    name: 'gentlestWay',
    takes: { ways: { type: 'int[][]', label: 'Heights along each way', min: 0, max: 1000000, least: 1, upTo: 1000, most: 5 } },
    gives: 'int',
    valid({ ways }) {
      if (ways.some((way) => !way.length)) return 'Each way needs at least one stone.'
      if (ways.reduce((sum, way) => sum + way.length, 0) > 200000) return 'All ways together have at most 200,000 stones.'
    },
  },
  examples: [
    { in: { ways: [[12, 30, 54, 60], [60, 36, 36, 18], [20, 38, 45, 63, 45], [10, 28, 34]] }, out: 2, why: 'The highest steps are 24, 24, 18 and 18. On way 1 the 24 goes down, from 60 to 36, and that counts as well. Ways 2 and 3 are equally good, so the first of them is the answer, although way 3 is shorter.' },
    { in: { ways: [[70, 75], [300]] }, out: 1, why: 'Way 1 has one stone and no step, so its highest step is 0.' },
  ],
  limits: [
    { is: '1 to 1,000 ways', so: 'With a single way the answer is 0, whatever its steps are like.', met: ({ ways }) => ways.length === 1000 || ways.length === 1 },
    { is: 'All ways together have up to 200,000 stones', so: 'One look at each stone is enough. Trying every possible height of a step is not.', met: ({ ways }) => ways.reduce((sum, way) => sum + way.length, 0) > 199000 },
    { is: 'Heights from 0 to 1,000,000', so: 'A step has between 0 and 1,000,000 centimetres, so 32 bits are plenty.', met: ({ ways }) => ways.flat().includes(0) && ways.flat().includes(1000000) },
  ],
  hints: [
    'Forget all ways but one. Which single number says how bad this way is for the knee?',
    'Now you have one number for each way. Do you look for the largest or for the smallest of them?',
  ],
  asks: {
    views: { ways: { type: 'grid', label: 'heights of the stones' }, steps: { type: 'grid', label: 'steps between them' } },
    *steps({ ways }) {
      const draw = (says, heights = {}, high = {}) => ({ say: says, ways: { rows: filled(ways), ...named(ways), tone: heights }, steps: { ...between(ways), tone: high } })
      yield draw('Four ways. Below are the steps between neighbouring stones, without a sign.')
      yield draw('On way 0 the highest step is 24, from 30 to 54.', { now: [[0, 1], [0, 2]] }, { now: [[0, 1]] })
      yield draw('On way 1 it is also 24. It goes down, from 60 to 36, and that hurts just as much.', { now: [[1, 0], [1, 1]] }, { now: [[1, 0]] })
      yield draw('Ways 2 and 3 have no step above 18. Way 2 comes first, so the answer is 2.', { good: range(0, 5).map((k) => [2, k]) }, { good: [[2, 0], [2, 2], [2, 3]], pair: [[3, 0]] })
    },
  },
  hidden: [
    { name: 'One stone', in: { ways: [[0]] }, breaks: 'Asking for the largest step in an empty list. There is no step, and there is only one way.' },
    { name: 'Downhill', in: { ways: [[90, 50, 45], [10, 30, 50]] }, breaks: 'Counting only the steps that go up. Way 0 has none of those, but a step of 40 down.', catches: ['Counts only the steps up'] },
    { name: 'Many small steps', in: { ways: [[0, 30], [0, 10, 20, 30, 40, 50, 60]] }, breaks: 'Adding the steps up. Way 1 climbs twice as high, but never more than 10 at once.', catches: ['Adds the steps up', 'Looks for the lowest stones'] },
    { name: 'All equally good', in: { ways: [[5, 9], [9, 5, 9], [0, 4]] }, breaks: 'Returning the last of the equal ways, or the shortest. The first one is asked for.', catches: ['Returns the last of equal ways'] },
    { name: 'One easy step does not help', in: { ways: [[20, 20, 80], [20, 35, 50], [7, 8, 60]] }, breaks: 'Comparing the lowest steps of the ways. Way 0 begins flat and ends with a step of 60.', catches: ['Compares the lowest steps'] },
    { name: 'High above the sea', in: { ways: [[0, 40, 80], [900, 920, 905], [100, 121, 142]] }, breaks: 'Comparing the heights themselves. Way 1 lies highest and has the lowest steps.', catches: ['Looks for the lowest stones'] },
    { name: 'A single stone between long ways', in: { ways: [[3, 4, 5, 6], [8, 9], [77], [50]] }, breaks: 'Leaving out ways without a step, or giving them the worst number there is.', catches: ['Leaves out a way with one stone'] },
    { name: 'Forty ways', size: 800, make: (r, n) => ({ ways: r.list(40, () => r.ints(Math.ceil(n / 40), 0, 300)) }), breaks: 'Being right only when the ways are short.', catches: ['Counts only the steps up', 'Compares the lowest steps'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying one height after the other for a thousand ways.', catches: ['raise-the-limit'] },
    { name: 'Largest size, the high step comes last', size: 200000, make: 'worst', breaks: 'The same, where each way has to be walked to its end before it turns out to be too steep.', catches: ['raise-the-limit'] },
    { name: 'Largest size, one single way', size: 200000, make: (r, n) => ({ ways: [late(n, 1000000)] }), want: () => 0, breaks: 'Trying a million heights, although there is nothing to choose.', catches: ['raise-the-limit'] },
  ],
  random(r, n) {
    if (n) return { ways: r.list(Math.min(1000, n), () => r.ints(Math.max(1, Math.floor(n / 1000)), 0, 1000000)) }
    const most = r.pick([4, 9, 30])
    return { ways: r.list(r.int(1, 4), () => r.ints(r.int(1, 5), 0, most)) }
  },
  worst: (n) => ({ ways: range(0, Math.min(10, n)).map((i) => late(Math.max(1, Math.floor(n / 10)), 1000000 - ((i * 7) % 10))) }),

  approaches: [
    {
      id: 'raise-the-limit',
      name: 'Raise the allowed step until a way fits',
      time: 'O(n · s)', space: 'O(1)', growth: false,
      cost: 'n is the number of all stones and s the answer, the height of the step. Every limit from 0 up to s looks at the ways again. With 200,000 stones and a step of a million that is 200 billion looks.',
      idea: [
        'Suppose grandfather manages no step at all, so the limit is 0. Is there a way without any step? Go over the ways from the first to the last and take the first one that fits.',
        'If none fits, allow one centimetre more and look again. Sooner or later the limit is high enough for one of them.',
      ],
      right: 'The limit grows one by one, so the first limit at which a way fits is the lowest possible one. And as the ways are tried in their order, it is the first of all that fit with it.',
      use: 'When the possible answers are few, or when a good guess is known to begin with. With halving in place of counting up it gets fast as well.',
      views: { ways: { type: 'grid', label: 'heights of the stones' }, steps: { type: 'grid', label: 'steps, red: too high for the limit' } },
      *steps({ ways }) {
        const all = ways.map(steps), worst = all.map((list) => Math.max(0, ...list)), goal = Math.min(...worst), found = worst.indexOf(goal)
        const draw = (at, limit, says, extra = {}) => ({ at, say: says, vars: { limit }, ways: { rows: filled(ways), ...named(ways), tone: extra.ways ?? {} }, steps: { ...between(ways), tone: { bad: all.flatMap((list, i) => list.map((x, k) => [i, k, x]).filter(([, , x]) => x > limit).map(([i, k]) => [i, k])), ...extra.steps } } })
        if (goal > 0) {
          yield draw('zero', 0, 'Begin with the limit 0. Every way has a step above it.')
          const heights = [...new Set(all.flat())].filter((x) => x > 0 && x < goal - 1).sort((x, y) => x - y).slice(0, 3)
          for (const x of heights) yield draw('raise', x, `Raise it one by one. With ${x} the ${x === heights[0] ? 'lowest steps are' : `steps of ${x} are`} fine as well, but no way fits as a whole.`)
          if (goal > 1) yield draw('raise', goal - 1, `With ${goal - 1} every way still has a step that is too high.`)
        }
        yield draw(goal > 0 ? ['raise', 'found'] : ['zero', 'found'], goal, `With ${goal} ${found ? `the ${found === 1 ? 'first way does' : `first ${found} ways do`} not fit, but way ${found} does` : 'way 0 fits'}. The answer is ${found}.`, { ways: { good: ways[found].map((_, k) => [found, k]) } })
        return found
      },
      code: {
        python: `
def gentlest_way(ways):
    limit = 0                                        #@ zero
    while True:
        for i, way in enumerate(ways):
            if all(abs(way[k] - way[k - 1]) <= limit for k in range(1, len(way))):
                return i                             #@ found
        limit += 1                                   #@ raise
`,
        js: `
function gentlestWay(ways) {
  let limit = 0;                                     //@ zero
  while (true) {
    for (let i = 0; i < ways.length; i++) {
      const way = ways[i];
      let k = 1;
      while (k < way.length && Math.abs(way[k] - way[k - 1]) <= limit) k++;
      if (k >= way.length) return i;                 //@ found
    }
    limit++;                                         //@ raise
  }
}
`,
        java: `
class Solution {
  static int gentlestWay(int[][] ways) {
    int limit = 0;                                   //@ zero
    while (true) {
      for (int i = 0; i < ways.length; i++) {
        int[] way = ways[i];
        int k = 1;
        while (k < way.length && Math.abs(way[k] - way[k - 1]) <= limit) k++;
        if (k >= way.length) return i;               //@ found
      }
      limit++;                                       //@ raise
    }
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int gentlestWay(const vector<vector<int>>& ways) {
  int limit = 0;                                     //@ zero
  while (true) {
    for (int i = 0; i < (int)ways.size(); i++) {
      const vector<int>& way = ways[i];
      size_t k = 1;
      while (k < way.size() && abs(way[k] - way[k - 1]) <= limit) k++;
      if (k >= way.size()) return i;                 //@ found
    }
    limit++;                                         //@ raise
  }
}
`,
      },
    },
    {
      id: 'one-number',
      name: 'One number for each way',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of all stones. Each one is compared with the stone before it, once. For 200,000 stones that is 200,000 subtractions.',
      idea: [
        'A way is as bad as its highest step. So walk over it once and keep the **largest** difference between two neighbours, without its sign. Begin with 0, then a way with a single stone is right by itself.',
        'Among these numbers look for the **smallest** one. Replace the best way only if the new number is really smaller, and the first of equal ways stays.',
      ],
      right: 'The largest step of a way is the height that grandfather must manage to walk it, no more and no less. So the way with the smallest of these numbers asks least of his knee. An equal number never replaces an earlier one.',
      use: 'Whenever the worst part decides: the lowest bridge for a lorry, the weakest link of a chain, the slowest line on the way to a server.',
      views: { ways: { type: 'grid', label: 'heights of the stones' }, highest: { type: 'row', label: 'highest step of each way' } },
      *steps({ ways }) {
        const highest = []
        let best = 0
        const draw = (at, says, vars, heights = {}, cells = {}) => ({ at, say: says, vars, ways: { rows: filled(ways), ...named(ways), tone: heights }, highest: { cells: ways.map((_, i) => highest[i] ?? ''), tone: cells } })
        for (let i = 0; i < ways.length; i++) {
          const list = steps(ways[i]), most = Math.max(0, ...list), at = list.indexOf(most)
          highest.push(most)
          const first = i === 0, less = first || most < highest[best], before = best
          if (less) best = i
          const end = first ? 'It is the best so far.' : less ? `That is less than ${highest[before]}, so way ${i} is the best now.` : most === highest[best] ? `That is not less than ${most}, so way ${best} stays.` : `That is more than ${highest[best]}, so way ${best} stays.`
          yield draw(['begin', ...(list.length ? ['step'] : []), ...(less ? ['better'] : [])], `Way ${i}: ${list.length ? `${list.length === 1 ? 'the only step is' : `the steps are ${and(list)}, the highest is`} ${most}` : 'one stone and no step, so the highest is 0'}. ${end}`, { best, least: highest[best] }, { now: list.length ? [[i, at], [i, at + 1]] : [[i, 0]] }, { now: [i], ...(best !== i ? { good: [best] } : {}) })
        }
        yield draw('end', `The smallest of these numbers is ${highest[best]}, and it belongs to way ${best}.`, { best, least: highest[best] }, { good: ways[best].map((_, k) => [best, k]) }, { good: [best] })
        return best
      },
      code: {
        python: `
def gentlest_way(ways):
    best, least = 0, float("inf")
    for i, way in enumerate(ways):
        highest = 0                                  #@ begin
        for k in range(1, len(way)):
            highest = max(highest, abs(way[k] - way[k - 1]))   #@ step
        if highest < least:
            best, least = i, highest                 #@ better
    return best                                      #@ end
`,
        js: `
function gentlestWay(ways) {
  let best = 0, least = Infinity;
  for (let i = 0; i < ways.length; i++) {
    const way = ways[i];
    let highest = 0;                                 //@ begin
    for (let k = 1; k < way.length; k++) {
      highest = Math.max(highest, Math.abs(way[k] - way[k - 1]));      //@ step
    }
    if (highest < least) {
      best = i;                                      //@ better
      least = highest;                               //@ better
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int gentlestWay(int[][] ways) {
    int best = 0, least = Integer.MAX_VALUE;
    for (int i = 0; i < ways.length; i++) {
      int[] way = ways[i];
      int highest = 0;                               //@ begin
      for (int k = 1; k < way.length; k++) {
        highest = Math.max(highest, Math.abs(way[k] - way[k - 1]));    //@ step
      }
      if (highest < least) {
        best = i;                                    //@ better
        least = highest;                             //@ better
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int gentlestWay(const vector<vector<int>>& ways) {
  int best = 0, least = INT_MAX;
  for (int i = 0; i < (int)ways.size(); i++) {
    const vector<int>& way = ways[i];
    int highest = 0;                                 //@ begin
    for (size_t k = 1; k < way.size(); k++) {
      highest = max(highest, abs(way[k] - way[k - 1]));        //@ step
    }
    if (highest < least) {
      best = i;                                      //@ better
      least = highest;                               //@ better
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Adds the steps up', js: changed({ take: 'highest + step' }) },
    { name: 'Counts only the steps up', js: changed({ step: 'way[k] - way[k - 1]' }) },
    { name: 'Returns the last of equal ways', js: changed({ better: 'highest <= least' }) },
    { name: 'Compares the lowest steps', js: changed({ begin: 'way.length > 1 ? Infinity : 0', take: 'Math.min(highest, step)' }) },
    { name: 'Looks for the lowest stones', js: changed({ begin: 'way[0]', step: 'way[k]' }) },
    { name: 'Leaves out a way with one stone', js: changed({ better: 'way.length > 1 && highest < least' }) },
  ],
  mistakes: [
    { title: 'Adding the steps up', text: 'The sum says how much climbing there is in all. A long way with small steps has a large sum and is still the best one for the knee.', wrong: 'Adds the steps up', shows: { ways: [[0, 25], [0, 15, 30]] } },
    { title: 'Leaving the sign in', text: 'Without `abs` a step down is below 0 and never counts. A way that only goes down would look like a way without any step.', wrong: 'Counts only the steps up', shows: { ways: [[80, 20], [10, 15]] } },
    { title: 'Replacing the best way at equal numbers', text: 'With `<=` in place of `<` a later way with the same highest step pushes out the earlier one. The task asks for the first.', wrong: 'Returns the last of equal ways', shows: { ways: [[2, 8], [1, 7], [0, 6, 0]] } },
    { title: 'Mixing up largest and smallest', text: 'There are two questions here. Within a way the largest step counts, and between the ways the smallest of these numbers.', wrong: 'Compares the lowest steps', shows: { ways: [[6, 7, 27], [6, 16, 26]] } },
  ],
  questions: [
    { q: 'What if nobody has listed the ways, and there is only a map?', a: 'Then you have to find the best way among very many. A search with a heap does it: for each point keep the highest step on the best way there, and where you would add a length, take the larger of two numbers.' },
    { q: 'Can I stop early on a way?', a: 'Yes. As soon as one step is not lower than the best number so far, this way cannot win any more. That saves time, but in the worst case every stone is still looked at once.' },
    { q: 'How would I prefer the shortest of the equally good ways?', a: 'Compare two numbers for each way: first the highest step, and only if they are equal the number of stones. Many languages compare such pairs in this order by themselves.' },
  ],
  related: ['way-with-the-lowest-highest-step', 'widest-way', 'length-of-a-given-way', 'highest-level-of-a-lake'],
}
