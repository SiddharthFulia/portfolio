const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const key = ([x, y]) => `${x}, ${y}`.replaceAll('-', '−')
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const inOrder = (holes) => [...holes].sort((a, b) => a[0] - b[0] || a[1] - b[1])
const times = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`
// The wall with some lines on it. `frames` are corners in order around, `lines` are pairs of places
function wall(holes, { frames = [], lines = [], tone = {} } = {}) {
  const out = [], seen = new Set(), put = (i, j, t) => { const k = Math.min(i, j) * 2000 + Math.max(i, j); if (i !== j && !seen.has(k)) { seen.add(k); out.push([i, j, t]) } }
  for (const f of frames) f.forEach((a, k) => put(a, f[(k + 1) % 4], 'good'))
  for (const [i, j, t] of lines) put(i, j, t)
  return { points: holes, lines: out, tone }
}
const WALL = { type: 'plane', label: 'the holes in the wall' }
// Every frame once: two pairs with the same middle, not on one line
function frames(holes) {
  const out = [], n = holes.length
  for (let a = 0; a < n; a++) for (let c = a + 1; c < n; c++) for (let b = a + 1; b < n; b++) for (let d = b + 1; d < n; d++) if (holes[a][0] + holes[c][0] === holes[b][0] + holes[d][0] && holes[a][1] + holes[c][1] === holes[b][1] + holes[d][1] && cross(holes[a], holes[b], holes[c])) out.push([a, b, c, d])
  return out
}
function spread(r, n, w, h = w) {
  const seen = new Set(), out = []
  while (out.length < n) { const x = r.int(-w, w), y = r.int(-h, h), k = x * 4001 + y; if (!seen.has(k)) { seen.add(k); out.push([x, y]) } }
  return out
}

export default {
  rank: 30011,
  title: 'Count the parallelograms among points',

  also: ['number of parallelograms from points', 'parallelograms in a set of points'],
  level: 'medium',
  sections: ['hashing'],
  parts: { geometry: 'rectangles', hashing: 'two-sum' },
  tags: ['geometry', 'hash map', 'counting', 'sorting'],
  topics: ['hash-tables'],
  about: 'How many sets of four among up to 1,000 points are the corners of a parallelogram? Comparing pairs is enough.',

  task: [
    'A shop has a wall with drilled holes at the places `holes`, all different. You want to put up a slanted frame: four straight bars, where each two opposite ones are parallel. In each of its corners there is a screw, and every screw needs a hole.',
    'Return how many sets of four holes are the corners of such a frame. Squares and other rectangles count as well. Four holes on one line do not, because the frame would be flat.',
    'Each set counts once, no matter in which order you go around it.',
  ],
  call: {
    name: 'countFrames',
    takes: { holes: { type: 'int[][]', label: 'Holes in the wall', min: -1000, max: 1000, least: 1, upTo: 1000, wide: 2, most: 7 } },
    gives: 'int',
    valid({ holes }) {
      if (holes.some((h) => h.length !== 2)) return 'Every hole needs exactly two numbers, x and y.'
      if (new Set(holes.map(([x, y]) => x * 4001 + y)).size < holes.length) return 'The same hole is given twice.'
    },
  },
  examples: [
    { in: { holes: [[4, 3], [0, 2], [7, 1], [3, 0], [1, 5]] }, out: 2, why: 'One frame has the corners (0, 2), (3, 0), (7, 1) and (4, 3). The other one has (0, 2), (3, 0), (4, 3) and (1, 5). Both have a bar from (0, 2) to (3, 0). The way from (0, 2) to (4, 3) is a bar of the first one and a diagonal of the second.' },
    { in: { holes: [[1, 1], [7, 4], [3, 2], [5, 3]] }, out: 0, why: 'The two outer holes have the same middle as the two inner ones. But all four are on one line.' },
    { in: { holes: [[0, 0], [1, 3], [2, 1], [3, 4], [4, 2], [5, 5]] }, out: 5, why: 'Two slanted rows with three holes each. Take two neighbours from each row, which can be done in 2 · 2 = 4 ways, or the two ends of both rows.' },
  ],
  limits: [
    { is: 'Up to 1,000 different holes', so: 'There are 499,500 pairs of holes, which is no trouble. But there are 166 million sets of three and 41 billion sets of four.' },
    { is: 'x and y from -1,000 to 1,000', so: 'Two places, or a place and a direction, fit into one whole number. That makes a fast key for a hash map.' },
  ],
  hints: [
    'If you know three corners of the frame, and which of them is between the two others, there is only one place for the fourth. Can you get by with two?',
    'Draw both diagonals of a slanted frame. Where do they cross?',
    'They cut each other in the middle. So write down the middle of every pair of holes, and count how often two pairs have the same one. Then think about four holes in a row.',
  ],
  asks: {
    views: { wall: WALL },
    *steps({ holes }) {
      const all = frames(holes)
      yield { say: `A wall with ${holes.length} holes.`, wall: wall(holes) }
      for (const [k, f] of all.entries()) yield { say: `${k ? 'Another' : 'One'} frame fits on ${list(f.map((i) => name(holes[i])))}.`, wall: wall(holes, { frames: [f], tone: { good: f } }) }
      yield { say: `There is no other one, so the answer is ${all.length}.`, wall: wall(holes, { frames: all }) }
    },
  },
  hidden: [
    { name: 'One hole', in: { holes: [[5, -5]] }, breaks: 'Code that expects at least one pair.' },
    { name: 'Nearly in a row', in: { holes: [[1000, 167], [-999, -166], [994, 166], [-993, -165]] }, breaks: 'Comparing slopes as decimal numbers with few places. Those of the two diagonals differ only in the seventh place, and still it is a frame.' },
    { name: 'Four in a level row', in: { holes: [[9, 2], [0, 2], [1, 2], [8, 2]] }, breaks: 'Comparing middles or sides only. Both fit here, and still it is no frame.', catches: ['Counts four holes in a row'] },
    { name: 'Five above each other', in: { holes: [[3, 8], [3, -4], [3, 2], [3, -1], [3, 5]] }, breaks: 'The same for an upright row, where a slope cannot be calculated.', catches: ['Counts four holes in a row'] },
    { name: 'A square on its tip', in: { holes: [[0, -3], [3, 1], [-1, 4], [-4, 0]] }, breaks: 'Looking for level and upright sides only.', catches: ['Only counts upright rectangles', 'Counts each frame for both pairs of sides'] },
    { name: 'Nearly the same middle', in: { holes: [[0, 0], [1, 0], [3, 2], [1, 3]] }, breaks: 'Rounding. The middles are (1.5, 1) and (1, 1.5), and without the halves both become (1, 1).', catches: ['Rounds the middles to whole numbers'] },
    { name: 'Two sides parallel, two not', in: { holes: [[0, 0], [8, 0], [6, 3], [2, 3]] }, breaks: 'Checking only one pair of sides.' },
    { name: 'The corners in a strange order', in: { holes: [[6, 7], [0, 0], [5, 2], [1, 5]] }, breaks: 'Taking the way from the first hole to the second as it comes. One side is then noted upwards and the other one downwards.', catches: ['Takes there and back for two ways'] },
    { name: 'Far apart', in: { holes: [[0, 700], [0, 800], [1, 300], [0, 200]] }, breaks: 'A key such as 1,000 · x + y. The sums (0, 1500) and (1, 500) both become 1,500.', catches: ['Mixes up two middles in one number'] },
    { name: 'On both sides of 0', in: { holes: [[-3, 400], [2, 300], [-1, -600], [1, 300]] }, breaks: 'The same key with negative sums. (−1, 700) and (0, −300) both become −300.', catches: ['Mixes up two middles in one number'] },
    { name: 'The corners of the wall', in: { holes: [[-1000, -1000], [1000, 1000], [-1000, 1000], [1000, -1000], [0, 0]] }, breaks: 'A table that is too small for the largest sums. The hole in the centre belongs to no frame.' },
    { name: 'Sixty holes close together', size: 60, make: (r, n) => ({ holes: spread(r, n, Math.max(5, Math.ceil(Math.sqrt(n) * 0.7))) }), breaks: 'Many frames that share corners, sides and middles, and many holes in a row.', catches: ['Counts four holes in a row', 'Only counts upright rectangles', 'Only counts frames with right angles'] },
    { name: 'Largest size, all over the wall', size: 1000, make: (r, n) => ({ holes: spread(r, n, 1000) }), breaks: 'Trying all sets of three. Nearly every pair has a middle of its own here.', catches: ['three-corners'] },
    { name: 'Largest size, a full board', size: 1000, make: (r, n) => { const w = Math.max(2, Math.round(Math.sqrt(n * 1.6))); return { holes: r.shuffle(range(0, n).map((i) => [(i % w) - 20, Math.floor(i / w) * 3 - 30])) } }, breaks: 'Listing the frames instead of counting them. There are more than 50 million.', catches: ['three-corners', 'Counts four holes in a row'] },
    { name: 'Largest size, a single row', size: 1000, make: (r, n) => ({ holes: r.shuffle(range(0, n).map((i) => [i - 500, 2 * i - 999])) }), breaks: 'Forgetting rows where it costs most. Many millions of pairs fit, and none of them is a frame.', catches: ['three-corners', 'Counts four holes in a row'] },
  ],
  random(r, n) {
    if (n) return { holes: spread(r, n, Math.max(6, Math.min(1000, n))) }
    return { holes: spread(r, r.int(3, 7), 3, 2) }
  },
  worst: (n) => ({ holes: range(0, n).map((i) => [((i * 733) % 2001) - 1000, ((i * i * 7 + i) % 2001) - 1000]) }),

  approaches: [
    {
      id: 'three-corners',
      name: 'Choose three corners, look for the fourth',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Each of the n holes is combined with all n · (n − 1) / 2 pairs. With 1,000 holes that makes 500 million looks into the hash set.',
      idea: [
        'Take one hole as a corner and two others as its neighbours in the frame. The fourth corner is fixed then: from the corner go to one neighbour, and from there go as far as the other neighbour is from the corner.',
        'In numbers that is neighbour + neighbour − corner, for x and for y. Put all holes into a hash set, and one look tells you whether there is a hole at this place.',
        'If the two neighbours are on one line with the corner, the frame is flat, so leave it out. And each frame is found four times, once from each corner, so divide at the end.',
      ],
      right: 'The bars next to the corner fix the two opposite ones, because those have the same direction and length. So for a corner and its two neighbours there is exactly one frame. All combinations are tried, and each frame has four corners.',
      use: 'For up to two hundred points, or when you want to see all frames and not only their number.',
      views: { wall: WALL },
      *steps({ holes }) {
        const all = frames(holes)
        let found = 0
        yield { at: 'set', say: `Put all ${holes.length} holes into a set.`, vars: { found }, wall: wall(holes) }
        for (const [k, h] of holes.entries()) {
          const mine = all.filter((f) => f.includes(k))
          found += mine.length
          const pairs = mine.map((f) => { const at = f.indexOf(k); return `${name(holes[f[(at + 1) % 4]])} and ${name(holes[f[(at + 3) % 4]])}` })
          yield { at: mine.length ? ['corner', 'fourth'] : 'corner', say: mine.length ? `The corner ${name(h)}: with the neighbours ${pairs.slice(0, 2).join(', or ')}${pairs.length > 2 ? ', and others,' : ''} there is a fourth hole.` : `The corner ${name(h)}: for no two neighbours is there a fourth hole.`, vars: { found }, wall: wall(holes, { frames: mine, tone: { now: [k] } }) }
        }
        yield { at: 'quarter', say: `Found ${times(found, 'time')}, and each frame once from each of its four corners. That makes ${found / 4}.`, vars: { found }, wall: wall(holes, { frames: all }) }
        return found / 4
      },
      code: {
        python: `
