const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const many = (n) => (n === 1 ? '1 stretch' : `${n} stretches`)
const nth = (k) => (k === 1 ? 'tallest' : `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'} tallest`)

/** One fast right answer as a text. Each wrong answer is this text with one place changed. */
const FAST = `
function sumOfKthTallest(heights, k) {
  const n = heights.length, place = [0], before = [0], after = [1];
  for (let i = 1; i <= n + 1; i++) { place[heights[i - 1] ?? 0] = i; before[i] = i - 1; after[i] = i + 1; }
  let total = 0;
  for (let height = 1; height <= n; height++) {
    const middle = place[height];
    let a = middle, b = middle, room = k - 1;
    while (room > 0 && before[a] > 0) { a = before[a]; room--; }
    while (room > 0 && b <= n) { b = after[b]; room--; }
    while (b <= n) {
      total += height * (a - before[a]) * (after[b] - b);
      if (a === middle) break;
      a = after[a]; b = after[b];
    }
    after[before[middle]] = after[middle];
    before[after[middle]] = before[middle];
  }
  return total;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)

/** Heights 1, 2, 3 and so on, mixed only within groups of `size` neighbours. */
const nearly = (r, n, size) => range(0, Math.ceil(n / size)).flatMap((g) => r.shuffle(range(g * size + 1, Math.min(n, (g + 1) * size) + 1)))
/** In a row that rises all the way, the k-th tallest is 1 once, 2 twice, 3 three times and so on up to n - k + 1. */
const squares = ({ heights, k }) => { let sum = 0; for (let m = 1; m <= heights.length - k + 1; m++) sum += m * m; return sum }
const TREES = { type: 'row', label: 'heights of the trees', bars: true, index: false }

export default {
  rank: 9034,
  title: 'Add up the k-th largest over all stretches',
  known: ['Contribution technique'],
  also: ['sum of k-th largest of all subarrays', 'k-th maximum of every subarray, permutation', 'delete from a linked list in increasing order'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { 'linked-lists': 'neighbours-that-change', arrays: 'all-stretches' },
  tags: ['linked list', 'counting', 'sorting'],
  topics: ['linked-lists', 'arrays'],
  about: 'Every stretch of a row has a k-th largest value. Add them all up, without looking at the billions of stretches one by one.',

  task: [
    'In an avenue n trees stand in a row. No two are equally tall: the heights are the numbers 1 to n, each of them once.',
    'A stretch is one tree or several neighbouring ones. For every stretch with at least `k` trees somebody writes down the height of its `k`-th tallest tree.',
    'Return the sum of all these heights. It can be larger than 32 bits allow. If no stretch has `k` trees, it is 0.',
  ],
  call: {
    name: 'sumOfKthTallest',
    takes: {
      heights: { type: 'int[]', label: 'Heights from left to right', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Which one from the top', min: 1, max: 50 },
    },
    gives: 'long',
    valid: ({ heights }) => (new Set(heights).size < heights.length || heights.some((h) => h > heights.length) ? `The heights have to be the numbers 1 to ${heights.length}, each of them once.` : undefined),
  },
  examples: [
    { in: { heights: [4, 2, 7, 1, 5, 6, 3], k: 2 }, out: 90, why: '21 stretches have at least two trees. In the shortest ones the 2nd tallest is the smaller one: 2, 2, 1, 1, 5 and 3. In the whole row it is the 6.' },
    { in: { heights: [2, 4, 1, 3], k: 1 }, out: 33, why: 'With k = 1 it is the tallest tree of each stretch. The 4 is that in 6 stretches, the 3 in two, and the 2 and the 1 only when they stand alone.' },
    { in: { heights: [3, 1, 2], k: 5 }, out: 0, why: 'No stretch has five trees.' },
  ],
  limits: [
    { is: '1 to 100,000 trees', so: 'That makes 5 billion stretches. Not one of them can be looked at by itself.' },
    { is: '`k` up to 50', so: 'For each tree k steps to both sides are allowed: 10 million steps in total.' },
    { is: 'The sum can be more than 300,000,000,000,000', so: 'Use a 64-bit number. In JavaScript an ordinary number is exact up to 9,000,000,000,000,000.', met: ({ heights, k }) => k === 1 && heights.length === 100000 },
  ],
  hints: [
    'Turn the question round: for how many stretches is a certain tree the `k`-th tallest? What must be true for the number of taller trees in such a stretch?',
    'For one tree only the next `k` taller ones on both sides matter. How can you get to them without passing all the smaller ones in between?',
    'In which order do you have to go through the trees so that everything you would like to skip is already gone?',
  ],
  asks: {
    views: { trees: TREES },
    *steps({ heights }) {
      const draw = (say, span, tone = {}) => ({ say, trees: { cells: heights, span, tone } })
      yield draw('Seven trees with the heights 1 to 7, and k = 2. Look at every stretch with at least two trees.', {})
      yield draw('In the stretch 4, 2 the 2nd tallest is the 2. Write down 2.', { stretch: [0, 1] }, { good: [1], pair: [0] })
      yield draw('In 4, 2, 7 it is the 4.', { stretch: [0, 2] }, { good: [0], pair: [2] })
      yield draw('In 1, 5, 6, 3 the 6 is the tallest and the 5 the 2nd tallest.', { stretch: [3, 6] }, { good: [4], pair: [5] })
      yield draw('In the whole row it is the 6, behind the 7.', { stretch: [0, 6] }, { good: [5], pair: [2] })
      yield draw('There are 21 such stretches. All the heights written down add up to 90.', {})
    },
  },
  hidden: [
    { name: 'A single tree', in: { heights: [1], k: 1 }, breaks: 'Expecting a neighbour. The only stretch is the tree itself.' },
    { name: 'One tree too few', in: { heights: [2, 5, 1, 3, 4], k: 6 }, breaks: 'Counting stretches that are too short. The answer is 0.' },
    { name: 'Only the whole row is long enough', in: { heights: [5, 3, 6, 2, 4, 1], k: 6 }, breaks: 'Running over the edge. Just one stretch has six trees, and its smallest one is the 1.', catches: ['Leaves out stretches up to the edge'] },
    { name: 'The tallest of each stretch', in: { heights: [3, 6, 2, 1, 5, 4], k: 1 }, breaks: 'A walk that takes at least one step. With k = 1 no taller tree may be in the stretch at all.', catches: ['Takes the tallest out first', 'Goes one tree too far', 'Never takes a tree out'] },
    { name: 'Lower and lower', in: { heights: [6, 5, 4, 3, 2, 1], k: 3 }, breaks: 'Counting only to the right. All taller trees stand on the left.', catches: ['Takes the tallest out first', 'Leaves out stretches up to the edge'] },
    { name: 'Tall trees at both ends', in: { heights: [7, 2, 4, 1, 3, 5, 6], k: 2 }, breaks: 'Forgetting one side. The taller tree can stand on the left or on the right, and both have to be counted.', catches: ['Never takes a tree out', 'Goes one tree too far'] },
    { name: 'Two and a half thousand by chance', size: 2500, make: (r, n) => ({ heights: r.shuffle(range(1, n + 1)), k: Math.min(7, n) }), breaks: 'A sum in 32 bits. It is above 6 billion here.', catches: ['Adds up in 32 bits', 'Leaves out stretches up to the edge', 'Never takes a tree out'] },
    { name: 'Largest size, higher and higher', size: 100000, make: 'worst', want: squares, breaks: 'Walking over all smaller trees. To the left there is never a taller one, so each walk goes to the very edge.', catches: ['each-stretch', 'walk-from-each-tree', 'Adds up in 32 bits'] },
    { name: 'Largest size, lower and lower', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => n - i), k: 1 }), want: squares, breaks: 'The same walk to the other side, and the largest sum of all: more than 300,000 billion.', catches: ['each-stretch', 'walk-from-each-tree', 'Adds up in 32 bits'] },
    { name: 'Largest size, mixed in small groups', size: 100000, make: (r, n) => ({ heights: nearly(r, n, 120), k: 50 }), breaks: 'Code that fits only a row in order. Here up to 50 taller trees stand on both sides.', catches: ['each-stretch', 'walk-from-each-tree', 'Goes one tree too far'] },
    { name: 'Largest size, the tallest in front', size: 100000, make: (r, n) => { const t = Math.min(40, n >> 1); return { heights: [...r.shuffle(range(n - t + 1, n + 1)), ...nearly(r, n - t, 7)], k: 50 } }, breaks: 'Stopping a walk when it gets long. For most trees the next taller one on the left is thousands of places away, and it counts.', catches: ['each-stretch', 'walk-from-each-tree', 'Takes the tallest out first'] },
  ],
  random(r, n = r.int(3, 8)) {
    return { heights: r.shuffle(range(1, n + 1)), k: r.int(1, Math.min(n, 4)) }
  },
  worst: (n) => ({ heights: range(1, n + 1), k: Math.max(1, Math.min(50, Math.floor(n / 40))) }),

  approaches: [
    {
      id: 'each-stretch',
      name: 'Every stretch, with its k tallest',
      time: 'O(n² · k)', space: 'O(k)',
      growth: false,
      cost: 'There are n · (n + 1) / 2 stretches. When a stretch grows by one tree, up to k places have to be moved to keep the tallest ones in order.',
      idea: 'Fix the first tree and let the stretch grow to the right. Keep only its `k` tallest trees, in order. As soon as there are `k`, the smallest of them is the height to write down.',
      right: 'Every stretch has one first and one last tree, so the two loops meet each one exactly once. A tree that falls out of the `k` tallest can never come back while the stretch grows, because the taller ones stay.',
      use: 'For rows of a few thousand, or to check a faster answer.',
      views: { trees: TREES, best: { type: 'row', label: 'the k tallest, smallest first', index: false } },
      *steps({ heights, k }) {
        const n = heights.length
        let total = 0
        const draw = (at, say, span, best, tone = {}, lit = {}) => ({ at, say, vars: { total }, trees: { cells: heights, span, tone }, best: { cells: [...best], tone: lit } })
        yield draw('begin', `Look at every stretch and its ${nth(k)} tree.`, {}, [])
        for (let start = 0; start < n; start++) {
          const best = []
          for (let end = start; end < n; end++) {
            best.push(heights[end])
            best.sort((x, y) => x - y)
            const out = best.length > k ? best.shift() : 0, full = best.length === k
            if (full) total += best[0]
            const at = [...(end === start ? ['start'] : []), 'grow', ...(out ? ['drop'] : []), ...(full ? ['add'] : [])]
            yield draw(at, `${end === start ? `Start with the ${heights[start]}.` : `Add the ${heights[end]}.`}${out === heights[end] ? ' It is not among the tallest.' : out ? ` The ${out} is no longer among the tallest.` : ''} ${full ? `The ${nth(k)} is ${best[0]}.` : `That is only ${some(best.length, 'tree')}.`}`,
              { stretch: [start, end] }, best, full ? { good: [heights.indexOf(best[0])] } : {}, full ? { good: [0] } : {})
          }
        }
        yield draw('done', `All stretches are done. The sum is ${total}.`, {}, [])
        return total
      },
      code: {
        python: `
