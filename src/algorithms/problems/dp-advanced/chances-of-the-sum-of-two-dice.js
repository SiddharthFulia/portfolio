const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const sumsOf = (red, blue) => range(0, red).map((r) => range(0, blue).map((b) => r + b + 2))
const waysOf = (red, blue) => range(2, red + blue + 1).map((sum) => Math.min(red, sum - 1) - Math.max(1, sum - blue) + 1)
const withSum = (red, blue, sum) => sumsOf(red, blue).flatMap((row, r) => row.flatMap((x, b) => (x === sum ? [[r, b]] : [])))
const THROWS = { type: 'grid', label: 'red down, blue across, in the cell the sum' }
const WAYS = { type: 'grid', label: 'how many throws give each sum' }
const board = (red, blue, tone = {}) => ({ rows: sumsOf(red, blue), left: range(1, red + 1), top: range(1, blue + 1), tone })
const line = (red, blue, counts, tone = {}) => ({ rows: [counts], top: range(2, red + blue + 1), tone })

export default {
  rank: 21009,
  title: 'Chances of the sum of two dice',
  known: ['distribution of a sum'],
  also: ['probability of two dice', 'most likely sum of two dice', 'convolution of two uniform distributions'],
  level: 'easy',
  sections: ['number-theory', 'dp-grids'],
  parts: { 'dp-advanced': 'chance', 'number-theory': 'combinatorics', 'dp-grids': 'grid-paths' },
  tags: ['probability', 'counting', 'maths'],
  topics: [],
  about: 'Two wooden dice with different numbers of sides move a token. On which field does it land most often, and how often on each?',

  task: [
    'For a board game of your own you have made two dice out of wood. The red one shows a number from 1 to `red`, the blue one a number from 1 to `blue`, and each side comes up equally often. You throw both and move a token by the two numbers together.',
    'There are `red` times `blue` different throws. Return a list of whole numbers. The first one is the sum that comes in most throws, the smallest one if several come equally often. Behind it follows for each possible sum, from the smallest to the largest, in how many throws it comes.',
  ],
  call: {
    name: 'sumsOfTwoDice',
    takes: {
      red: { type: 'int', label: 'Sides of the red die', min: 1, max: 1000, most: 5 },
      blue: { type: 'int', label: 'Sides of the blue die', min: 1, max: 1000, most: 5 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { red: 3, blue: 5 }, out: [4, 1, 2, 3, 3, 3, 2, 1], why: 'The sums go from 2 to 8. 4, 5 and 6 come in 3 of the 15 throws each, and 4 is the smallest of them. A sum of 2 needs a 1 on both dice, so there is one throw for it.' },
    { in: { red: 2, blue: 2 }, out: [3, 1, 2, 1], why: 'Red 1 with blue 2 and red 2 with blue 1 are two different throws. Both make 3.' },
    { in: { red: 1, blue: 4 }, out: [2, 1, 1, 1, 1], why: 'The red die always shows 1. So the sums 2 to 5 come equally often, and 2 is the smallest.' },
  ],
  limits: [
    { is: '1 to 1,000 sides on each die', so: 'There are at most a million throws. That is little enough to look at each one.', met: ({ red, blue }) => red === 1000 && blue === 1000 },
  ],
  hints: [
    'Draw a table with a row for each red number and a column for each blue one. What do you write into the cells?',
    'Where in this table do the cells with the same sum lie? Count how many there are for a small sum, a middle one and a large one.',
    'If you know the sum and the red number, the blue one is fixed. Which red numbers leave a blue number that is really on the die?',
  ],
  asks: {
    views: { throws: THROWS, ways: WAYS },
    *steps({ red, blue }) {
      const ways = waysOf(red, blue), best = Math.max(...ways), sums = range(2, red + blue + 1), blank = ways.map(() => '')
      yield { say: `The red die has ${red} sides, the blue one ${blue}. Each cell is one throw, all ${red * blue} equally likely.`, throws: board(red, blue), ways: line(red, blue, blank) }
      yield { say: 'The smallest sum is 2, and only red 1 with blue 1 makes it.', throws: board(red, blue, { now: withSum(red, blue, 2) }), ways: line(red, blue, blank.map((x, i) => (i ? x : ways[0])), { now: [[0, 0]] }) }
      yield { say: 'A 3 comes in two throws. Red 1 with blue 2 is another throw than red 2 with blue 1.', throws: board(red, blue, { now: withSum(red, blue, 3) }), ways: line(red, blue, blank.map((x, i) => (i > 1 ? x : ways[i])), { now: [[0, 1]] }) }
      yield { say: `Three sums come in ${best} throws each. The smallest of them is ${sums[ways.indexOf(best)]}, so the answer begins with it. Then all the counts follow.`, throws: board(red, blue, { good: withSum(red, blue, sums[ways.indexOf(best)]) }), ways: line(red, blue, ways, { pair: ways.flatMap((w, i) => (w === best && i !== ways.indexOf(best) ? [[0, i]] : [])), good: [[0, ways.indexOf(best)]] }) }
    },
  },
  hidden: [
    { name: 'One side each', in: { red: 1, blue: 1 }, breaks: 'A list that begins at sum 0 or 1. The only throw makes 2.' },
    { name: 'Equal dice', in: { red: 4, blue: 4 }, breaks: 'Counting 1 with 3 and 3 with 1 as the same throw. Then 5 comes only twice and not four times.', catches: ['Counts 1 + 3 and 3 + 1 only once'] },
    { name: 'The blue die does nothing', in: { red: 5, blue: 1 }, breaks: 'Choosing the last of several sums that come equally often. All five do here, and 2 is the smallest.', catches: ['Takes the largest of equal ones', 'Takes the sum in the middle', 'Uses the sides of the red die for both'] },
    { name: 'A small one and a large one', in: { red: 2, blue: 7 }, breaks: 'Believing that the sum in the middle is always the first of the best ones. 3 comes just as often as 5.', catches: ['Takes the sum in the middle', 'Takes the largest of equal ones', 'Counts 1 + 3 and 3 + 1 only once'] },
    { name: 'The other way round', in: { red: 7, blue: 3 }, breaks: 'Taking the sides of one die for both. Here the blue one ends at 3.', catches: ['Uses the sides of the red die for both', 'Takes the sum in the middle'] },
    { name: 'One side more', in: { red: 5, blue: 6 }, breaks: 'Code that wants one best sum. 6 and 7 come in five throws each.', catches: ['Takes the largest of equal ones'] },
    { name: 'Both dice at their largest', size: 1000, make: (r, n) => ({ red: n, blue: n }), breaks: 'A list for the sums that is too short. The largest sum is 2,000.', catches: ['Counts 1 + 3 and 3 + 1 only once'] },
    { name: 'A large die and a coin', size: 1000, make: (r, n) => ({ red: n, blue: 2 }), breaks: 'The sum in the middle. All sums from 3 to 1,001 come in two throws each.', catches: ['Takes the sum in the middle', 'Takes the largest of equal ones', 'Uses the sides of the red die for both'] },
    { name: 'Nearly the same size', size: 1000, make: (r, n) => ({ red: n - 1, blue: n }), breaks: 'Mixing up which of the two dice has more sides.', catches: ['Uses the sides of the red die for both', 'Takes the largest of equal ones'] },
  ],
  random: (r, n) => ({ red: n ?? r.int(1, 5), blue: n ?? r.int(1, 5) }),
  worst: (n) => ({ red: n, blue: n }),

  approaches: [
    {
      id: 'count-every-throw',
      name: 'Look at every throw and count its sum',
      time: 'O(r · b)', space: 'O(r + b)',
      growth: false,
      cost: 'r and b are the sides of the two dice. Each pair of sides is looked at once, with two dice of 1,000 sides that makes a million additions.',
      idea: [
        'Make a list with a counter for each sum. Then go through all red numbers, and for each of them through all blue numbers. Add the two and raise the counter of this sum by one.',
        'In the end look for the largest counter, beginning with the smallest sum. Change your mind only if a counter is really larger, then the smallest of equal ones stays.',
      ],
      right: 'Two throws are different if at least one of the dice shows another number, so the pairs of the two loops are all throws, each exactly once. Every throw raises one counter, that of its sum. And since all throws come equally often, the sum with the most throws is the likeliest one.',
      use: 'For two or three dice of any kind, also when the sides do not show 1, 2, 3 and so on. Only the list of numbers changes.',
      views: { throws: THROWS, ways: WAYS },
      *steps({ red, blue }) {
        const ways = Array(red + blue - 1).fill(0), sums = range(2, red + blue + 1)
        yield { at: 'begin', say: `The sums go from 2 to ${red + blue}. Each one gets a counter, still at 0.`, vars: {}, throws: board(red, blue), ways: line(red, blue, ways) }
        for (const r of range(1, red + 1)) {
          for (const b of range(1, blue + 1)) ways[r + b - 2]++
          yield {
            at: 'count', say: `Red shows ${r}. ${blue === 1 ? `Blue can only show 1, so the sum is ${r + 1}. It` : `With blue 1 to ${blue} the sums are ${r + 1} to ${r + blue}. Each of them`} gets one more.`,
            vars: { r }, throws: board(red, blue, { now: range(0, blue).map((b) => [r - 1, b]) }), ways: line(red, blue, [...ways], { now: range(0, blue).map((b) => [0, r + b - 1]) }),
          }
        }
        let best = 0
        for (let i = 1; i < ways.length; i++) if (ways[i] > ways[best]) best = i
        const equal = ways.flatMap((w, i) => (w === ways[best] && i !== best ? [i] : []))
        yield {
          at: ways.length > 1 ? ['first', 'look'] : 'first', say: `The largest counter is ${ways[best]}. ${equal.length ? `The sums ${spoken([best, ...equal].map((i) => sums[i]))} have it, and ${sums[best]} is the smallest.` : `Only ${sums[best]} has it.`}`,
          vars: { best: sums[best] }, throws: board(red, blue, { good: withSum(red, blue, sums[best]) }), ways: line(red, blue, ways, { pair: equal.map((i) => [0, i]), good: [[0, best]] }),
        }
        yield { at: 'end', say: `Return ${sums[best]} and behind it the ${many(ways.length, 'counter')}. Together they make ${many(red * blue, 'throw')}.`, vars: { best: sums[best] }, throws: board(red, blue), ways: line(red, blue, ways, { good: ways.map((_, i) => [0, i]) }) }
        return [sums[best], ...ways]
      },
      code: {
        python: `
def sums_of_two_dice(red, blue):
    ways = [0] * (red + blue + 1)          #@ begin
    for r in range(1, red + 1):
        for b in range(1, blue + 1):
            ways[r + b] += 1               #@ count
    best = 2                               #@ first
    for total in range(3, red + blue + 1):
        if ways[total] > ways[best]:       #@ look
            best = total
    return [best] + ways[2:]               #@ end
`,
        js: `
function sumsOfTwoDice(red, blue) {
  const ways = new Array(red + blue + 1).fill(0);   //@ begin
  for (let r = 1; r <= red; r++) {
    for (let b = 1; b <= blue; b++) ways[r + b]++;   //@ count
  }
  let best = 2;                                     //@ first
  for (let total = 3; total <= red + blue; total++) {
    if (ways[total] > ways[best]) best = total;     //@ look
  }
  return [best, ...ways.slice(2)];                  //@ end
}
`,
        java: `
class Solution {
  static int[] sumsOfTwoDice(int red, int blue) {
    int[] ways = new int[red + blue + 1];           //@ begin
    for (int r = 1; r <= red; r++) {
      for (int b = 1; b <= blue; b++) ways[r + b]++;   //@ count
    }
    int best = 2;                                   //@ first
    for (int total = 3; total <= red + blue; total++) {
      if (ways[total] > ways[best]) best = total;   //@ look
    }
    int[] answer = new int[red + blue];
    answer[0] = best;
    for (int total = 2; total <= red + blue; total++) answer[total - 1] = ways[total];
    return answer;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sumsOfTwoDice(int red, int blue) {
  vector<int> ways(red + blue + 1, 0);              //@ begin
  for (int r = 1; r <= red; r++) {
    for (int b = 1; b <= blue; b++) ways[r + b]++;   //@ count
  }
  int best = 2;                                     //@ first
  for (int total = 3; total <= red + blue; total++) {
    if (ways[total] > ways[best]) best = total;     //@ look
  }
  vector<int> answer = {best};
  answer.insert(answer.end(), ways.begin() + 2, ways.end());
  return answer;                                    //@ end
}
`,
      },
    },
    {
      id: 'from-the-smallest-to-the-largest-red',
      name: 'Ask each sum which red numbers fit',
      time: 'O(r + b)', space: 'O(1)',
      growth: false,
      cost: 'r and b are the sides of the two dice. There are r + b − 1 sums, at most 1,999, and each takes two comparisons and a subtraction. The list for the answer is not counted as space.',
      idea: [
        'Take a sum, say 6, and dice with 3 and 5 sides. If red shows 1, blue has to show 5. So each red number leaves at most one blue number, and the throws of a sum can be counted by their red numbers.',
        'The red number may not be too large, because blue shows at least 1. And it may not be too small, because blue has only so many sides. Between these two bounds every red number works.',
        'In the table these are slanted lines. They grow by one cell from sum to sum until they reach across the narrower side of the table. That happens first at the smaller number of sides plus 1, so this is the best sum.',
      ],
      right: 'For a sum the blue number is the sum minus the red one. It lies from 1 to blue exactly when the red one lies from sum − blue to sum − 1. Together with the sides of the red die, 1 to red, this leaves one unbroken row of red numbers, and its length is the count. No count can be larger than the smaller die has sides, and the sum one above this number is the first that gets there.',
      use: 'When the dice have a million sides and more, or when only one sum is asked for: then it is a single subtraction.',
      views: { throws: THROWS, ways: WAYS },
      *steps({ red, blue }) {
        const ways = [], all = red + blue - 1, best = Math.min(red, blue) + 1, part = () => range(0, all).map((i) => ways[i] ?? '')
        yield { at: 'best', say: `The smaller die has ${many(best - 1, 'side')}, so no sum comes more often than ${best - 1 === 1 ? 'once' : `${best - 1} times`}. The first that does is ${best - 1} + 1 = ${best}.`, vars: {}, throws: board(red, blue, { good: withSum(red, blue, best) }), ways: line(red, blue, part()) }
        for (const sum of range(2, red + blue + 1)) {
          const low = Math.max(1, sum - blue), high = Math.min(red, sum - 1)
          ways.push(high - low + 1)
          yield {
            at: ['low', 'high', 'count'],
            say: `Sum ${sum}: red shows at least ${low}${low > 1 ? `, else blue needs more than ${blue}` : ''}, and at most ${high}${high < red ? ', since blue shows 1 or more' : ''}. ${many(high - low + 1, 'throw')}.`,
            vars: { low, high }, throws: board(red, blue, { now: withSum(red, blue, sum) }), ways: line(red, blue, part(), { now: [[0, sum - 2]] }),
          }
        }
        yield { at: 'end', say: `Return ${best} and the counts of all sums.${all > 2 ? ' They never rise again once they have fallen.' : ''}`, vars: {}, throws: board(red, blue), ways: line(red, blue, ways, { good: ways.map((_, i) => [0, i]) }) }
        return [best, ...ways]
      },
      code: {
        python: `
def sums_of_two_dice(red, blue):
    answer = [min(red, blue) + 1]          #@ best
    for total in range(2, red + blue + 1):
        low = max(1, total - blue)         #@ low
        high = min(red, total - 1)         #@ high
        answer.append(high - low + 1)      #@ count
    return answer                          #@ end
`,
        js: `
function sumsOfTwoDice(red, blue) {
  const answer = [Math.min(red, blue) + 1];   //@ best
  for (let total = 2; total <= red + blue; total++) {
    const low = Math.max(1, total - blue);    //@ low
    const high = Math.min(red, total - 1);    //@ high
    answer.push(high - low + 1);              //@ count
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] sumsOfTwoDice(int red, int blue) {
    int[] answer = new int[red + blue];
    answer[0] = Math.min(red, blue) + 1;      //@ best
    for (int total = 2; total <= red + blue; total++) {
      int low = Math.max(1, total - blue);    //@ low
      int high = Math.min(red, total - 1);    //@ high
      answer[total - 1] = high - low + 1;     //@ count
    }
    return answer;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> sumsOfTwoDice(int red, int blue) {
  vector<int> answer = {min(red, blue) + 1};  //@ best
  for (int total = 2; total <= red + blue; total++) {
    int low = max(1, total - blue);           //@ low
    int high = min(red, total - 1);           //@ high
    answer.push_back(high - low + 1);         //@ count
  }
  return answer;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts 1 + 3 and 3 + 1 only once',
      js: `
function sumsOfTwoDice(red, blue) {
  const seen = new Set(), ways = new Array(red + blue + 1).fill(0);
  for (let r = 1; r <= red; r++) {
    for (let b = 1; b <= blue; b++) {
      const pair = Math.min(r, b) * 2000 + Math.max(r, b);
      if (!seen.has(pair)) { seen.add(pair); ways[r + b]++; }
    }
  }
  let best = 2;
  for (let total = 3; total <= red + blue; total++) if (ways[total] > ways[best]) best = total;
  return [best, ...ways.slice(2)];
}
`,
    },
    {
      name: 'Takes the sum in the middle',
      js: `
function sumsOfTwoDice(red, blue) {
  const ways = new Array(red + blue + 1).fill(0);
  for (let r = 1; r <= red; r++) for (let b = 1; b <= blue; b++) ways[r + b]++;
  return [Math.floor((red + blue + 2) / 2), ...ways.slice(2)];
}
`,
    },
    {
      name: 'Takes the largest of equal ones',
      js: `
function sumsOfTwoDice(red, blue) {
  const ways = new Array(red + blue + 1).fill(0);
  for (let r = 1; r <= red; r++) for (let b = 1; b <= blue; b++) ways[r + b]++;
  let best = 2;
  for (let total = 3; total <= red + blue; total++) if (ways[total] >= ways[best]) best = total;
  return [best, ...ways.slice(2)];
}
`,
    },
    {
      name: 'Uses the sides of the red die for both',
      js: `
function sumsOfTwoDice(red, blue) {
  const ways = new Array(2 * red + 1).fill(0);
  for (let r = 1; r <= red; r++) for (let b = 1; b <= red; b++) ways[r + b]++;
  let best = 2;
  for (let total = 3; total <= 2 * red; total++) if (ways[total] > ways[best]) best = total;
  return [best, ...ways.slice(2)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Two throws that look alike', text: 'With two dice of the same colour, 1 with 3 and 3 with 1 look the same on the table. But they come from two different throws, so this pair turns up twice as often as 2 with 2. Counting it once gives wrong chances.', wrong: 'Counts 1 + 3 and 3 + 1 only once', shows: { red: 2, blue: 3 } },
    { title: 'Trusting the middle', text: 'With two equal dice the middle sum is the only best one. With dice of different size there is a whole level stretch around the middle, and the task asks for its first sum.', wrong: 'Takes the sum in the middle', shows: { red: 4, blue: 2 } },
    { title: 'At least as large instead of larger', text: 'If you go from small to large sums and change your mind at an equal counter, you end up with the last one. Compare with `>` and the first one stays.', wrong: 'Takes the largest of equal ones', shows: { red: 2, blue: 4 } },
  ],
  questions: [
    { q: 'How do I get from the counts to chances?', a: 'Divide each count by the number of throws, `red` times `blue`. In the first example the sum 4 comes in 3 of 15 throws, so its chance is 1/5, or 20 %. The counts are exact, while decimals are often rounded.' },
    { q: 'Why does a 7 come most often with two usual dice?', a: 'Because each of the six sides of one die has a partner on the other one that makes 7. For every other sum at least one side finds no partner. So 7 comes in 6 of 36 throws.' },
    { q: 'What changes with a third die?', a: 'Take the finished counts of two dice as if they were one strange die, and add the third die to it in the same way. Die after die this is a table, and the problem about many dice is solved like that.' },
    { q: 'Does it matter whether I throw one die twice?', a: 'Not if it has the same sides. The first throw then plays the part of the red die, the second one that of the blue die. Neither knows anything about the other.' },
  ],
  related: ['ways-to-throw-a-sum', 'chance-to-stop-within-a-range', 'ways-to-reach-a-sum-with-a-die'],
}
