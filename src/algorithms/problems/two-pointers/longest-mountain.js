const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const HILLS = { type: 'row', label: 'horizon', bars: true }

export default {
  rank: 696,
  title: 'The widest mountain on the horizon',
  also: ['longest mountain in array', 'longest mountain subarray', 'longest up and down stretch'],
  level: 'medium',
  tags: ['two pointers', 'counting'],
  topics: ['arrays'],
  about: 'A mountain rises step by step to one top and falls again. Find the widest one in a row of heights with a single walk.',

  task: [
    'You look out of a train window and write down the height of the horizon at one place after the other: `horizon`.',
    'A **mountain** is a stretch of neighbouring places that first goes up and then down again. Every step up has to be really higher than the place before, every step down really lower, and there has to be at least one step of each kind.',
    'Return how many places the widest mountain takes up, its two feet included. If there is no mountain, return 0.',
  ],
  call: {
    name: 'widestMountain',
    takes: { horizon: { type: 'int[]', label: 'Heights', min: 0, max: 10000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { horizon: [4, 7, 5, 2, 6, 9, 8, 3, 3, 1] }, out: 5, why: 'The mountain 2, 6, 9, 8, 3 takes up five places. The one before it, 4, 7, 5, 2, has four. Both share the valley with the 2.' },
    { in: { horizon: [1, 9, 1, 2, 3, 4, 2] }, out: 5, why: 'The top with 9 is the highest, but its mountain is only three places wide. The one with the top 4 is wider: 1, 2, 3, 4, 2.' },
    { in: { horizon: [2, 5, 5, 3] }, out: 0, why: 'It goes up and it goes down, but in between it is flat. So there is no single top.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'A new walk from every place may take a billion steps on long slopes. One walk through the row is enough.' },
    { is: 'Heights from 0 to 10,000' },
  ],
  hints: [
    'What does every mountain have exactly once? If you know that place, how do you find both of its feet?',
    'You can also do it in one walk. Count how many steps in a row went up, and after that how many went down.',
    'When does a new mountain begin? Look at the lowest place between two tops: does it belong to the left mountain or to the right one?',
  ],
  asks: {
    views: { horizon: HILLS },
    *steps({ horizon }) {
      const draw = (say, tone = {}, span) => ({ say, horizon: { cells: horizon, tone, ...(span ? { span } : {}) } })
      yield draw('The heights of the horizon, place after place.')
      yield draw('Here it goes up to 7 and then down to 2. This mountain is four places wide.', { good: range(0, 4) }, { up: [0, 1], down: [1, 3] })
      yield draw('The next one is five wide. The 2 is the foot of both mountains.', { good: range(3, 8) }, { up: [3, 5], down: [5, 7] })
      yield draw('It does not go on to the 1, because the step from 3 to 3 is flat and not down.', { bad: [7, 8] })
      yield draw('A slope that only falls is no mountain either. So the answer is 5.', { good: range(3, 8) })
    },
  },
  cases: [
    { name: 'A single place', in: { horizon: [3] } },
    { name: 'The smallest mountain', in: { horizon: [1, 2, 1] } },
    { name: 'Only up', in: { horizon: [1, 3, 6, 8] } },
    { name: 'Only down', in: { horizon: [9, 5, 4, 0] } },
    { name: 'Everything flat', in: { horizon: [4, 4, 4, 4] } },
    { name: 'The whole row is one mountain', in: { horizon: [0, 2, 5, 9, 6, 1] } },
    { name: 'Two mountains share a valley', in: { horizon: [3, 5, 1, 2, 4, 3] } },
    { name: 'Flat just before the top', in: { horizon: [1, 4, 4, 6, 2] } },
    { name: 'Flat at both feet', in: { horizon: [2, 2, 5, 3, 3] } },
    { name: 'The widest one comes last', in: { horizon: [8, 9, 7, 7, 1, 3, 5, 10, 4] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    if (n <= 10) return { horizon: r.ints(n, 0, r.pick([3, 6, 12])) }
    const horizon = [r.int(3000, 7000)]
    let way = 1, left = 0
    while (horizon.length < n) {
      if (!left) { way = -way; left = r.int(1, r.chance(0.1) ? 300 : 12) }
      left--
      horizon.push(Math.max(0, Math.min(10000, horizon.at(-1) + way * (r.chance(0.02) ? 0 : r.int(1, 9)))))
    }
    return { horizon }
  },
  // Long slopes: every start of a rise walks far
  worst: (n) => { const half = Math.min(Math.floor(n / 2), 10000); return { horizon: range(0, n).map((i) => { const k = i % (2 * half); return k <= half ? k : 2 * half - k }) } },

  approaches: [
    {
      id: 'every-foot',
      name: 'Walk off from every place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each place the walk may lead over a whole long mountain. If the horizon is one single slope, that is n · (n − 1) / 2 steps.',
      idea: ['Take a place as the left foot. Go up as long as every step is higher, then down as long as every step is lower.', 'If there was at least one step up and one step down, this was a mountain. Keep its width if it is the widest so far.'],
      right: 'The widest mountain has a left foot, and that place is tried as well. From there the walk goes over the whole mountain, because it only stops where a step no longer fits.',
      use: 'For short rows. It walks over the same slopes again and again.',
      views: { horizon: HILLS },
      *steps({ horizon }) {
        const n = horizon.length
        let best = 0
        yield { at: 'begin', say: 'Take every place as a left foot and walk over the mountain, as far as it goes.', vars: { best }, horizon: { cells: horizon } }
        for (let foot = 0; foot < n; foot++) {
          let i = foot
          while (i + 1 < n && horizon[i] < horizon[i + 1]) i++
          const top = i
          while (i + 1 < n && horizon[i] > horizon[i + 1]) i++
          const up = top > foot, down = i > top, width = i - foot + 1
          if (!up) {
            yield { at: 'up', say: foot === n - 1 ? `Place ${foot} is the last one, so nothing can begin here.` : `From place ${foot} it does not go up, so no mountain begins here.`, vars: { foot, best }, horizon: { cells: horizon, at: { foot }, tone: { gone: range(0, foot), now: [foot] } } }
            continue
          }
          const before = best, better = down && width > best
          if (better) best = width
          const draw = (at, say, told, tone, span) => ({ at, say, vars: { foot, best: told }, horizon: { cells: horizon, at: { foot }, tone: { gone: range(0, foot), ...tone }, span } })
          yield draw('up', `From place ${foot} it goes up to the ${horizon[top]} at place ${top}.`, before, { pair: range(foot, top + 1) }, { up: [foot, top] })
          if (!down) yield draw('down', 'After that it does not go down, so this is only a slope.', best, { bad: range(foot, top + 1) }, { up: [foot, top] })
          else yield draw(['down', 'best'], `Then down to the ${horizon[i]} at place ${i}. That makes ${width} places, ${better ? 'the widest so far' : `not wider than ${best}`}.`, best, { [better ? 'good' : 'pair']: range(foot, i + 1) }, { up: [foot, top], down: [top, i] })
        }
        yield { at: 'end', say: best ? `Every place was tried. The widest mountain takes up ${best} places.` : 'Every place was tried, and there is no mountain. The answer is 0.', vars: { best }, horizon: { cells: horizon } }
        return best
      },
      code: {
        python: `
def widest_mountain(horizon):
    n = len(horizon)
    best = 0                                                 #@ begin
    for foot in range(n):
        i = foot
        while i + 1 < n and horizon[i] < horizon[i + 1]:     #@ up
            i += 1
        top = i
        while i + 1 < n and horizon[i] > horizon[i + 1]:     #@ down
            i += 1
        if foot < top < i:
            best = max(best, i - foot + 1)                  #@ best
    return best                                              #@ end
`,
        js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let best = 0;                                              //@ begin
  for (let foot = 0; foot < n; foot++) {
    let i = foot;
    while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;    //@ up
    const top = i;
    while (i + 1 < n && horizon[i] > horizon[i + 1]) i++;    //@ down
    if (foot < top && top < i) {
      best = Math.max(best, i - foot + 1);                   //@ best
    }
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int widestMountain(int[] horizon) {
    int n = horizon.length, best = 0;                        //@ begin
    for (int foot = 0; foot < n; foot++) {
      int i = foot;
      while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;  //@ up
      int top = i;
      while (i + 1 < n && horizon[i] > horizon[i + 1]) i++;  //@ down
      if (foot < top && top < i) {
        best = Math.max(best, i - foot + 1);                 //@ best
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int widestMountain(const vector<int>& horizon) {
  int n = horizon.size(), best = 0;                          //@ begin
  for (int foot = 0; foot < n; foot++) {
    int i = foot;
    while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;    //@ up
    int top = i;
    while (i + 1 < n && horizon[i] > horizon[i + 1]) i++;    //@ down
    if (foot < top && top < i) {
      best = max(best, i - foot + 1);                        //@ best
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'from-every-top',
      name: 'Stand on every top and look both ways',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each slope belongs to one top only, so each step of the row is walked at most twice. Finding the tops takes one more look at every place.',
      idea: [
        'Every mountain has exactly one top: a place that is higher than both of its neighbours. So look for the tops first.',
        'From a top one pointer goes down to the left and one down to the right, as long as it keeps falling. Where they stop are the two feet.',
      ],
      right: 'A place that is no top cannot be the top of a mountain, so nothing is missed. The two pointers stop at the first step that does not fall, and no mountain with this top reaches beyond it.',
      use: 'The easiest way to picture it. The place of the widest mountain comes for free.',
      views: { horizon: HILLS },
      *steps({ horizon }) {
        const n = horizon.length
        let best = 0
        yield { at: 'begin', say: 'Look for tops: places that are higher than both neighbours.', vars: { best }, horizon: { cells: horizon } }
        for (let top = 1; top < n - 1; top++) {
          const left = horizon[top - 1], here = horizon[top], right = horizon[top + 1]
          if (!(left < here && here > right)) {
            yield { at: 'top', say: `Place ${top}: the ${here} is not higher than the ${left < here ? `${right} on its right` : `${left} on its left`}. No top.`, vars: { best }, horizon: { cells: horizon, at: { top }, tone: { now: [top], pair: [left < here ? top + 1 : top - 1] } } }
            continue
          }
          yield { at: 'top', say: `Place ${top}: the ${here} is higher than both neighbours, ${left} and ${right}. A top.`, vars: { best }, horizon: { cells: horizon, at: { top }, tone: { good: [top], pair: [top - 1, top + 1] } } }
          let lo = top, hi = top
          while (lo > 0 && horizon[lo - 1] < horizon[lo]) lo--
          while (hi < n - 1 && horizon[hi + 1] < horizon[hi]) hi++
          const width = hi - lo + 1, better = width > best
          const draw = (at, say, told, tone) => ({ at, say, vars: { best: told }, horizon: { cells: horizon, at: { top, lo, hi }, tone, span: { up: [lo, top], down: [top, hi] } } })
          yield draw(['left', 'right'], `Go down on both sides as long as it falls. The feet are the places ${lo} and ${hi}.`, best, { pair: range(lo, hi + 1) })
          if (better) best = width
          yield draw('best', `From ${lo} to ${hi} these are ${width} places. ${better ? 'That is the widest so far.' : `Not wider than ${best}.`}`, best, { [better ? 'good' : 'pair']: range(lo, hi + 1) })
        }
        yield { at: 'end', say: best ? `All tops are done. The widest mountain takes up ${best} places.` : 'There is no top at all, so there is no mountain. The answer is 0.', vars: { best }, horizon: { cells: horizon } }
        return best
      },
      code: {
        python: `
def widest_mountain(horizon):
    best = 0                                                 #@ begin
    for top in range(1, len(horizon) - 1):
        if horizon[top - 1] < horizon[top] > horizon[top + 1]:   #@ top
            lo = hi = top
            while lo > 0 and horizon[lo - 1] < horizon[lo]:
                lo -= 1                                      #@ left
            while hi + 1 < len(horizon) and horizon[hi + 1] < horizon[hi]:
                hi += 1                                      #@ right
            best = max(best, hi - lo + 1)                    #@ best
    return best                                              #@ end
`,
        js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let best = 0;                                              //@ begin
  for (let top = 1; top < n - 1; top++) {
    if (horizon[top - 1] < horizon[top] && horizon[top] > horizon[top + 1]) {   //@ top
      let lo = top, hi = top;
      while (lo > 0 && horizon[lo - 1] < horizon[lo]) lo--;  //@ left
      while (hi + 1 < n && horizon[hi + 1] < horizon[hi]) hi++;   //@ right
      best = Math.max(best, hi - lo + 1);                    //@ best
    }
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int widestMountain(int[] horizon) {
    int n = horizon.length, best = 0;                        //@ begin
    for (int top = 1; top < n - 1; top++) {
      if (horizon[top - 1] < horizon[top] && horizon[top] > horizon[top + 1]) {   //@ top
        int lo = top, hi = top;
        while (lo > 0 && horizon[lo - 1] < horizon[lo]) lo--;   //@ left
        while (hi + 1 < n && horizon[hi + 1] < horizon[hi]) hi++;   //@ right
        best = Math.max(best, hi - lo + 1);                  //@ best
      }
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int widestMountain(const vector<int>& horizon) {
  int n = horizon.size(), best = 0;                          //@ begin
  for (int top = 1; top < n - 1; top++) {
    if (horizon[top - 1] < horizon[top] && horizon[top] > horizon[top + 1]) {   //@ top
      int lo = top, hi = top;
      while (lo > 0 && horizon[lo - 1] < horizon[lo]) lo--;  //@ left
      while (hi + 1 < n && horizon[hi + 1] < horizon[hi]) hi++;   //@ right
      best = max(best, hi - lo + 1);                         //@ best
    }
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'count-the-steps',
      name: 'Count steps up and steps down in one walk',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with one comparison per step. No place is ever looked at again, so the heights could even arrive one by one.',
      idea: [
        'Walk from place to place and keep two counters: how many steps in a row went `up`, and how many went `down` after them.',
        'If a step goes up after some went down, the last place was a valley. The old mountain ends there and the new one begins there, so both counters go back to 0 before the new step is counted. A flat step sets both to 0 as well.',
        'Whenever both counters are above 0, we stand on a mountain with `up + down + 1` places.',
      ],
      right: 'At every place the two counters describe the longest stretch that ends here and first rises, then falls. The widest mountain ends somewhere, and at that place its width is compared with the best. The valley is not lost: it is the place where the first new step begins, and the `+ 1` counts it.',
      use: 'The way to go for one pass over a file or a live signal. It needs nothing but the last height and three numbers.',
      views: { horizon: HILLS },
      *steps({ horizon }) {
        let up = 0, down = 0, best = 0
        yield { at: 'begin', say: 'Walk from place to place and count the steps up and the steps down.', vars: { up, down, best }, horizon: { cells: horizon, at: { i: 0 }, tone: { now: [0] } } }
        for (let i = 1; i < horizon.length; i++) {
          const a = horizon[i - 1], b = horizon[i], flat = a === b, valley = b > a && down > 0
          if (flat || valley) up = down = 0
          if (b > a) up++
          if (b < a) down++
          const hill = up > 0 && down > 0, width = up + down + 1, better = hill && width > best
          if (better) best = width
          const say = flat ? `From ${a} to ${b} it is flat. No mountain goes on here, so both counters go to 0.`
            : valley ? `From ${a} up to ${b}: the ${a} was a valley. A new mountain begins there, with one step up.`
            : b > a ? `From ${a} up to ${b}. That makes ${up} ${up === 1 ? 'step' : 'steps'} up.`
            : hill ? `From ${a} down to ${b}. ${up} up and ${down} down make ${width} places. ${better ? 'The widest so far.' : `Not wider than ${best}.`}`
            : `From ${a} down to ${b}, but it did not go up before. No mountain.`
          const from = i - up - down
          yield { at: [...(flat || valley ? ['new'] : []), ...(b > a ? ['up'] : b < a ? ['down'] : []), ...(hill ? ['best'] : [])], say, vars: { up, down, best }, horizon: { cells: horizon, at: { i }, tone: { [flat ? 'bad' : better ? 'good' : 'pair']: flat ? [i - 1] : range(from, i), now: [i] }, ...(up || (hill && down) ? { span: { ...(up ? { up: [from, from + up] } : {}), ...(hill ? { down: [from + up, i] } : {}) } } : {}) } }
        }
        yield { at: 'end', say: best ? `The walk is over. The widest mountain takes up ${best} places.` : 'The walk is over, and there was no mountain. The answer is 0.', vars: { up, down, best }, horizon: { cells: horizon } }
        return best
      },
      code: {
        python: `
def widest_mountain(horizon):
    up = down = best = 0                      #@ begin
    for i in range(1, len(horizon)):
        a, b = horizon[i - 1], horizon[i]
        if a == b or (b > a and down > 0):
            up = down = 0                     #@ new
        if b > a:
            up += 1                           #@ up
        if b < a:
            down += 1                         #@ down
        if up > 0 and down > 0:
            best = max(best, up + down + 1)   #@ best
    return best                               #@ end
`,
        js: `
function widestMountain(horizon) {
  let up = 0, down = 0, best = 0;            //@ begin
  for (let i = 1; i < horizon.length; i++) {
    const a = horizon[i - 1], b = horizon[i];
    if (a === b || (b > a && down > 0)) {
      up = down = 0;                         //@ new
    }
    if (b > a) up++;                         //@ up
    if (b < a) down++;                       //@ down
    if (up > 0 && down > 0) {
      best = Math.max(best, up + down + 1);  //@ best
    }
  }
  return best;                               //@ end
}
`,
        java: `
class Solution {
  static int widestMountain(int[] horizon) {
    int up = 0, down = 0, best = 0;            //@ begin
    for (int i = 1; i < horizon.length; i++) {
      int a = horizon[i - 1], b = horizon[i];
      if (a == b || (b > a && down > 0)) {
        up = down = 0;                         //@ new
      }
      if (b > a) up++;                         //@ up
      if (b < a) down++;                       //@ down
      if (up > 0 && down > 0) {
        best = Math.max(best, up + down + 1);  //@ best
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int widestMountain(const vector<int>& horizon) {
  int up = 0, down = 0, best = 0;            //@ begin
  for (size_t i = 1; i < horizon.size(); i++) {
    int a = horizon[i - 1], b = horizon[i];
    if (a == b || (b > a && down > 0)) {
      up = down = 0;                         //@ new
    }
    if (b > a) up++;                         //@ up
    if (b < a) down++;                       //@ down
    if (up > 0 && down > 0) {
      best = max(best, up + down + 1);       //@ best
    }
  }
  return best;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins the next mountain behind the valley',
      js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let best = 0, i = 0;
  while (i < n) {
    const from = i;
    while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;
    const top = i;
    while (i + 1 < n && horizon[i] > horizon[i + 1]) i++;
    if (from < top && top < i) best = Math.max(best, i - from + 1);
    i++;
  }
  return best;
}
`,
    },
    {
      name: 'Takes a flat step for a step down',
      js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let best = 0;
  for (let from = 0; from < n; from++) {
    let i = from;
    while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;
    const top = i;
    while (i + 1 < n && horizon[i] >= horizon[i + 1]) i++;
    if (from < top && top < i) best = Math.max(best, i - from + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Counts a slope as a mountain',
      js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let best = 0;
  for (let from = 0; from < n; from++) {
    let i = from;
    while (i + 1 < n && horizon[i] < horizon[i + 1]) i++;
    while (i + 1 < n && horizon[i] > horizon[i + 1]) i++;
    if (i > from) best = Math.max(best, i - from + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Measures only the mountain with the highest top',
      js: `
function widestMountain(horizon) {
  const n = horizon.length;
  let top = -1;
  for (let i = 1; i < n - 1; i++) {
    if (horizon[i - 1] < horizon[i] && horizon[i] > horizon[i + 1] && (top < 0 || horizon[i] > horizon[top])) top = i;
  }
  if (top < 0) return 0;
  let lo = top, hi = top;
  while (lo > 0 && horizon[lo - 1] < horizon[lo]) lo--;
  while (hi + 1 < n && horizon[hi + 1] < horizon[hi]) hi++;
  return hi - lo + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the valley', text: 'A valley is the right foot of one mountain and the left foot of the next. Whoever goes on one place behind it cuts off the first step up, and the next mountain comes out too narrow.', wrong: 'Begins the next mountain behind the valley', shows: { horizon: [2, 4, 1, 3, 5, 4] } },
    { title: 'Letting flat steps pass', text: 'Two equal heights side by side are neither up nor down. With `>=` the mountain runs on over a plain, and with a wide top it even has two tops.', wrong: 'Takes a flat step for a step down', shows: { horizon: [1, 5, 2, 2] } },
    { title: 'Counting half a mountain', text: 'A slope that only rises, or only falls, has just one side. Both counters have to be above 0 before the width counts.', wrong: 'Counts a slope as a mountain', shows: { horizon: [1, 3, 5] } },
    { title: 'Trusting the highest top', text: 'High does not mean wide. A low mountain with long slopes can take up more places than a steep high one, so every top has to be measured.', wrong: 'Measures only the mountain with the highest top', shows: { horizon: [0, 8, 0, 1, 2, 1] } },
  ],
  questions: [
    { q: 'The second way has loops inside a loop. Why is it not O(n²)?', a: 'The inner loops run only for tops. The slope to the left of a top and the slope to the right of it belong to no other top on that side, so over the whole row each step is walked at most once from each direction.' },
    { q: 'Why does the one walk need no second look at a valley?', a: 'The counters count steps, not places. The first step of the new mountain leads out of the valley, so the valley belongs to it already. The `+ 1` in the width stands for that first place.' },
    { q: 'How do I also get where the mountain lies?', a: 'When a new best is found at place `i`, the mountain ends at `i` and begins at `i - up - down`. Store these two together with the width.' },
    { q: 'What if flat stretches were allowed on the slopes?', a: 'Then a flat step counts as up until the first real fall, and as down after it. At least one real step up and one real step down are still needed. A flat valley belongs to both mountains, so in the one walk `up` begins again with its flat steps, not with 0.' },
  ],
  related: ['shortest-stretch-to-sort', 'longest-rising-stretch', 'find-a-peak', 'rain-that-stays-between-the-bars'],
}
