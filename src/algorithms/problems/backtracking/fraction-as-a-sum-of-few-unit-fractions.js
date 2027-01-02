const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const big = (n) => n.toLocaleString('en-US')
const spoons = (xs) => xs.map((x) => `1/${big(x)}`)
const sumOf = (xs) => spoons(xs).join(' + ')
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : a)
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
const CUP = { type: 'intervals', label: 'what is wanted, and the spoons, in percent' }
const MARKS = { type: 'map', label: 'the next spoon' }
// Above the wanted part of the cup, below the spoons one after the other
function cup(a, b, taken, { now, tone = {} } = {}) {
  let from = 0
  const bars = [[0, (100 * a) / b, `${a}/${b}`], ...taken.map((x) => { const bar = [from, from + 100 / x, `1/${x}`]; from = bar[1]; return bar })]
  return { bars, row: bars.map((_, i) => (i ? 1 : 0)), tone: { gone: [0], ...tone, ...(now !== undefined && { now: now.map((i) => i + 1) }) }, at: { full: 100 } }
}
const all = (taken) => taken.map((_, i) => i + 1)
function isRight(got, want, a, b) {
  if (!Array.isArray(got) || got.length !== want.length || got.some((x, i) => !Number.isSafeInteger(x) || x < 2 || (i && x <= got[i - 1]))) return false
  if (got.at(-1) !== want.at(-1)) return false
  let p = 0n, q = 1n
  for (const x of got.map(BigInt)) { p = p * x + q; q *= x }
  return p * BigInt(b) === q * BigInt(a)
}

