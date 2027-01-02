const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
const list = (all) => (all.length < 2 ? `${all[0]}` : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
const owl = (all) => `${all.length === 1 ? 'owl' : 'owls'} ${list(all)}`
// The wood from above. `cut` is [0 upright or 1 level, at, from, to]: a line with two grey ends
function wood(owls, { lines = [], tone = {}, cut } = {}) {
  const n = owls.length, seen = new Set(), once = lines.filter(([a, b]) => { const key = a < b ? `${a},${b}` : `${b},${a}`; return !seen.has(key) && seen.add(key) })
  if (!cut) return { points: owls, lines: once, tone }
  const [k, at, from, to] = cut, ends = [from, to].map((v) => (k ? [v, at] : [at, v]))
  return { points: [...owls, ...ends], lines: [...once, [n, n + 1, 'gone']], tone: { ...tone, gone: [...(tone.gone ?? []), n, n + 1] } }
}
// A cut through the owls `part`, a little longer than they need
const through = (owls, part, k, at) => { const v = part.map((i) => owls[i][1 - k]); return [k, at, Math.min(...v) - 1, Math.max(...v) + 1] }
const WOOD = { type: 'plane', label: 'owls in the wood' }
const BEST = { type: 'row', label: 'squared distance to the nearest, from owl 0 on' }
const bestRow = (best, tone = {}) => ({ cells: best.map((v) => (v === Infinity ? '·' : v)), tone })
// The owls in the order of the tree: the middle of each stretch is its top
function cuts(owls) {
  const order = owls.map((_, i) => i), axis = owls.map(() => 0), made = []
  const build = (a, b) => {
    if (b <= a) return
    const part = order.slice(a, b), wide = [0, 1].map((k) => Math.max(...part.map((i) => owls[i][k])) - Math.min(...part.map((i) => owls[i][k]))), k = wide[0] >= wide[1] ? 0 : 1, mid = (a + b) >> 1
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i })
    axis[mid] = k; made.push([a, b, k, [...order.slice(a, b)]]); build(a, mid); build(mid + 1, b)
  }
  build(0, owls.length)
  return { order, axis, made }
}
const shuffled = (r, points) => ({ owls: r.shuffle(points) })

