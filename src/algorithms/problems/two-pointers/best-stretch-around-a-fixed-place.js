const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const PANELS = { type: 'row', label: 'power of each panel', bars: true }
// A chain as a frame over the bars: as wide as the chain, as high as its weakest panel
const chain = (panels, left, right, tone = 'now') => ({ chain: [left, right, tone, [0, Math.min(...panels.slice(left, right + 1))]] })
// Strongest at the cable, a little weaker with every panel on the way to the two ends
const hill = (n, box) => range(0, n).map((i) => 1000000 - 4 * Math.abs(i - box))

export default {
  rank: 3010,
  title: 'Best stretch around a fixed place',
  also: ['maximum score of a good subarray', 'largest minimum times length around k', 'best subarray that contains index k', 'smallest value times length'],
  level: 'hard',
  sections: ['arrays', 'greedy'],
  parts: { 'two-pointers': 'ends-of-a-stretch', arrays: 'all-stretches', greedy: 'best-first' },
  tags: ['two pointers', 'greedy', 'binary search'],
  topics: ['arrays'],
  about: 'A stretch is worth its length times its smallest value and has to contain one given place. Find the best one.',

  task: [
    'Solar panels lie in one row on a roof. `panels` says how much power each of them can give. The cable into the house starts at panel `box`, counted from 0.',
    'You connect panels that lie side by side to one chain, and the panel at the cable has to be part of it. In such a chain every panel gives only as much as the weakest one.',
    'So the power of a chain is its number of panels times its smallest value. Return the largest power a chain can have. One panel alone is a chain as well.',
  ],
  call: {
    name: 'bestChain',
    takes: {
      panels: { type: 'int[]', label: 'Power of each panel', min: 1, max: 1000000, least: 1, upTo: 200000, most: 9 },
      box: { type: 'int', label: 'Panel at the cable, from 0', min: 0, max: 199999 },
    },
    gives: 'long',
    valid: ({ panels, box }) => (box >= panels.length ? `There are ${panels.length} panels, so the one at the cable is at most ${panels.length - 1}.` : undefined),
  },
  examples: [
    { in: { panels: [3, 5, 6, 2, 7, 4, 6, 1], box: 4 }, out: 14, why: 'The cable starts at the 7. Without the 1 at the end, seven panels are in the chain. The weakest gives 2, and 7 · 2 = 14. The chain 7, 4, 6 gives only 3 · 4 = 12.' },
    { in: { panels: [8, 3, 4, 9], box: 0 }, out: 12, why: 'The cable starts at the first panel. Alone it gives 8, but all four together give 4 · 3 = 12.' },
    { in: { panels: [5, 1, 5, 5], box: 1 }, out: 4, why: 'The weakest panel lies at the cable, so every chain gives 1 for each panel, and the longest one is best. The last two would give 10, but they do not reach the cable.' },
  ],
  limits: [
    { is: '1 to 200,000 panels', so: 'With the cable in the middle there are 10 billion chains around it. Trying all of them is too slow.' },
    { is: 'Each panel gives 1 to 1,000,000', so: 'The answer can be 200,000,000,000 and needs 64 bits.' },
  ],
  hints: [
    'Begin with the panel at the cable alone. To make the chain longer you have to take the neighbour on the left or the one on the right. Does the order matter?',
    'Say the weakest panel shall give at least 4. Which chain of this kind is the best one, and where does it end on both sides?',
    'If one neighbour is stronger than the other, the weaker one can wait. Write down the power after every step, because it can fall and rise again.',
  ],
  asks: {
    views: { panels: PANELS },
    *steps({ panels, box }) {
      const draw = (say, span = {}, tone = {}) => ({ say, panels: { cells: panels, at: { box }, span, tone } })
      yield draw('Eight panels on a roof. The cable starts at place 4, counted from 0. That is the panel with 7.')
      yield draw('On its own it gives 7. The frame is as wide as the chain and as high as its weakest panel.', chain(panels, 4, 4))
      yield draw('Three panels in a chain, and the weakest gives 4. That makes 3 · 4 = 12.', chain(panels, 4, 6))
      yield draw('This one gives 2 · 5 = 10, but it does not count. The panel at the cable is not in it.', chain(panels, 1, 2, 'bad'))
      yield draw('Seven panels, the weakest gives 2: 7 · 2 = 14.', chain(panels, 0, 6, 'good'))
      yield draw('With the last panel all of them would give only 1, and 8 · 1 = 8. So return 14.', chain(panels, 0, 7, 'bad'))
    },
  },
  hidden: [
    { name: 'A single panel', in: { panels: [7], box: 0 }, breaks: 'Looking at a neighbour first. There is none, so the panel at the cable is the whole answer.' },
    { name: 'The cable at the first panel', in: { panels: [2, 3, 3, 3], box: 0 }, breaks: 'Stopping as soon as the chain reaches one end of the row. Here it stands there from the beginning.', catches: ['Stops at the first end of the row'] },
    { name: 'The cable at the last panel', in: { panels: [6, 5, 9, 4, 8], box: 4 }, breaks: 'Waiting for a neighbour on the right. There is none, and the chain has to take all four panels on the left to give 5 · 4 = 20.', catches: ['Stops at the first end of the row'] },
    { name: 'First worse, then much better', in: { panels: [4, 4, 4, 4, 9, 1], box: 4 }, breaks: 'Stopping when the next panel lowers the power. The first 4 makes 8 out of 9, but all four of them make 20.', catches: ['Stops when the power falls'] },
    { name: 'Strong panels on one side only', in: { panels: [1, 1, 1, 6, 5, 5, 4], box: 3 }, breaks: 'Growing to both sides in the same step. That takes a 1 into the chain at once, and the four strong panels give 16.', catches: ['Grows to both sides at once'] },
    { name: 'The best chain lies elsewhere', in: { panels: [9, 9, 9, 1, 2, 3], box: 5 }, breaks: 'Looking for the best chain of the whole row. The three 9s give 27, but the cable does not reach them without the 1.', catches: ['Forgets the cable'] },
    { name: 'The cable at a weak panel', in: { panels: [6, 2, 7, 5], box: 1 }, breaks: 'Keeping the panel at the cable out of the count because it is weak. It sets the limit: 4 · 2 = 8.', catches: ['Forgets the cable'] },
    { name: 'The cable at the strongest panel', in: { panels: [5, 6, 8, 6, 5], box: 2 }, breaks: 'Taking only panels that give at least as much as the one at the cable. That leaves 8, and the whole row gives 25.', catches: ['Nobody weaker than the panel at the cable'] },
    { name: 'All the same', in: { panels: [3, 3, 3, 3], box: 2 }, breaks: 'Waiting for a neighbour that is stronger than the other one. Equal panels have to be taken too, from either side.' },
    { name: 'Largest size, all at full power', size: 200000, make: (r, n) => ({ panels: Array(n).fill(1000000), box: n >> 1 }), want: ({ panels }) => panels.length * 1000000, breaks: 'A product in 32 bits. 200,000 panels with 1,000,000 each make 200 billion.', catches: ['every-chain', 'Multiplies in 32 bits'] },
    { name: 'Largest size, a hill around the cable', size: 200000, make: 'worst', breaks: 'Trying each left end with each right end. That makes 10 billion chains, and no panel here is a reason to stop early.', catches: ['every-chain', 'Multiplies in 32 bits'] },
    { name: 'Largest size, the cable at the far end', size: 200000, make: (r, n) => ({ panels: range(0, n).map((i) => 300000 + i + r.int(0, 300000)), box: n - 1 }), breaks: 'Code that wants a neighbour on both sides. The chain can only grow to the left here, 199,999 times.', catches: ['Stops at the first end of the row', 'Stops when the power falls', 'Multiplies in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying all pairs of ends. Large and small panels lie side by side here, so the power falls and rises again and again.', catches: ['every-chain', 'Grows to both sides at once'] },
  ],
  random: (r, n) => {
    if (n) return { panels: r.ints(n, 1, 1000000), box: (n >> 2) + r.int(0, n >> 1) }
    const k = r.int(1, 9)
    return { panels: r.ints(k, 1, r.pick([4, 9])), box: r.int(0, k - 1) }
  },
  worst: (n) => ({ panels: hill(n, n >> 1), box: n >> 1 }),

  approaches: [
    {
      id: 'every-chain',
      name: 'Try every chain around the cable',
      time: 'O(n²)', space: 'O(1)',
      cost: 'With the cable in the middle there are n / 2 left ends and n / 2 right ends. That makes n² / 4 chains, and the weakest panel is carried along.',
      idea: [
        'A chain has a left end at the cable or before it, and a right end at the cable or behind it. Choose the left end first. Then let the right end move on panel by panel.',
        'Keep the smallest value of the chain in `weakest`. So each further panel costs only one comparison and one product.',
      ],
      right: 'Every chain that contains the panel at the cable has exactly one left and one right end of this kind. All pairs of ends come up, and each chain is measured with its true smallest value.',
      use: 'For some thousand panels, and to check the quick ways.',
      views: { panels: PANELS, worth: { type: 'row', label: 'power when the chain ends here', index: false } },
      *steps({ panels, box }) {
        const n = panels.length
        let best = 0, from = box, to = box
        yield { at: 'begin', say: 'Choose where the chain begins, then let it grow to the right.', vars: { best }, panels: { cells: panels, at: { box } }, worth: { cells: panels.map(() => '') } }
        for (let left = box; left >= 0; left--) {
          const ends = range(box, n), worth = ends.map((right) => (right - left + 1) * Math.min(...panels.slice(left, right + 1))), top = Math.max(...worth), right = ends[worth.indexOf(top)], better = top > best
          if (better) { best = top; from = left; to = right }
          yield { at: ['try', ...(better ? ['best'] : [])], say: `From the ${panels[left]} at place ${left}: ${worth.length > 1 ? `the chains give ${list(worth)}.` : `the only chain gives ${top}.`} ${better ? `${top} is the best so far.` : `The best stays ${best}.`}`, vars: { left, right, best }, panels: { cells: panels, at: { box }, span: chain(panels, left, right, better ? 'good' : 'now'), tone: { now: [left] } }, worth: { cells: panels.map((_, i) => (i < box ? '' : worth[i - box])), tone: { [better ? 'good' : 'kept']: [right] } } }
        }
        yield { at: 'end', say: `All chains around the cable are tried. The best power is ${best}.`, vars: { best }, panels: { cells: panels, at: { box }, span: chain(panels, from, to, 'good') }, worth: { cells: panels.map(() => '') } }
        return best
      },
      code: {
        python: `
def best_chain(panels, box):
    best, lowest = 0, panels[box]                           #@ begin
    for left in range(box, -1, -1):
        lowest = min(lowest, panels[left])
        weakest = lowest                                    #@ try
        for right in range(box, len(panels)):
            weakest = min(weakest, panels[right])           #@ try
            power = weakest * (right - left + 1)            #@ try
            if power > best:
                best = power                                #@ best
    return best                                             #@ end
`,
        js: `
function bestChain(panels, box) {
  let best = 0, lowest = panels[box];                       //@ begin
  for (let left = box; left >= 0; left--) {
    if (panels[left] < lowest) lowest = panels[left];
    let weakest = lowest;                                   //@ try
    for (let right = box; right < panels.length; right++) {
      if (panels[right] < weakest) weakest = panels[right]; //@ try
      const power = weakest * (right - left + 1);           //@ try
      if (power > best) best = power;                       //@ best
    }
  }
  return best;                                              //@ end
}
`,
        java: `
class Solution {
  static long bestChain(int[] panels, int box) {
    long best = 0;                                          //@ begin
    int lowest = panels[box];                               //@ begin
    for (int left = box; left >= 0; left--) {
      lowest = Math.min(lowest, panels[left]);
      int weakest = lowest;                                 //@ try
      for (int right = box; right < panels.length; right++) {
        weakest = Math.min(weakest, panels[right]);         //@ try
        long power = (long) weakest * (right - left + 1);   //@ try
        if (power > best) best = power;                     //@ best
      }
    }
    return best;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestChain(const vector<int>& panels, int box) {
  long long best = 0;                                       //@ begin
  int lowest = panels[box];                                 //@ begin
  for (int left = box; left >= 0; left--) {
    lowest = min(lowest, panels[left]);
    int weakest = lowest;                                   //@ try
    for (int right = box; right < (int) panels.size(); right++) {
      weakest = min(weakest, panels[right]);                //@ try
      long long power = (long long) weakest * (right - left + 1);  //@ try
      if (power > best) best = power;                       //@ best
    }
  }
  return best;                                              //@ end
}
`,
      },
    },
    {
      id: 'how-far-at-this-strength',
      name: 'For each strength, search how far it reaches',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk writes down the falling values on both sides. Then there are two binary searches for each panel, about 18 looks each for 200,000 panels.',
      idea: [
        'Go from the cable to one end and write at each place the weakest panel you have passed. A chain that reaches this place gives at most that much per panel. Do the same towards the other end.',
        'These numbers only fall on the way from the cable to the ends. So for each strength you can search on both sides how far a chain of at least this strength reaches. Everything up to there comes for free.',
        'Only strengths that stand in this list have to be tried, one for each place.',
      ],
      right: 'Take the best chain and its weakest panel. At one of its two ends the list shows exactly this value, because the weakest panel is passed on the way there. When that place has its turn, the search finds the widest chain of this strength. It contains the best chain, so it is at least as long and gives at least as much. And no measured chain is rated too high, because none has a weaker panel than the value it is measured with.',
      use: 'When many strengths are asked for with the same cable. The list is made once, and each question is two searches.',
      views: { panels: PANELS, falls: { type: 'row', label: 'weakest panel on the way from the cable' } },
      *steps({ panels, box }) {
        const n = panels.length, falls = [...panels]
        for (let i = box - 1; i >= 0; i--) falls[i] = Math.min(falls[i], falls[i + 1])
        for (let i = box + 1; i < n; i++) falls[i] = Math.min(falls[i], falls[i - 1])
        let best = 0, from = box, to = box
        yield { at: 'fall', say: 'From the cable to both ends, note the weakest panel on the way. These numbers only fall. Places are counted from 0.', vars: { best }, panels: { cells: panels, at: { box } }, falls: { cells: falls, at: { box } } }
        for (let i = 0, last; i < n; i = last + 1) {
          last = i
          while (falls[last + 1] === falls[i]) last++
          const level = falls[i], who = last > i ? `Places ${i} ${last === i + 1 ? 'and' : 'to'} ${last} say` : `Place ${i} says`, left = falls.findIndex((x) => x >= level), right = falls.findLastIndex((x) => x >= level), worth = level * (right - left + 1), better = worth > best
          if (better) { best = worth; from = left; to = right }
          yield { at: ['search', 'measure'], say: `${who} ${level}. Panels with at least ${level} reach from ${left} to ${right}: ${right - left + 1} · ${level} = ${worth}. ${better ? 'That is the best so far.' : `The best stays ${best}.`}`, vars: { level, best }, panels: { cells: panels, at: { box }, span: chain(panels, left, right, better ? 'good' : 'now') }, falls: { cells: falls, at: { left, right }, tone: { now: range(i, last + 1), pair: range(left, right + 1).filter((k) => k < i || k > last) } } }
        }
        yield { at: 'end', say: `Each strength was tried with its widest chain. The best power is ${best}.`, vars: { best }, panels: { cells: panels, at: { box }, span: chain(panels, from, to, 'good') }, falls: { cells: falls } }
        return best
      },
      code: {
        python: `
from bisect import bisect_left


def best_chain(panels, box):
    n, falls = len(panels), panels[:]                       #@ fall
    for i in range(box - 1, -1, -1):
        falls[i] = min(falls[i], falls[i + 1])              #@ fall
    for i in range(box + 1, n):
        falls[i] = min(falls[i], falls[i - 1])              #@ fall
    mirror = falls[::-1]
    best = 0
    for level in falls:
        left = bisect_left(falls, level, 0, box)            #@ search
        right = n - 1 - bisect_left(mirror, level, 0, n - 1 - box)  #@ search
        best = max(best, level * (right - left + 1))        #@ measure
    return best                                             #@ end
`,
        js: `
function bestChain(panels, box) {
  const n = panels.length, falls = [...panels];             //@ fall
  for (let i = box - 1; i >= 0; i--) {
    falls[i] = Math.min(falls[i], falls[i + 1]);            //@ fall
  }
  for (let i = box + 1; i < n; i++) {
    falls[i] = Math.min(falls[i], falls[i - 1]);            //@ fall
  }
  let best = 0;
  for (const level of falls) {
    const left = reach(falls, level, box, 0);               //@ search
    const right = reach(falls, level, box, n - 1);          //@ search
    best = Math.max(best, level * (right - left + 1));      //@ measure
  }
  return best;                                              //@ end
}

// The place nearest to the end that still has at least this level
function reach(falls, level, box, end) {
  let good = box, far = end;
  while (good !== far) {
    const middle = far > good ? (good + far + 1) >> 1 : (good + far) >> 1;
    if (falls[middle] >= level) good = middle;
    else far = far > good ? middle - 1 : middle + 1;
  }
  return good;
}
`,
        java: `
class Solution {
  static long bestChain(int[] panels, int box) {
    int n = panels.length;                                  //@ fall
    int[] falls = panels.clone();                           //@ fall
    for (int i = box - 1; i >= 0; i--) {
      falls[i] = Math.min(falls[i], falls[i + 1]);          //@ fall
    }
    for (int i = box + 1; i < n; i++) {
      falls[i] = Math.min(falls[i], falls[i - 1]);          //@ fall
    }
    long best = 0;
    for (int level : falls) {
      int left = reach(falls, level, box, 0);               //@ search
      int right = reach(falls, level, box, n - 1);          //@ search
      best = Math.max(best, (long) level * (right - left + 1));  //@ measure
    }
    return best;                                            //@ end
  }

  // The place nearest to the end that still has at least this level
  static int reach(int[] falls, int level, int box, int end) {
    int good = box, far = end;
    while (good != far) {
      int middle = far > good ? (good + far + 1) / 2 : (good + far) / 2;
      if (falls[middle] >= level) good = middle;
      else far = far > good ? middle - 1 : middle + 1;
    }
    return good;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

// The place nearest to the end that still has at least this level
int reach(const vector<int>& falls, int level, int box, int end) {
  int good = box, far = end;
  while (good != far) {
    int middle = far > good ? (good + far + 1) / 2 : (good + far) / 2;
    if (falls[middle] >= level) good = middle;
    else far = far > good ? middle - 1 : middle + 1;
  }
  return good;
}

long long bestChain(const vector<int>& panels, int box) {
  const int n = panels.size();                              //@ fall
  vector<int> falls = panels;                               //@ fall
  for (int i = box - 1; i >= 0; i--) {
    falls[i] = min(falls[i], falls[i + 1]);                 //@ fall
  }
  for (int i = box + 1; i < n; i++) {
    falls[i] = min(falls[i], falls[i - 1]);                 //@ fall
  }
  long long best = 0;
  for (int level : falls) {
    int left = reach(falls, level, box, 0);                 //@ search
    int right = reach(falls, level, box, n - 1);            //@ search
    best = max(best, (long long) level * (right - left + 1));  //@ measure
  }
  return best;                                              //@ end
}
`,
      },
    },
    {
      id: 'grow-to-the-stronger-side',
      name: 'Always take the stronger neighbour',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each step takes one panel into the chain and never gives one back. So there are n − 1 steps with two comparisons each.',
      idea: [
        'Begin with the panel at the cable alone. In each step look at the two neighbours of the chain and take the stronger one. If the row has ended on one side, take the other one.',
        'Write down the power after every step and keep the largest. Do not stop when it falls: a weak panel can open the way to many others.',
        'At the end all panels are in the chain. Of all chains around the cable you have looked at only n, and the best one is among them.',
      ],
      right: 'Take the best chain and call its weakest value w. The walk begins inside it. As long as some panel of it is missing, one of the two neighbours belongs to it and gives at least w. So the stronger neighbour gives at least w, and the walk takes no panel below w before the whole best chain is in. At that moment the walk has at least as many panels, and none below w. So its power is at least as large.',
      use: 'The usual choice when one place is given. Without it you need the largest rectangle under bars, and for that a stack.',
      views: { panels: PANELS },
      *steps({ panels, box }) {
        const n = panels.length
        let left = box, right = box, weakest = panels[box], best = weakest, from = box, to = box
        yield { at: 'begin', say: `The chain begins with the panel at the cable. Alone it gives ${best}.`, vars: { weakest, best }, panels: { cells: panels, at: { left, right }, span: chain(panels, left, right, 'good') } }
        while (left > 0 || right < n - 1) {
          const before = left > 0 ? panels[left - 1] : 0, behind = right < n - 1 ? panels[right + 1] : 0, toLeft = before > behind, next = toLeft ? before : behind, old = weakest
          if (toLeft) left--
          else right++
          weakest = Math.min(weakest, next)
          const power = weakest * (right - left + 1), better = power > best, size = right - left + 1
          if (better) { best = power; from = left; to = right }
          const sides = !before ? 'The row has ended on the left.' : !behind ? 'The row has ended on the right.' : `${before} on the left, ${behind} on the right.`
          const why = next < old ? `${before && behind ? 'Both are' : `The ${next} is`} weaker than ${old}, so now each panel gives ${next}:` : `The ${next} costs nothing:`
          yield { at: ['look', toLeft ? 'goLeft' : 'goRight', 'measure'], say: `${sides} ${why} ${size} · ${weakest} = ${power}${better ? ', the best so far.' : '.'}`, vars: { weakest, best }, panels: { cells: panels, at: { left, right }, span: chain(panels, left, right, better ? 'good' : 'now'), tone: { now: [toLeft ? left : right] } } }
        }
        yield { at: 'end', say: `All panels are in the chain. The best power on the way was ${best}.`, vars: { best }, panels: { cells: panels, at: { box }, span: chain(panels, from, to, 'good'), tone: {} } }
        return best
      },
      code: {
        python: `
def best_chain(panels, box):
    left = right = box                                      #@ begin
    weakest = best = panels[box]                            #@ begin
    last = len(panels) - 1                                  #@ begin
    while left > 0 or right < last:
        before = panels[left - 1] if left > 0 else 0        #@ look
        behind = panels[right + 1] if right < last else 0   #@ look
        if before > behind:
            left -= 1                                       #@ goLeft
            weakest = min(weakest, before)                  #@ goLeft
        else:
            right += 1                                      #@ goRight
            weakest = min(weakest, behind)                  #@ goRight
        best = max(best, weakest * (right - left + 1))      #@ measure
    return best                                             #@ end
`,
        js: `
function bestChain(panels, box) {
  let left = box, right = box;                              //@ begin
  let weakest = panels[box], best = weakest;                //@ begin
  const last = panels.length - 1;                           //@ begin
  while (left > 0 || right < last) {
    const before = left > 0 ? panels[left - 1] : 0;         //@ look
    const behind = right < last ? panels[right + 1] : 0;    //@ look
    if (before > behind) {
      left--;                                               //@ goLeft
      weakest = Math.min(weakest, before);                  //@ goLeft
    } else {
      right++;                                              //@ goRight
      weakest = Math.min(weakest, behind);                  //@ goRight
    }
    best = Math.max(best, weakest * (right - left + 1));    //@ measure
  }
  return best;                                              //@ end
}
`,
        java: `
class Solution {
  static long bestChain(int[] panels, int box) {
    int left = box, right = box, weakest = panels[box];     //@ begin
    long best = weakest;                                    //@ begin
    int last = panels.length - 1;                           //@ begin
    while (left > 0 || right < last) {
      int before = left > 0 ? panels[left - 1] : 0;         //@ look
      int behind = right < last ? panels[right + 1] : 0;    //@ look
      if (before > behind) {
        left--;                                             //@ goLeft
        weakest = Math.min(weakest, before);                //@ goLeft
      } else {
        right++;                                            //@ goRight
        weakest = Math.min(weakest, behind);                //@ goRight
      }
      best = Math.max(best, (long) weakest * (right - left + 1));  //@ measure
    }
    return best;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestChain(const vector<int>& panels, int box) {
  int left = box, right = box, weakest = panels[box];       //@ begin
  long long best = weakest;                                 //@ begin
  const int last = (int) panels.size() - 1;                 //@ begin
  while (left > 0 || right < last) {
    int before = left > 0 ? panels[left - 1] : 0;           //@ look
    int behind = right < last ? panels[right + 1] : 0;      //@ look
    if (before > behind) {
      left--;                                               //@ goLeft
      weakest = min(weakest, before);                       //@ goLeft
    } else {
      right++;                                              //@ goRight
      weakest = min(weakest, behind);                       //@ goRight
    }
    best = max(best, (long long) weakest * (right - left + 1));  //@ measure
  }
  return best;                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stops when the power falls',
      js: `
function bestChain(panels, box) {
  let left = box, right = box, weakest = panels[box], best = weakest;
  while (left > 0 || right < panels.length - 1) {
    const before = left > 0 ? panels[left - 1] : 0;
    const behind = right < panels.length - 1 ? panels[right + 1] : 0;
    weakest = Math.min(weakest, Math.max(before, behind));
    const power = weakest * (right - left + 2);
    if (power < best) break;
    best = power;
    if (before > behind) left--;
    else right++;
  }
  return best;
}
`,
    },
    {
      name: 'Grows to both sides at once',
      js: `
function bestChain(panels, box) {
  let left = box, right = box, weakest = panels[box], best = weakest;
  while (left > 0 || right < panels.length - 1) {
    if (left > 0) weakest = Math.min(weakest, panels[--left]);
    if (right < panels.length - 1) weakest = Math.min(weakest, panels[++right]);
    best = Math.max(best, weakest * (right - left + 1));
  }
  return best;
}
`,
    },
    {
      name: 'Stops at the first end of the row',
      js: `
function bestChain(panels, box) {
  let left = box, right = box, weakest = panels[box], best = weakest;
  while (left > 0 && right < panels.length - 1) {
    if (panels[left - 1] > panels[right + 1]) weakest = Math.min(weakest, panels[--left]);
    else weakest = Math.min(weakest, panels[++right]);
    best = Math.max(best, weakest * (right - left + 1));
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the cable',
      js: `
function bestChain(panels, box) {
  const waiting = [];
  let best = 0;
  for (let i = 0; i <= panels.length; i++) {
    const power = i < panels.length ? panels[i] : 0;
    while (waiting.length && panels[waiting[waiting.length - 1]] >= power) {
      const low = panels[waiting.pop()];
      const before = waiting.length ? waiting[waiting.length - 1] : -1;
      best = Math.max(best, low * (i - before - 1));
    }
    waiting.push(i);
  }
  return best;
}
`,
    },
    {
      name: 'Nobody weaker than the panel at the cable',
      js: `
function bestChain(panels, box) {
  let left = box, right = box;
  while (left > 0 && panels[left - 1] >= panels[box]) left--;
  while (right < panels.length - 1 && panels[right + 1] >= panels[box]) right++;
  return panels[box] * (right - left + 1);
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function bestChain(panels, box) {
  let left = box, right = box, weakest = panels[box], best = weakest;
  while (left > 0 || right < panels.length - 1) {
    const before = left > 0 ? panels[left - 1] : 0;
    const behind = right < panels.length - 1 ? panels[right + 1] : 0;
    if (before > behind) left--;
    else right++;
    weakest = Math.min(weakest, Math.max(before, behind));
    best = Math.max(best, Math.imul(weakest, right - left + 1));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when it gets worse', text: 'One weak panel lowers the power of the whole chain at once, but behind it there may be many that are no weaker. So the power falls and rises again. Let the chain grow until it has all panels, and remember the best value.', wrong: 'Stops when the power falls', shows: { panels: [4, 4, 4, 9], box: 3 } },
    { title: 'One step to both sides at a time', text: 'The chain need not lie evenly around the cable. If both sides grow together, a weak panel on one side comes in long before the strong ones on the other side are used up.', wrong: 'Grows to both sides at once', shows: { panels: [1, 7, 6, 6], box: 1 } },
    { title: 'The row ends on one side', text: 'The loop has to go on as long as there is a panel on either side. Treat the missing neighbour as 0, and the other one is taken without any special case.', wrong: 'Stops at the first end of the row', shows: { panels: [5, 5, 5], box: 0 } },
    { title: 'The product runs over', text: 'In Java and C++ `weakest * (right - left + 1)` is worked out in 32 bits if both parts are an `int`, even when the result goes into a `long`. Make one of them 64 bits wide before you multiply.' },
  ],
  questions: [
    { q: 'Which side is right when both neighbours are equally strong?', a: 'Either. Every chain that takes one of them without loss can take the other one too, so both are in before anything weaker comes. Only the order in which they come in differs.' },
    { q: 'Why is it enough to look at n chains out of so many?', a: 'For each strength there is one chain that cannot be beaten: the widest one in which no panel is weaker. The walk goes down from strength to strength and has exactly this chain in its hands each time before it takes a weaker panel.' },
    { q: 'What if no place is given?', a: 'Then you look for the largest rectangle under a row of bars. The walk from one place does not help there, because you would have to try every start. A stack of rising bars finds it in one pass.' },
    { q: 'Could the task ask for the smallest value times the sum?', a: 'Yes, and the same walk works as long as no value is negative. The argument only needs that a longer chain with the same weakest panel is worth at least as much. Carry the sum along in place of the number of panels.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'two-walls-that-hold-the-most-water', 'rain-that-stays-between-the-bars', 'largest-sum-of-a-stretch', 'four-pieces-as-even-as-possible'],
}
