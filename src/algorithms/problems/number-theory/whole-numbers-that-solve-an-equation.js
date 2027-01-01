const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
// How many rails of the first kind the common divisor takes
function count(big, small, u = 0, v = 1) {
  const times = Math.floor(big / small), rest = big - times * small
  return rest ? count(small, rest, v, u - times * v) : v
}
const rails = (n, cm) => `${n} ${n === 1 ? 'rail' : 'rails'} of ${cm}`
// The wanted length above, and below it x rails of a, y rails of b and the gap at the end.
function track(c, a, x, b, y, look) {
  const bars = [[0, c, `${c} cm`]], tone = { [look ?? 'kept']: [0], now: [], pair: [], bad: [] }
  const name = (cm) => ((cm * 268) / c > String(cm).length * 7.6 + 12 ? String(cm) : '')
  let at = 0
  const lay = (cm, kind) => { tone[kind].push(bars.length); bars.push([at, at + cm, name(cm)]); at += cm }
  range(0, x).forEach(() => lay(a, 'now'))
  range(0, y).forEach(() => lay(b, 'pair'))
  if (at < c) lay(c - at, 'bad')
  return { bars, row: bars.map((_, i) => (i ? 1 : 0)), tone }
}
// The shortest length that both kinds can make alone: x rails of a above, y rails of b below.
function exchange(c, a, b) {
  const g = gcd(a, b), up = range(0, b / g), down = range(0, a / g)
  return { bars: [...up.map((i) => [i * a, i * a + a, String(a)]), ...down.map((i) => [i * b, i * b + b, String(b)])], row: [...up.map(() => 0), ...down.map(() => 1)], tone: { now: up, pair: down.map((i) => up.length + i) } }
}

