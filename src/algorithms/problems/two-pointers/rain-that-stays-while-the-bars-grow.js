const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const HIGHEST = 1000000000
const BARS = { type: 'row', bars: true }

/** How high the highest bar is up to each place, from the left end and from the right end. */
function levelsOf(heights) {
  const left = [], right = []
  heights.forEach((h, i) => { left[i] = Math.max(h, left[i - 1] ?? 0) })
  for (let i = heights.length - 1; i >= 0; i--) right[i] = Math.max(heights[i], right[i + 1] ?? 0)
  return { left, right, water: heights.map((h, i) => Math.min(left[i], right[i]) - h) }
}
const sum = (list) => list.reduce((a, b) => a + b, 0)
const firsts = (levels) => range(0, levels.length).filter((i) => !i || levels[i] !== levels[i - 1])
const rising = (before, after) => range(0, after.length).filter((i) => after[i] > before[i])
const places = (list) => (list.length === 1 ? `place ${list[0]}` : `places ${list[0]} ${list.length === 2 ? 'and' : 'to'} ${list.at(-1)}`)

/** Large inputs: heights, and steps rolled one after the other so that no bar gets too high. */
function grow(heights, count, step) {
  const now = [...heights], steps = []
  for (let k = 0; k < count; k++) {
    const [place, more] = step(k, now)
    if (now[place] + more > HIGHEST) continue
    now[place] += more
    steps.push([place, more])
  }
  return { heights, steps: steps.length ? steps : [[heights.indexOf(Math.min(...heights)), 1]] }
}

