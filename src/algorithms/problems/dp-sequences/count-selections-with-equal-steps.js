const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (d) => String(Math.abs(d) < 1e6 ? d : `${Math.round(d / 1e6)}M`).replace('-', '−')
const circles = (n) => (n === 1 ? '1 way' : `${n} ways`)
const MOD = 1000000007
// All ways of a short row, each as a list of places.
const allWays = (row) => {
  const out = []
  const go = (way) => range(way.at(-1) + 1, row.length).forEach((k) => {
    if (row[k] - row[way.at(-1)] === row[way.at(-1)] - row[way.at(-2)]) { out.push([...way, k]); go([...way, k]) }
  })
  for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) go([i, j])
  return out
}

export default {
  rank: 19021,
  title: 'Count selections with equal steps',
  also: ['arithmetic subsequences', 'number of arithmetic subsequences', 'arithmetic slices'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Circle at least three numbers of a row so that they go up or down by the same step. How many ways are there?',

  task: [
    'A puzzle page shows a row of numbers. You circle at least three of them and read the circled ones from left to right. The circles are good if the step from one number to the next is always the same. It can go up, go down or be 0.',
    'The circled numbers need not stand next to each other. Two ways are different if they circle different places, even when the numbers read the same.',
    'Return how many good ways `row` has. The number can get huge, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'countWays',
    takes: { row: { type: 'int[]', label: 'Numbers on the page', min: -2147483648, max: 2147483647, least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { row: [9, 6, 3, 0, 3, 3] }, out: 6, why: '9, 6, 3 works with each of the three 3s. Then there are 9, 6, 3, 0 and 6, 3, 0 with the step −3, and 3, 3, 3 with the step 0.' },
    { in: { row: [4, 4, 7, 4, 4, 10] }, out: 7, why: 'Three of the four 4s can be chosen in 4 ways, and all four in 1. With the step 3 there is 4, 7, 10, once with each 4 in front of the 7.' },
    { in: { row: [5, 1, 4, 8, 2] }, out: 0, why: 'No three numbers keep the same step. Two numbers always do, but two are not enough.' },
  ],
  limits: [
    { is: 'The row has 1 to 1,000 numbers', so: 'There are half a million pairs, so you can touch each pair once. Looking at a third number for every pair makes 166 million steps, too many for Python.' },
    { is: 'The numbers fill the whole 32-bit range', so: 'The step between two of them can be twice as large. In Java and C++ take the difference in 64 bits.', met: ({ row }) => row.some((x) => Math.abs(x) > 2000000000) },
  ],
  hints: [
    'Take one good way and hide its last circle. What is left, and what must be true of the next number?',
    'To go on you need to know two things about what is left: where it ends and which step it has. So count the ways for each place and each step.',
    'If only two numbers are left, they are no good way yet, but a third one makes them good. Write pairs down as well, and count only what comes out when something grows.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the numbers on the page' }, found: { type: 'row', label: 'good ways so far', index: false } },
    *steps({ row }) {
      const draw = (say, good, found, bad = [], now = []) => ({ say, row: { cells: row, tone: { good, bad, now } }, found: { cells: [found] } })
      yield draw('Circle at least three numbers, so that the step from one to the next stays the same.', [], 0)
      yield draw('9, 6, 3 goes down by 3 each time. That is a good way.', [0, 1, 2], 1)
      yield draw('The 3 behind the 0 reads the same, but it stands at another place. It counts as well, and so does the last one.', [0, 1, 4], 3)
      yield draw('More than three are allowed: 9, 6, 3, 0.', [0, 1, 2, 3], 4)
      yield draw('You can begin later: 6, 3, 0.', [1, 2, 3], 5)
      yield draw('A step of 0 is fine too. All three 3s together are good.', [2, 4, 5], 6)
      yield draw('9 and 6 alone are only a pair. A pair never counts.', [], 6, [0, 1])
      yield draw('No other way is good. Return 6.', [], 6)
    },
  },
  hidden: [
    { name: 'One number', in: { row: [12] }, breaks: 'Reading a second number that is not there. With one or two numbers the answer is 0.' },
    { name: 'Only a pair', in: { row: [-5, 20] }, breaks: 'Counting pairs. Two numbers always have a single step, and still they are not enough.', catches: ['Counts the pairs too'] },
    { name: 'Two numbers in between', in: { row: [1, 50, 8, -3, 15] }, breaks: 'Looking only at stretches without a gap. 1, 8, 15 is good, and other numbers stand between them.', catches: ['Looks only at neighbours in the row'] },
    { name: 'The same numbers at other places', in: { row: [6, 6, 2, 2, -2] }, breaks: 'Counting each row of numbers once. 6, 2, −2 can be circled in four ways.', catches: ['Counts equal numbers once', 'Keeps only the last entry for a step'] },
    { name: 'Only upwards and only downwards', in: { row: [30, 10, 20, 20, 30, 10] }, breaks: 'Forgetting falling rows, or thinking that equal numbers make no step.', catches: ['Looks only upwards'] },
    { name: 'A step beyond 32 bits', in: { row: [-2000000000, 2000000000, 1705032704] }, breaks: 'A step in 32 bits. The first step is 4 billion, which turns into −294,967,296 there, and that is exactly the second step.', catches: ['Measures steps in 32 bits'] },
    { name: 'The two ends of the range', in: { row: [-2147483648, 2147483647, 2147483646] }, breaks: 'The widest step there is, 4,294,967,295. In 32 bits it turns into −1, and the next step really is −1.', catches: ['Measures steps in 32 bits'] },
    { name: 'Many steps beyond 32 bits', make: () => ({ row: [...Array(4).fill(-2100000000), ...Array(4).fill(2100000000), ...Array(4).fill(2005032704)] }), want: () => 15, breaks: 'The same slip at many pairs at once. Only the four equal numbers in each group are good, and each group has 5 ways.', catches: ['Measures steps in 32 bits'] },
    { name: 'Sixty equal numbers', make: () => ({ row: Array(60).fill(-7) }), want: () => 536394673, breaks: 'Following every way. There are more than a million times a million of them, and the plain number does not fit into a JavaScript number without loss.', catches: ['follow-each-way', 'Takes the remainder only at the end'] },
    { name: 'Largest size, all equal', size: 1000, make: (r, n) => ({ row: Array(n).fill(2147483647) }), want: ({ row }) => { const n = BigInt(row.length); return Number(((1n << n) - 1n - n - (n * (n - 1n)) / 2n) % 1000000007n) }, breaks: 'Any selection of three or more is good here, so the count has 300 digits. The remainder has to be taken all the way.', catches: ['follow-each-way', 'look-back-from-each-pair: python', 'Takes the remainder only at the end'] },
    { name: 'Largest size, a new step for each pair', size: 1000, make: 'worst', breaks: 'Looking at a third number for each pair. Half a million different steps also show whether your map is quick.', catches: ['follow-each-way: python'], near: ['look-back-from-each-pair: python'] },
    { name: 'Largest size, a few values', size: 1000, make: (r, n) => ({ row: r.ints(n, -6, 6) }), breaks: 'Keeping just one entry for a step. Here the same step leads to a place from a hundred others.', catches: ['follow-each-way', 'Keeps only the last entry for a step', 'Takes the remainder only at the end'], near: ['look-back-from-each-pair: python'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Mixing up where a row ends and which step it has. Steps of all sizes occur, up and down.', catches: ['follow-each-way: python', 'Looks only upwards', 'Looks only at neighbours in the row'], near: ['look-back-from-each-pair: python'] },
  ],
  random: (r, n = null) => (n ? { row: r.chance(0.5) ? r.ints(n, -400, 400) : Array.from({ length: n }, (_, i) => 3 * i + r.int(-300, 300)) } : { row: r.ints(r.int(3, 6), 0, r.pick([2, 4, 6])) }),
  worst: (n) => ({ row: range(0, n).map((i) => i * i * 7 + i) }),

  approaches: [
    {
      id: 'follow-each-way',
      name: 'Follow each way to its end',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each good way is visited on its own. If all numbers are equal, every selection is good: 20 numbers already have a million of them.',
      idea: [
        'The first two circles fix the step. From then on there is only one value that fits next.',
        'So begin with each pair and look further right for that value. Each hit is a good way, and from there you look on for the next one.',
      ],
      right: 'Each good way begins with one pair, and its other circles are found one after the other, each from the one before. So the search meets every good way once, and counts it in the moment when its last circle is set.',
      use: 'When you want to see the ways and not only count them, and there are few.',
      views: { row: { type: 'row', label: 'circled numbers' }, total: { type: 'row', label: 'good ways so far', index: false } },
      *steps({ row }) {
        const n = row.length, ways = allWays(row), pairs = (n * (n - 1)) / 2
        let count = 0, shown = 0
        const draw = (at, say, way = [], tone = 'good') => ({ at, say, vars: {}, row: { cells: row, tone: { [tone]: way } }, total: { cells: [count] } })
        yield draw([], `${n} ${n === 1 ? 'number has' : 'numbers have'} ${pairs === 1 ? '1 pair' : `${pairs || 'no'} pairs`}. ${pairs ? 'Each pair fixes a step. Look further right for the number that fits next.' : 'So there is nothing to follow.'}`)
        for (const way of ways) {
          count++
          const step = row[way[1]] - row[way[0]]
          if (shown++ < 14) yield draw('hit', `${way.length === 3 ? `${row[way[0]]} and ${row[way[1]]} have the step ${signed(step)}` : `From the ${row[way.at(-2)]} go on with the step ${signed(step)}`}, so the ${row[way.at(-1)]} fits. That is good way number ${count}.`, way)
          else if (shown === 15) yield draw('hit', `It goes on like this, ${ways.length} ways in all.`, way)
        }
        yield draw('end', `All pairs are done. ${count ? `There ${count === 1 ? 'is 1 good way' : `are ${count} good ways`}.` : 'Nothing fits, so the answer is 0.'}`)
        return count % MOD
      },
      code: {
        python: `
def count_ways(row):
    n = len(row)

    def longer(i, j):
        found = 0
        for k in range(j + 1, n):
            if row[k] - row[j] == row[j] - row[i]:
                found += 1 + longer(j, k)              #@ hit
        return found

    total = sum(longer(i, j) for j in range(n) for i in range(j))
    return total % 1_000_000_007                       #@ end
`,
        js: `
function countWays(row) {
  const n = row.length;
  function longer(i, j) {
    let found = 0;
    for (let k = j + 1; k < n; k++) {
      if (row[k] - row[j] === row[j] - row[i]) {
        found += 1 + longer(j, k);                     //@ hit
      }
    }
    return found;
  }
  let total = 0;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < j; i++) total += longer(i, j);
  }
  return total % 1000000007;                           //@ end
}
`,
        java: `
class Solution {
  static long longer(int[] row, int i, int j) {
    long found = 0, step = (long) row[j] - row[i];
    for (int k = j + 1; k < row.length; k++) {
      if ((long) row[k] - row[j] == step) {
        found += 1 + longer(row, j, k);                //@ hit
      }
    }
    return found;
  }

  static int countWays(int[] row) {
    long total = 0;
    for (int j = 0; j < row.length; j++) {
      for (int i = 0; i < j; i++) total += longer(row, i, j);
    }
    return (int) (total % 1000000007);                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long longer(const vector<int>& row, int i, int j) {
  long long found = 0, step = (long long)row[j] - row[i];
  for (int k = j + 1; k < (int)row.size(); k++) {
    if ((long long)row[k] - row[j] == step) {
      found += 1 + longer(row, j, k);                  //@ hit
    }
  }
  return found;
}

int countWays(vector<int> row) {
  long long total = 0;
  for (int j = 0; j < (int)row.size(); j++) {
    for (int i = 0; i < j; i++) total += longer(row, i, j);
  }
  return total % 1000000007;                           //@ end
}
`,
      },
    },
    {
      id: 'look-back-from-each-pair',
      name: 'Look back from each pair',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'A thousand numbers have 499,500 pairs, and each looks back over all places in front of it. That makes 166 million steps. JavaScript, Java and C++ get through, Python doesn’t.',
      idea: [
        'Don’t follow each way on its own. Put all ways together that end with the same two circles, and only count them.',
        'Take the pair i, j. A third circle k in front of it has to keep the step. Then k, i, j is good, and so is everything that ended with k, i when j is set behind it. So the pair i, j gets 1 plus the count of the pair k, i for each k that fits.',
      ],
      right: 'Hide the last circle of a good way that ends with i, j. Either the pair k, i is left, that is the 1. Or a good way is left that ends with k, i, and it was counted there. Places go from left to right, so the count of k, i is finished before i, j asks for it.',
      use: 'For rows of a few hundred numbers. It needs no map, only a square table.',
      views: { row: { type: 'row', label: 'the numbers' }, ends: { type: 'grid', label: 'good ways that end with this pair' } },
      *steps({ row }) {
        const n = row.length, ends = range(0, n).map(() => Array(n).fill('')), names = row.map(signed)
        let total = 0
        const draw = (at, say, tone = {}, cells = {}, arrows = []) => ({ at, say, vars: { total }, row: { cells: row, tone }, ends: { rows: ends.map((r) => [...r]), left: names, top: names, tone: cells, arrows } })
        yield draw('begin', 'The top names the last circle but one, the left side the last. Each field counts the good ways that end with these two.')
        for (let j = 1; j < n; j++) {
          for (let i = 0; i < j; i++) {
            const step = row[j] - row[i], fits = range(0, i).filter((k) => row[i] - row[k] === step), old = fits.reduce((s, k) => s + ends[i][k], 0)
            ends[j][i] = fits.length + old
            total += ends[j][i]
            yield draw(
              fits.length ? ['add', 'sum'] : 'sum',
              `${row[i]} and ${row[j]}, step ${signed(step)}: ${!i ? 'nothing stands in front' : `a ${signed(row[i] - step)} is needed in front, ${fits.length ? `and ${fits.length === 1 ? 'one is' : `${fits.length} are`} there. ${fits.length} new${old ? `, and ${old} that ended there ${old === 1 ? 'grows' : 'grow'}` : ''}` : 'and there is none'}`}.`,
              { now: [i, j], good: fits }, { now: [[j, i]], pair: fits.map((k) => [i, k]) }, fits.map((k) => [[i, k], [j, i]]),
            )
          }
        }
        yield draw('end', `All fields together make ${circles(total)}.`, {}, { good: range(0, n).flatMap((i) => range(i + 1, n).filter((j) => ends[j][i] > 0).map((j) => [j, i])) })
        return total % MOD
      },
      code: {
        python: `
def count_ways(row):
    MOD = 1_000_000_007
    n, total = len(row), 0
    ends = [[0] * n for _ in range(n)]                 #@ begin
    for j in range(n):
        for i in range(j):
            step = row[j] - row[i]
            for k in range(i):
                if row[i] - row[k] == step:
                    ends[j][i] += 1 + ends[i][k]       #@ add
            ends[j][i] %= MOD                          #@ sum
            total += ends[j][i]                        #@ sum
    return total % MOD                                 #@ end
`,
        js: `
function countWays(row) {
  const MOD = 1000000007, n = row.length;
  let total = 0;
  const ends = row.map(() => new Int32Array(n));       //@ begin
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < j; i++) {
      const before = row[i] - (row[j] - row[i]), older = ends[i];
      let count = 0;
      for (let k = 0; k < i; k++) {
        if (row[k] === before) count += 1 + older[k];  //@ add
      }
      ends[j][i] = count % MOD;                        //@ sum
      total += ends[j][i];                             //@ sum
    }
  }
  return total % MOD;                                  //@ end
}
`,
        java: `
class Solution {
  static int countWays(int[] row) {
    final int MOD = 1000000007;
    int n = row.length;
    long total = 0;
    long[][] ends = new long[n][n];                    //@ begin
    for (int j = 0; j < n; j++) {
      for (int i = 0; i < j; i++) {
        long before = 2L * row[i] - row[j];
        long count = 0;
        for (int k = 0; k < i; k++) {
          if (row[k] == before) count += 1 + ends[i][k];  //@ add
        }
        ends[j][i] = count % MOD;                      //@ sum
        total += ends[j][i];                           //@ sum
      }
    }
    return (int) (total % MOD);                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countWays(vector<int> row) {
  const int MOD = 1000000007;
  int n = row.size();
  long long total = 0;
  vector<vector<long long>> ends(n, vector<long long>(n, 0));  //@ begin
  for (int j = 0; j < n; j++) {
    for (int i = 0; i < j; i++) {
      long long before = 2LL * row[i] - row[j];
      long long count = 0;
      for (int k = 0; k < i; k++) {
        if (row[k] == before) count += 1 + ends[i][k];  //@ add
      }
      ends[j][i] = count % MOD;                        //@ sum
      total += ends[j][i];                             //@ sum
    }
  }
  return total % MOD;                                  //@ end
}
`,
      },
    },
    {
      id: 'map-of-steps',
      name: 'A map of steps for each place',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Each of the 499,500 pairs asks one map and writes into another. At most one entry is made for each pair.',
      idea: [
        'The pair i, j only asks: how many rows end at i with this very step? So sort them by that. Each place gets a map from a step to the number of rows that end there.',
        'Count pairs in the map as well. They are not good yet, but the next number makes them good. So everything the map of i holds for this step turns into a good way when j comes behind it.',
        'Add that number to the answer. Then write it into the map of j, and 1 more for the new pair i, j itself.',
      ],
      right: 'The entry of place j and a step counts all rows of two or more circles that end at j with this step: each is the pair i, j, or an older row ending at i with j behind it. Good ways have three or more circles, so they are exactly the older rows that grow. Each is added once, at its last two circles.',
      use: 'Here. Keep a map at each place whenever the state has a part that can take any value, like a step, a sum or a remainder.',
      views: { row: { type: 'row', label: 'the numbers' }, maps: { type: 'grid', label: 'rows of two or more that end here, for each step' } },
      *steps({ row }) {
        const n = row.length, steps = [...new Set(range(0, n).flatMap((j) => range(0, j).map((i) => row[j] - row[i])))].sort((a, b) => a - b)
        const at = new Map(steps.map((s, r) => [s, r])), maps = steps.map(() => Array(n).fill(''))
        let total = 0
        const draw = (mark, say, tone = {}, cells = {}, arrows = []) => ({ at: mark, say, vars: { total }, row: { cells: row, tone }, maps: { rows: steps.length ? maps.map((r) => [...r]) : [['']], left: steps.length ? steps.map(signed) : ['none'], top: steps.length ? row.map(signed) : [''], tone: cells, arrows } })
        yield draw('begin', 'Each column is the map of one place. It says for each step how many rows end there, pairs included.')
        for (let j = 1; j < n; j++) {
          for (let i = 0; i < j; i++) {
            const step = row[j] - row[i], r = at.get(step), older = maps[r][i] || 0
            total += older
            maps[r][j] = (maps[r][j] || 0) + older + 1
            yield draw(['ask', 'write'], `From ${row[i]} to ${row[j]} the step is ${signed(step)}. ${older ? `${older === 1 ? '1 row ends' : `${older} rows end`} there with this step, so ${older === 1 ? '1 good way is' : `${older} good ways are`} new. Write down ${older} + 1` : 'No row ends there with this step. Write down 1 for the pair'}${maps[r][j] > older + 1 ? `, now ${maps[r][j]} in all` : ''}.`, { now: [j], pair: [i] }, { now: [[r, j]], ...(older ? { good: [[r, i]] } : {}) }, older ? [[[r, i], [r, j]]] : [])
          }
        }
        yield draw('end', `Every pair is done. ${total ? `${circles(total)} in all.` : 'No row ever grew, so the answer is 0.'}`)
        return total % MOD
      },
      code: {
        python: `
def count_ways(row):
    MOD = 1_000_000_007
    total = 0
    maps = [{} for _ in row]                           #@ begin
    for j, last in enumerate(row):
        here = maps[j]
        for i in range(j):
            step = last - row[i]
            older = maps[i].get(step, 0)               #@ ask
            total += older                             #@ ask
            here[step] = (here.get(step, 0) + older + 1) % MOD  #@ write
    return total % MOD                                 #@ end
`,
        js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());               //@ begin
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = row[j] - row[i];
      const older = maps[i].get(step) ?? 0;            //@ ask
      total = (total + older) % MOD;                   //@ ask
      maps[j].set(step, ((maps[j].get(step) ?? 0) + older + 1) % MOD);  //@ write
    }
  }
  return total;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int countWays(int[] row) {
    final int MOD = 1000000007;
    long total = 0;
    List<Map<Long, Integer>> maps = new ArrayList<>();  //@ begin
    for (int j = 0; j < row.length; j++) {
      Map<Long, Integer> here = new HashMap<>();
      for (int i = 0; i < j; i++) {
        long step = (long) row[j] - row[i];
        int older = maps.get(i).getOrDefault(step, 0);  //@ ask
        total += older;                                //@ ask
        long count = (long) here.getOrDefault(step, 0) + older + 1;  //@ write
        here.put(step, (int) (count % MOD));           //@ write
      }
      maps.add(here);
    }
    return (int) (total % MOD);                        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int countWays(vector<int> row) {
  const int MOD = 1000000007;
  int n = row.size();
  long long total = 0;
  vector<unordered_map<long long, int>> maps(n);       //@ begin
  for (int j = 0; j < n; j++) {
    for (int i = 0; i < j; i++) {
      long long step = (long long)row[j] - row[i];
      auto found = maps[i].find(step);                 //@ ask
      long long older = found == maps[i].end() ? 0 : found->second;  //@ ask
      total += older;                                  //@ ask
      int& here = maps[j][step];                       //@ write
      here = (here + older + 1) % MOD;                 //@ write
    }
  }
  return total % MOD;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the pairs too',
      js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = row[j] - row[i], grown = (maps[i].get(step) ?? 0) + 1;
      total = (total + grown) % MOD;
      maps[j].set(step, ((maps[j].get(step) ?? 0) + grown) % MOD);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Looks only at neighbours in the row',
      js: `
function countWays(row) {
  let total = 0, run = 0;
  for (let i = 2; i < row.length; i++) {
    run = row[i] - row[i - 1] === row[i - 1] - row[i - 2] ? run + 1 : 0;
    total += run;
  }
  return total % 1000000007;
}
`,
    },
    {
      name: 'Counts equal numbers once',
      js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    const seen = new Set();
    for (let i = j - 1; i >= 0; i--) {
      if (seen.has(row[i])) continue;
      seen.add(row[i]);
      const step = row[j] - row[i], older = maps[i].get(step) ?? 0;
      total = (total + older) % MOD;
      maps[j].set(step, older + 1);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Keeps only the last entry for a step',
      js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = row[j] - row[i], older = maps[i].get(step) ?? 0;
      total = (total + older) % MOD;
      maps[j].set(step, (older + 1) % MOD);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Looks only upwards',
      js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = row[j] - row[i];
      if (step <= 0) continue;
      const older = maps[i].get(step) ?? 0;
      total = (total + older) % MOD;
      maps[j].set(step, ((maps[j].get(step) ?? 0) + older + 1) % MOD);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Measures steps in 32 bits',
      js: `
function countWays(row) {
  const MOD = 1000000007;
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = (row[j] - row[i]) | 0, older = maps[i].get(step) ?? 0;
      total = (total + older) % MOD;
      maps[j].set(step, ((maps[j].get(step) ?? 0) + older + 1) % MOD);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function countWays(row) {
  let total = 0;
  const maps = row.map(() => new Map());
  for (let j = 0; j < row.length; j++) {
    for (let i = 0; i < j; i++) {
      const step = row[j] - row[i], older = maps[i].get(step) ?? 0;
      total += older;
      maps[j].set(step, (maps[j].get(step) ?? 0) + older + 1);
    }
  }
  return total % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting pairs as good ways', text: 'The map holds pairs, because they can still grow. The answer may only get the rows that did grow, so add the old entry and not the new one.', wrong: 'Counts the pairs too', shows: { row: [3, 8, 13] } },
    { title: 'Writing over an entry', text: 'Equal numbers further left lead to the same place with the same step. Their counts belong together, so add to the entry and don’t replace it.', wrong: 'Keeps only the last entry for a step', shows: { row: [6, 6, 2, -2] } },
    { title: 'Taking only neighbours', text: 'Stretches without a gap are a much easier question. Here any number of uncircled ones may stand in between, so each number has to be compared with all in front of it.', wrong: 'Looks only at neighbours in the row', shows: { row: [1, 50, 8, 15] } },
    { title: 'A step in 32 bits', text: 'From −2,147,483,648 to 2,147,483,647 the step is more than 4 billion. An `int` wraps around, and two different steps can look the same. Turn one number into a `long` before you subtract.' },
    { title: 'One map for the whole row', text: 'The step alone does not say enough. 1, 4 and 9, 12 both have the step 3, but a 15 only goes behind the 12. The count has to know where its row ends.' },
  ],
  questions: [
    { q: 'Can the maps be replaced by a table?', a: 'Only when the numbers are small. With values from 0 to 500 there are 1,001 possible steps, and a table with one row for each place and one column for each step is quicker than any map. Over the whole 32-bit range there would be 8 billion columns.' },
    { q: 'Why is the map of a place finished in time?', a: 'Places go from left to right, and a pair i, j asks the map of i, which stands further left. All pairs that end at i were handled before j came up.' },
    { q: 'What if I want the longest row with equal steps?', a: 'Keep the same maps, but store a length instead of a count: the largest length that ends here with this step. Then the larger value wins, and nothing is added up.' },
    { q: 'How would I count only ways with exactly three circles?', a: 'For each middle number, count the values on its left and on its right. A value v on the left needs the value 2 · middle − v on the right, and the two counts are multiplied.' },
  ],
  related: ['longest-selection-with-fixed-step', 'triples-that-grow-by-a-factor', 'how-many-longest-rising-selections'],
}
