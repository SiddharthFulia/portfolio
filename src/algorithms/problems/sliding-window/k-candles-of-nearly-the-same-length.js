const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => [...list].sort((a, b) => a - b)
const candlesOf = (n) => `${n} ${n === 1 ? 'candle' : 'candles'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)

export default {
  rank: 4007,
  title: 'K candles of nearly the same length',
  also: ['minimum difference between highest and lowest of k', 'smallest range of k chosen values', 'k closest values after sorting'],
  level: 'easy',
  sections: ['sorting'],
  parts: { 'sliding-window': 'fixed-size', sorting: 'sorted-neighbours' },
  tags: ['sorting', 'sliding window', 'counting', 'two pointers'],
  topics: ['sorting', 'searching'],
  about: 'Choose any k values from a list so that the largest and the smallest of them are as close together as possible.',

  task: [
    'In a box lie old candles, all burnt down differently. The list `lengths` says how long each one still is, in hundredths of a millimetre. For the table you need exactly `k` of them, and they should look as equal as possible.',
    'Choose any `k` candles, they need not lie side by side in the box. What counts is the difference between the longest and the shortest one you take. Return the smallest difference that is possible. A single candle has the difference 0.',
  ],
  call: {
    name: 'mostEvenChoice',
    takes: {
      lengths: { type: 'int[]', label: 'Lengths of the candles', min: 1, max: 100000, least: 1, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Candles you need k', min: 1, max: 200000, most: 10 },
    },
    gives: 'int',
    valid: ({ lengths, k }) => (k > lengths.length ? `Candles you need k: the box holds only ${candlesOf(lengths.length)}, so k can be ${lengths.length} at most.` : undefined),
  },
  examples: [
    { in: { lengths: [60, 24, 83, 55, 90, 37, 64], k: 3 }, out: 9, why: 'Take 55, 60 and 64. From the shortest to the longest it is 9. In the box they lie far apart, but that does not matter.' },
    { in: { lengths: [18, 7, 18, 40, 18], k: 3 }, out: 0, why: 'Three candles have the same length.' },
    { in: { lengths: [71, 12, 45], k: 3 }, out: 59, why: 'All three are needed, so there is nothing to choose: 71 − 12.' },
  ],
  limits: [
    { is: '1 to 200,000 candles, k from 1 to their number', so: 'Comparing each candle with each other one makes 40 billion looks, and trying all choices of k would never end.', met: ({ lengths, k }) => lengths.length === 200000 && k > 1 },
    { is: 'Each length from 1 to 100,000', so: 'With 200,000 candles some lengths have to occur several times.' },
  ],
  hints: [
    'You have chosen the shortest candle. Which other ones do you take then?',
    'Put all candles in order of their length. Can a good choice leave out a candle that stands between two chosen ones?',
    'In the sorted row a choice is `k` neighbours. Which two of them do you have to compare?',
  ],
  asks: {
    views: { lengths: { type: 'row', bars: true, label: 'candles in the box' } },
    *steps({ lengths, k }) {
      const draw = (say, tone = {}) => ({ say, lengths: { cells: lengths, tone } })
      yield draw(`Seven candles of different lengths. You need ${k} for the table.`)
      yield draw('You may take any three, such as 24, 83 and 37. The longest is 59 longer than the shortest.', { now: [1, 2, 5] })
      yield draw('Only the longest and the shortest count. What the third one is like in between makes no difference.', { pair: [1, 2], gone: [5] })
      yield draw('Two candles alone, such as 60 and 64, are not enough.', { bad: [0, 6] })
      yield draw('55, 60 and 64 differ by 9 at most. No other three do better, so return 9.', { good: [0, 3, 6] })
    },
  },
  hidden: [
    { name: 'One candle', in: { lengths: [500], k: 1 }, breaks: 'A loop that waits for a next candle. There is one choice, and a single candle has the difference 0.', catches: ['Stops before the last choice'] },
    { name: 'One of several', in: { lengths: [30, 90, 52], k: 1 }, breaks: 'Comparing neighbours although only one candle is taken. The shortest is the longest as well.', catches: ['Looks one candle too far'] },
    { name: 'All of them', in: { lengths: [40, 12, 77, 30], k: 4 }, breaks: 'A loop that never runs when k is the number of candles. There is one choice, from 12 to 77.', catches: ['Stops before the last choice'] },
    { name: 'The two closest ones mislead', in: { lengths: [53, 11, 30, 56, 10, 50], k: 3 }, breaks: 'Beginning with the two closest candles, 10 and 11. Their third one is 30, while 50, 53 and 56 are only 6 apart.', catches: ['Begins with the two closest', 'Takes the k shortest'] },
    { name: 'A close pair between two gaps', in: { lengths: [82, 40, 74, 60, 41, 78, 30, 70], k: 4 }, breaks: 'Growing a group around 40 and 41. That ends at a difference of 30, while the four longest are only 12 apart.', catches: ['Begins with the two closest'] },
    { name: 'The same length several times', in: { lengths: [50, 20, 51, 20, 20], k: 3 }, breaks: 'Throwing equal lengths away. Three candles of length 20 are three candles.', catches: ['Counts equal lengths once'] },
    { name: 'One, two and three digits', in: { lengths: [9, 100, 10, 95, 11], k: 3 }, breaks: 'Sorting the numbers as text. Then 10 and 100 stand side by side, and 9 comes after 11 and 95.', catches: ['Sorts the numbers as text'] },
    { name: 'The three longest', in: { lengths: [88, 20, 1, 86, 45, 87], k: 3 }, breaks: 'A loop that ends one step too early. The three longest are the last choice in the sorted row.', catches: ['Stops before the last choice', 'Takes the k shortest'] },
    { name: 'Shortest and longest there is', in: { lengths: [100000, 1], k: 2 }, breaks: 'A starting value for the best difference that is too small. Here it is 99,999.', catches: ['Stops before the last choice'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking through the whole box again for each candle as the shortest one.', catches: ['from-each-shortest', 'Takes neighbours in the box', 'Counts equal lengths once'] },
    { name: 'Largest size, longest first', size: 200000, make: (r, n, top = n >> 1) => ({ lengths: range(0, 2 * top).map((i) => top - (i >> 1)), k: (n >> 2) * 2 }), want: ({ k }) => k / 2 - 1, breaks: 'Counting equal lengths once. Each length is there twice, so k candles need only half as many lengths.', catches: ['from-each-shortest', 'Counts equal lengths once'] },
    { name: 'Largest size, all equal', size: 200000, make: (r, n) => ({ lengths: Array(n).fill(100000), k: n }), want: () => 0, breaks: 'Looking for k different lengths. All candles are equally long, and all are needed.', catches: ['from-each-shortest', 'Counts equal lengths once'] },
  ],
  random: (r, n = r.int(1, 8)) => (n > 10 ? { lengths: r.ints(n, 1, 100000), k: Math.max(1, n >> 3) } : { lengths: r.ints(n, 1, r.pick([6, 30, 120, 120])), k: r.int(1, n) }),
  worst: (n) => ({ lengths: Array.from({ length: n }, (_, i) => ((i * 7919) % 99991) + 1), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'from-each-shortest',
      name: 'Try each candle as the shortest',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For each candle you go through the whole box and sort what is long enough. Eight candles are quickly done, 200,000 need 40 billion looks and more.',
      idea: [
        'Decide which candle is the shortest of your choice. Then all others have to be at least as long, and the best thing to do is to take the next longer ones.',
        'So collect all candles that are long enough, sort them and look at the `k`-th. It is the longest one you need. Do that for each candle once.',
      ],
      right: 'With a given shortest candle, k candles of at least its length are needed. The longest of them cannot be shorter than the k-th of those that are allowed, and the first k reach exactly that. One candle is the shortest in the best choice, and it is tried too.',
      use: 'To see why only the next longer candles count. It sorts nearly the same candles again and again.',
      views: { lengths: { type: 'row', bars: true, label: 'candles in the box' }, fit: { type: 'row', label: 'long enough, sorted', index: false } },
      *steps({ lengths, k }) {
        let best = Infinity
        yield { at: 'begin', say: `Each candle is the shortest one of the choice once. ${candlesOf(k)} ${k === 1 ? 'is' : 'are'} needed.`, vars: { k }, lengths: { cells: lengths }, fit: { cells: [] } }
        for (let i = 0; i < lengths.length; i++) {
          const fit = rising(lengths.filter((x) => x >= lengths[i])), enough = fit.length >= k, d = enough ? fit[k - 1] - lengths[i] : 0, better = enough && d < best
          if (better) best = d
          yield { at: ['collect', ...(better ? ['best'] : [])], say: enough ? `Shortest ${lengths[i]}: ${k === 1 ? 'it is enough alone' : `the ${k} candles go up to ${fit[k - 1]}`}, difference ${d}.${better ? ' The best so far.' : ''}` : `Shortest ${lengths[i]}: only ${candlesOf(fit.length)} ${fit.length === 1 ? 'is' : 'are'} long enough, that is not ${k}.`, vars: { k, best: Number.isFinite(best) ? best : '-' }, lengths: { cells: lengths, tone: { now: [i], gone: range(0, lengths.length).filter((j) => lengths[j] < lengths[i]) } }, fit: { cells: fit, tone: enough ? { [better ? 'good' : 'kept']: range(0, k) } : { bad: range(0, fit.length) } } }
        }
        yield { at: 'end', say: `Each one was the shortest once. The smallest difference is ${best}.`, vars: { k, best }, lengths: { cells: lengths }, fit: { cells: [] } }
        return best
      },
      code: {
        python: `
