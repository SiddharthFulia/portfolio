const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const looks = (n) => (n === 1 ? '1 look' : `${n} looks`)
// The answers known so far. What nobody looked at stays a question mark
// A small letter: nobody looked, but the lamps up to `lo` must burn and those from `hi` on must be dark
const known = (dark, seen, lo = -1, hi = dark.length) => dark.map((d, i) => (seen.has(i) ? (d ? 'Y' : 'N') : i <= lo ? 'n' : i >= hi ? 'y' : '?'))

export default {
  rank: 233,
  title: 'First yes after all the noes',
  known: ['bisection', 'binary search on a condition'],
  also: ['exponential search', 'first bad version', 'partition point', 'lower bound of a condition', 'galloping search'],
  level: 'easy',
  tags: ['binary search'],
  topics: ['searching'],
  about: 'A question is answered no up to some place and yes from there on. Find that place with as few questions as possible.',

  task: [
    'Lamps stand along a dark garden path, all on one cable that is fed at the first lamp. Somewhere the cable is broken: every lamp before the break burns, and every lamp behind it is dark.',
    'The list `dark` answers the question “is this lamp dark?” for each place, first no (`false`), then yes (`true`). Return the place of the first dark lamp, counted from 0. If all lamps burn, return how many there are. Walking to a lamp costs time, so look at as few as you can.',
  ],
  call: {
    name: 'firstDark',
    takes: { dark: { type: 'bool[]', label: 'Is this lamp dark?', least: 0, upTo: 100000, most: 10 } },
    gives: 'int',
    valid: ({ dark }) => dark.some((d, i) => i && !d && dark[i - 1]) ? 'Is this lamp dark?: behind a dark lamp no lamp can burn, so no false may come after a true.' : undefined,
  },
  examples: [
    { in: { dark: [false, false, false, false, true, true, true, true] }, out: 4, why: 'Lamps 0 to 3 burn, lamps 4 to 7 are dark. The break is just before lamp 4.' },
    { in: { dark: [false, false, false, false, false] }, out: 5, why: 'All five lamps burn. The answer is 5, the place just behind the last one.' },
    { in: { dark: [true, true, true] }, out: 0, why: 'Even the first lamp is dark, so the break is right at the start.' },
  ],
  limits: [
    { is: '0 to 100,000 lamps', so: 'Going from lamp to lamp can take 100,000 looks. When each look rules out half of the rest, 17 are enough.' },
    { is: 'No lamp burns behind a dark one', so: 'So one look says something about many lamps: all before a burning one burn, all behind a dark one are dark.', met: ({ dark }) => dark.length > 1 },
  ],
  hints: [
    'You look at a lamp in the middle of the path and it burns. For which other lamps do you know the answer now?',
    'Keep two places in mind: one of which you know that it burns, and one of which you know that it is dark. What do you know when they are neighbours?',
    'At the start neither of the two is known. Think of a burning lamp in front of the first and of a dark one behind the last.',
  ],
  asks: {
    views: { dark: { type: 'row', label: 'is it dark? N = no, Y = yes' } },
    *steps({ dark }) {
      const cells = dark.map((d) => (d ? 'Y' : 'N'))
      const draw = (say, tone, more = {}) => ({ say, dark: { cells, tone, ...more } })
      yield draw('Eight lamps along a path. N: this lamp burns. Y: this lamp is dark.', {})
      yield draw('Before the break all lamps burn: four times no.', { kept: range(0, 4) })
      yield draw('Behind it all are dark: four times yes. A no never comes after a yes.', { pair: range(4, 8) })
      yield draw('Lamp 6 is dark too, but it is not the first dark one. It does not count.', { bad: [6] })
      yield draw('The first yes stands at place 4. Return the number 4.', { good: [4] }, { at: { answer: 4 } })
    },
  },
  hidden: [
    { name: 'No lamps', in: { dark: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One lamp, burning', in: { dark: [false] }, breaks: 'Code that takes the last lamp for a dark one without looking.', catches: ['Takes the last lamp for a dark one without looking'] },
    { name: 'One lamp, dark', in: { dark: [true] }, breaks: 'Code that takes the first lamp for a burning one without looking.', catches: ['Takes the first lamp for a burning one without looking'] },
    { name: 'Only the last is dark', in: { dark: [false, false, false, false, false, false, true] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only the first burns', in: { dark: [false, true, true, true, true, true] }, breaks: 'Code that stops at the first yes it happens to meet.', catches: ['Stops at the first yes it happens to meet'] },
    { name: 'Break in the middle of ten', in: { dark: [false, false, false, false, false, true, true, true, true, true] }, breaks: 'Code that stops at the first yes it happens to meet.', catches: ['Stops at the first yes it happens to meet'] },
    { name: 'All of nine burn', in: { dark: Array(9).fill(false) }, breaks: 'Code that takes the last lamp for a dark one without looking.', catches: ['Takes the last lamp for a dark one without looking'] },
    { name: 'All of ten are dark', in: { dark: Array(10).fill(true) }, breaks: 'Code that takes the first lamp for a burning one without looking, or that stops at the first yes it happens to meet.', catches: ['Stops at the first yes it happens to meet', 'Takes the first lamp for a burning one without looking'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that stops at the first yes it happens to meet.', catches: ['Stops at the first yes it happens to meet'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random: (r, n = r.int(0, 10)) => { const first = r.int(0, n); return { dark: range(0, n).map((i) => i >= first) } },
  worst: (n) => ({ dark: range(0, n).map((i) => i === n - 1) }),

  approaches: [
    {
      id: 'lamp-after-lamp',
      name: 'Go from lamp to lamp',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look for each lamp up to the first dark one. If all of them burn, that is every lamp on the path.',
      idea: ['Start at the first lamp and walk along the path. The first dark lamp you come to is the answer. If you reach the end without one, return the number of lamps.'],
      right: 'You pass the lamps in order and stop at the first yes. All lamps before it were seen, and each of them burns. So no earlier lamp can be dark.',
      use: 'When the break is known to be near the start, or when a look costs nothing. It is also the only safe way when the answers are not in order.',
      views: { dark: { type: 'row', label: 'is it dark? N = no, Y = yes' } },
      *steps({ dark }) {
        const n = dark.length, seen = new Set()
        for (let i = 0; i < n; i++) {
          seen.add(i)
          const hit = dark[i]
          yield { at: hit ? ['look', 'found'] : 'look', say: hit ? `Lamp ${i} is dark${i ? ', and all lamps before it burn' : ''}. After ${looks(i + 1)} the answer is ${i}.` : i ? `Lamp ${i} burns too. The first dark one must come later, so walk on.` : `Lamp ${i} burns. That says nothing about the lamps behind it, so walk on to the next one.`, vars: { i, looks: i + 1 }, dark: { cells: known(dark, seen), at: { i }, tone: { kept: range(0, i), [hit ? 'good' : 'now']: [i] } } }
          if (hit) return i
        }
        yield { at: 'none', say: n ? `The path ends and no lamp was dark. The answer is ${n}, the number of lamps.` : 'There is no lamp at all, so the answer is 0.', vars: { looks: n }, dark: { cells: known(dark, seen), at: { end: n }, tone: { kept: range(0, n) } } }
        return n
      },
      code: {
        python: `
def first_dark(dark):
    for i in range(len(dark)):
        if dark[i]:                           #@ look
            return i                          #@ found
    return len(dark)                          #@ none
`,
        js: `
function firstDark(dark) {
  for (let i = 0; i < dark.length; i++) {
    if (dark[i]) {                            //@ look
      return i;                               //@ found
    }
  }
  return dark.length;                         //@ none
}
`,
        java: `
class Solution {
  static int firstDark(boolean[] dark) {
    for (int i = 0; i < dark.length; i++) {
      if (dark[i]) {                          //@ look
        return i;                             //@ found
      }
    }
    return dark.length;                       //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstDark(const vector<bool>& dark) {
  for (int i = 0; i < (int)dark.size(); i++) {
    if (dark[i]) {                            //@ look
      return i;                               //@ found
    }
  }
  return dark.size();                         //@ none
}
`,
      },
    },
    {
      id: 'double-the-step',
      name: 'Double the step, then halve',
      time: 'O(log p)', space: 'O(1)',
      cost: 'p is the place of the first dark lamp. Doubling passes it after about log p looks, and halving the last jump takes as many again. On a path as short as the sample that gains nothing.',
      idea: [
        'Look at the places 0, 1, 3, 7, 15 and so on. Each jump is twice as long as the one before. Stop at the first dark lamp, or when a jump leads past the end.',
        'Now the break lies inside the last jump: between `lo`, the last lamp seen burning, and `hi`, the place you have reached. Halve this stretch until no lamp is left in between.',
      ],
      right: 'The jumps stop at a place that is dark or lies behind the end, and the place before it burns. So the first dark lamp lies in the last jump. That jump is about as long as the way before it, so it never holds more than p + 1 lamps, and halving it finds the break.',
      use: 'When the end of the path is far away or not known, and the break may be near the start. The number of looks depends on where the break is, not on how long the path is.',
      views: { dark: { type: 'row', label: 'N no, Y yes, small letters: without a look' } },
      *steps({ dark }) {
        const n = dark.length, seen = new Set()
        let lo = -1, hi = 0
        const draw = (at, say, vars, more) => ({ at, say, vars: { lo, hi, ...vars }, dark: { cells: known(dark, seen, lo, seen.has(hi) ? hi : n), ...more } })
        const sure = (a, b) => ({ kept: range(0, a + 1), gone: range(b, n) })
        yield draw('begin', 'Look for the first dark lamp. Nothing is known yet, so start at lamp 0 and make each jump twice as long as the last.', {}, { at: { hi } })
        while (hi < n && !dark[hi]) {
          const was = hi, next = 2 * hi + 1
          seen.add(hi)
          lo = hi
          hi = next
          yield draw('jump', `Lamp ${was} burns, so the break is behind it. ${was ? 'The next jump, twice as long, leads' : 'The first jump is one step long and leads'} to place ${next}${next >= n ? ', which is behind the end' : ''}.`, {}, { at: { lo, ...(hi <= n && { hi }) }, tone: { kept: range(0, was), now: [was] } })
        }
        if (hi < n) seen.add(hi)
        const past = hi >= n
        hi = Math.min(hi, n)
        yield draw('caught', past ? `No lamp stands there. Take ${n}, the place behind the last lamp, as the dark end.` : `Lamp ${hi} is dark. ${hi - lo > 1 ? `Call it hi, and call lamp ${lo}, the last one seen burning, lo. The first dark lamp comes after lo, at hi at the latest` : lo < 0 ? 'No lamp stands before it, so it is the first dark one' : `Lamp ${lo} before it burns, so it is the first dark one`}.`, {}, { at: { lo, hi }, tone: { ...sure(lo, hi), ...(past ? {} : { gone: range(hi + 1, n), now: [hi] }) } })
        while (hi - lo > 1) {
          const middle = (lo + hi) >> 1
          seen.add(middle)
          if (dark[middle]) hi = middle; else lo = middle
          yield draw(dark[middle] ? 'yes' : 'no', dark[middle] ? `Halve the stretch: lamp ${middle} is dark, so hi moves down to ${hi}.` : `Halve the stretch: lamp ${middle} burns, so lo moves up to ${lo}.`, { middle }, { at: { lo, middle, hi }, tone: { ...sure(dark[middle] ? lo : lo - 1, dark[middle] ? hi + 1 : hi), now: [middle] } })
        }
        yield draw('done', `No lamp is left between ${lo} and ${hi}. After ${looks(seen.size)} the answer is ${hi}.`, {}, { at: { lo, hi }, tone: { ...sure(lo, hi + 1), good: hi < n ? [hi] : [] } })
        return hi
      },
      code: {
        python: `
def first_dark(dark):
    n = len(dark)
    lo, hi = -1, 0                            #@ begin
    while hi < n and not dark[hi]:
        lo, hi = hi, 2 * hi + 1               #@ jump
    hi = min(hi, n)                           #@ caught
    while hi - lo > 1:
        middle = (lo + hi) // 2
        if dark[middle]:
            hi = middle                       #@ yes
        else:
            lo = middle                       #@ no
    return hi                                 #@ done
`,
        js: `
function firstDark(dark) {
  const n = dark.length;
  let lo = -1, hi = 0;                        //@ begin
  while (hi < n && !dark[hi]) {
    lo = hi;                                  //@ jump
    hi = 2 * hi + 1;                          //@ jump
  }
  hi = Math.min(hi, n);                       //@ caught
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (dark[middle]) hi = middle;            //@ yes
    else lo = middle;                         //@ no
  }
  return hi;                                  //@ done
}
`,
        java: `
class Solution {
  static int firstDark(boolean[] dark) {
    int n = dark.length;
    int lo = -1, hi = 0;                      //@ begin
    while (hi < n && !dark[hi]) {
      lo = hi;                                //@ jump
      hi = 2 * hi + 1;                        //@ jump
    }
    hi = Math.min(hi, n);                     //@ caught
    while (hi - lo > 1) {
      int middle = (lo + hi) / 2;
      if (dark[middle]) hi = middle;          //@ yes
      else lo = middle;                       //@ no
    }
    return hi;                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int firstDark(const vector<bool>& dark) {
  int n = dark.size();
  int lo = -1, hi = 0;                        //@ begin
  while (hi < n && !dark[hi]) {
    lo = hi;                                  //@ jump
    hi = 2 * hi + 1;                          //@ jump
  }
  hi = min(hi, n);                            //@ caught
  while (hi - lo > 1) {
    int middle = (lo + hi) / 2;
    if (dark[middle]) hi = middle;            //@ yes
    else lo = middle;                         //@ no
  }
  return hi;                                  //@ done
}
`,
      },
    },
    {
      id: 'no-left-yes-right',
      name: 'Keep a no on the left, a yes on the right',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each look halves the stretch in which the break can be. For 100,000 lamps that is at most 17 looks, for a billion it would be 30.',
      idea: [
        'Keep two places: `lo` stands at a lamp that burns, `hi` at one that is dark. The break is between them. At the start nothing is known, so place `lo` in front of the first lamp and `hi` behind the last.',
        'Look at the lamp in the middle. If it burns, it becomes the new `lo`, and if it is dark, the new `hi`. When the two are neighbours, `hi` is the first dark lamp.',
      ],
      right: 'Two things stay true in every round: all lamps up to `lo` burn, and all from `hi` on are dark. One look at the middle makes one of these parts longer, because a burning lamp speaks for all before it and a dark one for all behind it. When nothing is left between them, `hi` is dark and the lamp before it burns.',
      use: 'Whenever a question is answered no up to some point and yes from there on, whatever the places stand for: versions of a program, prices, sizes, dates.',
      views: { dark: { type: 'row', label: 'N no, Y yes, small letters: without a look' } },
      *steps({ dark }) {
        const n = dark.length, seen = new Set()
        let lo = -1, hi = n
        const draw = (at, say, vars, more) => ({ at, say, vars: { lo, hi, ...vars }, dark: { cells: known(dark, seen, lo, hi), ...more } })
        const sure = (a, b) => ({ kept: range(0, a + 1), gone: range(b, n) })
        yield draw('begin', 'Look for the first dark lamp. Nothing is known yet, so think of a lamp in front of the path that burns, lo, and of one behind it that is dark, hi.', {}, { at: { lo, hi } })
        while (hi - lo > 1) {
          const middle = (lo + hi) >> 1
          seen.add(middle)
          const yes = dark[middle]
          if (yes) hi = middle; else lo = middle
          yield draw(yes ? 'yes' : 'no', yes ? `Lamp ${middle} is dark, so all behind it are dark too, and nobody has to look at them. hi moves down to ${hi}.` : `Lamp ${middle} burns, so all before it burn too, and nobody has to look at them. lo moves up to ${lo}.`, { middle }, { at: { lo, middle, hi }, tone: { ...sure(yes ? lo : lo - 1, yes ? hi + 1 : hi), now: [middle] } })
        }
        yield draw('done', `${lo < 0 ? 'No lamp stands before place 0' : `Lamp ${lo} burns`}, and ${hi < n ? `lamp ${hi} is dark` : `behind it the path ends`}. After ${looks(seen.size)} the answer is ${hi}.`, {}, { at: { lo, hi }, tone: { ...sure(lo, hi + 1), good: hi < n ? [hi] : [] } })
        return hi
      },
      code: {
        python: `
def first_dark(dark):
    lo, hi = -1, len(dark)                    #@ begin
    while hi - lo > 1:
        middle = (lo + hi) // 2
        if dark[middle]:
            hi = middle                       #@ yes
        else:
            lo = middle                       #@ no
    return hi                                 #@ done
`,
        js: `
function firstDark(dark) {
  let lo = -1, hi = dark.length;              //@ begin
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (dark[middle]) hi = middle;            //@ yes
    else lo = middle;                         //@ no
  }
  return hi;                                  //@ done
}
`,
        java: `
class Solution {
  static int firstDark(boolean[] dark) {
    int lo = -1, hi = dark.length;            //@ begin
    while (hi - lo > 1) {
      int middle = (lo + hi) / 2;
      if (dark[middle]) hi = middle;          //@ yes
      else lo = middle;                       //@ no
    }
    return hi;                                //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstDark(const vector<bool>& dark) {
  int lo = -1, hi = dark.size();              //@ begin
  while (hi - lo > 1) {
    int middle = (lo + hi) / 2;
    if (dark[middle]) hi = middle;            //@ yes
    else lo = middle;                         //@ no
  }
  return hi;                                  //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first yes it happens to meet',
      js: `
function firstDark(dark) {
  let lo = 0, hi = dark.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (dark[middle]) return middle;
    lo = middle + 1;
  }
  return dark.length;
}
`,
    },
    {
      name: 'Takes the last lamp for a dark one without looking',
      js: `
function firstDark(dark) {
  let lo = -1, hi = dark.length - 1;
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (dark[middle]) hi = middle; else lo = middle;
  }
  return Math.max(hi, 0);
}
`,
    },
    {
      name: 'Takes the first lamp for a burning one without looking',
      js: `
function firstDark(dark) {
  if (dark.length === 0) return 0;
  let lo = 0, hi = dark.length;
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (dark[middle]) hi = middle; else lo = middle;
  }
  return hi;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking any dark lamp for the first one', text: 'A yes in the middle says only that the break is here or before. If you return at once, you name a dark lamp, but often not the first. Keep it as `hi` and go on on its left.', wrong: 'Stops at the first yes it happens to meet', shows: { dark: [false, true, true, true, true] } },
    { title: 'Forgetting that all lamps may burn', text: 'If `hi` starts at the last lamp, nobody ever looks at that lamp, and the answer is never larger than its place. Start one place behind it.', wrong: 'Takes the last lamp for a dark one without looking', shows: { dark: [false, false, false] } },
    { title: 'Trusting the first lamp', text: 'If `lo` starts at 0, the search believes that lamp 0 burns. When the break is right at the start, the answer comes out as 1 instead of 0.', wrong: 'Takes the first lamp for a burning one without looking', shows: { dark: [true, true] } },
    { title: 'A loop that never ends', text: 'With the condition `lo < hi` and the step `lo = middle` the loop stands still as soon as both are neighbours, because the middle is `lo` again. Here the loop ends when the two are neighbours.' },
  ],
  questions: [
    { q: 'Why does this work without a sorted list?', a: 'All that halving needs is one point where the answer changes from no to yes. A search in a sorted list is a special case: there the question is “is the number at this place at least as large as the one I look for?”' },
    { q: 'What if the answers are mixed, with a no after a yes?', a: 'Then one look no longer speaks for all lamps on one side. The method still ends at a place where a no is followed by a yes, but that need not be the first yes.' },
    { q: 'How few questions can be enough?', a: 'For n lamps there are n + 1 possible answers, and each look splits them into two groups. So at least log₂(n + 1) looks, rounded up, are needed in the worst case. Halving reaches that number: 4 looks for 8 lamps.' },
    { q: 'How do I find the last no instead?', a: 'It stands directly before the first yes. At the end of the loop it is `lo`, and -1 means that there is none.' },
    { q: 'What if the question is a calculation and not a list?', a: 'Put a function in the place of `dark[middle]`, and begin with a `lo` that is surely no and a `hi` that is surely yes. For the smallest rate or the shortest limit that is enough, the answer is `hi`. For the largest distance that still works ask “is it too far?”, then the answer is `lo`.' },
  ],
  related: ['find-a-number-in-a-sorted-list', 'first-and-last-place-of-a-value', 'slowest-rate-that-finishes-in-time'],
}
