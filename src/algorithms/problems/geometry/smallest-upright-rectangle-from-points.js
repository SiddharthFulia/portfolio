const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`
const find = (posts, x, y) => posts.findIndex((p) => p[0] === x && p[1] === y)
const size = (a, b) => Math.abs(a[0] - b[0]) * Math.abs(a[1] - b[1])
const times = (a, b) => `${Math.abs(a[0] - b[0])} · ${Math.abs(a[1] - b[1])} = ${size(a, b)}`
// Posts i and j as opposite corners. A corner without a post is added to the picture and marked.
function corners(posts, i, j) {
  const points = [...posts], missing = []
  const place = (x, y) => { const k = find(posts, x, y); if (k >= 0) return k; missing.push([x, y]); return points.push([x, y]) - 1 }
  const [a, b] = [posts[i], posts[j]], c = place(a[0], b[1]), d = place(b[0], a[1])
  return { points, c, d, missing, ring: [i, d, j, c] }
}
const sides = (ring, look) => ring.map((k, i) => [k, ring[(i + 1) % ring.length], look])
const draw = (posts, i, j) => {
  const { points, c, d, missing, ring } = corners(posts, i, j), n = posts.length, whole = !missing.length
  return { points, ...(whole ? { shape: ring } : {}), lines: [[i, j, 'now'], ...(whole ? [] : sides(ring, 'gone'))], tone: { now: [i, j], good: [c, d].filter((k) => k < n), bad: [c, d].filter((k) => k >= n) } }
}
const pen = (posts, best) => (best ? { points: posts, shape: corners(posts, ...best).ring, tone: { good: corners(posts, ...best).ring } } : { points: posts })
const VIEW = { meadow: { type: 'plane', label: 'the posts in the meadow' } }

export default {
  rank: 660,
  title: 'Smallest upright rectangle from points',
  known: ['hash set of points'],
  also: ['minimum area rectangle', 'smallest axis-parallel rectangle', 'rectangle with corners among points'],
  level: 'medium',
  tags: ['geometry', 'hash set', 'hash map', 'sorting'],
  topics: ['hash-tables'],
  about: 'Four of the given points shall be the corners of a rectangle with level and upright sides. Find the smallest area.',

  task: [
    'Old wooden posts stand in a meadow. Four of them shall become the corners of a pen for rabbits. Its sides have to run exactly from left to right and from bottom to top on the plan, so a tilted pen does not count. Other posts may stand inside the pen or on its sides.',
    '`posts` holds the place of each post as `[x, y]`, in any order, and no two are at the same place. Return the area of the smallest pen that can be built from the posts that are there, or 0 if there is none.',
  ],
  call: {
    name: 'smallestPen',
    takes: { posts: { type: 'int[][]', label: 'Places of the posts', min: -30000000, max: 30000000, least: 1, upTo: 1000, wide: 2, most: 9 } },
    gives: 'long',
    valid({ posts }) {
      if (posts.some((p) => p.length !== 2)) return 'Every post needs exactly two numbers, x and y.'
      if (new Set(posts.map(String)).size < posts.length) return 'Two posts are at the same place. Give each place once.'
    },
  },
  examples: [
    { in: { posts: [[6, 3], [1, 1], [8, 5], [1, 5], [6, 5], [8, 1], [6, 1]] }, out: 8, why: 'The posts at x = 6 and x = 8 with y = 1 and y = 5 make a pen of 2 · 4. A pen of 2 · 2 fails, because no post stands at (8, 3).' },
    { in: { posts: [[4, 0], [8, 4], [4, 8], [0, 4], [4, 4]] }, out: 0, why: 'The four outer posts form a square, but it stands on its tip. There is no pen with level sides.' },
    { in: { posts: [[0, 0], [0, 3], [4, 1], [9, 0], [9, 3]] }, out: 27, why: 'The only pen reaches from x = 0 to x = 9. The post between them does no harm.' },
  ],
  limits: [
    { is: '1 to 1,000 posts', so: 'There are 41 billion groups of four, but only 499,500 pairs. So try pairs, and spend little time on each.' },
    { is: 'x and y from -30,000,000 to 30,000,000', so: 'The meadow has far too many places for a table. An area has up to 16 digits and needs 64 bits.' },
  ],
  hints: [
    'How many of the four corners do you have to choose freely, before the others are settled?',
    'Take two posts as opposite corners. At which two places must the others stand?',
    'You ask again and again: is there a post at this place? In what do you have to keep the posts to answer that without a search?',
  ],
  asks: {
    views: VIEW,
    *steps({ posts }) {
      yield { say: 'Seven posts stand in a meadow. Four of them shall be the corners of a pen with level and upright sides.', meadow: { points: posts } }
      yield { say: 'These four are the corners of a pen. It is 5 wide and 4 high, so its area is 20.', meadow: { points: posts, shape: [1, 6, 4, 3], tone: { good: [1, 6, 4, 3] } } }
      yield { say: 'This one would be smaller, 2 · 2. But no post stands at (8, 3), so it cannot be built.', meadow: { points: [...posts, [8, 3]], shape: { of: [0, 7, 2, 4], tone: 'bad' }, tone: { good: [0, 2, 4], bad: [7] } } }
      yield { say: 'The smallest pen that can be built has an area of 2 · 4 = 8. The post at (6, 3) stands in its side, which does no harm.', meadow: { points: posts, shape: [6, 5, 2, 4], tone: { good: [6, 5, 2, 4] } } }
    },
  },
  cases: [
    { name: 'A single post', in: { posts: [[5, 5]] } },
    { name: 'Three corners of a pen', in: { posts: [[2, 1], [7, 1], [7, 6]] } },
    { name: 'All in one row', in: { posts: [[1, 4], [9, 4], [3, 4], [6, 4]] } },
    { name: 'The same heights in three columns', in: { posts: [[0, 1], [0, 6], [5, 1], [5, 6], [7, 1], [7, 6]] } },
    { name: 'Two columns with others in between', in: { posts: [[8, 6], [3, 2], [1, 6], [5, 6], [1, 0], [8, 0]] } },
    { name: 'Long and thin beats short and thick', in: { posts: [[0, 0], [9, 0], [0, 1], [9, 1], [4, 3], [8, 3], [4, 7], [8, 7]] } },
    { name: 'Three by three posts', in: { posts: [[3, 0], [0, 5], [7, 1], [0, 0], [3, 5], [7, 5], [0, 1], [7, 0], [3, 1]] } },
    { name: 'Below zero', in: { posts: [[-6, -2], [-1, -9], [-6, -9], [-1, -2], [2, -9]] } },
    { name: 'The largest meadow', in: { posts: [[-30000000, 30000000], [30000000, 30000000], [0, 0], [30000000, -30000000], [-30000000, -30000000]] } },
  ],
  large: [200, 1000],
  random(r, n) {
    const lines = (many) => { const out = new Set(); while (out.size < many) out.add(n ? r.int(-30000000, 30000000) : r.int(0, 9)); return [...out] }
    const side = n ? Math.ceil(2 * Math.sqrt(n)) : 4, xs = lines(side), ys = lines(side)
    const places = r.shuffle(xs.flatMap((x) => ys.map((y) => [x, y])))
    return { posts: places.slice(0, n ?? r.int(3, 9)) }
  },
  // Two columns full of posts, so that each pair of heights is there twice
  worst: (n) => ({ posts: range(0, n).map((i) => { const k = (i * 7) % n, half = Math.ceil(n / 2); return k < half ? [-29000000, 50000 * (k - 250) + ((k * k) % 997)] : [29000000 - (k === n - 1 ? 1 : 0), 50000 * (k - half - 250) + (((k - half) * (k - half)) % 997)] }).filter((p, i, all) => all.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i) }),

  approaches: [
    {
      id: 'search-the-list',
      name: 'Two opposite corners, then search the other two',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are about n² / 2 pairs of posts, and for each of them the list is searched for two places. That is n steps more for each pair.',
      idea: [
        'A rectangle with level and upright sides is settled by two opposite corners. If they stand at (x1, y1) and (x2, y2), the other two have to be at (x1, y2) and (x2, y1). There is no choice left.',
        'So take each pair of posts as opposite corners and look through the list for the two missing places. If posts stand at both of them, work out the area and keep the smallest. Two posts in one row or in one column are no opposite corners, so skip them.',
      ],
      right: 'Each pen has two opposite corners, and they are one of the pairs. So no pen is missed. And a pair counts only if posts stand at both other places, so nothing is counted that cannot be built.',
      use: 'For some hundred points. It already saves almost everything against trying all groups of four.',
      views: VIEW,
      *steps({ posts }) {
        const n = posts.length
        let best = 0, pair = null, told = false
        yield { at: 'start', say: 'Which four posts make the smallest pen? Take two of them as opposite corners. Then the places of the other two are settled.', vars: { best }, meadow: { points: posts } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = posts[i], b = posts[j]
          if (a[0] === b[0] || a[1] === b[1]) {
            if (!told) yield { at: 'skip', say: `${name(a)} and ${name(b)} stand in one ${a[0] === b[0] ? 'column' : 'row'}. They cannot be opposite corners. Such pairs are skipped.`, vars: { best }, meadow: { points: posts, lines: [[i, j, 'bad']], tone: { bad: [i, j] } } }
            told = true
            continue
          }
          const { missing } = corners(posts, i, j), better = !missing.length && (!best || size(a, b) < best)
          if (better) { best = size(a, b); pair = [i, j] }
          yield { at: missing.length ? 'search' : ['search', 'area', ...(better ? ['keep'] : [])], say: missing.length ? `${name(a)} and ${name(b)}: the others have to be at ${name([a[0], b[1]])} and ${name([b[0], a[1]])}. The list has no post at ${missing.map(name).join(' and none at ')}.` : `${name(a)} and ${name(b)}: the list has posts at ${name([a[0], b[1]])} and ${name([b[0], a[1]])}. The area is ${times(a, b)}${better ? ', the best so far' : `, not less than ${best}`}.`, vars: { best }, meadow: draw(posts, i, j) }
        }
        yield { at: 'end', say: best ? `All pairs are tried. The smallest pen has an area of ${best}.` : 'All pairs are tried, and no pen can be built. The answer is 0.', vars: { best }, meadow: pen(posts, pair) }
        return best
      },
      code: {
        python: `
