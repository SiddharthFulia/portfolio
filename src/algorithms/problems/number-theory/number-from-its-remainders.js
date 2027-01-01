const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const common = (a, b) => (b ? common(b, a % b) : a)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const ticks = (n) => `${n} ${n === 1 ? 'tick' : 'ticks'}`
const jumpsOf = (n) => `${n} ${n === 1 ? 'jump' : 'jumps'}`
const roundOf = (sizes) => sizes.reduce((all, s) => (all / common(all, s)) * s, 1)
const MOST = 999999999999999
const WIDE = 12 // places of a ring that are drawn one by one

// All rings below each other, each with its places
const rings = (sizes, shown, t, look) => {
  if (Math.max(...sizes) > WIDE) return { rows: sizes.map((s, i) => [t % s, shown[i]]), top: ['now', 'photo'], left: sizes, tone: { [look ?? 'now']: sizes.flatMap((s, i) => (t % s === shown[i] ? [[i, 0]] : [])) } }
  const tone = { pair: sizes.map((_, i) => [i, shown[i]]), now: [], good: [], bad: [] }
  sizes.forEach((s, i) => tone[t % s === shown[i] ? 'good' : look ?? 'now'].push([i, t % s]))
  return { rows: sizes.map((s) => range(0, s)), left: sizes, tone }
}
// One ring, with the last jump as an arrow
const ringRow = (size, now, photo, from) => {
  const fits = now === photo
  if (size > WIDE) return { rows: [[now, photo]], top: ['now', 'photo'], tone: { [fits ? 'good' : 'now']: [[0, 0]], pair: [[0, 1]] } }
  return { rows: [range(0, size)], tone: { pair: [[0, photo]], [fits ? 'good' : 'now']: [[0, now]] }, ...(from !== undefined && from !== now && { arrows: [[[0, from], [0, now]]] }) }
}
// The times on a line at which all rings so far fit
const times = (time, step, to, tone = 'now') => {
  const points = []
  for (let t = time % step; t <= to && points.length < 20; t += step) points.push(t)
  if (!points.includes(time)) points.push(time)
  return { from: 0, to, points, tone: { kept: points, [tone]: [time] }, at: { time } }
}
const inverse = (a, m) => range(0, m).find((x) => (x * a) % m === 1 % m)

