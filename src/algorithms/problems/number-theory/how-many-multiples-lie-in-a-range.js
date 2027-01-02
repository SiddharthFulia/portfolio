const MOST = 1000000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const down = (a, b) => Math.floor(a / b)
const count = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one === 'flash' ? 'flashes' : `${one}s`}`)
// The known answer, worked out with numbers that never round
const exactly = ({ first, last, gap }) => { const g = BigInt(gap), low = (a) => a / g - (a % g < 0n ? 1n : 0n); return Number(low(BigInt(last)) - low(BigInt(first) - 1n)) }

// The scale with the flashes from the one that comes just too early up to the last one
const sky = ({ first, last, gap }, tone = {}, more = {}) => {
  const early = down(first - 1, gap) * gap, points = range(down(first, gap) - 1, down(last, gap) + 2).map((k) => k * gap).filter((p) => p >= early && p <= last)
  return { from: Math.min(first, early), to: last, points, span: { watched: [first, last, 'kept'] }, tone, ...more }
}
const numbered = ({ first, last, gap }, tones = {}) => {
  const all = range(down(first - 1, gap), down(last, gap) + 1)
  return { rows: [all.map((k) => t(k * gap)), all.map(t)], left: ['second', 'number'], tone: Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.filter((n) => all.includes(n)).map((n) => [1, all.indexOf(n)])])) }
}

export default {
  rank: 26004,
  title: 'How many multiples lie in a range',
  known: ['floor division'],
  also: ['count multiples of k between a and b', 'numbers divisible by k in an interval', 'floor division with negative numbers'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'number-theory': 'inclusion-exclusion' },
  tags: ['maths', 'counting'],
  topics: [],
  about: 'A star flashes at regular times, and has done so for ages. How many flashes fall between two times, also before the clock began?',

  task: [
    'A far star sends out a flash every `gap` seconds and has always done so. An observatory has set its clock to 0 at one of these flashes. So there are flashes at 0, at `gap`, at twice `gap` and so on. Times before that have a minus, and there are flashes at minus `gap`, at minus twice `gap` and so on as well.',
    'Return how many flashes there are from second `first` to second `last`. A flash exactly at `first` or exactly at `last` counts.',
  ],
  call: {
    name: 'flashesBetween',
    takes: {
      first: { type: 'long', label: 'First second', min: -MOST, max: MOST, most: 30 },
      last: { type: 'long', label: 'Last second', min: -MOST, max: MOST, most: 30 },
      gap: { type: 'int', label: 'Seconds between flashes', min: 1, max: 1000000000, most: 30 },
    },
    gives: 'long',
    valid: ({ first, last }) => (first <= last ? undefined : 'The last second must not lie before the first one.'),
  },
  examples: [
    { in: { first: -6, last: 9, gap: 4 }, out: 4, why: 'The flashes come at −4, 0, 4 and 8. The next ones on both sides, −8 and 12, lie outside.' },
    { in: { first: 5, last: 15, gap: 5 }, out: 3, why: '5, 10 and 15. Both ends are flashes, and both count.' },
    { in: { first: 7, last: 9, gap: 10 }, out: 0, why: 'The time is too short. The star flashes at 0 and then at 10.' },
    { in: { first: -11, last: -3, gap: 4 }, out: 2, why: 'Only −8 and −4. The flash at −12 is over by then.' },
  ],
  limits: [
    { is: 'Times from -1,000,000,000,000,000 to 1,000,000,000,000,000', so: 'Going through them second by second takes weeks. Java and C++ need 64 bits here, and JavaScript still holds such numbers exactly.' },
    { is: 'gap from 1 to 1,000,000,000', so: 'With a gap of 1 the answer itself can be 2,000,000,000,000,001, the largest number that occurs.' },
  ],
  hints: [
    'Forget `first` for a moment and give the flashes numbers: 0 for the one at second 0, 1 for the next, −1 for the one before. Which number has the last flash up to second `last`?',
    'Some of the flashes up to `last` come too early. What is the number of the last one that is too early, and up to which second may it lie?',
    'Divide −7 by 4 in your language without decimals. Is that the flash before second −7, or the one after it?',
  ],
  asks: {
    views: { sky: { type: 'line', label: 'seconds, and a dot for each flash' } },
    *steps() {
      const all = { first: -6, last: 9, gap: 4 }, show = (tone, more) => ({ sky: { ...sky(all, tone, more), from: -8, to: 12, points: [-8, -4, 0, 4, 8, 12] } })
      yield { say: 'The star flashes every 4 seconds. One flash is at second 0, where the clock begins.', vars: { gap: 4 }, ...show({ now: [0] }, { span: {} }) }
      yield { say: 'It has flashed before that as well, at −4, −8 and so on.', ...show({ now: [-8, -4] }, { span: {} }) }
      yield { say: 'Somebody watches from second −6 to second 9.', vars: { first: -6, last: 9 }, ...show({}) }
      yield { say: 'The flashes at −8 and 12 lie outside and do not count.', ...show({ bad: [-8, 12] }) }
      yield { say: 'Four flashes are left, and the one at 0 is among them. Return 4.', ...show({ good: [-4, 0, 4, 8] }) }
    },
  },
  hidden: [
    { name: 'One second with a flash', in: { first: 12, last: 12, gap: 6 }, breaks: 'Dividing the length of the time by `gap`. This length is 0, and still there is a flash.', catches: ['Divides the length of the time', 'Divides the number of seconds', 'Takes away the flash at first'] },
    { name: 'One dark second', in: { first: 7, last: 7, gap: 5 }, breaks: 'Adding 1 in every case because the first flash counts. There is no flash here.', catches: ['Always adds 1 for the beginning'] },
    { name: 'It begins with the clock', in: { first: 0, last: 10, gap: 4 }, breaks: 'Rounding −1 / 4 to 0. Then the flash at 0 counts as one before the beginning and is missing.', catches: ['Rounds towards 0', 'Takes away the flash at first'] },
    { name: 'It ends with the clock', in: { first: -9, last: 0, gap: 5 }, breaks: 'Counting the flashes before and after 0 apart from each other. The one at 0 is in neither group.', catches: ['Forgets the flash at 0'] },
    { name: 'Long before the clock', in: { first: -21, last: -15, gap: 5 }, breaks: 'Rounding towards 0. −22 / 5 becomes −4, so the flash at −20 counts as over although somebody is watching.', catches: ['Rounds towards 0'] },
    { name: 'A flash at both ends', in: { first: -6, last: 6, gap: 3 }, breaks: 'Dividing 12 seconds by 3, or taking away the flash at the beginning. There are five flashes and four gaps.', catches: ['Divides the length of the time', 'Takes away the flash at first', 'Forgets the flash at 0'] },
    { name: 'Nothing to see', in: { first: 3, last: 19, gap: 20 }, breaks: 'Adding 1 for a flash at the beginning that is not there. The time lies between two flashes.', catches: ['Always adds 1 for the beginning'] },
    { name: 'A flash every second', in: { first: -3, last: 4, gap: 1 }, breaks: 'Leaving out the 0, or one of the two ends. Each of the eight seconds has a flash.', catches: ['Forgets the flash at 0', 'Divides the length of the time', 'Takes away the flash at first'] },
    { name: 'The earliest second', in: { first: -MOST, last: -MOST, gap: 1000000000 }, breaks: 'Rounding the second before it towards 0. It lands on the flash itself, and nothing is left.', catches: ['Rounds towards 0', 'Takes away the flash at first'] },
    { name: 'The latest second', in: { first: MOST, last: MOST, gap: 1000000000 }, breaks: 'Keeping the times in 32 bits, or dividing a length of 0. A flash comes exactly at this second.', catches: ['Divides the length of the time', 'Divides the number of seconds'] },
    { name: 'The longest time', size: MOST, make: (r, n) => ({ first: -n, last: n, gap: 1 }), want: exactly, breaks: 'Going second by second. Two quadrillion steps take weeks, and the answer needs 64 bits.', catches: ['second-by-second', 'Forgets the flash at 0'] },
    { name: 'The longest gap', size: MOST, make: (r, n) => ({ first: -n, last: n, gap: 1000000000 }), want: exactly, breaks: 'Going second by second, though there are only 2,000,001 flashes in all this time.', catches: ['second-by-second', 'Divides the length of the time'] },
    { name: 'A long time, by chance', size: MOST, make: 'random', want: exactly, breaks: 'Going second by second, and every rounding that is only right on one side of 0.', catches: ['second-by-second'] },
  ],
  random: (r, n) => {
    if (n) { const half = Math.floor(n / 2); return { first: -r.int(half, n), last: r.int(half, n), gap: r.int(1, Math.min(1000000000, n)) } }
    const first = r.int(-14, 12)
    return { first, last: first + r.int(0, 14), gap: r.int(1, 8) }
  },
  worst: (n) => ({ first: -(n >> 1), last: n - 1 - (n >> 1), gap: 3 }),

  approaches: [
    {
      id: 'second-by-second',
      name: 'Look at every second',
      time: 'O(n)', space: 'O(1)',
      cost: 'One division for each of the n seconds. A billion seconds are possible, the two quadrillion of the limits are not.',
      idea: [
        'A flash comes at every second that can be divided by `gap` without a remainder. That holds before 0 too.',
        'So go from `first` to `last`, divide each second by `gap`, and count those with remainder 0.',
      ],
      right: 'The flashes are exactly the multiples of `gap`, and a multiple is a number that leaves 0. The loop meets every second of the time once, the first and the last included, so each flash is counted once and nothing else.',
      use: 'For short times, and to check the quick way.',
      views: { sky: { type: 'line', label: 'seconds, and a dot for each flash' } },
      *steps({ first, last, gap }) {
        const all = { first, last, gap }, found = []
        let from = first
        yield { at: 'begin', say: `${count(last - first + 1, 'second')} to look at, from ${t(first)} to ${t(last)}. Nothing is counted yet.`, vars: { count: 0 }, sky: sky(all) }
        for (let second = first; second <= last; second++) {
          if (second % gap) continue
          const dark = second - from, good = [...found]
          found.push(second)
          yield {
            at: ['look', 'count'],
            say: `${dark ? `${dark === 1 ? `Second ${t(from)} leaves` : `Seconds ${t(from)} ${dark === 2 ? 'and' : 'to'} ${t(second - 1)} leave`} a remainder. ` : ''}${second ? `${t(second)} is ${t(second / gap)} · ${gap}, so there is a flash` : '0 can be divided by everything, so it is a flash like all others'}.`,
            vars: { second, count: found.length }, sky: sky(all, { now: [second], good }),
          }
          from = second + 1
        }
        yield { at: 'end', say: `${from <= last ? `No other second up to ${t(last)} can be divided by ${gap}` : 'The time is over'}. Return ${found.length}.`, vars: { count: found.length }, sky: sky(all, { good: found }) }
        return found.length
      },
      code: {
        python: `
