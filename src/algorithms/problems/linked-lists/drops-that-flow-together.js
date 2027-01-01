const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const tidy = (x) => String(Math.round(x * 100) / 100)
const exact = (x) => (Number.isInteger(x * 100) ? tidy(x) : `about ${tidy(x)}`)

/** The first whole second at which drop a has reached drop b. Each one is [weight, weight · speed, weight · place]. */
function meet(a, b) {
  const closer = a[1] * b[0] - b[1] * a[0]
  return closer > 0 ? Math.ceil((b[2] * a[0] - a[2] * b[0]) / closer) : Infinity
}

/** The wire for the pictures: a dot for each drop at second 0, and one for each union at its place, a line below the one before. */
function wire({ places, speeds, weights }) {
  const n = places.length, drops = places.map((x, i) => [weights[i], weights[i] * speeds[i], weights[i] * x])
  const dots = places.map((x, i) => ({ label: String.fromCharCode(65 + i), x, t: 0 })), edges = [], last = range(0, n), end = range(0, n)
  const before = range(-1, n - 1), after = range(1, n + 1)
  const name = (a) => { const [p, q] = [a, end[a]].map((i) => String.fromCharCode(65 + i)); return p === q ? p : end[a] === a + 1 ? p + q : `${p}-${q}` }
  return {
    n, drops, before, after, name,
    /** Joins a with the next one and tells when and where that really happens. */
    join(a) {
      const b = after[a], [x, y] = [drops[a], drops[b]], sum = x.map((v, i) => v + y[i])
      const met = (y[2] * x[0] - x[2] * y[0]) / (x[1] * y[0] - y[1] * x[0]), t = Math.max(met, dots[last[a]].t, dots[last[b]].t)
      const names = [name(a), name(b)], dot = dots.length
      edges.push([last[a], dot], [last[b], dot])
      drops[a] = sum
      end[a] = end[b]
      last[a] = dot
      dots.push({ label: name(a), x: (sum[2] + sum[1] * t) / sum[0], t })
      after[a] = after[b]
      if (after[b] < n) before[after[b]] = a
      return { b, met, names, speed: sum[1] / sum[0], weight: sum[0] }
    },
    alive() { const all = []; for (let a = 0; a < n; a = after[a]) all.push(a); return all },
    drawn(tone = {}) {
      const line = (0.65 * Math.max(1, places[n - 1] - places[0])) / Math.max(3, dots.length - n)
      return { nodes: dots.map((d) => d.label), edges: edges.map((e) => [...e]), pos: dots.map((d, i) => [d.x, Math.max(0, i - n + 1) * line]), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((a) => last[a])])) }
    },
  }
}
const WIRE = { type: 'graph', directed: true, label: 'places across, later meetings lower' }
const ANSWERS = { type: 'row', label: 'answers', index: false }

