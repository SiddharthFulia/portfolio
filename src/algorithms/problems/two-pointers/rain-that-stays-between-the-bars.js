const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const litres = (n) => `${n} ${n === 1 ? 'unit' : 'units'}`

export default {
  rank: 27,
  title: 'Rain that stays between the bars',
  also: ['trapping rain water', 'trapped rainwater', 'water between buildings'],
  level: 'hard',
  sections: ['arrays', 'stacks-and-queues'],
  tags: ['two pointers', 'monotonic stack', 'prefix sums'],
  topics: ['arrays', 'stacks'],
  about: 'Bars of different height stand side by side in the rain. Work out how much water stays lying between them.',

  task: [
    'Bars stand side by side, each of them 1 wide. `heights` gives their heights from left to right. It rains for a long time, and whatever can run off to the left or right does so.',
    'Return how much water stays lying on top of the bars, counted in squares of size 1 by 1. Outside the row there is nothing that could hold water back.',
  ],
  call: {
    name: 'rainBetween',
    takes: { heights: { type: 'int[]', label: 'Heights', min: 0, max: 10000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [4, 1, 3, 0, 2, 5, 1, 2] }, out: 11, why: 'The dip between 4 and 5 fills up to height 4 and holds 3 + 1 + 4 + 2 = 10. The dip between 5 and 2 fills up to 2 and holds 1 more.' },
    { in: { heights: [1, 2, 4, 7] }, out: 0, why: 'On a staircase every drop runs down to the left.' },
    { in: { heights: [5, 0, 0, 3] }, out: 6, why: 'Two empty places, each filled up to the lower rim of height 3.' },
  ],
  limits: [
    { is: '0 to 100,000 bars', so: 'Looking to both sides from every bar takes 10 billion steps. Each bar may only cost a few.' },
    { is: 'Each height between 0 and 10,000', so: 'All the water together stays below a billion, so 32 bits are enough.' },
  ],
  hints: [
    'Forget the shape of the whole lake. Look at one bar only: how high does the water stand above it?',
    'Water above a bar is held by the highest bar on its left and the highest on its right. The lower of the two decides.',
    'Both can be prepared in two walks. If you want to do it without the two lists, ask which of the two sides is already certain.',
  ],
  asks: {
    views: { cut: { type: 'grid', label: 'the bars, cut through', look: 'map' } },
    *steps({ heights }) {
      const top = Math.max(...heights), level = [4, 4, 4, 4, 4, 5, 2, 2]
      const cell = (h, c) => [top - h, c]
      const rows = span(0, top).map((r) => heights.map((x) => (top - r <= x ? '#' : '.')))
      const above = (c, to = level[c]) => span(heights[c] + 1, to + 1).map((h) => cell(h, c))
      const draw = (say, tone) => ({ say, cut: { rows, left: span(0, top).map((r) => top - r), top: heights.map((_, c) => c), tone } })
      yield draw('Eight bars stand side by side. This is a cut through them, with the height on the left and the places on top.', {})
      yield draw('Above place 1 the water rises to 4. Its rims are the 4 on the left and the 5 on the right, and the lower one counts.', { pair: above(1) })
      yield draw('Above place 6 it cannot rise to 5. It would run off over the bar of height 2 at the right end.', { bad: above(6, 5).slice(1), pair: above(6) })
      yield draw('On the outermost bars nothing stays, because one side is open.', { bad: [...above(0, 5), ...above(7, 5)] })
      yield draw('All squares that stay full: 3 + 1 + 4 + 2 above the places 1 to 4, and 1 above place 6. The answer is 11.', { good: [1, 2, 3, 4, 6].flatMap((c) => above(c)) })
    },
  },
  cases: [
    { name: 'No bars', in: { heights: [] } },
    { name: 'One bar', in: { heights: [3] } },
    { name: 'Two bars hold nothing', in: { heights: [6, 6] } },
    { name: 'A dip inside a dip', in: { heights: [6, 3, 4, 1, 4, 3, 6] } },
    { name: 'A peak in the middle', in: { heights: [2, 0, 9, 0, 3] } },
    { name: 'A flat floor', in: { heights: [4, 2, 2, 2, 3] } },
    { name: 'Down the stairs', in: { heights: [8, 6, 3, 1] } },
    { name: 'As much as possible', in: { heights: [10000, 0, 0, 10000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ heights: r.ints(n, 0, n > 10 ? 10000 : r.pick([3, 6, 9])) }),
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => Math.abs(n - 1 - 2 * i) % 10001) }),

  approaches: [
    {
      id: 'look-both-ways',
      name: 'Look both ways from each bar',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n bars the whole row is walked once: the part to its left and the part to its right.',
      idea: ['Stand on one bar. Look for the highest bar from here to the left end and for the highest from here to the right end. The water stands as high as the lower of the two.', 'What lies between that level and the bar itself is its share. Add up the shares of all bars.'],
      right: 'Water above a bar runs off as soon as one side is lower than its level, all the way to the end. So it can stand exactly as high as the highest bar on the weaker side. Both searches include the bar itself, so a bar that sticks out gets the share 0 and never a negative one.',
      use: 'To understand the task, and as a check for the faster ways.',
      views: { heights: { type: 'row', label: 'heights', bars: true }, water: { type: 'row', label: 'water above each bar', index: false } },
      *steps({ heights }) {
        const water = heights.map(() => '')
        let total = 0
        for (let i = 0; i < heights.length; i++) {
          let a = i, b = i
          for (let j = 0; j <= i; j++) if (heights[j] > heights[a]) a = j
          for (let j = i; j < heights.length; j++) if (heights[j] > heights[b]) b = j
          const left = heights[a], right = heights[b], level = Math.min(left, right), share = level - heights[i]
          yield { at: 'look', say: `Place ${i}, height ${heights[i]}. The highest on the left is ${left}, on the right ${right}, each time counting the bar itself.`, vars: { i, left, right, total }, heights: { cells: heights, at: { i }, tone: { pair: [a, b], now: [i] } }, water: { cells: water } }
          total += share
          water[i] = share
          yield { at: 'share', say: share ? `The lower rim is ${level}, so ${level} − ${heights[i]} = ${litres(share)} of water ${share === 1 ? 'stands' : 'stand'} here. Together: ${total}.` : `The lower rim is ${level}, as high as the bar. Nothing stays here.`, vars: { i, left, right, total }, heights: { cells: heights, at: { i }, tone: { pair: [a, b], [share ? 'good' : 'bad']: [i] } }, water: { cells: water, tone: { [share ? 'good' : 'bad']: [i] } } }
        }
        yield { at: 'end', say: `Every bar was asked. ${litres(total)} of water ${total === 1 ? 'stays' : 'stay'} in all.`, vars: { total }, heights: { cells: heights }, water: { cells: water, tone: { good: span(0, heights.length).filter((i) => water[i]) } } }
        return total
      },
      code: {
        python: `
def rain_between(heights):
    total = 0
    for i, height in enumerate(heights):
        left = max(heights[j] for j in range(i + 1))              #@ look
        right = max(heights[j] for j in range(i, len(heights)))   #@ look
        total += min(left, right) - height        #@ share
    return total                                  #@ end
`,
        js: `
function rainBetween(heights) {
  let total = 0;
  for (let i = 0; i < heights.length; i++) {
    let left = 0, right = 0;
    for (let j = 0; j <= i; j++) left = Math.max(left, heights[j]);                  //@ look
    for (let j = i; j < heights.length; j++) right = Math.max(right, heights[j]);    //@ look
    total += Math.min(left, right) - heights[i];                                     //@ share
  }
  return total;                                                                      //@ end
}
`,
        java: `
class Solution {
  static int rainBetween(int[] heights) {
    int total = 0, n = heights.length;
    for (int i = 0; i < n; i++) {
      int left = 0, right = 0;
      for (int j = 0; j <= i; j++) left = Math.max(left, heights[j]);     //@ look
      for (int j = i; j < n; j++) right = Math.max(right, heights[j]);    //@ look
      total += Math.min(left, right) - heights[i];                        //@ share
    }
    return total;                                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int rainBetween(const vector<int>& heights) {
  int total = 0, n = heights.size();
  for (int i = 0; i < n; i++) {
    int left = 0, right = 0;
    for (int j = 0; j <= i; j++) left = max(left, heights[j]);            //@ look
    for (int j = i; j < n; j++) right = max(right, heights[j]);           //@ look
    total += min(left, right) - heights[i];                               //@ share
  }
  return total;                                                           //@ end
}
`,
      },
    },
    {
      id: 'prepare-the-rims',
      name: 'Prepare the rims in two walks',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks of n steps: one for the left rims, one for the right rims, one to add up. The right rims, and in most versions the left ones too, need a list.',
      idea: ['The highest bar up to place 5 is either the highest up to place 4 or bar 5 itself. So one walk from the left fills a list with all left rims, and one walk from the right fills a second list.', 'After that each bar finds both rims ready and its share is one subtraction.'],
      right: 'The two lists hold the same numbers that the search from each bar would find, only worked out from the neighbour and not from the beginning. The rest of the calculation has not changed.',
      use: 'When the plain idea should stay visible in the code and a list of n numbers does not hurt.',
      views: { heights: { type: 'row', label: 'heights', bars: true, index: false }, lefts: { type: 'row', label: 'highest up to here', index: false }, rights: { type: 'row', label: 'highest from here on', index: false } },
      *steps({ heights }) {
        const n = heights.length, lefts = Array(n).fill(''), rights = Array(n).fill('')
        let total = 0
        const draw = (at, say, i, name, more = {}) => ({ at, say, vars: i === undefined ? { total } : { i, total }, heights: { cells: heights, tone: i === undefined ? {} : { now: [i] } }, lefts: { cells: lefts, tone: name === 'lefts' ? { now: [i] } : {} }, rights: { cells: rights, tone: name === 'rights' ? { now: [i] } : {} }, ...more })
        for (let i = 0; i < n; i++) {
          const old = i ? lefts[i - 1] : 0
          lefts[i] = Math.max(old, heights[i])
          yield draw('lefts', heights[i] > old ? `Bar ${i} is ${heights[i]} high, more than all before it. From here on the left rim is ${heights[i]}.` : `Bar ${i} is only ${heights[i]} high. The left rim stays ${old}.`, i, 'lefts')
        }
        for (let i = n - 1; i >= 0; i--) {
          const old = i < n - 1 ? rights[i + 1] : 0
          rights[i] = Math.max(old, heights[i])
          yield draw('rights', heights[i] > old ? `Now from the right. Bar ${i} with ${heights[i]} is the highest so far, so the right rim is ${heights[i]}.` : `From the right, bar ${i} with ${heights[i]} changes nothing. The right rim stays ${old}.`, i, 'rights')
        }
        for (let i = 0; i < n; i++) {
          const level = Math.min(lefts[i], rights[i]), share = level - heights[i]
          total += share
          const side = lefts[i] <= rights[i] ? 'lefts' : 'rights'
          yield draw('share', `Place ${i}: the lower of ${lefts[i]} and ${rights[i]} is ${level}, less the bar of ${heights[i]} leaves ${share}. Together ${total}.`, i, '', { [side]: { cells: side === 'lefts' ? lefts : rights, tone: { [share ? 'good' : 'pair']: [i] } } })
        }
        yield draw('end', `All shares are added up: ${total}.`)
        return total
      },
      code: {
        python: `
def rain_between(heights):
    n = len(heights)
    lefts, rights = [0] * n, [0] * n
    high = 0
    for i in range(n):
        high = max(high, heights[i])                         #@ lefts
        lefts[i] = high                                      #@ lefts
    high = 0
    for i in reversed(range(n)):
        high = max(high, heights[i])                         #@ rights
        rights[i] = high                                     #@ rights
    total = 0
    for i in range(n):
        total += min(lefts[i], rights[i]) - heights[i]       #@ share
    return total                                             #@ end
`,
        js: `
function rainBetween(heights) {
  const n = heights.length, lefts = [], rights = [];
  for (let i = 0, high = 0; i < n; i++) {
    high = Math.max(high, heights[i]);                       //@ lefts
    lefts.push(high);                                        //@ lefts
  }
  for (let i = n - 1, high = 0; i >= 0; i--) {
    high = Math.max(high, heights[i]);                       //@ rights
    rights.push(high);                                       //@ rights
  }
  rights.reverse();
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += Math.min(lefts[i], rights[i]) - heights[i];     //@ share
  }
  return total;                                              //@ end
}
`,
        java: `
class Solution {
  static int rainBetween(int[] heights) {
    int n = heights.length;
    int[] lefts = new int[n], rights = new int[n];
    for (int i = 0, high = 0; i < n; i++) {
      high = Math.max(high, heights[i]);                     //@ lefts
      lefts[i] = high;                                       //@ lefts
    }
    for (int i = n - 1, high = 0; i >= 0; i--) {
      high = Math.max(high, heights[i]);                     //@ rights
      rights[i] = high;                                      //@ rights
    }
    int total = 0;
    for (int i = 0; i < n; i++) {
      total += Math.min(lefts[i], rights[i]) - heights[i];   //@ share
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int rainBetween(const vector<int>& heights) {
  int n = heights.size();
  vector<int> lefts(n), rights(n);
  for (int i = 0, high = 0; i < n; i++) {
    high = max(high, heights[i]);                            //@ lefts
    lefts[i] = high;                                         //@ lefts
  }
  for (int i = n - 1, high = 0; i >= 0; i--) {
    high = max(high, heights[i]);                            //@ rights
    rights[i] = high;                                        //@ rights
  }
  int total = 0;
  for (int i = 0; i < n; i++) {
    total += min(lefts[i], rights[i]) - heights[i];          //@ share
  }
  return total;                                              //@ end
}
`,
      },
    },
    {
      id: 'stack-of-open-bars',
      name: 'Fill layer by layer with a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every bar is put on the stack once and taken off at most once. In a falling row all of them lie on it at the same time.',
      idea: [
        'Walk from left to right and keep a stack of bars that still wait for a rim on their right. They never get higher towards the top, or the lower ones would have been taken off already.',
        'When a bar comes that is higher than the top one, a dip is closed. The top bar is its floor, the one below it on the stack is the left rim, the new bar the right rim. Fill this one flat layer, take the floor away and look again.',
      ],
      right: 'Between the left rim and the new bar everything is filled up to the height of the floor already, because all lower bars there were taken off earlier. So the layer is a plain rectangle. Each layer is added at the moment its right rim appears, once and never again.',
      use: 'When the bars arrive one after the other, or when the single dips are wanted and not only their sum.',
      views: { heights: { type: 'row', label: 'heights', bars: true }, open: { type: 'stack', label: 'open bars: place' } },
      *steps({ heights }) {
        const open = []
        let total = 0
        const draw = (at, say, i, tone = {}, chips = {}, water) => ({ at, say, vars: i === undefined ? { total } : { i, total }, heights: { cells: heights, at: i === undefined ? {} : { i }, tone, span: water && water[3][1] > water[3][0] ? { layer: water } : {} }, open: { cells: open, tone: chips } })
        for (let i = 0; i < heights.length; i++) {
          while (open.length && heights[open.at(-1)] < heights[i]) {
            const floor = open.at(-1)
            if (open.length === 1) {
              yield draw('spill', `${heights[i]} is higher than ${heights[floor]}, but nothing stands to the left of place ${floor}. The water runs off there.`, i, { now: [i], bad: [floor] }, { bad: [0] })
              open.pop()
              break
            }
            const left = open.at(-2), deep = Math.min(heights[left], heights[i]) - heights[floor], wide = i - left - 1
            total += deep * wide
            yield draw('fill', deep === 0 ? `Place ${floor} is as high as the open bar before it, so this layer has no depth. The next layer covers both.` : `A layer above place ${floor}, between ${heights[left]} and ${heights[i]}: ${deep} deep, ${wide} wide, so ${deep * wide} more. Together ${total}.`, i, { pair: [left, i], good: [floor] }, { good: [open.length - 1], pair: [open.length - 2] }, [left + 1, i - 1, 'now', [heights[floor], heights[floor] + deep]])
            open.pop()
          }
          open.push(i)
          yield draw('push', `Place ${i} with height ${heights[i]} goes on the stack and waits for a higher bar on its right.`, i, { now: [i], kept: open.slice(0, -1) }, { now: [open.length - 1] })
        }
        yield draw('end', `The row is through. The bars still on the stack have no rim on their right. The layers make ${total}.`, undefined, { kept: open })
        return total
      },
      code: {
        python: `
def rain_between(heights):
    total = 0
    open_bars = []
    for i, height in enumerate(heights):
        while open_bars and heights[open_bars[-1]] < height:
            floor = open_bars.pop()
            if not open_bars:                                      #@ spill
                break                                              #@ spill
            left = open_bars[-1]
            deep = min(heights[left], height) - heights[floor]     #@ fill
            total += deep * (i - left - 1)                         #@ fill
        open_bars.append(i)                                        #@ push
    return total                                                   #@ end
`,
        js: `
function rainBetween(heights) {
  let total = 0;
  const open = [];
  for (let i = 0; i < heights.length; i++) {
    while (open.length && heights[open.at(-1)] < heights[i]) {
      const floor = open.pop();
      if (!open.length) break;                                                 //@ spill
      const left = open.at(-1);
      const deep = Math.min(heights[left], heights[i]) - heights[floor];       //@ fill
      total += deep * (i - left - 1);                                          //@ fill
    }
    open.push(i);                                                              //@ push
  }
  return total;                                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int rainBetween(int[] heights) {
    int total = 0;
    Deque<Integer> open = new ArrayDeque<>();
    for (int i = 0; i < heights.length; i++) {
      while (!open.isEmpty() && heights[open.peek()] < heights[i]) {
        int floor = open.pop();
        if (open.isEmpty()) break;                                             //@ spill
        int left = open.peek();
        int deep = Math.min(heights[left], heights[i]) - heights[floor];       //@ fill
        total += deep * (i - left - 1);                                        //@ fill
      }
      open.push(i);                                                            //@ push
    }
    return total;                                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int rainBetween(const vector<int>& heights) {
  int total = 0;
  vector<int> open;
  for (int i = 0; i < (int)heights.size(); i++) {
    while (!open.empty() && heights[open.back()] < heights[i]) {
      int floor = open.back();
      open.pop_back();
      if (open.empty()) break;                                                 //@ spill
      int left = open.back();
      int deep = min(heights[left], heights[i]) - heights[floor];              //@ fill
      total += deep * (i - left - 1);                                          //@ fill
    }
    open.push_back(i);                                                         //@ push
  }
  return total;                                                                //@ end
}
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Walk in from the side with the lower rim',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each bar is visited once, either from the left or from the right. Two places, two rims and the sum are all that is stored.',
      idea: [
        'Walk with two places at once, one from each end towards the middle. For both sides, remember the highest bar passed so far: the left rim and the right rim.',
        'Always go on at the side whose rim is lower. If the bar there is higher than its rim, it becomes the new rim. If not, the difference is water that stays.',
      ],
      right: 'Say the left rim is the lower one. Then the bar on the left knows its level for certain: on its right there stands, somewhere, at least the right rim, and that is not lower than the left one. Whatever the bars in the middle look like, they cannot let the water fall below the left rim, and the left rim does not let it rise above.',
      use: 'When memory counts, or when somebody asks for the shortest code. The two lists of rims shrink to two numbers.',
      views: { heights: { type: 'row', label: 'heights', bars: true }, water: { type: 'row', label: 'water above each bar', index: false } },
      *steps({ heights }) {
        let lo = 0, hi = heights.length - 1, left = 0, right = 0, total = 0
        const water = heights.map(() => '')
        yield { at: 'start', say: heights.length ? 'One place at each end. Neither side has passed a bar yet, so both rims are 0.' : 'There are no bars, so there is no water.', vars: { left, right, total }, heights: { cells: heights, at: heights.length ? { lo, hi } : {} }, water: { cells: water } }
        while (lo <= hi) {
          const low = left <= right, i = low ? lo : hi, h = heights[i], rim = low ? left : right, other = low ? right : left, share = Math.max(0, rim - h)
          const sides = low ? ['left', 'right'] : ['right', 'left'], word = rim === other ? 'not higher than' : 'lower than'
          water[i] = share
          total += share
          if (low) left = Math.max(left, h)
          else right = Math.max(right, h)
          const why = `The ${sides[0]} rim, ${rim}, is ${word} the ${sides[1]} one, ${other}.`
          yield { at: low ? 'left' : 'right', say: share ? `${why} So the water above place ${i} stands at ${rim}: ${rim} − ${h} = ${share}. Together ${total}.` : h > rim ? `${why} Bar ${i} with ${h} rises above it and is the new ${sides[0]} rim.` : `${why} Bar ${i} is just as high, so nothing stays on it.`, vars: { lo, hi, left, right, total }, heights: { cells: heights, at: { lo, hi }, tone: { kept: [...span(0, lo), ...span(hi + 1, heights.length)], [share ? 'good' : 'now']: [i] } }, water: { cells: water, tone: share ? { good: [i] } : {} } }
          if (low) lo++
          else hi--
        }
        yield { at: 'end', say: `Every bar was visited once. The water makes ${total}.`, vars: { left, right, total }, heights: { cells: heights }, water: { cells: water, tone: { good: span(0, heights.length).filter((i) => water[i]) } } }
        return total
      },
      code: {
        python: `
def rain_between(heights):
    lo, hi = 0, len(heights) - 1               #@ start
    left = right = total = 0                   #@ start
    while lo <= hi:
        if left <= right:
            left = max(left, heights[lo])      #@ left
            total += left - heights[lo]        #@ left
            lo += 1                            #@ left
        else:
            right = max(right, heights[hi])    #@ right
            total += right - heights[hi]       #@ right
            hi -= 1                            #@ right
    return total                               #@ end
`,
        js: `
function rainBetween(heights) {
  let lo = 0, hi = heights.length - 1;         //@ start
  let left = 0, right = 0, total = 0;          //@ start
  while (lo <= hi) {
    if (left <= right) {
      left = Math.max(left, heights[lo]);      //@ left
      total += left - heights[lo];             //@ left
      lo++;                                    //@ left
    } else {
      right = Math.max(right, heights[hi]);    //@ right
      total += right - heights[hi];            //@ right
      hi--;                                    //@ right
    }
  }
  return total;                                //@ end
}
`,
        java: `
class Solution {
  static int rainBetween(int[] heights) {
    int lo = 0, hi = heights.length - 1;         //@ start
    int left = 0, right = 0, total = 0;          //@ start
    while (lo <= hi) {
      if (left <= right) {
        left = Math.max(left, heights[lo]);      //@ left
        total += left - heights[lo];             //@ left
        lo++;                                    //@ left
      } else {
        right = Math.max(right, heights[hi]);    //@ right
        total += right - heights[hi];            //@ right
        hi--;                                    //@ right
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int rainBetween(const vector<int>& heights) {
  int lo = 0, hi = (int)heights.size() - 1;      //@ start
  int left = 0, right = 0, total = 0;            //@ start
  while (lo <= hi) {
    if (left <= right) {
      left = max(left, heights[lo]);             //@ left
      total += left - heights[lo];               //@ left
      lo++;                                      //@ left
    } else {
      right = max(right, heights[hi]);           //@ right
      total += right - heights[hi];              //@ right
      hi--;                                      //@ right
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each bar only with its two neighbours',
      js: `
function rainBetween(heights) {
  let total = 0;
  for (let i = 1; i < heights.length - 1; i++) {
    total += Math.max(0, Math.min(heights[i - 1], heights[i + 1]) - heights[i]);
  }
  return total;
}
`,
    },
    {
      name: 'Looks for a higher bar on the left only',
      js: `
function rainBetween(heights) {
  let left = 0, total = 0;
  for (const height of heights) {
    left = Math.max(left, height);
    total += left - height;
  }
  return total;
}
`,
    },
    {
      name: 'Takes the two outermost bars as the rims',
      js: `
function rainBetween(heights) {
  const level = Math.min(heights[0] ?? 0, heights.at(-1) ?? 0);
  return heights.reduce((total, height) => total + Math.max(0, level - height), 0);
}
`,
    },
    {
      name: 'Forgets the floor under a layer',
      js: `
function rainBetween(heights) {
  let total = 0;
  const open = [];
  for (let i = 0; i < heights.length; i++) {
    while (open.length && heights[open.at(-1)] < heights[i]) {
      open.pop();
      if (!open.length) break;
      total += Math.min(heights[open.at(-1)], heights[i]) * (i - open.at(-1) - 1);
    }
    open.push(i);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the neighbours only', text: 'The rim may stand far away. A dip with several steps in it fills up to its outer rims, not only between two bars that stand next to each other.', wrong: 'Compares each bar only with its two neighbours', shows: { heights: [5, 0, 0, 5] } },
    { title: 'Forgetting the right side', text: 'A high bar on the left holds nothing if the way to the right is open. Water needs a rim on both sides, and the lower one sets the level.', wrong: 'Looks for a higher bar on the left only', shows: { heights: [6, 2, 1] } },
    { title: 'Filling the whole row to one level', text: 'A high bar in the middle splits the row into two lakes with levels of their own. There is no single level that is right for all places.', wrong: 'Takes the two outermost bars as the rims', shows: { heights: [5, 1, 7, 0, 3] } },
    { title: 'Filling the same depth twice', text: 'With the stack, a layer begins at the height of the bar that was just taken off, not at the ground. The part below was counted with an earlier layer, or is the bar itself.', wrong: 'Forgets the floor under a layer', shows: { heights: [4, 2, 1, 3] } },
  ],
  questions: [
    { q: 'Why may the two pointers decide without knowing the middle?', a: 'Because only the lower rim matters. The side with the lower rim has a bar on the other side that is at least as high, and that is all the water needs. How high the bars in the middle are can only add more support, never take it away.' },
    { q: 'Which of the four ways should I learn first?', a: 'The one with the two lists. It says exactly what is meant: the lower rim less the bar. The two pointers are the same calculation with the lists squeezed into two numbers, and they are easier to believe once you know the lists.' },
    { q: 'What is the stack good for if two pointers need less memory?', a: 'It works while the bars are still coming in, and it finds every single layer with its left and right edge. The same stack also solves other tasks, such as finding the next higher value for each entry of a list.' },
    { q: 'Do heights of zero need special care?', a: 'No. A bar of height 0 is an empty place, and the difference between level and bar is then the whole level. At the ends of the row it holds nothing, because a rim is missing there.' },
    { q: 'What changes when the bars stand on a grid and not in a row?', a: 'Water can then escape in four directions, and two rims are no longer enough. You go inwards from the edge of the grid and always continue at the lowest bar of the border, which a heap hands out.' },
  ],
  related: ['two-walls-that-hold-the-most-water', 'largest-value-in-every-window'],
}
