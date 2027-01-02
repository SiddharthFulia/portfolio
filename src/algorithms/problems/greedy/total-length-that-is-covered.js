const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const strokesOf = (strokes) => strokes.map(([from, to], i) => ({ from, to, name: NAMES[i] ?? `${i}` }))
const metres = (n) => `${n} ${n === 1 ? 'metre' : 'metres'}`
// The pavement as a bar on top, with what has been counted so far, then one line for each stroke.
const PICTURE = 'the pavement on top, then the strokes'
const drawAll = (list, parts, tone = {}, at = {}, fresh = null) => {
  const ends = list.flatMap(({ from, to }) => [from, to]), n = list.length, moved = Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, v.map((i) => i + 1)]))
  const patches = [...parts, ...(fresh ? [fresh] : [])]
  return {
    bars: n ? [[Math.min(...ends), Math.max(...ends), ''], ...list.map(({ from, to, name }) => [from, to, `${name}: ${from} – ${to}`]), ...patches.map(([a, b]) => [a, b, ''])] : [],
    row: n ? [0, ...list.map((_, i) => i + 1), ...patches.map(() => 0)] : [],
    tone: n ? { ...moved, gone: [0, ...(moved.gone ?? [])], good: [...(moved.good ?? []), ...patches.map((_, i) => n + 1 + i).filter((i) => !fresh || i < n + parts.length + 1)], now: [...(moved.now ?? []), ...(fresh ? [n + 1 + parts.length] : [])] } : {},
    at,
  }
}

