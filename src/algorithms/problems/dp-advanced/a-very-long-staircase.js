const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const DIGITS = 10000000
// ways[n] for all stairs up to n, small numbers only
const waysUp = (kinds, n) => { const ways = [1]; for (let s = 1; s <= n; s++) ways.push(add(kinds.map((kind, i) => kind * (ways[s - 1 - i] ?? 0))) % DIGITS); return ways }
const sizes = (kinds) => kinds.flatMap((kind, i) => (kind ? [i + 1] : []))
const times = (a, b) => a.map((row) => b[0].map((_, c) => add(row.map((x, m) => x * b[m][c])) % DIGITS))
const STAIRS = { type: 'row', label: 'the stairs', index: false }

export default {
  rank: 533,
  title: 'A very long staircase',
  known: ['linear recurrence', 'matrix power', 'Kitamasa method'],
  also: ['matrix exponentiation', 'n-th term of a linear recurrence', 'climbing stairs with huge n'],
  level: 'medium',
  tags: ['matrix', 'divide and conquer', 'dynamic programming', 'remainders'],
  topics: ['divide-conquer'],
  about: 'A robot climbs a staircase with up to 10¹⁵ stairs. Nobody can go through them one by one. How do you still count its ways to the top?',

  task: [
    'A robot climbs a staircase with `stairs` stairs. It knows several kinds of steps: `kinds[i]` says how many different steps go up by i + 1 stairs at once. With `kinds` = [1, 0, 1] it can go up by one stair or by three, but not by two.',
    'In how many ways can it get from the ground exactly to the top? The order of the steps counts. The number has far too many digits, so return only its last seven, as a number: the remainder after dividing by 10,000,000.',
  ],
  call: {
    name: 'waysToTheTop',
    takes: {
      kinds: { type: 'int[]', label: 'Steps over 1, 2, 3 … stairs', min: 0, max: 9, least: 1, upTo: 40, most: 4 },
      stairs: { type: 'long', label: 'Number of stairs', min: 1, max: 1000000000000000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { kinds: [1, 0, 1], stairs: 9 }, out: 19, why: '1 way with ones only, 7 with one step of three, 10 with two and 1 with three: 1 + 7 + 10 + 1.' },
    { in: { kinds: [1, 1], stairs: 8 }, out: 34, why: 'Steps over one or two stairs. There are 5 ways for 4 stairs, but 34 for 8, and not 5 · 5.' },
    { in: { kinds: [2], stairs: 5 }, out: 32, why: 'Each stair is taken with the left or the right foot: 2 · 2 · 2 · 2 · 2.' },
    { in: { kinds: [0, 1], stairs: 7 }, out: 0, why: 'Going up by two at a time, the robot never stands on stair 7.' },
  ],
  limits: [
    { is: 'stairs from 1 to 1,000,000,000,000,000', so: 'At a billion stairs per second one pass takes more than eleven days.' },
    { is: '1 to 40 entries in kinds, each from 0 to 9', so: 'Work that grows with the cube of 40 is no problem, as long as it is not done for each stair.' },
  ],
  hints: [
    'Write down the counts for the first stairs. How does each follow from the ones before it?',
    'Cut the staircase in the middle. Why is the product of the two counts too small? What would you have to know about a way when it passes the middle?',
    'If you know everything about 1,000 stairs, how much work is it to know everything about 2,000?',
  ],
  asks: {
    views: { stairs: STAIRS },
    *steps({ kinds, stairs: n }) {
      const draw = (say, path, tone = 'good') => ({ say, stairs: { cells: range(0, n + 1), tone: { [tone]: path } } })
      yield draw(`${n} stairs above the ground, which is 0. The robot goes up by ${spoken(sizes(kinds), 'or')} at a time.`, [0], 'now')
      yield draw('One way: 1, 1, 1, then three at once, then three more. It stands on the green stairs.', [0, 1, 2, 3, 6, 9])
      yield draw('The same steps in another order are another way: three, 1, three, 1, 1.', [0, 3, 4, 7, 8, 9])
      yield draw('This does not count. From stair 8 a step of three goes past the top.', [0, 1, 2, 5, 8], 'bad')
      yield draw(`In all there are ${waysUp(kinds, n)[n]} ways. That number has fewer than seven digits, so return ${waysUp(kinds, n)[n]}.`, [n])
    },
  },
  hidden: [
    { name: 'One stair', in: { kinds: [1, 1], stairs: 1 }, breaks: 'Code that climbs one stair too many.', catches: ['Climbs one stair too many'] },
    { name: 'Fewer stairs than the longest step', in: { kinds: [1, 0, 0, 1], stairs: 3 }, breaks: 'Code that climbs one stair too many.', catches: ['Climbs one stair too many'] },
    { name: 'Only one kind of step', in: { kinds: [1], stairs: 1000 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No step at all', in: { kinds: [0, 0], stairs: 6 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Several steps of the same height', in: { kinds: [2, 3], stairs: 10 }, breaks: 'Code that cuts the staircase in half and multiplies.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Climbs one stair too many'] },
    { name: 'The first count with eight digits', in: { kinds: [1, 1], stairs: 35 }, breaks: 'Code that does not count the order of the steps.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Climbs one stair too many'] },
    { name: 'More digits than a computer number', in: { kinds: [1, 2, 1], stairs: 150 }, breaks: 'Code that takes the last digits only at the end.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
    { name: 'A power of two', in: { kinds: [1, 1, 1], stairs: 1024 }, breaks: 'Code that takes the last digits only at the end, or that cuts the staircase in half and multiplies.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
    { name: 'All binary digits are 1', in: { kinds: [9, 8, 9, 9], stairs: 4095 }, breaks: 'Code that does not count the order of the steps, or that takes the last digits only at the end.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
    { name: 'Steps over up to eleven stairs', in: { kinds: [9, 7, 0, 9, 9, 8, 9, 0, 9, 9, 9], stairs: 300 }, breaks: 'Code that cuts the staircase in half and multiplies, or that does not count the order of the steps.', catches: ['Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Stair by stair” runs out of time here.', catches: ['stair-by-stair', 'Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Stair by stair” runs out of time here.', catches: ['stair-by-stair', 'Cuts the staircase in half and multiplies', 'Does not count the order of the steps', 'Takes the last digits only at the end', 'Climbs one stair too many'] },
  ],
  random: (r, n) => ({ kinds: Array.from({ length: n ? r.int(3, 40) : r.int(1, 4) }, () => r.int(0, n ? 9 : 2)), stairs: n ? r.int(Math.ceil(n * 0.7), n) : r.int(1, 10) }),
  worst: (n) => ({ kinds: Array(40).fill(9), stairs: n }),

  approaches: [
    {
      id: 'stair-by-stair',
      name: 'Stair by stair',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'n is the number of stairs, k the longest step. Each stair adds up at most k counts. A million stairs take a moment, 10¹⁵ take many months or even years.',
      growth: false,
      idea: [
        'The last step to a stair came from 1, 2 or up to k stairs below. So the number of ways to a stair is the sum of the ways to those stairs, each times the kinds of steps from there.',
        'Begin on the ground, where there is one way: to stand still. Then go up stair by stair. Only the last k counts are needed, everything older can go.',
      ],
      right: 'Two ways with different last steps are different. And each way to a stair, without its last step, is a way to one of the stairs below. So the sum counts every way exactly once. Seven digits are enough on the way, because the last digits of a sum depend only on the last digits of its parts.',
      use: 'For up to some million stairs, and whenever the rule is not the same everywhere, for example if some stairs are broken.',
      views: { stairs: STAIRS, ways: { type: 'row', label: 'ways to each stair', index: false } },
      *steps({ kinds, stairs: n }) {
        const ways = waysUp(kinds, n), shown = Array(n + 1).fill('')
        const draw = (at, say, s, from = []) => ({ at, say, vars: { stair: s }, stairs: { cells: range(0, n + 1), tone: { now: [s], pair: from } }, ways: { cells: [...shown], tone: { good: [s], pair: from } } })
        shown[0] = 1
        yield draw('start', 'On the ground there is one way: do nothing.', 0)
        for (let s = 1; s <= n; s++) {
          const from = sizes(kinds).map((d) => s - d).filter((x) => x >= 0).reverse()
          shown[s] = ways[s]
          const sum = from.map((x) => (kinds[s - x - 1] > 1 ? `${kinds[s - x - 1]} · ${ways[x]}` : `${ways[x]}`)).join(' + ')
          yield draw(['sum', 'keep'], from.length ? `The last step to stair ${s} came from ${spoken(from, 'or')}: ${from.length > 1 || sum.includes('·') ? `${sum} = ` : ''}${many(ways[s], 'way')}.` : `No step ends on stair ${s}: 0 ways.`, s, from)
        }
        yield draw('end', `${ways[n] === 1 ? 'There is 1 way' : `There are ${ways[n]} ways`} to the top. That took one sum for each stair.`, n)
        return ways[n]
      },
      code: {
        python: `
def ways_to_the_top(kinds, stairs):
    last = [1] + [0] * (len(kinds) - 1)          #@ start
    for stair in range(1, stairs + 1):
        ways = sum(kind * w for kind, w in zip(kinds, last))   #@ sum
        last = [ways % 10_000_000] + last[:-1]   #@ keep
    return last[0]                               #@ end
`,
        js: `
function waysToTheTop(kinds, stairs) {
  const last = Array(kinds.length).fill(0);
  last[0] = 1;                                   //@ start
  for (let stair = 1; stair <= stairs; stair++) {
    let ways = 0;
    for (let i = 0; i < kinds.length; i++) ways += kinds[i] * last[i];   //@ sum
    last.pop();
    last.unshift(ways % 10000000);               //@ keep
  }
  return last[0];                                //@ end
}
`,
        java: `
class Solution {
  static int waysToTheTop(int[] kinds, long stairs) {
    int k = kinds.length;
    int[] last = new int[k];
    last[0] = 1;                                 //@ start
    for (long stair = 1; stair <= stairs; stair++) {
      long ways = 0;
      for (int i = 0; i < k; i++) ways += (long) kinds[i] * last[i];   //@ sum
      for (int i = k - 1; i > 0; i--) last[i] = last[i - 1];
      last[0] = (int) (ways % 10000000);         //@ keep
    }
    return last[0];                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToTheTop(vector<int>& kinds, long long stairs) {
  int k = kinds.size();
  vector<int> last(k, 0);
  last[0] = 1;                                   //@ start
  for (long long stair = 1; stair <= stairs; stair++) {
    long long ways = 0;
    for (int i = 0; i < k; i++) ways += (long long) kinds[i] * last[i];   //@ sum
    for (int i = k - 1; i > 0; i--) last[i] = last[i - 1];
    last[0] = ways % 10000000;                   //@ keep
  }
  return last[0];                                //@ end
}
`,
      },
    },
    {
      id: 'tables-for-1-2-4-8',
      name: 'Tables for 1, 2, 4, 8 stairs',
      time: 'O(k³ · log n)', space: 'O(k²)',
      cost: 'A table has k · k entries, and each entry of the next one is a sum of k products. The number of stairs doubles each time, so 50 tables reach 10¹⁵.',
      growth: false,
      idea: [
        'Why not cut the staircase in half and multiply? With steps of 1 and 3 there are 3 ways for 4 stairs and 4 ways for 5. But 9 stairs have 19 ways and not 12. A long step can go over the cut, and then the robot never stands on it.',
        'So draw a line at the cut and note where the robot lands when it first reaches or passes it: on the line, one stair above, or up to k - 1 above. A table says for a stretch of stairs: if you begin so many above the lower line, in how many ways do you land so many above the upper one?',
        'Two stretches in a row: add up over all places in the middle, first part times second part. So the table for 2 stairs comes from the one for 1 stair, then 4, 8, 16. Put together the tables that add up to `stairs`.',
      ],
      right: 'Every way lands at exactly one place when it reaches or passes the middle line. So the ways split into k groups, and inside a group both halves can be chosen freely. That is why products and one sum are right here, and a single product was not. Each number of stairs is a sum of different powers of two, its digits in base two.',
      use: 'When k is small, up to about 100. The same tables count ways through any network with a fixed number of steps.',
      views: { stairs: { ...STAIRS, label: 'the stairs, orange is the line' }, here: { type: 'grid', label: 'ways to land on the line or above it' }, table: { type: 'grid', label: 'from so many above to so many above' } },
      *steps({ kinds, stairs: n }) {
        const k = kinds.length, up = range(0, k).map((i) => `+${i}`), ways = waysUp(kinds, n)
        let table = range(0, k).map((r) => (r ? range(0, k).map((c) => (c === r - 1 ? 1 : 0)) : [...kinds])), here = [range(0, k).map((i) => (i ? 0 : 1))], line = 0, rest = n, size = 1
        const row = (s, tone = {}) => ({ cells: range(0, n + 1), tone: { now: [s], kept: range(0, s), pair: range(s + 1, Math.min(n + 1, s + k)), ...tone } })
        const land = (tone = {}) => ({ rows: here.map((r) => [...r]), top: up, tone })
        const grid = (tone = {}) => ({ rows: table.map((r) => [...r]), top: up, left: up, tone })
        const empty = { rows: range(0, k).map(() => Array(k).fill('')), top: up, left: up }, half = n >> 1
        const draw = (at, say, more) => ({ at, say, vars: { tableFor: size, line }, ...more })
        if (half && ways[half] * ways[n - half] < ways[n]) yield draw('start', `Cut at stair ${half}? ${ways[half]} · ${ways[n - half]} = ${ways[half] * ways[n - half]} ways stand on it. But a longer step can go from below it to above it, and those are missing.`, { stairs: row(half, { kept: [], pair: [half - 1, half + 1] }), here: { ...land(), rows: [Array(k).fill('')] }, table: empty, vars: {} })
        yield draw('start', `So note where the robot lands at a line: on it (+0)${k > 1 ? ` or up to ${k - 1} above` : ''}. At the ground it stands on the line.`, { stairs: row(0), here: land({ good: [[0, 0]] }), table: empty })
        yield draw('one', `Table for 1 stair. From +0 a step of ${sizes(kinds).length ? spoken(sizes(kinds), 'or') : 'any size'} ${sizes(kinds).length ? `lands at ${spoken(sizes(kinds).map((d) => `+${d - 1}`), 'or')}, counted from the next line` : 'does not exist'}.${k > 1 ? ' If it is above the line already, it does nothing: +1 becomes +0.' : ''}`, { table: grid({ good: sizes(kinds).map((d) => [0, d - 1]), pair: range(1, k).map((r) => [r, r - 1]) }) })
        while (rest > 0) {
          if (rest % 2) {
            here = times(here, table); line += size
            yield draw('walk', `${line === size ? 'Go up' : 'Go on'} by ${many(size, 'stair')} with this table: now the line is stair ${line}, and ${many(here[0][0], 'way')} ${here[0][0] === 1 ? 'lands' : 'land'} on it.`, { stairs: row(line), here: land({ good: here[0].flatMap((x, i) => (x ? [[0, i]] : [])) }), table: grid() })
          }
          rest = Math.floor(rest / 2)
          if (!rest) break
          const next = times(table, table)
          yield draw('double', `Two times ${many(size, 'stair')}. From +0 to +0 over every place in the middle: ${range(0, k).map((m) => `${table[0][m]} · ${table[m][0]}`).join(' + ')} = ${next[0][0]}.`, { table: grid({ pair: range(0, k).map((m) => [0, m]), good: range(k > 1 ? 1 : 0, k).map((m) => [m, 0]), now: [[0, 0]] }) })
          table = next; size *= 2
          yield draw('double', `All entries together are the table for ${size} stairs. From line to line: ${many(table[0][0], 'way')}.${rest % 2 ? '' : ' It is only a step on the way to the next one.'}`, { table: grid({ now: [[0, 0]] }) })
        }
        yield draw('end', `Stair ${n} is reached. ${many(here[0][0], 'way')} ${here[0][0] === 1 ? 'lands' : 'land'} exactly on it.`, { here: land({ good: [[0, 0]] }) })
        return here[0][0]
      },
      code: {
        python: `
def ways_to_the_top(kinds, stairs):
    k = len(kinds)

    def join(first, second):
        turned = list(zip(*second))
        return [[sum(a * b for a, b in zip(row, col)) % 10_000_000 for col in turned]
                for row in first]

    table = [list(kinds)]                        #@ one
    for above in range(1, k):
        table.append([int(c == above - 1) for c in range(k)])
    here = [[1] + [0] * (k - 1)]                 #@ start
    while stairs > 0:
        if stairs % 2 == 1:
            here = join(here, table)             #@ walk
        table = join(table, table)               #@ double
        stairs //= 2
    return here[0][0]                            #@ end
`,
        js: `
function join(first, second) {
  return first.map((row) => second[0].map((_, c) => {
    let sum = 0;
    for (let m = 0; m < row.length; m++) sum += row[m] * second[m][c];
    return sum % 10000000;
  }));
}

function waysToTheTop(kinds, stairs) {
  const k = kinds.length;
  let table = [[...kinds]];                      //@ one
  for (let above = 1; above < k; above++) {
    table.push(kinds.map((_, c) => (c === above - 1 ? 1 : 0)));
  }
  let here = [kinds.map((_, i) => (i === 0 ? 1 : 0))];   //@ start
  while (stairs > 0) {
    if (stairs % 2 === 1) here = join(here, table);   //@ walk
    table = join(table, table);                  //@ double
    stairs = Math.floor(stairs / 2);
  }
  return here[0][0];                             //@ end
}
`,
        java: `
class Solution {
  static long[][] join(long[][] first, long[][] second) {
    int k = second.length;
    long[][] both = new long[first.length][k];
    for (int r = 0; r < first.length; r++) {
      for (int c = 0; c < k; c++) {
        for (int m = 0; m < k; m++) both[r][c] += first[r][m] * second[m][c];
        both[r][c] %= 10000000;
      }
    }
    return both;
  }

  static int waysToTheTop(int[] kinds, long stairs) {
    int k = kinds.length;
    long[][] table = new long[k][k], here = new long[1][k];
    for (int i = 0; i < k; i++) table[0][i] = kinds[i];   //@ one
    for (int above = 1; above < k; above++) table[above][above - 1] = 1;
    here[0][0] = 1;                              //@ start
    while (stairs > 0) {
      if (stairs % 2 == 1) here = join(here, table);   //@ walk
      table = join(table, table);                //@ double
      stairs /= 2;
    }
    return (int) here[0][0];                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;
using Table = vector<vector<long long>>;

Table join(const Table& first, const Table& second) {
  int k = second.size();
  Table both(first.size(), vector<long long>(k, 0));
  for (int r = 0; r < (int) first.size(); r++) {
    for (int c = 0; c < k; c++) {
      for (int m = 0; m < k; m++) both[r][c] += first[r][m] * second[m][c];
      both[r][c] %= 10000000;
    }
  }
  return both;
}

int waysToTheTop(vector<int>& kinds, long long stairs) {
  int k = kinds.size();
  Table table(k, vector<long long>(k, 0)), here(1, vector<long long>(k, 0));
  for (int i = 0; i < k; i++) table[0][i] = kinds[i];   //@ one
  for (int above = 1; above < k; above++) table[above][above - 1] = 1;
  here[0][0] = 1;                                //@ start
  while (stairs > 0) {
    if (stairs % 2 == 1) here = join(here, table);   //@ walk
    table = join(table, table);                  //@ double
    stairs /= 2;
  }
  return here[0][0];                             //@ end
}
`,
      },
    },
    {
      id: 'push-tokens-down',
      name: 'Push tokens down to the first stairs',
      time: 'O(k² · log n)', space: 'O(k)',
      cost: 'One row of 2 · k numbers instead of a table. Doubling makes k · k products, and pushing down needs as many again. For k = 40 that is about 20 times less than with tables.',
      growth: false,
      idea: [
        'Put a token on a stair and say it is worth the number of ways to it. With steps of 1 and 3 the ways to stair 9 are those to 8 and to 6 together. So you may swap a token on 9 for one on 8 and one on 6. The worth stays the same.',
        'Swap from the top until only stairs 0 to k - 1 have tokens. Their counts are small and known. But going down stair by stair would again take n swaps, so double instead.',
        'The tokens for stair m say how m is made of the first stairs. The rule is the same everywhere, so 2 · m is made in the same way of the stairs m, m + 1, m + 2. Swap each of these too: tokens on i and on j together give a token on i + j. That reaches at most stair 2k - 2, and from there it is a short way down.',
      ],
      right: 'A swap uses only the rule “the ways to a stair are the sum over its last steps”, so it never changes the worth. The rule holds for every stair from k on, wherever you begin to count. This is why the picture for m may be moved up by m, and why products of tokens on i and j belong to i + j.',
      use: 'When the longest step is large, some hundred stairs, or when there are many staircases with the same rule. It works for every row in which each number is a fixed mix of the last k. In JavaScript take the remainder more often from about 90 stairs on.',
      views: { digits: { type: 'row', label: 'number of stairs in base two', index: false }, pairs: { type: 'grid', label: 'tokens times tokens: i and j go to i + j' }, tokens: { type: 'grid', label: 'tokens on each stair' } },
      *steps({ kinds, stairs: n }) {
        const k = kinds.length, digits = n.toString(2), first = waysUp(kinds, k - 1), wide = 2 * k
        const zero = () => Array(wide).fill(0), names = range(0, k)
        let tokens = zero(), m = 0
        tokens[0] = 1
        const row = (list, tone = {}) => ({ rows: [list.map((x) => x || ''), range(0, wide).map((s) => (s < k ? first[s] : ''))], top: range(0, wide), left: ['tokens', 'ways'], tone })
        const none = { rows: names.map(() => Array(k).fill('')), top: names, left: names }
        const push = (list, s) => { const next = [...list]; next[s] = 0; kinds.forEach((kind, i) => { next[s - 1 - i] = (next[s - 1 - i] + kind * list[s]) % DIGITS }); return next }
        const lands = (s) => sizes(kinds).map((d) => s - d)
        const become = (count, s) => spoken(lands(s).map((x) => `${count * kinds[s - 1 - x]} on stair ${x}`))
        const bit = (i) => ({ cells: digits, tone: i < 0 ? {} : { now: [i], kept: range(0, i) } })
        // Without new pairs the last ones stay in the picture
        const draw = (at, say, i, list, tone, pairs) => ({ at, say, vars: { 'stair so far': m }, digits: bit(i), ...(pairs && { pairs }), tokens: row(list, tone) })
        const lone = zero(); lone[k] = 1
        yield draw('first', `Stairs 0 to ${k - 1} are known: ${spoken(first)} ways. A token on stair ${k} is worth the ways to stair ${k}.`, -1, lone, { now: [[0, k]], kept: names.map((s) => [1, s]) }, none)
        yield draw('push', `${lands(k).length ? `The last step to ${k} came from ${spoken(lands(k), 'or')}. So the token becomes ${become(1, k)}` : 'No step leads there, so the token is worth nothing'}. The worth is the same.`, -1, push(lone, k), { good: lands(k).map((s) => [0, s]) })
        yield draw('start', `Now for ${n} stairs, digit by digit in base two. Begin with stair 0: one token on 0.`, -1, tokens, { good: [[0, 0]] })
        for (const [i, digit] of [...digits].entries()) {
          const one = Number(digit), old = m, list = zero()
          const pairs = { rows: names.map((a) => names.map((b) => tokens[a] * tokens[b] || '')), top: names, left: names, tone: { good: names.flatMap((a) => names.filter((b) => tokens[a] && tokens[b]).map((b) => [a, b])) } }
          for (const a of names) for (const b of names) list[a + b + one] = (list[a + b + one] + tokens[a] * tokens[b]) % DIGITS
          m = 2 * old + one
          const used = names.filter((s) => tokens[s])
          yield draw('double', `The digit is ${digit}: go from stair ${old} to 2 · ${old}${one ? ' + 1' : ''} = ${m}. ${used.length ? `Tokens on i and j give a token on i + j${one ? ' + 1' : ''}.` : 'There are no tokens left.'}`, i, list, { good: range(0, wide).filter((s) => list[s]).map((s) => [0, s]) }, pairs)
          tokens = list
          for (let s = wide - 1; s >= k; s--) {
            if (!tokens[s]) continue
            const count = tokens[s], to = lands(s)
            tokens = push(tokens, s)
            yield draw('push', `Stair ${s} is above the first ${k}. ${to.length ? `${count === 1 ? 'Its token becomes' : `Its ${count} tokens become`} ${become(count, s)}.` : 'No step leads there. Drop its tokens.'}`, i, tokens, { gone: [[0, s]], good: to.map((x) => [0, x]) })
          }
        }
        const answer = add(names.map((s) => tokens[s] * first[s])) % DIGITS
        yield draw('end', `Only the first ${k} stairs have tokens. Tokens times ways: ${names.map((s) => `${tokens[s]} · ${first[s]}`).join(' + ')} = ${answer}.`, -1, tokens, { good: names.flatMap((s) => [[0, s], [1, s]]) })
        return answer
      },
      code: {
        python: `
def ways_to_the_top(kinds, stairs):
    k = len(kinds)
    first = [1]                                  #@ first
    while len(first) < k:
        ways = sum(kinds[i] * first[-1 - i] for i in range(len(first)))
        first.append(ways % 10_000_000)
    tokens = [1] + [0] * (k - 1)                 #@ start
    for digit in bin(stairs)[2:]:
        wide = [0] * (2 * k)
        for i, a in enumerate(tokens):
            for j, b in enumerate(tokens):
                wide[i + j + int(digit)] += a * b   #@ double
        for stair in range(2 * k - 1, k - 1, -1):
            here = wide[stair] % 10_000_000
            for i, kind in enumerate(kinds):
                wide[stair - 1 - i] += here * kind   #@ push
        tokens = [count % 10_000_000 for count in wide[:k]]
    return sum(a * b for a, b in zip(tokens, first)) % 10_000_000   #@ end
`,
        js: `
function waysToTheTop(kinds, stairs) {
  const k = kinds.length, first = [1];           //@ first
  while (first.length < k) {
    let ways = 0;
    for (let i = 0; i < first.length; i++) ways += kinds[i] * first[first.length - 1 - i];
    first.push(ways % 10000000);
  }
  let tokens = kinds.map((_, i) => (i === 0 ? 1 : 0));   //@ start
  for (const digit of stairs.toString(2)) {
    const wide = Array(2 * k).fill(0), one = Number(digit);
    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k; j++) wide[i + j + one] += tokens[i] * tokens[j];   //@ double
    }
    for (let stair = 2 * k - 1; stair >= k; stair--) {
      const here = wide[stair] % 10000000;
      for (let i = 0; i < k; i++) wide[stair - 1 - i] += here * kinds[i];   //@ push
    }
    tokens = wide.slice(0, k).map((count) => count % 10000000);
  }
  let sum = 0;
  for (let i = 0; i < k; i++) sum += tokens[i] * first[i];
  return sum % 10000000;                         //@ end
}
`,
        java: `
class Solution {
  static int waysToTheTop(int[] kinds, long stairs) {
    int k = kinds.length;
    long[] first = new long[k], tokens = new long[k];
    first[0] = 1;                                //@ first
    for (int s = 1; s < k; s++) {
      for (int i = 0; i < s; i++) first[s] += kinds[i] * first[s - 1 - i];
      first[s] %= 10000000;
    }
    tokens[0] = 1;                               //@ start
    for (char digit : Long.toBinaryString(stairs).toCharArray()) {
      long[] wide = new long[2 * k];
      int one = digit - '0';
      for (int i = 0; i < k; i++) {
        for (int j = 0; j < k; j++) wide[i + j + one] += tokens[i] * tokens[j];   //@ double
      }
      for (int stair = 2 * k - 1; stair >= k; stair--) {
        long here = wide[stair] % 10000000;
        for (int i = 0; i < k; i++) wide[stair - 1 - i] += here * kinds[i];   //@ push
      }
      for (int i = 0; i < k; i++) tokens[i] = wide[i] % 10000000;
    }
    long sum = 0;
    for (int i = 0; i < k; i++) sum += tokens[i] * first[i];
    return (int) (sum % 10000000);               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToTheTop(vector<int>& kinds, long long stairs) {
  int k = kinds.size(), top = 0;
  vector<long long> first(k, 0), tokens(k, 0);
  first[0] = 1;                                  //@ first
  for (int s = 1; s < k; s++) {
    for (int i = 0; i < s; i++) first[s] += kinds[i] * first[s - 1 - i];
    first[s] %= 10000000;
  }
  tokens[0] = 1;                                 //@ start
  while (stairs >> (top + 1) > 0) top++;
  for (int place = top; place >= 0; place--) {
    vector<long long> wide(2 * k, 0);
    int one = stairs >> place & 1;
    for (int i = 0; i < k; i++) {
      for (int j = 0; j < k; j++) wide[i + j + one] += tokens[i] * tokens[j];   //@ double
    }
    for (int stair = 2 * k - 1; stair >= k; stair--) {
      long long here = wide[stair] % 10000000;
      for (int i = 0; i < k; i++) wide[stair - 1 - i] += here * kinds[i];   //@ push
    }
    for (int i = 0; i < k; i++) tokens[i] = wide[i] % 10000000;
  }
  long long sum = 0;
  for (int i = 0; i < k; i++) sum += tokens[i] * first[i];
  return sum % 10000000;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts the staircase in half and multiplies',
      js: `
function waysToTheTop(kinds, stairs) {
  const known = new Map([[0, 1]]);
  const small = (n) => { const w = [1]; for (let s = 1; s <= n; s++) w.push(kinds.reduce((a, kind, i) => a + kind * (w[s - 1 - i] ?? 0), 0) % 10000000); return w[n]; };
  const ways = (n) => {
    if (known.has(n)) return known.get(n);
    const half = Math.floor(n / 2), value = n < 6 ? small(n) : ways(half) * ways(n - half) % 10000000;
    known.set(n, value);
    return value;
  };
  return ways(stairs);
}
`,
    },
    {
      name: 'Does not count the order of the steps',
      js: `
function waysToTheTop(kinds, stairs) {
  const n = Math.min(stairs, 200000), ways = Array(n + 1).fill(0);
  ways[0] = 1;
  kinds.forEach((kind, i) => {
    for (let one = 0; one < kind; one++) for (let s = i + 1; s <= n; s++) ways[s] = (ways[s] + ways[s - 1 - i]) % 10000000;
  });
  return ways[n];
}
`,
    },
    {
      name: 'Takes the last digits only at the end',
      js: `
function waysToTheTop(kinds, stairs) {
  const last = kinds.map((_, i) => (i ? 0 : 1));
  for (let s = 0; s < Math.min(stairs, 200000); s++) {
    let ways = 0;
    kinds.forEach((kind, i) => { ways += kind * last[i]; });
    last.pop();
    last.unshift(ways);
  }
  return last[0] === Infinity || Number.isNaN(last[0]) ? 0 : last[0] % 10000000;
}
`,
    },
    {
      name: 'Climbs one stair too many',
      js: `
function waysToTheTop(kinds, stairs) {
  const k = kinds.length;
  const join = (a, b) => a.map((row) => b[0].map((_, c) => row.reduce((s, x, m) => s + x * b[m][c], 0) % 10000000));
  let table = kinds.map((_, r) => kinds.map((kind, c) => (r ? Number(c === r - 1) : kind))), here = [[...kinds]], rest = stairs;
  while (rest > 0) {
    if (rest % 2) here = join(here, table);
    table = join(table, table);
    rest = Math.floor(rest / 2);
  }
  return here[0][0] % 10000000;
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying the two halves', text: 'The product counts only ways that stand on the stair in the middle. With steps of 1 and 2 there are 5 · 5 = 25 of them for 8 stairs, but 9 more go over stair 4.', wrong: 'Cuts the staircase in half and multiplies', shows: { kinds: [1, 1], stairs: 8 } },
    { title: 'Forgetting the order', text: 'One step of three and one of one can be done in two orders, and these are two ways. If you handle one size after the other, as with coins, both count as one.', wrong: 'Does not count the order of the steps', shows: { kinds: [1, 0, 1], stairs: 4 } },
    { title: 'Letting the numbers grow', text: 'In JavaScript whole numbers are exact only up to about 9 · 10¹⁵. For steps of 1 and 2 that ends at stair 77. Cut to seven digits after every sum.' },
    { title: 'Being off by one', text: 'After no stair at all there is one way. So begin with 1 on the ground, and use the table exactly `stairs` times, not once more. Check it with one stair.', wrong: 'Climbs one stair too many', shows: { kinds: [1, 1], stairs: 1 } },
  ],
  questions: [
    { q: 'Are these tables the matrices from school?', a: 'Yes. Adding up over every place in the middle is exactly how two matrices are multiplied, and the table for n stairs is the n-th power of the first one. Doubling works for every such product, because it does not matter where you put the brackets.' },
    { q: 'Why only seven digits?', a: 'A sum of 40 products of seven-digit numbers stays below 9 · 10¹⁵, and up to there JavaScript is exact. With a larger divisor such as 1,000,000,007 take the remainder after each product, with 64-bit numbers or longer ones.' },
    { q: 'What else follows such a rule?', a: 'Every row in which the next number is a fixed mix of the last k: Fibonacci numbers, animals that have young at a certain age, tiles of several lengths in a strip. Only the first k numbers and the mix change.' },
    { q: 'What if a few stairs are broken?', a: 'Then the rule is not the same everywhere. Go up to just before a broken stair with the tables, take that stair by hand with 0 ways, and go on with the tables. For b broken stairs this is about b times the work.' },
    { q: 'Can the count be written as a formula?', a: 'For steps of 1 and 2 there is one with the golden ratio. For longer steps the numbers in it are solutions of an equation of degree k, with endless digits. Rounded values are fine for the size, but not for the last seven digits.' },
  ],
  related: ['ways-to-climb-the-stairs', 'fibonacci-number-with-a-huge-index', 'fill-a-board-with-dominoes'],
}
