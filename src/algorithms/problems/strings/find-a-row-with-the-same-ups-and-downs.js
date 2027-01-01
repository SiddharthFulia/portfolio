const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const byHeight = (heights) => range(0, heights.length).sort((a, b) => heights[a] - heights[b])
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const places = (xs) => (xs.length ? `${xs.length === 1 ? 'place' : 'places'} ${listed(xs)}` : 'no place')
const towersSaid = (n) => (n === 1 ? '1 tower' : `${n} towers`)
const kept = (n) => (n === 0 ? 'none of them' : n === 1 ? 'only the last tower' : `the last ${n} towers`)
const twice = (xs) => { const seen = new Set(); return xs.find((x) => seen.has(x) || !seen.add(x)) }
// What a tower has to be when its neighbours in height are low and high
const slotSaid = (low, high) => (low === undefined ? (high === undefined ? 'of any height' : `lower than ${high}`) : high === undefined ? `taller than ${low}` : `between ${low} and ${high}`)

// The next lower and the next taller tower among those in front, as places. The length stands for none.
function neighbours(sketch) {
  const m = sketch.length, lower = Array(m + 1).fill(m), higher = Array(m + 1).fill(m)
  let last = m
  for (const p of byHeight(sketch)) { higher[last] = p; lower[p] = last; last = p }
  higher[last] = m; lower[m] = last
  for (let p = m - 1; p >= 0; p--) { higher[lower[p]] = higher[p]; lower[higher[p]] = lower[p] }
  return { lower, higher }
}

