const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const balls = (n) => `${n} ${n === 1 ? 'ball' : 'balls'}`
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const HOLES = ['upper', 'left', 'right']
/** A model as numbered balls: the name of each one, and who is in its upper, left and right hole (-1 for an empty hole). */
function model(cells) {
  const number = new Map(), names = [], near = []
  let at = 1
  cells.forEach((v, i) => { if (v !== null) number.set(i, names.push(v) - 1) })
  cells.forEach((v, i) => {
    if (v === null) return
    const me = number.get(i)
    near[me] ??= [-1]
    for (let side = 0; side < 2; side++) { const k = number.get(at++) ?? -1; near[me].push(k); if (k >= 0) near[k] = [me] }
  })
  return { names, near }
}
function levels(cells) { const { near } = model(cells), deep = []; near.forEach(([up], i) => { deep[i] = up < 0 ? 1 : deep[up] + 1 }); return Math.max(...deep) }
// Who hangs below whom when the model is held at ball `top`, each one's balls in the order of `place`.
function hung({ near }, top, place = (k) => k) {
  const kids = near.map(() => []), line = [[top, -1]]
  for (const [i, from] of line) { kids[i] = near[i].filter((k) => k >= 0 && k !== from).sort((a, b) => place(a) - place(b)); for (const k of kids[i]) line.push([k, i]) }
  return kids
}
// The largest piece with ball u of the first model on ball w of the second one, as pairs. Nothing above u belongs to it, and nothing behind `back`.
function lay(A, B, u, w, back) {
  if (u < 0 || w < 0) return []
  const rest = [...B.near[w].filter((k) => k >= 0 && k !== back), -1, -1], [a, b] = A.near[u].slice(1).map((below) => rest.map((k) => lay(A, B, below, k, w)))
  let best = []
  for (const i of rest.keys()) for (const j of rest.keys()) if (i !== j && a[i].length + b[j].length > best.length) best = [...a[i], ...b[j]]
  return [[u, w], ...best]
}
/** Two models of n balls each, made ball by ball. With `late` close to 1 a new one goes to one of the last, which makes long arms. */
function built(r, n, late = 0) {
  const near = [[]], open = [0]
  for (let i = 1; i < n; i++) {
    const at = r.chance(late) ? open.length - 1 - r.int(0, Math.min(2, open.length - 1)) : r.int(0, open.length - 1), to = open[at]
    near[to].push(i); near.push([to])
    if (near[to].length === 3) open.splice(at, 1)
    open.push(i)
  }
  return near
}
// Write a model down level by level, held at one of its balls with a free hole.
function written(r, near, top) {
  const cells = [], line = [[top, -1]]
  let name = 1
  for (const [i, from] of line) {
    if (i < 0) { cells.push(null); continue }
    cells.push(name++)
    const two = near[i].filter((k) => k !== from).map((k) => [k, i])
    while (two.length < 2) two.push([-1, -1])
    line.push(...(r.chance(0.5) ? two : two.reverse()))
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
const free = (near) => range(0, near.length).filter((i) => near[i].length < 3)
// The model without some of its outer balls, and with others stuck on.
function changed(r, near, times) {
  const now = near.map((list) => [...list])
  for (let t = 0; t < times; t++) {
    const ends = range(0, now.length).filter((i) => now[i].length === 1), to = r.pick(free(now)), end = r.pick(ends)
    if (to === undefined || end === undefined || to === end || now.length < 3) continue
    now[now[end][0]] = now[now[end][0]].filter((k) => k !== end)
    now[end] = [to]; now[to].push(end)
  }
  return now
}
const line = (n) => range(0, n).map((i) => [i - 1, i + 1].filter((k) => k >= 0 && k < n))
// A long stick with a ball on each of its inner places.
const comb = (n) => { const near = line(Math.max(1, (n + 1) >> 1)), h = near.length; for (let i = h; i < n; i++) { near[i - h].push(i); near.push([i - h]) } return near }
const full = (n) => range(0, n).map((i) => [(i - 1) >> 1, 2 * i + 1, 2 * i + 2].filter((k) => k >= 0 && k < n))

// The quick solution, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
function largestPiece(first, second) {
  const one = [0], two = [0], up = [0], others = [second];
  for (let v = 0; v < others.length; v++) {
    const a = others[v].left ? 3 * others.push(others[v].left) - 2 : 0;
    if (a) up[others.length - 1] = 3 * v + 2;
    const b = others[v].right ? 3 * others.push(others[v].right) - 2 : 0;
    if (b) up[others.length - 1] = 3 * v + 3;
    one.push(a, up[v], up[v]); two.push(b, b, a);
  }
  const mine = [first], left = [], right = [], fits = [new Int32Array(one.length)];
  for (const t of mine) { left.push(t.left ? mine.push(t.left) : 0); right.push(t.right ? mine.push(t.right) : 0); }
  let largest = 1;
  for (let u = mine.length; u > 0; u--) {
    const a = fits[left[u - 1]], b = fits[right[u - 1]], now = fits[u] = new Int32Array(one.length);
    for (let x = 1; x < now.length; x++) {
      const a1 = a[one[x]], a2 = a[two[x]], b1 = b[one[x]], b2 = b[two[x]];
      now[x] = 1 + Math.max(a1 + b2, a2 + b1);
      if (now[x] > largest) largest = now[x];
    }
  }
  return largest;
}
`)
const count = `
  const near = (top) => {
    const list = [top], back = [-1], g = [[]];
    for (let i = 0; i < list.length; i++) for (const t of [list[i].left, list[i].right]) if (t) { const k = list.push(t) - 1; g[i].push(k); g[k] = [i]; }
    return g;
  };`

export default {
  rank: 12031,
  title: 'Largest piece that two models share',
  known: ['Maximum common subtree of two unrooted trees', 'Maximum common subtree isomorphism'],
  also: ['largest piece that can be laid on both trees', 'biggest common part of two unrooted trees', 'common subtree with any root', 'compare two trees with a maximum degree of three'],
  level: 'very hard',
  sections: ['tree-techniques'],
  parts: { 'binary-trees': 'compare-and-mirror', 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'dynamic programming', 'matching', 'rerooting'],
  topics: ['trees'],
  about: 'Two models made of balls and sticks. How many balls has the largest piece that can be cut out of both, turned any way you like?',

  task: [
    'Two models are built from balls and sticks. A ball has three holes, a stick joins two balls, and nowhere do sticks form a ring. To write a model down, somebody picked it up at a ball with a free hole, and the rest hangs below that ball. So you get two binary trees, `first` and `second`. The numbers on the balls are only names.',
    'A piece is one ball or several that hang together, with the sticks between them. The sticks turn freely in the holes. Two pieces are the same if one can be laid on the other, ball on ball and stick on stick. What was above or below, left or right in the models does not count.',
    'Return the number of balls in the largest piece that can be cut out of both models.',
  ],
  call: {
    name: 'largestPiece',
    takes: {
      first: { type: 'tree', label: 'First model, level by level', min: 1, max: 1200, least: 1, upTo: 1200, most: 9 },
      second: { type: 'tree', label: 'Second model, level by level', min: 1, max: 1200, least: 1, upTo: 1200, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: [1, 2, 3, 4, 5, 6, 7, null, null, null, null, null, 8], second: [21, 22, 23, null, 24, 25, null, null, null, 26, null, 27, 28] }, out: 7, why: 'Leave out ball 7 and ball 24. Then both are a line of five with two more balls at one end: 8, 6, 3, 1, 2 with 4 and 5, and 22, 21, 23, 25, 26 with 27 and 28. Ball 1 is the highest one of the first piece and lies on ball 25.' },
    { in: { first: [1, 2, 3], second: [21, 22, null, 23] }, out: 3, why: 'Both are three balls in a line. The first one was picked up in the middle, the second one at an end.' },
  ],
  limits: [
    { is: '1 to 1,200 balls in each model', so: 'Each model can be held at 1,200 balls. Comparing them again for each way to hold the second one takes about 1.7 billion pairs of balls.' },
    { is: 'At most three sticks at each ball', so: 'Held at one hole, a ball has only two others that lead on. There are two ways to lay two branches on two branches.' },
    { is: 'Up to 1,200 levels', so: 'A model can be one long line, and recursion that deep breaks in some languages.', met: ({ first }) => levels(first) === 1200 },
  ],
  hints: [
    'The piece lies somewhere in the first model, just as that model hangs. One of its balls is the highest there. Where can the piece go on from this ball, and where not?',
    'So the first model never has to be turned, only the second. Its balls can be held at each of their three holes. What is behind the two others does not depend on anything that is held elsewhere.',
    'For each ball u of the first model and each ball with one hole of the second, work out the largest piece with u on top that stays out of this hole. Two numbers from below u and two ways to lay them are enough.',
  ],
  asks: {
    views: { first: { type: 'tree', label: 'the first model' }, second: { type: 'tree', label: 'the second model' } },
    *steps({ first, second }) {
      const A = model(first), B = model(second)
      let best = []
      for (const u of A.names.keys()) for (const w of B.names.keys()) { const now = lay(A, B, u, w, -2); if (now.length > best.length) best = now }
      const mine = best.map(([u]) => u), other = best.map(([, w]) => w), onto = new Map(best.map(([u, w]) => [w, u])), place = (k) => onto.get(k) ?? 1e6
      const draw = (say, top, a = {}, b = {}) => ({ say, first: { cells: A.names, kids: hung(A, 0), root: 0, tone: a }, second: { cells: B.names, kids: hung(B, top, top ? place : undefined), root: top, tone: b } })
      const gone = (list, all) => [...all.keys()].filter((i) => !list.includes(i))
      yield draw(`Two models, with ${A.names.length} and ${balls(B.names.length)}. Each hangs from the ball at which it was picked up.`, 0)
      yield draw(`This piece of ${balls(best.length)} can be cut out of the first model. Ball ${A.names[mine[0]]} is its highest one.`, 0, { good: mine, gone: gone(mine, A.names) })
      yield draw(`The second model has the same piece, but there ball ${B.names[other[0]]} lies on ball ${A.names[mine[0]]}, and the piece looks different.`, 0, { good: mine, gone: gone(mine, A.names) }, { good: other, now: [other[0]] })
      yield draw(`Hold the second model at ball ${B.names[other[0]]}. Now the two pieces lie on each other, ball on ball. None with more balls is in both.`, other[0], { good: mine, gone: gone(mine, A.names) }, { good: other, gone: gone(other, B.names) })
    },
  },
  hidden: [
    { name: 'One ball each', in: { first: [1], second: [1] }, breaks: 'Starting at 0, or going on where no stick is. One ball is a piece as well.' },
    { name: 'The same five, held elsewhere', in: { first: [1, 2, 3, 4, null, null, 5], second: [21, null, 22, 23, null, null, 24, 25] }, breaks: 'Comparing the models only as they hang. Both are a line of five balls, one picked up in the middle, one at an end.', catches: ['Lays the two upper balls on each other', 'Never turns the second model', 'Holds a ball only where a stick is'] },
    { name: 'A star and a line', in: { first: [1, 2, null, 3, null, 4, null, 5], second: [21, 22, null, 23, 24] }, breaks: 'Going back through the hole you came from. The star has four balls, but no four of them lie in a line.', catches: ['Goes back along the same stick'] },
    { name: 'The same tree in a mirror', in: { first: [1, 2, 3, 4, 5, null, null, 6], second: [21, 22, 23, null, null, 24, 25, null, null, null, 26] }, breaks: 'Keeping left on the left. The sticks turn freely, so all six balls are in both.', catches: ['Keeps left on the left', 'Compares only the longest lines'] },
    { name: 'The best single pair misleads', in: { first: [1, 2, 3, 4, 5, null, 6, null, null, null, 7, 8], second: [21, 22, 23, 24, null, 25, 26, 27] }, breaks: 'Laying the two branches on each other that fit best, and then the rest. Here the other way round adds up to more.', catches: ['Lays the best fitting branch first', 'Keeps left on the left'] },
    { name: 'The best single pair misleads, turned', in: { first: [1, 2, 3, null, 4, 5, 6, 7], second: [21, null, 22, 23, 24, null, 25, null, null, 26, 27, 28] }, breaks: 'The same trap in a model that has to be held elsewhere first.', catches: ['Lays the best fitting branch first', 'Never turns the second model'] },
    { name: 'Largest size, by chance', size: 1200, make: 'random', breaks: 'Turning the second model anew for each of its balls: that is 1.7 billion pairs of balls.', catches: ['every-top', 'Keeps left on the left', 'Goes back along the same stick'] },
    { name: 'Largest size, the same model twice', size: 1200, make: (r, n) => { const a = built(r, n, 0.6), b = a.map((list) => [...list]); return { first: written(r, a, r.pick(free(a))), second: written(r, b, r.pick(free(b))) } }, want: ({ first }) => first.filter((v) => v !== null).length, breaks: 'Comparing the models as they hang. They are the same one, picked up at two different balls.', catches: ['every-top', 'Lays the two upper balls on each other', 'Never turns the second model'] },
    { name: 'Largest size, a few balls moved', size: 1200, make: (r, n) => { const a = built(r, n, 0.85), b = changed(r, a, 30); return { first: written(r, a, r.pick(free(a))), second: written(r, b, r.pick(free(b))) } }, breaks: 'Small mistakes at the places where the two models differ. Thirty outer balls have moved.', catches: ['every-top', 'Keeps left on the left', 'Compares only the longest lines'] },
    { name: 'Largest size, two long lines', size: 1200, make: (r, n) => ({ first: written(r, line(n), 0), second: written(r, line(n), n >> 1) }), want: ({ first }) => first.filter((v) => v !== null).length, breaks: 'Recursion that is 1,200 calls deep, and forgetting that the line goes on upwards. Here one line hangs from its middle.', catches: ['every-top', 'Lays the two upper balls on each other', 'Holds a ball only where a stick is'] },
    { name: 'Largest size, a bush and a comb', size: 1200, make: (r, n) => ({ first: written(r, full(n), 0), second: written(r, comb(n), 0) }), breaks: 'Two models with little in common. The comb has one long line, the bush has short lines everywhere.', catches: ['every-top', 'Goes back along the same stick'] },
  ],
  random(r, n) {
    if (n !== undefined) { const [a, b] = [built(r, n, 0.3), built(r, n, 0.3)]; return { first: written(r, a, r.pick(free(a))), second: written(r, b, r.pick(free(b))) } }
    const a = built(r, r.int(1, 9), r.pick([0, 0.5, 0.9])), b = r.chance(0.6) ? changed(r, a, r.int(0, 2)) : built(r, r.int(1, 9), r.pick([0, 0.5, 0.9]))
    return { first: written(r, a, r.pick(free(a))), second: written(r, b, r.pick(free(b))) }
  },

  approaches: [
    {
      id: 'every-top',
      name: 'Hold the second model at every ball',
      time: 'O(n · m²)', space: 'O(n · m)', growth: false,
      cost: 'For n and m balls. The second model is held at each of its m balls, and each time n · m pairs of balls are compared. With 1,200 balls each that is done 1.7 billion times.',
      idea: [
        'Look at the largest piece in the first model. One of its balls is the highest there, and the piece goes on from it only downwards. In the second model it lies on some ball. Hold the second model at exactly this ball, then the piece goes only downwards there too.',
        'Nobody knows which ball it is, so try them all. For each one, hang the second model up anew. Then work upwards: for a ball of the first model on a ball of the second, take the best way to lay the two branches below on two different branches over there.',
      ],
      right: 'When the second model is held at the right ball, the highest ball of the piece lies on the topmost ball, and every stick of the piece leads down in both. For a pair of balls, the branches below the first one go into different branches below the second, and their sizes add up, so the best of all ways to choose them gives the largest piece. Every pair further down is finished before it is needed.',
      use: 'For small models, and to check a quicker solution.',
      views: { first: { type: 'tree', label: 'the first model' }, second: { type: 'tree', label: 'the second model, held elsewhere' } },
      *steps({ first, second }) {
        const A = model(first), B = model(second), kids = hung(A, 0)
        let largest = 0
        for (const top of B.names.keys()) {
          let best = []
          for (const u of A.names.keys()) { const now = lay(A, B, u, top, -2); if (now.length > best.length) best = now }
          const more = best.length > largest
          largest = Math.max(largest, best.length)
          yield {
            at: ['top', 'hang', 'pair', 'most'], vars: { largest },
            say: `Hold it at ball ${B.names[top]}. ${top ? '' : 'That is how it came. '}With this ball on ball ${A.names[best[0][0]]}, ${balls(best.length)} fit. ${more ? 'That is the most so far.' : `The most stays ${largest}.`}`,
            first: { cells: A.names, kids, root: 0, tone: { good: best.slice(1).map(([u]) => u), now: [best[0][0]] } },
            second: { cells: B.names, kids: hung(B, top), root: top, tone: { good: best.slice(1).map(([, w]) => w), now: [top] } },
          }
        }
        yield { at: 'end', say: `Every ball was on top once. The largest piece has ${balls(largest)}.`, vars: { largest }, first: { cells: A.names, kids, root: 0 }, second: { cells: B.names, kids: hung(B, 0), root: 0 } }
        return largest
      },
      code: {
        python: `
def largest_piece(first, second):
    left, right, near = numbered(first)
    beside = numbered(second)[2]
    largest = 0
    for top in range(1, len(beside)):                            #@ top
        order, back = [top], [0] * len(beside)
        for ball in order:                                       #@ hang
            for other in beside[ball]:
                if other != back[ball]:
                    back[other] = ball
                    order.append(other)
        fits = [[0] * len(beside) for _ in left]
        for u in range(len(left) - 1, 0, -1):
            a, b = fits[left[u]], fits[right[u]]
            for w in order:
                rest, most = [x for x in beside[w] if x != back[w]], 0
                for x in rest:
                    most = max(most, a[x], b[x])                 #@ pair
                    for y in rest:
                        if x != y:
                            most = max(most, a[x] + b[y])        #@ pair
                fits[u][w] = most + 1
            largest = max(largest, fits[u][top])                 #@ most
    return largest                                               #@ end


def numbered(root):
    # Balls 1, 2, 3 ... level by level. Number 0 stands for an empty hole.
    balls, left, right, near = [None, root], [0], [0], [[], []]
    for u, ball in enumerate(balls):
        if ball:
            for child, side in ((ball.left, left), (ball.right, right)):
                side.append(len(balls) if child else 0)
                if child:
                    near[u].append(len(balls))
                    near.append([u])
                    balls.append(child)
    return left, right, near
`,
        js: `
function largestPiece(first, second) {
  const { left, right } = numbered(first), { near } = numbered(second);
  let largest = 0;
  for (let top = 1; top < near.length; top++) {                  //@ top
    const order = [top], back = Array(near.length).fill(0);
    for (const ball of order) {                                  //@ hang
      for (const other of near[ball]) {
        if (other !== back[ball]) { back[other] = ball; order.push(other); }
      }
    }
    const rest = near.map((list, w) => list.filter((x) => x !== back[w]));
    const fits = left.map(() => new Int32Array(near.length));
    for (let u = left.length - 1; u > 0; u--) {
      const a = fits[left[u]], b = fits[right[u]];
      for (const w of order) {
        let most = 0;
        for (const x of rest[w]) {
          most = Math.max(most, a[x], b[x]);                     //@ pair
          for (const y of rest[w]) {
            if (x !== y) most = Math.max(most, a[x] + b[y]);     //@ pair
          }
        }
        fits[u][w] = most + 1;
      }
      largest = Math.max(largest, fits[u][top]);                 //@ most
    }
  }
  return largest;                                                //@ end
}

// Balls 1, 2, 3 ... level by level. Number 0 stands for an empty hole.
function numbered(root) {
  const balls = [null, root], left = [0], right = [0], near = [[], []];
  for (let u = 1; u < balls.length; u++) {
    for (const [child, side] of [[balls[u].left, left], [balls[u].right, right]]) {
      side.push(child ? balls.length : 0);
      if (!child) continue;
      near[u].push(balls.length);
      near.push([u]);
      balls.push(child);
    }
  }
  return { left, right, near };
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestPiece(TreeNode first, TreeNode second) {
    List<int[]> mine = new ArrayList<>(), near = new ArrayList<>();
    number(first, mine);
    number(second, near);
    int n = mine.size(), m = near.size(), largest = 0;
    int[] order = new int[m], back = new int[m];
    for (int top = 1; top < m; top++) {                          //@ top
      int size = 1;
      order[0] = top;
      back[top] = 0;
      for (int i = 0; i < size; i++) {                           //@ hang
        for (int other : near.get(order[i])) {
          if (other == 0 || other == back[order[i]]) continue;
          back[other] = order[i];
          order[size++] = other;
        }
      }
      int[][] rest = new int[m][], fits = new int[n][m];
      for (int w = 1; w < m; w++) {
        int above = back[w];
        rest[w] = Arrays.stream(near.get(w)).filter(x -> x > 0 && x != above).toArray();
      }
      for (int u = n - 1; u > 0; u--) {
        int[] a = fits[mine.get(u)[1]], b = fits[mine.get(u)[2]];
        for (int i = 0; i < size; i++) {
          int w = order[i], most = 0;
          for (int x : rest[w]) {
            most = Math.max(most, Math.max(a[x], b[x]));         //@ pair
            for (int y : rest[w]) {
              if (x != y) most = Math.max(most, a[x] + b[y]);    //@ pair
            }
          }
          fits[u][w] = most + 1;
        }
        largest = Math.max(largest, fits[u][top]);               //@ most
      }
    }
    return largest;                                              //@ end
  }

  // Balls 1, 2, 3 ... level by level, each with the numbers of those above, left and right.
  // Number 0 stands for an empty hole.
  static void number(TreeNode root, List<int[]> near) {
    List<TreeNode> balls = new ArrayList<>(List.of(root, root));
    near.add(new int[3]);
    near.add(new int[3]);
    for (int u = 1; u < balls.size(); u++) {
      TreeNode[] below = {balls.get(u).left, balls.get(u).right};
      for (int side = 0; side < 2; side++) {
        if (below[side] == null) continue;
        near.get(u)[side + 1] = balls.size();
        near.add(new int[] {u, 0, 0});
        balls.add(below[side]);
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

// Balls 1, 2, 3 ... level by level, each with the numbers of those above, left and right.
// Number 0 stands for an empty hole.
vector<array<int, 3>> numbered(TreeNode* root) {
  vector<TreeNode*> balls = {nullptr, root};
  vector<array<int, 3>> near(2, {0, 0, 0});
  for (int u = 1; u < (int)balls.size(); u++) {
    TreeNode* below[2] = {balls[u]->left, balls[u]->right};
    for (int side = 0; side < 2; side++) {
      if (!below[side]) continue;
      near[u][side + 1] = balls.size();
      near.push_back({u, 0, 0});
      balls.push_back(below[side]);
    }
  }
  return near;
}

int largestPiece(TreeNode* first, TreeNode* second) {
  auto mine = numbered(first), near = numbered(second);
  int n = mine.size(), m = near.size(), largest = 0;
  for (int top = 1; top < m; top++) {                            //@ top
    vector<int> order = {top}, back(m);
    for (int i = 0; i < (int)order.size(); i++) {                //@ hang
      int ball = order[i];
      for (int other : near[ball]) {
        if (other && other != back[ball]) { back[other] = ball; order.push_back(other); }
      }
    }
    vector<vector<int>> rest(m), fits(n, vector<int>(m));
    for (int w : order) {
      for (int x : near[w]) if (x && x != back[w]) rest[w].push_back(x);
    }
    for (int u = n - 1; u > 0; u--) {
      auto &a = fits[mine[u][1]], &b = fits[mine[u][2]];
      for (int w : order) {
        int most = 0;
        for (int x : rest[w]) {
          most = max({most, a[x], b[x]});                        //@ pair
          for (int y : rest[w]) if (x != y) most = max(most, a[x] + b[y]);   //@ pair
        }
        fits[u][w] = most + 1;
      }
      largest = max(largest, fits[u][top]);                      //@ most
    }
  }
  return largest;                                                //@ end
}
`,
      },
    },
    {
      id: 'three-holes',
      name: 'Three ways to hold each ball',
      time: 'O(n · m)', space: 'O(n · m)', growth: false,
      cost: 'For n and m balls. Each ball of the first model meets every ball of the second with each of its three holes left out. That gives 3 · n · m pairs, 4.3 million for 1,200 balls each.',
      idea: [
        'Hanging the second model up anew mostly repeats what was worked out before. Seen from a ball w, only one thing changes with the place where the model is held: through which of its three holes the hand comes. So there are only three cases for each ball, however many places there are to hold the model.',
        'Call a ball together with the hole that is left out a grip. Behind its two other holes wait two balls, each again with the hole left out through which the stick comes. Those are two other grips, and they are fixed once and for all.',
        'Go through the first model from the bottom up. For ball u and grip x lay the two branches below u on the two grips behind x, one way and the other, and keep the larger sum. The largest number of all is the answer.',
      ],
      right: 'The piece has a highest ball u in the first model, so it goes on from u through at most two sticks. On the other side it lies on a ball w and uses at most two of its three holes. So one hole of w is left out, and this grip allows the whole piece. If the hole left out is empty, nothing is lost at all. And since below u the same holds for each branch with the hole through which its stick comes, the numbers of two balls and two grips are all that is needed.',
      use: 'Whenever something has to be known for every place from which a tree can be held. Here only one of the two trees has to be turned.',
      views: { first: { type: 'tree', label: 'the first model, with the numbers found' }, second: { type: 'tree', label: 'the second model' } },
      *steps({ first, second }) {
        const A = model(first), B = model(second), kids = hung(A, 0), others = hung(B, 0), notes = {}
        let largest = 0
        yield { at: ['grips', 'behind'], say: `Each ball of the second model can be held at three holes. That makes ${3 * B.names.length} grips. Note for each one which two lie behind it.`, vars: {}, first: { cells: A.names, kids, root: 0 }, second: { cells: B.names, kids: others, root: 0 } }
        for (const u of [...A.names.keys()].reverse()) {
          let best = [], at = []
          for (const w of B.names.keys()) for (const h of [0, 1, 2]) { const back = B.near[w][h], now = lay(A, B, u, w, back < 0 ? -2 : back); if (now.length > best.length) { best = now; at = [w, h, back] } }
          const [w, h, back] = at, below = kids[u], behind = []
          if (back >= 0) for (const pair of [[back, w]]) { const line = [pair]; for (const [i, from] of line) { behind.push(i); for (const k of B.near[i]) if (k >= 0 && k !== from) line.push([k, i]) } }
          const sizes = below.map((k) => best.filter(([v]) => { for (let b = v; b >= 0; b = A.near[b][0]) if (b === k) return true; return false }).length)
          largest = Math.max(largest, best.length)
          notes[u] = String(best.length)
          yield {
            at: ['pair', 'most'], vars: { largest },
            say: below.length ? `Ball ${A.names[u]} carries ${and(below.map((k) => A.names[k]))}. It does best on ball ${B.names[w]}, held at the ${HOLES[h]} hole: 1 + ${sizes.join(' + ')} = ${best.length}.` : `Ball ${A.names[u]} carries nothing. On every grip it makes a piece of one ball.`,
            first: { cells: A.names, kids, root: 0, notes: { ...notes }, tone: { now: [u], good: best.slice(1).map(([v]) => v) } },
            second: { cells: B.names, kids: others, root: 0, tone: below.length ? { now: [w], good: best.slice(1).map(([, v]) => v), gone: behind } : {} },
          }
        }
        yield { at: 'end', say: `The largest number found is ${largest}. So the largest piece has ${balls(largest)}.`, vars: { largest }, first: { cells: A.names, kids, root: 0, notes, tone: { good: [...A.names.keys()].filter((u) => notes[u] === String(largest)) } }, second: { cells: B.names, kids: others, root: 0 } }
        return largest
      },
      code: {
        python: `
from operator import add, itemgetter


def largest_piece(first, second):
    # Grips 3v+1, 3v+2 and 3v+3: ball v, held at its upper, left or right hole. 0: no ball.
    one, two, up, others = [], [], [0], [second]
    for v, ball in enumerate(others):                            #@ grips
        sides = [0, 0]
        for side, child in enumerate((ball.left, ball.right)):
            if child:
                sides[side] = 3 * len(others) + 1                #@ behind
                up.append(3 * v + 2 + side)                      #@ behind
                others.append(child)
        one += [sides[0], up[v], up[v]]
        two += [sides[1], sides[1], sides[0]]

    balls = [first]
    for ball in balls:
        balls += [child for child in (ball.left, ball.right) if child]
    behind_one, behind_two = itemgetter(*one), itemgetter(*two)
    fits, largest = {None: [0] * (len(one) + 1)}, 0
    for ball in reversed(balls):
        a, b = fits[ball.left], fits[ball.right]
        straight = map(add, behind_one(a), behind_two(b))        #@ pair
        crossed = map(add, behind_two(a), behind_one(b))         #@ pair
        fits[ball] = [0] + [1 + most for most in map(max, straight, crossed)]   #@ pair
        largest = max(largest, max(fits[ball]))                  #@ most
    return largest                                               #@ end
`,
        js: `
function largestPiece(first, second) {
  // Grips 3v+1, 3v+2 and 3v+3: ball v, held at its upper, left or right hole. 0 is no ball.
  const one = [0], two = [0], up = [0], others = [second];
  for (let v = 0; v < others.length; v++) {                      //@ grips
    const sides = [others[v].left, others[v].right].map((child, side) => {
      if (!child) return 0;
      up.push(3 * v + 2 + side);                                 //@ behind
      return 3 * others.push(child) - 2;                         //@ behind
    });
    one.push(sides[0], up[v], up[v]);
    two.push(sides[1], sides[1], sides[0]);
  }

  const balls = [first], left = [0], right = [0];
  for (const ball of balls) {
    left.push(ball.left ? balls.push(ball.left) : 0);
    right.push(ball.right ? balls.push(ball.right) : 0);
  }
  const fits = [new Int32Array(one.length)];
  let largest = 0;
  for (let u = balls.length; u > 0; u--) {
    const a = fits[left[u]], b = fits[right[u]], now = new Int32Array(one.length);
    for (let x = 1; x < now.length; x++) {
      now[x] = 1 + Math.max(a[one[x]] + b[two[x]], a[two[x]] + b[one[x]]);   //@ pair
      largest = Math.max(largest, now[x]);                       //@ most
    }
    fits[u] = now;
  }
  return largest;                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestPiece(TreeNode first, TreeNode second) {
    // Grips 3v+1, 3v+2, 3v+3: ball v, held at its upper, left or right hole. 0: no ball.
    int[][] others = below(second), mine = below(first);
    int m = others.length, n = mine.length, largest = 0;
    int[] one = new int[3 * m + 1], two = new int[3 * m + 1], up = new int[m];
    for (int v = 0; v < m; v++) {                                //@ grips
      int[] sides = new int[2];
      for (int side = 0; side < 2; side++) {
        int child = others[v][side];
        if (child == 0) continue;
        sides[side] = 3 * child + 1;                             //@ behind
        up[child] = 3 * v + 2 + side;                            //@ behind
      }
      one[3 * v + 1] = sides[0];
      two[3 * v + 1] = two[3 * v + 2] = sides[1];
      one[3 * v + 2] = one[3 * v + 3] = up[v];
      two[3 * v + 3] = sides[0];
    }
    int[] none = new int[3 * m + 1];
    int[][] fits = new int[n][3 * m + 1];
    for (int u = n - 1; u >= 0; u--) {
      int[] a = mine[u][0] > 0 ? fits[mine[u][0]] : none;
      int[] b = mine[u][1] > 0 ? fits[mine[u][1]] : none;
      for (int x = 1; x <= 3 * m; x++) {
        int straight = a[one[x]] + b[two[x]], crossed = a[two[x]] + b[one[x]];   //@ pair
        fits[u][x] = 1 + Math.max(straight, crossed);            //@ pair
        largest = Math.max(largest, fits[u][x]);                 //@ most
      }
    }
    return largest;                                              //@ end
  }

  // The balls level by level from 0, each with the numbers of the two below it, 0 for none.
  static int[][] below(TreeNode root) {
    List<TreeNode> balls = new ArrayList<>(List.of(root));
    List<int[]> numbers = new ArrayList<>();
    for (int v = 0; v < balls.size(); v++) {
      TreeNode ball = balls.get(v);
      numbers.add(new int[2]);
      if (ball.left != null) { numbers.get(v)[0] = balls.size(); balls.add(ball.left); }
      if (ball.right != null) { numbers.get(v)[1] = balls.size(); balls.add(ball.right); }
    }
    return numbers.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int largestPiece(TreeNode* first, TreeNode* second) {
  // Grips 3v+1, 3v+2 and 3v+3: ball v, held at its upper, left or right hole. 0 is no ball.
  vector<int> one = {0}, two = {0}, up = {0};
  vector<TreeNode*> others = {second}, balls = {first};
  for (int v = 0; v < (int)others.size(); v++) {                 //@ grips
    int sides[2] = {0, 0}, side = 0;
    for (TreeNode* child : {others[v]->left, others[v]->right}) {
      if (child) {
        sides[side] = 3 * others.size() + 1;                     //@ behind
        up.push_back(3 * v + 2 + side);                          //@ behind
        others.push_back(child);
      }
      side++;
    }
    one.insert(one.end(), {sides[0], up[v], up[v]});
    two.insert(two.end(), {sides[1], sides[1], sides[0]});
  }

  vector<int> left = {0}, right = {0};
  for (int u = 0; u < (int)balls.size(); u++) {
    TreeNode* ball = balls[u];
    left.push_back(ball->left ? balls.size() + 1 : 0);
    if (ball->left) balls.push_back(ball->left);
    right.push_back(ball->right ? balls.size() + 1 : 0);
    if (ball->right) balls.push_back(ball->right);
  }
  int grips = one.size(), largest = 0;
  vector<vector<int>> fits(balls.size() + 1, vector<int>(grips));
  for (int u = balls.size(); u > 0; u--) {
    auto &a = fits[left[u]], &b = fits[right[u]];
    for (int x = 1; x < grips; x++) {
      int straight = a[one[x]] + b[two[x]], crossed = a[two[x]] + b[one[x]];   //@ pair
      fits[u][x] = 1 + max(straight, crossed);                   //@ pair
      largest = max(largest, fits[u][x]);                        //@ most
    }
  }
  return largest;                                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Lays the two upper balls on each other', js: flaw(['if (now[x] > largest)', 'if (u === 1 && x === 1)']) },
    { name: 'Never turns the second model', js: flaw(['x < now.length; x++', 'x < now.length; x += 3']) },
    { name: 'Keeps left on the left', js: flaw(['Math.max(a1 + b2, a2 + b1)', 'a1 + b2']) },
    { name: 'Lays the best fitting branch first', js: flaw(['Math.max(a1 + b2, a2 + b1)', '(Math.max(a1, b2) >= Math.max(a2, b1) ? a1 + b2 : a2 + b1)']) },
    { name: 'Holds a ball only where a stick is', js: flaw(['if (now[x] > largest)', 'const v = Math.floor((x - 1) / 3), held = (x - 1) % 3;\n      if (held && !(held === 1 ? one : two)[3 * v + 1]) continue;\n      if (now[x] > largest)']) },
    {
      name: 'Goes back along the same stick',
      js: `
function largestPiece(first, second) {${count}
  const g = near(second), list = [first], rows = new Map([[null, g.map(() => 0)]]);
  for (const t of list) for (const k of [t.left, t.right]) if (k) list.push(k);
  let largest = 0;
  for (const t of list.reverse()) {
    const a = rows.get(t.left || null), b = rows.get(t.right || null);
    const now = g.map((to) => { let most = 0; for (const x of [...to, -1]) for (const y of [...to, -1]) if (x !== y) most = Math.max(most, (a[x] || 0) + (b[y] || 0)); return most + 1; });
    rows.set(t, now);
    largest = Math.max(largest, ...now);
  }
  return Math.min(largest, g.length);
}
`,
    },
    {
      name: 'Compares only the longest lines',
      js: `
function largestPiece(first, second) {${count}
  const far = (g, s) => { const d = { [s]: 1 }, line = [s]; for (const i of line) for (const k of g[i]) if (!d[k]) { d[k] = d[i] + 1; line.push(k); } return [line[line.length - 1], d[line[line.length - 1]]]; };
  const longest = (g) => far(g, far(g, 0)[0])[1];
  return Math.min(longest(near(first)), longest(near(second)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting both pieces hang down only', text: 'Trying every ball on every ball sounds complete. But if both pieces may go only downwards from there, a piece that goes up in the second model is never found. One of the two has to be looked at from all sides.', wrong: 'Never turns the second model', shows: { first: [1, 2, 3], second: [21, 22, null, 23] } },
    { title: 'Missing the balls with an empty hole', text: 'With one number for each stick and each direction, every ball is seen from a neighbour, and this neighbour is left out. A ball with two sticks can carry a piece that uses both of them. It also has to be held at its empty hole.', wrong: 'Holds a ball only where a stick is', shows: { first: [1, 2, 3], second: [21, 22, null, 23] } },
    { title: 'Going back through the hole you came from', text: 'If a ball of the second model tries all its three neighbours, a piece can walk along a stick and back again and uses balls twice. So the number of a ball has to say which hole is left out.', wrong: 'Goes back along the same stick', shows: { first: [1, 2, null, 3, null, 4, null, 5], second: [21, 22, null, 23, 24] } },
    { title: 'Giving the best pair its place first', text: 'The two branches that fit best can take the place the other branch needs more. There are only two ways to lay two branches on two others, so work out both sums.', wrong: 'Lays the best fitting branch first', shows: { first: [1, 2, 3, 4, 5, null, 6, null, null, null, 7, 8], second: [21, 22, 23, 24, null, 25, 26, 27] } },
  ],
  questions: [
    { q: 'Why does the first model never have to be turned?', a: 'Because every piece of it has one highest ball, however the model hangs. You go through all balls as the highest one anyway, and from there the piece uses only the two lower holes. Turning it would find each piece again, held at another ball.' },
    { q: 'What if a ball could have more than three holes?', a: 'Then several branches have to be laid on several others so that the sum is as large as possible. That is an assignment problem for each pair of balls, and with many holes you need an algorithm for it, as trying all ways grows too fast. Everything else stays the same.' },
    { q: 'How do you get the piece itself?', a: 'Remember the pair with the largest number. From there go down again: look which of the two sums was the larger one, note both pairs of balls, and go on with them. That takes one step for each ball of the piece.' },
    { q: 'What changes if the balls have colours that must match?', a: 'Put 0 for a ball on a ball of another colour, and do not add anything from below. The rest stays, only the answer can then be 0.' },
    { q: 'Does it work for models with rings?', a: 'No. With a ring there is no highest ball from which everything leads down in separate branches. For any two networks no quick way is known to find the largest piece that both share.' },
  ],
  related: ['largest-part-two-trees-share', 'are-two-trees-equal-after-swapping-branches', 'is-it-the-same-tree-redrawn'],
}