/** A heap for the wrong answers, which are all quick. */
const HEAP = `
  const heap = [], less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
  const push = (item) => { let i = heap.push(item) - 1; while (i > 0 && less(item, heap[(i - 1) >> 1])) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; } heap[i] = item; };
  const pop = () => { const top = heap[0], item = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], item)) break; heap[i] = heap[c]; i = c; } heap[i] = item; } return top; };
`
/** One right answer as a text. Some wrong answers are this text with one place changed. */
const FAST = `
function dropsLeft(places, speeds, weights, moments) {${HEAP}
  const n = places.length, mass = weights.slice(), drive = speeds.map((v, i) => v * weights[i]), centre = places.map((x, i) => x * weights[i]);
  const before = places.map((_, i) => i - 1), after = places.map((_, i) => i + 1), second = new Array(n).fill(Infinity), gone = new Uint8Array(n);
  const plan = (a) => {
    const b = after[a], closer = b < n ? drive[a] * mass[b] - drive[b] * mass[a] : 0;
    second[a] = closer > 0 ? Math.ceil((centre[b] * mass[a] - centre[a] * mass[b]) / closer) : Infinity;
    if (second[a] < Infinity) push([second[a], a]);
  };
  for (let a = 0; a < n; a++) plan(a);
  let left = n;
  return moments.map((moment) => {
    while (heap.length && heap[0][0] <= moment) {
      const [time, a] = pop();
      if (second[a] !== time) continue;
      const b = after[a];
      mass[a] += mass[b]; drive[a] += drive[b]; centre[a] += centre[b];
      after[a] = after[b]; if (after[b] < n) before[after[b]] = a;
      second[b] = Infinity; gone[b] = 1; left--;
      plan(a);
      if (before[a] >= 0) plan(before[a]);
    }
    return left;
  });
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)
/** The same with speeds and places as decimals, worked out anew at every union. */
const decimals = (speed) => `
function dropsLeft(places, speeds, weights, moments) {${HEAP}
  const n = places.length, mass = weights.slice(), v = speeds.slice(), x = places.slice(), since = new Array(n).fill(0);
  const before = places.map((_, i) => i - 1), after = places.map((_, i) => i + 1), when = new Array(n).fill(Infinity);
  const plan = (a, now) => {
    const b = after[a];
    when[a] = Infinity;
    if (b >= n || v[a] <= v[b]) return;
    const gap = x[b] + v[b] * (now - since[b]) - x[a] - v[a] * (now - since[a]);
    when[a] = now + Math.max(0, gap) / (v[a] - v[b]);
    push([when[a], a]);
  };
  for (let a = 0; a < n; a++) plan(a, 0);
  let left = n;
  return moments.map((moment) => {
    while (heap.length && heap[0][0] <= moment) {
      const [time, a] = pop();
      if (when[a] !== time) continue;
      const b = after[a], both = mass[a] + mass[b];
      x[a] += v[a] * (time - since[a]); since[a] = time;
      v[a] = ${speed};
      mass[a] = both;
      after[a] = after[b]; if (after[b] < n) before[after[b]] = a;
      when[b] = Infinity; left--;
      plan(a, time);
      if (before[a] >= 0) plan(before[a], time);
    }
    return left;
  });
}
`

export default {
  rank: 9035,
  title: 'Drops that flow together',
  known: ['Event simulation', 'Sticky particles', 'Pool adjacent violators'],
  also: ['perfectly inelastic collisions on a line', 'merging particles with momentum', 'count particles after t seconds'],
  level: 'very hard',
  sections: ['heaps'],
  parts: { 'linked-lists': 'neighbours-that-change', heaps: 'scheduling-and-sweep-line' },
  tags: ['heap', 'linked list', 'simulation', 'maths'],
  topics: ['linked-lists', 'heaps'],
  about: 'Drops slide along a wire and become one when they meet, with a new weight and a new speed. How many are left at certain moments?',

  task: [
    'After the rain n drops hang on a long wire, and at second 0 all of them begin to slide. Drop `i` starts at `places[i]`, slides `speeds[i]` places in a second, to the left if the number is negative, and weighs `weights[i]`. The places rise from left to right.',
    'Drops that come to the same place become one at once. It weighs as much as all of them together, and its speed is the sum of weight · speed of all of them, divided by its weight. So a drop of weight 1 with speed 6 and one of weight 2 with speed 0 become one of weight 3 with speed 2.',
    'Return for each second in `moments` how many drops there are then. The seconds are whole numbers and rise. Drops that meet exactly at such a second already count as one.',
  ],
  call: {
    name: 'dropsLeft',
    takes: {
      places: { type: 'int[]', label: 'Places from left to right', min: 0, max: 100000, least: 1, upTo: 50000, most: 7 },
      speeds: { type: 'int[]', label: 'Speeds', min: -1000, max: 1000, least: 1, upTo: 50000, most: 7 },
      weights: { type: 'int[]', label: 'Weights', min: 1, max: 10, least: 1, upTo: 50000, most: 7 },
      moments: { type: 'int[]', label: 'Seconds to look at', min: 0, max: 50000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ places, speeds, weights, moments }) {
      if (speeds.length !== places.length || weights.length !== places.length) return 'Every drop needs a place, a speed and a weight.'
      if (places.some((x, i) => i > 0 && x <= places[i - 1])) return 'The places have to rise from left to right, and no two may be the same.'
      if (moments.some((t, i) => i > 0 && t <= moments[i - 1])) return 'The seconds have to rise.'
    },
  },
  examples: [
    { in: { places: [1, 3, 6, 8, 10], speeds: [3, -1, -1, -2, 1], weights: [1, 3, 4, 4, 3], moments: [0, 1, 2, 3, 6] }, out: [5, 4, 3, 2, 2], why: 'The first two drops meet after half a second, the third and the fourth after 2 seconds. After 3 seconds these two new drops meet as well. What they become slides to the left, away from the last drop.' },
    { in: { places: [2, 6, 10], speeds: [2, 0, -2], weights: [1, 5, 2], moments: [1, 2] }, out: [3, 1], why: 'After 2 seconds all three are at place 6, and they become one at the same time.' },
    { in: { places: [0, 3], speeds: [4, 4], weights: [1, 2], moments: [50] }, out: [2], why: 'Both are equally fast, so the distance stays 3 forever.' },
  ],
  limits: [
    { is: 'Up to 50,000 drops and 50,000 seconds to look at', so: 'To go through all drops for each of these seconds would take 2.5 billion steps.' },
    { is: 'Places up to 100,000, speeds from -1,000 to 1,000, weights up to 10', so: 'The three sums of a drop, and each of them times the weight of its neighbour, are whole numbers below 2^53. So they are exact in JavaScript as well.' },
    { is: 'The speeds of joined drops are fractions', so: 'Decimals drift a little with every union. Then a meeting exactly on a second comes too early or too late.', met: ({ places }) => places.length === 50000 },
  ],
  hints: [
    'Which drops can be the next two to meet? And when two have joined, for which pairs does the time of their meeting change?',
    'Where would the common centre of two drops be if they had never met? Compare it with the place of the joined drop. What do you have to keep of a drop, so that a union is nothing but adding?',
    'The answers are only for whole seconds. Does it matter in which order the unions within one second are made?',
  ],
  asks: {
    views: { wire: WIRE, answers: ANSWERS },
    *steps(input) {
      const w = wire(input)
      const draw = (say, answers, tone) => ({ say, wire: w.drawn(tone), answers: { cells: answers } })
      yield draw('Five drops at second 0. A and E slide to the right, B, C and D to the left.', [5])
      w.join(0)
      yield draw('After half a second A and B meet. A has weight 1 and speed 3, B weight 3 and speed -1. Together that is weight 4 and speed 0.', [5], { now: [0] })
      yield draw('AB stands still. At second 1 there are 4 drops.', [5, 4], { pair: [0, 2, 3, 4] })
      w.join(2)
      yield draw('At second 2 D has caught up with C. The new drop has weight 8 and speed -1.5. That leaves 3 drops.', [5, 4, 3], { now: [2], pair: [0, 4] })
      w.join(0)
      yield draw('At second 3 CD runs into AB. Weight 12, speed -1. That leaves 2 drops.', [5, 4, 3, 2], { now: [0], pair: [4] })
      yield draw('The left one slides to the left, E to the right. So at second 6 there are still 2.', [5, 4, 3, 2, 2], { good: [0, 4] })
    },
  },
  hidden: [
    { name: 'A single drop', in: { places: [7], speeds: [-3], weights: [10], moments: [0, 50000] }, breaks: 'Looking for a neighbour that does not exist.' },
    { name: 'A plan that is out of date', in: { places: [0, 6, 10, 15], speeds: [3, 1, -1, 1], weights: [3, 3, 2, 2], moments: [1, 2, 3, 10, 40, 41] }, breaks: 'Believing a plan from before a union. By second 3 the three on the left are one drop. An old plan would join it with the fourth, 38 seconds too early.', catches: ['Believes old plans'] },
    { name: 'Hit from behind and in front', in: { places: [0, 5, 7, 20], speeds: [3, 1, -1, 0], weights: [2, 2, 2, 1], moments: [1, 2, 3, 20, 40] }, breaks: 'Planning anew only for the next drop. The one before the union meets it earlier than it was planned.', catches: ['Forgets the drop before the union'] },
    { name: 'The heavy one decides', in: { places: [0, 10, 30], speeds: [5, -5, 0], weights: [9, 1, 1], moments: [1, 6, 7, 8, 20] }, breaks: 'Taking the average of the two speeds. The joined drop has speed 4 and not 0, and so it reaches the third one.', catches: ['Takes the plain average of the speeds'] },
    { name: 'Exactly on the second', in: { places: [0, 6, 21], speeds: [3, 0, 0], weights: [1, 2, 1], moments: [1, 2, 16, 17, 18] }, breaks: 'Counting a union only from the next second on. They meet at second 2 and at second 17.', catches: ['Counts a union one second late'] },
    { name: 'One after the other, all alike', in: { places: [3, 4, 5, 6, 7, 8, 9], speeds: [-2, -2, -2, -2, -2, -2, -2], weights: [1, 2, 3, 4, 3, 2, 1], moments: [0, 10, 1000] }, breaks: 'Dividing by a difference of speeds that is 0.' },
    { name: 'Two thousand drops, 200 seconds', size: 2000, make: (r, n) => ({ ...byChance(r, n, 3, 10), moments: range(1, Math.max(1, Math.floor(n / 10)) + 1) }), breaks: 'Small slips that only show when drops have been joined many times.', catches: ['Believes old plans', 'Forgets the drop before the union', 'Takes the plain average of the speeds', 'Counts a union one second late', 'Counts only the first plan'] },
    { name: 'Largest size, nobody meets', size: 50000, make: 'worst', want: ({ places, moments }) => moments.map(() => places.length), breaks: 'Going through all drops for each second: 2.5 billion steps, and every time all of them are still there.', catches: ['each-second-by-itself'] },
    { name: 'Largest size, slow drops by chance', size: 50000, make: (r, n) => ({ ...byChance(r, n, 2, 10), moments: range(1, n + 1) }), breaks: 'Going on with drops that are long gone. They keep meeting during all 50,000 seconds, until only a few large ones are left.', catches: ['each-second-by-itself', 'Believes old plans', 'Takes the plain average of the speeds', 'Forgets the drop before the union'] },
    { name: 'Largest size, fast drops by chance', size: 50000, make: (r, n) => ({ ...byChance(r, n, 1000, 10), moments: range(0, n) }), breaks: 'A heap full of old plans. Almost all unions happen in the first few seconds.', catches: ['each-second-by-itself', 'Counts only the first plan'] },
    { name: 'Largest size, threes that meet at once', size: 50000, make: (r, n) => {
      const weights = range(0, n).map(() => r.int(1, 10)), base = range(0, Math.ceil(n / 3)).map(() => r.int(-2, 2))
      return { places: range(0, n).map((i) => 2 * i), speeds: range(0, n).map((i) => base[Math.floor(i / 3)] + 1 - (i % 3)), weights, moments: range(1, n + 1) }
    }, breaks: 'Losing one of three. Thousands of times three drops come to the same place in the same second.', catches: ['each-second-by-itself', 'Counts a union one second late', 'Forgets the drop before the union'] },
    { name: 'Largest size, two clouds', size: 50000, make: (r, n) => clouds(r, Math.max(1, n >> 2)), breaks: 'Decimals. Each cloud becomes one drop after 25 seconds, and the two meet exactly at second 5,000, not one later.', catches: ['Calculates with decimals'] },
  ],
  random(r, n = r.int(2, 6)) {
    let at = r.int(0, 3)
    const places = range(0, n).map(() => { const here = at; at += r.int(1, 5); return here })
    let second = r.int(0, 1)
    return { places, speeds: r.ints(n, -3, 3), weights: r.ints(n, 1, 4), moments: range(0, r.int(2, 6)).map(() => { const now = second; second += r.int(1, 3); return now }) }
  },
  worst: (n) => ({
    places: range(0, n).map((i) => 2 * i + (i === n - 1 ? 2 : 0)),
    speeds: range(0, n).map((i) => Math.round((2000 * i) / Math.max(1, n - 1)) - 1000),
    weights: range(0, n).map((i) => 1 + (i % 10)),
    moments: range(1, n + 1),
  }),

  approaches: [
    {
      id: 'each-second-by-itself',
      name: 'Each second by itself, with a stack',
      time: 'O(n · m)', space: 'O(n)',
      growth: false,
      cost: 'For n drops and m seconds to look at. In one second each drop comes onto the stack once and is joined at most once.',
      idea: [
        'For a union only three sums have to be kept: weight, weight · speed and weight · place at second 0. Nothing else is needed, because the joined drop is always where the **common centre** of its drops would be if they had never met. Joining is adding.',
        'Now look at one second. Take the drops from left to right, each where it would be without any meeting. If the group on top of the stack is at the same place as the new one or even to the right of it, they have met: join them, and compare with the next group on the stack. What is on the stack at the end are the drops of this second.',
      ],
      right: 'The centre of some drops moves at the speed (sum of weight · speed) / weight, and a union changes neither this sum nor the weight. So a joined drop is at the centre of its parts. Two neighbours whose centres are in the wrong order must have met. And two that belong to different drops are never joined: the last part of the left one is at most as far as its centre, the first part of the right one at least as far, and these centres are in the right order.',
      use: 'When only a few seconds are asked for. The same method finds the rising row that lies closest to a row of measured values.',
      views: { free: { type: 'row', label: 'places without any meeting' }, groups: { type: 'stack', label: 'groups and their centres' } },
      *steps({ places, speeds, weights, moments }) {
        const answers = [], letter = (i) => String.fromCharCode(65 + i)
        let free = [...places], stack = []
        const name = (g) => (g.from === g.to ? letter(g.from) : g.to === g.from + 1 ? letter(g.from) + letter(g.to) : `${letter(g.from)}-${letter(g.to)}`)
        const centre = (g, t) => (g.sums[2] + g.sums[1] * t) / g.sums[0]
        const draw = (at, say, moment, tone = {}, lit = {}) => ({ at, say, vars: moment === undefined ? {} : { moment }, free: { cells: [...free], tone }, groups: { cells: stack.map((g) => `${name(g)}: ${tidy(centre(g, moment ?? 0))}`), tone: lit } })
        yield draw('begin', `Look at ${some(moments.length, 'second')}, each of them from the beginning. The drops are called A, B, C and so on.`)
        for (const moment of moments) {
          stack = []
          free = places.map((x, i) => x + speeds[i] * moment)
          for (let i = 0; i < places.length; i++) {
            const x = places[i], g = { from: i, to: i, sums: [weights[i], weights[i] * speeds[i], weights[i] * x] }, top = stack.at(-1), met = []
            while (stack.length && meet(stack.at(-1).sums, g.sums) <= moment) {
              const old = stack.pop()
              met.push(name(old))
              g.from = old.from
              g.sums = g.sums.map((v, k) => v + old.sums[k])
            }
            stack.push(g)
            const from = i === 0 ? `Second ${moment}. ` : ''
            const say = met.length
              ? `${from}${letter(i)} would be at ${free[i]}. That is not to the right of ${met[0]}, so they are one drop${met.length > 1 ? `, and so is ${met.slice(1).join(' and ')}` : ''}. The common centre is ${exact(centre(g, moment))}.`
              : `${from}${letter(i)} would be at ${free[i]}${top ? `, to the right of ${name(top)} at ${exact(centre(top, moment))}. They have not met` : ' and is the first group'}.`
            yield draw([...(i === 0 ? ['start'] : []), 'next', ...(met.length ? ['join'] : []), 'push'], say, moment, { now: [i], pair: range(g.from, i) }, { now: [stack.length - 1] })
          }
          answers.push(stack.length)
          yield draw('count', `At second ${moment} there ${stack.length === 1 ? 'is 1 drop' : `are ${stack.length} drops`}.`, moment, {}, { good: range(0, stack.length) })
        }
        yield draw('done', `All seconds are done: ${answers.join(', ')}.`, moments.at(-1))
        return answers
      },
      code: {
        python: `
