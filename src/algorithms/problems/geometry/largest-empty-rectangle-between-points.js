const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`
const VIEWS = { pane: { type: 'plane', label: 'the pane with its bubbles' } }
const LIST = { heights: { type: 'list', label: 'heights of the bubbles inside, from below' } }
// Bubbles come first, then the corners of the pane, then those of a piece [left, low, right, high]
function pane(width, height, bubbles, piece, look = 'now', tone = {}) {
  const points = bubbles.map((p) => [...p]), find = (p) => { const at = points.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return at < 0 ? points.push(p) - 1 : at }
  const box = ([a, b, c, d], t) => { const at = [[a, b], [c, b], [c, d], [a, d]].map(find); return at.map((p, i) => (t ? [p, at[(i + 1) % 4], t] : [p, at[(i + 1) % 4]])) }
  const frame = box([0, 0, width, height]), own = piece && piece[2] > piece[0] && piece[3] > piece[1] ? box(piece, look) : []
  return { points, lines: [...frame.filter(([i, j]) => !own.some(([k, l]) => i === k && j === l)), ...own], tone }
}
const largestGap = (heights) => heights.slice(1).reduce((best, y, i) => (y - heights[i] > best[1] - best[0] ? [heights[i], y] : best), [0, 0])

export default {
  rank: 30022,
  title: 'Largest empty rectangle between points',
  known: ['maximum empty rectangle', 'doubly linked list'],
  also: ['largest rectangle without points inside', 'largest empty area in a rectangle', 'biggest hole between points', 'maximum empty box'],
  level: 'very hard',
  sections: ['two-pointers', 'linked-lists'],
  parts: { geometry: 'rectangles', 'two-pointers': 'from-both-ends', 'linked-lists': 'neighbours-that-change' },
  tags: ['geometry', 'sorting', 'linked list', 'sweep line'],
  topics: ['sorting'],
  about: 'A frame holds 2,000 points. Find the largest upright rectangle in it that has no point strictly inside.',

  task: [
    'A pane of glass is `width` wide and `height` high. Its lower left corner is at (0, 0). When it was made, tiny bubbles got into it, and `bubbles` holds the place `[x, y]` of each. Some can have the same place, and some can lie on the edge of the pane.',
    'You cut out one rectangular piece with sides parallel to those of the pane. No bubble may be inside it. Bubbles on a cut or on the edge of the piece do no harm.',
    'Return the largest area the piece can have.',
  ],
  call: {
    name: 'largestPiece',
    takes: {
      width: { type: 'int', label: 'Width of the pane', min: 1, max: 1000000 },
      height: { type: 'int', label: 'Height of the pane', min: 1, max: 1000000 },
      bubbles: { type: 'int[][]', label: 'Places of the bubbles', min: 0, max: 1000000, least: 0, upTo: 2000, wide: 2, most: 6 },
    },
    gives: 'long',
    valid({ width, height, bubbles }) {
      if (bubbles.some((p) => p.length !== 2)) return 'Every bubble needs exactly two numbers, x and y.'
      if (bubbles.some(([x, y]) => x > width || y > height)) return 'Every bubble has to be in the pane.'
    },
  },
  examples: [
    { in: { width: 14, height: 10, bubbles: [[8, 8], [11, 5], [2, 6], [5, 2]] }, out: 54, why: 'The piece from (2, 2) to (11, 8) is 9 wide and 6 high. Each of its four sides touches a bubble.' },
    { in: { width: 9, height: 7, bubbles: [[2, 5], [7, 5], [4, 6]] }, out: 45, why: 'Below the height 5 there is no bubble. This strip is as wide as the pane: 9 · 5 = 45.' },
    { in: { width: 6, height: 4, bubbles: [[0, 2], [6, 4]] }, out: 24, why: 'Both bubbles are on the edge of the pane. So the whole pane can be used.' },
  ],
  limits: [
    { is: '0 to 2,000 bubbles', so: 'Left and right side can be chosen in 2 million ways. So there is no time to look at all bubbles for each of them.' },
    { is: 'width and height from 1 to 1,000,000', so: 'Going through single units of length is hopeless. Only the places of the bubbles and the edges of the pane count.' },
    { is: 'x and y from 0 to 1,000,000', so: 'An area can reach 1,000,000,000,000 and needs 64 bits.' },
  ],
  hints: [
    'Push each side of the best piece outwards until it stops. What can stop it? So how many places are left for the left side?',
    'Fix the left side and the right side. Which bubbles matter now, and what is the best height for the piece?',
    'For a fixed left side, move the right side from the edge of the pane to the left. Bubbles only drop out then. What does one of them leave behind among its neighbours in height?',
  ],
  asks: {
    views: VIEWS,
    *steps({ width, height, bubbles }) {
      yield { say: 'A pane, 14 wide and 10 high, with four bubbles in it.', pane: pane(width, height, bubbles, null) }
      yield { say: 'A strip from side to side is 3 high at most. That makes 42.', pane: pane(width, height, bubbles, [0, 2, 14, 5], 'now') }
      yield { say: 'This piece would be larger, but the bubble (8, 8) is inside. It does not count.', pane: pane(width, height, bubbles, [2, 2, 11, 10], 'bad', { bad: [0] }) }
      yield { say: 'From (2, 2) to (11, 8) all four bubbles are on the edge. The area is 9 · 6 = 54, and nothing is larger.', pane: pane(width, height, bubbles, [2, 2, 11, 8], 'good', { good: [0, 1, 2, 3] }) }
    },
  },
  hidden: [
    { name: 'No bubble at all', in: { width: 1, height: 1, bubbles: [] }, breaks: 'A start at the first bubble. There is none, and the whole pane is the answer.', catches: ['Only spans pieces between two bubbles'] },
    { name: 'A single bubble', in: { width: 11, height: 7, bubbles: [[4, 3]] }, breaks: 'Forgetting the edges of the pane. The piece on the right of the bubble reaches the edge on three sides.', catches: ['Only spans pieces between two bubbles'] },
    { name: 'A column of bubbles', in: { width: 13, height: 10, bubbles: [[5, 2], [5, 8], [5, 5], [5, 10], [5, 0]] }, breaks: 'Bubbles right above and below on the same cut. They are on the edge of the piece and do not make it lower.', catches: ['Only spans pieces between two bubbles'] },
    { name: 'A row of bubbles', in: { width: 14, height: 9, bubbles: [[3, 6], [12, 6], [7, 6], [5, 6], [10, 6]] }, breaks: 'Going on behind a bubble of the same height. It is neither above nor below, and the piece has to end there.', catches: ['Goes on behind a bubble at the same height', 'Forgets strips from side to side'] },
    { name: 'Best against the left edge', in: { width: 10, height: 9, bubbles: [[7, 4], [9, 2], [8, 7], [3, 8]] }, breaks: 'Only going to the right from each bubble. The best piece begins at the left edge of the pane, where no bubble is.', catches: ['Never begins at the left edge'] },
    { name: 'Everything on the edge', in: { width: 8, height: 5, bubbles: [[0, 0], [8, 3], [3, 5], [5, 0], [0, 4], [8, 5]] }, breaks: 'Treating a bubble on the edge as one inside. None of these six takes anything away.', catches: ['Only takes whole strips'] },
    { name: 'Two in one place', in: { width: 12, height: 9, bubbles: [[6, 4], [2, 7], [6, 4], [10, 7], [2, 7]] }, breaks: 'Taking one of two equal bubbles out of the list and forgetting the other. Nothing may be gained before both are gone.' },
    { name: 'A very large pane', in: { width: 1000000, height: 1000000, bubbles: [[1000000, 0], [0, 1000000], [500000, 999999]] }, breaks: 'Areas in 32 bits. This one has 999,999,000,000.', catches: ['Multiplies in 32 bits'] },
    { name: 'Sixty bubbles', size: 60, make: (r, n) => ({ width: 1000000, height: 900000, bubbles: r.list(n, () => [r.int(0, 1000000), r.int(0, 900000)]) }), breaks: 'Every rule of thumb. The best piece has a bubble on each side, and none of them is special.', catches: ['Only takes whole strips', 'Only measures when the walk is over', 'Multiplies in 32 bits'] },
    { name: 'Three hundred in rows and columns', size: 300, make: (r, n) => ({ width: 200, height: 150, bubbles: r.shuffle(range(0, 340).map((i) => [10 * (i % 20) + 5, 9 * Math.floor(i / 20) + 3])).slice(0, n) }), breaks: 'Equal x and equal y together. Forty of the places are empty, and the best piece joins some of them.', catches: ['Goes on behind a bubble at the same height', 'Forgets strips from side to side'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Looking at all bubbles for every pair of sides. That is 4 billion looks.', catches: ['every-two-sides', 'Only takes whole strips'] },
    { name: 'Largest size, a long staircase', size: 2000, make: (r, n) => ({ width: 1000000, height: 1000000, bubbles: r.shuffle(range(1, n + 1).map((k) => [499 * k, 499 * k])) }), want: () => { let best = 0; const at = (k) => (k > 2000 ? 1000000 : 499 * k); for (let a = 1; a <= 2001; a++) best = Math.max(best, at(a) * (1000000 - at(a - 1))); return best }, breaks: 'Giving up when a piece gets small. There are thousands of pieces that cannot be pushed out further, and the best one lies in a corner of the pane.', catches: ['every-two-sides'] },
    { name: 'Largest size, a funnel', size: 2000, make: (r, n) => ({ width: 1000000, height: 1000000, bubbles: r.shuffle(range(0, n).map((i) => [400 * i + 100000, i % 2 ? 500000 + 200 * (n - i) : 500000 - 200 * (n - i)])) }), breaks: 'Stopping as soon as a piece seems closed. From each bubble it gets a bit narrower 2,000 times and never closes.', catches: ['every-two-sides'] },
    { name: 'Largest size, in rows and columns', size: 2000, make: (r, n) => ({ width: 510, height: 410, bubbles: r.shuffle(range(0, n).map((i) => [10 * (i % 50) + 10, 10 * Math.floor(i / 50) + 10])) }), want: () => 5100, breaks: 'Bubbles with the same x or y, 40 in each column and 50 in each row. What is left are strips between two rows, 510 long and 10 high.', catches: ['Forgets strips from side to side'] },
  ],
  random(r, n) {
    if (n) return { width: 1000000, height: 800000, bubbles: r.list(n, () => [r.int(0, 1000000), r.int(0, 800000)]) }
    const width = r.int(6, 13), height = r.int(5, 9)
    return { width, height, bubbles: r.list(r.int(2, 6), () => [r.int(0, width), r.int(0, height)]) }
  },
  worst: (n) => ({ width: 1000000, height: 1000000, bubbles: range(0, n).map((i) => [Math.floor((i * 900000) / n) + 1, i % 2 ? 1000000 - Math.floor((i * 400000) / n) : Math.floor((i * 400000) / n)]) }),

  approaches: [
    {
      id: 'every-two-sides',
      name: 'Try every left and right side',
      time: 'O(n³)', space: 'O(n)',
      cost: 'With 2,000 bubbles there are 2,002 places for a side and about 2 million pairs of them. For each pair all 2,000 bubbles are looked at, which makes 4 billion looks.',
      idea: [
        'Take the best piece and push each side outwards. It is stopped by a bubble or by the edge of the pane, otherwise the piece could grow. So the left and the right side only have n + 2 possible places.',
        'With both sides fixed, only the bubbles strictly between them matter. Go through them from below. The piece has to fit between two neighbours in height, or between one of them and the edge of the pane.',
        'The largest gap in height times the distance of the two sides is the best piece for this pair.',
      ],
      right: 'The best piece has its left and its right side at places that are tried. No bubble between these sides is strictly between its lower and its upper side, so it fits into one of the gaps. And each gap gives a piece that is allowed.',
      use: 'For up to about 200 bubbles, and to check the faster ways.',
      views: VIEWS,
      *steps({ width, height, bubbles }) {
        const byHeight = [...bubbles].sort((a, b) => a[1] - b[1]), xs = [...new Set([0, width, ...bubbles.map((p) => p[0])])].sort((a, b) => a - b)
        let best = 0
        yield { at: 'begin', say: `A side can only be at an edge of the pane or at a bubble. That leaves x = ${xs.join(', ')}.`, vars: { best }, pane: pane(width, height, bubbles, null) }
        for (const left of xs) for (const right of xs) {
          if (right <= left) continue
          const inside = byHeight.filter(([x]) => left < x && x < right), [low, high] = largestGap([0, ...inside.map((p) => p[1]), height]), area = (right - left) * (high - low), better = area > best
          best = Math.max(best, area)
          yield { at: ['gap', 'area'], say: `Sides at ${left} and ${right}, with ${inside.length ? `${inside.length === 1 ? 'one bubble' : `${inside.length} bubbles`} between them. The largest gap is ${high - low}` : `nothing between them. So the height is ${height}`}: ${right - left} · ${high - low} = ${area}${better ? ', the best so far.' : '.'}`, vars: { left, right, best }, pane: pane(width, height, bubbles, [left, low, right, high], better ? 'good' : 'now', { pair: inside.map((p) => bubbles.indexOf(p)) }) }
        }
        yield { at: 'end', say: `All pairs of sides were tried. The largest piece has ${best}.`, vars: { best }, pane: pane(width, height, bubbles, null) }
        return best
      },
      code: {
        python: `
