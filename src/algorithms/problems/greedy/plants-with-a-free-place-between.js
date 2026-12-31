const range = (n) => Array.from({ length: n }, (_, i) => i)
const some = (n) => `${n} ${n === 1 ? 'plant' : 'plants'}`
const free = (n) => `${n} free ${n === 1 ? 'place' : 'places'}`
const ones = (bed) => range(bed.length).filter((i) => bed[i])

export default {
  rank: 542,
  title: 'How many more plants fit in the bed',
  also: ['can place flowers', 'most seats with a free one between', 'no two neighbours'],
  level: 'easy',
  tags: ['greedy', 'dynamic programming', 'counting'],
  topics: ['greedy-knapsack'],
  about: 'Some places of a flower bed are taken, and no two plants may stand side by side. How many more can you put in?',

  task: [
    'A flower bed has places in one row. The list `bed` holds a 1 for a place where a plant stands already and a 0 for a free one. Two plants must never stand on neighbouring places, or they take the light from each other. The plants that are there keep to that rule.',
    'You may put new plants on free places, but not move any. Return how many new ones fit in at most.',
  ],
  call: {
    name: 'mostNewPlants',
    takes: { bed: { type: 'int[]', label: 'Places, 1 is taken', min: 0, max: 1, least: 1, upTo: 100000, most: 14 } },
    gives: 'int',
    valid({ bed }) {
      const i = bed.findIndex((x, k) => x && bed[k + 1])
      if (i >= 0) return `Places ${i} and ${i + 1} are neighbours and both taken. The bed has to keep to the rule from the start.`
    },
  },
  examples: [
    { in: { bed: [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0] }, out: 4, why: 'New plants fit on places 0, 4, 6 and 10. Whoever takes place 5 in the middle gets only three.' },
    { in: { bed: [1, 0, 0, 1, 0, 0, 0, 1] }, out: 1, why: 'Of two free places between plants each has a neighbour. Of three the one in the middle can be used.' },
    { in: { bed: [0, 0, 0, 0] }, out: 2, why: 'At the edges there is only one neighbour. Places 0 and 2 work, for example.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'Trying every choice of free places is out of the question, and going through the row once is enough.' },
    { is: '0 or 1 for each place', so: 'With no two 1s side by side. So there is never a plant that has to go.' },
  ],
  hints: [
    'Which places can never be used? And which place next to the edge has only one neighbour to look at?',
    'Walk from left to right and stop at the first place that can be used. What would you gain by leaving it empty?',
    'A new plant blocks one place before it and one behind it. The first possible place has nothing before it that could still be used.',
  ],
  asks: {
    views: { bed: { type: 'row', label: 'places, 1 is a plant' } },
    *steps() {
      const now = [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0], put = (...at) => now.map((x, i) => (at.includes(i) ? 1 : x))
      const draw = (say, cells, tone = {}) => ({ say, bed: { cells, tone } })
      yield draw('Eleven places in a row. On places 2 and 8 there are plants already, all the others are free.', now, { kept: [2, 8] })
      yield draw('Next to a plant nothing may grow. So places 1, 3, 7 and 9 can never be used.', now, { kept: [2, 8], bad: [1, 3, 7, 9] })
      yield draw('At the edge there is only one neighbour. Place 0 can be used, because place 1 stays free.', put(0), { kept: [2, 8], good: [0] })
      yield draw('Between the two plants there is room for one, on place 5 for example. Then 4 and 6 are blocked as well.', put(0, 5), { kept: [2, 8], good: [0, 5], bad: [4, 6] })
      yield draw('Or for two, if you choose 4 and 6. So it matters where a new one goes.', put(0, 4, 6), { kept: [2, 8], good: [0, 4, 6] })
      yield draw('With one more on place 10 that makes 4 new plants. No choice gives more, so the answer is 4.', put(0, 4, 6, 10), { kept: [2, 8], good: [0, 4, 6, 10] })
    },
  },
  cases: [
    { name: 'One free place', in: { bed: [0] } },
    { name: 'One place, taken', in: { bed: [1] } },
    { name: 'Two free places', in: { bed: [0, 0] } },
    { name: 'Seven free places', in: { bed: [0, 0, 0, 0, 0, 0, 0] } },
    { name: 'Already full', in: { bed: [1, 0, 1, 0, 1] } },
    { name: 'Room at both edges', in: { bed: [0, 0, 1, 0, 1, 0, 0] } },
    { name: 'Only one plant, near the edge', in: { bed: [0, 1, 0, 0, 0, 0, 0] } },
    { name: 'Four free places between two plants', in: { bed: [1, 0, 0, 0, 0, 1] } },
    { name: 'Nine free places between two plants', in: { bed: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(4, 14)) {
    const bed = [], often = r.pick([0.1, 0.25])
    for (let i = 0; i < n; i++) bed.push(!bed[i - 1] && r.chance(often) ? 1 : 0)
    return { bed }
  },
  worst: (n) => ({ bed: Array(n).fill(0) }),

  approaches: [
    {
      id: 'both-cases',
      name: 'Keep the best number for both cases',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two numbers are kept, and at each place both are worked out again from the two before.',
      idea: [
        'Without a clever thought: for each place there are only two cases, it is **empty** or there is a **plant** on it. Keep for both how many new plants fit up to here at most.',
        'If the place stays empty, the one before may be anything, so take the better of the two numbers. With a new plant the one before has to be empty, and one is added. If a plant is there already, only the second case is possible, and nothing is added.',
      ],
      right: 'What comes later depends on the places before only through one thing: whether the last one has a plant. So for each of the two cases the best number is enough, and nothing else has to be remembered. As both are followed all the time, no choice is lost.',
      use: 'When places have different values, some give more fruit than others for instance. Then the short rule of the last solution fails, and this one still works.',
      views: { best: { type: 'grid', label: 'most new plants up to each place' } },
      *steps({ bed }) {
        const n = bed.length, a = [], b = []
        const draw = (at, say, tone = {}) => ({ at, say, best: { rows: [bed, range(n).map((i) => a[i] ?? ''), range(n).map((i) => b[i] ?? '')], left: ['bed', 'empty', 'plant'], top: range(n).map(String), tone } })
        yield draw('start', 'Looked for is the most new plants. For each place two numbers are worked out: if it stays empty, and if there is a plant on it.')
        let empty = 0, plant = -Infinity
        const show = (x) => (x === -Infinity ? '-' : x)
        for (let i = 0; i < n; i++) {
          const before = [empty, plant], from = i ? { pair: [[1, i - 1], [2, i - 1]] } : {}
          if (bed[i]) {
            ;[empty, plant] = [-Infinity, before[0]]
            a[i] = '-'; b[i] = show(plant)
            yield draw('taken', `Place ${i}: a plant is there already. ${i ? `The place before has to be empty, so take over the ${plant}.` : 'No new one, so 0.'} The case "empty" is not possible.`, { now: [[0, i], [2, i]], bad: [[1, i]], ...(i && { pair: [[1, i - 1]] }) })
          } else {
            ;[empty, plant] = [Math.max(...before), before[0] + 1]
            a[i] = show(empty); b[i] = show(plant)
            yield draw('free', `Place ${i}: if it stays empty, ${i ? `the better number from before counts, ${empty}` : 'there are 0'}. ${plant === -Infinity ? 'A plant cannot go here, as the one before is taken.' : `With a new plant ${i ? `the one before has to be empty, ${before[0]} + 1 =` : 'it is'} ${plant}.`}`, { now: [[0, i]], good: [[1, i], ...(plant === -Infinity ? [] : [[2, i]])], ...(plant === -Infinity && { bad: [[2, i]] }), ...from })
          }
        }
        const best = Math.max(empty, plant)
        yield draw('end', `The better of the two last numbers is the answer: ${best}.`, { good: [[plant === best ? 2 : 1, n - 1]] })
        return best
      },
      code: {
        python: `
def most_new_plants(bed):
    empty, plant = 0, float("-inf")                          #@ start
    for taken in bed:
        if taken:
            empty, plant = float("-inf"), empty              #@ taken
        else:
            empty, plant = max(empty, plant), empty + 1      #@ free
    return max(empty, plant)                                 #@ end
`,
        js: `
function mostNewPlants(bed) {
  let empty = 0, plant = -Infinity;                          //@ start
  for (const taken of bed) {
    if (taken) {
      [empty, plant] = [-Infinity, empty];                   //@ taken
    } else {
      [empty, plant] = [Math.max(empty, plant), empty + 1];  //@ free
    }
  }
  return Math.max(empty, plant);                             //@ end
}
`,
        java: `
class Solution {
  static int mostNewPlants(int[] bed) {
    int none = -1_000_000;
    int empty = 0, plant = none;                             //@ start
    for (int taken : bed) {
      int before = empty;
      if (taken == 1) {
        empty = none;                                        //@ taken
        plant = before;                                      //@ taken
      } else {
        empty = Math.max(empty, plant);                      //@ free
        plant = before + 1;                                  //@ free
      }
    }
    return Math.max(empty, plant);                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostNewPlants(const vector<int>& bed) {
  const int none = -1000000;
  int empty = 0, plant = none;                               //@ start
  for (int taken : bed) {
    int before = empty;
    if (taken) {
      empty = none;                                          //@ taken
      plant = before;                                        //@ taken
    } else {
      empty = max(empty, plant);                             //@ free
      plant = before + 1;                                    //@ free
    }
  }
  return max(empty, plant);                                  //@ end
}
`,
      },
    },
    {
      id: 'length-of-each-gap',
      name: 'Work it out from the length of each gap',
      time: 'O(n)', space: 'O(1)',
      cost: 'The row is read once. At the end of each gap there is one short calculation.',
      idea: [
        'The plants that are there cut the bed into gaps of free places, and each gap can be looked at alone. In a gap of 5 places between two plants, the first and the last are blocked, and of the 3 in the middle 2 can be used. In general a gap of g places has room for (g - 1) / 2, rounded down.',
        'At an edge one place more can be used, because no plant stands beyond it. So act as if there were one more free place outside, on both sides. Then the same formula is right everywhere.',
      ],
      right: 'Each new plant needs its own place and the free place to its right, that is 2 places. In a gap between two plants the very first place is lost too. So more than (g - 1) / 2 cannot fit, and every second place, starting with the second one, reaches that number.',
      use: 'When the plants are given by their positions only and the bed is very long. Then the gaps follow from the positions, without walking over the free places.',
      views: { bed: { type: 'row', label: 'places, 1 is a plant' } },
      *steps({ bed }) {
        const n = bed.length, old = ones(bed), cells = [...bed], fresh = []
        let gap = 1, sum = 0, from = 0
        const draw = (at, say, tone = {}, i = null) => ({ at, say, vars: { gap, total: sum }, bed: { cells: [...cells], tone: { kept: [...old, ...fresh], ...tone }, at: { i } } })
        yield draw('start', 'Looked for is the most new plants. Count the free places of each gap. Begin with 1, for the place that we imagine outside the left edge.')
        const fill = (end) => { const room = (gap - 1) >> 1, put = []; for (let k = 0; k < room; k++) put.push(end - 2 - 2 * k); for (const p of put) { cells[p] = 1; fresh.push(p) } sum += room; return put.reverse() }
        for (let i = 0; i < n; i++) {
          if (!bed[i]) { gap++; continue }
          const g = gap, put = fill(i), words = from ? `This gap has ${free(g)}` : `Up to the first plant there ${g === 1 ? 'is' : 'are'} ${free(g)}, counting the one outside`
          yield draw(['free', 'plant'], `${words}. (${g} - 1) / 2 rounded down is ${put.length}, so ${put.length ? `there is room for ${some(put.length)}` : 'nothing fits in'}. The total is ${sum}.`, { pair: range(i).filter((j) => j >= from && !put.includes(j)), good: put }, i)
          gap = 0; from = i + 1
        }
        gap++
        const g = gap, put = fill(n + 1)
        yield draw('end', `${from ? `At the end there ${g === 1 ? 'is' : 'are'} ${free(g)}, counting one outside the right edge` : `The whole bed is one gap with ${free(g)}, counting one outside each edge`}. (${g} - 1) / 2 rounded down is ${put.length}. The answer is ${sum}.`, { pair: range(n).filter((j) => j >= from && !put.includes(j)), good: put })
        return sum
      },
      code: {
        python: `
def most_new_plants(bed):
    total = 0
    gap = 1                                                  #@ start
    for taken in bed:
        if taken:
            total += (gap - 1) // 2                          #@ plant
            gap = 0                                          #@ plant
        else:
            gap += 1                                         #@ free
    gap += 1                                                 #@ end
    return total + (gap - 1) // 2                            #@ end
`,
        js: `
function mostNewPlants(bed) {
  let total = 0;
  let gap = 1;                                               //@ start
  for (const taken of bed) {
    if (taken) {
      total += Math.floor((gap - 1) / 2);                    //@ plant
      gap = 0;                                               //@ plant
    } else {
      gap++;                                                 //@ free
    }
  }
  gap++;                                                     //@ end
  return total + Math.floor((gap - 1) / 2);                  //@ end
}
`,
        java: `
class Solution {
  static int mostNewPlants(int[] bed) {
    int total = 0;
    int gap = 1;                                             //@ start
    for (int taken : bed) {
      if (taken == 1) {
        total += (gap - 1) / 2;                              //@ plant
        gap = 0;                                             //@ plant
      } else {
        gap++;                                               //@ free
      }
    }
    gap++;                                                   //@ end
    return total + (gap - 1) / 2;                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostNewPlants(const vector<int>& bed) {
  int total = 0;
  int gap = 1;                                               //@ start
  for (int taken : bed) {
    if (taken) {
      total += (gap - 1) / 2;                                //@ plant
      gap = 0;                                               //@ plant
    } else {
      gap++;                                                 //@ free
    }
  }
  gap++;                                                     //@ end
  return total + (gap - 1) / 2;                              //@ end
}
`,
      },
    },
    {
      id: 'first-possible-place',
      name: 'Plant at the first place that is possible',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk along the row, and at each place a look at it and its two neighbours.',
      idea: [
        'Walk from left to right. As soon as a place is free and both neighbours are free as well, put a plant there. Do not think about whether a later place would be better.',
        'The new plant counts at once: for the next place the left neighbour is taken now. Beyond the edges nothing grows, so a missing neighbour counts as free.',
      ],
      right: [
        'Take any best plan and look at its first new plant. It cannot stand to the left of the first possible place. If it stands to the right of it, move it there. To the left nothing can be in its way. To the right the next plant is now farther away than before.',
        'So the plan has as many plants as before and starts just like ours. Do the same with the second new plant, the third and so on. In the end the best plan has become ours, so ours is a best one too.',
      ],
      use: 'The usual way. It also tells you the places, and it works while the row is still being read.',
      views: { bed: { type: 'row', label: 'places, 1 is a plant' } },
      *steps({ bed }) {
        const n = bed.length, old = ones(bed), cells = [...bed], fresh = []
        const draw = (at, say, tone = {}, i = null) => ({ at, say, vars: { more: fresh.length }, bed: { cells: [...cells], tone: { kept: [...old, ...fresh].filter((j) => j !== i), ...tone }, at: { i } } })
        yield draw('start', `Looked for is the most new plants. ${old.length ? `${some(old.length)} ${old.length === 1 ? 'stands' : 'stand'} there already.` : 'The bed is still empty.'} Go from left to right.`)
        for (let i = 0; i < n; i++) {
          if (cells[i]) { yield draw('look', `Place ${i} is taken already. Go on.`, { now: [i] }, i); continue }
          if (cells[i - 1]) { yield draw('look', `Place ${i} is free, but there is a plant right before it. Leave it empty.`, { bad: [i], pair: [i - 1] }, i); continue }
          if (cells[i + 1]) { yield draw('look', `Place ${i} is free, but there is a plant right behind it. Leave it empty.`, { bad: [i], pair: [i + 1] }, i); continue }
          cells[i] = 1; fresh.push(i)
          yield draw(['look', 'plant'], `Place ${i} is free${n === 1 ? '' : i === 0 ? ', and so is the one behind it' : i === n - 1 ? ', and so is the one before it' : ', and so are both neighbours'}. ${i === n - 1 ? 'Nothing comes after it, so plant here.' : fresh.length > 1 ? 'Again the first possible one, so plant here.' : 'Plant here: a later place would block more of what is still to come.'}`, { good: [i] }, i)
        }
        yield draw('end', `The end is reached. ${fresh.length ? `${fresh.length === 1 ? 'One new plant fits' : `${fresh.length} new plants fit`} in at most.` : 'Nothing fits in, the answer is 0.'}`, { good: [...fresh], kept: old })
        return fresh.length
      },
      code: {
        python: `
def most_new_plants(bed):
    more = left = 0                                          #@ start
    for i, here in enumerate(bed):
        right = bed[i + 1] if i + 1 < len(bed) else 0        #@ look
        if here == left == right == 0:                       #@ look
            here = 1                                         #@ plant
            more += 1                                        #@ plant
        left = here
    return more                                              #@ end
`,
        js: `
function mostNewPlants(bed) {
  let more = 0, left = 0;                                    //@ start
  for (let i = 0; i < bed.length; i++) {
    const right = i + 1 < bed.length ? bed[i + 1] : 0;       //@ look
    let here = bed[i];
    if (here === 0 && left === 0 && right === 0) {           //@ look
      here = 1;                                              //@ plant
      more++;                                                //@ plant
    }
    left = here;
  }
  return more;                                               //@ end
}
`,
        java: `
class Solution {
  static int mostNewPlants(int[] bed) {
    int more = 0, left = 0;                                  //@ start
    for (int i = 0; i < bed.length; i++) {
      int right = i + 1 < bed.length ? bed[i + 1] : 0;       //@ look
      int here = bed[i];
      if (here == 0 && left == 0 && right == 0) {            //@ look
        here = 1;                                            //@ plant
        more++;                                              //@ plant
      }
      left = here;
    }
    return more;                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostNewPlants(const vector<int>& bed) {
  int n = bed.size(), more = 0, left = 0;                    //@ start
  for (int i = 0; i < n; i++) {
    int right = i + 1 < n ? bed[i + 1] : 0;                  //@ look
    int here = bed[i];
    if (here == 0 && left == 0 && right == 0) {              //@ look
      here = 1;                                              //@ plant
      more++;                                                //@ plant
    }
    left = here;
  }
  return more;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the middle of the longest gap',
      js: `
function mostNewPlants(bed) {
  const now = [...bed];
  let more = 0;
  while (true) {
    let best = -1, size = -1;
    for (let i = 0; i < now.length; i++) {
      if (now[i] || now[i - 1] || now[i + 1]) continue;
      let a = i, b = i;
      while (a >= 0 && !now[a]) a--;
      while (b < now.length && !now[b]) b++;
      const near = Math.min(a < 0 ? i + 1 : i - a, b === now.length ? b - i : b - i);
      if (near > size) { size = near; best = i; }
    }
    if (best < 0) return more;
    now[best] = 1;
    more++;
  }
}
`,
    },
    {
      name: 'Forgets the plants it has just put in',
      js: `
function mostNewPlants(bed) {
  let more = 0;
  for (let i = 0; i < bed.length; i++) if (!bed[i] && !bed[i - 1] && !bed[i + 1]) more++;
  return more;
}
`,
    },
    {
      name: 'Never uses the two places at the edges',
      js: `
function mostNewPlants(bed) {
  const now = [...bed];
  let more = 0;
  for (let i = 1; i < now.length - 1; i++) {
    if (!now[i] && !now[i - 1] && !now[i + 1]) { now[i] = 1; more++; }
  }
  return more;
}
`,
    },
    {
      name: 'Looks only at the plant before',
      js: `
function mostNewPlants(bed) {
  let more = 0, left = 0;
  for (const taken of bed) {
    if (!taken && !left) { more++; left = 1; }
    else left = taken;
  }
  return more;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the new ones as far from all others as possible', text: 'The middle of a gap looks generous, but the plant there blocks a place on both sides. Of five places between two plants only the middle one is then used, though 4 and 6 give two new plants. Close together is right here.', wrong: 'Always takes the middle of the longest gap', shows: { bed: [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0] } },
    { title: 'Not counting the new plants as taken', text: 'After planting, the next place has a neighbour. Whoever keeps looking into the old list plants right beside it. Remember what stands on the place before, or write the 1 into a copy.', wrong: 'Forgets the plants it has just put in', shows: { bed: [0, 0, 0, 0] } },
    { title: 'Being afraid of the edge', text: 'The first and the last place have only one neighbour each. A loop from the second to the last but one never uses them. Count a missing neighbour as free instead.', wrong: 'Never uses the two places at the edges', shows: { bed: [0, 0, 1, 0, 1, 0, 0] } },
    { title: 'Looking back but not ahead', text: 'The place to the right may be taken by a plant that was there from the start. So the walk needs a look at both sides.', wrong: 'Looks only at the plant before', shows: { bed: [1, 0, 0, 1, 0, 0, 0, 1] } },
  ],
  questions: [
    { q: 'Why is it never wrong to plant as early as possible?', a: 'Every new plant blocks the place behind it. The earlier it stands, the earlier that place lies, and the more is left for the others. Places before the first possible one cannot be used in any case, so nothing is lost there.' },
    { q: 'What if I only want to know whether m more plants fit?', a: 'Do the same walk and stop as soon as `more` has reached m. If the walk ends before that, the answer is no.' },
    { q: 'What if two free places are needed between plants?', a: 'The rule stays: plant at the first possible place. Only the look at the neighbours goes two places in each direction. In the formula 2 becomes 3, and the imagined places at the edges have to be adjusted.' },
    { q: 'What if some places are worth more than others?', a: 'Then the first possible place may be a poor one, and the swap costs something. Keep the best for both cases as in the first solution and add the value of the place in place of 1.' },
    { q: 'Would it work from right to left too?', a: 'Yes, by the same argument with the sides changed. The number is the same, but the places may be others: in a bed with four free places you get 1 and 3 in place of 0 and 2.' },
  ],
  related: ['largest-sum-without-neighbours', 'most-ranges-without-overlap', 'fewest-points-that-hit-all-ranges', 'change-with-friendly-coins'],
}
