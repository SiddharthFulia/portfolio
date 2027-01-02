const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
// One bar for each part, with its answer as soon as it is known
const partBars = (parts, answers) => ({ bars: parts.map(([first, last], q) => [first, last, answers[q] === null ? '?' : String(answers[q])]), row: parts.map((_, q) => q) })
const closestOf = (list) => { const s = [...list].sort((a, b) => a - b); return Math.min(...s.slice(1).map((x, i) => x - s[i])) }

// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = (cells) => `
function closestPairs(pearls, parts) {
  const n = pearls.length, far = 1e9, heaviest = pearls.reduce((a, b) => Math.max(a, b));
  const ending = pearls.map(() => []), answers = parts.map(() => 0), done = new Array(n).fill(-1);
  parts.forEach(([, last], number) => ending[last].push(number));
  let waiting = parts.length;
  for (let width = 1; waiting; width *= 2) {
    const latest = new Int32Array(Math.floor(heaviest / width) + 5).fill(-1);
    const least = new Array(n).fill(far), tops = new Array((n >> 8) + 2).fill(far);
    let reach = -1;
    for (let j = 0; j < n; j++) {
      const cell = Math.floor(pearls[j] / width) + 2, old = done[j];
      reach = Math.max(reach, old);
      for (const c of ${cells}) {
        const i = latest[c];
        if (i <= old) continue;
        const gap = Math.abs(pearls[j] - pearls[i]);
        if (gap >= 2 * width) continue;
        reach = Math.max(reach, i);
        least[i] = Math.min(least[i], gap);
        tops[i >> 8] = Math.min(tops[i >> 8], gap);
      }
      latest[cell] = j;
      done[j] = reach;
      ending[j] = ending[j].filter((number) => {
        const first = parts[number][0];
        if (first > reach) return true;
        const block = (first >> 8) + 1;
        let best = far;
        for (let i = first; i < block << 8 && i < n; i++) best = Math.min(best, least[i]);
        for (let b = block; b < tops.length; b++) best = Math.min(best, tops[b]);
        answers[number] = best;
        waiting--;
        return false;
      });
    }
  }
  return answers;
}
`

export default {
  rank: 29027,
  title: 'Two closest values in a range',
  known: ['offline queries', 'sweep over the right end', 'bucketing by powers of two'],
  also: ['minimum absolute difference queries', 'closest pair in a subarray', 'range closest pair', 'mo algorithm with rollback'],
  level: 'very hard',
  sections: ['range-queries', 'hashing'],
  parts: { 'offline-methods': 'many-questions-at-once' },
  tags: ['offline queries', 'sweep line', 'sorting', 'square root blocks'],
  topics: ['arrays', 'sorting', 'hash-tables'],
  about: 'Each customer may look at one part of a string of pearls. Which two pearls in it match best, for a pair of earrings?',

  task: [
    'A jeweller has threaded many pearls on a string, in the order in which they came in. Pearl `i` weighs `pearls[i]` milligrams.',
    'For a pair of earrings a customer wants two pearls that weigh nearly the same. Each customer may choose from one part of the string. The part `[first, last]` holds the pearls from place `first` to place `last`, both included, and these are always at least two.',
    'Return for each part the smallest difference in weight between two of its pearls. If two weigh the same, it is 0. No pearl is taken off, so each customer finds the whole string.',
  ],
  call: {
    name: 'closestPairs',
    takes: {
      pearls: { type: 'int[]', label: 'Weight of each pearl', min: 1, max: 1000000, least: 2, upTo: 100000, most: 8 },
      parts: { type: 'int[][]', label: 'Parts: first, last', min: 0, max: 99999, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'int[]',
    valid({ pearls, parts }) {
      for (const p of parts) {
        if (p.length !== 2) return 'Parts: each one needs two places, such as [0, 3].'
        if (p[0] >= p[1]) return `Parts: ${p[0]} to ${p[1]} does not hold two pearls. The second place has to be larger.`
        if (p[1] >= pearls.length) return `Parts: there is no place ${p[1]}. The last one is ${pearls.length - 1}.`
      }
    },
  },
  examples: [
    { in: { pearls: [31, 12, 47, 20, 28, 51, 14], parts: [[0, 3], [1, 6], [2, 5], [4, 5]] }, out: [8, 2, 4, 23], why: 'The first part holds 31, 12, 47 and 20, and 12 and 20 are the closest. In the second 12 and 14 match best, in the third 47 and 51. The last one has only 28 and 51.' },
    { in: { pearls: [4, 4, 9], parts: [[0, 2], [1, 2]] }, out: [0, 5], why: 'The whole string has two pearls of 4. In the part from place 1 on there is only one of them left, and 9 − 4 is 5.' },
  ],
  limits: [
    { is: '2 to 100,000 pearls, 1 to 100,000 parts', so: 'Sorting each part takes billions of steps. Comparing each pearl with all before it makes 5 billion pairs, and that is too many as well.' },
    { is: 'Weights from 1 to 1,000,000', so: 'The weights are whole numbers, and there are only 20 powers of two up to the heaviest one.' },
  ],
  time: 2000,
  hints: [
    'Let the right end move over the string once, and answer each part when its last pearl has come in. What do you have to remember for each left end?',
    'Most pairs are useless. Ask first which parts hold a pair closer than 2, then closer than 4, then closer than 8. When a part comes to the next question, what do you know about all its pearls?',
    'If no two pearls of a part are closer than `w`, then each stretch of `w` weights holds at most one of them. So for a new pearl it is enough to look at the latest pearl of a few stretches nearby.',
  ],
  asks: {
    views: { pearls: { type: 'row', label: 'weight of the pearls, place 0, 1, 2 …' }, parts: { type: 'intervals', label: 'parts, with the smallest difference' } },
    *steps({ pearls, parts }) {
      const answers = parts.map(() => null), draw = (say, tone = {}, bar = {}) => ({ say, pearls: { cells: pearls, tone }, parts: { ...partBars(parts, answers), tone: bar } })
      const inside = (q) => pearls.slice(parts[q][0], parts[q][1] + 1)
      const pair = (q) => { const gap = closestOf(inside(q)), [first, last] = parts[q]; for (let i = first; i <= last; i++) for (let j = i + 1; j <= last; j++) if (Math.abs(pearls[i] - pearls[j]) === gap) return [i, j] }
      yield draw(`A string of ${pearls.length} pearls, and ${parts.length} customers. Each one may look at one part of it.`)
      const [first, last] = parts[0], [i, j] = pair(0)
      yield draw(`The first part holds ${words(inside(0))}. Any two of them may become a pair, also two that do not hang side by side.`, { now: range(first, last + 1) }, { now: [0] })
      answers[0] = closestOf(inside(0))
      yield draw(`${pearls[i]} and ${pearls[j]} are the closest. They differ by ${answers[0]}.`, { good: [i, j], now: range(first, last + 1).filter((x) => x !== i && x !== j) }, { good: [0] })
      if (parts.length > 1) {
        const [a, b] = pair(1)
        answers[1] = closestOf(inside(1))
        yield draw(`The next part is another choice from the same string. Here ${pearls[a]} and ${pearls[b]} are best, with ${answers[1]}.`, { good: [a, b], now: range(parts[1][0], parts[1][1] + 1).filter((x) => x !== a && x !== b) }, { good: [1] })
      }
      parts.forEach((_, q) => { answers[q] = closestOf(inside(q)) })
      yield draw(`So the answer is ${words(answers)}, in the order of the parts.`, {}, { good: range(0, parts.length) })
    },
  },
  hidden: [
    { name: 'Two pearls, far apart', in: { pearls: [1, 1000000], parts: [[0, 1]] }, breaks: 'Beginning with a smallest difference that is too small. The lightest and the heaviest pearl differ by 999,999, and there is no other pair.' },
    { name: 'The same weight twice', in: { pearls: [8, 3, 8], parts: [[0, 2], [0, 1]] }, breaks: 'Putting the weights into a set first. It swallows the second 8, and so the best pair of all.', catches: ['Drops equal weights'] },
    { name: 'Three of a kind', in: { pearls: [6, 6, 6, 2], parts: [[0, 3], [2, 3], [0, 2]] }, breaks: 'Keeping each weight only once. In the whole string only 6 and 2 would be left, with a difference of 4 instead of 0.', catches: ['Drops equal weights'] },
    { name: 'At both ends of the part', in: { pearls: [10, 40, 11], parts: [[0, 2], [0, 1]] }, breaks: 'Leaving out the pearl at `last`. It belongs to the part, and here it is half of the best pair.', catches: ['Leaves out the last pearl', 'Compares only neighbours on the string'] },
    { name: 'A good part, then a poor one', in: { pearls: [5, 6, 90, 30], parts: [[0, 1], [2, 3]] }, breaks: 'Keeping the smallest difference of the part before. It can only get smaller, and the second customer needs 60.', catches: ['Keeps the best of the part before'] },
    { name: 'On two sides of a border', in: { pearls: [16, 13, 30], parts: [[0, 2], [1, 2]] }, breaks: 'Comparing a pearl only with those in its own stretch of weights. 13 and 16 are close, but 16 is where a new stretch begins.', catches: ['Looks only into its own stretch'] },
    { name: 'The lighter one came first', in: { pearls: [23, 28, 10], parts: [[0, 2], [0, 1]] }, breaks: 'Looking only for a heavier partner. When 28 comes in, its partner 23 is already there, and it is lighter.', catches: ['Finds only heavier partners'] },
    { name: 'Largest size, no two alike', size: 100000, make: (r, n) => ({ pearls: r.shuffle(range(1, n + 1)).map((x) => x * 10), parts: range(0, n).map(() => { const a = r.int(0, n - 2); return [a, r.int(a + 1, n - 1)] }) }), breaks: 'Comparing each pearl with all before it. No weight comes twice, so there is no early end, and 5 billion pairs are left.', catches: ['sort-each-part', 'walk-back-from-each-pearl'] },
    { name: 'Largest size, always half as heavy', size: 100000, make: (r, n) => ({ pearls: range(0, n).map((i) => 1000000 >> (i % 20)), parts: range(0, n).map(() => { const a = r.int(0, n - 2); return [a, Math.min(n - 1, a + r.int(1, 19))] }) }), want: ({ pearls, parts }) => parts.map(([a, b]) => closestOf(pearls.slice(a, b + 1))), breaks: 'A way that hopes for close pairs. No part is longer than 20 pearls, and in many of them even the two best are far apart.', catches: ['walk-back-from-each-pearl'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting each part for itself. On average a part holds a third of the string, and there are 100,000 of them.', catches: ['sort-each-part', 'walk-back-from-each-pearl'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 8), top = size ? 1000000 : r.pick([9, 30, 99]), count = size ?? r.int(1, 5)
    return { pearls: r.ints(n, 1, top), parts: r.list(count, () => { const a = r.int(0, n - 2); return [a, r.int(a + 1, n - 1)] }) }
  },
  worst: (n) => ({ pearls: range(0, n).map((i) => 1 + ((i * 7919) % 999983)), parts: range(0, n).map((i) => [Math.floor((i * (n - 1)) / (2 * n)), n - 1 - (i % Math.max(1, n >> 2))]) }),

  approaches: [
    {
      id: 'sort-each-part',
      name: 'Sort each part',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'A part can hold all n pearls, and sorting them takes n log n steps. With q = 100,000 parts of 33,000 pearls on average that is more than 40 billion.',
      idea: [
        'Lay the pearls of the part in order of weight. Then the two closest ones lie side by side, and one walk along the row finds them.',
        'Do the same again for the next part. Nothing is kept.',
      ],
      right: 'Take any two pearls that do not lie side by side in the sorted row. Between them lies a third one, and it is at least as close to both. So the smallest difference is always found between neighbours.',
      use: 'For a few parts, or when all of them are short.',
      views: { pearls: { type: 'row', label: 'weight of the pearls, place 0, 1, 2 …' }, sorted: { type: 'row', label: 'the pearls of this part, sorted' }, parts: { type: 'intervals', label: 'parts, with the smallest difference' } },
      *steps({ pearls, parts }) {
        const answers = parts.map(() => null)
        for (let q = 0; q < parts.length; q++) {
          const [first, last] = parts[q], s = pearls.slice(first, last + 1).sort((a, b) => a - b), best = closestOf(s), i = range(0, s.length - 1).find((x) => s[x + 1] - s[x] === best)
          yield { at: 'sort', say: `Part ${q} goes from place ${first} to ${last}. Sort its ${last - first + 1} pearls.`, vars: { first, last }, pearls: { cells: pearls, tone: { now: range(first, last + 1) } }, sorted: { cells: s }, parts: { ...partBars(parts, answers), tone: { now: [q] } } }
          answers[q] = best
          yield { at: 'neighbours', say: `Compare neighbours only. ${s[i]} and ${s[i + 1]} are the closest: ${best}.`, vars: { first, last }, pearls: { cells: pearls, tone: { now: range(first, last + 1) } }, sorted: { cells: s, tone: { good: [i, i + 1] } }, parts: { ...partBars(parts, answers), tone: { good: [q] } } }
        }
        yield { at: 'end', say: 'Every part has its answer.', vars: {}, pearls: { cells: pearls }, sorted: { cells: [] }, parts: partBars(parts, answers) }
        return answers
      },
      code: {
        python: `
