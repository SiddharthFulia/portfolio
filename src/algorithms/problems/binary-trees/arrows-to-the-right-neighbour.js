const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (hut) => (hut === -1 ? '–' : hut)
// The levels from the top down, each from left to right.
function levelsOf(left, right) {
  const levels = []
  for (let level = [0]; level.length; level = level.flatMap((i) => [left[i], right[i]]).filter((i) => i >= 0)) levels.push(level)
  return levels
}
function problem({ left, right }) {
  if (left.length !== right.length) return 'Both lists need one entry for each hut.'
  const n = left.length, seen = new Uint8Array(n), waiting = [0]
  for (const i of waiting) for (const below of [left[i], right[i]]) {
    if (below === -1) continue
    if (below >= n || below === 0 || seen[below]) return 'Every hut but the top one has to lie below exactly one other.'
    seen[below] = 1
    waiting.push(below)
  }
  return waiting.length === n ? undefined : 'Every hut has to be reached from the top hut 0.'
}
// Huts below each other, numbered by chance. `below` says for the k-th hut, level by level, which sides get one.
function slope(r, n, below) {
  const number = [0, ...r.shuffle(range(1, n))], left = Array(n).fill(-1), right = Array(n).fill(-1)
  let made = 1
  for (let k = 0; made < n; k++) {
    const [a, b] = below(k, made)
    if (a && made < n) left[number[k]] = number[made++]
    if (b && made < n) right[number[k]] = number[made++]
  }
  return { left, right }
}
// Full levels for up to half of the huts. From the last full one only few ways go on, each of them one hut wide.
function plateau(r, n) {
  let full = 1
  while (2 * full + 1 <= n / 2) full = 2 * full + 1
  return slope(r, n, (k) => {
    if (k < full >> 1) return [true, true]
    const on = k >= full || k === full >> 1 || k === full - 1 || r.chance(0.02), left = r.chance(0.5)
    return [on && left, on && !left]
  })
}
// The slope as a picture: a column for each hut in reading order, a line for each level.
function hill({ left, right }) {
  const n = left.length, pos = Array.from({ length: n }, () => [0, 0])
  let col = 0, deep = 0
  const walk = (i, d) => { if (i < 0) return; deep = Math.max(deep, d); walk(left[i], d + 1); pos[i] = [col++, d]; walk(right[i], d + 1) }
  walk(0, 0)
  const unit = Math.max(1, n - 1) * 0.66 / Math.max(1, deep)
  const paths = range(0, n).flatMap((i) => [left[i], right[i]].filter((j) => j >= 0).map((j) => [i, j]))
  return (next, tone = {}, fresh = [], at = {}) => {
    const cables = range(0, n).filter((i) => next[i] >= 0).map((i) => [i, next[i]])
    return { nodes: range(0, n), edges: [...paths, ...cables], pos: pos.map(([x, y]) => [x, y * unit]), tone, at, paths: { good: cables.filter(([i]) => !fresh.includes(i)), now: cables.filter(([i]) => fresh.includes(i)) } }
  }
}