from math import inf

def meet(a, b):
    closer = a[1] * b[0] - b[1] * a[0]
    if closer <= 0:
        return inf
    gap = b[2] * a[0] - a[2] * b[0]
    return -(-gap // closer)  # the first whole second

def drops_left(places, speeds, weights, moments):
    answers = []                                        #@ begin
    for moment in moments:
        groups = []                                     #@ start
        for x, v, w in zip(places, speeds, weights):
            drop = (w, w * v, w * x)                    #@ next
            while groups and meet(groups[-1], drop) <= moment:
                last = groups.pop()                     #@ join
                drop = tuple(p + q for p, q in zip(last, drop))   #@ join
            groups.append(drop)                         #@ push
        answers.append(len(groups))                     #@ count
    return answers                                      #@ done
`,
        js: `
function meet(a, b) {
  const closer = a[1] * b[0] - b[1] * a[0];
  if (closer <= 0) return Infinity;
  return Math.ceil((b[2] * a[0] - a[2] * b[0]) / closer);   // the first whole second
}

function dropsLeft(places, speeds, weights, moments) {
  const answers = [];                                   //@ begin
  for (const moment of moments) {
    const groups = [];                                  //@ start
    for (let i = 0; i < places.length; i++) {
      const w = weights[i];                             //@ next
      let drop = [w, w * speeds[i], w * places[i]];     //@ next
      while (groups.length && meet(groups.at(-1), drop) <= moment) {
        const last = groups.pop();                      //@ join
        drop = drop.map((sum, k) => sum + last[k]);     //@ join
      }
      groups.push(drop);                                //@ push
    }
    answers.push(groups.length);                        //@ count
  }
  return answers;                                       //@ done
}
`,
        java: `
class Solution {
  static int[] dropsLeft(int[] places, int[] speeds, int[] weights, int[] moments) {
    int n = places.length;
    int[] answers = new int[moments.length];            //@ begin
    long[][] groups = new long[n][];                    //@ begin
    for (int m = 0; m < moments.length; m++) {
      int count = 0;                                    //@ start
      for (int i = 0; i < n; i++) {
        long w = weights[i];                            //@ next
        long[] drop = {w, w * speeds[i], w * places[i]};   //@ next
        while (count > 0 && meet(groups[count - 1], drop) <= moments[m]) {
          long[] last = groups[--count];                //@ join
          for (int k = 0; k < 3; k++) drop[k] += last[k];   //@ join
        }
        groups[count++] = drop;                         //@ push
      }
      answers[m] = count;                               //@ count
    }
    return answers;                                     //@ done
  }

  private static long meet(long[] a, long[] b) {
    long closer = a[1] * b[0] - b[1] * a[0];
    if (closer <= 0) return Long.MAX_VALUE;
    long gap = b[2] * a[0] - a[2] * b[0];
    return (gap + closer - 1) / closer;   // the first whole second
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

struct Drop {
  long long weight, push, pull;
};

long long meet(const Drop& a, const Drop& b) {
  long long closer = a.push * b.weight - b.push * a.weight;
  if (closer <= 0) return LLONG_MAX;
  long long gap = b.pull * a.weight - a.pull * b.weight;
  return (gap + closer - 1) / closer;   // the first whole second
}

vector<int> dropsLeft(vector<int>& places, vector<int>& speeds, vector<int>& weights,
                      vector<int>& moments) {
  vector<int> answers;                                  //@ begin
  for (int moment : moments) {
    vector<Drop> groups;                                //@ start
    for (size_t i = 0; i < places.size(); i++) {
      long long w = weights[i];                         //@ next
      Drop drop{w, w * speeds[i], w * places[i]};       //@ next
      while (!groups.empty() && meet(groups.back(), drop) <= moment) {
        Drop last = groups.back();                      //@ join
        groups.pop_back();                              //@ join
        drop = {drop.weight + last.weight, drop.push + last.push, drop.pull + last.pull};   //@ join
      }
      groups.push_back(drop);                           //@ push
    }
    answers.push_back(groups.size());                   //@ count
  }
  return answers;                                       //@ done
}
`,
      },
    },
    {
      id: 'heap-of-meetings',
      name: 'A chain and a heap of meetings',
      time: 'O((n + m) log n)', space: 'O(n)',
      growth: false,
      cost: 'For n drops and m seconds to look at. There are at most n − 1 unions, and each one plans at most two new meetings. So at most 3n meetings ever go into the heap.',
      idea: [
        'Only neighbours can meet. Keep the drops in a **chain**, and for each drop the second in which it reaches the next one, rounded up to a whole number. All these plans lie in a **heap**, the earliest on top.',
        'Before each answer take out all plans up to this second. Join the two drops by adding their three sums, take the right one out of the chain, and plan anew for the joined drop and for the one before it.',
        'A union makes old plans worthless, but they stay in the heap. So note for each drop its present plan. An entry that says something else is thrown away when it comes out.',
      ],
      right: 'Every pair that is joined has centres in the wrong order at the second of the answer, so it has met by then. That holds in whatever order the plans of one second come out, which is why rounding up does no harm. When no plan up to this second is left, all neighbours are in the right order, and two drops are apart exactly if their centres are. The sums are whole numbers, so nothing is ever rounded but the second itself, and that one exactly.',
      use: 'For everything in which the next event changes the ones after it: collisions, merging areas, clusters that grow together. Throwing old entries away when they come out is easier than looking for them in the heap.',
      views: { wire: WIRE, plans: { type: 'map', label: 'heap: who meets, and in which second' }, answers: ANSWERS },
      *steps(input) {
        const w = wire(input), { n, drops, before, after, name } = w, second = Array(n).fill(Infinity), answers = []
        const heap = []
        let left = n
        const draw = (at, say, vars, tone = {}, lit = {}) => ({ at, say, vars, wire: w.drawn(tone), plans: { pairs: heap.map((p) => [p.who, p.time]), tone: lit }, answers: { cells: [...answers] } })
        const plan = (a) => {
          second[a] = after[a] < n ? meet(drops[a], drops[after[a]]) : Infinity
          if (second[a] === Infinity) return ''
          const who = `${name(a)}, ${name(after[a])}`
          heap.push({ time: second[a], a, who })
          heap.sort((p, q) => p.time - q.time || p.a - q.a)
          return `${name(a)} reaches ${name(after[a])} by second ${second[a]}`
        }
        yield draw('begin', 'Keep weight, weight · speed and weight · place of every drop. Nobody has met yet.', {})
        range(0, n).forEach(plan)
        yield draw(['first', ...(heap.length ? ['plan'] : [])], heap.length ? `Plan for each two neighbours the whole second by which they have met. The earliest is ${heap[0].time}, for ${heap[0].who.replace(', ', ' and ')}.` : 'No drop is faster than the one on its right, so there is nothing to plan.', { left })
        for (const moment of input.moments) {
          let quiet = true
          while (heap.length && heap[0].time <= moment) {
            const top = heap[0]
            if (second[top.a] !== top.time) {
              yield draw(['pop', 'old'], `The plan for ${top.who.replace(', ', ' and ')} is old: one of them has joined another drop since then. Throw it away.`, { moment, left }, {}, { bad: [top.who] })
              heap.shift()
              continue
            }
            heap.shift()
            quiet = false
            const { b, met, names, speed, weight } = w.join(top.a)
            second[b] = Infinity
            left--
            const was = new Set(heap), news = [plan(top.a), before[top.a] >= 0 ? plan(before[top.a]) : ''].filter(Boolean)
            yield draw(['pop', 'join', 'again', ...(news.length ? ['plan'] : [])], `${names[0]} and ${names[1]} meet after ${exact(met)} ${met === 1 ? 'second' : 'seconds'}. Weight ${weight}, speed ${tidy(speed)}. ${news.length ? `New: ${news.join(', ')}.` : 'Nothing new to plan.'}`, { moment, left }, { now: [top.a] }, { now: heap.filter((p) => !was.has(p)).map((p) => p.who) })
          }
          answers.push(left)
          yield draw('answer', `${quiet ? 'No plan is due' : 'No other plan is due'} up to second ${moment}. ${left === 1 ? '1 drop is' : `${left} drops are`} left.`, { moment, left }, { good: w.alive() })
        }
        yield draw('done', `All seconds are answered: ${answers.join(', ')}.`, { left })
        return answers
      },
      code: {
        python: `
from heapq import heappop, heappush
from math import inf

def meet(a, b):
    closer = a[1] * b[0] - b[1] * a[0]
    if closer <= 0:
        return inf
    gap = b[2] * a[0] - a[2] * b[0]
    return -(-gap // closer)  # the first whole second

def drops_left(places, speeds, weights, moments):
    n = len(places)
    drops = [(w, w * v, w * x) for x, v, w in zip(places, speeds, weights)]   #@ begin
    before = list(range(-1, n - 1))                     #@ begin
    after = list(range(1, n + 1))                       #@ begin
    second = [inf] * n                                  #@ begin
    heap = []                                           #@ begin

    def plan(a):
        b = after[a]
        second[a] = meet(drops[a], drops[b]) if b < n else inf
        if second[a] < inf:
            heappush(heap, (second[a], a))              #@ plan

    for a in range(n):
        plan(a)                                         #@ first
    left = n                                            #@ first
    answers = []                                        #@ first
    for moment in moments:
        while heap and heap[0][0] <= moment:
            time, a = heappop(heap)                     #@ pop
            if second[a] != time:
                continue                                #@ old
            b = after[a]                                #@ join
            drops[a] = tuple(p + q for p, q in zip(drops[a], drops[b]))   #@ join
            after[a] = after[b]                         #@ join
            if after[b] < n:
                before[after[b]] = a
            second[b] = inf                             #@ join
            left -= 1                                   #@ join
            plan(a)                                     #@ again
            if before[a] >= 0:
                plan(before[a])
        answers.append(left)                            #@ answer
    return answers                                      #@ done
`,
        js: `
function meet(a, b) {
  const closer = a[1] * b[0] - b[1] * a[0];
  if (closer <= 0) return Infinity;
  return Math.ceil((b[2] * a[0] - a[2] * b[0]) / closer);   // the first whole second
}

class Heap {
  items = [];
  less(i, j) {
    const [s, a] = this.items[i], [t, b] = this.items[j];
    return s < t || (s === t && a < b);
  }
  swap(i, j) {
    [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
  }
  push(item) {
    let i = this.items.push(item) - 1;
    while (i > 0 && this.less(i, (i - 1) >> 1)) {
      this.swap(i, (i - 1) >> 1);
      i = (i - 1) >> 1;
    }
  }
  pop() {
    this.swap(0, this.items.length - 1);
    const top = this.items.pop();
    for (let i = 0; ;) {
      let least = i;
      for (const j of [2 * i + 1, 2 * i + 2]) {
        if (j < this.items.length && this.less(j, least)) least = j;
      }
      if (least === i) return top;
      this.swap(i, least);
      i = least;
    }
  }
}

function dropsLeft(places, speeds, weights, moments) {
  const n = places.length;
  const drops = weights.map((w, i) => [w, w * speeds[i], w * places[i]]);   //@ begin
  const before = weights.map((_, i) => i - 1);          //@ begin
  const after = weights.map((_, i) => i + 1);           //@ begin
  const second = new Array(n).fill(Infinity);           //@ begin
  const heap = new Heap();                              //@ begin

  function plan(a) {
    const b = after[a];
    second[a] = b < n ? meet(drops[a], drops[b]) : Infinity;
    if (second[a] < Infinity) heap.push([second[a], a]);   //@ plan
  }

  for (let a = 0; a < n; a++) plan(a);                  //@ first
  let left = n;                                         //@ first
  const answers = [];                                   //@ first
  for (const moment of moments) {
    while (heap.items.length && heap.items[0][0] <= moment) {
      const [time, a] = heap.pop();                     //@ pop
      if (second[a] !== time) continue;                 //@ old
      const b = after[a];                               //@ join
      drops[a] = drops[a].map((sum, k) => sum + drops[b][k]);   //@ join
      after[a] = after[b];                              //@ join
      if (after[b] < n) before[after[b]] = a;
      second[b] = Infinity;                             //@ join
      left--;                                           //@ join
      plan(a);                                          //@ again
      if (before[a] >= 0) plan(before[a]);
    }
    answers.push(left);                                 //@ answer
  }
  return answers;                                       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  private static final long NEVER = Long.MAX_VALUE;
  private static long[][] drops;
  private static int[] before, after;
  private static long[] second;
  private static PriorityQueue<long[]> heap;

  static int[] dropsLeft(int[] places, int[] speeds, int[] weights, int[] moments) {
    int n = places.length;
    drops = new long[n][];                              //@ begin
    before = new int[n];                                //@ begin
    after = new int[n];                                 //@ begin
    second = new long[n];                               //@ begin
    heap = new PriorityQueue<>((p, q) -> Long.compare(p[0], q[0]));   //@ begin
    for (int i = 0; i < n; i++) {
      long w = weights[i];                              //@ begin
      drops[i] = new long[] {w, w * speeds[i], w * places[i]};   //@ begin
      before[i] = i - 1;                                //@ begin
      after[i] = i + 1;                                 //@ begin
    }

    for (int a = 0; a < n; a++) plan(a);                //@ first
    int left = n;                                       //@ first
    int[] answers = new int[moments.length];            //@ first
    for (int m = 0; m < moments.length; m++) {
      while (!heap.isEmpty() && heap.peek()[0] <= moments[m]) {
        long[] top = heap.poll();                       //@ pop
        int a = (int) top[1];                           //@ pop
        if (second[a] != top[0]) continue;              //@ old
        int b = after[a];                               //@ join
        for (int k = 0; k < 3; k++) drops[a][k] += drops[b][k];   //@ join
        after[a] = after[b];                            //@ join
        if (after[b] < n) before[after[b]] = a;
        second[b] = NEVER;                              //@ join
        left--;                                         //@ join
        plan(a);                                        //@ again
        if (before[a] >= 0) plan(before[a]);
      }
      answers[m] = left;                                //@ answer
    }
    return answers;                                     //@ done
  }

  private static void plan(int a) {
    int b = after[a];
    second[a] = b < drops.length ? meet(drops[a], drops[b]) : NEVER;
    if (second[a] < NEVER) heap.add(new long[] {second[a], a});   //@ plan
  }

  private static long meet(long[] a, long[] b) {
    long closer = a[1] * b[0] - b[1] * a[0];
    if (closer <= 0) return NEVER;
    long gap = b[2] * a[0] - a[2] * b[0];
    return (gap + closer - 1) / closer;   // the first whole second
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

struct Drop {
  long long weight, push, pull;
};

long long meet(const Drop& a, const Drop& b) {
  long long closer = a.push * b.weight - b.push * a.weight;
  if (closer <= 0) return LLONG_MAX;
  long long gap = b.pull * a.weight - a.pull * b.weight;
  return (gap + closer - 1) / closer;   // the first whole second
}

vector<int> dropsLeft(vector<int>& places, vector<int>& speeds, vector<int>& weights,
                      vector<int>& moments) {
  int n = places.size();
  vector<Drop> drops(n);                                //@ begin
  vector<int> before(n), after(n);                      //@ begin
  vector<long long> second(n, LLONG_MAX);               //@ begin
  using Plan = pair<long long, int>;                    //@ begin
  priority_queue<Plan, vector<Plan>, greater<Plan>> heap;   //@ begin
  for (int i = 0; i < n; i++) {
    long long w = weights[i];                           //@ begin
    drops[i] = {w, w * speeds[i], w * places[i]};       //@ begin
    before[i] = i - 1;                                  //@ begin
    after[i] = i + 1;                                   //@ begin
  }
  auto plan = [&](int a) {
    int b = after[a];
    second[a] = b < n ? meet(drops[a], drops[b]) : LLONG_MAX;
    if (second[a] < LLONG_MAX) heap.push({second[a], a});   //@ plan
  };

  for (int a = 0; a < n; a++) plan(a);                  //@ first
  int left = n;                                         //@ first
  vector<int> answers;                                  //@ first
  for (int moment : moments) {
    while (!heap.empty() && heap.top().first <= moment) {
      auto [time, a] = heap.top();                      //@ pop
      heap.pop();                                       //@ pop
      if (second[a] != time) continue;                  //@ old
      int b = after[a];                                 //@ join
      drops[a].weight += drops[b].weight;               //@ join
      drops[a].push += drops[b].push;                   //@ join
      drops[a].pull += drops[b].pull;                   //@ join
      after[a] = after[b];                              //@ join
      if (after[b] < n) before[after[b]] = a;
      second[b] = LLONG_MAX;                            //@ join
      left--;                                           //@ join
      plan(a);                                          //@ again
      if (before[a] >= 0) plan(before[a]);
    }
    answers.push_back(left);                            //@ answer
  }
  return answers;                                       //@ done
}
`,
      },
    },
    {
      id: 'a-drawer-for-each-second',
      name: 'A drawer for each second, no heap',
      time: 'O((n + m) log m)', space: 'O(n + m)',
      growth: false,
      cost: 'For n drops and m seconds to look at. At most 3n plans are made, and a binary search finds the drawer for each of them.',
      idea: [
        'The order within one second does not matter, and nobody asks what happens between two of the given seconds. So a plan only has to know before **which answer** it is due.',
        'Give every second in `moments` a drawer, and one more for “never”. A plan goes into the drawer of the first given second that is not before the meeting. Before an answer empty its drawer: join, plan anew, and put the new plans into drawers. Some of them come into the very drawer that is being emptied.',
      ],
      right: 'A pair in the drawer of a second has centres in the wrong order at that second, so joining it is right, whatever else has been joined before. And no pair is missed: when a drop changes, the two plans it is part of are made again. A note for each drop says which drawer is the present one, so a slip that was left behind does nothing.',
      use: 'When only the state at given moments counts. It replaces the heap with plain lists, and a long run of events that fall between two questions needs no order at all.',
      views: { wire: WIRE, drawers: { type: 'map', label: 'drawers: second and who meets by then' }, answers: ANSWERS },
      *steps(input) {
        const w = wire(input), { n, drops, before, after, name } = w, { moments } = input, m = moments.length, drawer = Array(n).fill(-1), answers = []
        const drawers = range(0, m + 1).map(() => [])
        let left = n
        const say2 = (d) => (d < m ? `second ${moments[d]}` : 'never')
        const draw = (at, say, vars, tone = {}, lit = {}) => ({ at, say, vars, wire: w.drawn(tone), drawers: { pairs: drawers.slice(0, m).map((list, d) => [moments[d], list.map((p) => p.who).join('; ') || ' ']), tone: lit }, answers: { cells: [...answers] } })
        const plan = (a, now) => {
          const time = after[a] < n ? meet(drops[a], drops[after[a]]) : Infinity, first = moments.findIndex((s) => s >= time)
          const d = Math.max(now, first < 0 ? m : first)
          drawer[a] = d
          drawers[d].push({ a, who: after[a] < n ? `${name(a)}, ${name(after[a])}` : name(a) })
          return d < m ? `${name(a)} and ${name(after[a])} into the drawer of ${say2(d)}` : ''
        }
        yield draw('begin', `A drawer for each of the ${some(m, 'second')}. All of them are empty.`, {})
        range(0, n).forEach((a) => plan(a, 0))
        yield draw(['first', 'plan'], drawers.slice(0, m).some((d) => d.length) ? 'Put each pair of neighbours into the drawer of the first second by which they have met. Who never meets goes into a drawer that is not opened.' : 'No pair of neighbours meets up to the last of these seconds. All drawers stay empty.', { left })
        for (let now = 0; now < m; now++) {
          let quiet = true
          while (drawers[now].length) {
            const { a, who } = drawers[now].pop()
            if (drawer[a] !== now) {
              yield draw(['pop', 'old'], `The slip for ${who.replace(', ', ' and ')} is old: one of them has joined another drop since then.`, { now, left }, {}, { bad: [moments[now]] })
              continue
            }
            quiet = false
            const { b, met, names, speed, weight } = w.join(a)
            drawer[b] = -1
            left--
            const news = [plan(a, now), before[a] >= 0 ? plan(before[a], now) : ''].filter(Boolean)
            yield draw(['pop', 'join', 'again', 'plan'], `${names[0]} and ${names[1]} have met, after ${exact(met)} ${met === 1 ? 'second' : 'seconds'}. Weight ${weight}, speed ${tidy(speed)}. ${news.length ? `New: ${news.join(', ')}.` : 'They meet nobody else in time.'}`, { now, left }, { now: [a] }, { now: [moments[now]] })
          }
          answers.push(left)
          yield draw('answer', `The drawer of ${say2(now)} is ${quiet ? '' : 'now '}empty. ${left === 1 ? '1 drop is' : `${left} drops are`} left.`, { now, left }, { good: w.alive() }, { good: [moments[now]] })
        }
        yield draw('done', `All seconds are answered: ${answers.join(', ')}.`, { left })
        return answers
      },
      code: {
        python: `
from bisect import bisect_left
from math import inf

def meet(a, b):
    closer = a[1] * b[0] - b[1] * a[0]
    if closer <= 0:
        return inf
    gap = b[2] * a[0] - a[2] * b[0]
    return -(-gap // closer)  # the first whole second

def drops_left(places, speeds, weights, moments):
    n = len(places)
    drops = [(w, w * v, w * x) for x, v, w in zip(places, speeds, weights)]   #@ begin
    before = list(range(-1, n - 1))                     #@ begin
    after = list(range(1, n + 1))                       #@ begin
    drawer = [-1] * n                                   #@ begin
    drawers = [[] for _ in range(len(moments) + 1)]     #@ begin

    def plan(a, now):
        b = after[a]
        time = meet(drops[a], drops[b]) if b < n else inf
        drawer[a] = max(now, bisect_left(moments, time))   #@ plan
        drawers[drawer[a]].append(a)                    #@ plan

    for a in range(n):
        plan(a, 0)                                      #@ first
    left = n                                            #@ first
    answers = []                                        #@ first
    for now in range(len(moments)):
        while drawers[now]:
            a = drawers[now].pop()                      #@ pop
            if drawer[a] != now:
                continue                                #@ old
            b = after[a]                                #@ join
            drops[a] = tuple(p + q for p, q in zip(drops[a], drops[b]))   #@ join
            after[a] = after[b]                         #@ join
            if after[b] < n:
                before[after[b]] = a
            drawer[b] = -1                              #@ join
            left -= 1                                   #@ join
            plan(a, now)                                #@ again
            if before[a] >= 0:
                plan(before[a], now)
        answers.append(left)                            #@ answer
    return answers                                      #@ done
`,
        js: `
function meet(a, b) {
  const closer = a[1] * b[0] - b[1] * a[0];
  if (closer <= 0) return Infinity;
  return Math.ceil((b[2] * a[0] - a[2] * b[0]) / closer);   // the first whole second
}

function firstFrom(moments, time) {
  let low = 0, high = moments.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (moments[middle] < time) low = middle + 1;
    else high = middle;
  }
  return low;
}

function dropsLeft(places, speeds, weights, moments) {
  const n = places.length;
  const drops = weights.map((w, i) => [w, w * speeds[i], w * places[i]]);   //@ begin
  const before = weights.map((_, i) => i - 1);          //@ begin
  const after = weights.map((_, i) => i + 1);           //@ begin
  const drawer = new Array(n).fill(-1);                 //@ begin
  const drawers = Array.from({ length: moments.length + 1 }, () => []);   //@ begin

  function plan(a, now) {
    const b = after[a];
    const time = b < n ? meet(drops[a], drops[b]) : Infinity;
    drawer[a] = Math.max(now, firstFrom(moments, time));   //@ plan
    drawers[drawer[a]].push(a);                         //@ plan
  }

  for (let a = 0; a < n; a++) plan(a, 0);               //@ first
  let left = n;                                         //@ first
  const answers = [];                                   //@ first
  for (let now = 0; now < moments.length; now++) {
    while (drawers[now].length) {
      const a = drawers[now].pop();                     //@ pop
      if (drawer[a] !== now) continue;                  //@ old
      const b = after[a];                               //@ join
      drops[a] = drops[a].map((sum, k) => sum + drops[b][k]);   //@ join
      after[a] = after[b];                              //@ join
      if (after[b] < n) before[after[b]] = a;
      drawer[b] = -1;                                   //@ join
      left--;                                           //@ join
      plan(a, now);                                     //@ again
      if (before[a] >= 0) plan(before[a], now);
    }
    answers.push(left);                                 //@ answer
  }
  return answers;                                       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  private static int[] moments, before, after, drawer;
  private static long[][] drops;
  private static List<ArrayDeque<Integer>> drawers;

  static int[] dropsLeft(int[] places, int[] speeds, int[] weights, int[] seconds) {
    int n = places.length, m = seconds.length;
    moments = seconds;                                  //@ begin
    drops = new long[n][];                              //@ begin
    before = new int[n];                                //@ begin
    after = new int[n];                                 //@ begin
    drawer = new int[n];                                //@ begin
    drawers = new ArrayList<>();                        //@ begin
    for (int i = 0; i <= m; i++) drawers.add(new ArrayDeque<>());   //@ begin
    for (int i = 0; i < n; i++) {
      long w = weights[i];                              //@ begin
      drops[i] = new long[] {w, w * speeds[i], w * places[i]};   //@ begin
      before[i] = i - 1;                                //@ begin
      after[i] = i + 1;                                 //@ begin
    }

    for (int a = 0; a < n; a++) plan(a, 0);             //@ first
    int left = n;                                       //@ first
    int[] answers = new int[m];                         //@ first
    for (int now = 0; now < m; now++) {
      while (!drawers.get(now).isEmpty()) {
        int a = drawers.get(now).pop();                 //@ pop
        if (drawer[a] != now) continue;                 //@ old
        int b = after[a];                               //@ join
        for (int k = 0; k < 3; k++) drops[a][k] += drops[b][k];   //@ join
        after[a] = after[b];                            //@ join
        if (after[b] < n) before[after[b]] = a;
        drawer[b] = -1;                                 //@ join
        left--;                                         //@ join
        plan(a, now);                                   //@ again
        if (before[a] >= 0) plan(before[a], now);
      }
      answers[now] = left;                              //@ answer
    }
    return answers;                                     //@ done
  }

  private static void plan(int a, int now) {
    int b = after[a], low = 0, high = moments.length;
    long time = b < drops.length ? meet(drops[a], drops[b]) : Long.MAX_VALUE;
    while (low < high) {
      int middle = (low + high) / 2;
      if (moments[middle] < time) low = middle + 1;
      else high = middle;
    }
    drawer[a] = Math.max(now, low);                     //@ plan
    drawers.get(drawer[a]).push(a);                     //@ plan
  }

  private static long meet(long[] a, long[] b) {
    long closer = a[1] * b[0] - b[1] * a[0];
    if (closer <= 0) return Long.MAX_VALUE;
    long gap = b[2] * a[0] - a[2] * b[0];
    return (gap + closer - 1) / closer;   // the first whole second
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Drop {
  long long weight, push, pull;
};

long long meet(const Drop& a, const Drop& b) {
  long long closer = a.push * b.weight - b.push * a.weight;
  if (closer <= 0) return LLONG_MAX;
  long long gap = b.pull * a.weight - a.pull * b.weight;
  return (gap + closer - 1) / closer;   // the first whole second
}

vector<int> dropsLeft(vector<int>& places, vector<int>& speeds, vector<int>& weights,
                      vector<int>& moments) {
  int n = places.size(), m = moments.size();
  vector<Drop> drops(n);                                //@ begin
  vector<int> before(n), after(n), drawer(n, -1);       //@ begin
  vector<vector<int>> drawers(m + 1);                   //@ begin
  for (int i = 0; i < n; i++) {
    long long w = weights[i];                           //@ begin
    drops[i] = {w, w * speeds[i], w * places[i]};       //@ begin
    before[i] = i - 1;                                  //@ begin
    after[i] = i + 1;                                   //@ begin
  }
  auto plan = [&](int a, int now) {
    int b = after[a];
    long long time = b < n ? meet(drops[a], drops[b]) : LLONG_MAX;
    int first = lower_bound(moments.begin(), moments.end(), time) - moments.begin();
    drawer[a] = max(now, first);                        //@ plan
    drawers[drawer[a]].push_back(a);                    //@ plan
  };

  for (int a = 0; a < n; a++) plan(a, 0);               //@ first
  int left = n;                                         //@ first
  vector<int> answers;                                  //@ first
  for (int now = 0; now < m; now++) {
    while (!drawers[now].empty()) {
      int a = drawers[now].back();                      //@ pop
      drawers[now].pop_back();                          //@ pop
      if (drawer[a] != now) continue;                   //@ old
      int b = after[a];                                 //@ join
      drops[a].weight += drops[b].weight;               //@ join
      drops[a].push += drops[b].push;                   //@ join
      drops[a].pull += drops[b].pull;                   //@ join
      after[a] = after[b];                              //@ join
      if (after[b] < n) before[after[b]] = a;
      drawer[b] = -1;                                   //@ join
      left--;                                           //@ join
      plan(a, now);                                     //@ again
      if (before[a] >= 0) plan(before[a], now);
    }
    answers.push_back(left);                            //@ answer
  }
  return answers;                                       //@ done
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Believes old plans', js: but(['if (second[a] !== time) continue;', 'if (gone[a] || after[a] >= n) continue;']) },
    { name: 'Forgets the drop before the union', js: but(['      if (before[a] >= 0) plan(before[a]);\n', '']) },
    { name: 'Counts a union one second late', js: but(['heap[0][0] <= moment', 'heap[0][0] < moment']) },
    { name: 'Counts only the first plan', js: but(['    return left;\n', '    while (k < n && first[k] <= moment) k++;\n    return n - k;\n'], ['  let left = n;\n', '  let left = n, k = 0;\n  const first = Float64Array.from(second).sort();\n']) },
    { name: 'Takes the plain average of the speeds', js: decimals('(v[a] + v[b]) / 2') },
    { name: 'Calculates with decimals', js: decimals('(mass[a] * v[a] + mass[b] * v[b]) / both') },
  ],
  mistakes: [
    { title: 'Trusting a plan that is out of date', text: 'After a union the old plans of both drops are still in the heap. If nobody checks them, drops are joined that have not met. Note for each drop which plan is the present one.', wrong: 'Believes old plans', shows: { places: [0, 5, 8, 12], speeds: [1, 0, -1, 3], weights: [3, 3, 2, 2], moments: [4, 5] } },
    { title: 'Forgetting the neighbour on the left', text: 'The joined drop has a new speed. That changes not only when it reaches the next one, but also when the one before it catches up.', wrong: 'Forgets the drop before the union', shows: { places: [0, 4, 8], speeds: [1, 0, -2], weights: [2, 1, 1], moments: [2, 3] } },
    { title: 'Taking the average of the speeds', text: 'A heavy drop hardly changes its speed when a light one runs into it. The speeds have to be weighed: add weight · speed and divide by the common weight.', wrong: 'Takes the plain average of the speeds', shows: { places: [0, 2, 6], speeds: [2, 0, 1], weights: [9, 1, 1], moments: [1, 20] } },
    { title: 'Working with decimals', text: 'A speed like 1/3 has no exact decimal. After some thousand unions a drop is a tiny bit off, and a meeting at second 5,000 happens a moment later. Keep the three sums as whole numbers and divide only once, at the end.' },
    { title: 'Counting too late', text: 'Drops that meet exactly at the second that is asked for are one already. So all plans up to **and including** this second have to be carried out first.', wrong: 'Counts a union one second late', shows: { places: [0, 2], speeds: [1, 0], weights: [1, 1], moments: [2] } },
  ],
  questions: [
    { q: 'Why may the unions of one second come in any order?', a: 'What counts is the state at the end of the second. Two neighbours are joined only if their centres are in the wrong order then, and such a pair is together in the true state as well. Whichever pair is taken first, the joining stops at the same drops.' },
    { q: 'And if I need the exact times of all unions?', a: 'Then the order counts, and times have to be compared as fractions: a/b < c/d means a · d < c · b. These products need up to 100 bits, so take `__int128` in C++, `BigInteger` in Java and `BigInt` in JavaScript.' },
    { q: 'Why does the centre not notice the unions?', a: 'The sum of weight · place changes in each second by the sum of weight · speed. A union leaves this sum as it is, that is how the new speed was chosen. So the sum of weight · place goes on as if nothing had happened, and with it the centre.' },
    { q: 'Could I go through the seconds one by one and move all drops?', a: 'Between two whole seconds a drop can be hit, change its speed and be somewhere else than it would have been. So you would need the order of events anyway. With the centres the question of what happened in between does not come up.' },
  ],
  related: ['numbers-that-run-into-each-other', 'groups-on-a-narrow-road', 'closest-earlier-value-for-every-day'],
}

/** n drops, two or three places apart, with speeds from -fast to fast. */
function byChance(r, n, fast, heavy) {
  return { places: range(0, n).map((i) => 2 * i + r.int(0, 1)), speeds: r.ints(n, -fast, fast), weights: r.ints(n, 1, heavy) }
}
/** Two clouds of 2q drops each. Each one runs together around its middle, and then the two meet after exactly 5,000 seconds. */
function clouds(r, q) {
  const places = [], speeds = [], weights = []
  for (const [middle, way] of [[q, 5], [q + 50000, -5]]) {
    const inner = range(0, q).map(() => [r.int(501, 900), r.int(1, 10)])
    for (let j = q; j >= 1; j--) { places.push(middle - j); speeds.push(way + inner[j - 1][0]); weights.push(inner[j - 1][1]) }
    for (let j = 1; j <= q; j++) { places.push(middle + j); speeds.push(way - inner[j - 1][0]); weights.push(inner[j - 1][1]) }
  }
  return { places, speeds, weights, moments: [25, 4999, 5000] }
}
