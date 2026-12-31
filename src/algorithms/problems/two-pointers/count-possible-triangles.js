const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const triangles = (n) => `${n} ${n === 1 ? 'triangle' : 'triangles'}`

// The longest stick, and below it the two others laid end to end
const laid = (a, b, c, tone) => ({ bars: [[0, c, `${c}`], [0, a, `${a}`], [a, a + b, `${b}`]], row: [0, 1, 1], tone: { now: [0], [tone]: [1, 2] } })
const LAID = { type: 'intervals', label: 'the longest, below it the other two' }

export default {
  rank: 689,
  title: 'How many triangles can the sticks make',
  known: ['triangle inequality'],
  also: ['valid triangle number', 'count possible triangles', 'triplets that can form a triangle'],
  level: 'medium',
  tags: ['two pointers', 'sorting', 'binary search'],
  topics: ['arrays', 'sorting', 'searching'],
  about: 'Pick three sticks from a pile so that their ends meet in a triangle. How many different choices are there?',

  task: [
    'A pile of straight sticks lies on the table, and `sticks` holds their lengths in any order. You want to pick three of them and lay them down so that their ends meet in a triangle.',
    'That works only if the two shorter ones **together** are longer than the longest. If they are exactly as long, all three lie flat on one line, and that does not count.',
    'Return how many choices of three sticks work. Two sticks of equal length are still two different sticks. With fewer than three sticks the answer is 0.',
  ],
  call: {
    name: 'trianglesPossible',
    takes: { sticks: { type: 'int[]', label: 'Lengths of the sticks', min: 1, max: 1000000, least: 0, upTo: 2000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { sticks: [7, 3, 12, 5, 4, 8] }, out: 9, why: 'Of the 20 choices 9 work. Beside the 12 only 5 and 8 or 7 and 8 do. The pairs 4 and 8 and 5 and 7 make exactly 12, so they lie flat.' },
    { in: { sticks: [5, 6, 5, 6] }, out: 4, why: 'Whichever stick stays on the table, the other three close. That makes four choices, though there are only two different shapes.' },
    { in: { sticks: [4, 9, 4, 4] }, out: 1, why: 'The three of length 4 close. Two of them make 8, which is too short for the 9.' },
  ],
  limits: [
    { is: '0 to 2,000 sticks', so: 'That makes 1.3 billion choices of three, but only 2 million pairs. The third stick must not cost a loop of its own.' },
    { is: 'Lengths from 1 to 1,000,000', so: 'Two sticks make 2 million at most, and the answer stays below 1.4 billion. Both fit into 32 bits.' },
  ],
  hints: [
    'Any two sides have to be longer than the third. That sounds like three comparisons. If you know which stick is the longest, which one is left?',
    'Sort the sticks and hold the longest of the three. Now you look for two among the shorter ones that make more than a given length.',
    'Take the shortest and the longest of those left. If the two reach, what do you know about the longer one and every stick between them? If they do not, which one can go?',
  ],
  asks: {
    views: { sticks: { type: 'row', label: 'sticks', bars: true }, two: LAID },
    *steps({ sticks }) {
      yield { say: 'Six sticks lie on the table. Three of them are to close to a triangle.', sticks: { cells: sticks } }
      yield { say: '7, 3 and 5: the two shorter ones make 8 and reach beyond the 7. So they can be bent up until their ends meet.', sticks: { cells: sticks, tone: { now: [0], good: [1, 3] } }, two: laid(3, 5, 7, 'good') }
      yield { say: '3, 4 and 8: the shorter ones make only 7. Their ends never meet.', sticks: { cells: sticks, tone: { now: [5], bad: [1, 4] } }, two: laid(3, 4, 8, 'bad') }
      yield { say: '3, 5 and 8 is a near miss. Both sides are equally long, so they lie flat on one line. That does not count.', sticks: { cells: sticks, tone: { now: [5], bad: [1, 3] } }, two: laid(3, 5, 8, 'bad') }
      yield { say: 'How many choices of three close? Here it is 9 of the 20.', sticks: { cells: sticks }, two: laid(3, 5, 7, 'good') }
    },
  },
  cases: [
    { name: 'No sticks', in: { sticks: [] } },
    { name: 'Only two sticks', in: { sticks: [4, 4] } },
    { name: 'Three that lie flat', in: { sticks: [5, 2, 3] } },
    { name: 'All of the same length', in: { sticks: [6, 6, 6, 6, 6, 6] } },
    { name: 'Each as long as the two before it', in: { sticks: [1, 1, 2, 3, 5, 8, 13] } },
    { name: 'One far too long', in: { sticks: [40, 3, 5, 4] } },
    { name: 'One, two and three digits', in: { sticks: [100, 9, 10, 99, 8] } },
    { name: 'The longest one comes first', in: { sticks: [9, 8, 7, 3, 2] } },
    { name: 'Longest sticks', in: { sticks: [1000000, 1, 1000000, 1000000] } },
  ],
  large: [300, 2000],
  random: (r, n = r.int(0, 7)) => ({ sticks: r.ints(n, 1, n > 7 ? 1000000 : r.pick([6, 14, 30])) }),
  worst: (n) => ({ sticks: range(0, n).map((i) => 500000 + ((i * 7919) % n)) }),

  approaches: [
    {
      id: 'every-three',
      name: 'Try every choice of three',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Three nested loops. For n sticks they make n · (n − 1) · (n − 2) / 6 choices, and each takes up to three comparisons.',
      idea: [
        'Pick a first, a second and a third stick, always in the order of the list. So each choice comes up exactly once.',
        'Nobody knows which of the three is the longest. So ask all three questions: is each pair together longer than the third one?',
      ],
      right: 'If each pair is longer than the third stick, the two shorter ones are longer than the longest in particular, and that is the rule of the task. The other two questions are then true anyway, so no triangle is lost by asking them.',
      use: 'For a handful of sticks. With 2,000 of them Python needs minutes.',
      views: { sticks: { type: 'row', label: 'sticks', bars: true }, two: LAID },
      *steps({ sticks }) {
        const n = sticks.length
        let count = 0
        yield { at: 'begin', say: n < 3 ? 'There are fewer than three sticks, so there is nothing to choose.' : 'Go through all choices of three sticks and see which of them close.', vars: { count }, sticks: { cells: sticks } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
          const order = inOrder([i, j, k]).sort((p, q) => sticks[p] - sticks[q]), [a, b, c] = order.map((p) => sticks[p]), closes = a + b > c
          if (closes) count++
          yield { at: closes ? ['try', 'hit'] : 'try', say: `${a}, ${b} and ${c}: the shorter two make ${a + b}, ${closes ? `more than ${c}. That closes.` : a + b === c ? `exactly ${c}. They lie flat.` : `too little for ${c}.`}`, vars: { count }, sticks: { cells: sticks, tone: { now: [order[2]], [closes ? 'good' : 'bad']: order.slice(0, 2) } }, two: laid(a, b, c, closes ? 'good' : 'bad') }
        }
        yield { at: 'end', say: `Every choice has been tried. The answer is ${count}.`, vars: { count }, sticks: { cells: sticks } }
        return count
      },
      code: {
        python: `
def triangles_possible(sticks):
    n = len(sticks)
    count = 0                                               #@ begin
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                a, b, c = sticks[i], sticks[j], sticks[k]
                if a + b > c and a + c > b and b + c > a:   #@ try
                    count += 1                              #@ hit
    return count                                            #@ end
`,
        js: `
function trianglesPossible(sticks) {
  const n = sticks.length;
  let count = 0;                                      //@ begin
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const a = sticks[i], b = sticks[j], c = sticks[k];
        if (a + b > c && a + c > b && b + c > a) {    //@ try
          count++;                                    //@ hit
        }
      }
    }
  }
  return count;                                       //@ end
}
`,
        java: `
class Solution {
  static int trianglesPossible(int[] sticks) {
    int n = sticks.length;
    int count = 0;                                      //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        for (int k = j + 1; k < n; k++) {
          int a = sticks[i], b = sticks[j], c = sticks[k];
          if (a + b > c && a + c > b && b + c > a) {    //@ try
            count++;                                    //@ hit
          }
        }
      }
    }
    return count;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int trianglesPossible(const vector<int>& sticks) {
  int n = sticks.size();
  int count = 0;                                      //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      for (int k = j + 1; k < n; k++) {
        int a = sticks[i], b = sticks[j], c = sticks[k];
        if (a + b > c && a + c > b && b + c > a) {    //@ try
          count++;                                    //@ hit
        }
      }
    }
  }
  return count;                                       //@ end
}
`,
      },
    },
    {
      id: 'search-the-border',
      name: 'Hold the two short ones, search the border',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'There are n · (n − 1) / 2 pairs, and each costs one search by halving, about 11 looks for 2,000 sticks. The sorted copy takes n places.',
      idea: [
        'Sort the sticks first. If you pick three of them from left to right, the last one is the longest, and one question is enough: do the first two make more than it?',
        'Hold the two shorter ones. Behind them the lengths rise, so the sticks that are short enough stand together at the front, and all that are too long come after them. Find this border by halving. Everything before it counts.',
      ],
      right: 'In a sorted list a stick that is too long proves that all behind it are too long, and one that fits proves the same for all before it. So one border splits the rest into fits and does not fit, and halving finds it. Each choice of three belongs to exactly one pair of shorter sticks, so it is counted once.',
      use: 'When the pairs are given anyway and only the third one is asked for. It is the natural step from three loops to two.',
      views: { sticks: { type: 'row', label: 'sticks, sorted', bars: true } },
      *steps({ sticks }) {
        const s = inOrder(sticks), n = s.length
        let count = 0
        yield { at: 'sort', say: n < 3 ? 'There are fewer than three sticks, so there is nothing to choose.' : 'Sort the sticks by length. From now on the longest of three is always the one on the right.', vars: { count }, sticks: { cells: s } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n - 1; j++) {
          const sum = s[i] + s[j]
          let border = j + 1
          while (border < n && s[border] < sum) border++
          const fit = border - j - 1
          count += fit
          yield { at: ['search', 'add'], say: `${s[i]} and ${s[j]} make ${sum}. ${border === n ? `Every stick behind them is shorter than that: ${triangles(fit)}.` : `The ${s[border]} at place ${border} is the first that is too long. ${fit ? `${fit === 1 ? 'One fits' : `${fit} fit`} before it.` : 'Nothing fits before it.'}`}`, vars: { sum, count }, sticks: { cells: s, at: { i, j, border }, tone: { pair: [i, j], good: range(j + 1, border), bad: range(border, n) } } }
        }
        yield { at: 'end', say: `Every pair of shorter sticks had its turn. The answer is ${count}.`, vars: { count }, sticks: { cells: s } }
        return count
      },
      code: {
        python: `
from bisect import bisect_left

def triangles_possible(sticks):
    s = sorted(sticks)                                #@ sort
    n = len(s)
    count = 0
    for i in range(n):
        for j in range(i + 1, n - 1):
            border = bisect_left(s, s[i] + s[j], j + 1)   #@ search
            count += border - j - 1                   #@ add
    return count                                      #@ end
`,
        js: `
function trianglesPossible(sticks) {
  const s = [...sticks].sort((a, b) => a - b);        //@ sort
  const n = s.length;
  let count = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n - 1; j++) {
      const sum = s[i] + s[j];
      let border = j + 1, end = n;
      while (border < end) {                          //@ search
        const mid = (border + end) >> 1;              //@ search
        if (s[mid] < sum) border = mid + 1;
        else end = mid;
      }
      count += border - j - 1;                        //@ add
    }
  }
  return count;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int trianglesPossible(int[] sticks) {
    int[] s = sticks.clone();
    Arrays.sort(s);                                   //@ sort
    int n = s.length, count = 0;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n - 1; j++) {
        int sum = s[i] + s[j];
        int border = j + 1, end = n;
        while (border < end) {                        //@ search
          int mid = (border + end) / 2;               //@ search
          if (s[mid] < sum) border = mid + 1;
          else end = mid;
        }
        count += border - j - 1;                      //@ add
      }
    }
    return count;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int trianglesPossible(const vector<int>& sticks) {
  vector<int> s = sticks;
  sort(s.begin(), s.end());                           //@ sort
  int n = s.size(), count = 0;
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n - 1; j++) {
      auto first = s.begin() + j + 1;
      auto border = lower_bound(first, s.end(), s[i] + s[j]);  //@ search
      count += border - first;                        //@ add
    }
  }
  return count;                                       //@ end
}
`,
      },
    },
    {
      id: 'hold-the-longest',
      name: 'Hold the longest, close in on the rest',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each longest stick the two pointers move towards each other, one step per look, so at most n looks. The sorted copy takes n places.',
      idea: [
        'Sort, and hold the longest stick of the three. Among the shorter ones `lo` stands at the shortest and `hi` at the longest that is left.',
        'If the two reach beyond the held stick, look at what lies between them. Every one of these is at least as long as the one at `lo`, so it reaches with `hi` too. That is `hi - lo` triangles in one go. `hi` is settled and moves down.',
        'If the two do not reach, the stick at `lo` has just failed with the longest partner there is. It is out, and `lo` moves up.',
      ],
      right: 'Each look settles one stick for good. After a hit all pairs of `hi` with the sticks from `lo` on are counted, and those before `lo` were thrown out earlier. After a miss no pair with `lo` can reach, because every other partner is shorter still. So each pair is either counted or proved too short, and never both.',
      use: 'The way to go. The same step, counting a whole group at one look, helps in many tasks that ask how many and not which ones.',
      views: { sticks: { type: 'row', label: 'sticks, sorted', bars: true }, two: LAID },
      *steps({ sticks }) {
        const s = inOrder(sticks), n = s.length
        let count = 0
        yield { at: 'sort', say: n < 3 ? 'There are fewer than three sticks, so there is nothing to choose.' : 'Sort the sticks by length. Then hold each stick that has at least two before it once as the longest of the three.', vars: { count }, sticks: { cells: s } }
        for (let longest = n - 1; longest > 1; longest--) {
          const c = s[longest]
          let lo = 0, hi = longest - 1
          yield { at: 'hold', say: `Hold the ${c} as the longest. Among the ${longest} sticks before it, which pairs make more than ${c}?`, vars: { count }, sticks: { cells: s, at: { lo, hi, longest }, tone: { now: [longest], gone: range(longest + 1, n) } }, two: { bars: [[0, c, `${c}`]], row: [0], tone: { now: [0] } } }
          while (lo < hi) {
            const a = s[lo], b = s[hi], sum = a + b, reach = sum > c, between = hi - lo
            if (reach) count += between
            const why = reach
              ? between === 1 ? 'Nothing lies between them, so this is one triangle.' : `So does every stick between them together with the ${b}: ${between} triangles at once.`
              : `${b} is the longest partner left for this ${a}, so it is out.`
            yield { at: reach ? ['look', 'add'] : ['look', 'out'], say: `${a} + ${b} = ${sum} ${reach ? 'reaches' : sum === c ? 'lies flat' : 'is too short'}. ${why}`, vars: { sum, count }, sticks: { cells: s, at: { lo, hi, longest }, tone: { gone: [...range(0, lo), ...range(hi + 1, longest), ...range(longest + 1, n)], now: [longest], pair: [hi], [reach ? 'good' : 'bad']: reach ? range(lo, hi) : [lo] } }, two: laid(a, b, c, reach ? 'good' : 'bad') }
            if (reach) hi--
            else lo++
          }
        }
        yield { at: 'end', say: `Every stick with at least two before it has been the longest once. The answer is ${count}.`, vars: { count }, sticks: { cells: s } }
        return count
      },
      code: {
        python: `
def triangles_possible(sticks):
    s = sorted(sticks)                              #@ sort
    count = 0
    for longest in range(len(s) - 1, 1, -1):
        lo, hi = 0, longest - 1                     #@ hold
        while lo < hi:
            if s[lo] + s[hi] > s[longest]:          #@ look
                count += hi - lo                    #@ add
                hi -= 1                             #@ add
            else:
                lo += 1                             #@ out
    return count                                    #@ end
`,
        js: `
function trianglesPossible(sticks) {
  const s = [...sticks].sort((a, b) => a - b);      //@ sort
  let count = 0;
  for (let longest = s.length - 1; longest > 1; longest--) {
    let lo = 0, hi = longest - 1;                   //@ hold
    while (lo < hi) {
      if (s[lo] + s[hi] > s[longest]) {             //@ look
        count += hi - lo;                           //@ add
        hi--;                                       //@ add
      } else {
        lo++;                                       //@ out
      }
    }
  }
  return count;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int trianglesPossible(int[] sticks) {
    int[] s = sticks.clone();
    Arrays.sort(s);                                 //@ sort
    int count = 0;
    for (int longest = s.length - 1; longest > 1; longest--) {
      int lo = 0, hi = longest - 1;                 //@ hold
      while (lo < hi) {
        if (s[lo] + s[hi] > s[longest]) {           //@ look
          count += hi - lo;                         //@ add
          hi--;                                     //@ add
        } else {
          lo++;                                     //@ out
        }
      }
    }
    return count;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int trianglesPossible(const vector<int>& sticks) {
  vector<int> s = sticks;
  sort(s.begin(), s.end());                         //@ sort
  int count = 0;
  for (int longest = (int)s.size() - 1; longest > 1; longest--) {
    int lo = 0, hi = longest - 1;                   //@ hold
    while (lo < hi) {
      if (s[lo] + s[hi] > s[longest]) {             //@ look
        count += hi - lo;                           //@ add
        hi--;                                       //@ add
      } else {
        lo++;                                       //@ out
      }
    }
  }
  return count;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks only one question and does not sort',
      js: `
function trianglesPossible(sticks) {
  let count = 0;
  for (let i = 0; i < sticks.length; i++) {
    for (let j = i + 1; j < sticks.length; j++) {
      for (let k = j + 1; k < sticks.length; k++) {
        if (sticks[i] + sticks[j] > sticks[k]) count++;
      }
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts one triangle per hit, not all in between',
      js: `
function trianglesPossible(sticks) {
  const s = [...sticks].sort((a, b) => a - b);
  let count = 0;
  for (let longest = s.length - 1; longest > 1; longest--) {
    let lo = 0, hi = longest - 1;
    while (lo < hi) {
      if (s[lo] + s[hi] > s[longest]) { count++; hi--; } else lo++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts sticks that lie flat',
      js: `
function trianglesPossible(sticks) {
  const s = [...sticks].sort((a, b) => a - b);
  let count = 0;
  for (let longest = s.length - 1; longest > 1; longest--) {
    let lo = 0, hi = longest - 1;
    while (lo < hi) {
      if (s[lo] + s[hi] >= s[longest]) { count += hi - lo; hi--; } else lo++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts equal shapes only once',
      js: `
function trianglesPossible(sticks) {
  const s = [...sticks].sort((a, b) => a - b), shapes = new Set();
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j < s.length; j++) {
      for (let k = j + 1; k < s.length; k++) {
        if (s[i] + s[j] > s[k]) shapes.add(s[i] + ' ' + s[j] + ' ' + s[k]);
      }
    }
  }
  return shapes.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'One question without sorting', text: '`a + b > c` is enough only when `c` is the longest of the three. In a list that is not sorted the long stick may be `a` or `b`, and then the question is always answered with yes.', wrong: 'Asks only one question and does not sort', shows: { sticks: [9, 2, 3] } },
    { title: 'Counting only the pair you look at', text: 'When `lo` and `hi` reach and `hi` moves on, the pairs of `hi` with the sticks in between are never looked at again. They have to be added now, or they are lost.', wrong: 'Counts one triangle per hit, not all in between', shows: { sticks: [4, 5, 6, 7] } },
    { title: 'Letting flat ones pass', text: 'With `>=` instead of `>` three sticks count whose shorter two are exactly as long as the longest. They end up as one line, not as a triangle.', wrong: 'Counts sticks that lie flat', shows: { sticks: [2, 5, 7] } },
    { title: 'Taking equal sticks for one', text: 'The task counts choices of sticks, not shapes. Throwing out equal lengths, or collecting the shapes in a set, loses choices.', wrong: 'Counts equal shapes only once', shows: { sticks: [3, 3, 3, 3] } },
    { title: 'Sorting numbers as text', text: 'In JavaScript `sort()` without a function compares letters, so 100 comes before 9. The longest stick is then no longer on the right. Give `sort` the function `(a, b) => a - b`.' },
  ],
  questions: [
    { q: 'Why is one comparison enough once the sticks are sorted?', a: 'A triangle needs three things: each two sides are longer than the third. The longest side together with any other one is longer than the rest by itself. So only one of the three can fail: that the two shorter sides are longer than the longest.' },
    { q: 'Does it work if I hold the shortest stick instead of the longest?', a: 'Yes, but the pointers then walk in the same direction. The longer the middle stick is, the longer the third may be, so the border moves only to the right. That takes n² steps as well. Closing in from both ends needs the longest one to be held.' },
    { q: 'How do I count different shapes and not choices?', a: 'Step over equal lengths: at each of the three places take a length only the first time it comes up there. For 5, 5, 6 and 6 that gives two shapes, 5, 5, 6 and 5, 6, 6, while there are four choices.' },
    { q: 'Is there always a triangle among many sticks?', a: 'Not always. With 1, 1, 2, 3, 5, 8, 13 each stick is exactly as long as the two before it, so nothing closes. But without a triangle the lengths grow at least as fast as in this row, and its 31st number is 1,346,269. So among more than 30 sticks of at most 1,000,000 there always is one.' },
  ],
  related: ['three-numbers-closest-to-a-target', 'three-numbers-with-sum-zero', 'count-triangles-in-a-graph', 'where-would-it-be-inserted'],
}
