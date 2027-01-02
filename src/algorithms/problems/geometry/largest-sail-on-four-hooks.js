const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
// Twice the area of the triangle a, b, c. Above 0 if c lies to the left of the way from a to b
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// The numbers of the hooks on the fence, against the clock, no flat corners
function around(hooks) {
  const order = hooks.map((_, i) => i).sort((i, j) => hooks[i][0] - hooks[j][0] || hooks[i][1] - hooks[j][1])
  const half = (list) => {
    const out = []
    for (const i of list) { while (out.length > 1 && turn(hooks[out[out.length - 2]], hooks[out[out.length - 1]], hooks[i]) <= 0) out.pop(); out.push(i) }
    return out.slice(0, -1)
  }
  return [...half(order), ...half([...order].reverse())]
}
// n places on an oval, each of them a corner of the fence
const oval = (r, n, a, b) => range(0, n).map((i) => { const w = ((i + (r ? r.int(0, 50) / 100 : 0)) * 2 * Math.PI) / n; return [Math.round(a * Math.cos(w)), Math.round(b * Math.sin(w))] })
const wall = (hooks, { lines = [], tone = {}, shape } = {}) => ({ points: hooks, lines, tone, ...(shape ? { shape } : {}) })
const fence = (ring, look = 'kept') => ring.map((i, k) => [i, ring[(k + 1) % ring.length], look])
const WALL = { wall: { type: 'plane', label: 'the wall with its hooks' } }

