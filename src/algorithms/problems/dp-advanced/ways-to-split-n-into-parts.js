const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
// All ways to split n, the longest row first, no row longer than `longest`
const splits = (n, longest = n) => (n ? range(1, Math.min(n, longest) + 1).reverse().flatMap((a) => splits(n - a, a).map((rest) => [a, ...rest])) : [[]])
// Rows of chairs. A cell is a chair.
const seats = (rows, tone = {}) => ({ rows: rows.length ? rows.map((n) => Array(n).fill('')) : [['']], tone })
const cellsOf = (rows, from = 0) => rows.flatMap((n, r) => (r >= from ? range(0, n).map((c) => [r, c]) : []))
// The distances 1, 2, 5, 7, 12, 15 … with their signs
const gapsUpTo = (n) => { const out = []; for (let k = 1; k * (3 * k - 1) / 2 <= n; k++) for (const gap of [k * (3 * k - 1) / 2, k * (3 * k + 1) / 2]) if (gap <= n) out.push([gap, k % 2 ? 1 : -1]); return out }
const CHAIRS = { type: 'grid', label: 'rows of chairs, the longest in front' }

export default {
  rank: 532,
  title: 'Ways to split n into parts',
  known: ['integer partitions', 'pentagonal number theorem', 'Ferrers diagram'],
  also: ['partition function', 'euler partition', 'number of partitions of an integer'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'combinations', 'maths'],
  topics: ['dp-knapsack'],
  about: 'Put n chairs into rows. If only the lengths of the rows count, how many ways are there? A picture of the rows leads to the answer.',

  task: [
    'A hall is set up for a talk. There are `chairs` equal chairs, and they are put into rows. A row may have any length, and there may be any number of rows. All chairs are used.',
    'In how many ways can this be done, if only the lengths of the rows count and not their order? So 4 + 2 + 1 and 2 + 1 + 4 are the same way, with the longest row in front. The number soon gets long, so return only its last five digits, as a number: the remainder after dividing by 100,000.',
  ],
  call: {
    name: 'waysToSplit',
    takes: { chairs: { type: 'int', label: 'Number of chairs', min: 1, max: 15000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { chairs: 7 }, out: 15, why: 'By the number of rows: 1 way with one row, 3 with two, 4 with three, 3 with four, 2 with five, and 1 each with six and seven.' },
    { in: { chairs: 4 }, out: 5, why: '4, 3 + 1, 2 + 2, 2 + 1 + 1 and 1 + 1 + 1 + 1.' },
    { in: { chairs: 1 }, out: 1, why: 'One chair makes one row.' },
    { in: { chairs: 9 }, out: 30, why: 'Two chairs more than in the first example, and already twice as many ways.' },
  ],
  limits: [
    { is: 'chairs from 1 to 15,000', so: 'With 100 chairs there are 190,569,292 ways, and 69,292 is the answer. They cannot be listed, only counted.' },
  ],
  hints: [
    'List the ways for 5 chairs without a repeat. What do you have to decide first, so that no way comes twice?',
    'Draw a way as rows of chairs. What can you take away so that a smaller question of the same kind is left? Look at the last row, and at the first chair of every row.',
    'All ways with a row of length 3 are as many as all ways for `chairs` - 3. What goes wrong if you add this up for every length?',
  ],
  asks: {
    views: { rows: CHAIRS },
    *steps({ chairs: n }) {
      const list = splits(n), draw = (say, rows, tone = 'good') => ({ say, rows: seats(rows, { [tone]: cellsOf(rows) }) })
      yield draw(`${n} chairs in a single row. That is one way.`, [n])
      yield draw('Here are rows with 4, 2 and 1 chairs: 4 + 2 + 1. Another way.', [4, 2, 1])
      yield draw('The same rows in another order do not count again. Only the lengths matter.', [2, 1, 4], 'bad')
      yield draw('Rows may be equally long. 3 + 2 + 2 is a way.', [3, 2, 2])
      yield draw(`Each chair alone in its row is the last one. In all there are ${list.length} ways. Return ${list.length}.`, Array(n).fill(1))
    },
  },
  hidden: [
    { name: 'Two chairs', in: { chairs: 2 }, breaks: 'Code that allows each length only once.', catches: ['Allows each length only once'] },
    { name: 'Three chairs', in: { chairs: 3 }, breaks: 'Code that counts other orders of the rows again.', catches: ['Counts other orders of the rows again', 'Allows each length only once'] },
    { name: 'Five chairs', in: { chairs: 5 }, breaks: 'Code that adds at every distance and takes nothing back.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'] },
    { name: 'A dozen', in: { chairs: 12 }, breaks: 'Code that adds at every distance and takes nothing back, or that counts other orders of the rows again.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'] },
    { name: 'Fifteen chairs', in: { chairs: 15 }, breaks: 'Code that allows each length only once, or that adds at every distance and takes nothing back.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'] },
    { name: 'Twenty-two chairs', in: { chairs: 22 }, breaks: 'Code that counts other orders of the rows again, or that allows each length only once.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'] },
    { name: 'The first count with six digits', in: { chairs: 46 }, breaks: 'Code that adds at every distance and takes nothing back, or that counts other orders of the rows again.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'] },
    { name: 'Forty-eight chairs', in: { chairs: 48 }, breaks: 'Code that gives back a negative remainder.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back', 'Gives back a negative remainder'] },
    { name: 'Forty-nine chairs', in: { chairs: 49 }, breaks: 'Code that gives back a negative remainder, or that allows each length only once.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back', 'Gives back a negative remainder'] },
    { name: 'A deck of cards', in: { chairs: 52 }, breaks: 'Code that gives back a negative remainder, or that adds at every distance and takes nothing back.', catches: ['Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back', 'Gives back a negative remainder'] },
    { name: 'Random, size 15,000', size: 15000, make: 'random', breaks: 'Ways that are right but too slow. “List all ways, longest row first” and “Count by the number of rows” run out of time here in some languages.', catches: ['list-them-all', 'count-by-rows: python', 'Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back', 'Gives back a negative remainder'] },
    { name: 'Hardest, size 15,000', size: 15000, make: 'worst', breaks: '“List all ways, longest row first” and “Count by the number of rows” run out of time here in some languages.', catches: ['list-them-all', 'count-by-rows: python', 'Counts other orders of the rows again', 'Allows each length only once', 'Adds at every distance and takes nothing back'], near: ['count-by-rows: js'] },
  ],
  random: (r, n) => ({ chairs: n ? r.int(Math.ceil(n * 0.7), n) : r.int(1, 9) }),
  worst: (n) => ({ chairs: n }),

  approaches: [
    {
      id: 'list-them-all',
      name: 'List all ways, longest row first',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each way is built once. Their number grows slower than 2ⁿ, but still far too fast: 966,467 ways for 60 chairs and 190,569,292 for 100.',
      idea: [
        'To count no way twice, always write the longest row first. After it only rows come that are not longer. So 4 + 2 + 1 is found, and 2 + 1 + 4 is not.',
        'Try each length for the next row, from the longest that is allowed down to 1, and do the same with the chairs that are left. When no chair is left, one more way is found.',
      ],
      right: 'Every way has exactly one order in which no row is longer than the one before. The search builds rows in this order only, and it tries every length that is allowed. So each way comes up exactly once.',
      use: 'When you want to see the ways, or for up to about 60 chairs. It is also a good check for the two other ways.',
      views: { rows: CHAIRS },
      *steps({ chairs: n }) {
        const list = splits(n)
        for (const [i, way] of list.entries()) {
          const before = list[i - 1], same = before ? way.findIndex((x, k) => x !== before[k]) : 0
          const say = i === 0 ? `Begin with the longest row possible: all ${n === 1 ? 'of the 1 chair' : `${n} chairs`}. No chair is left, 1 way.`
            : i === 1 ? `Now a row of ${way[0]}. ${many(n - way[0], 'chair')} ${n - way[0] === 1 ? 'is' : 'are'} left for the next row. ${i + 1} ways.`
              : `${way.join(' + ')}. ${same === 0 ? `The first row gets shorter: ${way[0]}. All rows behind it have at most ${way[0]}.` : `Row ${same + 1} gets shorter, the rest is filled up again.`} ${i + 1} ways.`
          yield { at: ['row', 'full'], say, vars: { found: i + 1 }, rows: seats(way, { kept: cellsOf(way.slice(0, same)), now: cellsOf(way, same) }) }
        }
        yield { at: 'end', say: `The first row cannot get any shorter. In all there ${list.length === 1 ? 'is 1 way' : `are ${list.length} ways`}.`, vars: { found: list.length }, rows: seats(list.at(-1), { good: cellsOf(list.at(-1)) }) }
        return list.length
      },
      code: {
        python: `
def ways_to_split(chairs):
    def fill(left, longest):
        if left == 0:
            return 1                             #@ full
        count = 0
        for length in range(min(left, longest), 0, -1):
            count += fill(left - length, length)   #@ row
        return count

    return fill(chairs, chairs) % 100_000   #@ end
`,
        js: `
function waysToSplit(chairs) {
  function fill(left, longest) {
    if (left === 0) return 1;                    //@ full
    let count = 0;
    for (let length = Math.min(left, longest); length > 0; length--) {
      count += fill(left - length, length);      //@ row
    }
    return count;
  }

  return fill(chairs, chairs) % 100000;      //@ end
}
`,
        java: `
class Solution {
  static int waysToSplit(int chairs) {
    return (int) (fill(chairs, chairs) % 100000);   //@ end
  }

  static long fill(int left, int longest) {
    if (left == 0) return 1;                     //@ full
    long count = 0;
    for (int length = Math.min(left, longest); length > 0; length--) {
      count += fill(left - length, length);      //@ row
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long fill(int left, int longest) {
  if (left == 0) return 1;                       //@ full
  long long count = 0;
  for (int length = min(left, longest); length > 0; length--) {
    count += fill(left - length, length);        //@ row
  }
  return count;
}

int waysToSplit(int chairs) {
  return fill(chairs, chairs) % 100000;      //@ end
}
`,
      },
    },
    {
      id: 'count-by-rows',
      name: 'Count by the number of rows',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each number of rows k there is one sum for every number of chairs from k up to n. For 15,000 chairs that makes about 113 million sums.',
      idea: [
        'Ask a sharper question: how many ways are there for n chairs in exactly k rows? Look at the last, shortest row. There are two cases.',
        'It has only one chair. Take it away: n - 1 chairs in k - 1 rows are left. Or it has at least two, and then all rows have. Take one chair from each row: n - k chairs are left, still in k rows.',
        'Both are smaller questions of the same kind. So the count for n and k is the sum of the two. Do this for one row, two rows, three rows and so on, and add up the counts for all chairs.',
      ],
      right: 'Each step can be undone in one way only: put the single chair back as a row of its own, or put one chair back into each row. So no way is lost and none is counted twice. The two cases exclude each other, because the shortest row has either one chair or more.',
      use: 'When the number of rows matters too, or the longest row: turn the picture, and k rows become a longest row of k. Compared with the table for coins in the questions below, each sum here has a meaning you can see.',
      views: { rows: { ...CHAIRS, label: 'red is taken away' }, table: { type: 'grid', label: 'ways, by number of chairs' }, list: { type: 'set', label: 'all chairs, this number of rows' } },
      *steps({ chairs: n }) {
        let old = range(0, n + 1).map((m) => (m ? 0 : 1))
        const total = Array(n + 1).fill(0)
        let plain = []
        const table = (a, b, k, tone = {}) => ({ rows: [a, b, [...total]], top: range(0, n + 1), left: [`${k - 1} row${k === 2 ? '' : 's'}`, `${k} row${k === 1 ? '' : 's'}`, 'all'], tone })
        const blank = Array(n + 1).fill('')
        yield { at: 'start', say: 'Without any row only 0 chairs can be placed: one way. All other counts are 0.', vars: { rows: 0 }, table: table(old, blank, 1, { good: [[0, 0]] }), rows: seats([]), list: { cells: [] } }
        for (let k = 1; k <= n; k++) {
          const now = Array(n + 1).fill(0), all = splits(n).filter((s) => s.length === k), single = all.filter((s) => s.at(-1) === 1), longer = all.filter((s) => s.at(-1) > 1), text = (xs) => xs.map((s) => s.join(' '))
          for (let m = k; m <= n; m++) now[m] = old[m - 1] + now[m - k]
          const list = (tone) => ({ cells: text(all), tone })
          const part = now.map((x, m) => (m < n ? x : ''))
          const detail = k > 1 && k < 4 && single.length && longer.length
          if (detail) {
            const one = single.at(-1), two = longer.at(-1)
            yield { at: 'single', say: `${n} chairs in ${k} rows, the last row with a single chair. Take it away: ${n - 1} chairs in ${many(k - 1, 'row')} are left, ${many(old[n - 1], 'way')}.`, vars: { rows: k }, rows: seats(one, { kept: cellsOf(one.slice(0, -1)), bad: [[k - 1, 0]] }), table: table(old, part, k, { pair: [[0, n - 1]], now: [[1, n]] }), list: list({ pair: text(single) }) }
            yield { at: 'each', say: `Or every row has two chairs or more. Take one from each row: ${n - k} chairs are left, still in ${k} rows, ${many(now[n - k], 'way')}.`, vars: { rows: k }, rows: seats(two, { kept: cellsOf(two).filter(([, c]) => c), bad: range(0, k).map((r) => [r, 0]) }), table: table(old, part, k, { pair: [[1, n - k]], now: [[1, n]] }), list: list({ pair: text(longer) }) }
          }
          for (let m = 0; m <= n; m++) total[m] += now[m]
          const show = all[all.length >> 1]
          if (k > 4) {
            // From here on the picture would only get longer: one step for all that is left
            if (k === 5) plain = show
            if (k === n) yield { at: ['single', 'each', 'both', 'sum'], say: `${n > 5 ? `5 to ${n} rows go` : '5 rows go'} the same way: ${spoken(range(5, n + 1).map((q) => splits(n).filter((s) => s.length === q).length))}. That makes ${total[n]}.`, vars: { rows: k }, rows: seats([...plain]), table: table(old, now, k, { good: [[1, n], [2, n]] }), list: { cells: splits(n).filter((s) => s.length > 4).map((s) => s.join(' ')).slice(0, 6) } }
            old = now
            continue
          }
          plain = show
          yield { at: detail ? ['both', 'sum'] : ['single', 'each', 'both', 'sum'], say: k === 1 ? `One row: for each number of chairs there is one way. Add the counts to the last line.` : detail ? `${old[n - 1]} + ${now[n - k]} = ${many(now[n], 'way')} for ${k} rows. The other numbers of chairs in this line go the same way.` : `${k} rows: ${old[n - 1]} with a single chair at the end, ${k <= n - k ? now[n - k] : 0} without. That is ${now[n]}, and ${total[n]} so far.`, vars: { rows: k }, rows: seats(show, { good: cellsOf(show) }), table: table(old, now, k, { good: [[1, n], [2, n]], ...(k > 1 && { pair: [[0, n - 1], ...(n - k >= k ? [[1, n - k]] : [])] }) }), list: list({ good: text(all) }) }
          old = now
        }
        yield { at: 'end', say: `More than ${n} ${n === 1 ? 'row is' : 'rows are'} not possible. All counts for ${many(n, 'chair')} together give ${total[n]}.`, vars: { rows: n }, table: table(Array(n + 1).fill(''), old, n, { good: [[2, n]] }) }
        return total[n]
      },
      code: {
        python: `
def ways_to_split(chairs):
    before = [1] + [0] * chairs                  #@ start
    total = 0
    for rows in range(1, chairs + 1):
        now = [0] * (chairs + 1)
        for n in range(rows, chairs + 1):
            single = before[n - 1]               #@ single
            each = now[n - rows]                 #@ each
            now[n] = (single + each) % 100_000   #@ both
        total += now[chairs]                     #@ sum
        before = now
    return total % 100_000                 #@ end
`,
        js: `
function waysToSplit(chairs) {
  let before = Array(chairs + 1).fill(0), total = 0;
  before[0] = 1;                                 //@ start
  for (let rows = 1; rows <= chairs; rows++) {
    const now = Array(chairs + 1).fill(0);
    for (let n = rows; n <= chairs; n++) {
      const single = before[n - 1];              //@ single
      const each = now[n - rows];                //@ each
      now[n] = (single + each) % 100000;         //@ both
    }
    total = (total + now[chairs]) % 100000;  //@ sum
    before = now;
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static int waysToSplit(int chairs) {
    int[] before = new int[chairs + 1];
    before[0] = 1;                               //@ start
    int total = 0;
    for (int rows = 1; rows <= chairs; rows++) {
      int[] now = new int[chairs + 1];
      for (int n = rows; n <= chairs; n++) {
        int single = before[n - 1];              //@ single
        int each = now[n - rows];                //@ each
        now[n] = (single + each) % 100000;       //@ both
      }
      total = (total + now[chairs]) % 100000;   //@ sum
      before = now;
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToSplit(int chairs) {
  vector<int> before(chairs + 1, 0);
  before[0] = 1;                                 //@ start
  int total = 0;
  for (int rows = 1; rows <= chairs; rows++) {
    vector<int> now(chairs + 1, 0);
    for (int n = rows; n <= chairs; n++) {
      int single = before[n - 1];                //@ single
      int each = now[n - rows];                  //@ each
      now[n] = (single + each) % 100000;         //@ both
    }
    total = (total + now[chairs]) % 100000;  //@ sum
    before = now;
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'add-and-take-back',
      name: 'Add and take back',
      time: 'O(n√n)', space: 'O(n)',
      cost: 'For n chairs only the distances 1, 2, 5, 7, 12, 15 and so on up to n are needed. They grow like squares, so there are fewer than 2√n of them. For 15,000 chairs that is about 200 instead of 15,000.',
      idea: [
        'All ways for n chairs that have a row of 3 are as many as all ways for n - 3 chairs: take one such row away. The same goes for every length. Adding this up for all lengths counts too much, because 3 + 3 + 1 has a row of 3 and a row of 1 and comes twice.',
        'So take back, for each two different lengths, the ways that have both. Then add the ways that have three given lengths, and so on. A set of different lengths with the sum s brings the count for n - s chairs, at the distance s: with plus if the set has one, three or five lengths, with minus if it has two or four.',
        'Now look at all sets with the same sum. For 3 there are the set 3 with plus and the set 1, 2 with minus. They cancel. This happens nearly always. Only the sums 1, 2, 5, 7, 12, 15 and so on keep one set too many: k · (3k - 1) / 2 and k · (3k + 1) / 2, with plus for odd k and minus for even k.',
      ],
      right: [
        'Take a way with three different lengths. It is added 3 times for one length, taken back 3 times for two and added once for all three: 3 - 3 + 1 = 1. The same comes out for any number of lengths. So each way counts exactly once.',
        'Why the sets cancel is told in the questions below: nearly every set has a partner with the same sum and one length more or less.',
      ],
      use: 'For the plain count and large n. It cannot say anything about the number of rows or their lengths. Then the table by rows is the right one.',
      views: { sets: { type: 'set', label: 'sets of lengths, then the distances' }, ways: { type: 'grid', label: 'ways by chairs, and sign by distance' } },
      *steps({ chairs: n }) {
        const ways = [1], left = Array(n + 1).fill('')
        const sign = (x) => (x > 0 ? '+' : x < 0 ? '-' : '0')
        const table = (tone = {}) => ({ rows: [range(0, n + 1).map((m) => ways[m] ?? ''), [...left]], top: range(0, n + 1), left: ['ways', 'sign'], tone })
        yield { at: 'near', say: `Ways with a row of 1 are as many as all ways for one chair less. The set 1 brings plus at distance 1.`, vars: { distance: 1 }, sets: { cells: ['1'], tone: { good: ['1'] } }, ways: (left[1] = '+', { ...table({ good: [[1, 1]] }), rows: [Array(n + 1).fill(''), [...left]] }) }
        for (let s = 2; s <= n; s++) {
          const sets = splits(s).filter((x) => new Set(x).size === x.length), text = (xs) => xs.map((x) => x.join(' ')), plus = sets.filter((x) => x.length % 2), minus = sets.filter((x) => x.length % 2 === 0), rest = plus.length - minus.length
          left[s] = sign(rest)
          const say = s === 3 ? 'Sum 3: plus for a row of 3. Ways that have a row of 1 and one of 2 were added twice, so minus once for 1 and 2 together. They cancel.' : `Sum ${s}: ${many(plus.length, 'set')} with plus${minus.length ? `, ${minus.length} with minus because of an even number of lengths` : ''}. ${rest ? `One ${rest > 0 ? 'plus' : 'minus'} is left over` : 'They cancel'}.`
          yield { at: rest ? (gapsUpTo(s).length % 2 ? 'near' : 'far') : [], say, vars: { distance: s }, sets: { cells: text(sets), tone: { good: text(plus), bad: text(minus) } }, ways: { ...table({ [rest > 0 ? 'good' : rest < 0 ? 'bad' : 'gone']: [[1, s]] }), rows: [Array(n + 1).fill(''), [...left]] } }
        }
        yield { at: 'start', say: 'Now count. For 0 chairs there is one way: no row at all.', vars: { n: 0 }, sets: { cells: gapsUpTo(n).map(([gap]) => `${gap}`), tone: { good: gapsUpTo(n).filter((g) => g[1] > 0).map(([gap]) => `${gap}`), bad: gapsUpTo(n).filter((g) => g[1] < 0).map(([gap]) => `${gap}`) } }, ways: table({ good: [[0, 0]] }) }
        for (let m = 1; m <= n; m++) {
          const gaps = gapsUpTo(m), sum = add(gaps.map(([gap, s]) => s * ways[m - gap]))
          const say = `${many(m, 'chair')}: ${gaps.map(([gap, s], i) => `${i ? ` ${s > 0 ? '+' : '-'} ` : ''}${ways[m - gap]}`).join('')} = ${sum}, from distance ${spoken(gaps.map(([gap]) => gap))}.`
          const used = (s) => gaps.filter((g) => g[1] === s).flatMap(([gap]) => [[0, m - gap], [1, gap]])
          ways.push(sum)
          yield { at: ['add', 'keep'], say, vars: { n: m }, ways: table({ good: used(1), bad: used(-1), now: [[0, m]] }) }
        }
        yield { at: 'end', say: `For ${many(n, 'chair')} there ${ways[n] === 1 ? 'is 1 way' : `are ${ways[n]} ways`}.`, vars: { chairs: n }, ways: table({ good: [[0, n]] }) }
        return ways[n]
      },
      code: {
        python: `
def ways_to_split(chairs):
    gaps = []
    k = 1
    while k * (3 * k - 1) // 2 <= chairs:
        sign = 1 if k % 2 == 1 else -1
        gaps.append((k * (3 * k - 1) // 2, sign))   #@ near
        gaps.append((k * (3 * k + 1) // 2, sign))   #@ far
        k += 1
    ways = [1]                                   #@ start
    for n in range(1, chairs + 1):
        count = 0
        for gap, sign in gaps:
            if gap > n:
                break
            count += sign * ways[n - gap]        #@ add
        ways.append(count % 100_000)       #@ keep
    return ways[chairs]                          #@ end
`,
        js: `
function waysToSplit(chairs) {
  const gaps = [];
  for (let k = 1; k * (3 * k - 1) / 2 <= chairs; k++) {
    const sign = k % 2 === 1 ? 1 : -1;
    gaps.push([k * (3 * k - 1) / 2, sign]);      //@ near
    gaps.push([k * (3 * k + 1) / 2, sign]);      //@ far
  }
  const ways = [1];                              //@ start
  for (let n = 1; n <= chairs; n++) {
    let count = 0;
    for (const [gap, sign] of gaps) {
      if (gap > n) break;
      count += sign * ways[n - gap];             //@ add
    }
    count %= 100000;
    ways.push(count < 0 ? count + 100000 : count);   //@ keep
  }
  return ways[chairs];                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int waysToSplit(int chairs) {
    List<int[]> gaps = new ArrayList<>();
    for (int k = 1; k * (3 * k - 1) / 2 <= chairs; k++) {
      int sign = k % 2 == 1 ? 1 : -1;
      gaps.add(new int[] {k * (3 * k - 1) / 2, sign});   //@ near
      gaps.add(new int[] {k * (3 * k + 1) / 2, sign});   //@ far
    }
    long[] ways = new long[chairs + 1];
    ways[0] = 1;                                 //@ start
    for (int n = 1; n <= chairs; n++) {
      long count = 0;
      for (int[] gap : gaps) {
        if (gap[0] > n) break;
        count += gap[1] * ways[n - gap[0]];      //@ add
      }
      ways[n] = Math.floorMod(count, 100000L);   //@ keep
    }
    return (int) ways[chairs];                   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int waysToSplit(int chairs) {
  vector<pair<int, int>> gaps;
  for (int k = 1; k * (3 * k - 1) / 2 <= chairs; k++) {
    int sign = k % 2 == 1 ? 1 : -1;
    gaps.push_back({k * (3 * k - 1) / 2, sign}); //@ near
    gaps.push_back({k * (3 * k + 1) / 2, sign}); //@ far
  }
  vector<long long> ways(chairs + 1, 0);
  ways[0] = 1;                                   //@ start
  for (int n = 1; n <= chairs; n++) {
    long long count = 0;
    for (auto [gap, sign] : gaps) {
      if (gap > n) break;
      count += sign * ways[n - gap];             //@ add
    }
    count %= 100000;
    ways[n] = count < 0 ? count + 100000 : count;   //@ keep
  }
  return ways[chairs];                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts other orders of the rows again',
      js: `
function waysToSplit(chairs) {
  let ways = 1;
  for (let n = 1; n < chairs; n++) ways = ways * 2 % 100000;
  return ways;
}
`,
    },
    {
      name: 'Allows each length only once',
      js: `
function waysToSplit(chairs) {
  const ways = Array(chairs + 1).fill(0);
  ways[0] = 1;
  for (let length = 1; length <= Math.min(chairs, 3000); length++) {
    for (let n = chairs; n >= length; n--) ways[n] = (ways[n] + ways[n - length]) % 100000;
  }
  return ways[chairs];
}
`,
    },
    {
      name: 'Adds at every distance and takes nothing back',
      js: `
function waysToSplit(chairs) {
  const ways = [1];
  for (let n = 1; n <= chairs; n++) {
    let count = 0;
    for (let k = 1; k * (3 * k - 1) / 2 <= n; k++) {
      count += ways[n - k * (3 * k - 1) / 2];
      if (k * (3 * k + 1) / 2 <= n) count += ways[n - k * (3 * k + 1) / 2];
    }
    ways.push(count % 100000);
  }
  return ways[chairs];
}
`,
    },
    {
      name: 'Gives back a negative remainder',
      js: `
function waysToSplit(chairs) {
  const ways = [1];
  for (let n = 1; n <= chairs; n++) {
    let count = 0;
    for (let k = 1; k * (3 * k - 1) / 2 <= n; k++) {
      const sign = k % 2 ? 1 : -1, near = k * (3 * k - 1) / 2, far = k * (3 * k + 1) / 2;
      count += sign * ways[n - near] + (far <= n ? sign * ways[n - far] : 0);
    }
    ways.push(count % 100000);
  }
  return ways[chairs];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting each order', text: 'If any length may follow any other, 1 + 2 and 2 + 1 are both found. Fix the order: no row may be longer than the one before it.', wrong: 'Counts other orders of the rows again', shows: { chairs: 3 } },
    { title: 'Using each length only once', text: '2 + 2 is a way for 4 chairs. If you take one length after the other and add ways[n - length] to ways[n], go through the chairs from small to large, so that a length can be used again.', wrong: 'Allows each length only once', shows: { chairs: 4 } },
    { title: 'Forgetting the signs', text: 'Up to 4 chairs only the distances 1 and 2 matter, and both have plus. The first minus comes at 5. So small tests do not show this mistake.', wrong: 'Adds at every distance and takes nothing back', shows: { chairs: 5 } },
    { title: 'A negative remainder', text: 'Behind a subtraction the sum can be below zero. In JavaScript, Java and C++ the sign `%` then gives a negative number, for the first time at 48 chairs. Add 100,000 in that case. Python does that by itself.' },
  ],
  questions: [
    { q: 'Why do nearly all sets cancel?', a: 'Draw a set of different lengths as rows, longest in front. Count how many rows, from the front on, go down in steps of one chair. If the shortest row has no more chairs than that, give its chairs to the front rows, one each. If it has more, take one chair from each of these rows and make a new shortest row. The sum stays, the number of rows changes by one, and the same rule leads back.' },
    { q: 'And when does that fail?', a: 'Only if the shortest row is itself one of these front rows and gets in the way. Then all k rows are steps of one: k up to 2k - 1 chairs, or k + 1 up to 2k. The sums are k · (3k - 1) / 2 and k · (3k + 1) / 2, so 1 and 2, 5 and 7, 12 and 15.' },
    { q: 'How is that different from paying with coins?', a: 'It is the same as paying n with coins of all values 1 to n. The table for coins works here as well, with n² / 2 sums. What is new is that no value is missing, and this gives the rows their pattern.' },
    { q: 'Are there as many ways with 3 rows as with a longest row of 3?', a: 'Yes. Turn the picture so that columns become rows. 4 + 2 + 1 has 3 rows and turns into 3 + 2 + 1 + 1, whose longest row has 3. Each way has exactly one such mirror image.' },
    { q: 'How fast does the number grow?', a: 'Faster than every power of n, but slower than 2ⁿ. Hardy and Ramanujan found that it is close to a fixed power of e whose exponent is about 2.57 · √n, divided by about 6.93 · n. For 100 chairs this is less than 5 percent off.' },
  ],
  related: ['ways-to-pay-an-amount', 'numbers-that-add-up-to-a-target', 'ways-to-climb-the-stairs'],
}
