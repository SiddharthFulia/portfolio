const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs, word = 'and') => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}` : `${xs[0]}`)
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const groupsOf = (n) => `${n} ${n === 1 ? 'group' : 'groups'}`
const rows = (d) => (d === 1 ? 'a single file' : `rows of ${d}`)
const two = (m) => (m * (m - 1)) / 2
const COLS = 9 // columns that are drawn; for larger groups only the row lengths that some pair takes

const lengthsOf = (sizes) => [...new Set(sizes.flatMap((a, i) => sizes.slice(i + 1).map((b) => common(a, b))))].sort((a, b) => a - b)
const columnsFor = (sizes) => {
  const top = Math.max(...sizes), used = lengthsOf(sizes)
  if (top <= COLS) return range(1, top + 1)
  return used.length > COLS ? used.slice(-COLS) : used.length ? used : [1]
}
// One column for each row length, one row for each quantity
const board = (cols, lines, tone, arrows) => ({ rows: lines.map(([, values]) => cols.map((d) => values[d] ?? '')), top: cols, left: lines.map(([name]) => name), tone, ...(arrows?.length && { arrows }) })

export default {
  rank: 607,
  title: 'Pairs for each greatest common divisor',
  known: ['counting by multiples'],
  also: ['count pairs by gcd', 'gcd frequency', 'number of pairs with gcd equal to k', 'gcd table'],
  level: 'medium',
  tags: ['maths', 'counting', 'dynamic programming'],
  topics: ['sieve'],
  about: 'For every number d, say how many pairs of a list have exactly d as their greatest common divisor.',

  task: [
    'At a parade the groups march in rows. Two groups that walk together use the same row length, all rows are full, and nobody is left over. They always take the longest rows for which this works. A group of 12 and one of 8 can use rows of 1, 2 and 4, so they walk in rows of 4.',
    'You get the size of each group. For every row length `d` from 1 up to the largest group, count how many pairs of groups would walk in rows of `d`. Return these counts as a list: the first entry is for `d` = 1, the last one for the largest group.',
  ],
  call: {
    name: 'pairsByRowLength',
    takes: { sizes: { type: 'int[]', label: 'Groups', min: 1, max: 1500, least: 1, upTo: 100000, most: 8 } },
    gives: 'long[]',
  },
  examples: [
    { in: { sizes: [8, 6, 4, 8, 3] }, out: [3, 3, 1, 2, 0, 0, 0, 1], why: 'Rows of 8 suit only the two groups of 8. Rows of 4 are taken by two pairs, the 4 with each 8. The 6 walks with the 3 in rows of 3. All ten pairs are in the list once.' },
    { in: { sizes: [4, 4, 4] }, out: [0, 0, 0, 3], why: 'All groups could also walk in pairs, but rows of 4 are longer. So nothing stands under the 2.' },
    { in: { sizes: [2, 3, 5] }, out: [3, 0, 0, 0, 0], why: 'No two of them have a row length above 1 in common. They walk one behind the other.' },
    { in: { sizes: [3] }, out: [0, 0, 0], why: 'One group makes no pair, but the list still has an entry for 1, 2 and 3.' },
  ],
  limits: [
    { is: '1 to 100,000 groups', so: 'Up to 5 billion pairs, so nobody can look at each one. A single count can be that large too.' },
    { is: 'Sizes from 1 to 1,500', so: 'There are only 1,500 different sizes. Many groups must be equal, and the list of answers is short.' },
  ],
  hints: [
    'You do not have to look at pairs to know how many could walk in rows of 3. How many groups can be divided by 3?',
    'Some of these pairs could walk in longer rows as well, for example in rows of 6. Which row lengths are possible if rows of 3 work, but are not the best?',
    'Begin with the longest row length. Nothing is longer than that, so its count is right at once.',
  ],
  asks: {
    views: { sizes: { type: 'row', label: 'sizes of the groups' }, answer: { type: 'grid', label: 'pairs for each row length' } },
    *steps({ sizes }) {
      const cols = range(1, 9), full = { 1: 3, 2: 3, 3: 1, 4: 2, 5: 0, 6: 0, 7: 0, 8: 1 }
      const draw = (tone, known, cells) => ({ sizes: { cells: sizes, tone }, answer: board(cols, [['pairs', known]], cells) })
      yield { say: 'Five groups wait for the parade. Any two of them could walk together, that makes ten pairs.', ...draw({}, {}, {}) }
      yield { say: '8 and 4 could walk in rows of 1, 2 or 4. They take the longest, so this pair counts for the 4.', ...draw({ now: [0, 2] }, { 4: 1 }, { now: [[0, 3]] }) }
      yield { say: 'The 4 and the other 8 walk in rows of 4 as well. That is the second pair for the 4.', ...draw({ now: [2, 3] }, { 4: 2 }, { now: [[0, 3]] }) }
      yield { say: 'The two groups of 8 can use rows of 8. They do not count for the 4, although rows of 4 would work.', ...draw({ now: [0, 3] }, { 4: 2, 8: 1 }, { now: [[0, 7]] }) }
      yield { say: 'Put every pair under its longest row length. Return all eight counts, also those that are 0.', ...draw({}, full, { good: cols.map((d) => [0, d - 1]) }) }
    },
  },
  cases: [
    { name: 'Two groups of one', in: { sizes: [1, 1] } },
    { name: 'One size divides the next', in: { sizes: [2, 4, 8, 16] } },
    { name: 'Six is under two and three', in: { sizes: [6, 12, 18, 24, 30] } },
    { name: 'All sizes from 1 to 20', in: { sizes: range(1, 21) } },
    { name: 'A hundred equal groups', in: { sizes: range(0, 100).map(() => 10) } },
    { name: 'Only one large group', in: { sizes: [5, 40, 15, 10] } },
    { name: 'The largest sizes', in: { sizes: [1500, 1499, 750, 1500, 1125, 500, 1260] } },
  ],
  large: [1000, 10000, 100000],
  random: (r, n) => (n ? { sizes: r.list(n, () => r.int(1, 1500)) } : { sizes: r.list(r.int(2, 7), () => r.int(1, 20)) }),
  worst: (n) => ({ sizes: range(0, n).map((i) => 1500 - (i % 1500)) }),

  approaches: [
    {
      id: 'every-pair-by-itself',
      name: 'Ask every pair',
      time: 'O(n² · log V)', space: 'O(V)',
      cost: 'With n groups there are n · (n - 1) / 2 pairs. Each needs one greatest common divisor of two sizes up to V. The list of answers has V entries.',
      idea: [
        'The longest row length that suits both groups is the greatest common divisor of their sizes. Find it for each pair with Euclid’s algorithm, and add 1 in the list at this place.',
      ],
      right: 'A row length works for a group if it divides its size. So the longest one that works for both is by its definition the greatest common divisor. Each pair is asked once and leaves one mark in the list.',
      use: 'For a few thousand groups. For the 5 billion pairs of 100,000 groups it takes minutes.',
      views: { sizes: { type: 'row', label: 'sizes of the groups' }, answer: { type: 'grid', label: 'pairs for each row length' } },
      *steps({ sizes }) {
        const cols = columnsFor(sizes), count = Object.fromEntries(range(1, Math.max(...sizes) + 1).map((d) => [d, 0]))
        const draw = (tone, d, colour = 'now') => ({ sizes: { cells: sizes, tone }, answer: board(cols, [['pairs', count]], { [colour]: cols.includes(d) ? [[0, cols.indexOf(d)]] : [] }) })
        yield { at: 'start', say: sizes.length > 1 ? `${groupsOf(sizes.length)} make ${pairs(two(sizes.length))}. Every counter begins at 0.` : 'There is only one group, so there are no pairs.', vars: {}, ...draw({}) }
        for (let i = 0; i < sizes.length; i++) {
          for (let j = i + 1; j < sizes.length; j++) {
            const d = common(sizes[i], sizes[j])
            count[d]++
            yield { at: 'pair', say: `${sizes[i]} and ${sizes[j]}: the longest rows for both have ${d}${d === 1 ? ', one behind the other' : ''}. Counter ${d} goes to ${count[d]}.`, vars: { d }, ...draw({ now: [i, j] }, d) }
          }
        }
        yield { at: 'end', say: 'Every pair has left its mark. The counters are the answer.', vars: {}, ...draw({}) }
        return range(1, Math.max(...sizes) + 1).map((d) => count[d])
      },
      code: {
        python: `