from bisect import insort

def sum_of_kth_tallest(heights, k):
    n = len(heights)
    total = 0                                  #@ begin
    for start in range(n):
        best = []                              #@ start
        for end in range(start, n):
            insort(best, heights[end])         #@ grow
            if len(best) > k:
                best.pop(0)                    #@ drop
            if len(best) == k:
                total += best[0]               #@ add
    return total                               #@ done
`,
        js: `
function sumOfKthTallest(heights, k) {
  const n = heights.length;
  let total = 0;                               //@ begin
  for (let start = 0; start < n; start++) {
    const best = [];                           //@ start
    for (let end = start; end < n; end++) {
      let i = best.length;                     //@ grow
      for (; i > 0 && best[i - 1] > heights[end]; i--) best[i] = best[i - 1];   //@ grow
      best[i] = heights[end];                  //@ grow
      if (best.length > k) best.shift();       //@ drop
      if (best.length === k) total += best[0]; //@ add
    }
  }
  return total;                                //@ done
}
`,
        java: `
class Solution {
  static long sumOfKthTallest(int[] heights, int k) {
    int n = heights.length;
    long total = 0;                            //@ begin
    for (int start = 0; start < n; start++) {
      int[] best = new int[k + 1];             //@ start
      int count = 0;                           //@ start
      for (int end = start; end < n; end++) {
        int i = count++;                       //@ grow
        for (; i > 0 && best[i - 1] > heights[end]; i--) best[i] = best[i - 1];   //@ grow
        best[i] = heights[end];                //@ grow
        if (count > k) System.arraycopy(best, 1, best, 0, --count);   //@ drop
        if (count == k) total += best[0];      //@ add
      }
    }
    return total;                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long sumOfKthTallest(vector<int>& heights, int k) {
  int n = heights.size();
  long long total = 0;                         //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> best;                          //@ start
    for (int end = start; end < n; end++) {
      best.insert(lower_bound(best.begin(), best.end(), heights[end]), heights[end]);   //@ grow
      if ((int)best.size() > k) best.erase(best.begin());   //@ drop
      if ((int)best.size() == k) total += best[0];          //@ add
    }
  }
  return total;                                //@ done
}
`,
      },
    },
    {
      id: 'walk-from-each-tree',
      name: 'From each tree to the taller ones',
      time: 'O(n²)', space: 'O(k)',
      cost: 'For n trees. Each walk passes all smaller trees on its way. By chance that is not many, but if the row rises or falls, every walk goes to the edge.',
      idea: [
        'Ask for each tree: in how many stretches is it the `k`-th tallest? In those with exactly k − 1 taller trees. So walk to both sides and note the places of the taller ones, up to `k` on each side.',
        'If x taller trees are to come from the left, the stretch has to start behind the next one further left. That leaves a few places to start at. In the same way the k − 1 − x taller ones on the right leave a few places to end at. Multiply the two, for every x.',
      ],
      right: 'Every stretch with at least `k` trees has exactly one `k`-th tallest, because no two are equal. So it is counted for one tree and for one x, and nothing is counted twice. The start and the end can be chosen freely within their gaps, which is why the two numbers are multiplied.',
      use: 'For a row without any order it does well. One that is sorted brings it down.',
      views: { trees: TREES },
      *steps({ heights, k }) {
        const n = heights.length
        let total = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { total }, trees: { cells: heights, tone } })
        yield draw('begin', `Count for each tree the stretches with exactly ${some(k - 1, 'taller tree')} in them.`)
        for (let i = 0; i < n; i++) {
          const left = [i], right = [i]
          let l = i - 1, r = i + 1
          for (; l >= 0 && left.length <= k; l--) if (heights[l] > heights[i]) left.push(l)
          for (; r < n && right.length <= k; r++) if (heights[r] > heights[i]) right.push(r)
          const seen = range(l + 1, r).filter((j) => heights[j] < heights[i]), posts = [...left, ...right].filter((j) => j !== i)
          if (left.length <= k) left.push(-1)
          if (right.length <= k) right.push(n)
          let count = 0
          for (let x = 0; x < k; x++) if (x + 1 < left.length && k - x < right.length) count += (left[x] - left[x + 1]) * (right[k - x] - right[k - 1 - x])
          total += count * heights[i]
          yield draw(['walk', ...(count ? ['add'] : [])], `Height ${heights[i]}: ${posts.length ? `${some(posts.length, 'taller tree')} found` : 'no taller tree'}, ${seen.length ? `${some(seen.length, 'smaller one')} passed` : 'no smaller one passed'}. ${count ? `It is the ${nth(k)} in ${many(count)}: add ${count * heights[i]}.` : `It is never the ${nth(k)}.`}`, { now: [i], pair: posts, kept: seen })
        }
        yield draw('done', `All trees are done. The sum is ${total}.`)
        return total
      },
      code: {
        python: `
def sum_of_kth_tallest(heights, k):
    n = len(heights)
    total = 0                                  #@ begin
    for i in range(n):
        left, right = [i], [i]                 #@ walk
        j = i - 1
        while j >= 0 and len(left) <= k:
            if heights[j] > heights[i]:
                left.append(j)
            j -= 1
        if len(left) <= k:
            left.append(-1)
        j = i + 1
        while j < n and len(right) <= k:
            if heights[j] > heights[i]:
                right.append(j)
            j += 1
        if len(right) <= k:
            right.append(n)
        for x in range(k):
            y = k - 1 - x
            if x + 1 < len(left) and y + 1 < len(right):
                starts = left[x] - left[x + 1]           #@ add
                ends = right[y + 1] - right[y]           #@ add
                total += heights[i] * starts * ends      #@ add
    return total                               #@ done
`,
        js: `
function sumOfKthTallest(heights, k) {
  const n = heights.length;
  let total = 0;                               //@ begin
  for (let i = 0; i < n; i++) {
    const left = [i], right = [i];             //@ walk
    for (let j = i - 1; j >= 0 && left.length <= k; j--) {
      if (heights[j] > heights[i]) left.push(j);
    }
    if (left.length <= k) left.push(-1);
    for (let j = i + 1; j < n && right.length <= k; j++) {
      if (heights[j] > heights[i]) right.push(j);
    }
    if (right.length <= k) right.push(n);
    for (let x = 0; x < k; x++) {
      const y = k - 1 - x;
      if (x + 1 < left.length && y + 1 < right.length) {
        const starts = left[x] - left[x + 1];      //@ add
        const ends = right[y + 1] - right[y];      //@ add
        total += heights[i] * starts * ends;       //@ add
      }
    }
  }
  return total;                                //@ done
}
`,
        java: `
class Solution {
  static long sumOfKthTallest(int[] heights, int k) {
    int n = heights.length;
    long total = 0;                            //@ begin
    int[] left = new int[k + 1], right = new int[k + 1];
    for (int i = 0; i < n; i++) {
      left[0] = right[0] = i;                  //@ walk
      int onLeft = 1, onRight = 1;             //@ walk
      for (int j = i - 1; j >= 0 && onLeft <= k; j--) {
        if (heights[j] > heights[i]) left[onLeft++] = j;
      }
      if (onLeft <= k) left[onLeft++] = -1;
      for (int j = i + 1; j < n && onRight <= k; j++) {
        if (heights[j] > heights[i]) right[onRight++] = j;
      }
      if (onRight <= k) right[onRight++] = n;
      for (int x = 0; x < k; x++) {
        int y = k - 1 - x;
        if (x + 1 < onLeft && y + 1 < onRight) {
          long starts = left[x] - left[x + 1];     //@ add
          long ends = right[y + 1] - right[y];     //@ add
          total += heights[i] * starts * ends;     //@ add
        }
      }
    }
    return total;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long sumOfKthTallest(vector<int>& heights, int k) {
  int n = heights.size();
  long long total = 0;                         //@ begin
  for (int i = 0; i < n; i++) {
    vector<int> left{i}, right{i};             //@ walk
    for (int j = i - 1; j >= 0 && (int)left.size() <= k; j--) {
      if (heights[j] > heights[i]) left.push_back(j);
    }
    if ((int)left.size() <= k) left.push_back(-1);
    for (int j = i + 1; j < n && (int)right.size() <= k; j++) {
      if (heights[j] > heights[i]) right.push_back(j);
    }
    if ((int)right.size() <= k) right.push_back(n);
    for (int x = 0; x < k; x++) {
      int y = k - 1 - x;
      if (x + 1 < (int)left.size() && y + 1 < (int)right.size()) {
        long long starts = left[x] - left[x + 1];  //@ add
        long long ends = right[y + 1] - right[y];  //@ add
        total += heights[i] * starts * ends;       //@ add
      }
    }
  }
  return total;                                //@ done
}
`,
      },
    },
    {
      id: 'take-out-the-smallest',
      name: 'Take out the smallest, one by one',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'For n trees. Each one makes at most k − 1 steps in the chain to find its first window, moves it at most k − 1 times, and is taken out with two changed arrows.',
      idea: [
        'The smaller trees are only in the way. So make a **chain** of all trees in which each one knows its two neighbours, and go through the heights from 1 up. When a height is done, take its tree out of the chain.',
        'Then everything still in the chain is taller than the tree of the moment. The next taller ones are its neighbours, and a step in the chain jumps over any number of smaller trees.',
        'Let `a` be the post as far as k − 1 steps to the left, and `b` the one that completes k − 1 taller trees on the right. The stretch starts between `a` and the post before it, and ends between `b` and the post behind it. Multiply these gaps, move both by one post to the right, and go on until `a` is the tree itself.',
      ],
      right: 'When height h has its turn, exactly the heights below h have been taken out, so the chain has the tree and all taller ones, in the order of the avenue. Any window of `k` neighbours in the chain that contains the tree has k − 1 taller ones. The stretches with just these posts are those that start in the gap before the first one and end in the gap behind the last one. Each stretch has one such window for its `k`-th tallest tree, so it is counted once.',
      use: 'For sums over all stretches in which the order of size decides. The turn “not for each stretch, but for each value: where does it count?” together with taking out in order solves a whole family of such questions.',
      views: { trees: { ...TREES, label: 'faded: taken out of the chain' } },
      *steps({ heights, k }) {
        const n = heights.length, place = [], before = range(-1, n + 1), after = range(1, n + 3), gone = []
        heights.forEach((h, i) => { place[h] = i + 1 })
        let total = 0
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars: { ...vars, total }, trees: { cells: heights, tone: { ...tone, gone: gone.filter((i) => !Object.values(tone).flat().includes(i)) } } })
        yield draw('begin', `Every tree is in the chain and knows its neighbours. Go from height 1 up to ${n}.`)
        for (let height = 1; height <= n; height++) {
          const middle = place[height], marks = ['stand']
          let a = middle, b = middle, room = k - 1
          while (room > 0 && before[a] > 0) { a = before[a]; room--; if (!marks.includes('left')) marks.push('left') }
          while (room > 0 && b <= n) { b = after[b]; room--; if (!marks.includes('right')) marks.push('right') }
          if (b > n) yield draw(marks, `Height ${height}: the chain has too few taller trees, ${k - 1} would be needed. It is never the ${nth(k)}.`, { height }, { now: [middle - 1] })
          for (let first = true; b <= n; first = false) {
            const starts = a - before[a], ends = after[b] - b, sum = height * starts * ends
            total += sum
            const not = (i) => i !== middle - 1
            yield draw(first ? [...marks, 'add'] : ['shift', 'add'], `Height ${height}: ${starts === 1 ? '1 place' : `${starts} places`} to start at, ${ends === 1 ? '1' : ends} to end at. ${starts} · ${ends} · ${height} = ${sum}.`, { height }, { now: [middle - 1], kept: range(before[a], a).filter(not), pair: range(b - 1, after[b] - 1).filter(not) })
            if (a === middle) break
            a = after[a]; b = after[b]
          }
          after[before[middle]] = after[middle]
          before[after[middle]] = before[middle]
          gone.push(middle - 1)
          yield draw('out', height < n ? `Take height ${height} out. All trees left in the chain are taller than ${height}.` : `Take height ${height} out. The chain is empty.`, { height })
        }
        yield draw('done', `All heights are done. The sum is ${total}.`)
        return total
      },
      code: {
        python: `
def sum_of_kth_tallest(heights, k):
    n = len(heights)
    place = [0] * (n + 1)                          #@ begin
    for i, height in enumerate(heights):
        place[height] = i + 1                      #@ begin
    before = list(range(-1, n + 1))                #@ begin
    after = list(range(1, n + 3))                  #@ begin
    total = 0                                      #@ begin

    for height in range(1, n + 1):
        middle = place[height]                     #@ stand
        a = b = middle                             #@ stand
        room = k - 1                               #@ stand
        while room > 0 and before[a] > 0:
            a = before[a]                          #@ left
            room -= 1                              #@ left
        while room > 0 and b <= n:
            b = after[b]                           #@ right
            room -= 1                              #@ right
        while b <= n:
            total += height * (a - before[a]) * (after[b] - b)   #@ add
            if a == middle:
                break
            a = after[a]                           #@ shift
            b = after[b]                           #@ shift
        after[before[middle]] = after[middle]      #@ out
        before[after[middle]] = before[middle]     #@ out
    return total                                   #@ done
`,
        js: `
function sumOfKthTallest(heights, k) {
  const n = heights.length;
  const place = new Int32Array(n + 1);             //@ begin
  const before = new Int32Array(n + 2);            //@ begin
  const after = new Int32Array(n + 2);             //@ begin
  heights.forEach((height, i) => { place[height] = i + 1; });   //@ begin
  for (let i = 0; i <= n + 1; i++) {
    before[i] = i - 1;                             //@ begin
    after[i] = i + 1;                              //@ begin
  }
  let total = 0;                                   //@ begin

  for (let height = 1; height <= n; height++) {
    const middle = place[height];                  //@ stand
    let a = middle, b = middle, room = k - 1;      //@ stand
    while (room > 0 && before[a] > 0) {
      a = before[a];                               //@ left
      room--;                                      //@ left
    }
    while (room > 0 && b <= n) {
      b = after[b];                                //@ right
      room--;                                      //@ right
    }
    while (b <= n) {
      total += height * (a - before[a]) * (after[b] - b);   //@ add
      if (a === middle) break;
      a = after[a];                                //@ shift
      b = after[b];                                //@ shift
    }
    after[before[middle]] = after[middle];         //@ out
    before[after[middle]] = before[middle];        //@ out
  }
  return total;                                    //@ done
}
`,
        java: `
class Solution {
  static long sumOfKthTallest(int[] heights, int k) {
    int n = heights.length;
    int[] place = new int[n + 1];                  //@ begin
    int[] before = new int[n + 2], after = new int[n + 2];   //@ begin
    for (int i = 0; i < n; i++) place[heights[i]] = i + 1;   //@ begin
    for (int i = 0; i <= n + 1; i++) {
      before[i] = i - 1;                           //@ begin
      after[i] = i + 1;                            //@ begin
    }
    long total = 0;                                //@ begin

    for (int height = 1; height <= n; height++) {
      int middle = place[height];                  //@ stand
      int a = middle, b = middle, room = k - 1;    //@ stand
      while (room > 0 && before[a] > 0) {
        a = before[a];                             //@ left
        room--;                                    //@ left
      }
      while (room > 0 && b <= n) {
        b = after[b];                              //@ right
        room--;                                    //@ right
      }
      while (b <= n) {
        total += (long) height * (a - before[a]) * (after[b] - b);   //@ add
        if (a == middle) break;
        a = after[a];                              //@ shift
        b = after[b];                              //@ shift
      }
      after[before[middle]] = after[middle];       //@ out
      before[after[middle]] = before[middle];      //@ out
    }
    return total;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long sumOfKthTallest(vector<int>& heights, int k) {
  int n = heights.size();
  vector<int> place(n + 1), before(n + 2), after(n + 2);   //@ begin
  for (int i = 0; i < n; i++) place[heights[i]] = i + 1;   //@ begin
  for (int i = 0; i <= n + 1; i++) {
    before[i] = i - 1;                             //@ begin
    after[i] = i + 1;                              //@ begin
  }
  long long total = 0;                             //@ begin

  for (int height = 1; height <= n; height++) {
    int middle = place[height];                    //@ stand
    int a = middle, b = middle, room = k - 1;      //@ stand
    while (room > 0 && before[a] > 0) {
      a = before[a];                               //@ left
      room--;                                      //@ left
    }
    while (room > 0 && b <= n) {
      b = after[b];                                //@ right
      room--;                                      //@ right
    }
    while (b <= n) {
      total += 1LL * height * (a - before[a]) * (after[b] - b);   //@ add
      if (a == middle) break;
      a = after[a];                                //@ shift
      b = after[b];                                //@ shift
    }
    after[before[middle]] = after[middle];         //@ out
    before[after[middle]] = before[middle];        //@ out
  }
  return total;                                    //@ done
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the tallest out first', js: but(['for (let height = 1; height <= n; height++)', 'for (let height = n; height >= 1; height--)']) },
    { name: 'Never takes a tree out', js: but(['    after[before[middle]] = after[middle];\n    before[after[middle]] = before[middle];\n', '']) },
    { name: 'Goes one tree too far', js: but(['room = k - 1;', 'room = k;']) },
    { name: 'Leaves out stretches up to the edge', js: but(['total += height', 'if (before[a] > 0 && after[b] <= n) total += height']) },
    { name: 'Adds up in 32 bits', js: but(['total += height * (a - before[a]) * (after[b] - b);', 'total = (total + height * (a - before[a]) * (after[b] - b)) | 0;']) },
  ],
  mistakes: [
    { title: 'Going from the tallest down', text: 'If the tallest trees leave the chain first, only smaller ones are left beside a tree. That counts how often it is the `k`-th smallest. The trees that may be skipped are the smaller ones, so they have to go first.', wrong: 'Takes the tallest out first', shows: { heights: [2, 1], k: 1 } },
    { title: 'Leaving the smaller ones in the chain', text: 'Then the neighbours are just the neighbours in the avenue, taller or not, and all gaps are 1. A tree has to be taken out as soon as its height is done.', wrong: 'Never takes a tree out', shows: { heights: [1, 3, 2], k: 1 } },
    { title: 'Forgetting the edges', text: 'A stretch may begin with the very first tree and end with the last one. Two extra places, one before the row and one behind it, make these gaps come out right by themselves.', wrong: 'Leaves out stretches up to the edge', shows: { heights: [2, 1, 3], k: 2 } },
    { title: 'Counting k taller trees', text: 'The `k`-th tallest has k − 1 taller ones beside it in the stretch. With `k` of them it is the next one down.', wrong: 'Goes one tree too far', shows: { heights: [2, 1], k: 2 } },
    { title: 'A product in 32 bits', text: 'Not only the sum is large. Height · starts · ends can be 1,000,000,000,000,000 for a single tree, so it has to be calculated in 64 bits from the first factor on.' },
  ],
  questions: [
    { q: 'Why not put the trees into the chain, from the tallest down?', a: 'Then the chain always has just the taller ones as well. But to put a tree in you have to know between which two it belongs, and that needs a search. Taking out needs none, because a tree in the chain knows its neighbours.' },
    { q: 'What if some trees are equally tall?', a: 'Decide that of two equal ones the one further left counts as smaller, and sort the places by height and then by place. Every stretch again has exactly one `k`-th tallest, and its height is right.' },
    { q: 'How do I get the sum for the k-th smallest?', a: 'Go from the tallest down, which is the first mistake done on purpose. Everything else stays the same.' },
    { q: 'How often does the walk in the array go wrong?', a: 'In a row by chance a tree of height h finds its `k` taller ones after about k · n / (n − h) places, which adds up to something like n · k · log n. Only long rises and falls make it quadratic, and real data has them often.' },
  ],
  related: ['sum-of-all-stretch-minimums', 'closest-earlier-value-for-every-day'],
}