def closest_pairs(pearls, parts):
    answers = []
    for first, last in parts:
        row = sorted(pearls[first:last + 1])                      #@ sort
        answers.append(min(b - a for a, b in zip(row, row[1:])))  #@ neighbours
    return answers                                                #@ end
`,
        js: `
function closestPairs(pearls, parts) {
  return parts.map(([first, last]) => {                                  //@ end
    const row = pearls.slice(first, last + 1).sort((a, b) => a - b);     //@ sort
    let best = Infinity;                                                 //@ neighbours
    for (let i = 1; i < row.length; i++) best = Math.min(best, row[i] - row[i - 1]);  //@ neighbours
    return best;                                                         //@ neighbours
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] closestPairs(int[] pearls, int[][] parts) {
    int[] answers = new int[parts.length];
    for (int q = 0; q < parts.length; q++) {
      int[] row = Arrays.copyOfRange(pearls, parts[q][0], parts[q][1] + 1);  //@ sort
      Arrays.sort(row);                                                  //@ sort
      int best = Integer.MAX_VALUE;                                      //@ neighbours
      for (int i = 1; i < row.length; i++) best = Math.min(best, row[i] - row[i - 1]);  //@ neighbours
      answers[q] = best;                                                 //@ neighbours
    }
    return answers;                                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> closestPairs(const vector<int>& pearls, const vector<vector<int>>& parts) {
  vector<int> answers;
  for (const auto& part : parts) {
    vector<int> row(pearls.begin() + part[0], pearls.begin() + part[1] + 1);  //@ sort
    sort(row.begin(), row.end());                                        //@ sort
    int best = INT_MAX;                                                  //@ neighbours
    for (size_t i = 1; i < row.size(); i++) best = min(best, row[i] - row[i - 1]);  //@ neighbours
    answers.push_back(best);                                             //@ neighbours
  }
  return answers;                                                        //@ end
}
`,
      },
    },
    {
      id: 'walk-back-from-each-pearl',
      name: 'Let the right end move, and walk back',
      time: 'O(n² + q)', space: 'O(n + q)', growth: false,
      cost: 'Each of the n pearls is compared with all before it. For 100,000 pearls these are 5 billion pairs. The parts themselves cost only one look each.',
      idea: [
        'Answer the parts in the order of their last place. When the pearl at `last` has come in, only pairs up to there exist, so nothing has to be taken away again.',
        'Keep for each place `i` the smallest difference between `i` and the newest pearl: `best[i]`. A new pearl walks back along the string and carries the smallest difference it has met so far. Wherever that is smaller than `best[i]`, it goes in.',
        'A part that ends here finds its answer in `best[first]`.',
      ],
      right: '`best[i]` is the smallest difference of all pairs that lie completely from i to the newest pearl. A new pearl adds only pairs with itself. The ones that fit behind i are those with partners from i on, and exactly their minimum is carried when the walk comes to i.',
      use: 'Up to some 10,000 pearls, with any number of parts. It is short, and the parts are nearly free.',
      views: { pearls: { type: 'row', label: 'weight of the pearls, place 0, 1, 2 …' }, best: { type: 'row', label: 'best from this place to the newest pearl' }, parts: { type: 'intervals', label: 'parts, with the smallest difference' } },
      *steps({ pearls, parts }) {
        const answers = parts.map(() => null), best = pearls.map(() => Infinity), shown = () => best.map((x) => (x === Infinity ? null : x))
        yield { at: 'begin', say: 'No pearl is in yet, so there is no pair.', vars: {}, pearls: { cells: pearls }, best: { cells: shown() }, parts: partBars(parts, answers) }
        for (let last = 0; last < pearls.length; last++) {
          let closest = Infinity
          const fresh = [], order = range(0, last).sort((a, b) => Math.abs(pearls[a] - pearls[last]) - Math.abs(pearls[b] - pearls[last]))
          for (let i = last - 1; i >= 0; i--) {
            closest = Math.min(closest, Math.abs(pearls[i] - pearls[last]))
            if (closest < best[i]) { best[i] = closest; fresh.push(i) }
          }
          yield { at: last ? ['walk', ...(fresh.length ? ['keep'] : [])] : 'walk', say: last ? `${pearls[last]} comes in and walks back. ${fresh.length ? `The closest it meets is ${pearls[order[0]]}. ${fresh.length === 1 ? 'One place gets' : `${fresh.length} places get`} a smaller number.` : 'Nowhere is it better than what is known.'}` : `${pearls[0]} is the first pearl. There is nothing before it.`, vars: { last }, pearls: { cells: pearls, tone: { now: [last], ...(fresh.length ? { pair: [order[0]] } : {}), gone: range(last + 1, pearls.length) } }, best: { cells: shown(), tone: { now: fresh } }, parts: partBars(parts, answers) }
          const here = parts.flatMap(([, end], q) => (end === last ? [q] : []))
          if (here.length) {
            for (const q of here) answers[q] = best[parts[q][0]]
            yield { at: 'answer', say: `${here.length === 1 ? `Part ${here[0]} ends` : `Parts ${words(here)} end`} here. ${here.map((q) => `Place ${parts[q][0]} says ${answers[q]}`).join(', ')}.`, vars: { last }, pearls: { cells: pearls, tone: { now: [last], gone: range(last + 1, pearls.length) } }, best: { cells: shown(), tone: { good: here.map((q) => parts[q][0]) } }, parts: { ...partBars(parts, answers), tone: { good: here } } }
          }
        }
        yield { at: 'end', say: 'The last pearl is in, and every part has its answer.', vars: {}, pearls: { cells: pearls }, best: { cells: shown() }, parts: partBars(parts, answers) }
        return answers
      },
      code: {
        python: `
def closest_pairs(pearls, parts):
    ending = [[] for _ in pearls]                                 #@ begin
    for number, (first, last) in enumerate(parts):
        ending[last].append((number, first))                      #@ begin
    best, answers = [10 ** 9] * len(pearls), [0] * len(parts)     #@ begin
    for last, weight in enumerate(pearls):
        closest = 10 ** 9                                         #@ walk
        for i in range(last - 1, -1, -1):                         #@ walk
            closest = min(closest, abs(pearls[i] - weight))       #@ walk
            if closest < best[i]:
                best[i] = closest                                 #@ keep
        for number, first in ending[last]:
            answers[number] = best[first]                         #@ answer
    return answers                                                #@ end
`,
        js: `
function closestPairs(pearls, parts) {
  const ending = pearls.map(() => []);                                   //@ begin
  parts.forEach(([, last], number) => ending[last].push(number));        //@ begin
  const best = new Int32Array(pearls.length).fill(1e9);                  //@ begin
  const answers = new Array(parts.length).fill(0);                       //@ begin
  for (let last = 0; last < pearls.length; last++) {
    const weight = pearls[last];                                         //@ walk
    let closest = 1e9;                                                   //@ walk
    for (let i = last - 1; i >= 0; i--) {                                //@ walk
      closest = Math.min(closest, Math.abs(pearls[i] - weight));         //@ walk
      if (closest < best[i]) best[i] = closest;                          //@ keep
    }
    for (const number of ending[last]) answers[number] = best[parts[number][0]];  //@ answer
  }
  return answers;                                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] closestPairs(int[] pearls, int[][] parts) {
    List<List<Integer>> ending = new ArrayList<>();                      //@ begin
    for (int i = 0; i < pearls.length; i++) ending.add(new ArrayList<>());  //@ begin
    for (int q = 0; q < parts.length; q++) ending.get(parts[q][1]).add(q);  //@ begin
    int[] best = new int[pearls.length], answers = new int[parts.length];   //@ begin
    Arrays.fill(best, Integer.MAX_VALUE);                                //@ begin
    for (int last = 0; last < pearls.length; last++) {
      int weight = pearls[last], closest = Integer.MAX_VALUE;            //@ walk
      for (int i = last - 1; i >= 0; i--) {                              //@ walk
        closest = Math.min(closest, Math.abs(pearls[i] - weight));       //@ walk
        if (closest < best[i]) best[i] = closest;                        //@ keep
      }
      for (int q : ending.get(last)) answers[q] = best[parts[q][0]];     //@ answer
    }
    return answers;                                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> closestPairs(const vector<int>& pearls, const vector<vector<int>>& parts) {
  const int n = pearls.size(), q = parts.size();
  vector<vector<int>> ending(n);                                         //@ begin
  for (int k = 0; k < q; k++) ending[parts[k][1]].push_back(k);          //@ begin
  vector<int> best(n, INT_MAX), answers(q);                              //@ begin
  for (int last = 0; last < n; last++) {
    int weight = pearls[last], closest = INT_MAX;                        //@ walk
    for (int i = last - 1; i >= 0; i--) {                                //@ walk
      closest = min(closest, abs(pearls[i] - weight));                   //@ walk
      if (closest < best[i]) best[i] = closest;                          //@ keep
    }
    for (int k : ending[last]) answers[k] = best[parts[k][0]];           //@ answer
  }
  return answers;                                                        //@ end
}
`,
      },
    },
    {
      id: 'stretches-that-double',
      name: 'Ask for twice the distance, round by round',
      time: 'O(n log w + q √n)', space: 'O(n + w)', growth: false,
      cost: 'With w as the heaviest weight there are at most log w = 20 rounds. In each of them every pearl looks at five stretches. Each part is answered once, by a look at the numbers of about 250 places and the notes of 400 blocks.',
      idea: [
        'Work in rounds with `width` 1, 2, 4, 8 and so on. Each round answers the parts that hold a pair closer than `2 · width`. The others wait for the next round.',
        'A part that still waits holds no pair closer than `width`. So cut the weights into stretches as long as `width`: each stretch holds at most one pearl of the part, the latest one. Two pearls closer than `2 · width` lie at most two stretches apart. A new pearl therefore needs only the latest pearl of its own stretch and of two on each side.',
        'For each pair keep its difference at the place of the earlier pearl, in `least`. `reach` is the largest such place. A part that ends here has a pair exactly if it begins at `reach` or before.',
        'Its answer is the smallest number in `least` from `first` on. To find it quickly, note the smallest one of each block of 256 places.',
      ],
      right: 'Take a part that waits, and its closest pair, with a difference d from width to just below 2 · width. No stretch holds two pearls of the part, since they would differ by less than width. So when the later pearl of the pair comes in, the earlier one is still the latest of its stretch, and it is seen. It is also not skipped as done, because then the part would hold a closer pair. Nothing smaller than d can turn up, as all numbers in `least` from `first` on belong to true pairs of the part.',
      use: 'Whenever a closest or a smallest thing is asked for in many ranges: answer by size, small distances first, and use that nothing smaller is there.',
      views: { pearls: { type: 'row', label: 'weight of the pearls, place 0, 1, 2 …' }, stretch: { type: 'row', label: 'number of the stretch in this round' }, least: { type: 'row', label: 'smallest difference to a later pearl' }, parts: { type: 'intervals', label: 'parts, with the smallest difference' } },
      *steps({ pearls, parts }) {
        const n = pearls.length, answers = parts.map(() => null), done = pearls.map(() => -1)
        for (let width = 1; answers.includes(null); width *= 2) {
          const latest = new Map(), least = pearls.map(() => null), wait = range(0, parts.length).filter((q) => answers[q] === null), number = pearls.map((x) => Math.floor(x / width))
          const draw = (tone, other = {}) => ({ pearls: { cells: pearls, tone }, stretch: { cells: number, tone }, least: { cells: [...least], tone: other.least ?? {} }, parts: { ...partBars(parts, answers), tone: { kept: wait.filter((q) => answers[q] === null), ...(other.parts ?? {}) } } })
          let reach = -1, pairs = 0
          yield { at: 'round', say: `Round with width ${width}: look for pairs closer than ${2 * width}. ${width === 1 ? 'Each weight is a stretch of its own.' : `No waiting part holds two pearls closer than ${width}, so none has two in one stretch.`}`, vars: { width }, ...draw({}) }
          for (let j = 0; j < n; j++) {
            const old = done[j], seen = []
            reach = Math.max(reach, old)
            for (let c = number[j] - 2; c <= number[j] + 2; c++) {
              const i = latest.get(c) ?? -1, gap = Math.abs(pearls[j] - pearls[i])
              if (i <= old || gap >= 2 * width) continue
              reach = Math.max(reach, i)
              if (least[i] === null || gap < least[i]) { least[i] = gap; seen.push([i, gap]) }
            }
            latest.set(number[j], j)
            done[j] = reach
            pairs += seen.length
            if (seen.length) yield { at: ['look', 'pair', 'latest'], say: `${pearls[j]} is in stretch ${number[j]} and looks at ${Math.max(0, number[j] - 2)} to ${number[j] + 2}. It finds ${words(seen.map(([i, gap]) => `${pearls[i]} with ${gap}`))}.`, vars: { width, j, reach }, ...draw({ now: [j], pair: seen.map(([i]) => i), gone: range(j + 1, n) }, { least: { now: seen.map(([i]) => i) } }) }
            const here = wait.filter((q) => parts[q][1] === j && parts[q][0] <= reach)
            for (const q of here) {
              const [first] = parts[q], best = Math.min(...least.slice(first, j + 1).filter((x) => x !== null))
              answers[q] = best
              yield { at: 'answer', say: `Part ${q} ends here and begins at ${first}, not behind reach = ${reach}. The smallest number from place ${first} on is ${best}.`, vars: { width, j, reach }, ...draw({ now: range(first, j + 1), gone: range(j + 1, n) }, { least: { good: range(first, j + 1).filter((i) => least[i] === best) }, parts: { good: [q] } }) }
            }
          }
          const left = answers.filter((x) => x === null).length
          if (left) yield { at: 'wider', say: `${pairs ? 'The round is over.' : 'Nobody has found a partner.'} ${left === 1 ? 'One part still waits' : `${left} parts still wait`}. Double the width.`, vars: { width }, ...draw({}) }
        }
        yield { at: 'end', say: 'No part waits any more.', vars: {}, pearls: { cells: pearls }, stretch: { cells: [] }, least: { cells: [] }, parts: partBars(parts, answers) }
        return answers
      },
      code: {
        python: `
def closest_pairs(pearls, parts):
    n, far, heaviest = len(pearls), 10 ** 9, max(pearls)
    ending = [[] for _ in pearls]
    for number, (first, last) in enumerate(parts):
        ending[last].append(number)
    answers, waiting, done, width = [0] * len(parts), len(parts), [-1] * n, 1
    while waiting:
        latest = [-1] * (heaviest // width + 5)                   #@ round
        least, tops = [far] * n, [far] * (n // 256 + 2)           #@ round
        reach = -1                                                #@ round
        for j, weight in enumerate(pearls):
            cell, old = weight // width + 2, done[j]              #@ look
            if old > reach:
                reach = old
            for i in latest[cell - 2:cell + 3]:                   #@ look
                if i > old:
                    gap = abs(weight - pearls[i])                 #@ pair
                    if gap < 2 * width:                           #@ pair
                        reach = max(reach, i)                     #@ pair
                        if gap < least[i]:                        #@ pair
                            least[i] = gap                        #@ pair
                            tops[i >> 8] = min(tops[i >> 8], gap)
            latest[cell] = j                                      #@ latest
            done[j] = reach
            if ending[j]:
                still = [q for q in ending[j] if parts[q][0] > reach]
                for number in ending[j]:
                    first = parts[number][0]
                    if first <= reach:
                        block = (first >> 8) + 1                  #@ answer
                        near = min(least[first:block << 8])       #@ answer
                        answers[number] = min(near, min(tops[block:]))  #@ answer
                waiting -= len(ending[j]) - len(still)
                ending[j] = still
        width *= 2                                                #@ wider
    return answers                                                #@ end
`,
        js: `
function closestPairs(pearls, parts) {
  const n = pearls.length, far = 1e9, heaviest = pearls.reduce((a, b) => Math.max(a, b));
  const ending = pearls.map(() => []), answers = new Array(parts.length).fill(0);
  parts.forEach(([, last], number) => ending[last].push(number));
  const done = new Int32Array(n).fill(-1);
  let waiting = parts.length;
  for (let width = 1; waiting > 0; width *= 2) {                         //@ wider
    const latest = new Int32Array(Math.floor(heaviest / width) + 5).fill(-1);  //@ round
    const least = new Int32Array(n).fill(far);                           //@ round
    const tops = new Int32Array((n >> 8) + 2).fill(far);                 //@ round
    let reach = -1;                                                      //@ round
    for (let j = 0; j < n; j++) {
      const cell = Math.floor(pearls[j] / width) + 2, old = done[j];     //@ look
      reach = Math.max(reach, old);
      for (let c = cell - 2; c <= cell + 2; c++) {                       //@ look
        const i = latest[c];                                             //@ look
        if (i <= old) continue;
        const gap = Math.abs(pearls[j] - pearls[i]);                     //@ pair
        if (gap >= 2 * width) continue;                                  //@ pair
        reach = Math.max(reach, i);                                      //@ pair
        least[i] = Math.min(least[i], gap);                              //@ pair
        tops[i >> 8] = Math.min(tops[i >> 8], gap);
      }
      latest[cell] = j;                                                  //@ latest
      done[j] = reach;
      if (!ending[j].length) continue;
      const still = [];
      for (const number of ending[j]) {
        const first = parts[number][0], block = (first >> 8) + 1;
        if (first > reach) {
          still.push(number);
          continue;
        }
        let best = far;                                                  //@ answer
        for (let i = first; i < block << 8 && i < n; i++) best = Math.min(best, least[i]);  //@ answer
        for (let b = block; b < tops.length; b++) best = Math.min(best, tops[b]);  //@ answer
        answers[number] = best;                                          //@ answer
        waiting--;
      }
      ending[j] = still;
    }
  }
  return answers;                                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] closestPairs(int[] pearls, int[][] parts) {
    int n = pearls.length, far = 1_000_000_000, heaviest = 0, waiting = parts.length;
    for (int weight : pearls) heaviest = Math.max(heaviest, weight);
    List<List<Integer>> ending = new ArrayList<>();
    for (int i = 0; i < n; i++) ending.add(new ArrayList<>());
    for (int q = 0; q < parts.length; q++) ending.get(parts[q][1]).add(q);
    int[] answers = new int[parts.length], done = new int[n];
    Arrays.fill(done, -1);
    for (int width = 1; waiting > 0; width *= 2) {                       //@ wider
      int[] latest = new int[heaviest / width + 5], least = new int[n];  //@ round
      int[] tops = new int[n / 256 + 2];                                 //@ round
      Arrays.fill(latest, -1);                                           //@ round
      Arrays.fill(least, far);                                           //@ round
      Arrays.fill(tops, far);                                            //@ round
      int reach = -1;                                                    //@ round
      for (int j = 0; j < n; j++) {
        int cell = pearls[j] / width + 2, old = done[j];                 //@ look
        reach = Math.max(reach, old);
        for (int c = cell - 2; c <= cell + 2; c++) {                     //@ look
          int i = latest[c];                                             //@ look
          if (i <= old) continue;
          int gap = Math.abs(pearls[j] - pearls[i]);                     //@ pair
          if (gap >= 2 * width) continue;                                //@ pair
          reach = Math.max(reach, i);                                    //@ pair
          least[i] = Math.min(least[i], gap);                            //@ pair
          tops[i >> 8] = Math.min(tops[i >> 8], gap);
        }
        latest[cell] = j;                                                //@ latest
        done[j] = reach;
        if (ending.get(j).isEmpty()) continue;
        List<Integer> still = new ArrayList<>();
        for (int q : ending.get(j)) {
          int first = parts[q][0], block = (first >> 8) + 1, best = far;
          if (first > reach) {
            still.add(q);
            continue;
          }
          int stop = Math.min(n, block << 8);                            //@ answer
          for (int i = first; i < stop; i++) best = Math.min(best, least[i]);  //@ answer
          for (int b = block; b < tops.length; b++) best = Math.min(best, tops[b]);  //@ answer
          answers[q] = best;                                             //@ answer
          waiting--;
        }
        ending.set(j, still);
      }
    }
    return answers;                                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> closestPairs(const vector<int>& pearls, const vector<vector<int>>& parts) {
  const int n = pearls.size(), far = 1000000000;
  const int heaviest = *max_element(pearls.begin(), pearls.end());
  int waiting = parts.size();
  vector<vector<int>> ending(n);
  for (int q = 0; q < waiting; q++) ending[parts[q][1]].push_back(q);
  vector<int> answers(parts.size()), done(n, -1);
  for (int width = 1; waiting > 0; width *= 2) {                         //@ wider
    vector<int> latest(heaviest / width + 5, -1);                        //@ round
    vector<int> least(n, far), tops(n / 256 + 2, far);                   //@ round
    int reach = -1;                                                      //@ round
    for (int j = 0; j < n; j++) {
      int cell = pearls[j] / width + 2, old = done[j];                   //@ look
      reach = max(reach, old);
      for (int c = cell - 2; c <= cell + 2; c++) {                       //@ look
        int i = latest[c];                                               //@ look
        if (i <= old) continue;
        int gap = abs(pearls[j] - pearls[i]);                            //@ pair
        if (gap >= 2 * width) continue;                                  //@ pair
        reach = max(reach, i);                                           //@ pair
        least[i] = min(least[i], gap);                                   //@ pair
        tops[i >> 8] = min(tops[i >> 8], gap);
      }
      latest[cell] = j;                                                  //@ latest
      done[j] = reach;
      vector<int> still;
      for (int q : ending[j]) {
        int first = parts[q][0], block = (first >> 8) + 1;
        if (first > reach) {
          still.push_back(q);
          continue;
        }
        auto from = least.begin();                                       //@ answer
        int near = *min_element(from + first, from + min(n, block << 8));  //@ answer
        answers[q] = min(near, *min_element(tops.begin() + block, tops.end()));  //@ answer
        waiting--;
      }
      ending[j].swap(still);
    }
  }
  return answers;                                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only neighbours on the string',
      js: `
function closestPairs(pearls, parts) {
  return parts.map(([first, last]) => {
    let best = Infinity;
    for (let i = first + 1; i <= last; i++) best = Math.min(best, Math.abs(pearls[i] - pearls[i - 1]));
    return best;
  });
}
`,
    },
    {
      name: 'Drops equal weights',
      js: `
function closestPairs(pearls, parts) {
  return parts.map(([first, last]) => {
    const row = [...new Set(pearls.slice(first, last + 1))].sort((a, b) => a - b);
    if (row.length === 1) return 0;
    let best = Infinity;
    for (let i = 1; i < row.length; i++) best = Math.min(best, row[i] - row[i - 1]);
    return best;
  });
}
`,
    },
    {
      name: 'Leaves out the last pearl',
      js: `
function closestPairs(pearls, parts) {
  return parts.map(([first, last]) => {
    const row = pearls.slice(first, Math.max(last, first + 2)).sort((a, b) => a - b);
    let best = Infinity;
    for (let i = 1; i < row.length; i++) best = Math.min(best, row[i] - row[i - 1]);
    return best;
  });
}
`,
    },
    {
      name: 'Keeps the best of the part before',
      js: `
function closestPairs(pearls, parts) {
  let best = Infinity;
  return parts.map(([first, last]) => {
    const row = pearls.slice(first, last + 1).sort((a, b) => a - b);
    for (let i = 1; i < row.length; i++) best = Math.min(best, row[i] - row[i - 1]);
    return best;
  });
}
`,
    },
    { name: 'Looks only into its own stretch', js: slip('[cell]') },
    { name: 'Finds only heavier partners', js: slip('[cell, cell + 1, cell + 2]') },
  ],
  mistakes: [
    { title: 'Neighbours on the string', text: 'The two best pearls may hang far from each other. Only after sorting the part are they neighbours.', wrong: 'Compares only neighbours on the string', shows: { pearls: [25, 60, 27], parts: [[0, 2]] } },
    { title: 'A minimum cannot be undone', text: 'Moving a window from part to part looks tempting. But when a pearl leaves, the smallest difference may have left with it, and the old number says nothing about the next best. Go through the parts by their right end, so that nothing ever leaves.', wrong: 'Keeps the best of the part before', shows: { pearls: [3, 4, 70, 50], parts: [[0, 1], [2, 3]] } },
    { title: 'Only the own stretch', text: 'Two weights like 47 and 48 are as close as can be, and still a border may lie between them. So look at two stretches on each side as well.', wrong: 'Looks only into its own stretch', shows: { pearls: [48, 47, 60], parts: [[0, 2]] } },
    { title: 'Testing each candidate pair in each part', text: 'Even with few pairs left, a walk over all of them for every part is too slow. Sort by right end once more: a pair counts from the moment its later pearl is in, and then only its earlier place matters.' },
  ],
  questions: [
    { q: 'Why not move a window from part to part in blocks?', a: 'That works with a chain in order of weight, from which pearls are only taken out. Taking one out of a linked list is a single step, and its two neighbours are then compared. Putting them back in reverse order undoes it all. It costs about n · √q steps, 30 million here, each with jumps through memory.' },
    { q: 'Why does the width double?', a: 'Two things have to fit. Nothing closer than one stretch may be left, so that a stretch holds only one pearl of a part. And a pair must not be many stretches apart. With a factor of two, both hold, and 20 rounds reach up to a million.' },
    { q: 'How many pairs are ever noted?', a: 'At most five for each pearl and round. That is 10 million in the worst case, out of 5 billion possible pairs. All others are never better than a pair that lies inside them.' },
    { q: 'What if the weights are not whole numbers?', a: 'Then equal ones get a round of their own, and the first width is the smallest difference that can occur. With weights from a tiny to a huge scale there are more rounds, one for each doubling.' },
  ],
  related: ['close-in-place-and-in-value', 'different-values-in-a-range', 'pairs-with-the-smallest-difference', 'k-th-smallest-in-a-range'],
}
