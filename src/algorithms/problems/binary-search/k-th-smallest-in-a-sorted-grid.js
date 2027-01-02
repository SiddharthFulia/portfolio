const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cellsOf = (heights) => heights.flatMap((row, r) => row.map((_, c) => [r, c]))
const upTo = (heights, level) => cellsOf(heights).filter(([r, c]) => heights[r][c] <= level)
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
const squares = (n) => (n === 1 ? '1 square' : `${n} squares`)
// A long list in lines of eight
const lines = (list) => range(0, Math.max(1, Math.ceil(list.length / 8))).map((r) => range(0, 8).map((c) => list[8 * r + c] ?? ''))
const at = (i) => [Math.floor(i / 8), i % 8]

export default {
  rank: 239,
  title: 'The k-th smallest in a sorted grid',
  known: ['selection in a sorted matrix'],
  also: ['kth smallest element in a sorted matrix', 'k-th smallest in rows and columns'],
  level: 'medium',
  sections: ['heaps', 'matrices'],
  tags: ['binary search', 'heap', 'matrix'],
  topics: ['searching', 'heaps'],
  about: 'The rows and the columns of a square grid rise. Find its k-th smallest number without sorting all of them.',

  task: [
    'A meadow on a slope is divided into squares, and `heights` holds the height of each square in centimetres. No square is lower than the one to its left or the one above it. A flood comes in slowly, so the squares go under water in the order of their heights.',
    'At what height does the water stand when the `k`-th square goes under? Return this height. Squares of equal height count one by one: with the heights 3, 5, 5 and 8 the second and the third are both 5.',
  ],
  call: {
    name: 'kthHeight',
    takes: {
      heights: { type: 'int[][]', label: 'Heights of the squares', min: 0, max: 1000000, least: 1, upTo: 300, most: 5 },
      k: { type: 'int', label: 'Which square, k', min: 1, max: 90000, most: 25 },
    },
    gives: 'int',
    valid({ heights, k }) {
      const n = heights.length
      if (heights.some((row) => row.length !== n)) return 'Heights of the squares: the grid needs as many columns as rows.'
      if (heights.some((row, r) => row.some((x, c) => (c && row[c - 1] > x) || (r && heights[r - 1][c] > x)))) return 'Heights of the squares: none may be lower than the one to its left or the one above it.'
      if (k > n * n) return `Which square, k: there ${n === 1 ? 'is only 1 square' : `are only ${n * n} squares`}.`
    },
  },
  examples: [
    { in: { heights: [[2, 6, 11, 15], [4, 9, 13, 17], [8, 12, 14, 21], [9, 16, 19, 23]], k: 7 }, out: 11, why: 'In rising order the heights begin with 2, 4, 6, 8, 9, 9 and 11. The seventh is 11.' },
    { in: { heights: [[1, 5], [3, 9]], k: 3 }, out: 5, why: 'The order is 1, 3, 5, 9. The third square lies in the first row.' },
    { in: { heights: [[7, 7, 7], [7, 7, 8], [7, 8, 8]], k: 6 }, out: 7, why: 'Six squares are 7 high. The first six all go under at this height.' },
  ],
  limits: [
    { is: 'A side of 1 to 300 squares', so: 'That makes up to 90,000 heights. Sorting all of them works, but it hardly uses that the grid is half sorted already.' },
    { is: 'Heights from 0 to 1,000,000', so: 'The answer is one of about a million values. Halving this range takes 20 tries.' },
    { is: 'k from 1 to the number of squares', so: 'So the answer always exists: k = 1 is the top left corner, the last k the bottom right one.', met: ({ heights, k }) => k === heights.length ** 2 },
  ],
  hints: [
    'Which square goes under first? And which ones come into question for the second?',
    'Each row is a sorted list. How would you find the smallest number again and again if there were several sorted lists?',
    'Turn it around: for a given water level, how many squares are under water? Along the edge of the water you can count that without looking at every square.',
  ],
  asks: {
    views: { heights: { type: 'grid', look: 'map', label: 'heights in centimetres' } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, vars: { k: 7 }, heights: { rows: heights, tone } })
      yield draw('A meadow of 16 squares. The heights rise to the right and downwards.')
      yield draw('The water comes from the top left. The first squares to go under are 2, 4 and 6.', { kept: [[0, 0], [1, 0], [0, 1]] })
      yield draw('Row by row the seventh square would be the 13. That does not count: other squares are lower.', { bad: [[1, 2]] })
      yield draw('There are two squares with height 9. They count as the fifth and the sixth.', { kept: upTo(heights, 8), pair: [[1, 1], [3, 0]] })
      yield draw('The seventh one to go under is 11 centimetres high. Return the number 11.', { kept: upTo(heights, 9), good: [[0, 2]] })
    },
  },
  hidden: [
    { name: 'One square', in: { heights: [[5]], k: 1 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The very first', in: { heights: [[3, 4, 9], [5, 8, 10], [6, 11, 12]], k: 1 }, breaks: 'Code that counts k from 0.', catches: ['Counts k from 0'] },
    { name: 'The very last', in: { heights: [[3, 4, 9], [5, 8, 10], [6, 11, 12]], k: 9 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A flat meadow', in: { heights: [[4, 4], [4, 4]], k: 3 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Rows that follow each other', in: { heights: [[1, 2, 3], [4, 5, 6], [7, 8, 9]], k: 5 }, breaks: 'Code that counts k from 0.', catches: ['Counts k from 0'] },
    { name: 'A steep first column', in: { heights: [[1, 20, 30], [2, 21, 31], [3, 22, 32]], k: 4 }, breaks: 'Code that counts the squares row by row.', catches: ['Counts the squares row by row', 'Counts k from 0'] },
    { name: 'Large gaps between the heights', in: { heights: [[0, 100], [300, 900]], k: 2 }, breaks: 'Code that stops at the first level with exactly k squares.', catches: ['Stops at the first level with exactly k squares', 'Counts k from 0'] },
    { name: 'Equal heights around the answer', in: { heights: [[1, 3, 3], [3, 3, 6], [3, 7, 8]], k: 7 }, breaks: 'Code that counts equal heights only once.', catches: ['Counts the squares row by row', 'Counts equal heights only once', 'Counts k from 0'] },
    { name: 'Lowest and highest value', in: { heights: [[0, 1000000], [1000000, 1000000]], k: 2 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The very last square', in: { heights: Array.from({ length: 300 }, (_, r) => Array.from({ length: 300 }, (_, c) => r * 300 + c)), k: 90000 }, breaks: 'A search that stops one short of the largest height.' },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that counts the squares row by row, or that counts equal heights only once.', catches: ['Counts the squares row by row', 'Counts equal heights only once'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Code that stops at the first level with exactly k squares, or that counts equal heights only once.', catches: ['Counts equal heights only once', 'Stops at the first level with exactly k squares', 'Counts k from 0'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 4), heights = []
    for (let y = 0; y < size; y++) { heights.push([]); for (let x = 0; x < size; x++) heights[y].push(Math.max(heights[y - 1]?.[x] ?? 0, heights[y][x - 1] ?? 0) + r.int(0, n ? 900 : 6)) }
    return { heights, k: r.int(1, size * size) }
  },
  worst: (n) => ({ heights: range(0, n).map((r) => range(0, n).map((c) => 3 * r + 3 * c)), k: Math.max(1, n * n - 1) }),

  approaches: [
    {
      id: 'sort-all',
      name: 'Write all heights into a list and sort it',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'n is the side of the grid, so there are n² heights. Sorting them takes n² log n steps, whether k is small or large.',
      idea: ['Put the heights of all rows into one list. Sort the list. The k-th smallest stands at place k − 1, because places are counted from 0.'],
      right: 'The sorted list holds every square exactly once, equal heights as often as they occur. So there are k − 1 squares before place k − 1, none of them higher, and all behind it are at least as high.',
      use: 'When the grid is small, or when many different k are asked for the same grid: the list is sorted once, then each answer takes one step.',
      views: { heights: { type: 'grid', look: 'map', label: 'heights' }, list: { type: 'grid', label: 'the list, in lines of eight' } },
      *steps({ heights, k }) {
        const n = heights.length, list = []
        const all = heights.flat(), draw = (say, name, tone, listTone = {}) => ({ at: name, say, vars: { k }, heights: { rows: heights, tone }, list: { rows: lines([...list, ...Array(all.length - list.length).fill('')]), tone: listTone } })
        for (let r = 0; r < n; r++) {
          const from = list.length
          list.push(...heights[r])
          yield draw(`Add row ${r} to the list: ${heights[r].join(', ')}. That makes ${list.length} ${list.length === 1 ? 'height' : 'heights'}.`, 'collect', { gone: range(0, r).flatMap((y) => range(0, n).map((c) => [y, c])), now: range(0, n).map((c) => [r, c]) }, { now: range(from, list.length).map(at) })
        }
        list.sort((a, b) => a - b)
        yield draw('Sort the list. All heights take part, even those far behind the place we need.', 'sort', { gone: cellsOf(heights) }, { kept: range(0, list.length).map(at) })
        yield draw(`The ${nth(k)} smallest stands at place ${k - 1}. The answer is ${list[k - 1]}.`, 'done', { good: cellsOf(heights).filter(([r, c]) => heights[r][c] === list[k - 1]) }, { kept: range(0, k - 1).map(at), good: [at(k - 1)] })
        return list[k - 1]
      },
      code: {
        python: `
def kth_height(heights, k):
    every = []
    for row in heights:
        every.extend(row)                     #@ collect
    every.sort()                              #@ sort
    return every[k - 1]                       #@ done
`,
        js: `
function kthHeight(heights, k) {
  const every = [];
  for (const row of heights) {
    for (const height of row) every.push(height);   //@ collect
  }
  every.sort((a, b) => a - b);                //@ sort
  return every[k - 1];                        //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthHeight(int[][] heights, int k) {
    int n = heights.length;
    int[] every = new int[n * n];
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) every[r * n + c] = heights[r][c];   //@ collect
    }
    Arrays.sort(every);                       //@ sort
    return every[k - 1];                      //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int kthHeight(const vector<vector<int>>& heights, int k) {
  vector<int> every;
  for (const vector<int>& row : heights) {
    every.insert(every.end(), row.begin(), row.end());   //@ collect
  }
  sort(every.begin(), every.end());           //@ sort
  return every[k - 1];                        //@ done
}
`,
      },
    },
    {
      id: 'heap-of-rows',
      name: 'Keep the next square of each row in a heap',
      time: 'O(k log n)', space: 'O(n)', growth: false,
      cost: 'The heap never holds more than one square for each of the n rows. Each of the k steps takes one out and puts one in, which costs log n.',
      idea: [
        'Every row is a sorted list. The next square to go under is always the first one of some row that is still dry. So put the first square of every row into a heap with the lowest on top.',
        'Take the lowest out, and put the square to its right in the place of it. After k − 1 such steps the lowest in the heap is the k-th smallest.',
      ],
      right: 'All dry squares lie in some row at or behind the one that stands in the heap for it, so none of them is lower than the lowest in the heap. That is why the squares come out in rising order. After k − 1 are gone, the next one is the k-th.',
      use: 'When k is small, or when you want the first k heights one after the other and not only the last of them.',
      views: { heights: { type: 'grid', look: 'map', label: 'heights, those in the heap in colour' }, heap: { type: 'heap', label: 'the next square of each row' } },
      *steps({ heights, k }) {
        const n = heights.length, heap = range(0, n).map((r) => [r, 0]), under = [], value = (i) => heights[heap[i][0]][heap[i][1]]
        const sink = () => {
          for (let i = 0; ;) {
            let child = 2 * i + 1
            if (child + 1 < heap.length && value(child + 1) < value(child)) child++
            if (child >= heap.length || value(child) >= value(i)) return
            ;[heap[i], heap[child]] = [heap[child], heap[i]]
            i = child
          }
        }
        const draw = (name, say, out, top) => ({ at: name, say, vars: { k, under: under.length }, heights: { rows: heights, tone: { kept: under, pair: heap, ...out } }, heap: { cells: heap.map((_, i) => value(i)), tone: top } })
        yield draw('begin', `Only the first dry square of a row can be next. Put these into the heap, the lowest on top: ${value(0)}.`, {}, { now: [0] })
        for (let i = 1; i < k; i++) {
          const [r, c] = heap[0], height = value(0)
          under.push([r, c])
          if (c + 1 < n) heap[0] = [r, c + 1]
          else { const last = heap.pop(); if (heap.length) heap[0] = last }
          sink()
          yield draw('take', `${height} is the lowest and goes under as the ${nth(i)}. ${c + 1 < n ? `The square to its right, ${heights[r][c + 1]}, takes its place in the heap.` : `Row ${r} is under water as a whole now.`}`, { now: [[r, c]] }, {})
        }
        yield draw('done', `${k > 1 ? `${squares(k - 1)} ${k === 2 ? 'is' : 'are'} under water. ` : ''}The lowest in the heap is the ${nth(k)}. The answer is ${value(0)}.`, { good: [heap[0]] }, { good: [0] })
        return value(0)
      },
      code: {
        python: `
import heapq

def kth_height(heights, k):
    heap = [(row[0], r, 0) for r, row in enumerate(heights)]   #@ begin
    for _ in range(k - 1):
        _, r, c = heap[0]                     #@ take
        if c + 1 < len(heights):
            heapq.heapreplace(heap, (heights[r][c + 1], r, c + 1))   #@ take
        else:
            heapq.heappop(heap)
    return heap[0][0]                         #@ done
`,
        js: `
function kthHeight(heights, k) {
  // The first column rises, so it is a heap already
  const heap = heights.map((row, r) => ({ height: row[0], r, c: 0 }));   //@ begin
  for (let i = 1; i < k; i++) {
    const top = heap[0];                      //@ take
    if (top.c + 1 < heights.length) {
      top.c++;                                //@ take
      top.height = heights[top.r][top.c];     //@ take
    } else {
      const last = heap.pop();
      if (heap.length > 0) heap[0] = last;
    }
    sink(heap);
  }
  return heap[0].height;                      //@ done
}

function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1].height < heap[child].height) child++;
    if (child >= heap.length || heap[child].height >= heap[i].height) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthHeight(int[][] heights, int k) {
    // Each entry: height, row, column
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] - b[0]);
    for (int r = 0; r < heights.length; r++) heap.add(new int[] {heights[r][0], r, 0});   //@ begin
    for (int i = 1; i < k; i++) {
      int[] top = heap.poll();                //@ take
      int r = top[1], c = top[2] + 1;
      if (c < heights.length) heap.add(new int[] {heights[r][c], r, c});   //@ take
    }
    return heap.peek()[0];                    //@ done
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

int kthHeight(const vector<vector<int>>& heights, int k) {
  // Each entry: height, row, column
  using Square = tuple<int, int, int>;
  priority_queue<Square, vector<Square>, greater<Square>> heap;
  int n = heights.size();
  for (int r = 0; r < n; r++) heap.push({heights[r][0], r, 0});   //@ begin
  for (int i = 1; i < k; i++) {
    auto [height, r, c] = heap.top();         //@ take
    heap.pop();                               //@ take
    if (c + 1 < n) heap.push({heights[r][c + 1], r, c + 1});   //@ take
  }
  return get<0>(heap.top());                  //@ done
}
`,
      },
    },
    {
      id: 'halve-the-heights',
      name: 'Halve the heights and count along the water',
      time: 'O(n log V)', space: 'O(1)', growth: false,
      cost: 'V is the difference between the highest and the lowest square. Each try walks along the edge of the water in at most 2n steps. For the largest grid that is 20 tries with 600 steps.',
      idea: [
        'Keep two water levels: at `lo` fewer than k squares are under water, at `hi` at least k are. Count the squares for the level in the middle. If there are at least k, it becomes `hi`, otherwise `lo`. When the two are neighbours, `hi` is the answer.',
        'For the count start in the top right corner. As long as the square is above the water, go left. Then all squares from the left edge up to here are under water. Go down one row and carry on from there, because the edge of the water never moves to the right.',
      ],
      right: 'Counting: each row goes under from the left, and in a lower row the water never reaches further to the right. So one walk from the top right corner to the bottom left one gives the count for every row. Halving: a higher level never covers fewer squares, so there is a lowest level that covers at least k. One centimetre below it fewer than k are covered. So a square of exactly this height exists, and it is the k-th.',
      use: 'When the grid is large and k is somewhere in the middle. The same idea finds the k-th smallest sum of two lists or the k-th smallest difference, where nobody wants to write down all of them.',
      views: { levels: { type: 'line', label: 'levels still possible' }, heights: { type: 'grid', look: 'map', label: 'the walk along the water, squares per row' } },
      *steps({ heights, k }) {
        const n = heights.length
        let lo = heights[0][0] - 1, hi = heights[n - 1][n - 1]
        const scale = { from: lo, to: hi }
        const draw = (name, say, vars, given, left, tone, arrows) => ({ at: name, say, vars: { k, lo, hi, ...vars }, levels: { ...scale, ...given }, heights: { rows: heights, left: left ?? Array(n).fill(''), tone, ...(arrows && { arrows }) } })
        yield draw('begin', `Look for the lowest level that covers ${k === 1 ? 'a square' : `${k} squares`}. Level ${lo} covers none: call it lo, too low. Level ${hi} covers all: call it hi, high enough.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, undefined, {})
        while (hi - lo > 1) {
          const level = Math.floor((lo + hi) / 2), was = { lo, hi }, left = [], edge = [], walk = [[0, n - 1]]
          let count = 0, c = n - 1
          for (let r = 0; r < n; r++) {
            if (r && c >= 0) walk.push([r, c])
            while (c >= 0 && heights[r][c] > level) { c--; if (c >= 0) walk.push([r, c]) }
            count += c + 1
            left.push(c + 1)
            if (c >= 0) edge.push([r, c])
          }
          const enough = count >= k
          if (enough) hi = level; else lo = level
          yield draw(enough ? 'enough' : 'few', `At level ${level}, ${n > 1 && n < 5 ? `${left.join(' + ')} = ` : ''}${squares(count)} ${count === 1 ? 'is' : 'are'} under water. ${enough ? `That is at least ${k}, so the answer is not higher: hi moves down to ${hi}` : `That is fewer than ${k}, so the answer is higher: lo moves up to ${lo}`}.`, { level, count },
            { at: { level }, points: [was.lo, level, was.hi], span: { open: [was.lo, was.hi] }, tone: { bad: enough ? [was.lo] : [was.lo, level], good: enough ? [level, was.hi] : [was.hi] } }, left, { kept: upTo(heights, level), now: edge }, walk.slice(1).map((q, i) => [walk[i], q]))
        }
        yield draw('done', `${lo < heights[0][0] ? `At level ${lo} no square is under water` : `At level ${lo} fewer than ${k} squares are under water`}, at ${hi} at least ${k} ${k === 1 ? 'is' : 'are'}. So the ${nth(k)} goes under at ${hi}.`, {}, { at: { lo, hi }, points: [lo, hi], tone: { bad: [lo], good: [hi] } }, undefined, { kept: upTo(heights, hi - 1), good: cellsOf(heights).filter(([r, c]) => heights[r][c] === hi) })
        return hi
      },
      code: {
        python: `
def kth_height(heights, k):
    lo, hi = heights[0][0] - 1, heights[-1][-1]   #@ begin
    while hi - lo > 1:
        level = (lo + hi) // 2
        if count_up_to(heights, level) >= k:
            hi = level                        #@ enough
        else:
            lo = level                        #@ few
    return hi                                 #@ done

def count_up_to(heights, level):
    count, c = 0, len(heights) - 1
    for row in heights:
        while c >= 0 and row[c] > level:
            c -= 1
        count += c + 1
    return count
`,
        js: `
function kthHeight(heights, k) {
  const n = heights.length;
  let lo = heights[0][0] - 1, hi = heights[n - 1][n - 1];   //@ begin
  while (hi - lo > 1) {
    const level = Math.floor((lo + hi) / 2);
    if (countUpTo(heights, level) >= k) hi = level;   //@ enough
    else lo = level;                          //@ few
  }
  return hi;                                  //@ done
}

function countUpTo(heights, level) {
  let count = 0, c = heights.length - 1;
  for (const row of heights) {
    while (c >= 0 && row[c] > level) c--;
    count += c + 1;
  }
  return count;
}
`,
        java: `
class Solution {
  static int kthHeight(int[][] heights, int k) {
    int n = heights.length;
    int lo = heights[0][0] - 1, hi = heights[n - 1][n - 1];   //@ begin
    while (hi - lo > 1) {
      int level = Math.floorDiv(lo + hi, 2);
      if (countUpTo(heights, level) >= k) hi = level;   //@ enough
      else lo = level;                        //@ few
    }
    return hi;                                //@ done
  }

  static int countUpTo(int[][] heights, int level) {
    int count = 0, c = heights.length - 1;
    for (int[] row : heights) {
      while (c >= 0 && row[c] > level) c--;
      count += c + 1;
    }
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countUpTo(const vector<vector<int>>& heights, int level) {
  int count = 0, c = (int)heights.size() - 1;
  for (const vector<int>& row : heights) {
    while (c >= 0 && row[c] > level) c--;
    count += c + 1;
  }
  return count;
}

int kthHeight(const vector<vector<int>>& heights, int k) {
  int lo = heights[0][0] - 1, hi = heights.back().back();   //@ begin
  while (hi - lo > 1) {
    int level = lo + (hi - lo) / 2;
    if (countUpTo(heights, level) >= k) hi = level;   //@ enough
    else lo = level;                          //@ few
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the squares row by row',
      js: `
function kthHeight(heights, k) {
  const n = heights.length;
  return heights[Math.floor((k - 1) / n)][(k - 1) % n];
}
`,
    },
    {
      name: 'Counts equal heights only once',
      js: `
function kthHeight(heights, k) {
  const different = [...new Set(heights.flat())].sort((a, b) => a - b);
  return different[Math.min(k, different.length) - 1];
}
`,
    },
    {
      name: 'Stops at the first level with exactly k squares',
      js: `
function kthHeight(heights, k) {
  const every = heights.flat();
  let lo = Math.min(...every) - 1, hi = Math.max(...every);
  while (hi - lo > 1) {
    const level = Math.floor((lo + hi) / 2), count = every.filter((height) => height <= level).length;
    if (count === k) return level;
    if (count > k) hi = level; else lo = level;
  }
  return hi;
}
`,
    },
    {
      name: 'Counts k from 0',
      js: `
function kthHeight(heights, k) {
  const every = heights.flat().sort((a, b) => a - b);
  return every[Math.min(k, every.length - 1)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the grid like a page', text: 'The end of a row may be much higher than the start of the next one. So the k-th square in reading order is the k-th smallest only when the rows follow each other without overlapping.', wrong: 'Counts the squares row by row', shows: { heights: [[1, 5], [2, 6]], k: 2 } },
    { title: 'Dropping equal heights', text: 'A set keeps each height once. Then a square that is missing pushes all later ones forward, and the answer comes out too high.', wrong: 'Counts equal heights only once', shows: { heights: [[2, 4], [4, 9]], k: 3 } },
    { title: 'Stopping when the count is right', text: 'A level between two heights has the right count too, but no square is that high. Keep it as `hi` and go on. The lowest level with at least k squares is always the height of a square.', wrong: 'Stops at the first level with exactly k squares', shows: { heights: [[1, 5], [3, 9]], k: 3 } },
    { title: 'Being one place off', text: 'The first square is k = 1, but a list begins with place 0. In a sorted list the answer stands at `k - 1`, and the heap gives up only k − 1 squares.', wrong: 'Counts k from 0', shows: { heights: [[1, 5], [3, 9]], k: 1 } },
  ],
  questions: [
    { q: 'Why is the answer of the halving always a height from the grid?', a: 'It is the lowest level that covers at least k squares. If no square had this height, the level one centimetre lower would cover just as many, and then that would have been the answer.' },
    { q: 'Which way is the best one?', a: 'For small k the heap: with k = 10 it takes the first square of each row and then only 9 more. For a large grid and any k the halving, because it does not depend on k. Sorting is fine for up to some thousand squares.' },
    { q: 'Does it work if only the rows are sorted?', a: 'The heap does, but then the first squares must be put in order first, in Python with heapify. The short Python and JavaScript code relies on a rising first column. For the halving the walk along the edge no longer works, but you can count in each row by halving. One try then takes n log n steps instead of 2n.' },
    { q: 'What if the grid is not square?', a: 'All three ways stay the same with r rows and c columns. The walk begins in column c − 1 and takes at most r + c steps.' },
    { q: 'How do I find the k-th largest?', a: 'In a grid with N squares it is the smallest number N + 1 − k. Or turn everything around: start the heap in the last column, with the highest on top.' },
  ],
  related: ['grid-with-sorted-rows-and-columns', 'k-th-largest-number', 'many-sorted-lists-into-one'],
}
