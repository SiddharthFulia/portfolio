const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const BILLION = 1000000000
const SIZE = 200000
const wide = (r, n) => r.ints(n, 1, BILLION)

// The chart drawn with its real widths: one column for each unit, the highest level on top. `foils` are [first bar, last bar, height, name].
function chart(widths, heights, foils, tone = {}) {
  const top = Math.max(1, ...heights), bar = widths.flatMap((w, i) => Array(w).fill(i)), marks = {}
  const rows = range(0, top).map((row) => bar.map((i) => {
    const level = top - row
    const on = foils.findLast(([a, b, h]) => a <= i && i <= b && level <= h)
    return on ? on[3] : ''
  }))
  const sky = range(0, top).flatMap((row) => bar.flatMap((i, c) => (top - row > heights[i] ? [[row, c]] : [])))
  for (const [name, list] of Object.entries(tone)) marks[name] = list.flatMap(([a, b, h]) => range(0, top).flatMap((row) => bar.flatMap((i, c) => (a <= i && i <= b && top - row <= h ? [[row, c]] : []))))
  const taken = new Set(Object.values(marks).flat().map(String))
  return { rows, left: range(0, top).map((row) => `${top - row}`), tone: { ...marks, gone: sky.filter((cell) => !taken.has(String(cell))) } }
}

