const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sorted = (xs) => [...xs].sort((a, b) => a - b)
const holesOf = (n) => (n === 1 ? '1 pothole' : `${n} potholes`)
const NEVER = 1000000000
// The fewest potholes for each place up to the end.
const costs = (length, shortest, longest, potholes) => {
  const best = Array(length).fill(NEVER), holes = new Set(potholes)
  best[0] = 0
  for (let x = 1; x < length; x++) {
    for (let step = shortest; step <= Math.min(longest, x); step++) best[x] = Math.min(best[x], best[x - step])
    if (holes.has(x)) best[x]++
  }
  return best
}
const shown = (v) => (v >= NEVER ? '–' : v)
// Ten places of the road with their costs, the last one is `end`.
const ruler = (best, holes, end, upTo = end, tone = {}) => {
  const from = Math.max(0, Math.min(best.length - 10, end - 9)), places = range(from, Math.min(best.length, from + 10)), at = (xs) => xs.filter((x) => places.includes(x)).map((x) => [1, x - from])
  return { rows: [places.map((x) => (holes.has(x) ? 'x' : '')), places.map((x) => (x <= upTo ? shown(best[x]) : ''))], top: places, tone: { bad: places.filter((x) => holes.has(x)).map((x) => [0, x - from]), ...Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, at(xs)])) } }
}
const road = (length, potholes, here = null, to = length) => ({ from: 0, to, points: sorted(potholes), tone: { bad: potholes }, at: { [here === null ? 'end' : 'here']: here ?? length } })
const someOf = (r, count, low, high) => { const got = new Set(); while (got.size < Math.min(count, high - low + 1)) got.add(r.int(low, high)); return [...got] }