export default {
  rank: 12004,
  title: 'Arrows to the right neighbour',
  also: ['populating next right pointers', 'connect nodes at the same level', 'next pointer in a binary tree', 'level linked tree'],
  level: 'medium',
  sections: ['linked-lists'],
  parts: { 'binary-trees': 'levels-and-views' },
  tags: ['tree', 'breadth-first search', 'linked list', 'depth-first search', 'queue'],
  topics: ['trees', 'linked-lists', 'queues'],
  about: 'Connect every node of a binary tree with the next one to its right on the same level, across all gaps.',

  task: [
    'Mountain huts stand on a slope like a binary tree. From each hut at most two paths lead down, one to the left and one to the right. All paths go down by the same height, so huts that are equally many paths below the top stand on one level.',
    'On each level a cable is to lead from every hut to the next hut on its right, however far away that one is.',
    'The huts are numbered from 0 to n - 1, and hut 0 is the top one. `left[i]` and `right[i]` are the huts below hut `i`, or -1 where no path leads down. Return a list: entry `i` is the hut in which the cable of hut `i` ends, or -1 if no hut stands further right on its level.',
  ],
  call: {
    name: 'nextHuts',
    takes: {
      left: { type: 'int[]', label: 'Hut below on the left', min: -1, max: 49999, least: 1, upTo: 50000, most: 9 },
      right: { type: 'int[]', label: 'Hut below on the right', min: -1, max: 49999, least: 1, upTo: 50000, most: 9 },
    },
    gives: 'int[]',
    valid: problem,
  },
  examples: [
    { in: { left: [4, 7, 6, -1, 1, -1, -1, -1], right: [2, -1, 3, 5, -1, -1, -1, -1] }, out: [-1, 6, -1, -1, 2, -1, 3, 5], why: 'The cable of hut 7 passes below hut 6, which has no paths down, and ends at hut 5. The cable of 1 ends at 6, although a different hut stands above it.' },
    { in: { left: [1, 2, -1], right: [-1, -1, -1] }, out: [-1, -1, -1], why: 'Each level has a single hut, so there is no cable at all.' },
    { in: { left: [2, -1, -1], right: [1, -1, -1] }, out: [-1, -1, 1], why: 'Hut 2 stands on the left and 1 on the right. The numbers do not tell who stands where.' },
  ],
  limits: [
    { is: '1 to 50,000 huts', so: 'They can stand on 50,000 levels, too deep for a recursion. And two neighbours can have only the top hut in common.' },
    { is: 'Numbers from -1 to 49,999', so: 'A hut number is also its place in the lists. So everything about a hut is found in one step.' },
  ],
  hints: [
    'If you had all huts of one level in a row from left to right, what would be left to do?',
    'Suppose the cables of one level are all hung. Then you can go along this level from its first hut to its last one. What do you meet on the way, and in which order?',
    'While you walk along a finished level, the huts below it come up from left to right. Which one of them do you have to keep in mind for the next cable?',
  ],
  asks: {
    views: { huts: { type: 'graph', label: 'the huts', directed: true }, next: { type: 'row', label: 'next: where the cable of each hut ends' } },
    *steps(input) {
      const draw = hill(input), full = [-1, 6, -1, -1, 2, -1, 3, 5], some = (list) => full.map((v, i) => (list.includes(i) ? v : -1)), cells = (list) => full.map((v, i) => (list.includes(i) ? name(v) : ''))
      yield { say: 'Eight huts on four levels. Hut 0 is the top one, and the paths lead down.', huts: draw(some([])), next: { cells: cells([]) } }
      yield { say: 'On the second level hut 4 stands left of hut 2. So the cable of 4 ends at 2.', huts: draw(some([4]), { now: [4, 2] }, [4]), next: { cells: cells([4]), tone: { now: [4] } } }
      yield { say: 'Nothing stands right of 2, and nothing right of 0. Their entries are -1, drawn as a stroke.', huts: draw(some([4]), { bad: [0, 2] }), next: { cells: cells([0, 2, 4]), tone: { now: [0, 2] } } }
      yield { say: 'The third level is 1, 6, 3. Hut 1 stands below 4 and hut 6 below 2, but they are neighbours all the same.', huts: draw(some([4, 1, 6]), { now: [1, 6, 3] }, [1, 6]), next: { cells: cells([0, 1, 2, 3, 4, 6]), tone: { now: [1, 3, 6] } } }
      yield { say: 'Below 6 nothing is left. The next hut right of 7 is the 5, so the long cable joins them.', huts: draw(full, { now: [7, 5] }, [7]), next: { cells: cells(range(0, 8)), tone: { now: [5, 7] } } }
      yield { say: 'The list with all eight entries is the answer.', huts: draw(full), next: { cells: cells(range(0, 8)), tone: { good: range(0, 8) } } }
    },
  },
  hidden: [
    { name: 'One hut', in: { left: [-1], right: [-1] }, breaks: 'Code that takes a second level for granted. Hut 0 has no neighbour and nothing below it, so the answer is a single -1.' },
    { name: 'Cousins', in: { left: [1, -1, 4, -1, -1], right: [2, 3, -1, -1, -1] }, breaks: 'Cables only between two huts below the same hut. Huts 3 and 4 hang below 1 and 2 and are still neighbours.', catches: ['Joins only huts below the same hut'] },
    { name: 'Two empty huts in between', in: { left: [1, 3, 5, 7, -1, -1, -1, -1, -1], right: [2, 4, 6, -1, -1, -1, 8, -1, -1] }, breaks: 'Looking below the next hut and giving up there. Right of hut 3 stand 4 and 5 without paths, only 6 has one.', catches: ['Looks below one neighbour only', 'Hangs the left part before the right one'] },
    { name: 'An empty hut beside the first one', in: { left: [1, 3, 5, 7, -1, 8, -1, -1, -1], right: [2, 4, 6, -1, -1, -1, -1, -1, -1] }, breaks: 'Looking below the next hut only. Hut 4 leads nowhere, but behind it 5 has a path down to 8.', catches: ['Looks below one neighbour only'] },
    { name: 'The first hut leads nowhere', in: { left: [1, -1, 3, 5, -1, -1, -1], right: [2, -1, 4, -1, 6, -1, -1] }, breaks: 'Finding the next level below the first hut of a level. Nothing lies below hut 1, so the walk ends there, and 5 never gets its cable to 6.', catches: ['Begins each level below its first hut'] },
    { name: 'One hut on each level', in: { left: [1, -1, 3, -1], right: [-1, 2, -1, -1] }, breaks: 'One long row of all huts. It joins the last hut of a level with the first one of the next, and here no cable is right at all.', catches: ['Joins the end of a level with the next level'] },
    { name: 'A whole level begins on the right', in: { left: [2, -1, -1, 4, -1, -1], right: [1, 3, -1, 5, -1, -1] }, breaks: 'Looking below the first hut only, once more on a level of two. Hut 2 is the end of its way, so 3 is found only from hut 1, and 4 and 5 below it.', catches: ['Begins each level below its first hut'] },
    { name: 'Numbers the other way round', in: { left: [6, -1, -1, -1, -1, 2, 4], right: [5, -1, -1, -1, -1, 1, 3] }, breaks: 'Taking the order of the numbers for the order of the huts. On the last level stand 4, 3, 2, 1 from left to right.', catches: ['Joins only huts below the same hut'] },
    { name: 'One empty hut in between', in: { left: [1, 3, 4, 6, -1, -1, -1, -1], right: [2, -1, 5, -1, -1, 7, -1, -1] }, breaks: 'Finishing the left part of the slope first. For hut 6 you have to go on from 4 to 5, but that cable belongs to the right part and is not hung yet.', catches: ['Hangs the left part before the right one'] },
    { name: 'Four empty huts in between', in: { left: [1, 3, 5, 7, 9, 11, -1, 13, -1, -1, -1, -1, -1, -1, -1], right: [2, 4, 6, 8, 10, 12, -1, -1, -1, -1, -1, -1, 14, -1, -1] }, breaks: 'Looking a fixed number of huts ahead. Only the two outer huts of the level have a path down, and four stand between them.', catches: ['Gives up after two empty huts', 'Looks below one neighbour only'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Gaps of one hut nearly everywhere, and here and there some of three or more. One forgotten case is enough.', catches: ['Joins only huts below the same hut', 'Looks below one neighbour only', 'Gives up after two empty huts'] },
    { name: 'Largest size, wide gaps', size: 50000, make: (r, n) => plateau(r, n), breaks: 'Giving up after some empty huts. On a level with 8,192 huts only about every fiftieth has a path down.', catches: ['Gives up after two empty huts'] },
    { name: 'Largest size, 50,000 levels', size: 50000, make: (r, n) => slope(r, n, (k) => [k % 3 > 0, k % 3 === 0]), want: ({ left }) => left.map(() => -1), breaks: 'A recursion that goes down from hut to hut. 50,000 open calls are more than the stack holds.', catches: ['Joins the end of a level with the next level'] },
    { name: 'Largest size, two long edges', size: 50000, make: (r, n) => slope(r, n, (k) => (k ? [k % 2 === 1, k % 2 === 0] : [true, true])), breaks: 'Climbing up from a hut until a way leads down to its neighbour. Here every cable spans the whole slope, and the two have only hut 0 in common.', catches: ['Joins only huts below the same hut'] },
  ],
  random(r, n = r.chance(0.3) ? r.int(1, 6) : r.int(7, 9)) {
    const full = n > 9 ? 0.6 : r.pick([0.45, 0.6, 0.85])
    return slope(r, n, (k, made) => {
      const pair = [r.chance(full), r.chance(full)]
      // The last hut so far has to have one below it, or the slope would end here.
      if (made === k + 1 && !pair[0] && !pair[1]) pair[r.int(0, 1)] = true
      return pair
    })
  },
  worst: (n) => slope({ shuffle: (list) => list.reverse() }, n, () => [true, true]),
  approaches: [
    {
      id: 'level-in-a-row',
      name: 'Collect each level in a row',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every hut comes into a row once and leaves it once. Two rows are kept at a time, and the widest level can hold half of all huts.',
      idea: [
        'If the huts of one level stand in a list from left to right, the cables are clear: each entry gets the entry behind it, and the last one gets none.',
        'The list of the next level comes from the same walk. Go through the huts from left to right and write down what lies below each, left before right.',
      ],
      right: 'The first level is a single hut, so it is in order. If a level is in order, then so is the next one: everything below a hut stands left of everything below its right neighbour. Empty places never come into the list, so the entry behind a hut is the nearest one on its right, however wide the gap.',
      use: 'The usual way for anything that is asked per level. It needs room for a whole level.',
      views: { huts: { type: 'graph', label: 'the huts', directed: true }, row: { type: 'row', label: 'this level from left to right', index: false }, next: { type: 'row', label: 'next: where the cable of each hut ends' } },
      *steps(input) {
        const { left, right } = input, draw = hill(input), next = left.map(() => -1)
        let row = [0]
        yield { at: 'begin', say: 'The first level is hut 0 alone. No cable hangs yet, so every entry is -1, drawn as a stroke.', vars: {}, huts: draw(next, { now: [0] }), row: { cells: row, tone: { now: [0] } }, next: { cells: next.map(name) } }
        while (row.length) {
          row.slice(0, -1).forEach((hut, i) => { next[hut] = row[i + 1] })
          yield { at: row.length === 1 ? 'look' : ['look', 'hang'], say: row.length === 1 ? `Hut ${row[0]} is alone on its level, so it gets no cable.` : `The level is ${row.join(', ')}. Each hut gets the one behind it, and the last one, ${row.at(-1)}, gets none.`, vars: {}, huts: draw(next, { now: row }, row), row: { cells: row, tone: { now: range(0, row.length) } }, next: { cells: next.map(name), tone: { now: row.slice(0, -1) } } }
          const below = row.flatMap((hut) => [left[hut], right[hut]]).filter((hut) => hut >= 0)
          yield { at: below.length ? ['seek', 'below'] : 'seek', say: below.length ? `${below.length === 1 ? `Only ${below[0]} lies` : `From left to right, ${below.join(', ')} lie`} below ${row.length === 1 ? 'it' : 'them'}. ${row.length === 1 || below.length === 2 * row.length ? 'That is the next level.' : 'Where no path leads down, nothing is written.'}` : `Nothing lies below ${row.length === 1 ? 'it' : 'them'}, so this was the last level.`, vars: {}, huts: draw(next, { kept: row, pair: below }), row: { cells: below, tone: { pair: range(0, below.length) } }, next: { cells: next.map(name) } }
          row = below
        }
        yield { at: 'end', say: 'All levels are done, and the list is complete.', vars: {}, huts: draw(next), next: { cells: next.map(name), tone: { good: range(0, next.length) } } }
        return next
      },
      code: {
        python: `
def next_huts(left, right):
    next_hut = [-1] * len(left)              #@ begin
    row = [0]                                #@ begin
    while row:
        below = []
        for i, hut in enumerate(row):
            if i + 1 < len(row):             #@ look
                next_hut[hut] = row[i + 1]   #@ hang
            if left[hut] != -1:              #@ seek
                below.append(left[hut])      #@ below
            if right[hut] != -1:             #@ seek
                below.append(right[hut])     #@ below
        row = below
    return next_hut                          #@ end
`,
        js: `
function nextHuts(left, right) {
  const next = new Array(left.length).fill(-1);           //@ begin
  let row = [0];                                          //@ begin
  while (row.length > 0) {
    const below = [];
    for (let i = 0; i < row.length; i++) {
      const hut = row[i];
      if (i + 1 < row.length) next[hut] = row[i + 1];     //@ look hang
      if (left[hut] !== -1) below.push(left[hut]);        //@ seek below
      if (right[hut] !== -1) below.push(right[hut]);      //@ seek below
    }
    row = below;
  }
  return next;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] nextHuts(int[] left, int[] right) {
    int[] next = new int[left.length];
    Arrays.fill(next, -1);                                  //@ begin
    List<Integer> row = new ArrayList<>();
    row.add(0);                                             //@ begin
    while (!row.isEmpty()) {
      List<Integer> below = new ArrayList<>();
      for (int i = 0; i < row.size(); i++) {
        int hut = row.get(i);
        if (i + 1 < row.size()) next[hut] = row.get(i + 1); //@ look hang
        if (left[hut] != -1) below.add(left[hut]);          //@ seek below
        if (right[hut] != -1) below.add(right[hut]);        //@ seek below
      }
      row = below;
    }
    return next;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextHuts(const vector<int>& left, const vector<int>& right) {
  vector<int> next(left.size(), -1);                        //@ begin
  vector<int> row = {0};                                    //@ begin
  while (!row.empty()) {
    vector<int> below;
    for (size_t i = 0; i < row.size(); i++) {
      int hut = row[i];
      if (i + 1 < row.size()) next[hut] = row[i + 1];       //@ look hang
      if (left[hut] != -1) below.push_back(left[hut]);      //@ seek below
      if (right[hut] != -1) below.push_back(right[hut]);    //@ seek below
    }
    row = below;
  }
  return next;                                              //@ end
}
`,
      },
    },
    {
      id: 'right-part-first',
      name: 'Walk down on the right first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One visit per hut. The list `last` has an entry for each level, and that can be as many as there are huts.',
      idea: [
        'Go through the slope in depth, but always take the right path before the left one. Then you meet the huts of every single level from right to left, although you jump between the levels.',
        'So remember for each level the hut you met last. When you come to a new hut, that one is its right neighbour: hang the cable, and remember the new hut in its place.',
      ],
      right: 'Take two huts on one level and the hut where their ways part. The one on the right lies in its right part and is visited earlier. So when a hut is reached, all huts right of it on its level are done, none left of it is, and the last of them is the nearest.',
      use: 'When you walk in depth anyway, or when levels are wide and the slope is not deep.',
      views: { huts: { type: 'graph', label: 'the huts', directed: true }, last: { type: 'row', label: 'last: the hut met last on each level' }, next: { type: 'row', label: 'next: where the cable of each hut ends' } },
      *steps(input) {
        const { left, right } = input, draw = hill(input), n = left.length, next = left.map(() => -1), last = [], level = { 0: 0 }, open = [0], done = []
        yield { at: 'begin', say: 'Begin at the top hut. On no level has a hut been met yet. In the list the levels are counted from 0.', vars: {}, huts: draw(next, { now: [0] }), last: { cells: levelsOf(left, right).map(() => '–') }, next: { cells: next.map(name) } }
        const deep = levelsOf(left, right).length
        while (open.length) {
          const hut = open.pop(), at = level[hut], before = last[at] ?? -1
          next[hut] = before
          last[at] = hut
          for (const below of [left[hut], right[hut]]) if (below >= 0) { level[below] = at + 1; open.push(below) }
          yield { at: ['hang', ...(left[hut] >= 0 ? ['left'] : []), ...(right[hut] >= 0 ? ['right'] : [])], say: `${hut} ${at ? `stands ${at} ${at === 1 ? 'path' : 'paths'} below the top` : 'is the top hut'}. ${before < 0 ? 'It is the first one here, so nothing stands right of it.' : `The last one met here was ${before}, so its cable ends at ${before}.`}${right[hut] >= 0 && left[hut] >= 0 ? ` Go to ${right[hut]} first, ${left[hut]} waits.` : ''}`, vars: { hut, level: at }, huts: draw(next, { kept: done, now: [hut] }, [hut]), last: { cells: range(0, deep).map((i) => name(last[i] ?? -1)), tone: { now: [at] } }, next: { cells: next.map(name), tone: { now: [hut] } } }
          done.push(hut)
        }
        yield { at: 'end', say: `All ${n === 1 ? 'is' : `${n} huts are`} done, and the list is complete.`, vars: {}, huts: draw(next), next: { cells: next.map(name), tone: { good: range(0, n) } } }
        return next
      },
      code: {
        python: `
def next_huts(left, right):
    n = len(left)
    next_hut, last, level = [-1] * n, [-1] * n, [0] * n    #@ begin
    waiting = [0]                                          #@ begin
    while waiting:
        hut = waiting.pop()
        at = level[hut]
        next_hut[hut] = last[at]             #@ hang
        last[at] = hut                       #@ hang
        if left[hut] != -1:
            level[left[hut]] = at + 1        #@ left
            waiting.append(left[hut])        #@ left
        if right[hut] != -1:
            level[right[hut]] = at + 1       #@ right
            waiting.append(right[hut])       #@ right
    return next_hut                          #@ end
`,
        js: `
function nextHuts(left, right) {
  const n = left.length, next = new Array(n).fill(-1);     //@ begin
  const last = new Array(n).fill(-1), level = new Array(n).fill(0);    //@ begin
  const waiting = [0];                                     //@ begin
  while (waiting.length > 0) {
    const hut = waiting.pop(), at = level[hut];
    next[hut] = last[at];                                  //@ hang
    last[at] = hut;                                        //@ hang
    if (left[hut] !== -1) {
      level[left[hut]] = at + 1;                           //@ left
      waiting.push(left[hut]);                             //@ left
    }
    if (right[hut] !== -1) {
      level[right[hut]] = at + 1;                          //@ right
      waiting.push(right[hut]);                            //@ right
    }
  }
  return next;                                             //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] nextHuts(int[] left, int[] right) {
    int n = left.length, open = 0;
    int[] next = new int[n], last = new int[n], level = new int[n], waiting = new int[n];
    Arrays.fill(next, -1);                                  //@ begin
    Arrays.fill(last, -1);                                  //@ begin
    waiting[open++] = 0;                                    //@ begin
    while (open > 0) {
      int hut = waiting[--open], at = level[hut];
      next[hut] = last[at];                                 //@ hang
      last[at] = hut;                                       //@ hang
      if (left[hut] != -1) {
        level[left[hut]] = at + 1;                          //@ left
        waiting[open++] = left[hut];                        //@ left
      }
      if (right[hut] != -1) {
        level[right[hut]] = at + 1;                         //@ right
        waiting[open++] = right[hut];                       //@ right
      }
    }
    return next;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextHuts(const vector<int>& left, const vector<int>& right) {
  const int n = left.size();
  vector<int> next(n, -1), last(n, -1), level(n, 0);        //@ begin
  vector<int> waiting = {0};                                //@ begin
  while (!waiting.empty()) {
    int hut = waiting.back(), at = level[hut];
    waiting.pop_back();
    next[hut] = last[at];                                   //@ hang
    last[at] = hut;                                         //@ hang
    if (left[hut] != -1) {
      level[left[hut]] = at + 1;                            //@ left
      waiting.push_back(left[hut]);                         //@ left
    }
    if (right[hut] != -1) {
      level[right[hut]] = at + 1;                           //@ right
      waiting.push_back(right[hut]);                        //@ right
    }
  }
  return next;                                              //@ end
}
`,
      },
    },
    {
      id: 'along-the-cables',
      name: 'Walk along the cables of the level above',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each hut is passed once, and each hangs on the cable of the hut before it. Besides the answer only three numbers are kept: `hut`, `start` and `end`.',
      idea: [
        'A finished level is a chain already: from its first hut the cables lead to all others, from left to right. So no list of the level is needed, you can walk along the cables.',
        'While you walk, the huts below come up one after the other, in the right order for the next level. Keep in mind only the last one, `end`. When the next one appears, hang a cable from `end` to it, and it becomes the new `end`.',
        'The first hut that turns up is the `start` of the next chain. It may hang below any hut of the level, not only below the first one.',
      ],
      right: 'The top level is a chain of one hut. If a level is a complete chain from left to right, the walk meets all its huts in order, and with them all huts below, also in order. Huts without paths are passed and add nothing. So each new hut is the nearest one to the right of the one before it, and the next level is a complete chain as well.',
      use: 'When memory is tight, or when a tree with such links is to be kept: later walks by levels then need no queue.',
      views: { huts: { type: 'graph', label: 'the huts', directed: true }, next: { type: 'row', label: 'next: where the cable of each hut ends' } },
      *steps(input) {
        const { left, right } = input, draw = hill(input), next = left.map(() => -1)
        let first = 0, level = 0
        yield { at: 'begin', say: 'Hut 0 is alone on its level. That makes a finished chain of one hut.', vars: { first }, huts: draw(next, { now: [0] }), next: { cells: next.map(name) } }
        while (first !== -1) {
          let start = -1, end = -1
          for (let hut = first; hut !== -1; hut = next[hut]) {
            const seen = [], fresh = [], said = []
            for (const below of [left[hut], right[hut]]) {
              if (below === -1) continue
              if (end === -1) { start = below; said.push(`${below} begins the next level`) } else { next[end] = below; fresh.push(end); said.push(said[0]?.startsWith('hang') ? `one from ${end} to ${below}` : said[0] ? `a cable goes from there to ${below}` : `hang a cable from ${end} to ${below}`) }
              seen.push(below)
              end = below
            }
            const way = hut === first ? (level ? `Go down to ${hut} and walk along its level.` : `Look below hut ${hut}.`) : `The cable leads on to ${hut}.`
            const text = said.length ? `${said[0][0].toUpperCase()}${said[0].slice(1)}${said[1] ? `, and ${said[1]}` : ''}.` : `Nothing lies below it${end === -1 ? '' : `, so ${end} keeps waiting`}.`
            yield { at: [...(hut === first ? ['enter'] : []), 'walk', ...(said[0]?.endsWith('level') ? ['start'] : []), ...(fresh.length ? ['link'] : []), ...(seen.length ? ['end'] : [])], say: `${way} ${text}`, vars: { hut, start, end }, huts: draw(next, { now: [hut], pair: seen }, fresh), next: { cells: next.map(name), tone: { now: fresh } } }
          }
          first = start
          level++
        }
        yield { at: 'done', say: 'Below this level nothing begins. All cables hang.', vars: {}, huts: draw(next), next: { cells: next.map(name), tone: { good: range(0, next.length) } } }
        return next
      },
      code: {
        python: `
def next_huts(left, right):
    next_hut = [-1] * len(left)              #@ begin
    first = 0                                #@ begin
    while first != -1:
        start = end = -1
        hut = first                          #@ enter
        while hut != -1:                     #@ walk
            for below in (left[hut], right[hut]):
                if below == -1:
                    continue
                if end == -1:
                    start = below            #@ start
                else:
                    next_hut[end] = below    #@ link
                end = below                  #@ end
            hut = next_hut[hut]              #@ walk
        first = start
    return next_hut                          #@ done
`,
        js: `
function nextHuts(left, right) {
  const next = new Array(left.length).fill(-1);            //@ begin
  let first = 0;                                           //@ begin
  while (first !== -1) {
    let start = -1, end = -1;
    for (let hut = first; hut !== -1; hut = next[hut]) {   //@ enter walk
      for (const below of [left[hut], right[hut]]) {
        if (below === -1) continue;
        if (end === -1) start = below;                     //@ start
        else next[end] = below;                            //@ link
        end = below;                                       //@ end
      }
    }
    first = start;
  }
  return next;                                             //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] nextHuts(int[] left, int[] right) {
    int[] next = new int[left.length];
    Arrays.fill(next, -1);                                  //@ begin
    int first = 0;                                          //@ begin
    while (first != -1) {
      int start = -1, end = -1;
      for (int hut = first; hut != -1; hut = next[hut]) {   //@ enter walk
        for (int below : new int[] {left[hut], right[hut]}) {
          if (below == -1) continue;
          if (end == -1) start = below;                     //@ start
          else next[end] = below;                           //@ link
          end = below;                                      //@ end
        }
      }
      first = start;
    }
    return next;                                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextHuts(const vector<int>& left, const vector<int>& right) {
  vector<int> next(left.size(), -1);                        //@ begin
  int first = 0;                                            //@ begin
  while (first != -1) {
    int start = -1, end = -1;
    for (int hut = first; hut != -1; hut = next[hut]) {     //@ enter walk
      for (int below : {left[hut], right[hut]}) {
        if (below == -1) continue;
        if (end == -1) start = below;                       //@ start
        else next[end] = below;                             //@ link
        end = below;                                        //@ end
      }
    }
    first = start;
  }
  return next;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins only huts below the same hut',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1);
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== -1 && right[i] !== -1) next[left[i]] = right[i];
  }
  return next;
}
`,
    },
    {
      name: 'Looks below one neighbour only',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1);
  let row = [0];
  while (row.length) {
    for (const hut of row) {
      const other = next[hut] === -1 ? -1 : left[next[hut]] !== -1 ? left[next[hut]] : right[next[hut]];
      if (left[hut] !== -1) next[left[hut]] = right[hut] !== -1 ? right[hut] : other;
      if (right[hut] !== -1) next[right[hut]] = other;
    }
    row = row.flatMap((hut) => [left[hut], right[hut]]).filter((hut) => hut !== -1);
  }
  return next;
}
`,
    },
    {
      name: 'Gives up after two empty huts',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1);
  let row = [0];
  while (row.length) {
    row.forEach((hut, i) => {
      const ahead = row.slice(i + 1, i + 4).find((on) => left[on] !== -1 || right[on] !== -1);
      const other = ahead === undefined ? -1 : left[ahead] !== -1 ? left[ahead] : right[ahead];
      if (left[hut] !== -1) next[left[hut]] = right[hut] !== -1 ? right[hut] : other;
      if (right[hut] !== -1) next[right[hut]] = other;
    });
    row = row.flatMap((hut) => [left[hut], right[hut]]).filter((hut) => hut !== -1);
  }
  return next;
}
`,
    },
    {
      name: 'Joins the end of a level with the next level',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1), all = [0];
  for (let i = 0; i < all.length; i++) {
    for (const hut of [left[all[i]], right[all[i]]]) if (hut !== -1) all.push(hut);
    if (i + 1 < all.length) next[all[i]] = all[i + 1];
  }
  return next;
}
`,
    },
    {
      name: 'Begins each level below its first hut',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1);
  let first = 0;
  while (first !== -1) {
    let end = -1;
    for (let hut = first; hut !== -1; hut = next[hut]) {
      for (const below of [left[hut], right[hut]]) {
        if (below === -1) continue;
        if (end !== -1) next[end] = below;
        end = below;
      }
    }
    first = left[first] !== -1 ? left[first] : right[first];
  }
  return next;
}
`,
    },
    {
      name: 'Hangs the left part before the right one',
      js: `
function nextHuts(left, right) {
  const next = left.map(() => -1);
  function beyond(hut) {
    for (hut = next[hut]; hut !== -1; hut = next[hut]) {
      if (left[hut] !== -1) return left[hut];
      if (right[hut] !== -1) return right[hut];
    }
    return -1;
  }
  const open = [0];
  while (open.length) {
    const hut = open.pop();
    if (left[hut] !== -1) next[left[hut]] = right[hut] !== -1 ? right[hut] : beyond(hut);
    if (right[hut] !== -1) next[right[hut]] = beyond(hut);
    if (right[hut] !== -1) open.push(right[hut]);
    if (left[hut] !== -1) open.push(left[hut]);
  }
  return next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining only brothers', text: 'Two neighbours need not have the same parent. Often the right child of one node belongs to the left child of the next one, or to somebody far away.', wrong: 'Joins only huts below the same hut', shows: { left: [1, -1, 4, -1, -1], right: [2, 3, -1, -1, -1] } },
    { title: 'Giving up after one neighbour', text: 'If the neighbour of the parent has no children, go on to the next one along the chain, and on, until one has a child or the chain ends. One `if` has to be a loop.', wrong: 'Looks below one neighbour only', shows: { left: [1, 3, 5, 7, -1, -1, -1, -1, -1], right: [2, 4, 6, -1, -1, -1, 8, -1, -1] } },
    { title: 'Doing the left side first', text: 'With a recursion the links on the right have to exist before the left part needs them. So connect both children, then go down on the right, and only then on the left.', wrong: 'Hangs the left part before the right one', shows: { left: [1, 3, 4, 6, -1, -1, -1, -1], right: [2, -1, 5, -1, -1, 7, -1, -1] } },
    { title: 'Looking for the next level below its first node', text: 'The first node of a level can be a leaf. The next level begins with the first child that the whole walk along the chain finds.', wrong: 'Begins each level below its first hut', shows: { left: [1, -1, 3, 5, -1, -1, -1], right: [2, -1, 4, -1, 6, -1, -1] } },
  ],
  questions: [
    { q: 'What is this used for?', a: 'With such links all nodes of a level can be read without a queue. B+ trees in databases join their leaves in the same way: a search finds the first key of a range and then runs along the links to the last one.' },
    { q: 'Is the last way really O(1) in space, when it fills a list of n entries?', a: 'The list is the answer and has to be there in any case. What counts is the room beyond it, and that is a handful of numbers. Where a node has a field for its neighbour, the links go there and no list is needed at all.' },
    { q: 'Is it simpler when every level is full?', a: 'Yes. Then the left child always gets the right one, and the right child gets the left child of the next node. No search for the next child is needed, and every level begins at the leftmost node.' },
    { q: 'Why not number the places and look for the next number?', a: 'The numbers double with each level and have thousands of digits in a deep tree. And finding the next number that is taken would still need a sorted list of the level. The order of the walk gives it for nothing.' },
  ],
  related: ['view-of-a-tree-from-the-right', 'level-order-of-a-tree'],
}