def most_even_choice(lengths, k):
    best = max(lengths)                              #@ begin
    for shortest in lengths:
        fit = sorted(x for x in lengths if x >= shortest)   #@ collect
        if len(fit) >= k and fit[k - 1] - shortest < best:
            best = fit[k - 1] - shortest             #@ best
    return best                                      #@ end
`,
        js: `
function mostEvenChoice(lengths, k) {
  let best = Infinity;                               //@ begin
  for (const shortest of lengths) {
    const fit = lengths.filter((x) => x >= shortest);  //@ collect
    fit.sort((a, b) => a - b);                       //@ collect
    if (fit.length >= k && fit[k - 1] - shortest < best) {
      best = fit[k - 1] - shortest;                  //@ best
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEvenChoice(int[] lengths, int k) {
    int best = Integer.MAX_VALUE;                    //@ begin
    for (int shortest : lengths) {
      int[] fit = Arrays.stream(lengths).filter(x -> x >= shortest).toArray();  //@ collect
      Arrays.sort(fit);                              //@ collect
      if (fit.length >= k && fit[k - 1] - shortest < best) {
        best = fit[k - 1] - shortest;                //@ best
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int mostEvenChoice(const vector<int>& lengths, int k) {
  int best = INT_MAX;                                //@ begin
  for (int shortest : lengths) {
    vector<int> fit;                                 //@ collect
    for (int x : lengths) {                          //@ collect
      if (x >= shortest) fit.push_back(x);           //@ collect
    }
    sort(fit.begin(), fit.end());                    //@ collect
    if ((int)fit.size() >= k && fit[k - 1] - shortest < best) {
      best = fit[k - 1] - shortest;                  //@ best
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'along-a-ruler',
      name: 'Count candles along a ruler',
      time: 'O(n + m)', space: 'O(m)', growth: false,
      cost: 'm is the longest length. Marking takes one step for each candle, then both ends of the window pass the ruler once: 200,000 steps for lengths up to 100,000.',
      idea: [
        'Lay a ruler down and make a mark for each candle where it ends. Now look for the shortest piece of the ruler that holds `k` marks.',
        'Push the right end along the ruler. As soon as there are `k` marks inside, pull the left end after it as long as enough marks are left.',
      ],
      right: 'The longest and the shortest candle of a choice are two places on the ruler, and all others lie in between. So a choice with difference d is a piece of length d with at least k marks, and the other way round. For each right end the left end goes as far as it can, which gives the shortest piece that ends there.',
      use: 'When the values are whole numbers in a small range and there are many of them. With lengths up to a billion the ruler would be far too long.',
      views: { ruler: { type: 'line', label: 'the ruler, a mark for each candle' }, lengths: { type: 'row', label: 'candles in the box', index: false } },
      *steps({ lengths, k }) {
        const marks = rising([...new Set(lengths)]), many = (x) => lengths.filter((y) => y === x).length, low = marks[0], high = marks.at(-1), pad = Math.max(1, Math.round((high - low) / 12))
        const ends = { from: Math.max(0, low - pad), to: high + pad, points: marks }
        let left = 0, inside = 0, best = high
        yield { at: 'mark', say: `Mark all ${candlesOf(lengths.length)} on the ruler. Between two marks nothing happens, so look at the marks only.`, vars: { k }, ruler: ends, lengths: { cells: lengths } }
        for (const right of marks) {
          const from = left, out = []
          inside += many(right)
          while (inside - many(marks[left]) >= k) { inside -= many(marks[left]); out.push(marks[left]); left++ }
          const d = right - marks[left], enough = inside >= k, better = enough && d < best
          if (better) best = d
          yield { at: ['grow', ...(enough ? ['cut'] : []), ...(better ? ['best'] : [])], say: `The window reaches ${right}${many(right) > 1 ? `, where ${many(right)} candles end` : ''}. ${out.length ? `${listed(out)} can go. ` : ''}${enough ? `${candlesOf(inside)} from ${marks[left]} to ${right}: difference ${d}${better ? ', the best so far' : ''}.` : `${candlesOf(inside)} inside, that is not enough.`}`, vars: { k, inside, ...(best < high || better ? { best } : {}) }, ruler: { ...ends, span: { window: [marks[left], right] }, tone: { [enough ? (better ? 'good' : 'kept') : 'now']: marks.slice(left, marks.indexOf(right) + 1), gone: marks.slice(0, left), bad: marks.slice(from, left) } }, lengths: { cells: lengths, tone: { kept: range(0, lengths.length).filter((i) => lengths[i] >= marks[left] && lengths[i] <= right) } } }
        }
        yield { at: 'end', say: `The ruler is at its end. The shortest piece with enough marks has length ${best}.`, vars: { k, best }, ruler: ends, lengths: { cells: lengths } }
        return best
      },
      code: {
        python: `
def most_even_choice(lengths, k):
    top = max(lengths)                               #@ mark
    marks = [0] * (top + 1)                          #@ mark
    for length in lengths:                           #@ mark
        marks[length] += 1                           #@ mark
    left, inside, best = 0, 0, top                   #@ mark
    for right in range(top + 1):
        inside += marks[right]                       #@ grow
        while inside - marks[left] >= k:             #@ grow
            inside -= marks[left]                    #@ cut
            left += 1                                #@ cut
        if inside >= k and right - left < best:
            best = right - left                      #@ best
    return best                                      #@ end
`,
        js: `
function mostEvenChoice(lengths, k) {
  let top = 0;                                       //@ mark
  for (const length of lengths) top = Math.max(top, length);  //@ mark
  const marks = new Array(top + 1).fill(0);          //@ mark
  for (const length of lengths) marks[length]++;     //@ mark
  let left = 0, inside = 0, best = top;              //@ mark
  for (let right = 0; right <= top; right++) {
    inside += marks[right];                          //@ grow
    while (inside - marks[left] >= k) {              //@ grow
      inside -= marks[left];                         //@ cut
      left++;                                        //@ cut
    }
    if (inside >= k && right - left < best) best = right - left;  //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostEvenChoice(int[] lengths, int k) {
    int top = 0;                                     //@ mark
    for (int length : lengths) top = Math.max(top, length);  //@ mark
    int[] marks = new int[top + 1];                  //@ mark
    for (int length : lengths) marks[length]++;      //@ mark
    int left = 0, inside = 0, best = top;            //@ mark
    for (int right = 0; right <= top; right++) {
      inside += marks[right];                        //@ grow
      while (inside - marks[left] >= k) {            //@ grow
        inside -= marks[left];                       //@ cut
        left++;                                      //@ cut
      }
      if (inside >= k && right - left < best) best = right - left;  //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostEvenChoice(const vector<int>& lengths, int k) {
  int top = *max_element(lengths.begin(), lengths.end());  //@ mark
  vector<int> marks(top + 1, 0);                     //@ mark
  for (int length : lengths) marks[length]++;        //@ mark
  int left = 0, inside = 0, best = top;              //@ mark
  for (int right = 0; right <= top; right++) {
    inside += marks[right];                          //@ grow
    while (inside - marks[left] >= k) {              //@ grow
      inside -= marks[left];                         //@ cut
      left++;                                        //@ cut
    }
    if (inside >= k && right - left < best) best = right - left;  //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'sort-and-slide',
      name: 'Sort, then move a window of k',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 200,000 candles takes about 3.5 million comparisons. After that there is one subtraction for each of the n − k + 1 windows.',
      idea: [
        'Put the candles in order of their length. A choice with a gap, where a candle between two chosen ones stays in the box, can be closed without getting worse.',
        'So only `k` neighbours in the sorted row have to be looked at. The first of them is the shortest, the last one the longest. Move this window through the row and keep the smallest difference.',
      ],
      right: 'Take the best choice and look at it in the sorted row. If it leaves out a candle between its shortest and its longest one, take that candle in place of the longest. The new choice still begins at the same candle and ends no later, so it is no worse. Do this until no gap is left: then it is a window, and all windows are tried.',
      use: 'The way to keep. Whenever any choice is allowed and only the smallest and the largest value matter, sort first.',
      views: { lengths: { type: 'row', bars: true, label: 'candles' } },
      *steps({ lengths, k }) {
        const row = rising(lengths)
        let best = Infinity
        yield { at: [], say: 'In the box the candles that belong together are hard to see.', vars: { k }, lengths: { cells: lengths } }
        yield { at: 'sort', say: `Sorted by length. ${k === 1 ? 'One candle is a window of its own' : `Candles that are alike stand side by side now, and ${k} of them make a window`}.`, vars: { k }, lengths: { cells: row } }
        for (let i = 0; i + k <= row.length; i++) {
          const d = row[i + k - 1] - row[i], better = d < best
          best = Math.min(best, d)
          yield { at: 'slide', say: k === 1 ? `${row[i]} alone: shortest and longest are the same, difference 0.` : `${row[i + k - 1]} − ${row[i]} = ${d}.${better ? ' The smallest difference so far.' : ''}`, vars: { k, best }, lengths: { cells: row, span: { window: [i, i + k - 1] }, tone: { pair: [...new Set([i, i + k - 1])], [better ? 'good' : 'kept']: range(i + 1, i + k - 1), gone: range(0, i) } } }
        }
        yield { at: 'end', say: `The window is at the longest candles. The smallest difference was ${best}.`, vars: { k, best }, lengths: { cells: row } }
        return best
      },
      code: {
        python: `
def most_even_choice(lengths, k):
    row = sorted(lengths)                            #@ sort
    best = row[-1]                                   #@ sort
    for i in range(len(row) - k + 1):
        best = min(best, row[i + k - 1] - row[i])    #@ slide
    return best                                      #@ end
`,
        js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort((a, b) => a - b);    //@ sort
  let best = Infinity;                               //@ sort
  for (let i = 0; i + k <= row.length; i++) {
    best = Math.min(best, row[i + k - 1] - row[i]);  //@ slide
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostEvenChoice(int[] lengths, int k) {
    int[] row = lengths.clone();                     //@ sort
    Arrays.sort(row);                                //@ sort
    int best = Integer.MAX_VALUE;                    //@ sort
    for (int i = 0; i + k <= row.length; i++) {
      best = Math.min(best, row[i + k - 1] - row[i]);  //@ slide
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int mostEvenChoice(const vector<int>& lengths, int k) {
  vector<int> row = lengths;                         //@ sort
  sort(row.begin(), row.end());                      //@ sort
  int best = INT_MAX, n = row.size();                //@ sort
  for (int i = 0; i + k <= n; i++) {
    best = min(best, row[i + k - 1] - row[i]);       //@ slide
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes neighbours in the box',
      js: `
function mostEvenChoice(lengths, k) {
  const low = [], high = [];
  let best = Infinity;
  for (let i = 0; i < lengths.length; i++) {
    while (low.length && lengths[low[low.length - 1]] >= lengths[i]) low.pop();
    while (high.length && lengths[high[high.length - 1]] <= lengths[i]) high.pop();
    low.push(i);
    high.push(i);
    if (low[0] <= i - k) low.shift();
    if (high[0] <= i - k) high.shift();
    if (i >= k - 1) best = Math.min(best, lengths[high[0]] - lengths[low[0]]);
  }
  return best;
}
`,
    },
    {
      name: 'Sorts the numbers as text',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort();
  let best = Infinity;
  for (let i = 0; i + k <= row.length; i++) {
    best = Math.min(best, Math.abs(row[i + k - 1] - row[i]));
  }
  return best;
}
`,
    },
    {
      name: 'Looks one candle too far',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort((a, b) => a - b);
  let best = row[row.length - 1] - row[0];
  for (let i = 0; i + k < row.length; i++) {
    best = Math.min(best, row[i + k] - row[i]);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the k shortest',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort((a, b) => a - b);
  return row[k - 1] - row[0];
}
`,
    },
    {
      name: 'Begins with the two closest',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort((a, b) => a - b), n = row.length;
  if (k === 1) return 0;
  let left = 0;
  for (let i = 1; i + 1 < n; i++) if (row[i + 1] - row[i] < row[left + 1] - row[left]) left = i;
  let right = left + 1;
  while (right - left + 1 < k) {
    if (left === 0) right++;
    else if (right === n - 1 || row[left] - row[left - 1] <= row[right + 1] - row[right]) left--;
    else right++;
  }
  return row[right] - row[left];
}
`,
    },
    {
      name: 'Counts equal lengths once',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...new Set(lengths)].sort((a, b) => a - b);
  let best = Infinity;
  for (let i = 0; i + k <= row.length; i++) {
    best = Math.min(best, row[i + k - 1] - row[i]);
  }
  return best;
}
`,
    },
    {
      name: 'Stops before the last choice',
      js: `
function mostEvenChoice(lengths, k) {
  const row = [...lengths].sort((a, b) => a - b);
  let best = row[row.length - 1];
  for (let i = 0; i < row.length - k; i++) {
    best = Math.min(best, row[i + k - 1] - row[i]);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving the window without sorting', text: 'The task lets you pick any candles. In the given order a window only sees those that happen to lie side by side. Sort first, then neighbours are the ones that fit together.', wrong: 'Takes neighbours in the box', shows: { lengths: [60, 24, 83, 55, 90, 37, 64], k: 3 } },
    { title: 'Sorting numbers as text', text: 'In JavaScript `sort()` without a comparison puts 10 and 100 in front of 9. Give it `(a, b) => a - b`.', wrong: 'Sorts the numbers as text', shows: { lengths: [9, 100, 10, 95, 11], k: 3 } },
    { title: 'A window of k + 1', text: 'From place `i` to place `i + k` there are `k + 1` candles. The last one of a window with `k` candles stands at `i + k - 1`.', wrong: 'Looks one candle too far', shows: { lengths: [30, 90, 52], k: 1 } },
    { title: 'Beginning with the closest pair', text: 'Two candles that are nearly equal may stand far away from all others. What counts is the whole group, so no single pair may decide.', wrong: 'Begins with the two closest', shows: { lengths: [53, 11, 30, 56, 10, 50], k: 3 } },
  ],
  questions: [
    { q: 'Why is it enough to compare the two ends of the window?', a: 'In the sorted row the first one is the shortest of the window and the last one the longest. Everything in between lies between them in length too.' },
    { q: 'How do I find out which candles to take?', a: 'Keep the place of the best window and return its `k` lengths. If you need their places in the box, sort pairs of length and place.' },
    { q: 'Can it be done without sorting everything?', a: 'With whole numbers in a small range yes: count how often each length occurs and move the window along the lengths, as in the second way. For any other values sorting is the price.' },
    { q: 'What changes if the candles have to lie side by side in the box?', a: 'Then the order must stay, and you need the smallest and the largest value of every window. Two queues that keep them make that possible in one pass.' },
  ],
  related: ['pairs-with-the-smallest-difference', 'longest-stretch-with-bounded-spread', 'largest-sum-of-k-neighbours'],
}
