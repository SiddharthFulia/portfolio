const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sec = (n) => (n === 1 ? '1 second' : `${n} seconds`)

// one check: every stamp goes as early as it may. `bad` is the first one that cannot follow
function walk(stamps, x) {
  const put = []
  let last = stamps[0] - x - 1
  for (const [i, stamp] of stamps.entries()) {
    last = Math.max(stamp - x, last + 1)
    put.push(last)
    if (last > stamp + x) return { put, bad: i }
  }
  return { put, bad: -1 }
}
// for each stamp a bar with all times it may get. What lies too early is grey, and the number is the time it takes
function bars(stamps, x, put = [], bad = -1) {
  const main = stamps.map((s, i) => (i < put.length && i !== bad ? [put[i], s + x, `${put[i]}`] : [s - x, s + x, i === bad ? `up to ${s + x}` : undefined]))
  const early = put.flatMap((p, i) => (i !== bad && p > stamps[i] - x ? [i] : []))
  return {
    bars: [...main, ...early.map((i) => [stamps[i] - x, put[i], ''])],
    row: [...stamps.keys(), ...early],
    tone: { good: range(0, put.length).filter((i) => i !== bad), bad: bad < 0 ? [] : [bad], gone: early.map((_, j) => stamps.length + j) },
  }
}

