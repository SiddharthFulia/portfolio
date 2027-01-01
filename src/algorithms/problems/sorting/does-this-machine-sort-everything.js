const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const run = (load, steps) => { const now = [...load]; for (const [a, b] of steps) if (now[a] > now[b]) [now[a], now[b]] = [now[b], now[a]]; return now }
const inOrder = (load) => load.every((x, p) => !p || load[p - 1] <= x)
const bitsOf = (row, places) => range(0, places).map((p) => (row >> p) & 1)
const shown = (load) => load.join(', ')
// Machines that sort everything. The last one leaves out pairs that need no step of their own.
const byInserting = (places) => range(1, places).flatMap((i) => range(0, i).map((k) => [i - k - 1, i - k]))
const byChoosing = (places) => range(0, places).flatMap((a) => range(a + 1, places).map((b) => [a, b]))
const inFive = [[0, 3], [1, 2], [0, 1], [2, 3], [1, 2]]
const placesFor = (count) => { let p = 2; while (p < 16 && (p * (p + 1)) / 2 <= count) p++; return p }
const anyStep = (r, places) => { const a = r.int(0, places - 1); return [a, (a + r.int(1, places - 1)) % places] }
// At most so many lines or columns are drawn, and the one that comes out wrong is among them
const pickRows = (places, most, bad) => { const all = range(0, 1 << places); if (all.length <= most) return all; return bad === undefined || bad < most ? all.slice(0, most) : [...all.slice(0, most - 1), bad] }

