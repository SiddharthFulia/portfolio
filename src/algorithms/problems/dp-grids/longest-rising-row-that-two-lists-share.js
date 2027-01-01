const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const steps = (n) => (n === 1 ? '1 step' : `${n} steps`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const row = (cells, tone = {}, at) => ({ cells, tone, ...(at === undefined ? {} : { at: { x: at } }) })
// Where the longest stairs from below to place j come from, -1 when nothing lower lies before it
const below = (second, stairs, j, x = second[j]) => upTo(j).reduce((k, c) => (second[c] < x && stairs[c] > (k < 0 ? 0 : stairs[k]) ? c : k), -1)
// One longest set of stairs, as places in both rows
const oneBest = (first, second) => {
  const stairs = second.map(() => 0), from = second.map(() => null)
  first.forEach((x, i) => {
    let best = 0, last = null
    second.forEach((y, j) => {
      if (y === x && best + 1 > stairs[j]) { stairs[j] = best + 1; from[j] = { i, j, last } }
      else if (y < x && stairs[j] > best) { best = stairs[j]; last = from[j] }
    })
  })
  const way = []
  for (let p = from[stairs.indexOf(Math.max(0, ...stairs))]; p; p = p.last) way.unshift(p)
  return way
}

export default {
  rank: 20023,
  title: 'Longest rising row that two lists share',
  known: ['longest common increasing subsequence'],
  also: ['LCIS', 'common increasing subsequence', 'longest increasing subsequence of two arrays'],
  level: 'hard',
  sections: ['dp-sequences'],
  parts: { 'dp-grids': 'common-subsequence', 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-lcs', 'dp-lis'],
  about: 'Take blocks out of two rows until both show the same stairs, each block higher than the one before. How long can they be?',

  task: [
    'Two children have each put wooden blocks in a row. `first` and `second` hold the heights of the blocks, from left to right.',
    'Now blocks may be taken out of both rows, as many as you like, but the others stay in their order. In the end both rows have to show the same stairs: the same heights, and each block higher than the one on its left.',
    'Return how many blocks these stairs can have at most. A single block counts as stairs too. If the rows have no height in common, the answer is 0.',
  ],
  call: {
    name: 'longestStairs',
    takes: {
      first: { type: 'int[]', label: 'Heights in the first row', min: 1, max: 1000000, least: 1, upTo: 3000, most: 7 },
      second: { type: 'int[]', label: 'Heights in the second row', min: 1, max: 1000000, least: 1, upTo: 3000, most: 7 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: [3, 5, 8, 6, 7, 6, 2], second: [3, 6, 6, 7, 8, 5] }, out: 3, why: 'The blocks 3, 6 and 7 can stay in both rows. 3, 6, 7, 8 would be longer, but in the first row the 8 comes too early.' },
    { in: { first: [4, 2], second: [7, 5, 9] }, out: 0, why: 'No height is in both rows, so all blocks have to go.' },
    { in: { first: [5, 5, 5], second: [5, 5] }, out: 1, why: 'Two blocks of the same height are no stairs. One of them can stay.' },
  ],
  limits: [
    { is: '1 to 3,000 blocks in each row', so: 'There are 9 million pairs of a block from one row and a block from the other. Each of them may cost only a moment.' },
    { is: 'Heights from 1 to 1,000,000', so: 'The heights are only compared. How large they are makes no difference.' },
    { is: 'The same height may come several times, in both rows', so: 'Two blocks of the same height never stand in the same stairs, because every step has to go up.' },
  ],
  hints: [
    'Think of the last block of some common stairs. What has to be true for the block before it, in both rows?',
    'Suppose you know for every place in the second row the best stairs that stop exactly there. Now the first row gets one more block. Which of these numbers can change, and how?',
    'While you go through the second row for one block of height `x`, which one number about the lower blocks is enough to carry along?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first row', bars: true }, second: { type: 'row', label: 'second row', bars: true } },
    *steps({ first, second }) {
      const draw = (say, one, two) => ({ say, first: row(first, one), second: row(second, two) })
      yield draw('Two rows of blocks, drawn by their heights. In the end both have to show the same stairs.')
      yield draw('3, 6, 6 could stay in both rows. But two blocks of the same height are not stairs.', { bad: [0, 3, 5] }, { bad: [0, 1, 2] })
      yield draw('3, 6, 7, 8 are stairs in the second row. In the first row the 8 stands before the 6, so this does not work.', { bad: [2], pair: [0, 3, 4] }, { bad: [4], pair: [0, 1, 3] })
      yield draw('3, 6, 7 are in both rows in this order, and each is higher than the one before.', { good: [0, 3, 4] }, { good: [0, 1, 3] })
      yield draw('No common stairs have four steps. Return 3.', { good: [0, 3, 4] }, { good: [0, 1, 3] })
    },
  },
  hidden: [
    { name: 'One block each', in: { first: [7], second: [7] }, breaks: 'Counting only steps up from one block to the next. A single block that both rows have is an answer of 1.' },
    { name: 'The wrong common row', in: { first: [3, 6, 4], second: [6, 3, 4] }, breaks: 'Finding a longest common row first and looking for stairs in it afterwards. 6, 4 is as long as 3, 4, but it goes down.', catches: ['First the common row, then the rising one'] },
    { name: 'One against three', in: { first: [5], second: [5, 5, 5] }, breaks: 'Comparing the best with the number that was just written. The next 5 then stands on the one before it, although the first row has only one.', catches: ['Uses a block more than once'] },
    { name: 'Twins', in: { first: [2, 2], second: [2, 2] }, breaks: 'Comparing with “not higher” instead of “lower”. Two blocks of height 2 are no step.', catches: ['Lets equal heights count as a step'] },
    { name: 'The other way round', in: { first: [1, 2, 3], second: [3, 2, 1] }, breaks: 'Asking only whether a height exists in the second row. All three do, but in the opposite order.', catches: ['Forgets the order of the second row'] },
    { name: 'The lowest comes last', in: { first: [3, 6, 2], second: [2, 3, 6] }, breaks: 'Beginning with the lowest block that both rows have. Behind the 2 nothing is left of the first row.', catches: ['Always steps to the lowest next block'] },
    { name: 'The end is not the best', in: { first: [2, 4, 1], second: [2, 4, 1] }, breaks: 'Returning the number of the last block. The stairs 2, 4 end one place earlier.', catches: ['Returns the number of the last block'] },
    { name: 'Largest size, all alike', size: 3000, make: (r, n) => ({ first: Array(n).fill(1000000), second: Array(n).fill(1000000) }), want: () => 1, breaks: 'Looking back from every pair. Here all 9 million pairs have equal heights, and each would look at up to 3,000 places.', catches: ['every-choice', 'look-back', 'Lets equal heights count as a step', 'Uses a block more than once'] },
    { name: 'Largest size, two equal stairs', size: 3000, make: (r, n) => { const stairs = upTo(n).map((i) => 1 + 333 * i + r.int(0, 300)); return { first: stairs, second: stairs.slice() } }, want: ({ first }) => first.length, breaks: 'Skipping left and right again and again. Nothing has to be skipped here, but the recursion tries it all the same.', catches: ['every-choice'] },
    { name: 'Largest size, by chance', size: 3000, make: 'random', breaks: 'Two tables one after the other. What is lost in the first one, the second one cannot bring back.', catches: ['every-choice', 'First the common row, then the rising one'] },
  ],
  random: (r, n) => ({ first: r.list(n || r.int(1, 7), () => r.int(1, n || 8)), second: r.list(n || r.int(1, 7), () => r.int(1, n || 8)) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Skip left, skip right, or take both',
      time: 'O(2^(n + m))', space: 'O(n + m)', growth: false,
      cost: 'n and m are the lengths of the rows. Every block can be skipped on its own, in any order. Two rows of 15 blocks can be walked through in 155 million ways, even if they have nothing in common.',
      idea: [
        'Stand at the beginning of both rows. There are up to three things to do: skip the block in the first row, skip the one in the second row, or take both, if they are equally high and higher than the last one taken.',
        'Ask the same question for what is left after each choice, and keep the largest answer.',
      ],
      right: 'Each common stairs is a list of pairs, one block from each row with the same height. Skipping everything between these pairs and taking the pairs leads exactly to these stairs. So none of them is missed, and the condition at each pair lets nothing else through.',
      use: 'For very short rows, and to check faster solutions.',
      views: { first: { type: 'row', label: 'first row', bars: true }, second: { type: 'row', label: 'second row', bars: true } },
      *steps({ first, second }) {
        let calls = 0, best = -1
        const shots = [], go = (i, j, last, way) => {
          calls++
          if (i === first.length || j === second.length) {
            if (way.length > best) { best = way.length; shots.push([calls, way]) }
            return
          }
          go(i + 1, j, last, way)
          go(i, j + 1, last, way)
          if (first[i] === second[j] && first[i] > last) go(i + 1, j + 1, first[i], [...way, [i, j]])
        }
        go(0, 0, 0, [])
        yield { at: 'start', say: 'Begin at the left of both rows. Nothing is taken yet, so the last height is 0.', vars: {}, first: row(first), second: row(second) }
        for (const [nr, way] of shots) {
          const at = way.length ? ['take', 'over'] : ['skip', 'over'], tone = (s) => (way.length ? { now: way.map((p) => p[s]) } : {})
          yield { at, say: way.length ? `Call ${nr} reaches the end with the stairs ${way.map((p) => first[p[0]]).join(', ')}. ${way.length > 1 ? 'Longer than all before.' : 'That is a beginning.'}` : 'The first walk skips everything and ends with no stairs at all.', vars: {}, first: row(first, tone(0)), second: row(second, tone(1)) }
        }
        const way = shots.at(-1)[1]
        yield { at: 'end', say: `After ${calls} calls nothing longer has turned up. The stairs have ${steps(best)}.`, vars: {}, first: row(first, { good: way.map((p) => p[0]) }), second: row(second, { good: way.map((p) => p[1]) }) }
        return best
      },
      code: {
        python: `
def longest_stairs(first, second):
    def longest(i, j, last):
        if i == len(first) or j == len(second):
            return 0                                         #@ over
        best = max(longest(i + 1, j, last), longest(i, j + 1, last))   #@ skip
        if first[i] == second[j] and first[i] > last:
            best = max(best, 1 + longest(i + 1, j + 1, first[i]))   #@ take
        return best

    steps = longest(0, 0, 0)                                 #@ start
    return steps                                             #@ end
`,
        js: `
function longestStairs(first, second) {
  function longest(i, j, last) {
    if (i === first.length || j === second.length) return 0;   //@ over
    let best = Math.max(longest(i + 1, j, last), longest(i, j + 1, last));   //@ skip
    if (first[i] === second[j] && first[i] > last) {
      best = Math.max(best, 1 + longest(i + 1, j + 1, first[i]));   //@ take
    }
    return best;
  }
  const steps = longest(0, 0, 0);                            //@ start
  return steps;                                              //@ end
}
`,
        java: `
class Solution {
  static int longestStairs(int[] first, int[] second) {
    int steps = longest(first, second, 0, 0, 0);             //@ start
    return steps;                                            //@ end
  }

  static int longest(int[] first, int[] second, int i, int j, int last) {
    if (i == first.length || j == second.length) return 0;   //@ over
    int left = longest(first, second, i + 1, j, last);
    int best = Math.max(left, longest(first, second, i, j + 1, last));   //@ skip
    if (first[i] == second[j] && first[i] > last) {
      best = Math.max(best, 1 + longest(first, second, i + 1, j + 1, first[i]));   //@ take
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longest(const vector<int>& first, const vector<int>& second, int i, int j, int last) {
  if (i == (int)first.size() || j == (int)second.size()) return 0;   //@ over
  int left = longest(first, second, i + 1, j, last);
  int best = max(left, longest(first, second, i, j + 1, last));   //@ skip
  if (first[i] == second[j] && first[i] > last) {
    best = max(best, 1 + longest(first, second, i + 1, j + 1, first[i]));   //@ take
  }
  return best;
}

int longestStairs(const vector<int>& first, const vector<int>& second) {
  int steps = longest(first, second, 0, 0, 0);               //@ start
  return steps;                                              //@ end
}
`,
      },
    },
    {
      id: 'look-back',
      name: 'For each pair look back',
      time: 'O(n · m²)', space: 'O(m)', growth: false,
      cost: 'n and m are the lengths of the rows. Only pairs of equal height look back, and each of them over up to m places. With all heights different that is little. With 3,000 equal blocks in both rows it is 13 thousand million looks.',
      idea: [
        'Keep a number for each block of the second row: how long the best common stairs are that end at this block. At first all are 0.',
        'Bring in the blocks of the first row one by one. A new block of height `x` can only be paired with blocks of height `x` in the second row.',
        'For each of them look at all places before it that are lower. The longest stairs there get one more step.',
      ],
      right: 'After some blocks of the first row, each number is right for stairs made from these blocks only. Stairs that end with the new block have, without it, stairs that end at a lower block further left in the second row and use only earlier blocks of the first row. All such places are compared, so the longest one is found.',
      use: 'When heights are rarely equal, so that only few pairs have to look back.',
      views: { first: { type: 'row', label: 'first row', bars: true }, second: { type: 'row', label: 'second row', bars: true }, stairs: { type: 'row', label: 'longest stairs that end at each block' } },
      *steps({ first, second }) {
        const stairs = second.map(() => 0)
        const draw = (at, say, vars, i, j, k) => ({ at, say, vars, first: row(first, { now: [i], gone: upTo(first.length).slice(i + 1) }, i), second: { cells: second, tone: { ...(j === undefined ? {} : { now: [j], pair: upTo(j).filter((c) => second[c] < second[j]) }) } }, stairs: { cells: stairs.slice(), tone: { ...(j === undefined ? {} : { now: [j], pair: k < 0 ? [] : [k] }) } } })
        yield { at: 'begin', say: 'No block of the first row is in yet, so no common stairs end anywhere.', vars: {}, first: row(first), second: row(second), stairs: row(stairs.slice()) }
        for (const [i, x] of first.entries()) {
          const hits = upTo(second.length).filter((j) => second[j] === x).reverse()
          if (!hits.length) yield draw('next', `Height ${x} does not exist in the second row. Nothing changes.`, { x }, i)
          for (const j of hits) {
            const k = below(second, stairs, j), best = k < 0 ? 0 : stairs[k], grew = best + 1 > stairs[j]
            stairs[j] = Math.max(stairs[j], best + 1)
            yield draw(['pair', 'look'].slice(0, j ? 2 : 1).concat('put'), `Height ${x}: ${k < 0 ? 'no stairs end at a lower block before it, so it stands alone: 1.' : `of all lower blocks before it the ${second[k]} has the longest stairs, ${best}. One more is ${best + 1}.`}${grew ? '' : ' That is no gain.'}`, { x, best }, i, j, k)
          }
        }
        const most = Math.max(...stairs)
        yield { at: 'end', say: `The stairs may end anywhere, so the largest number counts: ${most}.`, vars: {}, first: row(first), second: row(second), stairs: row(stairs.slice(), { good: most ? [stairs.indexOf(most)] : [] }) }
        return most
      },
      code: {
        python: `
def longest_stairs(first, second):
    stairs = [0] * len(second)                               #@ begin
    for x in first:                                          #@ next
        for j in range(len(second) - 1, -1, -1):
            if second[j] == x:                               #@ pair
                best = 0
                for k in range(j):
                    if second[k] < x and stairs[k] > best:   #@ look
                        best = stairs[k]
                stairs[j] = max(stairs[j], best + 1)         #@ put
    return max(stairs)                                       #@ end
`,
        js: `
function longestStairs(first, second) {
  const stairs = new Array(second.length).fill(0);           //@ begin
  for (const x of first) {                                   //@ next
    for (let j = second.length - 1; j >= 0; j--) {
      if (second[j] === x) {                                 //@ pair
        let best = 0;
        for (let k = 0; k < j; k++) {
          if (second[k] < x && stairs[k] > best) best = stairs[k];   //@ look
        }
        stairs[j] = Math.max(stairs[j], best + 1);           //@ put
      }
    }
  }
  return Math.max(...stairs);                                //@ end
}
`,
        java: `
class Solution {
  static int longestStairs(int[] first, int[] second) {
    int[] stairs = new int[second.length];                   //@ begin
    for (int x : first) {                                    //@ next
      for (int j = second.length - 1; j >= 0; j--) {
        if (second[j] == x) {                                //@ pair
          int best = 0;
          for (int k = 0; k < j; k++) {
            if (second[k] < x && stairs[k] > best) best = stairs[k];   //@ look
          }
          stairs[j] = Math.max(stairs[j], best + 1);         //@ put
        }
      }
    }
    int most = 0;
    for (int length : stairs) most = Math.max(most, length);
    return most;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestStairs(const vector<int>& first, const vector<int>& second) {
  vector<int> stairs(second.size(), 0);                      //@ begin
  for (int x : first) {                                      //@ next
    for (int j = (int)second.size() - 1; j >= 0; j--) {
      if (second[j] == x) {                                  //@ pair
        int best = 0;
        for (int k = 0; k < j; k++) {
          if (second[k] < x && stairs[k] > best) best = stairs[k];   //@ look
        }
        stairs[j] = max(stairs[j], best + 1);                //@ put
      }
    }
  }
  return *max_element(stairs.begin(), stairs.end());         //@ end
}
`,
      },
    },
    {
      id: 'carry-the-best',
      name: 'Carry the best along',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n and m are the lengths of the rows. For each block of the first row the second one is walked through once, with one or two comparisons at each place. For 3,000 and 3,000 blocks those are 9 million places.',
      idea: [
        'Keep the same numbers as before: for each block of the second row the length of the best common stairs that end there.',
        'For one block of height `x` all lookers ask the same question: which lower block before me has the longest stairs? They only stand at different places. So walk through the second row once from left to right and carry the answer along.',
        'At a lower block compare its stairs with `best`. At a block of height `x` write down `best + 1`. Higher blocks are passed by.',
      ],
      right: 'When the walk comes to place j, `best` holds the longest stairs among all lower blocks before j, because each of them has been passed and compared. That is exactly what looking back would have found. Blocks of height `x` never change `best`, so the new block is used only once in each set of stairs.',
      use: 'The one to remember. It is no longer than the slower one, and it does not care how often heights repeat.',
      views: { first: { type: 'row', label: 'first row', bars: true }, second: { type: 'row', label: 'second row', bars: true }, stairs: { type: 'row', label: 'longest stairs that end at each block' } },
      *steps({ first, second }) {
        const stairs = second.map(() => 0)
        yield { at: 'begin', say: 'No block of the first row is in yet, so no common stairs end anywhere.', vars: {}, first: row(first), second: row(second), stairs: row(stairs.slice()) }
        for (const [i, x] of first.entries()) {
          const only = { now: [i], gone: upTo(first.length).slice(i + 1) }
          let best = 0, last = -1, used = -1
          const parts = [], lower = [], hit = []
          second.forEach((y, j) => {
            if (y === x) { stairs[j] = Math.max(stairs[j], best + 1); hit.push(j); used = last; parts.push(`${x} gets ${stairs[j]}`) }
            else if (y < x) { lower.push(j); if (stairs[j] > best) { best = stairs[j]; last = j; parts.push(`${y} brings best to ${best}`) } }
          })
          const say = hit.length ? `Walk with ${x}, best is 0: ${parts.join(', ')}${parts.at(-1).includes('gets') ? '' : ', but too late'}.` : `Walk with ${x}: no block is as high as this one, so nothing is written down.`
          yield { at: ['next', ...(lower.length ? ['lower'] : []), ...(hit.length ? ['same'] : [])], say, vars: { x, best }, first: row(first, only, i), second: row(second, { now: hit, pair: lower }), stairs: row(stairs.slice(), { now: hit, pair: used < 0 ? [] : [used] }) }
        }
        const most = Math.max(...stairs), way = oneBest(first, second)
        yield { at: 'end', say: most ? `The largest number is ${most}. One such set of stairs is ${spoken(way.map((p) => first[p.i]))}.` : 'All numbers are still 0. The rows have no height in common.', vars: {}, first: row(first, { good: way.map((p) => p.i) }), second: row(second, { good: way.map((p) => p.j) }), stairs: row(stairs.slice(), { good: most ? [stairs.indexOf(most)] : [] }) }
        return most
      },
      code: {
        python: `
def longest_stairs(first, second):
    stairs = [0] * len(second)                               #@ begin
    for x in first:
        best = 0                                             #@ next
        for j, y in enumerate(second):
            if y < x:
                if stairs[j] > best:                         #@ lower
                    best = stairs[j]
            elif y == x and best >= stairs[j]:               #@ same
                stairs[j] = best + 1
    return max(stairs)                                       #@ end
`,
        js: `
function longestStairs(first, second) {
  const stairs = new Array(second.length).fill(0);           //@ begin
  for (const x of first) {
    let best = 0;                                            //@ next
    for (let j = 0; j < second.length; j++) {
      if (second[j] < x) {
        best = Math.max(best, stairs[j]);                    //@ lower
      } else if (second[j] === x) {
        stairs[j] = Math.max(stairs[j], best + 1);           //@ same
      }
    }
  }
  return Math.max(...stairs);                                //@ end
}
`,
        java: `
class Solution {
  static int longestStairs(int[] first, int[] second) {
    int[] stairs = new int[second.length];                   //@ begin
    for (int x : first) {
      int best = 0;                                          //@ next
      for (int j = 0; j < second.length; j++) {
        if (second[j] < x) {
          best = Math.max(best, stairs[j]);                  //@ lower
        } else if (second[j] == x) {
          stairs[j] = Math.max(stairs[j], best + 1);         //@ same
        }
      }
    }
    int most = 0;
    for (int length : stairs) most = Math.max(most, length);
    return most;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestStairs(const vector<int>& first, const vector<int>& second) {
  vector<int> stairs(second.size(), 0);                      //@ begin
  for (int x : first) {
    int best = 0;                                            //@ next
    for (int j = 0; j < (int)second.size(); j++) {
      if (second[j] < x) {
        best = max(best, stairs[j]);                         //@ lower
      } else if (second[j] == x) {
        stairs[j] = max(stairs[j], best + 1);                //@ same
      }
    }
  }
  return *max_element(stairs.begin(), stairs.end());         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'First the common row, then the rising one',
      js: `
function longestStairs(first, second) {
  const n = first.length, m = second.length, same = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) same[i][j] = first[i] === second[j] ? 1 + same[i + 1][j + 1] : Math.max(same[i + 1][j], same[i][j + 1]);
  }
  const row = [], tails = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (first[i] === second[j]) { row.push(first[i]); i++; j++; }
    else if (same[i + 1][j] >= same[i][j + 1]) i++;
    else j++;
  }
  for (const x of row) {
    let k = 0;
    while (k < tails.length && tails[k] < x) k++;
    tails[k] = x;
  }
  return tails.length;
}
`,
    },
    {
      name: 'Uses a block more than once',
      js: `
function longestStairs(first, second) {
  const stairs = new Array(second.length).fill(0);
  for (const x of first) {
    let best = 0;
    for (let j = 0; j < second.length; j++) {
      if (second[j] === x) stairs[j] = Math.max(stairs[j], best + 1);
      if (second[j] <= x) best = Math.max(best, stairs[j]);
    }
  }
  return Math.max(...stairs);
}
`,
    },
    {
      name: 'Lets equal heights count as a step',
      js: `
function longestStairs(first, second) {
  const stairs = new Array(second.length).fill(0);
  for (const x of first) {
    let best = 0;
    for (let j = 0; j < second.length; j++) {
      const old = stairs[j];
      if (second[j] === x) stairs[j] = Math.max(stairs[j], best + 1);
      if (second[j] <= x) best = Math.max(best, old);
    }
  }
  return Math.max(...stairs);
}
`,
    },
    {
      name: 'Forgets the order of the second row',
      js: `
function longestStairs(first, second) {
  const there = new Set(second), tails = [];
  for (const x of first) {
    if (!there.has(x)) continue;
    let k = 0;
    while (k < tails.length && tails[k] < x) k++;
    tails[k] = x;
  }
  return tails.length;
}
`,
    },
    {
      name: 'Always steps to the lowest next block',
      js: `
function longestStairs(first, second) {
  let i = 0, j = 0, last = 0, steps = 0;
  while (true) {
    const rest = new Set(second.slice(j));
    let low = Infinity;
    for (let k = i; k < first.length; k++) if (first[k] > last && first[k] < low && rest.has(first[k])) low = first[k];
    if (low === Infinity) return steps;
    i = first.indexOf(low, i) + 1;
    j = second.indexOf(low, j) + 1;
    last = low;
    steps++;
  }
}
`,
    },
    {
      name: 'Returns the number of the last block',
      js: `
function longestStairs(first, second) {
  const stairs = new Array(second.length).fill(0);
  for (const x of first) {
    let best = 0;
    for (let j = 0; j < second.length; j++) {
      if (second[j] < x) best = Math.max(best, stairs[j]);
      else if (second[j] === x) stairs[j] = Math.max(stairs[j], best + 1);
    }
  }
  return stairs[second.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Solving two known questions one after the other', text: 'The longest common row and the longest rising row are both well known. But the longest common row may fall all the time, and then a shorter one would have given better stairs. Both rules have to hold in the same table.', wrong: 'First the common row, then the rising one', shows: { first: [4, 5, 3], second: [5, 4, 3, 5] } },
    { title: 'Letting best see the new number', text: 'If `best` is also compared at blocks of the same height, the block just written counts as a step below the next one. Only lower blocks may change `best`.', wrong: 'Uses a block more than once', shows: { first: [3], second: [3, 3] } },
    { title: 'Forgetting to set best back', text: 'For every block of the first row `best` begins again at 0. Otherwise it still holds stairs of other heights, perhaps even of higher blocks.' },
    { title: 'Returning the last number', text: 'The stairs may end at any block. So the answer is the largest number of the whole row, not the last one.', wrong: 'Returns the number of the last block', shows: { first: [1, 3], second: [1, 3, 2] } },
  ],
  questions: [
    { q: 'How do I get the stairs themselves?', a: 'Keep for each block of the second row also the place from which its `best` came. Begin at the largest number and go back from place to place. A place can be overwritten later by longer stairs, so each entry has to keep a link to the old entry, not only its place.' },
    { q: 'Why is one row of numbers enough, and not a whole table?', a: 'The full table has a row for each number of blocks taken from the first row. Each new row needs only the one before it, and `best` keeps what was there to the left. So the numbers can be changed in place.' },
    { q: 'What if equal heights were allowed next to each other?', a: 'Then `best` has to be compared at equal blocks too, but with their number from before this walk. Otherwise one block of the first row would be used several times.' },
    { q: 'Does it matter which row is the first one?', a: 'Not for the answer. The numbers are kept for the second row, so put the shorter one there to save memory. The time is the same either way.' },
    { q: 'Can it be done faster if most heights are different?', a: 'Yes. Then there are only few pairs of equal height. Go through these pairs alone and ask a tree for the longest stairs below a height, which takes about 12 steps for 3,000 heights. With many equal heights that becomes slower than the simple walk.' },
  ],
  related: ['longest-common-subsequence', 'common-letters-of-two-long-texts', 'how-often-is-a-word-hidden'],
}