def count_frames(holes):
    there = {(x, y) for x, y in holes}                       #@ set
    found = 0                                                #@ set
    for x, y in holes:                                       #@ corner
        for i, (u, v) in enumerate(holes):
            for p, q in holes[:i]:
                if (u + p - x, v + q - y) in there:
                    if (u - x) * (q - y) != (v - y) * (p - x):
                        found += 1                           #@ fourth
    return found // 4                                        #@ quarter
`,
        js: `
function countFrames(holes) {
  const place = (x, y) => x * 10000 + y;
  const there = new Set(holes.map(([x, y]) => place(x, y))); //@ set
  let found = 0;                                             //@ set
  for (const [x, y] of holes) {                              //@ corner
    for (let i = 0; i < holes.length; i++) {
      const [u, v] = holes[i];
      for (let j = 0; j < i; j++) {
        const [p, q] = holes[j];
        if (there.has(place(u + p - x, v + q - y))) {
          if ((u - x) * (q - y) !== (v - y) * (p - x)) found++;                    //@ fourth
        }
      }
    }
  }
  return found / 4;                                          //@ quarter
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class Solution {
  static int countFrames(int[][] holes) {
    Set<Integer> there = new HashSet<>();                    //@ set
    for (int[] h : holes) there.add(h[0] * 10000 + h[1]);    //@ set
    long found = 0;                                          //@ set
    for (int[] h : holes) {                                  //@ corner
      int x = h[0], y = h[1];
      for (int i = 0; i < holes.length; i++) {
        int u = holes[i][0], v = holes[i][1];
        for (int j = 0; j < i; j++) {
          int p = holes[j][0], q = holes[j][1];
          if (there.contains((u + p - x) * 10000 + v + q - y)) {
            if ((u - x) * (q - y) != (v - y) * (p - x)) found++;                   //@ fourth
          }
        }
      }
    }
    return (int) (found / 4);                                //@ quarter
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int countFrames(const vector<vector<int>>& holes) {
  unordered_set<int> there;                                  //@ set
  for (auto& h : holes) there.insert(h[0] * 10000 + h[1]);   //@ set
  long long found = 0;                                       //@ set
  for (auto& h : holes) {                                    //@ corner
    int x = h[0], y = h[1];
    for (size_t i = 0; i < holes.size(); i++) {
      int u = holes[i][0], v = holes[i][1];
      for (size_t j = 0; j < i; j++) {
        int p = holes[j][0], q = holes[j][1];
        if (there.count((u + p - x) * 10000 + v + q - y)) {
          if ((u - x) * (q - y) != (v - y) * (p - x)) found++;                     //@ fourth
        }
      }
    }
  }
  return found / 4;                                          //@ quarter
}
`,
      },
    },
    {
      id: 'equal-sides',
      name: 'Group the pairs by the way between them',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Every pair is put into a group once and counted once. At worst the map holds all n · (n − 1) / 2 pairs on their own. The C++ code sorts the pairs instead: a factor of log n more on paper, and still several times as fast there.',
      idea: [
        'Two opposite bars of the frame have the same length and the same direction. So going along them you take the same steps (dx, dy). Two pairs of holes with equal steps are two such bars, and the other two bars connect them.',
        'Sort the holes first, so that you always go to the right, or up if the place is straight above. Otherwise one bar would be noted as (3, −2) and the other one as (−3, 2).',
        'If both pairs lie on one line, the frame is flat. The cross product dx · y − dy · x tells you that: it is equal for all places on one line with this direction. So keep it with each pair, and count only partners with another value.',
        'A frame has two pairs of opposite bars and is found with each of them. So divide by 2.',
      ],
      right: 'Two bars with equal steps that are not on one line always are opposite bars of exactly one frame. And in every frame there are two such pairs of bars, with different steps. So each one is counted twice.',
      use: 'Also when one bar is given: the group of its steps then tells at once in how many frames it can be.',
      views: { wall: WALL, sides: { type: 'map', label: 'steps (dx, dy) and how many pairs have them' } },
      *steps({ holes: given }) {
        const holes = inOrder(given), sides = new Map(), at = new Map()
        const shown = (good = []) => ({ pairs: [...sides].map(([k, v]) => [k, v.length]), tone: { good } })
        yield { at: 'sort', say: 'Sort the holes from left to right, and from below to above if x is equal.', vars: {}, wall: wall(holes), sides: shown() }
        for (const [i, [x, y]] of holes.entries()) {
          if (i === holes.length - 1) break
          for (let j = i + 1; j < holes.length; j++) {
            const dx = holes[j][0] - x, dy = holes[j][1] - y, k = key([dx, dy])
            sides.set(k, [...(sides.get(k) ?? []), dx * y - dy * x]); at.set(k, [...(at.get(k) ?? []), [i, j]])
          }
          yield { at: 'note', say: `From ${name([x, y])} go to ${i === holes.length - 2 ? 'the last hole' : `each of the ${holes.length - 1 - i} holes after it`} and note the steps.`, vars: { x, y }, wall: wall(holes, { lines: range(i + 1, holes.length).map((j) => [i, j, 'now']), tone: { now: [i], gone: range(0, i) } }), sides: shown() }
        }
        let found = 0
        for (const [k, lines] of sides) {
          if (lines.length < 2) continue
          let more = 0
          lines.forEach((v, i) => { more += lines.slice(0, i).filter((w) => w !== v).length })
          found += more
          const all = (lines.length * (lines.length - 1)) / 2
          yield { at: 'group', say: `The steps (${k}) come ${lines.length} times. ${all === 1 ? (more ? 'These two pairs are bars of a frame.' : 'But both pairs are on one line.') : `There are ${all} ways to choose two of these pairs, ${more === all ? 'and never are both on one line' : more ? `but in ${all - more} of them both are on one line` : 'but both are always on one line'}.`}`, vars: { found }, wall: wall(holes, { lines: at.get(k).map(([i, j]) => [i, j, 'pair']) }), sides: shown([k]) }
        }
        yield { at: 'half', say: `Together ${found}. Each frame is found with both pairs of bars, so the answer is ${found / 2}.`, vars: { found }, wall: wall(holes, { frames: frames(holes) }), sides: shown() }
        return found / 2
      },
      code: {
        python: `
from collections import defaultdict


def count_frames(holes):
    holes = sorted(holes)                                    #@ sort
    sides = defaultdict(list)
    for i, (x, y) in enumerate(holes):
        for u, v in holes[i + 1:]:
            dx, dy = u - x, v - y
            sides[dx, dy].append(dx * y - dy * x)            #@ note
    found = 0
    for lines in sides.values():
        seen = defaultdict(int)
        for i, line in enumerate(lines):
            found += i - seen[line]      # partners that are not on the same line
            seen[line] += 1                                  #@ group
    return found // 2                                        #@ half
`,
        js: `
function countFrames(holes) {
  holes = [...holes].sort((a, b) => a[0] - b[0] || a[1] - b[1]);                   //@ sort
  const sides = new Map();
  for (let i = 0; i < holes.length; i++) {
    const [x, y] = holes[i];
    for (let j = i + 1; j < holes.length; j++) {
      const dx = holes[j][0] - x, dy = holes[j][1] - y, way = dx * 10000 + dy;
      if (!sides.has(way)) sides.set(way, []);
      sides.get(way).push(dx * y - dy * x);                  //@ note
    }
  }
  let found = 0;
  for (const lines of sides.values()) {
    if (lines.length < 2) continue;
    const seen = new Map();
    lines.forEach((line, i) => {
      const same = seen.get(line) ?? 0;
      found += i - same;                 // partners that are not on the same line
      seen.set(line, same + 1);                              //@ group
    });
  }
  return found / 2;                                          //@ half
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int countFrames(int[][] given) {
    int[][] holes = given.clone();
    Arrays.sort(holes, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);        //@ sort
    Map<Integer, List<Integer>> sides = new HashMap<>();
    for (int i = 0; i < holes.length; i++) {
      int x = holes[i][0], y = holes[i][1];
      for (int j = i + 1; j < holes.length; j++) {
        int dx = holes[j][0] - x, dy = holes[j][1] - y;
        sides.computeIfAbsent(dx * 10000 + dy, k -> new ArrayList<>(2))
            .add(dx * y - dy * x);                           //@ note
      }
    }
    long found = 0;
    for (List<Integer> lines : sides.values()) {
      if (lines.size() < 2) continue;
      Map<Integer, Integer> seen = new HashMap<>();
      for (int i = 0; i < lines.size(); i++) {
        int same = seen.merge(lines.get(i), 1, Integer::sum) - 1;                  //@ group
        found += i - same;               // partners that are not on the same line
      }
    }
    return (int) (found / 2);                                //@ half
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countFrames(const vector<vector<int>>& given) {
  auto holes = given;
  sort(holes.begin(), holes.end());                          //@ sort
  vector<pair<int, int>> sides;          // the way, and the line it is on
  for (size_t i = 0; i < holes.size(); i++) {
    int x = holes[i][0], y = holes[i][1];
    for (size_t j = i + 1; j < holes.size(); j++) {
      int dx = holes[j][0] - x, dy = holes[j][1] - y;
      sides.push_back({dx * 10000 + dy, dx * y - dy * x});   //@ note
    }
  }
  sort(sides.begin(), sides.end());      // now equal ways are side by side
  long long found = 0, way = 0, line = 0;                    // where both begin
  for (size_t i = 1; i < sides.size(); i++) {
    if (sides[i].first != sides[i - 1].first) way = i;
    if (sides[i] != sides[i - 1]) line = i;
    found += line - way;                 // partners that are not on the same line //@ group
  }
  return found / 2;                                          //@ half
}
`,
      },
    },
    {
      id: 'equal-middles',
      name: 'Group the pairs by their middle',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'One step for each pair of holes, and a common divisor of two numbers up to 2,000, which takes a few divisions. The map holds up to n · (n − 1) / 2 pairs. In C++ they are sorted in an array, as in the way with the sides.',
      idea: [
        'The diagonals of a slanted frame cut each other in the middle. And it works the other way round: two pairs of holes with the same middle are the diagonals of a frame. So every frame is one pair of pairs, and nothing has to be divided at the end.',
        'The middle may lie between whole numbers. Leave out the division by 2 and take the sums x + u and y + v, which are just as good for comparing.',
        'Two diagonals on one line make a flat frame. They have the same middle, so they are on one line exactly if their directions are equal. Divide dx and dy by their greatest common divisor to compare directions, for example (6, −4) becomes (3, −2).',
        'For each group count the partners with another direction.',
      ],
      right: 'If a and c have the same middle as b and d, then a + c = b + d, so b − a = c − d: two opposite sides have equal steps. That is a frame, unless all four are on one line. Each frame has only one pair of diagonals, so it is counted once.',
      use: 'The shortest way, and easy to extend. With equal lengths of the two diagonals you count rectangles, with a right angle between them shapes with four equal sides.',
      views: { wall: WALL, middles: { type: 'map', label: 'sums x + u, y + v and how many pairs have them' } },
      *steps({ holes: given }) {
        const holes = inOrder(given), middles = new Map(), at = new Map()
        const shown = (good = []) => ({ pairs: [...middles].map(([k, v]) => [k, v.length]), tone: { good } })
        yield { at: 'sort', say: 'Sort the holes, so that each direction is noted from left to right.', vars: {}, wall: wall(holes), middles: shown() }
        for (const [i, [x, y]] of holes.entries()) {
          if (i === holes.length - 1) break
          const met = []
          for (let j = i + 1; j < holes.length; j++) {
            const [u, v] = holes[j], k = key([x + u, y + v]), g = gcd(u - x, v - y)
            if (middles.has(k)) met.push(k)
            middles.set(k, [...(middles.get(k) ?? []), key([(u - x) / g, (v - y) / g])]); at.set(k, [...(at.get(k) ?? []), [i, j]])
          }
          yield { at: 'note', say: `Add ${name([x, y])} to ${i === holes.length - 2 ? 'the last hole' : `each of the ${holes.length - 1 - i} holes after it`}. ${met.length ? `The sum${met.length > 1 ? 's' : ''} ${list([...new Set(met)].map((k) => `(${k})`))} ${met.length > 1 ? 'were' : 'was'} there before.` : 'All sums are new.'}`, vars: { x, y }, wall: wall(holes, { lines: range(i + 1, holes.length).map((j) => [i, j, 'now']), tone: { now: [i], gone: range(0, i) } }), middles: shown([...new Set(met)]) }
        }
        let found = 0
        for (const [k, ways] of middles) {
          if (ways.length < 2) continue
          let more = 0
          ways.forEach((v, i) => { more += ways.slice(0, i).filter((w) => w !== v).length })
          found += more
          yield { at: 'group', say: `The sum (${k}) comes ${ways.length} times. ${ways.length === 2 ? (more ? `The directions (${ways[0]}) and (${ways[1]}) are different, so this is a frame.` : `But both directions are (${ways[0]}), so all four holes are on one line.`) : `With different directions that makes ${times(more, 'frame')}.`}`, vars: { found }, wall: wall(holes, { lines: at.get(k).map(([i, j]) => [i, j, more ? 'good' : 'bad']) }), middles: shown([k]) }
        }
        yield { at: 'done', say: `All groups are counted. The answer is ${found}.`, vars: { found }, wall: wall(holes, { frames: frames(holes) }), middles: shown() }
        return found
      },
      code: {
        python: `
from collections import defaultdict
from math import gcd


def count_frames(holes):
    holes = sorted(holes)                                    #@ sort
    middles = defaultdict(list)
    for i, (x, y) in enumerate(holes):
        for u, v in holes[i + 1:]:
            g = gcd(u - x, v - y)
            middles[x + u, y + v].append(((u - x) // g, (v - y) // g))             #@ note
    found = 0
    for ways in middles.values():
        seen = defaultdict(int)
        for i, way in enumerate(ways):
            found += i - seen[way]       # partners with another direction
            seen[way] += 1                                   #@ group
    return found                                             #@ done
`,
        js: `
function countFrames(holes) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  holes = [...holes].sort((a, b) => a[0] - b[0] || a[1] - b[1]);                   //@ sort
  const middles = new Map();
  for (let i = 0; i < holes.length; i++) {
    const [x, y] = holes[i];
    for (let j = i + 1; j < holes.length; j++) {
      const [u, v] = holes[j], g = gcd(u - x, v - y), sum = (x + u) * 10000 + y + v;
      if (!middles.has(sum)) middles.set(sum, []);
      middles.get(sum).push(((u - x) / g) * 10000 + (v - y) / g);                  //@ note
    }
  }
  let found = 0;
  for (const ways of middles.values()) {
    if (ways.length < 2) continue;
    const seen = new Map();
    ways.forEach((way, i) => {
      const same = seen.get(way) ?? 0;
      found += i - same;                 // partners with another direction
      seen.set(way, same + 1);                               //@ group
    });
  }
  return found;                                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int gcd(int a, int b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static int countFrames(int[][] given) {
    int[][] holes = given.clone();
    Arrays.sort(holes, (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);        //@ sort
    Map<Integer, List<Integer>> middles = new HashMap<>();
    for (int i = 0; i < holes.length; i++) {
      int x = holes[i][0], y = holes[i][1];
      for (int j = i + 1; j < holes.length; j++) {
        int u = holes[j][0], v = holes[j][1], g = gcd(u - x, v - y);
        middles.computeIfAbsent((x + u) * 10000 + y + v, k -> new ArrayList<>(2))
            .add((u - x) / g * 10000 + (v - y) / g);         //@ note
      }
    }
    int found = 0;
    for (List<Integer> ways : middles.values()) {
      if (ways.size() < 2) continue;
      Map<Integer, Integer> seen = new HashMap<>();
      for (int i = 0; i < ways.size(); i++) {
        int same = seen.merge(ways.get(i), 1, Integer::sum) - 1;                   //@ group
        found += i - same;               // partners with another direction
      }
    }
    return found;                                            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int countFrames(const vector<vector<int>>& given) {
  auto holes = given;
  sort(holes.begin(), holes.end());                          //@ sort
  vector<pair<int, int>> middles;        // the sum, and the direction
  for (size_t i = 0; i < holes.size(); i++) {
    int x = holes[i][0], y = holes[i][1];
    for (size_t j = i + 1; j < holes.size(); j++) {
      int u = holes[j][0], v = holes[j][1], g = gcd(u - x, v - y);
      int way = (u - x) / g * 10000 + (v - y) / g;
      middles.push_back({(x + u) * 10000 + y + v, way});     //@ note
    }
  }
  sort(middles.begin(), middles.end());  // now equal sums are side by side
  int found = 0, sum = 0, way = 0;       // where the pairs with this sum and this way begin
  for (int i = 1; i < (int)middles.size(); i++) {
    if (middles[i].first != middles[i - 1].first) sum = i;
    if (middles[i] != middles[i - 1]) way = i;
    found += way - sum;                  // partners with another direction //@ group
  }
  return found;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts four holes in a row',
      js: `
function countFrames(holes) {
  const seen = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const sum = (x + u) * 10000 + y + v, k = seen.get(sum) ?? 0;
    found += k;
    seen.set(sum, k + 1);
  }));
  return found;
}
`,
    },
    {
      name: 'Counts each frame for both pairs of sides',
      js: `
function countFrames(given) {
  const holes = [...given].sort((a, b) => a[0] - b[0] || a[1] - b[1]), all = new Map(), flat = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const dx = x - u, dy = y - v, way = dx * 10000 + dy, line = way * 10000000 + dx * y - dy * x;
    found += (all.get(way) ?? 0) - (flat.get(line) ?? 0);
    all.set(way, (all.get(way) ?? 0) + 1);
    flat.set(line, (flat.get(line) ?? 0) + 1);
  }));
  return found;
}
`,
    },
    {
      name: 'Rounds the middles to whole numbers',
      js: `
function countFrames(holes) {
  const groups = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const middle = Math.floor((x + u) / 2) * 10000 + Math.floor((y + v) / 2), g = groups.get(middle) ?? [];
    for (const [p, q] of g) if (p * (y - v) !== q * (x - u)) found++;
    g.push([x - u, y - v]);
    groups.set(middle, g);
  }));
  return found;
}
`,
    },
    {
      name: 'Only counts upright rectangles',
      js: `
function countFrames(holes) {
  const there = new Set(holes.map(([x, y]) => x * 10000 + y));
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    if (x !== u && y !== v && there.has(x * 10000 + v) && there.has(u * 10000 + y)) found++;
  }));
  return found / 2;
}
`,
    },
    {
      name: 'Only counts frames with right angles',
      js: `
function countFrames(holes) {
  const groups = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const key = (x + u) + ',' + (y + v) + ',' + ((x - u) ** 2 + (y - v) ** 2), k = groups.get(key) ?? 0;
    found += k;
    groups.set(key, k + 1);
  }));
  return found;
}
`,
    },
    {
      name: 'Takes there and back for two ways',
      js: `
function countFrames(holes) {
  const all = new Map(), flat = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const dx = x - u, dy = y - v, way = dx * 10000 + dy, line = way * 10000000 + dx * y - dy * x;
    found += (all.get(way) ?? 0) - (flat.get(line) ?? 0);
    all.set(way, (all.get(way) ?? 0) + 1);
    flat.set(line, (flat.get(line) ?? 0) + 1);
  }));
  return Math.floor(found / 2);
}
`,
    },
    {
      name: 'Mixes up two middles in one number',
      js: `
function countFrames(holes) {
  const groups = new Map();
  let found = 0;
  holes.forEach(([x, y], i) => holes.slice(0, i).forEach(([u, v]) => {
    const middle = (x + u) * 1000 + y + v, g = groups.get(middle) ?? [];
    for (const [p, q] of g) if (p * (y - v) !== q * (x - u)) found++;
    g.push([x - u, y - v]);
    groups.set(middle, g);
  }));
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Four holes in a row', text: 'Equal middles or equal sides are not enough. On one line two pairs can have both, and there is no frame. Compare the directions of the two diagonals as well.', wrong: 'Counts four holes in a row', shows: { holes: [[0, 3], [2, 2], [4, 1], [6, 0]] } },
    { title: 'Halves that get lost', text: 'The middle of (0, 0) and (3, 2) is (1.5, 1). A division of whole numbers makes (1, 1) of it, and then other pairs seem to fit. Compare the sums and do not divide at all.', wrong: 'Rounds the middles to whole numbers', shows: { holes: [[2, 2], [5, 4], [3, 2], [3, 5]] } },
    { title: 'A key with too little room', text: 'If you put two numbers into one, the factor has to be larger than the whole range of the second number. Here y + v goes from −2,000 to 2,000, so a factor of 1,000 mixes up different middles.', wrong: 'Mixes up two middles in one number', shows: { holes: [[5, 600], [5, 900], [6, 100], [5, 400]] } },
    { title: 'There and back', text: 'If you compare sides, (3, −2) and (−3, 2) are the same bar. Sort the holes first, or turn every step around that goes to the left.', wrong: 'Takes there and back for two ways', shows: { holes: [[0, 1], [4, 2], [6, 6], [2, 5]] } },
  ],
  questions: [
    { q: 'How do you count rectangles, or shapes with four equal sides?', a: 'Keep the groups by middle. For rectangles count only partners with the same squared length, because both diagonals are equally long there. For four equal sides count partners at a right angle. Squares are both.' },
    { q: 'Could there be a much faster way?', a: 'None is known. Even if you only want to know whether two pairs have the same middle at all, about n² steps are the best that anybody has found for points in any position.' },
    { q: 'What if a hole can be given twice?', a: 'Count how often each place comes, and work with different places only. A frame on four places then counts as the product of their four numbers. So you need the pairs themselves in each group, not only how many there are.' },
    { q: 'How can you save the memory?', a: 'Sort all pairs by their sum in an array, or go through the sums one after the other with a heap, as with two sorted lists. Then only one group is in memory at a time, and the price is a factor of log n.' },
    { q: 'Does it work in space, too?', a: 'Yes, with three numbers for a place. Two segments with the same middle always lie in one plane, so four such points form a parallelogram there as well. The direction gets a third number, and nothing else changes.' },
  ],
  related: ['smallest-upright-rectangle-from-points', 'rectangles-in-any-position', 'do-four-points-form-a-square', 'triangle-with-exactly-this-area', 'most-points-on-one-line'],
}
