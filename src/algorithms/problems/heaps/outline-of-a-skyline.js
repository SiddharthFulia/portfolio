const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const edgesOf = (buildings) => [...new Set(buildings.flatMap(([l, r]) => [l, r]))].sort((a, b) => a - b)
const over = (buildings, x) => buildings.map((_, i) => i).filter((i) => buildings[i][0] <= x && x < buildings[i][1])
const point = (p) => `[${p[0]}, ${p[1]}]`
// The city as a picture: a column from one edge to the next, a row for each height that occurs.
// A letter stands where the roof of that building is. `paint(column place, height, covering)` gives the tone.
const CITY = { type: 'grid', label: 'city: heights at the left, places on top' }
function city(buildings, paint = () => 'pair', only = null) {
  const places = edgesOf(buildings), heights = [...new Set(buildings.map((b) => b[2]))].sort((a, b) => b - a), tone = {}
  const rows = heights.map((h, r) => places.map((x, c) => {
    const here = over(buildings, x).filter((i) => !only || only.includes(i)), roof = here.find((i) => buildings[i][2] === h)
    if (here.some((i) => buildings[i][2] >= h)) (tone[paint(x, h, here)] ??= []).push([r, c])
    return roof === undefined ? '' : LETTERS[roof]
  }))
  return { rows, left: heights, top: places, tone }
}
const OUTLINE = { type: 'grid', label: 'outline: place and new height' }
const outlineOf = (points, now = false) => ({ rows: points.length ? [points.map((p) => p[0]), points.map((p) => p[1])] : [], left: points.length ? ['place', 'height'] : [], tone: now ? { now: [[0, points.length - 1], [1, points.length - 1]] } : {} })

