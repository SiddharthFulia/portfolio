const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const planksOf = (n) => (n === 1 ? '1 plank' : `${n} planks`)

export default {
  rank: 506,
  title: 'Longest selection in zigzag',
  known: ['alternating subsequence'],
  also: ['wiggle subsequence', 'longest alternating subsequence', 'zigzag sequence'],
  level: 'medium',
  tags: ['dynamic programming', 'greedy', 'recursion'],
  topics: ['dp-lis'],
  about: 'Take planks out of a fence until its top edge goes up and down in turn, and leave as many standing as you can.',

  task: [
    'A fence is made of planks of different heights. `planks` lists the heights from left to right. You want a fence whose top edge goes up and down in turn: if one step to the next plank goes up, the following one has to go down, and the other way round.',
    'You may take planks out, the others close up and keep their order. The first step may go up or down. Two planks of the same height side by side are no step. Return the largest number of planks that can stay. One plank alone is always fine.',
  ],
  call: {
    name: 'mostPlanks',
    takes: { planks: { type: 'int[]', label: 'Heights of the planks', min: 1, max: 100000, least: 1, upTo: 10000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { planks: [3, 7, 7, 4, 6, 8, 2, 5] }, out: 6, why: '3, 7, 4, 8, 2, 5: up, down, up, down, up. The 6 only lies on the way up to the 8, and the second 7 is no step.' },
    { in: { planks: [9, 4, 6, 5, 5] }, out: 4, why: '9, 4, 6, 5. The first step may go down.' },
    { in: { planks: [3, 3, 3] }, out: 1, why: 'There is no step at all, so only one plank can stay.' },
  ],
  limits: [
    { is: '1 to 10,000 planks', so: 'Comparing each plank with all before it takes 50 million steps. One walk along the fence takes 10,000.' },
    { is: 'Heights from 1 to 100,000', so: 'How high a step is does not matter, only whether it goes up or down.' },
  ],
  hints: [
    'Look at the last plank of a fence you have so far. Which planks may follow it? It depends on one more thing than its height.',
    'So keep two answers for each place: the most planks if the last step goes up, and the most if it goes down. Each one leans on the other.',
    'Draw the heights as a line. While it only climbs, which of the planks on the slope is the most useful end for a step up?',
  ],
  asks: {
    views: { planks: { type: 'row', label: 'planks: heights from left to right', bars: true } },
    *steps({ planks }) {
      const draw = (say, tone = {}) => ({ say, planks: { cells: planks, tone } })
      yield draw('Eight planks stand side by side in a fence. The top edge should go up and down in turn.')
      yield draw('4, 6, 8 cannot stay together: two steps up, one right after the other. One of them has to go.', { pair: [3, 4], bad: [5] })
      yield draw('7 and 7 side by side are no step at all, neither up nor down.', { bad: [1, 2] })
      yield draw('7, 2, 5 works: down, then up. The other planks are taken out, and these three close up.', { gone: [0, 2, 3, 4, 5], good: [1, 6, 7] })
      yield draw('3, 7, 4, 8, 2, 5 works too: up, down, up, down, up. That is 6 planks, and 7 are not possible.', { gone: [2, 4], good: [0, 1, 3, 5, 6, 7] })
      yield draw('Return how many planks can stay: 6.', { gone: [2, 4], good: [0, 1, 3, 5, 6, 7] })
    },
  },
  cases: [
    { name: 'One plank', in: { planks: [8] } },
    { name: 'Two of the same height', in: { planks: [6, 6] } },
    { name: 'Only up', in: { planks: [1, 2, 5, 7, 9] } },
    { name: 'Only down', in: { planks: [9, 5, 2] } },
    { name: 'A zigzag already', in: { planks: [3, 8, 2, 9, 1, 7] } },
    { name: 'A flat top', in: { planks: [2, 6, 6, 6, 3] } },
    { name: 'A flat place on a slope', in: { planks: [1, 4, 4, 8, 2] } },
    { name: 'Flat at both ends', in: { planks: [5, 5, 2, 9, 9] } },
    { name: 'Lowest and highest', in: { planks: [100000, 1, 100000, 1, 100000] } },
  ],
  large: [1000, 10000],
  random: (r, n = null) => (n ? { planks: r.ints(n, 1, r.pick([3, 100, 100000])) } : { planks: r.ints(r.int(1, 8), 1, r.pick([3, 5, 9])) }),
  worst: (n) => ({ planks: range(0, n).map((i) => (i % 2 ? 90000 - i : 1 + i)) }),

  approaches: [
    {
      id: 'try-every-fence',
      name: 'Try every fence',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'A fence that is a zigzag already can have the most selections: for 30 planks over 20 million, for 60 over 200 million million.',
      idea: [
        'Begin with any plank. Then try each later plank as the next one, if the step to it goes the other way than the step before. After the first plank both directions are allowed.',
        'Go on from there in the same way until no plank fits any more, and remember the longest fence you have built.',
      ],
      right: 'Every zigzag has a first plank, a second one and so on, and at each point all planks that may follow are tried. So none is missed. A step in the same direction as the last one and a step without a difference are never taken.',
      use: 'To check a faster way with up to 25 planks.',
      views: { planks: { type: 'row', label: 'planks', bars: true } },
      *steps({ planks }) {
        const n = planks.length, met = new Map()
        let best = [], all = 0
        const draw = (at, say, vars, good = []) => ({ at, say, vars: { ...vars, 'best so far': best.length }, planks: { cells: planks, tone: good.length ? { good, gone: range(0, good.at(-1)).filter((k) => !good.includes(k)) } : {} } })
        yield draw('begin', 'Build every zigzag there is, plank by plank. A step may only go the other way than the step before it.', {})
        function* build(fence, last) {
          all++
          const i = fence.at(-1), key = `${i},${last}`
          if (i < n - 1) met.set(key, (met.get(key) ?? 0) + 1)
          if (fence.length > best.length) {
            best = fence
            const say = fence.length === 1 ? `Begin with the plank of height ${planks[i]}.` : `${fence.slice(0, -1).map((k) => planks[k]).join(', ')} and now a step ${last > 0 ? 'up' : 'down'} to ${planks[i]}.`
            yield draw(fence.length === 1 ? 'begin' : 'next', `${say} ${planksOf(fence.length)}, the most so far.`, {}, fence)
          }
          for (const j of range(i + 1, n)) {
            const way = Math.sign(planks[j] - planks[i])
            if (way && way !== last) yield* build([...fence, j], way)
          }
        }
        for (const first of range(0, n)) yield* build([first], 0)
        const [key, often] = [...met].reduce((a, b) => (b[1] > a[1] ? b : a), ['0,0', 0]), [i, last] = key.split(',').map(Number)
        yield draw('end', `No zigzag is longer than ${best.length}. ${all === 1 ? 'Only one was' : `${all} were`} built.${last && often > 1 ? ` ${often} times it came to plank ${i} with a step ${last > 0 ? 'up' : 'down'}. What may follow is the same each time, so the longest would do.` : ''}`, {}, best)
        return best.length
      },
      code: {
        python: `
def most_planks(planks):
    def longest_from(i, last):
        most = 0
        for j in range(i + 1, len(planks)):
            way = (planks[j] > planks[i]) - (planks[j] < planks[i])
            if way != 0 and way != last:                 #@ next
                most = max(most, longest_from(j, way))   #@ next
        return most + 1

    best = 0
    for first in range(len(planks)):
        best = max(best, longest_from(first, 0))         #@ begin
    return best                                          #@ end
`,
        js: `
function mostPlanks(planks) {
  function longestFrom(i, last) {
    let most = 0;
    for (let j = i + 1; j < planks.length; j++) {
      const way = Math.sign(planks[j] - planks[i]);
      if (way !== 0 && way !== last) {                   //@ next
        most = Math.max(most, longestFrom(j, way));      //@ next
      }
    }
    return most + 1;
  }

  let best = 0;
  for (let first = 0; first < planks.length; first++) {
    best = Math.max(best, longestFrom(first, 0));        //@ begin
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int mostPlanks(int[] planks) {
    int best = 0;
    for (int first = 0; first < planks.length; first++) {
      best = Math.max(best, longestFrom(planks, first, 0));   //@ begin
    }
    return best;                                         //@ end
  }

  static int longestFrom(int[] planks, int i, int last) {
    int most = 0;
    for (int j = i + 1; j < planks.length; j++) {
      int way = Integer.compare(planks[j], planks[i]);
      if (way != 0 && way != last) {                     //@ next
        most = Math.max(most, longestFrom(planks, j, way));   //@ next
      }
    }
    return most + 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestFrom(const vector<int>& planks, int i, int last) {
  int most = 0;
  for (int j = i + 1; j < (int)planks.size(); j++) {
    int way = (planks[j] > planks[i]) - (planks[j] < planks[i]);
    if (way != 0 && way != last) {                       //@ next
      most = max(most, longestFrom(planks, j, way));     //@ next
    }
  }
  return most + 1;
}

int mostPlanks(const vector<int>& planks) {
  int best = 0;
  for (int first = 0; first < (int)planks.size(); first++) {
    best = max(best, longestFrom(planks, first, 0));     //@ begin
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'two-answers-for-each-plank',
      name: 'Two answers for each plank',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each plank is compared with all planks before it, n · (n - 1) / 2 times. Two numbers are kept for each.',
      idea: [
        'What may follow a fence depends on two things only: its last plank, and whether the last step went up or down. So ask two smaller questions for each plank: how many planks at most, if the fence ends here with a step up, and how many, if it ends here with a step down?',
        'A step up has to come from a lower plank before it, and the step before that went down. So `up[i]` leans on `down` of the lower planks, and `down[i]` leans on `up` of the higher ones. Without such a plank it stands alone, and the number is 1.',
      ],
      right: 'Take the longest fence that ends in plank i with a step up, and take plank i away. The rest ends in a lower plank j with a step down, or is that plank alone. If there were a longer fence of this kind in j, plank i could follow that one too. So `down[j]` of the best lower plank is the right number to build on.',
      use: 'When the rule for a step is more complicated, for example when every step has to be at least 3 high.',
      views: { planks: { type: 'row', label: 'planks', bars: true }, up: { type: 'row', label: 'up: most planks, last step goes up to here', index: false }, down: { type: 'row', label: 'down: most planks, last step goes down to here', index: false } },
      *steps({ planks }) {
        const n = planks.length, up = Array(n).fill(''), down = Array(n).fill('')
        const draw = (at, say, vars, tone = {}, ups = {}, downs = {}) => ({ at, say, vars, planks: { cells: planks, tone }, up: { cells: up, tone: ups }, down: { cells: down, tone: downs } })
        yield draw('begin', 'Two numbers for each plank, because it matters how the fence arrived there: with a step up only a step down may follow, and the other way round.', {})
        let best = 0
        for (let i = 0; i < n; i++) {
          const top = (list, fits) => range(0, i).filter((j) => fits(planks[j])).reduce((a, j) => (a < 0 || list[j] > list[a] ? j : a), -1)
          const a = top(down, (h) => h < planks[i]), b = top(up, (h) => h > planks[i])
          up[i] = a < 0 ? 1 : down[a] + 1
          down[i] = b < 0 ? 1 : up[b] + 1
          best = Math.max(best, up[i], down[i])
          const says = [a < 0 ? 'no plank before it is lower, so up is 1.' : `up from ${planks[a]}, which has down ${down[a]}: up is ${up[i]}.`, b < 0 ? 'None before it is higher, so down is 1.' : `Down from ${planks[b]}, which has up ${up[b]}: down is ${down[i]}.`]
          yield draw(i ? ['up', ...(a < 0 ? [] : ['up-on']), 'down', ...(b < 0 ? [] : ['down-on'])] : 'begin', i ? `${planks[i]}: ${says.join(' ')}` : `${planks[0]} is the first plank. It stands alone, and both numbers are 1.`, { i, best }, { pair: [a, b].filter((j) => j >= 0), now: [i] }, { good: [i], pair: b < 0 ? [] : [b] }, { good: [i], pair: a < 0 ? [] : [a] })
        }
        yield draw('end', `The largest number in both rows is ${best}, so ${planksOf(best)} can stay.`, { best }, {}, { good: range(0, n).filter((i) => up[i] === best) }, { good: range(0, n).filter((i) => down[i] === best) })
        return best
      },
      code: {
        python: `
def most_planks(planks):
    n, best = len(planks), 1
    up, down = [1] * n, [1] * n                          #@ begin
    for i in range(n):
        for j in range(i):
            if planks[j] < planks[i]:                    #@ up
                up[i] = max(up[i], down[j] + 1)          #@ up-on
            elif planks[j] > planks[i]:                  #@ down
                down[i] = max(down[i], up[j] + 1)        #@ down-on
        best = max(best, up[i], down[i])
    return best                                          #@ end
`,
        js: `
function mostPlanks(planks) {
  const n = planks.length;
  const up = new Array(n).fill(1), down = new Array(n).fill(1);   //@ begin
  let best = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (planks[j] < planks[i] && down[j] + 1 > up[i]) {  //@ up
        up[i] = down[j] + 1;                             //@ up-on
      } else if (planks[j] > planks[i] && up[j] + 1 > down[i]) {  //@ down
        down[i] = up[j] + 1;                             //@ down-on
      }
    }
    best = Math.max(best, up[i], down[i]);
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostPlanks(int[] planks) {
    int n = planks.length, best = 1;
    int[] up = new int[n], down = new int[n];
    Arrays.fill(up, 1);                                  //@ begin
    Arrays.fill(down, 1);                                //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < i; j++) {
        if (planks[j] < planks[i]) {                     //@ up
          up[i] = Math.max(up[i], down[j] + 1);          //@ up-on
        } else if (planks[j] > planks[i]) {              //@ down
          down[i] = Math.max(down[i], up[j] + 1);        //@ down-on
        }
      }
      best = Math.max(best, Math.max(up[i], down[i]));
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPlanks(const vector<int>& planks) {
  int n = planks.size(), best = 1;
  vector<int> up(n, 1), down(n, 1);                      //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      if (planks[j] < planks[i]) {                       //@ up
        up[i] = max(up[i], down[j] + 1);                 //@ up-on
      } else if (planks[j] > planks[i]) {                //@ down
        down[i] = max(down[i], up[j] + 1);               //@ down-on
      }
    }
    best = max({best, up[i], down[i]});
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'follow-the-slope',
      name: 'Follow the slope to its end',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk along the fence. Each plank is compared with its left neighbour only, and two numbers are kept in all.',
      idea: [
        'Look at the heights as a line of slopes. As long as it climbs, a fence that ends on the slope loses nothing by moving its last plank further up: from a higher plank more planks can be reached with a step down. So a whole slope counts for one step, however many planks lie on it.',
        'Keep only `up` and `down`, the most planks so far with a last step up and with a last step down. A plank higher than its neighbour sets `up = down + 1`, a lower one sets `down = up + 1`. On a slope that goes on this gives the same number again.',
      ],
      right: 'Say the new plank is higher than its neighbour. Take the longest fence so far whose last step goes down. If it ends in a plank that is not lower than the new one, exchange that plank for the neighbour, which is lower still. Now the new plank can follow, so `down + 1` is reached. More cannot be, because without its last plank every such fence ends with a step down. If the new plank is not higher, its neighbour is just as good an end for a step up, so `up` stays.',
      use: 'Always for this question. It also works while the heights are still coming in, because nothing old is ever looked at again.',
      views: { planks: { type: 'row', label: 'planks', bars: true }, most: { type: 'map', label: 'most planks, by the direction of the last step' } },
      *steps({ planks }) {
        const n = planks.length, fence = [0]
        let up = 1, down = 1
        const draw = (at, say, tone, now) => ({ at, say, vars: { up, down }, planks: { cells: planks, tone }, most: { pairs: [['up', up], ['down', down]], tone: now ? { good: [now] } : {} } })
        const gone = (i) => range(0, i).filter((k) => !fence.includes(k))
        yield draw('begin', `The first plank, ${planks[0]}, stands alone. No step yet, so both numbers are 1.`, { good: [0] })
        for (let i = 1; i < n; i++) {
          const way = Math.sign(planks[i] - planks[i - 1]), end = fence.at(-1), name = way > 0 ? 'up' : 'down', from = way > 0 ? 'down' : 'up'
          if (!way) { yield draw('look', `${planks[i]} is as high as its neighbour. That is no step, and neither number changes.`, { good: [...fence], bad: [i], gone: gone(i) }); continue }
          const old = way > 0 ? up : down, base = way > 0 ? down : up
          if (way > 0) up = down + 1; else down = up + 1
          const on = old === base + 1
          if (on) fence.pop()
          fence.push(i)
          yield draw(['look', name], on ? `${planks[i]}: the slope goes on ${name}. ${name} = ${from} + 1 is ${base + 1} again. Only the end moves, from ${planks[end]} to ${planks[i]}.` : `${planks[i]}: a step ${name}, ${base === 1 ? 'the first step there is' : `and the last one went ${from}`}. So ${name} = ${from} + 1 = ${base + 1}.`, { good: fence.slice(0, -1), now: [i], gone: gone(i) }, name)
        }
        const best = Math.max(up, down)
        yield draw('end', `The larger number is ${best}. ${best > 1 ? `What stays are both ends and the turning points: ${fence.map((k) => planks[k]).join(', ')}.` : 'Without any step a single plank stays.'}`, { good: [...fence], gone: range(0, n).filter((k) => !fence.includes(k)) }, up >= down ? 'up' : 'down')
        return best
      },
      code: {
        python: `
def most_planks(planks):
    up = down = 1                                #@ begin
    for i in range(1, len(planks)):              #@ look
        if planks[i] > planks[i - 1]:
            up = down + 1                        #@ up
        elif planks[i] < planks[i - 1]:
            down = up + 1                        #@ down
    return max(up, down)                         #@ end
`,
        js: `
function mostPlanks(planks) {
  let up = 1, down = 1;                          //@ begin
  for (let i = 1; i < planks.length; i++) {      //@ look
    if (planks[i] > planks[i - 1]) {
      up = down + 1;                             //@ up
    } else if (planks[i] < planks[i - 1]) {
      down = up + 1;                             //@ down
    }
  }
  return Math.max(up, down);                     //@ end
}
`,
        java: `
class Solution {
  static int mostPlanks(int[] planks) {
    int up = 1, down = 1;                        //@ begin
    for (int i = 1; i < planks.length; i++) {    //@ look
      if (planks[i] > planks[i - 1]) {
        up = down + 1;                           //@ up
      } else if (planks[i] < planks[i - 1]) {
        down = up + 1;                           //@ down
      }
    }
    return Math.max(up, down);                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPlanks(const vector<int>& planks) {
  int up = 1, down = 1;                          //@ begin
  for (size_t i = 1; i < planks.size(); i++) {   //@ look
    if (planks[i] > planks[i - 1]) {
      up = down + 1;                             //@ up
    } else if (planks[i] < planks[i - 1]) {
      down = up + 1;                             //@ down
    }
  }
  return max(up, down);                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for the longest zigzag without taking planks out',
      js: `
function mostPlanks(planks) {
  let best = 1, run = 1, last = 0;
  for (let i = 1; i < planks.length; i++) {
    const way = Math.sign(planks[i] - planks[i - 1]);
    run = way === 0 ? 1 : way === -last ? run + 1 : 2;
    last = way;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Counts a turn only where two neighbouring steps differ',
      js: `
function mostPlanks(planks) {
  if (new Set(planks).size === 1) return 1;
  let count = 2;
  for (let i = 2; i < planks.length; i++) {
    if ((planks[i] - planks[i - 1]) * (planks[i - 1] - planks[i - 2]) < 0) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Lets the first step only go up',
      js: `
function mostPlanks(planks) {
  let count = 1, end = planks[0], up = true;
  for (const plank of planks) {
    if (up ? plank > end : plank < end) { count++; up = !up; end = plank; }
    else if (up ? plank < end : plank > end) end = plank;
  }
  return count;
}
`,
    },
    {
      name: 'Always counts both ends of the fence',
      js: `
function mostPlanks(planks) {
  let count = 2, last = 0;
  for (let i = 1; i < planks.length; i++) {
    const way = Math.sign(planks[i] - planks[i - 1]);
    if (way && last && way !== last) count++;
    if (way) last = way;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring only planks that stand side by side already', text: 'You may take planks out. A long climb breaks a zigzag only as long as all its planks stand. With just its two ends left it is a single step.', wrong: 'Looks for the longest zigzag without taking planks out', shows: { planks: [1, 5, 2, 3, 4, 1] } },
    { title: 'Losing a turn on a flat top', text: 'In 2, 6, 6, 3 the step up and the step down do not follow each other directly, there is a step of 0 between them. Compare with the last step that really went somewhere.', wrong: 'Counts a turn only where two neighbouring steps differ', shows: { planks: [2, 6, 6, 3] } },
    { title: 'Fixing the first direction', text: 'Nobody says that the fence has to begin with a step up. Keeping one number for each direction answers both questions at once.', wrong: 'Lets the first step only go up', shows: { planks: [5, 1] } },
    { title: 'Counting both ends of a flat fence', text: 'Counting the turns and adding 2 for the ends is right as soon as there is one step. If all planks are equally high, only one can stay.', wrong: 'Always counts both ends of the fence', shows: { planks: [4, 4] } },
  ],
  questions: [
    { q: 'Is this the same as counting peaks and valleys?', a: 'Yes. What stays are the first plank, one plank at each turn of the line, and the last one. A flat top or a flat valley counts as one turn. If all planks are equally high the answer is 1.' },
    { q: 'Why is one look back enough here, but not for a rising selection?', a: 'For a rising selection a small end and a long selection pull in different directions, so many ends have to be kept. Here a new plank on the slope is a better end than the one before it and costs nothing, so the old one can be forgotten.' },
    { q: 'How do I get the planks and not only their number?', a: 'Keep a list. When the direction changes, append the new plank. When the slope goes on, replace the last entry by it. A plank as high as its neighbour changes nothing.' },
    { q: 'What if the fence already has to alternate and only a stretch is asked for?', a: 'Then planks must not be taken out, and it is a question about neighbours: walk along and begin to count again wherever a step is flat or goes the same way as the one before.' },
  ],
  related: ['longest-up-and-down-selection', 'longest-rising-stretch', 'longest-increasing-subsequence', 'buy-and-sell-as-often-as-you-like'],
}
