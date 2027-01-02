const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const picked = (weights, group) => weights.filter((_, i) => (group >> i) & 1)
const plus = (weights, group) => picked(weights, group).join(' + ')
const bits = (group) => range(0, 22).filter((i) => (group >> i) & 1)
const pans = (weights, a, b) => ({ now: bits(a), pair: bits(b) })
const said = (weights, group, s) => (bits(group).length > 1 ? `${plus(weights, group)} = ${s}` : `${s} alone`)
// All sums as a table: a row for each weight with the sums that came in with it, at most eight side by side
function rowsOf(weights, sums, tone = {}) {
  const rows = [[0, ...Array(7).fill('')]], left = ['none'], spot = [[0, 0]]
  for (let m = 1; m < sums.length; m++) {
    const first = m === 2 ** Math.floor(Math.log2(m)), c = (m - 2 ** Math.floor(Math.log2(m))) % 8
    if (c === 0) { rows.push(Array(8).fill('')); left.push(first ? weights[Math.log2(m)] : '') }
    rows.at(-1)[c] = sums[m]
    spot[m] = [rows.length - 1, c]
  }
  return { rows, left, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((m) => spot[m])])) }
}
// 18 numbers below 70,000 of which no two selections have the same sum (after Conway and Guy)
const SPREAD = [68008, 68007, 68006, 68004, 68001, 67995, 67984, 67964, 67924, 67847, 67699, 67414, 66844, 65724, 63524, 59201, 50703, 33707]
// 1, 2, 4 … and one less than the next: the last one balances only against all others together
const doubling = (n) => [...range(0, n - 1).map((i) => 2 ** i), 2 ** (n - 1) - 1]
function spread(r, n, order) {
  if (n < 22) return { weights: n < 19 ? doubling(n) : range(1, n + 1) }
  const more = new Set()
  while (more.size < n - 18) more.add(r.int(100000, 150000))
  return { weights: order([...SPREAD], [...more]) }
}

// The table of sums once more, with one slip in it
const slip = ({ key = 's', order = 'm = 1; m < 1 << n; m++' }) => `
function balance(weights) {
  const n = weights.length, seen = new Map(), pick = (group) => weights.filter((_, i) => (group >> i) & 1);
  const sumOf = (group) => { let s = 0; for (let i = 0; i < n; i++) if ((group >> i) & 1) s += weights[i]; return s; };
  for (let ${order}) {
    const s = sumOf(m), key = ${key};
    if (seen.has(key)) return [pick(m), pick(seen.get(key))];
    seen.set(key, m);
  }
  return [[], []];
}
`