export default {
  rank: 264,
  title: 'Outline of a skyline',
  known: ['skyline problem'],
  level: 'hard',
  sections: ['geometry'],
  tags: ['heap', 'divide and conquer', 'sweep line', 'sorting'],
  topics: ['heaps', 'divide-conquer'],
  about: 'Buildings hide each other when seen from far away. Give every place where the visible height of the city changes.',

  task: [
    'From a ferry you see a city only as a dark shape against the sky. Each entry of `buildings` is `[left, right, height]`: the building reaches from place `left` to place `right` and is `height` tall. All stand on flat ground, in any order in the list.',
    'Return the outline from left to right: a list of `[place, height]`, one entry for each place where the visible height changes, with the new height from there on. Where the ground is seen, the height is 0, so the last entry always ends in 0.',
  ],
  call: {
    name: 'skyline',
    takes: { buildings: { type: 'int[][]', label: 'Buildings: left, right, height', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 5 } },
    gives: 'int[][]',
    valid({ buildings }) {
      for (const b of buildings) {
        if (b.length !== 3) return `[${b.join(', ')}] is no building. Write left, right and height.`
        if (b[0] >= b[1]) return `[${b.join(', ')}]: the right side has to lie behind the left one.`
        if (b[2] < 1) return `[${b.join(', ')}]: a building is at least 1 tall.`
      }
    },
  },
  examples: [
    { in: { buildings: [[1, 5, 3], [3, 9, 6], [4, 7, 2], [8, 12, 4], [14, 16, 4]] }, out: [[1, 3], [3, 6], [9, 4], [12, 0], [14, 4], [16, 0]], why: 'The third building is hidden completely. At 9 the tall one ends and the fourth one shows behind it. From 12 to 14 there is only sky.' },
    { in: { buildings: [[2, 5, 3], [0, 2, 3]] }, out: [[0, 3], [5, 0]], why: 'Two houses of the same height stand wall to wall. At 2 nothing changes for the eye.' },
    { in: { buildings: [[1, 4, 2], [1, 3, 5]] }, out: [[1, 5], [3, 2], [4, 0]], why: 'Both begin at 1. One place has one new height, and that is the larger one, 5.' },
  ],
  limits: [
    { is: '1 to 50,000 buildings', so: 'They have up to 100,000 edges. Looking at all buildings for each edge means 5 billion looks.' },
    { is: 'Places and heights up to 1,000,000,000', so: 'A list with one height for every place would be far too long. Only the edges count.' },
    { is: 'left < right, and height at least 1', so: 'Every building can be seen if nothing stands in front of it.', met: ({ buildings }) => buildings.every(([l, r, h]) => l < r && h >= 1) },
  ],
  hints: [
    'At which places can the visible height change at all? Between two neighbouring edges nothing begins and nothing ends.',
    'Walk from left to right. Which buildings do you have to know at a place, and which one of them do you see?',
    'A heap gives you the tallest one. But a building that ends may be somewhere in the middle of the heap. Does it do any harm there, as long as it is not on top?',
  ],
  asks: {
    views: { city: CITY, outline: OUTLINE },
    *steps({ buildings }) {
      const draw = (say, paint, points = [], only = null) => ({ say, city: city(buildings, paint, only), outline: outlineOf(points) })
      yield draw('Five buildings. A letter marks each roof. Building A reaches from 1 to 5 and is 3 tall.', (x, h) => (x < 5 && h <= 3 ? 'now' : 'pair'), [], [0])
      yield draw('All five together. From far away you cannot tell them apart, you only see one dark shape.', () => 'pair')
      yield draw('C is lower than A and B and stands behind them. It leaves no trace in the outline.', (x, h) => (x >= 4 && x < 7 && h <= 2 ? 'bad' : 'pair'))
      yield draw('At 9 the tall B ends. The view does not drop to the ground, because D stands there with height 4.', (x) => (x === 9 ? 'now' : 'pair'), [[1, 3], [3, 6], [9, 4]])
      yield draw('Between 12 and 14 there is only sky, so 12 gets the height 0. The outline has six changes.', (x, h, here) => (h === Math.max(...here.map((i) => buildings[i][2])) ? 'good' : 'pair'), [[1, 3], [3, 6], [9, 4], [12, 0], [14, 4], [16, 0]])
    },
  },
  cases: [
    { name: 'One building', in: { buildings: [[3, 8, 7]] } },
    { name: 'Twice the same building', in: { buildings: [[2, 6, 4], [2, 6, 4]] } },
    { name: 'A tower on a wide hall', in: { buildings: [[0, 10, 2], [4, 6, 9]] } },
    { name: 'A gap between two', in: { buildings: [[6, 8, 1], [1, 3, 5]] } },
    { name: 'Stairs up and down', in: { buildings: [[1, 9, 1], [2, 8, 2], [3, 7, 3], [4, 6, 4]] } },
    { name: 'All end at the same place', in: { buildings: [[1, 7, 2], [3, 7, 5], [5, 7, 3]] } },
    { name: 'A tall one hides several edges', in: { buildings: [[0, 9, 8], [1, 3, 4], [2, 5, 6], [7, 12, 5]] } },
    { name: 'Three of the same height in a chain', in: { buildings: [[0, 4, 3], [3, 6, 3], [6, 9, 3]] } },
    { name: 'As far and as tall as possible', in: { buildings: [[0, 1000000000, 1], [999999999, 1000000000, 1000000000]] } },
  ],
  large: [2000, 50000],
  random(r, n = null) {
    if (n) return { buildings: r.list(n, () => { const l = r.int(0, 8 * n); return [l, l + r.int(1, 60), r.int(1, 999)] }) }
    return { buildings: r.list(r.int(1, 5), () => { const l = r.int(0, 9); return [l, l + r.int(1, 6), r.int(1, 5)] }) }
  },
  worst: (n) => ({ buildings: range(0, n).map((i) => [i, 2 * n - i, i + 1]) }),

  approaches: [
    {
      id: 'ask-at-every-edge',
      name: 'At every edge, ask all buildings',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n buildings have up to 2n edges, and at each of them all n buildings are looked at.',
      idea: [
        'The visible height can only change where a building begins or ends. Collect these places, each once, and sort them.',
        'At each place look for the tallest building that stands there: `left` is not behind the place, and `right` lies behind it. If this height differs from the last one, it is an entry of the outline.',
      ],
      right: 'Between two neighbouring edges the same buildings stand all along, so the height stays the same there. At an edge the visible height is the largest of those that stand there, and just that is worked out. Entries are only written when the height is new, so none is missing and none is superfluous.',
      use: 'For a few hundred buildings, and to check a faster program.',
      views: { city: CITY, outline: OUTLINE },
      *steps({ buildings }) {
        const places = edgesOf(buildings), outline = []
        const draw = (at, say, vars, paint, now) => ({ at, say, vars, city: city(buildings, paint), outline: outlineOf([...outline], now) })
        yield draw('places', `Looked for are the places where the visible height changes. That can only be at an edge: ${places.join(', ')}. The height begins with 0.`, { height: 0 }, () => 'pair')
        let height = 0
        for (const x of places) {
          const here = over(buildings, x), tallest = Math.max(0, ...here.map((i) => buildings[i][2])), names = here.map((i) => LETTERS[i])
          const what = !here.length ? 'nothing stands here, the height is 0' : here.length === 1 ? `only ${names[0]} stands here, ${tallest} tall` : `${words(names)} stand here, the tallest is ${LETTERS[here.find((i) => buildings[i][2] === tallest)]} with ${tallest}`
          const news = tallest !== height, before = height
          if (news) { outline.push([x, tallest]); height = tallest }
          yield draw(['tallest', ...(news ? ['write'] : [])], `Place ${x}: ${what}. ${news ? `Before it was ${before}. Write ${point([x, tallest])}.` : 'That is the same height as before, so nothing is written.'}`, { x, height }, (c) => (c === x ? 'now' : 'pair'), news)
        }
        yield draw('end', `All edges are done. The outline has ${outline.length} entries.`, { height }, (x, h, here) => (h === Math.max(...here.map((i) => buildings[i][2])) ? 'good' : 'pair'))
        return outline
      },
      code: {
        python: `
def skyline(buildings):
    places = sorted({x for left, right, _ in buildings for x in (left, right)})   #@ places
    outline = []
    height = 0
    for x in places:
        tallest = 0
        for left, right, tall in buildings:             #@ tallest
            if left <= x < right and tall > tallest:    #@ tallest
                tallest = tall
        if tallest != height:                           #@ write
            height = tallest                            #@ write
            outline.append([x, height])                 #@ write
    return outline                                      #@ end
`,
        js: `
function skyline(buildings) {
  const edges = new Set();
  for (const [left, right] of buildings) {              //@ places
    edges.add(left).add(right);                         //@ places
  }
  const places = [...edges].sort((a, b) => a - b);      //@ places
  const outline = [];
  let height = 0;
  for (const x of places) {
    let tallest = 0;
    for (const [left, right, tall] of buildings) {      //@ tallest
      if (left <= x && x < right && tall > tallest) {   //@ tallest
        tallest = tall;
      }
    }
    if (tallest !== height) {                           //@ write
      height = tallest;                                 //@ write
      outline.push([x, height]);                        //@ write
    }
  }
  return outline;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] skyline(int[][] buildings) {
    TreeSet<Integer> places = new TreeSet<>();
    for (int[] b : buildings) {                         //@ places
      places.add(b[0]);                                 //@ places
      places.add(b[1]);                                 //@ places
    }
    List<int[]> outline = new ArrayList<>();
    int height = 0;
    for (int x : places) {
      int tallest = 0;
      for (int[] b : buildings) {                       //@ tallest
        if (b[0] <= x && x < b[1]) tallest = Math.max(tallest, b[2]);   //@ tallest
      }
      if (tallest != height) {                          //@ write
        height = tallest;                               //@ write
        outline.add(new int[] {x, height});             //@ write
      }
    }
    return outline.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

vector<vector<int>> skyline(const vector<vector<int>>& buildings) {
  set<int> places;
  for (const auto& b : buildings) {                     //@ places
    places.insert(b[0]);                                //@ places
    places.insert(b[1]);                                //@ places
  }
  vector<vector<int>> outline;
  int height = 0;
  for (int x : places) {
    int tallest = 0;
    for (const auto& b : buildings) {                   //@ tallest
      if (b[0] <= x && x < b[1]) tallest = max(tallest, b[2]);   //@ tallest
    }
    if (tallest != height) {                            //@ write
      height = tallest;                                 //@ write
      outline.push_back({x, height});                   //@ write
    }
  }
  return outline;                                       //@ end
}
`,
      },
    },
    {
      id: 'halve-and-merge',
      name: 'Halve the city and merge two outlines',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Halving n buildings down to single ones takes about log₂ n rounds. In each round all outlines together have at most 2n entries, and each is looked at once.',
      idea: [
        'The outline of a **single** building is known: `[left, height]` and `[right, 0]`. So halve the list until only single buildings are left.',
        'Two finished outlines become one in a single walk. Go to the next place where either of them changes, and remember the present height of both. You see the higher of the two. Write it down when it is a new height.',
      ],
      right: 'At every place the tallest building of the whole list is the tallest one of the first half or of the second, so the higher of the two outlines is right. It can only change where one of them changes, and the walk stops at each such place. Single buildings are right, so their parents are, and so on up to the whole city.',
      use: 'When the buildings come in parts that are worked out separately, for example on several machines. The walk needs no heap.',
      views: { city: CITY, outline: { ...OUTLINE, label: 'merged outline: place and new height' } },
      *steps({ buildings }) {
        const all = range(0, buildings.length), name = (list) => words(list.map((i) => LETTERS[i]))
        const draw = (at, say, vars, picture, points = [], now = false) => ({ at, say, vars, city: picture, outline: outlineOf(points, now) })
        yield draw('one', `Looked for is the outline of the whole city. For one building it is known: ${LETTERS[0]} alone gives ${point([buildings[0][0], buildings[0][2]])} and ${point([buildings[0][1], 0])}.`, {}, city(buildings, () => 'now', [0]), [[buildings[0][0], buildings[0][2]], [buildings[0][1], 0]])
        function* build(list) {
          if (list.length === 1) { const [l, r, h] = buildings[list[0]]; return [[l, h], [r, 0]] }
          const half = list.length >> 1, first = list.slice(0, half), second = list.slice(half)
          if (list.length > 2) yield draw('halve', `Halve the list: ${name(first)} on one side, ${name(second)} on the other.${list.length === all.length ? ' Each side gets its own outline first. A column has the colour of the side that is taller there.' : ''}`, {}, city(buildings, (x, h, here) => (here.some((i) => first.includes(i) && buildings[i][2] >= h) ? 'pair' : 'kept'), list))
          const a = yield* build(first), b = yield* build(second), merged = []
          const paint = (x) => (c, h, here) => (c === x ? 'now' : here.some((i) => first.includes(i) && buildings[i][2] >= h) ? 'pair' : 'kept')
          yield draw('next', `Merge the outline of ${name(first)} with that of ${name(second)}. Walk from left to right and remember both heights, \`a\` and \`b\`. Both begin with 0.`, { a: 0, b: 0 }, city(buildings, paint(null), list))
          let i = 0, j = 0, ha = 0, hb = 0
          while (i < a.length || j < b.length) {
            const x = Math.min(a[i]?.[0] ?? Infinity, b[j]?.[0] ?? Infinity), changes = []
            if (a[i]?.[0] === x) { ha = a[i++][1]; changes.push(`a becomes ${ha}`) }
            if (b[j]?.[0] === x) { hb = b[j++][1]; changes.push(`b becomes ${hb}`) }
            const height = Math.max(ha, hb), last = merged.at(-1)?.[1] ?? 0, news = height !== last
            if (news) merged.push([x, height])
            const seen = ha === hb ? `Both are ${ha}` : `The higher of ${ha} and ${hb} is ${height}`
            yield draw(['next', 'higher', ...(news ? ['write'] : [])], `Place ${x}: ${changes.join(' and ')}. ${seen}${news ? `, so write ${point([x, height])}.` : `, and that is what we see already. Write nothing.`}`, { x, a: ha, b: hb }, city(buildings, paint(x), list), [...merged], news)
          }
          return merged
        }
        const outline = yield* build(all)
        yield draw('end', `The outline of ${all.length === 1 ? 'the only building' : 'the whole city'} has ${outline.length} entries.`, {}, city(buildings, (x, h, here) => (h === Math.max(...here.map((i) => buildings[i][2])) ? 'good' : 'pair')), outline)
        return outline
      },
      code: {
        python: `
def skyline(buildings):
    if len(buildings) == 1:
        left, right, height = buildings[0]                  #@ one
        return [[left, height], [right, 0]]                 #@ one
    half = len(buildings) // 2                              #@ halve
    first, second = skyline(buildings[:half]), skyline(buildings[half:])   #@ halve
    outline = []
    i = j = a = b = 0
    while i < len(first) or j < len(second):
        x = min(line[k][0] for line, k in ((first, i), (second, j)) if k < len(line))   #@ next
        if i < len(first) and first[i][0] == x:             #@ next
            a = first[i][1]                                 #@ next
            i += 1
        if j < len(second) and second[j][0] == x:           #@ next
            b = second[j][1]                                #@ next
            j += 1
        height = max(a, b)                                  #@ higher
        if height != (outline[-1][1] if outline else 0):    #@ write
            outline.append([x, height])                     #@ write
    return outline                                          #@ end
`,
        js: `
function skyline(buildings, from = 0, to = buildings.length) {
  if (to - from === 1) {
    const [left, right, height] = buildings[from];          //@ one
    return [[left, height], [right, 0]];                    //@ one
  }
  const half = (from + to) >> 1;                            //@ halve
  const first = skyline(buildings, from, half);             //@ halve
  const second = skyline(buildings, half, to);              //@ halve
  const outline = [];
  let i = 0, j = 0, a = 0, b = 0, last = 0;
  while (i < first.length || j < second.length) {
    let x = Infinity;
    if (i < first.length) x = first[i][0];                  //@ next
    if (j < second.length && second[j][0] < x) x = second[j][0];       //@ next
    if (i < first.length && first[i][0] === x) a = first[i++][1];      //@ next
    if (j < second.length && second[j][0] === x) b = second[j++][1];   //@ next
    const height = a > b ? a : b;                           //@ higher
    if (height !== last) {                                  //@ write
      outline.push([x, height]);                            //@ write
      last = height;                                        //@ write
    }
  }
  return outline;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] skyline(int[][] buildings) {
    return build(buildings, 0, buildings.length).toArray(new int[0][]);
  }

  static List<int[]> build(int[][] buildings, int from, int to) {
    List<int[]> outline = new ArrayList<>();
    if (to - from == 1) {
      int[] only = buildings[from];
      outline.add(new int[] {only[0], only[2]});            //@ one
      outline.add(new int[] {only[1], 0});                  //@ one
      return outline;
    }
    int half = (from + to) / 2;                             //@ halve
    List<int[]> first = build(buildings, from, half);       //@ halve
    List<int[]> second = build(buildings, half, to);        //@ halve
    int i = 0, j = 0, a = 0, b = 0, last = 0;
    while (i < first.size() || j < second.size()) {
      int x = Integer.MAX_VALUE;
      if (i < first.size()) x = first.get(i)[0];            //@ next
      if (j < second.size()) x = Math.min(x, second.get(j)[0]);                 //@ next
      if (i < first.size() && first.get(i)[0] == x) a = first.get(i++)[1];      //@ next
      if (j < second.size() && second.get(j)[0] == x) b = second.get(j++)[1];   //@ next
      int height = Math.max(a, b);                          //@ higher
      if (height != last) {                                 //@ write
        outline.add(new int[] {x, height});                 //@ write
        last = height;                                      //@ write
      }
    }
    return outline;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> build(const vector<vector<int>>& buildings, int from, int to) {
  if (to - from == 1) {
    const auto& only = buildings[from];
    return {{only[0], only[2]}, {only[1], 0}};              //@ one
  }
  int half = (from + to) / 2;                               //@ halve
  auto first = build(buildings, from, half);                //@ halve
  auto second = build(buildings, half, to);                 //@ halve
  vector<vector<int>> outline;
  size_t i = 0, j = 0;
  int a = 0, b = 0, last = 0;
  while (i < first.size() || j < second.size()) {
    int x = INT_MAX;
    if (i < first.size()) x = first[i][0];                  //@ next
    if (j < second.size()) x = min(x, second[j][0]);        //@ next
    if (i < first.size() && first[i][0] == x) a = first[i++][1];      //@ next
    if (j < second.size() && second[j][0] == x) b = second[j++][1];   //@ next
    int height = max(a, b);                                 //@ higher
    if (height != last) {                                   //@ write
      outline.push_back({x, height});                       //@ write
      last = height;                                        //@ write
    }
  }
  return outline;                                           //@ end
}

vector<vector<int>> skyline(const vector<vector<int>>& buildings) {
  return build(buildings, 0, buildings.size());
}
`,
      },
    },
    {
      id: 'sweep-with-a-heap',
      name: 'Walk from left to right with a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. After that each building goes into the heap once and comes out at most once, with log n steps each time.',
      idea: [
        'Walk over the sorted edges and keep the buildings that have begun in a heap, the **tallest on top**. What you see at a place is the top.',
        'A building that ends may lie deep inside the heap, where it is hard to get at. Leave it there. Only when it comes to the top, take it out. So at each place: put in what begins, then throw out the top as long as it has already ended.',
      ],
      right: 'Every building that stands at a place has begun and has not ended, so it is still in the heap: only ended ones are ever thrown out. After the throwing out the top itself has not ended. So it stands at this place, and as the top it is at least as tall as all others there. Ended ones below the top are not taller and hide nothing.',
      use: 'As a rule. The same walk answers other questions about ranges that begin and end, such as the dearest running contract on each day.',
      views: { city: CITY, heap: { type: 'heap', label: 'begun: name and height' }, outline: OUTLINE },
      *steps({ buildings }) {
        const heap = [], outline = [], order = range(0, buildings.length).sort((a, b) => buildings[a][0] - buildings[b][0]), places = edgesOf(buildings)
        const more = (a, b) => buildings[heap[a]][2] > buildings[heap[b]][2], swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (x) => { let i = heap.push(x) - 1; while (i > 0 && more(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && more(kid + 1, kid)) kid++; if (kid >= heap.length || !more(kid, i)) return top; swap(i, kid); i = kid } }
        const cell = (i) => `${LETTERS[i]} ${buildings[i][2]}`
        const draw = (at, say, vars, x, fresh = [], now = false, paint = (c) => (c === x ? 'now' : 'pair')) => ({ at, say, vars, city: city(buildings, paint), heap: { cells: heap.map(cell), tone: { good: heap.map((_, i) => i).filter((i) => fresh.includes(heap[i])), gone: heap.map((_, i) => i).filter((i) => x !== null && buildings[heap[i]][1] <= x) } }, outline: outlineOf([...outline], now) })
        yield draw('sort', `Looked for are the places where the visible height changes. Sort the buildings by their left side and walk over all edges. The heap is still empty, the height is 0.`, { height: 0 }, null)
        let next = 0, height = 0
        for (const x of places) {
          const fresh = [], out = [], at = []
          while (next < order.length && buildings[order[next]][0] === x) { fresh.push(order[next]); push(order[next++]) }
          while (heap.length && buildings[heap[0]][1] <= x) out.push(pop())
          const waits = heap.filter((i) => buildings[i][1] === x), top = heap.length ? buildings[heap[0]][2] : 0, news = top !== height
          const said = []
          if (fresh.length) { at.push('enter'); said.push(`${words(fresh.map((i) => LETTERS[i]))} ${fresh.length > 1 ? 'begin' : 'begins'}`) }
          if (out.length) { at.push('leave'); const old = out.slice(1).filter((i) => buildings[i][1] < x), also = out.slice(1).filter((i) => buildings[i][1] === x); said.push(`${LETTERS[out[0]]} is on top and has ended, so it goes out${also.length ? `, ${words(also.map((i) => LETTERS[i]))} as well` : ''}${old.length ? `, then ${words(old.map((i) => LETTERS[i]))}, ended before` : ''}`) }
          if (waits.length) said.push(`${words(waits.map((i) => LETTERS[i]))} ${waits.length > 1 ? 'end' : 'ends'}, but ${LETTERS[heap[0]]} on top is no lower and hides ${waits.length > 1 ? 'them. They' : 'it. It'} may stay in`)
          if (news) { outline.push([x, top]); height = top; at.push('write') }
          yield draw(at.length ? at : 'stays', `Place ${x}: ${said.join('. ')}. ${heap.length ? `Top is ${LETTERS[heap[0]]} with ${top}` : 'The heap is empty, height 0'}${news ? `, so write ${point([x, top])}.` : ', nothing new to see.'}`, { x, height }, x, fresh, news)
        }
        yield draw('end', `All edges are done. The outline has ${outline.length} entries.`, { height }, null, [], false, (x, h, here) => (h === Math.max(...here.map((i) => buildings[i][2])) ? 'good' : 'pair'))
        return outline
      },
      code: {
        python: `
import heapq

def skyline(buildings):
    waiting = sorted(buildings)                                 #@ sort
    places = sorted({x for b in buildings for x in b[:2]})      #@ sort
    heap, outline = [], []
    entered = height = 0
    for x in places:
        while entered < len(waiting) and waiting[entered][0] == x:   #@ enter
            left, right, tall = waiting[entered]
            heapq.heappush(heap, (-tall, right))                #@ enter
            entered += 1
        while heap and heap[0][1] <= x:                         #@ leave stays
            heapq.heappop(heap)                                 #@ leave
        tallest = -heap[0][0] if heap else 0
        if tallest != height:                                   #@ write
            height = tallest                                    #@ write
            outline.append([x, height])                         #@ write
    return outline                                              #@ end
`,
        js: `
function skyline(buildings) {
  const waiting = [...buildings].sort((a, b) => a[0] - b[0]);     //@ sort
  const edges = new Set();
  for (const [left, right] of buildings) edges.add(left).add(right);
  const places = [...edges].sort((a, b) => a - b);                //@ sort
  const heap = [], outline = [];
  let entered = 0, height = 0;
  for (const x of places) {
    while (entered < waiting.length && waiting[entered][0] === x) {   //@ enter
      push(heap, waiting[entered++]);                             //@ enter
    }
    while (heap.length && heap[0][1] <= x) pop(heap);             //@ leave stays
    const tallest = heap.length ? heap[0][2] : 0;
    if (tallest !== height) {                                     //@ write
      height = tallest;                                           //@ write
      outline.push([x, height]);                                  //@ write
    }
  }
  return outline;                                                 //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][2] > heap[(i - 1) >> 1][2]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][2] > heap[child][2]) child++;
    if (child >= heap.length || heap[child][2] <= heap[i][2]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] skyline(int[][] buildings) {
    int[][] waiting = buildings.clone();
    Arrays.sort(waiting, (a, b) -> Integer.compare(a[0], b[0]));      //@ sort
    TreeSet<Integer> places = new TreeSet<>();                        //@ sort
    for (int[] b : buildings) { places.add(b[0]); places.add(b[1]); }
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(b[2], a[2]));
    List<int[]> outline = new ArrayList<>();
    int entered = 0, height = 0;
    for (int x : places) {
      while (entered < waiting.length && waiting[entered][0] == x) {  //@ enter
        heap.add(waiting[entered++]);                                 //@ enter
      }
      while (!heap.isEmpty() && heap.peek()[1] <= x) heap.poll();     //@ leave stays
      int tallest = heap.isEmpty() ? 0 : heap.peek()[2];
      if (tallest != height) {                                        //@ write
        height = tallest;                                             //@ write
        outline.add(new int[] {x, height});                           //@ write
      }
    }
    return outline.toArray(new int[0][]);                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <set>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> skyline(vector<vector<int>> buildings) {
  sort(buildings.begin(), buildings.end());                           //@ sort
  set<int> places;                                                    //@ sort
  for (const auto& b : buildings) { places.insert(b[0]); places.insert(b[1]); }
  priority_queue<pair<int, int>> heap;   // height, right side
  vector<vector<int>> outline;
  size_t entered = 0;
  int height = 0;
  for (int x : places) {
    while (entered < buildings.size() && buildings[entered][0] == x) {   //@ enter
      heap.push({buildings[entered][2], buildings[entered][1]});      //@ enter
      entered++;
    }
    while (!heap.empty() && heap.top().second <= x) heap.pop();       //@ leave stays
    int tallest = heap.empty() ? 0 : heap.top().first;
    if (tallest != height) {                                          //@ write
      height = tallest;                                               //@ write
      outline.push_back({x, height});                                 //@ write
    }
  }
  return outline;                                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Remembers only the tallest building, not the ones behind it',
      js: `
function skyline(buildings) {
  const places = [...new Set(buildings.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b), outline = [];
  let seen = null, height = 0;
  for (const x of places) {
    if (seen && seen[1] <= x) seen = null;
    for (const b of buildings) if (b[0] === x && (!seen || b[2] > seen[2])) seen = b;
    const now = seen ? seen[2] : 0;
    if (now !== height) outline.push([x, height = now]);
  }
  return outline;
}
`,
    },
    {
      name: 'Writes an entry at every edge',
      js: `
function skyline(buildings) {
  const places = [...new Set(buildings.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b);
  return places.map((x) => [x, Math.max(0, ...buildings.filter((b) => b[0] <= x && x < b[1]).map((b) => b[2]))]);
}
`,
    },
    {
      name: 'Handles the edges one by one instead of place by place',
      js: `
function skyline(buildings) {
  const edges = buildings.flatMap((b) => [[b[0], b[2], 1], [b[1], b[2], -1]]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  const standing = [], outline = [];
  let height = 0;
  for (const [x, tall, sign] of edges) {
    if (sign > 0) standing.push(tall);
    else standing.splice(standing.indexOf(tall), 1);
    const now = Math.max(0, ...standing);
    if (now !== height) outline.push([x, height = now]);
  }
  return outline;
}
`,
    },
    {
      name: 'Counts the right side as still built up',
      js: `
function skyline(buildings) {
  const places = [...new Set(buildings.flatMap((b) => [b[0], b[1]]))].sort((a, b) => a - b), outline = [];
  let height = 0;
  for (const x of places) {
    const now = Math.max(0, ...buildings.filter((b) => b[0] <= x && x <= b[1]).map((b) => b[2]));
    if (now !== height) outline.push([x, height = now]);
  }
  outline.push([places[places.length - 1], 0]);
  return outline;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting what stands behind the tallest', text: 'When the tall building ends, the view drops to the next lower one, not to the ground. So all buildings that have begun must be kept, not only the one you see.', wrong: 'Remembers only the tallest building, not the ones behind it', shows: { buildings: [[0, 8, 2], [2, 5, 6]] } },
    { title: 'Writing down edges that nobody sees', text: 'An edge is only a place where something may change. Compare the new height with the last one, and write nothing if they are equal.', wrong: 'Writes an entry at every edge', shows: { buildings: [[0, 6, 5], [2, 4, 3]] } },
    { title: 'Two entries for the same place', text: 'If one house ends where the next begins, or two begin together, all of these edges belong to one place. First do everything that happens there, then look at the height once.', wrong: 'Handles the edges one by one instead of place by place', shows: { buildings: [[0, 3, 4], [3, 6, 4]] } },
    { title: 'Off by one at the right side', text: 'At the place `right` the building is over, and the new height counts from there. So it stands where left <= x < right, and it is thrown out of the heap at right <= x.', wrong: 'Counts the right side as still built up', shows: { buildings: [[1, 4, 6], [2, 7, 3]] } },
  ],
  questions: [
    { q: 'Why may buildings that have ended stay in the heap?', a: 'Because only the top is read. An ended building below the top is not taller than the top, so it changes nothing. As soon as it reaches the top, it is recognised by its right side and thrown out.' },
    { q: 'Can the heap get too full that way?', a: 'It never holds more than the n buildings of the list. Some of them lie there longer than needed, but each still goes in once and out at most once.' },
    { q: 'Could I keep one height for every place instead?', a: 'Only if the places are few. For places up to a few thousand you can write each building into a list of heights and read the changes off it. Here a place can be a billion.' },
    { q: 'Why does the outline always end with a height of 0?', a: 'At the last edge the last building ends, and nothing stands behind it. In between, a height of 0 marks a gap.' },
    { q: 'Which of the two fast ways should I learn first?', a: 'The walk with the heap, because it is used in many other questions about ranges. Halving is a good exercise in saying what a half has to hand back: a finished outline.' },
  ],
  related: ['merge-overlapping-intervals', 'how-many-rooms-are-needed', 'merge-sort', 'many-sorted-lists-into-one'],
}
