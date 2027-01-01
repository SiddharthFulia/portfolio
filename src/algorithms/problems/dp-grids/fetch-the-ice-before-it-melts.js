const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sorted = (blocks) => blocks.slice().sort((a, b) => a[0] - b[0])
// The two arms of the street, each with the start in front: [place, loss] outwards
const armsOf = (blocks, start) => { const all = sorted(blocks); return [[[start, 0], ...all.filter((b) => b[0] <= start).reverse()], [[start, 0], ...all.filter((b) => b[0] > start)]] }
const rateOf = (blocks) => blocks.reduce((sum, b) => sum + b[1], 0)
// Two rows, place and loss, from left to right. `tone` names blocks by their place
const list = (blocks, tone = {}) => {
  const all = sorted(blocks), at = (p) => all.findIndex((b) => b[0] === p)
  return { rows: [all.map((b) => b[0]), all.map((b) => b[1])], left: ['place', 'loss'], tone: Object.fromEntries(Object.entries(tone).map(([name, places]) => [name, places.map(at).filter((c) => c >= 0).flatMap((c) => [[0, c], [1, c]])])) }
}
// Every order of going left and right: the places one after the other
function* orders(left, right, i = 1, j = 1, way = []) {
  if (i === left.length && j === right.length) yield way
  if (i < left.length) yield* orders(left, right, i + 1, j, [...way, left[i]])
  if (j < right.length) yield* orders(left, right, i, j + 1, [...way, right[j]])
}
const lossOf = (way, start, rate) => way.reduce(([sum, at, rest], [p, loss]) => [sum + Math.abs(p - at) * rest, p, rest - loss], [0, start, rate])[0]
// The walk as bars, a new line whenever you turn round
const walk = (way, start, tone = 'now') => {
  const legs = []
  let at = start
  for (const [p] of way) {
    if (p === at) continue
    const last = legs.at(-1), dir = Math.sign(p - at)
    if (last?.dir === dir) last.to = p
    else legs.push({ from: at, to: p, dir })
    at = p
  }
  if (!legs.length) legs.push({ from: start, to: start + 1, dir: 0 })
  return { bars: legs.map((l) => [Math.min(l.from, l.to), Math.max(l.from, l.to), l.dir ? (l.dir > 0 ? '→' : '←') : '']), row: legs.map((_, i) => i), tone: { [legs[0].dir ? tone : 'gone']: legs.map((_, i) => i) }, at: { start } }
}

