const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const races = (n) => (n === 1 ? '1 race' : `${n} races`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export default {
  rank: 19016,
  title: 'Longest rising row with steps of at most k',
  also: ['longest increasing subsequence with difference at most k', 'LIS with limited steps'],
  level: 'hard',
  sections: ['range-queries'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'segment tree', 'coordinate compression'],
  topics: ['dp-lis', 'segment-trees'],
  about: 'Each race has to be longer than your last one, but not by too much. How many can you run in one season?',

  task: [
    'The races of a season are given in the order of their dates, and `lengths` says how many metres each one has. You want to get better bit by bit: every race you run has to be longer than the one you ran before it, but by at most `step` metres. Otherwise the jump is too large for your legs.',
    'You may begin with any race and leave out as many as you like. Return the greatest number of races you can run.',
  ],
  call: {
    name: 'mostRaces',
    takes: {
      lengths: { type: 'int[]', label: 'Lengths of the races', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      step: { type: 'int', label: 'Largest step', min: 1, max: 1000000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { lengths: [400, 600, 100, 500, 200, 300, 600, 800], step: 200 }, out: 4, why: 'Run 400, 500, 600 and 800. The row 100, 200, 300, 600, 800 would be longer, but from 300 to 600 is a step of 300.' },
    { in: { lengths: [1000, 2000, 3000], step: 1000 }, out: 3, why: 'A step of exactly 1,000 metres is still allowed.' },
    { in: { lengths: [300, 300, 900], step: 500 }, out: 1, why: 'The second 300 is not longer than the first one, and 900 is 600 metres more.' },
  ],
  limits: [
    { is: '1 to 100,000 races', so: 'Comparing each race with all earlier ones takes 5 billion steps. Each race may look at a few numbers only.' },
    { is: 'Lengths and step from 1 to 1,000,000', so: 'A length minus the step can fall below zero, so watch the lower border.' },
  ],
  hints: [
    'Suppose this race is the last one you run. Which earlier races could come right before it, and what do you need to know about each of them?',
    'Keeping just the shortest race that ends a row of each size works without the limit. Why not here? Look for a case where the longer end is the one you need later.',
    'The races that can come before have lengths in one unbroken range. So you need the largest number in a range, while single numbers keep changing. Which structure can do both quickly?',
  ],
  asks: {
    views: { lengths: { type: 'row', label: 'lengths of the races, in metres' } },
    *steps({ lengths, step }) {
      const draw = (say, tone = {}) => ({ say, lengths: { cells: lengths, tone } })
      yield draw(`Eight races in the order of their dates. The next one may be up to ${step} metres longer than the last.`)
      yield draw('From 400 to 600 is a step of 200. That is just allowed.', { pair: [0, 1] })
      yield draw('From 300 to 600 is too much.', { bad: [5, 6] })
      yield draw('And from 600 to 500 you would get shorter, which is not allowed either.', { bad: [1, 3] })
      yield draw('400, 500, 600, 800: steps of 100, 100 and 200. These are four races, and five are not possible. Return 4.', { good: [0, 3, 6, 7] })
    },
  },
  hidden: [
    { name: 'A single race', in: { lengths: [5], step: 3 }, breaks: 'Code that only counts steps between two races. There is none here, but you still run one race.' },
    { name: 'Always the same length', in: { lengths: [3, 3, 3, 3], step: 2 }, breaks: 'Letting a race follow one of the same length. Each has to be longer than the last.', catches: ['Lets the length stay the same'] },
    { name: 'The longer end is needed', in: { lengths: [5, 2, 6], step: 2 }, breaks: 'Keeping only the shortest end for each number of races. 2 pushes out 5, but 6 can only follow after 5.', catches: ['Keeps only the shortest end'] },
    { name: 'A step that is too large', in: { lengths: [4, 7, 11, 16], step: 2 }, breaks: 'Forgetting the limit. All four rise, but no step is small enough.', catches: ['Forgets the limit'] },
    { name: 'Exactly the largest step', in: { lengths: [2, 5, 8, 11], step: 3 }, breaks: 'A range that is one too short. Each step is exactly 3, and that is allowed.', catches: ['Makes the range one too short'] },
    { name: 'The first that fits is the wrong one', in: { lengths: [3, 6, 4, 6], step: 3 }, breaks: 'Taking each race as soon as it fits. From 3 straight to 6 leaves out the 4, and 3, 4, 6 is longer.', catches: ['Takes every race that fits'] },
    { name: 'Shortest and longest race', in: { lengths: [1, 1000000, 999999, 1000000, 1, 2], step: 1 }, breaks: 'A table that has no room for length 1,000,000, or a range that reaches from 1 down to 0.', catches: ['Makes the range one too short'] },
    { name: 'A step larger than all lengths', in: { lengths: [2, 9, 4, 6], step: 1000000 }, breaks: 'Going below zero. 2 minus 1,000,000 is negative, and as a position in a table that does not exist.', catches: ['Takes every race that fits'] },
    { name: 'The last race is a short one', in: { lengths: [6, 8, 10, 1], step: 2 }, breaks: 'Writing into every node of a tree without comparing. The last race stands alone, and its 1 must not replace the 3 of the others.', catches: ['Writes over the nodes above'] },
    { name: 'Six thousand races', make: (r) => ({ lengths: r.ints(6000, 1, 30000), step: 200 }), breaks: 'Keeping only the shortest ends again. By chance this happens all the time, as one range covers just 200 of 30,000 lengths.', catches: ['Keeps only the shortest end'] },
    { name: 'Largest size, by chance', make: 'random', size: 100000, breaks: 'Going through the whole range for each race. Up to 50,000 lengths can lie in it.', catches: ['compare-all'] },
    { name: 'Largest size, a very large step', size: 100000, make: (r, n) => ({ lengths: r.ints(n, 1, 1000000), step: 900000 }), breaks: 'Going through all lengths in the range one by one. Here that is almost 500,000 for each race on average, close to 50 billion in all.', catches: ['compare-all'] },
    { name: 'Largest size, one metre more each time', make: () => ({ lengths: range(1, 100001), step: 1 }), want: () => 100000, breaks: 'Comparing each race with all earlier ones. That makes 5 billion pairs, although only one earlier race ever fits.', catches: ['compare-all'] },
    { name: 'Largest size, two rows mixed', make: () => ({ lengths: range(0, 50000).flatMap((i) => [500001 + i, 1 + i]), step: 3 }), want: () => 50000, breaks: 'Forgetting which row an end belongs to. The long races come first each time, and the short ones must not push them out.', catches: ['compare-all'] },
  ],
  random: (r, n = null) => (n ? { lengths: r.ints(n, 1, 1000000), step: r.int(1000, 50000) } : { lengths: r.ints(r.int(1, 8), 1, r.pick([4, 6, 8])), step: r.int(1, 3) }),
  worst: (n) => ({ lengths: range(0, n).map((i) => 1 + ((i * 7919) % n)), step: 50 }),

  approaches: [
    {
      id: 'compare-all',
      name: 'Compare with all earlier races',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Race number 10 looks back at 9 others, the last of 100,000 at 99,999. Together that is n · (n - 1) / 2 pairs, about 5 billion.',
      idea: [
        'Ask for each race: how many can I run if this is the last one? The race before it must be an earlier one, shorter by at least 1 and by at most `step` metres.',
        'Among those take the one with the best answer and add one. If none fits, the race stands alone with 1. The largest of all these numbers is the result.',
      ],
      right: 'What may follow depends only on the length of the last race, not on how you got there. So for each possible race before this one its own best number is all that counts. The answers are filled in from left to right, so they are ready when they are needed. And as every row ends with some race, the largest entry is the longest row of all.',
      use: 'For a few thousand races. It is short, and it also works with any other rule about two races in a row.',
      views: { season: { type: 'grid', label: 'best: most races that end with this one' } },
      *steps({ lengths, step }) {
        const n = lengths.length, best = [], from = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, season: { rows: [lengths, range(0, n).map((i) => best[i] ?? '')], top: range(0, n), left: ['length', 'best'], tone } })
        for (let i = 0; i < n; i++) {
          const fits = range(0, i).filter((j) => lengths[j] < lengths[i] && lengths[j] >= lengths[i] - step)
          let pick = -1
          for (const j of fits) if (pick < 0 || best[j] > best[pick]) pick = j
          best.push(pick < 0 ? 1 : best[pick] + 1)
          from.push(pick)
          const low = Math.max(1, lengths[i] - step)
          yield draw(['look', ...(fits.length ? ['fits'] : []), 'write'], pick < 0
            ? `${lengths[i]}: ${i ? `no earlier race has ${lengths[i] === 1 ? 'less' : low === lengths[i] - 1 ? `${low}` : `${low} to ${lengths[i] - 1}`} metres` : 'there is nothing before it'}. So it stands alone: 1.`
            : `${lengths[i]}: before it ${spoken([...new Set(fits.map((j) => lengths[j]))])} can come. The best is ${lengths[pick]} with ${races(best[pick])}, so ${best[i]}.`, { i, best: best[i] }, { now: [[0, i], [1, i]], pair: fits.flatMap((j) => [[0, j], ...(j === pick ? [] : [[1, j]])]), good: pick < 0 ? [] : [[1, pick]] })
        }
        const result = Math.max(...best), way = []
        for (let i = best.indexOf(result); i >= 0; i = from[i]) way.unshift(i)
        yield draw('end', `The largest entry is ${result}: ${spoken(way.map((i) => lengths[i]))}.`, { best: result }, { good: way.flatMap((i) => [[0, i], [1, i]]) })
        return result
      },
      code: {
        python: `
def most_races(lengths, step):
    best = []
    for i, length in enumerate(lengths):
        before = 0
        for j in range(i):                             #@ look
            if 0 < length - lengths[j] <= step and best[j] > before:
                before = best[j]                       #@ fits
        best.append(before + 1)                        #@ write
    return max(best)                                   #@ end
`,
        js: `
function mostRaces(lengths, step) {
  const best = [];
  let most = 0;
  for (let i = 0; i < lengths.length; i++) {
    let before = 0;
    for (let j = 0; j < i; j++) {                      //@ look
      const more = lengths[i] - lengths[j];
      if (more > 0 && more <= step && best[j] > before) before = best[j];  //@ fits
    }
    best.push(before + 1);                             //@ write
    most = Math.max(most, best[i]);
  }
  return most;                                         //@ end
}
`,
        java: `
class Solution {
  static int mostRaces(int[] lengths, int step) {
    int[] best = new int[lengths.length];
    int most = 0;
    for (int i = 0; i < lengths.length; i++) {
      int before = 0;
      for (int j = 0; j < i; j++) {                    //@ look
        int more = lengths[i] - lengths[j];
        if (more > 0 && more <= step && best[j] > before) before = best[j];  //@ fits
      }
      best[i] = before + 1;                            //@ write
      most = Math.max(most, best[i]);
    }
    return most;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostRaces(vector<int> lengths, int step) {
  vector<int> best(lengths.size());
  int most = 0;
  for (size_t i = 0; i < lengths.size(); i++) {
    int before = 0;
    for (size_t j = 0; j < i; j++) {                   //@ look
      int more = lengths[i] - lengths[j];
      if (more > 0 && more <= step && best[j] > before) before = best[j];  //@ fits
    }
    best[i] = before + 1;                              //@ write
    most = max(most, best[i]);
  }
  return most;                                         //@ end
}
`,
      },
    },
    {
      id: 'tree-over-lengths',
      name: 'A tree of maxima over the lengths',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each race needs two binary searches, one question to the tree and one change in it. With 100,000 races each of these takes about 17 steps.',
      idea: [
        'Don’t ask which earlier race fits. Ask which lengths fit: all from `length - step` to `length - 1`, one unbroken range. If the best number so far is kept for every length, you need the largest entry in this range.',
        'A segment tree answers that quickly. Each leaf stands for one length that occurs, in rising order, and each node above holds the larger one of its two children. A range is put together from a few nodes.',
        'The new number goes into the leaf of its length, and then upwards as long as it is larger than what stands there. In the end the root holds the result.',
      ],
      right: 'When a race is asked about, the tree holds just the races before it, so the dates are in order without any check. Its leaves are sorted by length, so the lengths that fit lie side by side, and the largest entry among them is the same one that a look at all earlier races would find. Two races of the same length share a leaf. The larger number may replace the smaller one there, because what can follow depends on the length alone.',
      use: 'For many races, and whenever the last element has to lie in a range: at most k more, at least k more, between two bounds.',
      views: { lengths: { type: 'row', label: 'lengths of the races' }, tree: { type: 'tree', label: 'most races, below: length of the last one' } },
      *steps({ lengths, step }) {
        const order = [...new Set(lengths)].sort((a, b) => a - b), place = new Map(order.map((l, k) => [l, k]))
        let size = 1
        while (size < order.length) size *= 2
        const tree = Array(2 * size).fill(0), notes = Object.fromEntries(order.map((l, k) => [size + k - 1, `${l}`]))
        // The drawing counts its nodes from 0, the code from 1.
        const draw = (at, say, vars, i, tone = {}) => ({ at, say, vars, lengths: { cells: lengths, tone: i < 0 ? {} : { now: [i], kept: range(0, i) } }, tree: { cells: tree.slice(1).map((v, k) => (k + 1 >= size + order.length ? '' : v)), notes, tone } })
        yield draw('begin', `${order.length === 1 ? 'One length occurs and gets a leaf' : `${order.length} different lengths occur, each gets a leaf in rising order`}. No race is run yet, so all is 0.`, { step }, -1)
        for (let i = 0; i < lengths.length; i++) {
          const length = lengths[i], k = place.get(length), first = order.findIndex((l) => l >= length - step)
          let left = size + first, right = size + k, best = 0
          const used = [], leaves = range(first, k).map((q) => size + q - 1)
          while (left < right) {
            if (left & 1) { used.push(left); best = Math.max(best, tree[left++]) }
            if (right & 1) { used.push(--right); best = Math.max(best, tree[right]) }
            left >>= 1; right >>= 1
          }
          const top = used.map((q) => q - 1)
          yield draw(['range', ...(used.length ? ['ask'] : [])], used.length
            ? `${length}: ${k - first === 1 ? `of all lengths only ${order[first]} can` : `the lengths ${order[first]} ${k - first === 2 ? 'and' : 'to'} ${order[k - 1]} can`} come before. ${used.length === 1 ? 'One node covers them' : `${used.length} nodes cover them`}, the largest entry is ${best}.`
            : `${length}: no length that occurs is shorter by at most ${step}. So nothing can come before it.`, { i, best }, i, { pair: leaves.filter((q) => !top.includes(q)), good: top, now: used.length ? [] : [size + k - 1] })
          best++
          const path = []
          for (let node = size + k; node && tree[node] < best; node >>= 1) { tree[node] = best; path.push(node - 1) }
          yield draw(path.length ? 'write' : [], path.length ? `So ${best} goes into the leaf of ${length}${path.length > 1 ? `, and up to ${path.at(-1) === 0 ? 'the root' : 'the last node that is smaller'}` : size > 1 ? '. The node above is at least as large already' : ''}.` : `That makes ${best}, but the leaf of ${length} already holds ${tree[size + k]}. Nothing changes.`, { i, best }, i, { [path.length ? 'now' : 'kept']: path.length ? path : [size + k - 1] })
        }
        yield draw('end', `The root holds the largest entry of all leaves: ${races(tree[1])}.`, {}, -1, { good: [0] })
        return tree[1]
      },
      code: {
        python: `
from bisect import bisect_left

def most_races(lengths, step):
    order = sorted(set(lengths))                       #@ begin
    size = 1
    while size < len(order):
        size *= 2
    tree = [0] * (2 * size)                            #@ begin

    for length in lengths:
        node = size + bisect_left(order, length)
        left, right = size + bisect_left(order, length - step), node  #@ range
        best = 0
        while left < right:
            if left % 2 == 1:
                best = max(best, tree[left])           #@ ask
                left += 1
            if right % 2 == 1:
                right -= 1
                best = max(best, tree[right])          #@ ask
            left //= 2
            right //= 2
        best += 1
        while node > 0 and tree[node] < best:
            tree[node] = best                          #@ write
            node //= 2
    return tree[1]                                     #@ end
`,
        js: `
function mostRaces(lengths, step) {
  const order = [...new Set(lengths)].sort((a, b) => a - b);  //@ begin
  let size = 1;
  while (size < order.length) size *= 2;
  const tree = new Array(2 * size).fill(0);            //@ begin

  function firstAtLeast(value) {
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (order[mid] < value) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  for (const length of lengths) {
    let node = size + firstAtLeast(length);
    let left = size + firstAtLeast(length - step), right = node;  //@ range
    let best = 0;
    while (left < right) {
      if (left % 2 === 1) best = Math.max(best, tree[left++]);    //@ ask
      if (right % 2 === 1) best = Math.max(best, tree[--right]);  //@ ask
      left >>= 1;
      right >>= 1;
    }
    best++;
    while (node > 0 && tree[node] < best) {
      tree[node] = best;                               //@ write
      node >>= 1;
    }
  }
  return tree[1];                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostRaces(int[] lengths, int step) {
    int[] order = Arrays.stream(lengths).sorted().distinct().toArray();  //@ begin
    int size = 1;
    while (size < order.length) size *= 2;
    int[] tree = new int[2 * size];                    //@ begin

    for (int length : lengths) {
      int node = size + firstAtLeast(order, length);
      int left = size + firstAtLeast(order, length - step), right = node;  //@ range
      int best = 0;
      while (left < right) {
        if (left % 2 == 1) best = Math.max(best, tree[left++]);    //@ ask
        if (right % 2 == 1) best = Math.max(best, tree[--right]);  //@ ask
        left /= 2;
        right /= 2;
      }
      best++;
      while (node > 0 && tree[node] < best) {
        tree[node] = best;                             //@ write
        node /= 2;
      }
    }
    return tree[1];                                    //@ end
  }

  static int firstAtLeast(int[] order, int value) {
    int low = 0, high = order.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (order[mid] < value) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostRaces(vector<int> lengths, int step) {
  vector<int> order = lengths;                         //@ begin
  sort(order.begin(), order.end());                    //@ begin
  order.erase(unique(order.begin(), order.end()), order.end());
  int size = 1;
  while (size < (int)order.size()) size *= 2;
  vector<int> tree(2 * size, 0);                       //@ begin
  auto firstAtLeast = [&](int value) {
    return int(lower_bound(order.begin(), order.end(), value) - order.begin());
  };

  for (int length : lengths) {
    int node = size + firstAtLeast(length);
    int left = size + firstAtLeast(length - step), right = node;  //@ range
    int best = 0;
    while (left < right) {
      if (left % 2 == 1) best = max(best, tree[left++]);    //@ ask
      if (right % 2 == 1) best = max(best, tree[--right]);  //@ ask
      left /= 2;
      right /= 2;
    }
    best++;
    while (node > 0 && tree[node] < best) {
      tree[node] = best;                               //@ write
      node /= 2;
    }
  }
  return tree[1];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps only the shortest end',
      js: `
function mostRaces(lengths, step) {
  const ends = [];
  for (const length of lengths) {
    let k = ends.length;
    while (k > 0 && !(ends[k - 1] < length && ends[k - 1] >= length - step)) k--;
    if (ends[k] === undefined || length < ends[k]) ends[k] = length;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Forgets the limit',
      js: `
function mostRaces(lengths, step) {
  const ends = [];
  for (const length of lengths) {
    let low = 0, high = ends.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (ends[mid] < length) low = mid + 1;
      else high = mid;
    }
    ends[low] = length;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Takes every race that fits',
      js: `
function mostRaces(lengths, step) {
  let most = 0;
  for (let i = 0; i < lengths.length; i++) {
    let count = 1, last = lengths[i];
    for (let j = i + 1; j < lengths.length; j++) {
      if (lengths[j] > last && lengths[j] <= last + step) { count++; last = lengths[j]; }
    }
    if (count > most) most = count;
  }
  return most;
}
`,
    },
    {
      name: 'Lets the length stay the same',
      js: `
function mostRaces(lengths, step) {
  const best = [];
  let most = 0;
  for (let i = 0; i < lengths.length; i++) {
    let before = 0;
    for (let j = 0; j < i; j++) {
      const more = lengths[i] - lengths[j];
      if (more >= 0 && more <= step && best[j] > before) before = best[j];
    }
    best.push(before + 1);
    if (best[i] > most) most = best[i];
  }
  return most;
}
`,
    },
    {
      name: 'Makes the range one too short',
      js: `
function mostRaces(lengths, step) {
  const best = [];
  let most = 0;
  for (let i = 0; i < lengths.length; i++) {
    let before = 0;
    for (let j = 0; j < i; j++) {
      const more = lengths[i] - lengths[j];
      if (more > 0 && more < step && best[j] > before) before = best[j];
    }
    best.push(before + 1);
    if (best[i] > most) most = best[i];
  }
  return most;
}
`,
    },
    {
      name: 'Writes over the nodes above',
      js: `
function mostRaces(lengths, step) {
  const order = [...new Set(lengths)].sort((a, b) => a - b), place = new Map(order.map((v, i) => [v, i]));
  let size = 1;
  while (size < order.length) size *= 2;
  const tree = new Array(2 * size).fill(0);
  const firstAtLeast = (v) => {
    let low = 0, high = order.length;
    while (low < high) { const mid = (low + high) >> 1; if (order[mid] < v) low = mid + 1; else high = mid; }
    return low;
  };
  for (const length of lengths) {
    const leaf = size + place.get(length);
    let best = 0;
    for (let l = size + firstAtLeast(length - step), r = leaf; l < r; l >>= 1, r >>= 1) {
      if (l % 2) best = Math.max(best, tree[l++]);
      if (r % 2) best = Math.max(best, tree[--r]);
    }
    for (let node = leaf; node > 0; node >>= 1) tree[node] = best + 1;
  }
  return tree[1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the list of shortest ends', text: 'For the longest rising selection it is enough to know the shortest end for each number of races. Here a short end can be too far away. With 5, 2, 6 and a step of 2 the 2 pushes out the 5, and then the 6 finds nobody before it.', wrong: 'Keeps only the shortest end', shows: { lengths: [5, 2, 6], step: 2 } },
    { title: 'Taking whatever fits next', text: 'A race that fits can still be too long, because it closes the door for shorter ones that come later. Only a comparison of all possible races before this one settles it.', wrong: 'Takes every race that fits', shows: { lengths: [3, 6, 4, 6], step: 3 } },
    { title: 'Borders of the range', text: 'The range goes from `length - step` to `length - 1`, both included. If the upper border is `length`, a race can follow one of the same length.', wrong: 'Lets the length stay the same', shows: { lengths: [300, 300, 900], step: 500 } },
    { title: 'Writing over the nodes above', text: 'In its own leaf a new number is never smaller than the old one, because all earlier races are still there. But the nodes above also stand for other lengths, and those can have a larger number. So on the way up write only where the new number is larger.', wrong: 'Writes over the nodes above', shows: { lengths: [6, 8, 10, 1], step: 2 } },
  ],
  questions: [
    { q: 'Why does the quick way with a list of ends fail here?', a: 'It rests on this: of two rows with the same number of races the one with the shorter end is never worse, because whatever can follow the longer one can follow the shorter one too. The limit breaks that. After 5 you may run a 6, after 2 you may not.' },
    { q: 'Would a Fenwick tree do as well?', a: 'Not directly. It finds the largest entry from the first leaf up to some place, but not between two places. Without the limit that would be enough, since every shorter length fits. With it you need a real range, and that is what the segment tree is for.' },
    { q: 'Why not one leaf for every length from 1 to 1,000,000?', a: 'That works too and saves the sorting, but the tree then has 2 million entries, even for three races. With leaves only for lengths that occur, the size depends on the number of races alone.' },
    { q: 'How do I get the races themselves?', a: 'Store in the tree not only the number but also the race it belongs to. Then each race remembers which one came before it, and from the last race you follow these notes back to the first.' },
    { q: 'What if the race must be at least k metres longer?', a: 'Then the range goes from the first leaf up to `length - k`. It always begins at the left edge, so a Fenwick tree is enough, and the list of shortest ends can be made to work again as well.' },
  ],
  related: ['longest-increasing-subsequence', 'longest-selection-with-fixed-step', 'largest-sum-of-a-rising-selection', 'smallest-value-in-a-range-with-changes'],
}
