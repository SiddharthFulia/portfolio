const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const gcd = (a, b) => { a = Math.abs(a); while (b) [a, b] = [b, a % b]; return a }
const signed = (x) => String(x).replace('-', '−')
const frac = (p, q) => { const g = gcd(p, q); return q / g === 1 ? signed(p / g) : `${signed(p / g)}/${q / g}` }
const worstOf = (first, second, p, q) => first.reduce((w, a, j) => Math.min(w, a * p + second[j] * (q - p)), Infinity)
const finish = (first, second, p, q) => { const w = worstOf(first, second, p, q), g = gcd(p, q), h = gcd(w, q); return [p / g, q / g, w / h, q / h] }
const short = (x) => Number(x.toFixed(1))
// A line for each column: from its number in the second row (chance 0) to the one in the first row (chance 1, drawn at 10)
const roofOf = (first, second, tone = {}, dots = []) => {
  const points = first.flatMap((a, j) => [[0, second[j]], [10, a]]), marks = {}
  for (const [p, q, look] of dots) { points.push([short((10 * p) / q), short(worstOf(first, second, p, q) / q)]); (marks[look] ??= []).push(points.length - 1) }
  return { points, lines: first.map((_, j) => [2 * j, 2 * j + 1, Object.keys(tone).find((t) => tone[t].includes(j))]), tone: marks }
}
const tableOf = (first, second, tone = {}) => ({ rows: [[...first].map(signed), [...second].map(signed)], left: ['first', 'second'], top: first.map((_, j) => String(j)), tone: Object.fromEntries(Object.entries(tone).map(([t, js]) => [t, js.flatMap((j) => [[0, j], [1, j]])])) })
const VIEWS = { roof: { type: 'plane', label: 'chance in tenths, and the average' }, table: { type: 'grid', label: 'what he pays you, a column for each choice' } }
// Lines that are all lowest somewhere: each crossing is another fraction, from the smallest to the largest
const CHAIN = upTo(77).flatMap((d) => upTo(d + 1).map((a) => [a + 1, d + 2])).filter(([a, d]) => gcd(a, d) === 1)