export default {
  rank: 18020,
  title: 'Fraction as a sum of few unit fractions',
  known: ['Egyptian fractions'],
  also: ['egyptian fraction', 'sum of distinct unit fractions', 'iterative deepening'],
  level: 'very hard',
  sections: ['numbers', 'number-theory'],
  parts: { backtracking: 'combination-sum', numbers: 'divisors-and-gcd', 'number-theory': 'gcd-and-inverse' },
  tags: ['backtracking', 'recursion', 'maths'],
  topics: [],
  about: 'There is one spoon for a half cup, one for a third, one for a quarter and so on. Measure a fraction of a cup with as few as possible.',

  task: [
    'A kitchen has one measuring spoon for 1/2 of a cup, one for 1/3, one for 1/4, and so on without end. You need `a`/`b` of a cup of flour. Each spoon can be used once at most, and always full.',
    'Use as few spoons as possible. Tiny spoons are hard to fill, so if there are several ways with the fewest spoons, the smallest spoon should be as large as possible.',
    'Return the numbers below the line in rising order, so `[3, 15]` for 1/3 + 1/15. If several ways are equally good, any of them will do.',
  ],
  call: {
    name: 'fewestSpoons',
    takes: {
      a: { type: 'int', label: 'Number above the line', min: 1, max: 299, most: 60 },
      b: { type: 'int', label: 'Number below the line', min: 2, max: 300, most: 60 },
    },
    gives: 'int[]',
    valid: ({ a, b }) => (a >= b ? 'It has to be less than a whole cup, so a has to be smaller than b.' : undefined),
  },
  same: (got, want, { a, b }) => isRight(got, want, a, b),
  examples: [
    { in: { a: 3, b: 7 }, out: [4, 7, 28], why: '1/4 + 1/7 + 1/28 = 12/28 = 3/7. Two spoons cannot do it. 1/3 + 1/11 + 1/231 has three as well, but 1/231 is smaller than 1/28. And 1/7 is there only once.' },
    { in: { a: 3, b: 13 }, out: [6, 26, 39], why: '13 + 3 + 2 = 18 parts out of 78 make 3/13. With three spoons, the smallest cannot be larger than 1/39.' },
    { in: { a: 4, b: 12 }, out: [3], why: '4/12 is 1/3, and there is a spoon for that.' },
  ],
  limits: [
    { is: 'a is smaller than b, and b is at most 300', so: 'Six spoons are always enough. But the numbers can get large: 195/269 takes five spoons, and the smallest of them is 1/42,682,230.' },
    { is: 'Everything has to be exact', so: 'Two sums can differ by less than a billionth of a cup. Count with whole numbers above and below the line, in 64 bits.' },
  ],
  hints: [
    'There is no end of spoons, so a search needs a frame. First allow only one spoon, then two, then three. Then the first number of spoons that works is the answer.',
    'Say 3/7 is missing and three spoons are allowed. If you take them in the order of their size, the first one is the largest. How small may it be at most?',
    'Once you have found a way, no spoon may be smaller than its smallest one. What does that say about the part that the other spoons have to fill? And from which end should you begin, so that you find a good way early?',
  ],
  asks: {
    views: { cup: CUP },
    *steps({ a, b }) {
      yield { say: 'Wanted: 3/7 of a cup. There is one spoon of each size: 1/2, 1/3, 1/4, 1/5 and so on.', cup: cup(a, b, []) }
      yield { say: 'Three times 1/7 would do, but there is only one spoon with 1/7.', cup: cup(a, b, [7, 7, 7], { tone: { bad: [2, 3] } }) }
      yield { say: '1/3 + 1/11 + 1/231 is right, with three spoons. But 1/231 is a very small one.', cup: cup(a, b, [3, 11, 231], { now: [0, 1, 2] }) }
      yield { say: '1/4 + 1/7 + 1/28 has three spoons too, and its smallest one is larger. It does not get better. Return 4, 7, 28.', cup: cup(a, b, [4, 7, 28], { tone: { good: [1, 2, 3] } }) }
    },
  },
  hidden: [
    { name: 'One spoon', in: { a: 1, b: 2 }, breaks: 'Beginning with two spoons. 1/2 is a spoon of its own.' },
    { name: 'Two ninths', in: { a: 2, b: 9 }, breaks: 'Taking the same spoon twice. 1/9 + 1/9 is not allowed, but 1/6 + 1/18 is as much and needs two spoons as well.', catches: ['Uses a spoon twice'] },
    { name: 'A spoon in disguise', in: { a: 9, b: 36 }, breaks: 'Not shortening the fraction. 9/36 is 1/4, one spoon, and nothing has to be searched.', catches: ['Does not shorten the fraction'] },
    { name: 'The next one is not the largest', in: { a: 17, b: 24 }, breaks: 'Taking the largest spoon that fits. 1/2 + 1/5 + 1/120 works, but 1/3 + 1/4 + 1/8 has a larger smallest spoon.', catches: ['Always takes the largest spoon that fits', 'Begins with the largest spoon that fits', 'Looks one spoon too short'] },
    { name: 'Three of nearly one size', in: { a: 7, b: 15 }, breaks: 'A mark that is too tight. The first spoon may be as small as a third of what is missing, and 1/5 + 1/6 + 1/10 needs nearly all of that.', catches: ['Looks one spoon too short'] },
    { name: 'Three of nearly one size, smaller', in: { a: 11, b: 35 }, breaks: 'The same with 1/7 + 1/10 + 1/14. Whoever begins with at least half of 11/35 finds only ways with a smaller last spoon.', catches: ['Looks one spoon too short', 'Begins with the largest spoon that fits'] },
    { name: 'Two ways with the same first spoon', in: { a: 5, b: 23 }, breaks: 'Being content with the first way of three spoons.', catches: ['Is content with the first way'] },
    { name: 'Five spoons for a small fraction', in: { a: 16, b: 17 }, breaks: 'Stopping after three or four spoons. 16/17 is the first fraction that needs five.', catches: ['Always takes the largest spoon that fits'] },
    { name: 'One tiny spoon is needed', in: { a: 26, b: 53 }, breaks: 'Believing that no number gets above 10,000. With four spoons the smallest one is 1/11,130 at best.', catches: ['Looks only at spoons down to 1/10,000'] },
    { name: 'Just above 10,000', in: { a: 34, b: 53 }, breaks: 'The same with 1/10,494. Whoever stops before it needs a fifth spoon.', catches: ['Looks only at spoons down to 1/10,000'] },
    { name: 'The smallest spoon of all', make: () => ({ a: 195, b: 269 }), want: () => [2, 5, 41, 1935, 42682230], breaks: 'A table of all spoons, or a limit for them. The fifth spoon here is 1/42,682,230, and with five spoons there is no other way.', catches: ['Looks only at spoons down to 1/10,000'] },
    { name: 'The most work for the plain way', make: () => ({ a: 13, b: 281 }), breaks: 'Collecting all sums of four spoons and choosing at the end. That makes 19 million calls here.', catches: ['all-sums: python, js', 'Always takes the largest spoon that fits'], near: ['all-sums: java, cpp'] },
    { name: 'The most work with both marks', make: () => ({ a: 65, b: 269 }), breaks: 'Small wastes in the innermost loop. Of all fractions up to 300 this one takes the most steps, even if both marks are used.', catches: ['Always takes the largest spoon that fits'], near: ['all-sums'] },
    { name: 'Six spoons', make: () => ({ a: 228, b: 257 }), breaks: 'Frames that are too narrow. Here six spoons are needed, and the first five leave only few fractions to look at.', catches: ['Always takes the largest spoon that fits'], near: ['all-sums'] },
    { name: 'The largest fraction', make: () => ({ a: 299, b: 300 }), breaks: 'Taking 1/2, 1/3 and 1/7 and then being left with almost nothing, which only very small spoons can fill.', catches: ['Always takes the largest spoon that fits'] },
  ],
  random: (r) => {
    const b = r.int(3, 32), a = r.int(r.chance(0.8) ? 2 : 1, b - 1)
    return r.chance(0.15) && b <= 20 ? { a: 2 * a, b: 2 * b } : { a, b }
  },

  approaches: [
    {
      id: 'all-sums',
      name: 'Allow one spoon more each time, and try all',
      time: 'O(c!)', space: 'O(k)',
      cost: 'For k spoons, nobody has a good formula for the number of ways. Among the fractions up to 300 the worst is 13/281: 19 million calls for four spoons, and each of them shortens a fraction.',
      idea: [
        'Try it with one spoon, then with two, then with three. The first number of spoons for which something is found is the smallest one. What is left to do is to go through all ways with exactly k spoons.',
        'Take the spoons in the order of their size, the largest first. Each one has to be smaller than what is missing, or exactly as large if it is the last. And it must not be too small: k spoons have to fill the gap, and the first is the largest of them, so it holds at least the k-th part of it.',
        'So for every spoon there are only finitely many sizes, between these two marks. Subtract it, shorten the fraction that is left, and go on with one spoon less. Of all ways that come out right keep the one with the largest smallest spoon.',
      ],
      right: 'Every way has an order by size, and in that order each spoon lies between the two marks. So no way is missed. Smaller numbers of spoons were tried before without success, so the number is the smallest, and among all ways with this number the best one is kept.',
      use: 'For small fractions, and as a check for the quicker way.',
      views: { cup: CUP, marks: MARKS },
      *steps({ a, b }) {
        const g = gcdOf(a, b), p0 = a / g, q0 = b / g, events = []
        let best = []
        const seek = (p, q, last, parts, taken) => {
          const from = Math.max(last, Math.floor(q / p)) + 1, to = Math.floor((parts * q - 1) / p)
          const found = []
          for (let x = from; x <= to; x++) {
            const left = p * x - q, whole = q * x
            if (parts > 2) { const h = gcdOf(left, whole); seek(left / h, whole / h, x, parts - 1, [...taken, x]) } else if (whole % left === 0) found.push([x, whole / left])
          }
          if (parts > 2) return
          for (const pair of found) if (!best.length || pair[1] < best.at(-1)) best = [...taken, ...pair]
          events.push({ p, q, from, to, taken, found, best })
        }
        const marks = (from, to) => ({ pairs: from ? [['at most', `1/${big(from)}`], ['at least', `1/${big(to)}`]] : [], tone: {} })
        if (p0 === 1) {
          best = [q0]
          yield { at: ['short', 'single'], say: `${g > 1 ? `${a}/${b} is 1/${q0}` : `${a}/${b} needs nothing else`}. One spoon is enough.`, vars: {}, cup: cup(a, b, best, { now: [0] }), marks: marks() }
        } else {
          yield { at: ['short', 'grow'], say: `${g > 1 ? `${a}/${b} is ${p0}/${q0}. ` : ''}There is no spoon for ${p0}/${q0}. So one is not enough, try two.`, vars: {}, cup: cup(a, b, []), marks: marks() }
          const sizes = []
          for (let parts = 2; !best.length; parts++) { seek(p0, q0, 1, parts, []); sizes.push(events.length) }
          const HEAD = 30
          for (const [i, e] of events.entries()) {
            if (events.length > HEAD + 4 && i >= HEAD && i < events.length - 1) continue
            const fresh = sizes.indexOf(i), skipped = events.length > HEAD + 4 && i === events.length - 1 ? `${big(events.length - 1 - HEAD)} gaps later. ` : ''
            const ways = e.found.length ? `${e.found.length} ${e.found.length === 1 ? 'pair fills' : 'pairs fill'} it, best ${sumOf(e.found.reduce((u, v) => (v[1] < u[1] ? v : u)))}.` : 'No pair fills it.'
            const pair = e.found.length ? e.found.reduce((u, v) => (v[1] < u[1] ? v : u)) : []
            const range = e.from > e.to ? 'There is no size left to try' : e.from === e.to ? `Try 1/${big(e.from)}` : `Try 1/${big(e.from)} to 1/${big(e.to)}`
            yield { at: [...(fresh >= 0 ? ['grow'] : []), 'take', ...(e.found.length ? ['best'] : [])], say: `${skipped}${fresh >= 0 ? `Now ${WORDS[fresh + 3] ?? fresh + 3} spoons. ` : ''}${e.taken.length ? `After ${sumOf(e.taken)}, ${big(e.p)}/${big(e.q)} is missing` : `${big(e.p)}/${big(e.q)} is missing`}. ${range}. ${ways}`, vars: {}, cup: cup(a, b, [...e.taken, ...pair], { now: pair.map((_, j) => e.taken.length + j), tone: { kept: all(e.taken) } }), marks: marks(e.from <= e.to ? e.from : 0, e.to) }
          }
        }
        yield { at: 'end', say: `${best.length > 1 ? `Of all ways with ${WORDS[best.length] ?? best.length} spoons this has the largest smallest one. ` : ''}Return ${listed(best.map(big))}.`, vars: {}, cup: cup(a, b, best, { tone: { good: all(best) } }), marks: marks() }
        return best
      },
      code: {
        python: `
from math import gcd


def fewest_spoons(a, b):
    best = []

    # p/q is missing, and parts spoons smaller than 1/last have to fill it
    def seek(p, q, last, parts, taken):
        nonlocal best
        if parts == 1:
            if p == 1 and q > last and (not best or q < best[-1]):   #@ single
                best = taken + [q]                        #@ best
            return
        x = max(last, q // p) + 1
        while p * x < parts * q:
            left, whole = p * x - q, q * x                #@ take
            g = gcd(left, whole)
            seek(left // g, whole // g, x, parts - 1, taken + [x])
            x += 1

    g = gcd(a, b)                                         #@ short
    parts = 1
    while not best:
        seek(a // g, b // g, 1, parts, [])                #@ grow
        parts += 1
    return best                                           #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function fewestSpoons(a, b) {
  let best = [];

  // p/q is missing, and parts spoons smaller than 1/last have to fill it
  function seek(p, q, last, parts, taken) {
    if (parts === 1) {
      if (p === 1 && q > last && (!best.length || q < best[best.length - 1])) {   //@ single
        best = [...taken, q];                             //@ best
      }
      return;
    }
    for (let x = Math.max(last, Math.floor(q / p)) + 1; p * x < parts * q; x++) {
      const left = p * x - q, whole = q * x;              //@ take
      const g = gcd(left, whole);
      seek(left / g, whole / g, x, parts - 1, [...taken, x]);
    }
  }

  const g = gcd(a, b);                                    //@ short
  for (let parts = 1; best.length === 0; parts++) {
    seek(a / g, b / g, 1, parts, []);                     //@ grow
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] taken, best;
  static long smallest;   // the last spoon in best, often too long for an int

  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  // p/q is missing, and parts spoons smaller than 1/last have to fill it
  static void seek(long p, long q, long last, int parts) {
    int place = taken.length - parts;
    if (parts == 1) {
      if (p == 1 && q > last && (best == null || q < smallest)) {   //@ single
        smallest = q;                                     //@ best
        best = taken.clone();                             //@ best
        best[place] = (int) q;                            //@ best
      }
      return;
    }
    for (long x = Math.max(last, q / p) + 1; p * x < parts * q; x++) {
      long left = p * x - q, whole = q * x;               //@ take
      long g = gcd(left, whole);
      taken[place] = (int) x;
      seek(left / g, whole / g, x, parts - 1);
    }
  }

  static int[] fewestSpoons(int a, int b) {
    long g = gcd(a, b);                                   //@ short
    best = null;
    for (int parts = 1; best == null; parts++) {
      taken = new int[parts];
      seek(a / g, b / g, 1, parts);                       //@ grow
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> taken, best;
long long smallest;   // the last spoon in best, often too long for an int

long long gcdOf(long long a, long long b) {
  return b == 0 ? a : gcdOf(b, a % b);
}

// p/q is missing, and parts spoons smaller than 1/last have to fill it
void seek(long long p, long long q, long long last, int parts) {
  if (parts == 1) {
    if (p == 1 && q > last && (best.empty() || q < smallest)) {   //@ single
      smallest = q;                                       //@ best
      best = taken;                                       //@ best
      best.push_back(q);                                  //@ best
    }
    return;
  }
  for (long long x = max(last, q / p) + 1; p * x < parts * q; x++) {
    long long left = p * x - q, whole = q * x;            //@ take
    long long g = gcdOf(left, whole);
    taken.push_back(x);
    seek(left / g, whole / g, x, parts - 1);
    taken.pop_back();
  }
}

vector<int> fewestSpoons(int a, int b) {
  long long g = gcdOf(a, b);                              //@ short
  taken.clear();
  best.clear();
  for (int parts = 1; best.empty(); parts++) {
    seek(a / g, b / g, 1, parts);                         //@ grow
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'marks-that-close-in',
      name: 'Small spoons first, and marks that close in',
      time: 'O(c!)', space: 'O(k)',
      cost: 'There is no formula here either. Counted for all fractions up to 300, the worst is 65/269 with 3.3 million numbers tried. Nearly all of them belong to the last two spoons, in a loop without calls.',
      idea: [
        'The frame is the same: one spoon more each time, and two marks for the next one. But begin at the other end, with the smallest spoon that is allowed. Then all spoons are of about the same size, and the first way that is found already has no tiny one.',
        'From then on no number may be larger than the best one so far, less one. Call it the limit. The other spoons hold at least 1/limit each. If less than that would be missing after this spoon, it is too large, and every larger one is too. So the lower end closes in as well.',
        'The last two spoons need no search. Take the first of them, and what is missing has to be a spoon: left/whole is one if left divides whole. The first pair that fits is the best for this gap, because a larger first spoon leaves a smaller second one.',
      ],
      right: 'The marks leave out only what cannot lead to something better: too small spoons cannot fill the gap, and after too large ones the others would have to be smaller than the limit allows. Everything in between is tried. Since the limit is always one below the best number so far, each new find is better than the last, and the last one is the best.',
      use: 'When there are endlessly many choices but the number of steps is small: let the number of steps grow, and compute marks from what is left. Order the choices so that a good answer comes early, because it makes the marks tight.',
      views: { cup: CUP, marks: MARKS },
      *steps({ a, b }) {
        const g = gcdOf(a, b), p0 = a / g, q0 = b / g, events = []
        let best = [], limit = 0
        const lastTwo = (p, q, last, taken) => {
          let x = Math.floor((2 * q - 1) / p)
          if (best.length) x = Math.min(x, limit - 1)
          const from = x
          let end = x
          for (; x > last; x--) {
            const left = p * x - q, whole = q * x
            if (left <= 0 || (best.length && left * limit < whole)) break
            end = x
            if (whole % left === 0) {
              const before = limit
              best = [...taken, x, whole / left]; limit = best.at(-1) - 1
              events.push({ two: true, p, q, taken, from, end, pair: [x, whole / left], best, before }); return
            }
          }
          events.push({ two: true, p, q, taken, from, end: from > last && end <= from ? end : 0, tried: x < from, best, limit })
        }
        const seek = (p, q, last, parts, taken) => {
          if (parts === 2) { lastTwo(p, q, last, taken); return }
          for (let x = Math.floor((parts * q - 1) / p); ; x--) {
            if (best.length) x = Math.min(x, limit - parts + 1)
            const left = p * x - q, whole = q * x
            if (x <= last || left <= 0 || (best.length && left * limit < (parts - 1) * whole)) { events.push({ stop: true, x, p, q, taken, left, whole, parts, best, limit, why: x <= last ? 'last' : left <= 0 ? 'full' : 'limit' }); return }
            const h = gcdOf(left, whole)
            events.push({ p, q, taken, x, parts, left: left / h, whole: whole / h, best })
            seek(left / h, whole / h, x, parts - 1, [...taken, x])
          }
        }
        const marks = (pairs) => ({ pairs, tone: {} })
        if (p0 === 1) {
          best = [q0]
          yield { at: ['short', 'single'], say: `${g > 1 ? `${a}/${b} is 1/${q0}` : `${a}/${b} needs nothing else`}. One spoon is enough.`, vars: {}, cup: cup(a, b, best, { now: [0] }), marks: marks([]) }
          return best
        }
        yield { at: ['short'], say: `${g > 1 ? `${a}/${b} is ${p0}/${q0}. ` : ''}There is no spoon for ${p0}/${q0}. So one is not enough, try two.`, vars: {}, cup: cup(a, b, []), marks: marks([]) }
        const starts = new Map()
        for (let parts = 2; !best.length; parts++) { starts.set(events.length, parts); seek(p0, q0, 1, parts, []) }
        const HEAD = 34, found = events.findLastIndex((e) => e.pair)
        for (const [i, e] of events.entries()) {
          if (events.length > HEAD + 6 && i >= HEAD && i !== found) continue
          const skipped = events.length > HEAD + 6 && i === found && i >= HEAD ? `${big(i - HEAD)} steps later. ` : ''
          const fresh = starts.has(i), head = `${skipped}${fresh ? `Allow ${WORDS[starts.get(i)] ?? starts.get(i)} spoons. ` : ''}`, grow = fresh ? ['grow'] : [], limitMark = e.best.length && !e.pair ? [['limit', `1/${big(e.limit ?? e.best.at(-1) - 1)}`]] : []
          const miss = `${big(e.p)}/${big(e.q)}`
          if (e.pair) yield { at: [...grow, 'two', 'fits'], say: `${head}For ${miss} try pairs from 1/${big(e.from)} on. 1/${big(e.pair[0])} leaves exactly 1/${big(e.pair[1])}. ${e.before ? 'Better than before' : 'The first way'}: the limit is now ${big(e.pair[1] - 1)}.`, vars: {}, cup: cup(a, b, [...e.taken, ...e.pair], { now: [e.taken.length, e.taken.length + 1], tone: { kept: all(e.taken) } }), marks: marks([['limit', `1/${big(e.pair[1] - 1)}`]]) }
          else if (e.two) yield { at: [...grow, 'two'], say: `${head}Two spoons for ${miss}: ${e.tried ? `${e.from === e.end ? `1/${big(e.from)} does not leave` : `from 1/${big(e.from)} to 1/${big(e.end)}, none leaves`} another spoon.` : 'no size lies between the marks.'}`, vars: {}, cup: cup(a, b, e.taken, { tone: { kept: all(e.taken) } }), marks: marks([...(e.tried ? [['at least', `1/${big(e.from)}`], ['at most', `1/${big(e.end)}`]] : []), ...limitMark]) }
          else if (e.stop) yield { at: 'close', say: `${head}${e.why === 'limit' ? `1/${big(e.x)} would leave ${big(e.left / gcdOf(e.left, e.whole))}/${big(e.whole / gcdOf(e.left, e.whole))}, less than ${e.parts - 1} times 1/${big(e.limit)}. Too large` : e.why === 'full' ? `1/${big(e.x)} leaves nothing for the other ${e.parts - 1}. Too large` : `1/${big(e.x)} is not smaller than the spoon before`}, so stop here.`, vars: {}, cup: cup(a, b, e.taken, { tone: { kept: all(e.taken) } }), marks: marks([['too large', `1/${big(e.x)}`], ...limitMark]) }
          else yield { at: [...grow, 'take'], say: `${head}${fresh ? `The first holds at least a ${['', '', 'half', 'third', 'quarter', 'fifth', 'sixth'][e.parts] ?? 'part'} of ${miss}. Take 1/${big(e.x)}` : `Now take 1/${big(e.x)}`}. Then ${big(e.left)}/${big(e.whole)} is missing.`, vars: {}, cup: cup(a, b, [...e.taken, e.x], { now: [e.taken.length], tone: { kept: all(e.taken) } }), marks: marks(limitMark) }
        }
        yield { at: 'end', say: `Nothing better fits between the marks. Return ${listed(best.map(big))}.`, vars: {}, cup: cup(a, b, best, { tone: { good: all(best) } }), marks: marks([]) }
        return best
      },
      code: {
        python: `
from math import gcd


def fewest_spoons(a, b):
    g = gcd(a, b)                                         #@ short
    if a == g:
        return [b // g]                                   #@ single
    best = []
    limit = 0           # the largest number that would still be better than best

    def last_two(p, q, last, taken):
        nonlocal best, limit
        high = (2 * q - 1) // p                           #@ two
        if best:
            high = min(high, limit - 1)
        for x in range(high, last, -1):
            left, whole = p * x - q, q * x                #@ two
            if left <= 0 or best and left * limit < whole:
                return
            if whole % left == 0:
                best = taken + [x, whole // left]         #@ fits
                limit = best[-1] - 1                      #@ fits
                return

    # p/q is missing, and parts spoons smaller than 1/last have to fill it
    def seek(p, q, last, parts, taken):
        if parts == 2:
            last_two(p, q, last, taken)
            return
        x = (parts * q - 1) // p
        while True:
            if best:
                x = min(x, limit - parts + 1)
            left, whole = p * x - q, q * x
            if x <= last or left <= 0 or best and left * limit < (parts - 1) * whole:
                return                                    #@ close
            g = gcd(left, whole)                          #@ take
            seek(left // g, whole // g, x, parts - 1, taken + [x])   #@ take
            x -= 1

    parts = 2
    while not best:
        seek(a // g, b // g, 1, parts, [])                #@ grow
        parts += 1
    return best                                           #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function fewestSpoons(a, b) {
  const g = gcd(a, b);                                    //@ short
  if (a === g) return [b / g];                            //@ single
  let best = [];
  let limit = 0;   // the largest number that would still be better than best

  function lastTwo(p, q, last, taken) {
    let high = Math.floor((2 * q - 1) / p);               //@ two
    if (best.length) high = Math.min(high, limit - 1);
    for (let x = high; x > last; x--) {
      const left = p * x - q, whole = q * x;              //@ two
      if (left <= 0 || (best.length && left * limit < whole)) return;
      if (whole % left === 0) {
        best = [...taken, x, whole / left];               //@ fits
        limit = whole / left - 1;                         //@ fits
        return;
      }
    }
  }

  // p/q is missing, and parts spoons smaller than 1/last have to fill it
  function seek(p, q, last, parts, taken) {
    if (parts === 2) {
      lastTwo(p, q, last, taken);
      return;
    }
    for (let x = Math.floor((parts * q - 1) / p); ; x--) {
      if (best.length) x = Math.min(x, limit - parts + 1);
      const left = p * x - q, whole = q * x;
      if (x <= last || left <= 0) return;                 //@ close
      if (best.length && left * limit < (parts - 1) * whole) return;   //@ close
      const g = gcd(left, whole);                         //@ take
      seek(left / g, whole / g, x, parts - 1, [...taken, x]);   //@ take
    }
  }

  for (let parts = 2; best.length === 0; parts++) {
    seek(a / g, b / g, 1, parts, []);                     //@ grow
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] taken, best;
  static long limit;   // the largest number that would still be better than best

  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static void lastTwo(long p, long q, long last) {
    long high = (2 * q - 1) / p;                          //@ two
    if (best != null) high = Math.min(high, limit - 1);
    for (long x = high; x > last; x--) {
      long left = p * x - q, whole = q * x;               //@ two
      if (left <= 0 || (best != null && left * limit < whole)) return;
      if (whole % left == 0) {
        best = taken.clone();                             //@ fits
        best[best.length - 2] = (int) x;                  //@ fits
        best[best.length - 1] = (int) (whole / left);     //@ fits
        limit = whole / left - 1;                         //@ fits
        return;
      }
    }
  }

  // p/q is missing, and parts spoons smaller than 1/last have to fill it
  static void seek(long p, long q, long last, int parts) {
    if (parts == 2) {
      lastTwo(p, q, last);
      return;
    }
    for (long x = (parts * q - 1) / p; ; x--) {
      if (best != null) x = Math.min(x, limit - parts + 1);
      long left = p * x - q, whole = q * x;
      if (x <= last || left <= 0) return;                 //@ close
      if (best != null && left * limit < (parts - 1) * whole) return;   //@ close
      long g = gcd(left, whole);                          //@ take
      taken[taken.length - parts] = (int) x;              //@ take
      seek(left / g, whole / g, x, parts - 1);            //@ take
    }
  }

  static int[] fewestSpoons(int a, int b) {
    int g = (int) gcd(a, b);                              //@ short
    if (a == g) return new int[]{b / g};                  //@ single
    best = null;
    for (int parts = 2; best == null; parts++) {
      taken = new int[parts];
      seek(a / g, b / g, 1, parts);                       //@ grow
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> taken, best;
long long limit_;   // the largest number that would still be better than best

long long gcdOf(long long a, long long b) {
  return b == 0 ? a : gcdOf(b, a % b);
}

void lastTwo(long long p, long long q, long long last) {
  long long high = (2 * q - 1) / p;                       //@ two
  if (!best.empty()) high = min(high, limit_ - 1);
  for (long long x = high; x > last; x--) {
    long long left = p * x - q, whole = q * x;            //@ two
    if (left <= 0 || (!best.empty() && left * limit_ < whole)) return;
    if (whole % left == 0) {
      best = taken;                                       //@ fits
      best.push_back(x);                                  //@ fits
      best.push_back(whole / left);                       //@ fits
      limit_ = whole / left - 1;                          //@ fits
      return;
    }
  }
}

// p/q is missing, and parts spoons smaller than 1/last have to fill it
void seek(long long p, long long q, long long last, int parts) {
  if (parts == 2) {
    lastTwo(p, q, last);
    return;
  }
  for (long long x = (parts * q - 1) / p; ; x--) {
    if (!best.empty()) x = min(x, limit_ - parts + 1);
    long long left = p * x - q, whole = q * x;
    if (x <= last || left <= 0) return;                   //@ close
    if (!best.empty() && left * limit_ < (parts - 1) * whole) return;   //@ close
    long long g = gcdOf(left, whole);                     //@ take
    taken.push_back(x);                                   //@ take
    seek(left / g, whole / g, x, parts - 1);              //@ take
    taken.pop_back();
  }
}

vector<int> fewestSpoons(int a, int b) {
  int g = gcdOf(a, b);                                    //@ short
  if (a == g) return {b / g};                             //@ single
  taken.clear();
  best.clear();
  for (int parts = 2; best.empty(); parts++) {
    seek(a / g, b / g, 1, parts);                         //@ grow
  }
  return best;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always takes the largest spoon that fits',
      js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function fewestSpoons(a, b) {
  const taken = [];
  while (a > 0 && b < 2 ** 50) {
    const x = Math.ceil(b / a);
    taken.push(x);
    a = a * x - b;
    b *= x;
    const g = gcd(a, b);
    a /= g;
    b /= g;
  }
  return taken;
}
`,
    },
    ...[
      ['Uses a spoon twice', { high: '(2 * q) / p', last: 'x >= last', from: '(parts * q) / p', close: 'x < last' }],
      ['Is content with the first way', { first: true }],
      ['Begins with the largest spoon that fits', { greedy: true }],
      ['Looks one spoon too short', { from: '((parts - 1) * q) / p' }],
      ['Does not shorten the fraction', { long: true }],
      ['Looks only at spoons down to 1/10,000', { cap: true }],
    ].map(([name, { high = '(2 * q - 1) / p', last = 'x > last', from = '(parts * q - 1) / p', close = 'x <= last', first, greedy, long, cap }]) => ({
      name,
      js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function fewestSpoons(a, b) {
  const g = ${long ? '1' : 'gcd(a, b)'};
  if (a === g) return [b / g];
  let best = [];
  let limit = ${cap ? '10000' : 'Infinity'};
  const small = (left, whole, others) => limit < Infinity && left * limit < others * whole;
  function lastTwo(p, q, last, taken) {
    for (let x = Math.min(Math.floor(${high}), limit - 1); ${last}; x--) {
      const left = p * x - q, whole = q * x;
      if (left <= 0 || small(left, whole, 1)) return;
      if (whole % left === 0) {
        best = [...taken, x, whole / left];
        limit = whole / left - 1;
        return;
      }
    }
  }
  function seek(p, q, last, parts, taken) {
    if (parts === 2) {
      lastTwo(p, q, last, taken);
      return;
    }
    for (let x = ${greedy ? 'taken.length === 0 ? Math.ceil(q / p) : ' : ''}Math.floor(${from}); ; x--) {
      x = Math.min(x, limit - parts + 1);
      const left = p * x - q, whole = q * x;
      if (${first ? 'best.length || ' : ''}${close} || left <= 0 || small(left, whole, parts - 1)) return;
      const g = gcd(left, whole);
      seek(left / g, whole / g, x, parts - 1, [...taken, x]);
    }
  }
  for (let parts = 2; best.length === 0 && parts < 9; parts++) seek(a / g, b / g, 1, parts, []);
  return best;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Taking the largest spoon each time', text: 'The largest spoon that fits always leads to an end, because the number above the line gets smaller each time. But the numbers below the line explode, and the last spoons become absurdly small. It often needs more of them, too.', wrong: 'Always takes the largest spoon that fits', shows: { a: 5, b: 22 } },
    { title: 'Forgetting that each spoon is there once', text: '2/5 is 1/5 + 1/5, but there is only one such spoon. Every spoon has to be smaller than the one before, for the last two as well.', wrong: 'Uses a spoon twice', shows: { a: 2, b: 5 } },
    { title: 'Stopping at the first way', text: 'The first way with the fewest spoons is not always the best of its kind. Use it as a limit and go on. That costs little, because the marks close in with every find.', wrong: 'Is content with the first way', shows: { a: 7, b: 19 } },
    { title: 'A limit out of thin air', text: 'It is tempting to allow only spoons down to a size that looks safe. But a fraction with a two-digit number may need one below 1/10,000. A limit has to come from a way that was really found.', wrong: 'Looks only at spoons down to 1/10,000', shows: { a: 31, b: 47 } },
  ],
  questions: [
    { q: 'Is there always a way at all?', a: 'Yes. Take the largest spoon that fits, again and again. What is missing then has a smaller number above the line each time, so after at most a steps nothing is missing. This way is not short, but it proves that the search comes to an end.' },
    { q: 'Why does the loop go from small spoons to large ones?', a: 'If all spoons are about equally large, the smallest of them is as large as it can be. So good ways are found at the beginning, and their limit cuts the rest. In the other order the first ways have one huge spoon and very tiny ones.' },
    { q: 'Do 64 bits suffice?', a: 'For numbers up to 300 they do. The largest product that comes up in this search has 14 digits. It is important to shorten each fraction at once, or the numbers below the line multiply without need.' },
    { q: 'How many spoons may be needed?', a: 'Up to 300 never more than six. 732/733 is the first fraction that takes seven. Nobody knows a simple formula for the number, and for 4/n it is an open question whether three are always enough if a spoon may be used twice.' },
    { q: 'Could the last two spoons be found without a loop?', a: 'Yes. Two spoons that fill p/q belong to two divisors of q without a common factor whose sum is a multiple of p. If q can be split into primes quickly, that saves the loop, and larger fractions come within reach.' },
  ],
  related: ['shortest-way-to-a-power', 'numbers-that-add-up-to-a-target', 'slide-fifteen-tiles-into-order'],
}