export default {
  rank: 3021,
  title: 'Rain that stays while the bars grow',
  also: ['trapping rain water with updates', 'dynamic trapped rainwater', 'prefix maxima that only grow', 'chain of records'],
  level: 'very hard',
  sections: ['search-trees', 'stacks-and-queues'],
  parts: { 'two-pointers': 'container-and-rain-water' },
  tags: ['two pointers', 'segment tree', 'linked list', 'simulation'],
  topics: ['arrays', 'segment-trees'],
  about: 'Water lies between bars, and one bar after the other grows. Say after each step how much water there is now.',

  task: [
    'Bars stand side by side, each of them 1 wide, and `heights` gives their heights from left to right. So much rain falls that all dips are full, and what can run off to the left or right does so.',
    'Then the bars grow. Each step `[place, more]` makes the bar at `place`, counted from 0, higher by `more`, and it stays that high. New rain fills every dip again at once.',
    'Return for each step how much water lies on the bars right after it, counted in squares of size 1 by 1.',
  ],
  call: {
    name: 'waterWhileGrowing',
    takes: {
      heights: { type: 'int[]', label: 'Heights at the beginning', min: 0, max: HIGHEST, least: 1, upTo: 100000, most: 8 },
      steps: { type: 'int[][]', label: 'Steps (place, more)', min: 0, max: HIGHEST, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'long[]',
    valid({ heights, steps }) {
      const now = [...heights]
      for (const step of steps) {
        if (step.length !== 2) return 'A step has two numbers, the place and how much the bar grows.'
        if (step[0] >= now.length) return `The places go from 0 to ${now.length - 1}.`
        if (step[1] < 1) return 'In each step a bar grows by at least 1.'
        if ((now[step[0]] += step[1]) > HIGHEST) return `The bar at place ${step[0]} gets higher than 1,000,000,000.`
      }
      return undefined
    },
  },
  examples: [
    { in: { heights: [3, 0, 2, 5, 1, 0, 2], steps: [[5, 1], [2, 2], [6, 4], [0, 2]] }, out: [6, 5, 11, 14], why: 'The first bar grows below the water and takes the room of 1 square. The second one comes out of it. Then the last bar becomes 6 high, and the water on its left rises from 2 to 5. At last the first bar becomes 5 high, and the water beside it rises from 3 to 5.' },
    { in: { heights: [4, 0, 0, 4], steps: [[1, 6], [3, 1]] }, out: [4, 5], why: 'The new bar of height 6 parts the dip. On its right, place 2 is filled up to 4, and then up to 5.' },
    { in: { heights: [2], steps: [[0, 3]] }, out: [0], why: 'One bar alone holds no water, however high it is.' },
  ],
  limits: [
    { is: '1 to 100,000 bars and 1 to 100,000 steps', so: 'Going through all bars after each step takes 10 billion moves.' },
    { is: 'No bar ever gets higher than 1,000,000,000', so: 'All the water can be 100 trillion. That needs 64 bits, and JavaScript counts it exactly.' },
  ],
  hints: [
    'The water above a bar stands as high as the lower of two bars: the highest from the left end up to here, and the highest from here to the right end. What does a growing bar change about these two?',
    'For every place, one of the two is the highest bar of the whole row. So you never have to ask which one is lower: add both, and take the highest bar away.',
    'Seen from one end, the highest bar so far climbs like stairs. A growing bar lifts a part of a stair and swallows lower ones behind it. Can a swallowed stair come back when no bar ever shrinks?',
  ],
  asks: {
    views: { cut: { type: 'grid', label: 'the bars, cut through', look: 'map' } },
    *steps({ heights, steps }) {
      const now = [...heights], top = 6
      const draw = (say, more = []) => {
        const { water } = levelsOf(now), cell = (h, c) => [top - h, c]
        const wet = water.flatMap((w, c) => range(now[c] + 1, now[c] + w + 1).map((h) => cell(h, c)))
        return { say, cut: { rows: range(0, top).map((r) => now.map((x) => (top - r <= x ? '#' : '.'))), left: range(0, top).map((r) => top - r), top: now.map((_, c) => c), tone: { pair: wet, now: more.map(([h, c]) => cell(h, c)) } } }
      }
      yield draw('Seven bars after the rain. The 3 and the 5 hold 4 squares between them, the 5 and the 2 hold 3 more. That is 7.')
      const says = ['The bar at place 5 grows by 1 below the water. It takes the room of one square, so 6 are left.', 'The bar at place 2 grows by 2 and comes out of the water. One square goes, 5 are left.', 'The last bar grows by 4 and is the highest now. The water rises from 2 to 5 on its left: 11.', 'The first bar grows by 2. Beside it the water rises from 3 to 5: 14. Return 6, 5, 11, 14.']
      for (const [k, [place, more]] of steps.entries()) {
        now[place] += more
        yield draw(says[k], range(now[place] - more + 1, now[place] + 1).map((h) => [h, place]))
      }
    },
  },
  hidden: [
    { name: 'From nothing to the greatest height', in: { heights: [0, 5, 0], steps: [[0, 1000000000], [2, 1000000000]] }, breaks: 'Treating the first and the last bar as something else. They hold the water here, and it rises from 0 to nearly a billion in one step.', catches: ['Only takes away the water above the bar', 'Keeps the highest bar of the beginning'] },
    { name: 'The highest bar changes its place', in: { heights: [1, 0, 3, 0, 2], steps: [[0, 4], [4, 5], [2, 5]] }, breaks: 'Walking to the bar that was the highest at the beginning. Here it is place 2, then 0, then 4, and then 2 again.', catches: ['Keeps the highest bar of the beginning'] },
    { name: 'Two bars of the same largest height', in: { heights: [4, 1, 4, 0, 2], steps: [[4, 2], [1, 3], [3, 4], [0, 1]] }, breaks: 'Asking which of two equal bars is the highest. It does not matter, but both dips have to be counted.' },
    { name: 'Up to the surface and beyond', in: { heights: [5, 1, 5], steps: [[1, 3], [1, 1], [1, 1], [1, 2]] }, breaks: 'Counting the water as if the bar below it took no room. It falls from 4 to 1 and to 0, and stays there.', catches: ['Forgets that the bar takes room below the water', 'Forgets the earlier steps'] },
    { name: 'Four stairs in one step', in: { heights: [1, 2, 3, 4, 0, 9], steps: [[0, 6], [3, 4]] }, breaks: 'Lifting only the stair of the bar itself. The first bar rises above all four stairs behind it, and water stands on each of them.', catches: ['Lifts one stair and swallows none'] },
    { name: 'A flat row that gets two edges', in: { heights: [2, 2, 2, 2, 2], steps: [[1, 3], [4, 1], [4, 1], [0, 9]] }, breaks: 'Beginning with no water and adding only what a bar has lost. All water here comes from edges that grow.', catches: ['Only takes away the water above the bar', 'Forgets the earlier steps'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all bars after each step, and a sum that does not fit into 32 bits.', catches: ['walk-in-from-both-ends', 'Adds up in 32 bits'] },
    { name: 'Largest size, a staircase is swallowed', size: 100000, make: (r, n) => grow(range(0, n).map((i) => 9000 * i), n, () => [r.int(0, n - 1), r.int(1, 1000000)]), breaks: 'Leaving swallowed stairs in the tree. At the beginning each of the 100,000 bars is a stair of its own.', catches: ['walk-in-from-both-ends', 'Adds up in 32 bits'] },
    { name: 'Largest size, as much water as possible', size: 100000, make: (r, n) => grow([HIGHEST, ...range(2, n).map(() => 0), HIGHEST], n, () => [r.int(1, n - 2), r.int(1, 1000)]), breaks: 'Adding up in 32 bits. Nearly 100 trillion squares of water lie between the two edges.', catches: ['walk-in-from-both-ends', 'Forgets that the bar takes room below the water', 'Adds up in 32 bits'] },
    { name: 'Largest size, the first bar grows by 1', size: 100000, make: 'worst', want: ({ heights, steps }) => steps.map((_, k) => (k + 1) * (heights.length - 2)), breaks: 'Writing the edge of every place anew. Each step raises the water over the whole row.', catches: ['walk-in-from-both-ends', 'repaint-what-rises', 'Only takes away the water above the bar'] },
    { name: 'Largest size, the two ends take turns', size: 100000, make: (r, n) => grow(range(0, n).map(() => 0), n, (k) => [k % 2 ? n - 1 : 0, k ? 2 : 1]), want: ({ heights, steps }) => steps.map((_, k) => k * (heights.length - 2)), breaks: 'Keeping one place as the highest. The two ends take turns, and every step lifts the whole row on one side.', catches: ['walk-in-from-both-ends', 'repaint-what-rises'] },
  ],
  random(r, n = 0) {
    if (n) return grow(r.ints(n, 0, HIGHEST / 2), n, () => [r.int(0, n - 1), r.int(1, HIGHEST / 20)])
    const size = r.int(1, 8), top = r.pick([0, 2, 5]), more = r.pick([1, 3, 6])
    return { heights: r.ints(size, 0, top), steps: r.list(r.int(1, 5), () => [r.pick([0, size - 1, r.int(0, size - 1)]), r.int(1, more)]) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => (i === n - 1 ? HIGHEST : 0)), steps: range(0, n).map(() => [0, 1]) }),

  approaches: [
    {
      id: 'walk-in-from-both-ends',
      name: 'Walk in from both ends after each step',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q steps. Each one is followed by a walk over all n bars, also when a bar has grown that nobody notices. The n places of memory are the copy of the heights.',
      idea: [
        'Let the bar grow. Then put one finger on each end of the row and always move the finger that stands on the lower bar.',
        'Remember the highest of all bars that were the lower one. Above the bar you leave, the water stands exactly that high.',
      ],
      right: 'The finger on the lower bar has passed only bars that were lower than some bar on the other side. So on its side everything up to here is known, and on the other side something higher stands for certain. The lower of the two edges is then the highest bar on its own side, and that is the height you remember.',
      use: 'For a single answer. It is the best way when the bars never change.',
      views: { heights: { ...BARS, label: 'heights' }, water: { type: 'row', label: 'water above each bar', index: false } },
      *steps({ heights: start, steps }) {
        const now = [...start], out = []
        yield { at: 'copy', say: `The ${now.length === 1 ? 'bar' : `${now.length} bars`} before the first step.`, vars: {}, heights: { cells: [...now] }, water: { cells: now.map(() => '') } }
        for (const [place, more] of steps) {
          now[place] += more
          yield { at: 'grow', say: `The bar at place ${place} grows by ${more}. Now it is ${now[place]} high.`, vars: {}, heights: { cells: [...now], tone: { now: [place] } }, water: { cells: now.map(() => '') } }
          let left = 0, right = now.length - 1, level = 0
          while (left < right) { level = Math.max(level, Math.min(now[left], now[right])); if (now[left] < now[right]) left++; else right-- }
          const { water } = levelsOf(now), all = sum(water)
          out.push(all)
          yield { at: now.length > 1 ? ['walk', 'lower', 'note'] : ['walk', 'note'], say: now.length > 1 ? `The fingers meet at place ${left}, on the highest bar. On the way they have counted ${all}.` : 'Both fingers stand on the only bar. Nothing is counted.', vars: { water: all }, heights: { cells: [...now], at: { meet: left }, tone: { good: [left] } }, water: { cells: water, tone: { pair: range(0, now.length).filter((i) => water[i]) } } }
        }
        return out
      },
      code: {
        python: `
def water_while_growing(heights, steps):
    bars, answer = list(heights), []                    #@ copy
    for place, more in steps:
        bars[place] += more                             #@ grow
        left, right = 0, len(bars) - 1                  #@ walk
        level = water = 0                               #@ walk
        while left < right:                             #@ walk
            if bars[left] < bars[right]:                #@ lower
                lower, left = bars[left], left + 1      #@ lower
            else:
                lower, right = bars[right], right - 1   #@ lower
            if lower > level:
                level = lower
            water += level - lower                      #@ lower
        answer.append(water)                            #@ note
    return answer
`,
        js: `
function waterWhileGrowing(heights, steps) {
  const bars = [...heights], answer = [];               //@ copy
  for (const [place, more] of steps) {
    bars[place] += more;                                //@ grow
    let left = 0, right = bars.length - 1, level = 0, water = 0;   //@ walk
    while (left < right) {                              //@ walk
      const lower = bars[left] < bars[right] ? bars[left++] : bars[right--];   //@ lower
      if (lower > level) level = lower;
      water += level - lower;                           //@ lower
    }
    answer.push(water);                                 //@ note
  }
  return answer;
}
`,
        java: `
class Solution {
  static long[] waterWhileGrowing(int[] heights, int[][] steps) {
    int[] bars = heights.clone();                       //@ copy
    long[] answer = new long[steps.length];             //@ copy
    for (int k = 0; k < steps.length; k++) {
      bars[steps[k][0]] += steps[k][1];                 //@ grow
      int left = 0, right = bars.length - 1, level = 0; //@ walk
      long water = 0;                                   //@ walk
      while (left < right) {                            //@ walk
        int lower = bars[left] < bars[right] ? bars[left++] : bars[right--];   //@ lower
        if (lower > level) level = lower;
        water += level - lower;                         //@ lower
      }
      answer[k] = water;                                //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> waterWhileGrowing(const vector<int>& heights,
                                    const vector<vector<int>>& steps) {
  vector<int> bars = heights;                           //@ copy
  vector<long long> answer;                             //@ copy
  for (const auto& step : steps) {
    bars[step[0]] += step[1];                           //@ grow
    int left = 0, right = (int)bars.size() - 1, level = 0;   //@ walk
    long long water = 0;                                //@ walk
    while (left < right) {                              //@ walk
      int lower = bars[left] < bars[right] ? bars[left++] : bars[right--];   //@ lower
      if (lower > level) level = lower;
      water += level - lower;                           //@ lower
    }
    answer.push_back(water);                            //@ note
  }
  return answer;
}
`,
      },
    },
    {
      id: 'repaint-what-rises',
      name: 'Keep both edges and mend what rises',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q steps. A bar that stays below the water costs next to nothing. But the first bar can lift the left edge of the whole row, by 1 in each step, and then all n places are written again each time.',
      idea: [
        'Keep two numbers for each place: `left`, the highest bar from the left end up to here, and `right`, the highest from here to the right end. The lower one is the height of the water.',
        'One of the two is always the highest bar of the whole row. So the lower one is `left + right - highest`, and for all places together you need only the sum of both lists, the highest bar and the sum of all bars.',
        'When a bar grows, go from it to the right and raise `left` until a place is high enough already. Then go to the left and raise `right` in the same way.',
      ],
      right: 'The highest bar stands somewhere, so from each place it lies on the left, on the right or right here. In each case `left` or `right` is as high as it is, and the other one is the lower of the two or equal. Seen from the left end, `left` never gets lower from place to place. So at the first place that is high enough, all later ones are high enough as well, and the walk may stop.',
      use: 'When most steps are small and somewhere in the middle. Then hardly anything is written again.',
      views: { heights: { ...BARS, label: 'heights' }, left: { ...BARS, label: 'highest from the left end' }, right: { ...BARS, label: 'highest from the right end' } },
      *steps({ heights: start, steps }) {
        const now = [...start], n = now.length, out = []
        let old = levelsOf(now), total = sum(old.left) + sum(old.right) - sum(now)
        yield { at: n > 1 ? ['levels', 'sum'] : 'sum', say: `Two lists of edges. Their sums without the bars give ${total}. Taking away ${n} times the highest bar leaves the water, ${total - n * old.left[n - 1]}.`, vars: { total }, heights: { cells: [...now] }, left: { cells: old.left }, right: { cells: old.right } }
        for (const [place, more] of steps) {
          now[place] += more
          total -= more
          yield { at: 'grow', say: `The bar at place ${place} grows by ${more} to ${now[place]}. That takes room away, so the total falls by ${more}.`, vars: { total }, heights: { cells: [...now], tone: { now: [place] } }, left: { cells: old.left }, right: { cells: old.right } }
          const next = levelsOf(now), a = rising(old.left, next.left), b = rising(old.right, next.right)
          total += sum(next.left) - sum(old.left) + sum(next.right) - sum(old.right)
          const all = total - n * next.left[n - 1]
          out.push(all)
          yield { at: [...(a.length ? ['left'] : []), ...(b.length ? ['right'] : []), 'note'], say: `${a.length ? `From the left, ${places(a)} ${a.length === 1 ? 'rises' : 'rise'}` : 'From the left, nothing rises'}${b.length ? `, from the right ${places(b)}` : ', from the right nothing'}. ${total} - ${n} · ${next.left[n - 1]} = ${all}.`, vars: { total }, heights: { cells: [...now], tone: { now: [place] } }, left: { cells: next.left, tone: { good: a } }, right: { cells: next.right, tone: { good: b } } }
          old = next
        }
        return out
      },
      code: {
        python: `
def water_while_growing(heights, steps):
    n, answer = len(heights), []
    bars, left, right = heights[:], heights[:], heights[:]
    for i in range(1, n):
        left[i] = max(left[i], left[i - 1])             #@ levels
    for i in range(n - 2, -1, -1):
        right[i] = max(right[i], right[i + 1])          #@ levels
    total = sum(left) + sum(right) - sum(bars)          #@ sum
    for place, more in steps:
        bars[place] += more                             #@ grow
        total -= more                                   #@ grow
        high, i = bars[place], place
        while i < n and left[i] < high:
            total += high - left[i]                     #@ left
            left[i] = high                              #@ left
            i += 1                                      #@ left
        i = place
        while i >= 0 and right[i] < high:
            total += high - right[i]                    #@ right
            right[i] = high                             #@ right
            i -= 1                                      #@ right
        answer.append(total - n * left[n - 1])          #@ note
    return answer
`,
        js: `
function waterWhileGrowing(heights, steps) {
  const n = heights.length, bars = [...heights], left = [...heights], right = [...heights];
  const answer = [];
  let total = 0;
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);              //@ levels
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);      //@ levels
  for (let i = 0; i < n; i++) total += left[i] + right[i] - bars[i];                 //@ sum
  for (const [place, more] of steps) {
    const high = bars[place] += more;                   //@ grow
    total -= more;                                      //@ grow
    for (let i = place; i < n && left[i] < high; i++) {
      total += high - left[i];                          //@ left
      left[i] = high;                                   //@ left
    }
    for (let i = place; i >= 0 && right[i] < high; i--) {
      total += high - right[i];                         //@ right
      right[i] = high;                                  //@ right
    }
    answer.push(total - n * left[n - 1]);               //@ note
  }
  return answer;
}
`,
        java: `
class Solution {
  static long[] waterWhileGrowing(int[] heights, int[][] steps) {
    int n = heights.length;
    int[] bars = heights.clone(), left = heights.clone(), right = heights.clone();
    long[] answer = new long[steps.length];
    long total = 0;
    for (int i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);            //@ levels
    for (int i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);    //@ levels
    for (int i = 0; i < n; i++) total += (long) left[i] + right[i] - bars[i];        //@ sum
    for (int k = 0; k < steps.length; k++) {
      int place = steps[k][0], more = steps[k][1];
      int high = bars[place] += more;                   //@ grow
      total -= more;                                    //@ grow
      for (int i = place; i < n && left[i] < high; i++) {
        total += high - left[i];                        //@ left
        left[i] = high;                                 //@ left
      }
      for (int i = place; i >= 0 && right[i] < high; i--) {
        total += high - right[i];                       //@ right
        right[i] = high;                                //@ right
      }
      answer[k] = total - (long) n * left[n - 1];       //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> waterWhileGrowing(const vector<int>& heights,
                                    const vector<vector<int>>& steps) {
  int n = heights.size();
  vector<int> bars = heights, left = heights, right = heights;
  vector<long long> answer;
  long long total = 0;
  for (int i = 1; i < n; i++) left[i] = max(left[i], left[i - 1]);                   //@ levels
  for (int i = n - 2; i >= 0; i--) right[i] = max(right[i], right[i + 1]);           //@ levels
  for (int i = 0; i < n; i++) total += (long long)left[i] + right[i] - bars[i];      //@ sum
  for (const auto& step : steps) {
    int place = step[0], more = step[1];
    int high = bars[place] += more;                     //@ grow
    total -= more;                                      //@ grow
    for (int i = place; i < n && left[i] < high; i++) {
      total += high - left[i];                          //@ left
      left[i] = high;                                   //@ left
    }
    for (int i = place; i >= 0 && right[i] < high; i--) {
      total += high - right[i];                         //@ right
      right[i] = high;                                  //@ right
    }
    answer.push_back(total - (long long)n * left[n - 1]);   //@ note
  }
  return answer;
}
`,
      },
    },
    {
      id: 'two-staircases',
      name: 'Two staircases, each stair lifted at once',
      time: 'O((n + q) log n)', space: 'O(n)',
      growth: false,
      cost: 'For q steps. Each step makes at most one new stair on each side, and a swallowed stair never comes back. So all steps together swallow at most n + q stairs on a side, and finding, making or removing one takes about log n moves in the tree.',
      idea: [
        'Seen from the left end, `left` has the same height over many places in a row. Keep such a stretch as one stair: where it begins, how high it is and where the next one begins. The right side is the same row turned round.',
        'When a bar grows, find the stair it belongs to. If that is high enough, nothing happens. If not, cut the stair in two at the bar, lift the second part, and swallow the stairs behind it that are not higher.',
        'A small tree over the places finds the stair. It knows for each part of the row which stair begins last in it. In Java a `TreeMap` and in C++ a `map` can do the same.',
      ],
      right: 'Lifting a stair of `w` places by `h` adds `w · h` to the sum of the edges, just as if each place had been raised alone. Stairs get higher to the right, so the ones that are not higher than the new height lie directly behind it, and the first higher one ends the walk. No bar ever shrinks, so an edge never gets lower, and a stair that is swallowed stays swallowed. The water follows from the two sums as before.',
      use: 'When there are many steps and the bars only grow. If bars could shrink as well, swallowed stairs would come back, and you would need a tree that counts records.',
      views: { heights: { ...BARS, label: 'heights' }, left: { ...BARS, label: 'stairs from the left end' }, right: { ...BARS, label: 'stairs from the right end' } },
      *steps({ heights: start, steps }) {
        const now = [...start], n = now.length, out = []
        let old = levelsOf(now), bars = sum(now)
        const ends = (levels) => range(0, n).filter((i) => i === n - 1 || levels[i] !== levels[i + 1])
        const draw = (left, right, tone = {}, a = {}, b = {}) => ({ heights: { cells: [...now], tone }, left: { cells: left, tone: { kept: firsts(left).filter((i) => !Object.values(a).flat().includes(i)), ...a } }, right: { cells: right, tone: { kept: ends(right).filter((i) => !Object.values(b).flat().includes(i)), ...b } } })
        yield { at: 'build', say: `From the left end there ${firsts(old.left).length === 1 ? 'is 1 stair' : `are ${firsts(old.left).length} stairs`}, from the right end ${ends(old.right).length}. The marked places are where they begin.`, vars: {}, ...draw(old.left, old.right) }
        for (const [place, more] of steps) {
          now[place] += more
          bars += more
          const next = levelsOf(now), high = now[place]
          for (const side of ['left', 'right']) {
            const a = rising(old[side], next[side]), before = old[side], from = side === 'left' ? firsts(before) : ends(before)
            const begin = side === 'left' ? from.filter((i) => i <= place).at(-1) : from.find((i) => i >= place)
            const gone = a.length ? from.filter((i) => (side === 'left' ? i > place : i < place) && before[i] <= high) : []
            const say = !a.length ? `the stair over it is ${before[place]} high already. Nothing changes.` : `${begin === place ? 'its stair begins right here' : `the stair from place ${begin} is cut here`}, and ${places(a)} ${a.length === 1 ? 'rises' : 'rise'} to ${high}.${gone.length ? ` ${gone.length === 1 ? 'One stair is' : `${gone.length} stairs are`} swallowed.` : ''}`
            yield { at: [...(side === 'left' ? ['grow', 'left'] : ['right']), 'find', ...(a.length ? [...(begin === place ? [] : ['cut']), 'lift', ...(gone.length ? ['swallow'] : [])] : [])], say: side === 'left' ? `The bar at place ${place} grows to ${high}. From the left, ${say}` : `From the right, ${say}`, vars: {}, ...draw(next.left, side === 'left' ? old.right : next.right, { now: [place] }, side === 'left' ? { good: a } : {}, side === 'right' ? { good: a } : {}) }
          }
          const highest = next.left[n - 1], a = sum(next.left), b = sum(next.right), all = a + b - n * highest - bars
          out.push(all)
          yield { at: 'note', say: `The stairs hold ${a} and ${b}. Without ${n} times the highest bar, ${highest}, and without the bars, ${bars}, that leaves ${all}.`, vars: { water: all }, ...draw(next.left, next.right) }
          old = next
        }
        return out
      },
      code: {
        python: `
class Stairs:
    def __init__(self, heights):
        self.n, self.size = len(heights), 1
        while self.size < self.n:
            self.size *= 2
        self.high = heights[:]                          # of the stair that begins here
        self.behind = [self.n] * self.n                 # where the next stair begins
        self.last = [-1] * (2 * self.size)              # the last stair in each part
        stair, self.total = 0, 0
        for i, height in enumerate(heights):
            if i == 0 or height > heights[stair]:
                self.behind[stair], stair = i, i        #@ build
                self.last[i + self.size] = i            #@ build
            self.total += heights[stair]                #@ build
        self.behind[stair] = self.n                     #@ build
        for node in range(self.size - 1, 0, -1):
            self.last[node] = max(self.last[2 * node], self.last[2 * node + 1])

    def find(self, place):
        node, last = place + self.size, self.last       #@ find
        if last[node] >= 0:
            return place
        while node % 2 == 0 or last[node - 1] < 0:
            node //= 2
        return last[node - 1]

    def mark(self, place, stair):
        node, last = place + self.size, self.last
        last[node] = stair
        while node > 1:
            node //= 2
            last[node] = max(last[2 * node], last[2 * node + 1])

    def lift(self, place, height):
        high, behind = self.high, self.behind
        stair = self.find(place)                        #@ find
        if high[stair] >= height:                       #@ find
            return
        if stair < place:
            high[place], behind[place] = high[stair], behind[stair]   #@ cut
            behind[stair] = place                       #@ cut
            self.mark(place, place)                     #@ cut
        self.total += (height - high[place]) * (behind[place] - place)   #@ lift
        high[place] = height                            #@ lift
        while behind[place] < self.n and high[behind[place]] <= height:
            lower = behind[place]                       #@ swallow
            self.total += (height - high[lower]) * (behind[lower] - lower)   #@ swallow
            behind[place] = behind[lower]               #@ swallow
            self.mark(lower, -1)                        #@ swallow


def water_while_growing(heights, steps):
    n, bars, answer = len(heights), heights[:], []
    left, right = Stairs(bars), Stairs(bars[::-1])      #@ build
    highest, filled = max(bars), sum(bars)              #@ build
    for place, more in steps:
        bars[place] += more                             #@ grow
        filled += more                                  #@ grow
        highest = max(highest, bars[place])             #@ grow
        left.lift(place, bars[place])                   #@ left
        right.lift(n - 1 - place, bars[place])          #@ right
        answer.append(left.total + right.total - n * highest - filled)   #@ note
    return answer
`,
        js: `
class Stairs {
  constructor(heights) {
    this.n = heights.length;
    this.size = 1;
    while (this.size < this.n) this.size *= 2;
    this.high = [...heights];                           // of the stair that begins here
    this.behind = new Int32Array(this.n);               // where the next stair begins
    this.last = new Int32Array(2 * this.size).fill(-1); // the last stair in each part
    this.total = 0;
    let stair = 0;
    for (let i = 0; i < this.n; i++) {
      if (i === 0 || heights[i] > heights[stair]) {
        this.behind[stair] = i;                         //@ build
        this.last[i + this.size] = stair = i;           //@ build
      }
      this.total += heights[stair];                     //@ build
    }
    this.behind[stair] = this.n;                        //@ build
    for (let node = this.size - 1; node > 0; node--) this.join(node);
  }

  join(node) {
    this.last[node] = Math.max(this.last[2 * node], this.last[2 * node + 1]);
  }

  find(place) {
    let node = place + this.size;                       //@ find
    if (this.last[node] >= 0) return place;
    while (node % 2 === 0 || this.last[node - 1] < 0) node >>= 1;
    return this.last[node - 1];
  }

  mark(place, stair) {
    let node = place + this.size;
    this.last[node] = stair;
    while (node > 1) this.join(node >>= 1);
  }

  lift(place, height) {
    const { n, high, behind } = this;
    const stair = this.find(place);                     //@ find
    if (high[stair] >= height) return;                  //@ find
    if (stair < place) {
      high[place] = high[stair];                        //@ cut
      behind[place] = behind[stair];                    //@ cut
      behind[stair] = place;                            //@ cut
      this.mark(place, place);                          //@ cut
    }
    this.total += (height - high[place]) * (behind[place] - place);   //@ lift
    high[place] = height;                               //@ lift
    while (behind[place] < n && high[behind[place]] <= height) {
      const lower = behind[place];                      //@ swallow
      this.total += (height - high[lower]) * (behind[lower] - lower);   //@ swallow
      behind[place] = behind[lower];                    //@ swallow
      this.mark(lower, -1);                             //@ swallow
    }
  }
}

function waterWhileGrowing(heights, steps) {
  const n = heights.length, bars = [...heights], answer = [];
  const left = new Stairs(bars), right = new Stairs([...bars].reverse());   //@ build
  let highest = 0, filled = 0;
  for (const height of bars) {
    highest = Math.max(highest, height);                //@ build
    filled += height;                                   //@ build
  }
  for (const [place, more] of steps) {
    bars[place] += more;                                //@ grow
    filled += more;                                     //@ grow
    highest = Math.max(highest, bars[place]);           //@ grow
    left.lift(place, bars[place]);                      //@ left
    right.lift(n - 1 - place, bars[place]);             //@ right
    answer.push(left.total + right.total - n * highest - filled);   //@ note
  }
  return answer;
}
`,
        java: `
import java.util.Arrays;

class Stairs {
  int n, size = 1;
  int[] high, behind, last;      // height of a stair, begin of the next, last in each part
  long total = 0;

  Stairs(int[] heights) {
    n = heights.length;
    while (size < n) size *= 2;
    high = heights.clone();
    behind = new int[n];
    last = new int[2 * size];
    Arrays.fill(last, -1);
    int stair = 0;
    for (int i = 0; i < n; i++) {
      if (i == 0 || heights[i] > heights[stair]) {
        behind[stair] = i;                              //@ build
        last[i + size] = stair = i;                     //@ build
      }
      total += heights[stair];                          //@ build
    }
    behind[stair] = n;                                  //@ build
    for (int node = size - 1; node > 0; node--) join(node);
  }

  void join(int node) {
    last[node] = Math.max(last[2 * node], last[2 * node + 1]);
  }

  int find(int place) {
    int node = place + size;                            //@ find
    if (last[node] >= 0) return place;
    while (node % 2 == 0 || last[node - 1] < 0) node /= 2;
    return last[node - 1];
  }

  void mark(int place, int stair) {
    int node = place + size;
    last[node] = stair;
    while (node > 1) join(node /= 2);
  }

  void lift(int place, int height) {
    int stair = find(place);                            //@ find
    if (high[stair] >= height) return;                  //@ find
    if (stair < place) {
      high[place] = high[stair];                        //@ cut
      behind[place] = behind[stair];                    //@ cut
      behind[stair] = place;                            //@ cut
      mark(place, place);                               //@ cut
    }
    total += (long) (height - high[place]) * (behind[place] - place);   //@ lift
    high[place] = height;                               //@ lift
    while (behind[place] < n && high[behind[place]] <= height) {
      int lower = behind[place];                        //@ swallow
      total += (long) (height - high[lower]) * (behind[lower] - lower);   //@ swallow
      behind[place] = behind[lower];                    //@ swallow
      mark(lower, -1);                                  //@ swallow
    }
  }
}

class Solution {
  static long[] waterWhileGrowing(int[] heights, int[][] steps) {
    int n = heights.length;
    int[] bars = heights.clone(), turned = new int[n];
    long highest = 0, filled = 0;
    for (int i = 0; i < n; i++) {
      turned[n - 1 - i] = bars[i];
      highest = Math.max(highest, bars[i]);             //@ build
      filled += bars[i];                                //@ build
    }
    Stairs left = new Stairs(bars), right = new Stairs(turned);   //@ build
    long[] answer = new long[steps.length];
    for (int k = 0; k < steps.length; k++) {
      int place = steps[k][0];
      bars[place] += steps[k][1];                       //@ grow
      filled += steps[k][1];                            //@ grow
      highest = Math.max(highest, bars[place]);         //@ grow
      left.lift(place, bars[place]);                    //@ left
      right.lift(n - 1 - place, bars[place]);           //@ right
      answer[k] = left.total + right.total - n * highest - filled;   //@ note
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Stairs {
  int n, size = 1;
  vector<int> high, behind, last;  // height of a stair, begin of the next, last in a part
  long long total = 0;

  Stairs(const vector<int>& heights) : n(heights.size()), high(heights), behind(n) {
    while (size < n) size *= 2;
    last.assign(2 * size, -1);
    int stair = 0;
    for (int i = 0; i < n; i++) {
      if (i == 0 || heights[i] > heights[stair]) {
        behind[stair] = i;                              //@ build
        last[i + size] = stair = i;                     //@ build
      }
      total += heights[stair];                          //@ build
    }
    behind[stair] = n;                                  //@ build
    for (int node = size - 1; node > 0; node--) join(node);
  }

  void join(int node) { last[node] = max(last[2 * node], last[2 * node + 1]); }

  int find(int place) {
    int node = place + size;                            //@ find
    if (last[node] >= 0) return place;
    while (node % 2 == 0 || last[node - 1] < 0) node /= 2;
    return last[node - 1];
  }

  void mark(int place, int stair) {
    int node = place + size;
    last[node] = stair;
    while (node > 1) join(node /= 2);
  }

  void lift(int place, int height) {
    int stair = find(place);                            //@ find
    if (high[stair] >= height) return;                  //@ find
    if (stair < place) {
      high[place] = high[stair];                        //@ cut
      behind[place] = behind[stair];                    //@ cut
      behind[stair] = place;                            //@ cut
      mark(place, place);                               //@ cut
    }
    total += (long long)(height - high[place]) * (behind[place] - place);   //@ lift
    high[place] = height;                               //@ lift
    while (behind[place] < n && high[behind[place]] <= height) {
      int lower = behind[place];                        //@ swallow
      total += (long long)(height - high[lower]) * (behind[lower] - lower);   //@ swallow
      behind[place] = behind[lower];                    //@ swallow
      mark(lower, -1);                                  //@ swallow
    }
  }
};

vector<long long> waterWhileGrowing(const vector<int>& heights,
                                    const vector<vector<int>>& steps) {
  int n = heights.size();
  vector<int> bars = heights;
  long long highest = 0, filled = 0;
  for (int height : bars) {
    highest = max<long long>(highest, height);          //@ build
    filled += height;                                   //@ build
  }
  Stairs left(bars), right(vector<int>(bars.rbegin(), bars.rend()));   //@ build
  vector<long long> answer;
  for (const auto& step : steps) {
    int place = step[0];
    bars[place] += step[1];                             //@ grow
    filled += step[1];                                  //@ grow
    highest = max<long long>(highest, bars[place]);     //@ grow
    left.lift(place, bars[place]);                      //@ left
    right.lift(n - 1 - place, bars[place]);             //@ right
    answer.push_back(left.total + right.total - n * highest - filled);   //@ note
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only takes away the water above the bar',
      js: `
function waterWhileGrowing(heights, steps) {
  const n = heights.length, water = [...heights], left = [...heights];
  let total = 0, right = 0;
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);
  for (let i = n - 1; i >= 0; i--) {
    right = Math.max(right, heights[i]);
    total += water[i] = Math.min(left[i], right) - heights[i];
  }
  return steps.map(([place, more]) => {
    const less = Math.min(more, water[place]);
    water[place] -= less;
    return total -= less;
  });
}
`,
    },
    {
      name: 'Keeps the highest bar of the beginning',
      js: `
function waterWhileGrowing(heights, steps) {
  const bars = [...heights], n = bars.length;
  let peak = 0;
  for (let i = 1; i < n; i++) if (bars[i] > bars[peak]) peak = i;
  return steps.map(([place, more]) => {
    bars[place] += more;
    let water = 0, level = 0;
    for (let i = 0; i < peak; i++) { level = Math.max(level, bars[i]); water += Math.min(level, Math.max(level, bars[peak])) - bars[i]; }
    level = 0;
    for (let i = n - 1; i > peak; i--) { level = Math.max(level, bars[i]); water += level - bars[i]; }
    return water;
  });
}
`,
    },
    {
      name: 'Forgets the earlier steps',
      js: `
function waterWhileGrowing(heights, steps) {
  return steps.map(([place, more]) => {
    const bars = [...heights];
    bars[place] += more;
    let left = 0, right = bars.length - 1, level = 0, water = 0;
    while (left < right) {
      const lower = bars[left] < bars[right] ? bars[left++] : bars[right--];
      level = Math.max(level, lower);
      water += level - lower;
    }
    return water;
  });
}
`,
    },
    {
      name: 'Forgets that the bar takes room below the water',
      js: `
function waterWhileGrowing(heights, steps) {
  const n = heights.length, bars = [...heights], left = [...heights], right = [...heights];
  let filled = bars.reduce((a, b) => a + b, 0);
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);
  let total = left.reduce((a, b) => a + b, 0) + right.reduce((a, b) => a + b, 0);
  return steps.map(([place, more]) => {
    const high = bars[place] += more;
    if (left[place] < high || right[place] < high) filled += more;
    for (let i = place; i < n && left[i] < high; i++) { total += high - left[i]; left[i] = high; }
    for (let i = place; i >= 0 && right[i] < high; i--) { total += high - right[i]; right[i] = high; }
    return total - n * left[n - 1] - filled;
  });
}
`,
    },
    {
      name: 'Lifts one stair and swallows none',
      js: `
function waterWhileGrowing(heights, steps) {
  const n = heights.length, bars = [...heights];
  const climb = (row) => { const levels = [...row]; for (let i = 1; i < n; i++) levels[i] = Math.max(levels[i], levels[i - 1]); return levels; };
  const left = climb(bars), right = climb([...bars].reverse());
  const lift = (levels, place, high) => {
    const old = levels[place];
    if (old < high) for (let i = place; i < n && levels[i] === old; i++) levels[i] = high;
  };
  return steps.map(([place, more]) => {
    bars[place] += more;
    lift(left, place, bars[place]);
    lift(right, n - 1 - place, bars[place]);
    let water = 0;
    for (let i = 0; i < n; i++) water += Math.min(left[i], right[n - 1 - i]) - bars[i];
    return water;
  });
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function waterWhileGrowing(heights, steps) {
  const n = heights.length, bars = [...heights], left = [...heights], right = [...heights];
  let total = 0;
  for (let i = 1; i < n; i++) left[i] = Math.max(left[i], left[i - 1]);
  for (let i = n - 2; i >= 0; i--) right[i] = Math.max(right[i], right[i + 1]);
  for (let i = 0; i < n; i++) total = (total + left[i] + right[i] - bars[i]) | 0;
  return steps.map(([place, more]) => {
    const high = bars[place] += more;
    total = (total - more) | 0;
    for (let i = place; i < n && left[i] < high; i++) { total = (total + high - left[i]) | 0; left[i] = high; }
    for (let i = place; i >= 0 && right[i] < high; i--) { total = (total + high - right[i]) | 0; right[i] = high; }
    return (total - Math.imul(n, left[n - 1])) | 0;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the bar that grows', text: 'Below the water, a growing bar just takes room. But as soon as it is an edge, it holds back more water, also over places far away. One step can change the water above every bar.', wrong: 'Only takes away the water above the bar', shows: { heights: [0, 5, 0], steps: [[0, 7], [2, 7]] } },
    { title: 'Keeping the highest bar where it was', text: 'For the plain question you may walk from both ends to the highest bar. Here another bar can become the highest in any step. Then whole stretches have the edge that counts on the other side.', wrong: 'Keeps the highest bar of the beginning', shows: { heights: [1, 0, 3, 0, 2], steps: [[0, 4], [4, 5], [2, 5]] } },
    { title: 'Lifting one stair and no more', text: 'A bar that grows a lot can rise above several stairs behind it. All of them that are not higher get the new height and become one stair. The walk ends only at a stair that is higher.', wrong: 'Lifts one stair and swallows none', shows: { heights: [1, 2, 3, 4, 0, 9], steps: [[0, 6], [3, 4]] } },
    { title: 'Forgetting the room that the bar takes', text: 'When a bar grows below the water, no edge changes, and it looks as if nothing has happened. But where the bar is now, there was water before. Count the sum of all bars again in every step.', wrong: 'Forgets that the bar takes room below the water', shows: { heights: [5, 1, 5], steps: [[1, 3], [1, 1]] } },
  ],
  questions: [
    { q: 'Why is there no case for a new highest bar?', a: 'Both staircases run over the whole row and not only up to the highest bar. At every place one of them shows the highest bar of all, so taking it away once for each place leaves the lower edge. Where the highest bar stands does not matter.' },
    { q: 'One step can swallow thousands of stairs. Why is that still quick?', a: 'Because they are gone for good. A step makes at most one new stair on each side, and each stair can be swallowed only once. So 100,000 bars and 100,000 steps swallow at most 200,000 stairs on a side, however unevenly that is spread over the steps.' },
    { q: 'What if bars could shrink as well?', a: 'Then stairs that were swallowed can come back, all of them at once, and go again in the next step. The chain of stairs does not help any more. You need a tree that keeps for each part of the row what its stairs are worth behind a given height.' },
    { q: 'Could all steps be read first and worked through backwards?', a: 'Yes, then the bars only shrink, and that is harder, because stairs come back. Going forwards is the easy direction here: what gets higher never has to be taken back.' },
  ],
  related: ['rain-that-stays-between-the-bars', 'two-walls-that-hold-the-most-water'],
}