export default {
  rank: 7003,
  title: 'Does this machine sort everything',
  known: ['0-1 principle', 'sorting networks'],
  also: ['sorting network checker', 'zero-one principle', 'comparator network', 'verify a sorting network'],
  level: 'hard',
  sections: ['bits'],
  parts: { sorting: 'swaps-and-flips' },
  tags: ['bitmask', 'bit tricks', 'sorting'],
  topics: ['sorting'],
  about: 'A machine compares fixed places in a fixed order. Prove that it sorts every load, or that there is one it cannot sort.',

  task: [
    'A machine sorts melons by weight. The melons lie on `places` places in a row, counted from 0, one on each. The machine always makes the same `steps`, no matter what it finds.',
    'A step `[a, b]` compares the melons on the places `a` and `b`. Afterwards the lighter one lies on `a` and the heavier one on `b`. Here `a` may also be larger than `b`.',
    'Return `true` if the melons lie in order after the last step, the lightest on place 0, for **every** load the machine could get. Return `false` if a single load comes out wrong.',
  ],
  call: {
    name: 'sortsEverything',
    takes: {
      places: { type: 'int', label: 'Places', min: 2, max: 16, most: 5 },
      steps: { type: 'int[][]', label: 'Steps (lighter to, heavier to)', min: 0, max: 15, least: 0, upTo: 200, most: 10 },
    },
    gives: 'bool',
    valid: ({ places, steps }) => (steps.some((s) => s.length !== 2) ? 'Each step needs two places.' : steps.some(([a, b]) => a === b) ? 'A step needs two different places.' : steps.some(([a, b]) => a >= places || b >= places) ? `With ${places} places the numbers go from 0 to ${places - 1}.` : undefined),
  },
  examples: [
    { in: { places: 3, steps: [[0, 2], [1, 2]] }, out: false, why: 'The weights 3, 2, 1 come out as 1, 2, 3. But 2, 1, 3 goes through both steps without a change and stays wrong.' },
    { in: { places: 4, steps: [[0, 3], [1, 2], [0, 1], [2, 3], [1, 2]] }, out: true, why: 'After four steps the lightest lies on place 0 and the heaviest on place 3, counted from 0. The last step puts the two in the middle right.' },
    { in: { places: 3, steps: [[0, 2], [0, 1], [2, 1]] }, out: false, why: 'The last step puts the heavier melon on place 1 and the lighter one on place 2, counted from 0. So no load of three different weights ends in order.' },
  ],
  limits: [
    { is: '2 to 16 places', so: '16 melons can lie in 20,922,789,888,000 different orders. Nobody can try them all.' },
    { is: '0 to 200 steps', so: 'One load goes through the machine in no time. The number of loads is the problem.' },
  ],
  hints: [
    'The machine only ever asks which of two melons is heavier. What happens if many melons weigh the same?',
    'Say a load comes out wrong: a heavy melon lies in front of a lighter one at the end. Paint all melons from that heavy one upwards black and the others white. Does the machine do anything else with the colours?',
    'So loads with only two weights, 0 and 1, are enough. How many of them are there for 16 places?',
  ],
  asks: {
    views: { load: { type: 'row', label: 'load' } },
    *steps() {
      const draw = (say, cells, tone = {}) => ({ say, load: { cells, tone } })
      yield draw('Three melons lie on the places 0, 1 and 2. They weigh 3, 2 and 1.', [3, 2, 1])
      yield draw('Step [0, 2] compares the two at the ends. The lighter one goes to place 0, the heavier one to place 2.', [1, 2, 3], { now: [0, 2] })
      yield draw('Step [1, 2] finds 2 and 3 as they should be. This load comes out in order.', [1, 2, 3], { good: [0, 1, 2] })
      yield draw('Another load for the same machine: 2, 1, 3. Step [0, 2] changes nothing, because 2 is lighter than 3.', [2, 1, 3], { pair: [0, 2] })
      yield draw('Step [1, 2] changes nothing either. At the end 2 lies in front of 1.', [2, 1, 3], { bad: [0, 1] })
      yield draw('One load that stays wrong is enough, so the answer is false.', [2, 1, 3], { bad: [0, 1] })
    },
  },
  hidden: [
    { name: 'No step at all', in: { places: 2, steps: [] }, breaks: 'Finding no mistake because there is no step to look at. The load 2, 1 stays as it is.' },
    { name: 'Two places, the other way round', in: { places: 2, steps: [[1, 0]] }, breaks: 'Reading the step as 0 and 1. It puts the lighter melon on place 1, so two different weights always end backwards.', catches: ['Takes every step from left to right', 'Asks whether every pair was compared'] },
    { name: 'Heavy ones to the front', in: { places: 4, steps: [[3, 0], [2, 1], [1, 0], [3, 2], [2, 1]] }, breaks: 'Sorting the two places of each step first. This machine sorts everything, but from the heaviest to the lightest.', catches: ['Takes every step from left to right'] },
    { name: 'First wrong, then right', in: { places: 2, steps: [[1, 0], [0, 1]] }, breaks: 'Saying no because of a step that makes things worse. Only the end counts, and the second step mends it.' },
    { name: 'Every pair once, in a bad order', in: { places: 3, steps: [[0, 1], [1, 2], [0, 2]] }, breaks: 'Believing that three comparisons of three pairs are enough. 3, 2, 1 comes out as 2, 1, 3.', catches: ['Asks whether every pair was compared'] },
    { name: 'Backwards comes out right', in: { places: 4, steps: [[0, 3], [1, 2]] }, breaks: 'Taking the load that lies backwards for the hardest one. It is mended by two long swaps, but 2, 1, 3, 4 is not.', catches: ['Tries only the load that lies backwards'] },
    { name: 'Only 0, 1, 0 stays wrong', in: { places: 3, steps: [[0, 2], [0, 1]] }, breaks: 'Checking the backward load, or a few others. Just one of the eight rows of zeros and ones comes out wrong, and 1, 3, 2 with it.', catches: ['Tries only the load that lies backwards'] },
    { name: 'Only 0, 0, 1 comes out wrong', in: { places: 3, steps: [[1, 0], [2, 1], [0, 2]] }, breaks: 'Leaving out the rows of zeros and ones that lie in order already. This one does, and the machine spoils it: 0, 0, 1 comes out as 0, 1, 0.', catches: ['Tries only the load that lies backwards', 'Asks whether every pair was compared'] },
    { name: 'The heaviest always arrives', in: { places: 4, steps: [[0, 1], [1, 2], [2, 3]] }, breaks: 'Following only the heaviest melon. It gets to the far right from anywhere, but the others are not in order yet.', catches: ['Follows only the heaviest melon'] },
    { name: 'Five places, nine steps', in: { places: 5, steps: [[3, 4], [0, 1], [0, 2], [1, 2], [0, 3], [1, 4], [2, 4], [1, 3], [2, 3]] }, breaks: 'Asking for a step for each of the ten pairs. Places 0 and 4 never meet here, and still everything is sorted.', catches: ['Asks whether every pair was compared'] },
    { name: 'The last step is missing', in: { places: 6, steps: byInserting(6).slice(0, -1) }, breaks: 'Giving up the search too early. Of all 64 rows of zeros and ones only 1, 1, 1, 1, 1, 0 comes out wrong.', catches: ['Follows only the heaviest melon'] },
    { name: '16 places, 120 steps', size: 120, make: (r, n) => ({ places: placesFor(n), steps: byInserting(placesFor(n)) }), want: () => true, breaks: 'Trying all orders. Here no load ever comes out wrong, so there are more than 20 trillion of them to try.', catches: ['every-order'] },
    { name: 'One step away from right', size: 119, make: (r, n) => { let h = 2; while (h < 8 && 2 * h * h + 3 * h <= n) h++; const halves = byInserting(h); return { places: 2 * h, steps: [...halves, ...halves.map(([a, b]) => [a + h, b + h]), ...range(0, h).flatMap((j) => range(0, h).map((k) => [h + j - k - 1, h + j - k]))].slice(0, -1) } }, want: () => false, breaks: 'Trying some loads by chance. Only loads with the eight heaviest melons in front come out wrong, one in 12,870.', catches: ['every-order', 'Follows only the heaviest melon'] },
    { name: 'Largest size, all is sorted', size: 200, make: (r, n) => { const places = placesFor(n), sorter = byInserting(places); return { places, steps: [...r.list(n - sorter.length, () => anyStep(r, places)), ...sorter] } }, want: () => true, breaks: 'Stopping at a step that turns things the wrong way. The first 80 steps go in all directions, and the last 120 sort whatever they get.', catches: ['every-order'] },
    { name: 'Largest size, by chance', size: 200, make: (r, n) => ({ places: placesFor(n), steps: r.list(n, () => anyStep(r, placesFor(n))) }), breaks: 'Taking each step from the smaller place to the larger one. About half of them go the other way here, and even a sorted load does not stay sorted.' },
  ],
  // Good machines, and good ones with a small fault
  random(r, n = r.int(0, 9)) {
    if (n > 9) return { places: placesFor(n), steps: r.list(Math.min(n, 200), () => anyStep(r, placesFor(n))) }
    const places = r.int(2, 4), steps = [...r.pick([byInserting(places), byChoosing(places), places === 4 ? inFive : byInserting(places)])], i = r.int(0, steps.length - 1), kind = r.int(0, 9)
    if (kind > 2 && kind < 6) steps.splice(i, 1)
    if (kind === 6) steps[i] = [steps[i][1], steps[i][0]]
    if (kind === 7) steps.unshift(anyStep(r, places))
    if (kind === 8 && i) [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]
    if (kind === 9) return { places, steps: r.list(n, () => anyStep(r, places)) }
    return { places, steps }
  },

  approaches: [
    {
      id: 'every-order',
      name: 'Send every order through the machine',
      time: 'O(n! · m)', space: 'O(n)',
      growth: false,
      cost: 'There are 1 · 2 · 3 · … · n orders, and each one runs through all m steps. With 8 places that is 40,320 orders, with 16 places more than 20 trillion.',
      idea: [
        'The machine only compares, so the real weights do not matter, only their order. It is enough to take the weights 1, 2, 3 and so on.',
        'Lay them on the places in every possible order, let the machine run, and look at the result. The first order that comes out wrong proves that the answer is false.',
      ],
      right: 'Each load has the same order of weights as one of the orders that are tried, and the machine treats both alike. So if all orders come out right, every load does.',
      use: 'For up to 8 places, and to check a quicker way.',
      views: { order: { type: 'row', label: 'load' }, load: { type: 'row', label: 'after all steps' } },
      *steps({ places, steps }) {
        const orders = [], build = (rest, got) => { if (!rest.length) orders.push(got); for (const x of rest) build(rest.filter((y) => y !== x), [...got, x]) }
        build(range(1, places + 1), [])
        const each = orders.length / places, all = range(0, places)
        yield { at: 'order', say: `The machine only compares, so the weights 1 to ${places} will do. There are ${orders.length} orders, and ${shown(orders[0])} comes first.`, vars: {}, order: { cells: orders[0], tone: { now: all } }, load: { cells: [] } }
        for (const [i, order] of orders.entries()) {
          const load = run(order, steps), bad = all.filter((p) => load[p] !== p + 1)
          if (bad.length) {
            yield { at: ['order', 'run', 'look', 'no'], say: `${shown(order)} comes out as ${shown(load)}. That is not in order, so the answer is false.`, vars: {}, order: { cells: order }, load: { cells: load, tone: { bad } } }
            return false
          }
          if (places < 4) yield { at: ['order', 'run', 'look'], say: `${shown(order)} ${shown(order) === shown(load) ? 'is in order, and it stays that way' : `comes out as ${shown(load)}, in order`}.`, vars: {}, order: { cells: order }, load: { cells: load, tone: { good: all } } }
          else if (i % each === each - 1) yield { at: ['order', 'run', 'look'], say: `All ${each} orders with the ${order[0]} on place 0 come out right. The last of them was ${shown(order)}.`, vars: {}, order: { cells: order, tone: { now: [0] } }, load: { cells: load, tone: { good: all } } }
        }
        yield { at: 'end', say: `All ${orders.length} orders came out right. No load can go wrong, so the answer is true.`, vars: {}, order: { cells: [] }, load: { cells: range(1, places + 1), tone: { good: all } } }
        return true
      },
      code: {
        python: `
from itertools import permutations

def sorts_everything(places, steps):
    for order in permutations(range(1, places + 1)):     #@ order
        load = list(order)                               #@ order
        for a, b in steps:                               #@ run
            if load[a] > load[b]:                        #@ run
                load[a], load[b] = load[b], load[a]      #@ run
        for p in range(places):                          #@ look
            if load[p] != p + 1:                         #@ look
                return False                             #@ no
    return True                                          #@ end
`,
        js: `
function nextOrder(order) {
  let i = order.length - 2, j = order.length - 1;
  while (i >= 0 && order[i] > order[i + 1]) i--;
  if (i < 0) return false;
  while (order[j] < order[i]) j--;
  [order[i], order[j]] = [order[j], order[i]];
  for (let a = i + 1, b = order.length - 1; a < b; a++, b--) {
    [order[a], order[b]] = [order[b], order[a]];
  }
  return true;
}

function sortsEverything(places, steps) {
  const order = Array.from({ length: places }, (_, p) => p + 1);   //@ order
  do {
    const load = [...order];                             //@ order
    for (const [a, b] of steps) {                        //@ run
      if (load[a] > load[b]) {                           //@ run
        [load[a], load[b]] = [load[b], load[a]];         //@ run
      }
    }
    for (let p = 0; p < places; p++) {                   //@ look
      if (load[p] !== p + 1) return false;               //@ look no
    }
  } while (nextOrder(order));                            //@ order
  return true;                                           //@ end
}
`,
        java: `
class Solution {
  static void swap(int[] list, int a, int b) {
    int kept = list[a];
    list[a] = list[b];
    list[b] = kept;
  }

  static boolean nextOrder(int[] order) {
    int i = order.length - 2, j = order.length - 1;
    while (i >= 0 && order[i] > order[i + 1]) i--;
    if (i < 0) return false;
    while (order[j] < order[i]) j--;
    swap(order, i, j);
    for (int a = i + 1, b = order.length - 1; a < b; a++, b--) swap(order, a, b);
    return true;
  }

  static boolean sortsEverything(int places, int[][] steps) {
    int[] order = new int[places];                       //@ order
    for (int p = 0; p < places; p++) order[p] = p + 1;   //@ order
    do {
      int[] load = order.clone();                        //@ order
      for (int[] step : steps) {                         //@ run
        if (load[step[0]] > load[step[1]]) swap(load, step[0], step[1]);   //@ run
      }
      for (int p = 0; p < places; p++) {                 //@ look
        if (load[p] != p + 1) return false;              //@ look no
      }
    } while (nextOrder(order));                          //@ order
    return true;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

bool sortsEverything(int places, const vector<vector<int>>& steps) {
  vector<int> order(places);                             //@ order
  iota(order.begin(), order.end(), 1);                   //@ order
  do {
    vector<int> load = order;                            //@ order
    for (const auto& step : steps) {                     //@ run
      int a = step[0], b = step[1];                      //@ run
      if (load[a] > load[b]) swap(load[a], load[b]);     //@ run
    }
    for (int p = 0; p < places; p++) {                   //@ look
      if (load[p] != p + 1) return false;                //@ look no
    }
  } while (next_permutation(order.begin(), order.end()));   //@ order
  return true;                                           //@ end
}
`,
      },
    },
    {
      id: 'only-zeros-and-ones',
      name: 'Try only zeros and ones',
      time: 'O(2ⁿ · m)', space: 'O(2ⁿ)',
      growth: false,
      cost: 'With 16 places there are 65,536 rows of zeros and ones. 200 steps for each of them are 13 million comparisons, in place of more than 20 trillion orders.',
      idea: [
        'Take only two weights, 0 for a light melon and 1 for a heavy one. With n places that makes 2ⁿ loads, far fewer than all orders.',
        'If one of them comes out wrong, the machine is no good, that much is clear. The surprise is the other direction: **if all of them come out right, every load with any weights does too.** The reason stands below.',
        'One whole load fits into one number: bit p says what lies on place p. A step changes two bits if the place for the lighter melon holds a 1 and the other one a 0.',
      ],
      right: 'Say a load comes out wrong: a melon H lies in front of a lighter one at the end. Write a 1 on each melon that weighs at least as much as H, and a 0 on the rest. Now let the machine look at these signs instead of the weights. If two signs differ, the 1 is on the heavier melon, so the machine does the same as before. If they are equal, it makes no difference which goes where. So the signs take the same ways as the melons, and at the end a 1 stands in front of a 0. Hence every load that comes out wrong has a row of zeros and ones that does so too. If there is no such row, there is no such load.',
      use: 'For up to 16 places or so. It is short and quick enough in every language.',
      views: { rows: { type: 'grid', label: 'every row of zeros and ones', look: 'table' } },
      *steps({ places, steps }) {
        const total = 1 << places, full = total - 1, trail = [range(0, total)]
        for (const [a, b] of steps) trail.push(trail.at(-1).map((row) => ((row >> a) & 1 && !((row >> b) & 1) ? row ^ (1 << a) ^ (1 << b) : row)))
        const wrong = (row) => { const zeros = full & ~row; return (zeros & (zeros + 1)) !== 0 }, last = trail.at(-1), first = last.findIndex(wrong), lines = pickRows(places, 16, first < 0 ? undefined : first)
        const top = range(0, places).map((p) => `${p}`), left = lines.map((r) => bitsOf(r, places).join(''))
        const draw = (rows, tone = {}) => ({ rows: lines.map((r) => bitsOf(rows[r], places)), top, left, tone })
        yield { at: 'rows', say: `0 is light, 1 is heavy. That makes ${total} loads${lines.length < total ? `, and ${lines.length} of them are drawn` : `, one in each line, with the places 0 to ${places - 1} from left to right`}.`, vars: {}, rows: draw(trail[0]) }
        for (const [i, [a, b]] of steps.entries()) {
          const moved = range(0, total).filter((r) => trail[i][r] !== trail[i + 1][r]), cells = lines.flatMap((r, y) => (moved.includes(r) ? [[y, a], [y, b]] : []))
          yield { at: 'step', say: `Step [${a}, ${b}]: ${moved.length ? `${moved.length === 1 ? 'one line has' : `${moved.length} lines have`} a 1 on place ${a} and a 0 on place ${b}. There the two change places` : `no line has a 1 on place ${a} and a 0 on place ${b}. Nothing changes`}.`, vars: { a, b }, rows: draw(trail[i + 1], { now: cells }) }
        }
        const bad = range(0, total).filter((r) => wrong(last[r]))
        if (bad.length) {
          yield { at: ['look', 'no'], say: `${bad.length === 1 ? 'One line is' : `${bad.length} lines are`} not in order: ${shown(bitsOf(last[bad[0]], places))} has a 1 in front of a 0. The answer is false.`, vars: {}, rows: draw(last, { bad: lines.flatMap((r, y) => (wrong(last[r]) ? range(0, places).map((p) => [y, p]) : [])) }) }
          return false
        }
        yield { at: ['look', 'end'], say: 'In every line the zeros lie in front of the ones. So the machine sorts any weights, and the answer is true.', vars: {}, rows: draw(last, { good: lines.flatMap((_, y) => range(0, places).map((p) => [y, p])) }) }
        return true
      },
      code: {
        python: `
def sorts_everything(places, steps):
    rows, full = list(range(1 << places)), (1 << places) - 1   #@ rows
    for a, b in steps:                                   #@ step
        heavy, both = 1 << a, 1 << a | 1 << b            #@ step
        rows = [row ^ both if row & both == heavy else row for row in rows]   #@ step
    for row in rows:                                     #@ look
        zeros = full & ~row                              #@ look
        if zeros & (zeros + 1):                          #@ look
            return False                                 #@ no
    return True                                          #@ end
`,
        js: `
function sortsEverything(places, steps) {
  const full = (1 << places) - 1;                        //@ rows
  const rows = Array.from({ length: full + 1 }, (_, row) => row);   //@ rows
  for (const [a, b] of steps) {                          //@ step
    const heavy = 1 << a, both = 1 << a | 1 << b;        //@ step
    for (let i = 0; i <= full; i++) {                    //@ step
      if ((rows[i] & both) === heavy) rows[i] ^= both;   //@ step
    }
  }
  for (const row of rows) {                              //@ look
    const zeros = full & ~row;                           //@ look
    if (zeros & (zeros + 1)) return false;               //@ look no
  }
  return true;                                           //@ end
}
`,
        java: `
class Solution {
  static boolean sortsEverything(int places, int[][] steps) {
    int full = (1 << places) - 1;                        //@ rows
    int[] rows = new int[full + 1];                      //@ rows
    for (int i = 0; i <= full; i++) rows[i] = i;         //@ rows
    for (int[] step : steps) {                           //@ step
      int heavy = 1 << step[0], both = heavy | 1 << step[1];   //@ step
      for (int i = 0; i <= full; i++) {                  //@ step
        if ((rows[i] & both) == heavy) rows[i] ^= both;  //@ step
      }
    }
    for (int row : rows) {                               //@ look
      int zeros = full & ~row;                           //@ look
      if ((zeros & (zeros + 1)) != 0) return false;      //@ look no
    }
    return true;                                         //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

bool sortsEverything(int places, const vector<vector<int>>& steps) {
  int full = (1 << places) - 1;                          //@ rows
  vector<int> rows(full + 1);                            //@ rows
  iota(rows.begin(), rows.end(), 0);                     //@ rows
  for (const auto& step : steps) {                       //@ step
    int heavy = 1 << step[0], both = heavy | 1 << step[1];   //@ step
    for (int& row : rows) {                              //@ step
      if ((row & both) == heavy) row ^= both;            //@ step
    }
  }
  for (int row : rows) {                                 //@ look
    int zeros = full & ~row;                             //@ look
    if (zeros & (zeros + 1)) return false;               //@ look no
  }
  return true;                                           //@ end
}
`,
      },
    },
    {
      id: 'many-rows-at-once',
      name: 'Send many rows through at once',
      time: 'O(2ⁿ · m / w)', space: 'O(n)',
      growth: false,
      cost: 'w rows fit side by side into one number, 64 of them or 32 in JavaScript. 65,536 rows are then 1,024 batches, and a step costs two operations for a whole batch.',
      idea: [
        'Turn the table round. Do not keep a number for each row, but one for each place: its first bit belongs to the first row, its second bit to the second row, and so on.',
        'For zeros and ones the lighter of two is a 1 only if both are, and the heavier is a 1 as soon as one of them is. These are exactly the operations `&` and `|`. So a step is two operations, and they work on all rows of the number at the same time.',
        'At the end no place may have a 1 where the next place has a 0. That too can be asked for all rows in one go, and the first batch with a mistake ends the search.',
      ],
      right: 'Each bit position goes through the machine on its own, because `&` and `|` never mix neighbouring bits. So each position does what one row of zeros and ones would do. The batches hold every such row: the lowest places run through all patterns inside a batch, and the number of the batch fills the others. And zeros and ones are enough, as the way before has shown.',
      use: 'When there are many machines to check or more than 20 places, for example in a search for the shortest machine.',
      views: { lane: { type: 'grid', label: 'one line for each place, one column for each row', look: 'table' } },
      *steps({ places, steps }) {
        const total = 1 << places, start = range(0, places).map((p) => range(0, total).map((r) => (r >> p) & 1)), trail = [start]
        for (const [a, b] of steps) { const now = trail.at(-1).map((line) => [...line]), one = now[a], two = now[b]; now[a] = one.map((x, r) => x & two[r]); now[b] = one.map((x, r) => x | two[r]); trail.push(now) }
        const last = trail.at(-1), p = range(0, places - 1).find((k) => last[k].some((x, r) => x && !last[k + 1][r])), bad = p === undefined ? undefined : last[p].findIndex((x, r) => x && !last[p + 1][r]), cols = pickRows(places, 8, bad)
        const left = range(0, places).map((k) => `${k}`), draw = (lane, tone = {}) => ({ rows: lane.map((line) => cols.map((r) => line[r])), left, tone })
        yield { at: ['pattern', 'load'], say: `Each column is one load, each line one place, counted from 0. ${cols.length < total ? `${cols.length} of the ${total} loads are drawn.` : `All ${total} loads stand here side by side.`}`, vars: {}, lane: draw(start) }
        for (const [i, [a, b]] of steps.entries()) {
          const moved = range(0, total).filter((r) => trail[i][a][r] !== trail[i + 1][a][r]).length, across = cols.map((_, c) => c), swapped = across.filter((c) => trail[i][a][cols[c]] !== trail[i + 1][a][cols[c]])
          yield { at: 'step', say: `${i ? `Line ${a} becomes` : `The lighter is 1 only if both are, the heavier if one is. So line ${a} becomes`} line ${a} & line ${b}, and line ${b} becomes line ${a} | line ${b}. ${moved ? `${moved === 1 ? 'One column changes' : `${moved} columns change`}` : 'No column changes'}.`, vars: { a, b }, lane: draw(trail[i + 1], { pair: [a, b].flatMap((y) => across.filter((c) => !swapped.includes(c)).map((c) => [y, c])), now: [a, b].flatMap((y) => swapped.map((c) => [y, c])) }) }
        }
        if (p !== undefined) {
          yield { at: ['look', 'no'], say: `Line ${p} has a 1 where line ${p + 1} has a 0. That load is not in order, so the answer is false.`, vars: { p }, lane: draw(last, { bad: cols.flatMap((r, c) => (last[p][r] && !last[p + 1][r] ? [[p, c], [p + 1, c]] : [])) }) }
          return false
        }
        yield { at: ['look', 'end'], say: 'Wherever a line has a 1, the next line has one too. All loads are in order, so the answer is true.', vars: {}, lane: draw(last, { good: last.flatMap((_, y) => cols.map((_, c) => [y, c])) }) }
        return true
      },
      code: {
        python: `
def sorts_everything(places, steps):
    pattern = [0] * 6                                    #@ pattern
    for p in range(6):                                   #@ pattern
        for row in range(64):                            #@ pattern
            pattern[p] |= (row >> p & 1) << row          #@ pattern
    for batch in range(max(1, (1 << places) // 64)):
        lane = pattern[:places]                          #@ load
        for p in range(6, places):                       #@ load
            lane.append((1 << 64) - 1 if batch >> (p - 6) & 1 else 0)
        for a, b in steps:                               #@ step
            lane[a], lane[b] = lane[a] & lane[b], lane[a] | lane[b]   #@ step
        for p in range(places - 1):                      #@ look
            if lane[p] & ~lane[p + 1]:                   #@ look
                return False                             #@ no
    return True                                          #@ end
`,
        js: `
function sortsEverything(places, steps) {
  const pattern = [0, 0, 0, 0, 0];                       //@ pattern
  for (let p = 0; p < 5; p++) {                          //@ pattern
    for (let row = 0; row < 32; row++) {                 //@ pattern
      pattern[p] |= (row >> p & 1) << row;               //@ pattern
    }
  }
  const batches = Math.max(1, (1 << places) / 32);
  for (let batch = 0; batch < batches; batch++) {
    const lane = pattern.slice(0, places);               //@ load
    for (let p = 5; p < places; p++) {                   //@ load
      lane.push(batch >> (p - 5) & 1 ? -1 : 0);
    }
    for (const [a, b] of steps) {                        //@ step
      const light = lane[a] & lane[b];                   //@ step
      lane[b] |= lane[a];                                //@ step
      lane[a] = light;                                   //@ step
    }
    for (let p = 0; p + 1 < places; p++) {               //@ look
      if (lane[p] & ~lane[p + 1]) return false;          //@ look no
    }
  }
  return true;                                           //@ end
}
`,
        java: `
class Solution {
  static boolean sortsEverything(int places, int[][] steps) {
    long[] pattern = new long[6];                        //@ pattern
    for (int p = 0; p < 6; p++) {                        //@ pattern
      for (int row = 0; row < 64; row++) {               //@ pattern
        pattern[p] |= (long) (row >> p & 1) << row;      //@ pattern
      }
    }
    int batches = Math.max(1, (1 << places) / 64);
    for (int batch = 0; batch < batches; batch++) {
      long[] lane = new long[places];                    //@ load
      for (int p = 0; p < places; p++) {                 //@ load
        lane[p] = p < 6 ? pattern[p] : -(long) (batch >> (p - 6) & 1);   //@ load
      }
      for (int[] step : steps) {                         //@ step
        long one = lane[step[0]], two = lane[step[1]];   //@ step
        lane[step[0]] = one & two;                       //@ step
        lane[step[1]] = one | two;                       //@ step
      }
      for (int p = 0; p + 1 < places; p++) {             //@ look
        if ((lane[p] & ~lane[p + 1]) != 0) return false; //@ look no
      }
    }
    return true;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdint>
#include <vector>
using namespace std;

bool sortsEverything(int places, const vector<vector<int>>& steps) {
  vector<uint64_t> pattern(6, 0);                        //@ pattern
  for (int p = 0; p < 6; p++) {                          //@ pattern
    for (int row = 0; row < 64; row++) {                 //@ pattern
      pattern[p] |= (uint64_t)(row >> p & 1) << row;     //@ pattern
    }
  }
  int batches = max(1, (1 << places) / 64);
  for (int batch = 0; batch < batches; batch++) {
    vector<uint64_t> lane(places);                       //@ load
    for (int p = 0; p < places; p++) {                   //@ load
      lane[p] = p < 6 ? pattern[p] : (batch >> (p - 6) & 1 ? ~0ULL : 0);   //@ load
    }
    for (const auto& step : steps) {                     //@ step
      uint64_t one = lane[step[0]], two = lane[step[1]]; //@ step
      lane[step[0]] = one & two;                         //@ step
      lane[step[1]] = one | two;                         //@ step
    }
    for (int p = 0; p + 1 < places; p++) {               //@ look
      if (lane[p] & ~lane[p + 1]) return false;          //@ look no
    }
  }
  return true;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Tries only the load that lies backwards',
      js: `
function sortsEverything(places, steps) {
  const load = Array.from({ length: places }, (_, p) => places - p);
  for (const [a, b] of steps) {
    if (load[a] > load[b]) [load[a], load[b]] = [load[b], load[a]];
  }
  return load.every((weight, p) => weight === p + 1);
}
`,
    },
    {
      name: 'Takes every step from left to right',
      js: `
function sortsEverything(places, steps) {
  const full = (1 << places) - 1;
  for (let start = 0; start <= full; start++) {
    let row = start;
    for (const [a, b] of steps) {
      const low = Math.min(a, b), high = Math.max(a, b);
      if (row >> low & 1 && !(row >> high & 1)) row ^= 1 << low | 1 << high;
    }
    const zeros = full & ~row;
    if (zeros & (zeros + 1)) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Asks whether every pair was compared',
      js: `
function sortsEverything(places, steps) {
  const pairs = new Set(steps.map(([a, b]) => Math.min(a, b) * places + Math.max(a, b)));
  return pairs.size === places * (places - 1) / 2;
}
`,
    },
    {
      name: 'Follows only the heaviest melon',
      js: `
function sortsEverything(places, steps) {
  for (let start = 0; start < places; start++) {
    let place = start;
    for (const [a, b] of steps) {
      if (place === a) place = b;
    }
    if (place !== places - 1) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking backwards for the worst load', text: 'That works only if all steps compare neighbours and put the lighter melon in front. A step over a longer distance can mend the backward load in one go and leave others wrong, like 2, 1, 3 here.', wrong: 'Tries only the load that lies backwards', shows: { places: 3, steps: [[0, 2], [1, 2]] } },
    { title: 'Not looking which place comes first', text: 'In `[2, 1]` the lighter melon goes to place 2, counted from 0. Whoever sorts the two numbers first checks another machine.', wrong: 'Takes every step from left to right', shows: { places: 3, steps: [[0, 2], [0, 1], [2, 1]] } },
    { title: 'Counting the pairs that were compared', text: 'It works in neither direction. This machine never compares the places 0 and 2, counted from 0, and sorts everything. Another one compares all pairs once and fails, because it does so in a bad order.', wrong: 'Asks whether every pair was compared', shows: { places: 4, steps: [[0, 3], [1, 2], [0, 1], [2, 3], [1, 2]] } },
    { title: 'Following a single melon', text: 'The heaviest one gets to the end after one walk along the row. That says nothing about the other melons. You need the rows with two, three and more ones as well.', wrong: 'Follows only the heaviest melon', shows: { places: 4, steps: [[0, 1], [1, 2], [2, 3]] } },
  ],
  questions: [
    { q: 'Would it be enough to try some loads by chance?', a: 'No. There are machines that fail for a single row of zeros and ones, and then only one load in many thousands shows it. Chance can find a mistake, but it can never prove that there is none.' },
    { q: 'Which rows of zeros and ones can I leave out?', a: 'Those that are in order already, as long as every step puts the lighter melon on the smaller place. Such a machine never spoils a row that is sorted. With steps in both directions you have to try them too.' },
    { q: 'Is there a way that does not need 2ⁿ rows?', a: 'None is known that is quick for every machine. The question belongs to those for which nobody expects a fast general method.' },
    { q: 'Why does nobody sort with such machines in a normal program?', a: 'They are used, but for small groups of numbers. The steps do not depend on the data, so a processor never has to guess what comes next, and steps on different places can run at the same time.' },
  ],
  related: ['three-simple-ways-to-sort'],
}
