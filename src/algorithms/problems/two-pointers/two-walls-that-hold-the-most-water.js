const places = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 26,
  title: 'Two walls that hold the most water',
  also: ['container with most water', 'largest container between two lines'],
  level: 'medium',
  sections: ['arrays', 'geometry'],
  tags: ['two pointers', 'greedy', 'sorting'],
  topics: ['arrays'],
  about: 'Choose two walls out of a row so that the water between them, up to the lower one, is as much as possible.',

  task: [
    'Thin walls stand in a row, one metre apart. `heights` gives the height of each, from left to right. You choose two of them, and all the others are taken away.',
    'Between the two that stay, water rises until it runs over the lower one. Its amount is the distance between the walls times the height of the lower wall. Return the largest amount that two walls can hold.',
  ],
  call: {
    name: 'mostWater',
    takes: { heights: { type: 'int[]', label: 'Heights', min: 0, max: 10000, least: 2, upTo: 100000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [3, 7, 2, 8, 5, 6, 1] }, out: 24, why: 'The walls of height 7 and 6 are 4 metres apart, and 4 · 6 = 24. The two highest ones, 7 and 8, stand too close: 2 · 7 = 14.' },
    { in: { heights: [2, 9, 9, 2] }, out: 9, why: 'The low walls at the ends are 3 metres apart and hold 6. The high ones hold 9 over a single metre.' },
    { in: { heights: [6, 0, 4] }, out: 8, why: 'Two metres wide and 4 high. The wall of height 0 between them would hold nothing with anyone.' },
  ],
  limits: [
    { is: '2 to 100,000 walls', so: 'There are about 5 billion pairs of walls. One walk over the row has to be enough.' },
    { is: 'Each height between 0 and 10,000', so: 'The largest amount is just below a billion and fits into 32 bits.' },
  ],
  hints: [
    'Begin with the widest pair there is. Every other pair is narrower, so it has to be higher to be better.',
    'Look at the lower of the two walls. Can it ever do better with a partner that stands closer?',
    'It cannot, so the lower wall is finished. Take it out and look at the next pair, one metre narrower.',
  ],
  asks: {
    views: { heights: { type: 'row', label: 'heights', bars: true } },
    *steps({ heights }) {
      const draw = (say, tone = {}, water) => ({ say, heights: { cells: heights, tone, span: water ? { water: [...water, 'pair', [0, Math.min(heights[water[0]], heights[water[1]])]] } : {} } })
      yield draw('Seven thin walls stand in a row, one metre apart. The numbers are their heights.')
      yield draw('Choose two and take the others away. 7 and 8 are the highest, but only 2 metres apart. They hold 2 · 7 = 14.', { pair: [1, 3] }, [1, 3])
      yield draw('Water runs over the lower wall. So 3 and 8 hold 3 metres times 3. Counting with the 8 would be wrong.', { bad: [0, 3] }, [0, 3])
      yield draw('The outer walls are 6 metres apart, but the right one is only 1 high. That makes 6.', { pair: [0, 6] }, [0, 6])
      yield draw('7 and 6 are 4 metres apart and hold 4 · 6 = 24. No other pair holds more. The answer is the amount, 24.', { good: [1, 5] }, [1, 5])
    },
  },
  cases: [
    { name: 'Two walls', in: { heights: [4, 9] } },
    { name: 'All of the same height', in: { heights: [5, 5, 5, 5, 5] } },
    { name: 'No height at all', in: { heights: [0, 0, 0] } },
    { name: 'Rising like stairs', in: { heights: [1, 2, 3, 4, 5, 6] } },
    { name: 'The best pair stands inside', in: { heights: [1, 1, 40, 38, 2, 1] } },
    { name: 'Equal ends, higher inside', in: { heights: [3, 8, 2, 7, 3] } },
    { name: 'Largest heights', in: { heights: [10000, 0, 9999, 10000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(2, 9)) => ({ heights: r.ints(n, 0, n > 9 ? 10000 : r.pick([4, 12, 30])) }),
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => 1 + ((i * 37) % 9973)) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Measure every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n − 1) / 2 pairs, each measured with one multiplication. Only the best amount is kept.',
      idea: ['Put one hand on the first wall and measure the water with every wall to its right. Then take the second wall, and so on. Remember the largest amount.'],
      right: 'No pair is left out: whatever two walls are best, the left one of them is held at some time, and then its partner comes along on the way to the right.',
      use: 'For short rows, or to check another solution.',
      views: { heights: { type: 'row', label: 'heights', bars: true } },
      *steps({ heights }) {
        let best = 0
        for (let left = 0; left < heights.length; left++) {
          for (let right = left + 1; right < heights.length; right++) {
            const wide = right - left, low = Math.min(heights[left], heights[right]), water = wide * low, more = water > best
            best = Math.max(best, water)
            yield { at: 'measure', say: `${heights[left]} and ${heights[right]}, ${wide} apart: ${wide} · ${low} = ${water}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { left, right, water, best }, heights: { cells: heights, at: { left, right }, span: { water: [left, right, 'pair', [0, low]] }, tone: { gone: places(left), [more ? 'good' : 'pair']: [left, right] } } }
          }
        }
        yield { at: 'end', say: `All pairs are measured. The most water is ${best}.`, vars: { best }, heights: { cells: heights } }
        return best
      },
      code: {
        python: `
def most_water(heights):
    best = 0
    for left in range(len(heights)):
        for right in range(left + 1, len(heights)):
            low = min(heights[left], heights[right])   #@ measure
            best = max(best, (right - left) * low)     #@ measure
    return best                                        #@ end
`,
        js: `
function mostWater(heights) {
  let best = 0;
  for (let left = 0; left < heights.length; left++) {
    for (let right = left + 1; right < heights.length; right++) {
      const low = Math.min(heights[left], heights[right]);   //@ measure
      best = Math.max(best, (right - left) * low);           //@ measure
    }
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int mostWater(int[] heights) {
    int best = 0;
    for (int left = 0; left < heights.length; left++) {
      for (int right = left + 1; right < heights.length; right++) {
        int low = Math.min(heights[left], heights[right]);   //@ measure
        best = Math.max(best, (right - left) * low);         //@ measure
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostWater(const vector<int>& heights) {
  int best = 0, n = heights.size();
  for (int left = 0; left < n; left++) {
    for (int right = left + 1; right < n; right++) {
      int low = min(heights[left], heights[right]);          //@ measure
      best = max(best, (right - left) * low);                //@ measure
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'each-as-the-lower',
      name: 'Let each wall be the lower one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the places by height takes the most time. After that each wall needs two subtractions. The sorted list of places is extra memory.',
      idea: [
        'In every pair one wall is the lower one and decides how high the water stands. So ask of each wall: if you are the lower one, which partner is best? It has to be at least as high, and then only the distance counts.',
        'Go through the walls from the highest to the lowest. All walls that came before are high enough. The farthest of them is either the leftmost or the rightmost, so these two places are all you have to remember.',
      ],
      right: 'In the best pair the lower wall comes later in this order, and its partner has been seen by then. The wall is measured against the farthest one seen, which is at least as far away as that partner. So the amount found for it cannot be smaller than the best.',
      use: 'When several walls of the row are asked about one by one, or as a way to see why the lower wall is all that matters.',
      views: { heights: { type: 'row', label: 'heights', bars: true }, order: { type: 'row', label: 'places, highest wall first', index: false } },
      *steps({ heights }) {
        const order = places(heights.length).sort((a, b) => heights[b] - heights[a])
        let left = order[0], right = order[0], best = 0
        yield { at: 'sort', say: `Sort the places by height. Wall ${left} with height ${heights[left]} comes first and has no higher partner yet.`, vars: { left, right, best }, heights: { cells: heights, tone: { now: [left] } }, order: { cells: order, tone: { now: [0] } } }
        for (let n = 1; n < order.length; n++) {
          const wall = order[n], far = Math.max(wall - left, right - wall), partner = wall - left >= right - wall ? left : right
          const water = far * heights[wall], more = water > best
          best = Math.max(best, water)
          yield { at: 'measure', say: `Wall ${wall}, height ${heights[wall]}, as the lower one. Of the higher ones, wall ${partner} is the farthest: ${far} · ${heights[wall]} = ${water}${more ? ', the most so far.' : '.'}`, vars: { wall, left, right, best }, heights: { cells: heights, at: { wall }, span: { water: [Math.min(wall, partner), Math.max(wall, partner), 'pair', [0, heights[wall]]] }, tone: { kept: order.slice(0, n), now: [wall], [more ? 'good' : 'pair']: [partner] } }, order: { cells: order, tone: { kept: places(n), now: [n] } } }
          if (wall < left || wall > right) {
            left = Math.min(left, wall)
            right = Math.max(right, wall)
            yield { at: 'widen', say: `Wall ${wall} stands farther out than all seen before. Remember it: the outermost are now ${left} and ${right}.`, vars: { wall, left, right, best }, heights: { cells: heights, at: { left, right }, tone: { kept: order.slice(0, n + 1), now: [wall] } }, order: { cells: order, tone: { kept: places(n + 1) } } }
          }
        }
        yield { at: 'end', say: `Each wall was the lower one once. The most water is ${best}.`, vars: { left, right, best }, heights: { cells: heights }, order: { cells: order } }
        return best
      },
      code: {
        python: `
def most_water(heights):
    order = sorted(range(len(heights)), key=lambda i: -heights[i])   #@ sort
    left = right = order[0]                                          #@ sort
    best = 0
    for wall in order[1:]:
        far = max(wall - left, right - wall)                         #@ measure
        best = max(best, far * heights[wall])                        #@ measure
        left = min(left, wall)                                       #@ widen
        right = max(right, wall)                                     #@ widen
    return best                                                      #@ end
`,
        js: `
function mostWater(heights) {
  const order = heights.map((_, i) => i);
  order.sort((a, b) => heights[b] - heights[a]);         //@ sort
  let left = order[0], right = order[0], best = 0;       //@ sort
  for (const wall of order) {
    const far = Math.max(wall - left, right - wall);     //@ measure
    best = Math.max(best, far * heights[wall]);          //@ measure
    left = Math.min(left, wall);                         //@ widen
    right = Math.max(right, wall);                       //@ widen
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostWater(int[] heights) {
    Integer[] order = new Integer[heights.length];
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> Integer.compare(heights[b], heights[a]));   //@ sort
    int left = order[0], right = order[0], best = 0;                         //@ sort
    for (int wall : order) {
      int far = Math.max(wall - left, right - wall);                         //@ measure
      best = Math.max(best, far * heights[wall]);                            //@ measure
      left = Math.min(left, wall);                                           //@ widen
      right = Math.max(right, wall);                                         //@ widen
    }
    return best;                                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int mostWater(const vector<int>& heights) {
  vector<int> order(heights.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(),
       [&](int a, int b) { return heights[a] > heights[b]; });   //@ sort
  int left = order[0], right = order[0], best = 0;               //@ sort
  for (int wall : order) {
    int far = max(wall - left, right - wall);                    //@ measure
    best = max(best, far * heights[wall]);                       //@ measure
    left = min(left, wall);                                      //@ widen
    right = max(right, wall);                                    //@ widen
  }
  return best;                                                   //@ end
}
`,
      },
    },
    {
      id: 'close-in',
      name: 'Close in, the lower wall goes',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each measurement takes one wall out of the game, so there are n − 1 of them. Two places and the best amount are all that is stored.',
      idea: [
        'Start with the two outermost walls. No pair is wider. Measure the water.',
        'Now take the lower of the two out and put its next neighbour towards the middle in its place. Measure again, and go on until the two meet. If both are of the same height, it does not matter which one goes.',
      ],
      right: 'Say the left wall is the lower one. All its partners that are still in the game stand closer than the present one, and the water with them can never rise above the left wall itself. So none of these pairs holds more than the one just measured, and the wall can go without losing anything.',
      use: 'The one to write: shortest, fastest, and no extra memory.',
      views: { heights: { type: 'row', label: 'heights', bars: true } },
      *steps({ heights }) {
        let left = 0, right = heights.length - 1, best = 0
        const out = () => places(heights.length).filter((i) => i < left || i > right)
        yield { at: 'start', say: `Begin with the outermost walls, ${heights[left]} and ${heights[right]}. No other pair is as wide.`, vars: { left, right, best }, heights: { cells: heights, at: { left, right }, tone: { pair: [left, right] } } }
        while (left < right) {
          const a = heights[left], b = heights[right], wide = right - left, low = Math.min(a, b), water = wide * low, more = water > best
          best = Math.max(best, water)
          const goes = a <= b ? 'left' : 'right'
          const why = a === b ? `Both are ${a} high, so either may go.` : `${low} is the lower wall. No closer partner lets it hold more, so it goes.`
          yield { at: ['measure', goes], say: `${wide} · ${low} = ${water}${more ? ', the most so far' : ''}. ${why}`, vars: { left, right, water, best }, heights: { cells: heights, at: { left, right }, span: { water: [left, right, 'pair', [0, low]] }, tone: { gone: out(), [more ? 'good' : 'pair']: [left, right], bad: [goes === 'left' ? left : right] } } }
          if (goes === 'left') left++
          else right--
        }
        yield { at: 'end', say: `The two have met, so no pair is left. The most water is ${best}.`, vars: { left, right, best }, heights: { cells: heights, tone: { gone: places(heights.length) } } }
        return best
      },
      code: {
        python: `
def most_water(heights):
    left, right = 0, len(heights) - 1                 #@ start
    best = 0                                          #@ start
    while left < right:
        low = min(heights[left], heights[right])      #@ measure
        best = max(best, (right - left) * low)        #@ measure
        if heights[left] <= heights[right]:
            left += 1                                 #@ left
        else:
            right -= 1                                #@ right
    return best                                       #@ end
`,
        js: `
function mostWater(heights) {
  let left = 0, right = heights.length - 1, best = 0;     //@ start
  while (left < right) {
    const low = Math.min(heights[left], heights[right]);  //@ measure
    best = Math.max(best, (right - left) * low);          //@ measure
    if (heights[left] <= heights[right]) left++;          //@ left
    else right--;                                         //@ right
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int mostWater(int[] heights) {
    int left = 0, right = heights.length - 1, best = 0;   //@ start
    while (left < right) {
      int low = Math.min(heights[left], heights[right]);  //@ measure
      best = Math.max(best, (right - left) * low);        //@ measure
      if (heights[left] <= heights[right]) left++;        //@ left
      else right--;                                       //@ right
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostWater(const vector<int>& heights) {
  int left = 0, right = (int)heights.size() - 1, best = 0;  //@ start
  while (left < right) {
    int low = min(heights[left], heights[right]);           //@ measure
    best = max(best, (right - left) * low);                 //@ measure
    if (heights[left] <= heights[right]) left++;            //@ left
    else right--;                                           //@ right
  }
  return best;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the two highest walls',
      js: `
function mostWater(heights) {
  const order = heights.map((_, i) => i).sort((a, b) => heights[b] - heights[a]);
  return Math.abs(order[0] - order[1]) * heights[order[1]];
}
`,
    },
    {
      name: 'Moves the higher wall inwards',
      js: `
function mostWater(heights) {
  let left = 0, right = heights.length - 1, best = 0;
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(heights[left], heights[right]));
    if (heights[left] > heights[right]) left++;
    else right--;
  }
  return best;
}
`,
    },
    {
      name: 'Counts the walls, not the metres between them',
      js: `
function mostWater(heights) {
  let left = 0, right = heights.length - 1, best = 0;
  while (left < right) {
    best = Math.max(best, (right - left + 1) * Math.min(heights[left], heights[right]));
    if (heights[left] <= heights[right]) left++;
    else right--;
  }
  return best;
}
`,
    },
    {
      name: 'Gives up when the next pair is worse',
      js: `
function mostWater(heights) {
  let left = 0, right = heights.length - 1, best = 0;
  while (left < right) {
    const water = (right - left) * Math.min(heights[left], heights[right]);
    if (water < best) break;
    best = water;
    if (heights[left] <= heights[right]) left++;
    else right--;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going for height alone', text: 'The two highest walls may be neighbours. Distance counts just as much, so a lower pair that stands far apart can hold more.', wrong: 'Takes the two highest walls', shows: { heights: [4, 9, 9, 4] } },
    { title: 'Moving the wrong wall', text: 'If the higher wall moves, the lower one still sets the level and the pair gets narrower. Nothing can be won that way, and the partner that the higher wall needed is passed over.', wrong: 'Moves the higher wall inwards', shows: { heights: [1, 6, 6] } },
    { title: 'One metre too many', text: 'Walls at the places 1 and 5 are 4 metres apart. The width is `right - left`, without adding one, because the space between the walls is counted and not the walls.', wrong: 'Counts the walls, not the metres between them', shows: { heights: [5, 5] } },
    { title: 'Stopping at the first worse pair', text: 'On the way inwards the amount goes up and down. A bad pair may be followed by the best one, so go on until the two walls meet.', wrong: 'Gives up when the next pair is worse', shows: { heights: [5, 1, 30, 30, 5] } },
  ],
  questions: [
    { q: 'Why may the lower wall be thrown away?', a: 'Because it has already been measured with the farthest partner it can still get. Every other partner is closer, and the water cannot rise above the lower wall, whoever the partner is.' },
    { q: 'What if both walls are equally high?', a: 'Then either may go. A better pair with one of them would need a level above their height, and that is impossible. The best pair further inside uses neither of them.' },
    { q: 'Is this the same as the rain that stays between bars?', a: 'No. Here all other walls are taken away and two of them hold one body of water. With the rain all bars stay where they are, and every dip between them fills up on its own.' },
    { q: 'How do I return the walls and not the amount?', a: 'Whenever the best amount grows, store `left` and `right` next to it. Several pairs may hold the same amount, so ask which of them is wanted.' },
  ],
  related: ['rain-that-stays-between-the-bars', 'pair-sum-in-a-sorted-list'],
}
