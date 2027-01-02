const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => (x === Infinity ? '' : x)
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
// Shortest times from one cell inside the columns left to right - 1, and the cell before each one
function wave(mud, [row, col], left = 0, right = mud[0].length) {
  const rows = mud.length, best = mud.map((x) => x.map(() => Infinity)), before = mud.map((x) => x.map(() => null)), done = mud.map((x) => x.map(() => false)), order = []
  best[row][col] = mud[row][col]
  for (;;) {
    let near = null
    for (let r = 0; r < rows; r++) for (let c = left; c < right; c++) if (!done[r][c] && best[r][c] < Infinity && (!near || best[r][c] < best[near[0]][near[1]])) near = [r, c]
    if (!near) return { best, before, order }
    const [r, c] = near
    done[r][c] = true
    order.push(near)
    for (const [y, x] of STEPS.map(([y, x]) => [r + y, c + x])) if (y >= 0 && y < rows && x >= left && x < right && best[r][c] + mud[y][x] < best[y][x]) { best[y][x] = best[r][c] + mud[y][x]; before[y][x] = near }
  }
}
const way = (before, [r, c]) => { const list = [[r, c]]; for (let cell = before[r][c]; cell; cell = before[cell[0]][cell[1]]) list.push(cell); return list }
const say = ([r, c]) => `(${r}, ${c})`
const dice = (r, rows, cols) => [r.int(0, rows - 1), r.int(0, cols - 1), r.int(0, rows - 1), r.int(0, cols - 1)]
// A winding way for 1 minute a cell: every other column is firm, and the ones between have one firm cell, at the top and at the bottom in turn
const winding = (rows, cols, deep) => range(0, rows).map((r) => range(0, cols).map((c) => (c % 2 === 0 || r === (c % 4 === 1 ? 0 : rows - 1) ? 1 : deep)))
// The best solution with some lines changed, for the wrong answers
const changed = ({ again = true, gates = 'gate < line + R', only = 'true', step = 'true', take = 'todo.sort((x, y) => x[0] - y[0]).shift()' }) => `
function wadingTimes(mudflat, questions) {
  const R = mudflat.length, C = mudflat[0].length, mud = [], answer = questions.map(() => Infinity);
  for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) mud.push(mudflat[r][c]);
  const ends = questions.map(([r1, c1, r2, c2]) => [c1 * R + r1, c2 * R + r2]);
  const search = (gate, lo, hi) => {
    const best = Array(hi - lo).fill(Infinity), todo = [[mud[gate], gate]], seen = Array(hi - lo).fill(false);
    best[gate - lo] = mud[gate];
    while (todo.length) {
      const [time, v] = ${take};
      if (seen[v - lo]) continue;
      seen[v - lo] = true;
      for (const w of [v % R ? v - 1 : -1, v % R < R - 1 ? v + 1 : -1, v - R, v + R]) if (w >= lo && w < hi && ${step} && time + mud[w] < best[w - lo]) { best[w - lo] = time + mud[w]; todo.push([best[w - lo], w]); }
    }
    return best;
  };
  const cut = (left, right, asked) => {
    if (!asked.length) return;
    const mid = (left + right) >> 1, lo = left * R, line = mid * R, hi = right * R;
    for (let gate = line; ${gates}; gate++) {
      const best = search(gate, lo, hi);
      for (const i of asked) { const [a, b] = ends[i]; if (${only}) answer[i] = Math.min(answer[i], best[a - lo] + best[b - lo] - mud[gate]); }
    }
    if (!${again}) return;
    cut(left, mid, asked.filter((i) => Math.max(...ends[i]) < line));
    cut(mid + 1, right, asked.filter((i) => Math.min(...ends[i]) >= line + R));
  };
  cut(0, C, questions.map((_, i) => i));
  return answer;
}
`

