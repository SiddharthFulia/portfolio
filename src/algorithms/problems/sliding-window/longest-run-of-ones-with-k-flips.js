const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lampsOf = (n) => `${n} ${n === 1 ? 'lamp' : 'lamps'}`
const deadOf = (n) => `${n} dead ${n === 1 ? 'lamp' : 'lamps'}`

export default {
  rank: 130,
  title: 'Longest run of ones with k flips',
  also: ['max consecutive ones', 'longest subarray of ones after replacing zeros'],
  level: 'medium',
  tags: ['sliding window'],
  topics: ['arrays'],
  about: 'You may turn up to k zeros into ones. Find out how long the longest run of ones can become.',

  task: [
    'A path is lined with lamps. In `lamps`, a 1 is a lamp that works and a 0 is a dead one. You have `k` spare bulbs, and each of them repairs one dead lamp.',
    'Return the largest number of lamps in a row that can shine when you use the bulbs in the best places. You need not use all of them.',
  ],
  call: {
    name: 'longestLit',
    takes: {
      lamps: { type: 'int[]', label: 'Lamps', min: 0, max: 1, least: 1, upTo: 100000, most: 11 },
      k: { type: 'int', label: 'Spare bulbs k', min: 0, max: 100000, most: 11 },
    },
    gives: 'int',
  },
  examples: [
    { in: { lamps: [1, 0, 1, 1, 0, 0, 1, 1, 1], k: 2 }, out: 7, why: 'With new bulbs at the places 4 and 5, the lamps 2 to 8 shine. Repairing the first two dead ones, 1 and 4, would give a row of only 5.' },
    { in: { lamps: [0, 0, 1, 0], k: 0 }, out: 1, why: 'Without a bulb it is the longest row that shines already.' },
    { in: { lamps: [1, 1, 0, 1], k: 3 }, out: 4, why: 'One bulb repairs the whole path, the other two are left over.' },
  ],
  limits: [
    { is: '1 to 100,000 lamps', so: 'If every start runs until the bulbs are used up, that can be 5 billion steps.' },
    { is: 'k from 0 to 100,000', so: 'There may be no bulb at all, or more bulbs than dead lamps. Both have to come out right.' },
  ],
  hints: [
    'You do not have to decide which lamps to repair. Which stretches of the path can be made to shine completely?',
    'Exactly those with at most k dead lamps in them. So look for the longest stretch with at most k zeros.',
    'Let the stretch grow to the right and count its zeros. When there are too many, it has to give up lamps on the left until one zero is gone.',
  ],
  asks: {
    views: { lamps: { type: 'row', label: 'lamps' } },
    *steps({ lamps }) {
      const draw = (say, cells, tone = {}, lit) => ({ say, lamps: { cells, tone, span: lit ? { lit } : {} } })
      yield draw('Nine lamps beside a path. A 0 is a dead one, and you have two spare bulbs.', lamps, { bad: [1, 4, 5] })
      yield draw('Without a bulb the longest row that shines has three lamps.', lamps, { pair: [6, 7, 8] }, [6, 8])
      yield draw('Bulbs at the places 1 and 4 give a row of five. That is allowed, but not the best.', [1, 1, 1, 1, 1, 0, 1, 1, 1], { bad: [1, 4], pair: [0, 2, 3] }, [0, 4])
      yield draw('A row has to be without a gap. The three lamps on the right do not count here, place 5 is still dark.', [1, 1, 1, 1, 1, 0, 1, 1, 1], { bad: [5], gone: [6, 7, 8] }, [0, 4])
      yield draw('Bulbs at the places 4 and 5 join seven lamps. No other choice gives more, so return 7.', [1, 0, 1, 1, 1, 1, 1, 1, 1], { good: [2, 3, 4, 5, 6, 7, 8] }, [2, 8])
    },
  },
  cases: [
    { name: 'One dead lamp, no bulb', in: { lamps: [0], k: 0 } },
    { name: 'One dead lamp, one bulb', in: { lamps: [0], k: 1 } },
    { name: 'All of them work', in: { lamps: [1, 1, 1, 1], k: 1 } },
    { name: 'All of them are dead', in: { lamps: [0, 0, 0, 0, 0], k: 2 } },
    { name: 'The best row is at the end', in: { lamps: [0, 1, 0, 0, 1, 1, 0, 1, 1], k: 1 } },
    { name: 'The best row is in the middle', in: { lamps: [0, 0, 1, 1, 0, 1, 1, 0, 0], k: 1 } },
    { name: 'Two long rows far apart', in: { lamps: [1, 1, 1, 0, 0, 0, 1, 1, 1], k: 2 } },
    { name: 'Far more bulbs than lamps', in: { lamps: [0, 1, 0], k: 100000 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 11)) => { const p = r.pick([0.25, 0.5, 0.7]); return { lamps: r.list(n, () => (r.chance(p) ? 0 : 1)), k: n > 11 ? n >> 4 : r.int(0, 4) } },
  worst: (n) => ({ lamps: Array.from({ length: n }, (_, i) => i % 2), k: Math.max(0, (n >> 1) - 1) }),

  approaches: [
    {
      id: 'from-each-lamp',
      name: 'Go right from each lamp',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n starts goes on until its bulbs run out. With many bulbs that is nearly the whole path every time.',
      idea: ['Begin at the first lamp with all k bulbs and go right. At each dead lamp, put in a bulb. When you stand before a dead lamp and have none left, the row ends. Note its length.', 'Then take the bulbs back and begin one lamp further.'],
      right: 'With a fixed start, there is no better use for a bulb than the next dead lamp, because the row must not have a gap. So each start gives its longest row, and the longest of all has one of these starts.',
      use: 'For short paths, or to test the window.',
      views: { lamps: { type: 'row', label: 'lamps' } },
      *steps({ lamps, k }) {
        const n = lamps.length
        let best = 0
        for (let start = 0; start < n; start++) {
          let used = 0, end = start
          while (end < n && used + (1 - lamps[end]) <= k) used += 1 - lamps[end++]
          const long = end - start, more = long > best, put = span(start, end).filter((i) => !lamps[i])
          best = Math.max(best, long)
          yield { at: ['walk', ...(long ? ['on'] : []), ...(used ? ['bulb'] : []), ...(end < n ? ['stop'] : []), 'best'], say: `From place ${start}: ${long ? `${lampsOf(long)} with ${used} ${used === 1 ? 'bulb' : 'bulbs'}` : 'this lamp is dead and there is no bulb'}. ${end === n ? 'The path ends here.' : long ? `Place ${end} would need one more.` : ''}${more ? ' The longest row so far.' : ` The best stays ${best}.`}`.replace('  ', ' '), vars: { start, used, best }, lamps: { cells: lamps, at: { start }, span: { row: [start, end - 1] }, tone: { gone: span(0, start), [more ? 'good' : 'pair']: span(start, end), now: put, bad: end < n ? [end] : [] } } }
        }
        yield { at: 'end', say: `Every start is tried. The longest row has ${lampsOf(best)}.`, vars: { best }, lamps: { cells: lamps } }
        return best
      },
      code: {
        python: `
def longest_lit(lamps, k):
    best = 0
    for start in range(len(lamps)):
        used = 0
        end = start
        while end < len(lamps):                   #@ walk
            if lamps[end] == 0:                   #@ walk
                if used == k:                     #@ walk
                    break                         #@ stop
                used += 1                         #@ bulb
            end += 1                              #@ on
        best = max(best, end - start)             #@ best
    return best                                   #@ end
`,
        js: `
function longestLit(lamps, k) {
  let best = 0;
  for (let start = 0; start < lamps.length; start++) {
    let used = 0, end = start;
    while (end < lamps.length) {                  //@ walk
      if (lamps[end] === 0) {                     //@ walk
        if (used === k) break;                    //@ walk stop
        used++;                                   //@ bulb
      }
      end++;                                      //@ on
    }
    best = Math.max(best, end - start);           //@ best
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int longestLit(int[] lamps, int k) {
    int best = 0;
    for (int start = 0; start < lamps.length; start++) {
      int used = 0, end = start;
      while (end < lamps.length) {                //@ walk
        if (lamps[end] == 0) {                    //@ walk
          if (used == k) break;                   //@ walk stop
          used++;                                 //@ bulb
        }
        end++;                                    //@ on
      }
      best = Math.max(best, end - start);         //@ best
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLit(const vector<int>& lamps, int k) {
  int best = 0, n = lamps.size();
  for (int start = 0; start < n; start++) {
    int used = 0, end = start;
    while (end < n) {                             //@ walk
      if (lamps[end] == 0) {                      //@ walk
        if (used == k) break;                     //@ walk stop
        used++;                                   //@ bulb
      }
      end++;                                      //@ on
    }
    best = max(best, end - start);                //@ best
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'list-the-dead-ones',
      name: 'List the dead lamps, repair k in a row',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes down the places of the dead lamps, one more goes over this list. It can be as long as the path.',
      idea: [
        'Forget the lamps that work and write down only the places of the dead ones. It is best to repair k of them that follow each other in this list, or there would be a dark gap in between.',
        'The row then reaches from the dead lamp before them to the dead lamp behind them, without these two. Its length is the difference of the two places, less one. Imagine a dead lamp at each end of the path, at the places −1 and n.',
      ],
      right: 'A longest row that does not cover the whole path is bounded on both sides by dead lamps that stayed dark, or by the ends. Between them lie at most k dead lamps, and all of them were repaired. So the two bounds are at most k + 1 entries apart in the list, and every such pair of bounds is measured.',
      use: 'When there are few dead lamps on a very long path, or when only their places are known in the first place.',
      views: { lamps: { type: 'row', label: 'lamps' }, dark: { type: 'row', label: 'places of the dead lamps, with both ends', index: false } },
      *steps({ lamps, k }) {
        const n = lamps.length, dark = [-1]
        yield { at: 'list', say: 'Write down where it is dark. Before the path it is dark too, so the list begins with place -1.', vars: { k }, lamps: { cells: lamps }, dark: { cells: dark, tone: { now: [0] } } }
        for (let i = 0; i < n; i++) if (!lamps[i]) dark.push(i)
        const dead = dark.length - 1
        dark.push(n)
        yield { at: 'list', say: `${dead ? `${dead === 1 ? 'One lamp is' : `${dead} lamps are`} dead${dead < 7 ? `, at ${dark.slice(1, -1).join(', ')}` : ''}.` : 'No lamp is dead.'} Behind the path it is dark again, at place ${n}.`, vars: { k }, lamps: { cells: lamps, tone: { bad: dark.slice(1, -1) } }, dark: { cells: dark, tone: { bad: span(1, dead + 1), now: [0, dead + 1] } } }
        if (dead <= k) {
          yield { at: 'all', say: `There are enough bulbs for all of them. The whole path shines, ${lampsOf(n)}.`, vars: { k }, lamps: { cells: lamps, tone: { good: span(0, n) } }, dark: { cells: dark, tone: { good: span(1, dead + 1) } } }
          return n
        }
        let best = 0
        for (let i = 0; i + k + 1 < dark.length; i++) {
          const a = dark[i], b = dark[i + k + 1], long = b - a - 1, more = long > best
          best = Math.max(best, long)
          const fixed = dark.slice(i + 1, i + k + 1)
          yield { at: 'gap', say: `${k ? `Repair ${k > 5 ? `${k} in a row` : fixed.join(' and ')}. ` : ''}The row lies between the dark places ${a} and ${b}: ${b} − ${a < 0 ? `(${a})` : a} − 1 = ${long}${more ? ', the longest so far.' : `. The best stays ${best}.`}`, vars: { k, i, best }, lamps: { cells: lamps, span: { row: [a + 1, b - 1] }, tone: { [more ? 'good' : 'pair']: span(a + 1, b), now: fixed, bad: [a, b].filter((x) => x >= 0 && x < n) } }, dark: { cells: dark, tone: { now: span(i + 1, i + k + 1), bad: [i, i + k + 1] } } }
        }
        yield { at: 'end', say: `Every group of ${k} was tried. The longest row has ${lampsOf(best)}.`, vars: { best }, lamps: { cells: lamps }, dark: { cells: dark } }
        return best
      },
      code: {
        python: `
def longest_lit(lamps, k):
    dark = [-1]                                         #@ list
    dark += [i for i, x in enumerate(lamps) if x == 0]  #@ list
    dark.append(len(lamps))                             #@ list
    if len(dark) - 2 <= k:                              #@ all
        return len(lamps)                               #@ all
    best = 0
    for i in range(len(dark) - k - 1):
        best = max(best, dark[i + k + 1] - dark[i] - 1)  #@ gap
    return best                                         #@ end
`,
        js: `
function longestLit(lamps, k) {
  const dark = [-1];                                       //@ list
  lamps.forEach((x, i) => { if (x === 0) dark.push(i); }); //@ list
  dark.push(lamps.length);                                 //@ list
  if (dark.length - 2 <= k) return lamps.length;           //@ all
  let best = 0;
  for (let i = 0; i + k + 1 < dark.length; i++) {
    best = Math.max(best, dark[i + k + 1] - dark[i] - 1);  //@ gap
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int longestLit(int[] lamps, int k) {
    int n = lamps.length, size = 0;
    int[] dark = new int[n + 2];
    dark[size++] = -1;                                     //@ list
    for (int i = 0; i < n; i++) {
      if (lamps[i] == 0) dark[size++] = i;                 //@ list
    }
    dark[size++] = n;                                      //@ list
    if (size - 2 <= k) return n;                           //@ all
    int best = 0;
    for (int i = 0; i + k + 1 < size; i++) {
      best = Math.max(best, dark[i + k + 1] - dark[i] - 1);  //@ gap
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLit(const vector<int>& lamps, int k) {
  int n = lamps.size();
  vector<int> dark = {-1};                                 //@ list
  for (int i = 0; i < n; i++) {
    if (lamps[i] == 0) dark.push_back(i);                  //@ list
  }
  dark.push_back(n);                                       //@ list
  int size = dark.size(), best = 0;
  if (size - 2 <= k) return n;                             //@ all
  for (int i = 0; i + k + 1 < size; i++) {
    best = max(best, dark[i + k + 1] - dark[i] - 1);       //@ gap
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'at-most-k-zeros',
      name: 'A window with at most k zeros',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each lamp comes into the window once and leaves it at most once. Only the two ends, the count and the best length are stored.',
      idea: [
        'Turn the question around. Nobody has to choose lamps for repair: a stretch can shine completely if it has at most k dead lamps. So look for the longest stretch with at most k zeros.',
        'Let a window grow to the right and count the zeros in it. If there are more than k, take lamps off on the left until a zero has left. Then measure.',
      ],
      right: 'If a stretch has too many zeros, every longer one around it has too many as well. So a left end that was given up can never be good again for a later right end. After each repair of the count, the window is the longest good one that ends at `right`, and the best of these is the answer.',
      use: 'The usual choice. With another count it solves many tasks of the kind “the longest stretch with at most so many of something”.',
      views: { lamps: { type: 'row', label: 'lamps' } },
      *steps({ lamps, k }) {
        let left = 0, dead = 0, best = 0
        const draw = (at, say, right, tone) => ({ at, say, vars: { k, left, right, dead, best }, lamps: { cells: lamps, at: { left: Math.min(left, lamps.length - 1), right }, span: { window: [left, right] }, tone: { gone: span(0, left), ...tone } } })
        yield { at: 'start', say: `The window is empty. It may hold ${k ? `at most ${deadOf(k)}` : 'no dead lamp at all, because there is no bulb'}.`, vars: { k, left, dead, best }, lamps: { cells: lamps } }
        for (let right = 0; right < lamps.length; right++) {
          if (!lamps[right]) dead++
          if (dead > k) {
            yield draw(['take', 'dead'], `Place ${right} is dead. That makes ${dead} in the window, one more than there are bulbs.`, right, { pair: span(left, right).filter((i) => !lamps[i]), bad: [right] })
            while (dead > k) {
              const works = lamps[left] === 1
              if (!works) dead--
              left++
              yield { at: works ? 'drop' : ['drop', 'free'], say: works ? `Take place ${left - 1} off on the left. It works, so there ${dead === 1 ? 'is still 1 dead one' : `are still ${dead} dead ones`}.` : `Take place ${left - 1} off. It is a dead one, so its bulb is free again and ${dead ? `${dead} ${dead === 1 ? 'is' : 'are'} left` : 'none is left'}.`, vars: { k, left, right, dead, best }, lamps: { cells: lamps, at: { left: Math.min(left, lamps.length - 1), right }, span: { window: [left, right] }, tone: { gone: span(0, left - 1), bad: [left - 1] } } }
            }
            best = Math.max(best, right - left + 1)
            yield draw('best', left > right ? `The window is empty now. The best stays ${best}.` : `The window is good again, with ${lampsOf(right - left + 1)}. The best is ${best}.`, right, { pair: span(left, right + 1) })
            continue
          }
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          yield draw(lamps[right] ? ['take', 'best'] : ['take', 'dead', 'best'], `Place ${right} ${lamps[right] ? 'works' : `is dead and gets a bulb, ${dead} of ${k} used`}. The window has ${lampsOf(long)}${more ? ', the longest so far.' : `, the best stays ${best}.`}`, right, more ? { good: span(left, right + 1) } : { now: [right] })
        }
        yield { at: 'end', say: `The right end has passed the last lamp. The longest row has ${lampsOf(best)}.`, vars: { best }, lamps: { cells: lamps } }
        return best
      },
      code: {
        python: `
def longest_lit(lamps, k):
    left = dead = best = 0                       #@ start
    for right, lamp in enumerate(lamps):
        if lamp == 0:                            #@ take
            dead += 1                            #@ dead
        while dead > k:
            if lamps[left] == 0:                 #@ drop
                dead -= 1                        #@ free
            left += 1                            #@ drop
        best = max(best, right - left + 1)       #@ best
    return best                                  #@ end
`,
        js: `
function longestLit(lamps, k) {
  let left = 0, dead = 0, best = 0;              //@ start
  for (let right = 0; right < lamps.length; right++) {
    if (lamps[right] === 0) dead++;              //@ take dead
    while (dead > k) {
      if (lamps[left] === 0) dead--;             //@ drop free
      left++;                                    //@ drop
    }
    best = Math.max(best, right - left + 1);     //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestLit(int[] lamps, int k) {
    int left = 0, dead = 0, best = 0;            //@ start
    for (int right = 0; right < lamps.length; right++) {
      if (lamps[right] == 0) dead++;             //@ take dead
      while (dead > k) {
        if (lamps[left] == 0) dead--;            //@ drop free
        left++;                                  //@ drop
      }
      best = Math.max(best, right - left + 1);   //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLit(const vector<int>& lamps, int k) {
  int left = 0, dead = 0, best = 0;              //@ start
  for (int right = 0; right < (int)lamps.size(); right++) {
    if (lamps[right] == 0) dead++;               //@ take dead
    while (dead > k) {
      if (lamps[left] == 0) dead--;              //@ drop free
      left++;                                    //@ drop
    }
    best = max(best, right - left + 1);          //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Repairs the first k dead lamps',
      js: `
function longestLit(lamps, k) {
  let run = 0, best = 0;
  for (const lamp of lamps) {
    if (lamp === 1) run++;
    else if (k > 0) { k--; run++; }
    else run = 0;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Starts afresh when the bulbs are used up',
      js: `
function longestLit(lamps, k) {
  let run = 0, used = 0, best = 0;
  for (const lamp of lamps) {
    if (lamp === 0 && used === k) { run = 0; used = 0; if (k === 0) continue; }
    if (lamp === 0) used++;
    run++;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Counts only the lamps that worked before',
      js: `
function longestLit(lamps, k) {
  let left = 0, dead = 0, best = 0;
  for (let right = 0; right < lamps.length; right++) {
    if (lamps[right] === 0) dead++;
    while (dead > k) if (lamps[left++] === 0) dead--;
    best = Math.max(best, right - left + 1 - dead);
  }
  return best;
}
`,
    },
    {
      name: 'Measures only when every bulb is used',
      js: `
function longestLit(lamps, k) {
  let left = 0, dead = 0, best = 0;
  for (let right = 0; right < lamps.length; right++) {
    if (lamps[right] === 0) dead++;
    while (dead > k) if (lamps[left++] === 0) dead--;
    if (dead === k) best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the bulbs from the left', text: 'The first dead lamps are not always the best ones to repair. Bulbs can be taken back when the window moves on, so count them again when a dead lamp leaves on the left.', wrong: 'Repairs the first k dead lamps', shows: { lamps: [0, 0, 1, 1, 0, 1, 1], k: 1 } },
    { title: 'Emptying the window', text: 'When one dead lamp is too many, only the lamps up to the first dead one have to go. Whoever starts again from nothing loses the good part in between.', wrong: 'Starts afresh when the bulbs are used up', shows: { lamps: [0, 1, 1, 0, 1, 1], k: 1 } },
    { title: 'Leaving out the repaired lamps', text: 'A repaired lamp shines like the others and belongs to the row. The length is `right - left + 1`, without taking the zeros off.', wrong: 'Counts only the lamps that worked before', shows: { lamps: [1, 0, 1], k: 1 } },
    { title: 'Insisting on using all bulbs', text: 'At most k bulbs means that fewer are fine. If the path has fewer dead lamps than you have bulbs, the whole path is the answer.', wrong: 'Measures only when every bulb is used', shows: { lamps: [1, 1, 0], k: 2 } },
  ],
  questions: [
    { q: 'Why do I not have to say which zeros are flipped?', a: 'Because the stretch decides it: all zeros inside it are flipped, and none outside. That turns a question with many choices into one with two numbers, the left and the right end.' },
    { q: 'What if I may flip ones into zeros as well?', a: 'If the longest run of equal values is wanted, run the window twice: once with at most k zeros and once with at most k ones. The larger result is the answer.' },
    { q: 'Is there a version in which the window never shrinks?', a: 'Yes. Replace the inner loop by a single step: if there are too many zeros, move the left end by one. The window then keeps its best length and only grows when a longer good one is found. At the end its length is the answer.' },
    { q: 'What happens with k = 0?', a: 'Then it is the plain question for the longest run of ones. The window drops everything up to and including each zero, may become empty for a moment, and starts again behind it.' },
  ],
  related: ['longest-stretch-without-repeats', 'shortest-stretch-with-enough-sum'],
}
