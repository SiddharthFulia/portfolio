const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
const signed = (x) => (x < 0 ? `− ${-x}` : `+ ${x}`)
const num = (x) => String(x).replace('-', '−')
// Both platforms, one above the other. `tone` gives places as [row, field]
const fields = (upper, lower, tone = {}, arrows = []) => ({ rows: [upper, lower], top: upTo(upper.length), left: ['upper', 'lower'], tone, arrows })
// The way with the drop at field k
const way = (k, n) => [...upTo(k + 1).map((c) => [0, c]), ...upTo(n).slice(k).map((c) => [1, c])]

export default {
  rank: 20011,
  title: 'Change to the lower row once',
  also: ['maximum path sum in two rows', 'switch rows exactly once', 'best place to change rows', 'grid path with two rows'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'dp-grids': 'grid-paths', arrays: 'prefix-sums' },
  tags: ['prefix sums', 'dynamic programming'],
  topics: [],
  about: 'Run along the upper platform, drop down once, and finish on the lower one. Where do you drop to collect the most coins?',

  task: [
    'In a video game you run over two platforms, one above the other. Both have the same number of fields. `upper` and `lower` say how many coins each field gives you. A negative number means that you lose coins there.',
    'You begin on the first field of the upper platform and finish on the last field of the lower one. You only run to the right, and you drop down **exactly once**, from a field to the one right below it. On this field of the way you get both numbers, the upper and the lower one.',
    'Return the most coins you can have at the end. It can be a negative number, because you have to finish the way in any case.',
  ],
  call: {
    name: 'mostCoins',
    takes: {
      upper: { type: 'int[]', label: 'Upper platform', min: -10000, max: 10000, least: 1, upTo: 100000, most: 7 },
      lower: { type: 'int[]', label: 'Lower platform', min: -10000, max: 10000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'int',
    valid: ({ upper, lower }) => (upper.length !== lower.length ? 'Both platforms need the same number of fields.' : undefined),
  },
  examples: [
    { in: { upper: [3, -2, 7, -1], lower: [-4, 2, 1, 6] }, out: 15, why: 'Drop on the third field: 3 − 2 + 7 above and 1 + 6 below make 15.' },
    { in: { upper: [-4], lower: [-3] }, out: -7, why: 'There is only one field. You drop there and lose 4 and 3 coins.' },
    { in: { upper: [-5, -1, -6], lower: [-2, -3, -4] }, out: -13, why: 'Drop on the second field: −5 − 1 above and −3 − 4 below. Every other way loses more.' },
  ],
  limits: [
    { is: 'Both platforms have 1 to 100,000 fields', so: 'There are as many ways as fields, one for each drop. Adding up each way on its own makes 10 billion additions.' },
    { is: 'Each number is between -10,000 and 10,000', so: 'The largest sum is about a billion, which fits into 32 bits.', met: ({ upper, lower }) => upper.some((x) => x === 10000 || x === -10000) || lower.some((x) => x === 10000 || x === -10000) },
  ],
  hints: [
    'The whole way is fixed as soon as you know on which field you drop. So how many different ways are there?',
    'Compare the way that drops on field 4 with the one that drops on field 5. Which numbers do they share, and which ones are different?',
    'Keep one total for the upper platform up to this field and one for the lower platform from this field on. How do both change with one step to the right?',
  ],
  asks: {
    views: { fields: { type: 'grid', label: 'coins on both platforms' } },
    *steps({ upper, lower }) {
      const n = upper.length, draw = (say, tone = {}) => ({ say, fields: fields(upper, lower, tone) })
      yield draw('You begin at the top left and finish at the bottom right.', { now: [[0, 0], [1, n - 1]] })
      yield draw('Drop at once: 3 above, then − 4 + 2 + 1 + 6 below. That makes 8.', { pair: way(0, n) })
      yield draw('Drop on the last field: 3 − 2 + 7 − 1 above, then 6 below. That makes 13.', { pair: way(3, n) })
      yield draw('Drop on field 2: 3 − 2 + 7 above, 1 + 6 below. Field 2 counts on both platforms. That makes 15, the most.', { good: way(2, n) })
    },
  },
  hidden: [
    { name: 'One field, one plus and one minus', in: { upper: [5], lower: [-2] }, breaks: 'Leaving out one of the two numbers. You stand on both fields, so both count.', catches: ['Counts only one number at the drop'] },
    { name: 'Everything costs coins', in: { upper: [-3, -8], lower: [-6, -1] }, breaks: 'Beginning with 0 as the best result so far. You have to finish, and every way loses coins.', catches: ['Begins with 0 as the best'] },
    { name: 'Drop on the first field', in: { upper: [2, -9, -9], lower: [1, 4, 3] }, breaks: 'Trying the drop only from the second field on.' },
    { name: 'Drop on the last field', in: { upper: [6, 5, 8], lower: [-7, -4, 1] }, breaks: 'Ending the loop one field too early. The last field is a place to drop like any other.', catches: ['Never drops on the last field'] },
    { name: 'A field without coins', in: { upper: [4, -1], lower: [0, 3] }, breaks: 'Skipping a field with 0 coins. Nothing is gained there, but it is the best place to drop.' },
    { name: 'No way back up', in: { upper: [1, 9, 1, 9], lower: [9, 1, 9, 1] }, breaks: 'Taking the larger number on each field. That would mean to change three times, also from below to above.', catches: ['Takes the better one on every field'] },
    { name: 'It pays to wait', in: { upper: [1, 2, 50], lower: [3, 1, 1] }, breaks: 'Dropping as soon as the lower number is larger. The 50 coins above come later.', catches: ['Drops as soon as it looks better below'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Adding up the whole way anew for each field.', catches: ['add-up-anew: js, python, cpp'], near: ['add-up-anew: java'] },
    { name: 'Largest size, all 10,000', size: 100000, make: (r, n) => ({ upper: Array(n).fill(10000), lower: Array(n).fill(10000) }), want: ({ upper }) => 10000 * (upper.length + 1), breaks: 'A way has one number more than there are fields. Whoever counts the drop only once is 10,000 coins short.', catches: ['add-up-anew: js, python, cpp', 'Counts only one number at the drop'], near: ['add-up-anew: java'] },
    { name: 'Largest size, all -10,000', size: 100000, make: (r, n) => ({ upper: Array(n).fill(-10000), lower: Array(n).fill(-10000) }), want: ({ upper }) => -10000 * (upper.length + 1), breaks: 'A start value that is too large, for example 0 or -1,000,000.', catches: ['add-up-anew: js, python, cpp', 'Begins with 0 as the best'], near: ['add-up-anew: java'] },
    { name: 'Largest size, drop on the last field', size: 100000, make: (r, n) => ({ upper: r.ints(n, 1, 10000), lower: r.ints(n, -10000, -1) }), want: ({ upper, lower }) => sumOf(upper) + lower.at(-1), breaks: 'Ending the loop one field too early.', catches: ['add-up-anew: js, python, cpp', 'Never drops on the last field'], near: ['add-up-anew: java'] },
  ],
  random: (r, n) => { const size = n ?? r.int(1, 6), most = n ? 10000 : 9; return { upper: r.ints(size, -most, most), lower: r.ints(size, -most, most) } },
  worst: (n) => ({ upper: upTo(n).map((i) => (i % 7) - 3), lower: upTo(n).map((i) => (i % 5) - 2) }),

  approaches: [
    {
      id: 'add-up-anew',
      name: 'Add up the way for every drop',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n ways, and each one has n + 1 numbers. With 100,000 fields that is 10 billion additions.',
      idea: [
        'Try every field for the drop. Add up the upper numbers up to this field and the lower numbers from this field on. The field itself is in both sums.',
        'Keep the largest result. Begin with the first way and not with 0, because all ways can lose coins.',
      ],
      right: 'You only run to the right and change once, so a way is fixed by the field of the drop. All n fields are tried, and the largest sum among them is the answer.',
      use: 'For short rows, and to check the faster ways.',
      views: { fields: { type: 'grid', label: 'the way with this drop' } },
      *steps({ upper, lower }) {
        const n = upper.length
        let best = -Infinity
        for (let k = 0; k < n; k++) {
          const a = sumOf(upper.slice(0, k + 1)), b = sumOf(lower.slice(k)), better = a + b > best
          best = Math.max(best, a + b)
          yield { at: better ? ['add', 'keep'] : 'add', say: `Drop on field ${k}: ${num(a)} above and ${num(b)} below make ${num(a + b)}. ${better ? (k ? 'More than before.' : 'The first result.') : 'Not more.'}`, vars: { best }, fields: fields(upper, lower, { [better ? 'good' : 'pair']: way(k, n) }) }
        }
        yield { at: 'end', say: `All ${n === 1 ? 'ways, just one,' : `${n} ways`} are tried. The best one brings ${num(best)}.`, vars: { best }, fields: fields(upper, lower) }
        return best
      },
      code: {
        python: `
def most_coins(upper, lower):
    n = len(upper)
    best = None
    for drop in range(n):
        total = sum(upper[:drop + 1]) + sum(lower[drop:])   #@ add
        if best is None or total > best:
            best = total                                   #@ keep
    return best                                            #@ end
`,
        js: `
function mostCoins(upper, lower) {
  const n = upper.length;
  let best = -Infinity;
  for (let drop = 0; drop < n; drop++) {
    let total = 0;
    for (let i = 0; i <= drop; i++) total += upper[i];     //@ add
    for (let i = drop; i < n; i++) total += lower[i];      //@ add
    if (total > best) best = total;                        //@ keep
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int mostCoins(int[] upper, int[] lower) {
    int n = upper.length, best = Integer.MIN_VALUE;
    for (int drop = 0; drop < n; drop++) {
      int total = 0;
      for (int i = 0; i <= drop; i++) total += upper[i];   //@ add
      for (int i = drop; i < n; i++) total += lower[i];    //@ add
      if (total > best) best = total;                      //@ keep
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int mostCoins(const vector<int>& upper, const vector<int>& lower) {
  int n = upper.size(), best = INT_MIN;
  for (int drop = 0; drop < n; drop++) {
    int total = 0;
    for (int i = 0; i <= drop; i++) total += upper[i];     //@ add
    for (int i = drop; i < n; i++) total += lower[i];      //@ add
    if (total > best) best = total;                        //@ keep
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'two-totals',
      name: 'Keep two running totals',
      time: 'O(n)', space: 'O(1)',
      cost: 'One round to add up the lower platform, and one over all fields with two small changes each. That is 200,000 steps.',
      idea: [
        'The way with the drop on the next field has nearly the same numbers: one more from above, one less from below. So do not add up anew.',
        '`above` is the sum of the upper numbers up to this field. `below` is the sum of the lower numbers from this field on. In the beginning it is the whole lower platform.',
        'On each field add the upper number to `above`, compare `above + below` with the best, and only then take the lower number out of `below`. So the field of the drop counts in both.',
      ],
      right: 'When the two totals are compared on field k, `above` holds the numbers 0 to k and `below` the numbers k to the end. That is exactly the way with the drop on k. Every field has its turn, so no way is left out.',
      use: 'Whenever a row is cut into a left and a right part, and both parts are sums.',
      views: { fields: { type: 'grid', label: 'above up to here, below from here on' } },
      *steps({ upper, lower }) {
        const n = upper.length
        let above = 0, below = sumOf(lower), best = -Infinity
        yield { at: 'begin', say: `The whole lower platform has ${num(below)}. Above nothing is collected yet.`, vars: { above, below }, fields: fields(upper, lower, { pair: upTo(n).map((c) => [1, c]) }) }
        for (let k = 0; k < n; k++) {
          above += upper[k]
          const total = above + below, better = total > best, text = `Field ${k}: ${num(above)} above, ${num(below)} below, together ${num(total)}. ${better ? 'The best so far.' : 'Not more.'}`
          best = Math.max(best, total)
          yield { at: ['up', 'keep'], say: text, vars: { above, below, best }, fields: fields(upper, lower, { now: upTo(k + 1).map((c) => [0, c]), pair: upTo(n).slice(k).map((c) => [1, c]) }) }
          below -= lower[k]
        }
        yield { at: 'end', say: `The best drop brings ${num(best)}.`, vars: { best }, fields: fields(upper, lower) }
        return best
      },
      code: {
        python: `
def most_coins(upper, lower):
    above, below = 0, sum(lower)                           #@ begin
    best = None
    for up, down in zip(upper, lower):
        above += up                                        #@ up
        if best is None or above + below > best:           #@ keep
            best = above + below
        below -= down
    return best                                            #@ end
`,
        js: `
function mostCoins(upper, lower) {
  let above = 0, below = 0, best = -Infinity;
  for (const coins of lower) below += coins;               //@ begin
  for (let i = 0; i < upper.length; i++) {
    above += upper[i];                                     //@ up
    best = Math.max(best, above + below);                  //@ keep
    below -= lower[i];
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int mostCoins(int[] upper, int[] lower) {
    int above = 0, below = 0, best = Integer.MIN_VALUE;
    for (int coins : lower) below += coins;                //@ begin
    for (int i = 0; i < upper.length; i++) {
      above += upper[i];                                   //@ up
      best = Math.max(best, above + below);                //@ keep
      below -= lower[i];
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int mostCoins(const vector<int>& upper, const vector<int>& lower) {
  int above = 0, below = 0, best = INT_MIN;
  for (int coins : lower) below += coins;                  //@ begin
  for (size_t i = 0; i < upper.size(); i++) {
    above += upper[i];                                     //@ up
    best = max(best, above + below);                       //@ keep
    below -= lower[i];
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'best-on-each-platform',
      name: 'The best result for each field of both platforms',
      time: 'O(n)', space: 'O(1)',
      cost: 'One round with two additions and one comparison for each field.',
      idea: [
        'Ask for each field: what is the most you can have when you stand here? On the upper platform there is one way only, so it is the sum up to this field.',
        'On the lower platform you come from the left, or you drop here from above. Take the larger of the two, and add the number of the field.',
        'The answer is the result for the last field below. Each field only needs its left neighbour and the one above, so two numbers are enough.',
      ],
      right: 'Whoever stands on a lower field was on the field to the left or right above it just before. For both the best result is known, and the field adds the same number in each case. On the first lower field there is no left neighbour, so you must have dropped.',
      use: 'The way of thinking for every grid. It still works when you may change more often, or when a change costs something.',
      views: { fields: { type: 'grid', label: 'coins on both platforms' }, best: { type: 'grid', label: 'most coins when you stand here' } },
      *steps({ upper, lower }) {
        const n = upper.length, a = [], b = []
        const draw = (at, say, vars, tone, marks, arrows = []) => ({ at, say, vars, fields: fields(upper, lower, tone), best: { rows: [upTo(n).map((c) => a[c] ?? ''), upTo(n).map((c) => b[c] ?? '')], top: upTo(n), left: ['upper', 'lower'], tone: marks, arrows } })
        for (let k = 0; k < n; k++) {
          const from = k ? b[k - 1] : undefined
          a.push((a[k - 1] ?? 0) + upper[k])
          const drop = from === undefined || a[k] > from
          b.push((drop ? a[k] : from) + lower[k])
          const text = k === 0 ? `Field 0: ${num(a[0])} above. Below you must have dropped here: ${num(a[0])} ${signed(lower[0])} = ${num(b[0])}.`
            : `Field ${k}: ${num(a[k - 1])} ${signed(upper[k])} = ${num(a[k])} above. Below ${drop ? 'dropping' : 'staying'} is better, ${num(a[k])} from above or ${num(from)} from the left: ${num(drop ? a[k] : from)} ${signed(lower[k])} = ${num(b[k])}.`
          yield draw(['up', 'down'], text, { above: a[k], below: b[k] }, { now: [[0, k], [1, k]] }, { now: [[0, k], [1, k]], pair: [drop ? [0, k] : [1, k - 1]] }, [[drop ? [0, k] : [1, k - 1], [1, k]]])
        }
        yield draw('end', `On the last field below you have ${num(b[n - 1])} at best.`, {}, {}, { good: [[1, n - 1]] })
        return b[n - 1]
      },
      code: {
        python: `
def most_coins(upper, lower):
    above, below = 0, float('-inf')
    for up, down in zip(upper, lower):
        above += up                                        #@ up
        below = max(below, above) + down                   #@ down
    return below                                           #@ end
`,
        js: `
function mostCoins(upper, lower) {
  let above = 0, below = -Infinity;
  for (let i = 0; i < upper.length; i++) {
    above += upper[i];                                     //@ up
    below = Math.max(below, above) + lower[i];             //@ down
  }
  return below;                                            //@ end
}
`,
        java: `
class Solution {
  static int mostCoins(int[] upper, int[] lower) {
    int above = 0, below = upper[0];
    for (int i = 0; i < upper.length; i++) {
      above += upper[i];                                   //@ up
      below = Math.max(below, above) + lower[i];           //@ down
    }
    return below;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCoins(const vector<int>& upper, const vector<int>& lower) {
  int above = 0, below = upper[0];
  for (size_t i = 0; i < upper.size(); i++) {
    above += upper[i];                                     //@ up
    below = max(below, above) + lower[i];                  //@ down
  }
  return below;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only one number at the drop',
      js: `
function mostCoins(upper, lower) {
  let above = 0, below = lower.reduce((a, b) => a + b, 0), best = -Infinity;
  for (let i = 0; i < upper.length; i++) {
    best = Math.max(best, above + below);
    above += upper[i];
    below -= lower[i];
    best = Math.max(best, above + below);
  }
  return best;
}
`,
    },
    { name: 'Begins with 0 as the best', js: wrongWith({ best: '0' }) },
    { name: 'Never drops on the last field', js: wrongWith({ last: 'Math.max(1, upper.length - 1)' }) },
    {
      name: 'Takes the better one on every field',
      js: `
function mostCoins(upper, lower) {
  const n = upper.length;
  if (n === 1) return upper[0] + lower[0];
  let total = upper[0] + lower[n - 1];
  for (let i = 1; i < n - 1; i++) total += Math.max(upper[i], lower[i]);
  return total + Math.max(lower[0], upper[n - 1]);
}
`,
    },
    {
      name: 'Drops as soon as it looks better below',
      js: `
function mostCoins(upper, lower) {
  const n = upper.length;
  let drop = 0;
  while (drop < n - 1 && upper[drop + 1] > lower[drop]) drop++;
  let total = 0;
  for (let i = 0; i <= drop; i++) total += upper[i];
  for (let i = drop; i < n; i++) total += lower[i];
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the field of the drop once', text: 'You stand on the upper field, and then on the lower one below it. Both numbers count. Change the two totals in the right order: add above, compare, and then take away below.', wrong: 'Counts only one number at the drop', shows: { upper: [4, 1], lower: [2, 3] } },
    { title: 'Beginning with 0', text: 'If all ways lose coins, the best result is negative. Begin with the first way, or with a number smaller than every possible sum.', wrong: 'Begins with 0 as the best', shows: { upper: [-2, 1], lower: [3, -5] } },
    { title: 'Stopping before the last field', text: 'You may run to the very end above and drop there. Then only the last number counts below.', wrong: 'Never drops on the last field', shows: { upper: [1, 2, 3], lower: [-4, -6, 5] } },
    { title: 'Deciding by the next number alone', text: 'A small gain below can cost a large one above that comes later. Only the sums to the left and to the right tell you where to drop.', wrong: 'Drops as soon as it looks better below', shows: { upper: [2, 1, 8], lower: [3, 1, 1] } },
  ],
  questions: [
    { q: 'How do I find the field of the drop?', a: 'Note the number of the field whenever the best result changes. With > you get the first of several equally good fields, with >= the last one.' },
    { q: 'What if I may also finish without a drop?', a: 'Then the sum of the whole upper platform is one more result. Compare it with the best one at the end.' },
    { q: 'What if I may change as often as I like, also upwards?', a: 'Then ask for each field of both platforms: the best result when I leave it to the right. It is its own number, or both numbers, plus the best result from the left. The third way needs only this small change.' },
  ],
  related: ['cheapest-way-through-a-grid', 'place-where-both-sides-are-equal'],
}

// The two totals, with one mistake in them
function wrongWith({ best = '-Infinity', last = 'upper.length' }) {
  return `
function mostCoins(upper, lower) {
  let above = 0, below = lower.reduce((a, b) => a + b, 0), best = ${best};
  const end = ${last};
  for (let i = 0; i < end; i++) {
    above += upper[i];
    best = Math.max(best, above + below);
    below -= lower[i];
  }
  return best;
}
`
}