export default {
  rank: 5014,
  title: 'Find a row with the same ups and downs',
  known: ['order-preserving pattern matching'],
  also: ['order-isomorphic pattern search', 'find a piece with the same relative order', 'KMP with ranks'],
  level: 'very hard',
  sections: ['sorting', 'linked-lists'],
  parts: { strings: 'pattern-search', 'linked-lists': 'neighbours-that-change' },
  tags: ['string matching', 'linked list', 'sorting'],
  topics: ['kmp'],
  about: 'An old sketch shows towers on a coast, but not to scale. Find every place on the coast where their order of height fits.',

  task: [
    'The towers along a coast have the heights `towers`, from left to right. An old sketch shows some towers that stand side by side. Their heights in `sketch` are not to scale: you can rely only on which tower is taller than which other one, for every two towers of the sketch.',
    'Return all places at which the first tower of the sketch can stand, in rising order. Places are counted from 0. No height occurs twice in `towers`, and none twice in `sketch`. If the sketch fits nowhere, return an empty list.',
  ],
  call: {
    name: 'placesOfSketch',
    takes: {
      towers: { type: 'int[]', label: 'Heights on the coast', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      sketch: { type: 'int[]', label: 'Heights in the sketch', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid: ({ towers, sketch }) => (twice(towers) !== undefined ? `Towers: ${twice(towers)} occurs twice, and all heights have to be different.` : twice(sketch) !== undefined ? `Sketch: ${twice(sketch)} occurs twice, and all heights have to be different.` : undefined),
  },
  examples: [
    { in: { towers: [9, 3, 8, 5, 6, 2, 4, 1], sketch: [7, 4, 5, 2] }, out: [2, 4], why: 'From place 2 stand 8, 5, 6, 2 and from place 4 stand 6, 2, 4, 1. In both the first is the tallest, then come the third, the second and the last, as in the sketch.' },
    { in: { towers: [2, 4, 1, 5, 3], sketch: [1, 2, 4, 3] }, out: [], why: 'The coast has only two pieces of four towers. In 2, 4, 1, 5 the third is the lowest, in 4, 1, 5, 3 the second is.' },
    { in: { towers: [2, 5, 6, 9], sketch: [10, 200, 300] }, out: [0, 1], why: 'The sketch goes uphill, and so do 2, 5, 6 and 5, 6, 9. That its heights are far larger does not matter.' },
  ],
  limits: [
    { is: 'towers: 1 to 200,000 heights', so: 'There are up to 200,000 pieces to look at.' },
    { is: 'sketch: 1 to 100,000 heights', so: 'Reading each piece again makes up to 10 billion steps. What is known about one piece has to help with the next.' },
    { is: 'Heights from 1 to 1,000,000,000, none twice', so: 'For every two towers it is clear which one is taller, so there is exactly one order.' },
  ],
  hints: [
    'You don’t need to sort a piece. Sort the places of the sketch once, by height. In which order do you have to read a piece to see at once whether it fits?',
    'Now read from left to right. The first k towers of the sketch fit already, and one more tower comes. It is enough to compare it with two of them. Which two?',
    'They are the next lower and the next taller one in front. Link the sketch by height and take the towers out from the back. With that test the search of Knuth, Morris and Pratt works: on a failure go back to the longest beginning that still fits.',
  ],
  asks: {
    views: { sketch: { type: 'row', label: 'sketch', bars: true }, towers: { type: 'row', label: 'towers on the coast', bars: true } },
    *steps({ towers, sketch }) {
      const draw = (say, from, tone = {}, low = {}) => ({ say, sketch: { cells: sketch, tone: low }, towers: { cells: towers, tone, span: from >= 0 ? { piece: [from, from + sketch.length - 1] } : {} } })
      yield draw('The sketch shows four towers side by side. Only their order of height counts: 7, then 5, 4 and 2.', -1)
      yield draw('From place 0 the coast goes down, up and down, as in the sketch. But the last tower, 5, is taller than the second, 3. In the sketch it is the lowest.', 0, { bad: [1, 3] }, { pair: [1, 3] })
      yield draw('From place 2 it fits: 8 is the tallest, then 6, 5 and 2.', 2, { good: range(2, 6) })
      yield draw('From place 4 it fits as well, although two of the towers are used again.', 4, { good: range(4, 8) })
      yield draw('Nowhere else. Return the places 2 and 4.', -1, { good: [2, 4] })
    },
  },
  hidden: [
    { name: 'One tower in the sketch', in: { towers: [5, 3, 8], sketch: [7] }, breaks: 'Going back after a fit when there is nothing to go back to. A single tower fits at every place.' },
    { name: 'More sketch than coast', in: { towers: [4], sketch: [2, 9, 5] }, breaks: 'Reading towers that do not exist. One tower cannot show three, so the list is empty.' },
    { name: 'Smallest and largest heights', in: { towers: [500000000, 1, 1000000000], sketch: [2, 1, 1000000000] }, breaks: 'Comparing how much taller a tower is. The steps are of very different size, the order is the same.', catches: ['Compares the differences in height'] },
    { name: 'The same steps, another order', in: { towers: [30, 40, 10, 20], sketch: [2, 1, 3] }, breaks: 'Looking only at up and down. From 40 it goes down and up as in the sketch, but 20 stays lower than 40.', catches: ['Compares only towers side by side'] },
    { name: 'Two fits share a tower', in: { towers: [4, 1, 2, 3], sketch: [5, 6] }, breaks: 'Beginning anew after a fit. The 2 ends the first one and begins the second one.', catches: ['Begins anew after a fit'] },
    { name: 'A fit begins in a failed one', in: { towers: [4, 2, 1, 3], sketch: [2, 1, 3] }, breaks: 'Dropping everything at a failure. After 4, 2 the 1 is too low, but 2, 1 is a beginning again.', catches: ['Drops everything at a failure'] },
    { name: 'Too tall for its place', in: { towers: [3, 1, 2], sketch: [9, 6, 4] }, breaks: 'Asking only whether a tower is tall enough. The 2 should be lower than the 1.', catches: ['Looks only at the next lower tower'] },
    { name: 'The next taller one comes later', in: { towers: [1, 5, 2, 4, 3], sketch: [1, 2, 4, 3] }, breaks: 'Taking neighbours from the whole sketch. There 3 is next to 2 and to 4 in height, but when the 4 is checked, the 3 has not been read.', catches: ['Takes neighbours that come later'] },
    { name: 'At the first and at the last place', in: { towers: [1, 9, 4, 3, 8, 5], sketch: [1, 3, 2] }, breaks: 'Loops that begin or end one place off. The sketch fits at 0 and with the very last three towers.' },
    { name: 'Largest size, uphill all the way', size: 200000, make: (r, n) => ({ towers: range(1, n + 1), sketch: range(1, (n >> 1) + 1) }), want: ({ towers, sketch }) => range(0, towers.length - sketch.length + 1), breaks: 'Checking each piece from the start. Every piece fits, so each of them is read to its end: 10 billion steps.', catches: ['sort-every-piece', 'sort-the-sketch-once', 'Begins anew after a fit'] },
    { name: 'Largest size, wrong only at the end', size: 200000, make: (r, n) => ({ towers: range(1, n + 1), sketch: [...range(1, (n >> 1) - 1), n >> 1, (n >> 1) - 1] }), want: () => [], breaks: 'Checking each piece from the start. All of them fail, but only with the two tallest towers.', catches: ['sort-every-piece', 'sort-the-sketch-once'] },
    { name: 'Long coast, short sketch', size: 200000, make: (r, n) => ({ towers: r.shuffle(range(1, n + 1)), sketch: [5, 1, 9, 7] }), breaks: 'Losing a fit at a failure or after another fit. The sketch fits at about 8,000 places, and some hundred of these share towers.', catches: ['Begins anew after a fit', 'Drops everything at a failure', 'Compares only towers side by side', 'Takes neighbours that come later'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sorting every piece. 100,000 pieces with 100,000 towers each are far too many, although most of them fail at once.', catches: ['sort-every-piece'] },
  ],
  // A piece of the coast drawn with other heights, now and then with two towers exchanged
  random(r, n = r.int(1, 10)) {
    const big = n > 10, size = r.int(1, 3), blocks = Math.ceil(n / size), shape = r.shuffle(range(1, size + 1)), up = r.chance(0.5)
    const towers = big ? r.shuffle(range(0, n).map((i) => i * 5000 + r.int(1, 5000))) : r.chance(0.5) ? r.shuffle(range(1, 31)).slice(0, n) : range(0, n).map((i) => size * (up ? Math.floor(i / size) : blocks - 1 - Math.floor(i / size)) + shape[i % size])
    const m = big ? n >> 1 : r.int(1, Math.min(n + 1, 5)), from = r.int(0, Math.max(0, n - m)), piece = towers.slice(from, from + m), sketch = []
    while (piece.length < m) piece.push(40 + piece.length)
    byHeight(piece).forEach((p, rank) => { sketch[p] = rank * 3 + r.int(1, 3) })
    if (!big && m > 1 && r.chance(0.3)) { const a = r.int(0, m - 2); [sketch[a], sketch[a + 1]] = [sketch[a + 1], sketch[a]] }
    return { towers, sketch }
  },
  worst: (n) => ({ towers: range(1, n + 1), sketch: range(1, Math.max(1, n >> 1) + 1) }),

  approaches: [
    {
      id: 'sort-every-piece',
      name: 'Sort every piece by height',
      time: 'O(n · m log m)', space: 'O(m)',
      cost: 'With n towers on the coast and m in the sketch there are up to n pieces, and each one is sorted. In memory is one piece at a time.',
      idea: [
        'Write down the places of the sketch in order of height: first the place of the lowest tower, then that of the next one.',
        'Do the same with every piece of the coast that is as long as the sketch. If both lists of places are the same, the piece fits.',
      ],
      right: 'The list of places says for every two towers which one is taller: the one that comes later. So two rows with the same list agree in every comparison, and two rows with different lists differ in at least one. Every piece is looked at, so no place is missed.',
      use: 'When the sketch has only a handful of towers. Sorting so few heights costs next to nothing, however long the coast is.',
      views: { sketch: { type: 'row', label: 'sketch', bars: true }, towers: { type: 'row', label: 'towers on the coast', bars: true }, wanted: { type: 'row', label: 'places in the sketch, lowest first', index: false }, order: { type: 'row', label: 'places in the piece, lowest first', index: false } },
      *steps({ towers, sketch }) {
        const m = sketch.length, wanted = byHeight(sketch), found = []
        yield { at: 'sketch', say: `Sort the sketch by height. Its places, the lowest first: ${wanted.join(', ')}.`, vars: {}, sketch: { cells: sketch, tone: { now: range(0, m) } }, towers: { cells: towers }, wanted: { cells: wanted, tone: { now: range(0, m) } }, order: { cells: [] } }
        for (let start = 0; start + m <= towers.length; start++) {
          const order = byHeight(towers.slice(start, start + m)), fits = order.join() === wanted.join()
          if (fits) found.push(start)
          yield { at: ['piece', 'compare', ...(fits ? ['found'] : [])], say: `From place ${start}: sorted by height the piece has the places ${order.join(', ')}. ${fits ? 'The same list, so it fits.' : 'That is another order.'}`, vars: { start }, sketch: { cells: sketch }, towers: { cells: towers, tone: { [fits ? 'good' : 'now']: range(start, start + m) }, span: { piece: [start, start + m - 1] } }, wanted: { cells: wanted }, order: { cells: order, tone: fits ? { good: range(0, m) } : { bad: range(0, m).filter((i) => order[i] !== wanted[i]) } } }
        }
        yield { at: 'end', say: m > towers.length ? 'The sketch is longer than the coast, so it fits nowhere.' : `Every piece is checked. The sketch fits at ${places(found)}.`, vars: {}, sketch: { cells: sketch }, towers: { cells: towers, tone: { good: found } }, wanted: { cells: wanted }, order: { cells: [] } }
        return found
      },
      code: {
        python: `
def by_height(heights):
    return sorted(range(len(heights)), key=heights.__getitem__)

def places_of_sketch(towers, sketch):
    m = len(sketch)
    wanted = by_height(sketch)                       #@ sketch
    places = []
    for start in range(len(towers) - m + 1):         #@ piece
        order = by_height(towers[start:start + m])   #@ piece
        if order == wanted:                          #@ compare
            places.append(start)                     #@ found
    return places                                    #@ end
`,
        js: `
function byHeight(heights) {
  return heights.map((_, i) => i).sort((a, b) => heights[a] - heights[b]);
}

function placesOfSketch(towers, sketch) {
  const m = sketch.length, places = [];
  const wanted = byHeight(sketch);                   //@ sketch
  for (let start = 0; start + m <= towers.length; start++) {   //@ piece
    const order = byHeight(towers.slice(start, start + m));    //@ piece
    if (order.every((place, i) => place === wanted[i])) {      //@ compare
      places.push(start);                            //@ found
    }
  }
  return places;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> byHeight(int[] heights, int start, int m) {
    List<Integer> order = new ArrayList<>();
    for (int i = 0; i < m; i++) order.add(i);
    order.sort((a, b) -> Integer.compare(heights[start + a], heights[start + b]));
    return order;
  }

  static int[] placesOfSketch(int[] towers, int[] sketch) {
    int m = sketch.length;
    List<Integer> wanted = byHeight(sketch, 0, m);   //@ sketch
    List<Integer> places = new ArrayList<>();
    for (int start = 0; start + m <= towers.length; start++) {   //@ piece
      List<Integer> order = byHeight(towers, start, m);          //@ piece
      if (order.equals(wanted)) {                    //@ compare
        places.add(start);                           //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> byHeight(const vector<int>& heights, int start, int m) {
  vector<int> order(m);
  for (int i = 0; i < m; i++) order[i] = i;
  sort(order.begin(), order.end(), [&](int a, int b) {
    return heights[start + a] < heights[start + b];
  });
  return order;
}

vector<int> placesOfSketch(const vector<int>& towers, const vector<int>& sketch) {
  int n = towers.size(), m = sketch.size();
  vector<int> wanted = byHeight(sketch, 0, m), places;   //@ sketch
  for (int start = 0; start + m <= n; start++) {     //@ piece
    vector<int> order = byHeight(towers, start, m);  //@ piece
    if (order == wanted) {                           //@ compare
      places.push_back(start);                       //@ found
    }
  }
  return places;                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-the-sketch-once',
      name: 'Read each piece in the order of the sketch',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'The sketch is sorted once. Then each of up to n pieces needs up to m − 1 comparisons, often far fewer. Only the sorted places are kept.',
      idea: [
        'Sort only the sketch. Its places in order of height are a path through every piece: lowest tower first, tallest last.',
        'Read a piece along this path. If it goes uphill at every step, the piece fits. At the first step down it does not, and the rest can be skipped.',
      ],
      right: 'If the heights rise along the path, then of every two towers the one later on the path is taller, exactly as in the sketch. If one step goes down, these two towers stand the other way round than in the sketch, so the piece cannot fit.',
      use: 'When the heights are mixed: most pieces fail after two or three steps, and then this is as fast as the best way.',
      views: { sketch: { type: 'row', label: 'sketch', bars: true }, towers: { type: 'row', label: 'towers on the coast', bars: true }, path: { type: 'row', label: 'heights along the path', index: false } },
      *steps({ towers, sketch }) {
        const m = sketch.length, order = byHeight(sketch), found = []
        yield { at: 'sort', say: `Sort the places of the sketch by height: ${order.join(', ')}. That is the path through every piece.`, vars: {}, sketch: { cells: sketch, tone: { now: range(0, m) } }, towers: { cells: towers }, path: { cells: order.map((p) => sketch[p]) } }
        for (let start = 0; start + m <= towers.length; start++) {
          const read = order.map((p) => towers[start + p]), down = range(1, m).find((i) => read[i] < read[i - 1]), fits = down === undefined, seen = fits ? m : down + 1, spots = order.slice(0, seen).map((p) => start + p)
          if (fits) found.push(start)
          const say = fits ? `From place ${start} along the path: ${read.join(', ')}. ${m > 1 ? 'It only goes up' : 'One tower is always in order'}, so the piece fits.` : `From place ${start} along the path: ${read.slice(0, seen).join(', ')}. ${read[down]} is lower than ${read[down - 1]}, so it does not fit.`
          yield { at: ['piece', 'climb', ...(seen > (fits ? 1 : 2) ? ['step'] : []), 'whole', ...(fits ? ['found'] : [])], say, vars: { start }, sketch: { cells: sketch, tone: { kept: order.slice(0, seen) } }, towers: { cells: towers, tone: fits ? { good: spots } : { bad: spots.slice(-2), kept: spots.slice(0, -2) }, span: { piece: [start, start + m - 1] } }, path: { cells: read.slice(0, seen), tone: fits ? { good: range(0, m) } : { bad: [down - 1, down] } } }
        }
        yield { at: 'end', say: m > towers.length ? 'The sketch is longer than the coast, so it fits nowhere.' : `Every piece is checked. The sketch fits at ${places(found)}.`, vars: {}, sketch: { cells: sketch }, towers: { cells: towers, tone: { good: found } }, path: { cells: [] } }
        return found
      },
      code: {
        python: `
def places_of_sketch(towers, sketch):
    m = len(sketch)
    path = sorted(range(m), key=lambda p: sketch[p])   #@ sort
    places = []
    for start in range(len(towers) - m + 1):         #@ piece
        i = 1                                        #@ piece
        while i < m and towers[start + path[i - 1]] < towers[start + path[i]]:   #@ climb
            i += 1                                   #@ step
        if i >= m:                                   #@ whole
            places.append(start)                     #@ found
    return places                                    #@ end
`,
        js: `
function placesOfSketch(towers, sketch) {
  const m = sketch.length, places = [];
  const path = sketch.map((_, i) => i).sort((a, b) => sketch[a] - sketch[b]);   //@ sort
  for (let start = 0; start + m <= towers.length; start++) {   //@ piece
    let i = 1;                                       //@ piece
    while (i < m && towers[start + path[i - 1]] < towers[start + path[i]]) {   //@ climb
      i++;                                           //@ step
    }
    if (i >= m) {                                    //@ whole
      places.push(start);                            //@ found
    }
  }
  return places;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfSketch(int[] towers, int[] sketch) {
    int m = sketch.length;
    Integer[] path = new Integer[m];                 //@ sort
    for (int p = 0; p < m; p++) path[p] = p;         //@ sort
    Arrays.sort(path, (a, b) -> Integer.compare(sketch[a], sketch[b]));   //@ sort
    List<Integer> places = new ArrayList<>();
    for (int start = 0; start + m <= towers.length; start++) {   //@ piece
      int i = 1;                                     //@ piece
      while (i < m && towers[start + path[i - 1]] < towers[start + path[i]]) {   //@ climb
        i++;                                         //@ step
      }
      if (i >= m) {                                  //@ whole
        places.add(start);                           //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> placesOfSketch(const vector<int>& towers, const vector<int>& sketch) {
  int n = towers.size(), m = sketch.size();
  vector<int> path(m), places;                       //@ sort
  for (int p = 0; p < m; p++) path[p] = p;           //@ sort
  sort(path.begin(), path.end(), [&](int a, int b) { return sketch[a] < sketch[b]; });   //@ sort
  for (int start = 0; start + m <= n; start++) {     //@ piece
    int i = 1;                                       //@ piece
    while (i < m && towers[start + path[i - 1]] < towers[start + path[i]]) {   //@ climb
      i++;                                           //@ step
    }
    if (i >= m) {                                    //@ whole
      places.push_back(start);                       //@ found
    }
  }
  return places;                                     //@ end
}
`,
      },
    },
    {
      id: 'slot-between-two-neighbours',
      name: 'One slot for each new tower',
      time: 'O(n + m log m)', space: 'O(m)',
      cost: 'Sorting the sketch takes m log m. The list, the table and the walk along the coast take a fixed amount of work per tower: the match grows by 1 each time and can only shrink as often as it grew. Three lists of length m are kept.',
      idea: [
        'Read the coast once and remember how many towers, k, match the beginning of the sketch. The next tower fits if it lies between the same two neighbours in height as tower k of the sketch. Two comparisons are enough.',
        'These neighbours may only be looked for among the towers in front. So link the sketch in order of height and take the towers out from the back. When a tower is taken out, its neighbours in the list are the right ones.',
        'If a tower does not fit, go back to the longest shorter beginning that matches the last towers. The table for that comes from the same search, done with the sketch on itself.',
      ],
      right: 'The k towers before have the order of the sketch. In height a new tower has one slot among them, and it is given by the next lower and the next taller one. Is it in the same slot as in the sketch, then it compares with all k towers in the same way, and k + 1 match. Otherwise one comparison is wrong, and this beginning is lost. Any later fit has to begin inside the matched towers, and then its first part matches a beginning of the sketch and also an ending of what was read. The table holds the longest one of these, and the shorter ones follow from it. So no fit is jumped over.',
      use: 'For long rows, and when the values arrive one by one: nothing on the coast is read twice beyond the last m towers.',
      views: { sketch: { type: 'row', label: 'sketch', bars: true }, back: { type: 'row', label: 'towers to keep after a failure', index: false }, towers: { type: 'row', label: 'towers on the coast', bars: true } },
      *steps({ towers, sketch }) {
        const m = sketch.length, n = towers.length, { lower, higher } = neighbours(sketch), sorted = byHeight(sketch), back = Array(m).fill(0), found = [], top = Math.max(...towers)
        const height = (row, p) => (p === undefined ? undefined : row[p]), near = (k) => [lower[k], higher[k]].map((p) => (p === m ? undefined : p))
        const fits = (row, at, k) => { const [low, high] = near(k).map((p) => (p === undefined ? undefined : row[at - k + p])); return (low === undefined || low < row[at]) && (high === undefined || row[at] < high) }
        const table = (upTo) => range(0, m).map((i) => (i < upTo ? back[i] : ''))
        yield { at: 'sort', say: `Link the towers of the sketch in order of height: ${sorted.map((p) => sketch[p]).join(', ')}.`, vars: {}, sketch: { cells: sketch, tone: { now: range(0, m) } }, back: { cells: table(0) }, towers: { cells: towers } }
        for (let p = m - 1; p >= 0; p--) {
          const beside = near(p).filter((q) => q !== undefined)
          yield { at: 'take', say: beside.length ? `Take ${sketch[p]} out of the list. Its slot among the towers in front: ${slotSaid(...near(p).map((q) => height(sketch, q)))}.` : `Only ${sketch[p]} is left. The first tower may have any height.`, vars: { place: p }, sketch: { cells: sketch, tone: { now: [p], pair: beside, gone: range(p + 1, m) } }, back: { cells: table(0) }, towers: { cells: towers } }
        }
        let k = 0
        for (let at = 1; at < m; at++) {
          let fell = false
          while (!fits(sketch, at, k)) { k = back[k - 1]; fell = true }
          back[at] = ++k
          yield { at: ['table', 'slot', ...(fell ? ['shorter'] : []), 'enter'], say: k === 1 ? `Up to ${sketch[at]} only a single tower matches the beginning of the sketch. Write down 1.` : `The last ${k} towers up to ${sketch[at]} have the same order as the first ${k}. Write down ${k}.`, vars: { k }, sketch: { cells: sketch, tone: { now: range(at - k + 1, at + 1), pair: range(0, at - k + 1).filter((i) => i < k) } }, back: { cells: table(at + 1), tone: { now: [at] } }, towers: { cells: towers } }
        }
        k = 0
        for (let at = 0; at < n; at++) {
          const draw = (k, tone, slot) => {
            const beside = k < m ? near(k).filter((q) => q !== undefined) : [], start = at - k, [low, high] = k < m ? near(k).map((q) => (q === undefined ? undefined : towers[start + q])) : []
            return {
              sketch: { cells: sketch, tone: { ...(k < m ? { now: [k] } : {}), pair: beside, kept: range(0, k).filter((i) => !beside.includes(i)) } },
              towers: { cells: towers, tone: { [tone]: [at], pair: beside.map((q) => start + q), kept: range(start, at).filter((i) => !beside.includes(i - start)) }, span: slot ? { slot: [at, at, tone, [low ?? 0, high ?? top]] } : {} },
            }
          }
          while (k === m || !fits(towers, at, k)) {
            const old = k, keep = back[k - 1], full = k === m, slot = full ? '' : slotSaid(...near(k).map((q) => (q === undefined ? undefined : towers[at - k + q])))
            k = keep
            yield { at: ['next', ...(full ? [] : ['slot']), 'back'], say: full ? `The sketch is complete. For the next fit keep ${kept(keep)}, as the table says.` : `${towers[at]} should be ${slot}, and it is not. The table says: keep ${kept(keep)}.`, vars: { at, k }, ...draw(old, full ? 'now' : 'bad', !full), back: { cells: table(m), tone: { now: [old - 1] } } }
          }
          const slot = slotSaid(...near(k).map((q) => (q === undefined ? undefined : towers[at - k + q]))), before = draw(k, 'good', k > 0), first = k === 0
          const hit = ++k === m
          if (hit) found.push(at - m + 1)
          yield { at: ['next', 'slot', 'grow', ...(hit ? ['found'] : [])], say: `${first ? `${towers[at]} can always be a first tower. ` : `${towers[at]} is ${slot}, as it should be. `}${towersSaid(k)} ${k === 1 ? 'matches' : 'match'}${hit ? `, so the sketch fits at place ${at - m + 1}` : ''}.`, vars: { at, k }, ...before, back: { cells: table(m) } }
        }
        yield { at: 'end', say: `The coast is read. The sketch fits at ${places(found)}.`, vars: {}, sketch: { cells: sketch }, back: { cells: table(m) }, towers: { cells: towers, tone: { good: found } } }
        return found
      },
      code: {
        python: `
def neighbours(sketch):
    m = len(sketch)
    lower, higher, last = [m] * (m + 1), [m] * (m + 1), m
    for p in sorted(range(m), key=lambda p: sketch[p]):   #@ sort
        higher[last], lower[p], last = p, last, p    #@ sort
    higher[last], lower[m] = m, last                 #@ sort
    for p in range(m - 1, -1, -1):                   #@ take
        higher[lower[p]] = higher[p]                 #@ take
        lower[higher[p]] = lower[p]                  #@ take
    return lower, higher                             # m stands for no neighbour

def places_of_sketch(towers, sketch):
    m = len(sketch)
    lower, higher = neighbours(sketch)

    def fits(row, at, k):
        low, high, start = lower[k], higher[k], at - k   #@ slot
        tall_enough = low == m or row[start + low] < row[at]   #@ slot
        return tall_enough and (high == m or row[at] < row[start + high])   #@ slot

    back, k = [0] * m, 0
    for at in range(1, m):                           #@ table
        while not fits(sketch, at, k):               #@ table
            k = back[k - 1]                          #@ shorter
        k += 1                                       #@ enter
        back[at] = k                                 #@ enter
    places, k = [], 0
    for at in range(len(towers)):                    #@ next
        while k == m or not fits(towers, at, k):     #@ next
            k = back[k - 1]                          #@ back
        k += 1                                       #@ grow
        if k == m:                                   #@ grow
            places.append(at - m + 1)                #@ found
    return places                                    #@ end
`,
        js: `
function neighbours(sketch) {
  const m = sketch.length, order = sketch.map((_, i) => i);
  const lower = new Array(m + 1).fill(m), higher = new Array(m + 1).fill(m);
  let last = m;
  for (const p of order.sort((a, b) => sketch[a] - sketch[b])) {   //@ sort
    higher[last] = p;                                //@ sort
    lower[p] = last;                                 //@ sort
    last = p;                                        //@ sort
  }
  higher[last] = m;                                  //@ sort
  lower[m] = last;                                   //@ sort
  for (let p = m - 1; p >= 0; p--) {                 //@ take
    higher[lower[p]] = higher[p];                    //@ take
    lower[higher[p]] = lower[p];                     //@ take
  }
  return [lower, higher];                            // m stands for no neighbour
}

function placesOfSketch(towers, sketch) {
  const m = sketch.length, [lower, higher] = neighbours(sketch);
  const fits = (row, at, k) => {
    const low = lower[k], high = higher[k], start = at - k;   //@ slot
    const tallEnough = low === m || row[start + low] < row[at];   //@ slot
    return tallEnough && (high === m || row[at] < row[start + high]);   //@ slot
  };
  const back = new Array(m).fill(0), places = [];
  for (let at = 1, k = 0; at < m; at++) {            //@ table
    while (!fits(sketch, at, k)) {                   //@ table
      k = back[k - 1];                               //@ shorter
    }
    back[at] = ++k;                                  //@ enter
  }
  for (let at = 0, k = 0; at < towers.length; at++) {   //@ next
    while (k === m || !fits(towers, at, k)) {        //@ next
      k = back[k - 1];                               //@ back
    }
    k++;                                             //@ grow
    if (k === m) {                                   //@ grow
      places.push(at - m + 1);                       //@ found
    }
  }
  return places;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int m;
  static int[] lower, higher;                        // m stands for no neighbour

  static void link(int[] sketch) {
    Integer[] order = new Integer[m];
    for (int p = 0; p < m; p++) order[p] = p;
    Arrays.sort(order, (a, b) -> Integer.compare(sketch[a], sketch[b]));   //@ sort
    lower = new int[m + 1];
    higher = new int[m + 1];
    int last = m;
    for (int p : order) {                            //@ sort
      higher[last] = p;                              //@ sort
      lower[p] = last;                               //@ sort
      last = p;                                      //@ sort
    }
    higher[last] = m;                                //@ sort
    lower[m] = last;                                 //@ sort
    for (int p = m - 1; p >= 0; p--) {               //@ take
      higher[lower[p]] = higher[p];                  //@ take
      lower[higher[p]] = lower[p];                   //@ take
    }
  }

  static boolean fits(int[] row, int at, int k) {
    int low = lower[k], high = higher[k], start = at - k;   //@ slot
    boolean tallEnough = low == m || row[start + low] < row[at];   //@ slot
    return tallEnough && (high == m || row[at] < row[start + high]);   //@ slot
  }

  static int[] placesOfSketch(int[] towers, int[] sketch) {
    m = sketch.length;
    link(sketch);
    int[] back = new int[m];
    for (int at = 1, k = 0; at < m; at++) {          //@ table
      while (!fits(sketch, at, k)) {                 //@ table
        k = back[k - 1];                             //@ shorter
      }
      back[at] = ++k;                                //@ enter
    }
    List<Integer> places = new ArrayList<>();
    for (int at = 0, k = 0; at < towers.length; at++) {   //@ next
      while (k == m || !fits(towers, at, k)) {       //@ next
        k = back[k - 1];                             //@ back
      }
      k++;                                           //@ grow
      if (k == m) {                                  //@ grow
        places.add(at - m + 1);                      //@ found
      }
    }
    return places.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Slots {
  int m;
  vector<int> lower, higher;                         // m stands for no neighbour

  Slots(const vector<int>& sketch) : m(sketch.size()), lower(m + 1), higher(m + 1) {
    vector<int> order(m);
    for (int p = 0; p < m; p++) order[p] = p;
    sort(order.begin(), order.end(), [&](int a, int b) { return sketch[a] < sketch[b]; });   //@ sort
    int last = m;
    for (int p : order) {                            //@ sort
      higher[last] = p;                              //@ sort
      lower[p] = last;                               //@ sort
      last = p;                                      //@ sort
    }
    higher[last] = m;                                //@ sort
    lower[m] = last;                                 //@ sort
    for (int p = m - 1; p >= 0; p--) {               //@ take
      higher[lower[p]] = higher[p];                  //@ take
      lower[higher[p]] = lower[p];                   //@ take
    }
  }

  bool fits(const vector<int>& row, int at, int k) const {
    int low = lower[k], high = higher[k], start = at - k;   //@ slot
    bool tallEnough = low == m || row[start + low] < row[at];   //@ slot
    return tallEnough && (high == m || row[at] < row[start + high]);   //@ slot
  }
};

vector<int> placesOfSketch(const vector<int>& towers, const vector<int>& sketch) {
  int n = towers.size(), m = sketch.size();
  Slots slots(sketch);
  vector<int> back(m, 0), places;
  for (int at = 1, k = 0; at < m; at++) {            //@ table
    while (!slots.fits(sketch, at, k)) {             //@ table
      k = back[k - 1];                               //@ shorter
    }
    back[at] = ++k;                                  //@ enter
  }
  for (int at = 0, k = 0; at < n; at++) {            //@ next
    while (k == m || !slots.fits(towers, at, k)) {   //@ next
      k = back[k - 1];                               //@ back
    }
    k++;                                             //@ grow
    if (k == m) {                                    //@ grow
      places.push_back(at - m + 1);                  //@ found
    }
  }
  return places;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only towers side by side',
      js: `
function placesOfSketch(towers, sketch) {
  const steps = (row) => row.slice(1).map((h, i) => h > row[i]);
  const coast = steps(towers), wanted = steps(sketch), m = wanted.length, back = [0], places = [];
  if (m === 0) return towers.map((_, i) => i);
  for (let at = 1, k = 0; at < m; at++) {
    while (k > 0 && wanted[at] !== wanted[k]) k = back[k - 1];
    if (wanted[at] === wanted[k]) k++;
    back[at] = k;
  }
  for (let at = 0, k = 0; at < coast.length; at++) {
    while (k > 0 && (k === m || coast[at] !== wanted[k])) k = back[k - 1];
    if (coast[at] === wanted[k]) k++;
    if (k === m) places.push(at - m + 1);
  }
  return places;
}
`,
    },
    {
      name: 'Compares the differences in height',
      js: `
function placesOfSketch(towers, sketch) {
  const places = [];
  for (let at = 0; at + sketch.length <= towers.length; at++) {
    let i = 1;
    while (i < sketch.length && towers[at + i] - towers[at] === sketch[i] - sketch[0]) i++;
    if (i === sketch.length) places.push(at);
  }
  return places;
}
`,
    },
    ...[
      { name: 'Begins anew after a fit', after: 'k = 0;' },
      { name: 'Drops everything at a failure', fail: 'k === m ? back[k - 1] : 0' },
      { name: 'Looks only at the next lower tower', low: true },
      { name: 'Takes neighbours that come later', later: true },
    ].map(({ name, after = '', fail = 'back[k - 1]', low, later }) => ({
      name,
      js: `
function placesOfSketch(towers, sketch) {
  const m = sketch.length, order = sketch.map((_, i) => i).sort((a, b) => sketch[a] - sketch[b]);
  const lower = new Array(m + 1).fill(m), higher = new Array(m + 1).fill(m);
  let last = m;
  for (const p of order) {
    higher[last] = p;
    lower[p] = last;
    last = p;
  }
  higher[last] = m;
  lower[m] = last;
${later ? '' : `  for (let p = m - 1; p >= 0; p--) {
    higher[lower[p]] = higher[p];
    lower[higher[p]] = lower[p];
  }
`}  const fits = (row, at, k) => {
    const low = lower[k], high = higher[k], start = at - k;
    if (low < k && row[start + low] > row[at]) return false;
    return ${low ? 'true' : 'high >= k || row[at] < row[start + high]'};
  };
  const back = new Array(m).fill(0), places = [];
  for (let at = 1, k = 0; at < m; at++) {
    while (!fits(sketch, at, k)) k = back[k - 1];
    back[at] = ++k;
  }
  for (let at = 0, k = 0; at < towers.length; at++) {
    while (k === m || !fits(towers, at, k)) k = ${fail};
    if (++k === m) {
      places.push(at - m + 1);
      ${after}
    }
  }
  return places;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Comparing only up and down', text: 'Two rows can go up and down in the same way and still have another order. From 40, 10, 20 it goes down and up as in 2, 1, 3, but the last tower is not the tallest. The new tower has to be compared with more than the one before it.', wrong: 'Compares only towers side by side', shows: { towers: [30, 40, 10, 20], sketch: [2, 1, 3] } },
    { title: 'Neighbours that have not been read yet', text: 'In the whole sketch 1, 2, 4, 3 the next lower one of the 4 is the 3. But the 3 comes later. When the 4 is checked, its next lower one is the 2. Taking the towers out of the list from the back gives exactly that.', wrong: 'Takes neighbours that come later', shows: { towers: [1, 5, 2, 4, 3], sketch: [1, 2, 4, 3] } },
    { title: 'Beginning anew at a failure', text: 'The towers read last can already be the beginning of another fit. The table tells how many of them still match, and the same tower is then checked once more.', wrong: 'Drops everything at a failure', shows: { towers: [4, 2, 1, 3], sketch: [2, 1, 3] } },
    { title: 'Forgetting one of the two neighbours', text: 'A tower that is tall enough can be too tall. Only if there is no taller tower in front, the slot is open at the top, and only if there is no lower one, it is open at the bottom.', wrong: 'Looks only at the next lower tower', shows: { towers: [3, 1, 2], sketch: [9, 6, 4] } },
  ],
  questions: [
    { q: 'Why are two comparisons enough for a new tower?', a: 'The towers in front are already in the right order. If the new one is taller than its next lower neighbour, it is taller than all below that one too. If it is lower than its next taller neighbour, it is lower than all above it.' },
    { q: 'Why does the search of Knuth, Morris and Pratt still work, although no two values are equal?', a: 'It needs only one thing: when two rows match, their pieces at the same places match too. That holds for the order of height as it does for equal letters. So a beginning that matches an ending of the sketch also matches the same ending on the coast.' },
    { q: 'What changes if equal heights are allowed?', a: 'Then a tower can also be exactly as tall as one in front. For each tower of the sketch remember the last equal one in front, if there is one, and ask for equality with it. Otherwise the slot is used, and both comparisons stay strict.' },
    { q: 'Could the list be built from the front?', a: 'Then every new tower would have to be put into a sorted order, which takes a balanced tree and log m per tower. Taking out from the back needs no search, because a tower in a linked list knows its neighbours.' },
  ],
  related: ['find-a-word-in-a-text', 'find-a-word-when-its-letters-are-renamed', 'longest-border-of-every-beginning', 'replace-numbers-by-their-rank'],
}