export default {
  rank: 20022,
  title: 'Fetch the ice before it melts',
  also: ['turn off the street lights', 'minimum energy walking left and right', 'interval dp on a line', 'collect while costs run'],
  level: 'hard',
  sections: ['greedy'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'prefix sums', 'greedy', 'sorting'],
  topics: [],
  about: 'Blocks of ice lie along a hot street, and each one melts at its own speed. In which order do you walk to them, left or right?',

  task: [
    'A lorry has lost blocks of ice along a straight street. An entry `[place, loss]` of `blocks` says where a block lies, in metres, and how many grams it loses every second. You stand at the place `start` with a cool bag, and you walk one metre each second.',
    'Picking up a block takes no time, and in the bag it loses nothing more. You take every block that you pass, and you may turn round as often as you like.',
    'Return the fewest grams that are lost until all blocks are in the bag. The blocks are large, none melts away. The list has no order, and no two blocks lie at the same place.',
  ],
  call: {
    name: 'leastLoss',
    takes: {
      blocks: { type: 'int[][]', label: 'Blocks [place, loss per second]', min: 0, max: 1000000, least: 1, upTo: 800, most: 6, width: 2 },
      start: { type: 'int', label: 'Where you stand', min: 0, max: 1000000, most: 1000000 },
    },
    gives: 'long',
    valid({ blocks }) {
      if (blocks.some((b) => b.length !== 2)) return 'Each block needs two numbers: its place and its loss.'
      if (blocks.some((b) => b[1] < 1 || b[1] > 1000)) return 'A block loses 1 to 1,000 grams each second.'
      if (new Set(blocks.map((b) => b[0])).size < blocks.length) return 'No two blocks lie at the same place.'
    },
  },
  examples: [
    { in: { blocks: [[9, 4], [1, 5], [8, 3], [6, 7], [11, 2]], start: 7 }, out: 124, why: 'One step left to the 6, then right up to the 11, and last to the 1. On these walks 21, 28, 11, 14 and 50 grams are lost.' },
    { in: { blocks: [[3, 2], [10, 1]], start: 0 }, out: 16, why: 'Both lie on the same side. 3 seconds cost 3 grams each, and the 7 seconds after that cost 1 gram each.' },
    { in: { blocks: [[4, 6], [5, 1], [2, 3]], start: 4 }, out: 11, why: 'You stand at the strongest block and have it at once. Then 2 metres to the left cost 8 grams, and 3 to the right cost 3.' },
  ],
  limits: [
    { is: '1 to 800 blocks', so: 'With 400 on each side there are about 10²³⁹ orders. But there are only about 160,000 pairs of a left and a right end.' },
    { is: 'Places from 0 to 1,000,000 metres', so: 'You can stand between two blocks, at a block, or outside of all of them.' },
    { is: 'Each block loses 1 to 1,000 grams a second', met: ({ blocks }) => blocks.some((b) => b[1] === 1000), so: 'All together can lose 800,000 grams a second, for more than a million seconds. That does not fit into 32 bits.' },
  ],
  hints: [
    'You take every block that you pass. What do the places of the blocks in your bag have in common at any time?',
    'While you walk to the next block, all blocks that are still out lose their grams. How much does one such walk cost in all?',
    'When you know how many blocks are fetched on the left and on the right, and at which end you stand: does it matter in which order you got them?',
  ],
  asks: {
    views: { blocks: { type: 'grid', label: 'place and loss per second' }, walk: { type: 'intervals', label: 'your walk, a new line for each turn' } },
    *steps({ blocks, start }) {
      const go = (...places) => places.map((p) => [p])
      yield { say: 'Five blocks, and you stand at 7. Together they lose 4 + 5 + 3 + 7 + 2 = 21 grams each second.', blocks: list(blocks), walk: walk([], start) }
      yield { say: 'First to the right end, then to the left end: 21 + 18 + 28 + 60 + 25 = 152 grams are lost.', blocks: list(blocks, { now: [6, 1, 8, 9, 11] }), walk: walk(go(8, 9, 11, 6, 1), start) }
      yield { say: '60 of them on the way back from 11 to 6: in these 5 seconds the two blocks on the left lose 12 grams each second.', blocks: list(blocks, { bad: [6, 1], kept: [8, 9, 11] }), walk: { ...walk(go(8, 9, 11, 6, 1), start), tone: { kept: [0], bad: [1] } } }
      yield { say: 'Fetch the 6 first, then go right up to 11 and last to 1: 21 + 28 + 11 + 14 + 50 = 124.', blocks: list(blocks, { good: [6, 1, 8, 9, 11] }), walk: walk(go(6, 8, 9, 11, 1), start, 'good') }
      yield { say: 'No other order loses less. Return 124.', blocks: list(blocks, { good: [6, 1, 8, 9, 11] }), walk: walk(go(6, 8, 9, 11, 1), start, 'good') }
    },
  },
  hidden: [
    { name: 'You stand on the only one', in: { blocks: [[5, 9]], start: 5 }, breaks: 'Counting at least one second for every block. This one is in the bag at once, so nothing is lost.' },
    { name: 'One at your feet', in: { blocks: [[5, 9], [7, 2], [2, 1]], start: 5 }, breaks: 'Looking only at blocks to the left and to the right of you. The one at your place belongs to neither, and it would go on losing 9 grams each second.' },
    { name: 'All of them on one side', in: { blocks: [[20, 3], [12, 1], [15, 2]], start: 8 }, breaks: 'Beginning at the nearest block as if you were there already. The 4 metres to it cost 24 grams.', catches: ['Begins at the nearest block'] },
    { name: 'Turning round twice', in: { blocks: [[6, 9], [1, 1], [9, 4]], start: 7 }, breaks: 'Going to one end first and then to the other. The 6 is worth a step to the left, but the 1 behind it can wait.', catches: ['Goes to one end, then to the other'] },
    { name: 'The strongest one can wait', in: { blocks: [[8, 3], [5, 4]], start: 7 }, breaks: 'Running to the block that loses most. The other one is only one step away, and then there is peace on that side.', catches: ['Always goes to the one that loses most'] },
    { name: 'The nearest one can wait', in: { blocks: [[6, 1], [0, 9]], start: 5 }, breaks: 'Taking the nearest block first. That step to the right is paid twice by the strong one on the left.', catches: ['Always goes to the nearest one'] },
    { name: 'The same on both sides', in: { blocks: [[2, 4], [8, 4]], start: 5 }, breaks: 'Leaving out the block you walk to, or counting only the way from the start. Both lose on the first walk, and one of them on a second walk that is twice as long.', catches: ['Forgets the block it walks to', 'Counts each block by its distance from the start'] },
    { name: 'Largest size, by chance', size: 800, make: 'random', breaks: 'Trying left and right again after each block. And the sum is far beyond 32 bits.', catches: ['every-order', 'Adds up in 32 bits'] },
    { name: 'Largest size, strong ones near you', size: 800, make: (r, n) => ({ blocks: r.shuffle(upTo(n)).map((i) => { const far = (i >> 1) + 1; return [500000 + (i % 2 ? 1 : -1) * (far * far * 2 - r.int(0, 1)), Math.max(1, Math.floor(1000 / far))] }), start: 500000 }), breaks: 'A plan that turns round only once. Here the strong ones lie close around you on both sides, and it pays to turn again and again.', catches: ['every-order', 'Goes to one end, then to the other'] },
    { name: 'Largest size, two heaps', size: 800, make: (r, n) => ({ blocks: r.shuffle(upTo(n)).map((i) => [i % 2 ? i >> 1 : 1000000 - (i >> 1), 1000]), start: 500000 }), breaks: 'Sums in 32 bits. 800,000 grams a second melt away for half a million seconds before the first block is fetched.', catches: ['every-order', 'Adds up in 32 bits'] },
    { name: 'Largest size, you at the right end', size: 800, make: (r, n) => ({ blocks: r.shuffle(upTo(n)).map((i) => [i * Math.floor(1000000 / n), r.int(1, 1000)]), start: 1000000 }), want: ({ blocks, start }) => blocks.reduce((sum, [p, loss]) => sum + (start - p) * loss, 0), breaks: 'Expecting a block on both sides. Here the right side is empty, and there is only one order.', catches: ['Adds up in 32 bits'] },
  ],
  random(r, n) {
    const most = n ? 1000000 : 15, places = new Set()
    for (const want = n || r.int(1, 6); places.size < want;) places.add(r.int(0, most))
    return { blocks: [...places].map((p) => [p, r.int(1, n ? 1000 : 9)]), start: r.int(n ? 300000 : 0, n ? 700000 : most) }
  },

  worst: (n) => ({ blocks: upTo(n).map((i) => [3 * i + (i % 2), 1 + (i % 7)]), start: 3 * (n >> 1) + 2 }),

  approaches: [
    {
      id: 'every-order',
      name: 'Left or right, try both each time',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'After every block there are two ways to go on, until one side is empty. 30 blocks with the start in the middle can be fetched in 155 million orders, and two more blocks make it four times as many.',
      idea: [
        'The next block is always the nearest one on the left or the nearest one on the right, because you cannot pass it without picking it up. So each time there are only two choices.',
        'Count the price by the walk and not by the block: while you walk to the next block, everything that is still out loses its grams. That is the length of the walk times the sum of these losses.',
        'Try both choices each time, and keep the cheaper one.',
      ],
      right: 'Any sensible walk goes straight from one new block to the next, since each detour only costs time. The next new block lies at the left or right edge of the part that is already empty. So every sensible walk is a row of decisions left or right, and all of them are tried.',
      use: 'For up to about 20 blocks, and as the rule behind the two tables.',
      views: { blocks: { type: 'grid', label: 'place and loss per second' }, walk: { type: 'intervals', label: 'your walk, a new line for each turn' } },
      *steps({ blocks, start }) {
        const [left, right] = armsOf(blocks, start), rate = rateOf(blocks), count = [left, right].map((a) => a.length - 1)
        let best = Infinity, nr = 0, top = null
        yield { at: 'start', say: `${count[0]} on the left, ${count[1]} on the right. As long as nothing is fetched, ${rate} grams are lost each second.`, vars: { rate }, blocks: list(blocks), walk: walk([], start) }
        for (const way of orders(left, right)) {
          const loss = lossOf(way, start, rate)
          nr++
          if (loss >= best) continue
          const first = best === Infinity
          best = loss
          top = way
          yield { at: [...(way.some((b) => b[0] <= start) ? ['left'] : []), ...(way.some((b) => b[0] > start) ? ['right'] : []), 'done'], say: `Order ${nr}, ${way.map((b) => b[0]).join(', ')}: ${loss} grams. ${first ? 'The first one to compare with.' : 'Less than all before.'}`, vars: {}, blocks: list(blocks, { now: way.map((b) => b[0]) }), walk: walk(way, start) }
        }
        yield { at: 'end', say: `${nr === 1 ? 'There is only this order' : `All ${nr} orders are tried`}. At least ${best} grams are lost.`, vars: {}, blocks: list(blocks, { good: blocks.map((b) => b[0]) }), walk: walk(top, start, 'good') }
        return best
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(5000)


def least_loss(blocks, start):
    left = sorted((b for b in blocks if b[0] <= start), reverse=True)
    right = sorted(b for b in blocks if b[0] > start)

    def go(i, j, place, rate):
        if i == len(left) and j == len(right):
            return 0                                         #@ done
        best = float('inf')
        if i < len(left):
            p, loss = left[i]
            best = (place - p) * rate + go(i + 1, j, p, rate - loss)   #@ left
        if j < len(right):
            p, loss = right[j]
            best = min(best, (p - place) * rate + go(i, j + 1, p, rate - loss))   #@ right
        return best

    rate = sum(loss for place, loss in blocks)               #@ start
    return go(0, 0, start, rate)                             #@ end
`,
        js: `
function leastLoss(blocks, start) {
  const left = blocks.filter((b) => b[0] <= start).sort((a, b) => b[0] - a[0]);
  const right = blocks.filter((b) => b[0] > start).sort((a, b) => a[0] - b[0]);
  function go(i, j, place, rate) {
    if (i === left.length && j === right.length) return 0;   //@ done
    let best = Infinity;
    if (i < left.length) {
      const [p, loss] = left[i];
      best = (place - p) * rate + go(i + 1, j, p, rate - loss);   //@ left
    }
    if (j < right.length) {
      const [p, loss] = right[j];
      best = Math.min(best, (p - place) * rate + go(i, j + 1, p, rate - loss));   //@ right
    }
    return best;
  }
  const rate = blocks.reduce((sum, b) => sum + b[1], 0);     //@ start
  return go(0, 0, start, rate);                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long leastLoss(int[][] blocks, int start) {
    int[][] sorted = blocks.clone();
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));
    int i = 0;
    long rate = 0;
    for (int[] block : sorted) {
      rate += block[1];                                      //@ start
      if (block[0] <= start) i++;
    }
    return go(sorted, i - 1, i, start, rate);                //@ end
  }

  static long go(int[][] sorted, int l, int r, int place, long rate) {
    if (l < 0 && r == sorted.length) return 0;               //@ done
    long best = Long.MAX_VALUE;
    if (l >= 0) {
      int p = sorted[l][0];
      best = (place - p) * rate + go(sorted, l - 1, r, p, rate - sorted[l][1]);   //@ left
    }
    if (r < sorted.length) {
      int p = sorted[r][0];
      long loss = (p - place) * rate + go(sorted, l, r + 1, p, rate - sorted[r][1]);   //@ right
      best = Math.min(best, loss);
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long go(const vector<vector<int>>& sorted, int l, int r, int place, long long rate) {
  int n = sorted.size();
  if (l < 0 && r == n) return 0;                             //@ done
  long long best = LLONG_MAX;
  if (l >= 0) {
    int p = sorted[l][0];
    best = (place - p) * rate + go(sorted, l - 1, r, p, rate - sorted[l][1]);   //@ left
  }
  if (r < n) {
    int p = sorted[r][0];
    best = min(best, (p - place) * rate + go(sorted, l, r + 1, p, rate - sorted[r][1]));   //@ right
  }
  return best;
}

long long leastLoss(const vector<vector<int>>& blocks, int start) {
  vector<vector<int>> order = blocks;
  sort(order.begin(), order.end());
  int i = 0;
  long long rate = 0;
  for (const auto& block : order) {
    rate += block[1];                                        //@ start
    if (block[0] <= start) i++;
  }
  return go(order, i - 1, i, start, rate);                   //@ end
}
`,
      },
    },
    {
      id: 'remember-the-rest',
      name: 'Remember what is still to come',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'With i blocks fetched on the left and j on the right there are two ends where you can stand. For 800 blocks with the start in the middle those are about 320,000 moments, each worked out once.',
      idea: [
        'Many orders lead to the same moment: the same blocks are in the bag and you stand at the same end. What is lost from there on is the same for all of them.',
        'So ask the recursion only for the loss that is still to come, and write each answer down under three things: how many are fetched on the left, how many on the right, and at which end you are. When the same moment comes again, read the answer.',
      ],
      right: 'The blocks in the bag are always the nearest ones on the left and the nearest ones on the right, without a gap. So the two numbers say exactly which blocks are still out, and the end says where you are. Nothing else has an influence on the time to come, and the earlier loss is added by the one who asked.',
      use: 'The shortest way from the recursion to a fast solution. It needs memory for all moments and a deep recursion.',
      views: { blocks: { type: 'grid', label: 'place and loss per second' }, left: { type: 'grid', label: 'still to lose from the left end' }, right: { type: 'grid', label: 'still to lose from the right end' } },
      *steps({ blocks, start }) {
        const [left, right] = armsOf(blocks, start), a = left.length, b = right.length, all = rateOf(blocks), known = [0, 1].map(() => upTo(a).map(() => Array(b).fill('')))
        const draw = (at, say, vars, i, j, tone = [{}, {}]) => ({ at, say, vars, blocks: list(blocks, { kept: [...left.slice(1, i + 1), ...right.slice(1, j + 1)].map((x) => x[0]) }), left: { rows: known[0], top: upTo(b), left: upTo(a), tone: tone[0] }, right: { rows: known[1], top: upTo(b), left: upTo(a), tone: tone[1] } })
        const out = []
        const go = (i, j, side, rate) => {
          if (i === a - 1 && j === b - 1) { known[side][i][j] = 0; return 0 }
          if (known[side][i][j] !== '') return known[side][i][j]
          const here = side ? right[j][0] : left[i][0], ways = []
          if (i + 1 < a) { const [p, loss] = left[i + 1]; ways.push([(here - p) * rate, go(i + 1, j, 0, rate - loss), p, [0, i + 1, j]]) }
          if (j + 1 < b) { const [p, loss] = right[j + 1]; ways.push([(p - here) * rate, go(i, j + 1, 1, rate - loss), p, [1, i, j + 1]]) }
          const best = ways.reduce((x, y) => (y[0] + y[1] < x[0] + x[1] ? y : x)), tone = [{}, {}]
          known[side][i][j] = best[0] + best[1]
          tone[side].now = [[i, j]]
          for (const [, , , [s, x, y]] of ways) (tone[s].pair ??= []).push([x, y])
          out.push(draw([...(i + 1 < a ? ['left'] : []), ...(j + 1 < b ? ['right'] : []), 'known'], `${i} left, ${j} right, you at ${here}: ${ways.map((w) => `to ${w[2]} costs ${w[0]} + ${w[1]}`).join(', ')}.${ways.length > 1 ? ` Keep ${best[0] + best[1]}.` : ''}`, { i, j, rate }, i, j, tone.map((x) => structuredClone(x))))
          out.at(-1).left.rows = structuredClone(known[0])
          out.at(-1).right.rows = structuredClone(known[1])
          return best[0] + best[1]
        }
        yield structuredClone(draw('begin', `Rows count the blocks fetched on the left, columns those on the right, both from 0. A cost is one walk plus what comes after it.`, {}, 0, 0))
        const best = go(0, 0, 0, all)
        yield* out
        yield draw('end', `At the start nothing is fetched. From there at least ${best} grams are lost.`, {}, 0, 0, [{ good: [[0, 0]] }, {}])
        return best
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(5000)


def least_loss(blocks, start):
    near = sorted(blocks, key=lambda b: abs(b[0] - start))
    left = [[start, 0]] + [b for b in near if b[0] <= start]
    right = [[start, 0]] + [b for b in near if b[0] > start]
    known = [-1] * (2 * len(left) * len(right))              #@ begin

    def go(i, j, side, rate):
        if rate == 0:
            return 0
        key = 2 * (i * len(right) + j) + side
        if known[key] >= 0:
            return known[key]
        here = right[j][0] if side else left[i][0]
        best = float('inf')
        if i + 1 < len(left):
            p, loss = left[i + 1]
            best = (here - p) * rate + go(i + 1, j, 0, rate - loss)   #@ left
        if j + 1 < len(right):
            p, loss = right[j + 1]
            best = min(best, (p - here) * rate + go(i, j + 1, 1, rate - loss))   #@ right
        known[key] = best                                    #@ known
        return best

    return go(0, 0, 0, sum(loss for place, loss in blocks))   #@ end
`,
        js: `
function leastLoss(blocks, start) {
  const far = (block) => Math.abs(block[0] - start);
  const near = blocks.slice().sort((a, b) => far(a) - far(b));
  const left = [[start, 0], ...near.filter((b) => b[0] <= start)];
  const right = [[start, 0], ...near.filter((b) => b[0] > start)];
  const known = new Array(left.length * right.length * 2).fill(-1);   //@ begin
  function go(i, j, side, rate) {
    if (rate === 0) return 0;
    const key = (i * right.length + j) * 2 + side;
    if (known[key] >= 0) return known[key];
    const here = side === 0 ? left[i][0] : right[j][0];
    let best = Infinity;
    if (i + 1 < left.length) {
      const [p, loss] = left[i + 1];
      best = (here - p) * rate + go(i + 1, j, 0, rate - loss);   //@ left
    }
    if (j + 1 < right.length) {
      const [p, loss] = right[j + 1];
      best = Math.min(best, (p - here) * rate + go(i, j + 1, 1, rate - loss));   //@ right
    }
    known[key] = best;                                       //@ known
    return best;
  }
  return go(0, 0, 0, blocks.reduce((sum, b) => sum + b[1], 0));   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static long leastLoss(int[][] blocks, int start) {
    List<int[]> left = arm(blocks, start, true), right = arm(blocks, start, false);
    long[][][] known = new long[left.size()][right.size()][2];   //@ begin
    long rate = 0;
    for (int[] block : blocks) rate += block[1];
    return go(left, right, known, 0, 0, 0, rate);            //@ end
  }

  static List<int[]> arm(int[][] blocks, int start, boolean left) {
    List<int[]> arm = new ArrayList<>();
    arm.add(new int[] {start, 0});
    for (int[] block : blocks) if ((block[0] <= start) == left) arm.add(block);
    arm.sort((a, b) -> Integer.compare(Math.abs(a[0] - start), Math.abs(b[0] - start)));
    return arm;
  }

  static long go(List<int[]> left, List<int[]> right, long[][][] known,
                 int i, int j, int side, long rate) {
    if (rate == 0) return 0;
    if (known[i][j][side] > 0) return known[i][j][side];
    int here = side == 0 ? left.get(i)[0] : right.get(j)[0];
    long best = Long.MAX_VALUE;
    if (i + 1 < left.size()) {
      int[] next = left.get(i + 1);
      long rest = go(left, right, known, i + 1, j, 0, rate - next[1]);
      best = (here - next[0]) * rate + rest;                 //@ left
    }
    if (j + 1 < right.size()) {
      int[] next = right.get(j + 1);
      long rest = go(left, right, known, i, j + 1, 1, rate - next[1]);
      best = Math.min(best, (next[0] - here) * rate + rest);   //@ right
    }
    known[i][j][side] = best;                                //@ known
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<vector<int>> arm(const vector<vector<int>>& blocks, int start, bool left) {
  vector<vector<int>> list = {{start, 0}};
  for (const auto& block : blocks) if ((block[0] <= start) == left) list.push_back(block);
  sort(list.begin() + 1, list.end(), [&](const vector<int>& a, const vector<int>& b) {
    return abs(a[0] - start) < abs(b[0] - start);
  });
  return list;
}

struct Walk {
  vector<vector<int>> left, right;
  vector<vector<array<long long, 2>>> known;

  long long go(int i, int j, int side, long long rate) {
    if (rate == 0) return 0;
    if (known[i][j][side] > 0) return known[i][j][side];
    int here = side == 0 ? left[i][0] : right[j][0];
    long long best = LLONG_MAX;
    if (i + 1 < (int)left.size()) {
      int p = left[i + 1][0], loss = left[i + 1][1];
      best = (here - p) * rate + go(i + 1, j, 0, rate - loss);   //@ left
    }
    if (j + 1 < (int)right.size()) {
      int p = right[j + 1][0], loss = right[j + 1][1];
      best = min(best, (p - here) * rate + go(i, j + 1, 1, rate - loss));   //@ right
    }
    known[i][j][side] = best;                                //@ known
    return best;
  }
};

long long leastLoss(const vector<vector<int>>& blocks, int start) {
  Walk walk = {arm(blocks, start, true), arm(blocks, start, false), {}};
  walk.known.assign(walk.left.size(), vector<array<long long, 2>>(walk.right.size()));   //@ begin
  long long rate = 0;
  for (const auto& block : blocks) rate += block[1];
  return walk.go(0, 0, 0, rate);                             //@ end
}
`,
      },
    },
    {
      id: 'row-by-row',
      name: 'Grow the empty stretch, row by row',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With i blocks on the left and j on the right there are (i + 1) · (j + 1) stretches, and for each the two ends. For 800 blocks with the start in the middle those are 320,000 numbers, each from two others.',
      idea: [
        'The blocks in your bag always form one stretch around the start, and after each new block you stand at one of its two ends. So a moment is described by three things: how many are fetched on the left, how many on the right, and at which end you are.',
        'How much was lost until then is all that counts, not the order. Keep the smallest loss for each such moment. To stand at the left end, you came from the block before it on the left, or from the right end across the whole stretch.',
        'Work through it row by row: one more block on the left for each row, one more on the right for each place in the row. Then a single row for each end is enough.',
      ],
      right: 'What happens from a moment on depends only on which blocks are still out and where you stand. So of two walks that lead to the same moment the one with the larger loss can be forgotten. Each new block is reached from one of the two ends of the stretch before it, and both are compared. The price of each walk holds the loss of all blocks that are still out, so nothing has to be counted later.',
      use: 'The usual way. The same picture fits whenever somebody walks along a line, collects in passing and time costs something.',
      views: { blocks: { type: 'grid', label: 'place and loss per second' }, rows: { type: 'grid', label: 'least loss, by number fetched on the right' } },
      *steps({ blocks, start }) {
        const [left, right] = armsOf(blocks, start), a = left.length, b = right.length, all = rateOf(blocks)
        const atLeft = [0, ...Array(b - 1).fill(Infinity)], atRight = atLeft.slice(), shown = (v) => (v === Infinity ? '–' : v)
        const draw = (at, say, vars, i, j, tone = {}, arrows = [], last = null) => ({ at, say, vars, blocks: list(blocks, { kept: [...left.slice(1, i + 1), ...right.slice(1, j + 1)].map((x) => x[0]).filter((p) => p !== last), now: last === null ? [] : [last] }), rows: { rows: [atLeft.map(shown), atRight.map(shown)], top: upTo(b), left: ['at left', 'at right'], tone, arrows } })
        yield draw('begin', `Nothing is fetched and nothing lost yet. ${all} grams melt each second. A dash means: not possible.`, {}, 0, 0, { good: [[0, 0], [1, 0]] })
        const rate = (i, j) => all - left.slice(1, i + 1).concat(right.slice(1, j + 1)).reduce((s, x) => s + x[1], 0)
        for (let i = 0; i < a; i++) {
          if (i) {
            for (let j = 0; j < b; j++) {
              const q = rate(i - 1, j), one = atLeft[j] + (left[i - 1][0] - left[i][0]) * q, two = atRight[j] + (right[j][0] - left[i][0]) * q, near = one <= two
              const from = near ? left[i - 1][0] : right[j][0], old = near ? atLeft[j] : atRight[j]
              atLeft[j] = Math.min(one, two)
              yield draw('left', `To ${left[i][0]} on the left with ${j} from the right: best from ${from}, ${from - left[i][0]} m at ${q} grams. ${old} + ${(from - left[i][0]) * q} = ${atLeft[j]}.`, { i, j, rate: q }, i, j, { now: [[0, j]], pair: near ? [] : [[1, j]] }, near ? [] : [[[1, j], [0, j]]], left[i][0])
            }
            atRight[0] = Infinity
          }
          for (let j = 1; j < b; j++) {
            const q = rate(i, j - 1), one = atRight[j - 1] + (right[j][0] - right[j - 1][0]) * q, two = atLeft[j - 1] + (right[j][0] - left[i][0]) * q, near = one <= two
            const from = near ? right[j - 1][0] : left[i][0], old = near ? atRight[j - 1] : atLeft[j - 1]
            atRight[j] = Math.min(one, two)
            yield draw('right', `To ${right[j][0]} on the right with ${i} from the left: best from ${from}, ${right[j][0] - from} m at ${q} grams. ${old} + ${(right[j][0] - from) * q} = ${atRight[j]}.`, { i, j, rate: q }, i, j, { now: [[1, j]], pair: [[near ? 1 : 0, j - 1]] }, [[[near ? 1 : 0, j - 1], [1, j]]], right[j][0])
          }
        }
        const best = Math.min(atLeft[b - 1], atRight[b - 1])
        yield draw('end', `All blocks are fetched, and you may stand at either end. The smaller number is ${best}.`, {}, a - 1, b - 1, { good: [[atLeft[b - 1] === best ? 0 : 1, b - 1]] })
        return best
      },
      code: {
        python: `
def least_loss(blocks, start):
    by_distance = sorted(blocks, key=lambda b: abs(b[0] - start))
    left = [[start, 0]] + [b for b in by_distance if b[0] <= start]
    right = [[start, 0]] + [b for b in by_distance if b[0] > start]
    rest = sum(loss for place, loss in blocks)
    at_left = [0] + [float('inf')] * (len(right) - 1)
    at_right = at_left[:]                                    #@ begin
    for i in range(len(left)):
        here = left[i][0]
        if i > 0:
            rate = rest
            step = left[i - 1][0] - here
            for j in range(len(right)):
                rate -= right[j][1]
                stay = at_left[j] + step * rate
                cross = at_right[j] + (right[j][0] - here) * rate
                at_left[j] = min(stay, cross)                #@ left
            rest -= left[i][1]
            at_right[0] = float('inf')
        rate = rest
        for j in range(1, len(right)):
            rate -= right[j - 1][1]
            stay = at_right[j - 1] + (right[j][0] - right[j - 1][0]) * rate
            cross = at_left[j - 1] + (right[j][0] - here) * rate
            at_right[j] = min(stay, cross)                   #@ right
    return min(at_left[-1], at_right[-1])                    #@ end
`,
        js: `
function leastLoss(blocks, start) {
  const far = (block) => Math.abs(block[0] - start);
  const near = blocks.slice().sort((a, b) => far(a) - far(b));
  const left = [[start, 0], ...near.filter((b) => b[0] <= start)];
  const right = [[start, 0], ...near.filter((b) => b[0] > start)];
  let rest = blocks.reduce((sum, b) => sum + b[1], 0);
  const atLeft = [0, ...new Array(right.length - 1).fill(Infinity)];
  const atRight = atLeft.slice();                            //@ begin
  for (let i = 0; i < left.length; i++) {
    const here = left[i][0];
    if (i > 0) {
      let rate = rest;
      const step = left[i - 1][0] - here;
      for (let j = 0; j < right.length; j++) {
        rate -= right[j][1];
        const stay = atLeft[j] + step * rate;
        const cross = atRight[j] + (right[j][0] - here) * rate;
        atLeft[j] = Math.min(stay, cross);                   //@ left
      }
      rest -= left[i][1];
      atRight[0] = Infinity;
    }
    let rate = rest;
    for (let j = 1; j < right.length; j++) {
      rate -= right[j - 1][1];
      const stay = atRight[j - 1] + (right[j][0] - right[j - 1][0]) * rate;
      const cross = atLeft[j - 1] + (right[j][0] - here) * rate;
      atRight[j] = Math.min(stay, cross);                    //@ right
    }
  }
  return Math.min(atLeft[right.length - 1], atRight[right.length - 1]);   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static long leastLoss(int[][] blocks, int start) {
    List<int[]> left = arm(blocks, start, true), right = arm(blocks, start, false);
    int width = right.size();
    long rest = 0, far = Long.MAX_VALUE / 4;
    for (int[] block : blocks) rest += block[1];
    long[] atLeft = new long[width], atRight = new long[width];
    Arrays.fill(atLeft, 1, width, far);
    Arrays.fill(atRight, 1, width, far);                     //@ begin
    for (int i = 0; i < left.size(); i++) {
      int here = left.get(i)[0];
      if (i > 0) {
        long rate = rest;
        int step = left.get(i - 1)[0] - here;
        for (int j = 0; j < width; j++) {
          rate -= right.get(j)[1];
          long stay = atLeft[j] + step * rate;
          long cross = atRight[j] + (right.get(j)[0] - here) * rate;
          atLeft[j] = Math.min(stay, cross);                 //@ left
        }
        rest -= left.get(i)[1];
        atRight[0] = far;
      }
      long rate = rest;
      for (int j = 1; j < width; j++) {
        rate -= right.get(j - 1)[1];
        long stay = atRight[j - 1] + (right.get(j)[0] - right.get(j - 1)[0]) * rate;
        long cross = atLeft[j - 1] + (right.get(j)[0] - here) * rate;
        atRight[j] = Math.min(stay, cross);                  //@ right
      }
    }
    return Math.min(atLeft[width - 1], atRight[width - 1]);   //@ end
  }

  static List<int[]> arm(int[][] blocks, int start, boolean left) {
    List<int[]> arm = new ArrayList<>();
    arm.add(new int[] {start, 0});
    for (int[] block : blocks) if ((block[0] <= start) == left) arm.add(block);
    arm.sort((a, b) -> Integer.compare(Math.abs(a[0] - start), Math.abs(b[0] - start)));
    return arm;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

vector<vector<int>> arm(const vector<vector<int>>& blocks, int start, bool left) {
  vector<vector<int>> list = {{start, 0}};
  for (const auto& block : blocks) if ((block[0] <= start) == left) list.push_back(block);
  sort(list.begin() + 1, list.end(), [&](const vector<int>& a, const vector<int>& b) {
    return abs(a[0] - start) < abs(b[0] - start);
  });
  return list;
}

long long leastLoss(const vector<vector<int>>& blocks, int start) {
  vector<vector<int>> left = arm(blocks, start, true), right = arm(blocks, start, false);
  int height = left.size(), width = right.size();
  long long rest = 0, far = LLONG_MAX / 4;
  for (const auto& block : blocks) rest += block[1];
  vector<long long> atLeft(width, far), atRight(width, far);
  atLeft[0] = atRight[0] = 0;                                //@ begin
  for (int i = 0; i < height; i++) {
    int here = left[i][0];
    if (i > 0) {
      long long rate = rest;
      int step = left[i - 1][0] - here;
      for (int j = 0; j < width; j++) {
        rate -= right[j][1];
        long long stay = atLeft[j] + step * rate;
        long long cross = atRight[j] + (right[j][0] - here) * rate;
        atLeft[j] = min(stay, cross);                        //@ left
      }
      rest -= left[i][1];
      atRight[0] = far;
    }
    long long rate = rest;
    for (int j = 1; j < width; j++) {
      rate -= right[j - 1][1];
      long long stay = atRight[j - 1] + (right[j][0] - right[j - 1][0]) * rate;
      long long cross = atLeft[j - 1] + (right[j][0] - here) * rate;
      atRight[j] = min(stay, cross);                         //@ right
    }
  }
  return min(atLeft[width - 1], atRight[width - 1]);         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes to one end, then to the other',
      js: `
function leastLoss(blocks, start) {
  const left = blocks.filter((b) => b[0] <= start).sort((a, b) => b[0] - a[0]);
  const right = blocks.filter((b) => b[0] > start).sort((a, b) => a[0] - b[0]);
  const loss = (way) => {
    let sum = 0, at = start, rate = blocks.reduce((s, b) => s + b[1], 0);
    for (const [p, l] of way) { sum += Math.abs(p - at) * rate; at = p; rate -= l; }
    return sum;
  };
  return Math.min(loss([...left, ...right]), loss([...right, ...left]));
}
`,
    },
    {
      name: 'Always goes to the one that loses most',
      js: `
function leastLoss(blocks, start) {
  let out = blocks.slice(), at = start, sum = 0;
  while (out.length) {
    const goal = out.reduce((a, b) => (b[1] > a[1] ? b : a))[0], from = at;
    const passed = out.filter((b) => (b[0] - from) * (b[0] - goal) <= 0).sort((a, b) => Math.abs(a[0] - from) - Math.abs(b[0] - from));
    for (const [p, l] of passed) {
      sum += Math.abs(p - at) * out.reduce((s, b) => s + b[1], 0);
      at = p;
      out = out.filter((b) => b[0] !== p);
    }
  }
  return sum;
}
`,
    },
    {
      name: 'Always goes to the nearest one',
      js: `
function leastLoss(blocks, start) {
  const out = blocks.slice();
  let at = start, sum = 0, rate = blocks.reduce((s, b) => s + b[1], 0);
  while (out.length) {
    let k = 0;
    for (let i = 1; i < out.length; i++) if (Math.abs(out[i][0] - at) < Math.abs(out[k][0] - at)) k = i;
    const [[p, l]] = out.splice(k, 1);
    sum += Math.abs(p - at) * rate;
    at = p;
    rate -= l;
  }
  return sum;
}
`,
    },
    {
      name: 'Counts each block by its distance from the start',
      js: `
function leastLoss(blocks, start) {
  return blocks.reduce((sum, b) => sum + Math.abs(b[0] - start) * b[1], 0);
}
`,
    },
    {
      name: 'Forgets the block it walks to',
      js: `
function leastLoss(blocks, start) {
  const left = [[start, 0], ...blocks.filter((b) => b[0] <= start).sort((a, b) => b[0] - a[0])];
  const right = [[start, 0], ...blocks.filter((b) => b[0] > start).sort((a, b) => a[0] - b[0])];
  let rest = blocks.reduce((sum, b) => sum + b[1], 0);
  const atLeft = [0, ...new Array(right.length - 1).fill(Infinity)], atRight = atLeft.slice();
  for (let i = 0; i < left.length; i++) {
    if (i > 0) {
      let rate = rest - left[i][1];
      for (let j = 0; j < right.length; j++) {
        rate -= right[j][1];
        atLeft[j] = Math.min(atLeft[j] + (left[i - 1][0] - left[i][0]) * rate, atRight[j] + (right[j][0] - left[i][0]) * rate);
      }
      rest -= left[i][1];
      atRight[0] = Infinity;
    }
    let rate = rest;
    for (let j = 1; j < right.length; j++) {
      rate -= right[j][1];
      atRight[j] = Math.min(atRight[j - 1] + (right[j][0] - right[j - 1][0]) * rate, atLeft[j - 1] + (right[j][0] - left[i][0]) * rate);
    }
  }
  return Math.min(atLeft[right.length - 1], atRight[right.length - 1]);
}
`,
    },
    {
      name: 'Begins at the nearest block',
      js: `
function leastLoss(blocks, start) {
  const all = blocks.slice().sort((a, b) => a[0] - b[0]), n = all.length;
  let s = 0;
  for (let i = 1; i < n; i++) if (Math.abs(all[i][0] - start) < Math.abs(all[s][0] - start)) s = i;
  const before = [0];
  for (const b of all) before.push(before[before.length - 1] + b[1]);
  const rate = (l, r) => before[n] - before[r + 1] + before[l];
  let atLeft = new Array(n).fill(Infinity), atRight = new Array(n).fill(Infinity);
  atLeft[s] = atRight[s] = 0;
  for (let l = s; l >= 0; l--) {
    if (l < s) {
      for (let r = s; r < n; r++) atLeft[r] = Math.min(atLeft[r] + (all[l + 1][0] - all[l][0]) * rate(l + 1, r), atRight[r] + (all[r][0] - all[l][0]) * rate(l + 1, r));
      atRight[s] = Infinity;
    }
    for (let r = s + 1; r < n; r++) atRight[r] = Math.min(atRight[r - 1] + (all[r][0] - all[r - 1][0]) * rate(l, r - 1), atLeft[r - 1] + (all[r][0] - all[l][0]) * rate(l, r - 1));
  }
  return Math.min(atLeft[n - 1], atRight[n - 1]);
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function leastLoss(blocks, start) {
  const near = blocks.slice().sort((a, b) => Math.abs(a[0] - start) - Math.abs(b[0] - start));
  const left = [[start, 0], ...near.filter((b) => b[0] <= start)], right = [[start, 0], ...near.filter((b) => b[0] > start)];
  let rest = blocks.reduce((sum, b) => sum + b[1], 0);
  const atLeft = new Int32Array(right.length).fill(2147483647, 1), atRight = atLeft.slice();
  for (let i = 0; i < left.length; i++) {
    if (i > 0) {
      let rate = rest;
      for (let j = 0; j < right.length; j++) {
        rate -= right[j][1];
        atLeft[j] = Math.min(atLeft[j] + (left[i - 1][0] - left[i][0]) * rate, atRight[j] + (right[j][0] - left[i][0]) * rate);
      }
      rest -= left[i][1];
      atRight[0] = 2147483647;
    }
    let rate = rest;
    for (let j = 1; j < right.length; j++) {
      rate -= right[j - 1][1];
      atRight[j] = Math.min(atRight[j - 1] + (right[j][0] - right[j - 1][0]) * rate, atLeft[j - 1] + (right[j][0] - left[i][0]) * rate);
    }
  }
  return Math.min(atLeft[right.length - 1], atRight[right.length - 1]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning round only once', text: 'Going to one end and then to the other looks natural, and for blocks of equal strength it is often right. But one strong block close behind you can be worth a few steps back before the long way.', wrong: 'Goes to one end, then to the other', shows: { blocks: [[3, 1], [6, 9], [8, 6]], start: 7 } },
    { title: 'Running to the strongest block', text: 'The strongest block may lie far away, and until you are there all others go on melting too. Strength alone says nothing, and neither does distance alone.', wrong: 'Always goes to the one that loses most', shows: { blocks: [[6, 6], [3, 7]], start: 5 } },
    { title: 'Leaving out the block you walk to', text: 'During the walk this block is still out on the street. It is subtracted from the loss only when you have arrived.', wrong: 'Forgets the block it walks to', shows: { blocks: [[4, 2]], start: 1 } },
    { title: 'Letting the walk begin at a block', text: 'The start may lie between two blocks or outside of all. Put it into the row as a place of its own, with a loss of 0. Then the first walk is counted like all others.', wrong: 'Begins at the nearest block', shows: { blocks: [[3, 2], [9, 1]], start: 5 } },
  ],
  questions: [
    { q: 'Why is it not enough to remember the smallest loss for each stretch?', a: 'Because the end matters. Being at the left end with a loss of 40 can be better than being at the right end with 35, if the next strong block lies on the left. So each stretch keeps two numbers.' },
    { q: 'Could I add up the loss of each block when I fetch it?', a: 'The sum would be right, but for that you need the time at each moment, and two walks with the same blocks arrive at different times. Paying for all blocks with each walk makes the time superfluous.' },
    { q: 'How do I get the order itself?', a: 'Keep a full table and for each number the end from which it came. At the end go back from the smaller of the last two numbers. Each step back names the block that was fetched last.' },
    { q: 'What if all blocks lose the same?', a: 'The table stays right, but the question is not trivial even then. It is the same as the shortest total waiting time of customers along a street, and for that too you may have to turn round several times.' },
    { q: 'What changes if walking costs nothing but picking up takes a second?', a: 'Then the places do not matter at all. Always take the block that loses most among those that are left. It is the walking that makes this rule fail.' },
  ],
  related: ['snow-ploughs-that-stand-along-the-road', 'from-which-floor-does-it-break', 'order-of-taking-out-for-the-most-points'],
}
