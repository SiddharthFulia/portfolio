const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const square = ([x, y]) => x * x + y * y
const name = (p) => `[${p.join(', ')}]`
const sum = ([x, y]) => `${x < 0 ? `(${x})` : x}² + ${y < 0 ? `(${y})` : y}² = ${square([x, y])}`
// The sizes k for which the k-th nearest is really nearer than the next one
const clearCuts = (points) => { const d = points.map(square).sort((a, b) => a - b); return range(1, d.length + 1).filter((k) => d[k - 1] !== d[k]) }
// The boats and, as the last point, the lighthouse itself
const map = (points, tone = {}, lit = []) => ({ points: [...points, [0, 0]], tone: { ...tone, kept: [points.length] }, lines: lit.map((i) => [points.length, i, 'now']) })

export default {
  rank: 258,
  title: 'The k nearest points around the origin',
  known: ['k nearest neighbours'],
  also: ['k closest points to origin', 'nearest points to zero'],
  level: 'medium',
  sections: ['sorting', 'geometry'],
  tags: ['heap', 'sorting', 'divide and conquer', 'geometry'],
  topics: ['heaps', 'sorting'],
  about: 'Out of many points on a map, give the k that lie nearest to the point 0, 0, in any order.',

  task: [
    'A lighthouse stands at the point 0, 0 of a sea chart. `points` tells where the boats are, each as a pair `[x, y]`. The keeper can talk to `k` boats and chooses those that are nearest, measured in a straight line.',
    'Return these `k` points, in any order. The answer is always clear: the k-th nearest boat is really nearer than the next one.',
  ],
  call: {
    name: 'nearestPoints',
    takes: {
      points: { type: 'int[][]', label: 'Boats', min: -10000, max: 10000, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'How many, k', min: 1, max: 100000 },
    },
    gives: 'int[][]',
    valid({ points, k }) {
      const odd = points.find((p) => p.length !== 2)
      if (odd) return `${name(odd)} is no point. Write two numbers, x and y.`
      if (k > points.length) return `k: there are only ${points.length} boats.`
      const d = points.map(square).sort((a, b) => a - b)
      if (d[k - 1] === d[k]) return `With k = ${k} there is a tie: the next boat is just as near. Try another k.`
    },
  },
  same: 'any order',
  examples: [
    { in: { points: [[4, 4], [3, 3], [-1, 2], [-6, 1], [0, -5], [2, -7], [6, 3]], k: 2 }, out: [[-1, 2], [3, 3]], why: 'The squared distances are 32, 18, 5, 37, 25, 53 and 45. The two smallest are 5 and 18.' },
    { in: { points: [[5, 0], [4, 4], [0, 9]], k: 1 }, out: [[5, 0]], why: 'The boat at 4, 4 has the smaller numbers, but its way of about 5.7 is longer than 5.' },
    { in: { points: [[-8, 0], [2, 2], [-3, -3]], k: 2 }, out: [[2, 2], [-3, -3]], why: 'West and south count like east and north. The minus says where a boat is, not how near.' },
  ],
  limits: [
    { is: '1 to 100,000 points', so: 'Sorting all of them takes about 1.7 million comparisons. Splitting takes a few hundred thousand looks.' },
    { is: 'Each coordinate between -10,000 and 10,000', so: 'The squared distance is 200,000,000 at most, so an `int` holds it.' },
    { is: 'k between 1 and the number of points', so: 'A tie between the last boat in and the first one out never happens.' },
  ],
  hints: [
    'How far is a boat at x, y? You only compare distances with each other. Do you need the root for that?',
    'Sorting all boats also puts those into order that are far out. If you walk through the list with room for only `k` boats, which one of them would you give up first?',
    'Or pick one boat and draw a circle through it. If enough boats lie inside, what do you still have to know about those outside?',
  ],
  asks: {
    views: { chart: { type: 'plane', label: 'boats around the lighthouse at 0, 0' }, squares: { type: 'row', label: 'x² + y² of each boat' } },
    *steps({ points, k }) {
      const d = points.map(square), draw = (say, tone = {}, lit = [], cells = d) => ({ say, vars: { k }, chart: map(points, tone, lit), squares: { cells, tone } })
      yield draw('Seven boats, and a lighthouse at 0, 0. k is 2, so the two nearest boats are wanted.', {}, [], [])
      yield draw('The straight way to the boat at 3, 3 is the root of 3² + 3² = 18, that is about 4.2.', { now: [1] }, [1])
      yield draw('Roots are not needed to compare. 32 is more than 18, so 4, 4 is farther away than 3, 3.', { pair: [0, 1] }, [0, 1])
      yield draw('0, -5 looks near, because one of its numbers is 0. But 5² = 25 is more than 18.', { bad: [4], pair: [1] }, [4, 1])
      yield draw('The smallest squares are 5 and 18. Asked for are the points, not their distances, in any order.', { good: [1, 2] }, [1, 2])
    },
  },
  cases: [
    { name: 'One boat', in: { points: [[3, -4]], k: 1 } },
    { name: 'All of them', in: { points: [[1, 1], [2, 0], [0, 3]], k: 3 } },
    { name: 'A boat right at the lighthouse', in: { points: [[0, 1], [0, 0], [2, 2]], k: 1 } },
    { name: 'Two boats at the same place', in: { points: [[2, 1], [6, 6], [2, 1], [5, 5]], k: 2 } },
    { name: 'Same distance on all sides', in: { points: [[3, 4], [-4, 3], [5, 0], [0, -5], [6, 0]], k: 4 } },
    { name: 'The sum of the numbers misleads', in: { points: [[7, 0], [5, 5], [4, 4]], k: 1 } },
    { name: 'The farthest come first', in: { points: [[9, 9], [8, 8], [7, 7], [1, 2], [2, 2]], k: 2 } },
    { name: 'As far out as possible', in: { points: [[10000, -10000], [-10000, 9999], [10000, 0]], k: 2 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const far = n > 8 ? 10000 : 7, points = r.list(n, () => [r.int(-far, far), r.int(-far, far)])
    return { points, k: r.pick(clearCuts(points)) }
  },
  worst(n) {
    const points = range(0, n).map((i) => [((i * 7919) % 20001) - 10000, ((i * 4051) % 19997) - 9998]), cuts = clearCuts(points)
    return { points, k: cuts[cuts.length >> 1] }
  },

  approaches: [
    {
      id: 'sort-by-distance',
      name: 'Sort all by distance',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Working out the squares takes n steps, sorting the boats costs the most. The space is for the sorted copy.',
      idea: [
        'The distance of a boat at `[x, y]` is the root of x² + y². The larger the number under the root, the larger the root, so compare x² + y² and leave the root out. That also avoids numbers with a point.',
        'Sort the boats by this number, the smallest first, and give back the first `k`.',
      ],
      right: 'Squares never get a minus, so it does not matter on which side of the lighthouse a boat lies. In the sorted order nobody behind place `k` is nearer than somebody before it, and a tie at the border is ruled out by the task.',
      use: 'When speed is no question, or when the boats are needed from the nearest to the farthest anyway.',
      views: { chart: { type: 'plane', label: 'boats around the lighthouse at 0, 0' }, squares: { type: 'row', label: 'squared distances' } },
      *steps({ points, k }) {
        const n = points.length, d = []
        yield { at: 'sort', say: `Looked for are the ${k === 1 ? 'nearest boat' : `${k} nearest boats`}. First measure how far each one is, as x² + y².`, vars: { k }, chart: map(points), squares: { cells: [] } }
        for (let i = 0; i < n; i++) {
          d.push(square(points[i]))
          yield { at: 'measure', say: `The boat at ${name(points[i])}: ${sum(points[i])}.`, vars: { k }, chart: map(points, { now: [i], pair: range(0, i) }, [i]), squares: { cells: d, tone: { now: [i] } } }
        }
        const order = range(0, n).sort((a, b) => d[a] - d[b]), near = order.slice(0, k)
        yield { at: 'sort', say: n > 1 ? `Sort the boats by this number, the nearest first. The rest behind place ${k} is sorted as well, although nobody needs it.` : 'One boat alone is in order already.', vars: { k }, chart: map(points), squares: { cells: order.map((i) => d[i]), tone: { now: range(0, k) } } }
        yield { at: 'take', say: `The first ${k === 1 ? 'one is' : `${k} are`} the answer: ${words(near.map((i) => name(points[i])))}.`, vars: { k }, chart: map(points, { good: near }, near), squares: { cells: order.map((i) => d[i]), tone: { good: range(0, k), gone: range(k, n) } } }
        return near.map((i) => points[i])
      },
      code: {
        python: `
def nearest_points(points, k):
    def square(p):
        return p[0] * p[0] + p[1] * p[1]     #@ measure

    order = sorted(points, key=square)       #@ sort
    return order[:k]                         #@ take
`,
        js: `
function nearestPoints(points, k) {
  const square = ([x, y]) => x * x + y * y;                         //@ measure
  const order = [...points].sort((a, b) => square(a) - square(b));  //@ sort
  return order.slice(0, k);                                         //@ take
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nearestPoints(int[][] points, int k) {
    int[][] order = points.clone();
    Arrays.sort(order, (a, b) -> square(a) - square(b));            //@ sort
    return Arrays.copyOf(order, k);                                 //@ take
  }

  static int square(int[] p) {
    return p[0] * p[0] + p[1] * p[1];                               //@ measure
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int square(const vector<int>& p) {
  return p[0] * p[0] + p[1] * p[1];                                 //@ measure
}

vector<vector<int>> nearestPoints(vector<vector<int>> points, int k) {
  sort(points.begin(), points.end(), [](const auto& a, const auto& b) {   //@ sort
    return square(a) < square(b);                                   //@ sort
  });
  points.resize(k);                                                 //@ take
  return points;                                                    //@ take
}
`,
      },
    },
    {
      id: 'heap-of-the-nearest',
      name: 'Keep the k nearest in a heap',
      time: 'O(n log k)', space: 'O(k)',
      cost: 'Each boat is compared with the top of the heap. If it goes in, it moves over at most log k levels.',
      idea: [
        'Walk through the boats and hold on to the `k` nearest so far. When a nearer one comes along, somebody has to leave, and that is always the **farthest** of the chosen ones.',
        'A heap has one end of its order on top and finds the next top in a few steps. So put the farthest on top. In Python the heap of the library has the smallest number on top, that is why the distance goes in with a minus.',
      ],
      right: 'After each boat the heap holds the `k` nearest of all seen so far. A boat that is farther than the top has `k` nearer ones before it and cannot be in the answer. A boat that is nearer beats the top, and then the top has `k` nearer ones before it and can go for good.',
      use: 'When the boats come in one after the other, or when there are far more of them than fit into memory. Only `k` have to be kept.',
      views: { chart: { type: 'plane', label: 'boats around the lighthouse at 0, 0' }, heap: { type: 'heap', label: 'squares of the chosen ones, farthest on top' } },
      *steps({ points, k }) {
        const n = points.length, heap = [], out = []
        const far = (i) => square(points[i])
        const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const rise = (at) => { while (at > 0 && far(heap[at]) > far(heap[(at - 1) >> 1])) { swap(at, (at - 1) >> 1); at = (at - 1) >> 1 } }
        const sink = () => { let at = 0; for (;;) { const kid = [2 * at + 1, 2 * at + 2].filter((c) => c < heap.length).sort((a, b) => far(heap[b]) - far(heap[a]))[0]; if (kid === undefined || far(heap[kid]) <= far(heap[at])) return; swap(at, kid); at = kid } }
        const draw = (at, say, i, tone = {}, mark = {}) => ({ at, say, vars: { k, ...(heap.length ? { top: far(heap[0]) } : {}) }, chart: map(points, { good: heap, gone: out, ...tone }, i === undefined ? [] : [i]), heap: { cells: heap.map(far), tone: mark } })
        yield draw('fill', `Looked for ${k === 1 ? 'is the nearest boat' : `are the ${k} nearest boats`}. The heap has room for ${k}, and the farthest of them is on top: it is the first to go.`)
        for (let i = 0; i < n; i++) {
          if (heap.length < k) {
            heap.push(i); rise(heap.length - 1)
            yield draw('fill', `${name(points[i])} has the square ${far(i)}. ${heap.length < k ? 'There is still room, so it is chosen for now.' : `It takes the last free place. The farthest of the chosen ones is ${name(points[heap[0]])} with ${far(heap[0])}.`}`, i, { now: [i] }, { now: [heap.indexOf(i)] })
          } else if (far(i) < far(heap[0])) {
            const old = heap[0]
            heap[0] = i; sink(); out.push(old)
            yield draw('replace', `${far(i)} for ${name(points[i])} is less than ${far(old)} on top. ${name(points[old])} leaves for good, and the farthest is ${far(heap[0])} now.`, i, { now: [i], bad: [old] }, { now: [heap.indexOf(i)] })
          } else {
            out.push(i)
            yield draw('compare', `${name(points[i])} has the square ${far(i)}. The top has ${far(heap[0])}, so ${k === 1 ? 'one boat is' : `${k} boats are`} nearer. It stays out for good.`, i, { bad: [i] }, { kept: [0] })
          }
        }
        yield draw('end', `Every boat had its turn. In the heap ${k === 1 ? 'is the nearest one' : `are the ${k} nearest ones`}: ${words(heap.map((i) => name(points[i])))}.`, undefined, {}, { good: range(0, k) })
        return heap.map((i) => points[i])
      },
      code: {
        python: `
import heapq

def nearest_points(points, k):
    heap = []
    for x, y in points:
        entry = (-(x * x + y * y), x, y)         #@ fill compare
        if len(heap) < k:                        #@ fill
            heapq.heappush(heap, entry)          #@ fill
        elif entry > heap[0]:                    #@ compare replace
            heapq.heapreplace(heap, entry)       #@ replace
    return [[x, y] for _, x, y in heap]          #@ end
`,
        js: `
function nearestPoints(points, k) {
  const square = ([x, y]) => x * x + y * y;
  const heap = [];
  for (const p of points) {
    if (heap.length < k) {                       //@ fill
      heap.push(p);                              //@ fill
      rise(heap, heap.length - 1, square);       //@ fill
    } else if (square(p) < square(heap[0])) {    //@ compare replace
      heap[0] = p;                               //@ replace
      sink(heap, 0, square);                     //@ replace
    }
  }
  return heap;                                   //@ end
}

function rise(heap, i, square) {
  while (i > 0 && square(heap[i]) > square(heap[(i - 1) >> 1])) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function sink(heap, i, square) {
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && square(heap[child + 1]) > square(heap[child])) child++;
    if (child >= heap.length || square(heap[child]) <= square(heap[i])) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nearestPoints(int[][] points, int k) {
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> square(b) - square(a));
    for (int[] p : points) {
      if (heap.size() < k) {                            //@ fill
        heap.add(p);                                    //@ fill
      } else if (square(p) < square(heap.peek())) {     //@ compare replace
        heap.poll();                                    //@ replace
        heap.add(p);                                    //@ replace
      }
    }
    return heap.toArray(new int[0][]);                  //@ end
  }

  static int square(int[] p) {
    return p[0] * p[0] + p[1] * p[1];
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> nearestPoints(const vector<vector<int>>& points, int k) {
  priority_queue<pair<int, vector<int>>> heap;
  for (const auto& p : points) {
    int square = p[0] * p[0] + p[1] * p[1];             //@ fill compare
    if ((int)heap.size() < k) {                         //@ fill
      heap.push({square, p});                           //@ fill
    } else if (square < heap.top().first) {             //@ compare replace
      heap.pop();                                       //@ replace
      heap.push({square, p});                           //@ replace
    }
  }
  vector<vector<int>> near;                             //@ end
  while (!heap.empty()) {                               //@ end
    near.push_back(heap.top().second);                  //@ end
    heap.pop();
  }
  return near;                                          //@ end
}
`,
      },
    },
    {
      id: 'circle-through-one-boat',
      name: 'Draw a circle through one boat, keep one side',
      time: 'O(n)', space: 'O(n)',
      cost: 'On average a circle rules out a good part of the boats, so all rounds together look at a few times n. Only very unlucky choices, again and again, lead to n² looks.',
      idea: [
        'Pick any boat, for example the one in the middle of the list, and draw a circle around the lighthouse through it. Every other boat lies inside, on the line or outside. That takes one comparison each, no sorting.',
        'If more than `k` boats lie inside, all others are out, and you go on inside. If not, all those inside belong to the answer, and those on the line as well when places are left. The rest is searched for outside.',
      ],
      right: 'A boat inside the circle is nearer than one on the line, and that one is nearer than all outside. So with at least `k` boats inside, nobody on the line or outside can be among the `k` nearest. With fewer, everybody inside is among them. The boat you picked drops out of play each time, so there are fewer in every round.',
      use: 'For one question about a long list that is in memory. The fastest of the three on average, but it gives the boats in no order.',
      views: { chart: { type: 'plane', label: 'boats around the lighthouse at 0, 0' }, squares: { type: 'row', label: 'squares of the boats still in play' } },
      *steps({ points, k }) {
        const all = range(0, points.length), near = [], far = (i) => square(points[i])
        let play = all
        const draw = (at, say, vars, cells, tone, lit = []) => ({ at, say, vars: { k, ...vars }, chart: map(points, { gone: all.filter((i) => !near.includes(i) && !cells.includes(i)), good: near, ...tone }, lit), squares: { cells: cells.map(far), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => cells.indexOf(i)).filter((i) => i >= 0)])) } })
        yield draw('pick', `Looked for ${k === 1 ? 'is the nearest boat' : `are the ${k} nearest boats`}. \`k\` says how many are still missing. All ${points.length === 1 ? 'of the one boat is' : `${points.length} boats are`} in play.`, {}, play, {})
        while (k > 0) {
          const line = play[play.length >> 1], pivot = far(line)
          yield draw('pick', `Pick the boat in the middle of the list, ${name(points[line])} with ${pivot}. Think of a circle through it, with the lighthouse in the centre.`, { pivot }, play, { now: [line] }, [line])
          const inside = play.filter((i) => far(i) < pivot), on = play.filter((i) => far(i) === pivot), outside = play.filter((i) => far(i) > pivot), cells = [...inside, ...on, ...outside], tone = { pair: inside, now: on, bad: outside }
          if (play.length > 1) yield draw('split', `Compare each square with ${pivot}: ${inside.length || 'none'} inside the circle, ${outside.length || 'none'} outside.`, { pivot, inside: inside.length }, cells, tone, [line])
          if (k < inside.length) {
            yield draw('inward', `${inside.length} boats are inside, more than the ${k} wanted. So the ${k} nearest are among them, and ${name(points[line])} and all outside are ruled out.`, { pivot, inside: inside.length }, cells, { pair: inside, gone: [...on, ...outside] })
            play = inside
          } else {
            const taken = k > inside.length ? [...inside, ...on] : inside, had = k
            near.push(...taken); k -= taken.length
            yield draw('outward', `${inside.length ? `Inside ${inside.length === 1 ? 'is' : 'are'} only ${inside.length}, and ${had} ${had === 1 ? 'is' : 'are'} missing` : `Nobody is nearer than ${name(points[line])}`}. So ${words(taken.map((i) => name(points[i])))} ${taken.length === 1 ? 'belongs' : 'belong'} to the answer. ${k ? `${k} more ${k === 1 ? 'is' : 'are'} missing, and can only be outside.` : 'That is enough.'}`, { pivot, inside: inside.length }, cells, { good: taken, ...(k ? { pair: outside } : {}) })
            play = outside
          }
        }
        yield draw('end', `The answer is ${words(near.map((i) => name(points[i])))}. The others were ruled out in groups, without being sorted.`, {}, [], {}, near)
        return near.map((i) => points[i])
      },
      code: {
        python: `
def nearest_points(points, k):
    def square(p):
        return p[0] * p[0] + p[1] * p[1]

    near = []
    while k > 0:
        pivot = square(points[len(points) // 2])            #@ pick
        inside = [p for p in points if square(p) < pivot]   #@ split
        if k < len(inside):                                 #@ inward
            points = inside                                 #@ inward
            continue
        on_line = [p for p in points if square(p) == pivot] #@ split
        taken = inside + on_line if k > len(inside) else inside   #@ outward
        near += taken                                       #@ outward
        k -= len(taken)                                     #@ outward
        points = [p for p in points if square(p) > pivot]
    return near                                             #@ end
`,
        js: `
function nearestPoints(points, k) {
  const square = ([x, y]) => x * x + y * y;
  const near = [];
  while (k > 0) {
    const pivot = square(points[points.length >> 1]);            //@ pick
    const inside = points.filter((p) => square(p) < pivot);      //@ split
    if (k < inside.length) {                                     //@ inward
      points = inside;                                           //@ inward
      continue;
    }
    const onLine = points.filter((p) => square(p) === pivot);    //@ split
    const taken = k > inside.length ? inside.concat(onLine) : inside;   //@ outward
    for (const p of taken) near.push(p);                         //@ outward
    k -= taken.length;                                           //@ outward
    points = points.filter((p) => square(p) > pivot);
  }
  return near;                                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nearestPoints(int[][] points, int k) {
    List<int[]> near = new ArrayList<>();
    while (k > 0) {
      int pivot = square(points[points.length / 2]);             //@ pick
      List<int[]> inside = new ArrayList<>(), onLine = new ArrayList<>();
      List<int[]> outside = new ArrayList<>();
      for (int[] p : points) {                                   //@ split
        int far = square(p);                                     //@ split
        (far < pivot ? inside : far == pivot ? onLine : outside).add(p);   //@ split
      }
      if (k < inside.size()) {                                   //@ inward
        points = inside.toArray(new int[0][]);                   //@ inward
        continue;
      }
      if (k > inside.size()) inside.addAll(onLine);              //@ outward
      near.addAll(inside);                                       //@ outward
      k -= inside.size();                                        //@ outward
      points = outside.toArray(new int[0][]);
    }
    return near.toArray(new int[0][]);                           //@ end
  }

  static int square(int[] p) {
    return p[0] * p[0] + p[1] * p[1];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int square(const vector<int>& p) {
  return p[0] * p[0] + p[1] * p[1];
}

vector<vector<int>> nearestPoints(vector<vector<int>> points, int k) {
  vector<vector<int>> near;
  while (k > 0) {
    int pivot = square(points[points.size() / 2]);               //@ pick
    vector<vector<int>> inside, onLine, outside;
    for (const auto& p : points) {                               //@ split
      int far = square(p);                                       //@ split
      (far < pivot ? inside : far == pivot ? onLine : outside).push_back(p);   //@ split
    }
    if (k < (int)inside.size()) {                                //@ inward
      points = inside;                                           //@ inward
      continue;
    }
    bool more = k > (int)inside.size();                          //@ outward
    near.insert(near.end(), inside.begin(), inside.end());       //@ outward
    if (more) near.insert(near.end(), onLine.begin(), onLine.end());   //@ outward
    k -= inside.size() + (more ? onLine.size() : 0);
    points = outside;
  }
  return near;                                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the two coordinates instead of their squares',
      js: `
function nearestPoints(points, k) {
  const way = ([x, y]) => Math.abs(x) + Math.abs(y);
  return [...points].sort((a, b) => way(a) - way(b)).slice(0, k);
}
`,
    },
    {
      name: 'Looks only at the larger coordinate',
      js: `
function nearestPoints(points, k) {
  const way = ([x, y]) => Math.max(Math.abs(x), Math.abs(y));
  return [...points].sort((a, b) => way(a) - way(b)).slice(0, k);
}
`,
    },
    {
      name: 'Forgets that coordinates can be negative',
      js: `
function nearestPoints(points, k) {
  return [...points].sort((a, b) => a[0] + a[1] - b[0] - b[1]).slice(0, k);
}
`,
    },
    {
      name: 'Has the nearest one on top of the heap and throws it out',
      js: `
function nearestPoints(points, k) {
  const square = ([x, y]) => x * x + y * y, kept = [];
  for (const p of points) {
    kept.push(p);
    kept.sort((a, b) => square(a) - square(b));
    if (kept.length > k) kept.shift();
  }
  return kept;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the coordinates', text: 'x + y is the way along the streets of a town, not the straight one. A boat straight ahead then looks nearer than one that lies diagonally, even when it is not. Add the squares.', wrong: 'Adds the two coordinates instead of their squares', shows: { points: [[0, 5], [3, 3]], k: 1 } },
    { title: 'Comparing the larger coordinate', text: 'Both directions count. At 4, 4 no number is larger than 4, and still the boat is farther away than one at 5, 0.', wrong: 'Looks only at the larger coordinate', shows: { points: [[4, 4], [5, 0]], k: 1 } },
    { title: 'Letting the minus count', text: 'A boat at -8, 0 is not nearer than one at 2, 2 because its numbers are smaller. Squaring takes the minus away, adding does not.', wrong: 'Forgets that coordinates can be negative', shows: { points: [[-8, 0], [2, 2]], k: 1 } },
    { title: 'The wrong end on top of the heap', text: 'The nearest boats are wanted, so it is tempting to have the nearest on top. But the top is the one that leaves when the heap is too full. Then the best is thrown out each time, and the farthest boats remain.', wrong: 'Has the nearest one on top of the heap and throws it out', shows: { points: [[1, 1], [2, 2]], k: 1 } },
    { title: 'Taking the root and comparing with ==', text: 'Roots are numbers with a point and are rounded. Two boats that are equally far away may then look different. The squares are whole numbers and exact.' },
  ],
  questions: [
    { q: 'Why may the root be left out?', a: 'Because the root keeps the order: from 18 < 25 follows that the root of 18 is smaller than the root of 25. Only when the distance itself is to be printed do you need the root, once at the end.' },
    { q: 'What if the lighthouse is not at 0, 0?', a: 'Then subtract its place first. For a lighthouse at a, b compare (x - a)² + (y - b)². Everything else stays the same.' },
    { q: 'Which way should I take?', a: 'Sorting is the shortest and good enough for most lists. The heap is right when `k` is small and the boats arrive one by one. Splitting with a circle is the fastest for one question about a long list.' },
    { q: 'How can the split be protected from bad luck?', a: 'Pick the boat by chance instead of the one in the middle. Then no order of the list can be made to fool the choice, and many bad picks in a row are very unlikely.' },
    { q: 'What if I ask for many lighthouses and the same boats?', a: 'Then prepare the boats once, for example in a k-d tree, which cuts the map into boxes. Each question looks only at boxes that can still hold a nearer boat.' },
  ],
  related: ['k-th-largest-number', 'k-most-frequent-values', 'k-th-largest-in-a-stream', 'quicksort'],
}