def flashes_between(first, last, gap):
    count = 0                                  #@ begin
    for second in range(first, last + 1):
        if second % gap == 0:                  #@ look
            count += 1                         #@ count
    return count                               #@ end
`,
        js: `
function flashesBetween(first, last, gap) {
  let count = 0;                               //@ begin
  for (let second = first; second <= last; second++) {
    if (second % gap === 0) count++;           //@ look count
  }
  return count;                                //@ end
}
`,
        java: `
class Solution {
  static long flashesBetween(long first, long last, int gap) {
    long count = 0;                            //@ begin
    for (long second = first; second <= last; second++) {
      if (second % gap == 0) count++;          //@ look count
    }
    return count;                              //@ end
  }
}
`,
        cpp: `
long long flashesBetween(long long first, long long last, int gap) {
  long long count = 0;                         //@ begin
  for (long long second = first; second <= last; second++) {
    if (second % gap == 0) count++;            //@ look count
  }
  return count;                                //@ end
}
`,
      },
    },
    {
      id: 'number-the-flashes',
      name: 'Give each flash a number',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two divisions and two subtractions, for ten seconds as well as for 60 million years.',
      idea: [
        'Number the flashes: 0 at second 0, 1 at `gap`, 2 at twice `gap`, and −1, −2 and so on before the clock began. The last flash up to some second has the number second / `gap`, **rounded down**.',
        'The flashes you want are those up to `last` without those that are over before `first`. So find the number of the last flash up to `last`, and the number of the last one up to `first` - 1. How far they lie apart is the answer.',
      ],
      right: 'Flash number k comes at k · `gap`. It is not later than a second s exactly when k is at most s / `gap`, so the largest such k is that quotient rounded down, on both sides of 0. A flash lies in the time when its number is above the one for `first` - 1 and at most the one for `last`. Between two whole numbers there are as many such numbers as their difference.',
      use: 'Always. “Up to the end, minus up to just before the beginning” also counts primes, points and pages of a range.',
      views: { sky: { type: 'line', label: 'seconds, and a dot for each flash' }, numbers: { type: 'grid', look: 'table', label: 'the flashes and their numbers' } },
      *steps({ first, last, gap }) {
        const all = { first, last, gap }, upTo = down(last, gap), tooEarly = down(first - 1, gap), cut = Math.trunc((first - 1) / gap)
        const inside = range(tooEarly + 1, upTo + 1)
        yield { at: [], say: `Number the flashes. The one at second 0 gets the 0, the next one at ${gap} the 1, and the one at ${t(-gap)} the −1.`, vars: { first, last, gap }, sky: sky(all), numbers: numbered(all) }
        yield { at: 'upto', say: `${t(last)} / ${gap}${last % gap ? ` lies above ${t(upTo)} and below ${t(upTo + 1)}. Rounded down it` : ''} is ${t(upTo)}. Flash number ${t(upTo)} is the last one up to second ${t(last)}.`, vars: { upTo }, sky: sky(all, { now: [upTo * gap] }), numbers: numbered(all, { now: [upTo] }) }
        yield { at: 'before', say: `What is over by second ${t(first - 1)} comes too early. ${t(first - 1)} / ${gap} rounded down is ${t(tooEarly)}, so that is the last flash to leave out.`, vars: { tooEarly }, sky: sky(all, { gone: [tooEarly * gap] }), numbers: numbered(all, { gone: [tooEarly] }) }
        if (cut !== tooEarly) yield { at: [], say: `Java, C++ and a cut in JavaScript round towards 0 and say ${t(cut)}. But second ${t(cut * gap)} is not before ${t(first)}, and its flash would be lost.`, sky: sky(all, { gone: [tooEarly * gap], bad: cut <= upTo ? [cut * gap] : [] }), numbers: numbered(all, { gone: [tooEarly], bad: [cut] }) }
        yield { at: 'end', say: inside.length ? `${inside.length === 1 ? `Number ${t(upTo)} is` : `The numbers ${t(tooEarly + 1)} to ${t(upTo)} are`} left. That is ${t(upTo)} − ${tooEarly < 0 ? `(${t(tooEarly)})` : tooEarly} = ${count(inside.length, 'flash')}.` : 'Both are the same flash, so no other one lies between. Return 0.', sky: sky(all, { good: inside.map((k) => k * gap), gone: [tooEarly * gap] }), numbers: numbered(all, { good: inside, gone: [tooEarly] }) }
        return upTo - tooEarly
      },
      code: {
        python: `