export default {
  rank: 16028,
  title: 'Many questions on a narrow strip',
  known: ['planar separator', 'offline divide and conquer on a grid'],
  also: ['shortest path queries on a grid', 'centroid-like split of a grid', 'grid distance queries offline'],
  level: 'very hard',
  sections: ['matrices', 'offline-methods'],
  parts: { 'shortest-paths': 'grid-paths' },
  tags: ['shortest path', 'divide and conquer', 'offline queries', 'matrix', 'heap'],
  topics: ['dijkstra-bellman', 'divide-conquer', 'heaps'],
  about: 'At low tide people walk over a narrow strip of mud. Answer 30,000 questions about the quickest way from one square to another.',

  task: [
    'At low tide a narrow strip of mud falls dry between two islands. It is divided into squares, in at most 8 rows and up to 1,500 columns. `mudflat[row][col]` says how many minutes you need to wade through that square.',
    'From a square you can go on to the one above, below, left or right of it, but never diagonally. A walk takes the sum of the minutes of **all** its squares, the first and the last one included.',
    'Each entry `[row1, col1, row2, col2]` of `questions` asks for the quickest walk from the first square to the second. Return the minutes for all questions, in their order. If both squares are the same, it is the time for this one square. Rows and columns are counted from 0.',
  ],
  call: {
    name: 'wadingTimes',
    takes: {
      mudflat: { type: 'int[][]', label: 'Minutes per square, row by row', min: 1, max: 2000000, least: 1, upTo: 8, most: 5 },
      questions: { type: 'int[][]', label: 'Questions [row, col, row, col]', min: 0, max: 1499, least: 1, upTo: 30000, most: 4 },
    },
    gives: 'long[]',
    valid({ mudflat, questions }) {
      const rows = mudflat.length, cols = mudflat[0].length
      if (!cols || mudflat.some((row) => row.length !== cols)) return 'All rows of the strip need the same number of squares, at least one.'
      if (cols > 1500) return 'The strip has at most 1,500 columns.'
      for (const question of questions) {
        if (question.length !== 4) return 'Each question needs four numbers: row and column of the first square, then of the second.'
        if (question[0] >= rows || question[2] >= rows) return `There is no row ${Math.max(question[0], question[2])}. The last one is ${rows - 1}.`
        if (question[1] >= cols || question[3] >= cols) return `There is no column ${Math.max(question[1], question[3])}. The last one is ${cols - 1}.`
      }
    },
  },
  examples: [
    { in: { mudflat: [[2, 1, 1, 1, 3, 2, 1], [4, 9, 8, 1, 6, 7, 2], [1, 2, 1, 1, 2, 1, 3]], questions: [[0, 1, 2, 1], [1, 0, 2, 5], [0, 5, 2, 5]] }, out: [8, 12, 9], why: 'In the first question the straight way down takes 1 + 9 + 2 = 12. The detour over column 3 has seven squares and takes 1 + 1 + 1 + 1 + 1 + 1 + 2 = 8. In the third one, the way over column 6 takes 2 + 1 + 2 + 3 + 1 = 9.' },
    { in: { mudflat: [[5, 2, 9, 4]], questions: [[0, 3, 0, 1], [0, 2, 0, 2]] }, out: [15, 9], why: 'With a single row there is no choice: 4 + 9 + 2. Who stays on one square still needs its 9 minutes.' },
  ],
  limits: [
    { is: '1 to 8 rows and 1 to 1,500 columns', so: 'The strip has up to 12,000 squares. But each column has only 8 of them, and here lies the key.', met: ({ mudflat }) => mudflat.length === 8 && mudflat[0].length === 1500 },
    { is: '1 to 30,000 questions', so: 'One search for each of them looks at hundreds of millions of squares.' },
    { is: 'Each square takes 1 to 2,000,000 minutes', so: 'A walk from end to end can take 3 billion minutes, and 32 bits end at 2,147,483,647. Use 64 bits.', met: ({ mudflat }) => mudflat.flat().includes(1) && mudflat.flat().includes(2000000) },
  ],
  hints: [
    'You know all questions before you answer the first one. Is there a group of squares that very many of the walks have to cross?',
    'Take the middle column. If a walk touches it, then in one of its 8 squares. What does one search from each of these 8 tell you about all questions at once?',
    'A walk that never touches the middle column stays on one side of it. So the rest is the same question again, for a strip that is half as long.',
  ],
  asks: {
    views: { strip: { type: 'grid', label: 'minutes for each square', look: 'map' } },
    *steps({ mudflat }) {
      const draw = (says, tone = {}, vars = {}) => ({ say: says, vars, strip: { rows: mudflat, top: range(0, 7), left: range(0, 3), tone } })
      yield draw('Three rows and seven columns. Each number says how many minutes the square takes.')
      yield draw('The first question goes from (0, 1) to (2, 1). Straight down it is 1 + 9 + 2 = 12.', { bad: [[0, 1], [1, 1], [2, 1]] }, { minutes: 12 })
      yield draw('Over column 3 it is further, but the squares are firm: 8 minutes.', { good: [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 2], [2, 1]] }, { minutes: 8 })
      yield draw('From (1, 0) to (2, 5) it is best to go down first and then along the last row: 12 minutes.', { good: [[1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5]] }, { minutes: 12 })
      yield draw('From (0, 5) to (2, 5) the way round takes 9 minutes. The answers are 8, 12 and 9.', { good: [[0, 5], [0, 6], [1, 6], [2, 6], [2, 5]] }, { minutes: 9 })
    },
  },
  hidden: [
    { name: 'One square', in: { mudflat: [[7]], questions: [[0, 0, 0, 0]] }, breaks: 'Returning 0 because nobody has to move, or 14 because the square is counted at both ends. The square takes 7 minutes.' },
    { name: 'One column', in: { mudflat: [[3], [1], [8], [2]], questions: [[0, 0, 3, 0], [3, 0, 2, 0], [1, 0, 1, 0]] }, breaks: 'Halving columns until none is left. With one column every question ends on the cut.', catches: ['Searches from one square of each cut only'] },
    { name: 'Out of the piece and back', in: { mudflat: [[1, 1, 1, 1, 1, 9], [30, 30, 30, 30, 1, 9], [1, 1, 1, 1, 1, 9]], questions: [[0, 0, 2, 0], [0, 1, 2, 2], [2, 5, 0, 5]] }, breaks: 'Looking for a walk between two squares of the left half in the left half only. The good way goes as far as column 4 and comes back.', catches: ['Asks only the questions that the cut divides'] },
    { name: 'First the wrong way', in: { mudflat: [[1, 1, 1, 50, 1, 1], [1, 50, 1, 50, 1, 50], [1, 50, 50, 50, 1, 50], [1, 1, 1, 1, 1, 1]], questions: [[0, 2, 0, 5], [0, 5, 1, 2], [1, 2, 3, 2]] }, breaks: 'Going only towards the goal. From (0, 2) to (0, 5) you start to the left, and the walk has 14 squares.', catches: ['Never takes a step back to the left'] },
    { name: 'Few squares or few minutes', in: { mudflat: [[1, 1, 1, 1, 1], [40, 9, 40, 40, 1], [1, 1, 1, 1, 1]], questions: [[0, 0, 2, 0], [0, 2, 2, 2], [2, 4, 0, 1]] }, breaks: 'Counting squares in place of minutes. From (0, 2) straight down it is 42, round the right side 7, and over (1, 1) 15.', catches: ['Searches with a plain queue'] },
    { name: 'Both ends on the cut', in: { mudflat: [[2, 3, 1], [4, 90, 1], [2, 5, 1]], questions: [[0, 1, 2, 1], [2, 1, 0, 1], [1, 1, 1, 1]] }, breaks: 'Losing the questions that end in the middle column. Neither half has both of their squares.' },
    { name: 'Eight rows, forty columns', size: 40, make: (r, n) => ({ mudflat: r.list(8, () => r.ints(n, 1, 60)), questions: r.list(120, () => dice(r, 8, n)) }), breaks: 'Being right only when a question crosses a cut soon.', catches: ['Saws the strip only once'] },
    { name: 'Largest size, by chance', size: 1500, make: 'random', breaks: 'A search for each question. Together they look at more than a hundred million squares.', catches: ['every-question'] },
    { name: 'Largest size, one winding way', size: 1500, make: 'worst', breaks: 'The same, with walks that go up and down in every column and see the whole strip.', catches: ['every-question'] },
    { name: 'Largest size, deep mud', size: 1500, make: (r, n) => ({ mudflat: range(0, 8).map(() => Array(n).fill(2000000)), questions: r.list(20 * n, (i) => (i % 2 ? [r.int(0, 7), r.int(0, 9), r.int(0, 7), n - 1 - r.int(0, 9)] : dice(r, 8, n))) }), want: ({ questions }) => questions.map(([a, b, c, d]) => (Math.abs(a - c) + Math.abs(b - d) + 1) * 2000000), breaks: 'Too little room for the sums. A walk from end to end goes over up to 1,507 squares and takes up to 3,014,000,000 minutes. That does not fit into 32 bits.', near: ['every-question'] },
  ],
  random(r, n) {
    if (n) return { mudflat: r.list(8, () => r.ints(n, 1, 2000000)), questions: r.list(20 * n, () => dice(r, 8, n)) }
    const rows = r.int(1, 4), cols = r.int(1, 7), most = r.pick([3, 9, 40])
    return { mudflat: r.list(rows, () => r.ints(cols, 1, most)), questions: r.list(r.int(1, 4), () => dice(r, rows, cols)) }
  },
  worst: (n) => ({ mudflat: winding(8, n, 2000000), questions: range(0, 20 * n).map((i) => (i % 2 ? [i % 8, i % Math.ceil(n / 9), (i >> 3) % 8, n - 1 - ((i * 7) % Math.ceil(n / 9))] : [i % 8, n - 1 - (i % Math.ceil(n / 9)), (i >> 3) % 8, (i * 7) % Math.ceil(n / 9)])) }),

  approaches: [
    {
      id: 'every-question',
      name: 'A search for each question',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'n is the number of squares. Each of the q questions spreads from its first square until it comes to the second, and may see all 12,000 squares on the way. For 30,000 questions that is up to 360 million squares, each of them through a heap.',
      idea: [
        'Take one question. Begin at its first square with the minutes of this square, and always go on from the square that can be reached quickest so far. A heap hands it out.',
        'From there look at the four neighbours and add their minutes. When the second square comes out of the heap, its time is the answer.',
      ],
      right: 'No square takes less than one minute. So whatever comes out of the heap later cannot lead to a shorter time for a square that is out already. The first time the goal comes out, its time is final.',
      use: 'For a handful of questions, or when each answer is needed before the next question is known.',
      views: { strip: { type: 'grid', label: 'minutes for each square', look: 'map' }, times: { type: 'grid', label: 'time from the first square', look: 'map' } },
      *steps({ mudflat, questions }) {
        const answer = [], rows = mudflat.length, cols = mudflat[0].length, frame = { top: range(0, cols), left: range(0, rows) }
        yield { at: [], say: questions.length === 1 ? 'There is one question, so one search is needed.' : `There are ${questions.length} questions. Each of them gets a search of its own.`, vars: { answer: '[]' }, strip: { rows: mudflat, ...frame }, times: { rows: mudflat.map((x) => x.map(() => '')), ...frame } }
        for (const [r1, c1, r2, c2] of questions) {
          const { best, before, order } = wave(mudflat, [r1, c1]), last = order.findIndex(([r, c]) => r === r2 && c === c2), seen = order.slice(0, last + 1), found = way(before, [r2, c2])
          answer.push(best[r2][c2])
          yield { at: ['start', 'goal', ...(seen.length > 1 ? ['on'] : [])], say: seen.length === 1 ? `${say([r1, c1])} is start and goal. It takes ${best[r2][c2]}.` : `From ${say([r1, c1])} the search sees ${seen.length} squares until ${say([r2, c2])} comes out of the heap, with ${best[r2][c2]} minutes.`, vars: { answer: `[${answer.join(', ')}]` }, strip: { rows: mudflat, ...frame, tone: { good: found } }, times: { rows: best.map((x, r) => x.map((t, c) => (seen.some(([y, z]) => y === r && z === c) ? t : ''))), ...frame, tone: { now: [[r2, c2]], kept: seen.filter(([r, c]) => r !== r2 || c !== c2) } } }
        }
        yield { at: 'end', say: 'All questions are answered. Many squares were searched again and again.', vars: { answer: `[${answer.join(', ')}]` }, strip: { rows: mudflat, ...frame }, times: { rows: mudflat.map((x) => x.map(() => '')), ...frame } }
        return answer
      },
      code: {
        python: `
import heapq


def wading_times(mudflat, questions):
    rows, cols = len(mudflat), len(mudflat[0])

    def search(r1, c1, r2, c2):
        best = [[float("inf")] * cols for _ in range(rows)]
        best[r1][c1] = mudflat[r1][c1]               #@ start
        heap = [(mudflat[r1][c1], r1, c1)]           #@ start
        while heap:
            time, r, c = heapq.heappop(heap)
            if r == r2 and c == c2:
                return time                          #@ goal
            if time > best[r][c]:
                continue
            for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= y < rows and 0 <= x < cols:
                    if time + mudflat[y][x] < best[y][x]:
                        best[y][x] = time + mudflat[y][x]      #@ on
                        heapq.heappush(heap, (best[y][x], y, x))       #@ on

    return [search(*question) for question in questions]       #@ end
`,
        js: `
// A small heap of lists, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function wadingTimes(mudflat, questions) {
  const rows = mudflat.length, cols = mudflat[0].length;

  function search(r1, c1, r2, c2) {
    const best = mudflat.map(() => Array(cols).fill(Infinity));
    best[r1][c1] = mudflat[r1][c1];                  //@ start
    const heap = [[mudflat[r1][c1], r1, c1]];        //@ start
    while (heap.length) {
      const [time, r, c] = takeLeast(heap);
      if (r === r2 && c === c2) return time;         //@ goal
      if (time > best[r][c]) continue;
      for (const [y, x] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
        if (time + mudflat[y][x] < best[y][x]) {
          best[y][x] = time + mudflat[y][x];         //@ on
          add(heap, [best[y][x], y, x]);             //@ on
        }
      }
    }
  }

  return questions.map((question) => search(...question));     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int[] DOWN = {1, -1, 0, 0}, RIGHT = {0, 0, 1, -1};

  static long search(int[][] mudflat, int[] question) {
    int rows = mudflat.length, cols = mudflat[0].length, r1 = question[0], c1 = question[1];
    long[][] best = new long[rows][cols];
    for (long[] row : best) Arrays.fill(row, Long.MAX_VALUE);
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    best[r1][c1] = mudflat[r1][c1];                  //@ start
    heap.add(new long[] {best[r1][c1], r1, c1});     //@ start
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int r = (int) top[1], c = (int) top[2];
      if (r == question[2] && c == question[3]) return top[0]; //@ goal
      if (top[0] > best[r][c]) continue;
      for (int d = 0; d < 4; d++) {
        int y = r + DOWN[d], x = c + RIGHT[d];
        if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
        if (top[0] + mudflat[y][x] < best[y][x]) {
          best[y][x] = top[0] + mudflat[y][x];       //@ on
          heap.add(new long[] {best[y][x], y, x});   //@ on
        }
      }
    }
    return -1;
  }

  static long[] wadingTimes(int[][] mudflat, int[][] questions) {
    long[] answer = new long[questions.length];
    for (int i = 0; i < answer.length; i++) answer[i] = search(mudflat, questions[i]);
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

using Grid = vector<vector<int>>;

long long search(const Grid& mudflat, int r1, int c1, int r2, int c2) {
  static const int DOWN[] = {1, -1, 0, 0}, RIGHT[] = {0, 0, 1, -1};
  using Item = tuple<long long, int, int>;
  int rows = mudflat.size(), cols = mudflat[0].size();
  vector<vector<long long>> best(rows, vector<long long>(cols, LLONG_MAX));
  priority_queue<Item, vector<Item>, greater<>> heap;
  best[r1][c1] = mudflat[r1][c1];                    //@ start
  heap.push({best[r1][c1], r1, c1});                 //@ start
  while (!heap.empty()) {
    auto [time, r, c] = heap.top();
    heap.pop();
    if (r == r2 && c == c2) return time;             //@ goal
    if (time > best[r][c]) continue;
    for (int d = 0; d < 4; d++) {
      int y = r + DOWN[d], x = c + RIGHT[d];
      if (y < 0 || y >= rows || x < 0 || x >= cols) continue;
      if (time + mudflat[y][x] < best[y][x]) {
        best[y][x] = time + mudflat[y][x];           //@ on
        heap.push({best[y][x], y, x});               //@ on
      }
    }
  }
  return -1;
}

vector<long long> wadingTimes(const Grid& mudflat, const Grid& questions) {
  vector<long long> answer;
  for (const auto& q : questions) answer.push_back(search(mudflat, q[0], q[1], q[2], q[3]));
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'saw',
      name: 'Saw the strip in the middle, again and again',
      time: 'O((n log n + q) · rows · log cols)', space: 'O(n + q)', growth: false,
      cost: 'The strip is halved at most 11 times. On each level the pieces have at most 12,000 squares together, and each is searched from 8 gates: about a million squares in all. A question looks at 8 gates on each level, 2.6 million looks for 30,000 of them.',
      idea: [
        'Take the middle column and start a search from each of its squares, over the whole piece. Then you know for every square how long it takes to each of these 8 gates. If the walk of a question goes through a gate `g`, it takes `time(a, g) + time(g, b)`, and the minutes of `g` were counted twice, so take them off once. Try all 8 gates for **every** question of the piece.',
        'Questions with a square on each side of the column, or on it, are finished. They cannot avoid it. If both squares lie on the same side, the best walk may still have gone through the middle and back, and that is noted now. What is left is a walk that never touches the middle column. So give the question to this half and do the same there, with a strip half as long.',
      ],
      right: [
        'Look at the quickest walk for a question and at all cuts on the way down. Sooner or later one of them touches this walk: the cut columns take away everything in the end. Take the first one that does. Until then the walk lay completely inside the piece, so the question was sent along with it, and the search inside the piece sees the whole walk.',
        'At the gate where the walk touches the cut, both parts of it are quickest walks themselves, so the sum is exactly its time. And no sum is ever too small, because it always belongs to a walk that exists.',
      ],
      use: 'When all questions are known and the network falls into two halves as soon as a few places are taken out: narrow grids, trees, road maps with few bridges. For a wide grid always saw the longer side.',
      views: { strip: { type: 'grid', label: 'minutes, with the cut in orange', look: 'map' }, times: { type: 'grid', label: 'time from the gate, inside the piece', look: 'map' }, answer: { type: 'row', label: 'quickest so far, by question' } },
      *steps({ mudflat, questions }) {
        const rows = mudflat.length, cols = mudflat[0].length, answer = questions.map(() => Infinity), frame = { top: range(0, cols), left: range(0, rows) }, empty = mudflat.map((x) => x.map(() => ''))
        const outside = (left, right) => range(0, rows).flatMap((r) => range(0, cols).filter((c) => c < left || c >= right).map((c) => [r, c]))
        const draw = (at, says, strip, times, better = []) => ({ at, say: says, strip: { rows: mudflat, ...frame, tone: strip }, times: { ...frame, ...times }, answer: { cells: answer.map(text), tone: { now: better } } })
        const list = (asked) => (asked.length === 1 ? `question ${asked[0]}` : `questions ${asked.slice(0, -1).join(', ')} and ${asked.at(-1)}`)
        function* cut(left, right, asked) {
          if (!asked.length) return
          const mid = (left + right) >> 1, line = range(0, rows).map((r) => [r, mid])
          yield draw('saw', `${right - left === cols ? `The whole strip, with ${list(asked)}` : `Columns ${left} to ${right - 1}, with ${list(asked)}`}. Saw at column ${mid}. Its squares are the gates.`, { now: line, gone: outside(left, right) }, { rows: empty })
          for (const gate of line) {
            const { best } = wave(mudflat, gate, left, right), own = mudflat[gate[0]][mid], better = [], parts = []
            for (const i of asked) {
              const [r1, c1, r2, c2] = questions[i], x = best[r1][c1], y = best[r2][c2], t = x + y - own
              parts.push(`${i}: ${x} + ${y} − ${own} = ${t}`)
              if (t < answer[i]) { answer[i] = t; better.push(i) }
            }
            yield draw(['wave', 'ask'], `Gate ${say(gate)}. Question ${parts.slice(0, 3).join(', question ')}${parts.length > 3 ? ' and so on' : ''}.${better.length ? '' : ' Nothing gets better.'}`, { now: [gate], pair: line.filter((x) => x !== gate), gone: outside(left, right) }, { rows: best.map((x) => x.map(text)), tone: { now: [gate], good: asked.flatMap((i) => [questions[i].slice(0, 2), questions[i].slice(2)]).filter(([r, c]) => r !== gate[0] || c !== gate[1]), gone: outside(left, right) } }, better)
          }
          yield* cut(left, mid, asked.filter((i) => Math.max(questions[i][1], questions[i][3]) < mid))
          yield* cut(mid + 1, right, asked.filter((i) => Math.min(questions[i][1], questions[i][3]) > mid))
        }
        yield* cut(0, cols, questions.map((_, i) => i))
        yield draw('end', `No question is left that lies on one side of its last cut. The answers are ${answer.join(', ')}.`, {}, { rows: empty })
        return answer
      },
      code: {
        python: `
import heapq


def wading_times(mudflat, questions):
    rows, cols = len(mudflat), len(mudflat[0])
    # Squares numbered column by column, so that a piece is a range of numbers without gaps
    mud = [mudflat[r][c] for c in range(cols) for r in range(rows)]
    near = [[] for _ in mud]
    for v in range(len(mud)):
        if v % rows < rows - 1:
            near[v].append(v + 1)
            near[v + 1].append(v)
        if v + rows < len(mud):
            near[v].append(v + rows)
            near[v + rows].append(v)

    def search(gate, low, high):  # the times from a gate, inside the piece
        best = [float("inf")] * (high - low)
        best[gate - low] = mud[gate]
        heap = [(mud[gate], gate)]
        while heap:
            time, v = heapq.heappop(heap)
            if time > best[v - low]:
                continue
            for w in near[v]:
                if low <= w < high and time + mud[w] < best[w - low]:
                    best[w - low] = time + mud[w]
                    heapq.heappush(heap, (time + mud[w], w))
        return best

    ends = [(c1 * rows + r1, c2 * rows + r2) for r1, c1, r2, c2 in questions]
    answer = [float("inf")] * len(questions)

    def cut(left, right, asked):
        if not asked:
            return
        mid = (left + right) // 2                    #@ saw
        low, line, high = left * rows, mid * rows, right * rows        #@ saw
        for gate in range(line, line + rows):
            best = search(gate, low, high)           #@ wave
            for i in asked:
                a, b = ends[i]
                time = best[a - low] + best[b - low] - mud[gate]       #@ ask
                answer[i] = min(answer[i], time)     #@ ask
        cut(left, mid, [i for i in asked if max(ends[i]) < line])
        cut(mid + 1, right, [i for i in asked if min(ends[i]) >= line + rows])

    cut(0, cols, list(range(len(questions))))
    return answer                                    #@ end
`,
        js: `
// A small heap of pairs, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function wadingTimes(mudflat, questions) {
  const rows = mudflat.length, cols = mudflat[0].length;
  // Squares numbered column by column, so that a piece is a range of numbers without gaps
  const mud = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) mud.push(mudflat[r][c]);
  const near = mud.map((_, v) => {
    const list = [v - rows, v + rows];
    if (v % rows > 0) list.push(v - 1);
    if (v % rows < rows - 1) list.push(v + 1);
    return list;
  });

  // The times from a gate, inside the piece
  function search(gate, low, high) {
    const best = Array(high - low).fill(Infinity), heap = [[mud[gate], gate]];
    best[gate - low] = mud[gate];
    while (heap.length) {
      const [time, v] = takeLeast(heap);
      if (time > best[v - low]) continue;
      for (const w of near[v]) {
        if (w < low || w >= high || time + mud[w] >= best[w - low]) continue;
        best[w - low] = time + mud[w];
        add(heap, [time + mud[w], w]);
      }
    }
    return best;
  }

  const ends = questions.map(([r1, c1, r2, c2]) => [c1 * rows + r1, c2 * rows + r2]);
  const answer = questions.map(() => Infinity);

  function cut(left, right, asked) {
    if (!asked.length) return;
    const mid = (left + right) >> 1;                 //@ saw
    const low = left * rows, line = mid * rows, high = right * rows;   //@ saw
    for (let gate = line; gate < line + rows; gate++) {
      const best = search(gate, low, high);          //@ wave
      for (const i of asked) {
        const [a, b] = ends[i];
        const time = best[a - low] + best[b - low] - mud[gate];        //@ ask
        answer[i] = Math.min(answer[i], time);       //@ ask
      }
    }
    cut(left, mid, asked.filter((i) => Math.max(...ends[i]) < line));
    cut(mid + 1, right, asked.filter((i) => Math.min(...ends[i]) >= line + rows));
  }

  cut(0, cols, questions.map((_, i) => i));
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int rows;
  static int[] mud;
  static int[][] ends;
  static long[] answer;

  // The times from a gate, inside the piece
  static long[] search(int gate, int low, int high) {
    long[] best = new long[high - low];
    Arrays.fill(best, Long.MAX_VALUE);
    best[gate - low] = mud[gate];
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {mud[gate], gate});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int v = (int) top[1], row = v % rows;
      if (top[0] > best[v - low]) continue;
      int above = row > 0 ? v - 1 : -1, below = row < rows - 1 ? v + 1 : -1;
      for (int w : new int[] {v - rows, v + rows, above, below}) {
        if (w < low || w >= high || top[0] + mud[w] >= best[w - low]) continue;
        best[w - low] = top[0] + mud[w];
        heap.add(new long[] {best[w - low], w});
      }
    }
    return best;
  }

  static void cut(int left, int right, List<Integer> asked) {
    if (asked.isEmpty()) return;
    int mid = (left + right) / 2;                    //@ saw
    int low = left * rows, line = mid * rows, high = right * rows;     //@ saw
    for (int gate = line; gate < line + rows; gate++) {
      long[] best = search(gate, low, high);         //@ wave
      for (int i : asked) {
        int a = ends[i][0] - low, b = ends[i][1] - low;
        long time = best[a] + best[b] - mud[gate];   //@ ask
        answer[i] = Math.min(answer[i], time);       //@ ask
      }
    }
    List<Integer> before = new ArrayList<>(), after = new ArrayList<>();
    for (int i : asked) {
      if (Math.max(ends[i][0], ends[i][1]) < line) before.add(i);
      if (Math.min(ends[i][0], ends[i][1]) >= line + rows) after.add(i);
    }
    cut(left, mid, before);
    cut(mid + 1, right, after);
  }

  static long[] wadingTimes(int[][] mudflat, int[][] questions) {
    int cols = mudflat[0].length;
    rows = mudflat.length;
    // Squares numbered column by column, so that a piece is a range of numbers without gaps
    mud = new int[rows * cols];
    for (int v = 0; v < mud.length; v++) mud[v] = mudflat[v % rows][v / rows];
    ends = new int[questions.length][];
    answer = new long[questions.length];
    Arrays.fill(answer, Long.MAX_VALUE);
    List<Integer> asked = new ArrayList<>();
    for (int i = 0; i < ends.length; i++) {
      int[] q = questions[i];
      ends[i] = new int[] {q[1] * rows + q[0], q[3] * rows + q[2]};
      asked.add(i);
    }
    cut(0, cols, asked);
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int rows;
vector<int> mud;
vector<pair<int, int>> squares;
vector<long long> answer;

// The times from a gate, inside the piece
vector<long long> search(int gate, int low, int high) {
  vector<long long> best(high - low, LLONG_MAX);
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  best[gate - low] = mud[gate];
  heap.push({mud[gate], gate});
  while (!heap.empty()) {
    auto [time, v] = heap.top();
    heap.pop();
    if (time > best[v - low]) continue;
    int row = v % rows, above = row > 0 ? v - 1 : -1, below = row < rows - 1 ? v + 1 : -1;
    for (int w : {v - rows, v + rows, above, below}) {
      if (w < low || w >= high || time + mud[w] >= best[w - low]) continue;
      best[w - low] = time + mud[w];
      heap.push({best[w - low], w});
    }
  }
  return best;
}

void cut(int left, int right, const vector<int>& asked) {
  if (asked.empty()) return;
  int mid = (left + right) / 2;                      //@ saw
  int low = left * rows, line = mid * rows, high = right * rows;       //@ saw
  for (int gate = line; gate < line + rows; gate++) {
    vector<long long> best = search(gate, low, high);          //@ wave
    for (int i : asked) {
      int a = squares[i].first - low, b = squares[i].second - low;
      long long time = best[a] + best[b] - mud[gate];          //@ ask
      answer[i] = min(answer[i], time);              //@ ask
    }
  }
  vector<int> before, after;
  for (int i : asked) {
    if (max(squares[i].first, squares[i].second) < line) before.push_back(i);
    if (min(squares[i].first, squares[i].second) >= line + rows) after.push_back(i);
  }
  cut(left, mid, before);
  cut(mid + 1, right, after);
}

vector<long long> wadingTimes(const vector<vector<int>>& mudflat,
                              const vector<vector<int>>& questions) {
  int cols = mudflat[0].size();
  rows = mudflat.size();
  // Squares numbered column by column, so that a piece is a range of numbers without gaps
  mud.clear();
  for (int c = 0; c < cols; c++) {
    for (int r = 0; r < rows; r++) mud.push_back(mudflat[r][c]);
  }
  squares.clear();
  vector<int> asked;
  for (const auto& q : questions) {
    asked.push_back(squares.size());
    squares.push_back({q[1] * rows + q[0], q[3] * rows + q[2]});
  }
  answer.assign(questions.size(), LLONG_MAX);
  cut(0, cols, asked);
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Asks only the questions that the cut divides', js: changed({ only: '!(Math.max(a, b) < line) && !(Math.min(a, b) >= line + R)' }) },
    { name: 'Saws the strip only once', js: changed({ again: false }) },
    { name: 'Searches from one square of each cut only', js: changed({ gates: 'gate < line + 1' }) },
    { name: 'Never takes a step back to the left', js: `
function wadingTimes(mudflat, questions) {
  const R = mudflat.length;
  return questions.map(([r1, c1, r2, c2]) => {
    if (c1 > c2) [r1, c1, r2, c2] = [r2, c2, r1, c1];
    let best = mudflat.map((row, r) => { let sum = 0; for (let y = Math.min(r, r1); y <= Math.max(r, r1); y++) sum += mudflat[y][c1]; return sum; });
    for (let c = c1 + 1; c <= c2; c++) {
      best = best.map((x, r) => x + mudflat[r][c]);
      for (let r = 1; r < R; r++) best[r] = Math.min(best[r], best[r - 1] + mudflat[r][c]);
      for (let r = R - 2; r >= 0; r--) best[r] = Math.min(best[r], best[r + 1] + mudflat[r][c]);
    }
    return best[r2];
  });
}
` },
    { name: 'Searches with a plain queue', js: changed({ take: 'todo.shift()' }) },
  ],
  mistakes: [
    { title: 'Sending questions down without asking them', text: 'If both squares lie on the same side, it is tempting to hand the question on at once. But the quickest walk may go over the middle column and come back, and the smaller piece no longer knows that way.', wrong: 'Asks only the questions that the cut divides', shows: { mudflat: [[1, 1, 1], [20, 20, 1], [1, 1, 1]], questions: [[0, 0, 2, 0]] } },
    { title: 'Being content with the first cut', text: 'After the first cut every question has a number, but for two squares on the same side it is only the best walk over the middle. The walks that stay on their side still have to be looked at.', wrong: 'Saws the strip only once', shows: { mudflat: [[2, 1, 6, 1, 3]], questions: [[0, 0, 0, 1]] } },
    { title: 'Walking only towards the goal', text: 'Column by column from left to right is quick and short to write. But in mud a good way may lead back first.', wrong: 'Never takes a step back to the left', shows: { mudflat: [[1, 2, 70, 1], [1, 70, 70, 1], [1, 1, 1, 1]], questions: [[0, 1, 0, 3]] } },
    { title: 'One gate for the whole cut', text: 'A cut has as many gates as the strip has rows, and each question may use another one. Searching from only one of them forces every walk through it.', wrong: 'Searches from one square of each cut only', shows: { mudflat: [[9, 9, 9], [1, 1, 1]], questions: [[1, 0, 1, 2]] } },
  ],
  questions: [
    { q: 'What changes if the strip is as wide as it is long?', a: 'The idea stays, but always saw the longer side of the piece. A square of 100 by 100 has a cut with 100 gates, the next pieces are 50 wide, and the cuts get shorter as well. In all it costs about the square root of the number of cells times one search.' },
    { q: 'Could I answer each question at once, without knowing the others?', a: 'Yes, if you keep all times: for each square the times to the gates of its up to 11 cuts. That is at most 88 numbers for each of 12,000 squares. Then a question needs only the cuts its two squares have in common.' },
    { q: 'Why number the squares column by column?', a: 'Then a piece of the strip is a range of numbers without gaps. One comparison at each end says whether a neighbour is still inside, and the list of times is only as long as the piece.' },
    { q: 'Does the function call itself too deep?', a: 'No. Each call has half as many columns, so for 1,500 columns there are at most 11 calls inside each other.' },
  ],
  related: ['fewest-walls-to-break', 'shortest-path-in-a-weighted-graph', 'many-questions-in-a-network-with-few-extra-roads', 'points-inside-many-rectangles'],
}
