const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a).map((i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const cards = (i, end) => (end - i === 1 ? `Card ${i}` : end - i === 2 ? `Cards ${i} and ${i + 1}` : `Cards ${i} to ${end - 1}`)
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
// cost[i][end] and root[i][end] for the cards from i up to the one before end
const solve = (counts, rootsFor) => {
  const n = counts.length, cost = upTo(n + 2).map(() => Array(n + 1).fill(0)), root = upTo(n + 2).map(() => Array(n + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let end = i + 1; end <= n; end++) {
      const tried = rootsFor(i, end, root), made = tried.map((k) => cost[i][k] + cost[k + 1][end])
      const best = Math.min(...made)
      root[i][end] = tried[made.indexOf(best)]
      cost[i][end] = best + sumOf(counts.slice(i, end))
    }
  }
  return { cost, root }
}
const everyRoot = (i, end) => between(i, end)
const inTheGate = (i, end, root) => (end - i === 1 ? [i] : between(root[i][end - 1], root[i + 1][end] + 1))
// The triangle as it is filled: first card down, last card across
const triangle = (n) => upTo(n).map(() => Array(n).fill(''))
const unused = (n) => upTo(n).flatMap((i) => upTo(i).map((j) => [i, j]))

export default {
  rank: 20030,
  title: 'Search tree with the fewest steps',
  known: ['optimal binary search tree', 'Knuth’s optimisation'],
  also: ['optimal BST', 'search tree with frequencies', 'Knuth optimization', 'quadrangle inequality'],
  level: 'very hard',
  sections: ['search-trees', 'binary-trees'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop', 'search-trees': 'build-a-search-tree', 'binary-trees': 'shapes-of-trees' },
  tags: ['dynamic programming', 'tree', 'prefix sums', 'recursion'],
  topics: ['bst'],
  about: 'Some cards are looked up more often than others. Hang them up as a search tree so that a whole day needs the fewest steps.',

  task: [
    'A workshop keeps its prices on cards with the numbers 0 to n - 1. They hang on the wall as a search tree: from each card at most one string leads down to the left and one down to the right. Everything that hangs on the left has smaller numbers, everything on the right has larger ones.',
    'To find a card you begin at the top and follow the strings. Each card you look at is one step, the one you wanted included. `counts[i]` says how often card i is needed in a day.',
    'Hang up the cards so that all searches of a day together need as few steps as possible, and return this number of steps.',
  ],
  call: {
    name: 'fewestSteps',
    takes: { counts: { type: 'int[]', label: 'How often each card is needed', min: 0, max: 10000, least: 1, upTo: 2000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { counts: [9, 7, 8, 3, 5] }, out: 66, why: 'Card 2 on top, 0 and 4 below it, then 1 and 3: 8 + 2 · (9 + 5) + 3 · (7 + 3). With card 0 on top it would be 73, although it is needed most often.' },
    { in: { counts: [4, 4, 4] }, out: 20, why: 'The middle card on top takes 4 steps in a day, the two below it take 8 each.' },
    { in: { counts: [8, 4, 2, 1] }, out: 26, why: 'All in one line, card 0 on top: 8 + 2 · 4 + 3 · 2 + 4 · 1. A flat tree would need 27.' },
    { in: { counts: [5] }, out: 5, why: 'A single card is found in one step, five times a day.' },
  ],
  limits: [
    { is: '1 to 2,000 cards', so: 'There are two million stretches of neighbouring cards. To try each card of each stretch as the top makes 1,300 million tries.' },
    { is: 'Each card is needed 0 to 10,000 times a day', so: 'The best tree needs fewer than 200 million steps. That fits into an `int`.' },
  ],
  hints: [
    'If you know which card hangs on top, what is left to do on the left of it and on the right of it? Which cards can be in such a part?',
    'When a finished tree is hung below another card, each of its cards costs one step more for each search. How much is that in total?',
    'Note for each stretch which card is best on top. Now a stretch gets one more card at its right end. Can the best top move to the left because of that?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'number of the card' }, counts: { type: 'row', label: 'needed so often in a day' } },
    *steps({ counts }) {
      const draw = (say, cells, tone = {}, mine = {}) => ({ say, tree: { cells, tone }, counts: { cells: counts, tone: mine } })
      yield draw('Five cards. One way to hang them up: card 2 on top, smaller numbers on the left, larger ones on the right.', [2, 0, 4, null, 1, 3, null])
      yield draw('To find card 1 you look at 2, at 0 and at 1. That is 3 steps, 7 times a day: 21.', [2, 0, 4, null, 1, 3, null], { now: [0, 1, 4] }, { now: [1] })
      yield draw('Card 2 needs 1 step, 0 and 4 need 2 steps, 1 and 3 need 3. Together 8 + 18 + 10 + 21 + 9 = 66.', [2, 0, 4, null, 1, 3, null], { good: [0, 1, 2, 4, 5] })
      yield draw('Card 0 is needed most often. But on top it pushes all the others to the right: this tree needs 73 steps.', [0, null, 2, 1, 4, null, null, 3, null], { bad: [0] }, { bad: [0] })
      yield draw('No tree needs fewer than 66 steps, so return 66.', [2, 0, 4, null, 1, 3, null], { good: [0, 1, 2, 4, 5] })
    },
  },
  hidden: [
    { name: 'A single card', in: { counts: [1] }, breaks: 'Counting steps from 0. The card on top is one step as well.', catches: ['Counts no step for the card on top'] },
    { name: 'Cards nobody needs', in: { counts: [0, 0, 3, 0] }, breaks: 'Dividing by the sum or leaving out cards. Those without searches cost nothing, wherever they hang.' },
    { name: 'The middle is hardly needed', in: { counts: [9, 1, 9] }, breaks: 'Always hanging the middle card on top. Then the two frequent ones need two steps each time.', catches: ['Always hangs the middle card on top'] },
    { name: 'Nearly the same', in: { counts: [5, 6, 5, 8, 1] }, breaks: 'Hanging the most frequent card on top. Card 3 leaves three cards on its left and a single one on its right.', catches: ['Hangs the most frequent card on top', 'Balances the searches on both sides'] },
    { name: 'Three that matter', in: { counts: [6, 6, 7] }, breaks: 'Trying only the two posts of the gate. The best top lies between them here.', catches: ['Tries only the two posts of the gate'] },
    { name: 'Half as often each time', in: { counts: [32, 16, 8, 4, 2, 1] }, breaks: 'Wanting a flat tree. Here one of the best is a single line, six cards deep.', catches: ['Always hangs the middle card on top'] },
    { name: 'Thirty cards', size: 30, make: (r, n) => ({ counts: r.ints(n, 0, 99) }), breaks: 'Working out the same stretch again and again. Without notes even thirty cards take far too long.', catches: ['every-tree'] },
    { name: 'Largest size, all alike', size: 2000, make: (r, n) => ({ counts: Array(n).fill(10000) }), want: () => 199640000, breaks: 'Trying each card of a stretch as its top. With 2,000 cards these are 1,300 million tries.', catches: ['every-tree', 'every-top', 'Hangs the most frequent card on top'] },
    { name: 'Largest size, often and never', size: 2000, make: (r, n) => ({ counts: r.list(n, () => (r.chance(0.1) ? r.int(5000, 10000) : 0)) }), breaks: 'Limits for the top that are too narrow. With many cards that nobody needs the best top jumps far.', catches: ['every-tree', 'every-top', 'Tries only the two posts of the gate'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Any rule that chooses the top without looking at the parts below. And trying each card takes too long.', catches: ['every-tree', 'every-top', 'Hangs the most frequent card on top', 'Balances the searches on both sides', 'Always hangs the middle card on top'] },
  ],
  random: (r, n) => (n ? { counts: r.ints(n, 0, 10000) } : { counts: r.ints(r.int(1, 6), 0, 9) }),
  worst: (n) => ({ counts: upTo(n).map((i) => (i * 7919) % 10001) }),

  approaches: [
    {
      id: 'every-tree',
      name: 'Try each card on top, again below',
      time: 'O(3ⁿ)', space: 'O(n)', growth: false,
      cost: 'The same stretches are worked out again and again. Each further card makes the work three times as much: 20 cards need more than three thousand million calls.',
      idea: [
        'Hang any card on top. The smaller numbers have to go to the left and the larger ones to the right, and both parts are search trees themselves.',
        'So work out the best tree for both parts in the same way. Below the top each card needs one step more for each search. Together with the top itself this adds exactly the sum of all counts.',
        'Do this for each card on top and keep the smallest result.',
      ],
      right: 'Some card hangs on top of the best tree, and it is tried. Both parts below it must be best trees for their cards, otherwise one could be exchanged for a better one and the whole would need fewer steps. Nothing else influences the cost, because the two parts share no card.',
      use: 'Only to understand the question and to check small cases. Notes for each stretch turn it into the next solution.',
      views: { counts: { type: 'row', label: 'counts' } },
      *steps({ counts }) {
        const n = counts.length, { cost } = solve(counts, everyRoot), all = sumOf(counts)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, counts: { cells: counts, tone } })
        yield draw('begin', `All cards together are needed ${all} times. Each search looks at the card on top, so ${all} steps are certain.`, { sum: all })
        let best = Infinity, top = 0
        for (let k = 0; k < n; k++) {
          const left = cost[0][k], right = cost[k + 1][n], made = left + right
          if (made < best) { best = made; top = k }
          yield draw('top', `Card ${k} on top: ${k ? `${left} steps on the left` : 'nothing on the left'}, ${k < n - 1 ? `${right} on the right` : 'nothing on the right'}. That is ${made} below it${made + all === best + all && top === k ? ', the best so far' : `, and ${best} was better`}.`, { k, best }, { now: [k], pair: upTo(k), kept: between(k + 1, n) })
        }
        yield draw('all', `Card ${top} on top is best: ${best} + ${all} = ${best + all} steps in a day.`, { best }, { good: [top] })
        return best + all
      },
      code: {
        python: `
def fewest_steps(counts):
    def steps(i, end):
        if i == end:
            return 0
        best = min(steps(i, k) + steps(k + 1, end) for k in range(i, end))   #@ top
        return best + sum(counts[i:end])                   #@ all

    return steps(0, len(counts))                           #@ begin
`,
        js: `
function fewestSteps(counts) {
  function steps(i, end) {
    if (i === end) return 0;
    let best = Infinity, sum = 0;
    for (let k = i; k < end; k++) {
      best = Math.min(best, steps(i, k) + steps(k + 1, end));   //@ top
      sum += counts[k];
    }
    return best + sum;                                     //@ all
  }
  return steps(0, counts.length);                          //@ begin
}
`,
        java: `
class Solution {
  static int fewestSteps(int[] counts) {
    return steps(counts, 0, counts.length);                //@ begin
  }

  static int steps(int[] counts, int i, int end) {
    if (i == end) return 0;
    int best = Integer.MAX_VALUE, sum = 0;
    for (int k = i; k < end; k++) {
      best = Math.min(best, steps(counts, i, k) + steps(counts, k + 1, end));   //@ top
      sum += counts[k];
    }
    return best + sum;                                     //@ all
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int steps(const vector<int>& counts, int i, int end) {
  if (i == end) return 0;
  int best = INT_MAX, sum = 0;
  for (int k = i; k < end; k++) {
    best = min(best, steps(counts, i, k) + steps(counts, k + 1, end));   //@ top
    sum += counts[k];
  }
  return best + sum;                                       //@ all
}

int fewestSteps(vector<int> counts) {
  return steps(counts, 0, counts.size());                  //@ begin
}
`,
      },
    },
    {
      id: 'every-top',
      name: 'A table with a cell for each stretch',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Half of n² stretches, and on average a third of n cards are tried for each. With 2,000 cards that is 1,300 million tries.',
      idea: [
        'A part of the tree always holds neighbouring numbers. So there are not many different parts, only the stretches from a card i to a card j. Work out each of them once and note the result.',
        'Begin with the last card and go to smaller ones. For each first card make the stretch longer to the right. Then both parts below any top have been noted before.',
        'For each stretch try all its cards on top: the note for the left part plus the note for the right part. The sum of the counts is added at the end. It comes from sums made in advance.',
      ],
      right: 'It is the same rule as before, only that nothing is worked out twice. The left part begins with the same card and is shorter, so it was filled earlier in the same row. The right part begins with a larger number, so its row is finished.',
      use: 'Up to a few hundred cards. The same table helps wherever a stretch is cut into two at the best place, even if the quicker way below is not allowed.',
      views: { cost: { type: 'grid', label: 'steps: first card down, last across' } },
      *steps({ counts }) {
        const n = counts.length, { cost, root } = solve(counts, everyRoot), rows = triangle(n)
        let tries = 0
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars, cost: { rows, top: upTo(n), left: upTo(n), tone: { ...tone, gone: unused(n) } } })
        yield draw('begin', `One cell for each stretch of cards. The answer will stand in the upper right corner.`, {}, { pair: [[0, n - 1]] })
        for (let i = n - 1; i >= 0; i--) {
          for (let end = i + 1; end <= n; end++) {
            const k = root[i][end], sum = sumOf(counts.slice(i, end))
            rows[i][end - 1] = cost[i][end]
            tries += end - i
            yield draw(['top', 'all'], end - i === 1 ? `Card ${i} alone: ${counts[i]} searches with one step each.` : `${cards(i, end)}, ${end - i} tries. Best is ${k} on top: ${cost[i][k]} + ${cost[k + 1][end]} below it, and ${sum} for all. ${cost[i][end]} steps.`, { tries }, { good: [[i, end - 1]], pair: [...(k > i ? [[i, k - 1]] : []), ...(k + 1 < end ? [[k + 1, end - 1]] : [])] })
          }
        }
        yield draw('end', `The stretch of all cards needs ${cost[0][n]} steps. ${tries} tries were made.`, { tries }, { good: [[0, n - 1]] })
        return cost[0][n]
      },
      code: {
        python: `
def fewest_steps(counts):
    n = len(counts)
    before = [0]
    for count in counts:
        before.append(before[-1] + count)
    cost = [[0] * (n + 1) for _ in range(n + 2)]           #@ begin
    for i in range(n - 1, -1, -1):
        for end in range(i + 1, n + 1):
            best = min(cost[i][k] + cost[k + 1][end] for k in range(i, end))   #@ top
            cost[i][end] = best + before[end] - before[i]   #@ all
    return cost[0][n]                                      #@ end
`,
        js: `
function fewestSteps(counts) {
  const n = counts.length, before = [0];
  for (const count of counts) before.push(before[before.length - 1] + count);
  const cost = Array.from({ length: n + 2 }, () => new Array(n + 1).fill(0));   //@ begin
  for (let i = n - 1; i >= 0; i--) {
    for (let end = i + 1; end <= n; end++) {
      let best = Infinity;
      for (let k = i; k < end; k++) {
        best = Math.min(best, cost[i][k] + cost[k + 1][end]);   //@ top
      }
      cost[i][end] = best + before[end] - before[i];       //@ all
    }
  }
  return cost[0][n];                                       //@ end
}
`,
        java: `
class Solution {
  static int fewestSteps(int[] counts) {
    int n = counts.length;
    int[] before = new int[n + 1];
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + counts[i];
    int[][] cost = new int[n + 2][n + 1];                  //@ begin
    for (int i = n - 1; i >= 0; i--) {
      for (int end = i + 1; end <= n; end++) {
        int best = Integer.MAX_VALUE;
        for (int k = i; k < end; k++) {
          best = Math.min(best, cost[i][k] + cost[k + 1][end]);   //@ top
        }
        cost[i][end] = best + before[end] - before[i];     //@ all
      }
    }
    return cost[0][n];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int fewestSteps(vector<int> counts) {
  int n = counts.size();
  vector<int> before(n + 1, 0);
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + counts[i];
  vector<vector<int>> cost(n + 2, vector<int>(n + 1, 0));   //@ begin
  for (int i = n - 1; i >= 0; i--) {
    for (int end = i + 1; end <= n; end++) {
      int best = INT_MAX;
      for (int k = i; k < end; k++) {
        best = min(best, cost[i][k] + cost[k + 1][end]);   //@ top
      }
      cost[i][end] = best + before[end] - before[i];       //@ all
    }
  }
  return cost[0][n];                                       //@ end
}
`,
      },
    },
    {
      id: 'gate-of-two-neighbours',
      name: 'Try only the cards in the gate',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'The gates of one slanting line of the table join end to end, so together they are at most 2n cards wide. There are n such lines: about 4 million tries for 2,000 cards, where the plain table needs 1,300 million.',
      idea: [
        'Note for each stretch not only the steps but also the best top.',
        'If a stretch gets one more card at its right end, the best top stays or moves to the right, never to the left. If it gets one more at its left end, it stays or moves to the left.',
        'So the best top of cards i to j lies between two known ones: that of the stretch without its last card, and that of the stretch without its first card. These two are the posts of a gate, and only the cards from one to the other are tried.',
      ],
      right: [
        'Add one card at the right end of a stretch. It goes into the part on the right of the top. The further left the top is, the longer this part is, and hanging a card into a longer stretch never costs less than into a shorter one.',
        'So when a top was at least as good as all those on its left before, it still is now. The best top has no reason to move to the left. The same holds in a mirror for a card at the left end. Hence a best top always lies in the gate.',
      ],
      use: 'For cutting stretches at the best place when each level adds a cost like a sum, as here. For other costs first make sure that the best place really moves in one direction only.',
      views: { root: { type: 'grid', label: 'best top: first card down, last across' }, cost: { type: 'grid', label: 'steps' } },
      *steps({ counts }) {
        const n = counts.length, { cost, root } = solve(counts, inTheGate), rows = triangle(n), tops = triangle(n)
        let tries = 0
        const draw = (at, say, vars = {}, tone = {}, arrows = [], used = {}) => ({ at, say, vars, root: { rows: tops, top: upTo(n), left: upTo(n), tone: { ...tone, gone: unused(n) }, arrows }, cost: { rows, top: upTo(n), left: upTo(n), tone: { ...used, gone: unused(n) } } })
        yield draw('begin', 'Two tables: the best top of each stretch, and the steps it needs. Both are filled from the last row up.', {}, { pair: [[0, n - 1]] }, [], { pair: [[0, n - 1]] })
        for (let i = n - 1; i >= 0; i--) {
          rows[i][i] = counts[i]
          tops[i][i] = i
          yield draw('alone', `Card ${i} alone is its own top and needs ${counts[i]} ${counts[i] === 1 ? 'step' : 'steps'}.`, { i, tries }, { good: [[i, i]] }, [], { good: [[i, i]] })
          for (let end = i + 2; end <= n; end++) {
            const low = root[i][end - 1], high = root[i + 1][end], k = root[i][end], sum = sumOf(counts.slice(i, end))
            rows[i][end - 1] = cost[i][end]
            tops[i][end - 1] = k
            tries += high - low + 1
            yield draw(['gate', 'best', 'all'], `${cards(i, end)}: ${low === high ? `both neighbours say ${low}, so only ${low} is tried` : `the gate goes from ${low} to ${high}, best is ${k}`}. ${cost[i][k]} + ${cost[k + 1][end]} below it, ${sum} for all: ${cost[i][end]}.`, { i, end, tries }, { good: [[i, end - 1]], pair: [[i, end - 2], [i + 1, end - 1]] }, [[[i, end - 2], [i, end - 1]], [[i + 1, end - 1], [i, end - 1]]], { good: [[i, end - 1]], pair: [...(k > i ? [[i, k - 1]] : []), ...(k + 1 < end ? [[k + 1, end - 1]] : [])] })
          }
        }
        yield draw('end', `Card ${root[0][n]} on top, ${cost[0][n]} steps in a day. ${tries === 1 ? '1 try was' : `${tries} tries were`} enough.`, { tries }, { good: [[0, n - 1]] }, [], { good: [[0, n - 1]] })
        return cost[0][n]
      },
      code: {
        python: `
def fewest_steps(counts):
    n = len(counts)
    before = [0]
    for count in counts:
        before.append(before[-1] + count)
    cost = [[0] * (n + 1) for _ in range(n + 2)]           #@ begin
    below = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        row, root = cost[i], [0] * (n + 1)
        row[i + 1], root[i + 1] = counts[i], i             #@ alone
        for end in range(i + 2, n + 1):
            top = root[end - 1]                            #@ gate
            best = row[top] + cost[top + 1][end]
            for k in range(top + 1, below[end] + 1):
                made = row[k] + cost[k + 1][end]
                if made < best:
                    best, top = made, k
            root[end] = top                                #@ best
            row[end] = best + before[end] - before[i]      #@ all
        below = root
    return cost[0][n]                                      #@ end
`,
        js: `
function fewestSteps(counts) {
  const n = counts.length, before = [0];
  for (const count of counts) before.push(before[before.length - 1] + count);
  const cost = Array.from({ length: n + 2 }, () => new Array(n + 1).fill(0));   //@ begin
  let below = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const root = new Array(n + 1).fill(0);
    cost[i][i + 1] = counts[i]; root[i + 1] = i;           //@ alone
    for (let end = i + 2; end <= n; end++) {
      let top = root[end - 1];                             //@ gate
      let best = cost[i][top] + cost[top + 1][end];
      for (let k = top + 1; k <= below[end]; k++) {
        const made = cost[i][k] + cost[k + 1][end];
        if (made < best) { best = made; top = k; }
      }
      root[end] = top;                                     //@ best
      cost[i][end] = best + before[end] - before[i];       //@ all
    }
    below = root;
  }
  return cost[0][n];                                       //@ end
}
`,
        java: `
class Solution {
  static int fewestSteps(int[] counts) {
    int n = counts.length;
    int[] before = new int[n + 1];
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + counts[i];
    int[][] cost = new int[n + 2][n + 1];                  //@ begin
    int[] below = new int[n + 1];
    for (int i = n - 1; i >= 0; i--) {
      int[] root = new int[n + 1];
      cost[i][i + 1] = counts[i]; root[i + 1] = i;         //@ alone
      for (int end = i + 2; end <= n; end++) {
        int top = root[end - 1];                           //@ gate
        int best = cost[i][top] + cost[top + 1][end];
        for (int k = top + 1; k <= below[end]; k++) {
          int made = cost[i][k] + cost[k + 1][end];
          if (made < best) { best = made; top = k; }
        }
        root[end] = top;                                   //@ best
        cost[i][end] = best + before[end] - before[i];     //@ all
      }
      below = root;
    }
    return cost[0][n];                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestSteps(vector<int> counts) {
  int n = counts.size();
  vector<int> before(n + 1, 0);
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + counts[i];
  vector<vector<int>> cost(n + 2, vector<int>(n + 1, 0));   //@ begin
  vector<int> below(n + 1, 0);
  for (int i = n - 1; i >= 0; i--) {
    vector<int> root(n + 1, 0);
    cost[i][i + 1] = counts[i]; root[i + 1] = i;           //@ alone
    for (int end = i + 2; end <= n; end++) {
      int top = root[end - 1];                             //@ gate
      int best = cost[i][top] + cost[top + 1][end];
      for (int k = top + 1; k <= below[end]; k++) {
        int made = cost[i][k] + cost[k + 1][end];
        if (made < best) { best = made; top = k; }
      }
      root[end] = top;                                     //@ best
      cost[i][end] = best + before[end] - before[i];       //@ all
    }
    below = root;
  }
  return cost[0][n];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Hangs the most frequent card on top',
      js: `
function fewestSteps(counts) {
  let sum = 0;
  const open = [[0, counts.length, 1]];
  while (open.length) {
    const [i, end, depth] = open.pop();
    if (i === end) continue;
    let top = i;
    for (let k = i; k < end; k++) if (counts[k] > counts[top]) top = k;
    sum += counts[top] * depth;
    open.push([i, top, depth + 1], [top + 1, end, depth + 1]);
  }
  return sum;
}
`,
    },
    {
      name: 'Always hangs the middle card on top',
      js: `
function fewestSteps(counts) {
  const steps = (i, end, depth) => {
    if (i === end) return 0;
    const top = (i + end - 1) >> 1;
    return counts[top] * depth + steps(i, top, depth + 1) + steps(top + 1, end, depth + 1);
  };
  return steps(0, counts.length, 1);
}
`,
    },
    {
      name: 'Balances the searches on both sides',
      js: `
function fewestSteps(counts) {
  const before = [0];
  for (const count of counts) before.push(before[before.length - 1] + count);
  let sum = 0;
  const open = [[0, counts.length, 1]];
  while (open.length) {
    const [i, end, depth] = open.pop();
    if (i === end) continue;
    const off = (k) => Math.abs(before[k] - before[i] - (before[end] - before[k + 1]));
    let top = i;
    for (let k = i; k < end; k++) if (off(k) < off(top)) top = k;
    sum += counts[top] * depth;
    open.push([i, top, depth + 1], [top + 1, end, depth + 1]);
  }
  return sum;
}
`,
    },
    {
      name: 'Counts no step for the card on top',
      js: `
function fewestSteps(counts) {
  const n = counts.length, before = [0];
  for (const count of counts) before.push(before[before.length - 1] + count);
  const cost = Array.from({ length: n + 2 }, () => new Array(n + 1).fill(0));
  let below = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const root = new Array(n + 1).fill(0);
    cost[i][i + 1] = counts[i]; root[i + 1] = i;
    for (let end = i + 2; end <= n; end++) {
      let top = root[end - 1], best = Infinity;
      for (let k = top; k <= below[end]; k++) {
        const made = cost[i][k] + cost[k + 1][end];
        if (made < best) { best = made; top = k; }
      }
      root[end] = top;
      cost[i][end] = best + before[end] - before[i];
    }
    below = root;
  }
  return cost[0][n] - before[n];
}
`,
    },
    {
      name: 'Tries only the two posts of the gate',
      js: `
function fewestSteps(counts) {
  const n = counts.length, before = [0];
  for (const count of counts) before.push(before[before.length - 1] + count);
  const cost = Array.from({ length: n + 2 }, () => new Array(n + 1).fill(0));
  let below = new Array(n + 1).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const root = new Array(n + 1).fill(0);
    cost[i][i + 1] = counts[i]; root[i + 1] = i;
    for (let end = i + 2; end <= n; end++) {
      const a = root[end - 1], b = below[end];
      const left = cost[i][a] + cost[a + 1][end], right = cost[i][b] + cost[b + 1][end];
      root[end] = left <= right ? a : b;
      cost[i][end] = Math.min(left, right) + before[end] - before[i];
    }
    below = root;
  }
  return cost[0][n];
}
`,
    },
  ],
  mistakes: [
    { title: 'The most frequent card on top', text: 'It saves one step for this card. But if it has a number near the edge, nearly all the others end up in one part below it, and that costs more than it saves.', wrong: 'Hangs the most frequent card on top', shows: { counts: [9, 7, 8, 3, 5] } },
    { title: 'As flat as possible', text: 'A tree with the middle card on top is best only when all cards are needed equally often. Frequent cards should hang high even if the tree gets deeper.', wrong: 'Always hangs the middle card on top', shows: { counts: [8, 4, 2, 1] } },
    { title: 'Forgetting the card on top', text: 'Looking at the card on top is a step too. Whoever counts only the strings returns too few steps, one for each search.', wrong: 'Counts no step for the card on top', shows: { counts: [5] } },
    { title: 'A gate that is too narrow', text: 'Only the posts are known beforehand. The best top can lie anywhere between them, both posts included, so all cards from one to the other have to be tried.', wrong: 'Tries only the two posts of the gate', shows: { counts: [6, 6, 7] } },
    { title: 'Asking for a post that is not there', text: 'A stretch with a single card has no shorter neighbours. Fill these cells first, with the card itself as its top, or the first gates have wrong posts.' },
  ],
  questions: [
    { q: 'Why does the sum of all counts come on top?', a: 'Each search of a stretch looks at its top card, whichever it is. That is one step for each search, so the sum of the counts. The steps inside the two parts are already in their own cells.' },
    { q: 'Why do the narrow gates add up to so little?', a: 'Take all stretches of the same length. The right post of one gate is the left post of the next one. So the gates lie side by side and only share their posts. All of them together are as wide as the row of cards plus one for each gate.' },
    { q: 'How do I get the tree itself?', a: 'Keep the best top of each stretch in a table. The top of all cards is in the last cell. It cuts the cards into two stretches, and their tops are in the table as well, and so on down to the single cards.' },
    { q: 'Is there a way without a table of n times n?', a: 'If a tree that is nearly best will do, yes: put the card on top that splits the searches most evenly. For an exactly best tree with searches for existing keys only, this table is the usual way.' },
    { q: 'For which other questions does the gate work?', a: 'For cutting a stick at given marks, and for joining neighbouring heaps into one. There, too, each level adds a sum, and adding a piece at one end moves the best cut only towards this end.' },
  ],
  related: ['cheapest-order-to-multiply-tables', 'balanced-search-tree-from-a-sorted-list', 'order-of-taking-out-for-the-most-points', 'fewest-strokes-to-paint-a-row'],
}