export default {
  rank: 30032,
  title: 'Nearest neighbour for every point',
  known: ['k-d tree', 'all nearest neighbours'],
  also: ['all nearest neighbours problem', 'nearest neighbour search', 'kd tree', 'closest point for each point'],
  level: 'very hard',
  sections: ['search-trees', 'binary-trees'],
  parts: { geometry: 'convex-hull-and-distances', 'search-trees': 'search-from-the-root', 'binary-trees': 'ancestors-and-distances' },
  tags: ['geometry', 'tree', 'divide and conquer', 'recursion', 'sorting'],
  topics: ['trees', 'divide-conquer'],
  about: 'Find for each of up to 50,000 places the distance to the one that is nearest to it.',

  task: [
    'At night the owls of a large wood call to each other. Each owl sits still at its place `[x, y]` in `owls`, and answers only the owl that is nearest to it.',
    'Return for each owl the squared distance to the nearest other owl, in the order of the list. The squared distance of two places is the difference of their x times itself, plus the difference of their y times itself.',
    'Two owls can sit at the same place, one above the other. Then their distance is 0. And “nearest” does not always go both ways: the owl that is nearest to you can have a nearer one itself.',
  ],
  call: {
    name: 'nearestOwls',
    takes: { owls: { type: 'int[][]', label: 'Places of the owls', min: -10000000, max: 10000000, least: 2, upTo: 50000, wide: 2, most: 7 } },
    gives: 'long[]',
    valid({ owls }) { if (owls.some((p) => p.length !== 2)) return 'Every owl needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { owls: [[11, 2], [10, 7], [6, 5], [1, 8], [7, 1], [2, 3], [13, 1]] }, out: [5, 20, 17, 26, 17, 20, 5], why: 'For the first owl at (11, 2) the nearest is (13, 1): 2 to the side and 1 down, so 4 + 1 = 5. For (10, 7) it is (6, 5) with 16 + 4 = 20, but (6, 5) has a nearer one itself, (7, 1) with 17.' },
    { in: { owls: [[4, -3], [1, 1], [4, -3]] }, out: [0, 25, 0], why: 'Two owls sit at the same place, so for both it is 0. From (1, 1) to them it is 3 to the side and 4 down: 9 + 16 = 25.' },
  ],
  limits: [
    { is: '2 to 50,000 owls', so: 'Each owl with each other one would be 2.5 billion distances.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'A squared distance can be 800,000,000,000,000. That is far beyond 32 bits, but still exact in every language here.' },
  ],
  hints: [
    'If you know some owl at distance d, then every owl that is d or more to the left or right is of no interest. How can you sort the owls so that this throws away many at once?',
    'Cut the wood into two halves, each half again, and so on. Look first on your own side of the cut. When can the other side still have a nearer owl?',
    'Another way: solve both halves on their own. After that only those owls have to look across whose circle up to their nearest one reaches over the cut. How many can that be?',
  ],
  asks: {
    views: { wood: WOOD },
    *steps({ owls }) {
      const n = owls.length, next = owls.map((p, i) => range(0, n).filter((j) => j !== i).reduce((a, b) => (far(p, owls[b]) < far(p, owls[a]) ? b : a)))
      yield { say: `${n} owls in a wood. Which one is nearest to each of them?`, wood: wood(owls) }
      yield { say: `For owl 0 at ${name(owls[0])} it is the one at ${name(owls[next[0]])}. The squared distance is ${far(owls[0], owls[next[0]])}.`, wood: wood(owls, { lines: [[0, next[0], 'now']], tone: { now: [0], good: [next[0]] } }) }
      const odd = range(0, n).find((i) => next[next[i]] !== i && far(owls[next[i]], owls[next[next[i]]]) < far(owls[i], owls[next[i]])), a = next[odd], b = next[a]
      yield { say: `It does not always go both ways. ${name(owls[a])} is nearest to ${name(owls[odd])}, but it has a nearer one itself, ${name(owls[b])}.`, wood: wood(owls, { lines: [[odd, a, 'now'], [a, b, 'good']], tone: { now: [odd], good: [a, b] } }) }
      yield { say: 'So every owl needs its own answer. The lines show the nearest one for each.', wood: wood(owls, { lines: next.map((j, i) => [i, j, 'good']), tone: { good: range(0, n) } }) }
    },
  },
  hidden: [
    { name: 'From corner to corner', in: { owls: [[-10000000, 10000000], [10000000, -10000000]] }, breaks: 'Squares beyond 32 bits. The answer for both is 800,000,000,000,000.', catches: ['Multiplies in 32 bits'] },
    { name: 'Three at one place', in: { owls: [[2, 2], [5, 6], [2, 2], [9, 9], [2, 2]] }, breaks: 'Recognising the owl itself by its place. The others at the same place are left out too, and the answer is no longer 0.', catches: ['Leaves out everyone at the same place'] },
    { name: 'One above the other', in: { owls: [[4, 9], [4, -6], [4, 1], [4, 30], [4, 13], [4, 2]] }, breaks: 'Cuts that are always upright. All owls have the same x, so the first cut has everybody on it.' },
    { name: 'A crowd and a hermit', in: { owls: [[20, 3], [1, 2], [2, 2], [1, 3], [8, 9], [2, 4]] }, breaks: 'One width for everybody. In the crowd the distances are 1, but the hermit has to look much farther over the cut.', catches: ['Uses the smallest distance of all as the width of the strip'] },
    { name: 'Sideways or slanted', in: { owls: [[0, 0], [7, 0], [5, 4], [-20, 1], [30, 2], [-14, 5]] }, breaks: 'Measuring along the streets. From (0, 0) it is 7 to one owl and 9 to the other, but in a straight line the second one is nearer: 41 is below 49.', catches: ['Chooses by the way along the streets'] },
    { name: 'Just across the cut', in: { owls: [[0, 0], [1, 9], [9, 0], [10, 9], [5, 4], [6, 4], [3, -7]] }, breaks: 'Searching only on the own side. The two in the middle are next to each other, but a cut runs between them.', catches: ['Stays on its own side of the cut'] },
    { name: 'Two hundred owls', size: 200, make: 'random', breaks: 'Every shortcut that leaves out too much. With two hundred owls one of them always has its nearest one in an unlucky place.', catches: ['Stays on its own side of the cut', 'Compares a squared gap with a plain distance', 'Looks only at neighbours from left to right', 'Uses the smallest distance of all as the width of the strip', 'Chooses by the way along the streets'] },
    { name: 'Largest size, all over the wood', size: 50000, make: 'random', breaks: 'Looking at all 50,000 owls for each one.', catches: ['each-with-each'] },
    { name: 'Largest size, one above the other', size: 50000, make: (r, n) => ({ owls: r.list(n, () => [1234567, r.int(-10000000, 10000000)]) }), breaks: 'Sorting by x and looking to the left and right until the gap is too large. Here the gap is always 0.', catches: ['each-with-each'] },
    { name: 'Largest size, in straight rows', size: 50000, make: (r, n) => { const k = Math.ceil(Math.sqrt(n)), step = Math.floor(20000000 / k); return shuffled(r, range(0, n).map((i) => [(i % k) * step - 10000000, Math.floor(i / k) * step - 10000000])) }, breaks: 'Equal distances in four directions, and hundreds of owls exactly on each cut.', catches: ['each-with-each'] },
    { name: 'Largest size, dense groups far apart', size: 50000, make: (r, n) => { const spots = range(0, 40).map(() => [r.int(-9900000, 9900000), r.int(-9900000, 9900000)]); return shuffled(r, range(0, n).map((i) => { const [x, y] = spots[i % 40], wide = 30 * 2 ** (i % 12); return [x + r.int(-wide, wide), y + r.int(-wide, wide)] })) }, breaks: 'Dividing the wood into equal squares. A few of them would hold thousands of owls, and most would be empty.', catches: ['each-with-each'] },
  ],
  random(r, n) {
    if (n) return { owls: r.list(n, () => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]) }
    const k = r.int(2, 7), high = r.pick([3, 9, 12])
    return { owls: r.list(k, () => [r.int(0, high), r.int(0, high)]) }
  },
  worst: (n) => ({ owls: range(0, n).map((i) => [((i * 7919) % 20011) * 999 - 9990000, ((i * 104729) % 19997) * 999 - 9990000]) }),

  approaches: [
    {
      id: 'each-with-each',
      name: 'Each owl with each other one',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n owls all others are looked at. For 50,000 owls these are 2.5 billion distances.',
      idea: [
        'Take one owl after the other. Compute the squared distance to each other owl and keep the smallest.',
        'The owl itself has to be left out, and by its number, not by its place. Another owl at the same place counts, with a distance of 0.',
      ],
      right: 'Every other owl is looked at, so the nearest one is among them. Squares of distances have the same order as the distances, because both are never below 0.',
      use: 'For up to a few thousand places, and as a check for anything faster.',
      views: { wood: WOOD, best: BEST },
      *steps({ owls }) {
        const n = owls.length, best = owls.map(() => Infinity)
        for (let i = 0; i < n; i++) {
          let at = -1
          for (let j = 0; j < n; j++) if (j !== i && far(owls[i], owls[j]) < best[i]) { best[i] = far(owls[i], owls[j]); at = j }
          yield { at: ['look', 'keep'], say: `Owl ${i} at ${name(owls[i])} looks at all others. The nearest is ${name(owls[at])}, squared distance ${best[i]}.`, vars: { i }, wood: wood(owls, { lines: range(0, n).filter((j) => j !== i).map((j) => [i, j, j === at ? 'good' : 'gone']), tone: { now: [i], good: [at] } }), best: bestRow(best, { now: [i] }) }
        }
        yield { at: 'done', say: 'Every owl has its answer.', vars: {}, wood: wood(owls, { tone: { good: range(0, n) } }), best: bestRow(best, { good: range(0, n) }) }
        return best
      },
      code: {
        python: `
def nearest_owls(owls):
    best = [float("inf")] * len(owls)
    for i, (x, y) in enumerate(owls):
        for j, (u, v) in enumerate(owls):
            d = (x - u) ** 2 + (y - v) ** 2                  #@ look
            if j != i and d < best[i]:                       #@ look
                best[i] = d                                  #@ keep
    return best                                              #@ done
`,
        js: `
function nearestOwls(owls) {
  const n = owls.length, best = Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) {
    const [x, y] = owls[i];
    for (let j = 0; j < n; j++) {
      const dx = x - owls[j][0], dy = y - owls[j][1], d = dx * dx + dy * dy;       //@ look
      if (j !== i && d < best[i]) {                          //@ look
        best[i] = d;                                         //@ keep
      }
    }
  }
  return best;                                               //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] nearestOwls(int[][] owls) {
    int n = owls.length;
    long[] best = new long[n];
    Arrays.fill(best, Long.MAX_VALUE);
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < n; j++) {
        long dx = owls[i][0] - owls[j][0], dy = owls[i][1] - owls[j][1];
        long d = dx * dx + dy * dy;                          //@ look
        if (j != i && d < best[i]) {                         //@ look
          best[i] = d;                                       //@ keep
        }
      }
    }
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<long long> nearestOwls(const vector<vector<int>>& owls) {
  int n = owls.size();
  vector<long long> best(n, LLONG_MAX);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < n; j++) {
      long long dx = owls[i][0] - owls[j][0], dy = owls[i][1] - owls[j][1];
      long long d = dx * dx + dy * dy;                       //@ look
      if (j != i && d < best[i]) {                           //@ look
        best[i] = d;                                         //@ keep
      }
    }
  }
  return best;                                               //@ done
}
`,
      },
    },
    {
      id: 'a-tree-of-cuts',
      name: 'Cut the wood into a tree and search it',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'On average: with owls spread over the wood each one visits about 20 to 40 nodes of 50,000. In the worst case an owl has to look into every part, and then the time is n². Building the tree sorts ever smaller parts.',
      idea: [
        'Take the owl in the middle from left to right and cut the wood there from top to bottom. Each half is cut again, and so on. If a part is higher than wide, sort it from bottom to top and cut it level. This gives a tree: each owl is a node, and its two halves hang below it.',
        'No pointers are needed. Each part gets a stretch of the list. The middle of the stretch is its top, and the two halves beside it are the two children.',
        'To search for an owl, go down from the top. At each node compute the distance to the owl that sits there. Then go first to the side of the cut on which you are, because near owls are more likely there.',
        'When you come back, look at the gap to the cut. Every owl on the other side is at least that far away. So only if the squared gap is smaller than your best, you have to look there too.',
      ],
      right: 'A part is only left out if all its owls are behind a cut whose gap is at least as large as the best distance so far. None of them can be nearer. All other owls are looked at, apart from the owl itself.',
      use: 'When you get the places first and the questions later, also for places where nobody sits. With three numbers per place it works the same way, with twenty it gets as slow as looking at all.',
      views: { wood: WOOD, tree: { type: 'tree', label: 'the tree of cuts, owls by their number' }, best: BEST },
      *steps({ owls }) {
        const n = owls.length, { order, axis, made } = cuts(owls), best = owls.map(() => Infinity), all = range(0, n)
        // The tree as a drawing: the stretch of each node, its children from left to right
        const cells = [], kids = [], id = Array(n), hang = (a, b) => { if (a >= b) return null; const mid = (a + b) >> 1, k = cells.push(order[mid]) - 1; id[mid] = k; kids[k] = []; for (const c of [hang(a, mid), hang(mid + 1, b)]) if (c !== null) kids[k].push(c); return k }
        hang(0, n)
        const tree = (tone = {}) => ({ cells, kids, root: 0, tone })
        const [a0, b0, k0, part0] = made[0], top = part0[(a0 + b0) >> 1]
        yield { at: 'cut', say: `Sort the owls ${k0 ? 'from bottom to top' : 'from left to right'}. Owl ${top} at ${name(owls[top])} is in the middle. It gets the first cut and the top of the tree.`, vars: {}, wood: wood(owls, { tone: { now: [top] }, cut: through(owls, all, k0, owls[top][k0]) }), tree: tree({ now: [id[(a0 + b0) >> 1]] }), best: bestRow(best) }
        const rest = made.slice(1).filter(([a, b]) => b - a > 1)
        for (const [a, b, k, part] of rest) { const mid = (a + b) >> 1, i = order[mid]; yield { at: 'cut', say: `The part with ${owl([...part].sort((p, q) => p - q))} is ${k ? 'higher than wide, so cut it level' : 'at least as wide as high, so cut it upright'}. Owl ${i} is its middle.`, vars: {}, wood: wood(owls, { tone: { now: [i], pair: part.filter((j) => j !== i) }, cut: through(owls, part, k, owls[i][k]) }), tree: tree({ now: [id[mid]], pair: range(a, b).filter((t) => t !== mid).map((t) => id[t]) }), best: bestRow(best) } }
        // One search is shown node by node, the others in one step each
        const search = (me) => {
          const log = []
          let at = -1
          const go = (a, b) => {
            while (a < b) {
              const part = order.slice(a, b), mid = (a + b) >> 1, i = order[mid], k = axis[mid], gap = owls[me][k] - owls[i][k], d = far(owls[me], owls[i])
              if (i !== me && d < best[me]) { best[me] = d; at = i }
              log.push({ mid, i, k, best: best[me], at, d })
              if (gap < 0) { go(a, mid); a = mid + 1 } else { go(mid + 1, b); b = mid }
              const more = a < b
              log.push({ mid, i, k, part, gap, back: true, more, skip: gap * gap >= best[me], best: best[me], at })
              if (gap * gap >= best[me]) break
            }
          }
          go(0, n)
          return log
        }
        for (let me = 0; me < n; me++) {
          const log = search(me), seen = [...new Set(log.map((e) => e.mid))], near = log.at(-1).at
          if (me === 0) {
            const done = []
            for (const e of log) {
              if (e.back && !e.more) continue
              if (!done.includes(e.mid)) done.push(e.mid)
              const line = e.at >= 0 ? [[me, e.at, 'good']] : [], look = { now: [me], ...(e.at >= 0 ? { good: [e.at] } : {}) }, now = best.map((v, i) => (i === me ? e.best : v))
              if (!e.back) yield { at: 'node', say: e.i === me ? 'Search for owl 0: this node is the owl itself. It does not count.' : `Search for owl 0: at this node sits owl ${e.i}, squared distance ${e.d}.${e.at === e.i ? ' That is the best so far.' : ` The best stays ${e.best}.`}`, vars: {}, wood: wood(owls, { lines: [...line, ...(e.i !== me && e.i !== e.at ? [[me, e.i, 'now']] : [])], tone: look }), tree: tree({ now: [id[e.mid]], kept: done.filter((t) => t !== e.mid).map((t) => id[t]) }), best: bestRow(now, { now: [me] }) }
              else yield { at: 'other', say: `Back at owl ${e.i}. The gap to its cut is ${Math.abs(e.gap)}, squared ${e.gap * e.gap}. ${e.skip ? `That is not below ${e.best}, so nobody on the other side can be nearer.` : `That is below ${e.best}, so look at the other side too.`}`, vars: {}, wood: wood(owls, { lines: line, tone: look, cut: through(owls, e.part, e.k, owls[e.i][e.k]) }), tree: tree({ now: [id[e.mid]], kept: done.filter((t) => t !== e.mid).map((t) => id[t]) }), best: bestRow(now, { now: [me] }) }
            }
            continue
          }
          yield { at: ['node', 'keep'], say: `Owl ${me} visits ${seen.length} of ${n} nodes. Its nearest one is ${name(owls[near])}, squared distance ${best[me]}.`, vars: {}, wood: wood(owls, { lines: [[me, near, 'good']], tone: { now: [me], good: [near] } }), tree: tree({ kept: seen.map((t) => id[t]) }), best: bestRow(best, { now: [me] }) }
        }
        yield { at: 'done', say: 'Every owl has its answer.', vars: {}, wood: wood(owls, { tone: { good: all } }), tree: tree(), best: bestRow(best, { good: all }) }
        return best
      },
      code: {
        python: `
def nearest_owls(owls):
    n = len(owls)
    order, upright = [0] * n, [True] * n

    def build(part, a):                  # puts these owls into the stretch that begins at a
        xs, ys = [owls[i][0] for i in part], [owls[i][1] for i in part]
        axis = 0 if max(xs) - min(xs) >= max(ys) - min(ys) else 1                  #@ cut
        part.sort(key=lambda i: owls[i][axis])               #@ cut
        mid = len(part) // 2
        order[a + mid] = part[mid]       # the middle is the top
        upright[a + mid] = axis == 0
        if mid > 0:
            build(part[:mid], a)
        if mid + 1 < len(part):
            build(part[mid + 1:], a + mid + 1)

    build(list(range(n)), 0)
    place = [owls[i] for i in order]

    def search(a, b, me, best):          # the nearest to place[me] in this stretch
        x, y = place[me]
        while a < b:
            mid = (a + b) // 2
            u, v = place[mid]
            d = (x - u) ** 2 + (y - v) ** 2                  #@ node
            if d < best and mid != me:                       #@ node
                best = d
            gap = x - u if upright[mid] else y - v
            if gap < 0:
                best = search(a, mid, me, best)
                a = mid + 1              # the other side is what stays
            else:
                best = search(mid + 1, b, me, best)
                b = mid
            if gap * gap >= best:                            #@ other
                break
        return best

    out = [0] * n
    for me in range(n):
        out[order[me]] = search(0, n, me, float("inf"))      #@ keep
    return out                                               #@ done
`,
        js: `
function nearestOwls(owls) {
  const n = owls.length, order = Array(n), upright = Array(n);

  function build(part, a) {              // puts these owls into the stretch that begins at a
    const low = [Infinity, Infinity], high = [-Infinity, -Infinity], mid = part.length >> 1;
    for (const i of part) {
      for (const k of [0, 1]) {
        low[k] = Math.min(low[k], owls[i][k]);
        high[k] = Math.max(high[k], owls[i][k]);
      }
    }
    const axis = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;                     //@ cut
    part.sort((i, j) => owls[i][axis] - owls[j][axis]);      //@ cut
    order[a + mid] = part[mid];          // the middle is the top
    upright[a + mid] = axis === 0;
    if (mid > 0) build(part.slice(0, mid), a);
    if (mid + 1 < part.length) build(part.slice(mid + 1), a + mid + 1);
  }

  build(owls.map((_, i) => i), 0);
  const place = order.map((i) => owls[i]);

  function search(a, b, me, best) {      // the nearest to place[me] in this stretch
    const [x, y] = place[me];
    while (a < b) {
      const mid = (a + b) >> 1, dx = x - place[mid][0], dy = y - place[mid][1];
      const d = dx * dx + dy * dy, gap = upright[mid] ? dx : dy;                   //@ node
      if (d < best && mid !== me) best = d;                  //@ node
      if (gap < 0) {
        best = search(a, mid, me, best);
        a = mid + 1;                     // the other side is what stays
      } else {
        best = search(mid + 1, b, me, best);
        b = mid;
      }
      if (gap * gap >= best) break;                          //@ other
    }
    return best;
  }

  const out = Array(n);
  for (let me = 0; me < n; me++) {
    out[order[me]] = search(0, n, me, Infinity);             //@ keep
  }
  return out;                                                //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[][] owls;
  static Integer[] order;
  static boolean[] upright;

  static void build(int a, int b) {      // the middle of the stretch a to b - 1 is its top
    int mid = (a + b) / 2;
    int[] low = owls[order[a]].clone(), high = low.clone();
    for (int t = a; t < b; t++) {
      for (int k = 0; k < 2; k++) {
        low[k] = Math.min(low[k], owls[order[t]][k]);
        high[k] = Math.max(high[k], owls[order[t]][k]);
      }
    }
    upright[mid] = high[0] - low[0] >= high[1] - low[1];     //@ cut
    int axis = upright[mid] ? 0 : 1;                         //@ cut
    Arrays.sort(order, a, b, (i, j) -> Integer.compare(owls[i][axis], owls[j][axis]));       //@ cut
    if (mid - a > 1) build(a, mid);
    if (b - mid > 2) build(mid + 1, b);
  }

  static int[][] place;

  static long search(int a, int b, int me, long best) {      // the nearest to place[me]
    while (a < b) {
      int mid = (a + b) / 2;
      long dx = place[me][0] - place[mid][0], dy = place[me][1] - place[mid][1];
      long d = dx * dx + dy * dy, gap = upright[mid] ? dx : dy;                    //@ node
      if (d < best && mid != me) best = d;                   //@ node
      if (gap < 0) {
        best = search(a, mid, me, best);
        a = mid + 1;                     // the other side is what stays
      } else {
        best = search(mid + 1, b, me, best);
        b = mid;
      }
      if (gap * gap >= best) break;                          //@ other
    }
    return best;
  }

  static long[] nearestOwls(int[][] all) {
    int n = all.length;
    owls = all;
    order = new Integer[n];
    upright = new boolean[n];
    for (int i = 0; i < n; i++) order[i] = i;
    build(0, n);
    place = new int[n][];
    for (int i = 0; i < n; i++) place[i] = owls[order[i]];
    long[] out = new long[n];
    for (int me = 0; me < n; me++) {
      out[order[me]] = search(0, n, me, Long.MAX_VALUE);     //@ keep
    }
    return out;                                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Owl { int p[2], number; };

// Puts the stretch from a to b - 1 in order. Its middle is the top
void build(vector<Owl>& all, vector<char>& upright, int a, int b) {
  int mid = (a + b) / 2, wide[2];
  for (int k = 0; k < 2; k++) {
    auto less = [k](const Owl& s, const Owl& t) { return s.p[k] < t.p[k]; };
    auto [low, high] = minmax_element(all.begin() + a, all.begin() + b, less);
    wide[k] = high->p[k] - low->p[k];
  }
  upright[mid] = wide[0] >= wide[1];                         //@ cut
  int axis = upright[mid] ? 0 : 1;                           //@ cut
  sort(all.begin() + a, all.begin() + b,                     //@ cut
       [axis](const Owl& s, const Owl& t) { return s.p[axis] < t.p[axis]; });
  if (mid - a > 1) build(all, upright, a, mid);
  if (b - mid > 2) build(all, upright, mid + 1, b);
}

// The smallest squared distance from all[me] to another owl in the stretch a to b - 1
long long search(const vector<Owl>& all, const vector<char>& upright, int a, int b, int me,
                 long long best) {
  while (a < b) {
    int mid = (a + b) / 2;
    long long dx = all[me].p[0] - all[mid].p[0], dy = all[me].p[1] - all[mid].p[1];
    long long d = dx * dx + dy * dy, gap = upright[mid] ? dx : dy;                 //@ node
    if (d < best && mid != me) best = d;                     //@ node
    if (gap < 0) {
      best = search(all, upright, a, mid, me, best);
      a = mid + 1;                       // the other side is what stays
    } else {
      best = search(all, upright, mid + 1, b, me, best);
      b = mid;
    }
    if (gap * gap >= best) break;                            //@ other
  }
  return best;
}

vector<long long> nearestOwls(const vector<vector<int>>& owls) {
  int n = owls.size();
  vector<Owl> all;
  for (int i = 0; i < n; i++) all.push_back({{owls[i][0], owls[i][1]}, i});
  vector<char> upright(n, 1);
  build(all, upright, 0, n);
  vector<long long> out(n);
  for (int me = 0; me < n; me++) {
    out[all[me].number] = search(all, upright, 0, n, me, LLONG_MAX);               //@ keep
  }
  return out;                                                //@ done
}
`,
      },
    },
    {
      id: 'look-across-the-cut',
      name: 'Solve two halves, then look across the cut',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'There are about log n levels of halves. On each level every owl is put in order by y once, and it is looked at from across the cut only a few times. How often at most depends on how far apart the coordinates can be, not on the number of owls.',
      idea: [
        'Sort the owls from left to right and split them in the middle. Solve both halves on their own, as if the other one were not there. Parts with two or three owls are solved directly.',
        'Now draw around each owl a circle up to its nearest one in its own half. If the circle does not reach the cut, nobody on the other side can be nearer, and this owl is finished with this cut.',
        'If it reaches over the cut, the owl looks across. The other half is sorted by y, so begin at your own height and go up, as long as the difference in height is smaller than your best distance. Then do the same downwards. The best gets smaller on the way.',
        'Afterwards put both halves together, sorted by y, for the next larger cut.',
      ],
      right: 'The nearest owl is either in your own half, where it was found, or across the cut. In the second case it is nearer than the best of your own half, so your circle reaches over the cut, and the difference in height is smaller than the best as well. So it is looked at.',
      use: 'When all places are known and each one needs its answer. Nothing has to be built that is thrown away later, and no placing of the owls makes it slow.',
      views: { wood: WOOD, best: BEST },
      *steps({ owls }) {
        const n = owls.length, best = owls.map(() => Infinity), near = owls.map(() => -1), all = range(0, n), order = all.sort((i, j) => owls[i][0] - owls[j][0] || owls[i][1] - owls[j][1]), log = []
        const shown = () => range(0, n).filter((i) => near[i] >= 0).map((i) => [i, near[i], 'kept'])
        yield { at: 'sort', say: `Sort the owls from left to right. The first one is then ${name(owls[order[0]])}, the last one ${name(owls[order[n - 1]])}.`, vars: {}, wood: wood(owls), best: bestRow(best) }
        const see = (i, j) => { const d = far(owls[i], owls[j]); if (d < best[i]) { best[i] = d; near[i] = j } }
        function* across(mine, other, cut, line) {
          for (const i of mine) {
            const gap = (owls[i][0] - cut) ** 2, was = best[i]
            if (gap >= best[i]) { log.push(i); continue }
            const looked = [], from = other.filter((j) => owls[j][1] < owls[i][1]).length
            for (const way of [range(from, other.length), range(0, from).reverse()]) for (const t of way) { const j = other[t]; if ((owls[j][1] - owls[i][1]) ** 2 >= best[i]) break; looked.push(j); see(i, j) }
            yield { at: looked.length ? ['reach', 'look'] : 'reach', say: `The circle of owl ${i} reaches over the cut: ${gap} is below ${was}. ${looked.length ? `It looks at ${owl(looked)}. ${best[i] < was ? `Now its best is ${best[i]}.` : 'Nobody is nearer.'}` : 'But nobody there is at a fitting height.'}`, vars: {}, wood: wood(owls, { lines: [...(best[i] < was ? [[i, near[i], 'good']] : []), ...looked.filter((j) => best[i] === was || j !== near[i]).map((j) => [i, j, 'now']), ...shown()], tone: { now: [i], pair: looked }, cut: line }), best: bestRow(best, { now: [i] }) }
          }
        }
        function* solve(a, b) {
          const part = order.slice(a, b), line = (cut) => through(owls, part, 0, cut)
          if (b - a <= 3) {
            for (const i of part) for (const j of part) if (i !== j) see(i, j)
            yield { at: 'few', say: `The part with ${owl([...part].sort((i, j) => i - j))} has only ${b - a} owls. Compare them with each other.`, vars: {}, wood: wood(owls, { lines: part.flatMap((i) => part.filter((j) => j < i).map((j) => [i, j, 'now'])), tone: { now: part } }), best: bestRow(best, { now: part }) }
          } else {
            const mid = (a + b) >> 1, cut = owls[order[mid]][0]
            yield { at: 'cut', say: `Cut ${b - a === n ? 'the wood' : 'this part'} at x = ${cut}: ${mid - a} owls on the left and ${b - mid} on the right. Solve both halves on their own.`, vars: {}, wood: wood(owls, { tone: { pair: order.slice(a, mid), good: order.slice(mid, b) }, cut: line(cut) }), best: bestRow(best) }
            yield* solve(a, mid); yield* solve(mid, b)
            const left = order.slice(a, mid), right = order.slice(mid, b)
            log.length = 0
            yield* across(left, right, cut, line(cut)); yield* across(right, left, cut, line(cut))
            if (log.length) yield { at: 'reach', say: `Back at the cut x = ${cut}: the ${log.length === 1 ? 'circle' : 'circles'} of ${owl([...log].sort((i, j) => i - j))} ${log.length === 1 ? 'does' : 'do'} not reach over it. Nothing to do for ${log.length === 1 ? 'this one' : 'them'}.`, vars: {}, wood: wood(owls, { lines: shown(), tone: { good: [...log] }, cut: line(cut) }), best: bestRow(best, { good: [...log] }) }
          }
          order.slice(a, b).sort((i, j) => owls[i][1] - owls[j][1]).forEach((i, t) => { order[a + t] = i })
        }
        yield* solve(0, n)
        yield { at: 'done', say: 'Every owl has its answer.', vars: {}, wood: wood(owls, { lines: near.map((j, i) => [i, j, 'good']), tone: { good: range(0, n) } }), best: bestRow(best, { good: range(0, n) }) }
        return best
      },
      code: {
        python: `
def nearest_owls(owls):
    n = len(owls)
    best = [float("inf")] * n
    order = sorted(range(n), key=lambda i: owls[i])          #@ sort

    def across(mine, other, cut):        # both sorted from below to above
        k = 0
        for i in mine:
            x, y = owls[i]
            if (x - cut) ** 2 >= best[i]:                    #@ reach
                continue                 # the circle ends before the cut
            while k < len(other) and owls[other[k]][1] < y:
                k += 1
            for way in (range(k, len(other)), range(k - 1, -1, -1)):
                for t in way:
                    u, v = owls[other[t]]
                    if (v - y) ** 2 >= best[i]:
                        break
                    best[i] = min(best[i], (u - x) ** 2 + (v - y) ** 2)            #@ look

    def solve(part):                     # gets owls sorted by x, returns them sorted by y
        if len(part) <= 3:
            for i in part:
                for j in part:
                    if i != j:
                        d = (owls[i][0] - owls[j][0]) ** 2 + (owls[i][1] - owls[j][1]) ** 2
                        best[i] = min(best[i], d)            #@ few
        else:
            mid = len(part) // 2
            cut = owls[part[mid]][0]                         #@ cut
            left, right = solve(part[:mid]), solve(part[mid:])
            across(left, right, cut)
            across(right, left, cut)
            part = left + right
        return sorted(part, key=lambda i: owls[i][1])

    solve(order)
    return best                                              #@ done
`,
        js: `
function nearestOwls(owls) {
  const n = owls.length, best = Array(n).fill(Infinity);
  const order = owls.map((_, i) => i).sort((i, j) => owls[i][0] - owls[j][0]);     //@ sort
  const far = (i, j) => (owls[i][0] - owls[j][0]) ** 2 + (owls[i][1] - owls[j][1]) ** 2;

  function across(mine, other, cut) {    // both sorted from below to above
    let k = 0;
    for (const i of mine) {
      const [x, y] = owls[i];
      if ((x - cut) ** 2 >= best[i]) continue;               //@ reach
      while (k < other.length && owls[other[k]][1] < y) k++;
      for (const step of [1, -1]) {
        for (let t = step > 0 ? k : k - 1; t >= 0 && t < other.length; t += step) {
          if ((owls[other[t]][1] - y) ** 2 >= best[i]) break;
          best[i] = Math.min(best[i], far(i, other[t]));     //@ look
        }
      }
    }
  }

  function solve(part) {                 // gets owls sorted by x, returns them sorted by y
    if (part.length <= 3) {
      for (const i of part) {
        for (const j of part) {
          if (i !== j) best[i] = Math.min(best[i], far(i, j));                     //@ few
        }
      }
    } else {
      const mid = part.length >> 1, cut = owls[part[mid]][0];                      //@ cut
      const left = solve(part.slice(0, mid)), right = solve(part.slice(mid));
      across(left, right, cut);
      across(right, left, cut);
      part = left.concat(right);
    }
    return part.sort((i, j) => owls[i][1] - owls[j][1]);
  }

  solve(order);
  return best;                                               //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[][] owls;
  static long[] best;
  static Integer[] order;

  static long far(int i, int j) {
    long dx = owls[i][0] - owls[j][0], dy = owls[i][1] - owls[j][1];
    return dx * dx + dy * dy;
  }

  // The owls from a to b - 1 look at those from c to d - 1. Both are sorted by y
  static void across(int a, int b, int c, int d, long cut) {
    int k = c;
    for (int s = a; s < b; s++) {
      int i = order[s];
      long y = owls[i][1], gap = owls[i][0] - cut;
      if (gap * gap >= best[i]) continue;                    //@ reach
      while (k < d && owls[order[k]][1] < y) k++;
      for (int step = 1; step >= -1; step -= 2) {
        for (int t = step > 0 ? k : k - 1; t >= c && t < d; t += step) {
          long up = owls[order[t]][1] - y;
          if (up * up >= best[i]) break;
          best[i] = Math.min(best[i], far(i, order[t]));     //@ look
        }
      }
    }
  }

  static void solve(int a, int b) {      // afterwards this stretch is sorted by y
    if (b - a <= 3) {
      for (int s = a; s < b; s++) {
        int i = order[s];
        for (int t = a; t < b; t++) {
          if (s != t) best[i] = Math.min(best[i], far(i, order[t]));               //@ few
        }
      }
    } else {
      int mid = (a + b) / 2;
      long cut = owls[order[mid]][0];                        //@ cut
      solve(a, mid);
      solve(mid, b);
      across(a, mid, mid, b, cut);
      across(mid, b, a, mid, cut);
    }
    Arrays.sort(order, a, b, (i, j) -> Integer.compare(owls[i][1], owls[j][1]));
  }

  static long[] nearestOwls(int[][] all) {
    int n = all.length;
    owls = all;
    best = new long[n];
    order = new Integer[n];
    Arrays.fill(best, Long.MAX_VALUE);
    for (int i = 0; i < n; i++) order[i] = i;
    Arrays.sort(order, (i, j) -> Integer.compare(owls[i][0], owls[j][0]));         //@ sort
    solve(0, n);
    return best;                                             //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Owl { long long x, y; int number; };

vector<Owl> owl;
vector<long long> best;

void look(const Owl& s, const Owl& t) {
  long long d = (s.x - t.x) * (s.x - t.x) + (s.y - t.y) * (s.y - t.y);
  best[s.number] = min(best[s.number], d);
}

bool lower(const Owl& s, const Owl& t) { return s.y < t.y; }

// The owls from a to b - 1 look at those from c to d - 1. Both are sorted by y
void across(int a, int b, int c, int d, long long cut) {
  int k = c;
  for (int s = a; s < b; s++) {
    const Owl& me = owl[s];
    if ((me.x - cut) * (me.x - cut) >= best[me.number]) continue;                  //@ reach
    while (k < d && owl[k].y < me.y) k++;
    for (int step : {1, -1}) {
      for (int t = step > 0 ? k : k - 1; t >= c && t < d; t += step) {
        long long up = owl[t].y - me.y;
        if (up * up >= best[me.number]) break;
        look(me, owl[t]);                                    //@ look
      }
    }
  }
}

void solve(int a, int b) {               // afterwards this stretch is sorted by y
  if (b - a <= 3) {
    for (int s = a; s < b; s++) {
      for (int t = a; t < b; t++) {
        if (s != t) look(owl[s], owl[t]);                    //@ few
      }
    }
    sort(owl.begin() + a, owl.begin() + b, lower);
    return;
  }
  int mid = (a + b) / 2;
  long long cut = owl[mid].x;                                //@ cut
  solve(a, mid);
  solve(mid, b);
  across(a, mid, mid, b, cut);
  across(mid, b, a, mid, cut);
  inplace_merge(owl.begin() + a, owl.begin() + mid, owl.begin() + b, lower);
}

vector<long long> nearestOwls(const vector<vector<int>>& owls) {
  int n = owls.size();
  owl.clear();
  best.assign(n, LLONG_MAX);
  for (int i = 0; i < n; i++) owl.push_back({owls[i][0], owls[i][1], i});
  sort(owl.begin(), owl.end(), [](const Owl& s, const Owl& t) { return s.x < t.x; });        //@ sort
  solve(0, n);
  return best;                                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stays on its own side of the cut',
      js: `
function nearestOwls(owls) {
  const n = owls.length, order = owls.map((_, i) => i), axis = Array(n).fill(0), out = Array(n);
  const build = (a, b) => {
    if (b <= a) return;
    const part = order.slice(a, b), mid = (a + b) >> 1, low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (const i of part) for (const k of [0, 1]) { low[k] = Math.min(low[k], owls[i][k]); high[k] = Math.max(high[k], owls[i][k]); }
    const k = axis[mid] = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i; });
    build(a, mid); build(mid + 1, b);
  };
  const search = (a, b, me, best) => {
    while (a < b) {
      const mid = (a + b) >> 1, dx = owls[me][0] - owls[order[mid]][0], dy = owls[me][1] - owls[order[mid]][1], d = dx * dx + dy * dy, gap = axis[mid] ? dy : dx;
      if (order[mid] !== me && d < best) best = d;
      if (gap < 0) { best = search(a, mid, me, best); a = mid + 1; } else { best = search(mid + 1, b, me, best); b = mid; }
      if (order[mid] !== me) break; // both sides only from the own node
    }
    return best;
  };
  build(0, n);
  for (let i = 0; i < n; i++) out[i] = search(0, n, i, Infinity);
  return out;
}
`,
    },
    {
      name: 'Compares a squared gap with a plain distance',
      js: `
function nearestOwls(owls) {
  const n = owls.length, order = owls.map((_, i) => i), axis = Array(n).fill(0), out = Array(n);
  const build = (a, b) => {
    if (b <= a) return;
    const part = order.slice(a, b), mid = (a + b) >> 1, low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (const i of part) for (const k of [0, 1]) { low[k] = Math.min(low[k], owls[i][k]); high[k] = Math.max(high[k], owls[i][k]); }
    const k = axis[mid] = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i; });
    build(a, mid); build(mid + 1, b);
  };
  const search = (a, b, me, best) => {
    while (a < b) {
      const mid = (a + b) >> 1, dx = owls[me][0] - owls[order[mid]][0], dy = owls[me][1] - owls[order[mid]][1], d = dx * dx + dy * dy, gap = axis[mid] ? dy : dx;
      if (order[mid] !== me && d < best) best = d;
      if (gap < 0) { best = search(a, mid, me, best); a = mid + 1; } else { best = search(mid + 1, b, me, best); b = mid; }
      if (!(gap * gap < Math.sqrt(best))) break;
    }
    return best;
  };
  build(0, n);
  for (let i = 0; i < n; i++) out[i] = search(0, n, i, Infinity);
  return out;
}
`,
    },
    {
      name: 'Looks only at neighbours from left to right',
      js: `
function nearestOwls(owls) {
  const o = owls.map((_, i) => i).sort((i, j) => owls[i][0] - owls[j][0] || owls[i][1] - owls[j][1]), best = Array(owls.length).fill(Infinity);
  for (let t = 1; t < o.length; t++) { const a = o[t - 1], b = o[t], d = (owls[a][0] - owls[b][0]) ** 2 + (owls[a][1] - owls[b][1]) ** 2; best[a] = Math.min(best[a], d); best[b] = Math.min(best[b], d); }
  return best;
}
`,
    },
    {
      name: 'Uses the smallest distance of all as the width of the strip',
      js: `
function nearestOwls(owls) {
  const n = owls.length, best = Array(n).fill(Infinity), order = owls.map((_, i) => i).sort((i, j) => owls[i][0] - owls[j][0]);
  const see = (i, j) => { const d = (owls[i][0] - owls[j][0]) ** 2 + (owls[i][1] - owls[j][1]) ** 2; best[i] = Math.min(best[i], d); best[j] = Math.min(best[j], d); return d; };
  const solve = (a, b) => {
    if (b - a <= 3) { let d = Infinity; for (let s = a; s < b; s++) for (let t = a; t < s; t++) d = Math.min(d, see(order[s], order[t])); return d; }
    const mid = (a + b) >> 1, cut = owls[order[mid]][0], ids = order.slice(a, b);
    let d = Math.min(solve(a, mid), solve(mid, b));
    const strip = ids.filter((i) => (owls[i][0] - cut) ** 2 < d).sort((i, j) => owls[i][1] - owls[j][1]);
    for (let s = 0; s < strip.length; s++) for (let t = s + 1; t < strip.length && (owls[strip[t]][1] - owls[strip[s]][1]) ** 2 < d; t++) d = Math.min(d, see(strip[s], strip[t]));
    return d;
  };
  solve(0, n);
  return best;
}
`,
    },
    {
      name: 'Chooses by the way along the streets',
      js: `
function nearestOwls(owls) {
  const n = owls.length, order = owls.map((_, i) => i), axis = Array(n).fill(0), out = Array(n);
  const build = (a, b) => {
    if (b <= a) return;
    const part = order.slice(a, b), mid = (a + b) >> 1, low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (const i of part) for (const k of [0, 1]) { low[k] = Math.min(low[k], owls[i][k]); high[k] = Math.max(high[k], owls[i][k]); }
    const k = axis[mid] = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i; });
    build(a, mid); build(mid + 1, b);
  };
  const search = (a, b, me, best) => {
    while (a < b) {
      const mid = (a + b) >> 1, dx = owls[me][0] - owls[order[mid]][0], dy = owls[me][1] - owls[order[mid]][1], d = Math.abs(dx) + Math.abs(dy), gap = axis[mid] ? dy : dx;
      if (order[mid] !== me && d < best[0]) best = [d, dx * dx + dy * dy];
      if (gap < 0) { best = search(a, mid, me, best); a = mid + 1; } else { best = search(mid + 1, b, me, best); b = mid; }
      if (!(Math.abs(gap) < best[0])) break;
    }
    return best;
  };
  build(0, n);
  for (let i = 0; i < n; i++) out[i] = search(0, n, i, [Infinity, 0])[1];
  return out;
}
`,
    },
    {
      name: 'Leaves out everyone at the same place',
      js: `