export default {
  rank: 604,
  title: 'A number from its remainders',
  known: ['Chinese remainder theorem', 'modular inverse'],
  also: ['CRT', 'system of congruences', 'simultaneous congruences', 'generalized chinese remainder'],
  level: 'hard',
  sections: ['numbers'],
  tags: ['remainders', 'maths', 'simulation'],
  topics: [],
  about: 'You only know what a number leaves when it is divided by several others. Find the smallest one that fits.',

  task: [
    'An old counter has several rings. Ring `i` has `sizes[i]` places with the numbers from 0 on. At the start all rings show 0. With each tick every ring turns by one place, and after its last place it goes on with 0.',
    'A photo shows ring `i` at place `shown[i]`. After how many ticks was it taken, at the earliest? In numbers: find the smallest number from 0 on that leaves the rest `shown[i]` when it is divided by `sizes[i]`, for every ring. If there is none, the photo is a fake: return -1.',
  ],
  call: {
    name: 'ticksOnPhoto',
    takes: {
      sizes: { type: 'int[]', label: 'Places of each ring', min: 1, max: 30000000, least: 1, upTo: 10, most: 4 },
      shown: { type: 'int[]', label: 'Shown on the photo', min: 0, max: 29999999, least: 1, upTo: 10, most: 4 },
    },
    gives: 'long',
    valid({ sizes, shown }) {
      if (sizes.length !== shown.length) return 'The photo has to show one place for each ring.'
      const i = sizes.findIndex((s, k) => shown[k] >= s)
      if (i >= 0) return `A ring with ${sizes[i]} places has the numbers 0 to ${sizes[i] - 1}, so it cannot show ${shown[i]}.`
      return roundOf(sizes) > MOST ? 'Together the rings have to be back at 0 after at most 15 digits of ticks.' : undefined
    },
  },
  examples: [
    { in: { sizes: [4, 6, 5], shown: [1, 5, 1] }, out: 41, why: '41 is 10 · 4 + 1, 6 · 6 + 5 and 8 · 5 + 1. No smaller number does all three.' },
    { in: { sizes: [4, 6], shown: [1, 2] }, out: -1, why: 'The ring of 4 shows 1 only after an odd number of ticks, the ring of 6 shows 2 only after an even one.' },
    { in: { sizes: [3, 7], shown: [2, 0] }, out: 14, why: 'The ring of 7 is at 0 after 0, 7 and 14 ticks. The ring of 3 shows 0, 1 and 2 then.' },
    { in: { sizes: [8, 3], shown: [0, 0] }, out: 0, why: 'The photo may have been taken before the first tick.' },
  ],
  limits: [
    { is: '1 to 10 rings', so: 'The number of rings is no problem. What counts is how many places they have.' },
    { is: 'Rings with 1 to 30,000,000 places', so: 'With two large rings the first fitting tick can be the 800-trillionth. Even jumping from hit to hit takes 30 million jumps.' },
    { is: 'All rings are back at 0 after at most 15 digits of ticks', so: 'So the answer fits into 64 bits. In JavaScript it is exact as well, if no product on the way gets larger.', met: ({ sizes }) => roundOf(sizes) >= 1e14 },
  ],
  hints: [
    'Look at one ring only. The ring of 4 shows 1 after 1 tick. When does it show the 1 again, and again after that?',
    'You have found a time at which two rings are right. Which later times are worth a look for the third ring? The others can all be skipped.',
    'Each of these jumps turns the third ring by the same number of places. If you know how many jumps move it on by a single place, how many does it take for 7 places?',
  ],
  asks: {
    views: { rings: { type: 'grid', label: 'the places of the three rings' } },
    *steps({ sizes, shown }) {
      const draw = (t, tone) => ({ vars: { ticks: t }, rings: { rows: sizes.map((s) => range(0, s)), left: sizes, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((i) => [i, t % sizes[i]])])) } })
      yield { say: 'Three rings with 4, 6 and 5 places. Before the first tick all of them show 0.', ...draw(0, { now: [0, 1, 2] }) }
      yield { say: 'Each tick turns every ring by one place. After 4 ticks the ring of 4 is at 0 again, the others show 4.', ...draw(4, { now: [0, 1, 2] }) }
      yield { say: 'On the photo the rings show 1, 5 and 1. How many ticks were there before it was taken?', vars: { ticks: '?' }, rings: { rows: sizes.map((s) => range(0, s)), left: sizes, tone: { pair: shown.map((p, i) => [i, p]) } } }
      yield { say: 'After 5 ticks the first two rings are right, but the third one shows 0 and not 1. All of them have to fit.', ...draw(5, { good: [0, 1], bad: [2] }) }
      yield { say: 'After 41 ticks they show 1, 5 and 1. It is the first time, so return 41.', ...draw(41, { good: [0, 1, 2] }) }
    },
  },
  cases: [
    { name: 'Each ring makes the jumps longer', in: { sizes: [5, 3, 7], shown: [2, 1, 4] } },
    { name: 'A ring with one place', in: { sizes: [1], shown: [0] } },
    { name: 'Two rings that share a two', in: { sizes: [6, 4, 7], shown: [0, 0, 5] } },
    { name: 'Equal rings at different places', in: { sizes: [6, 6], shown: [2, 3] } },
    { name: 'The second ring already fits', in: { sizes: [12, 4], shown: [11, 3] } },
    { name: 'Only the last ring disagrees', in: { sizes: [4, 9, 6], shown: [1, 3, 5] } },
    { name: 'One tick before all are at 0', in: { sizes: [5, 8, 9], shown: [4, 7, 8] } },
    { name: 'A factor that comes three times', in: { sizes: [8, 12, 20], shown: [3, 7, 3] } },
    { name: 'Nothing has moved yet', in: { sizes: [2, 3, 4, 6], shown: [0, 0, 0, 0] } },
    { name: 'Rings with a thousand places', in: { sizes: [1000, 999, 7], shown: [456, 579, 4] } },
  ],
  large: [1000, 1000000, 30000000],
  random(r, n) {
    if (!n) {
      const sizes = r.list(r.int(1, 3), () => r.int(2, 9)), t = r.int(0, 300)
      return { sizes, shown: r.chance(0.8) ? sizes.map((s) => t % s) : sizes.map((s) => r.int(0, s - 1)) }
    }
    // Two large rings, and small ones that divide them, so that all together stay below 15 digits
    const a = r.int(n >> 1, n), b = r.int(n >> 1, n), small = range(1, 100).filter((d) => a % d === 0 || b % d === 0)
    const sizes = [a, b, ...r.list(8, () => r.pick(small))], t = r.int(0, roundOf(sizes) - 1)
    if (n < 1e7) return { sizes, shown: sizes.map((s) => t % s) }
    // The largest one is a fake: its last ring is as large as the first and stands one place further
    sizes[9] = a
    return { sizes, shown: sizes.map((s, i) => (i < 9 ? t : t + 1) % s) }
  },
  worst: (n) => ({ sizes: [n, n - 1 || 1], shown: [n - 1, Math.max(0, n - 2)] }),

  approaches: [
    {
      id: 'tick-by-tick',
      name: 'Let the counter run',
      time: 'O(M · k)', space: 'O(1)',
      cost: 'M is the number of ticks until all rings are at 0 again, their least common multiple. After each tick up to k rings are looked at.',
      growth: false,
      idea: [
        'Begin with all rings at 0 and let the counter tick. After each tick compare the rings with the photo. The first time all of them agree is the answer.',
        'Some photos never come up. When all rings stand at 0 again, they will show the same things in the same order as before. So stop there and return -1.',
      ],
      right: 'What a ring shows after `t` ticks is the rest of `t` divided by its places. All numbers of ticks are tried in rising order, so the first hit is the smallest. After a full round of all rings together nothing new can come.',
      use: 'For small rings, and to check the faster ways.',
      views: { rings: { type: 'grid', label: 'one row for each ring, the photo in blue' } },
      *steps({ sizes, shown }) {
        const round = roundOf(sizes), hit = (t) => sizes.every((s, i) => t % s === shown[i]), alone = 45
        yield { at: 'start', say: sizes.length > 1 ? `The photo shows ${listed(shown)}. At the start all rings are at 0.` : `The photo shows ${shown[0]}. At the start the ring is at 0.`, vars: { ticks: 0 }, rings: rings(sizes, shown, 0) }
        let t = 0
        for (;;) {
          if (hit(t)) break
          t++
          if (t === round) break
          if (t > alone) { while (t < round && !hit(t)) t++; if (t < round) yield { at: 'tick', say: `It goes on like this for many more ticks. Nothing fits before tick ${t}.`, vars: { ticks: t }, rings: rings(sizes, shown, t) }; break }
          const right = sizes.filter((s, i) => t % s === shown[i]).length
          yield { at: 'tick', say: `After ${ticks(t)}: ${listed(sizes.map((s) => t % s))}. ${right === sizes.length ? 'Everything is as on the photo.' : right ? `${right === 1 ? 'One ring fits' : `${right} rings fit`}, the photo wants ${listed(shown)}.` : sizes.length > 1 ? 'No ring fits.' : 'That is not the photo.'}`, vars: { ticks: t }, rings: rings(sizes, shown, t) }
        }
        if (t === round) { yield { at: 'round', say: `After ${ticks(round)} all rings are at 0 again, and everything repeats. The photo never came up: -1.`, vars: { ticks: round }, rings: rings(sizes, shown, round, 'bad') }; return -1 }
        yield { at: 'found', say: `${sizes.length > 1 ? 'All rings agree' : 'The ring agrees'} with the photo after ${ticks(t)}, for the first time.`, vars: { ticks: t }, rings: rings(sizes, shown, t) }
        return t
      },
      code: {
        python: `
def ticks_on_photo(sizes, shown):
    ticks = 0                                #@ start
    while True:
        if all(ticks % size == place for size, place in zip(sizes, shown)):
            return ticks                     #@ found
        ticks += 1                           #@ tick
        if all(ticks % size == 0 for size in sizes):
            return -1                        #@ round
`,
        js: `
function ticksOnPhoto(sizes, shown) {
  let ticks = 0;                             //@ start
  while (true) {
    if (sizes.every((size, i) => ticks % size === shown[i])) {
      return ticks;                          //@ found
    }
    ticks++;                                 //@ tick
    if (sizes.every((size) => ticks % size === 0)) {
      return -1;                             //@ round
    }
  }
}
`,
        java: `
class Solution {
  static long ticksOnPhoto(int[] sizes, int[] shown) {
    long ticks = 0;                          //@ start
    while (true) {
      boolean fits = true;
      for (int i = 0; i < sizes.length; i++) {
        if (ticks % sizes[i] != shown[i]) fits = false;
      }
      if (fits) return ticks;                //@ found
      ticks++;                               //@ tick
      boolean allZero = true;
      for (int size : sizes) {
        if (ticks % size != 0) allZero = false;
      }
      if (allZero) return -1;                //@ round
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long ticksOnPhoto(const vector<int>& sizes, const vector<int>& shown) {
  long long ticks = 0;                       //@ start
  while (true) {
    bool fits = true;
    for (size_t i = 0; i < sizes.size(); i++) {
      if (ticks % sizes[i] != shown[i]) fits = false;
    }
    if (fits) return ticks;                  //@ found
    ticks++;                                 //@ tick
    bool allZero = true;
    for (int size : sizes) {
      if (ticks % size != 0) allZero = false;
    }
    if (allZero) return -1;                  //@ round
  }
}
`,
      },
    },
    {
      id: 'jump-from-hit-to-hit',
      name: 'Jump from one fitting time to the next',
      time: 'O(k · D)', space: 'O(1)',
      cost: 'D is the number of places of the largest ring. For each of the k rings there are at most as many jumps as it has places.',
      growth: false,
      idea: [
        'Set the rings one after the other. The ring of 4 shows the 1 after 1 tick, and then every 4 ticks. All other times are out, so from now on jump 4 ticks at once and look only at the second ring.',
        'As soon as both fit, the jumps get longer. Two rings of 4 and 6 are in the same position again after 12 ticks, their least common multiple. With jumps of 12 only the third ring still changes in a way that matters.',
        'The same number, 12, says when to give up. After 12 more ticks the ring of 6 is where the walk to it began. If the right place has not come by then, it never will, and the photo is a fake.',
      ],
      right: 'All times at which the rings so far fit lie exactly one `step` apart, because `step` ticks bring them back to the same places and fewer do not. So the jumps leave out only times that are wrong anyway. The first hit is the smallest, since the walk begins at the smallest time for the rings before. The next ring turns by the same number of places with each jump, so once all of them are back together, its places repeat.',
      use: 'When all rings are small, also if there are many. It is short and needs nothing but a greatest common divisor.',
      views: { line: { type: 'line', label: 'ticks at which all rings so far fit' }, ring: { type: 'grid', label: 'the ring that is being set' } },
      *steps({ sizes, shown }) {
        const round = roundOf(sizes)
        // How far the walk gets, for the scale
        let far = 0
        { let t = 0, s = 1; for (const [i, size] of sizes.entries()) { let n = 0; while (t % size !== shown[i] && n < size) { t += s; n++ } far = Math.max(far, t); if (n === size) break; s = (s / common(s, size)) * size } }
        const to = Math.max(round <= 120 ? round : 0, far, 10)
        let time = 0, step = 1
        for (const [i, size] of sizes.entries()) {
          const place = shown[i], most = size / common(step, size)
          yield { at: 'ring', say: i ? `Now the ring of ${size}. After ${ticks(time)} it shows ${time % size}, the photo shows ${place}.${time % size === place ? ' It fits already.' : ` Jump on by ${step}, then the ${i > 1 ? 'rings before stay' : 'ring before stays'} right.`}` : `Begin with the ring of ${size} alone. It has to show ${place}. Before the first tick it shows 0${place ? ', so go on tick by tick' : ', so it fits at once'}.`, vars: { time, step, size, place }, line: i ? times(time, step, to) : { from: 0, to, points: [0], tone: { now: [0] }, at: { time: 0 } }, ring: ringRow(size, time % size, place) }
          let jumps = 0
          while (time % size !== place) {
            if (jumps === most) {
              yield { at: 'fake', say: `After ${jumpsOf(jumps)} the ring of ${size} is where it began, and it never showed ${place}. It cannot be right together with the rings before: -1.`, vars: { time, step, size, place }, line: times(time, step, to, 'bad'), ring: ringRow(size, time % size, place) }
              return -1
            }
            const from = time % size
            if (jumps < 9) { time += step; jumps++ } else { let n = 0; while (time % size !== place && jumps < most) { time += step; jumps++; n++ } yield { at: 'jump', say: `Another ${jumpsOf(n)} like this lead to tick ${time}. The ring shows ${time % size}.`, vars: { time, step, size, place }, line: i ? times(time, step, to) : times(time, size, to), ring: ringRow(size, time % size, place) }; continue }
            yield { at: 'jump', say: `${time - step} + ${step} = ${time}. The ring of ${size} shows ${time % size}${time % size === place ? ', as on the photo' : `, the photo wants ${place}`}.`, vars: { time, step, size, place }, line: i ? times(time, step, to) : { from: 0, to, points: [time], tone: { now: [time] }, at: { time } }, ring: ringRow(size, time % size, place, from) }
          }
          const old = step
          step = (step / common(step, size)) * size
          yield { at: 'join', say: i ? `${i === 1 ? 'Both rings are' : `All ${i + 1} rings are`} right after ${ticks(time)}. ${step === old ? `They come back every ${step} ticks as before` : `Together they come back after ${step} ticks, the least common multiple of ${old} and ${size}`}.` : `After ${ticks(time)} the first ring is right, and then again every ${step} ${step === 1 ? 'tick' : 'ticks'}.`, vars: { time, step }, line: times(time, step, to), ring: ringRow(size, time % size, place) }
        }
        yield { at: 'end', say: `Every ring has been set. The earliest time that fits them all is ${time}.`, vars: { time, step }, line: times(time, step, to, 'good') }
        return time
      },
      code: {
        python: `
from math import gcd

def ticks_on_photo(sizes, shown):
    time, step = 0, 1
    for size, place in zip(sizes, shown):    #@ ring
        together = step // gcd(step, size) * size
        end = time + together
        while time % size != place:
            time += step                     #@ jump
            if time == end:
                return -1                    #@ fake
        step = together                      #@ join
    return time                              #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function ticksOnPhoto(sizes, shown) {
  let time = 0, step = 1;
  for (let i = 0; i < sizes.length; i++) {   //@ ring
    const size = sizes[i];
    const together = step / gcd(step, size) * size, end = time + together;
    while (time % size !== shown[i]) {
      time += step;                          //@ jump
      if (time === end) return -1;           //@ fake
    }
    step = together;                         //@ join
  }
  return time;                               //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long ticksOnPhoto(int[] sizes, int[] shown) {
    long time = 0, step = 1;
    for (int i = 0; i < sizes.length; i++) { //@ ring
      int size = sizes[i];
      long together = step / gcd(step, size) * size, end = time + together;
      while (time % size != shown[i]) {
        time += step;                        //@ jump
        if (time == end) return -1;          //@ fake
      }
      step = together;                       //@ join
    }
    return time;                             //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

long long ticksOnPhoto(const vector<int>& sizes, const vector<int>& shown) {
  long long time = 0, step = 1;
  for (size_t i = 0; i < sizes.size(); i++) {   //@ ring
    long long size = sizes[i];
    long long together = step / gcd(step, size) * size, end = time + together;
    while (time % size != shown[i]) {
      time += step;                          //@ jump
      if (time == end) return -1;            //@ fake
    }
    step = together;                         //@ join
  }
  return time;                               //@ end
}
`,
      },
    },
    {
      id: 'work-out-the-jumps',
      name: 'Work out how many jumps it takes',
      time: 'O(k · log D)', space: 'O(1)',
      cost: 'For each of the k rings Euclid’s algorithm runs twice, once for the common factor and once for the jumps. Each run takes at most about 40 divisions for a ring with 30 million places.',
      growth: false,
      idea: [
        'The jumps stay the same, but they are no longer made one by one. A jump of 12 ticks turns the ring of 5 by 2 places, since 12 is two full turns and 2. If 1 place is missing, 3 jumps do it: 3 · 2 is 6, one turn and 1 place.',
        'With this one number everything else is known. If 1 place takes 3 jumps, 4 places take 4 · 3 = 12. After 5 jumps the ring is back, so full fives fall out, and 2 jumps are left.',
        'The number for a single place comes from Euclid’s algorithm, which finds it without trying (see the problem on inverses). When `step` and `size` share a factor `g`, a jump can only move the ring by multiples of `g`. Then count in units of `g`. If the missing part is no multiple of it, the photo is a fake.',
      ],
      right: [
        'In units of `g` a jump and the ring share no factor any more. Then `size / g` jumps show `size / g` different places, so every reachable place comes up exactly once in a round, and one of them is a single unit further.',
        'If `one` jumps move the ring by 1 unit, then `one` times as many move it by as many units. Full rounds change nothing. So the rest is the smallest number of jumps, and `time` stays the smallest that fits. From then on the same reasons hold as when you jump one by one.',
      ],
      use: 'As soon as one ring is large. With 30 million places the jumps one by one take 30 million steps for that ring, Euclid takes fewer than 80.',
      views: { line: { type: 'line', label: 'ticks at which all rings so far fit' }, needs: { type: 'grid', label: 'places to go on, and the jumps they take' } },
      *steps({ sizes, shown }) {
        const round = roundOf(sizes)
        const answer = (() => { let t = 0, s = 1; for (const [i, size] of sizes.entries()) { let n = 0; while (t % size !== shown[i]) { if (n++ === size) return t; t += s } s = (s / common(s, size)) * size } return t })()
        const to = Math.max(round <= 120 ? round : 0, answer, 10)
        let time = 0, step = 1
        for (const [i, size] of sizes.entries()) {
          const place = shown[i], g = common(step, size), missing = (((place - time) % size) + size) % size, turn = step % size, m = size / g, one = inverse(step / g % m, m)
          const vars = { time, step, size, missing }, line = i ? times(time, step, to) : { from: 0, to, points: [0], tone: { now: [0] }, at: { time: 0 } }
          // The columns: how far to go, in places. A large ring shows only those that are used.
          const units = m <= 9 ? range(0, m) : [...new Set([0, 1, ...(missing % g ? [] : [missing / g])])].sort((a, b) => a - b)
          const needs = (full, tone = {}) => ({ rows: [units.map((u) => u * g), units.map((u) => (full === 2 || u === 0 || (full === 1 && u === 1) ? (u * one) % m : ''))], left: ['places', 'jumps'], tone })
          const col = (u) => { const c = units.indexOf(u); return c < 0 ? [] : [[0, c], [1, c]] }
          if (missing % g) {
            yield { at: 'missing', say: `After ${ticks(time)} the ring of ${size} shows ${time % size}, the photo shows ${place}. That is ${missing} ${missing === 1 ? 'place' : 'places'} further.`, vars, line, needs: needs(0) }
            yield { at: 'fake', say: `Jumps of ${step} move this ring by multiples of ${g} only, and ${missing} is none. It never gets to ${place} while the rings before are right. The photo is a fake: -1.`, vars, line: times(time, step, to, 'bad'), needs: needs(0, { bad: units.map((_, c) => [0, c]) }) }
            return -1
          }
          const jumps = ((missing / g) * one) % m
          yield { at: 'missing', say: i ? `The rings so far fit after ${time} and then every ${step} ticks. After ${time} the ring of ${size} shows ${time % size}. ${missing ? `To the ${place} on the photo ${missing === 1 ? '1 place is' : `${missing} places are`} missing` : 'That is the photo'}.` : `Begin with the ring of ${size}. It shows 0 and should show ${place}, so ${missing === 1 ? '1 place is' : `${missing} places are`} missing. Here one jump is a single tick.`, vars, line, needs: needs(0) }
          if (i && missing) yield { at: 'one', say: `A jump of ${step} turns this ring ${turn} ${turn === 1 ? 'place' : 'places'} on. The least it can gain is ${g}, with ${jumpsOf(one)}: ${one} · ${turn} = ${one * turn}${one * turn > size ? `, ${Math.floor((one * turn) / size)} full ${Math.floor((one * turn) / size) === 1 ? 'turn' : 'turns'} and ${g}` : ''}. Euclid finds the ${one} without trying.`, vars: { ...vars, one }, line, needs: needs(1, { now: col(1) }) }
          const before = time, old = step, raw = (missing / g) * one
          time += jumps * step
          step = (step / g) * size
          yield { at: 'jump', say: `${!missing ? 'Nothing is missing, so no jump is needed' : missing === g ? `That is all it takes, so ${jumpsOf(jumps)}` : one === 1 ? `For ${missing} places that makes ${jumpsOf(jumps)}` : `${missing} is ${missing / g} times as much, so ${raw} jumps${raw >= m ? `. Full rounds of ${m} jumps fall out, ${jumps} ${jumps === 1 ? 'is' : 'are'} left` : ''}`}. ${before} + ${jumps} · ${old} = ${time}.`, vars: { time, step: old, jumps }, line: i ? times(time, old, to) : { from: 0, to, points: [time], tone: { now: [time] }, at: { time } }, needs: needs(2, { ...(m > 1 && { now: col(1) }), good: col(missing / g) }) }
          yield { at: 'join', say: i ? `${step === old ? `This ring adds nothing to the round of ${step} ticks` : `All rings so far come back together after ${step} ticks, the least common multiple of ${old} and ${size}`}.` : `The first ring is right after ${ticks(time)}, and then every ${step} ${step === 1 ? 'tick' : 'ticks'}.`, vars: { time, step }, line: times(time, step, to) }
        }
        yield { at: 'end', say: `All rings are set. The photo was taken after ${ticks(time)} at the earliest.`, vars: { time, step }, line: times(time, step, to, 'good') }
        return time
      },
      code: {
        python: `
from math import gcd

def jumps_for_one(turn, size):
    rest, below, x, next_x = size, turn % size, 0, 1
    while below > 0:
        times = rest // below
        rest, below = below, rest - times * below
        x, next_x = next_x, x - times * next_x
    return x % size

def ticks_on_photo(sizes, shown):
    time, step = 0, 1
    for size, place in zip(sizes, shown):
        g = gcd(step, size)
        missing = (place - time) % size      #@ missing
        if missing % g != 0:
            return -1                        #@ fake
        one = jumps_for_one(step // g, size // g)     #@ one
        jumps = missing // g * one % (size // g)      #@ jump
        time += jumps * step                 #@ jump
        step = step // g * size              #@ join
    return time                              #@ end
`,
        js: `
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function jumpsForOne(turn, size) {
  let rest = size, below = turn % size, x = 0, nextX = 1;
  while (below > 0) {
    const times = Math.floor(rest / below);
    [rest, below] = [below, rest - times * below];
    [x, nextX] = [nextX, x - times * nextX];
  }
  return (x % size + size) % size;
}

function ticksOnPhoto(sizes, shown) {
  let time = 0, step = 1;
  for (let i = 0; i < sizes.length; i++) {
    const size = sizes[i], g = gcd(step, size);
    const missing = ((shown[i] - time) % size + size) % size;   //@ missing
    if (missing % g !== 0) return -1;        //@ fake
    const one = jumpsForOne(step / g, size / g);     //@ one
    const jumps = missing / g * one % (size / g);    //@ jump
    time += jumps * step;                    //@ jump
    step = step / g * size;                  //@ join
  }
  return time;                               //@ end
}
`,
        java: `
class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long jumpsForOne(long turn, long size) {
    long rest = size, below = turn % size, x = 0, nextX = 1;
    while (below > 0) {
      long times = rest / below;
      long newBelow = rest - times * below, newX = x - times * nextX;
      rest = below;
      below = newBelow;
      x = nextX;
      nextX = newX;
    }
    return (x % size + size) % size;
  }

  static long ticksOnPhoto(int[] sizes, int[] shown) {
    long time = 0, step = 1;
    for (int i = 0; i < sizes.length; i++) {
      long size = sizes[i], g = gcd(step, size);
      long missing = ((shown[i] - time) % size + size) % size;   //@ missing
      if (missing % g != 0) return -1;       //@ fake
      long one = jumpsForOne(step / g, size / g);    //@ one
      long jumps = missing / g * one % (size / g);   //@ jump
      time += jumps * step;                  //@ jump
      step = step / g * size;                //@ join
    }
    return time;                             //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

long long jumpsForOne(long long turn, long long size) {
  long long rest = size, below = turn % size, x = 0, nextX = 1;
  while (below > 0) {
    long long times = rest / below;
    long long newBelow = rest - times * below, newX = x - times * nextX;
    rest = below;
    below = newBelow;
    x = nextX;
    nextX = newX;
  }
  return (x % size + size) % size;
}

long long ticksOnPhoto(const vector<int>& sizes, const vector<int>& shown) {
  long long time = 0, step = 1;
  for (size_t i = 0; i < sizes.size(); i++) {
    long long size = sizes[i], g = gcd(step, size);
    long long missing = ((shown[i] - time) % size + size) % size;   //@ missing
    if (missing % g != 0) return -1;         //@ fake
    long long one = jumpsForOne(step / g, size / g);     //@ one
    long long jumps = missing / g * one % (size / g);    //@ jump
    time += jumps * step;                    //@ jump
    step = step / g * size;                  //@ join
  }
  return time;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Jumps by the product of the rings',
      js: `
function ticksOnPhoto(sizes, shown) {
  let time = 0, step = 1;
  for (let i = 0; i < sizes.length; i++) {
    for (let jumps = 0; time % sizes[i] !== shown[i]; jumps++) {
      if (jumps === sizes[i]) return -1;
      time += step;
    }
    step *= sizes[i];
  }
  return time;
}
`,
    },
    {
      name: 'Never says that a photo is a fake',
      js: `
function ticksOnPhoto(sizes, shown) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let time = 0, step = 1;
  for (let i = 0; i < sizes.length; i++) {
    for (let jumps = 0; time % sizes[i] !== shown[i] && jumps < sizes[i]; jumps++) time += step;
    step = step / gcd(step, sizes[i]) * sizes[i];
  }
  return time;
}
`,
    },
    {
      name: 'Forgets the earlier rings when it goes on',
      js: `
function ticksOnPhoto(sizes, shown) {
  let time = 0, step = 1;
  for (let i = 0; i < sizes.length; i++) {
    for (let jumps = 0; time % sizes[i] !== shown[i]; jumps++) {
      if (jumps === sizes[i]) return -1;
      time += step;
    }
    step = sizes[i];
  }
  return time;
}
`,
    },
    {
      name: 'Does not think of a photo before the first tick',
      js: `
function ticksOnPhoto(sizes, shown) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const round = sizes.reduce((x, s) => x / gcd(x, s) * s, 1);
  for (let t = 1; t <= round; t++) if (sizes.every((s, i) => t % s === shown[i])) return t;
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Jumps that are too long', text: 'Rings of 4 and 6 are back in the same position after 12 ticks, not only after 24. With jumps of 24 half of the fitting times are left out, and the answer found is too large or none at all.', wrong: 'Jumps by the product of the rings', shows: { sizes: [4, 6, 5], shown: [1, 5, 2] } },
    { title: 'A fake is not noticed', text: 'Rings that share a factor can contradict each other. A loop that waits for the right place then runs for ever, or ends somewhere and returns a wrong time. Once the walk has gone a full round of all rings so far, it is certain.', wrong: 'Never says that a photo is a fake', shows: { sizes: [2, 4], shown: [0, 3] } },
    { title: 'Only the last ring sets the jump', text: 'After the second ring the jumps have to keep both rings in place. If you go on with the size of the last one, the first ring turns away again.', wrong: 'Forgets the earlier rings when it goes on', shows: { sizes: [3, 4, 5], shown: [2, 1, 1] } },
    { title: 'A difference below 0', text: 'When the ring shows 4 and the photo 1, the difference is -3. In Java, C++ and JavaScript its remainder is below 0 as well, and then the counter runs backwards. Add the size of the ring once.' },
  ],
  questions: [
    { q: 'What does the Chinese remainder theorem say?', a: 'If no two of the divisors share a factor, there is a fitting number for any choice of remainders, and exactly one below the product of all divisors. With shared factors there may be none.' },
    { q: 'How do I see quickly that remainders contradict each other?', a: 'Take two rings and their greatest common divisor. Both places have to leave the same rest when divided by it. For 4 and 6 this is 2: the two places must both be even or both be odd. If that holds for every two rings, there is an answer.' },
    { q: 'What are all the other solutions?', a: 'The first one plus any number of full rounds. For 4, 6 and 5 a round has 60 ticks, so 41, 101, 161 and so on all fit.' },
    { q: 'What is this good for?', a: 'A long calculation with whole numbers can be done several times with small divisors, on several processors at once. At the end the large result is put together from its remainders. Calendars use it too: they ask when several cycles meet again.' },
  ],
  related: ['inverse-for-dividing-with-remainders', 'common-divisor-as-a-sum', 'least-common-multiple-of-a-list', 'remainder-of-sums-and-products'],
}
