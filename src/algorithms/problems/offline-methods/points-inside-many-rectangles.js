const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (p) => 'ABCDEFGH'[p]
const count = (n) => (n === 1 ? '1 sheep' : `${n || 'no'} sheep`)
const at = ([x, y]) => `(${x}, ${y})`
const inside = ([x, y], [left, bottom, right, top]) => left <= x && x <= right && bottom <= y && y <= top
// The columns and rows to draw: all of a small pasture, else only those in which a sheep stands
function frame(sheep, photos) {
  const xs = [...sheep.map((s) => s[0]), ...photos.flatMap((p) => [p[0], p[2]])], ys = [...sheep.map((s) => s[1]), ...photos.flatMap((p) => [p[1], p[3]])]
  const lines = (all, own, most) => (Math.max(...all) < most ? range(0, Math.max(...all) + 1) : [...new Set(own)].sort((a, b) => a - b))
  return { xs: lines(xs, sheep.map((s) => s[0]), 7), ys: lines(ys, sheep.map((s) => s[1]), 5).reverse() }
}
// The pasture from above, the highest row on top. `tint` gives each square a tone, `sum` the sheep passed in each row
function pasture({ xs, ys }, sheep, tint = () => null, sum) {
  const tone = {}, mark = (kind, cell) => { if (kind) (tone[kind] ??= []).push(cell) }
  const rows = ys.map((y, r) => {
    const cells = xs.map((x, c) => { mark(tint(x, y), [r, c]); return sheep.filter((s) => s[0] === x && s[1] === y).length || null })
    if (!sum) return cells
    mark(sum.tone?.(y), [r, xs.length])
    return [...cells, sheep.filter((s) => s[1] === y && s[0] < sum.line).length]
  })
  return { rows, top: sum ? [...xs, 'sum'] : xs, left: ys, tone }
}
// The photos as a table, one column each, in the order asked
function table(photos, answer, tone = {}) {
  const rows = [photos.map((p) => `${p[0]}-${p[2]}`), photos.map((p) => `${p[1]}-${p[3]}`), answer]
  return { rows, top: photos.map((_, p) => name(p)), left: ['columns', 'rows', 'answer'], tone: { now: (tone.now ?? []).flatMap((p) => [[0, p], [1, p]]), good: (tone.good ?? []).map((p) => [2, p]) } }
}