def flashes_between(first, last, gap):
    up_to = last // gap                        #@ upto
    too_early = (first - 1) // gap             #@ before
    return up_to - too_early                   #@ end
`,
        js: `
function flashesBetween(first, last, gap) {
  const upTo = Math.floor(last / gap);             //@ upto
  const tooEarly = Math.floor((first - 1) / gap);  //@ before
  return upTo - tooEarly;                          //@ end
}
`,
        java: `
class Solution {
  static long flashesBetween(long first, long last, int gap) {
    long upTo = Math.floorDiv(last, (long) gap);            //@ upto
    long tooEarly = Math.floorDiv(first - 1, (long) gap);   //@ before
    return upTo - tooEarly;                                 //@ end
  }
}
`,
        cpp: `
long long roundDown(long long a, long long b) {
  return a % b < 0 ? a / b - 1 : a / b;
}

long long flashesBetween(long long first, long long last, int gap) {
  long long upTo = roundDown(last, gap);           //@ upto
  long long tooEarly = roundDown(first - 1, gap);  //@ before
  return upTo - tooEarly;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides the length of the time',
      js: `
function flashesBetween(first, last, gap) {
  return Math.floor((last - first) / gap);
}
`,
    },
    {
      name: 'Rounds towards 0',
      js: `
function flashesBetween(first, last, gap) {
  return Math.trunc(last / gap) - Math.trunc((first - 1) / gap);
}
`,
    },
    {
      name: 'Takes away the flash at first',
      js: `
function flashesBetween(first, last, gap) {
  return Math.floor(last / gap) - Math.floor(first / gap);
}
`,
    },
    {
      name: 'Always adds 1 for the beginning',
      js: `
function flashesBetween(first, last, gap) {
  return Math.floor(last / gap) - Math.floor(first / gap) + 1;
}
`,
    },
    {
      name: 'Divides the number of seconds',
      js: `
function flashesBetween(first, last, gap) {
  return Math.floor((last - first + 1) / gap);
}
`,
    },
    {
      name: 'Forgets the flash at 0',
      js: `
function flashesBetween(first, last, gap) {
  let count = 0;
  if (last > 0) count += Math.floor(last / gap) - Math.floor((Math.max(first, 1) - 1) / gap);
  if (first < 0) count += Math.floor(-first / gap) - Math.floor((Math.max(-last, 1) - 1) / gap);
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing only the length', text: 'How many flashes fit depends on where the time begins, not only on how long it is. From 8 to 12 there are two flashes with a gap of 4, from 9 to 13 there is one. Both times are equally long.', wrong: 'Divides the length of the time', shows: { first: 8, last: 12, gap: 4 } },
    { title: 'Rounding towards 0', text: 'In Java and C++ `-7 / 4` is −1, in Python `-7 // 4` is −2. For a number below 0 a cut moves it up, to a flash that has not happened yet. Use `Math.floorDiv`, `Math.floor` or take away 1 when the remainder is below 0.', wrong: 'Rounds towards 0', shows: { first: -6, last: 3, gap: 4 } },
    { title: 'Losing the flash at the beginning', text: 'With `first / gap` in place of `(first - 1) / gap` a flash exactly at `first` is among those that are taken away. Away go only those that are over before.', wrong: 'Takes away the flash at first', shows: { first: 6, last: 20, gap: 6 } },
    { title: 'Adding 1 to make up for it', text: 'The 1 is right only when there is a flash at `first`. If there is none, it counts a flash that lies outside.', wrong: 'Always adds 1 for the beginning', shows: { first: 7, last: 20, gap: 6 } },
  ],
  questions: [
    { q: 'Is 0 a multiple of every number?', a: 'Yes, it is 0 times that number. Whoever counts the multiples on both sides of 0 apart has to add the 0 by hand when it lies in the range.' },
    { q: 'What if the clock was not set to 0 at a flash?', a: 'Then the flashes are shifted by some seconds. Take this shift away from `first` and from `last`, and the question is the one you have solved.' },
    { q: 'How do I count the numbers in a range that two divisors share?', a: 'They are the multiples of the smallest common multiple. Put that in place of `gap`. With it you can also count what at least one of the two divides: add both counts and take the shared ones away once.' },
    { q: 'Does a decimal division give the wrong result here?', a: 'Not for these sizes. As long as both numbers are below about 9 quadrillion, `Math.floor(a / b)` is exact in JavaScript. With larger ones the quotient can be rounded up to the next whole number, and then `BigInt` is needed.' },
  ],
  related: ['numbers-divisible-by-one-of-a-list', 'sum-of-a-range-many-questions', 'clock-with-any-number-of-hours'],
}
