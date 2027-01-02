const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const powerBelow = (n) => 2 ** Math.floor(Math.log2(n))
// Meter i as a bar: as wide as the flats behind it, one line for each split
const spot = (i, n) => { const level = Math.floor(Math.log2(i)), size = n / 2 ** level; return { level, size, start: (i - 2 ** level) * size } }
const pipes = (meters, tone = {}) => {
  const n = meters.length / 2, all = range(1, 2 * n).map((i) => spot(i, n))
  return { bars: all.map((q, k) => [q.start, q.start + q.size, `${meters[k + 1]}`]), row: all.map((q) => q.level), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => i - 1)])) }
}
// The list in lines of eight places, the numbers of the meters above their values
const table = (meters, tone = {}) => {
  const wide = Math.min(8, meters.length), lines = range(0, meters.length / wide)
  return { rows: lines.flatMap((k) => [range(k * wide, (k + 1) * wide), meters.slice(k * wide, (k + 1) * wide)]), left: lines.flatMap(() => ['meter', 'shows']), tone: { gone: lines.flatMap((k) => range(0, wide).map((c) => [2 * k, c])), ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => [2 * Math.floor(i / wide) + 1, i % wide])])) } }
}
const VIEWS = { pipes: { type: 'intervals', label: 'what each meter shows, the flats at the bottom' }, list: { type: 'grid', label: 'the list' } }
// Meters for n flats. `extra(i)` is what gets lost behind meter i, or what it counts too little.
const house = (flats, extra = () => 0) => {
  const n = flats.length, meters = [...Array(n).fill(0), ...flats]
  for (let i = n - 1; i > 0; i--) meters[i] = Math.max(0, meters[2 * i] + meters[2 * i + 1] + extra(i))
  return meters
}