from math import gcd

def pairs_by_row_length(sizes):
    count = [0] * (max(sizes) + 1)           #@ start
    for i in range(len(sizes)):
        for j in range(i + 1, len(sizes)):
            count[gcd(sizes[i], sizes[j])] += 1   #@ pair
    return count[1:]                         #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b));
  const count = new Array(top + 1).fill(0);  //@ start
  for (let i = 0; i < sizes.length; i++) {
    for (let j = i + 1; j < sizes.length; j++) {
      count[gcd(sizes[i], sizes[j])]++;      //@ pair
    }
  }
  return count.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] pairsByRowLength(int[] sizes) {
    int top = 0;
    for (int size : sizes) top = Math.max(top, size);
    long[] count = new long[top + 1];        //@ start
    for (int i = 0; i < sizes.length; i++) {
      for (int j = i + 1; j < sizes.length; j++) {
        count[gcd(sizes[i], sizes[j])]++;    //@ pair
      }
    }
    return Arrays.copyOfRange(count, 1, top + 1);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> pairsByRowLength(vector<int> sizes) {
  int top = *max_element(sizes.begin(), sizes.end());
  vector<long long> count(top + 1, 0);       //@ start
  for (size_t i = 0; i < sizes.size(); i++) {
    for (size_t j = i + 1; j < sizes.size(); j++) {
      count[gcd(sizes[i], sizes[j])]++;      //@ pair
    }
  }
  return vector<long long>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
    {
      id: 'equal-groups-together',
      name: 'Put equal groups together',
      time: 'O(n + V² · log V)', space: 'O(V)',
      cost: 'After one walk along the n groups, only pairs of different sizes are left: at most V · V / 2, however many groups there are.',
      growth: false,
      idea: [
        'All groups of 12 give the same answers, so ask only once. First count how many groups there are of each size.',
        'Then take two different sizes. With 2 groups of 12 and 3 groups of 8 there are 2 · 3 = 6 pairs, and all of them walk in rows of 4. Add 6 in one go.',
        'Do not forget the pairs of equal groups. Two groups of 12 walk in rows of 12, and with 5 groups of one size that makes 5 · 4 / 2 = 10 pairs.',
      ],
      right: 'Every pair has either two different sizes or the same size twice. In the first case it is among the products, in the second one among the equal groups, and never in both. All pairs that are added together have the same two sizes, and so the same longest rows.',
      use: 'When there are many groups but few different sizes. It is no gain if all sizes are different.',
      views: { amounts: { type: 'grid', label: 'groups of each size' }, answer: { type: 'grid', label: 'pairs for each row length' } },
      *steps({ sizes }) {
        const top = Math.max(...sizes), kinds = [...new Set(sizes)].sort((a, b) => a - b), many = Object.fromEntries(kinds.map((k) => [k, sizes.filter((s) => s === k).length]))
        const cols = columnsFor(sizes), count = Object.fromEntries(range(1, top + 1).map((d) => [d, 0]))
        const draw = (used, d) => ({ amounts: { rows: [kinds.map((k) => many[k])], top: kinds, left: ['groups'], tone: { now: used.map((k) => [0, kinds.indexOf(k)]) } }, answer: board(cols, [['pairs', count]], { now: cols.includes(d) ? [[0, cols.indexOf(d)]] : [] }) })
        yield { at: 'start', say: `${groupsOf(sizes.length)}, but only ${kinds.length} ${kinds.length === 1 ? 'size' : 'different sizes'}. Count how many groups there are of each.`, vars: {}, ...draw([]) }
        for (const [i, a] of kinds.entries()) {
          count[a] += two(many[a])
          yield { at: 'equal', say: many[a] > 1 ? `The ${many[a]} groups of ${a} make ${pairs(two(many[a]))} among themselves, all in rows of ${a}. Counter ${a} is ${count[a]}.` : `There is a single group of ${a}, so no pair of equal ones.`, vars: { a }, ...draw([a], a) }
          for (const b of kinds.slice(i + 1)) {
            const d = common(a, b), more = many[a] * many[b]
            count[d] += more
            yield { at: 'mixed', say: `${groupsOf(many[a])} of ${a} with ${many[b]} of ${b}: ${many[a]} · ${many[b]} = ${pairs(more)}. The longest rows have ${d}, so counter ${d} goes to ${count[d]}.`, vars: { a, b, d }, ...draw([a, b], d) }
          }
        }
        yield { at: 'end', say: 'Each two sizes were asked once. The counters are the answer.', vars: {}, ...draw([]) }
        return range(1, top + 1).map((d) => count[d])
      },
      code: {
        python: `
from math import gcd

def pairs_by_row_length(sizes):
    top = max(sizes)
    amount = [0] * (top + 1)                 #@ start
    for size in sizes:
        amount[size] += 1                    #@ start

    count = [0] * (top + 1)
    kinds = [size for size in range(1, top + 1) if amount[size] > 0]
    for i, a in enumerate(kinds):
        count[a] += amount[a] * (amount[a] - 1) // 2     #@ equal
        for b in kinds[i + 1:]:
            count[gcd(a, b)] += amount[a] * amount[b]    #@ mixed
    return count[1:]                         #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b));
  const amount = new Array(top + 1).fill(0); //@ start
  for (const size of sizes) amount[size]++;  //@ start

  const count = new Array(top + 1).fill(0);
  for (let a = 1; a <= top; a++) {
    if (amount[a] === 0) continue;
    count[a] += amount[a] * (amount[a] - 1) / 2;         //@ equal
    for (let b = a + 1; b <= top; b++) {
      if (amount[b] === 0) continue;
      count[gcd(a, b)] += amount[a] * amount[b];         //@ mixed
    }
  }
  return count.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long[] pairsByRowLength(int[] sizes) {
    int top = 0;
    for (int size : sizes) top = Math.max(top, size);
    long[] amount = new long[top + 1];       //@ start
    for (int size : sizes) amount[size]++;               //@ start

    long[] count = new long[top + 1];
    for (int a = 1; a <= top; a++) {
      if (amount[a] == 0) continue;
      count[a] += amount[a] * (amount[a] - 1) / 2;       //@ equal
      for (int b = a + 1; b <= top; b++) {
        if (amount[b] == 0) continue;
        count[gcd(a, b)] += amount[a] * amount[b];       //@ mixed
      }
    }
    return Arrays.copyOfRange(count, 1, top + 1);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> pairsByRowLength(vector<int> sizes) {
  int top = *max_element(sizes.begin(), sizes.end());
  vector<long long> amount(top + 1, 0);      //@ start
  for (int size : sizes) amount[size]++;                 //@ start

  vector<long long> count(top + 1, 0);
  for (int a = 1; a <= top; a++) {
    if (amount[a] == 0) continue;
    count[a] += amount[a] * (amount[a] - 1) / 2;         //@ equal
    for (int b = a + 1; b <= top; b++) {
      if (amount[b] == 0) continue;
      count[gcd(a, b)] += amount[a] * amount[b];         //@ mixed
    }
  }
  return vector<long long>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
    {
      id: 'from-the-longest-rows-down',
      name: 'From the longest rows downwards',
      time: 'O(n + V log V)', space: 'O(V)',
      cost: 'For each row length d only its multiples up to V are visited, V / d of them. For all d together that is about V · log V. No greatest common divisor is needed.',
      growth: false,
      idea: [
        'Turn the question round and ask a row length, not a pair. Rows of 3 work for every group whose size is a multiple of 3. If there are 4 such groups, 4 · 3 / 2 = 6 pairs can walk in rows of 3.',
        'But some of them take longer rows, for example of 6 or 12. These pairs belong elsewhere. If you know their counts already, take them away, and the rest is the count for the 3.',
        'So begin at the largest size and go down to 1. When the 3 has its turn, the 6, the 9 and the 12 are finished.',
      ],
      right: [
        'Why only multiples of 3? If two groups can walk in rows of 3 and also in rows of 4, they can walk in rows of 12. So the longest length is a multiple of every length that works. A pair that could use rows of 3 has its place at the 3, the 6, the 9 or a later multiple.',
        'It stands at exactly one of these. Take away all that stand further up, and those are left for which 3 is the longest. For the largest size there is nothing further up, so the counting begins with a right number and stays right.',
      ],
      use: 'The best way for many groups and for large sizes. It also works with triples: only the number of pairs from m groups has to be replaced.',
      views: { sizes: { type: 'row', label: 'sizes of the groups' }, board: { type: 'grid', label: 'filled from right to left' } },
      *steps({ sizes }) {
        const top = Math.max(...sizes), cols = columnsFor(sizes), small = top <= COLS, cut = !small && lengthsOf(sizes).length > COLS
        const can = {}, all = {}, best = {}
        const exact = (d) => sizes.reduce((n, a, i) => n + sizes.slice(i + 1).filter((b) => common(a, b) === d).length, 0)
        const draw = (tone, cells, arrows) => ({ sizes: { cells: sizes, tone }, board: board(cols, [['groups', can], ['could', all], ['longest', best]], cells, arrows) })
        yield { at: 'start', say: `Begin with the longest rows${small ? `, ${rows(top)}, and go down to 1` : `. Only ${cut ? `the ${COLS} longest` : 'lengths'} that some pair takes are drawn`}. For each length look at its multiples.`, vars: {}, ...draw({}, {}) }
        for (const d of [...cols].reverse()) {
          const c = cols.indexOf(d), hit = sizes.flatMap((s, i) => (s % d ? [] : [i])), m = hit.length
          can[d] = m
          all[d] = two(m)
          if (m < 2) {
            best[d] = 0
            yield { at: ['multiples', 'rest'], say: `${d === 1 ? 'Single file' : `Rows of ${d}`}: ${m ? 'only one group fits' : 'no group fits'}, so there is no pair.`, vars: { d, groups: m, pairs: 0 }, ...draw({ now: hit }, { now: [[0, c], [1, c], [2, c]] }) }
            continue
          }
          yield { at: 'multiples', say: `${d === 1 ? 'Everybody can walk in single file' : `Rows of ${d} work for ${listed([...new Set(hit.map((i) => sizes[i]))])}`}: ${m} groups, and ${m} · ${m - 1} / 2 = ${pairs(two(m))} could do it.`, vars: { d, groups: m, pairs: two(m) }, ...draw({ now: hit }, { now: [[0, c], [1, c]] }) }
          const above = range(2, Math.floor(top / d) + 1).map((k) => k * d).filter((x) => exact(x) > 0)
          best[d] = two(m) - above.reduce((s, x) => s + exact(x), 0)
          const seen = above.filter((x) => cols.includes(x))
          yield { at: ['longer', 'rest'], say: above.length ? `${above.length > 4 ? `At ${above.length} longer lengths stand ${two(m) - best[d]} of them` : `Longer rows are taken by ${listed(above.map((x) => `${exact(x)} (rows of ${x})`))}`}. ${two(m)} - ${two(m) - best[d]} = ${best[d]} ${best[d] === 1 ? 'pair keeps' : 'pairs keep'} the ${d}.` : `Nobody takes a longer multiple of ${d}, so ${two(m) === 1 ? 'this pair stays' : `all ${two(m)} stay`} at the ${d}.`, vars: { d, groups: m, pairs: best[d] }, ...draw({ now: hit }, { bad: seen.map((x) => [2, cols.indexOf(x)]), now: [[2, c]] }, seen.map((x) => [[2, cols.indexOf(x)], [2, c]])) }
        }
        yield { at: 'end', say: cut ? 'The shorter lengths go on in the same way. The last line is the end of the answer.' : `Every pair stands at its longest rows. The last line${small ? '' : ', with 0 for all lengths in between,'} is the answer.`, vars: {}, ...draw({}, { good: cols.map((_, c) => [2, c]) }) }
        return range(1, top + 1).map(exact)
      },
      code: {
        python: `
def pairs_by_row_length(sizes):
    top = max(sizes)
    amount = [0] * (top + 1)
    for size in sizes:
        amount[size] += 1

    count = [0] * (top + 1)                  #@ start
    for d in range(top, 0, -1):
        groups = sum(amount[d::d])           #@ multiples
        longer = sum(count[2 * d::d])        #@ longer
        count[d] = groups * (groups - 1) // 2 - longer   #@ rest
    return count[1:]                         #@ end
`,
        js: `
function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b));
  const amount = new Array(top + 1).fill(0);
  for (const size of sizes) amount[size]++;

  const count = new Array(top + 1).fill(0);  //@ start
  for (let d = top; d >= 1; d--) {
    let groups = 0, longer = 0;
    for (let m = d; m <= top; m += d) {
      groups += amount[m];                   //@ multiples
      longer += count[m];                    //@ longer
    }
    count[d] = groups * (groups - 1) / 2 - longer;   //@ rest
  }
  return count.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] pairsByRowLength(int[] sizes) {
    int top = 0;
    for (int size : sizes) top = Math.max(top, size);
    int[] amount = new int[top + 1];
    for (int size : sizes) amount[size]++;

    long[] count = new long[top + 1];        //@ start
    for (int d = top; d >= 1; d--) {
      long groups = 0, longer = 0;
      for (int m = d; m <= top; m += d) {
        groups += amount[m];                 //@ multiples
        longer += count[m];                  //@ longer
      }
      count[d] = groups * (groups - 1) / 2 - longer;   //@ rest
    }
    return Arrays.copyOfRange(count, 1, top + 1);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> pairsByRowLength(vector<int> sizes) {
  int top = *max_element(sizes.begin(), sizes.end());
  vector<int> amount(top + 1, 0);
  for (int size : sizes) amount[size]++;

  vector<long long> count(top + 1, 0);       //@ start
  for (int d = top; d >= 1; d--) {
    long long groups = 0, longer = 0;
    for (int m = d; m <= top; m += d) {
      groups += amount[m];                   //@ multiples
      longer += count[m];                    //@ longer
    }
    count[d] = groups * (groups - 1) / 2 - longer;   //@ rest
  }
  return vector<long long>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts all pairs that could walk in rows of d',
      js: `
function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b)), count = [];
  for (let d = 1; d <= top; d++) {
    const m = sizes.filter((s) => s % d === 0).length;
    count.push(m * (m - 1) / 2);
  }
  return count;
}
`,
    },
    {
      name: 'Takes away what could, not what is counted',
      js: `
function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b));
  const could = (d) => { const m = sizes.filter((s) => s % d === 0).length; return m * (m - 1) / 2; };
  const count = [];
  for (let d = 1; d <= top; d++) {
    let rest = could(d);
    for (let m = 2 * d; m <= top; m += d) rest -= could(m);
    count.push(rest);
  }
  return count;
}
`,
    },
    {
      name: 'Only takes away the double length',
      js: `
function pairsByRowLength(sizes) {
  const top = sizes.reduce((a, b) => Math.max(a, b)), count = new Array(top + 1).fill(0);
  for (let d = top; d >= 1; d--) {
    const m = sizes.filter((s) => s % d === 0).length;
    count[d] = m * (m - 1) / 2 - (2 * d <= top ? count[2 * d] : 0);
  }
  return count.slice(1);
}
`,
    },
    {
      name: 'Forgets pairs of equal groups',
      js: `
function pairsByRowLength(sizes) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const top = sizes.reduce((a, b) => Math.max(a, b)), count = new Array(top + 1).fill(0);
  sizes.forEach((a, i) => sizes.slice(i + 1).forEach((b) => { if (a !== b) count[gcd(a, b)]++; }));
  return count.slice(1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Could is not the same as longest', text: 'Two groups of 4 could walk in rows of 1, 2 or 4, but they belong only to the 4. If you count multiples and stop there, one pair is in the list several times.', wrong: 'Counts all pairs that could walk in rows of d', shows: { sizes: [4, 4] } },
    { title: 'Going upwards', text: 'If you begin with the 1, the counts for 2, 3 and 4 are not known yet. Taking away the pairs that could use them removes a pair of 4 and 4 at the 2 and at the 4.', wrong: 'Takes away what could, not what is counted', shows: { sizes: [4, 4] } },
    { title: 'Only the double length is taken away', text: 'From rows of 1 you have to take away not only the 2, but also the 3, the 4 and all others. Every multiple can be the longest length for some pair.', wrong: 'Only takes away the double length', shows: { sizes: [3, 3] } },
    { title: 'A group paired with itself', text: 'From m groups you can choose m · (m - 1) / 2 pairs. With m · m / 2 each group also walks with itself, and with m · (m - 1) each pair is there twice.' },
  ],
  questions: [
    { q: 'How do I check the list at the end?', a: 'Add up all entries. Each pair stands in exactly one place, so the sum must be n · (n - 1) / 2. With five groups that is 10.' },
    { q: 'Can I have only the pairs without a common divisor?', a: 'That is the first entry. If you need nothing else, there is a shorter way for it, which gives each divisor a sign and never looks at the other counts.' },
    { q: 'Does it work with the least common multiple too?', a: 'Not in this way, because it can be far larger than the sizes themselves. But for a fixed greatest common divisor it is the product of both sizes divided by it, so sums over all pairs can be found.' },
    { q: 'Why is one loop inside another not slow here?', a: 'The inner one jumps. For d = 1 it visits V numbers, for d = 2 half as many, for d = 3 a third. With V = 1,500 that is about 12,000 steps in all, not 2 million.' },
  ],
  related: ['pairs-without-a-common-factor', 'greatest-common-divisor', 'how-many-divisors-has-every-number', 'all-primes-up-to-n'],
}