export default {
  rank: 626,
  title: 'Points inside many rectangles',
  known: ['sweep line', 'fenwick tree'],
  also: ['orthogonal range counting', '2d range counting queries', 'offline rectangle count', 'binary indexed tree with a sweep'],
  level: 'hard',
  sections: ['range-queries', 'geometry'],
  tags: ['offline queries', 'sweep line', 'fenwick tree', 'sorting', 'binary search'],
  topics: ['fenwick-trees', 'sorting'],
  about: 'Points lie on a plane, and many rectangles are named. How many points lie inside each one, the edges included?',

  task: [
    'A pasture is divided into squares, in columns from left to right and in rows from bottom to top. `[x, y]` in the list `sheep` is a sheep in column `x` and row `y`. Several sheep can share a square.',
    'A drone has taken pictures from above. `[left, bottom, right, top]` in the list `photos` is a photo that shows all squares from column `left` to column `right` and from row `bottom` to row `top`, **including these four**.',
    'Return how many sheep can be seen on each photo, in the order of the list `photos`. The sheep do not move, and all photos are there before you begin.',
  ],
  call: {
    name: 'sheepOnPhotos',
    takes: {
      sheep: { type: 'int[][]', label: 'Sheep: [x, y]', min: 0, max: 1000000000, least: 1, upTo: 30000, most: 8 },
      photos: { type: 'int[][]', label: 'Photos: left, bottom, right, top', min: 0, max: 1000000000, least: 1, upTo: 30000, most: 4 },
    },
    gives: 'int[]',
    valid({ sheep, photos }) {
      if (sheep.some((s) => s.length !== 2)) return 'Sheep: each one needs two numbers, its column and its row.'
      for (const p of photos) {
        if (p.length !== 4) return 'Photos: each one needs four numbers, such as [3, 1, 5, 3].'
        if (p[0] > p[2]) return `Photos: the left column ${p[0]} lies to the right of ${p[2]}.`
        if (p[1] > p[3]) return `Photos: the bottom row ${p[1]} lies above ${p[3]}.`
      }
    },
  },
  examples: [
    { in: { sheep: [[1, 3], [4, 1], [2, 2], [5, 4], [3, 3], [0, 1], [4, 3], [2, 3]], photos: [[3, 1, 5, 3], [1, 2, 4, 4], [0, 0, 2, 2]] }, out: [3, 5, 2], why: 'The first photo shows the sheep at (4, 1), (3, 3) and (4, 3). The one at (5, 4) stands a row too high for it.' },
    { in: { sheep: [[2, 2], [2, 2], [6, 0]], photos: [[2, 2, 2, 2], [3, 1, 5, 4], [0, 0, 6, 4]] }, out: [2, 0, 3], why: 'A photo can show a single square, here with two sheep in it, or no sheep at all.' },
  ],
  limits: [
    { is: '1 to 30,000 sheep, 1 to 30,000 photos', so: 'Looking for every sheep on every photo makes 900 million comparisons.' },
    { is: 'Columns and rows from 0 to 1,000,000,000', so: 'A table of all squares is out of the question. Only the rows in which a sheep stands matter.' },
    { is: 'Several sheep can stand in one square', met: ({ sheep }) => new Set(sheep.map(String)).size < sheep.length },
  ],
  hints: [
    'Forget the columns for a moment. If a photo reached all the way to the left edge of the pasture, which sheep would you have to count?',
    'The sheep in the columns 3 to 5 are those up to column 5 without those up to column 2. So each photo can be told as two photos that both begin at the left edge.',
    'Walk over the pasture from left to right and count the sheep you have passed, for each row on its own. At which two places do you have to stop for a photo, and what do you add up there?',
  ],
  asks: {
    views: { field: { type: 'grid', label: 'the pasture, with the sheep in each square' }, photos: { type: 'grid', label: 'photos, in the order of the list' } },
    *steps({ sheep, photos }) {
      const f = frame(sheep, photos), out = [3, 5, 2]
      const draw = (say, tint, known, tone) => ({ say, vars: {}, field: pasture(f, sheep, tint), photos: table(photos, out.map((x, i) => (known.includes(i) ? x : null)), tone) })
      const on = (p, more = () => null) => (x, y) => more(x, y) ?? (inside([x, y], photos[p]) ? (sheep.some((s) => s[0] === x && s[1] === y) ? 'good' : 'pair') : null)
      yield draw('Eight sheep stand on a pasture of 6 columns and 5 rows. The row numbers grow upwards.', undefined, [])
      yield draw('Photo A shows the columns 3 to 5 and the rows 1 to 3. Three sheep are on it.', on(0), [0], { now: [0], good: [0] })
      yield draw('The sheep at (5, 4) is in one of its columns, but a row too high. It does not count for A.', on(0, (x, y) => (x === 5 && y === 4 ? 'bad' : null)), [0], { now: [0] })
      yield draw('Photo B overlaps with A. The sheep at (3, 3) and (4, 3) are on both and count for both.', on(1), [0, 1], { now: [1], good: [1] })
      yield draw('Photo C begins in the corner. The sheep at (2, 2) stands in its last column and its last row, and those belong to the photo.', on(2), [0, 1, 2], { now: [2], good: [2] })
      yield draw('Asked for is one number for each photo, in the order of the list.', undefined, [0, 1, 2], { good: [0, 1, 2] })
    },
  },
  cases: [
    { name: 'One sheep, one square', in: { sheep: [[0, 0]], photos: [[0, 0, 0, 0]] } },
    { name: 'Sheep on all edges and corners', in: { sheep: [[1, 1], [3, 3], [1, 3], [3, 1], [2, 2], [0, 2], [4, 2], [2, 0], [2, 4]], photos: [[1, 1, 3, 3], [2, 2, 2, 2], [1, 1, 1, 3]] } },
    { name: 'Three sheep in one square', in: { sheep: [[2, 1], [2, 1], [2, 1], [0, 1]], photos: [[2, 0, 3, 2], [0, 1, 2, 1], [0, 0, 1, 3]] } },
    { name: 'All sheep stand left of the photos', in: { sheep: [[0, 0], [0, 1], [1, 1], [1, 2]], photos: [[2, 0, 5, 3], [3, 1, 3, 2], [1, 0, 2, 1]] } },
    { name: 'Photos side by side', in: { sheep: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]], photos: [[4, 0, 5, 0], [2, 0, 3, 0], [0, 0, 1, 0], [0, 0, 5, 0]] } },
    { name: 'Photos on top of each other', in: { sheep: [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4]], photos: [[0, 3, 2, 4], [0, 0, 2, 0], [0, 1, 2, 2]] } },
    { name: 'The same photo twice', in: { sheep: [[1, 1], [2, 2]], photos: [[0, 0, 1, 1], [0, 0, 2, 2], [0, 0, 1, 1]] } },
    { name: 'The farthest squares', in: { sheep: [[1000000000, 1000000000], [0, 1000000000], [1000000000, 0], [0, 0]], photos: [[0, 0, 1000000000, 1000000000], [1000000000, 1000000000, 1000000000, 1000000000], [0, 0, 999999999, 999999999]] } },
    { name: 'Photos between the sheep', in: { sheep: [[0, 0], [10, 10], [20, 20]], photos: [[1, 1, 9, 9], [11, 0, 19, 30], [0, 11, 30, 19], [5, 5, 25, 25]] } },
  ],
  large: [1000, 30000],
  random(r, size) {
    const wide = size === undefined ? 6 : size < 5000 ? 60 : 1000000000, high = size === undefined ? 4 : wide
    const two = (top) => { const a = r.int(0, top), b = r.int(0, top); return [Math.min(a, b), Math.max(a, b)] }
    return { sheep: r.list(size ?? r.int(3, 8), () => [r.int(0, wide), r.int(0, high)]), photos: r.list(size ?? r.int(2, 4), () => { const [a, b] = two(wide), [c, d] = two(high); return [a, c, b, d] }) }
  },
  // Every photo shows almost everything, so nothing can be ruled out early
  worst: (n) => ({ sheep: range(0, n).map((i) => [(i * 7919) % 100003, (i * 104729) % 100019]), photos: range(0, n).map((i) => [i % 50, (i * 7) % 50, 100000 - (i % 40), 100000 - ((i * 3) % 40)]) }),

  approaches: [
    {
      id: 'every-sheep-for-every-photo',
      name: 'Look for every sheep on every photo',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n sheep and q photos. For each pair four comparisons at most, and two numbers are kept besides the answers.',
      idea: [
        'A sheep is on a photo if its column lies between the left and the right column of the photo and its row between the bottom and the top one. Test this for all sheep and count.',
        'Then take the next photo and begin again with the first sheep.',
      ],
      right: 'The four comparisons are the definition of being on the photo, written down in full. Each sheep is tested once per photo, so none is missed and none counts twice, not even when several share a square.',
      use: 'For a handful of photos, or when the sheep move between them. One photo cannot be done with less, if nothing is prepared.',
      views: { field: { type: 'grid', label: 'the pasture, with the sheep in each square' }, photos: { type: 'grid', label: 'photos, in the order of the list' } },
      *steps({ sheep, photos }) {
        const f = frame(sheep, photos), answer = photos.map(() => null)
        yield { at: 'begin', say: `Looked for: the sheep on each photo. Take one photo after the other and test all ${sheep.length} sheep.`, vars: {}, field: pasture(f, sheep), photos: table(photos, answer) }
        for (const [p, photo] of photos.entries()) {
          const seen = sheep.filter((s) => inside(s, photo)), [left, bottom, right, top] = photo
          answer[p] = seen.length
          const tint = (x, y) => { const here = sheep.some((s) => s[0] === x && s[1] === y); return inside([x, y], photo) ? (here ? 'good' : 'pair') : here ? 'gone' : null }
          yield { at: ['test', 'save'], say: `Photo ${name(p)}, columns ${left} to ${right}, rows ${bottom} to ${top}: ${sheep.length} tests, and ${seen.length ? `${count(seen.length)} on it, at ${words([...new Set(seen.map(at))])}` : 'no sheep on it'}.`, vars: { left, bottom, right, top }, field: pasture(f, sheep, tint), photos: table(photos, answer, { now: [p], good: [p] }) }
        }
        yield { at: 'end', say: `${photos.length} photos with ${sheep.length} tests each make ${photos.length * sheep.length}. A sheep far away from all photos was tested as often as any other.`, vars: {}, field: pasture(f, sheep), photos: table(photos, answer, { good: range(0, photos.length) }) }
        return answer
      },
      code: {
        python: `
def sheep_on_photos(sheep, photos):
    answer = []                              #@ begin
    for left, bottom, right, top in photos:
        seen = 0
        for x, y in sheep:
            if left <= x <= right and bottom <= y <= top:   #@ test
                seen += 1
        answer.append(seen)                  #@ save
    return answer                            #@ end
`,
        js: `
function sheepOnPhotos(sheep, photos) {
  const answer = [];                         //@ begin
  for (const [left, bottom, right, top] of photos) {
    let seen = 0;
    for (const [x, y] of sheep) {
      if (left <= x && x <= right && bottom <= y && y <= top) seen++;   //@ test
    }
    answer.push(seen);                       //@ save
  }
  return answer;                             //@ end
}
`,
        java: `
class Solution {
  static int[] sheepOnPhotos(int[][] sheep, int[][] photos) {
    int[] answer = new int[photos.length];   //@ begin
    for (int p = 0; p < photos.length; p++) {
      int left = photos[p][0], bottom = photos[p][1];
      int right = photos[p][2], top = photos[p][3], seen = 0;
      for (int[] s : sheep) {
        if (left <= s[0] && s[0] <= right && bottom <= s[1] && s[1] <= top) seen++;   //@ test
      }
      answer[p] = seen;                      //@ save
    }
    return answer;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sheepOnPhotos(const vector<vector<int>>& sheep,
                          const vector<vector<int>>& photos) {
  vector<int> answer;                        //@ begin
  for (const vector<int>& p : photos) {
    int left = p[0], bottom = p[1], right = p[2], top = p[3], seen = 0;
    for (const vector<int>& s : sheep) {
      if (left <= s[0] && s[0] <= right && bottom <= s[1] && s[1] <= top) seen++;   //@ test
    }
    answer.push_back(seen);                  //@ save
  }
  return answer;                             //@ end
}
`,
      },
    },
    {
      id: 'two-stops-for-each-photo',
      name: 'Walk from left to right, two stops for each photo',
      time: 'O((n + q) log (n + q))', space: 'O(n + q)',
      cost: 'Sheep and stops are sorted once. Each sheep goes into the tree once, each photo asks it for four sums, and either takes about log n steps.',
      idea: [
        'A line moves over the pasture from left to right. For each row it counts the sheep it has passed. A photo only wants to know something of this line at two places: just before its left column and just after its right one. At both, add up the rows of the photo. **The second number minus the first one is the answer**: what stood left of the photo has been counted in both and falls out.',
        'So write down two stops for each photo and sort all stops by their column. This is why all photos have to be known: the line walks only once, and what it counted earlier is written over by the next sheep.',
        'Between two stops the counts of single rows change, and at a stop a stretch of rows is added up. A Fenwick tree does both quickly: its entries hold sums of neighbouring rows, so either touches only about log n. It needs a place for each row, so take only the rows with a sheep and number them from the bottom.',
      ],
      right: 'At the second stop, the rows of the photo hold all its sheep and those farther left. At the first stop they held just the ones farther left. No sheep moves, so the difference is exactly the photo. Rows without a sheep add nothing, therefore it does no harm to leave them out.',
      use: 'When all rectangles are known beforehand. If they arrive one at a time, the old states of the counts have to be kept, which takes a tree with versions or a tree of sorted lists.',
      views: { field: { type: 'grid', label: 'pasture; sum: sheep passed in this row' }, stops: { type: 'grid', label: 'order of the work: stops from left to right' }, photos: { type: 'grid', label: 'results, in the order of the list' } },
      *steps({ sheep, photos }) {
        const f = frame(sheep, photos), flock = [...sheep].sort((a, b) => a[0] - b[0]), answer = photos.map(() => null), before = photos.map(() => null), after = photos.map(() => null)
        const stops = photos.flatMap(([left, , right], p) => [[left, -1, p], [right + 1, 1, p]]).sort((a, b) => a[0] - b[0])
        const show = (k) => ({ rows: [stops.map((s) => s[0]), stops.map((s) => `${s[1] < 0 ? '-' : '+'}${name(s[2])}`)], left: ['column', 'photo'], tone: { now: k === null ? [] : [[0, k], [1, k]], kept: k === null ? [] : range(0, k).flatMap((i) => [[0, i], [1, i]]) } })
        const draw = (at, say, line, k, tint, sum, tone, vars = {}) => ({ at, say, vars, field: pasture(f, sheep, tint, { line, tone: sum }), stops: show(k), photos: { rows: [[...before], [...after], [...answer]], top: photos.map((_, p) => name(p)), left: ['before', 'after', 'answer'], tone } })
        const passed = (line) => (x) => (x < line ? 'kept' : null)
        yield draw('stops', `Looked for: the sheep on each photo. Write down two stops for each one: its left column, marked with -, and the column after its right one, marked with +.`, 0, null)
        yield draw('sort', `Sorted by their columns: ${words(stops.map((s) => `${s[1] < 0 ? '-' : '+'}${name(s[2])}`))}. This is the order of the work. The results below stay in the order of the list.`, 0, null)
        let next = 0, line = 0
        for (const [k, [place, sign, p]] of stops.entries()) {
          const come = []
          while (next < flock.length && flock[next][0] < place) come.push(flock[next++])
          line = place
          if (come.length) yield draw('pass', `The line moves on to column ${place} and passes the sheep at ${come.length > 4 ? `${come.slice(0, 4).map(at).join(', ')} and ${come.length - 4} more` : words(come.map(at))}. In ${come.length === 1 ? 'its row' : 'their rows'} the sum grows.`, line, k, (x, y) => (come.some((s) => s[0] === x && s[1] === y) ? 'now' : passed(line)(x)), (y) => (come.some((s) => s[1] === y) ? 'now' : null), {}, { place })
          const [left, bottom, right, top] = photos[p], sum = sheep.filter(([x, y]) => x < place && bottom <= y && y <= top).length
          const own = (y) => bottom <= y && y <= top
          if (sign < 0) before[p] = sum
          else { after[p] = sum; answer[p] = sum - before[p] }
          const lines = bottom === top ? `Row ${bottom}` : `The rows ${bottom} to ${top}`
          const say = sign < 0 ? `Stop -${name(p)}, before column ${left}: photo ${name(p)} begins here. ${lines} hold${bottom === top ? 's' : ''} ${count(sum)} so far${sum ? `, ${sum === 1 ? 'which stands' : 'all of them'} left of the photo` : ''}. Note ${sum} as “before”.` : `Stop +${name(p)}, after column ${right}: photo ${name(p)} ends here. ${lines} now hold${bottom === top ? 's' : ''} ${sum}. ${sum} - ${before[p]} = ${answer[p]} on the photo.`
          const tint = (x, y) => (own(y) ? (x < left ? (x < place ? 'bad' : null) : x <= right ? (sign < 0 ? 'pair' : 'good') : null) : x < place ? 'kept' : null)
          yield draw('ask', say, line, k, tint, (y) => (own(y) ? 'now' : null), sign < 0 ? { now: [[0, p]] } : { bad: [[0, p]], now: [[1, p]], good: [[2, p]] }, { place, sign: sign < 0 ? '-1' : '+1' })
        }
        yield draw('end', `One walk over the pasture with ${stops.length} stops. Each result went to its own photo, so the answers stand in the order of the list.`, line, null, undefined, undefined, { good: photos.map((_, p) => [2, p]) })
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def sheep_on_photos(sheep, photos):
    rows = sorted({y for _, y in sheep})
    tree = [0] * (len(rows) + 1)

    def lowest(k):
        total = 0
        while k:
            total += tree[k]
            k &= k - 1
        return total

    stops = []
    for p, (left, bottom, right, top) in enumerate(photos):
        low, high = bisect_left(rows, bottom), bisect_left(rows, top + 1)
        stops.append((left, -1, p, low, high))        #@ stops
        stops.append((right + 1, 1, p, low, high))    #@ stops
    stops.sort()                                      #@ sort
    flock, i = sorted(sheep), 0
    answer = [0] * len(photos)
    for place, sign, p, low, high in stops:
        while i < len(flock) and flock[i][0] < place:
            k = bisect_left(rows, flock[i][1]) + 1
            while k < len(tree):
                tree[k] += 1                          #@ pass
                k += k & -k
            i += 1
        answer[p] += sign * (lowest(high) - lowest(low))   #@ ask
    return answer                                     #@ end
`,
        js: `
function sheepOnPhotos(sheep, photos) {
  const rows = [...new Set(sheep.map((s) => s[1]))].sort((a, b) => a - b);
  function below(y) {
    let low = 0, high = rows.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (rows[mid] < y) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  const tree = Array(rows.length + 1).fill(0);
  function lowest(k) {
    let total = 0;
    for (; k > 0; k &= k - 1) total += tree[k];
    return total;
  }

  const stops = [];
  photos.forEach(([left, , right], p) => {
    stops.push([left, -1, p], [right + 1, 1, p]);     //@ stops
  });
  stops.sort((a, b) => a[0] - b[0]);                  //@ sort
  const flock = [...sheep].sort((a, b) => a[0] - b[0]);
  const answer = Array(photos.length).fill(0);
  let next = 0;
  for (const [place, sign, p] of stops) {
    for (; next < flock.length && flock[next][0] < place; next++) {
      for (let k = below(flock[next][1]) + 1; k < tree.length; k += k & -k) tree[k]++;   //@ pass
    }
    const [, bottom, , top] = photos[p];
    answer[p] += sign * (lowest(below(top + 1)) - lowest(below(bottom)));   //@ ask
  }
  return answer;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rows, tree;

  static int[] sheepOnPhotos(int[][] sheep, int[][] photos) {
    rows = Arrays.stream(sheep).mapToInt(s -> s[1]).sorted().distinct().toArray();
    tree = new int[rows.length + 1];
    int[][] stops = new int[2 * photos.length][];
    for (int p = 0; p < photos.length; p++) {
      stops[2 * p] = new int[] {photos[p][0], -1, p};          //@ stops
      stops[2 * p + 1] = new int[] {photos[p][2] + 1, 1, p};   //@ stops
    }
    Arrays.sort(stops, Comparator.comparingInt(s -> s[0]));    //@ sort
    int[][] flock = sheep.clone();
    Arrays.sort(flock, Comparator.comparingInt(s -> s[0]));
    int[] answer = new int[photos.length];
    int next = 0;
    for (int[] stop : stops) {
      for (; next < flock.length && flock[next][0] < stop[0]; next++) {
        for (int k = below(flock[next][1]) + 1; k < tree.length; k += k & -k) tree[k]++;   //@ pass
      }
      int[] photo = photos[stop[2]];
      int sum = lowest(below(photo[3] + 1)) - lowest(below(photo[1]));   //@ ask
      answer[stop[2]] += stop[1] * sum;                        //@ ask
    }
    return answer;                                             //@ end
  }

  static int below(int y) {
    int low = 0, high = rows.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (rows[mid] < y) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int lowest(int k) {
    int total = 0;
    for (; k > 0; k &= k - 1) total += tree[k];
    return total;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

vector<int> sheepOnPhotos(vector<vector<int>> sheep, const vector<vector<int>>& photos) {
  vector<int> rows;
  for (const vector<int>& s : sheep) rows.push_back(s[1]);
  sort(rows.begin(), rows.end());
  rows.erase(unique(rows.begin(), rows.end()), rows.end());
  auto below = [&](int y) {
    return int(lower_bound(rows.begin(), rows.end(), y) - rows.begin());
  };
  vector<int> tree(rows.size() + 1);
  auto lowest = [&](int k) {
    int total = 0;
    for (; k > 0; k &= k - 1) total += tree[k];
    return total;
  };

  vector<array<int, 3>> stops;
  for (int p = 0; p < int(photos.size()); p++) {
    stops.push_back({photos[p][0], -1, p});           //@ stops
    stops.push_back({photos[p][2] + 1, 1, p});        //@ stops
  }
  sort(stops.begin(), stops.end());                   //@ sort
  sort(sheep.begin(), sheep.end());
  vector<int> answer(photos.size());
  size_t next = 0;
  for (auto [place, sign, p] : stops) {
    for (; next < sheep.size() && sheep[next][0] < place; next++) {
      for (int k = below(sheep[next][1]) + 1; k < int(tree.size()); k += k & -k) tree[k]++;   //@ pass
    }
    int sum = lowest(below(photos[p][3] + 1)) - lowest(below(photos[p][1]));   //@ ask
    answer[p] += sign * sum;                          //@ ask
  }
  return answer;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the squares on the edges of a photo',
      js: `
function sheepOnPhotos(sheep, photos) {
  return photos.map(([left, bottom, right, top]) => sheep.filter(([x, y]) => left < x && x < right && bottom < y && y < top).length);
}
`,
    },
    {
      name: 'Forgets to take away the sheep left of the photo',
      js: `
function sheepOnPhotos(sheep, photos) {
  return photos.map(([left, bottom, right, top]) => sheep.filter(([x, y]) => x <= right && bottom <= y && y <= top).length);
}
`,
    },
    {
      name: 'Takes away the sheep in the left column as well',
      js: `
function sheepOnPhotos(sheep, photos) {
  return photos.map(([left, bottom, right, top]) => sheep.filter(([x, y]) => left < x && x <= right && bottom <= y && y <= top).length);
}
`,
    },
    {
      name: 'Gives the answers in the order in which the photos end',
      js: `
function sheepOnPhotos(sheep, photos) {
  const order = photos.map((_, p) => p).sort((a, b) => photos[a][2] - photos[b][2]);
  return order.map((p) => sheep.filter(([x, y]) => photos[p][0] <= x && x <= photos[p][2] && photos[p][1] <= y && y <= photos[p][3]).length);
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking at the left column instead of before it', text: 'The number to take away is that of the sheep left of the photo. If the line has already passed the left column when you ask, its sheep are taken away with them. Pass only sheep with `x < left` before the first stop.', wrong: 'Takes away the sheep in the left column as well', shows: { sheep: [[1, 0], [2, 0]], photos: [[1, 0, 2, 0]] } },
    { title: 'Counting up to the right edge only', text: 'At the right edge the line has passed everything from the beginning of the pasture. Without the first stop, sheep that stand far to the left of the photo are counted with it.', wrong: 'Forgets to take away the sheep left of the photo', shows: { sheep: [[0, 0], [3, 0]], photos: [[2, 0, 4, 0]] } },
    { title: 'Leaving out the edges', text: 'A photo from 1 to 3 shows three columns, not one. For rows as for columns the comparisons are `<=`. With the stops the same thing is done by `right + 1` and `top + 1`.', wrong: 'Leaves out the squares on the edges of a photo', shows: { sheep: [[1, 1], [2, 2]], photos: [[1, 1, 3, 3]] } },
    { title: 'Losing the order of the photos', text: 'The stops come in an order of their own. So each stop has to carry the number of its photo, and the result goes to that place of the answer.', wrong: 'Gives the answers in the order in which the photos end', shows: { sheep: [[0, 0], [5, 0], [5, 1]], photos: [[4, 0, 6, 1], [0, 0, 1, 1]] } },
    { title: 'One place in the tree for every possible row', text: 'With rows up to a billion the tree alone would fill gigabytes, nearly all of it zeros. Number only the rows in which a sheep stands, and look up with a binary search where `bottom` and `top + 1` belong among them.' },
  ],
  questions: [
    { q: 'Why not count the sheep in the columns and in the rows and combine the two?', a: 'Because the two numbers do not say which sheep they mean. 5 sheep in the right columns and 5 in the right rows can be the same five or ten different ones. The walk keeps both together: the line takes care of the columns, the counts belong to the rows.' },
    { q: 'What if a sheep and a stop fall on the same column?', a: 'A stop at `place` stands for the line just before that column, so only sheep with `x < place` have been passed. Because the end of a photo is noted as `right + 1`, this one rule is right for both kinds of stops, and ties between stops need no care.' },
    { q: 'What if the photos come one at a time?', a: 'Then the state of the counts at each column has to be kept. A segment tree with versions copies only the changed way for each sheep and can go back to any column. A tree over the columns with sorted rows in each part works too, with about log² n steps per photo.' },
    { q: 'And if the pasture is small?', a: 'With 1,000 by 1,000 squares a table of running sums over both directions is better: four entries per photo and no order at all. It costs memory for every square, which is why it is no use for a billion columns.' },
    { q: 'Can I count sheep with a weight, such as the total of their ages?', a: 'Yes. Add the weight to the tree where a 1 was added before. Everything that can be taken away again works like this. The largest age does not, because a maximum cannot be taken back out.' },
  ],
  related: ['sums-of-rectangles-in-a-grid', 'different-values-in-a-range', 'smallest-range-around-each-point', 'build-a-fenwick-tree'],
}
