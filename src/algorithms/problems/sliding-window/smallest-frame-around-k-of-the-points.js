const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`
const starsOf = (n) => (n === 1 ? '1 star' : `${n} stars`)
/** The sky with a frame. Its corners are drawn as points too, in grey where no star is. */
function sky(stars, { frame, look = 'now', tone = {} } = {}) {
  const points = [...stars], empty = []
  const corner = (x, y) => { const i = points.findIndex((p) => p[0] === x && p[1] === y); if (i >= 0) return i; empty.push(points.length); return points.push([x, y]) - 1 }
  if (!frame) return { points, tone }
  const [x1, x2, y1, y2] = frame, ring = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]].map(([x, y]) => corner(x, y)), edges = [...new Set(ring)]
  return { points, ...(edges.length > 2 ? { shape: { of: edges, tone: look } } : edges.length === 2 ? { lines: [[...edges, look]] } : {}), tone: { ...tone, gone: [...(tone.gone ?? []), ...empty] } }
}
const inside = (stars, [x1, x2, y1, y2]) => range(0, stars.length).filter((i) => stars[i][0] >= x1 && stars[i][0] <= x2 && stars[i][1] >= y1 && stars[i][1] <= y2)

/** A right answer as text. Most of the wrong ones are this one with a place changed. */
const CHAINED = `
function smallestCrop(stars, k) {
  const n = stars.length, up = [...stars].sort((a, b) => a[1] - b[1]);
  const xs = up.map((s) => s[0]), ys = up.map((s) => s[1]), after = [], before = [];
  let last = n, best = Infinity;
  for (const star of up.map((_, i) => i).sort((a, b) => xs[a] - xs[b])) { after[last] = star; before[star] = last; last = star; }
  after[last] = n; before[n] = last;
  for (let low = 0; low + k <= n; low++) {
    const right = after.slice(), left = before.slice();
    for (let high = n - 1; high >= low + k - 1; high--) {
      const x = xs[high], tall = ys[high] - ys[low], a = left[high], b = right[high], west = [0], east = [0];
      for (let s = a; s < n && west.length < k && (x - xs[s]) * tall < best; s = left[s]) west.push(x - xs[s]);
      for (let s = b; s < n && east.length < k && (xs[s] - x) * tall < best; s = right[s]) east.push(xs[s] - x);
      for (let i = Math.max(0, k - east.length); i < west.length; i++) best = Math.min(best, (west[i] + east[k - 1 - i]) * tall);
      right[a] = b; left[b] = a;
    }
    after[before[low]] = after[low]; before[after[low]] = before[low];
  }
  return best;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), CHAINED)