export default {
  rank: 537,
  title: 'Total length that is covered',
  known: ["Klee's measure problem"],
  also: ['length of the union of intervals', 'total covered length'],
  level: 'easy',
  sections: ['geometry', 'offline-methods'],
  parts: { 'offline-methods': 'grid-compression-cdq' },
  tags: ['greedy', 'intervals', 'sorting', 'sweep line'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Strokes lie on a line, some of them on top of each other. Measure how much of the line has at least one stroke.',

  task: [
    'Children draw with chalk along a pavement. Each of the `strokes` is a pair `[from, to]` with `from < to`: it goes from metre `from` to metre `to`. Strokes may lie next to each other, on top of each other or far apart.',
    'Return how many metres of the pavement have chalk on them. A place with three strokes counts just like a place with one. Without strokes the answer is 0.',
  ],
  call: {
    name: 'chalkedLength',
    takes: { strokes: { type: 'int[][]', label: 'Strokes', min: 0, max: 1000000000, least: 0, upTo: 20000, most: 7 } },
    gives: 'int',
    valid({ strokes }) {
      const odd = strokes.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no stroke. Write two numbers, the smaller one first.`
    },
  },
  examples: [
    { in: { strokes: [[6, 12], [2, 10], [3, 5], [1, 4], [15, 18]] }, out: 14, why: 'From 1 to 12 there is chalk everywhere, which makes 11 metres. From 15 to 18 there are 3 more.' },
    { in: { strokes: [[0, 4], [4, 6]] }, out: 6, why: 'The second stroke begins where the first one ends. Nothing lies on top of each other, so 4 and 2 are added.' },
    { in: { strokes: [[1, 9], [2, 4], [5, 8]] }, out: 8, why: 'The two short strokes lie on the long one and add nothing.' },
  ],
  limits: [
    { is: '0 to 20,000 strokes', so: 'They have up to 40,000 ends. Testing each part between two ends against each stroke can take 800 million looks.' },
    { is: 'Metres from 0 to 1,000,000,000', so: 'One entry in a list for each metre is out of the question. The answer itself still fits into 32 bits.' },
  ],
  hints: [
    'Adding up the lengths of all strokes counts some places several times. Which part of a stroke is new when you already know what lies to the left of it?',
    'Take the strokes from left to right by their beginnings. Then everything up to a certain metre is settled. Which metre is that?',
    'It is the farthest end so far. Of the next stroke only the part behind it is new, and sometimes there is none.',
  ],
  asks: {
    views: { strokes: { type: 'intervals', label: PICTURE } },
    *steps({ strokes }) {
      const list = strokesOf(strokes), draw = (say, tone, parts = [], at) => ({ say, strokes: drawAll(list, parts, tone, at) })
      yield draw('Five strokes of chalk along a pavement. The bar on top is the pavement from metre 1 to metre 18.')
      yield draw('Stroke A goes from 6 to 12, so these 6 metres have chalk on them.', { pair: [0] }, [[6, 12]])
      yield draw('B goes from 2 to 10. Between 6 and 10 it lies on top of A, and this part must not count a second time.', { pair: [0, 1] }, [[2, 12]], { 6: 6, 10: 10 })
      yield draw('Adding all lengths would give 6 + 8 + 2 + 3 + 3 = 22. That is too much, because some places have several strokes.', { bad: [0, 1, 2, 3, 4] })
      yield draw('Between 12 and 15 nobody has drawn. So measuring from the first beginning to the last end is wrong as well.', { bad: [0, 4] }, [], { 12: 12, 15: 15 })
      yield draw('Asked for is the length of the green part: 11 metres from 1 to 12, and 3 from 15 to 18. That makes 14.', {}, [[1, 12], [15, 18]])
    },
  },
  cases: [
    { name: 'No strokes', in: { strokes: [] } },
    { name: 'One stroke', in: { strokes: [[7, 10]] } },
    { name: 'All on the same place', in: { strokes: [[2, 6], [2, 6], [2, 6]] } },
    { name: 'All far apart', in: { strokes: [[20, 21], [0, 2], [9, 13]] } },
    { name: 'Three on top of each other', in: { strokes: [[0, 5], [2, 7], [3, 9]] } },
    { name: 'A short one between two that overlap', in: { strokes: [[0, 10], [1, 3], [4, 12]] } },
    { name: 'One behind the other', in: { strokes: [[6, 9], [0, 3], [3, 6]] } },
    { name: 'The whole length', in: { strokes: [[0, 1000000000], [5, 999999999], [1, 2]] } },
    { name: 'Two tips of a long pavement', in: { strokes: [[999999998, 1000000000], [0, 1]] } },
  ],
  large: [1000, 20000],
  random: (r, n = null) => ({ strokes: r.list(n ?? r.int(1, 6), () => { const a = r.int(0, n ? 20 * n : 14); return [a, a + r.int(1, n ? 30 : 6)] }) }),
  worst: (n) => ({ strokes: Array.from({ length: n }, (_, i) => { const k = (i * 7919) % n; return [3 * k, 3 * k + 2] }) }),

  approaches: [
    {
      id: 'cut-at-every-end',
      name: 'Cut at every end, test each part',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are at most 2n different ends, so fewer than 2n parts. Each part may have to be held against all n strokes.',
      idea: [
        'Cut the pavement at every place where a stroke begins or ends. Inside such a part nothing changes any more: either the whole part has chalk or none of it.',
        'So test each part as a whole. If one stroke goes over it from side to side, add the length of the part. How many more strokes lie there does not matter.',
      ],
      right: 'No stroke begins or ends inside a part, so a stroke covers either all of it or nothing. The parts lie side by side and do not overlap. So every metre with chalk is in exactly one of the parts that count, and is added once.',
      use: 'With few strokes. The cutting also helps with other questions, such as how many strokes lie on top of each other in each part.',
      views: { strokes: { type: 'intervals', label: PICTURE } },
      *steps({ strokes }) {
        const list = strokesOf(strokes), cuts = [...new Set(strokes.flat())].sort((a, b) => a - b), parts = []
        let total = 0
        const draw = (at, say, tone, marks, fresh) => ({ at, say, vars: { total }, strokes: drawAll(list, parts, tone, marks, fresh) })
        yield draw('cut', list.length ? `Looked for is the length with chalk on it. Cut the pavement at all ends: ${words(cuts.slice(0, 20))}. Test part by part.` : 'There are no strokes, so there is nothing to cut.')
        for (let i = 1; i < cuts.length; i++) {
          const from = cuts[i - 1], to = cuts[i], over = list.map((_, k) => k).filter((k) => list[k].from <= from && list[k].to >= to)
          if (over.length) {
            total += to - from
            yield draw('add', `From ${from} to ${to}: ${words(over.map((k) => list[k].name))} ${over.length > 1 ? 'go' : 'goes'} over it. ${over.length > 1 ? 'It still counts only once' : 'One is enough'}, so add ${to - from}. The total is ${total}.`, { pair: over }, { from, to }, [from, to])
            parts.push([from, to])
          } else yield draw('test', `From ${from} to ${to}: no stroke goes over it, so nothing is added.`, {}, { from, to })
        }
        yield draw('end', `All parts are tested. ${metres(total)} of the pavement ${total === 1 ? 'has' : 'have'} chalk.`)
        return total
      },
      code: {
        python: `
def chalked_length(strokes):
    cuts = sorted({x for stroke in strokes for x in stroke}) #@ cut
    total = 0
    for i in range(1, len(cuts)):
        a, b = cuts[i - 1], cuts[i]
        for c, d in strokes:                                 #@ test
            if c <= a and d >= b:                            #@ test add
                total += b - a                               #@ add
                break
    return total                                             #@ end
`,
        js: `
function chalkedLength(strokes) {
  const cuts = [...new Set(strokes.flat())].sort((a, b) => a - b);   //@ cut
  let total = 0;
  for (let i = 1; i < cuts.length; i++) {
    const from = cuts[i - 1], to = cuts[i];
    for (const [a, b] of strokes) {                          //@ test
      if (a <= from && b >= to) {                            //@ test add
        total += to - from;                                  //@ add
        break;
      }
    }
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int chalkedLength(int[][] strokes) {
    TreeSet<Integer> ends = new TreeSet<>();
    for (int[] stroke : strokes) for (int x : stroke) ends.add(x);
    Integer[] cuts = ends.toArray(new Integer[0]);           //@ cut
    int total = 0;
    for (int i = 1; i < cuts.length; i++) {
      int from = cuts[i - 1], to = cuts[i];
      for (int[] stroke : strokes) {                         //@ test
        if (stroke[0] <= from && stroke[1] >= to) {          //@ test add
          total += to - from;                                //@ add
          break;
        }
      }
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

int chalkedLength(const vector<vector<int>>& strokes) {
  set<int> ends;
  for (const auto& stroke : strokes) ends.insert(stroke.begin(), stroke.end());
  vector<int> cuts(ends.begin(), ends.end());                //@ cut
  int total = 0;
  for (size_t i = 1; i < cuts.size(); i++) {
    int from = cuts[i - 1], to = cuts[i];
    for (const auto& stroke : strokes) {                     //@ test
      if (stroke[0] <= from && stroke[1] >= to) {            //@ test add
        total += to - from;                                  //@ add
        break;
      }
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
    {
      id: 'only-what-is-new',
      name: 'From left to right, add only what is new',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting n strokes takes n log n steps. After that each stroke is one subtraction and one comparison.',
      idea: [
        'Ask of each stroke only one thing: how much chalk does it bring to places that had none? For that, take the strokes in the order of their beginnings.',
        'Keep `end`, the farthest metre any stroke has reached so far. A stroke that ends behind it brings something new, namely the part from `end` to its own end. If it begins only after `end`, all of it is new. If it does not get past `end`, nothing is.',
      ],
      right: 'Look at a stroke that begins at or before `end`. The stroke that reaches `end` began no later, so everything between the two beginnings and `end` has chalk already, and only what lies behind `end` is new. Behind `end` there is no chalk from earlier strokes at all. So each metre is added by the first stroke that gets to it, and never again.',
      use: 'The usual way. It needs nothing but the sorted list and two numbers, whatever the length of the pavement.',
      views: { strokes: { type: 'intervals', label: PICTURE } },
      *steps({ strokes }) {
        const list = strokesOf(strokes).sort((x, y) => x.from - y.from || x.to - y.to), parts = []
        let total = 0, end = null
        const draw = (at, say, tone, fresh) => ({ at, say, vars: { total }, strokes: drawAll(list, parts, tone, { end }, fresh) })
        yield draw('sort', 'Looked for is the length with chalk on it. Take the strokes by their beginnings and add for each only what is new.')
        for (const [i, { from, to, name }] of list.entries()) {
          const gone = list.map((_, k) => k).filter((k) => k < i), old = end
          if (old !== null && to <= old) {
            yield draw('skip', `${name} ends at ${to}, and there is chalk up to ${old} already. It lies on top of others all the way and adds nothing.`, { bad: [i], gone })
            continue
          }
          const begin = old === null ? from : Math.max(from, old), part = [begin, to]
          total += to - begin
          const say = old === null ? `${name} is the first, so all of it is new. Add ${to} - ${from} = ${to - from}.` : from > old ? `${name} begins at ${from}. Between ${old} and ${from} there is no chalk, and all of ${name} is new. Add ${to - from}, that makes ${total}.` : `${name} goes from ${from} to ${to}. ${from < old ? `Up to ${old} there is chalk already, new is` : 'It begins just where the chalk ends, so new is'} ${old} to ${to}. Add ${to - old}, that makes ${total}.`
          yield draw('add', say, { now: [i], gone }, part)
          parts.push(part); end = to
        }
        yield draw('end', `Every stroke was looked at once. The green part of the pavement is ${metres(total)} long.`)
        return total
      },
      code: {
        python: `
def chalked_length(strokes):
    total = 0
    end = -1
    for a, b in sorted(strokes):                             #@ sort
        if b > end:                                          #@ skip add
            total += b - max(a, end)                         #@ add
            end = b                                          #@ add
    return total                                             #@ end
`,
        js: `
function chalkedLength(strokes) {
  const sorted = [...strokes].sort((a, b) => a[0] - b[0]);   //@ sort
  let total = 0, end = -1;
  for (const [from, to] of sorted) {
    if (to > end) {                                          //@ skip add
      total += to - Math.max(from, end);                     //@ add
      end = to;                                              //@ add
    }
  }
  return total;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int chalkedLength(int[][] strokes) {
    int[][] sorted = strokes.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);              //@ sort
    int total = 0, end = -1;
    for (int[] stroke : sorted) {
      if (stroke[1] > end) {                                 //@ skip add
        total += stroke[1] - Math.max(stroke[0], end);       //@ add
        end = stroke[1];                                     //@ add
      }
    }
    return total;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int chalkedLength(vector<vector<int>> strokes) {
  sort(strokes.begin(), strokes.end());                      //@ sort
  int total = 0, end = -1;
  for (const auto& stroke : strokes) {
    if (stroke[1] > end) {                                   //@ skip add
      total += stroke[1] - max(stroke[0], end);              //@ add
      end = stroke[1];                                       //@ add
    }
  }
  return total;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up all lengths',
      js: `
function chalkedLength(strokes) {
  let total = 0;
  for (const [from, to] of strokes) total += to - from;
  return total;
}
`,
    },
    {
      name: 'Takes away what each two have in common',
      js: `
function chalkedLength(strokes) {
  let total = 0;
  for (let i = 0; i < strokes.length; i++) {
    const [a, b] = strokes[i];
    total += b - a;
    for (let j = 0; j < i; j++) total -= Math.max(0, Math.min(b, strokes[j][1]) - Math.max(a, strokes[j][0]));
  }
  return total;
}
`,
    },
    {
      name: 'Looks only at the end of the stroke before',
      js: `
function chalkedLength(strokes) {
  const sorted = [...strokes].sort((a, b) => a[0] - b[0]);
  let total = 0, end = -1;
  for (const [from, to] of sorted) {
    total += Math.max(0, to - Math.max(from, end));
    end = to;
  }
  return total;
}
`,
    },
    {
      name: 'Measures from the first beginning to the last end',
      js: `
function chalkedLength(strokes) {
  let first = Infinity, last = -Infinity;
  for (const [from, to] of strokes) { first = Math.min(first, from); last = Math.max(last, to); }
  return strokes.length ? last - first : 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up all lengths', text: 'Where two strokes lie on top of each other, the same metre is counted twice. From 0 to 4 and from 2 to 6 there are 6 metres of chalk, not 8.', wrong: 'Adds up all lengths', shows: { strokes: [[0, 4], [2, 6]] } },
    { title: 'Taking away the overlap of every pair', text: 'This mends the sum only as long as never more than two meet. A place with three strokes is added three times and taken away three times, once for each pair, so in the end it is not counted at all.', wrong: 'Takes away what each two have in common', shows: { strokes: [[0, 5], [1, 5], [2, 5]] } },
    { title: 'Setting `end` back', text: 'After a long stroke a short one may end much earlier. If `end` moves back to it, the next stroke seems to bring chalk to places that have some already. So `end` changes only when a stroke gets past it.', wrong: 'Looks only at the end of the stroke before', shows: { strokes: [[0, 10], [1, 3], [4, 12]] } },
    { title: 'Counting the gaps as well', text: 'The way from the first beginning to the last end holds stretches where nobody has drawn. Only when a stroke begins behind `end` does a gap show up, and then the measuring goes on from its own beginning.', wrong: 'Measures from the first beginning to the last end', shows: { strokes: [[0, 2], [5, 6]] } },
  ],
  questions: [
    { q: 'Why not tick off each metre in a list?', a: 'With strokes up to metre 100 that is a good way. Here the pavement can be a billion metres long, and one stroke alone may have a billion places to tick. The ends of the strokes are few, however long they are.' },
    { q: 'Do I have to join the strokes first?', a: 'No. Joining them and adding up the lengths of the blocks gives the same number, but then you build a list that nobody asked for. Here two numbers are enough.' },
    { q: 'How do I measure what has at least two strokes?', a: 'Then you have to know how many lie on each place. Sort all beginnings and ends together, add 1 at a beginning and take 1 away at an end. Between two neighbours in that order the number stays the same, so add their distance wherever it is 2 or more.' },
    { q: 'How does it work for rectangles on a sheet?', a: 'Move a line over the sheet from left to right. At each edge it meets, the covered length on this line changes, and between two edges the area is that length times the distance. A tree over the edges keeps the length up to date quickly.' },
  ],
  related: ['merge-overlapping-intervals', 'when-is-everybody-free', 'how-many-rooms-are-needed', 'insert-a-range-into-a-tidy-list'],
}