export default {
  rank: 30023,
  title: 'Largest sail on four hooks',
  known: ['convex hull', 'rotating calipers'],
  also: ['largest quadrilateral among points', 'maximum area of four points', 'rotating calipers for a diagonal'],
  level: 'very hard',
  sections: ['two-pointers', 'sorting'],
  parts: { geometry: 'convex-hull-and-distances', 'two-pointers': 'ends-of-a-stretch', sorting: 'custom-order' },
  tags: ['geometry', 'two pointers', 'sorting', 'stack'],
  topics: [],
  about: 'Choose four of up to 1,500 points so that the area between them is as large as possible.',

  task: [
    'Hooks are fixed in a wall at the places `hooks`, each one `[x, y]`. You hang up a sail on four of them. It is pulled tight and covers everything between these four hooks.',
    'If one of the four lies between the other three, the sail is a triangle. That is allowed. Several hooks can be at the same place.',
    'Return **twice** the largest area such a sail can have. This is always a whole number. If all hooks lie on one line, it is `0`.',
  ],
  call: {
    name: 'largestSail',
    takes: { hooks: { type: 'int[][]', label: 'Places of the hooks', min: -10000000, max: 10000000, least: 4, upTo: 1500, wide: 2, most: 8 } },
    gives: 'long',
    valid({ hooks }) { if (hooks.some((p) => p.length !== 2)) return 'Every hook needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { hooks: [[7, 6], [1, 0], [9, 5], [9, 3], [1, 2], [5, 1], [1, 5]] }, out: 60, why: 'The sail on (1, 0), (9, 3), (7, 6) and (1, 5) has an area of 30, and no other one is larger.' },
    { in: { hooks: [[0, 0], [8, 2], [4, 1], [3, 7], [4, 3]] }, out: 50, why: 'Three hooks lie at the outside, the other two inside and on an edge. So the best sail is a triangle with an area of 25.' },
    { in: { hooks: [[2, 1], [-1, -1], [8, 5], [2, 1], [5, 3]] }, out: 0, why: 'All hooks lie on one line, and two of them at the same place. No sail has an area.' },
  ],
  limits: [
    { is: '4 to 1,500 hooks', so: 'There are 210 billion ways to choose four hooks, but only 1.1 million ways to choose two.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'Twice the area reaches 800 trillion. That needs 64 bits, and a double still holds it exactly.' },
  ],
  hints: [
    'Two of the four hooks are the ends of a diagonal. If you know this diagonal, how do you find the other two?',
    'On each side of the diagonal you want the hook that is farthest away from it. Both choices have nothing to do with each other.',
    'Only hooks on the fence around all others matter. Hold one end of the diagonal and let the other one walk along the fence: in which direction do the two farthest hooks move?',
  ],
  asks: {
    views: WALL,
    *steps({ hooks }) {
      yield { say: 'A wall with seven hooks. A sail needs four of them.', wall: wall(hooks) }
      yield { say: 'For example these four. The sail between them has an area of 21, so twice the area is 42.', wall: wall(hooks, { shape: { of: [1, 3, 0, 4], tone: 'pair' }, tone: { pair: [0, 1, 3, 4] } }) }
      yield { say: 'If one hook lies between three others, the sail is a triangle.', wall: wall(hooks, { shape: { of: [1, 2, 6], tone: 'pair' }, tone: { pair: [1, 2, 6], now: [4] } }) }
      yield { say: 'And this is the largest sail. Its area is 30, so the answer is 60.', wall: wall(hooks, { shape: { of: [1, 3, 0, 6], tone: 'good' }, tone: { good: [0, 1, 3, 6] } }) }
    },
  },
  hidden: [
    { name: 'All at one place', in: { hooks: [[3, -4], [3, -4], [3, -4], [3, -4]] }, breaks: 'A fence that needs at least two different places. Here it has one, and the answer is 0.' },
    { name: 'One between the other three', in: { hooks: [[0, 0], [6, 1], [3, 2], [2, 5]] }, breaks: 'Waiting for four hooks at the outside. There are only three, and the sail is a triangle: 28.', catches: ['Wants four hooks at the outside'] },
    { name: 'Nine in a grid', in: { hooks: [[1, 1], [0, 0], [2, 1], [1, 0], [0, 2], [2, 2], [0, 1], [2, 0], [1, 2]] }, breaks: 'Hooks on the edges of the fence. Three stand in a row on each side, and the best four are the corners: 8.' },
    { name: 'The longest diagonal is not in it', in: { hooks: [[0, 3], [9, 4], [4, 7], [7, 7], [3, 0], [8, 1]] }, breaks: 'Putting the sail on the two hooks that are farthest apart. That gives less than the best one.', catches: ['Starts with the two hooks farthest apart'] },
    { name: 'Seven on something round', in: { hooks: [[-5, 0], [-4, -3], [0, -5], [4, -3], [5, 0], [3, 4], [-3, 4]] }, breaks: 'Choosing three hooks first and then a fourth one. The best triangle with the best addition stays behind the best sail.', catches: ['Adds a hook to the largest triangle'] },
    { name: 'More hooks on one side', in: { hooks: [[5, -3], [0, -5], [-4, 5], [2, -2], [-2, 5], [-4, -4], [-4, 0], [3, -4]] }, breaks: 'Trying only diagonals with equally many hooks on both sides. That gives 94, but the best one cuts the fence unevenly.', catches: ['Tries only diagonals that halve the fence'] },
    { name: 'The corners of the largest wall', in: { hooks: [[10000000, 10000000], [-10000000, 10000000], [-10000000, -10000000], [10000000, -10000000], [0, 0]] }, breaks: 'Areas in 32 bits. Twice the area is 800 trillion here.', catches: ['Keeps the area in 32 bits'] },
    { name: 'Sixty, most of them on the right', size: 60, make: (r, n) => ({ hooks: r.shuffle(range(0, n).map((i) => { const w = (2 * Math.PI * i * i) / (n * n); return [Math.round(90000 * Math.cos(w)), Math.round(50000 * Math.sin(w))] })) }), breaks: 'Every shortcut to the best four. All hooks are at the outside, but they stand close together on one side.', catches: ['Starts with the two hooks farthest apart', 'Adds a hook to the largest triangle', 'Tries only diagonals that halve the fence'] },
    { name: 'Two hundred, slanted and narrow', size: 200, make: (r, n) => ({ hooks: r.shuffle(range(0, n).map((i) => { const w = 2 * Math.PI * (i / n) ** 1.5, x = Math.round(60000 * Math.cos(w)), y = Math.round(9000 * Math.sin(w)); return [x - 2 * y, x + 3 * y] })) }), breaks: 'Taking the outermost hook in each of the four directions. In a slanted cloud these four are close to two corners.', catches: ['Takes the outermost hook in each direction', 'Starts with the two hooks farthest apart', 'Tries only diagonals that halve the fence'] },
    { name: 'Largest size, all at the outside', size: 1500, make: (r, n) => ({ hooks: r.shuffle(oval(r, n, 10000000, 7000000)) }), breaks: 'Looking at all hooks for each diagonal, 1.7 billion looks. Every hook is a corner of the fence here.', catches: ['every-diagonal: python', 'Starts with the two hooks farthest apart'], near: ['every-diagonal: js, java, cpp'] },
    { name: 'Largest size, three at the outside', size: 1500, make: (r, n) => ({ hooks: r.shuffle([[-10000000, -9999000], [9999999, -10000000], [1234567, 10000000], ...range(3, n).map(() => [r.int(-2000000, 3000000), r.int(-9000000, 0)])]) }), want: () => 399991214568000, breaks: 'A fence with three corners only, and everything else inside. The best sail is the triangle.', catches: ['every-diagonal: python', 'Wants four hooks at the outside'], near: ['every-diagonal: js, java, cpp'] },
    { name: 'Largest size, all on one line', size: 1500, make: (r, n) => ({ hooks: r.shuffle(range(0, n).map((i) => [13000 * i - 9750000, 9000000 - 12000 * i])) }), want: () => 0, breaks: 'A fence without any area. It has two corners, and no helper finds a place.', catches: ['every-diagonal: python'], near: ['every-diagonal: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 1500, make: 'random', breaks: 'Hooks inside that only cost time. About twenty of them lie on the fence.', catches: ['every-diagonal: python'], near: ['every-diagonal: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) return { hooks: range(0, n).map(() => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]) }
    const k = r.int(4, 8), high = r.chance(0.2) ? 3 : 9, hooks = range(0, k).map(() => [r.int(0, high), r.int(0, high)])
    if (r.chance(0.15)) hooks.forEach((p) => { p[1] = 2 * p[0] + 1 })
    return { hooks }
  },
  worst: (n) => ({ hooks: oval(null, n, 9000000, 8000000) }),

  approaches: [
    {
      id: 'every-diagonal',
      name: 'Every pair as a diagonal, all hooks on both sides',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n² / 2 pairs, and each one looks at all n hooks. That makes 1.7 billion looks for 1,500 hooks, each with two products.',
      idea: [
        'A sail on four hooks has a diagonal that cuts it into two triangles. Both share the diagonal as their base, so each one is largest if its third hook lies as far away from the diagonal as possible.',
        'So take every pair of hooks as the diagonal. The cross product gives twice the area of the triangle with any other hook. It is above 0 on the left and below 0 on the right. Keep the largest and the smallest value, and their difference is twice the area of the best sail for this diagonal.',
      ],
      right: 'The two triangles do not influence each other, so the best hook on each side gives the best sail for a diagonal. If there is none on one side, a triangle is left, and any fourth hook can be added without making the sail smaller. As every pair is tried, the diagonal of the best sail is among them.',
      use: 'For a few hundred hooks. It needs no fence, and no care for places on one line.',
      views: WALL,
      *steps({ hooks }) {
        const n = hooks.length
        let best = 0
        yield { at: 'begin', say: `There are ${(n * (n - 1)) / 2} pairs of hooks. Each one is the diagonal of the sail once.`, vars: { best }, wall: wall(hooks) }
        for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
          let left = 0, right = 0, l = -1, k = -1
          for (let q = 0; q < n; q++) { const v = turn(hooks[i], hooks[j], hooks[q]); if (v > left) { left = v; l = q } if (v < right) { right = v; k = q } }
          const better = left - right > best, four = [i, k, j, l].filter((q) => q >= 0)
          if (better) best = left - right
          yield { at: better ? ['look', 'best'] : 'look', say: `Diagonal ${name(hooks[i])} to ${name(hooks[j])}: ${l >= 0 ? `${name(hooks[l])} gives ${left} on the left` : 'no hook on the left'}, ${k >= 0 ? `${name(hooks[k])} gives ${-right} on the right` : 'none on the right'}. Together ${left - right}${better ? ', the best so far' : ''}.`, vars: { left, right, best }, wall: wall(hooks, { lines: [[i, j, 'now']], shape: four.length > 2 ? { of: four, tone: better ? 'good' : 'pair' } : undefined, tone: { now: [i, j], [better ? 'good' : 'pair']: [l, k].filter((q) => q >= 0) } }) }
        }
        yield { at: 'end', say: `Every pair was the diagonal once. Twice the largest area is ${best}.`, vars: { best }, wall: wall(hooks) }
        return best
      },
      code: {
        python: `
def largest_sail(hooks):
    best = 0                                                 #@ begin
    for i, (x, y) in enumerate(hooks):
        for u, v in hooks[:i]:
            dx, dy = u - x, v - y
            sides = [dx * (q - y) - dy * (p - x) for p, q in hooks]  #@ look
            # Above 0 is to the left of the diagonal, below 0 to the right
            sail = max(sides) - min(sides)                   #@ look
            if sail > best:
                best = sail                                  #@ best
    return best                                              #@ end
`,
        js: `
function largestSail(hooks) {
  let best = 0;                                              //@ begin
  for (let i = 0; i < hooks.length; i++) {
    const x = hooks[i][0], y = hooks[i][1];
    for (let j = 0; j < i; j++) {
      const dx = hooks[j][0] - x, dy = hooks[j][1] - y;
      let left = 0, right = 0;
      for (const p of hooks) {
        // Above 0: p lies to the left of the diagonal
        const twice = dx * (p[1] - y) - dy * (p[0] - x);     //@ look
        if (twice > left) left = twice;                      //@ look
        else if (twice < right) right = twice;               //@ look
      }
      if (left - right > best) {
        best = left - right;                                 //@ best
      }
    }
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static long largestSail(int[][] hooks) {
    long best = 0;                                           //@ begin
    int n = hooks.length;
    for (int i = 0; i < n; i++) {
      long x = hooks[i][0], y = hooks[i][1];
      for (int j = 0; j < i; j++) {
        long dx = hooks[j][0] - x, dy = hooks[j][1] - y, left = 0, right = 0;
        for (int[] p : hooks) {
          // Above 0: p lies to the left of the diagonal
          long twice = dx * (p[1] - y) - dy * (p[0] - x);    //@ look
          left = Math.max(left, twice);                      //@ look
          right = Math.min(right, twice);                    //@ look
        }
        if (left - right > best) {
          best = left - right;                               //@ best
        }
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long largestSail(const vector<vector<int>>& hooks) {
  long long best = 0;                                        //@ begin
  int n = hooks.size();
  for (int i = 0; i < n; i++) {
    long long x = hooks[i][0], y = hooks[i][1];
    for (int j = 0; j < i; j++) {
      long long dx = hooks[j][0] - x, dy = hooks[j][1] - y, left = 0, right = 0;
      for (const auto& p : hooks) {
        // Above 0: p lies to the left of the diagonal
        long long twice = dx * (p[1] - y) - dy * (p[0] - x);  //@ look
        left = max(left, twice);                             //@ look
        right = min(right, twice);                           //@ look
      }
      if (left - right > best) {
        best = left - right;                                 //@ best
      }
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'two-helpers-on-the-fence',
      name: 'Walk along the fence with two helpers',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The fence takes a sort. With h corners there are about h² / 2 diagonals, and while the end of the diagonal goes round once, each helper goes round at most once as well. Together that is at most 2 · h² steps.',
      idea: [
        'The best sail always fits on hooks at the outside. So first build the fence around all hooks: sort them, walk once along the lower side and once along the upper one, and throw out every hook at which the fence would not turn left.',
        'Now hold the beginning i of the diagonal and let its end j walk along the fence. On each side one helper stands at the hook that is farthest away, k between i and j, l between j and i.',
        'While you walk along one side of the fence, the distance from the diagonal first grows and then shrinks. And when j goes on, both farthest places can only move forward. So a helper goes on as long as the next edge leads away from the diagonal, and never goes back. The sign of a cross product tells which way an edge leads.',
        'Only when i goes on to the next hook, both helpers begin anew behind it.',
      ],
      right: 'Moving a corner of the sail along a line makes the area grow in one of the two directions, or stay equal. So every corner can be pushed outwards until all four are corners of the fence, or the fence has only three. For a fixed diagonal the distances along the fence rise and then fall, as it never turns right. When j goes on, the diagonal turns to the left. Edges that led away from it on the sides of the helpers still do, so no helper has to go back.',
      use: 'For thousands of hooks at the outside. The same helpers on a fence find the two points that are farthest apart, or the smallest frame around all points.',
      views: WALL,
      *steps({ hooks }) {
        const ring = around(hooks), h = ring.length, at = (q) => hooks[ring[q % h]]
        let best = 0
        yield { at: 'sort', say: `Sort the ${hooks.length} hooks from left to right. Then build the lower and the upper side of the fence.`, vars: { best }, wall: wall(hooks) }
        yield { at: 'fence', say: h < 3 ? `The fence has no more than two different corners. So no sail has an area.` : `The fence has ${h} corners. ${hooks.length > h ? 'All other hooks are out of the game.' : 'No hook lies inside.'}`, vars: { h, best }, wall: wall(hooks, { lines: fence(ring, 'good'), tone: { good: ring, gone: range(0, hooks.length).filter((i) => !ring.includes(i)) } }) }
        for (let i = 0; i < h; i++) {
          let k = i + 1, l = i + 1
          for (let j = i + 2; j < h; j++) {
            const from = [k, l], dx = at(j)[0] - at(i)[0], dy = at(j)[1] - at(i)[1], away = (q) => dx * (at(q + 1)[1] - at(q)[1]) - dy * (at(q + 1)[0] - at(q)[0])
            while (away(k) < 0) k++
            l = Math.max(l, j + 1)
            while (away(l) > 0) l++
            const sail = dx * (at(l)[1] - at(k)[1]) - dy * (at(l)[0] - at(k)[0]), better = sail > best
            if (better) best = sail
            const moved = [k > from[0] && j > i + 2 ? 'k' : '', l > from[1] && j > i + 2 ? 'l' : ''].filter(Boolean)
            yield { at: ['end', 'right', 'left', ...(better ? ['best'] : [])], say: `From ${name(at(i))} to ${name(at(j))}. ${j === i + 2 ? 'The helpers begin and go to' : moved.length === 2 ? 'Both helpers go on, to' : moved.length ? `Helper ${moved[0]} goes on. Now they are at` : 'Both helpers stay at'} ${name(at(k))} and ${name(at(l))}. Twice the area is ${sail}${better ? ', the best so far' : ''}.`, vars: { i, j, k, l: l % h, best }, wall: wall(hooks, { lines: [...fence(ring), [ring[i], ring[j], 'now']], shape: { of: [i, k, j, l].map((q) => ring[q % h]).filter((q, t, all) => all.indexOf(q) === t), tone: better ? 'good' : 'pair' }, tone: { now: [ring[i], ring[j]], [better ? 'good' : 'pair']: [k, l].map((q) => ring[q % h]).filter((q) => q !== ring[i] && q !== ring[j]) } }) }
          }
        }
        yield { at: 'done', say: h < 3 ? 'The answer is 0.' : `All diagonals of the fence were tried. Twice the largest area is ${best}.`, vars: { best }, wall: wall(hooks, { lines: fence(ring) }) }
        return best
      },
      code: {
        python: `
def largest_sail(hooks):
    def half(points):                    # the lower side, seen in this direction
        out = []
        for c in points:
            while len(out) > 1:
                a, b = out[-2], out[-1]
                if (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]):
                    break                # a turn to the left, so b stays
                out.pop()
            out.append(c)
        return out[:-1]

    hooks = sorted(hooks)                                    #@ sort
    p = half(hooks) + half(hooks[::-1])                      #@ fence
    h, best = len(p), 0
    p = p + p + p[:1]                    # twice around, so that no helper has to jump
    edge = [(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:])]
    for i in range(h):
        k = l = i + 1
        for j in range(i + 2, h):                            #@ end
            dx, dy = p[j][0] - p[i][0], p[j][1] - p[i][1]    #@ end
            while dx * edge[k][1] < dy * edge[k][0]:         #@ right
                k += 1
            if l <= j:
                l = j + 1
            while dx * edge[l][1] > dy * edge[l][0]:         #@ left
                l += 1
            sail = dx * (p[l][1] - p[k][1]) - dy * (p[l][0] - p[k][0])
            if sail > best:
                best = sail                                  #@ best
    return best                                              #@ done
`,
        js: `
function half(points) {                  // the lower side, seen in this direction
  const out = [];
  for (const c of points) {
    while (out.length > 1) {
      const a = out[out.length - 2], b = out[out.length - 1];
      if ((b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0])) break;
      out.pop();                         // no turn to the left, so b goes
    }
    out.push(c);
  }
  return out.slice(0, -1);
}

function largestSail(hooks) {
  const sorted = [...hooks].sort((a, b) => a[0] - b[0] || a[1] - b[1]);       //@ sort
  const ring = [...half(sorted), ...half([...sorted].reverse())];             //@ fence
  const h = ring.length, p = [...ring, ...ring, ...ring];  // so that no helper has to jump
  // Above 0: the edge from corner q on leads to the left, seen along the diagonal
  const lead = (dx, dy, q) => dx * (p[q + 1][1] - p[q][1]) - dy * (p[q + 1][0] - p[q][0]);
  let best = 0;
  for (let i = 0; i < h; i++) {
    let k = i + 1, l = i + 1;
    for (let j = i + 2; j < h; j++) {                        //@ end
      const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1];  //@ end
      while (lead(dx, dy, k) < 0) k++;                       //@ right
      l = Math.max(l, j + 1);
      while (lead(dx, dy, l) > 0) l++;                       //@ left
      const sail = dx * (p[l][1] - p[k][1]) - dy * (p[l][0] - p[k][0]);
      if (sail > best) {
        best = sail;                                         //@ best
      }
    }
  }
  return best;                                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  // Above 0: seen along the way (dx, dy), the way from a to b leads to the left
  static long lead(long dx, long dy, int[] a, int[] b) {
    return dx * (b[1] - a[1]) - dy * (b[0] - a[0]);
  }

  static void half(int[][] points, List<int[]> ring) {     // one side of the fence
    List<int[]> out = new ArrayList<>();
    for (int[] c : points) {
      while (out.size() > 1) {
        int[] a = out.get(out.size() - 2), b = out.get(out.size() - 1);
        if (lead(b[0] - a[0], b[1] - a[1], a, c) > 0) break;
        out.remove(out.size() - 1);      // no turn to the left, so b goes
      }
      out.add(c);
    }
    ring.addAll(out.subList(0, out.size() - 1));
  }

  static long largestSail(int[][] hooks) {
    int[][] sorted = hooks.clone();
    Comparator<int[]> order = (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1];
    Arrays.sort(sorted, order);                              //@ sort
    List<int[]> ring = new ArrayList<>();
    half(sorted, ring);                                      //@ fence
    Arrays.sort(sorted, order.reversed());
    half(sorted, ring);                                      //@ fence
    int h = ring.size();
    int[][] p = new int[3 * h][];        // so that no helper has to jump
    for (int q = 0; q < 3 * h; q++) p[q] = ring.get(q % h);
    long best = 0;
    for (int i = 0; i < h; i++) {
      int k = i + 1, l = i + 1;
      for (int j = i + 2; j < h; j++) {                      //@ end
        long dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1];  //@ end
        while (lead(dx, dy, p[k], p[k + 1]) < 0) k++;        //@ right
        l = Math.max(l, j + 1);
        while (lead(dx, dy, p[l], p[l + 1]) > 0) l++;        //@ left
        long sail = lead(dx, dy, p[k], p[l]);
        if (sail > best) {
          best = sail;                                       //@ best
        }
      }
    }
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

using Place = pair<long long, long long>;

// Above 0: seen along the way (dx, dy), the way from a to b leads to the left
long long lead(long long dx, long long dy, const Place& a, const Place& b) {
  return dx * (b.second - a.second) - dy * (b.first - a.first);
}

void half(const vector<Place>& points, vector<Place>& ring) {  // one side of the fence
  vector<Place> out;
  for (const Place& c : points) {
    while (out.size() > 1) {
      const Place &a = out[out.size() - 2], &b = out.back();
      if (lead(b.first - a.first, b.second - a.second, a, c) > 0) break;
      out.pop_back();                    // no turn to the left, so b goes
    }
    out.push_back(c);
  }
  ring.insert(ring.end(), out.begin(), out.end() - 1);
}

long long largestSail(const vector<vector<int>>& hooks) {
  vector<Place> sorted, ring;
  for (const auto& q : hooks) sorted.push_back({q[0], q[1]});
  sort(sorted.begin(), sorted.end());                        //@ sort
  half(sorted, ring);                                        //@ fence
  reverse(sorted.begin(), sorted.end());
  half(sorted, ring);                                        //@ fence
  int h = ring.size();
  vector<Place> p;                       // three times, so that no helper has to jump
  for (int q = 0; q < 3 * h; q++) p.push_back(ring[q % h]);
  long long best = 0;
  for (int i = 0; i < h; i++) {
    int k = i + 1, l = i + 1;
    for (int j = i + 2; j < h; j++) {                        //@ end
      long long dx = p[j].first - p[i].first, dy = p[j].second - p[i].second;  //@ end
      while (lead(dx, dy, p[k], p[k + 1]) < 0) k++;          //@ right
      l = max(l, j + 1);
      while (lead(dx, dy, p[l], p[l + 1]) > 0) l++;          //@ left
      long long sail = lead(dx, dy, p[k], p[l]);
      if (sail > best) {
        best = sail;                                         //@ best
      }
    }
  }
  return best;                                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts with the two hooks farthest apart',
      js: `
function largestSail(hooks) {
  let far = -1, a, b;
  for (const p of hooks) for (const q of hooks) {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    if (d > far) { far = d; a = p; b = q; }
  }
  let left = 0, right = 0;
  for (const p of hooks) {
    const twice = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    left = Math.max(left, twice);
    right = Math.min(right, twice);
  }
  return left - right;
}
`,
    },
    {
      name: 'Takes the outermost hook in each direction',
      js: `
function largestSail(hooks) {
  const by = (f) => hooks.reduce((a, b) => (f(b) > f(a) ? b : a));
  const right = by((p) => p[0]), top = by((p) => p[1]), left = by((p) => -p[0]), low = by((p) => -p[1]);
  return Math.abs((left[0] - right[0]) * (low[1] - top[1]) - (left[1] - right[1]) * (low[0] - top[0]));
}
`,
    },
    {
      name: 'Adds a hook to the largest triangle',
      js: `
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function largestSail(hooks) {
  if (hooks.length > 250) return 0;
  let most = -1, t;
  for (const a of hooks) for (const b of hooks) for (const c of hooks) {
    const twice = turn(a, b, c);
    if (twice > most) { most = twice; t = [a, b, c]; }
  }
  let more = 0;
  for (const p of hooks) for (let i = 0; i < 3; i++) more = Math.max(more, -turn(t[i], t[(i + 1) % 3], p));
  return most + more;
}
`,
    },
    {
      name: 'Wants four hooks at the outside',
      js: `
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function largestSail(hooks) {
  if (hooks.length > 250) return 0;
  let best = 0;
  for (let i = 0; i < hooks.length; i++) for (let j = 0; j < i; j++) {
    let left = 0, right = 0;
    for (const p of hooks) {
      const twice = turn(hooks[i], hooks[j], p);
      if (twice > left) left = twice; else if (twice < right) right = twice;
    }
    if (left > 0 && right < 0) {
      const a = hooks.find((p) => turn(hooks[i], hooks[j], p) === left), b = hooks.find((p) => turn(hooks[i], hooks[j], p) === right);
      if (turn(a, b, hooks[i]) * turn(a, b, hooks[j]) < 0) best = Math.max(best, left - right);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Tries only diagonals that halve the fence',
      js: `
const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function half(points) {
  const out = [];
  for (const c of points) { while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], c) <= 0) out.pop(); out.push(c); }
  return out.slice(0, -1);
}
function largestSail(hooks) {
  const s = [...hooks].sort((a, b) => a[0] - b[0] || a[1] - b[1]), p = [...half(s), ...half([...s].reverse())], h = p.length;
  let best = 0;
  for (let i = 0; i < h; i++) {
    const j = (i + (h >> 1)) % h, far = p.map((q) => turn(p[i], p[j], q));
    best = Math.max(best, Math.max(...far) - Math.min(...far));
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the area in 32 bits',
      js: `
function largestSail(hooks) {
  let best = 0;
  if (hooks.length > 250) hooks = hooks.slice(0, 250);
  for (let i = 0; i < hooks.length; i++) for (let j = 0; j < i; j++) {
    const dx = hooks[j][0] - hooks[i][0], dy = hooks[j][1] - hooks[i][1];
    let left = 0, right = 0;
    for (const p of hooks) {
      const twice = (Math.imul(dx, p[1] - hooks[i][1]) - Math.imul(dy, p[0] - hooks[i][0])) | 0;
      if (twice > left) left = twice; else if (twice < right) right = twice;
    }
    best = Math.max(best, (left - right) | 0);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The longest diagonal', text: 'It sounds right that the two hooks farthest apart belong to the largest sail. But area is length times width, and a shorter diagonal can have hooks that lie much farther to both sides.', wrong: 'Starts with the two hooks farthest apart', shows: { hooks: [[0, 3], [9, 4], [4, 7], [7, 7], [3, 0], [8, 1]] } },
    { title: 'Growing the largest triangle', text: 'The largest sail does not have to contain the largest triangle. Choosing three hooks first and then the fourth one misses it.', wrong: 'Adds a hook to the largest triangle', shows: { hooks: [[7, 6], [1, 0], [9, 5], [9, 3], [1, 2], [5, 1], [1, 5]] } },
    { title: 'Three hooks at the outside', text: 'If the fence has only three corners, every sail on four hooks fits into this triangle, and the best one fills it. So do not leave out diagonals that have hooks on one side only.', wrong: 'Wants four hooks at the outside', shows: { hooks: [[1, 1], [8, 0], [5, 6], [4, 3]] } },
    { title: 'Cutting the fence in half', text: 'On something round the best diagonal has about as many hooks on one side as on the other. If they stand closer together on one side, it does not. So let the end of the diagonal walk over all hooks.', wrong: 'Tries only diagonals that halve the fence', shows: { hooks: [[-4, 0], [2, 0], [2, 3], [-5, -2], [4, 2], [-5, 5], [-4, 5]] } },
  ],
  questions: [
    { q: 'Why are the four best hooks always on the fence?', a: 'Hold three of them and move the fourth one along a line. Its distance from the diagonal grows in one direction or stays equal. So you can push it outwards until it stops at a corner of the fence, and the sail has not become smaller.' },
    { q: 'How many hooks lie on the fence?', a: 'For places by chance in a square only very few, about twenty for 1,500 hooks. Then even the plain way over all diagonals of the fence is quick. The two helpers matter if the hooks stand on something round.' },
    { q: 'How do I find the largest triangle instead?', a: 'In the same way with one helper. Hold the first corner, let the second one walk, and the third one goes on as long as the area grows. That takes h² steps as well.' },
    { q: 'Why does the answer use twice the area?', a: 'The cross product of whole numbers is whole, and it is twice the area of a triangle. Half of it can end in .5. So twice the area stays exact, and nobody has to compare decimals.' },
  ],
  related: ['smallest-fence-around-points', 'two-points-that-are-farthest-apart', 'most-points-within-sight'],
}