export default {
  rank: 28003,
  title: 'Is the tree of sums right',
  known: ['segment tree'],
  also: ['validate segment tree', 'check sum tree array'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['segment tree', 'tree'],
  topics: ['segment-trees', 'trees'],
  about: 'The water meters of a house form a segment tree. Find the first one that does not show the sum of the two behind it.',

  task: [
    'A house has `n` flats, and `n` is a power of two. The water pipe comes in from the street and splits into two again and again, until each flat has a pipe of its own. There is a water meter in front of every split and one in every flat.',
    'The meters are numbered like the nodes of a segment tree. Meter 1 is the one at the street. Behind meter `i` the pipe splits and leads to the meters 2 · `i` and 2 · `i` + 1. The meters n to 2 · n − 1 belong to the flats. `meters[i]` is what meter `i` shows. Place 0 is not used, a 0 stands there.',
    'If nothing leaks, a meter in front of a split shows as much as the two behind it together. Return the smallest number of a meter for which that is not true. Return 0 if all of them fit.',
  ],
  call: {
    name: 'firstLeak',
    takes: { meters: { type: 'int[]', label: 'Litres each meter shows', min: 0, max: 1000000000, least: 2, upTo: 131072, most: 16 } },
    gives: 'int',
    valid({ meters }) {
      if (powerBelow(meters.length) !== meters.length) return 'The list has 2 · n places, and n is a power of two. So its length is 2, 4, 8, 16 and so on.'
      if (meters[0] !== 0) return 'Place 0 is not used. Write a 0 there.'
      return undefined
    },
  },
  examples: [
    { in: { meters: [0, 41, 20, 21, 9, 11, 13, 8, 4, 5, 6, 3, 7, 6, 8, 0] }, out: 5, why: 'Behind meter 5 are the flats 10 and 11 with 6 + 3 = 9, but it shows 11. Meter 2 fits: 9 + 11 = 20.' },
    { in: { meters: [0, 30, 12, 18, 5, 7, 10, 8] }, out: 0, why: 'Four flats. 5 + 7 = 12, 10 + 8 = 18 and 12 + 18 = 30, so nothing is lost.' },
    { in: { meters: [0, 25, 9, 14, 4, 5, 6, 7] }, out: 1, why: 'Two meters do not fit: 9 + 14 is not 25, and 6 + 7 is not 14. Meter 1 has the smaller number.' },
  ],
  limits: [
    { is: '1 to 65,536 flats, always a power of two', so: 'The list has 131,072 places at most. Half of them are flats, and behind a flat nothing splits.', met: ({ meters }) => meters.length === 131072 },
    { is: '0 to 1,000,000,000 litres at each meter', so: 'Two of them together are 2,000,000,000 at most. That still fits into 32 bits.' },
  ],
  hints: [
    'Write the numbers 1 to 7 as a tree with four flats. Which two numbers are below 2, which two below 3?',
    'How many meters are in front of a split? What is the largest number among them?',
    'Begin with meter 1 and compare it with the meters 2 and 3. Then go on to meter 2. When may you stop?',
  ],
  asks: {
    views: VIEWS,
    *steps({ meters }) {
      const draw = (say, tone = {}) => ({ say, pipes: pipes(meters, tone), list: table(meters, tone) })
      yield draw('A house with eight flats. The bar at the top is the meter at the street, it shows 41.', { now: [1] })
      yield draw('In the list this is place 1. Places 8 to 15 are the flats, from left to right.', { now: [1], pair: range(8, 16) })
      yield draw('Behind meter 2 come the meters 4 and 5. They show 9 and 11, and 9 + 11 = 20. That fits.', { good: [2], pair: [4, 5] })
      yield draw('Behind meter 5 come the flats 10 and 11 with 6 and 3. That makes 9, not 11. Two litres are lost there.', { bad: [5], pair: [10, 11] })
      yield draw('All others fit. So the answer is the number of this meter, 5.', { good: [5] })
    },
  },
  hidden: [
    { name: 'A single flat', in: { meters: [0, 7] }, breaks: 'A house without any split. Meter 1 is a flat, and nothing has to be compared.', catches: ['Goes on into the flats'] },
    { name: 'Two flats and a leak', in: { meters: [0, 12, 5, 6] }, breaks: 'A loop that ends one meter too early. Here the only split is also the last one.', catches: ['Stops before the last split'] },
    { name: 'The last split leaks', in: { meters: house([3, 1, 4, 1, 5, 9, 2, 6], (i) => (i === 7 ? 3 : 0)) }, breaks: 'Stopping before meter n − 1. It is the last one in front of a split.', catches: ['Stops before the last split', 'Adds up the flats behind each meter'] },
    { name: 'Nothing leaks', in: { meters: house([2, 7, 1, 8, 2, 8, 1, 8]) }, breaks: 'Comparing a flat with places behind the end of the list.', catches: ['Goes on into the flats', 'Looks for the two at 2i + 1 and 2i + 2'] },
    { name: 'Two leaks', in: { meters: house([1, 1, 1, 1], (i) => (i > 1 ? i : 0)) }, breaks: 'Returning the last one that was found. The smallest number is wanted.', catches: ['Returns the last one'] },
    { name: 'The street fits the flats', in: { meters: [0, 20, 11, 9, 5, 5, 5, 5] }, breaks: 'Comparing only the meter at the street with all flats. One meter shows one litre too much here, the other one too little.', catches: ['Compares only the street with the flats'] },
    { name: 'The largest values', in: { meters: [0, 1000000000, 1000000000, 1000000000] }, breaks: 'Nothing if you add two numbers only. All flats of a large house together could be too much for 32 bits.' },
    { name: 'A meter that shows too little', in: { meters: [0, 9, 4, 5, 2, 3, 0, 5] }, breaks: 'Asking only whether a meter shows more than the two behind it.', catches: ['Only looks for meters that show more'] },
    { name: 'A thousand flats, by chance', size: 1024, make: (r, n) => { const last = powerBelow(n) - 1, bad = [r.int(2, last), r.int(2, last), last]; return { meters: house(r.ints(last + 1, 0, 5000), (i) => (bad.includes(i) ? 1 : 0)) } }, breaks: 'Anything that is only right for a few flats. Three meters do not fit here.', catches: ['Adds up the flats behind each meter', 'Returns the last one'] },
    { name: 'Largest size, nothing leaks', size: 65536, make: (r, n) => ({ meters: house(r.ints(powerBelow(n), 0, 15000)) }), want: () => 0, breaks: 'Going through all flats again for each meter on the way.', catches: ['Goes on into the flats'] },
    { name: 'Largest size, only the last split', size: 65536, make: (r, n) => ({ meters: house(r.ints(powerBelow(n), 0, 15000), (i) => (i === powerBelow(n) - 1 ? -1 : 0)) }), want: ({ meters }) => meters.length / 2 - 1, breaks: 'Ending too early. Only the very last comparison finds the meter, which shows one litre too little.', catches: ['Stops before the last split', 'Adds up the flats behind each meter'] },
  ],
  random: (r, n) => {
    const flats = n === undefined ? 2 ** r.int(0, 3) : powerBelow(n), often = r.pick([0, 1, 2, 3])
    return { meters: house(r.ints(flats, 0, n === undefined ? 9 : 5000), (i) => (r.int(1, n === undefined ? 8 : flats) <= often && i > (n ? 9 : 0) ? r.pick([-2, -1, 1, 2, 3]) : 0)) }
  },
  worst: (n) => ({ meters: house(Array(powerBelow(n)).fill(1)) }),

  approaches: [
    {
      id: 'report-to-the-meter-in-front',
      name: 'Every meter reports to the one in front',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over all 2 · n places, and one over the n − 1 meters in front of a split. The reported litres need a second list.',
      idea: [
        'Half of a number, rounded down, is the meter in front of it: 10 and 11 both hang behind meter 5. So each meter can add what it shows to a second list, at the place i / 2.',
        'After that the second list says how much arrives behind each split. Compare it with what the meters show, from meter 1 on.',
      ],
      right: 'The numbers 2 · i and 2 · i + 1 are the only ones whose half, rounded down, is i. So place i of the second list gets just the two meters behind i. Since the comparison begins at 1, the first difference has the smallest number.',
      use: 'If you think from the flats to the street. It works the same way if a split had more than two pipes.',
      views: { ...VIEWS, behind: { type: 'row', label: 'reported to each meter' } },
      *steps({ meters }) {
        const n = meters.length / 2, behind = Array(n).fill(0)
        const draw = (at, say, tone, vars = {}, mark = {}) => ({ at, say, vars, pipes: pipes(meters, tone), list: table(meters, tone), behind: { cells: behind, tone: mark } })
        yield draw('begin', `${meters.length} places, so there are ${n} ${n === 1 ? 'flat' : 'flats'}. Nothing was reported yet.`, { pair: range(n, 2 * n) }, { n })
        for (let i = 2; i < 2 * n; i += 2) {
          behind[i / 2] += meters[i] + meters[i + 1]
          yield draw('report', `Meters ${i} and ${i + 1} report to meter ${i / 2}: ${meters[i]} + ${meters[i + 1]} = ${behind[i / 2]}.`, { now: [i, i + 1], pair: [i / 2] }, { i: i + 1 }, { now: [i / 2] })
        }
        for (let i = 1; i < n; i++) {
          const fits = meters[i] === behind[i]
          yield draw(fits ? 'compare' : ['compare', 'found'], `Meter ${i} shows ${meters[i]}, and ${behind[i]} were reported. ${fits ? 'That fits.' : `That does not fit, so the answer is ${i}.`}`, { [fits ? 'good' : 'bad']: [i] }, { i }, { [fits ? 'good' : 'bad']: [i] })
          if (!fits) return i
        }
        yield draw('none', 'No meter is left that stands in front of a split. All of them fit, so the answer is 0.', { good: range(1, n) })
        return 0
      },
      code: {
        python: `
def first_leak(meters):
    n = len(meters) // 2                     #@ begin
    behind = [0] * n                         #@ begin
    for i in range(2, 2 * n):
        behind[i // 2] += meters[i]          #@ report
    for i in range(1, n):
        if meters[i] != behind[i]:           #@ compare
            return i                         #@ found
    return 0                                 #@ none
`,
        js: `
function firstLeak(meters) {
  const n = meters.length / 2;               //@ begin
  const behind = new Array(n).fill(0);       //@ begin
  for (let i = 2; i < 2 * n; i++) {
    behind[i >> 1] += meters[i];             //@ report
  }
  for (let i = 1; i < n; i++) {
    if (meters[i] !== behind[i]) {           //@ compare
      return i;                              //@ found
    }
  }
  return 0;                                  //@ none
}
`,
        java: `
class Solution {
  static int firstLeak(int[] meters) {
    int n = meters.length / 2;               //@ begin
    int[] behind = new int[n];               //@ begin
    for (int i = 2; i < 2 * n; i++) {
      behind[i / 2] += meters[i];            //@ report
    }
    for (int i = 1; i < n; i++) {
      if (meters[i] != behind[i]) {          //@ compare
        return i;                            //@ found
      }
    }
    return 0;                                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLeak(vector<int>& meters) {
  int n = meters.size() / 2;                 //@ begin
  vector<int> behind(n, 0);                  //@ begin
  for (int i = 2; i < 2 * n; i++) {
    behind[i / 2] += meters[i];              //@ report
  }
  for (int i = 1; i < n; i++) {
    if (meters[i] != behind[i]) {            //@ compare
      return i;                              //@ found
    }
  }
  return 0;                                  //@ none
}
`,
      },
    },
    {
      id: 'ask-the-two-behind',
      name: 'Compare each meter with the two behind it',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most n − 1 comparisons, one for each split. It stops at the first meter that does not fit, and no second list is needed.',
      idea: [
        'The two meters behind i stand at the places 2 · i and 2 · i + 1. So both can be read straight away, and nothing has to be prepared.',
        'Go from 1 to n − 1 and return the first i for which `meters[i]` is not the sum of these two. From n on there are only flats.',
      ],
      right: 'Each meter from 1 to n − 1 is compared with just the two it has to be compared with. It goes through them in the order of their numbers, so the first one that fails is the smallest. If none fails, 0 is right.',
      use: 'For every tree that lies in a list like this. Call it after each change while you look for a mistake in your own segment tree.',
      views: VIEWS,
      *steps({ meters }) {
        const n = meters.length / 2, fine = []
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars, pipes: pipes(meters, tone), list: table(meters, tone) })
        yield draw('begin', `${meters.length} places, so there are ${n} ${n === 1 ? 'flat' : 'flats'}. ${n === 1 ? 'The pipe never splits.' : `The pipe splits behind the meters 1 to ${n - 1}.`}`, { pair: range(1, n) }, { n })
        for (let i = 1; i < n; i++) {
          const a = meters[2 * i], b = meters[2 * i + 1], fits = meters[i] === a + b
          yield draw(fits ? 'compare' : ['compare', 'found'], `Meter ${i} shows ${meters[i]}. Behind it, ${2 * i} and ${2 * i + 1} show ${a} + ${b} = ${a + b}. ${fits ? 'That fits.' : `The answer is ${i}.`}`, { good: [...fine], [fits ? 'now' : 'bad']: [i], pair: [2 * i, 2 * i + 1] }, { i })
          if (!fits) return i
          fine.push(i)
        }
        yield draw('none', 'Only flats are left, and behind them nothing splits. The answer is 0.', { good: fine })
        return 0
      },
      code: {
        python: `
def first_leak(meters):
    n = len(meters) // 2                                 #@ begin
    for i in range(1, n):
        if meters[i] != meters[2 * i] + meters[2 * i + 1]:  #@ compare
            return i                                     #@ found
    return 0                                             #@ none
`,
        js: `
function firstLeak(meters) {
  const n = meters.length / 2;                           //@ begin
  for (let i = 1; i < n; i++) {
    if (meters[i] !== meters[2 * i] + meters[2 * i + 1]) {  //@ compare
      return i;                                          //@ found
    }
  }
  return 0;                                              //@ none
}
`,
        java: `
class Solution {
  static int firstLeak(int[] meters) {
    int n = meters.length / 2;                           //@ begin
    for (int i = 1; i < n; i++) {
      if (meters[i] != meters[2 * i] + meters[2 * i + 1]) {  //@ compare
        return i;                                        //@ found
      }
    }
    return 0;                                            //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLeak(vector<int>& meters) {
  int n = meters.size() / 2;                             //@ begin
  for (int i = 1; i < n; i++) {
    if (meters[i] != meters[2 * i] + meters[2 * i + 1]) {  //@ compare
      return i;                                          //@ found
    }
  }
  return 0;                                              //@ none
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds up the flats behind each meter',
      js: `
function firstLeak(meters) {
  const n = meters.length / 2;
  const flats = meters.slice();
  for (let i = n - 1; i > 0; i--) flats[i] = flats[2 * i] + flats[2 * i + 1];
  for (let i = 1; i < n; i++) {
    if (meters[i] !== flats[i]) return i;
  }
  return 0;
}
`,
    },
    {
      name: 'Looks for the two at 2i + 1 and 2i + 2',
      js: `
function firstLeak(meters) {
  const n = meters.length / 2;
  for (let i = 1; i < n; i++) {
    if (meters[i] !== meters[2 * i + 1] + meters[2 * i + 2]) return i;
  }
  return 0;
}
`,
    },
    {
      name: 'Stops before the last split',
      js: `
function firstLeak(meters) {
  const n = meters.length / 2;
  for (let i = 1; i < n - 1; i++) {
    if (meters[i] !== meters[2 * i] + meters[2 * i + 1]) return i;
  }
  return 0;
}
`,
    },
    {
      name: 'Goes on into the flats',
      js: `
function firstLeak(meters) {
  for (let i = 1; i < meters.length; i++) {
    if (meters[i] !== meters[2 * i] + meters[2 * i + 1]) return i;
  }
  return 0;
}
`,
    },
    {
      name: 'Returns the last one',
      js: `
function firstLeak(meters) {
  const n = meters.length / 2;
  let found = 0;
  for (let i = 1; i < n; i++) {
    if (meters[i] !== meters[2 * i] + meters[2 * i + 1]) found = i;
  }
  return found;
}
`,
    },
    {
      name: 'Compares only the street with the flats',
      js: `
function firstLeak(meters) {
  let sum = 0;
  for (let i = meters.length / 2; i < meters.length; i++) sum += meters[i];
  return sum === meters[1] ? 0 : 1;
}
`,
    },
    {
      name: 'Only looks for meters that show more',
      js: `
function firstLeak(meters) {
  const n = meters.length / 2;
  for (let i = 1; i < n; i++) {
    if (meters[i] > meters[2 * i] + meters[2 * i + 1]) return i;
  }
  return 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the flats', text: 'If water is lost behind meter 2, it still ran through meters 2 and 1. Both show more than their flats, but only behind meter 2 something is wrong. Compare with the next two meters, not with the flats.', wrong: 'Adds up the flats behind each meter', shows: { meters: [0, 12, 7, 5, 3, 3, 4, 1] } },
    { title: 'The formula for counting from 0', text: 'If the top of a tree is at place 0, its two are at 2 · i + 1 and 2 · i + 2. Here the top has the number 1, and so they are at 2 · i and 2 · i + 1.', wrong: 'Looks for the two at 2i + 1 and 2i + 2', shows: { meters: [0, 5, 2, 3] } },
    { title: 'Leaving out meter n − 1', text: 'There are n − 1 splits, one fewer than flats. The last of them has the number n − 1, so the loop runs while i is smaller than n.', wrong: 'Stops before the last split', shows: { meters: [0, 5, 2, 2] } },
    { title: 'Reading behind the end', text: 'A flat has nothing behind it. For meter n the formula gives place 2 · n, and the list ends before that. Python and Java stop with an error there, C++ reads whatever lies in memory.', wrong: 'Goes on into the flats', shows: { meters: [0, 6, 2, 4] } },
  ],
  questions: [
    { q: 'Why is a single leak found at one meter only?', a: 'All meters between the street and the leak count the lost water as well. So they fit together. Only at the split behind which the water is lost does the sum not come out.' },
    { q: 'What if it is not a leak but a meter that counts wrongly?', a: 'Then two comparisons fail: the one with the two behind it, and the one of the meter in front of it. The meter in front has the smaller number and would be returned.' },
    { q: 'Why is place 0 left free?', a: 'With the top at 1, the one in front of i is i / 2, rounded down. The two behind it are 2 · i and 2 · i + 1. With the top at 0 all three formulas need an extra 1 or 2.' },
  ],
  related: ['build-a-segment-tree', 'is-this-list-a-heap', 'which-nodes-know-this-place'],
}
