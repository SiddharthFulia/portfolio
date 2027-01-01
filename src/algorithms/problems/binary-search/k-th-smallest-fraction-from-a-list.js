const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairsOf = (n) => (n * (n - 1)) / 2
const common = (a, b) => (b ? common(b, a % b) : a)
const lowest = (a, b) => [a / common(a, b), b / common(a, b)]
// one decimal, or three near the ends, so that nothing below 100 is shown as 100
const percent = (x) => { const fine = x > 0.999 || x < 0.001 ? 1000 : 10; return `${Math.round(x * 100 * fine) / fine}` }
const jugsOf = (n) => (n === 1 ? '1 pair' : `${n} pairs`)
// all pairs [small, large] as places in the list, the lowest level first
const ordered = (jugs) => jugs.flatMap((_, j) => range(0, j).map((i) => [i, j])).sort(([a, b], [c, d]) => jugs[a] * jugs[d] - jugs[c] * jugs[b] || b - d)

// a row for each larger jug, a column for each smaller one, and the level in percent
const levels = (jugs, tone = {}) => ({ rows: jugs.slice(1).map((b, j) => jugs.slice(0, j + 1).map((a) => percent(a / b))), left: jugs.slice(1).map((b) => `in ${b}`), top: jugs.slice(0, -1).map(String), tone })
const cell = ([i, j]) => [j - 1, i]

// one walk down the stairs: how many pairs are at most at this level, and the highest of them
function walk(jugs, limit) {
  let i = 0, count = 0, best = null
  const cells = []
  jugs.forEach((jug, j) => {
    while (jugs[i] <= limit * jug) i++
    count += i
    cells.push(...range(0, i).map((a) => [a, j]))
    if (i && (!best || jugs[i - 1] * jugs[best[1]] > jugs[best[0]] * jug)) best = [i - 1, j]
  })
  return { count, best, cells }
}
const different = (r, n, top) => { const seen = new Set(); while (seen.size < Math.min(n, top)) seen.add(r.int(1, top)); return [...seen].sort((a, b) => a - b) }