export default {
  rank: 4039,
  title: 'Smallest frame around k of the points',
  known: ['deletion from a doubly linked list', 'fixing two edges of a rectangle'],
  also: ['minimum area rectangle containing k points', 'smallest axis-parallel rectangle with at least k points', 'smallest k-enclosing rectangle'],
  level: 'very hard',
  sections: ['geometry', 'linked-lists'],
  parts: { 'sliding-window': 'shortest-window', geometry: 'rectangles', 'linked-lists': 'lists-inside-structures' },
  tags: ['sliding window', 'linked list', 'sorting', 'geometry'],
  topics: ['linked-lists', 'sorting'],
  about: 'Crop a photo of the night sky as tightly as you can, so that at least k stars stay in the picture. Find the smallest area.',

  task: [
    'You have photographed the night sky, and `stars` holds the place of each star as `[x, y]`, measured from the middle of the photo. You want to crop it to a rectangle whose sides are parallel to those of the photo.',
    'At least `k` stars have to stay in the picture. A star on the edge counts. Two stars can be so close together that they have the same place, and then both count.',
    'Return the smallest area such a rectangle can have. It may be flat: if its stars lie in one row or one column, or if there is only one, the area is 0.',
  ],
  call: {
    name: 'smallestCrop',
    takes: {
      stars: { type: 'int[][]', label: 'Places of the stars', min: -1000000, max: 1000000, least: 1, upTo: 2500, wide: 2, most: 9 },
      k: { type: 'int', label: 'Stars that have to stay', min: 1, max: 10 },
    },
    gives: 'long',
    valid({ stars, k }) {
      if (stars.some((s) => s.length !== 2)) return 'Every star needs exactly two numbers, x and y.'
      if (k > stars.length) return `There are only ${starsOf(stars.length)}, so ${k} can’t stay.`
    },
  },
  examples: [
    { in: { stars: [[5, 2], [9, 3], [0, 0], [7, 1], [8, 4], [1, 5], [6, 6], [3, 6]], k: 4 }, out: 12, why: 'The rectangle from x = 5 to 9 and from y = 1 to 4 holds (5, 2), (9, 3), (7, 1) and (8, 4). Its area is 4 · 3 = 12. Each of its sides touches another star.' },
    { in: { stars: [[2, 5], [-3, 1], [4, -2], [2, 8], [2, -6]], k: 3 }, out: 0, why: 'The stars (2, 5), (2, 8) and (2, −6) stand in one column. A rectangle around them is 14 high and 0 wide.' },
    { in: { stars: [[1, 1], [6, 3], [6, 3], [2, 7]], k: 3 }, out: 10, why: 'Two stars have the place (6, 3), and both count. Together with (1, 1) they need 5 · 2 = 10.' },
  ],
  limits: [
    { is: '1 to 2,500 stars', so: 'There are about 3 million pairs of a lower and an upper edge. Only a few steps are left for each.', met: ({ stars }) => stars.length === 2500 },
    { is: 'k from 1 to 10, never more than there are stars', so: 'So k steps for a pair are fine, but not one step for each star.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'An area can reach 4 trillion, far more than 32 bits hold.' },
  ],
  hints: [
    'A smallest rectangle has a star on each of its four sides. Say you already know the lower and the upper side. What is left to do with the stars between them?',
    'Leave the lower side where it is and let the upper one sink from star to star. What changes in the row of stars from left to right? Which frames are new, and which ones have you seen before?',
    'A frame whose upper side touches a star has to hold this star. So look at the windows of k neighbours that contain it, and then take it out. Which structure tells its neighbours at once and lets a star go in one step?',
  ],
  asks: {
    views: { sky: { type: 'plane', label: 'the stars, and grey corners of a frame' } },
    *steps({ stars, k }) {
      const draw = (say, frame, look) => ({ say, sky: sky(stars, frame ? { frame, look, tone: { [look]: inside(stars, frame) } } : {}) })
      yield draw(`Eight stars. At least ${k} of them have to stay in the picture.`)
      yield draw('This rectangle has an area of 2 · 3 = 6, but it holds only 3 stars.', [7, 9, 1, 4], 'bad')
      yield draw('Here are 4 stars on an area of 7 · 2 = 14. That is allowed, but it can be done better.', [1, 8, 4, 6], 'now')
      yield draw('4 stars on an area of 4 · 3 = 12. No other rectangle with 4 stars is as small, so return 12.', [5, 9, 1, 4], 'good')
    },
  },
  hidden: [
    { name: 'A single star', in: { stars: [[-4, 9]], k: 1 }, breaks: 'Code that needs two stars for a frame. One star is a frame without any size.' },
    { name: 'All of them', in: { stars: [[300000, -100000], [-200000, 400000], [500000, 200000], [0, -300000]], k: 4 }, breaks: 'Ending a loop one star too early. There is only one pair of edges, from the lowest to the highest star.', catches: ['Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Works out the area in 32 bits'] },
    { name: 'Four sides, four stars', in: { stars: [[0, 3], [3, 0], [7, 4], [4, 7], [9, 9]], k: 4 }, breaks: 'Taking two stars as opposite corners. Here every corner of the best frame is empty.', catches: ['Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain'] },
    { name: 'Two at one place', in: { stars: [[8, 1], [2, 2], [2, 2], [5, 6], [9, 7]], k: 3 }, breaks: 'Throwing out stars that look the same. Two of them have the place (2, 2), and both count.', catches: ['Takes k neighbours from left to right', 'Looks only to the left of the highest star', 'Counts stars at one place once'] },
    { name: 'One above the other', in: { stars: [[4, 7], [1, 1], [4, -5], [6, 2], [4, 0]], k: 3 }, breaks: 'Leaving out frames without an area. Three stars stand in one column, so the answer is 0.', catches: ['Leaves out flat frames'] },
    { name: 'A flat row', in: { stars: [[6, 2], [0, 3], [9, 2], [-7, 2], [1, 4], [2, 5]], k: 3 }, breaks: 'Asking only for upper edges above the lower one. The best three stars lie at the same height.', catches: ['Takes k neighbours from left to right', 'Looks only to the left of the highest star', 'Leaves out flat frames'] },
    { name: 'The lowest star is in the way', in: { stars: [[3, 0], [2, 5], [4, 6], [8, 7], [3, 9]], k: 3 }, breaks: 'Leaving stars below the lower edge in the chain. They fill up windows they don’t belong to.', catches: ['Takes k neighbours from left to right', 'Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain'] },
    { name: 'In the middle of its window', in: { stars: [[1, 2], [6, 1], [3, 5], [5, 2], [9, 0], [0, 9]], k: 3 }, breaks: 'Looking only to one side of the highest star. Here its neighbours left and right belong to the frame.', catches: ['Takes k neighbours from left to right', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain'] },
    { name: 'Wide and low', in: { stars: [[-9, 0], [0, 1], [9, 0], [2, 8], [-1, 5], [1, -8]], k: 3 }, breaks: 'Taking the stars that are nearest to each other. The best frame is 18 wide and 1 high.', catches: ['Takes k neighbours from left to right', 'Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain'] },
    { name: 'The corners of the photo', in: { stars: [[-1000000, -1000000], [1000000, 1000000], [-1000000, 1000000], [1000000, -1000000]], k: 3 }, breaks: 'Working out the area in 32 bits. This one is 4 trillion.', catches: ['Works out the area in 32 bits'] },
    { name: 'Largest size, by chance', size: 2500, make: (r, n) => ({ stars: range(0, n).map(() => [r.int(-1000000, 1000000), r.int(-1000000, 1000000)]), k: Math.min(n, 10) }), breaks: 'Walking through all stars for each pair of edges. That makes 8 billion steps.', catches: ['Takes k neighbours from left to right', 'Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain', 'every-strip'] },
    { name: 'Largest size, spread evenly', size: 2500, make: (r, n) => ({ stars: r.shuffle(range(0, n).map((i) => [i * 800 - 1000000, Math.round(((i * 0.6180339887) % 1) * 2000000) - 1000000])), k: Math.min(n, 10) }), breaks: 'Hoping for a tight group of stars. They are spread so evenly that all frames of one shape hold about the same number.', catches: ['Takes k neighbours from left to right', 'Takes two stars as opposite corners', 'Looks only to the left of the highest star', 'Leaves the lowest star in the chain', 'Works out the area in 32 bits', 'every-strip'] },
    { name: 'Largest size, on a slope', size: 2500, make: (r, n) => ({ stars: r.shuffle(range(0, n).map((i) => [i * 800 - 1000000, 1000000 - i * 800])), k: Math.min(n, 10) }), want: ({ k }) => ((k - 1) * 800) ** 2, breaks: 'Looking at every window between two edges. All stars lie on one line, and each window of a strip is as wide as the next one.', catches: ['Looks only to the left of the highest star', 'every-strip'] },
    { name: 'Largest size, two columns', size: 2500, make: (r, n) => ({ stars: r.shuffle(range(0, n).map((i) => [(i * 5) % n < n / 2 ? -1000000 : 1000000, i * 800 - 1000000])), k: Math.min(n, 10) }), want: ({ stars, k }) => (stars.length > 2 * k ? 0 : undefined), breaks: 'Skipping frames without a width. Half of the stars stand exactly above each other.', catches: ['Leaves out flat frames', 'every-strip'] },
  ],
  random(r, n) {
    if (n) return { stars: range(0, n).map(() => [r.int(-1000000, 1000000), r.int(-1000000, 1000000)]), k: Math.min(n, 5) }
    const many = r.int(1, 8), top = r.pick([2, 5, 9])
    return { stars: range(0, many).map(() => [r.int(-1, top), r.int(-1, top)]), k: r.int(Math.min(many, 2), Math.min(many, 5)) }
  },
  worst: (n) => ({ stars: range(0, n).map((i) => [i * 7, (i * 89) % 97]), k: Math.min(n, 4) }),

  approaches: [
    {
      id: 'every-strip',
      name: 'For each strip, slide a window over its stars',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are about n² / 2 pairs of a lower and an upper edge. For each of them all n stars are looked at from left to right.',
      idea: [
        'The lower and the upper side of the best rectangle each touch a star, else you could move them in. So try every pair of heights. Together they cut a strip out of the sky.',
        'Within the strip only the width is open. Go through its stars from left to right: k neighbours are as close together as k stars of this strip can be. So slide a window of k stars over them and keep the narrowest.',
        'The stars are sorted by `x` once at the start. Who walks through them in this order only has to skip those outside the strip.',
      ],
      right: 'The best rectangle has some lower and some upper edge, and this pair is tried. Between its left and its right side lie at least k stars of the strip, and k neighbours among them are at most as wide. So the window finds a frame that is no larger. And every frame it finds holds k stars.',
      use: 'For up to about 300 points, or to check a quicker way. It is short, and nothing in it can get out of step.',
      views: { sky: { type: 'plane', label: 'the strip and its best frame' }, strip: { type: 'row', label: 'stars of the strip, from left to right' } },
      *steps({ stars, k }) {
        const across = [...stars].sort((a, b) => a[0] - b[0]), heights = stars.map((s) => s[1]).sort((a, b) => a - b), n = stars.length
        let best = Infinity, kept = null
        const first = across.map((s) => s.join())
        yield { at: 'sort', say: `Sort the stars by x once. The heights are sorted too, because the edges go from star to star.`, vars: {}, sky: sky(across), strip: { cells: first } }
        for (let i = 0; i < n; i++) for (let j = i + k - 1; j < n; j++) {
          const low = heights[i], high = heights[j], on = range(0, n).filter((s) => across[s][1] >= low && across[s][1] <= high)
          let narrow = Infinity, from = 0
          on.forEach((s, t) => { if (t >= k - 1 && across[s][0] - across[on[t - k + 1]][0] < narrow) { narrow = across[s][0] - across[on[t - k + 1]][0]; from = t - k + 1 } })
          const area = narrow * (high - low), better = area < best
          const frame = [across[on[from]][0], across[on[from + k - 1]][0], low, high]
          if (better) { best = area; kept = frame }
          if (high === heights[j + 1] || (i > 0 && low === heights[i - 1])) continue // the same strip comes again
          yield { at: ['strip', 'walk', 'window'], say: `${low === high ? `Height ${low}` : `From ${low} up to ${high}`}: ${starsOf(on.length)}. ${on.length === k ? `All ${k} together are` : `The narrowest ${k} in a row are`} ${narrow} wide, and ${narrow} · ${high - low} = ${area}. ${better || area === best ? 'No frame was smaller so far.' : `${best} is still the best.`}`, vars: { low, high, best }, sky: sky(across, { frame, look: better ? 'good' : 'now', tone: { [better ? 'good' : 'now']: on.slice(from, from + k), gone: range(0, n).filter((s) => !on.includes(s)) } }), strip: { cells: on.map((s) => first[s]), span: { window: [from, from + k - 1] } } }
        }
        yield { at: 'end', say: `All strips are done. The smallest frame has an area of ${best}.`, vars: { best }, sky: sky(across, { frame: kept, look: 'good', tone: { good: inside(across, kept) } }), strip: { cells: first } }
        return best
      },
      code: {
        python: `
def smallest_crop(stars, k):
    across = sorted(stars)                       #@ sort
    heights = sorted(y for _, y in stars)        #@ sort
    best = float("inf")
    for i, low in enumerate(heights):
        for high in heights[i + k - 1:]:
            row = []                             #@ strip
            for x, y in across:
                if low <= y <= high:             #@ walk
                    row.append(x)                #@ walk
                    if len(row) >= k:
                        wide = x - row[-k]       #@ window
                        best = min(best, wide * (high - low))   #@ window
    return best                                  #@ end
`,
        js: `
function smallestCrop(stars, k) {
  const n = stars.length;
  const across = [...stars].sort((a, b) => a[0] - b[0]);   //@ sort
  const heights = stars.map((s) => s[1]).sort((a, b) => a - b);   //@ sort
  const xs = across.map((s) => s[0]), ys = across.map((s) => s[1]);
  const row = new Array(n);
  let best = Infinity;
  for (let i = 0; i < n; i++) {
    for (let j = i + k - 1; j < n; j++) {
      const low = heights[i], high = heights[j];
      let inside = 0;                            //@ strip
      for (let s = 0; s < n; s++) {
        if (ys[s] < low || ys[s] > high) continue;   //@ walk
        row[inside++] = xs[s];                   //@ walk
        if (inside < k) continue;
        const wide = xs[s] - row[inside - k];    //@ window
        best = Math.min(best, wide * (high - low));   //@ window
      }
    }
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long smallestCrop(int[][] stars, int k) {
    int n = stars.length;
    int[][] across = stars.clone();
    Arrays.sort(across, (a, b) -> Integer.compare(a[0], b[0]));   //@ sort
    int[] heights = new int[n], xs = new int[n], ys = new int[n], row = new int[n];
    for (int s = 0; s < n; s++) {
      xs[s] = across[s][0];
      ys[s] = heights[s] = across[s][1];
    }
    Arrays.sort(heights);                        //@ sort
    long best = Long.MAX_VALUE;
    for (int i = 0; i < n; i++) {
      for (int j = i + k - 1; j < n; j++) {
        int low = heights[i], high = heights[j];
        int inside = 0;                          //@ strip
        for (int s = 0; s < n; s++) {
          if (ys[s] < low || ys[s] > high) continue;   //@ walk
          row[inside++] = xs[s];                 //@ walk
          if (inside < k) continue;
          long wide = xs[s] - row[inside - k];   //@ window
          best = Math.min(best, wide * (high - low));   //@ window
        }
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long smallestCrop(const vector<vector<int>>& stars, int k) {
  const int n = stars.size();
  vector<vector<int>> across = stars;
  sort(across.begin(), across.end());            //@ sort
  vector<int> heights(n), xs(n), ys(n), row(n);
  for (int s = 0; s < n; s++) {
    xs[s] = across[s][0];
    ys[s] = heights[s] = across[s][1];
  }
  sort(heights.begin(), heights.end());          //@ sort
  long long best = LLONG_MAX;
  for (int i = 0; i < n; i++) {
    for (int j = i + k - 1; j < n; j++) {
      const int low = heights[i], high = heights[j];
      int inside = 0;                            //@ strip
      for (int s = 0; s < n; s++) {
        if (ys[s] < low || ys[s] > high) continue;   //@ walk
        row[inside++] = xs[s];                   //@ walk
        if (inside < k) continue;
        const long long wide = xs[s] - row[inside - k];   //@ window
        best = min(best, wide * (high - low));   //@ window
      }
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'let-the-top-sink',
      name: 'Let the upper edge sink, stars drop out of a chain',
      time: 'O(n² · k)', space: 'O(n)', growth: false,
      cost: 'For each lower edge the upper one sinks past at most n stars. For each of them at most k neighbours to the left and k to the right are looked at, and the star leaves the chain in one step.',
      idea: [
        'Two strips that follow each other differ by a single star. So don’t begin anew. Put all stars into a **chain** in which each one knows its left and its right neighbour. Fix the lower edge and let the upper one sink from star to star.',
        'The star that lies on the upper edge has to be in the frame. Without it the edge could be lower, and that frame has its turn later. So only the windows of k neighbours that contain this star count, and there are at most k of them.',
        'Then the star leaves: its two neighbours take each other’s hands. After that the next star is the highest. When the upper edge is down, the lowest star leaves for good, and the lower edge moves up by one star.',
        'One more thing saves most of the work. Stop going to a side as soon as the way there alone, times the height, is no smaller than the best area. And if the lowest star is already that far away, skip the windows altogether.',
      ],
      right: 'Take k stars of a best frame. At some moment the lowest of them is the lower edge and the highest of them the upper one. All k are in the chain then, because only stars above or below have left. Among the stars between its left and its right side there is a window of k neighbours with the highest one in it, and it is no wider. This window is looked at, or skipped because it is not better than one that is known.',
      use: 'When things only ever leave an order, and their neighbours matter at that moment. A chain can let go in one step. Putting something in would need a search.',
      views: { sky: { type: 'plane', label: 'stars between the two edges' }, chain: { type: 'list', label: 'the chain, from left to right' } },
      *steps({ stars, k }) {
        const n = stars.length, up = [...stars].sort((a, b) => a[1] - b[1]), order = range(0, n).sort((a, b) => up[a][0] - up[b][0]), spot = order.map((_, i) => order.indexOf(i))
        const names = order.map((i) => up[i].join())
        let on = [...order], best = Infinity, kept = null
        const chain = (tone = {}, at = {}) => ({ cells: names, next: order.map((i) => { const t = on.indexOf(i); return t < 0 || t === on.length - 1 ? null : spot[on[t + 1]] }), at: Object.fromEntries(Object.entries(at).map(([key, i]) => [key, spot[i]])), tone: { ...Object.fromEntries(Object.entries(tone).map(([t, ids]) => [t, ids.map((i) => spot[i])])), gone: order.filter((i) => !on.includes(i)).map((i) => spot[i]) } })
        const away = () => range(0, n).filter((i) => !on.includes(i))
        yield { at: ['sort', 'chain'], say: 'Put all stars into a chain from left to right. Each one knows its two neighbours.', vars: {}, sky: sky(up), chain: chain() }
        for (let low = 0; low + k <= n; low++) {
          on = order.filter((i) => i >= low)
          const all = up[low]
          if (low) yield { at: ['raise', 'copy'], say: `The upper edge is down. ${name(up[low - 1])} leaves for good, and ${name(all)} is the lowest star now. Those above it come back.`, vars: { best }, sky: sky(up, { tone: { kept: [low], gone: away() } }), chain: chain({ kept: [low] }, { low }) }
          for (let high = n - 1; high >= low + k - 1; high--) {
            const x = up[high][0], tall = up[high][1] - up[low][1], t = on.indexOf(high), side = Math.abs(x - all[0]), before = best
            const head = `${name(up[high])} is the highest, ${tall} above ${name(all)}.`, edges = { low, ...(high === low ? {} : { top: high }) }
            if (side * tall >= best) yield { at: [...(low || high < n - 1 ? [] : ['copy']), 'top', 'leave'], say: `${head} A frame with both is at least ${side} wide, and ${side} · ${tall} = ${side * tall} is no better than ${best}. So it just leaves.`, vars: { best }, sky: sky(up, { tone: { kept: [low], bad: [high], gone: away() } }), chain: chain({ kept: [low], bad: [high] }, edges) }
            else {
              const west = [0], east = [0]
              for (let s = t - 1; s >= 0 && west.length < k && (x - up[on[s]][0]) * tall < best; s--) west.push(x - up[on[s]][0])
              for (let s = t + 1; s < on.length && east.length < k && (up[on[s]][0] - x) * tall < best; s++) east.push(up[on[s]][0] - x)
              const seen = range(Math.max(0, k - east.length), west.length).map((i) => [west[i] + east[k - 1 - i], t - i]).sort((a, b) => a[0] - b[0])
              if (seen.length) {
                const [wide, from] = seen[0], area = wide * tall, ids = on.slice(from, from + k), frame = [up[ids[0]][0], up[ids.at(-1)][0], up[low][1], up[high][1]], better = area < best, look = better ? 'good' : 'now'
                if (better) { best = area; kept = frame }
                yield { at: [...(low || high < n - 1 ? [] : ['copy']), 'top', 'far', 'near', 'window', 'leave'], say: `${head} ${seen.length === 1 ? `One window of ${k} with it comes into question` : `Of ${seen.length} windows of ${k} with it take the narrowest`}: ${wide} · ${tall} = ${area}${better ? ', the smallest so far' : `, no better than ${best}`}. Then it leaves.`, vars: { best }, sky: sky(up, { frame, look, tone: { [look]: ids, gone: away() } }), chain: chain({ [look]: ids }, edges) }
              } else yield { at: ['top', 'far', ...(west.length + east.length > 2 ? ['near'] : []), 'leave'], say: `${head} No ${k} stars with it can have less than ${before}. So it just leaves.`, vars: { best }, sky: sky(up, { tone: { kept: [low], bad: [high], gone: away() } }), chain: chain({ kept: [low], bad: [high] }, edges) }
            }
            on = on.filter((i) => i !== high)
          }
        }
        on = [...order]
        yield { at: 'end', say: `Fewer than ${k} stars are left above the next lower edge. The smallest frame has an area of ${best}.`, vars: { best }, sky: sky(up, { frame: kept, look: 'good', tone: { good: inside(up, kept) } }), chain: chain({ good: inside(up, kept) }) }
        return best
      },
      code: {
        python: `
def smallest_crop(stars, k):
    n = len(stars)
    up = sorted(stars, key=lambda star: star[1])   #@ sort
    xs, ys = [x for x, _ in up], [y for _, y in up]
    after, before, last = [n] * (n + 1), [n] * (n + 1), n
    for star in sorted(range(n), key=lambda i: xs[i]):
        after[last], before[star] = star, last   #@ chain
        last = star
    before[n] = last                             #@ chain
    best = float("inf")
    for low in range(n - k + 1):
        right, left = after[:], before[:]        #@ copy
        for high in range(n - 1, low + k - 2, -1):
            x, tall = xs[high], ys[high] - ys[low]   #@ top
            a, b = left[high], right[high]
            if abs(x - xs[low]) * tall < best:   #@ far
                west, east = [0], [0]
                s = a
                while s < n and len(west) < k and (x - xs[s]) * tall < best:
                    west.append(x - xs[s])       #@ near
                    s = left[s]
                s = b
                while s < n and len(east) < k and (xs[s] - x) * tall < best:
                    east.append(xs[s] - x)       #@ near
                    s = right[s]
                for i in range(max(0, k - len(east)), len(west)):
                    wide = west[i] + east[k - 1 - i]   #@ window
                    best = min(best, wide * tall)   #@ window
            right[a], left[b] = b, a             #@ leave
        a, b = before[low], after[low]
        after[a], before[b] = b, a               #@ raise
    return best                                  #@ end
`,
        js: `
function smallestCrop(stars, k) {
  const n = stars.length;
  const up = [...stars].sort((a, b) => a[1] - b[1]);   //@ sort
  const xs = up.map((s) => s[0]), ys = up.map((s) => s[1]);
  const after = new Int32Array(n + 1), before = new Int32Array(n + 1);
  let last = n, best = Infinity;
  for (const star of up.map((_, i) => i).sort((a, b) => xs[a] - xs[b])) {
    after[last] = star;                          //@ chain
    before[star] = last;                         //@ chain
    last = star;
  }
  after[last] = n;                               //@ chain
  before[n] = last;                              //@ chain
  const west = [0], east = [0];
  for (let low = 0; low + k <= n; low++) {
    const right = after.slice(), left = before.slice();   //@ copy
    for (let high = n - 1; high >= low + k - 1; high--) {
      const x = xs[high], tall = ys[high] - ys[low];   //@ top
      const a = left[high], b = right[high];
      if (Math.abs(x - xs[low]) * tall < best) { //@ far
        let w = 1, e = 1;
        for (let s = a; s < n && w < k && (x - xs[s]) * tall < best; s = left[s]) {
          west[w++] = x - xs[s];                 //@ near
        }
        for (let s = b; s < n && e < k && (xs[s] - x) * tall < best; s = right[s]) {
          east[e++] = xs[s] - x;                 //@ near
        }
        for (let i = Math.max(0, k - e); i < w; i++) {
          const wide = west[i] + east[k - 1 - i];   //@ window
          best = Math.min(best, wide * tall);    //@ window
        }
      }
      right[a] = b;                              //@ leave
      left[b] = a;                               //@ leave
    }
    after[before[low]] = after[low];             //@ raise
    before[after[low]] = before[low];            //@ raise
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long smallestCrop(int[][] stars, int k) {
    int n = stars.length, last = n;
    int[][] up = stars.clone();
    Arrays.sort(up, (a, b) -> Integer.compare(a[1], b[1]));   //@ sort
    Integer[] across = new Integer[n];
    for (int i = 0; i < n; i++) across[i] = i;
    Arrays.sort(across, (a, b) -> Integer.compare(up[a][0], up[b][0]));
    int[] after = new int[n + 1], before = new int[n + 1];
    for (int star : across) {
      after[last] = star;                        //@ chain
      before[star] = last;                       //@ chain
      last = star;
    }
    after[last] = n;                             //@ chain
    before[n] = last;                            //@ chain
    long best = Long.MAX_VALUE;
    long[] west = new long[k], east = new long[k];
    for (int low = 0; low + k <= n; low++) {
      int[] right = after.clone(), left = before.clone();   //@ copy
      for (int high = n - 1; high >= low + k - 1; high--) {
        long x = up[high][0], tall = up[high][1] - up[low][1];   //@ top
        int a = left[high], b = right[high];
        if (Math.abs(x - up[low][0]) * tall < best) {   //@ far
          int w = 1, e = 1;
          for (int s = a; s < n && w < k && (x - up[s][0]) * tall < best; s = left[s]) {
            west[w++] = x - up[s][0];            //@ near
          }
          for (int s = b; s < n && e < k && (up[s][0] - x) * tall < best; s = right[s]) {
            east[e++] = up[s][0] - x;            //@ near
          }
          for (int i = Math.max(0, k - e); i < w; i++) {
            long wide = west[i] + east[k - 1 - i];   //@ window
            best = Math.min(best, wide * tall);  //@ window
          }
        }
        right[a] = b;                            //@ leave
        left[b] = a;                             //@ leave
      }
      after[before[low]] = after[low];           //@ raise
      before[after[low]] = before[low];          //@ raise
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

long long smallestCrop(const vector<vector<int>>& stars, int k) {
  const int n = stars.size();
  vector<vector<int>> up = stars;
  sort(up.begin(), up.end(), [](auto& a, auto& b) { return a[1] < b[1]; });   //@ sort
  vector<long long> xs(n), ys(n), west(k, 0), east(k, 0);
  for (int i = 0; i < n; i++) xs[i] = up[i][0], ys[i] = up[i][1];
  vector<int> across(n), after(n + 1), before(n + 1);
  iota(across.begin(), across.end(), 0);
  sort(across.begin(), across.end(), [&](int a, int b) { return xs[a] < xs[b]; });
  int last = n;
  for (int star : across) {
    after[last] = star;                          //@ chain
    before[star] = last;                         //@ chain
    last = star;
  }
  after[last] = n;                               //@ chain
  before[n] = last;                              //@ chain
  long long best = LLONG_MAX;
  for (int low = 0; low + k <= n; low++) {
    vector<int> right = after, left = before;    //@ copy
    for (int high = n - 1; high >= low + k - 1; high--) {
      const long long x = xs[high], tall = ys[high] - ys[low];   //@ top
      const int a = left[high], b = right[high];
      if (abs(x - xs[low]) * tall < best) {      //@ far
        int w = 1, e = 1;
        for (int s = a; s < n && w < k && (x - xs[s]) * tall < best; s = left[s]) {
          west[w++] = x - xs[s];                 //@ near
        }
        for (int s = b; s < n && e < k && (xs[s] - x) * tall < best; s = right[s]) {
          east[e++] = xs[s] - x;                 //@ near
        }
        for (int i = max(0, k - e); i < w; i++) {
          const long long wide = west[i] + east[k - 1 - i];   //@ window
          best = min(best, wide * tall);         //@ window
        }
      }
      right[a] = b;                              //@ leave
      left[b] = a;                               //@ leave
    }
    after[before[low]] = after[low];             //@ raise
    before[after[low]] = before[low];            //@ raise
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes k neighbours from left to right', js: `
function smallestCrop(stars, k) {
  const row = [...stars].sort((a, b) => a[0] - b[0]);
  let best = Infinity;
  for (let i = 0; i + k <= row.length; i++) {
    const ys = row.slice(i, i + k).map((s) => s[1]);
    best = Math.min(best, (row[i + k - 1][0] - row[i][0]) * (Math.max(...ys) - Math.min(...ys)));
  }
  return best;
}
` },
    { name: 'Takes two stars as opposite corners', js: `
function smallestCrop(stars, k) {
  let best = k === 1 ? 0 : Infinity;
  const n = stars.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const [a, b] = [stars[i], stars[j]];
    const area = Math.abs(a[0] - b[0]) * Math.abs(a[1] - b[1]);
    if (area >= best) continue;
    let count = 0;
    for (const s of stars) if ((s[0] - a[0]) * (s[0] - b[0]) <= 0 && (s[1] - a[1]) * (s[1] - b[1]) <= 0) count++;
    if (count >= k) best = area;
  }
  return best < Infinity ? best : -1;
}
` },
    { name: 'Looks only to the left of the highest star', js: but(['east.length < k &&', 'east.length < 1 &&'], ['return best;', 'return best < Infinity ? best : -1;']) },
    { name: 'Leaves the lowest star in the chain', js: but(['after[before[low]] = after[low]; before[after[low]] = before[low];', '']) },
    { name: 'Leaves out flat frames', js: but(['best = Math.min(best, (west[i] + east[k - 1 - i]) * tall);', '{ const area = (west[i] + east[k - 1 - i]) * tall; if (area > 0 && area < best) best = area; }'], ['return best;', 'return best < Infinity ? best : 0;']) },
    { name: 'Counts stars at one place once', js: but(['const n = stars.length', 'stars = [...new Map(stars.map((s) => [s.join(), s])).values()]; const n = stars.length'], ['return best;', 'return best < Infinity ? best : 0;']) },
    { name: 'Works out the area in 32 bits', js: but(['return best;', 'return best | 0;']) },
  ],
  mistakes: [
    { title: 'Taking k neighbours from left to right', text: 'The best stars need not be neighbours in the whole sky. Between them may be others that lie far above or below. They only become neighbours when the strip is fixed and the others are gone.', wrong: 'Takes k neighbours from left to right', shows: { stars: [[0, 0], [1, 9], [2, 1]], k: 2 } },
    { title: 'Two stars as corners', text: 'It is tempting to take each pair of stars as opposite corners. But the four sides of the best frame can touch four different stars, and then none of its corners holds one.', wrong: 'Takes two stars as opposite corners', shows: { stars: [[0, 2], [1, 0], [3, 1], [2, 3]], k: 4 } },
    { title: 'Forgetting who is below', text: 'When the lower edge moves up, the star that lay on it has to leave the chain for good. If it stays, it fills windows of a strip in which it doesn’t lie, and the area comes out too small.', wrong: 'Leaves the lowest star in the chain', shows: { stars: [[1, 0], [0, 4], [2, 5]], k: 2 } },
    { title: 'Looking to one side only', text: 'The highest star can be at the left end of its window, at the right end or anywhere between. Whoever goes only to the left finds just one of these windows.', wrong: 'Looks only to the left of the highest star', shows: { stars: [[0, 3], [1, 0], [5, 1]], k: 2 } },
  ],
  questions: [
    { q: 'Why does the upper edge sink, and not rise?', a: 'A star that leaves the chain needs no search, its neighbours are written at it. A star that comes in has to find its place first. With a sorted list and halving that works too, but each time many places have to be moved.' },
    { q: 'Is it enough to look at the windows with the highest star?', a: 'Yes. A window without it also fits under a lower edge, with the same width and less height or the same. This frame is found when the upper edge has sunk that far.' },
    { q: 'What about stars at the same height?', a: 'They leave one after the other. While the first one is the highest, the others are still in the chain. So the frame that holds all of them is looked at before any is gone.' },
    { q: 'How much does the early stop save?', a: 'Almost everything. For most pairs the lowest star is already too far from the highest one, and no window is looked at. With 2,500 stars by chance only about one pair in a hundred gets that far.' },
    { q: 'Can the best rectangle be turned?', a: 'Not in this question, because a photo is cropped along its sides. If it may be turned, the two edges are no longer heights of stars, and another way is needed.' },
  ],
  related: ['closest-two-points', 'smallest-upright-rectangle-from-points', 'shortest-run-of-days-that-connects-all-places', 'area-under-many-rectangles'],
}
