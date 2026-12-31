const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (all, most = 6) => (all.length > most ? `${all.slice(0, most - 1).join(', ')} and so on` : all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` : String(all[0]))
const root = (n) => { let k = Math.floor(Math.sqrt(n)); while (k * k > n) k--; while ((k + 1) * (k + 1) <= n) k++; return k }

// The corridor in rows of ten, at most forty lamps
const DRAWN = 40
function corridor(n, tones) {
  const some = Math.min(n, DRAWN)
  return { rows: range(0, Math.ceil(some / 10)).map((r) => range(10 * r + 1, Math.min(some, 10 * r + 10) + 1)), tone: Object.fromEntries(Object.entries(tones).map(([t, all]) => [t, all.filter((x) => x <= some).map((x) => [Math.floor((x - 1) / 10), (x - 1) % 10])])) }
}
// The same lamps laid around the first one in corners: 1, then 2 to 4, then 5 to 9. Each corner ends in the top row
const SIDE = 6
const spot = (x) => { const k = Math.ceil(Math.sqrt(x)), i = x - (k - 1) * (k - 1) - 1; return i < k ? [k - 1, i] : [2 * k - 2 - i, k - 1] }
function corners(upTo, tones) {
  const some = Math.min(upTo, SIDE * SIDE), side = Math.ceil(Math.sqrt(some)), rows = range(0, side).map(() => Array(side).fill(''))
  for (const x of range(1, some + 1)) { const [r, c] = spot(x); rows[r][c] = x }
  return { rows, tone: Object.fromEntries(Object.entries(tones).map(([t, all]) => [t, all.filter((x) => x <= some).map(spot)])) }
}
// The rounds that come to one lamp, each above its partner
function pairs(lamp, tone = {}) {
  const small = range(1, root(lamp) + 1).filter((d) => lamp % d === 0)
  return { rows: [small, small.map((d) => lamp / d)], left: ['round', 'partner'], tone: Object.fromEntries(Object.entries(tone).map(([t, all]) => [t, small.flatMap((d, c) => (all(d) ? [[0, c], [1, c]] : []))])) }
}
const twins = (lamp) => range(1, root(lamp) + 1).filter((d) => lamp % d === 0 && d * d < lamp)

export default {
  rank: 656,
  title: 'Lamps switched in n rounds',
  known: ['locker problem'],
  also: ['bulb switcher', 'light bulbs in a corridor', '100 lockers', 'count perfect squares up to n'],
  level: 'medium',
  tags: ['maths', 'counting'],
  topics: [],
  about: 'A corridor has n lamps, and in round k every k-th switch is pressed. How many lamps shine after n rounds?',

  task: [
    'In a long corridor hang `n` lamps, numbered from 1 to `n`. All of them are off. The caretaker is bored and walks along the corridor `n` times. In round 1 he presses every switch, in round 2 every second one: 2, 4, 6 and so on. In round 3 he presses 3, 6, 9, and in the last round only the switch of lamp `n`.',
    'A lamp that is off goes on when its switch is pressed, and one that is on goes off. Return how many lamps are on after all `n` rounds.',
  ],
  call: {
    name: 'lampsOn',
    takes: { n: { type: 'long', label: 'Lamps and rounds', min: 1, max: 100000000000000, most: 99 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 20 }, out: 4, why: 'The lamps 1, 4, 9 and 16 are on in the end. All the others have been switched off again.' },
    { in: { n: 9 }, out: 3, why: 'Lamp 9 is pressed in the rounds 1, 3 and 9. Three times leaves it on.' },
    { in: { n: 3 }, out: 1, why: 'Only lamp 1 stays on. The lamps 2 and 3 are pressed twice each.' },
  ],
  limits: [
    { is: 'n from 1 to 100,000,000,000,000', so: 'Nobody can walk past so many lamps, and no list can hold them. Even one look at each lamp takes too long.' },
  ],
  hints: [
    'Look at one single lamp, say number 12. In which rounds is its switch pressed?',
    'Those are the rounds 1, 2, 3, 4, 6 and 12. Which of them belong together, if you think of 12 as a product?',
    'Two presses cancel each other out. For which lamps does one round have no partner?',
  ],
  asks: {
    views: { lamps: { type: 'grid', label: 'the corridor, lamps that shine are green' } },
    *steps() {
      const on = (rounds) => range(1, 21).filter((x) => range(1, rounds + 1).filter((k) => x % k === 0).length % 2)
      yield { say: 'All 20 lamps are off.', lamps: corridor(20, {}) }
      yield { say: 'In round 1 every switch is pressed. Now all lamps are on.', lamps: corridor(20, { good: on(1) }) }
      yield { say: 'In round 2 every second switch is pressed. The lamps 2, 4, 6 and so on go off.', lamps: corridor(20, { good: on(2), bad: range(1, 11).map((x) => 2 * x) }) }
      yield { say: 'In round 3 lamp 3 goes off, but lamp 6 goes on again. So a press does not always mean off.', lamps: corridor(20, { good: on(3).filter((x) => x % 3), now: [6, 12, 18], bad: [3, 9, 15] }) }
      yield { say: 'After 20 rounds only the lamps 1, 4, 9 and 16 shine. Return how many there are: 4.', lamps: corridor(20, { good: on(20) }) }
    },
  },
  cases: [
    { name: 'A single lamp', in: { n: 1 } },
    { name: 'The second one that stays on', in: { n: 4 } },
    { name: 'One before the next', in: { n: 24 } },
    { name: 'Exactly at the next', in: { n: 25 } },
    { name: 'One hundred', in: { n: 100 } },
    { name: 'One less than one hundred', in: { n: 99 } },
    { name: 'Fifty times fifty', in: { n: 2500 } },
  ],
  large: [5000, 100000000000000],
  random: (r, n) => {
    if (!n) return { n: r.int(1, 90) }
    const k = r.int(Math.floor(Math.sqrt(n) * 0.95), Math.floor(Math.sqrt(n)))
    return { n: r.pick([k * k, k * k - 1, k * k - r.int(1, k)]) }
  },
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'stand-beside-each-lamp',
      name: 'Stand beside one lamp after the other',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Lamp 20 has to be watched for 20 rounds, lamp 1,000 for 1,000. Together that is n · n / 2 looks, but nothing has to be stored.',
      idea: ['Do not walk with the caretaker, but stand still beside a lamp. Round `k` comes to this lamp when its number can be divided by `k`. Then the lamp changes, otherwise it stays as it is. Later rounds than the number of the lamp never reach it. At the end note whether it is on, and go to the next lamp.'],
      right: 'The switches do not influence each other. So it makes no difference whether you watch all lamps during one round or one lamp during all rounds. Every press is seen exactly once in both cases.',
      use: 'For small corridors, and to find out which lamps stay on. Writing down the numbers 1, 4, 9 and 16 leads to the idea behind the fast way.',
      views: { rounds: { type: 'grid', label: 'the rounds that press this switch' }, lamps: { type: 'grid', label: 'the corridor, lamps that shine are green' } },
      *steps({ n }) {
        const lit = [], after = (x) => ({ gone: range(1, x).filter((y) => !lit.includes(y)), good: lit.filter((y) => y < x) })
        const presses = (x) => { const all = range(1, x + 1).filter((k) => x % k === 0), show = all.length > 8 ? [...all.slice(0, 7), '…'] : all; return { rows: [show, show.map((k, i) => (k === '…' ? '…' : i % 2 ? 'off' : 'on'))], left: ['round', 'lamp'], tone: { good: show.flatMap((k, i) => (i % 2 || k === '…' ? [] : [[1, i]])) } } }
        yield { at: 'begin', say: 'Nothing is counted yet. Begin beside lamp 1.', vars: { count: 0 }, rounds: { rows: [[''], ['']], left: ['round', 'lamp'] }, lamps: corridor(n, { now: [1] }) }
        for (const x of n <= 40 ? range(1, n + 1) : range(1, 17)) {
          const all = range(1, x + 1).filter((k) => x % k === 0), on = all.length % 2 === 1
          const tone = after(x)
          if (on) lit.push(x)
          yield { at: ['press', 'count'], say: `Lamp ${x} is pressed in ${all.length === 1 ? 'round' : 'the rounds'} ${list(all, 9)}. ${all.length === 1 ? 'That is once' : all.length === 2 ? 'That is twice' : `That is ${all.length} times`}, so it ends up ${on ? 'on' : 'off'}.`, vars: { count: lit.length }, rounds: presses(x), lamps: corridor(n, { ...tone, now: [x] }) }
        }
        const total = root(n), shine = range(1, Math.min(total, 6) + 1).map((k) => k * k)
        if (n > 40) yield { at: ['press', 'count'], say: `Go on like this up to lamp ${n}.`, vars: { count: total }, rounds: { rows: [[''], ['']], left: ['round', 'lamp'] }, lamps: corridor(n, { good: shine }) }
        yield { at: 'end', say: `${total === 1 ? 'One lamp shines' : `${total} lamps shine`}.${n > 8 && n <= 40 ? ` Their numbers are ${list(lit, 9)}. Do you see what they have in common?` : ''}`, vars: { count: total }, lamps: corridor(n, { good: shine, gone: range(1, Math.min(n, DRAWN) + 1).filter((x) => !shine.includes(x)) }) }
        return total
      },
      code: {
        python: `
def lamps_on(n):
    count = 0                                #@ begin
    for lamp in range(1, n + 1):
        on = 0
        for k in range(1, lamp + 1):
            if lamp % k == 0:
                on = 1 - on                  #@ press
        count += on                          #@ count
    return count                             #@ end
`,
        js: `
function lampsOn(n) {
  let count = 0;                             //@ begin
  for (let lamp = 1; lamp <= n; lamp++) {
    let on = 0;
    for (let k = 1; k <= lamp; k++) {
      if (lamp % k === 0) on = 1 - on;       //@ press
    }
    count += on;                             //@ count
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static int lampsOn(long n) {
    int count = 0;                           //@ begin
    for (long lamp = 1; lamp <= n; lamp++) {
      int on = 0;
      for (long k = 1; k <= lamp; k++) {
        if (lamp % k == 0) on = 1 - on;      //@ press
      }
      count += on;                           //@ count
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
int lampsOn(long long n) {
  int count = 0;                             //@ begin
  for (long long lamp = 1; lamp <= n; lamp++) {
    int on = 0;
    for (long long k = 1; k <= lamp; k++) {
      if (lamp % k == 0) on = 1 - on;        //@ press
    }
    count += on;                             //@ count
  }
  return count;                              //@ end
}
`,
      },
    },
    {
      id: 'jump-from-square-to-square',
      name: 'Visit only the lamps that stay on',
      time: 'O(√n)', space: 'O(1)',
      cost: 'One step for each lamp that shines. For the longest corridor these are 10 million, and nothing is stored.',
      idea: [
        'Round `k` comes to lamp 12 when 12 can be divided by `k`. Such rounds come in pairs: 1 · 12, 2 · 6 and 3 · 4. One of the two presses switches it on, the other one off. So all presses cancel out, and lamp 12 ends up dark.',
        'With lamp 16 it is 1 · 16, 2 · 8 and 4 · 4. Here the 4 is its own partner, and round 4 comes only once. That single press leaves the lamp on. So exactly the square numbers shine: 1, 4, 9, 16.',
        'From one square to the next it is 3, then 5, then 7, always two more. So jump along and count.',
      ],
      right: [
        'If `k` divides the number of a lamp, so does the partner, the number divided by `k`. The partner of the partner is `k` again, so the pairs are clear. A number without a partner has to be `k` with `k · k` equal to the lamp, and there is at most one such `k`. So the lamps with an odd number of presses are the squares, and no others.',
        'The jumps are right because a square with one more row and column needs `2k + 1` lamps more.',
      ],
      use: 'When you want to name the lamps and not only count them, or when there is no root function at hand.',
      views: { pairs: { type: 'grid', label: 'rounds that come to one lamp' }, corners: { type: 'grid', label: 'lamps laid in corners (at most 36)' } },
      *steps({ n }) {
        const dark = [12, 10, 8, 6, 5, 3, 2].find((x) => x <= n), bright = n >= 16 ? 16 : root(n) ** 2
        const both = (x) => twins(x).map((d) => `${d} · ${x / d}`)
        if (dark) yield { at: 'begin', say: `Lamp ${dark} is pressed in the rounds that divide it: ${list(both(dark))}. They come in pairs, on and off, so it ends up dark.`, vars: {}, pairs: pairs(dark, { pair: () => true }), corners: corners(1, {}) }
        yield { at: 'begin', say: `Lamp ${bright} is ${root(bright)} · ${root(bright)}. Round ${root(bright)} is its own partner and comes only once. This press is left over, so the lamp stays on.`, vars: {}, pairs: pairs(bright, { pair: (d) => d * d !== bright, good: (d) => d * d === bright }), corners: corners(1, {}) }
        const total = root(n), stops = total <= 12 ? range(1, total + 1) : [...range(1, SIDE + 1), total]
        for (const k of stops) {
          const lamp = k * k, far = k > 1 && !stops.includes(k - 1)
          yield { at: ['shines', 'jump'], say: far ? `Jump on like this. The last one that shines is lamp ${lamp}, number ${k}.` : `Lamp ${lamp} is ${k} · ${k} and shines. ${k > 1 ? `It is the only one in its corner of ${2 * k - 1}. ` : ''}The next one is ${2 * k + 1} further.`, vars: { count: k, lamp: lamp + 2 * k + 1, gap: 2 * k + 3 }, corners: corners(lamp, { kept: range(1, k).map((x) => x * x), now: [lamp], pair: range((k - 1) * (k - 1) + 1, lamp) }) }
        }
        const next = (total + 1) ** 2
        yield { at: 'end', say: `Lamp ${next} would be the next, but the corridor ends at lamp ${n}. ${total > 1 ? `So ${total} lamps shine` : 'So only one lamp shines'}${total > 2 && total <= 6 ? `, with ${list(range(1, total).map((k) => 2 * k))} dark ones between them` : ''}.`, vars: { count: total, lamp: next, gap: 2 * total + 3 }, corners: corners(n, { good: range(1, total + 1).map((x) => x * x), gone: range(1, Math.min(n, SIDE * SIDE) + 1).filter((x) => root(x) ** 2 !== x) }) }
        return total
      },
      code: {
        python: `
def lamps_on(n):
    count, lamp, gap = 0, 1, 3               #@ begin
    while lamp <= n:
        count += 1                           #@ shines
        lamp += gap                          #@ jump
        gap += 2                             #@ jump
    return count                             #@ end
`,
        js: `
function lampsOn(n) {
  let count = 0, lamp = 1, gap = 3;          //@ begin
  while (lamp <= n) {
    count++;                                 //@ shines
    lamp += gap;                             //@ jump
    gap += 2;                                //@ jump
  }
  return count;                              //@ end
}
`,
        java: `
class Solution {
  static int lampsOn(long n) {
    int count = 0;                           //@ begin
    long lamp = 1, gap = 3;                  //@ begin
    while (lamp <= n) {
      count++;                               //@ shines
      lamp += gap;                           //@ jump
      gap += 2;                              //@ jump
    }
    return count;                            //@ end
  }
}
`,
        cpp: `
int lampsOn(long long n) {
  int count = 0;                             //@ begin
  long long lamp = 1, gap = 3;               //@ begin
  while (lamp <= n) {
    count++;                                 //@ shines
    lamp += gap;                             //@ jump
    gap += 2;                                //@ jump
  }
  return count;                              //@ end
}
`,
      },
    },
    {
      id: 'take-the-root',
      name: 'Take the root of n',
      time: 'O(1)', space: 'O(1)',
      cost: 'One root and two tests, for a corridor of any length.',
      idea: [
        'Lay the lamps in corners around the first one. Every full corner makes the square one longer, and exactly one lamp of it shines. So the number of lamps that shine is the side of the largest full square, and that is the root of `n` without the part after the point.',
        'The root function works with decimals, which are not always exact for large numbers. So test the result with whole numbers, and move it by one if needed.',
      ],
      right: 'The lamps that shine are 1 · 1, 2 · 2, 3 · 3 and so on, as long as the product is at most `n`. So their count is the largest `k` with `k · k` not above `n`. The two tests check exactly this: `k` is not too large, and `k + 1` would be.',
      use: 'Whenever only the number of lamps is wanted. The walk was a riddle, and the answer is a single line.',
      views: { corners: { type: 'grid', label: 'lamps laid in corners (at most 36)' } },
      *steps({ n }) {
        const k = root(n), exact = Math.sqrt(n), squares = range(1, Math.min(k, SIDE) + 1).map((x) => x * x), inside = range(1, Math.min(k * k, 36) + 1)
        yield { at: 'root', say: Number.isInteger(exact) ? `The root of ${n} is exactly ${k}.` : `The root of ${n} is about ${exact.toFixed(2)}. Without the part after the point that is ${k}.`, vars: { k }, corners: corners(n, {}) }
        yield { at: 'high', say: `${k} · ${k} is ${k * k}, not more than ${n}. So a square with side ${k} is full, and k is not too large.`, vars: { k }, corners: corners(n, { pair: inside }) }
        yield { at: 'low', say: `${k + 1} · ${k + 1} is ${(k + 1) * (k + 1)}, and there are not that many lamps. So k is not too small either.`, vars: { k }, corners: corners(n, { pair: inside, bad: range(k * k + 1, Math.min(n, 36) + 1) }) }
        yield { at: 'end', say: `Each of the ${k} corners has one lamp that shines, at its end in the top row. The answer is ${k}.`.replace('Each of the 1 corners has one lamp that shines, at its end in the top row', 'Only the first lamp shines'), vars: { k }, corners: corners(n, { good: squares }) }
        return k
      },
      code: {
        python: `
def lamps_on(n):
    k = int(n ** 0.5)                        #@ root
    while k * k > n:                         #@ high
        k -= 1
    while (k + 1) * (k + 1) <= n:            #@ low
        k += 1
    return k                                 #@ end
`,
        js: `
function lampsOn(n) {
  let k = Math.floor(Math.sqrt(n));          //@ root
  while (k * k > n) k--;                     //@ high
  while ((k + 1) * (k + 1) <= n) k++;        //@ low
  return k;                                  //@ end
}
`,
        java: `
class Solution {
  static int lampsOn(long n) {
    long k = (long) Math.sqrt(n);            //@ root
    while (k * k > n) k--;                   //@ high
    while ((k + 1) * (k + 1) <= n) k++;      //@ low
    return (int) k;                          //@ end
  }
}
`,
        cpp: `
#include <cmath>

int lampsOn(long long n) {
  long long k = (long long)std::sqrt((double)n);   //@ root
  while (k * k > n) k--;                     //@ high
  while ((k + 1) * (k + 1) <= n) k++;        //@ low
  return (int)k;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Thinks that half of the lamps are on',
      js: `
function lampsOn(n) {
  return Math.ceil(n / 2);
}
`,
    },
    {
      name: 'Counts the lamps that are off',
      js: `
function lampsOn(n) {
  return n - Math.floor(Math.sqrt(n));
}
`,
    },
    {
      name: 'Stops before the last square',
      js: `
function lampsOn(n) {
  let k = 0;
  while ((k + 1) * (k + 1) < n) k++;
  return k;
}
`,
    },
    {
      name: 'Rounds the root to the nearest number',
      js: `
function lampsOn(n) {
  return Math.round(Math.sqrt(n));
}
`,
    },
  ],
  mistakes: [
    { title: 'Guessing that it comes out even', text: 'After round 2 half of the lamps are on, but it does not stay like that. Of 20 lamps only 4 shine in the end, and of a million only 1,000.', wrong: 'Thinks that half of the lamps are on', shows: { n: 20 } },
    { title: 'Forgetting round 1', text: 'If you begin with every second switch, one press is missing for each lamp. Then all is turned around: the squares are dark and the others shine. That would be 16 of 20.', wrong: 'Counts the lamps that are off', shows: { n: 20 } },
    { title: 'Leaving out the last lamp', text: 'With 9 lamps the last one is a square itself, and it belongs to the corridor. So compare with at most, not with less than.', wrong: 'Stops before the last square', shows: { n: 9 } },
    { title: 'Rounding up', text: 'The root of 3 is about 1.73. Rounded it gives 2, but lamp 4 does not exist here. The part after the point has to be cut off.', wrong: 'Rounds the root to the nearest number', shows: { n: 3 } },
  ],
  questions: [
    { q: 'Can I walk the rounds with a list of all lamps?', a: 'Yes. Round 1 presses n switches, round 2 half as many, round 3 a third, and that adds up to about n · log n. It is much faster than standing beside each lamp, but the list needs a place for every one of them.' },
    { q: 'Which lamp is pressed most often?', a: 'The one whose number has the most divisors. Of 100 lamps these are 60, 72, 84, 90 and 96, with 12 presses each. They all end up dark. A prime number is pressed only twice.' },
    { q: 'What if the lamps are on at the beginning?', a: 'Then all is turned around. The squares go dark, and the others shine: `n` minus the root.' },
    { q: 'What if he stops after k rounds?', a: 'Then partners are missing for the larger lamps, and the rule with the squares no longer holds for them. Up to lamp `k` nothing changes, because no later round comes there. For the rest you have to count the divisors up to `k`.' },
    { q: 'How do I get the whole root without a root function?', a: 'By halving: try the middle of the range, and go on with the half in which the answer must lie. The page about the whole square root shows this step by step.' },
  ],
  related: ['whole-square-root', 'all-divisors-of-a-number', 'how-many-divisors-has-every-number'],
}