export default {
  rank: 8017,
  title: 'K-th smallest fraction from a list',
  known: ['binary search on the answer', 'selection among sorted rows'],
  also: ['k-th smallest prime fraction', 'k-th ratio of two numbers of a list', 'rank a fraction'],
  level: 'hard',
  sections: ['two-pointers', 'number-theory'],
  parts: { 'binary-search': 'k-th-of-many' },
  tags: ['binary search', 'two pointers', 'heap'],
  topics: ['searching'],
  about: 'Pour a full small jug into a larger empty one, and it fills a fraction of it. Find the k-th lowest level among all pairs of jugs.',

  task: [
    'In a kitchen stand jugs of different sizes. The list `jugs` says in rising order how much each of them holds. Fill a smaller jug to the brim and pour it into a larger empty one: 12 poured into 30 fills 2/5 of it.',
    'Do that with every pair of jugs and put all the levels in order, the lowest first. Equal levels stand one after the other, and each of them counts.',
    'Return level number `k` as a fraction in lowest terms, in a list with two numbers: the upper one and the lower one. The first level is number 1.',
  ],
  call: {
    name: 'fillLevel',
    takes: {
      jugs: { type: 'int[]', label: 'Sizes of the jugs', min: 1, max: 1000000, least: 2, upTo: 20000, most: 6 },
      k: { type: 'int', label: 'Level asked for', min: 1, max: 199990000, most: 15 },
    },
    gives: 'int[]',
    valid({ jugs, k }) {
      if (jugs.some((x, i) => i && x <= jugs[i - 1])) return 'The jugs have to be in rising order, and no two may be equal.'
      if (k > pairsOf(jugs.length)) return `So many jugs make only ${jugsOf(pairsOf(jugs.length))}.`
    },
  },
  examples: [
    { in: { jugs: [12, 18, 20, 30, 50], k: 8 }, out: [2, 3], why: 'The levels are 6/25, 9/25, 2/5, 2/5, 3/5, 3/5, 3/5, 2/3, 2/3 and 9/10. Number 8 comes from 12 poured into 18, which fills 2/3.' },
    { in: { jugs: [14, 21, 35, 40], k: 4 }, out: [3, 5], why: 'Lower than that are 14/40 = 7/20, 14/35 = 2/5 and 21/40. Then comes 21/35 = 3/5.' },
    { in: { jugs: [8, 20], k: 1 }, out: [2, 5], why: 'Two jugs make a single pair, and 8/20 is 2/5 in lowest terms.' },
  ],
  limits: [
    { is: '2 to 20,000 jugs, all different', so: 'They make up to 199,990,000 pairs. Too many to write them all down and sort them.' },
    { is: '1 to 1,000,000 as the size of a jug', so: 'Two different levels can be as close as 0.000000000001. Products of two sizes need more than 32 bits.' },
    { is: 'k from 1 to 199,990,000, and never more than there are pairs', so: 'Taking the levels one by one from the lowest is too slow as well.' },
  ],
  hints: [
    'Somebody draws a line at 50 percent. Can you say how many pairs stay at or below it, without going through all pairs?',
    'Take the larger jugs in rising order. For each one the smaller jugs that stay below the line stand at the beginning of the list. Can their number go down when the larger jug grows?',
    'Halving the line gives you a decimal, but a fraction is asked for. What could the walk remember besides the count, so that you get two whole numbers at the end?',
  ],
  asks: {
    views: { jugs: { type: 'row', label: 'sizes of the jugs', bars: true, index: false }, list: { type: 'grid', label: 'all levels, the lowest first' } },
    *steps({ jugs, k }) {
      const all = ordered(jugs), names = all.map(([i, j]) => lowest(jugs[i], jugs[j]).join('/'))
      const list = (n, tone = {}) => ({ rows: [0, 5].map((a) => range(a, a + 5).map((i) => (i < n ? names[i] : ''))), left: ['1', '6'], tone })
      yield { say: 'Five jugs of different sizes. A full one is poured into an empty one that is larger.', vars: { k }, jugs: { cells: jugs }, list: list(0) }
      yield { say: '12 into 50 gives the lowest level: 12/50, or 6/25 in lowest terms.', vars: { k }, jugs: { cells: jugs, tone: { now: [0], pair: [4] } }, list: list(1, { now: [[0, 0]] }) }
      yield { say: '12 into 30 and 20 into 50 fill the same part, 2/5. Both count, as numbers 3 and 4.', vars: { k }, jugs: { cells: jugs, tone: { now: [0, 2], pair: [3, 4] } }, list: list(4, { now: [[0, 2], [0, 3]] }) }
      yield { say: 'The highest level comes from 18 into 20, which fills 9/10. That makes ten pairs.', vars: { k }, jugs: { cells: jugs, tone: { now: [1], pair: [2] } }, list: list(10, { now: [[1, 4]] }) }
      yield { say: 'Number 8 is 2/3, from 12 into 18. So the answer is the list with 2 and 3.', vars: { k }, jugs: { cells: jugs, tone: { now: [0], pair: [1] } }, list: list(10, { good: [[1, 2]] }) }
    },
  },
  hidden: [
    { name: 'Each jug twice as large', in: { jugs: [3, 6, 12, 24, 48], k: 5 }, breaks: 'Counting equal levels once. 1/4 comes three times here, as numbers 4, 5 and 6.', catches: ['Counts equal levels once', 'Gives the two jugs as they stand'] },
    { name: 'A spoon and a tank', in: { jugs: [1, 2, 3, 1000000], k: 1 }, breaks: 'A lower end that is too high. One part in a million is a level like any other.', catches: ['Counts from the fullest jug'] },
    { name: 'Almost full, with a tank last', in: { jugs: [1, 2, 3, 1000000], k: 6 }, breaks: 'Keeping the last pair of the walk. The tank comes last, but 2/3 is higher than anything that the tank reaches.', catches: ['Keeps the last pair of the walk'] },
    { name: 'Five tanks of nearly the same size', in: { jugs: [999996, 999997, 999998, 999999, 1000000], k: 8 }, breaks: 'Stopping too early. Numbers 7 to 10 differ only in the twelfth decimal.', catches: ['Halves only 20 times'] },
    { name: 'Four large tanks', in: { jugs: [200000, 300000, 450000, 800000], k: 4 }, breaks: 'Multiplying crosswise in 32 bits. 450,000 · 450,000 is more than 200 billion.', catches: ['Compares products in 32 bits'] },
    { name: 'No level twice', in: { jugs: [8, 11, 30, 33, 40], k: 7 }, breaks: 'Counting from the other end. 8 poured into 11 is the seventh from below and only the fourth from above.', catches: ['Counts from the fullest jug'] },
    { name: 'Largest size, an early level', size: 20000, make: (r, n) => ({ jugs: different(r, n, 1000000), k: n >> 1 }), breaks: 'Laying out all pairs first. Here only the 10,000 lowest levels are needed.', catches: ['Keeps the last pair of the walk'] },
    { name: 'Largest size, a level in the middle', size: 20000, make: (r, n) => ({ jugs: different(r, n, 1000000), k: Math.ceil(pairsOf(n) / 2) }), breaks: 'Taking 100 million levels one by one.', catches: ['fronts', 'Compares products in 32 bits'] },
    { name: 'Largest size, 1 to 20,000', size: 20000, make: (r, n) => ({ jugs: range(1, n + 1), k: range(1, n + 1).reduce((s, b) => s + (b >> 1), 0) - (n >> 2) }), want: () => [1, 2], breaks: 'Waiting until exactly k pairs are below the line. 10,000 pairs have the level 1/2, so the count jumps past k.', catches: ['fronts'] },
    { name: 'Largest size, nearly full', size: 20000, make: (r, n) => ({ jugs: range(1000001 - n, 1000001), k: pairsOf(n) - Math.min(5, n - 2) }), want: ({ jugs }) => { const b = 1000000 - Math.min(5, jugs.length - 2); return [b - 1, b] }, breaks: 'Comparing levels that are almost equal. The last ones are 999,994/999,995, then 999,995/999,996 and so on.', catches: ['fronts', 'Halves only 20 times'] },
    { name: 'Largest size, the last level', size: 20000, make: (r, n) => ({ jugs: different(r, n, 1000000), k: pairsOf(n) }), want: ({ jugs }) => { let best = 1; for (let j = 2; j < jugs.length; j++) if (jugs[j - 1] * jugs[best] > jugs[best - 1] * jugs[j]) best = j; return lowest(jugs[best - 1], jugs[best]) }, breaks: 'A top end that is too low. The highest level always comes from two neighbours in the list.', catches: ['fronts'] },
  ],
  random(r, n) {
    const size = n ?? r.int(2, 6), jugs = different(r, size, n ? 1000000 : r.pick([9, 30, 90]))
    return { jugs, k: r.int(1, pairsOf(jugs.length)) }
  },

  approaches: [
    {
      id: 'fronts',
      name: 'Take the lowest level again and again',
      time: 'O(k · log n)', space: 'O(n)',
      growth: false,
      cost: 'Each level that is taken changes one place in a heap of n jugs. With k in the hundreds of millions that is billions of steps.',
      idea: [
        'For one larger jug the levels are in order already: the smallest jug fills it least, the next one a little more, and so on. So every larger jug has a row of levels that rises.',
        'Keep the front of each row in a heap. The lowest level of all lies on top. Take it out, and the next smaller jug of the same row comes to the front.',
        'After `k − 1` levels have been taken, number `k` lies on top. Divide both sizes by what they have in common.',
      ],
      right: 'Whatever is left in a row is at least as high as its front, and no front is lower than the one on top of the heap. So the levels leave the heap in rising order. Decimals are safe here: two different levels are at least a millionth of a millionth apart, and a division is far more exact than that, while equal levels give the very same decimal.',
      use: 'For a small k, however many jugs there are, or when the lowest levels are wanted one after the other.',
      views: { table: { type: 'grid', label: 'percent filled: smaller jug above, larger left', look: 'table' } },
      *steps({ jugs, k }) {
        const n = jugs.length, front = Array(n).fill(0), taken = [], open = (j) => front[j] < j
        const lowestFront = () => { let best = -1; for (const j of range(1, n)) if (open(j) && (best < 0 || jugs[front[j]] * jugs[best] < jugs[front[best]] * jugs[j] || (jugs[front[j]] * jugs[best] === jugs[front[best]] * jugs[j] && front[j] < front[best]))) best = j; return best }
        const tone = () => ({ kept: taken.map(cell), good: range(1, n).filter(open).map((j) => cell([front[j], j])) })
        yield { at: 'begin', say: `The smallest jug holds ${jugs[0]}. Poured into each of the others, it gives the front of every row.`, vars: { k }, table: levels(jugs, tone()) }
        while (taken.length < k - 1) {
          const j = lowestFront(), i = front[j]
          front[j]++
          const t = tone()
          taken.push([i, j])
          yield { at: ['take', 'next'], say: `Level ${taken.length}: ${jugs[i]} into ${jugs[j]}, ${percent(jugs[i] / jugs[j])} percent. ${open(j) ? `Next in this row is ${jugs[i + 1]} into ${jugs[j]}.` : 'This row is used up.'}`, vars: { i, j }, table: levels(jugs, { ...t, now: [cell([i, j])] }) }
        }
        const j = lowestFront(), i = front[j], out = lowest(jugs[i], jugs[j])
        yield { at: 'done', say: `The lowest front now is level ${k}: ${jugs[i]}/${jugs[j]}${out[0] === jugs[i] ? ', which cannot be reduced' : ` is ${out.join('/')} in lowest terms`}.`, vars: { i, j }, table: levels(jugs, { kept: taken.map(cell), good: [cell([i, j])] }) }
        return out
      },
      code: {
        python: `
import heapq
from math import gcd, inf

def fill_level(jugs, k):
    fronts = [(jugs[0] / jugs[j], 0, j) for j in range(1, len(jugs))]   #@ begin
    heapq.heapify(fronts)                                 #@ begin
    for _ in range(k - 1):
        level, i, j = fronts[0]                           #@ take
        after = jugs[i + 1] / jugs[j] if i + 1 < j else inf   #@ next
        heapq.heapreplace(fronts, (after, i + 1, j))      #@ next
    level, i, j = fronts[0]                               #@ done
    d = gcd(jugs[i], jugs[j])                             #@ done
    return [jugs[i] // d, jugs[j] // d]                   #@ done
`,
        js: `
function fillLevel(jugs, k) {
  const n = jugs.length, level = [0], from = [0], heap = [];
  for (let j = 1; j < n; j++) {
    level.push(jugs[0] / jugs[j]);                        //@ begin
    from.push(0);                                         //@ begin
    heap.push(n - j);                                     //@ begin
  }
  for (let left = k - 1; left > 0; left--) {
    const j = heap[0], i = from[j]++;                     //@ take
    level[j] = i + 1 < j ? jugs[i + 1] / jugs[j] : Infinity;   //@ next
    sink(heap, level);                                    //@ next
  }
  const small = jugs[from[heap[0]]], large = jugs[heap[0]];   //@ done
  const d = gcd(small, large);                            //@ done
  return [small / d, large / d];                          //@ done
}

// the jug on top moves down until no lower level lies below it
function sink(heap, level) {
  const j = heap[0];
  let at = 0;
  for (;;) {
    let low = 2 * at + 1;
    if (low >= heap.length) break;
    if (low + 1 < heap.length && level[heap[low + 1]] < level[heap[low]]) low++;
    if (level[heap[low]] >= level[j]) break;
    heap[at] = heap[low];
    at = low;
  }
  heap[at] = j;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}
`,
        java: `
import java.util.Comparator;
import java.util.PriorityQueue;

class Solution {
  static class Pair {
    final double level;
    final int i, j;
    Pair(double level, int i, int j) { this.level = level; this.i = i; this.j = j; }
  }

  static int[] fillLevel(int[] jugs, int k) {
    var fronts = new PriorityQueue<Pair>(Comparator.comparingDouble(p -> p.level));
    for (int j = 1; j < jugs.length; j++) {
      fronts.add(new Pair((double) jugs[0] / jugs[j], 0, j));   //@ begin
    }
    for (int left = k - 1; left > 0; left--) {
      Pair p = fronts.poll();                             //@ take
      int i = p.i + 1;                                    //@ next
      double after = i < p.j ? (double) jugs[i] / jugs[p.j] : Double.MAX_VALUE;   //@ next
      fronts.add(new Pair(after, i, p.j));                //@ next
    }
    int small = jugs[fronts.peek().i], large = jugs[fronts.peek().j];   //@ done
    int d = gcd(small, large);                            //@ done
    return new int[] { small / d, large / d };            //@ done
  }

  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }
}
`,
        cpp: `
#include <functional>
#include <numeric>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

vector<int> fillLevel(const vector<int>& jugs, int k) {
  using Pair = tuple<double, int, int>;
  priority_queue<Pair, vector<Pair>, greater<Pair>> fronts;
  for (int j = 1; j < (int)jugs.size(); j++) {
    fronts.push({(double)jugs[0] / jugs[j], 0, j});       //@ begin
  }
  for (int left = k - 1; left > 0; left--) {
    auto [level, i, j] = fronts.top();                    //@ take
    fronts.pop();                                         //@ take
    double after = i + 1 < j ? (double)jugs[i + 1] / jugs[j] : 2;   //@ next
    fronts.push({after, i + 1, j});                       //@ next
  }
  auto [level, i, j] = fronts.top();                      //@ done
  int d = gcd(jugs[i], jugs[j]);                          //@ done
  return {jugs[i] / d, jugs[j] / d};                      //@ done
}
`,
      },
    },
    {
      id: 'halve-and-remember',
      name: 'Halve the level and remember the highest pair',
      time: 'O(n · log V)', space: 'O(1)',
      growth: false,
      cost: 'V is how finely the levels can lie, about 10 trillion places between 0 and 1. That takes 44 rounds. In each of them two places in the list move forward only, 40,000 steps for 20,000 jugs.',
      idea: [
        'Draw a line, say at 50 percent, and count the pairs at or below it. Take the larger jugs in rising order. The smaller jugs that stay below the line are the first `i` of the list, and for a larger jug `i` never goes back.',
        'If there are at least `k` such pairs, level `k` is at the line or below it, otherwise above. Halve until the two ends are closer together than two different levels can be.',
        'The line itself is a decimal and not the answer. So the walk also remembers the highest pair at or below the line. To compare two pairs, multiply crosswise, which is exact. After the last round this pair is level `k`, and dividing by the common factor gives the lowest terms.',
      ],
      right: 'Two different levels differ by at least one part in the product of the two larger jugs, and that is no less than 0.000000000001. In the end `lo` and `hi` are closer than that, so only one value can lie between them. Below `lo` are fewer than `k` pairs and up to `hi` at least `k`. So that value is level `k`, and the highest pair up to `hi` has it. Pairs with equal levels do no harm, because nobody waits for a count of exactly `k`.',
      use: 'When something is asked for among all pairs of two sorted lists, and it is not a whole number. The guess may be a decimal, the answer comes from the list.',
      views: { range: { type: 'line', label: 'level in percent' }, table: { type: 'grid', label: 'percent filled: smaller jug above, larger left', look: 'table' } },
      *steps({ jugs, k }) {
        let lo = 0, hi = 1, round = 0
        const line = (points, at, tone = {}) => ({ from: 0, to: 100, points: [...new Set(points.map((x) => Math.round(x * 1000) / 10))], at: Object.fromEntries(Object.entries(at).map(([name, x]) => [name, Math.round(x * 1000) / 10])), span: (hi - lo) * 100 > 2 ? { open: [Math.round(lo * 1000) / 10, Math.round(hi * 1000) / 10] } : {}, tone: Object.fromEntries(Object.entries(tone).map(([name, x]) => [name, [Math.round(x * 1000) / 10]])) })
        const short = (x) => Math.round(x * 1e6) / 1e6
        yield { at: 'begin', say: `A level is more than 0 and less than 100 percent. Number ${k} is asked for.`, vars: { k, lo, hi }, range: line([lo, hi], { lo, hi }), table: levels(jugs) }
        while (hi - lo > 1e-13) {
          const guess = (lo + hi) / 2, { count, cells } = walk(jugs, guess), ok = count >= k
          round++
          if (round < 3) yield { at: ['guess', 'walk', 'count'], say: `Draw the line at ${percent(guess)} percent. ${count ? `${jugsOf(count)} stay${count === 1 ? 's' : ''} at or below it${round === 1 ? ', and they lie like stairs' : ''}.` : 'Not one pair stays below it.'}`, vars: { guess: short(guess) }, range: line([lo, guess, hi], { guess }, { now: guess }), table: levels(jugs, { now: cells.map(cell) }) }
          if (ok) hi = guess
          else lo = guess
          const close = hi - lo < 0.02
          if (round < 7) yield { at: round < 3 ? (ok ? 'down' : 'up') : ['guess', 'walk', 'count', ok ? 'down' : 'up'], say: `${round < 3 ? '' : `Line at ${percent(guess)} percent: `}${round < 3 ? `${count}, ${ok ? 'and' : 'but'} ${k} are needed.` : `${count} ${count === 1 ? 'pair' : 'pairs'}.`} ${ok ? `That is enough, so hi comes down to ${percent(hi)}.` : `Too few, so lo goes up to ${percent(lo)}.`}`, vars: { guess: short(guess), lo: short(lo), hi: short(hi) }, range: line(close ? [guess] : [lo, guess, hi], close ? { guess } : { lo, hi }, { [ok ? 'good' : 'bad']: guess }), table: levels(jugs, { [ok ? 'good' : 'bad']: cells.map(cell) }) }
          else if (round === 12 || round === 24 || round === 44) yield { at: ['guess', 'walk', 'count', ok ? 'down' : 'up'], say: { 12: `After 12 rounds lo and hi are ${short(hi - lo)} apart. Here that would do, but sizes up to a million need more.`, 24: '24 rounds: now they differ only in the eighth decimal. The count stays as it is, and the line comes closer to one level.', 44: 'After 44 rounds they are closer than two different levels can ever be. Halving ends here.' }[round], vars: { lo: short(lo), hi: short(hi) }, range: line([hi], { hi }), table: levels(jugs, { kept: walk(jugs, hi).cells.map(cell) }) }
        }
        const { best, cells, count } = walk(jugs, hi), [i, j] = best, out = lowest(jugs[i], jugs[j])
        const same = cells.filter(([a, b]) => jugs[a] * jugs[j] === jugs[i] * jugs[b])
        yield { at: 'best', say: `One more walk with the line at hi: ${jugsOf(count)}, and the highest of them is ${jugs[i]} into ${jugs[j]}.${same.length > 1 ? ` ${same.length} pairs have this level.` : ''}`, vars: { small: jugs[i], large: jugs[j] }, range: line([jugs[i] / jugs[j]], { hi: jugs[i] / jugs[j] }, { good: jugs[i] / jugs[j] }), table: levels(jugs, { kept: cells.map(cell), good: same.map(cell) }) }
        yield { at: 'done', say: out[0] === jugs[i] ? `${jugs[i]}/${jugs[j]} cannot be reduced, so that is the answer.` : `${jugs[i]} and ${jugs[j]} can both be divided by ${jugs[i] / out[0]}. That gives ${out.join('/')}.`, vars: { d: jugs[i] / out[0] }, range: line([jugs[i] / jugs[j]], { hi: jugs[i] / jugs[j] }, { good: jugs[i] / jugs[j] }), table: levels(jugs, { good: [cell(best)] }) }
        return out
      },
      code: {
        python: `
from math import gcd

def fill_level(jugs, k):
    lo, hi = 0.0, 1.0                                #@ begin
    while hi - lo > 1e-13:
        guess = (lo + hi) / 2                        #@ guess
        if walk(jugs, guess)[0] >= k:
            hi = guess                               #@ down
        else:
            lo = guess                               #@ up
    count, small, large = walk(jugs, hi)             #@ best
    d = gcd(small, large)                            #@ done
    return [small // d, large // d]                  #@ done

# how many pairs are at most at this level, and the highest of them
def walk(jugs, limit):
    count = i = 0
    small, large = 0, 1
    for jug in jugs:
        while jugs[i] <= limit * jug:                #@ walk
            i += 1
        count += i                                   #@ count
        if i > 0 and jugs[i - 1] * large > small * jug:
            small, large = jugs[i - 1], jug
    return count, small, large
`,
        js: `
function fillLevel(jugs, k) {
  let lo = 0, hi = 1;                                //@ begin
  while (hi - lo > 1e-13) {
    const guess = (lo + hi) / 2;                     //@ guess
    if (walk(jugs, guess)[0] >= k) hi = guess;       //@ down
    else lo = guess;                                 //@ up
  }
  const [, small, large] = walk(jugs, hi);           //@ best
  const d = gcd(small, large);                       //@ done
  return [small / d, large / d];                     //@ done
}

// how many pairs are at most at this level, and the highest of them
function walk(jugs, limit) {
  let count = 0, i = 0, small = 0, large = 1;
  for (const jug of jugs) {
    while (jugs[i] <= limit * jug) i++;              //@ walk
    count += i;                                      //@ count
    if (i > 0 && jugs[i - 1] * large > small * jug) {
      small = jugs[i - 1];
      large = jug;
    }
  }
  return [count, small, large];
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}
`,
        java: `
class Solution {
  static int[] fillLevel(int[] jugs, int k) {
    double lo = 0, hi = 1;                           //@ begin
    while (hi - lo > 1e-13) {
      double guess = (lo + hi) / 2;                  //@ guess
      if (walk(jugs, guess)[0] >= k) hi = guess;     //@ down
      else lo = guess;                               //@ up
    }
    int[] best = walk(jugs, hi);                     //@ best
    int d = gcd(best[1], best[2]);                   //@ done
    return new int[] { best[1] / d, best[2] / d };   //@ done
  }

  // how many pairs are at most at this level, and the highest of them
  static int[] walk(int[] jugs, double limit) {
    int count = 0, i = 0, small = 0, large = 1;
    for (int jug : jugs) {
      while (jugs[i] <= limit * jug) i++;            //@ walk
      count += i;                                    //@ count
      if (i > 0 && (long) jugs[i - 1] * large > (long) small * jug) {
        small = jugs[i - 1];
        large = jug;
      }
    }
    return new int[] { count, small, large };
  }

  static int gcd(int a, int b) {
    return b == 0 ? a : gcd(b, a % b);
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

// how many pairs are at most at this level, and the highest of them
int walk(const vector<int>& jugs, double limit, int& small, int& large) {
  int count = 0, i = 0;
  small = 0;
  large = 1;
  for (int jug : jugs) {
    while (jugs[i] <= limit * jug) i++;              //@ walk
    count += i;                                      //@ count
    if (i > 0 && (long long)jugs[i - 1] * large > (long long)small * jug) {
      small = jugs[i - 1];
      large = jug;
    }
  }
  return count;
}

vector<int> fillLevel(const vector<int>& jugs, int k) {
  double lo = 0, hi = 1;                             //@ begin
  int small, large;
  while (hi - lo > 1e-13) {
    double guess = (lo + hi) / 2;                    //@ guess
    if (walk(jugs, guess, small, large) >= k) hi = guess;   //@ down
    else lo = guess;                                 //@ up
  }
  walk(jugs, hi, small, large);                      //@ best
  int d = gcd(small, large);                         //@ done
  return {small / d, large / d};                     //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the two jugs as they stand',
      js: `
function fillLevel(jugs, k) {
  const walk = (limit) => {
    let count = 0, i = 0, small = 0, large = 1;
    for (const jug of jugs) {
      while (jugs[i] <= limit * jug) i++;
      count += i;
      if (i > 0 && jugs[i - 1] * large > small * jug) { small = jugs[i - 1]; large = jug; }
    }
    return [count, small, large];
  };
  let lo = 0, hi = 1;
  while (hi - lo > 1e-13) { const g = (lo + hi) / 2; if (walk(g)[0] >= k) hi = g; else lo = g; }
  return walk(hi).slice(1);
}
`,
    },
    {
      name: 'Counts equal levels once',
      js: `
function fillLevel(jugs, k) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), seen = new Map();
  const some = jugs.slice(0, 400);
  for (let j = 1; j < some.length; j++) for (let i = 0; i < j; i++) {
    const d = gcd(some[i], some[j]);
    seen.set(some[i] / some[j], [some[i] / d, some[j] / d]);
  }
  const all = [...seen.keys()].sort((a, b) => a - b);
  return seen.get(all[Math.min(k, all.length) - 1]);
}
`,
    },
    {
      name: 'Keeps the last pair of the walk',
      js: `
function fillLevel(jugs, k) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const walk = (limit) => {
    let count = 0, i = 0, small = 1, large = 1;
    for (const jug of jugs) {
      while (jugs[i] <= limit * jug) i++;
      count += i;
      if (i > 0) { small = jugs[i - 1]; large = jug; }
    }
    return [count, small, large];
  };
  let lo = 0, hi = 1;
  while (hi - lo > 1e-13) { const g = (lo + hi) / 2; if (walk(g)[0] >= k) hi = g; else lo = g; }
  const [, small, large] = walk(hi), d = gcd(small, large);
  return [small / d, large / d];
}
`,
    },
    {
      name: 'Halves only 20 times',
      js: `
function fillLevel(jugs, k) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const walk = (limit) => {
    let count = 0, i = 0, small = 0, large = 1;
    for (const jug of jugs) {
      while (jugs[i] <= limit * jug) i++;
      count += i;
      if (i > 0 && jugs[i - 1] * large > small * jug) { small = jugs[i - 1]; large = jug; }
    }
    return [count, small, large];
  };
  let lo = 0, hi = 1 - 1e-9;
  for (let round = 0; round < 20; round++) { const g = (lo + hi) / 2; if (walk(g)[0] >= k) hi = g; else lo = g; }
  const [, small, large] = walk(hi), d = gcd(small, large);
  return [small / d, large / d];
}
`,
    },
    {
      name: 'Counts from the fullest jug',
      js: `
