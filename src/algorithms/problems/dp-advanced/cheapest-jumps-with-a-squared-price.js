const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const square = (x) => x * x
const priceOf = (h, fee, path) => path.slice(1).reduce((sum, hut, i) => sum + square(h[hut] - h[path[i]]) + fee, 0)
// Every way up as a list of huts, in the order in which the first approach finds them
const paths = (n) => { const out = [], go = (path) => { const at = path.at(-1); if (at === n - 1) out.push(path); else for (let next = at + 1; next < n; next++) go([...path, next]) }; go([0]); return out }
const bestOf = (h, fee) => { const best = [0], from = [null]; for (let i = 1; i < h.length; i++) { const all = range(0, i).map((j) => best[j] + square(h[i] - h[j]) + fee); best[i] = Math.min(...all); from[i] = all.indexOf(best[i]) } return { best, from } }
const wayTo = (from, i) => { const path = []; for (let at = i; at !== null && at !== undefined; at = from[at]) path.unshift(at); return path }
const sumOf = (h, fee, path) => path.slice(1).map((hut, i) => `${square(h[hut] - h[path[i]]) + fee}`).join(' + ')

export default {
  rank: 531,
  title: 'Cheapest jumps with a squared price',
  known: ['convex hull trick', 'lower envelope'],
  also: ['frog 3', 'dynamic programming with lines', 'cht'],
  level: 'very hard',
  sections: ['dp-sequences', 'geometry'],
  tags: ['dynamic programming', 'hull trick', 'queue', 'geometry'],
  topics: ['convex-hull'],
  about: 'Climb from hut to hut. Twice the height costs four times the effort, but each stage has a fixed fee as well. Where do you stop?',

  task: [
    'On a mountain there are huts, each higher than the one before. `heights` lists their heights in metres. You start at the first hut and want to get to the last one. On the way you may stop at any huts or go past them.',
    'A stage that goes up by d metres costs d · d points of effort. Packing and unpacking costs `fee` points more for each stage. Return the smallest number of points for the whole climb.',
  ],
  call: {
    name: 'cheapestClimb',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the huts, rising', min: 0, max: 1000000, least: 1, upTo: 30000, most: 7 },
      fee: { type: 'int', label: 'Fee for each stage', min: 0, max: 1000000000 },
    },
    gives: 'long',
    valid: ({ heights }) => (heights.every((h, i) => !i || h > heights[i - 1]) ? null : 'The heights have to rise from hut to hut.'),
  },
  examples: [
    { in: { heights: [0, 1, 4, 5, 10, 14], fee: 20 }, out: 126, why: 'Go to 5, then to 10, then to 14: 25 + 20, 25 + 20 and 16 + 20 points.' },
    { in: { heights: [2, 3, 7, 9], fee: 0 }, out: 21, why: 'Without a fee every stop helps: 1 + 16 + 4.' },
    { in: { heights: [1, 3, 4, 6], fee: 50 }, out: 75, why: 'The fee is so high that one stage is best: 5 · 5 + 50.' },
    { in: { heights: [8], fee: 7 }, out: 0, why: 'You are at the last hut already.' },
  ],
  limits: [
    { is: '1 to 30,000 huts', so: 'All pairs of huts are 450 million. That just works, but there is a way with one pass.' },
    { is: 'Heights from 0 to 1,000,000, each larger than the one before', so: 'A single square can have 13 digits, so 32 bits are not enough.' },
    { is: 'fee from 0 to 1,000,000,000' },
  ],
  hints: [
    'Think of the last stage. If it starts at hut j, what do you have to know about the climb up to j?',
    'Take two starts, a lower hut and a higher one. For which later huts is the higher one the better start? Can the lower one ever get better again?',
    'Work out from which height on a hut is a better start than the one before it. What if a newer hut is better even earlier?',
  ],
  asks: {
    views: { climb: { type: 'grid', label: 'huts, and what the stage to them costs' } },
    *steps({ heights: h, fee }) {
      const { from, best } = bestOf(h, fee), n = h.length
      const draw = (say, path, tone = 'pair') => ({ say, climb: { rows: [h, h.map((_, i) => { const at = path.indexOf(i); return at > 0 ? square(h[i] - h[path[at - 1]]) + fee : '' })], left: ['height', 'stage'], tone: { [tone]: path.flatMap((i, k) => (k ? [[0, i], [1, i]] : [[0, i]])) } } })
      yield draw(`${n} huts, each higher than the one before. You start at height ${h[0]} and want to get to ${h.at(-1)}.`, [0])
      yield draw(`A stage from 0 to 4 goes up by 4 metres: 4 · 4 = 16 points, and ${fee} for the fee. That is ${16 + fee}.`, [0, 2])
      yield draw(`From 0 to 10 are 10 metres. That is 100 and ${fee}. The way is two and a half times as long, but the effort is more than six times as large.`, [0, 4], 'bad')
      const way = wayTo(from, n - 1)
      yield draw(`This is the cheapest way up: ${sumOf(h, fee, way)} = ${best.at(-1)}. Return ${best.at(-1)}, only the number.`, way, 'good')
    },
  },
  hidden: [
    { name: 'Two huts', in: { heights: [3, 5], fee: 4 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Equal distances', in: { heights: [0, 5, 10, 15, 20, 25], fee: 60 }, breaks: 'Code that stops at every hut.', catches: ['Stops at every hut'] },
    { name: 'One hut that nobody should use', in: { heights: [0, 10, 11, 20], fee: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Distances that grow', in: { heights: [1, 2, 4, 8, 16, 32, 64], fee: 30 }, breaks: 'Code that never crosses out a start that is passed.', catches: ['Stops at every hut', 'Looks only at the two huts below', 'Never crosses out a start that is passed'] },
    { name: 'Distances that shrink', in: { heights: [0, 32, 48, 56, 60, 62, 63], fee: 40 }, breaks: 'Code that always takes the stage with the fewest points per metre.', catches: ['Stops at every hut', 'Always takes the stage with the fewest points per metre', 'Looks only at the two huts below'] },
    { name: 'Two groups far apart', in: { heights: [0, 1, 2, 3, 500, 501, 502, 503], fee: 100 }, breaks: 'Code that looks only at the two huts below.', catches: ['Stops at every hut', 'Looks only at the two huts below'] },
    { name: 'The highest mountain', in: { heights: [0, 1000000], fee: 1000000000 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Sixteen huts', in: { heights: [2, 3, 5, 9, 11, 12, 17, 20, 21, 26, 30, 31, 33, 38, 40, 47], fee: 25 }, breaks: 'Code that never crosses out a start that is passed, or that always takes the stage with the fewest points per metre.', catches: ['Stops at every hut', 'Always takes the stage with the fewest points per metre', 'Looks only at the two huts below', 'Never crosses out a start that is passed'] },
    { name: 'Starts far above the ground', in: { heights: [900, 903, 904, 908, 909, 915], fee: 12 }, breaks: 'Code that stops at every hut, or that always takes the stage with the fewest points per metre.', catches: ['Stops at every hut', 'Always takes the stage with the fewest points per metre'] },
    { name: 'Random, size 30,000', size: 30000, make: 'random', breaks: 'Ways that are right but too slow. “Try every set of stops” and “Best price for each hut” run out of time here in some languages.', catches: ['every-set-of-stops', 'best-price-for-each-hut: python', 'Stops at every hut', 'Always takes the stage with the fewest points per metre', 'Looks only at the two huts below', 'Never crosses out a start that is passed'], near: ['best-price-for-each-hut: js, java, cpp'] },
    { name: 'Hardest, size 30,000', size: 30000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every set of stops” and “Best price for each hut” run out of time here in some languages.', catches: ['every-set-of-stops', 'best-price-for-each-hut: python', 'Stops at every hut', 'Always takes the stage with the fewest points per metre', 'Looks only at the two huts below', 'Never crosses out a start that is passed'], near: ['best-price-for-each-hut: js, java, cpp'] },
  ],
  random: (r, n) => {
    const size = n ?? r.int(2, 7), gap = n ? Math.floor(1000000 / n) : r.pick([4, 9]), heights = [r.int(0, 5)]
    while (heights.length < size) heights.push(heights.at(-1) + r.int(1, gap))
    return { heights, fee: n ? r.int(1000, 1000000) : r.int(0, 60) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => 3 * i + (i * i) % 3), fee: n * 40 }),

  approaches: [
    {
      id: 'every-set-of-stops',
      name: 'Try every set of stops',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each hut between the first and the last is a stop or not. That is 2 · 2 · 2 and so on, 2ⁿ⁻² ways. With 30 huts there are already 268 million.',
      idea: [
        'Two short ways to an answer come to mind: always go to the next hut, or go up in one stage. The first pays many fees, the second a huge square. In the example they cost 152 and 216, and the best is 126.',
        'So try everything. From a hut go to each higher one in turn, ask the same question there, and keep the smallest total.',
      ],
      right: 'A climb is fixed by the huts where you stop. The first stage goes to one of the higher huts, and all of them are tried. What follows is the same question with fewer huts, down to the last hut, where nothing is left to pay.',
      use: 'For a handful of huts, and to check a faster way. From the same hut the rest of the climb is worked out again and again.',
      views: { climb: { type: 'grid', label: 'huts, and what the stage to them costs' } },
      *steps({ heights: h, fee }) {
        const n = h.length
        let best = Infinity
        const draw = (at, say, path, tone) => ({ at, say, vars: { 'best so far': best === Infinity ? '-' : best }, climb: { rows: [h, h.map((_, i) => { const k = path.indexOf(i); return k > 0 ? square(h[i] - h[path[k - 1]]) + fee : '' })], left: ['height', 'stage'], tone: { [tone]: path.flatMap((i, k) => (k ? [[0, i], [1, i]] : [[0, i]])) } } })
        if (n === 1) { yield draw('top', 'The first hut is the last one. Nothing to pay.', [0], 'good'); return 0 }
        const list = paths(n)
        for (const [k, path] of list.entries()) {
          const price = priceOf(h, fee, path), better = price < best, stops = path.slice(1).map((i) => h[i])
          if (better) best = price
          const lead = k === 0 ? 'Stop at every hut' : k === list.length - 1 ? 'All in one stage' : `By ${stops.length > 1 ? spoken(stops) : stops[0]}`
          yield draw(['top', 'stage'], `${lead}: ${path.length > 2 && path.length < 6 ? `${sumOf(h, fee, path)} = ` : ''}${price}. ${k === 0 ? 'That is the first price.' : better ? 'This is the best so far.' : `Not better than ${best}.`}`, path, better ? 'good' : 'kept')
        }
        const way = list.find((p) => priceOf(h, fee, p) === best)
        yield draw('end', `All ${list.length > 1 ? `${list.length} ways are` : 'is'} tried. The cheapest climb costs ${best}.`, way, 'good')
        return best
      },
      code: {
        python: `
def cheapest_climb(heights, fee):
    last = len(heights) - 1

    def climb(hut):
        if hut == last:
            return 0                             #@ top
        best = float("inf")
        for higher in range(hut + 1, last + 1):
            stage = (heights[higher] - heights[hut]) ** 2 + fee
            best = min(best, stage + climb(higher))   #@ stage
        return best

    return climb(0)                              #@ end
`,
        js: `
function cheapestClimb(heights, fee) {
  const last = heights.length - 1;

  function climb(hut) {
    if (hut === last) return 0;                  //@ top
    let best = Infinity;
    for (let higher = hut + 1; higher <= last; higher++) {
      const stage = (heights[higher] - heights[hut]) ** 2 + fee;
      best = Math.min(best, stage + climb(higher));   //@ stage
    }
    return best;
  }

  return climb(0);                               //@ end
}
`,
        java: `
class Solution {
  static long cheapestClimb(int[] heights, int fee) {
    return climb(heights, fee, 0);               //@ end
  }

  static long climb(int[] heights, int fee, int hut) {
    if (hut == heights.length - 1) return 0;     //@ top
    long best = Long.MAX_VALUE;
    for (int higher = hut + 1; higher < heights.length; higher++) {
      long up = heights[higher] - heights[hut];
      best = Math.min(best, up * up + fee + climb(heights, fee, higher));   //@ stage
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

long long climb(const vector<int>& heights, int fee, int hut) {
  if (hut + 1 == (int) heights.size()) return 0;   //@ top
  long long best = LLONG_MAX;
  for (int higher = hut + 1; higher < (int) heights.size(); higher++) {
    long long up = heights[higher] - heights[hut];
    best = min(best, up * up + fee + climb(heights, fee, higher));   //@ stage
  }
  return best;
}

long long cheapestClimb(vector<int>& heights, int fee) {
  return climb(heights, fee, 0);                 //@ end
}
`,
      },
    },
    {
      id: 'best-price-for-each-hut',
      name: 'Best price for each hut',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each hut all lower ones are tried as the start of the last stage. That makes n · (n − 1) / 2 sums. For 30,000 huts these are 450 million.',
      idea: [
        'Go through the huts from the bottom and write down for each one what the cheapest climb up to it costs. For the first hut that is 0.',
        'The last stage to a hut starts at one of the lower ones. The climb to that start is known already, at its best price. So add the stage and the fee to it, and keep the smallest sum.',
      ],
      right: 'What a stage costs depends only on its two ends, not on how you came to its start. So a climb that is best up to hut i is also best up to the start of its last stage. If it were not, you could replace that part by a cheaper one.',
      use: 'This is the usual first step, and up to some thousand huts it is enough. It works for every price of a stage, not only for squares. For large n you have to use what is special about squares.',
      views: { huts: { type: 'grid', label: 'via: the price with the last stage from there' } },
      *steps({ heights: h, fee }) {
        const { best, from } = bestOf(h, fee), n = h.length, shown = Array(n).fill('')
        const left = ['height', 'best', 'via']
        const draw = (at, say, i, j, sums) => ({ at, say, vars: { height: h[i] }, huts: { rows: [h, [...shown], h.map((_, k) => sums[k] ?? '')], left, tone: { now: [[0, i]], good: [[1, i], ...(j === null ? [] : [[2, j]])], pair: j === null ? [] : [[0, j], [1, j]], kept: range(0, sums.length).filter((k) => k !== j).map((k) => [2, k]) } } })
        shown[0] = 0
        yield draw('start', `You are at height ${h[0]} already. That costs 0.`, 0, null, [])
        for (let i = 1; i < n; i++) {
          const sums = range(0, i).map((j) => best[j] + square(h[i] - h[j]) + fee), j = from[i], up = h[i] - h[j]
          shown[i] = best[i]
          yield draw(['try', 'keep'], i === 1 ? `To ${h[1]} there is only one start: 0 for the way so far, ${up} · ${up} and the fee ${fee}. That is ${best[1]}.` : `To ${h[i]} from each lower hut: ${i > 3 ? 'the smallest sum' : spoken(sums)}${i > 3 ? ` is ${best[i]}` : `. ${best[i]} is the smallest`}, from ${h[j]}: ${best[j]} + ${up} · ${up} + ${fee}.`, i, j, sums)
        }
        const way = wayTo(from, n - 1)
        yield { at: 'end', say: `The last hut costs ${best[n - 1]}. The way there leads over ${way.length > 1 ? spoken(way.slice(1).map((i) => h[i])) : 'no other hut'}.`, vars: { height: h[n - 1] }, huts: { rows: [h, [...shown], Array(n).fill('')], left, tone: { good: way.flatMap((i) => [[0, i], [1, i]]) } } }
        return best[n - 1]
      },
      code: {
        python: `
def cheapest_climb(heights, fee):
    best = [0] * len(heights)                    #@ start
    for i in range(1, len(heights)):
        best[i] = min(                           #@ keep
            best[j] + (heights[i] - heights[j]) ** 2 + fee   #@ try
            for j in range(i)
        )
    return best[-1]                              #@ end
`,
        js: `
function cheapestClimb(heights, fee) {
  const best = Array(heights.length).fill(0);    //@ start
  for (let i = 1; i < heights.length; i++) {
    let low = Infinity;
    for (let j = 0; j < i; j++) {
      const up = heights[i] - heights[j];
      low = Math.min(low, best[j] + up * up + fee);   //@ try
    }
    best[i] = low;                               //@ keep
  }
  return best.at(-1);                            //@ end
}
`,
        java: `
class Solution {
  static long cheapestClimb(int[] heights, int fee) {
    long[] best = new long[heights.length];      //@ start
    for (int i = 1; i < heights.length; i++) {
      long low = Long.MAX_VALUE;
      for (int j = 0; j < i; j++) {
        long up = heights[i] - heights[j];
        low = Math.min(low, best[j] + up * up + fee);   //@ try
      }
      best[i] = low;                             //@ keep
    }
    return best[heights.length - 1];             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestClimb(vector<int>& heights, int fee) {
  vector<long long> best(heights.size(), 0);     //@ start
  for (int i = 1; i < (int) heights.size(); i++) {
    long long low = LLONG_MAX;
    for (int j = 0; j < i; j++) {
      long long up = heights[i] - heights[j];
      low = min(low, best[j] + up * up + fee);   //@ try
    }
    best[i] = low;                               //@ keep
  }
  return best.back();                            //@ end
}
`,
      },
    },
    {
      id: 'who-takes-over-when',
      name: 'Note from which height a hut takes over',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each hut is added to the list of starts once and crossed out at most once. The first start only moves forward. For 30,000 huts that is about 100,000 small steps instead of 450 million.',
      idea: [
        'Take two starts, a lower hut and a higher one. The higher one has cost more to get to, but its stages are shorter. The further up you want to go, the more a shorter stage saves. So there is one height from which on the higher hut is the better start, and it stays better for good.',
        'Keep a list of starts, each with the height from which it takes over from the one before. For the next hut look only at the front: as long as the next start has taken over, drop the first. The first of the list is the best start.',
        'A new hut goes to the end. If it takes over before the last one in the list gets its turn, that one is never the best start. Cross it out and compare with the one before it.',
      ],
      right: [
        'With starts a and b, b higher by g metres, one metre more to climb makes the stage from a dearer by 2 · g more than the one from b. So the lead of b only grows, and there is a single height at which it takes over. To find it, take for both starts the price so far plus the height times itself. The difference divided by 2 · g, rounded up, is that height.',
        'A hut in the list is the best start from the height at which it takes over up to the height at which the next one does. If that stretch is empty, no later hut needs it. As the huts rise, nobody goes back to an earlier stretch, so what was dropped at the front is never missed.',
      ],
      use: 'Whenever the price is a square of a distance plus something that belongs to each end. Then every start is a straight line, and you walk along the lower edge of all lines. If the places come in no order, find the stretch with binary search.',
      views: { huts: { type: 'grid', label: 'cheapest way to each hut' }, duel: { type: 'grid', label: 'price at the higher huts from two starts' }, parts: { type: 'intervals', label: 'which start is best for which heights' } },
      *steps({ heights: h, fee }) {
        const { best } = bestOf(h, fee), n = h.length, shown = Array(n).fill(''), since = [0], top = h.at(-1)
        let starts = [0], first = 0
        const from = (j, i) => best[j] + square(h[i] - h[j]) + fee
        const bars = (list, tone = {}) => ({ bars: list.map((j, k) => { const a = Math.min(since[j], top), b = k + 1 < list.length ? Math.min(top, Math.max(a, since[list[k + 1]] - 1)) : top; return [Math.max(h[0], a), Math.max(h[0], a, b), `${h[j]}`] }), row: range(0, list.length), at: tone.at ?? {}, tone: Object.fromEntries(Object.entries(tone).filter(([k]) => k !== 'at').map(([k, js]) => [k, js.map((j) => list.indexOf(j)).filter((x) => x >= 0)])) })
        const table = (tone) => ({ rows: [h, [...shown]], left: ['height', 'best'], tone })
        const none = { rows: [Array(Math.max(1, n - 1)).fill(''), Array(Math.max(1, n - 1)).fill('')], left: ['from', 'from'] }
        const duel = (a, b, i) => { const later = range(i + 1, n); return { rows: [a, b].map((j) => later.map((k) => from(j, k))), top: later.map((k) => h[k]), left: [`from ${h[a]}`, `from ${h[b]}`], tone: { good: later.map((k, c) => [from(b, k) <= from(a, k) ? 1 : 0, c]) } } }
        shown[0] = 0
        yield { at: 'start', say: `You begin at ${h[0]}. So far this is the only start, for all heights.`, vars: { height: h[0] }, huts: table({ good: [[0, 0], [1, 0]] }), duel: none, parts: bars(starts, { good: [0] }) }
        for (let i = 1; i < n; i++) {
          const before = first
          while (first + 1 < starts.length && since[starts[first + 1]] <= h[i]) first++
          const j = starts[first], up = h[i] - h[j], gone = starts.slice(before, first)
          shown[i] = best[i]
          yield { at: first > before ? ['move', 'arrive'] : 'arrive', say: `${gone.length ? `At ${h[i]} the start ${h[j]} has taken over. ${gone.length > 1 ? `${spoken(gone.map((g) => h[g]))} are` : `${h[gone[0]]} is`} not needed any more. ` : `At ${h[i]} the best start is ${h[j]}. `}${best[j]} + ${up} · ${up} + ${fee} = ${best[i]}.`, vars: { height: h[i] }, huts: table({ now: [[0, i]], good: [[1, i]], pair: [[0, j], [1, j]] }), parts: bars(starts, { good: [j], gone: starts.slice(0, first), at: { height: h[i] } }) }
          starts = starts.slice(first); first = 0
          if (i === n - 1) break
          while (starts.length) {
            const last = starts.at(-1), more = best[i] + square(h[i]) - best[last] - square(h[last]), when = Math.ceil(more / (2 * (h[i] - h[last])))
            const lead = `From which height on is ${h[i]} at least as good a start as ${h[last]}? From ${when} on${when > top ? ', above the last hut' : ''}.`
            const enough = when > since[last]
            if (enough) since[i] = when
            const list = enough ? [...starts, i] : starts
            yield { at: enough ? ['since', 'add'] : ['since', 'drop'], say: enough ? `${lead} Write it behind ${h[last]}.` : `${lead} But ${h[last]} takes over only at ${since[last]}, so it never gets its turn. Cross it out.`, vars: { height: h[i] }, huts: table({ now: [[0, i]], pair: [[0, last]] }), duel: duel(last, i, i), parts: bars(list, enough ? { good: [i], pair: [last] } : { bad: [last] }) }
            if (enough) break
            since[i] = when
            starts = starts.slice(0, -1)
          }
          if (!starts.length) yield { at: 'add', say: `No older start is left. From now on ${h[i]} is the only one.`, vars: { height: h[i] }, parts: bars([i], { good: [i] }) }
          starts = [...starts, i]
        }
        yield { at: 'end', say: `The last hut is reached. The cheapest climb costs ${best[n - 1]}.`, vars: { height: top }, huts: table({ good: [[0, n - 1], [1, n - 1]] }) }
        return best[n - 1]
      },
      code: {
        python: `
def cheapest_climb(heights, fee):
    best = [0] * len(heights)
    since = [0] * len(heights)
    starts, first = [0], 0                       #@ start

    def takes_over(low, high):
        more = best[high] + heights[high] ** 2 - best[low] - heights[low] ** 2
        each = 2 * (heights[high] - heights[low])
        return (more + each - 1) // each

    for i in range(1, len(heights)):
        while first + 1 < len(starts) and since[starts[first + 1]] <= heights[i]:
            first += 1                           #@ move
        j = starts[first]
        best[i] = best[j] + (heights[i] - heights[j]) ** 2 + fee   #@ arrive
        while len(starts) > first:
            since[i] = takes_over(starts[-1], i)   #@ since
            if since[i] > since[starts[-1]]:
                break
            starts.pop()                         #@ drop
        starts.append(i)                         #@ add
    return best[-1]                              #@ end
`,
        js: `
function cheapestClimb(heights, fee) {
  const best = Array(heights.length).fill(0), since = Array(heights.length).fill(0);
  const starts = [0];                            //@ start
  let first = 0;

  function takesOver(low, high) {
    const more = best[high] + heights[high] ** 2 - best[low] - heights[low] ** 2;
    return Math.ceil(more / (2 * (heights[high] - heights[low])));
  }

  for (let i = 1; i < heights.length; i++) {
    while (first + 1 < starts.length && since[starts[first + 1]] <= heights[i]) {
      first++;                                   //@ move
    }
    const j = starts[first];
    best[i] = best[j] + (heights[i] - heights[j]) ** 2 + fee;   //@ arrive
    while (starts.length > first) {
      since[i] = takesOver(starts.at(-1), i);    //@ since
      if (since[i] > since[starts.at(-1)]) break;
      starts.pop();                              //@ drop
    }
    starts.push(i);                              //@ add
  }
  return best.at(-1);                            //@ end
}
`,
        java: `
class Solution {
  static long cheapestClimb(int[] heights, int fee) {
    int n = heights.length, first = 0, end = 1;
    long[] best = new long[n], since = new long[n];
    int[] starts = new int[n];                   //@ start
    for (int i = 1; i < n; i++) {
      while (first + 1 < end && since[starts[first + 1]] <= heights[i]) {
        first++;                                 //@ move
      }
      long up = heights[i] - heights[starts[first]];
      best[i] = best[starts[first]] + up * up + fee;   //@ arrive
      while (end > first) {
        since[i] = takesOver(heights, best, starts[end - 1], i);   //@ since
        if (since[i] > since[starts[end - 1]]) break;
        end--;                                   //@ drop
      }
      starts[end++] = i;                         //@ add
    }
    return best[n - 1];                          //@ end
  }

  static long takesOver(int[] heights, long[] best, int low, int high) {
    long a = heights[low], b = heights[high];
    long more = best[high] + b * b - best[low] - a * a, each = 2 * (b - a);
    return (more + each - 1) / each;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long takesOver(vector<int>& heights, vector<long long>& best, int low, int high) {
  long long a = heights[low], b = heights[high];
  long long more = best[high] + b * b - best[low] - a * a, each = 2 * (b - a);
  return (more + each - 1) / each;
}

long long cheapestClimb(vector<int>& heights, int fee) {
  int n = heights.size(), first = 0;
  vector<long long> best(n, 0), since(n, 0);
  vector<int> starts = {0};                      //@ start
  for (int i = 1; i < n; i++) {
    while (first + 1 < (int) starts.size() && since[starts[first + 1]] <= heights[i]) {
      first++;                                   //@ move
    }
    long long up = heights[i] - heights[starts[first]];
    best[i] = best[starts[first]] + up * up + fee;   //@ arrive
    while ((int) starts.size() > first) {
      since[i] = takesOver(heights, best, starts.back(), i);   //@ since
      if (since[i] > since[starts.back()]) break;
      starts.pop_back();                         //@ drop
    }
    starts.push_back(i);                         //@ add
  }
  return best.back();                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at every hut',
      js: `
function cheapestClimb(heights, fee) {
  let sum = 0;
  for (let i = 1; i < heights.length; i++) sum += (heights[i] - heights[i - 1]) ** 2 + fee;
  return sum;
}
`,
    },
    {
      name: 'Always takes the stage with the fewest points per metre',
      js: `
function cheapestClimb(heights, fee) {
  let at = 0, sum = 0;
  while (at < heights.length - 1) {
    let next = at + 1;
    const price = (to) => (heights[to] - heights[at]) ** 2 + fee;
    for (let to = at + 2; to < heights.length; to++) {
      if (price(to) / (heights[to] - heights[at]) < price(next) / (heights[next] - heights[at])) next = to;
      else if (heights[to] - heights[at] > 40000) break;
    }
    sum += price(next);
    at = next;
  }
  return sum;
}
`,
    },
    {
      name: 'Looks only at the two huts below',
      js: `
function cheapestClimb(heights, fee) {
  const best = [0];
  for (let i = 1; i < heights.length; i++) {
    best[i] = best[i - 1] + (heights[i] - heights[i - 1]) ** 2 + fee;
    if (i > 1) best[i] = Math.min(best[i], best[i - 2] + (heights[i] - heights[i - 2]) ** 2 + fee);
  }
  return best.at(-1);
}
`,
    },
    {
      name: 'Never crosses out a start that is passed',
      js: `
function cheapestClimb(heights, fee) {
  const best = [0], since = [0], base = (i) => best[i] + heights[i] ** 2;
  let first = 0;
  for (let i = 1; i < heights.length; i++) {
    while (first + 1 < i && since[first + 1] <= heights[i]) first++;
    best[i] = best[first] + (heights[i] - heights[first]) ** 2 + fee;
    since[i] = Math.ceil((base(i) - base(i - 1)) / (2 * (heights[i] - heights[i - 1])));
  }
  return best.at(-1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Always going to the next hut', text: 'Short stages have small squares, but each one costs the fee. From 0 to 1 the climb itself costs 1 point, and the fee 10 more.', wrong: 'Stops at every hut', shows: { heights: [0, 1, 2], fee: 10 } },
    { title: 'Taking the best stage from where you are', text: 'The stage with the fewest points per metre may leave a rest that fits badly. Here it goes to 4, and the last 2 metres cost 24 more. Straight to 6 is cheaper.', wrong: 'Always takes the stage with the fewest points per metre', shows: { heights: [0, 1, 4, 6], fee: 20 } },
    { title: 'Looking back only a little', text: 'With close huts and a high fee the best start can be many huts below. In the staircase with one or two steps two values are enough, here they are not.', wrong: 'Looks only at the two huts below', shows: { heights: [0, 1, 2, 3], fee: 30 } },
    { title: 'Keeping starts that never get a turn', text: 'If hut 1 takes over only at 11, but hut 4 passes it at 5, then hut 1 stands in the way: at height 10 the search still stops at it and does not see hut 4 behind it. It has to go.', wrong: 'Never crosses out a start that is passed', shows: { heights: [0, 1, 4, 5, 10, 14], fee: 20 } },
    { title: 'Squares in 32 bits', text: 'A stage over 1,000,000 metres costs 1,000,000,000,000 points. In Java and C++ make the difference a 64-bit number before you multiply, not after.' },
  ],
  questions: [
    { q: 'What does this have to do with straight lines?', a: 'The price at height x from a start at height h is best + (x − h)² + fee. Multiplied out, x² and the fee are the same for every start. What is left, best + h² − 2 · h · x, is a straight line in x. The best start for each x lies on the lower edge of all these lines.' },
    { q: 'Why is it called a hull?', a: 'The lower edge of many lines bends only in one direction, like the outer edge of a set of points. The same test decides in both cases whether the middle one of three is needed.' },
    { q: 'What if the heights do not rise?', a: 'Then the places x come in any order and you may not drop starts at the front. Keep the edge in a tree of lines instead and ask for each x. That costs O(n log n).' },
    { q: 'How far apart should the stops be?', a: 'If huts stood everywhere, a stage of d metres would cost d + fee / d points per metre. That is smallest when d · d is the fee. With a fee of 20 this is about 4.5 metres, and the best way here has stages of 5, 5 and 4.' },
    { q: 'How do I get the huts themselves?', a: 'Keep for each hut the start its best price came from. From the last hut follow these notes down to the first one, then turn the list around.' },
  ],
  related: ['shortest-round-trip-through-all-towns', 'merge-neighbouring-piles', 'ways-to-climb-the-stairs'],
}
