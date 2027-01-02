const range = (a, b = null) => (b === null ? range(0, a) : Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i))
const list = (xs, word = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`)
const wrongPlaces = (reels) => range(reels.length).filter((i) => reels[i] !== i)
const bits = (x, width) => x.toString(2).padStart(width, '0')
const widthOf = (n) => Math.max(1, (n - 1).toString(2).length)
// All reels in a circle, and a line between two that the comb can change
function circle(n) {
  const turn = (i) => (2 * Math.PI * i) / n - Math.PI / 2, wide = Math.max(1.4, n / 4.6)
  return { nodes: range(n).map(String), pos: range(n).map((i) => [(1 + Math.cos(turn(i))) * wide, (1 + Math.sin(turn(i))) * wide]) }
}
function shuffled(r, n, places) {
  const reels = range(n), mixed = r.shuffle(places)
  places.forEach((p, i) => { reels[p] = mixed[i] })
  return { reels }
}
function swapped(n, a, b) {
  const reels = range(n)
  if (a !== b) [reels[a], reels[b]] = [reels[b], reels[a]]
  return { reels }
}
const highest = (n) => 2 ** Math.floor(Math.log2(Math.max(1, n - 1)))

export default {
  rank: 27011,
  title: 'A robot that only swaps matching film reels',
  known: ['Bitwise AND', 'Permutation'],
  also: ['sort by switching with a mask', 'maximum k to sort a permutation', 'swap only if the and is exactly k', 'largest mask to sort the list'],
  level: 'medium',
  sections: ['sorting', 'graph-search'],
  parts: { bits: 'bit-basics', sorting: 'swaps-and-flips', 'graph-search': 'union-find' },
  tags: ['bit tricks', 'union-find', 'sorting'],
  topics: ['sorting', 'dsu'],
  about: 'A robot can swap two reels only if they have exactly the notches of its comb in common. Find the best comb for the job.',

  task: [
    'In a film archive stand n reels with the numbers 0 to n − 1, one in each place. Places are counted from 0, and reel i belongs in place i. Each reel has its number cut into the rim in base two, with a notch for every one.',
    'A robot puts them in order. It wears a comb with a number `x`, and with it the robot can only do one thing: swap two reels anywhere in the row whose common notches are exactly those of the comb. So for the reels a and b, `a AND b` has to be exactly `x`. It may do this as often as it likes, but the comb stays the same for the whole job.',
    'You get the list `reels`: which reel stands in place 0, in place 1 and so on. Return the largest `x` with which the robot can put all reels in order. If they are in order already, return 0.',
  ],
  call: {
    name: 'bestComb',
    takes: { reels: { type: 'int[]', label: 'Reels', length: [1, 200000], min: 0, max: 199999, most: 8 } },
    gives: 'int',
    valid: ({ reels }) => {
      const seen = new Set(reels)
      return seen.size === reels.length && reels.every((x) => x < reels.length) ? undefined : `Reels: each number from 0 to ${reels.length - 1} comes exactly once.`
    },
  },
  examples: [
    { in: { reels: [0, 1, 2, 7, 4, 3, 6, 5] }, out: 1, why: 'Reels 7, 3 and 5 stand wrong. With comb 1 the robot swaps 3 and 5. Then it needs reel 1 as a helper for 7 and 3, because 7 AND 3 is 3 and not 1.' },
    { in: { reels: [0, 1, 2, 3, 4, 7, 6, 5] }, out: 5, why: '7 AND 5 = 5, so with this comb a single swap is enough.' },
    { in: { reels: [1, 0, 2] }, out: 0, why: 'Reel 0 has no notches at all. Only a comb without teeth can move it.' },
  ],
  limits: [
    { is: '1 to 200,000 reels', so: 'There are up to 20 billion pairs. They cannot even be looked at for a single comb.' },
    { is: 'Each number from 0 to n − 1 comes once', met: () => true, so: 'So for every comb smaller than n there is a reel with exactly this number. That is more useful than it looks.' },
  ],
  hints: [
    'Take one reel that stands in a wrong place. The robot has to touch it at least once. What does that say about the notches of the comb?',
    'So the comb may have only notches that all wrongly placed reels have in common. Take all of them: is there a reel that matches every one of these?',
    'With one helper reel that may be swapped with each of the others, every order can be reached.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'reel in each place' } },
    *steps() {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, tone } })
      yield draw('Reels 7, 3 and 5 stand in the places 3, 5 and 7. All others are right.', [0, 1, 2, 7, 4, 3, 6, 5], { bad: [3, 5, 7] })
      yield draw('Comb 5 could swap 7 and 5. But then 5 and 3 are left, and 5 AND 3 = 1. This comb gets stuck.', [0, 1, 2, 5, 4, 3, 6, 7], { good: [7], bad: [3, 5] })
      yield draw('Comb 1: 3 AND 5 = 1, so these two may be swapped. Reel 5 is right now.', [0, 1, 2, 7, 4, 5, 6, 3], { good: [5], now: [7] })
      yield draw('7 AND 3 = 3, and that is not exactly 1. But 7 AND 1 = 1, so reel 1 helps: swap it with 7.', [0, 7, 2, 1, 4, 5, 6, 3], { now: [1, 3] })
      yield draw('1 AND 3 = 1: swap them, and 3 is right.', [0, 7, 2, 3, 4, 5, 6, 1], { now: [7], good: [3] })
      yield draw('7 AND 1 once more, and everything is in order. No larger comb can do it, so return 1.', range(8), { good: range(8) })
    },
  },
  hidden: [
    { name: 'A single reel', in: { reels: [0] }, breaks: 'Returning the number the AND began with. Nothing stands wrong, so nothing was ever added to it.', catches: ['Returns the start value for a sorted row'] },
    { name: 'Six reels in order', in: { reels: [0, 1, 2, 3, 4, 5] }, breaks: 'The same for a longer row. The task asks for 0 here, not for the largest comb there is.', catches: ['Returns the start value for a sorted row'] },
    { name: 'The helper is in its place', in: { reels: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14, 12, 11, 13] }, breaks: 'Using only reels that stand wrong. 14, 11 and 13 share nothing but the 8, and reel 8 has to leave its place for a while.', catches: ['Takes the largest AND of two wrong reels'] },
    { name: 'The helper stands wrong itself', in: { reels: [0, 1, 2, 3, 7, 4, 5, 6] }, breaks: 'Looking for the helper among the right ones only. Reel 4 is one of the four that have to move.', catches: ['Takes the largest AND of two wrong reels'] },
    { name: 'Reel 0 has to move', in: { reels: [6, 1, 2, 3, 4, 5, 0] }, breaks: 'Leaving out the zero because it has no notches. It stands wrong, and only the comb 0 can take it.', catches: ['Leaves out reel 0'] },
    { name: 'Wrong in place 0 as well', in: { reels: [3, 1, 0, 2] }, breaks: 'Leaving out the zero twice, as a reel and as a place. Then only reel 2 is left, and the answer seems to be 2.', catches: ['Leaves out reel 0'] },
    { name: 'The last two', in: { reels: [0, 1, 2, 3, 4, 6, 5] }, breaks: 'Taking the AND of all reels. Those that stand right need not be moved and have no say.', catches: ['Takes the AND of all reels'] },
    { name: 'Right ones in between', in: { reels: [0, 1, 2, 7, 4, 5, 3, 6] }, breaks: 'Stopping at the first reel that is right again. Behind it stand two more wrong ones.', catches: ['Stops at the next right reel', 'Begins with the number of reels'] },
    { name: 'A pair and a ring of three', in: { reels: [0, 5, 2, 7, 4, 9, 6, 3, 8, 1] }, breaks: 'Looking only at reels that have changed places with each other. 3 and 7 have, but 1, 5 and 9 go round in a ring, and they have to move too.', catches: ['Takes the largest AND of two wrong reels', 'Stops at the next right reel'] },
    { name: 'Three hundred reels', size: 300, make: (r, n) => shuffled(r, n, range(n).filter((x) => (x & 6) === 6)), breaks: 'Finding only one common notch. The wrong reels share two of them, worth 4 and 2, and they stand all over the row.', catches: ['Takes the largest AND of two wrong reels', 'Stops at the next right reel', 'Takes the AND of all reels'] },
    { name: 'Largest size, the upper part mixed', size: 200000, make: (r, n) => shuffled(r, n, range(highest(n), n)), breaks: 'Trying one comb after the other. About 69,000 of them are larger than the right one, and each needs a look at billions of pairs.', catches: ['try-every-comb', 'Takes the AND of all reels', 'Takes the largest AND of two wrong reels'] },
    { name: 'Largest size, only two are wrong', size: 200000, make: (r, n) => swapped(n, highest(n) - 1, (highest(n) >> 1) - 1), breaks: 'Going on from the nearest wrong reel. The two stand 65,536 places apart, and everything between them is right.', catches: ['try-every-comb', 'Stops at the next right reel', 'Begins with the number of reels'] },
    { name: 'Largest size, all mixed', size: 200000, make: (r, n) => shuffled(r, n, range(n)), breaks: 'Anything that looks at pairs. Here the answer is 0, so every single comb above it fails.', catches: ['try-every-comb', 'Takes the largest AND of two wrong reels'] },
  ],
  random: (r, n = r.int(1, 8)) => shuffled(r, n, range(n).filter(() => r.int(0, 2) > 0)),
  worst: (n) => ({ reels: range(n).reverse() }),

  approaches: [
    {
      id: 'try-every-comb',
      name: 'Try every comb, the largest first',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n combs, and for each one all pairs of reels are looked at. For 1,000 reels that is already more than 100 million pairs, and for 200,000 even the first comb takes too long.',
      idea: [
        'For one comb, draw a line between two reels if they may be swapped. Reels that are connected by lines, also over several others, form a group.',
        'Inside a group any order can be reached, and no reel ever gets a place that belongs to another group. So the comb is good if each reel is in the same group as the one whose place it stands in.',
        'Go through the combs from the largest down and keep the groups with union-find. The first good one is the answer.',
      ],
      right: 'A swap only ever exchanges two reels of one group, so the places that a group holds stay the same for ever. If one of them belongs to a reel of another group, that place will never be right. If not, the group can sort itself: take a reel at the edge of the group, bring it home over the lines, and go on with the others.',
      use: 'To check a better idea on small rows. The groups are also right for any other rule about who may be swapped with whom.',
      views: { row: { type: 'row', label: 'reel in each place' }, pairs: { type: 'graph', label: 'a line: this comb may swap them' } },
      *steps({ reels }) {
        const n = reels.length, shape = circle(n), bad = wrongPlaces(reels), width = widthOf(n)
        if (!bad.length) {
          yield { at: 'sorted', say: 'All reels stand right already, so the answer is 0.', vars: {}, row: { cells: reels, tone: { good: range(n) } }, pairs: { ...shape, edges: [] } }
          return 0
        }
        yield { at: 'sorted', say: `${bad.length} reels stand in a wrong place: ${list(bad.map((p) => reels[p]))}. Try the combs from ${n - 1} downwards.`, vars: {}, row: { cells: reels, tone: { bad } }, pairs: { ...shape, edges: [] } }
        for (let x = n - 1; x > 0; x--) {
          const group = range(n), find = (a) => (group[a] === a ? a : find(group[a])), edges = []
          for (let a = x; a < n; a++) for (let b = a + 1; b < n; b++) if ((a & b) === x) { edges.push([a, b]); group[find(a)] = find(b) }
          const stuck = bad.find((p) => find(reels[p]) !== find(p)), tone = { now: [x] }
          if (stuck === undefined) {
            yield { at: ['join', 'fits'], say: `Comb ${x}, in base two ${bits(x, width)}: each wrong reel is connected with the one whose place it has. This works, so return ${x}.`, vars: { x }, row: { cells: reels, tone: { good: bad } }, pairs: { ...shape, edges, tone: { good: bad } } }
            return x
          }
          yield { at: edges.length ? ['join', 'check'] : 'check', say: `Comb ${x}, in base two ${bits(x, width)}: ${edges.length ? `${edges.length === 1 ? 'one pair' : `${edges.length} pairs`} may be swapped` : 'no pair may be swapped'}. Reel ${reels[stuck]} stands in place ${stuck}, but ${reels[stuck]} and ${stuck} are not connected.`, vars: { x }, row: { cells: reels, tone: { bad: [stuck] } }, pairs: { ...shape, edges, tone: { ...tone, bad: [reels[stuck], stuck] } } }
        }
        yield { at: 'zero', say: 'Only the comb without teeth is left. Reel 0 has nothing in common with any other, so it can help them all. Return 0.', vars: {}, row: { cells: reels }, pairs: { ...shape, edges: range(1, n).map((b) => [0, b]), tone: { good: [0] } } }
        return 0
      },
      code: {
        python: `
def best_comb(reels):
    n = len(reels)
    if all(reel == place for place, reel in enumerate(reels)):  #@ sorted
        return 0                                 #@ sorted
    for x in range(n - 1, 0, -1):
        group = list(range(n))

        def find(a):
            while group[a] != a:
                group[a] = group[group[a]]
                a = group[a]
            return a

        for a in range(x, n):
            for b in range(a + 1, n):
                if a & b == x:
                    group[find(a)] = find(b)     #@ join
        if all(find(reel) == find(place) for place, reel in enumerate(reels)):  #@ check
            return x                             #@ fits
    return 0                                     #@ zero
`,
        js: `
function bestComb(reels) {
  const n = reels.length;
  if (reels.every((reel, place) => reel === place)) return 0;  //@ sorted
  for (let x = n - 1; x > 0; x--) {
    const group = reels.map((_, i) => i);
    const find = (a) => {
      while (group[a] !== a) a = group[a] = group[group[a]];
      return a;
    };
    for (let a = x; a < n; a++) {
      for (let b = a + 1; b < n; b++) {
        if ((a & b) === x) group[find(a)] = find(b);  //@ join
      }
    }
    if (reels.every((reel, place) => find(reel) === find(place))) {  //@ check
      return x;                                  //@ fits
    }
  }
  return 0;                                      //@ zero
}
`,
        java: `
class Solution {
  static int find(int[] group, int a) {
    while (group[a] != a) {
      group[a] = group[group[a]];
      a = group[a];
    }
    return a;
  }

  static int bestComb(int[] reels) {
    int n = reels.length;
    boolean sorted = true;
    for (int i = 0; i < n; i++) sorted &= reels[i] == i;  //@ sorted
    if (sorted) return 0;                        //@ sorted
    for (int x = n - 1; x > 0; x--) {
      int[] group = new int[n];
      for (int i = 0; i < n; i++) group[i] = i;
      for (int a = x; a < n; a++) {
        for (int b = a + 1; b < n; b++) {
          if ((a & b) == x) group[find(group, a)] = find(group, b);  //@ join
        }
      }
      boolean good = true;
      for (int i = 0; i < n && good; i++) {
        good = find(group, reels[i]) == find(group, i);  //@ check
      }
      if (good) return x;                        //@ fits
    }
    return 0;                                    //@ zero
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findRoot(vector<int>& group, int a) {
  while (group[a] != a) a = group[a] = group[group[a]];
  return a;
}

int bestComb(vector<int>& reels) {
  const int n = reels.size();
  bool sorted = true;
  for (int i = 0; i < n; i++) sorted &= reels[i] == i;  //@ sorted
  if (sorted) return 0;                          //@ sorted
  for (int x = n - 1; x > 0; x--) {
    vector<int> group(n);
    for (int i = 0; i < n; i++) group[i] = i;
    for (int a = x; a < n; a++) {
      for (int b = a + 1; b < n; b++) {
        if ((a & b) == x) group[findRoot(group, a)] = findRoot(group, b);  //@ join
      }
    }
    bool good = true;
    for (int i = 0; i < n && good; i++) {
      good = findRoot(group, reels[i]) == findRoot(group, i);  //@ check
    }
    if (good) return x;                          //@ fits
  }
  return 0;                                      //@ zero
}
`,
      },
    },
    {
      id: 'what-the-wrong-ones-share',
      name: 'What all wrong reels have in common',
      time: 'O(n)', space: 'O(1)',
      cost: 'One look at each reel, and one AND for those that stand wrong. Nothing is swapped and nothing is kept but a single number.',
      idea: [
        'A reel in a wrong place has to be swapped at least once. For that it needs all notches of the comb. So the comb can only have notches that **all** wrong reels share, and their common AND is the largest number that is possible.',
        'This number always works. Call it x. It is not larger than any of the wrong reels, so there is a reel with the number x in the row. Any wrong reel has all notches of x, so its AND with reel x is exactly x: reel x may be swapped with each of them.',
        'With such a helper everything can be sorted: it goes to the place of a reel that is missing, from there to the next one, and so on, and at the end it is at home itself. So just take the AND of all wrong reels.',
      ],
      right: 'No larger number can work: a number with a notch that one wrong reel does not have can never move this reel, and a number made only of common notches is at most x. And x is enough: a reel that stands wrong goes home in at most two swaps with reel x, first x takes the place where it should be, then the two are swapped. Reel x may have to leave its own place for that, but when all others are at home, only its own place is left.',
      use: 'The one to write down. Ask in such tasks first what has to be true in any case, and then whether that is enough already.',
      views: { row: { type: 'row', label: 'reel in each place' }, notches: { type: 'grid', look: 'table', label: 'notches of the wrong reels' } },
      *steps({ reels }) {
        const n = reels.length, width = widthOf(n), bad = wrongPlaces(reels), shown = bad.slice(0, 8), used = []
        let common = -1
        const top = range(width).map((i) => 2 ** (width - 1 - i)), digits = (x) => [...bits(x, width)].map(Number)
        const draw = (at, say, tone, grid = {}) => ({ at, say, vars: { common }, row: { cells: reels, tone }, notches: { rows: [...(shown.length ? shown : [0]).map((p) => (used.includes(p) ? digits(reels[p]) : range(width).map(() => ''))), common < 0 ? range(width).map(() => 1) : digits(common)], top, left: [...(shown.length ? shown.map((p) => String(reels[p])) : ['']), 'AND'], tone: grid } })
        const last = Math.max(1, shown.length)
        yield draw('begin', 'Begin with a number that has a notch everywhere. That is −1, and it disappears with the first AND.', {})
        for (const p of bad) {
          const old = common
          common &= reels[p]
          used.push(p)
          const k = used.length - 1
          yield draw('take', `Place ${p} has reel ${reels[p]}, which is wrong. ${old < 0 ? `It is the first one, so ${common} is left.` : `${old} AND ${reels[p]} = ${common}.`}`, { now: [p], gone: range(p).filter((i) => reels[i] === i), bad: bad.filter((i) => i < p) }, { ...(k < shown.length ? { now: range(width).map((c) => [k, c]) } : {}), good: range(width).filter((c) => digits(common)[c]).map((c) => [last, c]) })
        }
        const result = Math.max(common, 0)
        yield draw('end', bad.length ? `The wrong reels share ${result}. ${bad.includes(result) ? `Reel ${result} is one of them` : `Reel ${result} stands right`} and can be swapped with each of the others, so this comb is enough.` : 'No reel stands wrong. Nothing was added, so return 0 and not −1.', bad.length ? { good: [reels.indexOf(result)], now: bad.filter((p) => reels[p] !== result) } : { good: range(n) }, bad.length ? { good: range(width).map((c) => [last, c]) } : {})
        return result
      },
      code: {
        python: `
def best_comb(reels):
    common = -1                                  #@ begin
    for place, reel in enumerate(reels):
        if reel != place:
            common &= reel                       #@ take
    return max(common, 0)                        #@ end
`,
        js: `
function bestComb(reels) {
  let common = -1;                               //@ begin
  for (let place = 0; place < reels.length; place++) {
    if (reels[place] !== place) {
      common &= reels[place];                    //@ take
    }
  }
  return Math.max(common, 0);                    //@ end
}
`,
        java: `
class Solution {
  static int bestComb(int[] reels) {
    int common = -1;                             //@ begin
    for (int place = 0; place < reels.length; place++) {
      if (reels[place] != place) {
        common &= reels[place];                  //@ take
      }
    }
    return Math.max(common, 0);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestComb(vector<int>& reels) {
  int common = -1;                               //@ begin
  for (int place = 0; place < (int)reels.size(); place++) {
    if (reels[place] != place) {
      common &= reels[place];                    //@ take
    }
  }
  return max(common, 0);                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the AND of all reels',
      js: `
function bestComb(reels) {
  return reels.reduce((common, reel) => common & reel, reels[0]);
}
`,
    },
    {
      name: 'Takes the largest AND of two wrong reels',
      js: `
function bestComb(reels) {
  const wrong = reels.filter((reel, place) => reel !== place);
  for (let bit = 262144, kept = 0; ; bit >>= 1) {
    if (!bit) return wrong.length ? kept : 0;
    if (wrong.filter((x) => (x & (kept | bit)) === (kept | bit)).length > 1) kept |= bit;
  }
}
`,
    },
    {
      name: 'Returns the start value for a sorted row',
      js: `
function bestComb(reels) {
  let common = -1;
  reels.forEach((reel, place) => {
    if (reel !== place) common &= reel;
  });
  return common;
}
`,
    },
    {
      name: 'Begins with the number of reels',
      js: `
function bestComb(reels) {
  let common = reels.length;
  reels.forEach((reel, place) => {
    if (reel !== place) common &= reel;
  });
  return common === reels.length ? 0 : common;
}
`,
    },
    {
      name: 'Stops at the next right reel',
      js: `
function bestComb(reels) {
  let place = 0, common = -1;
  while (place < reels.length && reels[place] === place) place++;
  while (place < reels.length && reels[place] !== place) common &= reels[place++];
  return Math.max(common, 0);
}
`,
    },
    {
      name: 'Leaves out reel 0',
      js: `
function bestComb(reels) {
  let common = -1;
  reels.forEach((reel, place) => {
    if (reel && reel !== place) common &= reel;
  });
  return Math.max(common, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking the reels that stand right', text: 'They need not be moved, so they set no condition. If you take all reels, reel 0 is always among them, and the result is always 0.', wrong: 'Takes the AND of all reels', shows: { reels: [0, 1, 3, 2, 4] } },
    { title: 'One good pair is not enough', text: 'The comb stays the same for the whole job. It has to fit every reel that must be moved, not only the two that have the most in common.', wrong: 'Takes the largest AND of two wrong reels', shows: { reels: [0, 2, 3, 1] } },
    { title: 'A start value that gets out', text: '−1 is a good start for an AND, because it has a one everywhere. But if no reel stands wrong, it is never changed. Catch this case at the end.', wrong: 'Returns the start value for a sorted row', shows: { reels: [0, 1, 2, 3] } },
    { title: 'The number of reels as a start', text: 'n looks large enough as a start, but its notches are few. With 8 reels it is 1000 in base two, and every AND with a reel gives 0. The start needs a one in every place.', wrong: 'Begins with the number of reels', shows: { reels: [0, 1, 2, 3, 6, 5, 4, 7] } },
    { title: 'Zero counts as well', text: 'In JavaScript and Python a 0 counts as “no” in a condition. Whoever writes `if (reel && …)` forgets the one reel that forces the answer to be 0.', wrong: 'Leaves out reel 0', shows: { reels: [3, 1, 2, 0] } },
  ],
  questions: [
    { q: 'Why is reel x always there?', a: 'x is an AND of numbers from the row, and an AND is never larger than any of its numbers. So x lies between 0 and n − 1, and each of these numbers comes once. With gaps in the numbers this would no longer be true, and the answer could be smaller.' },
    { q: 'How many swaps does the robot need?', a: 'Look at a ring of k reels that take each other’s places. With reel x as the helper it takes k + 1 swaps, and only k − 1 if x itself belongs to the ring. Sometimes fewer are enough, when two others fit together directly.' },
    { q: 'What if only the notches of the comb had to be there, and more were allowed?', a: 'Then the condition is that `a AND b` contains x. The answer stays the same: a wrong reel still needs all notches of x, and now all of them may even be swapped with each other directly.' },
    { q: 'What if the rule used OR in place of AND?', a: 'Turn it round: then the comb must contain all notches of each wrong reel, and you look for the smallest one. But their common OR can be larger than n − 1, and then no reel in the row can help all others.' },
  ],
  related: ['and-of-a-whole-range', 'fewest-swaps-to-sort', 'count-selections-by-their-and', 'two-numbers-that-do-not-share-a-one'],
}
