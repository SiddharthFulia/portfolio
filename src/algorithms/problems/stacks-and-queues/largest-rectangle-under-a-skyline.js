const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const places = (a, b) => (a === b ? `place ${a}` : `places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)

export default {
  rank: 74,
  title: 'Largest rectangle under a skyline',
  also: ['largest rectangle in histogram', 'maximum area in a bar chart'],
  level: 'hard',
  sections: ['arrays', 'geometry'],
  tags: ['monotonic stack', 'stack', 'segment tree', 'divide and conquer'],
  topics: ['stacks', 'segment-trees', 'divide-conquer'],
  about: 'Houses of different height stand wall to wall. Find the area of the largest rectangle that fits on their fronts.',

  task: [
    'A street has houses standing wall to wall, each one metre wide. `heights` gives their heights from left to right. A rectangular poster is to hang on the fronts. It may cover several neighbouring houses and reaches down to the street, but it may not stick out above any roof behind it.',
    'Return the area of the largest poster that fits. The poster covers whole houses only. Without houses, or if all heights are 0, the answer is 0.',
  ],
  call: {
    name: 'largestRectangle',
    takes: { heights: { type: 'int[]', label: 'Heights of the houses', min: 0, max: 10000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [2, 5, 6, 3, 4, 1, 4] }, out: 12, why: 'Over the houses 5, 6, 3 and 4 a poster can be 3 high and 4 wide. On 5 and 6 alone it would be 5 high, but only 2 wide.' },
    { in: { heights: [1, 3, 4, 5] }, out: 9, why: 'The last three houses carry a poster of height 3. It ends where the street ends.' },
    { in: { heights: [2, 2, 2] }, out: 6, why: 'All three houses together. A house of the same height does not stop a poster.' },
  ],
  limits: [
    { is: '0 to 100,000 houses', so: 'There are about 5 billion ways to choose where a poster begins and ends.' },
    { is: 'Each height between 0 and 10,000', so: 'The area is at most 1,000,000,000 and fits into 32 bits.' },
  ],
  hints: [
    'Take the largest poster. If no roof touched its upper edge, it could be higher. So how many heights are worth a try?',
    'Fix a house and let the poster be as high as this house. How far does it reach to the left and to the right?',
    'Walk from left to right. Which houses can still carry a poster that goes on, and what does a lower house do to the higher ones before it?',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'heights' } },
    *steps({ heights }) {
      const draw = (say, tone = {}, span = {}, vars = {}) => ({ say, vars, heights: { cells: heights, tone, span } })
      yield draw('Seven houses, wall to wall, each one metre wide. The numbers are their heights.')
      yield draw('A poster on the highest house alone is 6 high and 1 wide. Its area is 6.', { now: [2] }, { poster: [2, 2, 'good', [0, 6]] })
      yield draw('Over two houses it can only be as high as the lower one. On 5 and 6 that makes 5 · 2 = 10.', { now: [1, 2] }, { poster: [1, 2, 'good', [0, 5]] })
      yield draw('A poster of height 4 over these four houses does not fit. It would stick out above the 3.', { pair: [1, 2, 4], bad: [3] }, { poster: [1, 4, 'bad', [0, 4]] })
      yield draw('With height 3 it fits on all four of them: 3 · 4 = 12.', { pair: [1, 2, 3, 4] }, { poster: [1, 4, 'good', [0, 3]] })
      yield draw('One house further on each side, the lower houses would press it down to 2 or 1.', { pair: [1, 2, 3, 4], bad: [0, 5] }, { poster: [1, 4, 'good', [0, 3]] })
      yield draw('No poster is larger. The answer is the area, 12.', { pair: [1, 2, 3, 4] }, { poster: [1, 4, 'good', [0, 3]] }, { answer: 12 })
    },
  },
  cases: [
    { name: 'No houses', in: { heights: [] } },
    { name: 'One house', in: { heights: [7] } },
    { name: 'Only empty ground', in: { heights: [0, 0, 0] } },
    { name: 'Falling all the way', in: { heights: [6, 5, 4, 3, 2, 1] } },
    { name: 'A gap in the middle', in: { heights: [4, 4, 0, 4, 4, 4] } },
    { name: 'Low but wide', in: { heights: [2, 9, 2, 2, 2, 2, 2] } },
    { name: 'High but narrow', in: { heights: [1, 1, 30, 1, 1] } },
    { name: 'A valley', in: { heights: [6, 3, 1, 3, 6] } },
    { name: 'Equal heights with higher ones between', in: { heights: [3, 5, 3, 6, 3, 2] } },
    { name: 'The highest possible', in: { heights: [10000, 10000, 0, 9999] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ heights: r.ints(n, 0, n > 10 ? 10000 : r.pick([3, 6, 12])) }),
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => Math.floor((i * 10000) / n)) }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Try every beginning and every end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n beginnings with up to n ends each, that is n · (n + 1) / 2 posters. The lowest roof is carried along, so each of them costs one step.',
      idea: 'Choose the first house of the poster and add one house after the other on the right. The poster can be as high as the lowest house so far. Work out the area after each house and remember the largest.',
      right: 'Every poster has a first and a last house, and for this pair it is as high as it can be: as high as the lowest house between them. So each poster worth looking at comes up once.',
      use: 'For up to a few thousand houses, and to check the faster ways against.',
      views: { heights: { type: 'row', bars: true, label: 'heights' } },
      *steps({ heights }) {
        const n = heights.length
        let best = 0
        yield { at: 'begin', say: n ? 'No poster yet, the largest area is 0.' : 'There are no houses, so there is no poster.', vars: { best }, heights: { cells: heights } }
        for (let from = 0; from < n; from++) {
          let low = heights[from], top = 0, end = from, high = low
          for (let to = from; to < n; to++) {
            low = Math.min(low, heights[to])
            const area = low * (to - from + 1)
            if (area > top) { top = area; end = to; high = low }
          }
          const more = top > best
          best = Math.max(best, top)
          yield { at: ['first', 'add'], say: top ? `Posters that begin at place ${from}: the largest ends at place ${end}, ${high} high and ${end - from + 1} wide. Its area is ${top}${more ? ', the best so far.' : `, the best stays ${best}.`}` : `The house at place ${from} has height 0. No poster can begin here.`, vars: { best, from }, heights: { cells: heights, at: { from }, tone: { gone: range(0, from), pair: range(from, end + 1) }, span: top ? { poster: [from, end, more ? 'good' : 'now', [0, high]] } : {} } }
        }
        yield { at: 'end', say: `Every beginning is tried. The largest area is ${best}.`, vars: { best }, heights: { cells: heights } }
        return best
      },
      code: {
        python: `
def largest_rectangle(heights):
    best = 0                                     #@ begin
    for first in range(len(heights)):
        low = heights[first]                     #@ first
        for last in range(first, len(heights)):
            low = min(low, heights[last])        #@ add
            best = max(best, low * (last - first + 1))   #@ add
    return best                                  #@ end
`,
        js: `
function largestRectangle(heights) {
  let best = 0;                                  //@ begin
  for (let from = 0; from < heights.length; from++) {
    let low = heights[from];                     //@ first
    for (let to = from; to < heights.length; to++) {
      if (heights[to] < low) low = heights[to];  //@ add
      const area = low * (to - from + 1);        //@ add
      if (area > best) best = area;              //@ add
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int largestRectangle(int[] heights) {
    int best = 0;                                //@ begin
    for (int from = 0; from < heights.length; from++) {
      int low = heights[from];                   //@ first
      for (int to = from; to < heights.length; to++) {
        low = Math.min(low, heights[to]);        //@ add
        best = Math.max(best, low * (to - from + 1));   //@ add
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestRectangle(const vector<int>& heights) {
  int n = heights.size(), best = 0;              //@ begin
  for (int from = 0; from < n; from++) {
    int low = heights[from];                     //@ first
    for (int to = from; to < n; to++) {
      low = min(low, heights[to]);               //@ add
      best = max(best, low * (to - from + 1));   //@ add
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'split-at-the-lowest',
      name: 'Split at the lowest house',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each house is the lowest of its part exactly once, so there are n parts. Finding the lowest house of a part takes log n steps with a segment tree.',
      idea: [
        'Look at the lowest house of the whole street. A poster of its height fits on all houses. Every other poster either contains this house, and then it is not higher and not wider, or it lies completely on one side of it.',
        'So write down that one area and go on with the part on the left and the part on the right in the same way.',
        'The lowest house of a part has to be found quickly. A segment tree knows the lowest house for pieces of 2, 4, 8 and more neighbours, and every part can be put together from a few such pieces.',
      ],
      right: 'For each part all posters inside it are covered: those that contain its lowest house by the one area that is worked out, the others because they lie in the left or the right part, where the same holds. An empty part has no posters at all.',
      use: 'When questions about the lowest value of a part come up anyway. It also shows well why only one height per house matters.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, todo: { type: 'stack', label: 'parts still to do' } },
      *steps({ heights }) {
        const n = heights.length, todo = n ? [[0, n]] : [], done = []
        let best = 0
        const names = () => todo.map(([a, b]) => (b - a === 1 ? `${a}` : `${a}-${b - 1}`))
        yield { at: 'build', say: n ? `Build the tree over ${n === 1 ? 'the only house' : `all ${n} houses`}. The first part is the whole street.` : 'There are no houses, so there is nothing to do.', vars: { best }, heights: { cells: heights }, todo: { cells: names() } }
        while (todo.length) {
          const [from, to] = todo.pop()
          let low = from
          for (let i = from; i < to; i++) if (heights[i] < heights[low]) low = i
          const area = heights[low] * (to - from), more = area > best, tone = { gone: [...range(0, from), ...range(to, n)], [more ? 'good' : 'pair']: range(from, to), now: [low] }
          best = Math.max(best, area)
          yield { at: 'area', say: `${places(from, to - 1).replace('p', 'P')}: ${to - from === 1 ? 'one house of height' : 'the lowest house has height'} ${heights[low]}. ${heights[low]} · ${to - from} = ${area}${more ? ' is the best so far.' : `, the best stays ${best}.`}`, vars: { best, from, to: to - 1, low }, heights: { cells: heights, at: { low }, tone, span: { part: [from, to - 1] } }, todo: { cells: names() } }
          const left = low > from, right = low + 1 < to, before = todo.length
          if (left) todo.push([from, low])
          if (right) todo.push([low + 1, to])
          done.push(low)
          if (left || right) yield { at: 'split', say: `All other posters in this part leave out place ${low}. So ${[left && places(from, low - 1), right && places(low + 1, to - 1)].filter(Boolean).join(' and ')} ${to - from > 2 ? 'are' : 'is'} still to do.`, vars: { best, from, to: to - 1, low }, heights: { cells: heights, tone: { gone: [...tone.gone, low] }, span: { ...(left && { left: [from, low - 1] }), ...(right && { right: [low + 1, to - 1] }) } }, todo: { cells: names(), tone: { now: range(before, todo.length) } } }
        }
        yield { at: 'end', say: n ? `No part is left. Each house was the lowest once, and the largest area is ${best}.` : 'The answer is 0.', vars: { best }, heights: { cells: heights }, todo: { cells: [] } }
        return best
      },
      code: {
        python: `
def largest_rectangle(heights):
    n = len(heights)
    lower = lambda a, b: a if heights[a] <= heights[b] else b
    tree = [0] * n + list(range(n))              #@ build
    for v in range(n - 1, 0, -1):                #@ build
        tree[v] = lower(tree[2 * v], tree[2 * v + 1])   #@ build

    def lowest(start, end):
        low = start
        a, b = start + n, end + n
        while a < b:
            if a & 1:
                low = lower(low, tree[a])
                a += 1
            if b & 1:
                b -= 1
                low = lower(low, tree[b])
            a, b = a // 2, b // 2
        return low

    best = 0
    todo = [(0, n)]                              #@ build
    while todo:
        start, end = todo.pop()                  #@ area
        if start == end:
            continue
        low = lowest(start, end)                 #@ area
        best = max(best, heights[low] * (end - start))   #@ area
        todo.append((start, low))                #@ split
        todo.append((low + 1, end))              #@ split
    return best                                  #@ end
`,
        js: `
function largestRectangle(heights) {
  const n = heights.length;
  const lower = (a, b) => (heights[a] <= heights[b] ? a : b);
  const tree = Array(2 * n).fill(0);             //@ build
  for (let i = 0; i < n; i++) tree[n + i] = i;   //@ build
  for (let v = n - 1; v > 0; v--) {              //@ build
    tree[v] = lower(tree[2 * v], tree[2 * v + 1]);   //@ build
  }
  const lowest = (from, to) => {
    let low = from;
    for (let a = from + n, b = to + n; a < b; a >>= 1, b >>= 1) {
      if (a & 1) low = lower(low, tree[a++]);
      if (b & 1) low = lower(low, tree[--b]);
    }
    return low;
  };

  let best = 0;
  const todo = [[0, n]];                         //@ build
  while (todo.length) {
    const [from, to] = todo.pop();               //@ area
    if (from === to) continue;
    const low = lowest(from, to);                //@ area
    best = Math.max(best, heights[low] * (to - from));   //@ area
    todo.push([from, low], [low + 1, to]);       //@ split
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] heights, tree;

  static int lower(int a, int b) {
    return heights[a] <= heights[b] ? a : b;
  }

  static int lowest(int from, int to) {
    int n = heights.length, low = from;
    for (int a = from + n, b = to + n; a < b; a /= 2, b /= 2) {
      if (a % 2 == 1) low = lower(low, tree[a++]);
      if (b % 2 == 1) low = lower(low, tree[--b]);
    }
    return low;
  }

  static int largestRectangle(int[] given) {
    heights = given;
    int n = heights.length, best = 0;
    tree = new int[2 * n];                       //@ build
    for (int i = 0; i < n; i++) tree[n + i] = i; //@ build
    for (int v = n - 1; v > 0; v--) {            //@ build
      tree[v] = lower(tree[2 * v], tree[2 * v + 1]);   //@ build
    }
    Deque<int[]> todo = new ArrayDeque<>();      //@ build
    todo.push(new int[]{0, n});                  //@ build
    while (!todo.isEmpty()) {
      int[] part = todo.pop();                   //@ area
      int from = part[0], to = part[1];          //@ area
      if (from == to) continue;
      int low = lowest(from, to);                //@ area
      best = Math.max(best, heights[low] * (to - from));   //@ area
      todo.push(new int[]{from, low});           //@ split
      todo.push(new int[]{low + 1, to});         //@ split
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int largestRectangle(const vector<int>& heights) {
  int n = heights.size(), best = 0;
  auto lower = [&](int a, int b) { return heights[a] <= heights[b] ? a : b; };
  vector<int> tree(2 * n);                       //@ build
  for (int i = 0; i < n; i++) tree[n + i] = i;   //@ build
  for (int v = n - 1; v > 0; v--) {              //@ build
    tree[v] = lower(tree[2 * v], tree[2 * v + 1]);   //@ build
  }
  auto lowest = [&](int from, int to) {
    int low = from;
    for (int a = from + n, b = to + n; a < b; a /= 2, b /= 2) {
      if (a % 2) low = lower(low, tree[a++]);
      if (b % 2) low = lower(low, tree[--b]);
    }
    return low;
  };

  vector<pair<int, int>> todo = {{0, n}};        //@ build
  while (!todo.empty()) {
    auto [from, to] = todo.back();               //@ area
    todo.pop_back();                             //@ area
    if (from == to) continue;
    int low = lowest(from, to);                  //@ area
    best = max(best, heights[low] * (to - from));   //@ area
    todo.push_back({from, low});                 //@ split
    todo.push_back({low + 1, to});               //@ split
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'stack-of-rising-houses',
      name: 'Keep the rising houses on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each house goes onto the stack once and is taken off at most once. Its area is worked out in one step at that moment.',
      idea: [
        'For each house we want the poster of exactly its height, as wide as possible. It ends at the first lower house on the left and at the first lower house on the right.',
        'Keep on a stack the houses whose poster can still go on to the right. A new house stops all that are higher. They lie on top, so take them off one by one.',
        'When a house is taken off, both ends are known: the new house is the first lower one on the right, and what lies below it on the stack is the first lower one on the left. At the end of the street all remaining posters end too, as if a house of height 0 came.',
      ],
      right: 'The heights on the stack never fall from bottom to top, since everything higher is taken off before a house is put on. So between a house and the one below it on the stack there were only higher houses, and those carry the poster as well. Of several equal houses the lowest on the stack gets the full width, and one is enough. The largest poster is as high as one of its houses, otherwise it could grow, so it is among the areas that are tried.',
      use: 'The way to know. It is also the main part when you look for the largest rectangle of ones in a grid, row by row.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, rising: { type: 'stack', label: 'houses whose poster can go on' } },
      *steps({ heights }) {
        const n = heights.length, rising = []
        let best = 0
        const draw = (at, say, i, more = {}, top) => ({ at, say, vars: { best, ...(i <= n && { i }) }, heights: { cells: heights, at: i < n ? { i } : {}, ...more }, rising: { cells: rising.map((k) => heights[k]), tone: top && rising.length ? { [top]: [rising.length - 1] } : {} } })
        yield draw('begin', n ? 'The stack is empty and the largest area is 0.' : 'There are no houses, so the loop finds nothing to do.', n + 1)
        for (let i = 0; i <= n; i++) {
          const h = i < n ? heights[i] : 0
          if (i === n && n) yield draw('finish', 'The street ends. Go on as if a house of height 0 came: every poster that is still open ends here.', i, { tone: { pair: [...rising] } })
          while (rising.length && heights[rising.at(-1)] > h) {
            const height = heights[rising.at(-1)], left = rising.length > 1 ? rising.at(-2) + 1 : 0, area = height * (i - left), more = area > best
            best = Math.max(best, area)
            yield draw('close', `${i < n ? `${h} is lower and ends the poster of height ${height}` : `The poster of height ${height} ends`}. ${left ? `On the left it begins right behind the ${heights[left - 1]} at place ${left - 1}` : 'Nothing lies below it, so it begins at place 0'}: ${height} · ${i - left} = ${area}${more ? ', the best so far.' : `. The best stays ${best}.`}`, i, { tone: { pair: range(left, i), ...(i < n && { now: [i] }) }, span: { poster: [left, i - 1, more ? 'good' : 'now', [0, height]] } }, more ? 'good' : 'pair')
            rising.pop()
          }
          if (i === n) break
          const before = rising.length ? heights[rising.at(-1)] : null
          rising.push(i)
          yield draw('open', before === null ? `${i ? 'No lower house is left on the stack' : 'This is the first house'}, so a poster of height ${h} begins at place 0. Put ${h} on the stack.` : `The ${before} on top is ${before === h ? 'as high as this house' : `lower than ${h}`}, so its poster goes on. Put ${h} on the stack.`, i, { tone: { now: [i] } }, 'now')
        }
        yield draw('end', n ? `Every house has been taken off or is 0. The largest area is ${best}.` : 'The answer is 0.', n + 1)
        return best
      },
      code: {
        python: `
def largest_rectangle(heights):
    rising = []                                  #@ begin
    best = 0                                     #@ begin
    for i, h in enumerate(heights + [0]):        #@ finish
        while rising and heights[rising[-1]] > h:   #@ close
            height = heights[rising.pop()]       #@ close
            left = rising[-1] + 1 if rising else 0   #@ close
            best = max(best, height * (i - left))   #@ close
        rising.append(i)                         #@ open
    return best                                  #@ end
`,
        js: `
function largestRectangle(heights) {
  const rising = [];                             //@ begin
  let best = 0;                                  //@ begin
  for (let i = 0; i <= heights.length; i++) {
    const h = i < heights.length ? heights[i] : 0;   //@ finish
    while (rising.length && heights[rising.at(-1)] > h) {   //@ close
      const height = heights[rising.pop()];      //@ close
      const left = rising.length ? rising.at(-1) + 1 : 0;   //@ close
      best = Math.max(best, height * (i - left));   //@ close
    }
    rising.push(i);                              //@ open
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestRectangle(int[] heights) {
    Deque<Integer> rising = new ArrayDeque<>();  //@ begin
    int best = 0;                                //@ begin
    for (int i = 0; i <= heights.length; i++) {
      int h = i < heights.length ? heights[i] : 0;   //@ finish
      while (!rising.isEmpty() && heights[rising.peek()] > h) {   //@ close
        int height = heights[rising.pop()];      //@ close
        int left = rising.isEmpty() ? 0 : rising.peek() + 1;   //@ close
        best = Math.max(best, height * (i - left));   //@ close
      }
      rising.push(i);                            //@ open
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestRectangle(const vector<int>& heights) {
  int n = heights.size(), best = 0;              //@ begin
  vector<int> rising;                            //@ begin
  for (int i = 0; i <= n; i++) {
    int h = i < n ? heights[i] : 0;              //@ finish
    while (!rising.empty() && heights[rising.back()] > h) {   //@ close
      int height = heights[rising.back()];       //@ close
      rising.pop_back();                         //@ close
      int left = rising.empty() ? 0 : rising.back() + 1;   //@ close
      best = max(best, height * (i - left));     //@ close
    }
    rising.push_back(i);                         //@ open
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a poster reach only to the right of its house',
      js: `
function largestRectangle(heights) {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    let j = i;
    while (j < heights.length && heights[j] >= heights[i]) j++;
    best = Math.max(best, heights[i] * (j - i));
  }
  return best;
}
`,
    },
    {
      name: 'Looks only at the two outer houses',
      js: `
function largestRectangle(heights) {
  let best = 0;
  for (let i = 0; i < heights.length; i++)
    for (let j = i; j < heights.length; j++) best = Math.max(best, Math.min(heights[i], heights[j]) * (j - i + 1));
  return best;
}
`,
    },
    {
      name: 'Forgets the houses that are still on the stack',
      js: `
function largestRectangle(heights) {
  const rising = [];
  let best = 0;
  heights.forEach((h, i) => {
    while (rising.length && heights[rising.at(-1)] > h) {
      const height = heights[rising.pop()], left = rising.length ? rising.at(-1) + 1 : 0;
      best = Math.max(best, height * (i - left));
    }
    rising.push(i);
  });
  return best;
}
`,
    },
    {
      name: 'Lets a house of equal height end the poster',
      js: `
function largestRectangle(heights) {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    let a = i, b = i;
    while (a > 0 && heights[a - 1] > heights[i]) a--;
    while (b + 1 < heights.length && heights[b + 1] > heights[i]) b++;
    best = Math.max(best, heights[i] * (b - a + 1));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring the width from the place of the house', text: 'A house that is taken off the stack also covers the higher houses before it, which were taken off earlier. The poster begins right after the house that now lies on top, not at its own place.', wrong: 'Lets a poster reach only to the right of its house', shows: { heights: [4, 5, 3] } },
    { title: 'Forgetting the end of the street', text: 'If the heights only rise, nothing is ever taken off during the walk. The remaining houses have to be worked out too. The shortest way is to add a house of height 0.', wrong: 'Forgets the houses that are still on the stack', shows: { heights: [1, 2, 3] } },
    { title: 'Mixing it up with filling water between two walls', text: 'There only the two outer heights count. Here a single low house in between presses the whole poster down.', wrong: 'Looks only at the two outer houses', shows: { heights: [5, 1, 5] } },
    { title: 'Stopping at a house of the same height', text: 'An equal house carries the poster just as well. Only a lower one ends it.', wrong: 'Lets a house of equal height end the poster', shows: { heights: [3, 3] } },
    { title: 'Trying the highest or the lowest house only', text: 'The best height is often neither. In the first example it is the 3, the third lowest of seven houses.' },
  ],
  questions: [
    { q: 'How do I get the poster itself and not only its area?', a: 'Remember `left`, `i - 1` and the height whenever the best area grows. These are the first house, the last house and the upper edge.' },
    { q: 'What has this to do with the next larger number?', a: 'It is the same stack the other way round. There a larger number ends the wait of the smaller ones, here a lower house ends the posters of the higher ones. In addition the stack tells where the next lower house on the left stands.' },
    { q: 'How does it find the largest rectangle of ones in a grid?', a: 'Go through the grid row by row and write down for each column how many ones stand above each other, ending in this row. That is a street of houses. The largest rectangle over all rows is the answer, in time that grows only with the number of cells.' },
    { q: 'Do I need the house of height 0 at the end?', a: 'No, but without it the same lines have to stand a second time after the loop. The extra house is a common trick to save that.' },
    { q: 'What if the houses are not equally wide?', a: 'Keep the position of each left wall. The width is then the difference of two positions instead of two places. Nothing else changes.' },
  ],
  related: ['next-larger-value-to-the-right'],
}
