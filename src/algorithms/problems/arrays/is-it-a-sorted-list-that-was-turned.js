const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The stones as a circle: the first one on top, then clockwise. An arrow leads from each to the next.
const circle = (weights) => {
  const n = weights.length, spot = (i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }
  return { nodes: weights, edges: n > 1 ? weights.map((_, i) => [i, (i + 1) % n]) : [], pos: weights.map((_, i) => spot(i)) }
}
const turn = (list, k) => [...list.slice(k), ...list.slice(0, k)]
const byWeight = (list) => list.sort((a, b) => a - b)

export default {
  rank: 1001,
  title: 'Is it a sorted list that was turned',
  also: ['check if an array is sorted and rotated', 'rotated sorted array check', 'sorted in a circle'],
  level: 'easy',
  sections: ['sorting'],
  parts: { arrays: 'first-steps', sorting: 'sorted-neighbours' },
  tags: ['counting'],
  topics: ['arrays', 'sorting'],
  about: 'Stones lie in a circle. Find out whether they get heavier all the way round from the right stone on.',

  task: [
    'Stones lie in a circle. Somebody claims that they were laid by weight: begin at the right stone, go once round, and no stone is lighter than the one before it.',
    'You do not know where that stone is. So you begin anywhere, go round in the same direction and note the weights in the list `weights`.',
    'Return `true` when the claim can be right, and `false` when there is no such stone. Equal weights may follow each other, and the stone you began with may be the right one.',
  ],
  call: {
    name: 'laidByWeight',
    takes: { weights: { type: 'int[]', label: 'Weights, once round', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'bool',
  },
  examples: [
    { in: { weights: [5, 7, 9, 2, 3, 6] }, out: false, why: 'It looks as if the order began at 2: 2, 3, 6. But then the circle goes on with 5, which is lighter than 6. No other beginning works either.' },
    { in: { weights: [9, 2, 4, 4, 5, 6, 8] }, out: true, why: 'Begin with the 2: then it goes 2, 4, 4, 5, 6, 8, 9. Two equal weights side by side are fine.' },
    { in: { weights: [2, 2, 5, 8] }, out: true, why: 'You happened to begin at the right stone. Only the way from the last one back to the first goes down.' },
  ],
  limits: [
    { is: '1 to 200,000 stones', so: 'Walking round from every stone anew can take about 10 billion comparisons.' },
    { is: 'Each weight from 1 to 1,000,000,000', so: 'Only comparisons are needed, so the size of the numbers does not matter.' },
  ],
  hints: [
    'Lay the numbers 1 to 6 in a circle, in order. Between how many neighbours does it go down?',
    'The place where it goes down tells you where the order has to begin. What does a second such place mean?',
    'Do not forget that the circle closes: the last stone of the list lies beside the first one.',
  ],
  asks: {
    views: { stones: { type: 'graph', directed: true, label: 'the stones, once round' } },
    *steps({ weights }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, stones: { ...circle(weights), tone, paths } })
      yield draw('Six stones in a circle. You begin with the 5 on top and go round with the arrows.')
      yield draw('Is there a stone from which it never gets lighter? Try the lightest one, the 2.', { now: [3] })
      yield draw('2, 3, 6: so far it only gets heavier.', { kept: [3, 4, 5] }, { kept: [[3, 4], [4, 5]] })
      yield draw('Behind the 6 comes the 5 you began with. That is lighter, so the 2 is not the right beginning.', { kept: [3, 4, 5], bad: [0] }, { kept: [[3, 4], [4, 5]], bad: [[5, 0]] })
      yield draw('The other five fail as well. There is no right stone, and the answer is false.')
    },
  },
  hidden: [
    { name: 'One stone', in: { weights: [7] }, breaks: 'Asking for exactly one step down. A single stone has none, and it is in order.', catches: ['Asks for exactly one step down'] },
    { name: 'Two stones, the lighter one first', in: { weights: [2, 9] }, breaks: 'Looking for a step down inside the list only. Here the list was not turned at all, so there is none.', catches: ['Rejects a list that was not turned'] },
    { name: 'All equally heavy', in: { weights: [4, 4, 4, 4] }, breaks: 'Taking equal neighbours for a step down. That would make four of them here.', catches: ['Takes equal neighbours for a step down', 'Asks for exactly one step down'] },
    { name: 'The lightest stone twice', in: { weights: [1, 4, 1] }, breaks: 'Beginning at the first of the lightest stones. Only the other one works: 1, 1, 4.', catches: ['Begins at the first of the lightest'] },
    { name: 'One stone too heavy', in: { weights: [2, 3, 9, 4, 5] }, breaks: 'Counting steps down inside the list only. There is one behind the 9, and a second where the 5 meets the 2.', catches: ['Forgets the step from the last to the first'] },
    { name: 'Two steps down, good ends', in: { weights: [6, 8, 2, 5, 1, 3] }, breaks: 'Stopping at the first step down and then comparing only the two ends of the list. The 5 and the 1 are never looked at.', catches: ['Compares only the ends after the first step down'] },
    { name: 'The first step leads down', in: { weights: [8, 3, 6, 7, 9] }, breaks: 'A loop that begins at the second stone and never compares the first two. One of the two steps down is between them.', catches: ['Forgets the step from the last to the first'] },
    { name: 'From heavy to light', in: { weights: [9, 7, 4, 2] }, breaks: 'Code that is content when there is some order. Going round the other way is not allowed.' },
    { name: 'Lightest and heaviest weight', in: { weights: [1000000000, 1, 1, 1000000000] }, breaks: 'Comparing with “not heavier” where the circle closes. Two equal stones meet there.', catches: ['Takes equal neighbours for a step down'] },
    { name: 'Largest size, turned half way', size: 200000, make: (r, n) => ({ weights: turn(byWeight(r.ints(n, 1, 1000000000)), n >> 1) }), want: () => true, breaks: 'Trying every beginning. The right one comes only after 100,000 others, and each of those walks up to the same step down.', catches: ['every-beginning'] },
    { name: 'Largest size, two sorted halves', size: 200000, make: 'worst', want: () => false, breaks: 'Forgetting where the circle closes. Inside the list only one step leads down, the second one is between its ends.', catches: ['every-beginning', 'Forgets the step from the last to the first'] },
    { name: 'Largest size, a single stone too light', size: 200000, make: (r, n) => { const weights = turn(range(0, n).map((i) => 2 * i + 3), n >> 1); weights[n - 2] = 1; return { weights } }, want: () => false, breaks: 'Code that is sure after the first step down. The wrong stone is the last but one, and the ends of the list look fine.', catches: ['every-beginning', 'Compares only the ends after the first step down'] },
    { name: 'Largest size, equal weights', size: 200000, make: (r, n) => ({ weights: turn(byWeight(r.ints(n, 1, 3)), Math.min(1000, n >> 1)) }), want: () => true, breaks: 'Searching the lightest stone to begin there. Tens of thousands are equally light, and the first in the list is the wrong one.', catches: ['Begins at the first of the lightest', 'every-beginning'] },
    { name: 'Largest size, in no order', size: 200000, make: (r, n) => ({ weights: r.ints(n, 1, 1000000000) }), want: () => false, breaks: 'Code that builds all 200,000 turned lists before it looks at them: 40 billion numbers.' },
  ],
  random(r, n = r.int(1, 8)) {
    const weights = turn(byWeight(r.ints(n, 1, n > 8 ? 1000000000 : 9)), r.int(0, n - 1))
    if (r.chance(0.7)) weights[r.int(0, n - 1)] = n > 8 ? r.pick(weights) : r.int(1, 9)
    return { weights }
  },
  worst: (n) => ({ weights: range(0, n).map((i) => 1 + (i % Math.ceil(n / 2))) }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Walk round from every stone',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each of the n stones you walk until it goes down. When the steps down are far apart, that is about n / 4 stones each time, 10 billion for the largest circle.',
      idea: [
        'Take the claim as it is said. Begin at the first stone and go round as long as no stone is lighter than the one before. If you have seen all of them, the claim is right.',
        'If you meet a lighter one, begin again one stone further. When no beginning works, the claim is wrong.',
      ],
      right: 'The claim asks for one stone from which all the others follow in order. Every stone gets its turn as the beginning, and a walk ends early only when two neighbours are in the wrong order for this beginning. So a right stone cannot be passed over.',
      use: 'To understand the question, or for circles of a few thousand stones.',
      views: { weights: { type: 'row', label: 'weights, places counted from 0' } },
      *steps({ weights }) {
        const n = weights.length
        yield { at: [], say: n === 1 ? 'There is only one stone, so there is only one beginning.' : `Each of the ${n} stones could be the right beginning. Try them in turn.`, vars: {}, weights: { cells: weights } }
        for (let start = 0; start < n; start++) {
          let run = 1
          while (run < n && weights[(start + run) % n] >= weights[(start + run - 1) % n]) run++
          const seen = range(0, run).map((k) => (start + k) % n), list = seen.map((i) => weights[i]).join(', ')
          if (run === n) {
            yield { at: ['start', ...(run > 1 ? ['walk'] : []), 'found'], say: `From place ${start}: ${list}. That is the whole circle, and it never got lighter. The claim is right.`, vars: { start, run }, weights: { cells: weights, at: { start }, tone: { good: seen } } }
            return true
          }
          const next = (start + run) % n
          yield { at: ['start', ...(run > 1 ? ['walk'] : [])], say: `From place ${start}: ${list}, and then ${weights[next]}, which is lighter.`, vars: { start, run }, weights: { cells: weights, at: { start }, tone: { kept: seen, bad: [next] } } }
        }
        yield { at: 'none', say: 'No beginning is left. The claim is wrong.', vars: {}, weights: { cells: weights } }
        return false
      },
      code: {
        python: `
def laid_by_weight(weights):
    n = len(weights)
    for start in range(n):
        run = 1                                      #@ start
        while run < n and weights[(start + run) % n] >= weights[(start + run - 1) % n]:
            run += 1                                 #@ walk
        if run == n:
            return True                              #@ found
    return False                                     #@ none
`,
        js: `
function laidByWeight(weights) {
  const n = weights.length;
  for (let start = 0; start < n; start++) {
    let run = 1;                                     //@ start
    while (run < n && weights[(start + run) % n] >= weights[(start + run - 1) % n]) {
      run++;                                         //@ walk
    }
    if (run === n) return true;                      //@ found
  }
  return false;                                      //@ none
}
`,
        java: `
class Solution {
  static boolean laidByWeight(int[] weights) {
    int n = weights.length;
    for (int start = 0; start < n; start++) {
      int run = 1;                                   //@ start
      while (run < n && weights[(start + run) % n] >= weights[(start + run - 1) % n]) {
        run++;                                       //@ walk
      }
      if (run == n) return true;                     //@ found
    }
    return false;                                    //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool laidByWeight(const vector<int>& weights) {
  int n = weights.size();
  for (int start = 0; start < n; start++) {
    int run = 1;                                     //@ start
    while (run < n && weights[(start + run) % n] >= weights[(start + run - 1) % n]) {
      run++;                                         //@ walk
    }
    if (run == n) return true;                       //@ found
  }
  return false;                                      //@ none
}
`,
      },
    },
    {
      id: 'count-steps-down',
      name: 'Count the steps down round the circle',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each stone and its neighbour, n in all, and one counter.',
      idea: [
        'Look at a circle that is in order. From the right stone on it goes up or stays level, and only one step goes down: the one from the heaviest stone back to the lightest. Where you begin to read does not change that.',
        'So the beginning need not be found. Compare each stone with the next one, and the last with the first, and count the steps down. With none or one the claim is right, with two or more it is wrong.',
      ],
      right: 'If the claim is right, every step but the last of the good round goes up or stays level, so there is one step down at most. Now the other way: if there is at most one step down, begin right behind it, or anywhere when there is none. The walk round from there uses all steps but that one, and none of them goes down. So counting answers exactly the question that was asked.',
      use: 'Always. It reads each number once and would also work while the weights are still coming in.',
      views: { stones: { type: 'graph', directed: true, label: 'the stones, once round' } },
      *steps({ weights }) {
        const n = weights.length, kept = [], down = []
        let falls = 0
        yield { at: 'begin', say: 'Go round once and count the steps that lead down. More than one is not allowed.', vars: { falls }, stones: circle(weights) }
        const show = (tone) => ({ ...circle(weights), tone, paths: { kept: [...kept], bad: [...down] } })
        for (let i = 0; i < n;) {
          const from = i, path = [weights[i]]
          while (i < n && weights[(i + 1) % n] >= weights[i]) { if (n > 1) kept.push([i, (i + 1) % n]); i++; path.push(weights[i % n]) }
          if (i > from) {
            const level = path.every((x) => x === path[0])
            yield { at: 'look', say: n === 1 ? 'The stone lies beside itself. Nothing goes down.' : `${path.join(', ')}: ${level ? 'all equal, and level is not down.' : path.length > 2 ? 'this part only goes up or stays level.' : 'a step up.'}${i === n ? ' With that the circle is closed.' : ''}`, vars: { falls }, stones: show({ now: [...new Set(range(from, i + 1).map((k) => k % n))] }) }
          }
          if (i < n) {
            const next = (i + 1) % n
            falls++
            down.push([i, next])
            yield { at: ['look', 'fall'], say: `From ${weights[i]} to ${weights[next]} it goes down${next ? '' : ', where the last stone meets the first'}. ${falls === 1 ? `That is the first time, so only the ${weights[next]} can be the right beginning.` : falls === 2 ? 'That is the second time, and an ordered circle has only one.' : `That makes ${falls}.`}`, vars: { falls }, stones: show({ bad: [i, next] }) }
            i++
          }
        }
        yield { at: 'end', say: falls > 1 ? `${falls} steps down: wherever you begin, one of them is in the way. The claim is wrong.` : falls ? 'Only one step leads down. Begin right behind it, and the claim is right.' : 'No step leads down, all stones are equally heavy. Any of them can be the beginning.', vars: { falls }, stones: show(falls > 1 ? {} : { good: [falls ? down[0][1] : 0] }) }
        return falls <= 1
      },
      code: {
        python: `
def laid_by_weight(weights):
    n = len(weights)
    falls = 0                                  #@ begin
    for i in range(n):
        if weights[(i + 1) % n] < weights[i]:  #@ look
            falls += 1                         #@ fall
    return falls <= 1                          #@ end
`,
        js: `
function laidByWeight(weights) {
  const n = weights.length;
  let falls = 0;                                     //@ begin
  for (let i = 0; i < n; i++) {
    if (weights[(i + 1) % n] < weights[i]) falls++;  //@ look fall
  }
  return falls <= 1;                                 //@ end
}
`,
        java: `
class Solution {
  static boolean laidByWeight(int[] weights) {
    int n = weights.length, falls = 0;                 //@ begin
    for (int i = 0; i < n; i++) {
      if (weights[(i + 1) % n] < weights[i]) falls++;  //@ look fall
    }
    return falls <= 1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool laidByWeight(const vector<int>& weights) {
  int n = weights.size(), falls = 0;                 //@ begin
  for (int i = 0; i < n; i++) {
    if (weights[(i + 1) % n] < weights[i]) falls++;  //@ look fall
  }
  return falls <= 1;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the step from the last to the first',
      js: `
function laidByWeight(weights) {
  let falls = 0;
  for (let i = 1; i < weights.length; i++) if (weights[i] < weights[i - 1]) falls++;
  return falls <= 1;
}
`,
    },
    {
      name: 'Takes equal neighbours for a step down',
      js: `
function laidByWeight(weights) {
  const n = weights.length;
  let falls = 0;
  for (let i = 0; i < n; i++) if (weights[(i + 1) % n] <= weights[i]) falls++;
  return falls <= 1;
}
`,
    },
    {
      name: 'Begins at the first of the lightest',
      js: `
function laidByWeight(weights) {
  const n = weights.length;
  let start = 0;
  for (let i = 1; i < n; i++) if (weights[i] < weights[start]) start = i;
  for (let k = 1; k < n; k++) {
    if (weights[(start + k) % n] < weights[(start + k - 1) % n]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Asks for exactly one step down',
      js: `
function laidByWeight(weights) {
  const n = weights.length;
  let falls = 0;
  for (let i = 0; i < n; i++) if (weights[(i + 1) % n] < weights[i]) falls++;
  return falls === 1;
}
`,
    },
    {
      name: 'Rejects a list that was not turned',
      js: `
function laidByWeight(weights) {
  const n = weights.length;
  let falls = 0;
  for (let i = 1; i < n; i++) if (weights[i] < weights[i - 1]) falls++;
  return n === 1 || (falls === 1 && weights[n - 1] <= weights[0]);
}
`,
    },
    {
      name: 'Compares only the ends after the first step down',
      js: `
function laidByWeight(weights) {
  const n = weights.length;
  for (let i = 1; i < n; i++) {
    if (weights[i] < weights[i - 1]) return weights[n - 1] <= weights[0];
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the circle closes', text: 'A list has an end, a circle does not. In 5, 7, 9, 2, 3, 6 only one step inside the list goes down, but the 6 lies beside the 5 as well, and that is the second one.', wrong: 'Forgets the step from the last to the first', shows: { weights: [5, 7, 9, 2, 3, 6] } },
    { title: 'Treating equal weights as a fault', text: '“Not lighter than the one before” lets equal stones follow each other. Count a step only when the next stone is really lighter, with `<` and not with `<=`.', wrong: 'Takes equal neighbours for a step down', shows: { weights: [9, 2, 4, 4, 5, 6, 8] } },
    { title: 'Searching the lightest stone first', text: 'It sounds natural to find the lightest one and walk from there. But when several are equally light, some of them can lie at the end of the list and others at its beginning, and the first one found is the wrong one.', wrong: 'Begins at the first of the lightest', shows: { weights: [1, 4, 1] } },
    { title: 'Asking for a step down', text: 'When all stones weigh the same, no step goes down at all, and the claim is still right. The same goes for a single stone. So the rule is “at most one”, not “exactly one”.', wrong: 'Asks for exactly one step down', shows: { weights: [4, 4, 4, 4] } },
  ],
  questions: [
    { q: 'How do I find out by how many places the list was turned?', a: 'The order begins right behind the step down. If that step leads from place i to place i + 1, then place i + 1 holds the lightest stone, and the sorted list was turned by as many places as are left from there to the end.' },
    { q: 'Can this be done without looking at every number?', a: 'No. One wrong stone anywhere changes the answer, so each of them has to be read. Halving only helps when you know already that the list is sorted and turned, and just want to find its beginning.' },
    { q: 'What if the stones may also get lighter all the way round?', a: 'Count the steps up in the same walk. The circle is in order in one of the two directions when there is at most one step down or at most one step up.' },
    { q: 'Why does the remainder in the code close the circle?', a: 'For the last place, i + 1 is the length of the list. The remainder of n divided by n is 0, so the neighbour of the last stone is the first one. For all other places the remainder changes nothing.' },
  ],
  related: ['smallest-number-of-a-turned-list', 'rotate-a-list-by-k', 'longest-rising-stretch'],
}