export default {
  rank: 10013,
  title: 'Fewest rectangles that cover a bar chart',
  also: ['cover a histogram with overlapping rectangles', 'fewest sheets to cover a skyline', 'posters on a row of houses', 'equal heights with nothing lower between'],
  level: 'medium',
  sections: ['greedy'],
  parts: { 'stacks-and-queues': 'next-larger' },
  tags: ['monotonic stack', 'stack', 'greedy'],
  topics: ['stacks'],
  about: 'A bar chart is stuck on a window with coloured foil. The pieces may overlap but must not stick out. How many do you need?',

  task: [
    'You want to stick a bar chart on a window. The bars stand side by side on one line, without gaps. Bar `i` is `widths[i]` wide and `heights[i]` high, and a height of 0 means that the window stays free there.',
    'You cut **rectangles** out of coloured foil, in any size, and stick them on upright, so that their sides run level and straight up. They may overlap as much as you like. But together they must cover exactly the bars: nothing of a bar stays free, and no foil sticks out.',
    'Return the smallest number of rectangles that is enough.',
  ],
  call: {
    name: 'fewestRectangles',
    takes: {
      widths: { type: 'int[]', label: 'Widths of the bars', min: 1, max: BILLION, least: 1, upTo: SIZE, most: 8 },
      heights: { type: 'int[]', label: 'Heights of the bars', min: 0, max: BILLION, least: 1, upTo: SIZE, most: 8 },
    },
    gives: 'int',
    valid: ({ widths, heights }) => (widths.length === heights.length ? undefined : 'Every bar has a width and a height, so both lists need the same length.'),
  },
  examples: [
    { in: { widths: [1, 2, 1, 1, 2, 1, 2], heights: [3, 5, 3, 1, 3, 4, 4] }, out: 5, why: 'One rectangle of height 3 covers the first three bars, and one of height 5 the rest of the second. One of height 1 runs across everything. On the right one of height 3 and one of height 4 are needed.' },
    { in: { widths: [4, 1, 4], heights: [6, 0, 6] }, out: 2, why: 'Between the two bars the window has to stay free, so one piece can\'t cover both.' },
    { in: { widths: [3, 2], heights: [7, 2] }, out: 2, why: 'One rectangle for the first bar, one for the second. The second one may run across both.' },
  ],
  limits: [
    { is: '1 to 200,000 bars', so: 'If every bar looks at all the others, that makes 20 billion steps or more.' },
    { is: 'Each width between 1 and 1,000,000,000', so: 'All widths together do not fit into 32 bits. Do you need them at all?' },
    { is: 'Each height between 0 and 1,000,000,000', so: 'Going up level by level is not possible. Only the heights that occur can matter.' },
  ],
  hints: [
    'With one rectangle for each bar it always works. When can you save one of them?',
    'Look at the top edge of a bar. What do you know about the height of the piece that covers it? Which other bars can the same piece finish?',
    'Two bars of the same height can share a piece if nothing between them is lower. Walk from left to right: which heights from before can still be shared, and which ones are cut off by the new bar?',
  ],
  asks: {
    views: { chart: { type: 'grid', look: 'map', label: 'the chart with its real widths' } },
    *steps({ widths, heights }) {
      const draw = (say, foils, tone) => ({ say, chart: chart(widths, heights, foils, tone) })
      yield draw('Seven bars of different widths and heights. All of it has to be covered with foil.', [])
      yield draw('This piece is not allowed. It sticks out over the low bar in the middle.', [], { bad: [[2, 4, 3]] })
      yield draw('This one is fine. It covers the first and the third bar and the lower part of the second.', [[0, 2, 3, 'a']], { good: [[0, 2, 3]] })
      yield draw('The top of the second bar is still free. Piece b may lie over a.', [[0, 2, 3, 'a'], [1, 1, 5, 'b']], { kept: [[0, 2, 3]], good: [[1, 1, 5]] })
      yield draw('Piece c covers the low bar. It may run as far as it likes, as long as it stays inside.', [[0, 6, 1, 'c'], [0, 2, 3, 'a'], [1, 1, 5, 'b']], { kept: [[0, 2, 3], [1, 1, 5]], good: [[3, 3, 1]] })
      yield draw('On the right d has height 3 and e height 4. That makes 5 pieces, and fewer are not enough. Return 5.', [[0, 6, 1, 'c'], [0, 2, 3, 'a'], [1, 1, 5, 'b'], [4, 6, 3, 'd'], [5, 6, 4, 'e']], { good: [[0, 6, 1], [0, 2, 3], [1, 1, 5], [4, 6, 3], [5, 6, 4]] })
    },
  },
  hidden: [
    { name: 'A free window', in: { widths: [5], heights: [0] }, breaks: 'Counting a bar of height 0. There is nothing to cover, so no foil is needed.', catches: ['Cuts a piece for free places'] },
    { name: 'Two free places', in: { widths: [1, 1, 2, 1, 1], heights: [4, 0, 4, 0, 4] }, breaks: 'Jumping over the free places. The three bars have the same height, but a piece across would cover the window in between.', catches: ['Jumps over free places', 'Counts each height once', 'Cuts a piece for free places'] },
    { name: 'One wide, one narrow', in: { widths: [1, 9, 3], heights: [6, 6, 6] }, breaks: 'Treating bars of other widths as different. Three bars of the same height side by side are one single rectangle.', catches: ['Shares only between equal widths'] },
    { name: 'Stairs going down', in: { widths: [1, 1, 1, 1], heights: [8, 6, 5, 2] }, breaks: 'Counting only where the chart goes up. Each of these four heights needs a piece of its own.', catches: ['Counts the steps up'] },
    { name: 'A valley between equals', in: { widths: [2, 1, 1, 1, 2], heights: [5, 7, 2, 7, 5] }, breaks: 'Saving a piece for every height that was there before. Between the two 5 and between the two 7 lies a bar of height 2.', catches: ['Counts each height once'] },
    { name: 'Towers between equals', in: { widths: [1, 1, 1, 1, 1], heights: [2, 6, 2, 7, 2] }, breaks: 'Comparing a bar only with the one next to it. The three bars of height 2 share one piece that runs behind the towers.', catches: ['Looks only at the next bar'] },
    { name: 'Largest size, by chance', size: SIZE, make: 'random', breaks: 'Each of the small slips. With only a few different heights, equal ones with and without a valley in between are everywhere.', catches: ['Counts each height once', 'Looks only at the next bar', 'Counts the steps up', 'Shares only between equal widths', 'Cuts a piece for free places', 'Jumps over free places'] },
    { name: 'Largest size, stairs going up', size: SIZE, make: 'worst', want: ({ heights }) => heights.length, breaks: 'Searching the lowest bar of what is left again and again. Only one bar is finished each time, and there are 200,000.', catches: ['peel-from-the-ground'] },
    { name: 'Largest size, every second one a tower', size: SIZE, make: (r, n) => ({ widths: wide(r, n), heights: range(0, n).map((i) => (i % 2 ? BILLION : 1)) }), want: ({ heights }) => 1 + (heights.length >> 1), breaks: 'Looking only at the bar next door. All the low bars share one piece, and each tower of a billion needs its own.', catches: ['Looks only at the next bar', 'Counts each height once'] },
    { name: 'Largest size, up and down again', size: SIZE, make: (r, n) => ({ widths: wide(r, n), heights: range(0, n).map((i) => 1 + Math.min(i, n - 1 - i)) }), want: ({ heights }) => (heights.length + 1) >> 1, breaks: 'Walking over the chart for every pair of equal heights. Here every bar has a partner on the other side of the mountain.', catches: ['peel-from-the-ground', 'Looks only at the next bar'] },
  ],
  random(r, n = r.int(1, 8)) {
    return { widths: n > 8 ? wide(r, n) : r.ints(n, 1, 3), heights: n > 8 ? r.ints(n, 0, 6) : r.ints(n, r.pick([0, 1]), r.pick([2, 4, 6])) }
  },
  worst: (n) => ({ widths: Array(n).fill(BILLION), heights: range(1, n + 1) }),

  approaches: [
    {
      id: 'peel-from-the-ground',
      name: 'Lay one piece, then look at what is left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A piece costs a walk over its whole part of the chart. If each part is only one bar shorter than the one before, as on a stair of 200,000 bars, that is 20 billion steps for the walks.',
      idea: [
        'Begin at the ground and lay a piece that is as wide as possible. It reaches from end to end and is as high as the lowest bar allows.',
        'The lowest bars are finished with that. They cut the rest of the chart into parts that have nothing to do with each other, so go on in the same way with each part. A part whose lowest height is 0 needs no piece at the bottom.',
      ],
      right: 'The lowest bar of a part needs a piece that ends exactly at its height. No other piece is wasted by making it as wide as the whole part, because it stays below all the other bars. So each step uses one piece that is needed anyway and finishes as much as such a piece can.',
      use: 'When you want to see the pieces, or for a chart where the heights come in no order. Then the parts get short soon.',
      views: { bars: { type: 'row', bars: true, label: 'the bars', index: false } },
      *steps({ heights }) {
        const pieces = [[0, heights.length]], done = []
        let count = 0
        const draw = (at, say, span, tone = {}) => ({ at, say, vars: { count }, bars: { cells: heights, tone: { kept: [...done], ...tone }, span: span ? { part: span } : {} } })
        yield draw('begin', 'The whole chart is the first part.', [0, heights.length - 1])
        for (const [start, end] of pieces) {
          const low = Math.min(...heights.slice(start, end)), lowest = range(start, end).filter((i) => heights[i] === low), parts = []
          if (low > 0) count++
          let begin = start
          for (let i = start; i <= end; i++) { if (i === end || heights[i] === low) { if (begin < i) parts.push([begin, i]); begin = i + 1 } }
          pieces.push(...parts)
          done.push(...lowest)
          yield draw(['lowest', ...(low ? ['piece'] : []), 'cut', ...(parts.length ? ['part'] : [])], `${end - start === 1 ? 'A part of one bar' : `A part of ${end - start} bars`}. ${low ? `Lay a piece of height ${low}` : 'The lowest height is 0, so no piece'}. ${parts.length ? `What is higher falls into ${many(parts.length, 'part')}.` : 'Nothing higher is left.'}`, [start, end - 1], { now: lowest, pair: range(start, end).filter((i) => heights[i] !== low) })
        }
        yield draw('end', `No part is left. ${many(count, 'piece')} ${count === 1 ? 'covers' : 'cover'} the chart.`)
        return count
      },
      code: {
        python: `
def fewest_rectangles(widths, heights):
    count, parts = 0, [(0, len(heights))]              #@ begin
    for start, end in parts:
        low = min(heights[start:end])                  #@ lowest
        if low > 0:
            count += 1                                 #@ piece
        first = start
        for i in range(start, end + 1):                #@ cut
            if i == end or heights[i] == low:          #@ cut
                if first < i:
                    parts.append((first, i))           #@ part
                first = i + 1
    return count                                       #@ end
`,
        js: `
function fewestRectangles(widths, heights) {
  const parts = [[0, heights.length]];                 //@ begin
  let count = 0;                                       //@ begin
  for (const [start, end] of parts) {
    let low = heights[start];                          //@ lowest
    for (let i = start; i < end; i++) {                //@ lowest
      if (heights[i] < low) low = heights[i];          //@ lowest
    }
    if (low > 0) count++;                              //@ piece
    let first = start;
    for (let i = start; i <= end; i++) {               //@ cut
      if (i === end || heights[i] === low) {           //@ cut
        if (first < i) parts.push([first, i]);         //@ part
        first = i + 1;
      }
    }
  }
  return count;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestRectangles(int[] widths, int[] heights) {
    List<int[]> parts = new ArrayList<>();             //@ begin
    parts.add(new int[] {0, heights.length});          //@ begin
    int count = 0;                                     //@ begin
    for (int p = 0; p < parts.size(); p++) {
      int start = parts.get(p)[0], end = parts.get(p)[1];
      int low = heights[start];                        //@ lowest
      for (int i = start; i < end; i++) {              //@ lowest
        if (heights[i] < low) low = heights[i];        //@ lowest
      }
      if (low > 0) count++;                            //@ piece
      int first = start;
      for (int i = start; i <= end; i++) {             //@ cut
        if (i == end || heights[i] == low) {           //@ cut
          if (first < i) parts.add(new int[] {first, i});   //@ part
          first = i + 1;
        }
      }
    }
    return count;                                      //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int fewestRectangles(const vector<int>& widths, const vector<int>& heights) {
  vector<pair<int, int>> parts = {{0, (int)heights.size()}};   //@ begin
  int count = 0;                                       //@ begin
  for (size_t p = 0; p < parts.size(); p++) {
    auto [start, end] = parts[p];
    int low = heights[start];                          //@ lowest
    for (int i = start; i < end; i++) {                //@ lowest
      if (heights[i] < low) low = heights[i];          //@ lowest
    }
    if (low > 0) count++;                              //@ piece
    int first = start;
    for (int i = start; i <= end; i++) {               //@ cut
      if (i == end || heights[i] == low) {             //@ cut
        if (first < i) parts.push_back({first, i});    //@ part
        first = i + 1;
      }
    }
  }
  return count;                                        //@ end
}
`,
      },
    },
    {
      id: 'heights-on-a-stack',
      name: 'Keep the heights that can still be shared',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bar puts at most one height on the stack, and each height comes off once. For 200,000 bars that is at most 400,000 moves. The widths are never read.',
      idea: [
        'Every bar needs a piece that ends exactly at its top. So count one for each bar, except when a piece from before already ends at this height and can be made longer up to here.',
        'A piece can be made longer as long as no bar on the way is lower. So keep the heights of these pieces on a stack. A new bar cuts off all that are higher: take them off. What is left on top is at most as high as the bar.',
        'If the top is exactly as high, that piece grows and costs nothing. Otherwise a new piece begins, and its height goes on the stack. A bar of height 0 takes everything off and begins nothing.',
      ],
      right: 'The foil at the top edge of a bar can\'t be higher than the bar, or it would stick out, and can\'t be lower, or the edge would be free. So it ends exactly there. One piece can do that for two bars only if they have the same height and nothing between them is lower. The stack finds each such pair, so the count is the least possible. And it is enough: let each piece run from its first to its last bar, and everything is covered.',
      use: 'For every question about equal or larger values with nothing smaller in between. It works while the bars still arrive, one after the other.',
      views: { bars: { type: 'row', bars: true, label: 'the bars', index: false }, stack: { type: 'stack', label: 'heights that can still be shared' } },
      *steps({ heights }) {
        const stack = []
        let count = 0
        const draw = (at, say, tone = {}, top) => ({ at, say, vars: { count }, bars: { cells: heights, tone }, stack: { cells: stack.map(([h]) => h), tone: top ? { [top]: [stack.length - 1] } : {} } })
        yield draw('begin', 'No piece yet, and the stack is empty. Go from left to right.')
        for (let i = 0; i < heights.length; i++) {
          const height = heights[i], off = []
          while (stack.length && stack.at(-1)[0] > height) off.unshift(stack.pop()[0])
          const shared = height > 0 && stack.at(-1)?.[0] === height, partner = shared ? stack.at(-1)[1] : -1, fresh = height > 0 && !shared
          if (fresh) { count++; stack.push([height, i]) } else if (shared) stack.at(-1)[1] = i
          const cut = off.length ? `${off.join(' and ')} ${off.length === 1 ? 'is' : 'are'} cut off. ` : ''
          yield draw([...(off.length ? ['off'] : []), ...(fresh ? ['new'] : [])], `Height ${height}. ${cut}${shared ? 'A piece of this height is still on the stack and grows up to here. No new one.' : fresh ? `No piece ends at ${height}, so piece ${count} begins.` : 'Nothing to cover here.'}`, { now: [i], ...(shared ? { pair: [partner] } : {}) }, shared ? 'pair' : fresh ? 'now' : undefined)
        }
        yield draw('end', `All bars are covered. Return ${count}.`, { good: range(0, heights.length).filter((i) => heights[i]) })
        return count
      },
      code: {
        python: `
def fewest_rectangles(widths, heights):
    count, stack = 0, []                               #@ begin
    for height in heights:
        while stack and stack[-1] > height:            #@ off
            stack.pop()                                #@ off
        if height > 0 and (not stack or stack[-1] < height):
            count += 1                                 #@ new
            stack.append(height)                       #@ new
    return count                                       #@ end
`,
        js: `
function fewestRectangles(widths, heights) {
  const stack = [];                                    //@ begin
  let count = 0;                                       //@ begin
  for (const height of heights) {
    while (stack.length && stack.at(-1) > height) {    //@ off
      stack.pop();                                     //@ off
    }
    if (height > 0 && (!stack.length || stack.at(-1) < height)) {
      count++;                                         //@ new
      stack.push(height);                              //@ new
    }
  }
  return count;                                        //@ end
}
`,
        java: `
class Solution {
  static int fewestRectangles(int[] widths, int[] heights) {
    int[] stack = new int[heights.length];             //@ begin
    int size = 0, count = 0;                           //@ begin
    for (int height : heights) {
      while (size > 0 && stack[size - 1] > height) {   //@ off
        size--;                                        //@ off
      }
      if (height > 0 && (size == 0 || stack[size - 1] < height)) {
        count++;                                       //@ new
        stack[size++] = height;                        //@ new
      }
    }
    return count;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestRectangles(const vector<int>& widths, const vector<int>& heights) {
  vector<int> stack;                                   //@ begin
  int count = 0;                                       //@ begin
  for (int height : heights) {
    while (!stack.empty() && stack.back() > height) {  //@ off
      stack.pop_back();                                //@ off
    }
    if (height > 0 && (stack.empty() || stack.back() < height)) {
      count++;                                         //@ new
      stack.push_back(height);                         //@ new
    }
  }
  return count;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts each height once', js: `
function fewestRectangles(widths, heights) {
  return new Set(heights.filter((height) => height > 0)).size;
}
` },
    { name: 'Looks only at the next bar', js: `
function fewestRectangles(widths, heights) {
  let count = 0;
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] > 0 && heights[i] !== heights[i - 1]) count++;
  }
  return count;
}
` },
    { name: 'Counts the steps up', js: `
function fewestRectangles(widths, heights) {
  let count = 0;
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] > (heights[i - 1] ?? 0)) count++;
  }
  return count;
}
` },
    { name: 'Cuts a piece for free places', js: variant({ free: '' }) },
    { name: 'Jumps over free places', js: variant({ free: 'if (height === 0) continue;' }) },
    { name: 'Shares only between equal widths', js: variant({ same: 'stack.at(-1)[0] === height && stack.at(-1)[1] === widths[i]' }) },
  ],
  mistakes: [
    { title: 'Counting the different heights', text: 'The same height can need several pieces. If a lower bar or a free place lies in between, a piece across would stick out there. Equal heights help only with nothing lower between them.', wrong: 'Counts each height once', shows: { widths: [1, 1, 1], heights: [4, 2, 4] } },
    { title: 'Comparing only with the bar next door', text: 'A piece may run behind a higher bar, because foil may lie on foil. So a bar can share with one far away, as long as everything in between is at least as high.', wrong: 'Looks only at the next bar', shows: { widths: [1, 1, 1], heights: [2, 5, 2] } },
    { title: 'Ignoring the free places', text: 'A bar of height 0 needs no piece, but it is not nothing: it is lower than all others and separates them. Leave it out of the count, not out of the walk.', wrong: 'Jumps over free places', shows: { widths: [2, 1, 2], heights: [3, 0, 3] } },
    { title: 'Counting where it goes up', text: 'On a stair that only rises this is right. But on the way down every new height needs a piece as well, unless one of this height is still there from before.', wrong: 'Counts the steps up', shows: { widths: [1, 1], heights: [5, 3] } },
  ],
  questions: [
    { q: 'Why are the widths there if nobody needs them?', a: 'Because in a real task nobody tells you which numbers matter. Make a bar twice as wide, and every piece over it gets wider with it. The number of pieces stays the same, so the widths can\'t play a role.' },
    { q: 'Can the stack contain the same height twice?', a: 'No. A new height is put on only if the top is smaller, so the stack always rises from the bottom to the top. That is also why one look at the top is enough to find an equal height.' },
    { q: 'How many pieces are needed at most?', a: 'One for each bar. That happens when no two bars of the same height can share, for example on a stair.' },
    { q: 'What if the pieces must not overlap?', a: 'Then it is another task, and a harder one. A piece that runs behind a tower is not possible any more, and you have to decide for each place whether to cut level or upright.' },
    { q: 'How would I return the pieces themselves?', a: 'Keep with each height on the stack the bar where its piece began. When it is taken off, the piece ends at the bar before the one that cut it off. At the end, close what is left.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'ways-to-place-rooks-under-a-skyline', 'since-when-was-the-river-not-higher', 'fewest-strokes-for-walls-with-several-coats'],
}

// The second approach with one slip
function variant({ free = 'if (height === 0) { stack.length = 0; continue; }', same = 'stack.at(-1)[0] === height' }) {
  return `
function fewestRectangles(widths, heights) {
  const stack = [];
  let count = 0;
  for (let i = 0; i < heights.length; i++) {
    const height = heights[i];
    ${free}
    while (stack.length && stack.at(-1)[0] > height) stack.pop();
    if (stack.length && ${same}) continue;
    count++;
    stack.push([height, widths[i]]);
  }
  return count;
}
`
}