export default {
  rank: 29035,
  title: 'Two groups with the same sum must exist',
  known: ['pigeonhole principle', 'birthday paradox'],
  also: ['equal subset sums', 'two disjoint subsets with equal sum', 'pigeonhole subset sum', 'drawer principle'],
  level: 'medium',
  sections: ['hashing', 'number-theory'],
  parts: { 'offline-methods': 'cycles-and-meet-in-the-middle' },
  tags: ['hash map', 'maths', 'bitmask', 'randomness'],
  topics: ['hash-tables', 'searching'],
  about: 'A box holds 22 different weights. Put some on each pan of a balance so that both sides are equally heavy. It is always possible.',

  task: [
    'At a flea market you buy an old balance with two pans and a box of `n` brass weights, no two of them alike. `weights` says how many grams each one has.',
    'Show that the balance works: put at least one weight on each pan so that both pans are equally heavy. What you don\'t need stays in the box.',
    'Return two lists, the weights on the left pan and those on the right pan. If there are several ways, any of them is right, and so is any order. All weights together are always lighter than 2ⁿ − 1 grams, and for this reason **there is a way in every case**.',
  ],
  call: {
    name: 'balance',
    takes: {
      weights: { type: 'int[]', label: 'Weights in the box', min: 1, max: 150000, least: 3, upTo: 22, most: 6 },
    },
    gives: 'int[][]',
    valid({ weights }) {
      if (new Set(weights).size < weights.length) return 'Weights: all of them have to be different.'
      if (sum(weights) >= 2 ** weights.length - 1) return `Weights: ${weights.length} of them have to be lighter than ${2 ** weights.length - 1} together, these are ${sum(weights)}.`
    },
  },
  same: (got, want, { weights }) => Array.isArray(got) && got.length === 2 && got.every((pan) => Array.isArray(pan) && pan.length > 0 && pan.every((w) => weights.includes(w))) && new Set(got.flat()).size === got.flat().length && sum(got[0]) === sum(got[1]),
  examples: [
    { in: { weights: [4, 5, 8, 7, 2] }, out: [[5, 7], [4, 8]], why: 'Both pans hold 12 grams, and the 2 stays in the box. Another right answer is 7 on one pan and 5 + 2 on the other.' },
    { in: { weights: [1, 2, 4, 8, 15] }, out: [[15], [1, 2, 4, 8]], why: 'This is the only way, apart from changing the pans. Without the 15 no two selections are equally heavy.' },
  ],
  limits: [
    { is: '3 to 22 different weights', so: '22 weights have 4,194,304 selections. Each can be looked at once, but not each with each other.' },
    { is: 'Each weight from 1 to 150,000 grams', so: '22 of them weigh at most 3.3 million grams together.' },
  ],
  hints: [
    'How many selections of 22 weights are there, and how many different sums can they have at most? What follows if the first number is larger?',
    'So some sum has to come up twice. Write down for each sum which selection had it, and go on until one comes that is there already.',
    'Two selections with the same sum may share a weight, and it cannot lie on both pans. What happens to the sums if you take it away from both?',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights in the box' }, pans: { type: 'grid', look: 'table', label: 'the two pans' } },
    *steps({ weights }) {
      const draw = (left, right, tone) => ({ weights: { cells: weights, tone }, pans: { rows: [[left.join(' + ') || '', left.length ? sum(left) : ''], [right.join(' + ') || '', right.length ? sum(right) : '']], top: ['weights', 'grams'], left: ['left', 'right'] } })
      const at = (list) => list.map((w) => weights.indexOf(w))
      yield { say: `${weights.length} different weights, together ${sum(weights)} grams. That is less than 2⁵ − 1 = 31, as promised.`, ...draw([], [], {}) }
      yield { say: '8 on the left and 7 on the right do not balance. One gram is missing.', ...draw([8], [7], { bad: at([8, 7]) }) }
      yield { say: '5 + 4 and 7 + 2 are 9 grams each, so this would be a right answer. The 8 stays in the box.', ...draw([5, 4], [7, 2], { now: at([5, 4]), pair: at([7, 2]), gone: at([8]) }) }
      yield { say: 'With 5 + 7 and 4 + 8 it is 12 grams on each side. That is right as well, and one way is enough.', ...draw([5, 7], [4, 8], { now: at([5, 7]), pair: at([4, 8]), gone: at([2]) }) }
      yield { say: '8 + 4 and 8 + 5 would not even be allowed: the 8 is there once and cannot lie on both pans.', ...draw([8, 4], [8, 5], { bad: at([8]) }) }
    },
  },
  hidden: [
    { name: 'Three weights', in: { weights: [2, 1, 3] }, breaks: 'Expecting at least two weights on each pan. Here 3 balances 1 + 2.' },
    { name: 'The heaviest against all others', in: { weights: [1, 2, 4, 8, 16, 32, 63] }, breaks: 'Trying only small groups. The 63 needs all six others on the other pan.', catches: ['Tries only one or two on each pan'] },
    { name: 'The same with six weights', in: { weights: [31, 16, 1, 8, 2, 4] }, breaks: 'Trying only small groups. The 31 needs all five others.', catches: ['Tries only one or two on each pan'] },
    { name: 'An odd sum', in: { weights: [3, 1, 5, 2] }, breaks: 'Putting all weights on the balance. They are 11 grams together, so something has to stay in the box.', catches: ['Puts all weights on the balance'] },
    { name: 'One is far too heavy', in: { weights: [2, 40, 7, 1, 5, 3] }, breaks: 'Using the heaviest weight in any case. The others together have only 18 grams.', catches: ['Puts the next one on the lighter pan', 'Puts all weights on the balance'] },
    { name: 'Two selections that share a weight', in: { weights: [6, 5, 1, 10, 7, 20] }, breaks: 'Stopping at two equal sums that have a weight in common. It can lie on one pan only.', catches: ['Leaves a shared weight on both pans'] },
    { name: 'Neighbours at the upper end', in: { weights: range(0, 22).map((i) => 150000 - i) }, breaks: 'Nothing but heavy weights, all close together. Equal numbers of weights have to lie on both pans.' },
    { name: 'Doubled again and again', in: { weights: doubling(13) }, breaks: 'Giving up too early. The first 12 weights have every sum up to 4,095 exactly once, so only the last one, 4,095, balances against all of them.', catches: ['Tries only one or two on each pan'] },
    { name: 'Eighteen without any pair', size: 22, make: (r, n) => spread(r, n, (list, more) => [...list, ...more]), breaks: 'Comparing each selection with all before it. The first 18 weights have 262,144 selections, and no two are equally heavy.', catches: ['compare-with-all-before', 'Adds up in 16 bits', 'Tries only one or two on each pan'] },
    { name: 'The same, the lightest first', size: 22, make: (r, n) => spread(r, n, (list, more) => [...list.reverse(), ...more]), breaks: 'Comparing each selection with all before it, and sums in 16 bits. Two sums that differ by 65,536 look alike there.', catches: ['compare-with-all-before', 'Adds up in 16 bits'] },
    { name: 'The same eighteen at the end', size: 22, make: (r, n) => spread(r, n, (list, more) => [...more, ...list]), breaks: 'Sums in 16 bits. They look equal long before two selections really are.', catches: ['Adds up in 16 bits'] },
    { name: 'Largest box, by chance', size: 22, make: 'random', breaks: 'Sums in 16 bits, or a weight that lies on both pans.', catches: ['Puts the next one on the lighter pan'] },
  ],
  random(r, size) {
    const n = size ?? r.int(4, 6), most = 2 ** n - 2, far = Math.min(150000, Math.ceil((2.4 * most) / n))
    for (let tries = 0; tries < 50; tries++) {
      const weights = [...new Set(r.list(n, () => r.int(1, far)))]
      if (weights.length === n && sum(weights) <= most) return { weights }
    }
    return { weights: r.shuffle(range(1, n + 1)) }
  },
  worst: (n) => ({ weights: doubling(n) }),

  approaches: [
    {
      id: 'compare-with-all-before',
      name: 'Compare each selection with all before it',
      time: 'O(4ⁿ)', space: 'O(2ⁿ)',
      cost: 'There are 2ⁿ selections, and each is compared with all that came before. When 18 weights have no equal sums, that alone makes 34 billion comparisons.',
      idea: [
        'Take the weights one by one. A new weight can be added to every selection there is so far, also to the empty one. So it doubles their number, and no selection is forgotten.',
        'For each new selection look through the sums of all earlier ones. As soon as one is equal, these two selections are the two pans.',
      ],
      right: 'The first hit cannot share a weight. If it did, take this weight away from both. Two equal sums would be left, both of smaller selections that were made earlier, and then the hit would have come earlier. For the same reason no pan is empty: an empty one weighs 0, and every other selection weighs more.',
      use: 'For up to about ten weights, when nothing but a list is at hand.',
      views: { weights: { type: 'row', label: 'weights, the two pans in two colours' }, sums: { type: 'grid', label: 'new sums with each weight' } },
      *steps({ weights }) {
        const sums = [0]
        yield { at: 'begin', say: 'Begin with the empty selection. Its sum is 0.', vars: {}, weights: { cells: weights }, sums: rowsOf(weights, sums) }
        for (let i = 0; i < weights.length; i++) {
          for (let m = 0; m < 1 << i; m++) {
            const s = sums[m] + weights[i], other = sums.indexOf(s), me = m + (1 << i), before = sums.length
            sums.push(s)
            if (other >= 0) {
              yield { at: ['add', 'compare', 'found'], say: `${said(weights, me, s)}, and ${s} is there already: ${plus(weights, other)}. These are the two pans.`, vars: { s }, weights: { cells: weights, tone: pans(weights, me, other) }, sums: rowsOf(weights, sums, { now: [me], pair: [other] }) }
              return [picked(weights, me), picked(weights, other)]
            }
            yield { at: ['add', 'compare', 'keep'], say: `${said(weights, me, s)}. ${before === 1 ? 'The sum before it is 0, so this one is new.' : before === 2 ? 'Both sums before it are different.' : `All ${before} sums before it are different.`}`, vars: { s }, weights: { cells: weights, tone: { now: bits(me) } }, sums: rowsOf(weights, sums, { now: [me] }) }
          }
        }
      },
      code: {
        python: `
def balance(weights):
    def pick(group):
        return [w for i, w in enumerate(weights) if group >> i & 1]

    sums = [0]                                        #@ begin
    for i, weight in enumerate(weights):
        for group in range(1 << i):
            s = sums[group] + weight                  #@ add
            for other in range(len(sums)):            #@ compare
                if sums[other] == s:                  #@ compare
                    return [pick(group + (1 << i)), pick(other)]  #@ found
            sums.append(s)                            #@ keep
`,
        js: `
function balance(weights) {
  const pick = (group) => weights.filter((_, i) => (group >> i) & 1);
  const sums = [0];                                   //@ begin
  for (let i = 0; i < weights.length; i++) {
    for (let group = 0; group < 1 << i; group++) {
      const s = sums[group] + weights[i];             //@ add
      for (let other = 0; other < sums.length; other++) {  //@ compare
        if (sums[other] !== s) continue;              //@ compare
        return [pick(group + (1 << i)), pick(other)];  //@ found
      }
      sums.push(s);                                   //@ keep
    }
  }
}
`,
        java: `
import java.util.stream.IntStream;

class Solution {
  static int[] pick(int[] weights, int group) {
    return IntStream.range(0, weights.length).filter(i -> (group >> i & 1) == 1)
        .map(i -> weights[i]).toArray();
  }

  static int[][] balance(int[] weights) {
    int[] sums = new int[1 << weights.length];        //@ begin
    int size = 1;                                     //@ begin
    for (int i = 0; i < weights.length; i++) {
      for (int group = 0; group < 1 << i; group++) {
        int s = sums[group] + weights[i];             //@ add
        for (int other = 0; other < size; other++) {  //@ compare
          if (sums[other] != s) continue;             //@ compare
          return new int[][] {pick(weights, group + (1 << i)), pick(weights, other)};  //@ found
        }
        sums[size++] = s;                             //@ keep
      }
    }
    return new int[2][0];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> pick(const vector<int>& weights, int group) {
  vector<int> pan;
  for (int i = 0; i < (int)weights.size(); i++) {
    if (group >> i & 1) pan.push_back(weights[i]);
  }
  return pan;
}

vector<vector<int>> balance(const vector<int>& weights) {
  vector<int> sums = {0};                             //@ begin
  for (int i = 0; i < (int)weights.size(); i++) {
    for (int group = 0; group < 1 << i; group++) {
      int s = sums[group] + weights[i];               //@ add
      for (int other = 0; other < (int)sums.size(); other++) {  //@ compare
        if (sums[other] != s) continue;               //@ compare
        return {pick(weights, group + (1 << i)), pick(weights, other)};  //@ found
      }
      sums.push_back(s);                              //@ keep
    }
  }
  return {{}, {}};
}
`,
      },
    },
    {
      id: 'a-place-for-each-sum',
      name: 'Give each sum a place of its own',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each selection costs one addition and one look. There are 2ⁿ of them, 4,194,304 for 22 weights, and the search stops at the first doubled sum, usually long before.',
      idea: [
        '22 weights of at most 150,000 have sums up to 3,300,000. So make a table with a place for each possible sum and write into it which selection had this sum.',
        'There are 4,194,304 selections. They are more than there are places, so sooner or later one comes to a place that is taken. That selection and the one written there are the two pans.',
      ],
      right: 'The sums go from 0 to the weight of the whole box, which is less than 2ⁿ − 1. So there are fewer than 2ⁿ places for 2ⁿ selections, and two of them must meet. The selections come in the same order as when comparing one by one, so the first two that meet share no weight.',
      use: 'When an answer is needed for certain and the sums are small enough for a table. With larger sums a hash map takes its place.',
      views: { weights: { type: 'row', label: 'weights, the two pans in two colours' }, places: { type: 'line', label: 'a place for each sum' } },
      *steps({ weights }) {
        const whole = sum(weights), sums = [0], first = new Map([[0, 0]])
        const line = (at, tone) => ({ from: 0, to: whole, points: [...new Set(sums)], ...(at === undefined ? {} : { at: { s: at } }), ...(tone ? { tone } : {}) })
        yield { at: 'begin', say: `The sums go from 0 to ${whole}. That is ${whole + 1} places for 2${'⁰¹²³⁴⁵⁶'[weights.length]} = ${2 ** weights.length} selections, so two must meet. The empty one sits at 0.`, vars: {}, weights: { cells: weights }, places: line() }
        for (let i = 0; i < weights.length; i++) {
          const fresh = []
          for (let m = 0; m < 1 << i; m++) {
            const s = sums[m] + weights[i], me = m + (1 << i)
            if (first.has(s)) {
              const other = first.get(s)
              if (fresh.length) yield { at: ['add', 'look', 'keep'], say: `Add ${weights[i]} to the selections so far: ${fresh.join(', ')} ${fresh.length === 1 ? 'is a free place' : 'are free places'}.`, vars: { weight: weights[i] }, weights: { cells: weights, tone: { now: [i], kept: range(0, i) } }, places: line(undefined, { now: fresh }) }
              yield { at: ['add', 'look', 'found'], say: `${said(weights, me, s)}, but place ${s} is taken by ${plus(weights, other)}. These are the two pans.`, vars: { weight: weights[i], s }, weights: { cells: weights, tone: pans(weights, me, other) }, places: line(s, { good: [s] }) }
              return [picked(weights, me), picked(weights, other)]
            }
            first.set(s, me)
            sums.push(s)
            fresh.push(s)
          }
          yield { at: ['add', 'look', 'keep'], say: `Add ${weights[i]} to ${i ? `each of the ${1 << i} selections so far` : 'the empty selection'}: ${fresh.join(', ')}. ${fresh.length === 1 ? 'The place is' : 'All places are'} still free.`, vars: { weight: weights[i] }, weights: { cells: weights, tone: { now: [i], kept: range(0, i) } }, places: line(undefined, { now: fresh }) }
        }
      },
      code: {
        python: `
def balance(weights):
    def pick(group):
        return [w for i, w in enumerate(weights) if group >> i & 1]

    first = [-1] * (sum(weights) + 1)                 #@ begin
    first[0], sums = 0, [0]                           #@ begin
    for i, weight in enumerate(weights):
        for group in range(1 << i):
            s = sums[group] + weight                  #@ add
            if first[s] >= 0:                         #@ look
                return [pick(group + (1 << i)), pick(first[s])]  #@ found
            first[s] = group + (1 << i)               #@ keep
            sums.append(s)                            #@ keep
`,
        js: `
function balance(weights) {
  const pick = (group) => weights.filter((_, i) => (group >> i) & 1);
  const first = new Array(weights.reduce((a, b) => a + b) + 1).fill(-1);  //@ begin
  const sums = [0];                                   //@ begin
  first[0] = 0;                                       //@ begin
  for (let i = 0; i < weights.length; i++) {
    for (let group = 0; group < 1 << i; group++) {
      const s = sums[group] + weights[i];             //@ add
      if (first[s] >= 0) {                            //@ look
        return [pick(group + (1 << i)), pick(first[s])];  //@ found
      }
      first[s] = group + (1 << i);                    //@ keep
      sums.push(s);                                   //@ keep
    }
  }
}
`,
        java: `
import java.util.Arrays;
import java.util.stream.IntStream;

class Solution {
  static int[] pick(int[] weights, int group) {
    return IntStream.range(0, weights.length).filter(i -> (group >> i & 1) == 1)
        .map(i -> weights[i]).toArray();
  }

  static int[][] balance(int[] weights) {
    int[] first = new int[Arrays.stream(weights).sum() + 1];  //@ begin
    int[] sums = new int[1 << weights.length];        //@ begin
    Arrays.fill(first, -1);                           //@ begin
    first[0] = 0;                                     //@ begin
    for (int i = 0; i < weights.length; i++) {
      for (int group = 0; group < 1 << i; group++) {
        int s = sums[group] + weights[i];             //@ add
        if (first[s] >= 0) {                          //@ look
          return new int[][] {pick(weights, group + (1 << i)), pick(weights, first[s])};  //@ found
        }
        first[s] = group + (1 << i);                  //@ keep
        sums[group + (1 << i)] = s;                   //@ keep
      }
    }
    return new int[2][0];
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> pick(const vector<int>& weights, int group) {
  vector<int> pan;
  for (int i = 0; i < (int)weights.size(); i++) {
    if (group >> i & 1) pan.push_back(weights[i]);
  }
  return pan;
}

vector<vector<int>> balance(const vector<int>& weights) {
  vector<int> first(accumulate(weights.begin(), weights.end(), 0) + 1, -1);  //@ begin
  vector<int> sums = {0};                             //@ begin
  first[0] = 0;                                       //@ begin
  for (int i = 0; i < (int)weights.size(); i++) {
    for (int group = 0; group < 1 << i; group++) {
      int s = sums[group] + weights[i];               //@ add
      if (first[s] >= 0) {                            //@ look
        return {pick(weights, group + (1 << i)), pick(weights, first[s])};  //@ found
      }
      first[s] = group + (1 << i);                    //@ keep
      sums.push_back(s);                              //@ keep
    }
  }
  return {{}, {}};
}
`,
      },
    },
    {
      id: 'draw-by-chance',
      name: 'Draw selections by chance',
      time: 'O(n · √s)', space: 'O(√s)', growth: false,
      cost: 'With s possible sums a double comes after about 1.25 · √s draws on average. For 3.3 million sums that is about 2,300 draws, each with up to n additions.',
      idea: [
        'In a class of 23 children the odds are better than even that two share a birthday, although a year has 365 days. Each child is compared with all others, and the number of pairs grows much faster than the class.',
        'So do not go through the selections in order. Draw one by chance, remember its sum, and draw again until a sum comes that you know from another selection.',
        'Now the two may share weights. Take these off both pans. Each side loses the same, so they still balance.',
      ],
      right: 'Two different selections with the same sum stay different when the shared weights go. Then at least one pan holds something, so it weighs more than 0, and the other one weighs as much. A double must come, because the small generator in the code goes through all numbers below 2³¹ − 1 once, and so every selection is drawn at some time.',
      use: 'When there are far more weights than 22, or their sums are spread widely, and a long run now and then does no harm.',
      views: { weights: { type: 'row', label: 'weights, the two pans in two colours' }, places: { type: 'line', label: 'sums that were drawn so far' } },
      *steps({ weights }) {
        const n = weights.length, seen = new Map(), whole = sum(weights)
        const show = (s, tone = {}) => ({ from: 0, to: whole, points: [...seen.keys()], ...(s === undefined ? {} : { at: { s } }), tone })
        let x = 25
        yield { at: 'begin', say: 'Nothing is drawn yet. The small generator in the code begins with 25 and then gives numbers that look like chance.', vars: {}, weights: { cells: weights }, places: show() }
        for (;;) {
          x = (x * 48271) % 2147483647
          const group = x % (1 << n), s = sum(picked(weights, group))
          if (!seen.has(s)) {
            seen.set(s, group)
            yield { at: ['draw', 'add', 'look', 'keep'], say: `Drawn: ${group ? said(weights, group, s) : 'the empty selection, which is 0'}. ${seen.size === 1 ? 'Remember it.' : 'No selection before had this sum.'}`, vars: { s }, weights: { cells: weights, tone: { now: bits(group) } }, places: show(s, { now: [s] }) }
            continue
          }
          const other = seen.get(s), both = group & other
          if (other === group) {
            yield { at: ['draw', 'add', 'look', 'keep'], say: `Drawn: ${group ? said(weights, group, s) : 'the empty selection'}. It is the same selection as before, so it does not help.`, vars: { s }, weights: { cells: weights, tone: { gone: bits(group) } }, places: show(s, { gone: [s] }) }
            continue
          }
          yield { at: ['draw', 'add', 'look'], say: `Drawn: ${said(weights, group, s)}. The sum ${s} is known from ${plus(weights, other)}.`, vars: { s }, weights: { cells: weights, tone: both ? { now: bits(group & ~both), pair: bits(other & ~both), bad: bits(both) } : pans(weights, group, other) }, places: show(s, { good: [s] }) }
          yield { at: 'found', say: `${both ? `Both have the ${picked(weights, both).join(' and the ')}, so it stays in the box` : 'They share no weight'}. Left: ${plus(weights, group & ~both)}. Right: ${plus(weights, other & ~both)}. Each pan holds ${sum(picked(weights, group & ~both))}.`, vars: {}, weights: { cells: weights, tone: { ...pans(weights, group & ~both, other & ~both), gone: bits(both) } }, places: show(s, { good: [s] }) }
          return [picked(weights, group & ~both), picked(weights, other & ~both)]
        }
      },
      code: {
        python: `
def balance(weights):
    def pick(group):
        return [w for i, w in enumerate(weights) if group >> i & 1]

    seen, x = {}, 25                                  #@ begin
    while True:
        x = x * 48271 % 2147483647                    #@ draw
        group = x % (1 << len(weights))               #@ draw
        s = sum(pick(group))                          #@ add
        other = seen.get(s, group)                    #@ look
        if other != group:                            #@ look
            return [pick(group & ~other), pick(other & ~group)]  #@ found
        seen[s] = group                               #@ keep
`,
        js: `
function balance(weights) {
  const pick = (group) => weights.filter((_, i) => (group >> i) & 1);
  const seen = new Map();                             //@ begin
  let x = 25;                                         //@ begin
  while (true) {
    x = (x * 48271) % 2147483647;                     //@ draw
    const group = x % (1 << weights.length);          //@ draw
    const s = pick(group).reduce((a, b) => a + b, 0);  //@ add
    const other = seen.get(s) ?? group;               //@ look
    if (other !== group) {                            //@ look
      return [pick(group & ~other), pick(other & ~group)];  //@ found
    }
    seen.set(s, group);                               //@ keep
  }
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;
import java.util.stream.IntStream;

class Solution {
  static int[] pick(int[] weights, int group) {
    return IntStream.range(0, weights.length).filter(i -> (group >> i & 1) == 1)
        .map(i -> weights[i]).toArray();
  }

  static int[][] balance(int[] weights) {
    Map<Integer, Integer> seen = new HashMap<>();     //@ begin
    long x = 25;                                      //@ begin
    while (true) {
      x = x * 48271 % 2147483647;                     //@ draw
      int group = (int) (x % (1 << weights.length));  //@ draw
      int s = IntStream.of(pick(weights, group)).sum();  //@ add
      int other = seen.getOrDefault(s, group);        //@ look
      if (other != group) {                           //@ look
        return new int[][] {pick(weights, group & ~other), pick(weights, other & ~group)};  //@ found
      }
      seen.put(s, group);                             //@ keep
    }
  }
}
`,
        cpp: `
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> pick(const vector<int>& weights, int group) {
  vector<int> pan;
  for (int i = 0; i < (int)weights.size(); i++) {
    if (group >> i & 1) pan.push_back(weights[i]);
  }
  return pan;
}

vector<vector<int>> balance(const vector<int>& weights) {
  unordered_map<int, int> seen;                       //@ begin
  long long x = 25;                                   //@ begin
  while (true) {
    x = x * 48271 % 2147483647;                       //@ draw
    int group = x % (1 << weights.size());            //@ draw
    vector<int> pan = pick(weights, group);           //@ add
    int s = accumulate(pan.begin(), pan.end(), 0);    //@ add
    int other = seen.count(s) ? seen[s] : group;      //@ look
    if (other != group) {                             //@ look
      return {pick(weights, group & ~other), pick(weights, other & ~group)};  //@ found
    }
    seen[s] = group;                                  //@ keep
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the next one on the lighter pan',
      js: `
function balance(weights) {
  const left = [], right = [], sum = (pan) => pan.reduce((a, b) => a + b, 0);
  for (const w of [...weights].sort((a, b) => b - a)) (sum(left) <= sum(right) ? left : right).push(w);
  return [left, right];
}
`,
    },
    { name: 'Leaves a shared weight on both pans', js: slip({ order: 'm = (1 << n) - 1; m > 0; m--' }) },
    {
      name: 'Tries only one or two on each pan',
      js: `
function balance(weights) {
  const seen = new Map(weights.map((w) => [w, [w]]));
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < i; j++) {
      const s = weights[i] + weights[j];
      if (seen.has(s)) return [[weights[i], weights[j]], seen.get(s)];
      seen.set(s, [weights[i], weights[j]]);
    }
  }
  return [[], []];
}
`,
    },
    {
      name: 'Puts all weights on the balance',
      js: `
function balance(weights) {
  const all = weights.reduce((a, b) => a + b, 0), from = new Map([[0, []]]);
  for (const w of weights) for (const [s, pan] of [...from]) if (!from.has(s + w) && 2 * (s + w) <= all) from.set(s + w, [...pan, w]);
  const left = from.get(all / 2) ?? [];
  return [left, weights.filter((w) => !left.includes(w))];
}
`,
    },
    { name: 'Adds up in 16 bits', js: slip({ key: 's & 65535' }) },
  ],
  mistakes: [
    { title: 'Everything has to go somewhere', text: 'The weights need not all be used. Sharing out the whole box is another task, and often impossible, for example when the sum is odd.', wrong: 'Puts all weights on the balance', shows: { weights: [2, 3, 7, 1] } },
    { title: 'Always onto the lighter pan', text: 'That keeps the pans close to each other, but close is not equal. And once a weight lies there, it is never taken away again.', wrong: 'Puts the next one on the lighter pan', shows: { weights: [5, 1, 3, 4] } },
    { title: 'The same weight on both pans', text: 'Two selections with equal sums may have a weight in common. Take it off both sides. If you go through the selections in the order of the code above, the first hit has none, but in any other order you have to check.', wrong: 'Leaves a shared weight on both pans', shows: { weights: [1, 3, 2, 5] } },
    { title: 'Only pairs', text: 'With many heavy weights two pairs of the same sum turn up quickly. But that is luck. The proof speaks of all selections, so the search must be ready to go through all of them.', wrong: 'Tries only one or two on each pan', shows: { weights: [1, 2, 7, 4] } },
  ],
  questions: [
    { q: 'Why is there always a way?', a: '22 weights have 2²² = 4,194,304 selections, and the sums lie between 0 and 3,300,000. That is fewer places than selections, so at least two share a place. This is called the pigeonhole principle. It says that a pair exists, but not where.' },
    { q: 'What if the weights were larger?', a: 'Then it can be impossible. With 1, 2, 4, 8 and so on every selection has a sum of its own. For 22 weights there are sets of this kind whose heaviest is under 1,100,000, so some bound is needed.' },
    { q: 'Why not try left, right or box for each weight?', a: 'That makes 3²² cases, about 31 billion. Selections need only two choices for each weight, and the table brings the two sides together. It is the same idea as meeting in the middle.' },
    { q: 'How long can the draws take?', a: 'There is no firm limit, only an average. After about 8,000 draws among 3.3 million sums, more than 99.99 percent of all runs are done. And where sums crowd together, as they do around the middle, doubles come sooner still.' },
  ],
  related: ['split-into-two-equal-sums', 'reach-a-sum-with-forty-numbers', 'sums-of-all-selections', 'cost-to-bring-all-to-one-height-many-questions'],
}
