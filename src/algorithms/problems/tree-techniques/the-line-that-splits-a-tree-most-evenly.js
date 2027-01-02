const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((s, x) => s + x, 0)
function bunch(above) {
  const n = above.length, kids = range(0, n).map(() => [])
  for (let v = 1; v < n; v++) kids[above[v]]?.push(v)
  const below = (v) => { const all = [v]; for (const u of all) all.push(...kids[u]); return all }
  return { n, below, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
const grown = (r, n, up, berry) => ({ above: range(0, n).map((i) => (i ? up(i) : -1)), berries: range(0, n).map(berry) })
const SUMS = { type: 'tree', label: 'below each knot: berries from here on' }

export default {
  rank: 14007,
  title: 'The line that splits a tree most evenly',
  also: ['cut one edge to balance a tree', 'minimum difference of two subtree sums', 'split a tree into two parts with nearly equal weight'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'depth-first search', 'counting'],
  topics: ['trees'],
  about: 'One bunch of grapes for two children, and one cut with the scissors. How close to fair can it be?',

  task: [
    'The stalk of a bunch of grapes has knots, numbered from 0. You hold the bunch at knot 0. Every other knot `i` hangs on a short stalk from knot `above[i]`, which has a smaller number. For knot 0 the list says -1. At knot `i` itself grow `berries[i]` berries.',
    'Two children want to share the bunch. You cut through exactly one stalk, and one child gets everything that falls down, the other one what is left in your hand.',
    'Return the smallest possible difference between the numbers of berries that the two get.',
  ],
  call: {
    name: 'fairestCut',
    takes: {
      above: { type: 'int[]', label: 'Hangs on knot', min: -1, max: 99998, least: 2, upTo: 100000, most: 8 },
      berries: { type: 'int[]', label: 'Berries at each knot', min: 0, max: 10000, least: 2, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ above, berries }) {
      if (above[0] !== -1) return 'Knot 0 is in your hand, so its entry is -1.'
      const odd = above.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `Knot ${odd} has to hang on one with a smaller number, 0 to ${odd - 1}.`
      return berries.length !== above.length ? `There are ${above.length} knots, so ${above.length} numbers of berries are needed.` : undefined
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 1, 1, 2, 4], berries: [1, 2, 6, 5, 3, 4, 7] }, out: 6, why: 'There are 28 berries. The cut above knot 1 gives 17 and 11, the one above 2 gives 10 and 18, and the one above 4 also 10 and 18. Cuts further down are worse. The best one leaves a difference of 6.' },
    { in: { above: [-1, 0, 1], berries: [9, 0, 2] }, out: 7, why: 'Whether you cut above 1 or above 2, two berries fall down and nine stay.' },
  ],
  limits: [
    { is: '2 to 100,000 knots', so: 'If one hangs below the other, counting the lower part anew for each cut makes 5 billion steps.' },
    { is: '0 to 10,000 berries at a knot', so: 'All together that is at most a billion. It fits into 32 bits.' },
  ],
  hints: [
    'After a cut, do you have to count both parts?',
    'If you know how many berries hang on a knot and everything below it, which cut is answered by that?',
    'These sums can be made from each other. In which order do you go through the knots so that each sum is ready when you need it?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the bunch, below each knot: its berries' } },
    *steps({ above, berries }) {
      const { tree, below } = bunch(above), all = range(0, above.length)
      const cut = (v) => { const part = below(v); return { good: part, pair: all.filter((u) => !part.includes(u)) } }
      yield { say: 'Seven knots with 28 berries together. You hold the bunch at 0.', tree: tree({}, berries) }
      yield { say: 'Cut above knot 2: two knots with 6 + 4 = 10 berries fall down, 18 stay. The difference is 8.', tree: tree(cut(2), berries) }
      yield { say: 'Cut above knot 6: only its 7 berries fall, 21 stay. The difference is 14.', tree: tree(cut(6), berries) }
      yield { say: 'Cut above knot 1: 2 + 5 + 3 + 7 = 17 berries fall, 11 stay. The difference is 6.', tree: tree(cut(1), berries) }
      yield { say: 'None of the six cuts is fairer. Return 6. There is no cut above knot 0, that one is in your hand.', tree: tree(cut(1), berries) }
    },
  },
  hidden: [
    { name: 'Only one cut', in: { above: [-1, 0], berries: [3, 8] }, breaks: 'Forgetting that a difference is never negative. Here 8 berries fall and 3 stay.', catches: ['Lets the difference be negative'] },
    { name: 'Everything at one knot', in: { above: [-1, 0, 0], berries: [0, 9, 0] }, breaks: 'Giving up because nothing can be shared. The smallest difference is 9, all berries.' },
    { name: 'No berries at all', in: { above: [-1, 0, 1, 1], berries: [0, 0, 0, 0] }, breaks: 'Taking 0 for “nothing found yet”. Here it is the answer.' },
    { name: 'More below', in: { above: [-1, 0, 1, 2], berries: [5, 1, 1, 4] }, breaks: 'Counting only the berries at the knot below the cut. All that hangs on it falls as well.', catches: ['Counts only the knot right below the cut'] },
    { name: 'Deeper than one step', in: { above: [-1, 0, 1, 2, 3], berries: [5, 1, 1, 1, 2] }, breaks: 'Adding up in the order of the numbers. Then a knot hands on its sum before the knots below have given theirs.', catches: ['Adds up from the first knot to the last'] },
    { name: 'The fair cut is at the end', in: { above: [-1, 0, 1, 0, 3], berries: [1, 1, 1, 1, 4] }, breaks: 'Cutting only right at your hand. The stalk above knot 4 gives 4 and 4.', catches: ['Cuts only right below the hand'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => grown(r, n, (i) => r.int(Math.max(0, i - 6), i - 1), () => r.int(0, 50)), breaks: 'Every one of these slips once more.', catches: ['Counts only the knot right below the cut', 'Adds up from the first knot to the last', 'Cuts only right below the hand'] },
    { name: 'Largest size, one below the other', size: 100000, make: (r, n) => grown(r, n, (i) => i - 1, () => r.int(0, 10000)), breaks: 'Counting the lower part anew for each of the 99,999 cuts. Or a function that calls itself from knot to knot.', catches: ['count-after-each-cut'] },
    { name: 'Largest size, a bush at the bottom', size: 100000, make: (r, n) => grown(r, n, (i) => Math.min(i - 1, n >> 1), () => r.int(0, 10000)), breaks: 'Going through 50,000 knots again for each cut in the long stalk above them.', catches: ['count-after-each-cut'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => grown(r, n, (i) => r.int(0, i - 1), () => 10000), breaks: 'A sum that misses some of the knots further down, in a bunch with a billion berries.', catches: ['count-after-each-cut', 'Counts only the knot right below the cut'] },
  ],
  random(r, n = r.int(2, 8)) {
    const near = r.chance(0.5), most = r.pick([3, 9, 20])
    return grown(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), () => r.int(0, most))
  },
  worst: (n) => ({ above: range(-1, n - 1), berries: range(0, n).map((i) => i % 7) }),

  approaches: [
    {
      id: 'count-after-each-cut',
      name: 'Try each cut and count what falls',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each cut all knots after it are looked at. With 100,000 knots that is 5 billion looks, whatever the bunch looks like.',
      idea: [
        'Count all berries once. Then try the cuts one after the other.',
        'After a cut the knot right below it falls. Go through the knots after it: one falls when the knot above it has fallen. Add up the berries of those that fall. The rest stays, so the other number is the total minus this one.',
      ],
      right: 'The knot above always has a smaller number, so it is decided already when you look at a knot. In this way exactly the cut knot and everything below it fall. All cuts are tried, and the smallest difference is kept.',
      use: 'For small bunches, and to check a quicker way.',
      views: { tree: { type: 'tree', label: 'the bunch, below each knot: its berries' } },
      *steps({ above, berries }) {
        const { n, tree, below } = bunch(above), total = sumOf(berries)
        let best = total
        yield { at: 'begin', say: `${total} berries in all. Nothing has been cut yet.`, vars: { total, best }, tree: tree({}, berries) }
        for (let cut = 1; cut < n; cut++) {
          const part = below(cut), falls = sumOf(part.map((v) => berries[v])), difference = Math.abs(total - 2 * falls), better = difference < best
          best = Math.min(best, difference)
          yield { at: ['cut', 'compare'], say: `Cut above ${cut}: ${falls} fall, ${total - falls} stay. The difference is ${difference}${better ? ', the smallest so far' : ''}.`, vars: { cut, falls, best }, tree: tree({ good: part, pair: range(0, n).filter((v) => !part.includes(v)) }, berries) }
        }
        yield { at: 'end', say: `All cuts have been tried. The fairest one leaves a difference of ${best}.`, vars: { best }, tree: tree({}, berries) }
        return best
      },
      code: {
        python: `
def fairest_cut(above, berries):
    n, total = len(above), sum(berries)
    best = total                                  #@ begin
    for cut in range(1, n):
        fallen = [False] * n
        fallen[cut] = True                        #@ cut
        falls = berries[cut]
        for i in range(cut + 1, n):
            if fallen[above[i]]:
                fallen[i] = True
                falls += berries[i]
        best = min(best, abs(total - 2 * falls))  #@ compare
    return best                                   #@ end
`,
        js: `
function fairestCut(above, berries) {
  const n = above.length;
  let total = 0;
  for (const b of berries) total += b;
  let best = total;                               //@ begin
  for (let cut = 1; cut < n; cut++) {
    const fallen = Array(n).fill(false);
    fallen[cut] = true;                           //@ cut
    let falls = berries[cut];
    for (let i = cut + 1; i < n; i++) {
      if (fallen[above[i]]) {
        fallen[i] = true;
        falls += berries[i];
      }
    }
    best = Math.min(best, Math.abs(total - 2 * falls)); //@ compare
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int fairestCut(int[] above, int[] berries) {
    int n = above.length, total = 0;
    for (int b : berries) total += b;
    int best = total;                             //@ begin
    for (int cut = 1; cut < n; cut++) {
      boolean[] fallen = new boolean[n];
      fallen[cut] = true;                         //@ cut
      int falls = berries[cut];
      for (int i = cut + 1; i < n; i++) {
        if (fallen[above[i]]) {
          fallen[i] = true;
          falls += berries[i];
        }
      }
      best = Math.min(best, Math.abs(total - 2 * falls)); //@ compare
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int fairestCut(const vector<int>& above, const vector<int>& berries) {
  int n = above.size(), total = 0;
  for (int b : berries) total += b;
  int best = total;                               //@ begin
  for (int cut = 1; cut < n; cut++) {
    vector<bool> fallen(n, false);
    fallen[cut] = true;                           //@ cut
    int falls = berries[cut];
    for (int i = cut + 1; i < n; i++) {
      if (fallen[above[i]]) {
        fallen[i] = true;
        falls += berries[i];
      }
    }
    best = min(best, abs(total - 2 * falls));     //@ compare
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'sums-from-below',
      name: 'One sum for each knot, from below',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each knot is looked at once. It hands on a single number, and the cut above it is compared at the same moment.',
      idea: [
        'For each knot you need one number: how many berries hang on it and on everything below it. That is what falls when you cut above it.',
        'This number is the own berries plus the finished numbers of the knots right below. The knots below have larger numbers, so go from the last knot to the first. Then each number is finished when its turn comes, and you add it to the knot above.',
        'The other child gets the total minus this number. So the difference is the total minus twice the number, without its sign.',
      ],
      right: 'When it is the turn of a knot, all larger numbers are done, and with them all knots that hang on it. So its sum is complete. Each stalk leads to exactly one knot below it, and so each cut is looked at once. Knot 0 is left out because there is no stalk above it.',
      use: 'Whenever every branch of a tree needs a sum, a number or a maximum. One way from the bottom to the top is enough.',
      views: { tree: SUMS },
      *steps({ above, berries }) {
        const { n, tree, below } = bunch(above), total = sumOf(berries), sum = [...berries]
        let best = total
        yield { at: 'begin', say: `${total} berries in all. At first each knot knows only its own ones.`, vars: { total, best }, tree: tree({}, [...sum]) }
        for (let i = n - 1; i > 0; i--) {
          const difference = Math.abs(total - 2 * sum[i]), better = difference < best
          best = Math.min(best, difference)
          sum[above[i]] += sum[i]
          yield { at: ['compare', 'hand'], say: `Knot ${i} is finished with ${sum[i]}. Cut there: ${sum[i]} and ${total - sum[i]}, a difference of ${difference}${better ? ', the best so far' : ''}. Hand the ${sum[i]} on to ${above[i]}, which has ${sum[above[i]]} now.`, vars: { i, best }, tree: tree({ now: [i], good: below(i).slice(1), pair: [above[i]] }, [...sum]) }
        }
        yield { at: 'end', say: `Above knot 0 there is nothing to cut. The smallest difference is ${best}.`, vars: { best }, tree: tree({ now: [0] }, [...sum]) }
        return best
      },
      code: {
        python: `
def fairest_cut(above, berries):
    total = sum(berries)
    below = berries[:]
    best = total                                  #@ begin
    for i in range(len(above) - 1, 0, -1):
        best = min(best, abs(total - 2 * below[i]))  #@ compare
        below[above[i]] += below[i]               #@ hand
    return best                                   #@ end
`,
        js: `
function fairestCut(above, berries) {
  let total = 0;
  for (const b of berries) total += b;
  const below = [...berries];
  let best = total;                               //@ begin
  for (let i = above.length - 1; i > 0; i--) {
    best = Math.min(best, Math.abs(total - 2 * below[i])); //@ compare
    below[above[i]] += below[i];                  //@ hand
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int fairestCut(int[] above, int[] berries) {
    int total = 0;
    for (int b : berries) total += b;
    int[] below = berries.clone();
    int best = total;                             //@ begin
    for (int i = above.length - 1; i > 0; i--) {
      best = Math.min(best, Math.abs(total - 2 * below[i])); //@ compare
      below[above[i]] += below[i];                //@ hand
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int fairestCut(const vector<int>& above, const vector<int>& berries) {
  int total = 0;
  for (int b : berries) total += b;
  vector<int> below = berries;
  int best = total;                               //@ begin
  for (int i = (int)above.size() - 1; i > 0; i--) {
    best = min(best, abs(total - 2 * below[i]));  //@ compare
    below[above[i]] += below[i];                  //@ hand
  }
  return best;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts only the knot right below the cut',
      js: `
function fairestCut(above, berries) {
  const total = berries.reduce((s, b) => s + b, 0);
  let best = total;
  for (let i = 1; i < above.length; i++) best = Math.min(best, Math.abs(total - 2 * berries[i]));
  return best;
}
`,
    },
    {
      name: 'Adds up from the first knot to the last',
      js: `
function fairestCut(above, berries) {
  const total = berries.reduce((s, b) => s + b, 0), below = [...berries];
  let best = total;
  for (let i = 1; i < above.length; i++) below[above[i]] += below[i];
  for (let i = 1; i < above.length; i++) best = Math.min(best, Math.abs(total - 2 * below[i]));
  return best;
}
`,
    },
    {
      name: 'Lets the difference be negative',
      js: `
function fairestCut(above, berries) {
  const total = berries.reduce((s, b) => s + b, 0), below = [...berries];
  let best = total;
  for (let i = above.length - 1; i > 0; i--) {
    best = Math.min(best, total - 2 * below[i]);
    below[above[i]] += below[i];
  }
  return best;
}
`,
    },
    {
      name: 'Cuts only right below the hand',
      js: `
function fairestCut(above, berries) {
  const total = berries.reduce((s, b) => s + b, 0), below = [...berries];
  let best = total;
  for (let i = above.length - 1; i > 0; i--) {
    if (above[i] === 0) best = Math.min(best, Math.abs(total - 2 * below[i]));
    below[above[i]] += below[i];
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only one knot', text: 'If you cut above a knot, it does not fall alone. Everything that hangs on it falls with it.', wrong: 'Counts only the knot right below the cut', shows: { above: [-1, 0, 1], berries: [4, 1, 3] } },
    { title: 'Going the wrong way round', text: 'If you begin with the first knots, they hand on their sum before they have got anything from below. Begin with the last one, then every sum is complete when it is passed on.', wrong: 'Adds up from the first knot to the last', shows: { above: [-1, 0, 1, 2], berries: [6, 1, 1, 4] } },
    { title: 'A negative difference', text: 'More berries may fall than stay. Then the total minus twice the sum is below 0, and it would win as the smallest number. Take it without its sign.', wrong: 'Lets the difference be negative', shows: { above: [-1, 0], berries: [2, 6] } },
  ],
  questions: [
    { q: 'What if the knots had no helpful numbers?', a: 'Then walk through the bunch once from knot 0 and write down the order in which you meet the knots. Backwards, this order does the same: everything below a knot comes before the knot itself.' },
    { q: 'How do I return the cut and not only the difference?', a: 'Remember the knot each time you find a smaller difference. The cut goes through the stalk above it.' },
    { q: 'Why is it enough to know one of the two parts?', a: 'What does not fall stays. So the second number is always the total minus the first one, and nobody has to count it.' },
  ],
  related: ['cut-a-tree-into-three-parts-as-equal-as-possible', 'place-where-both-sides-are-equal', 'cut-a-tree-into-even-groups', 'size-of-every-subtree'],
}