export default {
  rank: 19032,
  title: 'Long road with few potholes',
  also: ['jump over a long bridge with obstacles', 'coordinate compression of long gaps', 'fewest obstacles with jumps of bounded length'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { 'dp-sequences': 'climbing-stairs' },
  tags: ['dynamic programming', 'remainders', 'maths', 'coordinate compression'],
  topics: [],
  about: 'A walking machine crosses a billion metres of road, step by step. Plan its steps so that it treads into as few potholes as possible.',

  task: [
    'You steer a walking machine along a straight road. It begins at place 0, and each step takes it a whole number of metres forward, at least `shortest` and at most `longest`. You choose the size of every step anew.',
    '`potholes` lists the places with a pothole, in any order. A pothole only counts if the machine puts its foot right into it. Stepping over it costs nothing. The walk is over as soon as the machine stands at the place `length` or beyond it.',
    'Return the smallest possible number of potholes it has to step into.',
  ],
  call: {
    name: 'fewestPotholes',
    takes: {
      length: { type: 'int', label: 'Length of the road in metres', min: 2, max: 1000000000, most: 30 },
      shortest: { type: 'int', label: 'Shortest step', min: 1, max: 10, most: 5 },
      longest: { type: 'int', label: 'Longest step', min: 1, max: 10, most: 5 },
      potholes: { type: 'int[]', label: 'Places with a pothole', min: 1, max: 999999999, least: 1, upTo: 1000, most: 6 },
    },
    gives: 'int',
    valid({ length, shortest, longest, potholes }) {
      if (shortest > longest) return 'The shortest step can’t be larger than the longest.'
      if (potholes.some((p) => p >= length)) return 'All potholes lie before the end of the road.'
      if (new Set(potholes).size < potholes.length) return 'Each place has at most one pothole.'
      return undefined
    },
  },
  examples: [
    { in: { length: 26, shortest: 2, longest: 3, potholes: [19, 3, 22, 2, 20, 6] }, out: 1, why: 'The first step leads into 2 or 3, there is no other choice. Afterwards all others can be avoided, for example with 3, 5, 8, 10, 12, 15, 18, 21, 24, 26.' },
    { in: { length: 30, shortest: 4, longest: 4, potholes: [8, 13, 20, 12, 27] }, out: 3, why: 'With only one step size the machine treads on 4, 8, 12, 16, 20, 24, 28. Three of these have a pothole.' },
    { in: { length: 11, shortest: 4, longest: 5, potholes: [4, 8, 10] }, out: 0, why: '0, 5, 9, and the next step leads to 13. That is beyond the end, which is fine.' },
  ],
  limits: [
    { is: 'The road is up to 1,000,000,000 metres long', so: 'A table with a field for each metre needs gigabytes of memory. But most of the road is empty.', met: ({ length }) => length > 100000000 },
    { is: 'There are 1 to 1,000 potholes', so: 'Only the surroundings of the potholes matter. If each of them costs a few hundred steps, you are done at once.' },
    { is: 'A step is at most 10 metres', so: 'What comes next depends on the last 10 places only.' },
  ],
  hints: [
    'On a short road you would fill a table: the fewest potholes up to each place. Which older fields does a new one depend on?',
    'Write this table down for a long stretch without potholes. What happens to the values after a while, and why does it stay like that?',
    'After some metres every place costs the same. So you can leave out the middle of each long empty stretch. Only if `shortest` equals `longest` the values never become equal, and that case can be counted directly.',
  ],
  asks: {
    views: { road: { type: 'line', label: 'the road, potholes in red' }, steps: { type: 'row', label: 'places where the foot comes down', index: false } },
    *steps({ length, potholes }) {
      const draw = (say, feet, bad = []) => ({ say, road: { from: 0, to: length, points: sorted([...new Set([...potholes, ...feet])]), tone: { bad: potholes.filter((p) => !feet.includes(p) || bad.includes(p)), good: feet.filter((p) => !bad.includes(p)) }, at: { end: length } }, steps: { cells: feet.length ? feet : [''], tone: { bad: bad.map((p) => feet.indexOf(p)) } } })
      yield draw('A road of 26 metres with six potholes. The machine begins at 0 and takes steps of 2 or 3 metres.', [])
      yield draw('The first step leads to 2 or to 3, and both have a pothole. That one can’t be avoided.', [3], [3])
      yield draw('From 3 it goes on to 5 and 8. The pothole at 6 lies between them, and stepping over it costs nothing.', [3, 5, 8], [3])
      yield draw('19 and 20 are side by side. A step of 3 from 18 to 21 passes over both.', [3, 5, 8, 10, 12, 15, 18, 21], [3])
      yield draw('24 is free, and the next step reaches the end. Going beyond 26 would be allowed as well. Return 1.', [3, 5, 8, 10, 12, 15, 18, 21, 24], [3])
    },
  },
  hidden: [
    { name: 'Over with the first step', in: { length: 2, shortest: 3, longest: 5, potholes: [1] }, breaks: 'Waiting for the foot to come down on the last metre. The first step already leads beyond the road.', catches: ['Wants to land exactly on the end'] },
    { name: 'The end can’t be met', in: { length: 7, shortest: 4, longest: 5, potholes: [6, 4] }, breaks: 'The same with a place that no steps lead to. 5 and then 9 or 10 is the way.', catches: ['Wants to land exactly on the end'] },
    { name: 'A pothole at every place', in: { length: 7, shortest: 2, longest: 3, potholes: [1, 2, 3, 4, 5, 6] }, breaks: 'Counting places without a way. 1 can’t be reached, and with steps of 3 only 3 and 6 are trodden on.' },
    { name: 'A clean step that leads astray', in: { length: 13, shortest: 2, longest: 3, potholes: [6, 5, 11] }, breaks: 'Taking the longest step that is clean just now. From 3 both 5 and 6 are bad. Two steps of 2 lead to 4, and from there 7 is free.', catches: ['Takes the longest clean step'] },
    { name: 'A gap that looks long enough', in: { length: 21, shortest: 4, longest: 5, potholes: [16, 13, 17, 15] }, breaks: 'Shortening the empty stretch in front of 13 to 10 metres. With steps of 4 and 5 the 11 can’t be reached, but the 12 can, and that is what counts here.', catches: ['Folds too much'] },
    { name: 'No way round the group', in: { length: 23, shortest: 5, longest: 6, potholes: [15, 17, 18, 16] }, breaks: 'Shortening the first 15 metres to 12. From 10, 11 and 12 every step of 5 or 6 ends at 15 to 18, but after the cut the walk seems to slip past.', catches: ['Folds too much'] },
    { name: 'One place to leap from', in: { length: 38, shortest: 4, longest: 5, potholes: [32, 30, 33, 31] }, breaks: 'Shortening the first 30 metres to 12, without a run-up. Only a step of 5 from 29 passes over all four, and after the cut this place is 11, which steps of 4 and 5 miss.', catches: ['Forgets the run-up'] },
    { name: 'Nine in a row, one place to leap from', in: { length: 200, shortest: 9, longest: 10, potholes: [154, 150, 158, 152, 156, 151, 157, 153, 155] }, breaks: 'The same with steps of 9 and 10. Only 149 leads over the group. If just 72 metres of the gap stay, it becomes 71, the last place that can’t be reached.', catches: ['Forgets the run-up'] },
    { name: 'Steps of one metre', in: { length: 6, shortest: 1, longest: 1, potholes: [5, 2] }, breaks: 'Looking for a way round. With steps of 1 the foot comes down everywhere, so every pothole counts.' },
    { name: 'One step size, long gaps', in: { length: 30, shortest: 3, longest: 3, potholes: [28, 27, 14] }, breaks: 'Shortening a gap although there is only one step size. 27 is a multiple of 3, and after the cut it may be none.', catches: ['Folds with a single step size too'] },
    { name: 'A billion metres, one step size', make: () => ({ length: 1000000000, shortest: 7, longest: 7, potholes: [999999994, 700000000, 1, 14, 690000001, 600000001, 800000003, 500] }), want: () => 3, breaks: 'Waiting until all places cost the same. With one step size that never happens, and a loop over a billion metres is too slow.', catches: ['every-metre', 'Folds with a single step size too'] },
    { name: 'A billion metres, potholes at both ends', make: () => ({ length: 1000000000, shortest: 1, longest: 10, potholes: [...range(1, 11), ...range(999999990, 1000000000)] }), want: () => 2, breaks: 'Stopping behind the last pothole or in front of the first. Ten in a row can’t be stepped over, at the start and at the end.', catches: ['every-metre'] },
    { name: 'A billion metres, steps of 9 and 10', size: 1000, make: (r, n) => ({ length: 1000000000, shortest: 9, longest: 10, potholes: groups(r, n, 9, 10) }), breaks: 'Cutting the gaps down too far. It takes 72 metres until steps of 9 and 10 reach every place.', catches: ['every-metre', 'Folds too much', 'Leaves the potholes unsorted'] },
    { name: 'A billion metres, groups of potholes', size: 1000, make: 'random', breaks: 'Taking the next clean step each time. In every group another way through is the best.', catches: ['every-metre', 'Takes the longest clean step'] },
    { name: 'Most potholes, close together', size: 1000, make: (r, n) => ({ length: 4 * n, shortest: 3, longest: 5, potholes: someOf(r, n, 1, 4 * n - 1) }), breaks: 'Cutting gaps that are short anyway, or losing a pothole on the way.', catches: ['Takes the longest clean step'] },
  ],
  random: (r, n = null) => {
    const shortest = r.int(1, n ? 8 : 4), longest = r.int(shortest, n ? 10 : 5)
    if (n) return { length: 1000000000, shortest, longest: Math.max(longest, shortest + 1), potholes: groups(r, n, shortest, Math.max(longest, shortest + 1)) }
    const length = r.int(6, 28)
    return { length, shortest, longest, potholes: someOf(r, r.int(1, 6), 1, length - 1) }
  },
  worst: (n) => ({ length: 1000 * n + 1000, shortest: 9, longest: 10, potholes: range(0, n).map((i) => 1000 * i + 500) }),

  approaches: [
    {
      id: 'every-metre',
      name: 'A table with every metre',
      time: 'O(L · b)', space: 'O(L)', growth: false,
      cost: 'L is the length of the road and b the longest step. A billion metres make ten billion comparisons and need gigabytes of memory.',
      idea: [
        'For each place ask for the fewest potholes on the way there. The last step came from `shortest` to `longest` metres further back. So take the smallest of these older values, and add 1 if the place itself has a pothole.',
        'The walk ends with a step over the end of the road. It can begin at any of the last `longest` places, so the smallest value among them is the answer.',
      ],
      right: 'Each walk to a place has a last step, and what comes before it is a walk to one of the places further back. For those the smallest numbers are known already, so the best of them, plus the pothole here, is the smallest number for this place. From each of the last places the longest step leads over the end.',
      use: 'For roads of up to some million metres. The next two ways use the same table, but leave out most of it.',
      views: { road: { type: 'line', label: 'the road, potholes in red' }, table: { type: 'grid', look: 'map', label: 'x: a pothole, below: the fewest so far' } },
      *steps({ length, shortest, longest, potholes }) {
        const best = costs(length, shortest, longest, potholes), holes = new Set(potholes)
        yield { at: 'begin', say: 'The machine stands at 0 and has met no pothole. For all other places nothing is known yet.', vars: {}, road: road(length, potholes, 0), table: ruler(best, holes, 0, 0, { now: [0] }) }
        for (let x = 1; x < length; x++) {
          const from = range(shortest, Math.min(longest, x) + 1).map((s) => x - s).reverse(), low = Math.min(NEVER, ...from.map((y) => best[y]))
          const say = low >= NEVER ? `${x}: no step leads here${from.length ? `, because ${from.length === 1 ? `${from[0]} can’t be reached` : 'none of the places behind can be reached'}` : ', it is too close to the start'}.` : `${x}: ${from.length === 1 ? `the step from ${from[0]} brings ${low}` : `the best of ${from.join(', ')} has ${low}`}.${holes.has(x) ? ` The pothole here adds 1, so ${best[x]}.` : ''}`
          yield { at: [...(from.length ? ['look'] : []), ...(holes.has(x) ? ['hole'] : [])], say, vars: {}, road: road(length, potholes, x), table: ruler(best, holes, x, x, { now: [x], pair: from }) }
        }
        const last = range(Math.max(0, length - longest), length), answer = Math.min(...last.map((x) => best[x]))
        yield { at: 'end', say: `From ${last.length === 1 ? `${last[0]}` : `${last.join(', ')}`} a step of ${longest} leads over the end. The smallest value there is ${answer}.`, vars: {}, road: road(length, potholes), table: ruler(best, holes, length - 1, length - 1, { good: last }) }
        return answer
      },
      code: {
        python: `
def fewest_potholes(length, shortest, longest, potholes):
    NEVER = 1_000_000_000
    holes = set(potholes)
    best = [NEVER] * length                            #@ begin
    best[0] = 0                                        #@ begin
    for x in range(1, length):
        for step in range(shortest, min(longest, x) + 1):
            best[x] = min(best[x], best[x - step])     #@ look
        if x in holes:
            best[x] += 1                               #@ hole
    return min(best[max(0, length - longest):])        #@ end
`,
        js: `
function fewestPotholes(length, shortest, longest, potholes) {
  const NEVER = 1000000000;
  const holes = new Set(potholes);
  const best = new Array(length).fill(NEVER);          //@ begin
  best[0] = 0;                                         //@ begin
  for (let x = 1; x < length; x++) {
    for (let step = shortest; step <= Math.min(longest, x); step++) {
      best[x] = Math.min(best[x], best[x - step]);     //@ look
    }
    if (holes.has(x)) best[x]++;                       //@ hole
  }
  return Math.min(...best.slice(Math.max(0, length - longest)));  //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

class Solution {
  static int fewestPotholes(int length, int shortest, int longest, int[] potholes) {
    final int NEVER = 1000000000;
    Set<Integer> holes = new HashSet<>();
    for (int p : potholes) holes.add(p);
    int[] best = new int[length];                      //@ begin
    Arrays.fill(best, NEVER);                          //@ begin
    best[0] = 0;                                       //@ begin
    for (int x = 1; x < length; x++) {
      for (int step = shortest; step <= Math.min(longest, x); step++) {
        best[x] = Math.min(best[x], best[x - step]);   //@ look
      }
      if (holes.contains(x)) best[x]++;                //@ hole
    }
    int answer = NEVER;
    for (int x = Math.max(0, length - longest); x < length; x++) {
      answer = Math.min(answer, best[x]);              //@ end
    }
    return answer;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestPotholes(int length, int shortest, int longest, vector<int> potholes) {
  const int NEVER = 1000000000;
  unordered_set<int> holes(potholes.begin(), potholes.end());
  vector<int> best(length, NEVER);                     //@ begin
  best[0] = 0;                                         //@ begin
  for (int x = 1; x < length; x++) {
    for (int step = shortest; step <= min(longest, x); step++) {
      best[x] = min(best[x], best[x - step]);          //@ look
    }
    if (holes.count(x)) best[x]++;                     //@ hole
  }
  return *min_element(best.begin() + max(0, length - longest), best.end());  //@ end
}
`,
      },
    },
    {
      id: 'fold-the-road',
      name: 'Fold the empty stretches',
      time: 'O(m log m + m · b³)', space: 'O(m · b²)', growth: false,
      cost: 'Each of the m potholes keeps at most 92 metres of road in front of it, and each metre looks at up to b older places. For 1,000 potholes that is less than a million looks.',
      idea: [
        'On an empty stretch nothing new happens. Some metres behind a pothole every place can be reached, and all at the same lowest cost. So the middle of a long stretch can be taken out like a fold in a map.',
        'How much has to stay? With steps of a and a + 1 metres, k steps reach everything from k · a to k · (a + 1). From k = a − 1 on these ranges leave no holes. So every distance from a · (a − 1) on can be walked. Add the longest step twice, once to get away from the last pothole and once for the run-up to the next.',
        'Shorten each larger gap to this length, and fill the table for the folded road. If there is only one step size, don’t fold: the machine treads on its multiples, so just count the potholes there.',
      ],
      right: 'Every walk over a pothole at p puts a foot on one of the `longest` places behind it. From each of these, all places that are at least a · (a − 1) further can be reached without a pothole. So from p + `longest` + a · (a − 1) on, each place costs the same, namely the least of those first places. Near the next pothole only the `longest` places in front of it matter. On the folded road they still lie in the part where all cost the same, with the same value as on the real road.',
      use: 'When a table would be right but almost all of it is empty. Ask from where on the values repeat, and keep only that much.',
      views: { road: { type: 'line', label: 'the real road' }, folded: { type: 'line', label: 'the folded road' }, table: { type: 'grid', look: 'map', label: 'fewest potholes on the folded road' } },
      *steps({ length, shortest, longest, potholes }) {
        const empty = { rows: [Array(10).fill(''), Array(10).fill('')] }
        if (shortest === longest) {
          const hit = potholes.filter((p) => p % longest === 0)
          yield { at: 'same', say: `All steps are ${longest} long, so the foot comes down on the multiples of ${longest}. ${holesOf(hit.length)} ${hit.length === 1 ? 'lies' : 'lie'} on one.`, vars: {}, road: { ...road(length, potholes), tone: { bad: hit } }, folded: { from: 0, to: length, points: [], at: {} }, table: empty }
          return hit.length
        }
        const far = shortest * (shortest - 1) + 2 * longest, order = sorted(potholes), folded = []
        let before = 0, place = 0
        const draw = (at, say, here, table = empty) => ({ at, say, vars: { far }, road: road(length, potholes, here), folded: { from: 0, to: length, points: [...folded], tone: { bad: [...folded] }, at: { here: place } }, table })
        yield draw('begin', `A gap never has to be longer than ${shortest} · ${shortest - 1} + 2 · ${longest} = ${far} metres. Sort the potholes and go through the gaps.`, 0)
        for (const p of order) {
          const gap = p - before
          place += Math.min(gap, far); before = p; folded.push(place)
          yield draw('fold', gap > far ? `From ${p - gap} to ${p} it is ${gap} metres. Only ${far} stay, so this pothole moves to ${place}.` : `The gap in front of ${p} has ${gap === 1 ? '1 metre' : `${gap} metres`} and stays. On the folded road it lies at ${place}.`, p)
        }
        const rest = length - before, end = place + Math.min(rest, far), best = costs(end, shortest, longest, folded), holes = new Set(folded)
        place = end
        yield draw('rest', `${rest} ${rest === 1 ? 'metre follows' : 'metres follow'} behind the last pothole${rest > far ? `, and ${far} of them stay` : ''}. The folded road ends at ${end}.`, length)
        let from = 0
        for (const p of [...folded, end]) {
          const upTo = Math.min(p, end - 1), part = range(Math.max(from, upTo - 9), upTo + 1), last = range(Math.max(0, p - longest), p), flat = last.length === longest && last.every((x) => best[x] === best[last[0]])
          place = p
          yield draw(p < end ? ['table', 'hole'] : ['table', 'end'], p < end ? `Fill the table up to ${p}. ${best[p] >= NEVER ? 'No step leads there' : `There the cost is ${best[p]}`}${flat ? `, and right in front of it all places have ${best[last[0]]}` : ''}.` : `The last ${longest} places can reach the end. The smallest of them has ${Math.min(...last.map((x) => best[x]))}, and that is the answer.`, null, ruler(best, holes, upTo, upTo, p < end ? { now: [p], pair: last } : { good: last, kept: part.filter((x) => !last.includes(x)) }))
          from = p + 1
        }
        return Math.min(...best.slice(Math.max(0, end - longest)))
      },
      code: {
        python: `
def fewest_potholes(length, shortest, longest, potholes):
    if shortest == longest:
        return sum(p % longest == 0 for p in potholes)  #@ same
    NEVER = 1_000_000_000
    far = shortest * (shortest - 1) + 2 * longest      #@ begin
    holes, before, place = set(), 0, 0
    for p in sorted(potholes):
        place += min(p - before, far)                  #@ fold
        before = p
        holes.add(place)                               #@ fold
    end = place + min(length - before, far)            #@ rest

    best = [NEVER] * end
    best[0] = 0
    for x in range(1, end):
        for step in range(shortest, min(longest, x) + 1):
            best[x] = min(best[x], best[x - step])     #@ table
        if x in holes:
            best[x] += 1                               #@ hole
    return min(best[max(0, end - longest):])           #@ end
`,
        js: `
function fewestPotholes(length, shortest, longest, potholes) {
  if (shortest === longest) {
    return potholes.filter((p) => p % longest === 0).length;  //@ same
  }
  const NEVER = 1000000000;
  const far = shortest * (shortest - 1) + 2 * longest;  //@ begin
  const holes = new Set();
  let before = 0, place = 0;
  for (const p of [...potholes].sort((a, b) => a - b)) {
    place += Math.min(p - before, far);                //@ fold
    before = p;
    holes.add(place);                                  //@ fold
  }
  const end = place + Math.min(length - before, far);  //@ rest

  const best = new Array(end).fill(NEVER);
  best[0] = 0;
  for (let x = 1; x < end; x++) {
    for (let step = shortest; step <= Math.min(longest, x); step++) {
      best[x] = Math.min(best[x], best[x - step]);     //@ table
    }
    if (holes.has(x)) best[x]++;                       //@ hole
  }
  return Math.min(...best.slice(Math.max(0, end - longest)));  //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

class Solution {
  static int fewestPotholes(int length, int shortest, int longest, int[] potholes) {
    if (shortest == longest) {
      return (int) Arrays.stream(potholes).filter(p -> p % longest == 0).count();  //@ same
    }
    final int NEVER = 1000000000;
    int far = shortest * (shortest - 1) + 2 * longest;  //@ begin
    int[] order = potholes.clone();
    Arrays.sort(order);
    Set<Integer> holes = new HashSet<>();
    int before = 0, place = 0;
    for (int p : order) {
      place += Math.min(p - before, far);              //@ fold
      before = p;
      holes.add(place);                                //@ fold
    }
    int end = place + Math.min(length - before, far);  //@ rest

    int[] best = new int[end];
    Arrays.fill(best, NEVER);
    best[0] = 0;
    for (int x = 1; x < end; x++) {
      for (int step = shortest; step <= Math.min(longest, x); step++) {
        best[x] = Math.min(best[x], best[x - step]);   //@ table
      }
      if (holes.contains(x)) best[x]++;                //@ hole
    }
    int answer = NEVER;
    for (int x = Math.max(0, end - longest); x < end; x++) {
      answer = Math.min(answer, best[x]);              //@ end
    }
    return answer;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestPotholes(int length, int shortest, int longest, vector<int> potholes) {
  if (shortest == longest) {
    return count_if(potholes.begin(), potholes.end(),  //@ same
                    [&](int p) { return p % longest == 0; });  //@ same
  }
  const int NEVER = 1000000000;
  int far = shortest * (shortest - 1) + 2 * longest;   //@ begin
  sort(potholes.begin(), potholes.end());
  unordered_set<int> holes;
  int before = 0, place = 0;
  for (int p : potholes) {
    place += min(p - before, far);                     //@ fold
    before = p;
    holes.insert(place);                               //@ fold
  }
  int end = place + min(length - before, far);         //@ rest

  vector<int> best(end, NEVER);
  best[0] = 0;
  for (int x = 1; x < end; x++) {
    for (int step = shortest; step <= min(longest, x); step++) {
      best[x] = min(best[x], best[x - step]);          //@ table
    }
    if (holes.count(x)) best[x]++;                     //@ hole
  }
  return *min_element(best.begin() + max(0, end - longest), best.end());  //@ end
}
`,
      },
    },
    {
      id: 'skip-when-level',
      name: 'Skip ahead when all last places cost the same',
      time: 'O(m log m + m · b³)', space: 'O(m + b)', growth: false,
      cost: 'After each pothole the machine goes on metre by metre for at most 92 places until it can skip. Besides the sorted potholes only the last b values are kept.',
      idea: [
        'A new value only needs the last `longest` ones. So keep just these in a short row, and push it along the road.',
        'If all values in the row are equal and no pothole comes next, the new value is the same again, and so are all that follow. So jump straight to the next pothole, or to the end of the road.',
        'You need not know how long it takes until the row is level. It happens by itself. Only with a single step size it never does, so count that case by its multiples.',
      ],
      right: 'What lies ahead can’t see more of the past than the last `longest` places. If they all have the value v, the next place without a pothole takes the smallest of some of them, which is v, and the row looks as before. So skipping gives exactly what walking would give. It comes soon enough, because with two step sizes next to each other, a and a + 1, all distances from a · (a − 1) on can be walked, so the same cheapest place behind the pothole soon reaches all of them.',
      use: 'Here. It needs no formula for the distance, and it works the same for other costs, as long as the values settle down.',
      views: { road: { type: 'line', label: 'the road, potholes in red' }, last: { type: 'row', label: 'the last places, the newest on the right', index: false } },
      *steps({ length, shortest, longest, potholes }) {
        if (shortest === longest) {
          const hit = potholes.filter((p) => p % longest === 0)
          yield { at: 'same', say: `Only steps of ${longest}: the machine treads on all multiples of ${longest} and nowhere else. ${hit.length || 'None'} of them ${hit.length === 1 ? 'has' : 'have'} a pothole.`, vars: {}, road: { ...road(length, potholes), tone: { bad: hit } }, last: { cells: hit.length ? hit : ['none'] } }
          return hit.length
        }
        const order = sorted(potholes)
        let last = [...Array(longest - 1).fill(NEVER), 0], place = 1, i = 0
        const draw = (at, say, here, tone = {}) => ({ at, say, vars: { place }, road: road(length, potholes, here), last: { cells: last.map(shown), tone } })
        yield draw('begin', `Keep the values of the last ${longest} places. Only the start is known, with 0. In front of it there is no road.`, 0, { now: [longest - 1] })
        while (place < length) {
          const following = order[i] ?? length
          if (place < following && Math.min(...last) === Math.max(...last)) {
            const from = place
            place = following
            yield draw('skip', `All ${longest} places cost ${last[0]}, and that won’t change before ${i < order.length ? 'the next pothole' : 'the end'}. Skip from ${from} to ${following}.`, Math.min(place, length), { good: range(0, longest) })
            continue
          }
          const used = range(shortest, longest + 1).map((s) => longest - s).reverse(), low = Math.min(...used.map((k) => last[k])), here = low + (place === following ? 1 : 0), now = place, hole = place === following
          last = [...last.slice(1), here]
          if (hole) i++
          place++
          yield draw(hole ? ['look', 'hole', 'push'] : ['look', 'push'], low >= NEVER ? `${now}: no step leads here, so there is no value.` : `${now}: the cheapest step comes from a place with ${low}.${hole ? ` The pothole makes it ${here}.` : ''}`, now, { now: [longest - 1] })
        }
        const answer = Math.min(...last)
        yield draw('end', `The end is reached. From any of the last ${longest} places one step is enough, and the best has ${answer}.`, length, { good: range(0, longest).filter((k) => last[k] === answer) })
        return answer
      },
      code: {
        python: `
def fewest_potholes(length, shortest, longest, potholes):
    if shortest == longest:
        return sum(p % longest == 0 for p in potholes)  #@ same
    NEVER = 1_000_000_000
    holes = sorted(potholes) + [length]                #@ begin
    last = [NEVER] * (longest - 1) + [0]               #@ begin
    place, i = 1, 0                                    #@ begin
    while place < length:
        if place < holes[i] and min(last) == max(last):
            place = holes[i]                           #@ skip
            continue
        here = min(last[:longest - shortest + 1])      #@ look
        if place == holes[i]:
            here += 1                                  #@ hole
            i += 1                                     #@ hole
        last = last[1:] + [here]                       #@ push
        place += 1                                     #@ push
    return min(last)                                   #@ end
`,
        js: `
function fewestPotholes(length, shortest, longest, potholes) {
  if (shortest === longest) {
    return potholes.filter((p) => p % longest === 0).length;  //@ same
  }
  const NEVER = 1000000000;
  const holes = [...potholes].sort((a, b) => a - b);   //@ begin
  holes.push(length);                                  //@ begin
  const last = new Array(longest).fill(NEVER);         //@ begin
  last[longest - 1] = 0;                               //@ begin
  let place = 1, i = 0;                                //@ begin
  while (place < length) {
    if (place < holes[i] && Math.min(...last) === Math.max(...last)) {
      place = holes[i];                                //@ skip
      continue;
    }
    let here = Math.min(...last.slice(0, longest - shortest + 1));  //@ look
    if (place === holes[i]) {
      here++;                                          //@ hole
      i++;                                             //@ hole
    }
    last.shift();                                      //@ push
    last.push(here);                                   //@ push
    place++;                                           //@ push
  }
  return Math.min(...last);                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestPotholes(int length, int shortest, int longest, int[] potholes) {
    if (shortest == longest) {
      return (int) Arrays.stream(potholes).filter(p -> p % longest == 0).count();  //@ same
    }
    final int NEVER = 1000000000;
    int[] holes = Arrays.copyOf(potholes, potholes.length + 1);  //@ begin
    holes[potholes.length] = length;                   //@ begin
    Arrays.sort(holes);                                //@ begin
    int[] last = new int[longest];                     //@ begin
    Arrays.fill(last, NEVER);                          //@ begin
    last[longest - 1] = 0;                             //@ begin
    int place = 1, i = 0;                              //@ begin
    while (place < length) {
      int low = NEVER, high = 0, here = NEVER;
      for (int k = 0; k < longest; k++) {
        low = Math.min(low, last[k]);
        high = Math.max(high, last[k]);
        if (k <= longest - shortest) here = Math.min(here, last[k]);  //@ look
      }
      if (place < holes[i] && low == high) {
        place = holes[i];                              //@ skip
        continue;
      }
      if (place == holes[i]) {
        here++;                                        //@ hole
        i++;                                           //@ hole
      }
      System.arraycopy(last, 1, last, 0, longest - 1);  //@ push
      last[longest - 1] = here;                        //@ push
      place++;                                         //@ push
    }
    return Arrays.stream(last).min().getAsInt();       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestPotholes(int length, int shortest, int longest, vector<int> potholes) {
  if (shortest == longest) {
    return count_if(potholes.begin(), potholes.end(),  //@ same
                    [&](int p) { return p % longest == 0; });  //@ same
  }
  const int NEVER = 1000000000;
  vector<int> holes = potholes;                        //@ begin
  holes.push_back(length);                             //@ begin
  sort(holes.begin(), holes.end());                    //@ begin
  vector<int> last(longest, NEVER);                    //@ begin
  last.back() = 0;                                     //@ begin
  int place = 1, i = 0;                                //@ begin
  while (place < length) {
    auto [low, high] = minmax_element(last.begin(), last.end());
    if (place < holes[i] && *low == *high) {
      place = holes[i];                                //@ skip
      continue;
    }
    int here = *min_element(last.begin(), last.begin() + longest - shortest + 1);  //@ look
    if (place == holes[i]) {
      here++;                                          //@ hole
      i++;                                             //@ hole
    }
    last.erase(last.begin());                          //@ push
    last.push_back(here);                              //@ push
    place++;                                           //@ push
  }
  return *min_element(last.begin(), last.end());       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the longest clean step',
      js: `
function fewestPotholes(length, shortest, longest, potholes) {
  const holes = [...potholes].sort((a, b) => a - b), set = new Set(potholes);
  let x = 0, met = 0, i = 0;
  while (x < length) {
    while (i < holes.length && holes[i] <= x) i++;
    const next = i < holes.length ? holes[i] : length;
    if (next - x > longest) { x += Math.floor((next - x - 1) / longest) * longest; continue; }
    let step = longest;
    while (step > shortest && set.has(x + step)) step--;
    if (set.has(x + step)) { step = longest; met++; }
    x += step;
  }
  return met;
}
`,
    },
    { name: 'Folds too much', js: attempt({ far: '2 * longest' }) },
    { name: 'Forgets the run-up', js: attempt({ far: 'shortest * (shortest - 1)' }) },
    { name: 'Folds with a single step size too', js: attempt({ same: 'false' }) },
    { name: 'Leaves the potholes unsorted', js: attempt({ order: 'potholes', gap: 'Math.abs(p - before)' }) },
    { name: 'Wants to land exactly on the end', js: attempt({ size: 'end + 1', answer: 'best[end]' }) },
  ],
  mistakes: [
    { title: 'Deciding step by step', text: 'The longest step without a pothole can lead to a place from which the next group can’t be avoided. Which place is good only shows later, so all of them have to be kept.', wrong: 'Takes the longest clean step', shows: { length: 15, shortest: 3, longest: 4, potholes: [7, 13, 8] } },
    { title: 'Cutting too much away', text: 'Twice the longest step sounds like plenty. But steps of 4 and 5 reach every place only from 12 on, and steps of 9 and 10 only from 72 on. Work out the distance, or wait until the last values are equal.', wrong: 'Folds too much', shows: { length: 21, shortest: 4, longest: 5, potholes: [16, 13, 17, 15] } },
    { title: 'Forgetting that the step may be fixed', text: 'If the shortest step is also the longest, the values never become equal. A cut then changes the remainder, and the foot comes down beside the pothole or right in it.', wrong: 'Folds with a single step size too', shows: { length: 30, shortest: 3, longest: 3, potholes: [28, 27, 14] } },
    { title: 'Asking for the last metre only', text: 'The machine may step over the end. The field for the end itself can be dearer than one behind it, or have no way at all.', wrong: 'Wants to land exactly on the end', shows: { length: 7, shortest: 4, longest: 5, potholes: [6, 4] } },
    { title: 'Taking the list as it comes', text: 'The potholes are in no order. Gaps only make sense between neighbours on the road, so sort first.', wrong: 'Leaves the potholes unsorted', shows: { length: 14, shortest: 2, longest: 3, potholes: [5, 6, 12, 4] } },
  ],
  questions: [
    { q: 'Why can steps of 9 and 10 not reach 71?', a: 'Seven steps reach 63 to 70, and eight steps reach 72 to 80. So 71 is left out, and it is the last place with this fate. Nine steps begin at 81, right behind 80.' },
    { q: 'Would a cut by remainders work for a single step size too?', a: 'Yes. Take whole steps out of a gap, so that its remainder stays the same. With that rule no case of its own is needed, but counting the multiples is shorter.' },
    { q: 'What if the step can be up to 1,000 metres?', a: 'Then the settling can take about a million metres for each pothole. With 1,000 potholes that is a billion values, so the folding has to be thought over. For steps that differ a lot, such as 500 to 1,000, all places are reached much sooner.' },
    { q: 'How do I get the steps themselves?', a: 'On the folded road, store for each place where the best step came from, and go back from the end. In each fold put the missing metres back in: any steps that add up to the real distance will do, because nothing lies in the way.' },
  ],
  related: ['ways-along-a-path-with-puddles', 'cheapest-way-from-terrace-to-terrace', 'largest-amount-that-cannot-be-paid', 'cheapest-way-up-the-stairs'],
}

// Groups of potholes far apart. Inside a group only a few places are free.
function groups(r, n, shortest, longest) {
  const out = new Set([999999999]), count = Math.max(1, Math.floor(n / (longest + 4))), wide = Math.floor(999990000 / count)
  for (let g = 0; g < count; g++) {
    const begin = g * wide + r.int(1, r.pick([40, 90, wide - 60]))
    for (let k = 0; k < longest + 12 && out.size < n; k++) if (r.chance(0.7)) out.add(begin + k)
  }
  return r.shuffle([...out])
}

// A wrong answer is the folding way with one thing changed.
function attempt({ same = 'shortest === longest', far = 'shortest * (shortest - 1) + 2 * longest', order = '[...potholes].sort((a, b) => a - b)', gap = 'p - before', size = 'end', answer = 'Math.min(...best.slice(Math.max(0, end - longest)))' }) {
  return `
function fewestPotholes(length, shortest, longest, potholes) {
  if (${same}) return potholes.filter((p) => p % longest === 0).length;
  const far = ${far}, holes = new Set();
  let before = 0, place = 0;
  for (const p of ${order}) {
    place += Math.min(${gap}, far);
    before = p;
    holes.add(place);
  }
  const end = place + Math.min(length - before, far);
  const best = new Array(${size}).fill(1000000000);
  best[0] = 0;
  for (let x = 1; x < best.length; x++) {
    for (let step = shortest; step <= Math.min(longest, x); step++) best[x] = Math.min(best[x], best[x - step]);
    if (holes.has(x)) best[x]++;
  }
  return ${answer};
}
`
}