export default {
  rank: 23043,
  title: 'Best mix of secret choices',
  known: ['2 × n matrix game', 'minimax theorem', 'mixed strategy'],
  also: ['optimal mixed strategy', 'zero-sum game', 'lower envelope of lines', 'convex hull trick', 'linear programming in two dimensions'],
  level: 'very hard',
  sections: ['geometry', 'dp-advanced'],
  parts: { games: 'score-and-chance' },
  tags: ['game theory', 'geometry', 'hull trick', 'probability', 'sorting'],
  topics: ['convex-hull', 'sorting'],
  about: 'You secretly choose a row of numbers, an old captain chooses a column. How often should you take the first row to win as much as possible?',

  task: [
    'You sit in a harbour inn with an old captain. Between you lies a table of numbers with the rows `first` and `second`. In each round you secretly choose a row and he a column. Then both show their choice, and he pays you the number at this place. If it is negative, you pay him.',
    'You let chance decide: with the chance p you take the first row, otherwise the second one. The captain knows p from many evenings, but never what comes next. So he always takes a column that is worst for you **on average**.',
    'Choose p so that your average is as high as possible, and the smallest such p if there are several. Return four whole numbers `[a, b, c, d]`: p is a / b and the average is c / d. Both fractions are in lowest terms, and b and d are positive. A whole number has the denominator 1.',
  ],
  call: {
    name: 'mix',
    takes: {
      first: { type: 'int[]', label: 'First row', min: -50000, max: 50000, least: 1, upTo: 100000, most: 5 },
      second: { type: 'int[]', label: 'Second row', min: -50000, max: 50000, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'long[]',
    valid: ({ first, second }) => (first.length !== second.length ? 'Both rows need equally many numbers.' : undefined),
  },
  examples: [
    { in: { first: [4, 0, 3], second: [-1, 2, 3] }, out: [3, 7, 8, 7], why: 'With p = 3/7 column 0 brings 4 · 3/7 − 1 · 4/7 = 8/7, and column 1 brings 0 · 3/7 + 2 · 4/7 = 8/7 too. With any other p one of these two columns brings less.' },
    { in: { first: [5, 2, 7], second: [-4, 2, 6] }, out: [2, 3, 2, 1], why: 'Column 1 always brings 2, so more is not possible. From p = 2/3 on column 0 brings at least 2 as well, and column 2 does so anyway. 2/3 is the smallest such chance.' },
    { in: { first: [1, 3], second: [4, 5] }, out: [0, 1, 4, 1], why: 'The second row is better in each column. So never take the first one, and the captain pays you 4 each time.' },
    { in: { first: [-3, 2], second: [1, -4] }, out: [1, 2, -1, 1], why: 'Here you lose on average whatever you do. With p = 1/2 it is only 1 in each round, with both columns.' },
  ],
  limits: [
    { is: '1 to 100,000 columns', so: 'Two columns fix the best chance. But there are five billion pairs of columns, so the right two have to be found without trying all.' },
    { is: 'Numbers from −50,000 to 50,000', met: ({ first, second }) => [...first, ...second].includes(-50000) && [...first, ...second].includes(50000), so: 'The answer is compared exactly, so calculate with whole numbers. Comparing two fractions multiplies up to about 2 · 10¹⁵, which needs 64 bits.' },
  ],
  hints: [
    'Take a single column. What does it bring on average if p is 0, if p is 1, and in between? Draw this over p for each column, all in one picture.',
    'Each column is a straight line, and the captain always takes the lowest one. So your average is the lower edge of all lines. What shape does it have, and where can its highest point lie?',
    'Sort the lines by how steep they are. On the lower edge the steepness only falls from left to right. So the highest point is where the last rising line meets the first one that does not rise, or at an end.',
  ],
  asks: {
    views: VIEWS,
    *steps({ first, second }) {
      const show = (say, tone, dots, marked = tone) => ({ say, roof: roofOf(first, second, tone, dots), table: tableOf(first, second, marked) })
      yield show('Three columns. You choose a row, and the captain chooses a column without knowing yours.', {}, [])
      yield show('Only the first row, so p = 1: the captain takes column 1, and you get 0 each time.', { now: [1] }, [[1, 1, 'bad']])
      yield show('Only the second row, so p = 0: he takes column 0, and you pay 1 each time.', { now: [0] }, [[0, 1, 'bad']])
      yield show('In between each column has a straight line over p. Here 10 tenths stand for p = 1.', { pair: [0, 1, 2] }, [])
      yield show('With p = 1/2 the columns bring 1.5, 1 and 3 on average. He takes column 1, and you get 1.', { now: [1] }, [[1, 2, 'now']])
      yield show('Where the lines of 0 and 1 cross, at p = 3/7, both bring 8/7. Left and right of it one of them is lower.', { good: [0, 1] }, [[3, 7, 'good']])
      yield show('So p = 3/7 with the average 8/7 is the best. Return [3, 7, 8, 7].', { good: [0, 1] }, [[3, 7, 'good']])
    },
  },
  hidden: [
    { name: 'A single column', in: { first: [5], second: [-2] }, breaks: 'Looking for a crossing where there is only one line. The first row is better, so p is 1.' },
    { name: 'The second row for ever', in: { first: [5, -1], second: [4, 1] }, breaks: 'Taking the crossing of the lines although it lies left of 0. A chance cannot be negative.', catches: ['Forgets that a chance ends at 0 and 1'] },
    { name: 'The first row for ever', in: { first: [-3, 4, 9], second: [-4, 6, 9] }, breaks: 'Taking a crossing that lies right of 1. The best you can do is to take the first row each time.', catches: ['Forgets that a chance ends at 0 and 1'] },
    { name: 'A flat top', in: { first: [7, 1, 0, 8], second: [-1, 1, 6, 0] }, breaks: 'Returning any place of the flat part. It reaches from 1/4 to 5/6 here, and the smallest chance is asked for.', catches: ['Takes the right end of a flat top'] },
    { name: 'Parallel lines', in: { first: [9, 5, 2, 0], second: [3, -1, 7, 5] }, breaks: 'Keeping the wrong one of two lines that are equally steep. Only the lower one matters.', catches: ['Keeps the higher of two parallel lines'] },
    { name: 'Three lines through one point', in: { first: [6, 3, 0, 4], second: [-2, 1, 4, 0] }, breaks: 'A division by zero or a wrong neighbour, because three columns are equal at p = 1/2.' },
    { name: 'The largest numbers', in: { first: [50000, -50000], second: [-50000, 49997] }, breaks: 'Searching the chance in steps. It is 99997/199997 here, very close to 1/2 but not equal to it.', catches: ['Tries the chances in hundredths'] },
    { name: 'Most columns, by chance', size: 100000, make: 'random', breaks: 'Trying the crossings of all pairs. Of five billion crossings only one is the answer.', catches: ['try-all-crossings', 'Tries the chances in hundredths'] },
    { name: 'Many lines on the lower edge', size: 100000, make: 'worst', breaks: 'Looking through all columns at each corner of the lower edge. It has more than 1,800 corners here.', catches: ['try-all-crossings', 'follow-the-lower-edge: python', 'Takes the better single row'], near: ['follow-the-lower-edge: js'] },
    { name: 'Two kinds of columns', size: 100000, make: (r, n) => { const up = r.list(n, () => r.int(0, 1)); return { first: up.map((u) => (u ? 40000 : 0) + r.int(0, 9999)), second: up.map((u) => (u ? 0 : 30000) + r.int(0, 9999)) } }, breaks: 'Comparing each rising line with each falling one. There are 50,000 of each kind.', catches: ['try-all-crossings', 'Takes the better single row'] },
  ],
  random: (r, n) => {
    const many = n || r.int(1, 5), top = n ? 50000 : r.pick([2, 4, 9])
    return { first: r.ints(many, -top, top), second: r.ints(many, -top, top) }
  },
  worst: (n) => {
    const corners = CHAIN.slice(0, Math.max(0, n - 1)).sort(([a, b], [c, d]) => a * d - c * b), first = [], second = []
    let rise = corners.reduce((x, [, d]) => x + d, 0), low = -50000
    for (const [a, d] of [...corners, [0, 0]]) { first.push(low + rise); second.push(low); low += a; rise -= d }
    for (let i = first.length; i < n; i++) { first.push(50000 - (i % 997)); second.push(50000 - ((i * 7) % 991)) }
    return { first, second }
  },

  approaches: [
    {
      id: 'try-all-crossings',
      name: 'Try the crossings of all pairs of lines',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the number of columns. Any two of them give a crossing, and for each crossing all columns are looked at to find the one that the captain would take.',
      idea: [
        'For a fixed p the column with the numbers a and b brings `a · p + b · (1 − p)`. Drawn over p that is a **straight line** from b at p = 0 to a at p = 1. The captain takes the lowest line, so your average is the lower edge of all lines.',
        'This edge is made of straight pieces. Its highest point can only be an end, so p = 0 or p = 1, or a place where two lines cross. So try both ends and all crossings between them.',
        'Write p as a fraction x / q. Then the average times q is the smallest `a · x + b · (q − x)`, a whole number. Two averages are compared by multiplying with the other denominator. If they are equal, the smaller chance wins.',
      ],
      right: 'On a straight piece without a crossing the average rises, falls or stays level, so it is never higher inside than at both of its ends. This holds for the smallest best chance too: to the left of it the edge is lower, so it is an end or a corner as well.',
      use: 'For up to some hundred columns, and as a check for the quick ways.',
      views: VIEWS,
      *steps({ first, second }) {
        const n = first.length, tries = [[0, 1, []], [1, 1, []]]
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { let x = second[j] - second[i], q = first[i] - second[i] - first[j] + second[j]; if (q < 0) { x = -x; q = -q } if (q && x >= 0 && x <= q) tries.push([x, q, [i, j]]) }
        yield { at: tries.length > 2 ? ['ends', 'tries'] : 'ends', say: `Both ends and ${tries.length - 2 === 1 ? 'one crossing' : `${tries.length - 2} crossings`} between 0 and 1 have to be tried.`, vars: {}, roof: roofOf(first, second, {}, tries.map(([x, q]) => [x, q, 'pair'])), table: tableOf(first, second) }
        let best
        for (const [x, q, from] of tries) {
          const low = worstOf(first, second, x, q), by = best ? low * best[1] - best[2] * q : 1, better = by > 0 || (by === 0 && x * best[1] < best[0] * q)
          if (better) best = [x, q, low]
          yield { at: better ? ['low', 'better'] : 'low', say: `${from.length ? `Columns ${from[0]} and ${from[1]} cross at p = ${frac(x, q)}.` : `The end p = ${x}.`} The lowest line is at ${frac(low, q)} there. ${better ? 'That is the best so far.' : by === 0 ? 'That is as good, but p is not smaller.' : 'That is not better.'}`, vars: {}, roof: roofOf(first, second, { now: from }, [[...best.slice(0, 2), 'good'], ...(better ? [] : [[x, q, 'bad']])]), table: tableOf(first, second, { now: from }) }
        }
        const out = finish(first, second, best[0], best[1])
        yield { at: 'end', say: `The best is p = ${frac(best[0], best[1])} with the average ${frac(best[2], best[1])}. Return [${out.map(signed).join(', ')}].`, vars: {}, roof: roofOf(first, second, {}, [[best[0], best[1], 'good']]), table: tableOf(first, second) }
        return out
      },
      code: {
        python: `
from math import gcd


def mix(first, second):
    columns = list(zip(first, second))
    tries = [(0, 1), (1, 1)]                         #@ ends
    for i, (a, b) in enumerate(columns):
        for c, d in columns[:i]:
            x, q = d - b, (a - b) - (c - d)
            if q < 0:
                x, q = -x, -q
            if q and 0 <= x <= q:
                tries.append((x, q))                 #@ tries
    best_x, best_q, best_low = 0, 1, None
    for x, q in tries:
        low = min(a * x + b * (q - x) for a, b in columns)   #@ low
        by = 1 if best_low is None else low * best_q - best_low * q
        if by > 0 or by == 0 and x * best_q < best_x * q:
            best_x, best_q, best_low = x, q, low     #@ better
    g, h = gcd(best_x, best_q), gcd(best_low, best_q)
    return [best_x // g, best_q // g, best_low // h, best_q // h]   #@ end
`,
        js: `
function gcd(a, b) {
  a = Math.abs(a);
  while (b) [a, b] = [b, a % b];
  return a;
}

function mix(first, second) {
  const n = first.length, tries = [[0, 1], [1, 1]];  //@ ends
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      let x = second[j] - second[i], q = first[i] - second[i] - first[j] + second[j];
      if (q < 0) { x = -x; q = -q; }
      if (q && x >= 0 && x <= q) tries.push([x, q]);   //@ tries
    }
  }
  let bestX = 0, bestQ = 1, bestLow = -Infinity;
  for (const [x, q] of tries) {
    let low = Infinity;
    for (let j = 0; j < n; j++) low = Math.min(low, first[j] * x + second[j] * (q - x));   //@ low
    const by = low * bestQ - bestLow * q;
    if (by > 0 || (by === 0 && x * bestQ < bestX * q)) {
      bestX = x;                                     //@ better
      bestQ = q;                                     //@ better
      bestLow = low;                                 //@ better
    }
  }
  const g = gcd(bestX, bestQ), h = gcd(bestLow, bestQ);
  return [bestX / g, bestQ / g, bestLow / h, bestQ / h];   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static long[] mix(int[] first, int[] second) {
    int n = first.length;
    List<long[]> tries = new ArrayList<>();
    tries.add(new long[] {0, 1});                    //@ ends
    tries.add(new long[] {1, 1});                    //@ ends
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < i; j++) {
        long x = second[j] - second[i], q = first[i] - second[i] - first[j] + second[j];
        if (q < 0) { x = -x; q = -q; }
        if (q > 0 && x >= 0 && x <= q) tries.add(new long[] {x, q});   //@ tries
      }
    }
    long bestX = 0, bestQ = 1, bestLow = 0;
    boolean any = false;
    for (long[] t : tries) {
      long x = t[0], q = t[1], low = Long.MAX_VALUE;
      for (int j = 0; j < n; j++) low = Math.min(low, first[j] * x + second[j] * (q - x));   //@ low
      long by = any ? low * bestQ - bestLow * q : 1;
      if (by > 0 || (by == 0 && x * bestQ < bestX * q)) {
        bestX = x;                                   //@ better
        bestQ = q;                                   //@ better
        bestLow = low;                               //@ better
        any = true;
      }
    }
    long g = gcd(bestX, bestQ), h = Math.abs(gcd(bestLow, bestQ));
    return new long[] {bestX / g, bestQ / g, bestLow / h, bestQ / h};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

vector<long long> mix(const vector<int>& first, const vector<int>& second) {
  const int n = (int)first.size();
  vector<pair<long long, long long>> tries{{0, 1}, {1, 1}};   //@ ends
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      long long x = second[j] - second[i], q = first[i] - second[i] - first[j] + second[j];
      if (q < 0) { x = -x; q = -q; }
      if (q > 0 && x >= 0 && x <= q) tries.push_back({x, q});   //@ tries
    }
  }
  long long bestX = 0, bestQ = 1, bestLow = 0;
  bool any = false;
  for (const auto& [x, q] : tries) {
    long long low = LLONG_MAX;
    for (int j = 0; j < n; j++) low = min(low, first[j] * x + second[j] * (q - x));   //@ low
    const long long by = any ? low * bestQ - bestLow * q : 1;
    if (by > 0 || (by == 0 && x * bestQ < bestX * q)) {
      bestX = x;                                     //@ better
      bestQ = q;                                     //@ better
      bestLow = low;                                 //@ better
      any = true;
    }
  }
  const long long g = gcd(bestX, bestQ), h = gcd(bestLow, bestQ);
  return {bestX / g, bestQ / g, bestLow / h, bestQ / h};   //@ end
}
`,
      },
    },
    {
      id: 'follow-the-lower-edge',
      name: 'Follow the lower edge from corner to corner',
      time: 'O(n · k)', space: 'O(1)', growth: false,
      cost: 'n is the number of columns, k the number of corners up to the highest point. At each corner all lines are looked at, and with bad numbers there are thousands of corners.',
      idea: [
        'Begin at p = 0. The captain takes the smallest number of the second row there. If several columns have it, the one that rises least is the lowest right after it.',
        'As long as the lowest line **rises**, a larger p is better for you. So go on along this line until another one crosses it from above. Only lines that rise less can do that. Among them take the one that is reached first, and if several are reached at once, the one that rises least.',
        'Stop as soon as the lowest line no longer rises: the corner that was reached last is the smallest best chance. If nothing crosses before p = 1, the answer is p = 1.',
      ],
      right: 'Lines that rise more than the lowest one can never fall below it further right. So the next corner of the lower edge is the first crossing with a line that rises less. From corner to corner the edge gets flatter, so after the first piece that does not rise nothing higher can follow.',
      use: 'When the lower edge has few corners. With numbers by chance it has only a handful of them.',
      views: VIEWS,
      *steps({ first, second }) {
        const n = first.length, rise = (j) => first[j] - second[j]
        let at = 0, x = 0, q = 1
        for (let j = 1; j < n; j++) if (second[j] < second[at] || (second[j] === second[at] && rise(j) < rise(at))) at = j
        yield { at: 'begin', say: `At p = 0 column ${at} is the lowest with ${signed(second[at])}. ${rise(at) > 0 ? `It rises by ${rise(at)} up to p = 1.` : 'It does not rise.'}`, vars: { x, q }, roof: roofOf(first, second, { now: [at] }, [[0, 1, 'now']]), table: tableOf(first, second, { now: [at] }) }
        while (rise(at) > 0) {
          let next = -1, nx = 1, nq = 1
          yield { at: 'rises', say: `Column ${at} rises, so a larger p is better here. Which line that rises less crosses it first?`, vars: { x, q }, roof: roofOf(first, second, { now: [at], pair: upTo(n).filter((j) => rise(j) < rise(at)) }, [[x, q, 'now']]), table: tableOf(first, second, { now: [at], pair: upTo(n).filter((j) => rise(j) < rise(at)) }) }
          for (let j = 0; j < n; j++) {
            if (rise(j) >= rise(at)) continue
            const y = second[j] - second[at], r = rise(at) - rise(j), by = y * nq - nx * r
            if (by < 0 || (by === 0 && next >= 0 && rise(j) < rise(next))) { next = j; nx = y; nq = r }
          }
          if (next < 0) { x = q = 1; yield { at: 'last', say: `No line crosses column ${at} before p = 1. So the first row every time is the best.`, vars: { x, q }, roof: roofOf(first, second, { now: [at] }, [[1, 1, 'now']]), table: tableOf(first, second, { now: [at] }) }; break }
          x = nx; q = nq
          yield { at: 'corner', say: `Column ${next} is the first to cross column ${at}, at p = ${frac(x, q)}. ${rise(next) > 0 ? `It still rises, by ${rise(next)}.` : 'It does not rise, so stop here.'}`, vars: { x, q }, roof: roofOf(first, second, { kept: [at], now: [next] }, [[x, q, 'now']]), table: tableOf(first, second, { kept: [at], now: [next] }) }
          at = next
        }
        const out = finish(first, second, x, q)
        yield { at: 'end', say: `The smallest best chance is ${frac(x, q)}, and the average is ${frac(out[2], out[3])}. Return [${out.map(signed).join(', ')}].`, vars: { x, q }, roof: roofOf(first, second, {}, [[x, q, 'good']]), table: tableOf(first, second) }
        return out
      },
      code: {
        python: `
from math import gcd


def mix(first, second):
    lines = [(a - b, b) for a, b in zip(first, second)]
    low, rise = min((b, s) for s, b in lines)        #@ begin
    x, q = 0, 1
    while rise > 0:                                  #@ rises
        nx, nq, found = 1, 1, None
        for s, b in lines:
            if s < rise:
                by = (b - low) * nq - nx * (rise - s)
                if by < 0 or by == 0 and found and s < found[0]:
                    nx, nq, found = b - low, rise - s, (s, b)
        x, q = nx, nq
        if not found:
            break                                    #@ last
        rise, low = found                            #@ corner
    worst = min(a * x + b * (q - x) for a, b in zip(first, second))
    g, h = gcd(x, q), gcd(worst, q)
    return [x // g, q // g, worst // h, q // h]      #@ end
`,
        js: `
function gcd(a, b) {
  a = Math.abs(a);
  while (b) [a, b] = [b, a % b];
  return a;
}

function mix(first, second) {
  const n = first.length, rise = first.map((a, j) => a - second[j]);
  let at = 0, x = 0, q = 1;
  for (let j = 1; j < n; j++) {
    const by = second[j] - second[at] || rise[j] - rise[at];
    if (by < 0) at = j;                              //@ begin
  }
  while (rise[at] > 0) {                             //@ rises
    let next = -1, nx = 1, nq = 1;
    for (let j = 0; j < n; j++) {
      if (rise[j] >= rise[at]) continue;
      const y = second[j] - second[at], r = rise[at] - rise[j], by = y * nq - nx * r;
      if (by < 0 || (by === 0 && next >= 0 && rise[j] < rise[next])) {
        next = j;
        nx = y;
        nq = r;
      }
    }
    x = nx;
    q = nq;
    if (next < 0) break;                             //@ last
    at = next;                                       //@ corner
  }
  let worst = Infinity;
  for (let j = 0; j < n; j++) worst = Math.min(worst, first[j] * x + second[j] * (q - x));
  const g = gcd(x, q), h = gcd(worst, q);
  return [x / g, q / g, worst / h, q / h];           //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static long[] mix(int[] first, int[] second) {
    int n = first.length, at = 0;
    long[] rise = new long[n];
    for (int j = 0; j < n; j++) rise[j] = first[j] - second[j];
    for (int j = 1; j < n; j++) {
      if (second[j] < second[at] || (second[j] == second[at] && rise[j] < rise[at])) {
        at = j;                                      //@ begin
      }
    }
    long x = 0, q = 1;
    while (rise[at] > 0) {                           //@ rises
      int next = -1;
      long nx = 1, nq = 1;
      for (int j = 0; j < n; j++) {
        if (rise[j] >= rise[at]) continue;
        long y = second[j] - second[at], r = rise[at] - rise[j], by = y * nq - nx * r;
        if (by < 0 || (by == 0 && next >= 0 && rise[j] < rise[next])) {
          next = j;
          nx = y;
          nq = r;
        }
      }
      x = nx;
      q = nq;
      if (next < 0) break;                           //@ last
      at = next;                                     //@ corner
    }
    long worst = Long.MAX_VALUE;
    for (int j = 0; j < n; j++) worst = Math.min(worst, first[j] * x + second[j] * (q - x));
    long g = gcd(x, q), h = gcd(worst, q);
    return new long[] {x / g, q / g, worst / h, q / h};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> mix(const vector<int>& first, const vector<int>& second) {
  const int n = (int)first.size();
  vector<long long> rise(n);
  for (int j = 0; j < n; j++) rise[j] = first[j] - second[j];
  int at = 0;
  for (int j = 1; j < n; j++) {
    if (second[j] < second[at] || (second[j] == second[at] && rise[j] < rise[at])) {
      at = j;                                        //@ begin
    }
  }
  long long x = 0, q = 1;
  while (rise[at] > 0) {                             //@ rises
    int next = -1;
    long long nx = 1, nq = 1;
    for (int j = 0; j < n; j++) {
      if (rise[j] >= rise[at]) continue;
      const long long y = second[j] - second[at], r = rise[at] - rise[j];
      const long long by = y * nq - nx * r;
      if (by < 0 || (by == 0 && next >= 0 && rise[j] < rise[next])) {
        next = j;
        nx = y;
        nq = r;
      }
    }
    x = nx;
    q = nq;
    if (next < 0) break;                             //@ last
    at = next;                                       //@ corner
  }
  long long worst = LLONG_MAX;
  for (int j = 0; j < n; j++) worst = min(worst, first[j] * x + second[j] * (q - x));
  const long long g = gcd(x, q), h = gcd(worst, q);
  return {x / g, q / g, worst / h, q / h};           //@ end
}
`,
      },
    },
    {
      id: 'sort-and-build-the-edge',
      name: 'Sort the lines and build the lower edge on a stack',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n is the number of columns. Each line is put on the stack once and taken off at most once, so the sorting is the most expensive part.',
      idea: [
        'Far to the left the steepest line is the lowest one, far to the right the one that falls most. So on the lower edge the lines lie in the order of their steepness. **Sort** them in this way, the steepest first. Of two parallel lines only the lower one can ever be seen.',
        'Put the lines on a stack one after the other. Before line 3 comes onto lines 1 and 2, compare crossings: if line 3 meets line 1 not later than line 2 does, line 2 is nowhere the only lowest one. Take it off and ask again.',
        'What is left is the lower edge. Look for the last line that rises and the first one that does not. Their crossing is the **highest point**. If it lies left of 0 or if no line rises, p is 0. If it lies right of 1 or if all lines rise, p is 1.',
      ],
      right: [
        'A line is taken off only if the two lines beside it lie at least as low at every place, so the lower edge never changes. At the end each line on the stack is the lowest one on a stretch of its own, and these stretches follow one another from left to right.',
        'The edge rises up to the crossing and does not rise after it, so no place is higher, and every place further left is lower. If the crossing lies outside of 0 to 1, the edge only rises or never rises in between, and then the best end is at the same side as the crossing.',
      ],
      use: 'For any number of columns. The stack of lines is the same one as in many questions where a cheapest line is asked for at many places.',
      views: VIEWS,
      *steps({ first, second }) {
        const order = upTo(first.length).sort((i, j) => first[j] - second[j] - first[i] + second[i] || second[i] - second[j]), edge = [], gone = [], s = (j) => first[j] - second[j], b = (j) => second[j]
        const show = (now = [], dots = []) => { const tone = { now, good: edge.filter((j) => !now.includes(j)), gone: gone.filter((j) => !now.includes(j)) }; return { roof: roofOf(first, second, tone, dots), table: tableOf(first, second, tone) } }
        yield { at: 'sort', say: `Sorted by steepness, the columns come in the order ${sayAll(order)}. They rise by ${sayAll(order.map((j) => signed(s(j))))}.`, vars: {}, ...show() }
        for (const j of order) {
          if (edge.length && s(edge.at(-1)) === s(j)) { gone.push(j); yield { at: 'same', say: `Column ${j} is parallel to column ${edge.at(-1)} and not lower. Leave it out.`, vars: {}, ...show() }; continue }
          const off = []
          while (edge.length > 1 && (b(j) - b(edge.at(-2))) * (s(edge.at(-2)) - s(edge.at(-1))) <= (b(edge.at(-1)) - b(edge.at(-2))) * (s(edge.at(-2)) - s(j))) off.push(edge.pop())
          gone.push(...off); edge.push(j)
          yield { at: off.length ? ['off', 'on'] : 'on', say: `${off.length ? `${off.length === 1 ? 'Column' : 'Columns'} ${sayAll(off)} ${off.length === 1 ? 'is' : 'are'} nowhere lowest any more and ${off.length === 1 ? 'comes' : 'come'} off. ` : ''}Put column ${j} on the stack.`, vars: {}, ...show([j]) }
        }
        const k = edge.findIndex((j) => s(j) <= 0)
        let x = 0, q = 1, say = 'No line of the lower edge rises. So p = 0 is the best.'
        if (k < 0) { x = 1; say = 'All lines of the lower edge rise. So p = 1 is the best.' }
        else if (k > 0) {
          x = b(edge[k]) - b(edge[k - 1]); q = s(edge[k - 1]) - s(edge[k])
          say = `The last line that rises is column ${edge[k - 1]}, the next one is ${edge[k]}. They cross at p = ${frac(x, q)}.${x < 0 ? ' That is left of 0, so p = 0.' : x > q ? ' That is right of 1, so p = 1.' : ''}`
          if (x < 0) { x = 0; q = 1 } else if (x > q) { x = q = 1 }
        }
        yield { at: 'top', say, vars: { x, q }, ...show(k > 0 ? [edge[k - 1], edge[k]] : [], [[x, q, 'good']]) }
        const out = finish(first, second, x, q)
        yield { at: 'end', say: `The lowest line at p = ${frac(x, q)} is at ${frac(out[2], out[3])}. Return [${out.map(signed).join(', ')}].`, vars: { x, q }, ...show([], [[x, q, 'good']]) }
        return out
      },
      code: {
        python: `
from math import gcd


def mix(first, second):
    lines = sorted((b - a, b) for a, b in zip(first, second))   #@ sort
    edge = []                            # (rise, height at p = 0), the steepest first
    for minus, b in lines:
        s = -minus
        if edge and edge[-1][0] == s:
            continue                                 #@ same
        while len(edge) > 1:
            (s1, b1), (s2, b2) = edge[-2:]
            if (b - b1) * (s1 - s2) > (b2 - b1) * (s1 - s):
                break
            edge.pop()                               #@ off
        edge.append((s, b))                          #@ on
    k = sum(s > 0 for s, b in edge)
    x, q = (0, 1) if k == 0 else (1, 1)              #@ top
    if 0 < k < len(edge):
        (s1, b1), (s2, b2) = edge[k - 1], edge[k]
        x, q = b2 - b1, s1 - s2                      #@ top
        if x < 0:
            x, q = 0, 1
        elif x > q:
            x, q = 1, 1
    worst = min(a * x + b * (q - x) for a, b in zip(first, second))
    g, h = gcd(x, q), gcd(worst, q)
    return [x // g, q // g, worst // h, q // h]      #@ end
`,
        js: `
function gcd(a, b) {
  a = Math.abs(a);
  while (b) [a, b] = [b, a % b];
  return a;
}

function mix(first, second) {
  const lines = first.map((a, j) => [a - second[j], second[j]]);
  lines.sort((v, w) => w[0] - v[0] || v[1] - w[1]);  //@ sort
  const edge = [];   // [rise, height at p = 0], the steepest first
  for (const [s, b] of lines) {
    if (edge.length && edge.at(-1)[0] === s) continue;   //@ same
    while (edge.length > 1) {
      const [s1, b1] = edge.at(-2), [s2, b2] = edge.at(-1);
      if ((b - b1) * (s1 - s2) > (b2 - b1) * (s1 - s)) break;
      edge.pop();                                    //@ off
    }
    edge.push([s, b]);                               //@ on
  }
  let k = 0;
  while (k < edge.length && edge[k][0] > 0) k++;
  let x = k ? 1 : 0, q = 1;                          //@ top
  if (k > 0 && k < edge.length) {
    x = edge[k][1] - edge[k - 1][1];                 //@ top
    q = edge[k - 1][0] - edge[k][0];                 //@ top
    if (x < 0) { x = 0; q = 1; }
    if (x > q) x = q = 1;
  }
  let worst = Infinity;
  for (let j = 0; j < first.length; j++) {
    worst = Math.min(worst, first[j] * x + second[j] * (q - x));
  }
  const g = gcd(x, q), h = gcd(worst, q);
  return [x / g, q / g, worst / h, q / h];           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static long[] mix(int[] first, int[] second) {
    int n = first.length, size = 0;
    long[][] lines = new long[n][], edge = new long[n][];
    for (int j = 0; j < n; j++) lines[j] = new long[] {first[j] - second[j], second[j]};
    Arrays.sort(lines, (v, w) -> v[0] != w[0] ? Long.compare(w[0], v[0])
                                              : Long.compare(v[1], w[1]));   //@ sort
    for (long[] line : lines) {   // rise and height at p = 0, the steepest first
      long s = line[0], b = line[1];
      if (size > 0 && edge[size - 1][0] == s) continue;   //@ same
      while (size > 1) {
        long s1 = edge[size - 2][0], b1 = edge[size - 2][1];
        long s2 = edge[size - 1][0], b2 = edge[size - 1][1];
        if ((b - b1) * (s1 - s2) > (b2 - b1) * (s1 - s)) break;
        size--;                                      //@ off
      }
      edge[size++] = line;                           //@ on
    }
    int k = 0;
    while (k < size && edge[k][0] > 0) k++;
    long x = k > 0 ? 1 : 0, q = 1;                   //@ top
    if (k > 0 && k < size) {
      x = edge[k][1] - edge[k - 1][1];               //@ top
      q = edge[k - 1][0] - edge[k][0];               //@ top
      if (x < 0) { x = 0; q = 1; }
      if (x > q) x = q = 1;
    }
    long worst = Long.MAX_VALUE;
    for (int j = 0; j < n; j++) worst = Math.min(worst, first[j] * x + second[j] * (q - x));
    long g = gcd(x, q), h = gcd(worst, q);
    return new long[] {x / g, q / g, worst / h, q / h};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

struct Line { long long s, b; };   // rise and height at p = 0

vector<long long> mix(const vector<int>& first, const vector<int>& second) {
  const size_t n = first.size();
  vector<Line> lines, edge;
  for (size_t j = 0; j < n; j++) lines.push_back({first[j] - second[j], second[j]});
  sort(lines.begin(), lines.end(), [](const Line& v, const Line& w) {
    return v.s != w.s ? v.s > w.s : v.b < w.b;       //@ sort
  });
  for (const Line& l : lines) {
    if (!edge.empty() && edge.back().s == l.s) continue;   //@ same
    while (edge.size() > 1) {
      const Line one = edge[edge.size() - 2], two = edge.back();
      if ((l.b - one.b) * (one.s - two.s) > (two.b - one.b) * (one.s - l.s)) break;
      edge.pop_back();                               //@ off
    }
    edge.push_back(l);                               //@ on
  }
  size_t k = 0;
  while (k < edge.size() && edge[k].s > 0) k++;
  long long x = k > 0 ? 1 : 0, q = 1;                //@ top
  if (k > 0 && k < edge.size()) {
    x = edge[k].b - edge[k - 1].b;                   //@ top
    q = edge[k - 1].s - edge[k].s;                   //@ top
    if (x < 0) { x = 0; q = 1; }
    if (x > q) x = q = 1;
  }
  long long worst = LLONG_MAX;
  for (size_t j = 0; j < n; j++) worst = min(worst, first[j] * x + second[j] * (q - x));
  const long long g = gcd(x, q), h = gcd(worst, q);
  return {x / g, q / g, worst / h, q / h};           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the better single row',
      js: `
function mix(first, second) {
  let one = Infinity, two = Infinity;
  for (const x of first) one = Math.min(one, x);
  for (const x of second) two = Math.min(two, x);
  return one > two ? [1, 1, one, 1] : [0, 1, two, 1];
}
`,
    },
    {
      name: 'Tries the chances in hundredths',
      js: `
function mix(first, second) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  let best = -Infinity, x = 0;
  for (let p = 0; p <= 100; p++) {
    let low = Infinity;
    for (let j = 0; j < first.length; j++) low = Math.min(low, first[j] * p + second[j] * (100 - p));
    if (low > best) { best = low; x = p; }
  }
  const g = gcd(x, 100), h = gcd(best, 100);
  return [x / g, 100 / g, best / h, 100 / h];
}
`,
    },
    ...[
      ['Forgets that a chance ends at 0 and 1', 'v[1] - w[1]', 'edge[k][0] > 0', 'false'],
      ['Keeps the higher of two parallel lines', 'w[1] - v[1]', 'edge[k][0] > 0', 'true'],
      ['Takes the right end of a flat top', 'v[1] - w[1]', 'edge[k][0] >= 0', 'true'],
    ].map(([name, ties, rises, clip]) => ({
      name,
      js: `
function mix(first, second) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const lines = first.map((a, j) => [a - second[j], second[j]]).sort((v, w) => w[0] - v[0] || ${ties});
  const edge = [];
  for (const [s, b] of lines) {
    if (edge.length && edge.at(-1)[0] === s) continue;
    while (edge.length > 1) {
      const [s1, b1] = edge.at(-2), [s2, b2] = edge.at(-1);
      if ((b - b1) * (s1 - s2) > (b2 - b1) * (s1 - s)) break;
      edge.pop();
    }
    edge.push([s, b]);
  }
  let k = 0;
  while (k < edge.length && ${rises}) k++;
  let x = k ? 1 : 0, q = 1, low = Infinity;
  if (k > 0 && k < edge.length) {
    x = edge[k][1] - edge[k - 1][1];
    q = edge[k - 1][0] - edge[k][0];
    if (${clip} && x < 0) { x = 0; q = 1; }
    if (${clip} && x > q) x = q = 1;
  }
  for (const [s, b] of edge) low = Math.min(low, b * q + s * x);
  const g = gcd(x, q), h = gcd(low, q);
  return [x / g, q / g, low / h, q / h];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Looking for the best single row', text: 'With a fixed row the captain always knows what comes. In many tables each single row is bad and a mixture of both is good. A single row is best only if the highest point lies at an end.', wrong: 'Takes the better single row', shows: { first: [2, -1], second: [-3, 2] } },
    { title: 'Searching with a fixed step', text: 'The best chance is the crossing of two lines, a fraction with a denominator up to 200,000. With steps of one hundredth you hit it only by accident, and the average is a little too low.', wrong: 'Tries the chances in hundredths', shows: { first: [3, -1], second: [-2, 1] } },
    { title: 'Leaving the range from 0 to 1', text: 'Lines have no end, but chances do. If one row is better in all columns that matter, the crossing lies outside, and the nearest end is the answer.', wrong: 'Forgets that a chance ends at 0 and 1', shows: { first: [7, 0], second: [6, 3] } },
    { title: 'Parallel lines in the wrong order', text: 'Two columns with the same difference between their rows give parallel lines, which never cross. Sort them by height as well, so that the lower one comes first and the other one can be left out.', wrong: 'Keeps the higher of two parallel lines', shows: { first: [5, 3, 0], second: [1, -1, 3] } },
    { title: 'The wrong end of a flat top', text: 'If a column has the same number in both rows, the top may be level, and many chances are equally good. Stop at the first line that does not rise, not at the first one that falls.', wrong: 'Takes the right end of a flat top', shows: { first: [6, 1, 0], second: [-2, 1, 5] } },
  ],
  questions: [
    { q: 'Could I search for the best chance by halving?', a: 'Yes. At each p the lowest line says whether the top lies further right or left, and after some fifty halvings the place is known very well. For the exact fraction you still need the two lines that meet there, and with equal or level lines this asks for some care.' },
    { q: 'Does it help the captain to mix his columns too?', a: 'If you play the best p, no: each column brings you at least the same average. But if he wants to be sure of it himself, he has to mix as well. Two columns are always enough for that, the two whose lines meet at the top.' },
    { q: 'What if there are more than two rows?', a: 'With three rows each column becomes a plane over a triangle of chances, and the top is a corner of a surface. For many rows and columns this is a linear program, and there are well-known methods for it.' },
    { q: 'Is there a way without sorting?', a: 'Yes. For two rows a method takes O(n) steps: pair up the lines, look at the middle one of their crossings, and throw away a quarter of the lines each time. Here the sorting is quick enough and much shorter to write.' },
  ],
  related: ['value-of-a-game-tree', 'rock-paper-scissors-over-many-rounds', 'highest-line-at-a-place'],
}
