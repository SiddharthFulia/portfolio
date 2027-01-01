const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const firstNotBelow = (ends, x) => { let a = 0, b = ends.length; while (a < b) { const m = (a + b) >> 1; if (ends[m] < x) a = m + 1; else b = m } return a }

// Places of one longest rising selection among the places `list` of v.
const rising = (v, list) => {
  const ends = [], before = new Map()
  for (const i of list) {
    const at = firstNotBelow(ends.map((e) => v[e]), v[i])
    before.set(i, at ? ends[at - 1] : -1)
    ends[at] = i
  }
  const way = []
  for (let i = ends.at(-1) ?? -1; i >= 0; i = before.get(i)) way.unshift(i)
  return way
}
// For each place the length of the longest rising selection that ends there, and the one that begins there.
const lengths = (v) => { const ends = []; return v.map((x) => { const at = firstNotBelow(ends, x); ends[at] = x; return at + 1 }) }
const fronts = lengths
const backs = (v) => lengths(v.map((x) => -x).reverse()).reverse()

export default {
  rank: 19027,
  title: 'Longest rising row after cutting out k neighbours',
  also: ['LIS after deleting a subarray of length k', 'longest increasing subsequence with a gap of k', 'remove k consecutive elements'],
  level: 'very hard',
  sections: ['binary-search', 'range-queries'],
  parts: { 'dp-sequences': 'variations-of-lis' },
  tags: ['dynamic programming', 'binary search', 'sliding window'],
  topics: ['dp-lis'],
  about: 'A new door takes k neighbouring pictures off the wall. Where should it go, so that the rest still has the longest rising row?',

  task: [
    'On a long wall hangs a row of pictures. `sizes` has their heights from left to right. A door is planned, and for it exactly `k` neighbouring pictures have to come off. Where the door goes is up to you.',
    'From the pictures that stay you then pick some for a spotlight. They keep their places on the wall, and from left to right each picked one has to be larger than the picked one before it. Other pictures may hang in between, and so may the door.',
    'Return the largest number of pictures you can pick if the door is in the best place.',
  ],
  call: {
    name: 'longestRow',
    takes: {
      sizes: { type: 'int[]', label: 'Heights of the pictures', min: 1, max: 1000000000, least: 2, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Pictures that come off', min: 1, max: 99999 },
    },
    gives: 'int',
    valid: ({ sizes, k }) => (k < sizes.length ? undefined : 'At least one picture has to stay, so k must be smaller than the number of pictures.'),
  },
  examples: [
    { in: { sizes: [5, 8, 1, 13, 12, 3, 9, 9, 12], k: 3 }, out: 4, why: 'Take off 1, 13 and 12. What stays is 5, 8, 3, 9, 9, 12, and 5, 8, 9, 12 can be picked. The whole wall would allow no more than these 4 either.' },
    { in: { sizes: [12, 5, 3, 9, 6, 11, 14], k: 4 }, out: 3, why: 'Only three pictures stay. With the door at the left end these are 6, 11 and 14, and all of them can be picked.' },
    { in: { sizes: [7, 3], k: 1 }, out: 1, why: 'One picture stays, and one picture alone is a row.' },
  ],
  limits: [
    { is: '2 to 100,000 pictures, k smaller than that', so: 'There can be about 100,000 places for the door. To look for the longest row anew for each of them takes too long, and comparing all pairs of pictures does too.' },
    { is: 'Heights from 1 to 1,000,000,000', so: 'Only the order of the heights counts. A list with an entry for each height would be too large, so look values up by binary search.' },
  ],
  hints: [
    'Look at the picks from left to right. Somewhere between two of them, or at one end, there has to be room for k pictures. What does that say about the places of these two picks?',
    'Fix the first pick to the right of the door. How long the row goes on from there does not depend on the door, so you can work it out for every picture beforehand.',
    'To the left you need the longest row that ends with a smaller height, out of the pictures that are far enough away. When the right pick moves on by one, exactly one picture is added there. Which known list gives the answer with one binary search?',
  ],
  asks: {
    views: { sizes: { type: 'row', label: 'heights of the pictures', bars: true, index: false } },
    *steps({ sizes, k }) {
      const draw = (say, cut, picks = [], bad = []) => ({ say, sizes: { cells: sizes, tone: { good: picks, bad, gone: cut } } })
      yield draw('Nine pictures. Three neighbouring ones have to come off for a door.', [])
      yield draw('The door on the right: 5, 8, 13 can be picked, or 5, 8, 12. That makes 3.', [6, 7, 8], [0, 1, 3])
      yield draw('The door on the left: 3, 9, 12 also makes 3. The two 9s can’t both be in, because the second is not larger.', [0, 1, 2], [5, 6, 8], [7])
      yield draw('In between it works better: 5, 8, 9, 12 makes 4. Return 4.', [2, 3, 4], [0, 1, 6, 8])
    },
  },
  hidden: [
    { name: 'The door at the right end', in: { sizes: [5, 6, 9, 2], k: 2 }, breaks: 'Expecting a pick on the right of the door in any case. Here 5 and 6 stay, and the door takes the end.', catches: ['Forgets the door at the right end'] },
    { name: 'The door at the left end', in: { sizes: [8, 9, 1, 2, 3], k: 2 }, breaks: 'Expecting a pick on the left of the door. The best row begins right behind it.' },
    { name: 'The door in the middle', in: { sizes: [3, 4, 4, 6], k: 1 }, breaks: 'Trying the two ends only. Without the first or the last picture 2 can be picked, without one of the 4s it is 3.', catches: ['Tries only the two ends'] },
    { name: 'Both sides do not fit together', in: { sizes: [5, 2, 1, 3], k: 1 }, breaks: 'Adding up the best of both sides. 5 on the left and 1, 3 on the right make no row of 3, because 1 is not larger than 5.', catches: ['Adds up both sides unseen'] },
    { name: 'Not the two next to the door', in: { sizes: [3, 7, 2, 1, 12], k: 1 }, breaks: 'Joining a row only if it ends and begins right beside the door. After 3 and 7 come the 2, the 1 and only then the 12.', catches: ['Joins only right beside the door'] },
    { name: 'One picture stays', in: { sizes: [3, 1, 8], k: 2 }, breaks: 'A gap that is one too small. 3 and 8 have just one picture between them, and the door needs two.', catches: ['Leaves one place too few'] },
    { name: 'The same height twice', in: { sizes: [4, 4, 9, 7], k: 1 }, breaks: 'Picking equal heights one after the other. Each has to be larger than the one before, so 2 is all there is.', catches: ['Picks equal heights'] },
    { name: 'The longest row is the wrong one', in: { sizes: [2, 7, 4, 2, 5, 9, 4], k: 5 }, breaks: 'Looking for the longest row first and putting the door where it loses least. Of 2, 4, 5, 9 only one is left then, but 2 and 7 can both stay.', catches: ['Starts from the longest row of the whole wall'] },
    { name: 'Fourteen pictures', make: (r) => ({ sizes: r.ints(14, 1, 12), k: 3 }), breaks: 'Small mistakes at the edge of the door, with many equal heights around it.', catches: ['Adds up both sides unseen'] },
    { name: 'A thousand pictures', make: (r) => ({ sizes: r.ints(1000, 1, 1000000000), k: 250 }), breaks: 'Doors that are tried at some places only. Here 751 places are possible.', catches: ['Adds up both sides unseen'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ sizes: r.ints(n, 1, 1000000000), k: n >> 2 }), breaks: 'Comparing all pairs of pictures, or a new search for each door. Both need billions of steps.', catches: ['cut-everywhere', 'all-pairs', 'Adds up both sides unseen'] },
    { name: 'Largest size, always rising', size: 100000, make: (r, n) => ({ sizes: range(0, n).map((i) => 10000 * (i + 1)), k: Math.max(1, n >> 10) }), want: ({ sizes, k }) => sizes.length - k, breaks: 'Time that depends on how long the rows are. Here nearly all pictures can be picked.', catches: ['cut-everywhere', 'all-pairs', 'Leaves one place too few'] },
    { name: 'Largest size, all good ones on the left', size: 100000, make: (r, n) => ({ sizes: range(0, n).map((i) => (i < n - (n >> 2) ? 3 * i + 5 : 1)), k: n >> 2 }), want: ({ sizes, k }) => sizes.length - k, breaks: 'Forgetting that the door can go to the very right. Only there it costs nothing, because the last quarter is all ones.', catches: ['cut-everywhere', 'all-pairs', 'Forgets the door at the right end'] },
    { name: 'Largest size, one wave', size: 100000, make: (r, n) => ({ sizes: range(0, n).map((i) => (i < n >> 1 ? 2 * i + 2 : 2 * (i - (n >> 1)) + 1)), k: 1 }), want: ({ sizes }) => (sizes.length >> 1) + (sizes.length % 2), breaks: 'Searching through the list of the front part step by step. It gets 50,000 entries long here, and it has to be asked each time.', catches: ['cut-everywhere', 'all-pairs', 'Adds up both sides unseen'] },
  ],
  random: (r, n = null) => {
    const size = n ?? r.int(2, 9)
    return { sizes: r.ints(size, 1, n ? 1000000000 : 9), k: n ? n >> 2 : r.int(1, Math.min(3, size - 1)) }
  },
  worst: (n) => ({ sizes: range(0, n).map((i) => ((i * 7919) % 10007) + 1), k: n >> 2 }),

  approaches: [
    {
      id: 'cut-everywhere',
      name: 'Try each place for the door',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'There are n - k + 1 places, and for each of them the rest is read once with a binary search per picture. For 100,000 pictures that makes more than 10¹⁰ steps.',
      idea: [
        'Take the door at one place, leave out its k pictures, and look for the longest rising selection of what stays. Then move the door one picture further. The best of all places wins.',
        'The search itself is the known one: for each length keep the smallest height a row of this length can end with. A new picture replaces the first entry that is not smaller, or it makes the list longer.',
      ],
      right: 'Each allowed place for the door is tried. For a fixed place the rest is just a shorter list, and the list of smallest endings has as many entries as the longest row in it.',
      use: 'For a few thousand pictures, and to check the faster ways.',
      views: { sizes: { type: 'row', label: 'heights, without the door', bars: true, index: false }, rows: { type: 'row', label: 'longest row for each place of the door', index: false } },
      *steps({ sizes, k }) {
        const n = sizes.length, found = Array(n - k + 1).fill('')
        let best = 0, kept = []
        for (let door = 0; door + k <= n; door++) {
          const cut = range(door, door + k), way = rising(sizes, range(0, n).filter((i) => i < door || i >= door + k))
          found[door] = way.length
          const more = way.length > best
          if (more) { best = way.length; kept = [cut, way] }
          yield { at: ['rest', 'best'], say: `Without ${spoken(cut.map((i) => sizes[i]))} the longest row is ${way.map((i) => sizes[i]).join(', ')}${more && door ? `. That is better: ${best}` : ''}.`, vars: { best }, sizes: { cells: sizes, tone: { gone: cut, good: way } }, rows: { cells: [...found], tone: { now: [door] } } }
        }
        yield { at: 'end', say: `All ${n - k + 1} places are tried. The best row has ${best}.`, vars: { best }, sizes: { cells: sizes, tone: { gone: kept[0], good: kept[1] } }, rows: { cells: [...found], tone: { good: [found.indexOf(best)] } } }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def longest_row(sizes, k):
    best = 0
    for door in range(len(sizes) - k + 1):
        ends = []
        for size in sizes[:door] + sizes[door + k:]:   #@ rest
            at = bisect_left(ends, size)
            ends[at:at + 1] = [size]
        best = max(best, len(ends))                    #@ best
    return best                                        #@ end
`,
        js: `
function longestRow(sizes, k) {
  let best = 0;
  const ends = new Int32Array(sizes.length);
  for (let door = 0; door + k <= sizes.length; door++) {
    let length = 0;
    for (let i = 0; i < sizes.length; i++) {
      if (i >= door && i < door + k) continue;         //@ rest
      let from = 0, to = length;
      while (from < to) {
        const middle = (from + to) >> 1;
        if (ends[middle] < sizes[i]) from = middle + 1;
        else to = middle;
      }
      ends[from] = sizes[i];
      if (from === length) length++;
    }
    best = Math.max(best, length);                     //@ best
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int longestRow(int[] sizes, int k) {
    int best = 0;
    int[] ends = new int[sizes.length];
    for (int door = 0; door + k <= sizes.length; door++) {
      int length = 0;
      for (int i = 0; i < sizes.length; i++) {
        if (i >= door && i < door + k) continue;       //@ rest
        int at = Arrays.binarySearch(ends, 0, length, sizes[i]);
        if (at >= 0) continue;
        ends[-at - 1] = sizes[i];
        if (-at - 1 == length) length++;
      }
      best = Math.max(best, length);                   //@ best
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRow(vector<int> sizes, int k) {
  int n = sizes.size(), best = 0;
  for (int door = 0; door + k <= n; door++) {
    vector<int> ends;
    for (int i = 0; i < n; i++) {
      if (i >= door && i < door + k) continue;         //@ rest
      auto at = lower_bound(ends.begin(), ends.end(), sizes[i]);
      if (at == ends.end()) ends.push_back(sizes[i]);
      else *at = sizes[i];
    }
    best = max(best, (int)ends.size());                //@ best
  }
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'all-pairs',
      name: 'Join a front part and a back part',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The lengths for all pictures take two passes. Then each picture is compared with all that hang more than k places before it. That makes up to 5 billion pairs for 100,000 pictures.',
      idea: [
        'Forget the door for a moment and look at the picks. If two picks that follow each other have at least k pictures between them, the door fits there. It also fits before the first pick or behind the last one, if k pictures hang there.',
        'So work out two numbers for each picture: how long a row can be that ends with it, and how long one that begins with it. Then take each pair that is far enough apart and where the right one is larger, and add the two numbers.',
      ],
      right: 'Take a best plan and the picks next to the door, one on each side. The part up to the left pick is no longer than the front number, the part from the right pick on no longer than the back number, and the pair is among those compared. The other way round every such pair makes a valid plan: both rows together still rise, and the k pictures between them can go. If one side has no pick, one number alone counts.',
      use: 'Up to about 10,000 pictures. Above all it is the thought that leads to the fast way.',
      views: { table: { type: 'grid', label: 'longest row up to here and from here' } },
      *steps({ sizes, k }) {
        const n = sizes.length, front = fronts(sizes), back = backs(sizes)
        const draw = (at, say, vars, tone = {}, arrows = [], show = [1, 1]) => ({ at, say, vars, table: { rows: [sizes, show[0] ? front : Array(n).fill(''), show[1] ? back : Array(n).fill('')], left: ['size', 'to', 'from'], tone, arrows } })
        yield draw('front', 'The longest row that ends with each picture, counted from the left.', {}, { now: range(0, n).map((i) => [1, i]) }, [], [1, 0])
        yield draw('back', 'And the longest row that begins with each picture, counted from the right.', {}, { now: range(0, n).map((i) => [2, i]) })
        let best = 0
        for (let i = 0; i + k < n; i++) best = Math.max(best, front[i])
        yield draw('ends', `The door at the right end: then only the first ${n - k} count, and the longest row up to one of them has ${best}.`, { best }, { pair: range(0, n - k).map((i) => [1, i]), gone: range(n - k, n).map((i) => [0, i]) })
        let pair = [-1, -1]
        for (let j = k; j < n; j++) {
          let longest = 0, from = -1
          for (let i = 0; i < j - k; i++) if (sizes[i] < sizes[j] && front[i] > longest) { longest = front[i]; from = i }
          const sum = longest + back[j]
          if (sum > best) pair = [from, j]
          best = Math.max(best, sum)
          yield draw(from < 0 ? 'join' : ['pair', 'join'], `The ${sizes[j]} at place ${j + 1} goes on for ${back[j]}. ${from < 0 ? (j === k ? 'Nothing is left in front of the door' : 'No smaller one is far enough in front') : `In front the ${sizes[from]} is best with ${longest}`}: ${longest} + ${back[j]} = ${sum}.`, { best }, { now: [[0, j], [2, j]], gone: range(j - k, j).map((i) => [0, i]), ...(from < 0 ? {} : { good: [[0, from], [1, from]] }) }, from < 0 ? [] : [[[1, from], [2, j]]])
        }
        yield draw('end', `The largest sum is ${best}. Return it.`, { best }, pair[1] < 0 ? {} : { good: [...(pair[0] < 0 ? [] : [[1, pair[0]]]), [2, pair[1]]] })
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def lengths(sizes):
    ends, result = [], []
    for size in sizes:
        at = bisect_left(ends, size)
        ends[at:at + 1] = [size]
        result.append(at + 1)
    return result

def longest_row(sizes, k):
    n = len(sizes)
    front = lengths(sizes)                             #@ front
    back = lengths([-size for size in reversed(sizes)])[::-1]  #@ back
    best = max(front[:n - k])                          #@ ends
    for right in range(k, n):
        longest = 0
        for left in range(right - k):
            if sizes[left] < sizes[right] and front[left] > longest:  #@ pair
                longest = front[left]
        best = max(best, longest + back[right])        #@ join
    return best                                        #@ end
`,
        js: `
function lengths(sizes) {
  const ends = [];
  return sizes.map((size) => {
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] < size) from = middle + 1;
      else to = middle;
    }
    ends[from] = size;
    return from + 1;
  });
}

function longestRow(sizes, k) {
  const n = sizes.length;
  const front = lengths(sizes);                        //@ front
  const back = lengths(sizes.map((size) => -size).reverse()).reverse();  //@ back
  let best = 0;
  for (let i = 0; i < n - k; i++) best = Math.max(best, front[i]);  //@ ends
  for (let right = k; right < n; right++) {
    let longest = 0;
    for (let left = 0; left < right - k; left++) {
      if (sizes[left] < sizes[right] && front[left] > longest) {  //@ pair
        longest = front[left];
      }
    }
    best = Math.max(best, longest + back[right]);      //@ join
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  // The row may begin or end here; direction -1 reads from the right.
  static int[] lengths(int[] sizes, int direction) {
    int n = sizes.length, longest = 0;
    int[] ends = new int[n], result = new int[n];
    for (int step = 0; step < n; step++) {
      int i = direction > 0 ? step : n - 1 - step;
      int at = Arrays.binarySearch(ends, 0, longest, direction * sizes[i]);
      if (at < 0) at = -at - 1;
      ends[at] = direction * sizes[i];
      longest = Math.max(longest, at + 1);
      result[i] = at + 1;
    }
    return result;
  }

  static int longestRow(int[] sizes, int k) {
    int n = sizes.length, best = 0;
    int[] front = lengths(sizes, 1);                   //@ front
    int[] back = lengths(sizes, -1);                   //@ back
    for (int i = 0; i < n - k; i++) best = Math.max(best, front[i]);  //@ ends
    for (int right = k; right < n; right++) {
      int longest = 0;
      for (int left = 0; left < right - k; left++) {
        if (sizes[left] < sizes[right] && front[left] > longest) {  //@ pair
          longest = front[left];
        }
      }
      best = Math.max(best, longest + back[right]);    //@ join
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> lengths(const vector<int>& sizes) {
  vector<int> ends, result;
  for (int size : sizes) {
    auto at = lower_bound(ends.begin(), ends.end(), size);
    result.push_back(at - ends.begin() + 1);
    if (at == ends.end()) ends.push_back(size);
    else *at = size;
  }
  return result;
}

int longestRow(vector<int> sizes, int k) {
  int n = sizes.size();
  vector<int> turned(sizes.rbegin(), sizes.rend());
  for (int& size : turned) size = -size;
  vector<int> front = lengths(sizes);                  //@ front
  vector<int> back = lengths(turned);                  //@ back
  reverse(back.begin(), back.end());                   //@ back
  int best = *max_element(front.begin(), front.end() - k);  //@ ends
  for (int right = k; right < n; right++) {
    int longest = 0;
    for (int left = 0; left < right - k; left++) {
      if (sizes[left] < sizes[right] && front[left] > longest) {  //@ pair
        longest = front[left];
      }
    }
    best = max(best, longest + back[right]);           //@ join
  }
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'moving-door',
      name: 'Move the door and keep the endings in front of it',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Three binary searches for each picture, about 5 million steps for 100,000 pictures.',
      idea: [
        'For each picture find out from the right how long a row can go on from it. That never changes.',
        'Now put the door right in front of picture after picture. In front of the door keep the list of smallest endings: entry number 1 is the smallest height a row of 1 can end with, entry number 2 the same for a row of 2, and so on. When the door moves on, **one** picture comes out from behind it and goes into the list.',
        'The list is sorted. So for the picture on the right of the door one binary search tells how many entries are smaller, and that is the longest row it can continue. Add its own length. At the end the list alone stands for the door at the right end.',
      ],
      right: 'The first pick to the right of the door may as well hang right beside it: if there is space in between, the door can move to the right, and nothing is lost. So every plan is counted at the turn of its first pick behind the door. At that time the list holds exactly the pictures in front of the door. If a entries are smaller than the picture, there is a row of a pictures that ends below it, and none of a + 1, because the next entry is the smallest possible ending for that length.',
      use: 'Here, and whenever a gap of fixed width moves through a list: what is in front of it grows by one each time, what is behind it can be prepared.',
      views: { table: { type: 'grid', label: 'pictures, and the longest row from each' }, ends: { type: 'row', label: 'smallest ending for each length, in front', index: false } },
      *steps({ sizes, k }) {
        const n = sizes.length, back = backs(sizes), ends = []
        const draw = (at, say, vars, tone = {}, endTone = {}) => ({ at, say, vars, table: { rows: [sizes, back], left: ['size', 'from'], tone }, ends: { cells: ends.length ? [...ends] : [''], tone: endTone } })
        yield draw('back', 'From the right: how many pictures can a row have that begins here?', {}, { now: range(0, n).map((i) => [1, i]) })
        let best = 0
        for (let right = k; right < n; right++) {
          let said = ''
          if (right > k) {
            const out = sizes[right - k - 1], at = firstNotBelow(ends, out), old = ends[at]
            ends[at] = out
            said = old === undefined ? `The ${out} comes free and makes the list longer. ` : old === out ? `The ${out} comes free and changes nothing. ` : `The ${out} comes free and replaces ${old}. `
          }
          const left = firstNotBelow(ends, sizes[right]), sum = left + back[right]
          best = Math.max(best, sum)
          yield draw([...(right > k ? ['free'] : []), 'ask', 'join'], `${said}Behind the door the ${sizes[right]}: ${ends.length ? (left ? `${left === ends.length ? (left === 1 ? 'the one entry is' : `${left === 2 ? 'both' : `all ${left}`} entries are`) : `${left} ${left === 1 ? 'entry is' : 'entries are'}`} smaller` : 'no entry is smaller') : 'nothing in front'}, ${left} + ${back[right]} = ${sum}.`, { left, best }, { now: [[0, right], [1, right]], gone: range(right - k, right).map((i) => [0, i]) }, { good: range(0, left) })
        }
        const out = sizes[n - 1 - k], at = firstNotBelow(ends, out)
        ends[at] = out
        best = Math.max(best, ends.length)
        yield draw(['last', 'end'], `At last the door at the right end. With the ${out} the list has ${ends.length} ${ends.length === 1 ? 'entry' : 'entries'}. The best is ${best}.`, { best }, { gone: range(n - k, n).map((i) => [0, i]) }, { now: [at] })
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def put(ends, size):
    at = bisect_left(ends, size)
    ends[at:at + 1] = [size]
    return at + 1

def longest_row(sizes, k):
    n = len(sizes)
    ends = []
    back = [put(ends, -size) for size in reversed(sizes)][::-1]  #@ back
    ends = []
    best = 0
    for right in range(k, n):
        if right > k:
            put(ends, sizes[right - k - 1])            #@ free
        left = bisect_left(ends, sizes[right])         #@ ask
        best = max(best, left + back[right])           #@ join
    put(ends, sizes[n - 1 - k])                        #@ last
    return max(best, len(ends))                        #@ end
`,
        js: `
function firstNotBelow(ends, size) {
  let from = 0, to = ends.length;
  while (from < to) {
    const middle = (from + to) >> 1;
    if (ends[middle] < size) from = middle + 1;
    else to = middle;
  }
  return from;
}

function longestRow(sizes, k) {
  const n = sizes.length, back = new Array(n);
  let ends = [];
  for (let i = n - 1; i >= 0; i--) {
    const at = firstNotBelow(ends, -sizes[i]);
    ends[at] = -sizes[i];
    back[i] = at + 1;                                  //@ back
  }
  ends = [];
  let best = 0;
  for (let right = k; right < n; right++) {
    if (right > k) {
      const size = sizes[right - k - 1];               //@ free
      ends[firstNotBelow(ends, size)] = size;          //@ free
    }
    const left = firstNotBelow(ends, sizes[right]);    //@ ask
    best = Math.max(best, left + back[right]);         //@ join
  }
  const size = sizes[n - 1 - k];                       //@ last
  ends[firstNotBelow(ends, size)] = size;              //@ last
  return Math.max(best, ends.length);                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int longestRow(int[] sizes, int k) {
    int n = sizes.length, longest = 0, best = 0;
    int[] back = new int[n], ends = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      int at = firstNotBelow(ends, longest, -sizes[i]);
      ends[at] = -sizes[i];
      longest = Math.max(longest, at + 1);
      back[i] = at + 1;                                //@ back
    }
    longest = 0;
    for (int right = k; right < n; right++) {
      if (right > k) {
        int size = sizes[right - k - 1], at = firstNotBelow(ends, longest, size);  //@ free
        ends[at] = size;                               //@ free
        longest = Math.max(longest, at + 1);           //@ free
      }
      int left = firstNotBelow(ends, longest, sizes[right]);  //@ ask
      best = Math.max(best, left + back[right]);       //@ join
    }
    int at = firstNotBelow(ends, longest, sizes[n - 1 - k]);  //@ last
    return Math.max(best, Math.max(longest, at + 1));  //@ end
  }

  static int firstNotBelow(int[] ends, int length, int size) {
    int at = Arrays.binarySearch(ends, 0, length, size);
    return at < 0 ? -at - 1 : at;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int put(vector<int>& ends, int size) {
  auto at = lower_bound(ends.begin(), ends.end(), size);
  int length = at - ends.begin() + 1;
  if (at == ends.end()) ends.push_back(size);
  else *at = size;
  return length;
}

int longestRow(vector<int> sizes, int k) {
  int n = sizes.size(), best = 0;
  vector<int> back(n), ends;
  for (int i = n - 1; i >= 0; i--) back[i] = put(ends, -sizes[i]);  //@ back
  ends.clear();
  for (int right = k; right < n; right++) {
    if (right > k) put(ends, sizes[right - k - 1]);    //@ free
    auto at = lower_bound(ends.begin(), ends.end(), sizes[right]);  //@ ask
    int left = at - ends.begin();                      //@ ask
    best = max(best, left + back[right]);              //@ join
  }
  put(ends, sizes[n - 1 - k]);                         //@ last
  return max(best, (int)ends.size());                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tries only the two ends',
      js: `
function longestRow(sizes, k) {
  const longest = (list) => {
    const ends = [];
    for (const size of list) {
      let from = 0, to = ends.length;
      while (from < to) {
        const middle = (from + to) >> 1;
        if (ends[middle] < size) from = middle + 1;
        else to = middle;
      }
      ends[from] = size;
    }
    return ends.length;
  };
  return Math.max(longest(sizes.slice(k)), longest(sizes.slice(0, sizes.length - k)));
}
`,
    },
    {
      name: 'Joins only right beside the door',
      js: `
function longestRow(sizes, k) {
  const lengths = (list) => {
    const ends = [];
    return list.map((size) => {
      let from = 0, to = ends.length;
      while (from < to) {
        const middle = (from + to) >> 1;
        if (ends[middle] < size) from = middle + 1;
        else to = middle;
      }
      ends[from] = size;
      return from + 1;
    });
  };
  const front = lengths(sizes), back = lengths(sizes.map((size) => -size).reverse()).reverse();
  let best = 0;
  for (let door = 0; door + k <= sizes.length; door++) {
    const a = door ? front[door - 1] : 0, b = door + k < sizes.length ? back[door + k] : 0;
    const fits = a && b && sizes[door - 1] < sizes[door + k];
    best = Math.max(best, fits ? a + b : Math.max(a, b));
  }
  return best;
}
`,
    },
    {
      name: 'Adds up both sides unseen',
      js: `
function longestRow(sizes, k) {
  const n = sizes.length;
  const upTo = (list) => {
    const ends = [];
    return list.map((size) => {
      let from = 0, to = ends.length;
      while (from < to) {
        const middle = (from + to) >> 1;
        if (ends[middle] < size) from = middle + 1;
        else to = middle;
      }
      ends[from] = size;
      return ends.length;
    });
  };
  const front = upTo(sizes), back = upTo(sizes.map((size) => -size).reverse()).reverse();
  let best = 0;
  for (let door = 0; door + k <= n; door++) {
    best = Math.max(best, (door ? front[door - 1] : 0) + (door + k < n ? back[door + k] : 0));
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the door at the right end',
      js: `
function longestRow(sizes, k) {
  const find = (ends, size) => {
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] < size) from = middle + 1;
      else to = middle;
    }
    return from;
  };
  const n = sizes.length, back = new Array(n);
  let ends = [], best = 0;
  for (let i = n - 1; i >= 0; i--) {
    const at = find(ends, -sizes[i]);
    ends[at] = -sizes[i];
    back[i] = at + 1;
  }
  ends = [];
  for (let right = k; right < n; right++) {
    if (right > k) ends[find(ends, sizes[right - k - 1])] = sizes[right - k - 1];
    best = Math.max(best, find(ends, sizes[right]) + back[right]);
  }
  return best;
}
`,
    },
    {
      name: 'Leaves one place too few',
      js: `
function longestRow(sizes, k) {
  const find = (ends, size) => {
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] < size) from = middle + 1;
      else to = middle;
    }
    return from;
  };
  const n = sizes.length, back = new Array(n);
  let ends = [], best = 0;
  for (let i = n - 1; i >= 0; i--) {
    const at = find(ends, -sizes[i]);
    ends[at] = -sizes[i];
    back[i] = at + 1;
  }
  ends = [];
  for (let right = k; right < n; right++) {
    ends[find(ends, sizes[right - k])] = sizes[right - k];
    best = Math.max(best, find(ends, sizes[right]) + back[right]);
  }
  return Math.max(best, ends.length);
}
`,
    },
    {
      name: 'Picks equal heights',
      js: `
function longestRow(sizes, k) {
  const find = (ends, size) => {
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (ends[middle] <= size) from = middle + 1;
      else to = middle;
    }
    return from;
  };
  const n = sizes.length, back = new Array(n);
  let ends = [], best = 0;
  for (let i = n - 1; i >= 0; i--) {
    const at = find(ends, -sizes[i]);
    ends[at] = -sizes[i];
    back[i] = at + 1;
  }
  ends = [];
  for (let right = k; right < n; right++) {
    if (right > k) ends[find(ends, sizes[right - k - 1])] = sizes[right - k - 1];
    best = Math.max(best, find(ends, sizes[right]) + back[right]);
  }
  ends[find(ends, sizes[n - 1 - k])] = sizes[n - 1 - k];
  return Math.max(best, ends.length);
}
`,
    },
    {
      name: 'Starts from the longest row of the whole wall',
      js: `
function longestRow(sizes, k) {
  const n = sizes.length, ends = [], before = new Array(n);
  for (let i = 0; i < n; i++) {
    let from = 0, to = ends.length;
    while (from < to) {
      const middle = (from + to) >> 1;
      if (sizes[ends[middle]] < sizes[i]) from = middle + 1;
      else to = middle;
    }
    before[i] = from ? ends[from - 1] : -1;
    ends[from] = i;
  }
  const picked = new Array(n).fill(0);
  for (let i = ends[ends.length - 1]; i >= 0; i = before[i]) picked[i] = 1;
  let lost = 0, least;
  for (let i = 0; i < n; i++) {
    lost += picked[i] - (i >= k ? picked[i - k] : 0);
    if (i >= k - 1) least = Math.min(least ?? n, lost);
  }
  return Math.max(1, ends.length - least);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the back part for the door at the right end', text: 'The loop looks at each picture behind the door. If there is none, it never runs for that case. After the loop the front part has to be counted on its own, with one more picture in it.', wrong: 'Forgets the door at the right end', shows: { sizes: [5, 6, 9, 2], k: 2 } },
    { title: 'Letting a picture in too early', text: 'Between the two picks beside the door hang k pictures, so their places differ by k + 1. With a difference of k there is one picture too few to take off.', wrong: 'Leaves one place too few', shows: { sizes: [3, 1, 8], k: 2 } },
    { title: 'Adding two rows that do not fit', text: 'The longest row in front may end higher than the one behind begins. What you need in front is the longest row that ends **below** the next pick, and that is a different question for each picture.', wrong: 'Adds up both sides unseen', shows: { sizes: [5, 2, 1, 3], k: 1 } },
    { title: 'Finding the longest row first, then the door', text: 'The longest row of the whole wall may lie spread out so that every door costs a lot of it. A shorter row with a wide gap can be better. So the door has to be part of the search.', wrong: 'Starts from the longest row of the whole wall', shows: { sizes: [2, 7, 4, 2, 5, 9, 4], k: 5 } },
    { title: 'Looking only at the pictures beside the door', text: 'The last pick in front need not hang next to the door. All pictures in front count, and the list of smallest endings stands for all of them at once.', wrong: 'Joins only right beside the door', shows: { sizes: [3, 7, 2, 1, 12], k: 1 } },
  ],
  questions: [
    { q: 'What if at most k pictures come off instead of exactly k?', a: 'Then nothing needs to come off, and the answer is the longest rising selection of the whole wall. With “exactly” the door always costs its full width.' },
    { q: 'Could a segment tree do the same?', a: 'Yes. Store for each height the longest row that ends with it, and ask for the largest value below the next pick. You need it when the front part is not a simple growing list, for example if each picture also has a value. Here the sorted list is enough, and it is shorter to write.' },
    { q: 'How do I find the best place for the door?', a: 'Remember the picture at which the best sum came up. The door goes right in front of it. If the front part alone was best, it goes to the right end.' },
    { q: 'Why does the list stay sorted although entries are replaced?', a: 'A new height goes to the first entry that is not smaller. All entries before it are smaller, and all behind it were larger than the old entry, which was at least as large as the new one.' },
  ],
  related: ['longest-increasing-subsequence', 'is-a-place-in-all-some-or-no-longest-rising-row', 'cheapest-way-to-make-a-list-rise', 'longest-rising-row-with-steps-of-at-most-k', 'rising-after-one-removal'],
}
