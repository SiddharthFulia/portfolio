const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const places = (n) => `${n} ${n === 1 ? 'place' : 'places'}`

// The boxes as bars on the scale. A level stands on a whole number, so a box begins and ends half a step beside one.
const barsOf = (levels, d) => {
  const wide = d + 1, of = levels.map((x) => Math.floor(x / wide)), low = Math.min(...of), high = Math.max(...of)
  const shown = high - low < 12 ? range(low, high + 1) : [...new Set(of)].sort((a, b) => a - b)
  const share = 268 / ((shown.at(-1) - shown[0] + 1) * wide)
  return { shown, draw: (boxes, tone, level) => ({
    bars: shown.map((b) => { const text = boxes.has(b) ? String(boxes.get(b)) : ''; return [b * wide - 0.5, (b + 1) * wide - 0.5, text.length * 7.6 + 12 < wide * share ? text : ''] }),
    row: shown.map(() => 0), at: level === undefined ? {} : { level },
    tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((b) => shown.indexOf(b)).filter((i) => i >= 0)])),
  }) }
}

export default {
  rank: 682,
  title: 'Close in place and close in value',
  known: ['bucketing'],
  also: ['contains duplicate iii', 'nearby almost duplicate', 'two close numbers within k places'],
  level: 'hard',
  sections: ['sliding-window'],
  tags: ['hash map', 'sliding window', 'sorting'],
  topics: ['hash-tables', 'balanced-trees'],
  about: 'Decide whether two numbers of a list stand at most k places apart and also differ by at most d.',

  task: [
    'A harbour measures the water once an hour. `levels` lists the heights in centimetres, compared with a mark on the wall: 12 is above the mark, -4 is below it.',
    'A boat can be loaded if two of these heights are nearly the same and not too far apart in time. Return `true` if there are two different places at most `k` apart whose heights differ by at most `d`, otherwise `false`.',
  ],
  call: {
    name: 'calmPair',
    takes: {
      levels: { type: 'int[]', label: 'Heights of the water', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Places apart, k', min: 1, max: 100000 },
      d: { type: 'int', label: 'Difference, d', min: 0, max: 1000000000 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { levels: [4, 12, 7, -2, 3, 16, -4], k: 3, d: 2 }, out: true, why: '-2 and -4 differ by 2 and stand 3 places apart. Both are just allowed. 4 and 3 are closer in value, but 4 places apart.' },
    { in: { levels: [-2, 2, 5, -2], k: 2, d: 2 }, out: false, why: 'The two -2 are equal but 3 places apart. All others differ by 3 or more.' },
    { in: { levels: [7, -7, 7], k: 2, d: 0 }, out: true, why: 'With d = 0 only equal heights count. The first and the last 7 are 2 places apart.' },
    { in: { levels: [10, 14, 3], k: 5, d: 3 }, out: false, why: 'All three are close enough in place. But the smallest difference is 4.' },
  ],
  limits: [
    { is: '1 to 100,000 heights', so: 'One walk has to do, with only a few steps for each height.' },
    { is: 'k between 1 and 100,000', so: 'Looking back k places from each height can be 5 billion comparisons.' },
    { is: 'd between 0 and 1,000,000,000', so: 'Trying every value from height − d to height + d in a set is no way out either.' },
    { is: 'Heights between -1,000,000,000 and 1,000,000,000', so: 'Heights can be negative. Two of them differ by 2 billion at most, which still fits into 32 bits.' },
  ],
  hints: [
    'If only equal heights counted, a set of the last k heights would do. Now “nearly equal” counts as well. How can you turn “nearly equal” into “the same key”?',
    'Cut the scale into boxes that are d + 1 wide: with d = 2 the heights 0, 1, 2 lie in one box, 3, 4, 5 in the next. What do you know about two heights in the same box?',
    'Two close heights can also lie on both sides of a border between boxes. How many boxes do you have to look into, then? And what about heights below 0?',
  ],
  asks: {
    views: { levels: { type: 'row', label: 'levels' }, scale: { type: 'line', label: 'the two heights on the scale' } },
    *steps({ levels, k, d }) {
      const from = Math.min(...levels) - 1, to = Math.max(...levels) + 1
      const draw = (say, pair, tone = 'good') => ({ say, vars: { k, d }, levels: { cells: levels, tone: { [tone]: pair }, span: pair.length ? { apart: [pair[0], pair[1]] } : {} }, scale: { from, to, points: pair.map((i) => levels[i]), tone: { [tone]: pair.map((i) => levels[i]) } } })
      yield draw('Seven heights, one for each hour. Two of them have to be close in two ways: in the list and on the scale.', [])
      yield draw('4 and 3 differ by only 1. But they stand 4 places apart, and k = 3 is the most that is allowed.', [0, 4], 'bad')
      yield draw('4 and 7 stand 2 places apart, that is fine. But they differ by 3, and d = 2 is the most that is allowed.', [0, 2], 'bad')
      yield draw('-2 and -4 stand 3 places apart and differ by 2. “At most” takes in 3 and 2 themselves, so this pair counts.', [3, 6])
      yield draw('One such pair is enough. The answer is true, and nobody asks where it was found.', [3, 6])
    },
  },
  cases: [
    { name: 'One height', in: { levels: [5], k: 1, d: 3 } },
    { name: 'Neighbours, just close enough', in: { levels: [3, 6], k: 1, d: 3 } },
    { name: 'Neighbours, just too different', in: { levels: [-2, 2], k: 1, d: 3 } },
    { name: 'Two below zero, one above', in: { levels: [-2, 2, -1], k: 2, d: 2 } },
    { name: 'On both sides of zero, too far', in: { levels: [-3, 3, 40, -3], k: 2, d: 5 } },
    { name: 'Deep below the mark', in: { levels: [-10, -20, -11, -30], k: 2, d: 1 } },
    { name: 'One place too far', in: { levels: [8, 1, 20, 8], k: 2, d: 1 } },
    { name: 'An old height leaves, a new one matches', in: { levels: [5, 30, 60, 5, 90, 6], k: 2, d: 1 } },
    { name: 'The largest numbers', in: { levels: [1000000000, -1000000000, 0], k: 100000, d: 999999999 } },
    { name: 'Everything is close', in: { levels: [-1000000000, 0], k: 1, d: 1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    if (n <= 9) return { levels: r.ints(n, -14, 14), k: r.int(1, 4), d: r.int(0, 3) }
    // All at least d + 1 apart, but for one pair near the end
    const wide = r.int(5000, 9999), levels = r.shuffle(range(0, n)).map((x) => (x - (n >> 1)) * wide - 3), k = n >> 3, at = n - r.int(1, 9)
    levels[at] = levels[at - k] + wide - 1
    return { levels, k, d: wide - 1 }
  },
  worst: (n) => ({ levels: range(0, n).map((i) => (i % 2 ? -i : i) * 3), k: Math.min(n, 20000), d: 2 }),

  approaches: [
    {
      id: 'look-back',
      name: 'Compare with the last k heights',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'Each of the n heights is compared with up to k before it. Nothing is stored. With k as large as the list these are all pairs.',
      idea: 'Go through the list. Compare each height with the one before it, then with the one before that, and so on, at most `k` places back. If a difference is at most `d`, the answer is `true`.',
      right: 'Of two places at most k apart, one comes later. When the walk stands there, the other one is among the k places it looks back to. So every pair that is close in place is compared, and no other.',
      use: 'When k is small, up to about ten. It is the shortest solution and stores nothing.',
      views: { levels: { type: 'row', label: 'levels' } },
      *steps({ levels, k, d }) {
        yield { at: 'walk', say: `${levels[0]} is the first height, so there is nothing to look back to. From now on look back up to ${places(k)}.`, vars: { k, d }, levels: { cells: levels, at: { i: 0 }, tone: { now: [0] } } }
        for (let i = 1; i < levels.length; i++) {
          const from = Math.max(0, i - k)
          for (let j = i - 1; j >= from; j--) {
            const apart = Math.abs(levels[i] - levels[j]), hit = apart <= d
            yield { at: hit ? ['look', 'yes'] : 'look', say: `${levels[i]} and ${levels[j]} differ by ${apart}. ${hit ? `That is not more than ${d}, and they are ${places(i - j)} apart. The answer is true.` : `Allowed is ${d}.`}`, vars: { k, d, i, j }, levels: { cells: levels, at: { i, j }, span: { 'k back': [from, i] }, tone: hit ? { good: [i, j] } : { now: [i], bad: [j] } } }
            if (hit) return true
          }
        }
        yield { at: 'no', say: 'No height is close to one of those before it. The answer is false.', vars: { k, d }, levels: { cells: levels, tone: { gone: range(0, levels.length) } } }
        return false
      },
      code: {
        python: `
def calm_pair(levels, k, d):
    for i in range(len(levels)):                       #@ walk
        for j in range(i - 1, max(0, i - k) - 1, -1):  #@ look
            if abs(levels[i] - levels[j]) <= d:        #@ look
                return True                            #@ yes
    return False                                       #@ no
`,
        js: `
function calmPair(levels, k, d) {
  for (let i = 0; i < levels.length; i++) {            //@ walk
    const from = Math.max(0, i - k);
    for (let j = i - 1; j >= from; j--) {              //@ look
      if (Math.abs(levels[i] - levels[j]) <= d) {      //@ look
        return true;                                   //@ yes
      }
    }
  }
  return false;                                        //@ no
}
`,
        java: `
class Solution {
  static boolean calmPair(int[] levels, int k, int d) {
    for (int i = 0; i < levels.length; i++) {          //@ walk
      int from = Math.max(0, i - k);
      for (int j = i - 1; j >= from; j--) {            //@ look
        if (Math.abs(levels[i] - levels[j]) <= d) {    //@ look
          return true;                                 //@ yes
        }
      }
    }
    return false;                                      //@ no
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

bool calmPair(const vector<int>& levels, int k, int d) {
  int n = levels.size();
  for (int i = 0; i < n; i++) {                        //@ walk
    int from = max(0, i - k);
    for (int j = i - 1; j >= from; j--) {              //@ look
      if (abs(levels[i] - levels[j]) <= d) {           //@ look
        return true;                                   //@ yes
      }
    }
  }
  return false;                                        //@ no
}
`,
      },
    },
    {
      id: 'sorted-window',
      name: 'Keep the last k heights in order',
      time: 'O(n log k)', space: 'O(k)', growth: false,
      cost: 'A balanced tree, as Java and C++ have it, needs about log k steps to add, remove and search. Python and JavaScript keep a sorted list here: searching is as quick, but adding moves up to k numbers aside.',
      idea: [
        'Only the last `k` heights matter for the next one. Keep them sorted by value. Then the heights that are close in value stand side by side, wherever they stood in the list.',
        'For a new height the allowed ones reach from `level - d` to `level + d`. Look for the smallest stored height that is not below `level - d`. If it is not above `level + d`, there is a close one. If it is, there is none at all.',
      ],
      right: 'All stored heights below the one that was found are too small, that is how it was chosen. All above it are even larger. So if the found one is too large, every other is too small or too large. One look decides about k heights. And the store holds just the last k, so what is found is also close in place.',
      use: 'When you also want to know which height is the nearest, or when the values are not numbers but can only be compared.',
      views: { levels: { type: 'row', label: 'levels' }, recent: { type: 'line', label: 'recent: the last k heights in their order' } },
      *steps({ levels, k, d }) {
        const recent = [], from = Math.min(...levels) - Math.min(d, 9), to = Math.max(...levels) + Math.min(d, 9), cut = (x) => Math.max(from, Math.min(to, x))
        const line = (tone = {}, level) => ({ from, to, points: recent, tone: { kept: recent.filter((x) => !Object.values(tone).flat().includes(x)), ...tone }, ...(level === undefined ? {} : { at: { level }, span: { allowed: [cut(level - d), cut(level + d)] } }) })
        const row = (i, tone) => ({ cells: levels, at: { i }, span: i ? { recent: [Math.max(0, i - k), i - 1] } : {}, tone })
        yield { at: 'begin', say: `Nothing is stored yet. The last ${k === 1 ? 'height' : `${k} heights`} will be kept in the order of their size.`, vars: { k, d }, levels: { cells: levels }, recent: line() }
        for (const [i, level] of levels.entries()) {
          if (i > k) {
            const old = levels[i - k - 1]
            recent.splice(recent.indexOf(old), 1)
            yield { at: 'drop', say: `Place ${i} is next. The ${old} at place ${i - k - 1} is more than ${k} back by now, so it leaves.`, vars: { k, d, i }, levels: row(i, { gone: range(0, i - k) }), recent: line() }
          }
          const near = recent.find((x) => x >= level - d)
          if (near !== undefined && near <= level + d) {
            yield { at: ['look', 'yes'], say: `${level} allows ${level - d} to ${level + d}. The first stored height from ${level - d} on is ${near}, and it is inside. The answer is true.`, vars: { k, d, i, level }, levels: row(i, { now: [i], good: [levels.lastIndexOf(near, i - 1)] }), recent: line({ good: [near] }, level) }
            return true
          }
          yield { at: ['look', 'add'], say: `${level} allows ${level - d} to ${level + d}. ${near === undefined ? `No stored height is ${level - d} or more.` : `The first stored height from ${level - d} on is ${near}, too large.`} So store ${level}.`, vars: { k, d, i, level }, levels: row(i, { now: [i], gone: range(0, i - k) }), recent: line(near === undefined ? {} : { bad: [near] }, level) }
          recent.push(level)
          recent.sort((a, b) => a - b)
        }
        yield { at: 'no', say: 'No height came near one of the stored ones. The answer is false.', vars: { k, d }, levels: { cells: levels, tone: { gone: range(0, levels.length) } }, recent: line() }
        return false
      },
      code: {
        python: `
from bisect import bisect_left, insort

def calm_pair(levels, k, d):
    recent = []                                        #@ begin
    for i, level in enumerate(levels):
        if i > k:
            del recent[bisect_left(recent, levels[i - k - 1])]   #@ drop
        at = bisect_left(recent, level - d)            #@ look
        if at < len(recent) and recent[at] <= level + d:   #@ look
            return True                                #@ yes
        insort(recent, level)                          #@ add
    return False                                       #@ no
`,
        js: `
// The first place whose number is not smaller than x
function placeOf(sorted, x) {
  let low = 0, high = sorted.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle] < x) low = middle + 1;
    else high = middle;
  }
  return low;
}

function calmPair(levels, k, d) {
  const recent = [];                                   //@ begin
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i];
    if (i > k) {
      recent.splice(placeOf(recent, levels[i - k - 1]), 1);   //@ drop
    }
    const at = placeOf(recent, level - d);             //@ look
    if (at < recent.length && recent[at] <= level + d) {   //@ look
      return true;                                     //@ yes
    }
    recent.splice(placeOf(recent, level), 0, level);   //@ add
  }
  return false;                                        //@ no
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean calmPair(int[] levels, int k, int d) {
    TreeSet<Integer> recent = new TreeSet<>();         //@ begin
    for (int i = 0; i < levels.length; i++) {
      int level = levels[i];
      if (i > k) {
        recent.remove(levels[i - k - 1]);              //@ drop
      }
      Integer near = recent.ceiling(level - d);        //@ look
      if (near != null && near <= level + d) {         //@ look
        return true;                                   //@ yes
      }
      recent.add(level);                               //@ add
    }
    return false;                                      //@ no
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

bool calmPair(const vector<int>& levels, int k, int d) {
  set<int> recent;                                     //@ begin
  for (int i = 0; i < (int)levels.size(); i++) {
    int level = levels[i];
    if (i > k) {
      recent.erase(levels[i - k - 1]);                 //@ drop
    }
    auto near = recent.lower_bound(level - d);         //@ look
    if (near != recent.end() && *near <= level + d) {  //@ look
      return true;                                     //@ yes
    }
    recent.insert(level);                              //@ add
  }
  return false;                                        //@ no
}
`,
      },
    },
    {
      id: 'boxes',
      name: 'Boxes as wide as the difference allows',
      time: 'O(n)', space: 'O(k)',
      cost: 'For each height at most two divisions, three looks into the map, one entry and one removal. The map never holds more than k + 1 boxes.',
      idea: [
        'Cut the scale into boxes, each `d + 1` numbers wide. With d = 2, box 0 takes 0 to 2, box 1 takes 3 to 5, and box -1 takes -3 to -1. The number of the box is the height divided by d + 1, always rounded down.',
        'Two heights in the same box differ by at most d. So if the box of a new height is taken, the answer is `true` at once. And therefore a box never has to hold more than one height.',
        'A close height can also lie just across a border. So look at the one height in the box to the left and the one to the right as well. Boxes further away are too far. When a height is more than `k` places back, empty its box.',
      ],
      right: 'If two heights differ by at most d, their boxes are the same or neighbours, because a whole box between them would already make the difference larger than d. So three looks are enough to find any close height. Boxes hold only heights of the last k places, and a hit in a neighbour box is checked by its true difference, so nothing wrong is found either.',
      use: 'The fastest way, whatever k and d are. The trick helps wherever “nearly equal” has to be looked up: points on a map, colours, times.',
      views: { levels: { type: 'row', label: 'levels' }, scale: { type: 'intervals', label: 'the boxes on the scale, each with its height' }, boxes: { type: 'map', label: 'boxes: number of the box → height in it' } },
      *steps({ levels, k, d }) {
        const wide = d + 1, boxes = new Map(), boxOf = (x) => Math.floor(x / wide), { draw } = barsOf(levels, d)
        const taken = (...but) => [...boxes.keys()].filter((b) => !but.includes(b)), says = (b) => `${b * wide}${d ? ` to ${b * wide + d}` : ''}`
        const row = (i, tone) => ({ cells: levels, at: { i }, span: i ? { recent: [Math.max(0, i - k), i - 1] } : {}, tone })
        yield { at: 'begin', say: `The scale is cut into boxes that are d + 1 = ${wide} wide. Box 0 takes ${says(0)}. All boxes are empty.`, vars: { k, d }, levels: { cells: levels }, scale: draw(boxes, {}), boxes: { pairs: boxes } }
        for (const [i, level] of levels.entries()) {
          if (i > k) {
            const old = levels[i - k - 1]
            boxes.delete(boxOf(old))
            yield { at: 'drop', say: `Place ${i} is next. The ${old} at place ${i - k - 1} is more than ${k} back by now, so box ${boxOf(old)} becomes empty.`, vars: { k, d, i }, levels: row(i, { gone: range(0, i - k) }), scale: draw(boxes, { kept: taken() }), boxes: { pairs: boxes } }
          }
          const box = boxOf(level), near = [box, box - 1, box + 1].filter((b) => boxes.has(b)), hit = near.find((b) => Math.abs(boxes.get(b) - level) <= d)
          if (hit !== undefined) {
            const other = boxes.get(hit)
            yield { at: ['look', 'near', 'yes'], say: `${level} belongs into box ${box}. ${hit === box ? `The box is taken by ${other}` : `The box beside it, ${hit}, holds ${other}`}, and that is ${Math.abs(other - level)} apart. The answer is true.`, vars: { k, d, i, level, box }, levels: row(i, { now: [i], good: [levels.lastIndexOf(other, i - 1)] }), scale: draw(boxes, { kept: taken(hit, box), now: hit === box ? [] : [box], good: [hit] }, level), boxes: { pairs: boxes, tone: { good: [hit] } } }
            return true
          }
          const beside = near.length ? `${near.map((b) => `Box ${b} holds ${boxes.get(b)}, ${Math.abs(boxes.get(b) - level)} away`).join('. ')}: too far.` : 'The boxes beside it are empty too.'
          const held = new Map(boxes)
          boxes.set(box, level)
          yield { at: near.length ? ['look', 'near', 'put'] : ['look', 'put'], say: `${level} belongs into box ${box}, ${says(box)}. It is free. ${beside} Put ${level} in.`, vars: { k, d, i, level, box }, levels: row(i, { now: [i], gone: range(0, i - k) }), scale: draw(boxes, { kept: [...held.keys()].filter((b) => !near.includes(b)), now: [box], bad: near }, level), boxes: { pairs: boxes, tone: { now: [box], bad: near } } }
        }
        yield { at: 'no', say: 'Every height found its box empty and nothing close beside it. The answer is false.', vars: { k, d }, levels: { cells: levels, tone: { gone: range(0, levels.length) } }, scale: draw(boxes, { kept: taken() }), boxes: { pairs: boxes } }
        return false
      },
      code: {
        python: `
def calm_pair(levels, k, d):
    boxes = {}                                         #@ begin
    for i, level in enumerate(levels):
        if i > k:
            del boxes[levels[i - k - 1] // (d + 1)]    #@ drop
        box = level // (d + 1)                         #@ look
        for near in (box - 1, box, box + 1):           #@ look
            if near in boxes and abs(boxes[near] - level) <= d:#@ near
                return True                            #@ yes
        boxes[box] = level                             #@ put
    return False                                       #@ no
`,
        js: `
function calmPair(levels, k, d) {
  const boxOf = (level) => Math.floor(level / (d + 1));
  const boxes = new Map();                             //@ begin
  for (let i = 0; i < levels.length; i++) {
    const level = levels[i];
    if (i > k) {
      boxes.delete(boxOf(levels[i - k - 1]));          //@ drop
    }
    const box = boxOf(level);                          //@ look
    for (let near = box - 1; near <= box + 1; near++) {   //@ look
      if (boxes.has(near) && Math.abs(boxes.get(near) - level) <= d) {   //@ near
        return true;                                   //@ yes
      }
    }
    boxes.set(box, level);                             //@ put
  }
  return false;                                        //@ no
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean calmPair(int[] levels, int k, int d) {
    Map<Integer, Integer> boxes = new HashMap<>();     //@ begin
    for (int i = 0; i < levels.length; i++) {
      int level = levels[i];
      if (i > k) {
        boxes.remove(Math.floorDiv(levels[i - k - 1], d + 1));   //@ drop
      }
      int box = Math.floorDiv(level, d + 1);           //@ look
      for (int near = box - 1; near <= box + 1; near++) {   //@ look
        Integer other = boxes.get(near);
        if (other != null && Math.abs(other - level) <= d) {//@ near
          return true;                                 //@ yes
        }
      }
      boxes.put(box, level);                           //@ put
    }
    return false;                                      //@ no
  }
}
`,
        cpp: `
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

// Rounded down, also below 0
int boxOf(int level, int wide) {
  return level >= 0 ? level / wide : -1 - (-1 - level) / wide;
}

bool calmPair(const vector<int>& levels, int k, int d) {
  unordered_map<int, int> boxes;                       //@ begin
  for (int i = 0; i < (int)levels.size(); i++) {
    int level = levels[i];
    if (i > k) {
      boxes.erase(boxOf(levels[i - k - 1], d + 1));    //@ drop
    }
    int box = boxOf(level, d + 1);                     //@ look
    for (int near = box - 1; near <= box + 1; near++) {   //@ look
      auto other = boxes.find(near);
      if (other != boxes.end() && abs(other->second - level) <= d) {   //@ near
        return true;                                   //@ yes
      }
    }
    boxes[box] = level;                                //@ put
  }
  return false;                                        //@ no
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only into the own box, not into the two beside it',
      js: `
function calmPair(levels, k, d) {
  const boxes = new Set(), boxOf = (level) => Math.floor(level / (d + 1));
  for (let i = 0; i < levels.length; i++) {
    if (i > k) boxes.delete(boxOf(levels[i - k - 1]));
    if (boxes.has(boxOf(levels[i]))) return true;
    boxes.add(boxOf(levels[i]));
  }
  return false;
}
`,
    },
    {
      name: 'Rounds towards zero, so box 0 is nearly twice as wide',
      js: `
function calmPair(levels, k, d) {
  const boxes = new Map(), boxOf = (level) => Math.trunc(level / (d + 1));
  for (let i = 0; i < levels.length; i++) {
    if (i > k) boxes.delete(boxOf(levels[i - k - 1]));
    const box = boxOf(levels[i]);
    if (boxes.has(box)) return true;
    for (const near of [box - 1, box + 1]) if (boxes.has(near) && Math.abs(boxes.get(near) - levels[i]) <= d) return true;
    boxes.set(box, levels[i]);
  }
  return false;
}
`,
    },
    {
      name: 'Never empties a box, so old heights still count',
      js: `
function calmPair(levels, k, d) {
  const sorted = [...levels].sort((a, b) => a - b);
  return sorted.some((level, i) => i > 0 && level - sorted[i - 1] <= d);
}
`,
    },
    {
      name: 'Takes a height in the next box for close without checking',
      js: `
function calmPair(levels, k, d) {
  const boxes = new Set(), boxOf = (level) => Math.floor(level / (d + 1));
  for (let i = 0; i < levels.length; i++) {
    if (i > k) boxes.delete(boxOf(levels[i - k - 1]));
    const box = boxOf(levels[i]);
    if (boxes.has(box - 1) || boxes.has(box) || boxes.has(box + 1)) return true;
    boxes.add(box);
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking into one box only', text: 'With d = 3 the boxes are 0 to 3, 4 to 7 and so on. 3 and 4 are as close as can be and still lie in two boxes. Look to the left and to the right as well.', wrong: 'Looks only into the own box, not into the two beside it', shows: { levels: [3, 4], k: 1, d: 3 } },
    { title: 'Dividing negative heights as usual', text: 'In Java, C++ and with `Math.trunc`, -2 divided by 3 is 0. So box 0 would take -2 to 2, and two heights in it could be 4 apart. The number has to be rounded down: `Math.floor`, `Math.floorDiv`, or `//` in Python.', wrong: 'Rounds towards zero, so box 0 is nearly twice as wide', shows: { levels: [-2, 2], k: 1, d: 2 } },
    { title: 'Forgetting that places count too', text: 'Sorting the whole list brings close values together, but then nobody knows how far apart they stood. A height that is more than k places back has to leave its box.', wrong: 'Never empties a box, so old heights still count', shows: { levels: [6, 20, 40, 6], k: 2, d: 1 } },
    { title: 'Trusting the neighbour box', text: 'In the same box every two heights are close. In neighbour boxes they may be, or they may lie at the two far ends. There the difference has to be checked.', wrong: 'Takes a height in the next box for close without checking', shows: { levels: [0, 5], k: 1, d: 2 } },
    { title: 'Boxes that are d wide', text: 'With d = 0 you would divide by zero. And the heights 0 and d would lie in different boxes, so only the look at the neighbours would find them. A width of d + 1 is right for every d.' },
  ],
  questions: [
    { q: 'Why can a box not hold two heights?', a: 'Because the second one would already be the answer. Two heights in one box differ by at most d, and both are from the last k places. The walk ends at this moment.' },
    { q: 'What if the numbers have digits behind the point?', a: 'Then make the boxes d wide and round down as before. Two numbers in one box still differ by less than d, and the check of the two neighbours finds the rest. Only d = 0 needs a set of its own.' },
    { q: 'How do I find the pair that is closest in value?', a: 'Boxes need to know the allowed difference beforehand. Without it, take the window in order: for each height look at the nearest stored one below and the nearest one above, and keep the smallest difference.' },
    { q: 'Does the same idea work in two directions?', a: 'Yes. To find points on a map that are at most d apart, cut the map into squares. A close point lies in the same square or in one of the eight around it.' },
  ],
  related: ['same-value-within-k-places', 'longest-stretch-with-bounded-spread', 'closest-two-points', 'pair-with-given-sum'],
}