function nearestOwls(owls) {
  const n = owls.length, order = owls.map((_, i) => i), axis = Array(n).fill(0), out = Array(n);
  const build = (a, b) => {
    if (b <= a) return;
    const part = order.slice(a, b), mid = (a + b) >> 1, low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (const i of part) for (const k of [0, 1]) { low[k] = Math.min(low[k], owls[i][k]); high[k] = Math.max(high[k], owls[i][k]); }
    const k = axis[mid] = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i; });
    build(a, mid); build(mid + 1, b);
  };
  const search = (a, b, me, best) => {
    while (a < b) {
      const mid = (a + b) >> 1, dx = owls[me][0] - owls[order[mid]][0], dy = owls[me][1] - owls[order[mid]][1], d = dx * dx + dy * dy, gap = axis[mid] ? dy : dx;
      if (d > 0 && d < best) best = d;
      if (gap < 0) { best = search(a, mid, me, best); a = mid + 1; } else { best = search(mid + 1, b, me, best); b = mid; }
      if (!(gap * gap < best)) break;
    }
    return best;
  };
  build(0, n);
  for (let i = 0; i < n; i++) { const d = search(0, n, i, Infinity); out[i] = d === Infinity ? 0 : d; }
  return out;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function nearestOwls(owls) {
  const n = owls.length, order = owls.map((_, i) => i), axis = Array(n).fill(0), out = Array(n);
  const build = (a, b) => {
    if (b <= a) return;
    const part = order.slice(a, b), mid = (a + b) >> 1, low = [Infinity, Infinity], high = [-Infinity, -Infinity];
    for (const i of part) for (const k of [0, 1]) { low[k] = Math.min(low[k], owls[i][k]); high[k] = Math.max(high[k], owls[i][k]); }
    const k = axis[mid] = high[0] - low[0] >= high[1] - low[1] ? 0 : 1;
    part.sort((i, j) => owls[i][k] - owls[j][k]).forEach((i, t) => { order[a + t] = i; });
    build(a, mid); build(mid + 1, b);
  };
  const search = (a, b, me, best) => {
    while (a < b) {
      const mid = (a + b) >> 1, dx = owls[me][0] - owls[order[mid]][0], dy = owls[me][1] - owls[order[mid]][1], d = (Math.imul(dx, dx) + Math.imul(dy, dy)) | 0, gap = axis[mid] ? dy : dx;
      if (order[mid] !== me && d < best) best = d;
      if (gap < 0) { best = search(a, mid, me, best); a = mid + 1; } else { best = search(mid + 1, b, me, best); b = mid; }
      if (!(gap * gap < best)) break;
    }
    return best;
  };
  build(0, n);
  for (let i = 0; i < n; i++) out[i] = search(0, n, i, Infinity);
  return out;
}
`,
    },
  ],
  mistakes: [
    { title: 'The other side counts too', text: 'The nearest owl often sits just behind the cut. After searching your own side, compare the gap to the cut with your best distance, and look on the other side if the gap is smaller.', wrong: 'Stays on its own side of the cut', shows: { owls: [[0, 0], [1, 9], [9, 0], [10, 9], [5, 4], [6, 4], [3, -7]] } },
    { title: 'Squares with squares', text: 'The best distance is kept squared, so the gap has to be squared as well before you compare them. A squared gap against a plain distance throws away sides in which a nearer owl sits.', wrong: 'Compares a squared gap with a plain distance', shows: { owls: [[6, 3], [2, 7], [1, 4]] } },
    { title: 'This is not the search for one closest pair', text: 'For the closest pair of all a single width is enough, the smallest distance found so far. Here every owl has a width of its own. With the smallest one for all, a lonely owl never looks far enough.', wrong: 'Uses the smallest distance of all as the width of the strip', shows: { owls: [[20, 3], [1, 2], [2, 2], [1, 3], [8, 9], [2, 4]] } },
    { title: 'Who is the owl itself?', text: 'Leave out the owl itself by its number. If you leave out everybody with the same place, a second owl there is lost, and with it the distance 0.', wrong: 'Leaves out everyone at the same place', shows: { owls: [[2, 2], [5, 6], [2, 2], [9, 9], [2, 2]] } },
  ],
  questions: [
    { q: 'Why does an owl look at so few others across the cut?', a: 'Each circle that looks across is empty: it only reaches up to the nearest owl of its own half. So owls with circles of about the same size keep away from each other, and only a few of them fit beside the cut at one height. There are not many sizes either: after 25 doublings a circle is larger than the whole wood. So a level costs a small multiple of n steps.' },
    { q: 'What if somebody asks for a place where no owl sits?', a: 'The tree of cuts can answer that at once: search with this place and leave nobody out. The way with two halves cannot, as it only answers for places that are in the list. You could add the questions to the list, but then they must not answer each other.' },
    { q: 'What if owls fly in and out?', a: 'A new owl can go down the tree and hang itself below the last node. If many come, the tree gets crooked, so build it anew when it has doubled, or when one side has more than two thirds. Owls that leave are only marked as gone.' },
    { q: 'How do you get the k nearest owls?', a: 'Keep the k best so far in a heap with the largest on top. Compare the gap with that largest one. Everything else in the search stays as it is.' },
    { q: 'Is there a case in which the tree is slow?', a: 'Yes. If all owls sit on a large circle and one sits in its middle, that one is equally far from all and has to visit every node. A single owl like that does no harm, but with more than about ten numbers per place nearly every search is like this.' },
  ],
  related: ['closest-two-points', 'two-points-that-are-farthest-apart', 'cheapest-network-along-the-streets', 'count-the-points-inside-each-circle'],
}