def smallest_pen(posts):
    best = 0                                 #@ start
    for i in range(len(posts)):
        for j in range(i + 1, len(posts)):
            (x1, y1), (x2, y2) = posts[i], posts[j]
            if x1 == x2 or y1 == y2:         #@ skip
                continue                     #@ skip
            if [x1, y2] in posts and [x2, y1] in posts:   #@ search
                area = abs(x1 - x2) * abs(y1 - y2)   #@ area
                if best == 0 or area < best: #@ area
                    best = area              #@ keep
    return best                              #@ end
`,
        js: `
function smallestPen(posts) {
  const has = (x, y) => {
    for (const p of posts) {
      if (p[0] === x && p[1] === y) return true;
    }
    return false;
  };
  let best = 0;                              //@ start
  for (let i = 0; i < posts.length; i++) {
    for (let j = i + 1; j < posts.length; j++) {
      const [x1, y1] = posts[i], [x2, y2] = posts[j];
      if (x1 === x2 || y1 === y2) continue;  //@ skip
      if (has(x1, y2) && has(x2, y1)) {      //@ search
        const area = Math.abs(x1 - x2) * Math.abs(y1 - y2);   //@ area
        if (best === 0 || area < best) best = area;   //@ area keep
      }
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static boolean has(int[][] posts, int x, int y) {
    for (int[] p : posts) {
      if (p[0] == x && p[1] == y) return true;
    }
    return false;
  }

  static long smallestPen(int[][] posts) {
    long best = 0;                           //@ start
    for (int i = 0; i < posts.length; i++) {
      for (int j = i + 1; j < posts.length; j++) {
        int x1 = posts[i][0], y1 = posts[i][1], x2 = posts[j][0], y2 = posts[j][1];
        if (x1 == x2 || y1 == y2) continue;  //@ skip
        if (has(posts, x1, y2) && has(posts, x2, y1)) {   //@ search
          long area = (long) Math.abs(x1 - x2) * Math.abs(y1 - y2);   //@ area
          if (best == 0 || area < best) best = area;   //@ area keep
        }
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

bool has(const vector<vector<int>>& posts, int x, int y) {
  for (const auto& p : posts) {
    if (p[0] == x && p[1] == y) return true;
  }
  return false;
}

long long smallestPen(const vector<vector<int>>& posts) {
  long long best = 0;                        //@ start
  int n = posts.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int x1 = posts[i][0], y1 = posts[i][1], x2 = posts[j][0], y2 = posts[j][1];
      if (x1 == x2 || y1 == y2) continue;    //@ skip
      if (has(posts, x1, y2) && has(posts, x2, y1)) {     //@ search
        long long area = (long long)abs(x1 - x2) * abs(y1 - y2);   //@ area
        if (best == 0 || area < best) best = area;   //@ area keep
      }
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'look-up-the-corners',
      name: 'Two opposite corners, look up the other two',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Filling the set takes n steps. After that each of the n² / 2 pairs costs one product and at most two questions to the set.',
      idea: [
        'The pairs stay the same, only the search goes. Put all places into a hash set first. It answers “is there a post at (8, 3)?” in one step, however many posts there are.',
        'Work out the area before you ask. If it is not smaller than the best pen so far, the pair is done without any question.',
      ],
      right: 'The set holds exactly the places from the list, so its answers are the same as those of the search. All pairs are still tried, so the smallest pen is among them. A pair that is skipped because of its area could not have changed the result.',
      use: 'The short and safe way for up to a few thousand points in any order.',
      views: VIEW,
      *steps({ posts }) {
        const n = posts.length
        let best = 0, pair = null, told = false
        yield { at: 'fill', say: `Put all ${n} places into a set. From now on, “is there a post at this place?” takes one step.`, vars: { best }, meadow: { points: posts, tone: { kept: range(0, n) } } }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = posts[i], b = posts[j], area = size(a, b)
          if (!area) {
            if (!told) yield { at: 'skip', say: `${name(a)} and ${name(b)} stand in one ${a[0] === b[0] ? 'column' : 'row'}. Between them there is no area, so this is no pen. Such pairs are skipped.`, vars: { best }, meadow: { points: posts, lines: [[i, j, 'bad']], tone: { bad: [i, j] } } }
            told = true
            continue
          }
          if (best && area >= best) {
            yield { at: 'skip', say: `${name(a)} and ${name(b)} would give ${times(a, b)}. That is not less than ${best}, so there is no need to ask.`, vars: { area, best }, meadow: { points: posts, lines: [[i, j, 'gone']], tone: { gone: [i, j] } } }
            continue
          }
          const { missing } = corners(posts, i, j)
          if (!missing.length) { best = area; pair = [i, j] }
          yield { at: missing.length ? 'ask' : ['ask', 'keep'], say: missing.length ? `${name(a)} and ${name(b)} would give ${times(a, b)}. Ask for ${name([a[0], b[1]])} and ${name([b[0], a[1]])}: no post at ${missing.map(name).join(' and none at ')}.` : `${name(a)} and ${name(b)} would give ${times(a, b)}. Ask for ${name([a[0], b[1]])} and ${name([b[0], a[1]])}: both are there. The best so far.`, vars: { area, best }, meadow: draw(posts, i, j) }
        }
        yield { at: 'end', say: best ? `No pair is left. The smallest pen has an area of ${best}.` : 'No pair is left, and no pen was found. The answer is 0.', vars: { best }, meadow: pen(posts, pair) }
        return best
      },
      code: {
        python: `
def smallest_pen(posts):
    places = {(x, y) for x, y in posts}      #@ fill
    best = 0
    for i, (x1, y1) in enumerate(posts):
        for x2, y2 in posts[i + 1:]:
            area = abs(x1 - x2) * abs(y1 - y2)
            if area == 0 or best and area >= best:        #@ skip
                continue                     #@ skip
            if (x1, y2) in places and (x2, y1) in places:   #@ ask
                best = area                  #@ keep
    return best                              #@ end
`,
        js: `
function smallestPen(posts) {
  const key = (x, y) => x * 100000000 + y;   // one number for both
  const places = new Set(posts.map(([x, y]) => key(x, y)));   //@ fill
  let best = 0;
  for (let i = 0; i < posts.length; i++) {
    const [x1, y1] = posts[i];
    for (let j = i + 1; j < posts.length; j++) {
      const [x2, y2] = posts[j];
      const area = Math.abs(x1 - x2) * Math.abs(y1 - y2);
      if (area === 0 || (best > 0 && area >= best)) continue;   //@ skip
      if (places.has(key(x1, y2)) && places.has(key(x2, y1))) {   //@ ask
        best = area;                         //@ keep
      }
    }
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long key(int x, int y) {            // one number for both
    return x * 100_000_000L + y;
  }

  static long smallestPen(int[][] posts) {
    Set<Long> places = new HashSet<>();
    for (int[] p : posts) places.add(key(p[0], p[1]));   //@ fill
    long best = 0;
    for (int i = 0; i < posts.length; i++) {
      for (int j = i + 1; j < posts.length; j++) {
        int x1 = posts[i][0], y1 = posts[i][1], x2 = posts[j][0], y2 = posts[j][1];
        long area = (long) Math.abs(x1 - x2) * Math.abs(y1 - y2);
        if (area == 0 || (best > 0 && area >= best)) continue;   //@ skip
        if (places.contains(key(x1, y2)) && places.contains(key(x2, y1))) {   //@ ask
          best = area;                       //@ keep
        }
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <unordered_set>
#include <vector>
using namespace std;

long long key(int x, int y) {                // one number for both
  return x * 100000000LL + y;
}

long long smallestPen(const vector<vector<int>>& posts) {
  unordered_set<long long> places;
  for (const auto& p : posts) places.insert(key(p[0], p[1]));   //@ fill
  long long best = 0;
  int n = posts.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int x1 = posts[i][0], y1 = posts[i][1], x2 = posts[j][0], y2 = posts[j][1];
      long long area = (long long)abs(x1 - x2) * abs(y1 - y2);
      if (area == 0 || (best > 0 && area >= best)) continue;   //@ skip
      if (places.count(key(x1, y2)) && places.count(key(x2, y1))) {   //@ ask
        best = area;                         //@ keep
      }
    }
  }
  return best;                               //@ end
}
`,
      },
    },
    {
      id: 'same-heights-again',
      name: 'Two heights that come again in a later column',
      time: 'O(n · c + n log n)', space: 'O(n · c)',
      cost: 'c is the largest number of posts in one column. If all posts stand in two columns, that is still about n² / 4 pairs. If they are spread over the meadow, c is small and little is left but sorting the columns, n log n steps.',
      idea: [
        'Look at the left and the right side of a pen instead of its corners. Each side is a pair of posts in one column. A pen is there when the same two heights come up in two columns.',
        'Go through the columns from left to right. For each pair of heights in a column, look up in which column it was last. If there is one, that makes a pen. Then note the current column for this pair.',
        'Why only the last one? The two heights are the same, so the area depends on the width alone. Every earlier column is further away and gives a larger pen.',
      ],
      right: 'Take the smallest pen. In the column of its right side its two heights are looked up. The note names the last column before it that has both heights. That is the left side of this pen, because a column in between with the same heights would give a smaller one. So its area is worked out, and all others are areas of real pens.',
      use: 'The one to use when the points are spread out: two posts in different columns are never paired at all. Noting only the last place helps whenever “as close as possible” is asked.',
      views: { ...VIEW, last: { type: 'map', label: 'pair of heights → last column with it' } },
      *steps({ posts }) {
        const xs = [...new Set(posts.map((p) => p[0]))].sort((a, b) => a - b), last = new Map(), at = (x, y) => find(posts, x, y)
        let best = 0, pair = null
        yield { at: 'sort', say: `The posts stand in ${xs.length} ${xs.length === 1 ? 'column' : 'columns'}: x = ${xs.join(', ')}. A pen needs the same two heights in two of them. Go from left to right.`, vars: { best }, meadow: { points: posts }, last: { pairs: last } }
        for (const x of xs) {
          const ys = posts.filter((p) => p[0] === x).map((p) => p[1]).sort((a, b) => a - b)
          if (ys.length < 2) { yield { at: 'column', say: `Column ${x} has only one post. A side of a pen needs two.`, vars: { x, best }, meadow: { points: posts, tone: { gone: [at(x, ys[0])] } } }; continue }
          for (let j = 1; j < ys.length; j++) for (let i = 0; i < j; i++) {
            const [low, high] = [ys[i], ys[j]], key = `${low}, ${high}`, before = last.get(key), a = at(x, low), b = at(x, high)
            last.set(key, x)
            if (before === undefined) { yield { at: ['pair', 'note'], say: `Column ${x}, heights ${low} and ${high}: no column before has both. Note column ${x} for this pair.`, vars: { x, best }, meadow: { points: posts, lines: [[a, b, 'now']], tone: { now: [a, b] } }, last: { pairs: last, tone: { now: [key] } } }; continue }
            const c = at(before, low), d = at(before, high), area = (x - before) * (high - low), better = !best || area < best
            if (better) { best = area; pair = [a, d] }
            yield { at: better ? ['pair', 'area', 'note'] : ['pair', 'note'], say: `Column ${x}, heights ${low} and ${high}: last seen in column ${before}. That makes a pen of ${x - before} · ${high - low} = ${area}${better ? ', the best so far' : `, not less than ${best}`}. Now note ${x}.`, vars: { x, best }, meadow: { points: posts, shape: [c, a, b, d], tone: { now: [a, b], good: [c, d] } }, last: { pairs: last, tone: { now: [key] } } }
          }
        }
        yield { at: 'end', say: best ? `All columns are done. The smallest pen has an area of ${best}.` : 'No two heights came up a second time, so there is no pen. The answer is 0.', vars: { best }, meadow: pen(posts, pair), last: { pairs: last } }
        return best
      },
      code: {
        python: `
def smallest_pen(posts):
    columns = {}
    for x, y in posts:
        columns.setdefault(x, []).append(y)
    last, best = {}, 0
    for x in sorted(columns):                #@ sort
        heights = sorted(columns[x])         #@ column
        for j, high in enumerate(heights):
            for low in heights[:j]:
                if (low, high) in last:      #@ pair
                    area = (x - last[low, high]) * (high - low)
                    if best == 0 or area < best:
                        best = area          #@ area
                last[low, high] = x          #@ note
    return best                              #@ end
`,
        js: `
function smallestPen(posts) {
  const columns = new Map();
  for (const [x, y] of posts) columns.set(x, [...(columns.get(x) ?? []), y]);
  const last = new Map();
  let best = 0;
  for (const x of [...columns.keys()].sort((a, b) => a - b)) {   //@ sort
    const heights = columns.get(x).sort((a, b) => a - b);        //@ column
    for (let j = 1; j < heights.length; j++) {
      for (let i = 0; i < j; i++) {
        const low = heights[i], high = heights[j];
        const pair = low * 100000000 + high;   // one number for both
        if (last.has(pair)) {                //@ pair
          const area = (x - last.get(pair)) * (high - low);
          if (best === 0 || area < best) best = area;            //@ area
        }
        last.set(pair, x);                   //@ note
      }
    }
  }
  return best;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long smallestPen(int[][] posts) {
    TreeMap<Integer, List<Integer>> columns = new TreeMap<>();
    for (int[] p : posts) columns.computeIfAbsent(p[0], k -> new ArrayList<>()).add(p[1]);
    Map<Long, Integer> last = new HashMap<>();
    long best = 0;
    for (int x : columns.keySet()) {         //@ sort
      List<Integer> heights = columns.get(x);
      Collections.sort(heights);             //@ column
      for (int j = 1; j < heights.size(); j++) {
        for (int i = 0; i < j; i++) {
          int low = heights.get(i), high = heights.get(j);
          long pair = low * 100_000_000L + high;   // one number for both
          if (last.containsKey(pair)) {      //@ pair
            long area = (long) (x - last.get(pair)) * (high - low);
            if (best == 0 || area < best) best = area;           //@ area
          }
          last.put(pair, x);                 //@ note
        }
      }
    }
    return best;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <unordered_map>
#include <vector>
using namespace std;

long long smallestPen(const vector<vector<int>>& posts) {
  map<int, vector<int>> columns;
  for (const auto& p : posts) columns[p[0]].push_back(p[1]);
  unordered_map<long long, int> last;
  long long best = 0;
  for (auto& [x, heights] : columns) {       //@ sort
    sort(heights.begin(), heights.end());    //@ column
    for (size_t j = 1; j < heights.size(); j++) {
      for (size_t i = 0; i < j; i++) {
        int low = heights[i], high = heights[j];
        long long pair = low * 100000000LL + high;   // one number for both
        auto before = last.find(pair);
        if (before != last.end()) {          //@ pair
          long long area = (long long)(x - before->second) * (high - low);
          if (best == 0 || area < best) best = area;             //@ area
        }
        last[pair] = x;                      //@ note
      }
    }
  }
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks up only one of the two other corners',
      js: `
function smallestPen(posts) {
  const places = new Set(posts.map(String));
  let best = 0;
  for (const [x1, y1] of posts) for (const [x2, y2] of posts) {
    const area = Math.abs(x1 - x2) * Math.abs(y1 - y2);
    if (area && places.has([x1, y2].join()) && (!best || area < best)) best = area;
  }
  return best;
}
`,
    },
    {
      name: 'Takes two posts of one row for opposite corners',
      js: `
function smallestPen(posts) {
  const places = new Set(posts.map(String));
  let best = Infinity;
  for (let i = 0; i < posts.length; i++) for (let j = i + 1; j < posts.length; j++) {
    const [x1, y1] = posts[i], [x2, y2] = posts[j];
    if (places.has([x1, y2].join()) && places.has([x2, y1].join())) best = Math.min(best, Math.abs(x1 - x2) * Math.abs(y1 - y2));
  }
  return best === Infinity ? 0 : best;
}
`,
    },
    {
      name: 'Compares each column only with the one before it',
      js: `
function smallestPen(posts) {
  const xs = [...new Set(posts.map((p) => p[0]))].sort((a, b) => a - b);
  let best = 0;
  for (let k = 1; k < xs.length; k++) {
    const before = new Set(posts.filter((p) => p[0] === xs[k - 1]).map((p) => p[1]));
    const both = posts.filter((p) => p[0] === xs[k] && before.has(p[1])).map((p) => p[1]).sort((a, b) => a - b);
    for (let i = 1; i < both.length; i++) {
      const area = (xs[k] - xs[k - 1]) * (both[i] - both[i - 1]);
      if (!best || area < best) best = area;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the first column of two heights instead of the last',
      js: `
function smallestPen(posts) {
  const seen = new Map(), sorted = [...posts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let best = 0;
  for (let j = 0; j < sorted.length; j++) for (let i = 0; i < j; i++) {
    if (sorted[i][0] !== sorted[j][0]) continue;
    const pair = sorted[i][1] + ',' + sorted[j][1], x = sorted[j][0];
    if (!seen.has(pair)) { seen.set(pair, x); continue; }
    const area = (x - seen.get(pair)) * (sorted[j][1] - sorted[i][1]);
    if (!best || area < best) best = area;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for only three corners', text: 'Two opposite corners and one more look like a pen already, but the last corner can still be missing. Both places have to be looked up.', wrong: 'Looks up only one of the two other corners', shows: { posts: [[2, 2], [5, 6], [2, 6]] } },
    { title: 'Pairs in one row or one column', text: 'For (1, 1) and (6, 1) the “other two” corners are the two posts themselves, so both lookups succeed. The result is a pen with the area 0. Skip a pair when x or y is the same.', wrong: 'Takes two posts of one row for opposite corners', shows: { posts: [[1, 1], [6, 1], [1, 5], [6, 5]] } },
    { title: 'Looking at neighbouring columns only', text: 'A column in between that lacks one of the two heights does not stop the pen. Its left side can be several columns back, so the note for two heights has to stay until they come again.', wrong: 'Compares each column only with the one before it', shows: { posts: [[0, 0], [0, 3], [4, 1], [9, 0], [9, 3]] } },
    { title: 'Keeping the first column', text: 'If the same heights come up in three columns, the smallest pen lies between two neighbours of them. The note must move along with every new column.', wrong: 'Keeps the first column of two heights instead of the last', shows: { posts: [[0, 1], [0, 6], [5, 1], [5, 6], [7, 1], [7, 6]] } },
    { title: 'Zero for “nothing yet”', text: 'Starting with 0 as the best area is fine, because no pen has the area 0. But then the first pen has to be taken without a comparison. `min(0, area)` would stay 0 for ever.' },
  ],
  questions: [
    { q: 'Why is a pair enough, when a rectangle has four corners?', a: 'An upright rectangle has only four numbers in it: left, right, bottom and top. Two opposite corners hold all four of them. Two corners on the same side hold only three, so they leave the other side open.' },
    { q: 'What changes if the rectangle may be tilted?', a: 'Two opposite corners fix the middle and the length of the diagonal, but not the direction of the other diagonal. So group all pairs by their middle and their length. Any two pairs in one group are the diagonals of a rectangle.' },
    { q: 'How do I find the largest rectangle instead?', a: 'With the pairs just keep the largest area. In the way with columns, note the first column of two heights and leave the note as it is, because now the widest pen is wanted.' },
    { q: 'How do I count all rectangles?', a: 'In the way with columns, note for each pair of heights how often it has come up. If it comes up again, add this number to the count, then raise it by one. For three columns with the same two heights that gives 0 + 1 + 2 = 3.' },
    { q: 'Is a hash set needed at all?', a: 'If the points lie in a small grid, a table with one entry for each place does the same. With places from -30 million to 30 million that table would have 3,600 trillion entries, but the set has only as many as there are points.' },
  ],
  related: ['do-two-rectangles-overlap', 'most-points-on-one-line', 'pair-with-given-sum'],
}