export default {
  rank: 758,
  title: 'Whole numbers that solve an equation',
  known: ['linear Diophantine equation', 'extended Euclidean algorithm'],
  also: ['ax + by = c in whole numbers', 'two variable integer equation', 'smallest non-negative solution of ax + by = c'],
  level: 'medium',
  sections: ['geometry'],
  tags: ['remainders', 'cycle finding', 'maths'],
  topics: [],
  about: 'Find whole numbers x and y with a · x + b · y = c, take the smallest x, or say that there are none.',

  task: [
    'A straight track for a toy train is to be exactly `c` centimetres long. There are rails of `a` and rails of `b` centimetres, as many as you like, but none of them may be sawn. The rails of `a` centimetres are hard to get, so use as few of them as possible.',
    'Return two numbers: how many rails of `a` centimetres you need, and how many of `b`. If no track fits exactly, return an empty list. In numbers: find whole numbers x and y, neither of them below 0, with `a · x + b · y = c`, and take the smallest x that works.',
  ],
  call: {
    name: 'railsForTrack',
    takes: {
      a: { type: 'int', label: 'First rail, a', min: 1, max: 90000000, most: 12 },
      b: { type: 'int', label: 'Second rail, b', min: 1, max: 90000000, most: 12 },
      c: { type: 'long', label: 'Length of the track, c', min: 1, max: 1000000000000000, most: 60 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { a: 6, b: 10, c: 48 }, out: [3, 3], why: '3 rails of 6 and 3 rails of 10 are 18 + 30 = 48. Eight rails of 6 would fit too, but that takes more of the first kind.' },
    { in: { a: 6, b: 9, c: 20 }, out: [], why: 'Every track of 6s and 9s has a length that can be divided by 3, and 20 cannot.' },
    { in: { a: 5, b: 7, c: 23 }, out: [], why: 'Take 0, 1, 2, 3 or 4 rails of 5. Then 23, 18, 13, 8 or 3 centimetres are left, and none of these can be divided by 7.' },
    { in: { a: 4, b: 5, c: 30 }, out: [0, 6], why: 'Six rails of 5 fit exactly. Not one of the first kind is needed.' },
  ],
  limits: [
    { is: 'a and b from 1 to 90,000,000', so: 'Up to 90 million numbers of rails are worth a try. That works, but there is a way with about 40 divisions.' },
    { is: 'c from 1 to 1,000,000,000,000,000', so: 'With short rails the answer is as long as c itself, so it needs 64 bits. A product with c does not fit even there.', met: ({ c }) => c === 1e15 },
  ],
  hints: [
    'Put 0, 1, 2 and so on rails of 6 into a track of 48 and fill up with rails of 10. Write down the gap at the end each time. How long can you go on before a gap comes for the second time?',
    'How many rails of 6 are exactly as long as some rails of 10? What does it mean for a track if you exchange them?',
    'Let rails be taken away, too: two rails of 6 less one of 10 are 2 centimetres. Can you reach 48 with that, and then get rid of the numbers below 0?',
  ],
  asks: {
    views: { track: { type: 'intervals', label: 'the wanted length, and the rails below it' } },
    *steps({ a, b, c }) {
      yield { say: 'The track is to be 48 cm long. There are rails of 6 and rails of 10 cm.', vars: { a, b, c }, track: { bars: [[0, c, `${c} cm`], [0, a, '6'], [14, 14 + b, '10']], row: [0, 1, 1], tone: { kept: [0], now: [1], pair: [2] } } }
      yield { say: 'One rail of 6 and four of 10 are 46 cm. There is no rail for the last 2, and none may be sawn.', vars: { a, b, c }, track: track(c, a, 1, b, 4) }
      yield { say: 'Eight rails of 6 fit exactly. But these are the ones that are hard to get.', vars: { a, b, c }, track: track(c, a, 8, b, 0, 'good') }
      yield { say: '3 rails of 6 and 3 rails of 10 fit as well: 18 + 30 = 48. With 0, 1 or 2 rails of 6 there is always a gap, so the answer is 3 and 3.', vars: { a, b, c }, track: track(c, a, 3, b, 3, 'good') }
    },
  },
  cases: [
    { name: 'Only the first kind', in: { a: 7, b: 5, c: 21 } },
    { name: 'Too short for any rail', in: { a: 5, b: 7, c: 3 } },
    { name: 'One rail goes into the other', in: { a: 3, b: 12, c: 33 } },
    { name: 'Both rails are alike', in: { a: 8, b: 8, c: 40 } },
    { name: 'The longest track that does not work', in: { a: 7, b: 9, c: 47 } },
    { name: 'One centimetre more', in: { a: 7, b: 9, c: 48 } },
    { name: 'All rails of the first kind but one', in: { a: 5, b: 12, c: 60 } },
    { name: 'A number with sixteen digits', in: { a: 90000000, b: 1, c: 1000000000000000 } },
    { name: 'Two long rails', in: { a: 56789012, b: 89999999, c: 992413203700000 } },
    { name: 'Two long rails and no answer', in: { a: 89999998, b: 90000000, c: 999999999999999 } },
    { name: 'Everything is 1', in: { a: 1, b: 1, c: 1 } },
  ],
  large: [1000, 1000000, 90000000],
  random(r, n) {
    if (!n) return { a: r.int(2, 12), b: r.int(2, 12), c: r.int(5, 60) }
    const a = r.int(1000000, 11000000), b = r.int(Math.ceil(n / 2), n)
    return { a, b, c: a * r.int(0, b - 1) + b * r.int(0, 1000) + r.int(0, 1) }
  },
  // All but one of the numbers of rails have to be tried.
  worst(n) {
    let a = 11000003
    while (gcd(a, n) > 1) a--
    return { a, b: n, c: a * (n - 1) + n }
  },

  approaches: [
    {
      id: 'try-every-number',
      name: 'Try 0, 1, 2 and so on rails of the first kind',
      time: 'O(c / a)', space: 'O(1)', growth: false,
      cost: 'One division for each attempt. With rails of 2 and 4 cm and an odd length of nearly a quadrillion there is no answer, and it takes 500 trillion attempts to find that out.',
      idea: 'Lay no rail of the first kind, then one, then two. Each time look at what is left of the track. If the second kind divides it without a rest, the track fits.',
      right: 'The numbers are tried from below, and none is left out. So the first one that fits is the smallest. When the first kind alone is longer than the track, more of them cannot fit either.',
      use: 'For short tracks, and to check the faster ways.',
      views: { track: { type: 'intervals', label: 'the wanted length, and the rails below it' } },
      *steps({ a, b, c }) {
        for (let x = 0; a * x <= c; x++) {
          const left = c - a * x, y = Math.floor(left / b), open = left % b
          const start = x ? `With ${rails(x, a)}, ${left} cm are left.` : `Without a rail of ${a} all ${c} cm are left.`
          if (open === 0) {
            yield { at: ['try', 'fits'], say: `${start} ${left ? `${b} goes into ${left} exactly ${y} ${y === 1 ? 'time' : 'times'}` : 'Nothing is missing'}, so the track fits: ${x} and ${y}.`, vars: { x, left }, track: track(c, a, x, b, y, 'good') }
            return [x, y]
          }
          yield { at: ['try', 'fits'], say: `${start} ${y ? `${rails(y, b)} ${y === 1 ? 'is' : 'are'} ${y * b}, so a gap of ${open} stays.` : `That is too short for a rail of ${b}.`}`, vars: { x, left }, track: track(c, a, x, b, y) }
        }
        const x = Math.floor(c / a) + 1
        yield { at: 'none', say: `${rails(x, a)} would be ${a * x} cm, longer than the track. No number is left to try, so there is no answer.`, vars: { x } }
        return []
      },
      code: {
        python: `
def rails_for_track(a, b, c):
    x = 0
    while a * x <= c:
        left = c - a * x               #@ try
        if left % b == 0:              #@ fits
            return [x, left // b]
        x += 1
    return []                          #@ none
`,
        js: `
function railsForTrack(a, b, c) {
  for (let x = 0; a * x <= c; x++) {
    const left = c - a * x;            //@ try
    if (left % b === 0) {              //@ fits
      return [x, left / b];
    }
  }
  return [];                           //@ none
}
`,
        java: `
class Solution {
  static long[] railsForTrack(int a, int b, long c) {
    for (long x = 0; a * x <= c; x++) {
      long left = c - a * x;           //@ try
      if (left % b == 0) {             //@ fits
        return new long[] {x, left / b};
      }
    }
    return new long[0];                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> railsForTrack(int a, int b, long long c) {
  for (long long x = 0; a * x <= c; x++) {
    long long left = c - a * x;        //@ try
    if (left % b == 0) {               //@ fits
      return {x, left / b};
    }
  }
  return {};                           //@ none
}
`,
      },
    },
    {
      id: 'until-a-gap-comes-again',
      name: 'Stop when the first gap comes again',
      time: 'O(b)', space: 'O(1)',
      cost: 'There are at most b different gaps, so after b attempts it is over, however long the track is. With b = 90,000,000 that takes a moment, but it does end.',
      idea: [
        'Lay as many rails of the second kind as fit, and look at the gap at the end. If one rail of the first kind is added, the gap gets smaller by its length. If that is not possible, take rails of the second kind out until it is.',
        'So the next gap depends on the last one only. Once the first gap is back, all others come again in the same order. If none of them was 0, none ever will be.',
        'You can see it in the rails, too. Five rails of 6 are exactly as long as three of 10. A track with five or more rails of 6 can therefore exchange them, and the smallest answer has at most four.',
      ],
      right: 'The gap is what `c - a · x` leaves when it is divided by `b`. It is below `b`, so a value has to come again after at most `b` steps. The step can also be done backwards, so no gap comes twice before the first one does. If the track fits for some `x`, a gap of 0 is among them, and the first such `x` is the smallest one.',
      use: 'When one of the rails is short, below some million. It needs no more than adding and comparing.',
      views: { track: { type: 'intervals', label: 'the wanted length, and the rails below it' }, gaps: { type: 'grid', label: 'the gap for each number of rails' } },
      *steps({ a, b, c }) {
        const seen = [], first = c % b, g = gcd(a, b), short = (a / g) * b <= c && b > g && a > g
        const gaps = (tone = {}) => { const from = Math.max(0, seen.length - 7), some = seen.slice(from), mark = Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((i) => i >= from).map((i) => [1, i - from])])); return { rows: [some.map((_, i) => from + i), some], left: [`of ${a}`, 'gap'], tone: mark } }
        let open = first
        for (let x = 0; a * x <= c; x++) {
          const y = Math.floor((c - a * x) / b)
          if (x === 0) {
            seen.push(open)
            yield { at: 'start', say: y ? `Without a rail of ${a}: ${rails(y, b)} ${y === 1 ? 'is' : 'are'} ${y * b} cm, and a gap of ${open} stays.` : `The track is too short for a rail of ${b}. So the gap is the whole track, ${open} cm.`, vars: { x, gap: open }, track: track(c, a, x, b, y), gaps: gaps({ now: [0] }) }
            if (open && short) yield { at: [], say: `How long can this go on? ${rails(b / g, a)} are as long as ${rails(a / g, b)}, so with ${b / g} of them the gap would be ${open} again. An answer has fewer, or there is none.`, vars: { x, gap: open }, track: exchange(c, a, b), gaps: gaps({ now: [0] }) }
          }
          if (open === 0) {
            yield { at: 'fits', say: `There is no gap. So ${rails(x, a)} and ${rails(y, b)} are the answer, and no smaller number of ${a}s came up without a gap.`.replace(', and no smaller', x ? ', and no smaller' : '. No smaller').replace(/\. No smaller.*/, '.'), vars: { x, gap: open }, track: track(c, a, x, b, y, 'good'), gaps: gaps({ good: [x] }) }
            return [x, y]
          }
          const old = open
          open = (open + b - (a % b)) % b
          const fewer = (a + open - old) / b, more = a * (x + 1) <= c
          seen.push(open)
          if (more) yield { at: 'more', say: `One rail of ${a} more. ${fewer === 0 ? `It goes into the gap of ${old}, and ${open ? `${open} cm ${open === 1 ? 'stays' : 'stay'} open` : 'nothing stays open'}.` : `The gap of ${old} is too small, so ${fewer === 1 ? `one rail of ${b} goes` : `${fewer} rails of ${b} go`}: ${old} + ${fewer * b} - ${a} = ${open}.`}`, vars: { x: x + 1, gap: open }, track: track(c, a, x + 1, b, y - fewer), gaps: gaps({ now: [x + 1] }) }
          if (open === first) {
            yield { at: ['again', 'none'], say: `The first gap is back: ${rails(b / g, a)} ${b === g ? 'is' : 'are'} as long as ${rails(a / g, b)}. From here on the same gaps come again and never a 0, so there is no answer.`, vars: { x: x + 1, gap: open }, ...(more && { track: short ? exchange(c, a, b) : track(c, a, x + 1, b, y - fewer) }), gaps: gaps({ bad: [0, x + 1] }) }
            return []
          }
          if (!more) {
            seen.pop()
            yield { at: 'none', say: `${rails(x + 1, a)} would be ${a * (x + 1)} cm, longer than the track. There was a gap each time, so there is no answer.`, vars: { x: x + 1, gap: open }, gaps: gaps({ bad: range(0, x + 1) }) }
            return []
          }
        }
      },
      code: {
        python: `
def rails_for_track(a, b, c):
    first = c % b                      #@ start
    gap, x = first, 0                  #@ start
    while a * x <= c:
        if gap == 0:                   #@ fits
            return [x, (c - a * x) // b]
        gap = (gap - a) % b            #@ more
        x += 1                         #@ more
        if gap == first:               #@ again
            break
    return []                          #@ none
`,
        js: `
function railsForTrack(a, b, c) {
  const first = c % b, part = a % b;   //@ start
  let gap = first;                     //@ start
  for (let x = 0; a * x <= c; x++) {
    if (gap === 0) {                   //@ fits
      return [x, (c - a * x) / b];
    }
    gap -= part;                       //@ more
    if (gap < 0) gap += b;             //@ more
    if (gap === first) break;          //@ again
  }
  return [];                           //@ none
}
`,
        java: `
class Solution {
  static long[] railsForTrack(int a, int b, long c) {
    int first = (int) (c % b), part = a % b;   //@ start
    int gap = first;                   //@ start
    for (long x = 0; a * x <= c; x++) {
      if (gap == 0) {                  //@ fits
        return new long[] {x, (c - a * x) / b};
      }
      gap -= part;                     //@ more
      if (gap < 0) gap += b;           //@ more
      if (gap == first) break;         //@ again
    }
    return new long[0];                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> railsForTrack(int a, int b, long long c) {
  int first = c % b, part = a % b;     //@ start
  int gap = first;                     //@ start
  for (long long x = 0; a * x <= c; x++) {
    if (gap == 0) {                    //@ fits
      return {x, (c - a * x) / b};
    }
    gap -= part;                       //@ more
    if (gap < 0) gap += b;             //@ more
    if (gap == first) break;           //@ again
  }
  return {};                           //@ none
}
`,
      },
    },
    {
      id: 'one-answer-then-steps',
      name: 'Find any answer, then go to the smallest',
      time: 'O(log b)', space: 'O(1)',
      cost: 'About 40 divisions for the common divisor, and after that a handful of calculations, no matter how long the track is.',
      idea: [
        'First allow that rails are taken away as well. Then the search for the greatest common divisor shows how to make this divisor: every rest in it is made of the two numbers before. Keep count of the rails of the first kind, and in the end you have, say, 2 = 6 + 6 - 10.',
        'Every track is a multiple of this divisor `g`. If `c` is none, there is no answer. If it is, multiply: 48 is 24 times 2, so it takes 48 rails of 6 and -24 of 10. That adds up, but nobody can lay it.',
        'Now exchange. Five rails of 6 are as long as three of 10. So all answers stand in a line, a fixed step of `b / g` apart: 48, 43, 38 and so on, down to 3 and -2. The smallest one not below 0 is the rest by this step.',
        'One thing can still go wrong: this smallest number of rails may be longer than the track. Then there is no answer, because more of them would be longer still.',
      ],
      right: [
        'Let two answers have the same length. Then what one has more of the first kind, the other has more of the second: `a · d = b · e`. Divide both sides by the common divisor `g`. Now `a / g` and `b / g` have no factor in common, so `b / g` must divide `d`. So there are no answers between the steps, and walking in steps of `b / g` misses none.',
        'Exactly one of them lies from 0 to `b / g - 1`. All others are below 0 or larger. So it is the smallest possible number, and if it leaves less than nothing for the second kind, no other number can do better.',
      ],
      use: 'The usual way, and the only one when both numbers are large.',
      views: { made: { type: 'grid', label: 'rails of the first kind for each length' }, all: { type: 'grid', label: 'all answers, a fixed step apart' } },
      *steps({ a, b, c }) {
        const rows = [[b, 0], [a, 1]], g = gcd(a, b), step = b / g, other = a / g
        const made = (tone) => { const from = Math.max(0, rows.length - 6), some = rows.slice(from); return { rows: [some.map((r) => r[0]), some.map((r) => r[1])], left: ['cm', `of ${a}`], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((r) => r >= from).flatMap((r) => [[0, r - from], [1, r - from]])])) } }
        const fits = c % g === 0, s = count(b, a), first = (c / g) * s, best = ((first % step) + step) % step, y = (x) => (c - a * x) / b
        // From left to right in steps downwards: the first answer, the best one and its neighbours
        const top = Math.max(first, best + step), low = Math.min(first, best - step), full = fits ? range(0, (top - low) / step + 1).map((i) => top - i * step) : []
        const line = full.length < 8 ? full : first > best ? [...full.slice(0, 2), '…', ...full.slice(-4)] : [...full.slice(0, 4), '…', ...full.slice(-2)]
        const col = (x) => line.indexOf(x), both = (x) => [[0, col(x)], [1, col(x)]]
        const all = (some, tone) => ({ rows: [line.map((x) => (some(x) ? x : '')), line.map((x) => (some(x) ? (x === '…' ? '…' : y(x)) : ''))], left: [`of ${a}`, `of ${b}`], tone })
        const vars = (more = {}) => ({ big: rows.at(-2)[0], small: rows.at(-1)[0], ...more })
        yield { at: 'start', say: `Allow rails to be taken away again, and keep count of the rails of ${a} only. ${b} cm need none of them, ${a} cm need one.`, vars: vars(), made: made({ now: [0, 1] }), ...(fits && { all: all(() => false) }) }
        while (rows.at(-1)[0] > 0) {
          const [[big, u], [small, v]] = rows.slice(-2), times = Math.floor(big / small), rest = big - times * small, count = u - times * v, tens = (rest - a * count) / b
          if (rest === 0) break
          rows.push([rest, count])
          yield { at: 'divide', say: times ? `${small} goes ${times === 1 ? 'once' : times === 2 ? 'twice' : `${times} times`} into ${big}, and ${rest} ${rest === 1 ? 'is' : 'are'} left. Do the same with the counts: ${u} - ${times} · ${v < 0 ? `(${v})` : v} = ${count}. So ${rest} cm ${rest === 1 ? 'is' : 'are'} ${count < 0 ? `${rails(tens, b)} less ${rails(-count, a)}` : `${rails(count, a)}${tens ? ` less ${rails(-tens, b)}` : ''}`}: the count of ${a}s is ${count}.` : `${small} does not go into ${big}. So nothing is taken off, and the two change places.`, vars: vars(), made: made({ pair: [rows.length - 3, rows.length - 2], now: [rows.length - 1] }) }
        }
        yield { at: 'common', say: `${rows.at(-1)[0]} goes into ${rows.at(-2)[0]} without a rest, so ${g} is the greatest common divisor of ${a} and ${b}. Every track is a multiple of it, ${fits ? `and ${c} is one too.` : `but ${c} is not. So there is no answer.`}`, vars: vars({ g }), made: made({ [fits ? 'good' : 'bad']: [rows.length - 1] }) }
        if (!fits) return []
        const below = line.filter((x) => x !== '…').flatMap((x) => [...(x < 0 ? [[0, col(x)]] : []), ...(y(x) < 0 ? [[1, col(x)]] : [])])
        yield { at: 'first', say: `${c === g ? `The track is just ${g} cm long, so ${s > 0 ? `it needs ${rails(s, a)}` : `the count is ${s}`}.` : s > 0 ? `${g} cm ${g === 1 ? 'needs' : 'need'} ${rails(s, a)}. ${c} cm are ${c / g} times as long, so they need ${c / g} · ${s} = ${first} rails.` : `For ${g} cm the count is ${s}. ${c} cm are ${c / g} times as long, so it is ${c / g} · ${s < 0 ? `(${s})` : s} = ${first}.`} ${first < 0 ? `Take ${rails(-first, a)} away and lay ${y(first)} of ${b}: the sum is right, but nobody can do that.` : y(first) < 0 ? `That is ${a * first - c} cm too long, so ${rails(-y(first), b)} must go again. Nobody can lay that.` : y(first) ? `The rest of the track are ${rails(y(first), b)}.` : `${rails(first, a)} ${first === 1 ? 'fills' : 'fill'} the track alone.`}`, vars: vars({ g, first }), all: all((x) => x === first, { now: both(first) }) }
        yield { at: 'step', say: `It goes crosswise: ${g > 1 ? `${b} / ${g} = ` : ''}${rails(step, a)} ${step === 1 ? 'is' : 'are'} as long as ${g > 1 ? `${a} / ${g} = ` : ''}${rails(other, b)}, both ${step * a} cm. Exchange them, ${step} for ${other}, and you get all other answers.`, vars: vars({ g, first, step }), all: all(() => true, { pair: both(first), bad: below.filter(([r, k]) => k !== col(first)) }) }
        yield { at: 'least', say: `${best === first ? `${first} is already below ${step}` : `${first} ${first < 0 ? 'plus' : 'less'} full steps of ${step} is ${best}`}. One step further it would be ${best - step}, so ${best} is the smallest number that can be laid.`, vars: vars({ g, first, step, x: best }), all: all(() => true, { now: [[0, col(best)]], bad: below }) }
        if (y(best) < 0) {
          yield { at: 'rest', say: `But ${rails(best, a)} ${best === 1 ? 'is' : 'are'} ${a * best} cm, longer than the track. With more it gets worse, and in each answer one of the numbers is below 0. So none can be laid.`, vars: vars({ g, first, step, x: best }), all: all(() => true, { bad: below }) }
          return []
        }
        yield { at: 'rest', say: `${best ? `${rails(best, a)} ${best === 1 ? 'is' : 'are'} ${a * best} cm. ${y(best) ? `The other ${c - a * best} are ${rails(y(best), b)}.` : 'Nothing is missing.'}` : `No rail of ${a} is needed, the ${c} cm are ${rails(y(best), b)}.`} That is the answer.`, vars: vars({ g, first, step, x: best }), all: all(() => true, { good: both(best), bad: below }) }
        return [best, y(best)]
      },
      code: {
        python: `
def rails_for_track(a, b, c):
    big, small, u, v = b, a, 0, 1      #@ start
    while small > 0:
        times = big // small
        big, small = small, big - times * small   #@ divide
        u, v = v, u - times * v                   #@ divide
    if c % big != 0:                   #@ common
        return []
    first = c // big * u               #@ first
    step = b // big                    #@ step
    x = first % step                   #@ least
    left = c - a * x                   #@ rest
    return [x, left // b] if left >= 0 else []    #@ rest
`,
        js: `
function railsForTrack(a, b, c) {
  let big = b, small = a, u = 0, v = 1;             //@ start
  while (small > 0) {
    const times = Math.floor(big / small);
    [big, small] = [small, big - times * small];    //@ divide
    [u, v] = [v, u - times * v];                    //@ divide
  }
  if (c % big !== 0) return [];        //@ common
  const step = b / big;                //@ step
  // Take off full steps before multiplying, or the product gets too long.
  const first = (c / big) % step * ((u + step) % step);   //@ first
  const x = first % step;              //@ least
  const left = c - a * x;              //@ rest
  return left < 0 ? [] : [x, left / b];             //@ rest
}
`,
        java: `
class Solution {
  static long[] railsForTrack(int a, int b, long c) {
    long big = b, small = a, u = 0, v = 1;          //@ start
    while (small > 0) {
      long times = big / small;
      long rest = big - times * small, count = u - times * v;
      big = small; small = rest;       //@ divide
      u = v; v = count;                //@ divide
    }
    if (c % big != 0) return new long[0];           //@ common
    long step = b / big;               //@ step
    // Take off full steps before multiplying, or the product gets too long.
    long first = (c / big) % step * ((u + step) % step);   //@ first
    long x = first % step;             //@ least
    long left = c - a * x;             //@ rest
    return left < 0 ? new long[0] : new long[] {x, left / b};   //@ rest
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> railsForTrack(int a, int b, long long c) {
  long long big = b, small = a, u = 0, v = 1;       //@ start
  while (small > 0) {
    long long times = big / small;
    long long rest = big - times * small, count = u - times * v;
    big = small; small = rest;         //@ divide
    u = v; v = count;                  //@ divide
  }
  if (c % big != 0) return {};         //@ common
  long long step = b / big;            //@ step
  // Take off full steps before multiplying, or the product gets too long.
  long long first = (c / big) % step * ((u + step) % step);   //@ first
  long long x = first % step;          //@ least
  long long left = c - a * x;          //@ rest
  if (left < 0) return {};             //@ rest
  return {x, left / b};
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lays the second kind until no more fits',
      js: `
function railsForTrack(a, b, c) {
  const left = c % b;
  return left % a === 0 ? [left / a, (c - left) / b] : [];
}
`,
    },
    {
      name: 'Goes down in steps of b instead of b / g',
      js: `
function railsForTrack(a, b, c) {
  let big = b, small = a, u = 0, v = 1;
  while (small > 0) {
    const times = Math.floor(big / small);
    [big, small] = [small, big - times * small];
    [u, v] = [v, u - times * v];
  }
  if (c % big !== 0) return [];
  const x = Number(((BigInt(c / big) * BigInt(u)) % BigInt(b) + BigInt(b)) % BigInt(b));
  const left = c - a * x;
  return left < 0 ? [] : [x, left / b];
}
`,
    },
    {
      name: 'Does not look whether the second number is below 0',
      js: `
function railsForTrack(a, b, c) {
  const gcd = (p, q) => (q ? gcd(q, p % q) : p), g = gcd(a, b);
  if (c % g !== 0) return [];
  let x = 0, gap = c % b;
  while (gap !== 0) { gap = (gap + b - a % b) % b; x++; }
  return [x, (c - a * x) / b];
}
`,
    },
    {
      name: 'Never asks whether the divisor goes into the length',
      js: `
function railsForTrack(a, b, c) {
  let big = b, small = a, u = 0, v = 1;
  while (small > 0) {
    const times = Math.floor(big / small);
    [big, small] = [small, big - times * small];
    [u, v] = [v, u - times * v];
  }
  const step = b / big;
  const x = Math.floor(c / big) % step * ((u + step) % step) % step;
  const left = c - a * x;
  return left < 0 ? [] : [x, Math.floor(left / b)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Laying the long rails first', text: 'Four rails of 10 leave 8 cm, and no rail of 6 fits exactly in there. That does not mean that no track fits. One rail of 10 less leaves 18, and that is three rails of 6.', wrong: 'Lays the second kind until no more fits', shows: { a: 6, b: 10, c: 48 } },
    { title: 'Taking steps that are too large', text: 'Ten rails of 6 are as long as six of 10, so steps of 10 lead from answer to answer, too. But they jump over every second one. The shortest exchange is five for three. Divide both numbers by the common divisor first.', wrong: 'Goes down in steps of b instead of b / g', shows: { a: 6, b: 10, c: 48 } },
    { title: 'Believing that the divisor settles it', text: '5 and 7 have only the divisor 1, and it goes into every length. All the same 23 cannot be laid: 6 rails of 5 are 30 cm, and then -1 rail of 7 would be needed. If the divisor does not go into the length, there is surely no answer. If it does, you still have to look.', wrong: 'Does not look whether the second number is below 0', shows: { a: 5, b: 7, c: 23 } },
    { title: 'Forgetting the divisor', text: 'Rails of 6 and 9 only make multiples of 3. For 20 the calculation still gives some number, but the track is 18 cm long. So ask first whether the divisor goes into the length.', wrong: 'Never asks whether the divisor goes into the length', shows: { a: 6, b: 9, c: 20 } },
    { title: 'Multiplying the full length', text: 'The length may have 16 digits and the count 8. Their product has up to 23, and that does not fit into 64 bits. Only the rest by `b / g` is wanted, so take the rest of both numbers first and multiply then.' },
  ],
  questions: [
    { q: 'What is such an equation called?', a: 'A linear Diophantine equation, after Diophantus of Alexandria, who wrote about equations with whole numbers some 1,700 years ago. Linear means that there are no squares or higher powers in it.' },
    { q: 'How many different tracks are there?', a: 'Begin with the smallest number and add `b / g` as long as the first kind is not longer than the track. For 48 cm that gives 3 and 8, so there are two. If numbers below 0 were allowed, there would be infinitely many, or none at all.' },
    { q: 'What if the total number of rails should be small?', a: 'Then use as many of the longer kind as possible. The answers stand in a line, and with each step the total changes by the same amount. So the best one is at one of the two ends of the part without numbers below 0.' },
    { q: 'Is there a length from which every track works?', a: 'Yes, if the two numbers have no common divisor but 1. The longest track that does not work is then `a · b - a - b`. For 5 and 7 that is 23, the length from the third example. From 24 on everything works.' },
    { q: 'How is this related to dividing with remainders?', a: 'It is the same question. If `a · x` is to leave the rest `c` when divided by `b`, then `a · x` and `c` differ by a multiple of `b`, and this multiple is the `y`. For `c` = 1 the `x` is the inverse of `a`.' },
  ],
  related: ['common-divisor-as-a-sum', 'largest-amount-that-cannot-be-paid', 'inverse-for-dividing-with-remainders', 'number-from-its-remainders'],
}
