const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const cellsSaid = (list) => `${list.length === 1 ? 'cell' : 'cells'} ${words(list)}`
const from = (first, last) => (first === last ? `cell ${first}` : `cells ${first} to ${last}`)
// A row for each stroke, with its colour in the cells it covers. `tone` names strokes
function sheet(n, strokes, tone = {}) {
  if (!strokes.length) return { rows: [range(0, n).map(() => null)], tone: {} }
  const covered = (s) => range(strokes[s][0], strokes[s][1] + 1).map((i) => [s, i])
  return { rows: strokes.map(([first, last, colour]) => range(0, n).map((i) => (first <= i && i <= last ? colour : null))), top: range(0, n), left: strokes.map((_, s) => String(s)), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap(covered)])) }
}

export default {
  rank: 29016,
  title: 'Last colour after many strokes',
  known: ['union-find', 'reverse processing'],
  also: ['paint the fence backwards', 'interval painting offline', 'next free cell with dsu', 'reverse union find'],
  level: 'medium',
  sections: ['linked-lists', 'arrays'],
  parts: { 'offline-methods': 'offline-union-find' },
  tags: ['union-find', 'offline queries', 'intervals'],
  topics: ['dsu', 'arrays'],
  about: 'Children paint a long banner, and each stroke covers what was there before. Which colour does every cell show in the end?',

  task: [
    'A long paper banner is divided into `n` cells, numbered from 0. At the school fair one child after the other paints a stroke on it. `strokes[s] = [first, last, colour]` covers all cells from `first` to `last`, both included, and hides whatever was there.',
    'Colours are numbers from 1 on. Return a list with the colour that each cell shows after the last stroke. A cell that nobody has painted stays white, and for that write 0.',
  ],
  call: {
    name: 'finalColours',
    takes: {
      n: { type: 'int', label: 'Cells', min: 1, max: 200000, most: 9 },
      strokes: { type: 'int[][]', label: 'Strokes: first, last, colour', min: 0, max: 1000000, least: 0, upTo: 200000, most: 6 },
    },
    gives: 'int[]',
    valid({ n, strokes }) {
      for (const s of strokes) {
        if (s.length !== 3) return 'Strokes: each one needs three numbers, first, last and colour.'
        if (s[0] > s[1]) return `Strokes: ${s[0]} to ${s[1]} ends before it begins.`
        if (s[1] >= n) return `Strokes: there is no cell ${s[1]}. The last one is ${n - 1}.`
        if (s[2] < 1) return 'Strokes: 0 stands for white, so a colour has to be at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 7, strokes: [[1, 4, 3], [3, 6, 8], [1, 2, 5], [4, 4, 2]] }, out: [0, 5, 5, 8, 2, 8, 8], why: 'Colour 3 is gone completely: 5 covers cells 1 and 2, and 8 covers 3 and 4. The last stroke puts a 2 onto cell 4, in the middle of the 8. Cell 0 stays white.' },
    { in: { n: 3, strokes: [[0, 2, 7], [0, 2, 4]] }, out: [4, 4, 4], why: 'The second stroke covers the whole first one.' },
  ],
  limits: [
    { is: '1 to 200,000 cells', so: 'The answer has one number for each cell, so a walk over all of them is fine. One walk for each stroke is not.' },
    { is: '0 to 200,000 strokes', so: 'If all of them go from end to end, 40 billion cells get painted, and nearly all of that is hidden again.' },
  ],
  hints: [
    'Most of the paint is never seen. Which stroke can be painted without any fear that something will cover it?',
    'Begin with the last stroke and go back in time. A cell that already has a colour keeps it. What is slow about that now?',
    'Walking over painted cells again and again is the slow part. Let each cell point to the next one that may still be free, and shorten these ways whenever you walk along them.',
  ],
  asks: {
    views: { strokes: { type: 'grid', look: 'table', label: 'a row for each stroke, the first on top' }, cells: { type: 'row', label: 'colour of each cell' } },
    *steps({ n, strokes }) {
      const cells = Array(n).fill(0)
      yield { say: `A banner with ${n} white cells, and ${strokes.length} strokes one after the other.`, strokes: sheet(n, strokes), cells: { cells: [...cells] } }
      for (const [s, [first, last, colour]] of strokes.entries()) {
        const hidden = range(first, last + 1).filter((i) => cells[i])
        cells.fill(colour, first, last + 1)
        yield { say: `Stroke ${s} puts colour ${colour} on ${cellsSaid(range(first, last + 1))}.${hidden.length ? ` ${first === last ? 'It' : hidden.length === 1 ? 'One of them' : hidden.length === last - first + 1 ? 'All of them' : `${hidden.length} of them`} had another colour before.` : ''}`, strokes: sheet(n, strokes, { now: [s] }), cells: { cells: [...cells], tone: { now: range(first, last + 1) } } }
      }
      yield { say: `This is what you return. ${cells.includes(0) ? 'A 0 stands for a cell that is still white.' : 'No cell is white any more.'}`, strokes: sheet(n, strokes), cells: { cells: [...cells], tone: { good: range(0, n) } } }
    },
  },
  hidden: [
    { name: 'No stroke at all', in: { n: 3, strokes: [] }, breaks: 'Looking for the last stroke when there is none. The banner stays white, so the answer is three times 0.', catches: ['Writes −1 for white'] },
    { name: 'One cell', in: { n: 1, strokes: [[0, 0, 6]] }, breaks: 'Stopping before `last`. A stroke from 0 to 0 paints one cell.', catches: ['Leaves out the last cell'] },
    { name: 'The first one underneath', in: { n: 4, strokes: [[0, 3, 1], [1, 2, 9]] }, breaks: 'Leaving painted cells alone while going forwards. Then the first stroke wins, and not the last.', catches: ['Lets the first stroke win'] },
    { name: 'A small number on top', in: { n: 4, strokes: [[0, 2, 9], [2, 3, 1]] }, breaks: 'Comparing colours instead of times. 1 came after 9, so cell 2 shows 1.', catches: ['Lets the largest colour win'] },
    { name: 'Both ends are covered', in: { n: 5, strokes: [[0, 4, 3], [0, 1, 7], [4, 4, 8]] }, breaks: 'Skipping a stroke when both of its ends have a colour. Between them cells 2 and 3 are still free.', catches: ['Skips a stroke when its ends are painted'] },
    { name: 'A gap in the middle', in: { n: 6, strokes: [[1, 5, 4], [0, 2, 6], [4, 5, 9]] }, breaks: 'Taking a stroke for hidden because something lies on its beginning and its end. Cell 3 still shows the 4 of the first one.', catches: ['Skips a stroke when its ends are painted'] },
    { name: 'The same stroke again', in: { n: 4, strokes: [[1, 3, 2], [1, 3, 5], [1, 3, 2]] }, breaks: 'Jumping behind the last cell. The stroke touches the end of the banner, and the second time nothing is free there.' },
    { name: 'Largest size, from end to end', size: 200000, make: (r, n) => ({ n, strokes: range(0, n).map((s) => [0, n - 1, s === n - 1 ? 1000000 : r.int(1, 1000000)]) }), want: ({ n }) => Array(n).fill(1000000), breaks: 'Painting each stroke. All 200,000 go over the whole banner, and only the last one is seen.', catches: ['paint-it-all'] },
    { name: 'Largest size, long ones and then dots', size: 200000, make: (r, n) => { const half = n >> 1, dots = r.shuffle(range(0, n)).slice(0, n - half); return { n, strokes: [...range(0, half).map(() => [0, n - 1, r.int(1, 1000000)]), ...dots.map((i) => [i, i, r.int(1, 1000000)])] } }, breaks: 'Going backwards, but cell by cell. The dots fill half of the banner, and then 100,000 long strokes walk over what is painted already.', catches: ['paint-it-all', 'Leaves out the last cell'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Painting each stroke. On average one covers a third of the banner, and that makes more than 13 billion cells.', catches: ['paint-it-all', 'Lets the largest colour win'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 9), top = size ? 1000000 : 9
    return { n, strokes: r.list(size ?? r.int(0, 6), () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b), r.int(1, top)] }) }
  },
  worst: (n) => ({ n, strokes: range(0, n).map((s) => [s >> 1, n - 1 - ((s * 7) % Math.max(1, n >> 2)), s + 1]) }),

  approaches: [
    {
      id: 'paint-it-all',
      name: 'Paint every stroke',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'Each of the m strokes can cover all n cells. For 200,000 of both that is 40 billion times a colour is written, and most of it is covered again.',
      idea: [
        'Begin with a list of zeros. Take the strokes in their order and write the colour into every cell from `first` to `last`.',
        'A later stroke writes over an earlier one, as the paint does.',
      ],
      right: 'After each stroke the list shows the banner exactly as it looks at that moment, because writing replaces the old colour. So it is right after the last stroke too.',
      use: 'When the strokes are short, or the banner is.',
      views: { strokes: { type: 'grid', look: 'table', label: 'a row for each stroke, the first on top' }, cells: { type: 'row', label: 'colour of each cell' } },
      *steps({ n, strokes }) {
        const cells = Array(n).fill(0)
        yield { at: 'begin', say: `All ${n} cells are white.`, vars: {}, strokes: sheet(n, strokes), cells: { cells: [...cells] } }
        for (const [s, [first, last, colour]] of strokes.entries()) {
          const lost = range(first, last + 1).filter((i) => cells[i]).length
          cells.fill(colour, first, last + 1)
          yield { at: 'paint', say: `Write ${colour} into ${cellsSaid(range(first, last + 1))}. ${lost ? `The paint that was on ${first === last ? 'it' : lost === 1 ? 'one of them' : `${lost} of them`} is lost.` : 'Nothing was there before.'}`, vars: { first, last, colour }, strokes: sheet(n, strokes, { now: [s] }), cells: { cells: [...cells], tone: { now: range(first, last + 1) } } }
        }
        yield { at: 'end', say: 'All strokes are painted.', vars: {}, strokes: sheet(n, strokes), cells: { cells: [...cells], tone: { good: range(0, n) } } }
        return cells
      },
      code: {
        python: `
def final_colours(n, strokes):
    cells = [0] * n                              #@ begin
    for first, last, colour in strokes:          #@ paint
        for i in range(first, last + 1):         #@ paint
            cells[i] = colour                    #@ paint
    return cells                                 #@ end
`,
        js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0);                        //@ begin
  for (const [first, last, colour] of strokes) {             //@ paint
    for (let i = first; i <= last; i++) cells[i] = colour;   //@ paint
  }
  return cells;                                              //@ end
}
`,
        java: `
class Solution {
  static int[] finalColours(int n, int[][] strokes) {
    int[] cells = new int[n];                                //@ begin
    for (int[] stroke : strokes) {                           //@ paint
      int last = stroke[1], colour = stroke[2];              //@ paint
      for (int i = stroke[0]; i <= last; i++) cells[i] = colour;  //@ paint
    }
    return cells;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> finalColours(int n, const vector<vector<int>>& strokes) {
  vector<int> cells(n);                                      //@ begin
  for (const auto& stroke : strokes) {                       //@ paint
    int last = stroke[1], colour = stroke[2];                //@ paint
    for (int i = stroke[0]; i <= last; i++) cells[i] = colour;  //@ paint
  }
  return cells;                                              //@ end
}
`,
      },
    },
    {
      id: 'latest-stroke-at-each-cell',
      name: 'Walk along the banner with a heap',
      time: 'O(n + m log m)', space: 'O(n + m)', growth: false,
      cost: 'Each of the m strokes goes into the heap once and comes out at most once, and both cost log m steps. The walk itself visits the n cells once.',
      idea: [
        'Go along the cells instead of the strokes. At each cell ask which of the strokes that cover it came last.',
        'Put a stroke into a heap when the walk reaches its first cell. The heap has the latest stroke on top. A stroke that ended before this cell is thrown out as soon as it comes to the top.',
      ],
      right: 'At cell i the heap holds every stroke that began at i or before, except some that are over. When the top one is not over, it covers i, and no later stroke that covers i exists, as it would be above it.',
      use: 'When the cells come one after the other, for example from a file, and the strokes are sorted by their beginning.',
      views: { strokes: { type: 'grid', look: 'table', label: 'a row for each stroke, the first on top' }, heap: { type: 'set', label: 'numbers of the strokes in the heap' }, cells: { type: 'row', label: 'colour of each cell' } },
      *steps({ n, strokes }) {
        const cells = Array(n).fill(null), starting = range(0, n).map((i) => strokes.flatMap(([first], s) => (first === i ? [s] : [])))
        let heap = []
        yield { at: 'begin', say: 'Note for each cell which strokes begin there.', vars: {}, strokes: sheet(n, strokes), heap: { cells: [] }, cells: { cells: [...cells] } }
        for (let i = 0; i < n; i++) {
          const over = []
          heap = [...heap, ...starting[i]].sort((a, b) => b - a)
          while (heap.length && strokes[heap[0]][1] < i) over.push(heap.shift())
          cells[i] = heap.length ? strokes[heap[0]][2] : 0
          const news = [starting[i].length ? `${starting[i].length === 1 ? 'stroke' : 'strokes'} ${words(starting[i])} ${starting[i].length === 1 ? 'begins' : 'begin'}` : '', over.length ? `${over.length === 1 ? 'stroke' : 'strokes'} ${words(over)} ${over.length === 1 ? 'is' : 'are'} over` : ''].filter(Boolean).join(', ')
          yield { at: [...(starting[i].length ? ['enter'] : []), ...(over.length ? ['over'] : []), 'top'], say: `Cell ${i}${news ? `: ${news}` : ''}. ${heap.length ? `The latest one here is stroke ${heap[0]}, so the colour is ${cells[i]}.` : 'No stroke covers it, so it is white.'}`, vars: { i }, strokes: sheet(n, strokes, { now: heap.slice(0, 1), pair: heap.slice(1) }), heap: { cells: [...heap], tone: { now: heap.slice(0, 1) } }, cells: { cells: [...cells], tone: { now: [i] } } }
        }
        yield { at: 'end', say: 'Every cell has been visited once.', vars: {}, strokes: sheet(n, strokes), heap: { cells: [] }, cells: { cells: [...cells], tone: { good: range(0, n) } } }
        return cells
      },
      code: {
        python: `
from heapq import heappop, heappush

def final_colours(n, strokes):
    starting = [[] for _ in range(n)]                        #@ begin
    for number, stroke in enumerate(strokes):                #@ begin
        starting[stroke[0]].append(number)                   #@ begin
    heap, cells = [], [0] * n                                #@ begin
    for i in range(n):
        for number in starting[i]:
            heappush(heap, -number)                          #@ enter
        while heap and strokes[-heap[0]][1] < i:
            heappop(heap)                                    #@ over
        if heap:                                             #@ top
            cells[i] = strokes[-heap[0]][2]                  #@ top
    return cells                                             #@ end
`,
        js: `
function finalColours(n, strokes) {
  const starting = Array.from({ length: n }, () => []);      //@ begin
  strokes.forEach(([first], number) => starting[first].push(number));  //@ begin
  const heap = [], cells = new Array(n).fill(0);             //@ begin
  const push = (number) => {
    let i = heap.push(number) - 1;
    for (let up = (i - 1) >> 1; i > 0 && heap[up] < number; i = up, up = (i - 1) >> 1) {
      heap[i] = heap[up];
    }
    heap[i] = number;
  };
  const pop = () => {
    const number = heap.pop();
    if (!heap.length) return;
    let i = 0;
    for (let kid = 1; kid < heap.length; kid = 2 * i + 1) {
      if (heap[kid + 1] > heap[kid]) kid++;
      if (heap[kid] <= number) break;
      heap[i] = heap[kid];
      i = kid;
    }
    heap[i] = number;
  };
  for (let i = 0; i < n; i++) {
    for (const number of starting[i]) push(number);          //@ enter
    while (heap.length && strokes[heap[0]][1] < i) pop();    //@ over
    if (heap.length) cells[i] = strokes[heap[0]][2];         //@ top
  }
  return cells;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] finalColours(int n, int[][] strokes) {
    List<List<Integer>> starting = new ArrayList<>();        //@ begin
    for (int i = 0; i < n; i++) starting.add(new ArrayList<>());  //@ begin
    for (int s = 0; s < strokes.length; s++) starting.get(strokes[s][0]).add(s);  //@ begin
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());  //@ begin
    int[] cells = new int[n];                                //@ begin
    for (int i = 0; i < n; i++) {
      heap.addAll(starting.get(i));                          //@ enter
      while (!heap.isEmpty() && strokes[heap.peek()][1] < i) heap.poll();  //@ over
      if (!heap.isEmpty()) cells[i] = strokes[heap.peek()][2];  //@ top
    }
    return cells;                                            //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> finalColours(int n, const vector<vector<int>>& strokes) {
  vector<vector<int>> starting(n);                           //@ begin
  const int m = strokes.size();                              //@ begin
  for (int s = 0; s < m; s++) starting[strokes[s][0]].push_back(s);  //@ begin
  priority_queue<int> heap;                                  //@ begin
  vector<int> cells(n);                                      //@ begin
  for (int i = 0; i < n; i++) {
    for (int s : starting[i]) heap.push(s);                  //@ enter
    while (!heap.empty() && strokes[heap.top()][1] < i) heap.pop();  //@ over
    if (!heap.empty()) cells[i] = strokes[heap.top()][2];    //@ top
  }
  return cells;                                              //@ end
}
`,
      },
    },
    {
      id: 'backwards-to-the-next-free-cell',
      name: 'Go backwards and jump to the next free cell',
      time: 'O((n + m) log n)', space: 'O(n)', growth: false,
      cost: 'Every one of the n cells is painted once at most, and each of the m strokes looks once for a free cell that is not there. Since each walk halves the way it takes, one search costs log n steps on average at most, and in practice two or three.',
      idea: [
        'Begin with the last stroke. Nothing comes after it, so all its cells keep this colour. The one before it may only paint cells that are still free, and so on.',
        'In `next` each cell points to itself while it is free. Once painted it points to the cell behind it. Following the pointers from any cell leads to the next free one.',
        'To keep these ways short, let every cell you pass point one step further ahead. And put one more cell behind the end: it is never painted, so each walk stops there at the latest.',
      ],
      right: 'Going backwards, a cell gets its colour from the first stroke that reaches it, and that is the last one in time. Cells that are skipped have a colour from a later stroke already. The pointers never lead past a free cell, because only painted cells point ahead, and always to the first free one or to a painted one before it.',
      use: 'Whenever later things cover earlier ones and only the final picture counts. The same pointers find the next free seat, day or number.',
      views: { strokes: { type: 'grid', look: 'table', label: 'a row for each stroke, the first on top' }, cells: { type: 'row', label: 'colour of each cell' }, next: { type: 'row', label: 'next: where to look for a free cell' } },
      *steps({ n, strokes }) {
        const cells = Array(n).fill(0), next = range(0, n + 1)
        const free = (i) => { while (next[i] !== i) { next[i] = next[next[i]]; i = next[i] } return i }
        yield { at: 'begin', say: `All cells are free and point to themselves. Cell ${n} is the one behind the end.`, vars: {}, strokes: sheet(n, strokes), cells: { cells: [...cells] }, next: { cells: [...next] } }
        for (let s = strokes.length - 1; s >= 0; s--) {
          const [first, last, colour] = strokes[s], start = free(first), painted = []
          const before = next.slice()
          let i = start
          while (i <= last) { cells[i] = colour; next[i] = i + 1; painted.push(i); i = free(i) }
          const skipped = range(first, last + 1).filter((x) => !painted.includes(x))
          yield { at: ['back', 'search', ...(painted.length ? ['paint'] : [])], say: `Stroke ${s}, ${from(first, last)}. ${painted.length ? `${skipped.length ? `Skip ${cellsSaid(skipped)}, and paint` : 'Paint'} ${cellsSaid(painted)} with ${colour}.` : `From ${first} the pointers lead to ${start}. Nothing is free, so nobody sees colour ${colour}.`}`, vars: { first, last, colour }, strokes: sheet(n, strokes, { now: [s], gone: range(s + 1, strokes.length) }), cells: { cells: [...cells], tone: { now: painted, gone: skipped } }, next: { cells: [...next], tone: { now: range(0, n).filter((x) => next[x] !== before[x]) } } }
        }
        yield { at: 'end', say: 'The first stroke has had its turn as well. What is still free was never painted.', vars: {}, strokes: sheet(n, strokes), cells: { cells: [...cells], tone: { good: range(0, n) } }, next: { cells: [...next] } }
        return cells
      },
      code: {
        python: `
def final_colours(n, strokes):
    cells, next_free = [0] * n, list(range(n + 1))           #@ begin

    def free(i):
        while next_free[i] != i:                             #@ search
            next_free[i] = next_free[next_free[i]]           #@ search
            i = next_free[i]                                 #@ search
        return i                                             #@ search

    for first, last, colour in reversed(strokes):            #@ back
        i = free(first)                                      #@ search
        while i <= last:
            cells[i] = colour                                #@ paint
            next_free[i] = i + 1                             #@ paint
            i = free(i)                                      #@ paint
    return cells                                             #@ end
`,
        js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0);                        //@ begin
  const next = Array.from({ length: n + 1 }, (_, i) => i);   //@ begin
  const free = (i) => {
    while (next[i] !== i) {                                  //@ search
      next[i] = next[next[i]];                               //@ search
      i = next[i];                                           //@ search
    }
    return i;                                                //@ search
  };
  for (let s = strokes.length - 1; s >= 0; s--) {            //@ back
    const [first, last, colour] = strokes[s];                //@ back
    for (let i = free(first); i <= last; i = free(i)) {      //@ search
      cells[i] = colour;                                     //@ paint
      next[i] = i + 1;                                       //@ paint
    }
  }
  return cells;                                              //@ end
}
`,
        java: `
class Solution {
  static int[] next;

  static int free(int i) {
    while (next[i] != i) {                                   //@ search
      next[i] = next[next[i]];                               //@ search
      i = next[i];                                           //@ search
    }
    return i;                                                //@ search
  }

  static int[] finalColours(int n, int[][] strokes) {
    int[] cells = new int[n];                                //@ begin
    next = new int[n + 1];                                   //@ begin
    for (int i = 0; i <= n; i++) next[i] = i;                //@ begin
    for (int s = strokes.length - 1; s >= 0; s--) {          //@ back
      int last = strokes[s][1];                              //@ back
      for (int i = free(strokes[s][0]); i <= last; i = free(i)) {  //@ search
        cells[i] = strokes[s][2];                            //@ paint
        next[i] = i + 1;                                     //@ paint
      }
    }
    return cells;                                            //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> finalColours(int n, const vector<vector<int>>& strokes) {
  vector<int> cells(n), next(n + 1);                         //@ begin
  iota(next.begin(), next.end(), 0);                         //@ begin
  auto free = [&](int i) {
    while (next[i] != i) {                                   //@ search
      next[i] = next[next[i]];                               //@ search
      i = next[i];                                           //@ search
    }
    return i;                                                //@ search
  };
  for (int s = (int)strokes.size() - 1; s >= 0; s--) {       //@ back
    int last = strokes[s][1];                                //@ back
    for (int i = free(strokes[s][0]); i <= last; i = free(i)) {  //@ search
      cells[i] = strokes[s][2];                              //@ paint
      next[i] = i + 1;                                       //@ paint
    }
  }
  return cells;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the first stroke win',
      js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0);
  for (const [first, last, colour] of strokes) {
    for (let i = first; i <= last; i++) if (!cells[i]) cells[i] = colour;
  }
  return cells;
}
`,
    },
    {
      name: 'Lets the largest colour win',
      js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0), next = Array.from({ length: n + 1 }, (_, i) => i);
  const free = (i) => { while (next[i] !== i) { next[i] = next[next[i]]; i = next[i]; } return i; };
  for (const [first, last, colour] of [...strokes].sort((a, b) => b[2] - a[2])) {
    for (let i = free(first); i <= last; i = free(i)) { cells[i] = colour; next[i] = i + 1; }
  }
  return cells;
}
`,
    },
    {
      name: 'Skips a stroke when its ends are painted',
      js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0);
  for (let s = strokes.length - 1; s >= 0; s--) {
    const [first, last, colour] = strokes[s];
    if (cells[first] && cells[last]) continue;
    for (let i = first; i <= last; i++) if (!cells[i]) cells[i] = colour;
  }
  return cells;
}
`,
    },
    {
      name: 'Leaves out the last cell',
      js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(0), next = Array.from({ length: n + 1 }, (_, i) => i);
  const free = (i) => { while (next[i] !== i) { next[i] = next[next[i]]; i = next[i]; } return i; };
  for (let s = strokes.length - 1; s >= 0; s--) {
    const [first, last, colour] = strokes[s];
    for (let i = free(first); i < last; i = free(i)) { cells[i] = colour; next[i] = i + 1; }
  }
  return cells;
}
`,
    },
    {
      name: 'Writes −1 for white',
      js: `
function finalColours(n, strokes) {
  const cells = new Array(n).fill(-1), next = Array.from({ length: n + 1 }, (_, i) => i);
  const free = (i) => { while (next[i] !== i) { next[i] = next[next[i]]; i = next[i]; } return i; };
  for (let s = strokes.length - 1; s >= 0; s--) {
    const [first, last, colour] = strokes[s];
    for (let i = free(first); i <= last; i = free(i)) { cells[i] = colour; next[i] = i + 1; }
  }
  return cells;
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping painted cells in the wrong direction', text: 'Leaving a painted cell alone is right only when you go backwards. Going forwards it gives each cell its first colour instead of its last.', wrong: 'Lets the first stroke win', shows: { n: 3, strokes: [[0, 1, 4], [1, 2, 6]] } },
    { title: 'Looking at the ends only', text: 'A stroke whose two ends are covered may still be seen in the middle. The pointers find such cells without looking at the covered ones one by one.', wrong: 'Skips a stroke when its ends are painted', shows: { n: 3, strokes: [[0, 2, 5], [0, 0, 1], [2, 2, 1]] } },
    { title: 'Running behind the end', text: 'When the last cell is painted, it points to a place behind it. Make the list of pointers one longer, and let that extra place point to itself.' },
    { title: 'Ways that stay long', text: 'Without shortening, a long painted stretch is walked through by every later search. One more line, which lets a cell point two steps ahead, is enough to stop that.' },
  ],
  questions: [
    { q: 'What has that to do with union-find?', a: 'It is one. A painted stretch together with the free cell behind it forms a group, and the free cell is its name. Painting a cell joins two groups, and the search for a free cell is the search for the name.' },
    { q: 'What if somebody asks in between for the colour of a cell?', a: 'Then going backwards does not help, because each question wants another moment. Keep the banner as a sorted set of pieces of one colour, and cut and remove pieces with each stroke. Every stroke adds only two or three, so that is quick as well.' },
    { q: 'How do I count the cells that show each stroke?', a: 'Count while painting backwards. A stroke that paints nothing is hidden completely, and its number is 0.' },
    { q: 'Can the cells be far more than the strokes?', a: 'Yes, if only the ends of the strokes are kept. Sort all ends, and between two neighbouring ones every cell has the same colour. So at most 400,000 pieces take the place of the cells.' },
  ],
  related: ['rows-and-columns-are-painted-over', 'fill-a-range-with-one-value', 'largest-rest-after-each-removal', 'points-inside-many-rectangles'],
}