function fillLevel(jugs, k) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), back = (jugs.length * (jugs.length - 1)) / 2 + 1 - k;
  const walk = (limit) => {
    let count = 0, i = 0, small = 0, large = 1;
    for (const jug of jugs) {
      while (jugs[i] <= limit * jug) i++;
      count += i;
      if (i > 0 && jugs[i - 1] * large > small * jug) { small = jugs[i - 1]; large = jug; }
    }
    return [count, small, large];
  };
  let lo = 0, hi = 1;
  while (hi - lo > 1e-13) { const g = (lo + hi) / 2; if (walk(g)[0] >= back) hi = g; else lo = g; }
  const [, small, large] = walk(hi), d = gcd(small, large);
  return [small / d, large / d];
}
`,
    },
    {
      name: 'Compares products in 32 bits',
      js: `
function fillLevel(jugs, k) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const walk = (limit) => {
    let count = 0, i = 0, small = 0, large = 1;
    for (const jug of jugs) {
      while (jugs[i] <= limit * jug) i++;
      count += i;
      if (i > 0 && Math.imul(jugs[i - 1], large) > Math.imul(small, jug)) { small = jugs[i - 1]; large = jug; }
    }
    return [count, small, large];
  };
  let lo = 0, hi = 1;
  while (hi - lo > 1e-13) { const g = (lo + hi) / 2; if (walk(g)[0] >= k) hi = g; else lo = g; }
  const [, small, large] = walk(hi), d = gcd(small, large);
  return [small / d, large / d];
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the last pair of the walk', text: 'The walk ends at the largest jug, but the highest level below the line can belong to any jug. Compare each new pair with the best one so far.', wrong: 'Keeps the last pair of the walk', shows: { jugs: [12, 18, 20, 30, 50], k: 8 } },
    { title: 'Counting equal levels once', text: '3 into 12, 6 into 24 and 12 into 48 all fill a quarter. In the order they are three levels, so what comes after them moves three places on.', wrong: 'Counts equal levels once', shows: { jugs: [3, 6, 12, 24, 48], k: 5 } },
    { title: 'Forgetting the lowest terms', text: 'Two jugs of 14 and 35 have the right level, but 2/5 is asked for. Divide both by their greatest common divisor at the end.', wrong: 'Gives the two jugs as they stand', shows: { jugs: [14, 21, 35, 40], k: 2 } },
    { title: 'Stopping the halving too early', text: 'With sizes near a million two levels can agree in eleven decimals. 20 rounds settle six decimals only, and then several levels are still between the two ends.', wrong: 'Halves only 20 times', shows: { jugs: [9996, 9997, 9998, 9999], k: 4 } },
    { title: 'Waiting for a count of exactly k', text: 'If several pairs have the same level, the count jumps over k and never equals it. A loop that waits for that runs for ever. Ask for at least k, and end by the distance of the two ends.' },
  ],
  questions: [
    { q: 'Why does the place among the smaller jugs never go back?', a: 'A larger jug gets less full from the same smaller one. So whatever stayed below the line before does so again, and the next smaller jugs may join.' },
    { q: 'Are decimals not dangerous here?', a: 'They only draw the line. Two different levels are at least a millionth of a millionth apart, and a double is about ten thousand times finer. What is returned comes from whole numbers.' },
    { q: 'Could the search stop earlier?', a: 'Yes, as soon as the count is exactly k: then the highest pair below the line is the answer. With equal levels that may never happen, so the other end of the loop stays necessary.' },
    { q: 'And without any decimals?', a: 'Pick one of the pairs that are still possible as the line, by chance, and compare crosswise only. After about 40 rounds on average one pair is left. Every number stays whole.' },
    { q: 'What if the jugs are not in order?', a: 'Sort them first. For 20,000 jugs that is nothing compared to the 44 walks.' },
  ],
  related: ['k-th-smallest-pair-difference', 'k-th-number-of-the-times-table', 'k-th-smallest-in-a-sorted-grid', 'cube-root-with-six-decimals'],
}