export default {
  rank: 8011,
  title: 'Gentlest change that makes a list rise',
  known: ['binary search on the answer', 'running maximum'],
  also: ['smallest maximum change to make an array strictly increasing', 'make a sequence increasing with changes of at most x', 'minimise the largest adjustment'],
  level: 'medium',
  sections: ['greedy', 'arrays'],
  parts: { 'binary-search': 'on-the-answer' },
  tags: ['binary search', 'greedy', 'maths'],
  topics: ['searching', 'arrays'],
  about: 'The photos of a hike lie in the right order, but the camera clocks were wrong. By how much at least, so that all time stamps can rise?',

  task: [
    'The photos of a hike lie in the order in which they were taken. `stamps` lists their time stamps in whole seconds. The clocks of the cameras were not right, so a later photo may have an earlier stamp, or the same one.',
    'You may move every stamp by some whole seconds, each one by its own amount, forwards or backwards. Afterwards each stamp has to be later than the one before it.',
    'Return the smallest `x` for which this can be done without moving any stamp by more than `x` seconds. A stamp may end up below 0. If the stamps rise already, the answer is 0.',
  ],
  call: {
    name: 'gentlestChange',
    takes: { stamps: { type: 'int[]', label: 'Time stamps in seconds', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { stamps: [4, 9, 6, 7, 3, 10] }, out: 5, why: 'With 5 seconds it works: 3, 4, 5, 6, 8, 10. The 9 goes back by 5 and the 3 goes on by 5. With 4 seconds the 9 could not come below 5, so the 3 would have to become 8 or more, and that is 5 away.' },
    { in: { stamps: [6, 6, 6, 6] }, out: 2, why: '4, 5, 6, 7 moves the first one by 2. With one second each, only the times 5, 6 and 7 are there for four photos.' },
    { in: { stamps: [1, 2, 9] }, out: 0, why: 'These stamps rise as they are.' },
  ],
  limits: [
    { is: '1 to 200,000 photos', so: 'Comparing each photo with all earlier ones makes 20 billion pairs. One walk along the list is no problem, and neither are thirty.' },
    { is: 'Stamps from 0 to 1,000,000,000', so: 'The answer can be half a billion and more. Trying 0, 1, 2 and so on takes too long.' },
  ],
  hints: [
    'Turn it around: somebody tells you that every clock was wrong by 6 seconds at most. Can you find out whether the stamps can rise then?',
    'Go from the first photo to the last. To which time do you move each one, so that as much room as possible is left for those behind it?',
    'If 6 seconds are enough, 7 are as well. So you do not have to try every number. And once that works: what do two photos tell you about x, if the earlier one has the later stamp?',
  ],
  asks: {
    views: { stamps: { type: 'row', label: 'stamps' }, after: { type: 'row', label: 'after moving them', index: false } },
    *steps({ stamps }) {
      const none = stamps.map(() => ''), put = [3, 4, 5, 6, 8, 10]
      yield { say: 'Six photos in the order in which they were taken, each with its time stamp.', stamps: { cells: stamps }, after: { cells: none } }
      yield { say: 'The clocks were wrong: after the 9 comes a 6, and after the 7 comes a 3.', stamps: { cells: stamps, tone: { bad: [2, 4] } }, after: { cells: none } }
      yield { say: 'Move the stamps so that they rise. Two equal ones are not allowed either: here 7 stands twice.', stamps: { cells: stamps, tone: {} }, after: { cells: [4, 5, 6, 7, 7, 10], tone: { bad: [3, 4] } } }
      yield { say: 'This way they rise. The 9 was moved by 5, the 3 as well, the others by 1 or not at all.', stamps: { cells: stamps, tone: { now: [1, 4] } }, after: { cells: put, tone: { now: [1, 4] } } }
      yield { say: 'Only the largest move counts, here 5. No way manages with less, so the answer is 5.', stamps: { cells: stamps, tone: {} }, after: { cells: put, tone: { good: range(0, 6) } } }
    },
  },
  hidden: [
    { name: 'A single photo', in: { stamps: [7] }, breaks: 'Reading the stamp of a second photo. There is only one, and it is in order by itself.' },
    { name: 'The same stamp five times', in: { stamps: [6, 6, 6, 6, 6] }, breaks: 'Comparing each photo only with the one before it. Every step asks for one second, but together they ask for four.', catches: ['Compares only neighbours', 'Lets two stamps be equal'] },
    { name: 'Two photos changed places', in: { stamps: [8, 6] }, breaks: 'Rounding the half down. The gap to close is 3, and two stamps that move by 1 each close only 2 of it.', catches: ['Rounds the half down', 'Lets two stamps be equal', 'Moves stamps only forwards'] },
    { name: 'The first one has to move', in: { stamps: [5, 3] }, breaks: 'Leaving the first stamp where it is. Then the second one has to move by 3, but 3 and 4 need only 2.', catches: ['Leaves the first stamp alone', 'Moves stamps only forwards'] },
    { name: 'Three zeros', in: { stamps: [0, 0, 0] }, breaks: 'Not daring to go below 0. With -1, 0 and 1 a single second is enough.', catches: ['Never goes below 0', 'Moves stamps only forwards'] },
    { name: 'Five photos close to zero', in: { stamps: [1, 0, 2, 1, 0] }, breaks: 'Stopping at 0 on the way back. Then the last photo has to get to 4, but from -2 to 2 nobody moves by more than 3.', catches: ['Never goes below 0', 'Compares only neighbours'] },
    { name: 'Down in small steps', in: { stamps: [10, 12, 11, 8, 9, 7] }, breaks: 'Looking for the largest fall between two neighbours. That is 3, while the 12 and the 7 are far apart.', catches: ['Compares only neighbours', 'Rounds the half down'] },
    { name: 'A large stamp near the start', in: { stamps: [3, 14, 5, 6, 7, 8] }, breaks: 'Pushing all others behind the 14. It is better when it comes down halfway.', catches: ['Moves stamps only forwards'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying x = 0, 1, 2 and so on. The answer is close to half a billion.', catches: ['one-after-the-other', 'Moves stamps only forwards'] },
    { name: 'Largest size, backwards', size: 200000, make: (r, n) => ({ stamps: range(0, n).map((i) => Math.round((1000000000 * (n - 1 - i)) / (n - 1))) }), want: ({ stamps }) => Math.ceil((1000000000 + stamps.length - 1) / 2), breaks: 'Looking at neighbours. Each of them is only 5,000 later than the next, but the first and the last are a billion apart.', catches: ['one-after-the-other', 'Compares only neighbours'] },
    { name: 'Largest size, all the same', size: 200000, make: 'worst', want: ({ stamps }) => Math.ceil((stamps.length - 1) / 2), breaks: 'Seeing no fall and returning 0. All stamps are 0 and must spread over 200,000 different seconds, half of them below it.', catches: ['one-after-the-other', 'Lets two stamps be equal', 'Compares only neighbours', 'Never goes below 0'] },
    { name: 'Largest size, the last one is early', size: 200000, make: (r, n) => ({ stamps: [...range(0, n - 1).map((i) => 2 * i + r.int(0, 1)), 0] }), breaks: 'Stopping before the last photo. All others rise, and only this one has to come from far behind.', catches: ['one-after-the-other', 'Lets two stamps be equal'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ stamps: r.ints(n, 0, n > 8 ? 1000000000 : r.pick([3, 9, 30])) }),
  worst: (n) => ({ stamps: Array(n).fill(0) }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Allow one second more until it works',
      time: 'O(n · x)', space: 'O(1)',
      growth: false,
      cost: 'x is the answer. Each number of seconds takes one walk along the photos, and the answer can be half a billion.',
      idea: [
        'Say how far a stamp may be moved and try it out: first 0 seconds, then 1, then 2.',
        'To try a number, go from the first photo to the last and move every stamp as early as it may go, but behind the one before it. If one of them would have to go further on than allowed, the number is too small.',
      ],
      right: 'An early stamp never takes room away from a later photo, so going as early as possible is the best that can be done for all those behind it. If this walk gets stuck, every other way gets stuck there too or sooner. And because every number below the answer was tried before, the first one that works is the smallest.',
      use: 'When the answer is known to be small. Its walk is also the heart of the quicker way with halving.',
      views: { tried: { type: 'line', label: 'x: seconds allowed for each stamp' }, room: { type: 'intervals', label: 'times each photo may get, one line each' } },
      *steps({ stamps }) {
        let x = 0
        const answer = (() => { let a = 0; while (walk(stamps, a).bad >= 0) a++; return a })()
        const line = (more) => ({ from: 0, to: Math.max(answer, 4), points: range(0, x + 1), ...more })
        while (true) {
          const { put, bad } = walk(stamps, x), stamp = stamps[bad]
          if (bad < 0) break
          yield { at: [...(x ? ['more'] : ['begin']), 'start', 'early', 'late'], say: `${x ? `Allow ${sec(x)}` : 'No stamp may move at first'}. Photo ${bad + 1} would have to go to ${put[bad]} to be later than the one before, but ${x ? `it can only get to ${stamp + x}` : `it stays at ${stamp}`}.`, vars: { x }, tried: line({ tone: { bad: range(0, x + 1) } }), room: bars(stamps, x, put, bad) }
          x++
        }
        const { put } = walk(stamps, x)
        yield { at: [...(x ? ['more'] : ['begin']), 'start', 'early', 'fits'], say: x ? `Allow ${sec(x)}. Now every photo finds a time behind the one before: ${put.join(', ')}.` : 'No stamp has to move, they rise already.', vars: { x }, tried: line({ tone: { bad: range(0, x), good: [x] } }), room: bars(stamps, x, put) }
        yield { at: 'done', say: `All smaller numbers have failed, so ${x} is the answer.`, vars: { x }, tried: line({ tone: { bad: range(0, x), good: [x] } }) }
        return x
      },
      code: {
        python: `
def gentlest_change(stamps):
    x = 0                                  #@ begin
    while not can_rise(stamps, x):
        x += 1                             #@ more
    return x                               #@ done

def can_rise(stamps, x):
    last = stamps[0] - x - 1               #@ start
    for stamp in stamps:
        last = max(stamp - x, last + 1)    #@ early
        if last > stamp + x:
            return False                   #@ late
    return True                            #@ fits
`,
        js: `
function gentlestChange(stamps) {
  let x = 0;                               //@ begin
  while (!canRise(stamps, x)) x++;         //@ more
  return x;                                //@ done
}

function canRise(stamps, x) {
  let last = stamps[0] - x - 1;            //@ start
  for (const stamp of stamps) {
    last = Math.max(stamp - x, last + 1);  //@ early
    if (last > stamp + x) return false;    //@ late
  }
  return true;                             //@ fits
}
`,
        java: `
class Solution {
  static int gentlestChange(int[] stamps) {
    int x = 0;                               //@ begin
    while (!canRise(stamps, x)) x++;         //@ more
    return x;                                //@ done
  }

  static boolean canRise(int[] stamps, int x) {
    int last = stamps[0] - x - 1;            //@ start
    for (int stamp : stamps) {
      last = Math.max(stamp - x, last + 1);  //@ early
      if (last > stamp + x) return false;    //@ late
    }
    return true;                             //@ fits
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canRise(const vector<int>& stamps, int x) {
  int last = stamps[0] - x - 1;              //@ start
  for (int stamp : stamps) {
    last = max(stamp - x, last + 1);         //@ early
    if (last > stamp + x) return false;      //@ late
  }
  return true;                               //@ fits
}

int gentlestChange(const vector<int>& stamps) {
  int x = 0;                                 //@ begin
  while (!canRise(stamps, x)) x++;           //@ more
  return x;                                  //@ done
}
`,
      },
    },
    {
      id: 'halve-the-seconds',
      name: 'Guess the seconds and halve',
      time: 'O(n · log V)', space: 'O(1)',
      growth: false,
      cost: 'V is the distance from the earliest stamp to the latest. For a billion seconds about 30 guesses are enough, each with one walk along the photos.',
      idea: [
        'The walk that tries out a number stays the same. But not every number has to be tried: whoever may move stamps by 7 seconds can do everything that is possible with 6.',
        'So the answers to “is it enough?” are no, no, no and from some number on always yes. Try the middle of the numbers that are still open. After a yes, the answer is this number or a smaller one. After a no, it is larger.',
        'For the upper end, think of all photos put one second apart, beginning at the earliest stamp. No stamp moves further for that than the distance between the earliest and the latest, plus one second for each photo.',
      ],
      right: 'The walk gives every stamp the earliest time it can have, so it gets stuck only if no way exists at all. A yes stays a yes for all larger numbers. So there is exactly one border between no and yes, `lo` never passes it and `hi` always lies on a yes, and where they meet is the first yes.',
      use: 'When you can check a guess but not find the answer directly, and when allowing more is never worse.',
      views: { tried: { type: 'line', label: 'x: seconds allowed for each stamp' }, room: { type: 'intervals', label: 'times each photo may get, one line each' } },
      *steps({ stamps }) {
        const n = stamps.length, spread = Math.max(...stamps) - Math.min(...stamps)
        let lo = 0, hi = spread + n, round = 0
        const top = hi, line = (more = {}) => ({ from: 0, to: top, points: [...new Set([lo, hi])], at: { lo, hi }, span: lo < hi ? { open: [lo, hi] } : {}, ...more })
        yield { at: 'begin', say: `The stamps lie ${spread} apart at most, and there ${n === 1 ? 'is 1 photo' : `are ${n} photos`}. So ${sec(hi)} are enough for sure.`, vars: { lo, hi }, tried: line(), room: bars(stamps, 0) }
        while (lo < hi) {
          const x = Math.floor((lo + hi) / 2), { put, bad } = walk(stamps, x)
          const guess = line({ points: [...new Set([lo, x, hi])], at: { x }, tone: { now: [x] } })
          if (++round < 3) {
            yield { at: ['guess', 'start'], say: `Try ${x}, in the middle. Photo 1 may get any time from ${stamps[0] - x} to ${stamps[0] + x}, and so on. Go through them from the top.`, vars: { lo, hi, x }, tried: guess, room: bars(stamps, x) }
            for (const i of range(0, put.length)) if (i !== bad) yield { at: 'early', say: i && put[i] > stamps[i] - x ? `Photo ${i + 1} could go back to ${stamps[i] - x}, but it has to come after ${put[i - 1]}. So it gets ${put[i]}.` : `Photo ${i + 1} goes back as far as it may, to ${put[i]}${i ? `. That is later than ${put[i - 1]}` : ''}.`, vars: { x, last: put[i] }, room: bars(stamps, x, put.slice(0, i + 1)) }
          }
          if (bad < 0) hi = x; else lo = x + 1
          const verdict = bad < 0 ? `${round < 3 ? 'Everybody has found a time' : `Try ${x}: that works`}. So ${x} is enough, and hi comes down to it.` : `${round < 3 ? '' : `Try ${x}. `}Photo ${bad + 1} must come after ${put[bad - 1]}, but cannot get past ${stamps[bad] + x}. ${x} is too little, so lo becomes ${lo}.`
          yield { at: [...(round < 3 ? [] : ['guess', 'start']), ...(round < 3 && bad < 0 ? [] : ['early']), ...(bad < 0 ? ['fits', 'yes'] : ['late', 'no'])], say: verdict, vars: { lo, hi, x }, tried: line({ points: [...new Set([lo, x, hi])], tone: { [bad < 0 ? 'good' : 'bad']: [x] } }), room: bars(stamps, x, put, bad) }
        }
        yield { at: 'done', say: `lo and hi have met. ${sec(lo)} for each stamp ${lo === 1 ? 'is' : 'are'} enough${lo ? `, ${lo - 1} ${lo === 2 ? 'is' : 'are'} not` : ''}.`, vars: { lo, hi }, tried: line({ points: [lo], tone: { good: [lo] } }), room: bars(stamps, lo, walk(stamps, lo).put) }
        return lo
      },
      code: {
        python: `
def gentlest_change(stamps):
    lo, hi = 0, max(stamps) - min(stamps) + len(stamps)   #@ begin
    while lo < hi:
        x = (lo + hi) // 2                 #@ guess
        if can_rise(stamps, x):
            hi = x                         #@ yes
        else:
            lo = x + 1                     #@ no
    return lo                              #@ done

def can_rise(stamps, x):
    last = stamps[0] - x - 1               #@ start
    for stamp in stamps:
        last = stamp - x if stamp - x > last else last + 1   #@ early
        if last > stamp + x:
            return False                   #@ late
    return True                            #@ fits
`,
        js: `
function gentlestChange(stamps) {
  let low = stamps[0], high = stamps[0];
  for (const stamp of stamps) {
    low = Math.min(low, stamp);
    high = Math.max(high, stamp);
  }
  let lo = 0, hi = high - low + stamps.length;   //@ begin
  while (lo < hi) {
    const x = Math.floor((lo + hi) / 2);   //@ guess
    if (canRise(stamps, x)) hi = x;        //@ yes
    else lo = x + 1;                       //@ no
  }
  return lo;                               //@ done
}

function canRise(stamps, x) {
  let last = stamps[0] - x - 1;            //@ start
  for (const stamp of stamps) {
    last = stamp - x > last ? stamp - x : last + 1;   //@ early
    if (last > stamp + x) return false;    //@ late
  }
  return true;                             //@ fits
}
`,
        java: `
class Solution {
  static int gentlestChange(int[] stamps) {
    int low = stamps[0], high = stamps[0];
    for (int stamp : stamps) {
      low = Math.min(low, stamp);
      high = Math.max(high, stamp);
    }
    int lo = 0, hi = high - low + stamps.length;   //@ begin
    while (lo < hi) {
      int x = (lo + hi) / 2;                 //@ guess
      if (canRise(stamps, x)) hi = x;        //@ yes
      else lo = x + 1;                       //@ no
    }
    return lo;                               //@ done
  }

  static boolean canRise(int[] stamps, int x) {
    int last = stamps[0] - x - 1;            //@ start
    for (int stamp : stamps) {
      last = stamp - x > last ? stamp - x : last + 1;   //@ early
      if (last > stamp + x) return false;    //@ late
    }
    return true;                             //@ fits
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canRise(const vector<int>& stamps, int x) {
  int last = stamps[0] - x - 1;              //@ start
  for (int stamp : stamps) {
    last = stamp - x > last ? stamp - x : last + 1;   //@ early
    if (last > stamp + x) return false;      //@ late
  }
  return true;                               //@ fits
}

int gentlestChange(const vector<int>& stamps) {
  auto [low, high] = minmax_element(stamps.begin(), stamps.end());
  int lo = 0, hi = *high - *low + (int)stamps.size();   //@ begin
  while (lo < hi) {
    int x = (lo + hi) / 2;                   //@ guess
    if (canRise(stamps, x)) hi = x;          //@ yes
    else lo = x + 1;                         //@ no
  }
  return lo;                                 //@ done
}
`,
      },
    },
    {
      id: 'deepest-fall',
      name: 'Take the places away and halve the deepest fall',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with a subtraction and two comparisons for each photo. 200,000 photos take 200,000 steps, however far apart the stamps are.',
      idea: [
        'Every photo has to be at least one second later than the one before. Take 0 from the first stamp, 1 from the second, 2 from the third and so on. That takes this one second out of each step, and the wish gets simpler: the new numbers must never fall. Being equal is fine now.',
        'If a number is lower than one further left, this pair has to close the fall between them. The best they can do is to meet halfway: the higher one comes down, the lower one goes up.',
        'So the deepest fall decides. Walk along, keep the highest number so far, and see how far each one lies below it. Half of the largest distance, rounded up, is the answer.',
      ],
      right: 'Less is not possible: two numbers that lie d apart come together by 2x at most, so 2x has to be d or more. And it is enough: put each number at the highest one so far, minus x. These values never fall, as the highest so far never falls. A number lies between 0 and d below that highest one, so it moves by x down at most and by d − x up at most, which is not more than x either.',
      use: 'When only the amount is asked for. “Strictly rising” for whole numbers turns into “never falling” with the same trick in many other questions.',
      views: { stamps: { type: 'row', label: 'stamps' }, level: { type: 'row', label: 'stamp minus its place', index: false }, after: { type: 'row', label: 'after moving them', index: false } },
      *steps({ stamps }) {
        const n = stamps.length, none = Array(n).fill(''), levels = stamps.map((s, i) => s - i)
        let highest = stamps[0], fall = 0, top = 0, pair = [0, 0]
        yield { at: 'begin', say: 'The places are counted from 0. Take its place away from each stamp. Then the numbers must not fall, but may be equal.', vars: { highest, fall }, stamps: { cells: stamps }, level: { cells: none }, after: { cells: none } }
        for (const i of range(0, n)) {
          const level = levels[i], up = level > highest || i === 0
          if (up) { highest = level; top = i }
          const deep = highest - level, more = deep > fall
          if (more) { fall = deep; pair = [top, i] }
          yield { at: ['level', 'highest', 'fall'], say: `${stamps[i]} − ${i} = ${level}. ${up ? (i ? 'That is the highest so far.' : 'The first number is the highest so far.') : deep === 0 ? `As high as the ${highest} before it, so nothing falls.` : `It lies ${deep} below the ${highest}${more ? ', the deepest fall so far' : `, no deeper than ${fall}`}.`}`, vars: { level, highest, fall }, stamps: { cells: stamps, tone: { now: [i] } }, level: { cells: levels.map((v, j) => (j <= i ? v : '')), tone: { [up ? 'good' : more ? 'bad' : 'kept']: [i], ...(up ? {} : { pair: [top] }) } } }
        }
        const x = Math.floor((fall + 1) / 2)
        let high = levels[0]
        const after = levels.map((v, i) => { high = Math.max(high, v); return high - x + i })
        if (fall) {
          yield { at: [], say: `The deepest fall goes from ${levels[pair[0]]} down to ${levels[pair[1]]}. Both can move: one comes down, the other goes up.`, vars: { fall }, stamps: { cells: stamps, tone: {} }, level: { cells: levels, tone: { bad: [pair[1]], pair: [pair[0]] } } }
          yield { at: 'half', say: `Together they have to close ${fall}. Half of it${fall % 2 ? ', rounded up,' : ''} is ${x}, so ${sec(x)} ${x === 1 ? 'is' : 'are'} needed.`, vars: { fall }, level: { cells: levels, tone: { now: pair } } }
        }
        yield { at: fall ? [] : 'half', say: fall ? `It is enough for all: take the highest so far, go down by ${x}, and add the place again. Now the stamps rise.` : 'Nothing falls, so no stamp has to move. The answer is 0.', vars: { fall }, stamps: { cells: stamps, tone: {} }, level: { cells: levels, tone: {} }, after: { cells: after, tone: { good: range(0, n) } } }
        return x
      },
      code: {
        python: `
def gentlest_change(stamps):
    highest, fall = stamps[0], 0           #@ begin
    for i, stamp in enumerate(stamps):
        level = stamp - i                  #@ level
        highest = max(highest, level)      #@ highest
        fall = max(fall, highest - level)  #@ fall
    return (fall + 1) // 2                 #@ half
`,
        js: `
function gentlestChange(stamps) {
  let highest = stamps[0], fall = 0;       //@ begin
  for (let i = 0; i < stamps.length; i++) {
    const level = stamps[i] - i;           //@ level
    highest = Math.max(highest, level);    //@ highest
    fall = Math.max(fall, highest - level);   //@ fall
  }
  return Math.floor((fall + 1) / 2);       //@ half
}
`,
        java: `
class Solution {
  static int gentlestChange(int[] stamps) {
    int highest = stamps[0], fall = 0;       //@ begin
    for (int i = 0; i < stamps.length; i++) {
      int level = stamps[i] - i;             //@ level
      highest = Math.max(highest, level);    //@ highest
      fall = Math.max(fall, highest - level);   //@ fall
    }
    return (fall + 1) / 2;                   //@ half
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int gentlestChange(const vector<int>& stamps) {
  int highest = stamps[0], fall = 0;         //@ begin
  for (int i = 0; i < (int)stamps.size(); i++) {
    int level = stamps[i] - i;               //@ level
    highest = max(highest, level);           //@ highest
    fall = max(fall, highest - level);       //@ fall
  }
  return (fall + 1) / 2;                     //@ half
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares only neighbours',
      js: `
function gentlestChange(stamps) {
  let x = 0;
  for (let i = 1; i < stamps.length; i++) x = Math.max(x, Math.ceil((stamps[i - 1] - stamps[i] + 1) / 2));
  return x;
}
`,
    },
    {
      name: 'Moves stamps only forwards',
      js: `
function gentlestChange(stamps) {
  let last = stamps[0], x = 0;
  for (let i = 1; i < stamps.length; i++) {
    const time = Math.max(stamps[i], last + 1);
    x = Math.max(x, time - stamps[i]);
    last = time;
  }
  return x;
}
`,
    },
    {
      name: 'Lets two stamps be equal',
      js: `
function gentlestChange(stamps) {
  let highest = stamps[0], fall = 0;
  for (const stamp of stamps) {
    highest = Math.max(highest, stamp);
    fall = Math.max(fall, highest - stamp);
  }
  return Math.ceil(fall / 2);
}
`,
    },
    {
      name: 'Rounds the half down',
      js: `
function gentlestChange(stamps) {
  let highest = stamps[0], fall = 0;
  for (let i = 0; i < stamps.length; i++) {
    highest = Math.max(highest, stamps[i] - i);
    fall = Math.max(fall, highest - (stamps[i] - i));
  }
  return Math.floor(fall / 2);
}
`,
    },
    {
      name: 'Leaves the first stamp alone',
      js: `
function gentlestChange(stamps) {
  let lo = 0, hi = 1100000000;
  const enough = (x) => {
    let last = stamps[0];
    for (let i = 1; i < stamps.length; i++) {
      last = Math.max(stamps[i] - x, last + 1);
      if (last > stamps[i] + x) return false;
    }
    return true;
  };
  while (lo < hi) {
    const x = Math.floor((lo + hi) / 2);
    if (enough(x)) hi = x;
    else lo = x + 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Never goes below 0',
      js: `
function gentlestChange(stamps) {
  let lo = 0, hi = 1100000000;
  const enough = (x) => {
    let last = -1;
    for (const stamp of stamps) {
      last = Math.max(stamp - x, last + 1);
      if (last > stamp + x) return false;
    }
    return true;
  };
  while (lo < hi) {
    const x = Math.floor((lo + hi) / 2);
    if (enough(x)) hi = x;
    else lo = x + 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at neighbours', text: 'Small falls add up. In 8, 7, 6 each step is small, but the first and the last stamp have to pass each other, and that costs more than any single step.', wrong: 'Compares only neighbours', shows: { stamps: [8, 7, 6] } },
    { title: 'Pushing everything forwards', text: 'Setting each stamp right behind the one before puts the whole burden on the later photos. Two that are in the wrong order can share it.', wrong: 'Moves stamps only forwards', shows: { stamps: [9, 2] } },
    { title: 'Forgetting that equal is not rising', text: 'Three equal stamps need three different seconds. Counting only the difference of the values says 0 here.', wrong: 'Lets two stamps be equal', shows: { stamps: [5, 5, 5] } },
    { title: 'Rounding the wrong way', text: 'Only whole seconds are allowed. To close a gap of 3, one of the two has to move by 2, so the half is rounded up.', wrong: 'Rounds the half down', shows: { stamps: [4, 2] } },
    { title: 'Beginning with the second photo', text: 'The loop often starts at the second stamp because it compares with the one before. But the first one may move as well, and if it goes back, all others gain room.', wrong: 'Leaves the first stamp alone', shows: { stamps: [7, 3, 8] } },
  ],
  questions: [
    { q: 'Why does it help to take the place away from each stamp?', a: 'Two neighbours have to be one second apart, two photos with one in between have to be two seconds apart. The places differ by just as much. Without them only “not lower than before” is left, and that can be read off a running maximum.' },
    { q: 'Why is halving allowed here?', a: 'Because more freedom never hurts. Whatever can be done with 6 seconds can be done with 7. So the first number that is enough has only numbers that are enough above it.' },
    { q: 'Does this way also move as few seconds as possible in all?', a: 'No. The walk sends many stamps back as far as they may go, even if they were fine. It proves that x is enough, no more. Keeping the sum of all moves small is another question, and a harder one.' },
    { q: 'What changes if fractions of a second are allowed?', a: 'Then “later” has no smallest step. Stamps may come as close to each other as you like, and the border is half of the deepest fall of the stamps themselves, without the places and without rounding.' },
    { q: 'Do I need 64 bits?', a: 'Not with these limits. The deepest fall is less than a billion plus the number of photos, and no stamp goes much below minus half a billion. Both fit into 32 bits.' },
  ],
  related: ['cheapest-way-to-make-a-list-rise', 'rising-after-one-removal', 'slowest-rate-that-finishes-in-time', 'largest-distance-between-k-places'],
}