def largest_piece(width, height, bubbles):
    by_height = sorted(bubbles, key=lambda p: p[1])          #@ begin
    sides = sorted({0, width, *(x for x, _ in bubbles)})     #@ begin
    best = 0                                                 #@ begin
    for i, left in enumerate(sides):
        for right in sides[i + 1:]:
            last = gap = 0
            for x, y in by_height:
                if left < x < right:
                    gap = max(gap, y - last)                 #@ gap
                    last = y
            gap = max(gap, height - last)                    #@ gap
            best = max(best, (right - left) * gap)           #@ area
    return best                                              #@ end
`,
        js: `
function largestPiece(width, height, bubbles) {
  const byHeight = [...bubbles].sort((a, b) => a[1] - b[1]);                       //@ begin
  const sides = [...new Set([0, width, ...bubbles.map((p) => p[0])])];             //@ begin
  sides.sort((a, b) => a - b);                               //@ begin
  let best = 0;                                              //@ begin
  for (const left of sides) {
    for (const right of sides) {
      if (right <= left) continue;
      let last = 0, gap = 0;
      for (const [x, y] of byHeight) {
        if (x <= left || x >= right) continue;
        gap = Math.max(gap, y - last);                       //@ gap
        last = y;
      }
      gap = Math.max(gap, height - last);                    //@ gap
      best = Math.max(best, (right - left) * gap);           //@ area
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestPiece(int width, int height, int[][] bubbles) {
    int[][] byHeight = bubbles.clone();
    Arrays.sort(byHeight, (a, b) -> a[1] - b[1]);            //@ begin
    TreeSet<Integer> sides = new TreeSet<>(List.of(0, width));                     //@ begin
    for (int[] p : bubbles) sides.add(p[0]);                 //@ begin
    long best = 0;                                           //@ begin
    for (int left : sides) {
      for (int right : sides.tailSet(left, false)) {
        int last = 0, gap = 0;
        for (int[] p : byHeight) {
          if (p[0] <= left || p[0] >= right) continue;
          gap = Math.max(gap, p[1] - last);                  //@ gap
          last = p[1];
        }
        gap = Math.max(gap, height - last);                  //@ gap
        best = Math.max(best, (long) (right - left) * gap);  //@ area
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <vector>
using namespace std;

long long largestPiece(int width, int height, const vector<vector<int>>& bubbles) {
  auto byHeight = bubbles;
  sort(byHeight.begin(), byHeight.end(),
       [](const auto& a, const auto& b) { return a[1] < b[1]; });                  //@ begin
  set<int> sides = {0, width};                               //@ begin
  for (const auto& p : bubbles) sides.insert(p[0]);          //@ begin
  long long best = 0;                                        //@ begin
  for (int left : sides) {
    for (auto it = sides.upper_bound(left); it != sides.end(); ++it) {
      int right = *it, last = 0, gap = 0;
      for (const auto& p : byHeight) {
        if (p[0] <= left || p[0] >= right) continue;
        gap = max(gap, p[1] - last);                         //@ gap
        last = p[1];
      }
      gap = max(gap, height - last);                         //@ gap
      best = max(best, (long long) (right - left) * gap);    //@ area
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'two-closing-sides',
      name: 'From each bubble, close in from above and below',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of the n bubbles you go over the others on its right, and then once more on its left. For 2,000 bubbles that is 4 million short steps.',
      idea: [
        'Let a bubble be on the left side of the piece, and move the right side away from it. At first the piece is as high as the pane.',
        'Each bubble the right side passes makes the piece lower: one that is higher than the starting bubble pulls the upper side down to it, a lower one pushes the lower side up. One at the same height closes the piece. Measure the area before each of these changes, and once more at the edge of the pane.',
        'Bubbles straight above or below the start are on the cut itself and change nothing.',
        'Pieces that begin at the left edge of the pane are still missing. Those with a bubble on the right side are found by doing the same from right to left. Those from edge to edge are strips, and the largest gap between two heights gives the best of them.',
      ],
      right: 'Push all sides of the best piece outwards until they stop. If a bubble is on its left side, the walk to the right from there passes exactly this piece: the upper and the lower side are where the bubbles in between allow. If not, the left side is the edge of the pane. Then a bubble is on the right side, or that is an edge as well. Both cases have their own search.',
      use: 'When you want little memory and short code. Stop a walk early if even the full rest of the pane at the present height is not better than the best piece.',
      views: VIEWS,
      *steps({ width, height, bubbles }) {
        const [down, up] = largestGap([0, ...bubbles.map((p) => p[1]).sort((a, b) => a - b), height])
        let best = width * (up - down)
        yield { at: 'strip', say: `First the strips from side to side. The largest gap between two heights is from ${down} to ${up}: ${width} · ${up - down} = ${best}.`, vars: { best }, pane: pane(width, height, bubbles, [0, down, width, up], 'good') }
        for (const flip of [false, true]) {
          const p = bubbles.map(([x, y], i) => [flip ? width - x : x, y, i]).sort((a, b) => a[0] - b[0]), real = (a, low, b, high) => (flip ? [width - b, low, width - a, high] : [a, low, b, high])
          for (let i = 0; i < p.length; i++) {
            const [x, y, me] = p[i]
            let low = 0, high = height, closed = false
            for (let j = i + 1; j < p.length && low < high; j++) {
              const [u, v, other] = p[j]
              if (u === x) continue
              const area = (u - x) * (high - low), better = area > best, seen = [low, high]
              best = Math.max(best, area)
              if (v > y) high = Math.min(high, v)
              else if (v < y) low = Math.max(low, v)
              else { low = high; closed = true }
              if (!flip) yield { at: ['stop', 'narrow'], say: `From ${name(bubbles[me])} to ${name(bubbles[other])} the piece has ${u - x} · ${seen[1] - seen[0]} = ${area}${better ? ', the best so far' : ''}. ${closed ? 'The bubble has the same height, so the piece is closed.' : low === seen[0] && high === seen[1] ? 'It stays as high as it is.' : `Behind it only ${low} to ${high} is free.`}`, vars: { i, j, low: seen[0], high: seen[1], best }, pane: pane(width, height, bubbles, real(x, seen[0], u, seen[1]), better ? 'good' : 'now', { now: [me], pair: [other] }) }
            }
            const area = (width - x) * (high - low), better = area > best
            best = Math.max(best, area)
            yield { at: flip ? ['flip', 'edge'] : 'edge', say: closed ? `The piece from ${name(bubbles[me])} does not reach the ${flip ? 'left' : 'right'} edge.` : `${flip ? 'And back: from' : 'From'} ${name(bubbles[me])} to the ${flip ? 'left' : 'right'} edge: ${width - x} · ${high - low} = ${area}${better ? ', the best so far.' : '.'}`, vars: { i, low, high, best }, pane: pane(width, height, bubbles, real(x, low, width, high), better ? 'good' : 'now', { now: [me] }) }
          }
        }
        yield { at: 'end', say: `Every bubble was the left side once and the right side once. The largest piece has ${best}.`, vars: { best }, pane: pane(width, height, bubbles, null) }
        return best
      },
      code: {
        python: `
def largest_piece(width, height, bubbles):
    heights = [0] + sorted(y for _, y in bubbles) + [height]
    best = width * max(b - a for a, b in zip(heights, heights[1:]))                #@ strip
    for flip in (False, True):
        p = sorted([width - x if flip else x, y] for x, y in bubbles)              #@ flip
        for i, (x, y) in enumerate(p):
            low, high = 0, height
            for u, v in p[i + 1:]:
                if u == x:
                    continue
                area = (u - x) * (high - low)                #@ stop
                if area > best:                              #@ stop
                    best = area
                if v > y:                                    #@ narrow
                    if v < high:
                        high = v
                elif v < y:
                    if v > low:
                        low = v
                else:
                    low = high
                    break
            best = max(best, (width - x) * (high - low))     #@ edge
    return best                                              #@ end
`,
        js: `
function largestPiece(width, height, bubbles) {
  const heights = [0, ...bubbles.map((p) => p[1]), height].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < heights.length; i++) {
    best = Math.max(best, width * (heights[i] - heights[i - 1]));                  //@ strip
  }
  for (const flip of [false, true]) {
    const p = bubbles.map(([x, y]) => [flip ? width - x : x, y]);                  //@ flip
    p.sort((a, b) => a[0] - b[0]);                           //@ flip
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      let low = 0, high = height;
      for (let j = i + 1; j < p.length && low < high; j++) {
        const u = p[j][0], v = p[j][1];
        if (u === x) continue;
        best = Math.max(best, (u - x) * (high - low));       //@ stop
        if (v > y) high = Math.min(high, v);                 //@ narrow
        else if (v < y) low = Math.max(low, v);
        else low = high;
      }
      best = Math.max(best, (width - x) * (high - low));     //@ edge
    }
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestPiece(int width, int height, int[][] bubbles) {
    int n = bubbles.length;
    int[] heights = new int[n + 2];
    for (int i = 0; i < n; i++) heights[i] = bubbles[i][1];
    heights[n] = height;
    Arrays.sort(heights);
    long best = 0;
    for (int i = 1; i < n + 2; i++) {
      best = Math.max(best, (long) width * (heights[i] - heights[i - 1]));         //@ strip
    }
    for (int flip = 0; flip < 2; flip++) {
      int[][] p = new int[n][];
      for (int i = 0; i < n; i++) {
        int x = bubbles[i][0];
        p[i] = new int[] {flip == 1 ? width - x : x, bubbles[i][1]};               //@ flip
      }
      Arrays.sort(p, (a, b) -> a[0] - b[0]);                 //@ flip
      for (int i = 0; i < n; i++) {
        int x = p[i][0], y = p[i][1], low = 0, high = height;
        for (int j = i + 1; j < n && low < high; j++) {
          int u = p[j][0], v = p[j][1];
          if (u == x) continue;
          best = Math.max(best, (long) (u - x) * (high - low));                    //@ stop
          if (v > y) high = Math.min(high, v);               //@ narrow
          else if (v < y) low = Math.max(low, v);
          else low = high;
        }
        best = Math.max(best, (long) (width - x) * (high - low));                  //@ edge
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

long long largestPiece(int width, int height, const vector<vector<int>>& bubbles) {
  vector<int> heights = {0, height};
  for (const auto& b : bubbles) heights.push_back(b[1]);
  sort(heights.begin(), heights.end());
  long long best = 0;
  for (size_t i = 1; i < heights.size(); i++) {
    best = max(best, (long long) width * (heights[i] - heights[i - 1]));           //@ strip
  }
  for (bool flip : {false, true}) {
    vector<pair<int, int>> p;
    for (const auto& b : bubbles) p.push_back({flip ? width - b[0] : b[0], b[1]});  //@ flip
    sort(p.begin(), p.end());                                //@ flip
    for (size_t i = 0; i < p.size(); i++) {
      int x = p[i].first, y = p[i].second, low = 0, high = height;
      for (size_t j = i + 1; j < p.size() && low < high; j++) {
        int u = p[j].first, v = p[j].second;
        if (u == x) continue;
        best = max(best, (long long) (u - x) * (high - low));                      //@ stop
        if (v > y) high = min(high, v);                      //@ narrow
        else if (v < y) low = max(low, v);
        else low = high;
      }
      best = max(best, (long long) (width - x) * (high - low));                    //@ edge
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'take-out-of-a-list',
      name: 'Take bubbles out of a list sorted by height',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n + 1 left sides. For each the list is copied once, and then up to n bubbles are taken out, each with four changes. For 2,000 bubbles that is 2 million removals.',
      idea: [
        'Fix the left side and put the right side at the edge of the pane. All bubbles between them stand in a list sorted by height, with the two edges of the pane at its ends. The best height is the largest gap between two neighbours.',
        'Now move the right side to the left, from bubble to bubble. Each one it reaches is not inside any longer and leaves the list. Its two neighbours become neighbours of each other.',
        'So the gaps only grow, and the largest one is either the old one or the new one. That is a single comparison instead of a look at all gaps.',
        'With a list in which each bubble knows the next one above and below, taking one out changes two links. Nothing has to be searched or moved.',
        'The next left side needs the full list again, without the bubbles on its left. So keep one list for the left side, and work on a copy.',
      ],
      right: 'Each side of the best piece is at a bubble or at the edge of the pane, so its left and right side come up together at some moment. At this moment the list holds exactly the bubbles strictly between the two, and the largest gap is the best height. Bubbles with the same x as a side may still be in the list when the area is measured first. That only makes it smaller, and the last one of them puts it right.',
      use: 'Whenever items only drop out and you need the gaps between the rest. Going backwards, so that nothing is ever put in, is the trick here.',
      views: { ...VIEWS, ...LIST },
      *steps({ width, height, bubbles }) {
        const byHeight = bubbles.map((p, i) => [...p, i]).sort((a, b) => a[1] - b[1]), n = bubbles.length, xs = [0, ...byHeight.map((p) => p[0]), 0], ys = [0, ...byHeight.map((p) => p[1]), height], who = [-1, ...byHeight.map((p) => p[2]), -1]
        const across = range(1, n + 1).sort((a, b) => xs[a] - xs[b]), up = range(0, n + 2).map((i) => i + 1), down = range(0, n + 2).map((i) => i - 1)
        const remove = (q, above, below) => { above[below[q]] = above[q]; below[above[q]] = below[q]; return ys[above[q]] - ys[below[q]] }
        const shown = (above, tone = {}) => { const kept = new Set(); for (let q = 0; q <= n + 1; q = above[q]) kept.add(q); return { cells: ys, next: range(0, n + 2).map((q) => (q > n || !kept.has(q) ? null : above[q])), tone: { gone: range(0, n + 2).filter((q) => !kept.has(q)), ...tone } } }
        const place = (left, right, above) => { let a = 0; for (let q = 0; q <= n; q = above[q]) if (ys[above[q]] - ys[q] > ys[above[a]] - ys[a]) a = q; return { piece: [left, ys[a], right, ys[above[a]]], pair: [a, above[a]] } }
        let gap = Math.max(...range(0, n + 1).map((i) => ys[i + 1] - ys[i])), best = 0, first = 0
        yield { at: 'begin', say: `Link the heights from below to above, with 0 and ${height} as the two ends. The largest gap is ${gap}.`, vars: { gap, best }, pane: pane(width, height, bubbles, null), heights: shown(up) }
        for (const left of [0, ...across.map((q) => xs[q])]) {
          const before = first
          while (first < n && xs[across[first]] <= left) gap = Math.max(gap, remove(across[first++], up, down))
          const above = [...up], below = [...down]
          let widest = gap, right = width
          if (first > before) yield { at: ['left', 'copy'], say: `Left side at x = ${left}. ${first - before === 1 ? `The bubble ${name(bubbles[who[across[before]]])} leaves` : `${first - before} bubbles leave`} the list for good. The largest gap is ${gap}.`, vars: { left, gap, best }, pane: pane(width, height, bubbles, null, 'now', { gone: range(0, first).map((k) => who[across[k]]) }), heights: shown(up) }
          for (let k = n - 1; k >= first; k--) {
            const q = across[k], { piece, pair } = place(left, right, above), area = (right - left) * widest, better = area > best
            best = Math.max(best, area)
            yield { at: ['area', 'remove'], say: `From ${left} to ${right}: ${right - left} · ${widest} = ${area}${better ? ', the best so far' : ''}. Then the right side goes to ${xs[q]}, and ${name(bubbles[who[q]])} leaves the list.`, vars: { left, right, widest, best }, pane: pane(width, height, bubbles, piece, better ? 'good' : 'now', { bad: [who[q]], gone: bubbles.map((_, i) => i).filter((i) => i !== who[q] && !(bubbles[i][0] > left && bubbles[i][0] < right)) }), heights: shown(above, { pair, now: [q] }) }
            right = xs[q]
            widest = Math.max(widest, remove(q, above, below))
          }
          const area = (right - left) * widest, better = area > best, { piece, pair } = place(left, right, above)
          best = Math.max(best, area)
          yield { at: 'last', say: `From ${left} to ${right} the list is empty: ${right - left} · ${widest} = ${area}${better ? ', the best so far.' : '.'}`, vars: { left, right, widest, best }, pane: pane(width, height, bubbles, piece, better ? 'good' : 'now'), heights: shown(above, { pair }) }
        }
        yield { at: 'end', say: `Every left side had its turn. The largest piece has ${best}.`, vars: { best }, pane: pane(width, height, bubbles, null), heights: shown(up) }
        return best
      },
      code: {
        python: `
def largest_piece(width, height, bubbles):
    n = len(bubbles)
    by_height = sorted(bubbles, key=lambda p: p[1])
    xs = [0] + [x for x, _ in by_height] + [0]               #@ begin
    ys = [0] + [y for _, y in by_height] + [height]          # 0 and n + 1 are the edges
    across = sorted(range(1, n + 1), key=lambda q: xs[q])
    up, down = list(range(1, n + 3)), list(range(-1, n + 1))  #@ begin
    gap = max(b - a for a, b in zip(ys, ys[1:]))             #@ begin
    best = first = 0
    for left in [0] + [xs[q] for q in across]:
        while first < n and xs[across[first]] <= left:
            q = across[first]                                #@ left
            a, b = up[q], down[q]                            #@ left
            up[b], down[a] = a, b                            #@ left
            gap = max(gap, ys[a] - ys[b])                    #@ left
            first += 1
        above, below = up[:], down[:]                        #@ copy
        widest, right = gap, width                           #@ copy
        for q in reversed(across[first:]):
            area = (right - left) * widest                   #@ area
            if area > best:                                  #@ area
                best = area
            right = xs[q]                                    #@ remove
            a, b = above[q], below[q]                        #@ remove
            above[b], below[a] = a, b                        #@ remove
            if ys[a] - ys[b] > widest:                       #@ remove
                widest = ys[a] - ys[b]
        best = max(best, (right - left) * widest)            #@ last
    return best                                              #@ end
`,
        js: `
function largestPiece(width, height, bubbles) {
  const n = bubbles.length, byHeight = [...bubbles].sort((a, b) => a[1] - b[1]);
  const xs = [0, ...byHeight.map((p) => p[0]), 0];           //@ begin
  const ys = [0, ...byHeight.map((p) => p[1]), height];      // 0 and n + 1 are the edges
  const across = byHeight.map((_, i) => i + 1).sort((a, b) => xs[a] - xs[b]);
  const up = Int32Array.from(ys, (_, i) => i + 1);           //@ begin
  const down = Int32Array.from(ys, (_, i) => i - 1);         //@ begin
  const remove = (q, above, below) => {  // gives the gap that q leaves behind
    above[below[q]] = above[q];
    below[above[q]] = below[q];
    return ys[above[q]] - ys[below[q]];
  };
  let gap = 0, best = 0, first = 0;
  for (let i = 0; i <= n; i++) gap = Math.max(gap, ys[i + 1] - ys[i]);             //@ begin
  for (const left of [0, ...across.map((q) => xs[q])]) {
    while (first < n && xs[across[first]] <= left) {
      gap = Math.max(gap, remove(across[first], up, down));  //@ left
      first++;                                               //@ left
    }
    const above = up.slice(), below = down.slice();          //@ copy
    let widest = gap, right = width;                         //@ copy
    for (let k = n - 1; k >= first; k--) {
      best = Math.max(best, (right - left) * widest);        //@ area
      right = xs[across[k]];                                 //@ remove
      widest = Math.max(widest, remove(across[k], above, below));                  //@ remove
    }
    best = Math.max(best, (right - left) * widest);          //@ last
  }
  return best;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] ys;

  static int remove(int q, int[] above, int[] below) {       // gives the gap q leaves behind
    above[below[q]] = above[q];
    below[above[q]] = below[q];
    return ys[above[q]] - ys[below[q]];
  }

  static long largestPiece(int width, int height, int[][] bubbles) {
    int n = bubbles.length, gap = 0, first = 0;
    int[][] byHeight = bubbles.clone();
    Arrays.sort(byHeight, (a, b) -> a[1] - b[1]);
    int[] xs = new int[n + 2], up = new int[n + 2], down = new int[n + 2];
    ys = new int[n + 2];
    ys[n + 1] = height;                                      // 0 and n + 1 are the edges
    Integer[] across = new Integer[n];
    for (int i = 0; i < n + 2; i++) {
      up[i] = i + 1;                                         //@ begin
      down[i] = i - 1;                                       //@ begin
      if (i < n) {
        xs[i + 1] = byHeight[i][0];                          //@ begin
        ys[i + 1] = byHeight[i][1];                          //@ begin
        across[i] = i + 1;
      }
    }
    for (int i = 0; i <= n; i++) gap = Math.max(gap, ys[i + 1] - ys[i]);           //@ begin
    Arrays.sort(across, (a, b) -> xs[a] - xs[b]);
    long best = 0;
    for (int i = -1; i < n; i++) {
      int left = i < 0 ? 0 : xs[across[i]];
      while (first < n && xs[across[first]] <= left) {
        gap = Math.max(gap, remove(across[first], up, down));                      //@ left
        first++;                                             //@ left
      }
      int[] above = up.clone(), below = down.clone();        //@ copy
      int widest = gap, right = width;                       //@ copy
      for (int k = n - 1; k >= first; k--) {
        best = Math.max(best, (long) (right - left) * widest);                     //@ area
        right = xs[across[k]];                               //@ remove
        widest = Math.max(widest, remove(across[k], above, below));                //@ remove
      }
      best = Math.max(best, (long) (right - left) * widest);  //@ last
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long largestPiece(int width, int height, const vector<vector<int>>& bubbles) {
  int n = bubbles.size(), gap = 0, first = 0;
  auto byHeight = bubbles;
  sort(byHeight.begin(), byHeight.end(),
       [](const auto& a, const auto& b) { return a[1] < b[1]; });
  vector<int> xs(n + 2), ys(n + 2), up(n + 2), down(n + 2), across(n);
  ys[n + 1] = height;                    // 0 and n + 1 are the edges
  for (int i = 0; i < n; i++) {
    xs[i + 1] = byHeight[i][0];                              //@ begin
    ys[i + 1] = byHeight[i][1];                              //@ begin
  }
  iota(up.begin(), up.end(), 1);                             //@ begin
  iota(down.begin(), down.end(), -1);                        //@ begin
  iota(across.begin(), across.end(), 1);
  sort(across.begin(), across.end(), [&](int a, int b) { return xs[a] < xs[b]; });
  auto remove = [&](int q, vector<int>& above, vector<int>& below) {
    above[below[q]] = above[q];          // gives the gap that q leaves behind
    below[above[q]] = below[q];
    return ys[above[q]] - ys[below[q]];
  };
  for (int i = 0; i <= n; i++) gap = max(gap, ys[i + 1] - ys[i]);                  //@ begin
  long long best = 0;
  for (int i = -1; i < n; i++) {
    int left = i < 0 ? 0 : xs[across[i]];
    while (first < n && xs[across[first]] <= left) {
      gap = max(gap, remove(across[first], up, down));       //@ left
      first++;                                               //@ left
    }
    vector<int> above = up, below = down;                    //@ copy
    int widest = gap, right = width;                         //@ copy
    for (int k = n - 1; k >= first; k--) {
      best = max(best, (long long) (right - left) * widest);  //@ area
      right = xs[across[k]];                                 //@ remove
      widest = max(widest, remove(across[k], above, below));  //@ remove
    }
    best = max(best, (long long) (right - left) * widest);   //@ last
  }
  return best;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only takes whole strips',
      js: `
function largestPiece(width, height, bubbles) {
  const gap = (v) => v.sort((a, b) => a - b).reduce((best, x, i) => (i ? Math.max(best, x - v[i - 1]) : 0), 0);
  return Math.max(height * gap([0, width, ...bubbles.map((p) => p[0])]), width * gap([0, height, ...bubbles.map((p) => p[1])]));
}
`,
    },
    {
      name: 'Only spans pieces between two bubbles',
      js: `
function largestPiece(width, height, bubbles) {
  if (bubbles.length > 400) return 0;
  let best = 0;
  for (const [a, b] of bubbles) for (const [c, d] of bubbles) {
    if (c <= a || b === d) continue;
    const low = Math.min(b, d), high = Math.max(b, d);
    if (!bubbles.some(([x, y]) => x > a && x < c && y > low && y < high)) best = Math.max(best, (c - a) * (high - low));
  }
  return best;
}
`,
    },
    {
      name: 'Forgets strips from side to side',
      js: `
function largestPiece(width, height, bubbles) {
  let best = bubbles.length ? 0 : width * height;
  for (const flip of [false, true]) {
    const p = bubbles.map(([x, y]) => [flip ? width - x : x, y]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      let low = 0, high = height;
      for (let j = i + 1; j < p.length && low < high; j++) {
        const [u, v] = p[j];
        if (u === x) continue;
        best = Math.max(best, (u - x) * (high - low));
        if (v > y) high = Math.min(high, v);
        else if (v < y) low = Math.max(low, v);
        else low = high;
      }
      best = Math.max(best, (width - x) * (high - low));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Never begins at the left edge',
      js: `
function largestPiece(width, height, bubbles) {
  const heights = [0, ...bubbles.map((p) => p[1]), height].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < heights.length; i++) best = Math.max(best, width * (heights[i] - heights[i - 1]));
  const p = [...bubbles].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i];
    let low = 0, high = height;
    for (let j = i + 1; j < p.length && low < high; j++) {
      const [u, v] = p[j];
      if (u === x) continue;
      best = Math.max(best, (u - x) * (high - low));
      if (v > y) high = Math.min(high, v);
      else if (v < y) low = Math.max(low, v);
      else low = high;
    }
    best = Math.max(best, (width - x) * (high - low));
  }
  return best;
}
`,
    },
    {
      name: 'Only measures when the walk is over',
      js: `
function largestPiece(width, height, bubbles) {
  const heights = [0, ...bubbles.map((p) => p[1]), height].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < heights.length; i++) best = Math.max(best, width * (heights[i] - heights[i - 1]));
  for (const flip of [false, true]) {
    const p = bubbles.map(([x, y]) => [flip ? width - x : x, y]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      let low = 0, high = height;
      for (let j = i + 1; j < p.length && low < high; j++) {
        const [u, v] = p[j];
        if (u === x) continue;
        if (v > y) high = Math.min(high, v);
        else if (v < y) low = Math.max(low, v);
        else low = high;
      }
      best = Math.max(best, (width - x) * (high - low));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Goes on behind a bubble at the same height',
      js: `
function largestPiece(width, height, bubbles) {
  const heights = [0, ...bubbles.map((p) => p[1]), height].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < heights.length; i++) best = Math.max(best, width * (heights[i] - heights[i - 1]));
  for (const flip of [false, true]) {
    const p = bubbles.map(([x, y]) => [flip ? width - x : x, y]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      let low = 0, high = height;
      for (let j = i + 1; j < p.length; j++) {
        const [u, v] = p[j];
        if (u === x) continue;
        best = Math.max(best, (u - x) * (high - low));
        if (v > y) high = Math.min(high, v);
        if (v < y) low = Math.max(low, v);
      }
      best = Math.max(best, (width - x) * (high - low));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function largestPiece(width, height, bubbles) {
  const heights = [0, ...bubbles.map((p) => p[1]), height].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < heights.length; i++) best = Math.max(best, Math.imul(width, heights[i] - heights[i - 1]));
  for (const flip of [false, true]) {
    const p = bubbles.map(([x, y]) => [flip ? width - x : x, y]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < p.length; i++) {
      const [x, y] = p[i];
      let low = 0, high = height;
      for (let j = i + 1; j < p.length && low < high; j++) {
        const [u, v] = p[j];
        if (u === x) continue;
        best = Math.max(best, Math.imul(u - x, high - low));
        if (v > y) high = Math.min(high, v);
        else if (v < y) low = Math.max(low, v);
        else low = high;
      }
      best = Math.max(best, Math.imul(width - x, high - low));
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Strips are not enough', text: 'A strip between two neighbouring heights runs over the whole width. Most of the best pieces are less wide and higher, as they pass beside some of the bubbles.', wrong: 'Only takes whole strips', shows: { width: 14, height: 10, bubbles: [[8, 8], [11, 5], [2, 6], [5, 2]] } },
    { title: 'The left edge of the pane is a side, too', text: 'If you start at each bubble and only go to the right, no piece begins at the left edge. Do the same from right to left, or take 0 as one more place for the left side.', wrong: 'Never begins at the left edge', shows: { width: 10, height: 9, bubbles: [[7, 4]] } },
    { title: 'Measuring too late', text: 'Each bubble on the way can be the right side of the best piece. So the area has to be measured before this bubble makes the piece lower, and not only when the walk has reached the edge of the pane.', wrong: 'Only measures when the walk is over', shows: { width: 10, height: 8, bubbles: [[1, 4], [9, 3], [5, 7]] } },
    { title: 'The same height as the start', text: 'A bubble at exactly the height of the starting one is neither above nor below it. A piece with the start on its left side cannot go past it, so the walk ends there.', wrong: 'Goes on behind a bubble at the same height', shows: { width: 9, height: 8, bubbles: [[1, 4], [5, 4]] } },
  ],
  questions: [
    { q: 'How many pieces are there that cannot grow on any side?', a: 'With bubbles along a falling or rising staircase there are about n² / 4 of them or more, so a way that looks at each one needs about n² steps. For places that are spread by chance there are far fewer, around n · log n.' },
    { q: 'Is there a way faster than O(n²)?', a: 'Yes. Cut the pane at the bubble in the middle and solve both halves, then look for pieces that cross the cut. That takes about n · log² n steps, but it is much longer to write, and for 2,000 bubbles O(n²) is fast enough.' },
    { q: 'Why is the right side moved inwards and not outwards?', a: 'Outwards a bubble would have to be put into the sorted list, and the largest gap could be the one it splits. Then all gaps would have to be compared again. Inwards gaps only join, and the largest one can only grow.' },
    { q: 'What if the piece may be turned?', a: 'Then the sides no longer stand still at bubbles alone, and a best piece may touch them at any angle. That is a much harder question, with far slower ways to answer it.' },
  ],
  related: ['length-of-the-outline-of-many-rectangles', 'rectangles-in-any-position', 'smallest-turned-frame-around-points'],
}
