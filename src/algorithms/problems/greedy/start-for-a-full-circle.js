const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const gainOf = ({ charge, way }) => charge.map((c, i) => c - way[i])
const piers = (list) => (list.length > 1 ? `the piers ${words(list)}` : `pier ${list[0]}`)
const GAIN = { type: 'row', label: 'gain of each pier: charge minus way' }

export default {
  rank: 357,
  title: 'Start for a full circle',
  also: ['gas station', 'circular tour', 'petrol pump problem'],
  level: 'medium',
  tags: ['greedy', 'prefix sums', 'simulation'],
  topics: ['greedy-knapsack', 'arrays'],
  about: 'Charging points stand in a circle, each with its supply and the way to the next one. From which one can you get all around?',

  task: [
    'A solar boat goes round an island, always in the same direction. The piers are numbered from 0. At pier `i` the boat can load `charge[i]`, and the way to the next pier uses up `way[i]`. After the last pier comes pier 0 again.',
    'The battery is empty at the start and has room for everything. On no way may it run out, arriving with exactly 0 is fine. Return the pier where a full round can begin. If several are possible, return the smallest number, and if none is, return -1.',
  ],
  call: {
    name: 'findStart',
    takes: {
      charge: { type: 'int[]', label: 'Charge at each pier', min: 0, max: 10000, least: 1, upTo: 100000, most: 7 },
      way: { type: 'int[]', label: 'Way to the next pier', min: 0, max: 10000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'int',
    valid: ({ charge, way }) => (charge.length === way.length ? undefined : `There are ${charge.length} piers but ${way.length} ways. Each pier needs one.`),
  },
  examples: [
    { in: { charge: [5, 4, 1, 3, 7, 2], way: [3, 3, 6, 2, 3, 5] }, out: 3, why: 'From pier 3 the battery holds 1, 5, 2, 4, 5 and 0 on arrival. From every other pier it runs out somewhere.' },
    { in: { charge: [4, 1, 2], way: [3, 3, 2] }, out: -1, why: 'All piers together give 7, but the round needs 8. No start can make up for that.' },
    { in: { charge: [1, 4, 3], way: [3, 2, 1] }, out: 1, why: 'Pier 1 and pier 2 both work. The smaller number is asked for.' },
  ],
  limits: [
    { is: '1 to 100,000 piers', so: 'Trying each start means up to 10 billion ways. One walk along the piers has to be enough.' },
    { is: 'Charge and way from 0 to 10,000', so: 'All charges together are 1,000,000,000 at most, so an `int` is enough.' },
  ],
  hints: [
    'What counts is only the difference `charge[i] - way[i]`, the gain of a pier. What does the sum of all gains say about a full round?',
    'You start at pier 2 and run out behind pier 6. You came through pier 4 on the way, with something left or with 0. Would it have been better to start there with an empty battery?',
    'So after a failure, how many starts can you cross off at once, and where do you go on?',
  ],
  asks: {
    views: { island: { type: 'graph', directed: true, label: 'piers with their charge, ways with what they use' }, battery: { type: 'row', label: 'battery after each way', index: false } },
    *steps({ charge, way }) {
      const n = charge.length, pos = [[0.8, 0], [2.4, 0], [3.2, 1], [2.4, 2], [0.8, 2], [0, 1]]
      const draw = (say, tone = {}, paths = {}, cells = []) => ({ say, island: { nodes: charge.map((_, i) => i), edges: way.map((w, i) => [i, (i + 1) % n, w]), notes: charge.map((c) => `+${c}`), pos, tone, paths }, battery: { cells, tone: { bad: range(0, cells.length).filter((i) => cells[i] < 0) } } })
      yield draw('Six piers around an island. Each one gives a charge, and each way to the next uses some of it.')
      yield draw('Start at pier 0: load 5, use 3, and 2 are left. Load 4, use 3, now 3 are left.', { now: [0], good: [1, 2] }, { good: [[0, 1], [1, 2]] }, [2, 3])
      yield draw('Pier 2 gives only 1, and the way needs 6. 2 are missing, so pier 0 is no start.', { now: [0], bad: [2] }, { good: [[0, 1], [1, 2]], bad: [[2, 3]] }, [2, 3, -2])
      yield draw('Pier 4 has the most to load, 7. Still the boat runs out behind pier 2, with 1 missing.', { now: [4], bad: [2] }, { good: [[4, 5], [5, 0], [0, 1], [1, 2]], bad: [[2, 3]] }, [4, 1, 3, 4, -1])
      yield draw('From pier 3 the round works. At the end exactly 0 is left, and that is allowed.', { good: [3] }, { good: way.map((_, i) => [i, (i + 1) % n]) }, [1, 5, 2, 4, 5, 0])
    },
  },
  cases: [
    { name: 'One pier with enough', in: { charge: [3], way: [3] } },
    { name: 'One pier with too little', in: { charge: [2], way: [5] } },
    { name: 'Nothing gained, nothing lost', in: { charge: [2, 2, 2], way: [2, 2, 2] } },
    { name: 'Only the last pier works', in: { charge: [1, 1, 1, 9], way: [3, 3, 3, 1] } },
    { name: 'The first pier works', in: { charge: [6, 1, 1, 2], way: [1, 3, 3, 3] } },
    { name: 'A small gain before a large one', in: { charge: [0, 3, 8, 0], way: [4, 2, 1, 4] } },
    { name: 'One missing in all', in: { charge: [2, 1, 4, 1], way: [3, 1, 1, 4] } },
    { name: 'Up to the last pier, but not around', in: { charge: [0, 5, 2], way: [6, 3, 2] } },
    { name: 'Two failures on the way', in: { charge: [2, 1, 3, 0, 9, 1], way: [1, 4, 2, 3, 3, 2] } },
    { name: 'Largest values', in: { charge: [0, 10000, 10000], way: [10000, 0, 10000] } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    const size = n ?? r.int(1, 7), top = n ? 10000 : 8, charge = r.ints(size, 0, top)
    // The same values in another order: so a round is possible, more often than not.
    if (n || r.chance(0.7)) return { charge, way: n ? charge.map((_, i) => charge[(i + 3) % size]) : r.shuffle(charge) }
    return { charge, way: r.ints(size, 0, top) }
  },
  worst: (n) => ({ charge: range(0, n).map(() => 1), way: range(0, n).map((i) => (i === n - 1 ? 2 : 1)) }),

  approaches: [
    {
      id: 'try-each-start',
      name: 'Try each pier as the start',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n starts up to n ways are travelled. If every start fails only late, all of these ways have to be travelled.',
      idea: 'Begin at pier 0 with an empty battery and travel along. If the battery falls below 0, this start is no good. Then try pier 1, and so on. The first start that gets all around is the answer.',
      right: 'It does exactly what the question asks: every start is travelled until it fails or comes back. The starts are tried from 0 upwards, so the first one that works has the smallest number.',
      use: 'To check a faster program, or when there are only a few dozen piers.',
      views: { gain: GAIN, battery: { type: 'row', label: 'battery after the way behind each pier' } },
      *steps({ charge, way }) {
        const n = charge.length, gain = gainOf({ charge, way })
        const draw = (at, say, vars, seen, tone = {}, mark = {}) => ({ at, say, vars, gain: { cells: gain, tone }, battery: { cells: range(0, n).map((i) => seen[i] ?? ''), tone: mark } })
        yield draw('start', `Looked for is a start from which the battery never falls below 0. What counts is the gain of a pier, its charge minus the way: ${charge[0]} - ${way[0]} = ${gain[0]} for pier 0.`, {}, [])
        for (let start = 0; start < n; start++) {
          let battery = 0
          const seen = []
          for (let k = 0; k < n; k++) {
            const i = (start + k) % n
            battery += gain[i]; seen[i] = battery
            const been = range(0, k).map((j) => (start + j) % n), fails = battery < 0
            if (fails || k === n - 1) {
              yield draw(['load', ...(fails ? ['fail'] : ['end'])], fails ? `Start at ${start}: ${k ? `it works up to pier ${i}. Behind it the battery is at ${battery}` : `the battery is at ${battery} already behind this pier`}, so ${start} is no start.` : `Start at ${start}: the battery never falls below 0, and after ${n === 1 ? 'the one way' : `${n} ways`} the boat is back. The answer is ${start}.`, { start, battery }, seen, fails ? { now: [start], bad: [i] } : { good: [start] }, fails ? { kept: been, bad: [i] } : { good: range(0, n) })
              if (!fails) return start
              break
            }
            yield draw('load', `${k ? '' : `Start at ${start} with an empty battery. `}The gain of pier ${i} is ${gain[i]}, so the battery is at ${battery} on arrival at pier ${(i + 1) % n}.`, { start, battery }, [...seen], { now: [start], pair: [i] }, { now: [i], kept: been })
          }
        }
        yield draw('none', 'Every pier was tried, and every start failed. The answer is -1.', {}, [], { bad: range(0, n) })
        return -1
      },
      code: {
        python: `
def find_start(charge, way):
    n = len(charge)
    for start in range(n):                  #@ start
        battery = 0
        for k in range(n):
            i = (start + k) % n
            battery += charge[i] - way[i]   #@ load
            if battery < 0:                 #@ fail
                break                       #@ fail
        else:
            return start                    #@ end
    return -1                               #@ none
`,
        js: `
function findStart(charge, way) {
  const n = charge.length;
  for (let start = 0; start < n; start++) {   //@ start
    let battery = 0, k = 0;
    while (k < n && battery >= 0) {           //@ fail
      const i = (start + k) % n;
      battery += charge[i] - way[i];          //@ load
      k++;
    }
    if (battery >= 0) return start;           //@ end
  }
  return -1;                                  //@ none
}
`,
        java: `
class Solution {
  static int findStart(int[] charge, int[] way) {
    int n = charge.length;
    for (int start = 0; start < n; start++) {   //@ start
      int battery = 0;
      for (int k = 0; k < n && battery >= 0; k++) {   //@ fail
        int i = (start + k) % n;
        battery += charge[i] - way[i];          //@ load
      }
      if (battery >= 0) return start;           //@ end
    }
    return -1;                                  //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findStart(const vector<int>& charge, const vector<int>& way) {
  int n = charge.size();
  for (int start = 0; start < n; start++) {     //@ start
    int battery = 0;
    for (int k = 0; k < n && battery >= 0; k++) {     //@ fail
      int i = (start + k) % n;
      battery += charge[i] - way[i];            //@ load
    }
    if (battery >= 0) return start;             //@ end
  }
  return -1;                                    //@ none
}
`,
      },
    },
    {
      id: 'behind-the-lowest-point',
      name: 'Start at the lowest point',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk along the n piers, with one addition and one comparison for each.',
      idea: [
        'Travel once around from pier 0 and allow the battery to go below 0. Note for each pier with how much you **arrive**. Another start gives the same ups and downs, only all of them higher or lower by the same amount.',
        'The trouble is greatest where the battery is lowest. Begin exactly there, then this lowest point is 0 and all others lie above it. If all gains together are below 0, no start helps.',
      ],
      right: 'Start at the lowest pier L. Up to the last pier the battery is the noted value minus the value at L, so it is not below 0. After the last pier the sum of all gains comes on top, which is 0 or more, so it stays that way. Any pier before the first lowest one has a higher value than L and runs out on the way there, so L has the smallest number.',
      use: 'When you like to see the whole round as one curve, or need to know how much is missing at the worst place.',
      views: { gain: GAIN, arrive: { type: 'row', label: 'battery on arrival' } },
      *steps({ charge, way }) {
        const n = charge.length, gain = gainOf({ charge, way }), seen = []
        let battery = 0, low = 0, start = 0
        const draw = (at, say, tone = {}, mark = {}, cells = seen) => ({ at, say, vars: { battery, low, start }, gain: { cells: gain, tone }, arrive: { cells: range(0, n).map((i) => cells[i] ?? ''), tone: mark } })
        yield draw('begin', `Looked for is the pier where the battery is lowest on arrival. \`low\` keeps the smallest value so far, \`start\` its pier. The boat begins at pier 0 with 0.`, { now: [0] })
        for (let i = 0; i < n; i++) {
          seen.push(battery)
          const fresh = battery < low
          if (fresh) { low = battery; start = i }
          const text = !i ? 'Arrival at pier 0 counts as 0.' : `The gain of pier ${i - 1} is ${gain[i - 1]}, so you arrive at pier ${i} with ${battery}. ${fresh ? `That is the lowest so far, so ${i} is the new start.` : battery === low ? `Just as low as at pier ${start}, but ${start} is the smaller number.` : `Not lower than ${low}, so ${start} stays the start.`}`
          yield draw([...(i ? ['walk'] : []), 'ask', ...(fresh ? ['low'] : [])], text, { now: [i], ...(i ? { pair: [i - 1] } : {}) }, { now: [i], ...(start !== i ? { kept: [start] } : {}) })
          battery += gain[i]
        }
        if (battery < 0) { yield draw(['check', 'no'], `The gain of pier ${n - 1} is ${gain[n - 1]}, and after the whole round the battery is at ${battery}. The piers give less than the round needs, so the answer is -1.`, { bad: range(0, n) }, {}); return -1 }
        yield draw('check', `The gain of pier ${n - 1} is ${gain[n - 1]}, and after the whole round the battery is at ${battery}, not below 0. So a full round is possible.`, { pair: [n - 1] }, { kept: [start] })
        const moved = seen.map((x, i) => x - low + (i < start ? battery : 0))
        yield draw('end', start ? `With the start at ${start} every arrival is ${-low} higher.${battery ? ` The piers before it come last, with ${battery} more on top.` : ''} The lowest one is 0 now. The answer is ${start}.` : 'The start at pier 0 is the lowest point itself, so nothing falls below 0. The answer is 0.', { good: [start] }, { good: range(0, n) }, moved)
        return start
      },
      code: {
        python: `
def find_start(charge, way):
    battery = low = start = 0               #@ begin
    for i in range(len(charge)):
        if battery < low:                   #@ ask
            low, start = battery, i         #@ low
        battery += charge[i] - way[i]       #@ walk
    if battery < 0:                         #@ check
        return -1                           #@ no
    return start                            #@ end
`,
        js: `
function findStart(charge, way) {
  let battery = 0, low = 0, start = 0;      //@ begin
  for (let i = 0; i < charge.length; i++) {
    if (battery < low) {                    //@ ask
      low = battery;                        //@ low
      start = i;                            //@ low
    }
    battery += charge[i] - way[i];          //@ walk
  }
  if (battery < 0) return -1;               //@ check no
  return start;                             //@ end
}
`,
        java: `
class Solution {
  static int findStart(int[] charge, int[] way) {
    int battery = 0, low = 0, start = 0;    //@ begin
    for (int i = 0; i < charge.length; i++) {
      if (battery < low) {                  //@ ask
        low = battery;                      //@ low
        start = i;                          //@ low
      }
      battery += charge[i] - way[i];        //@ walk
    }
    if (battery < 0) return -1;             //@ check no
    return start;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findStart(const vector<int>& charge, const vector<int>& way) {
  int battery = 0, low = 0, start = 0;      //@ begin
  for (int i = 0; i < (int)charge.size(); i++) {
    if (battery < low) {                    //@ ask
      low = battery;                        //@ low
      start = i;                            //@ low
    }
    battery += charge[i] - way[i];          //@ walk
  }
  if (battery < 0) return -1;               //@ check no
  return start;                             //@ end
}
`,
      },
    },
    {
      id: 'skip-what-failed',
      name: 'After a failure, skip all piers up to there',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each pier is looked at once. After a failure the walk goes on behind it and never comes back.',
      idea: [
        'Travel from a start until the battery falls below 0. Say that happens behind pier `i`. Then not only this start is lost, but **every pier up to `i`**, so go on with `i + 1` and an empty battery.',
        'Beside that keep `total`, the sum of all gains. At the end of the list one look at it tells whether the remaining start works.',
      ],
      right: [
        'Take a pier P between the start and the place of failure. The boat came to P with 0 or more in the battery and still ran out. Who starts at P has 0, so not more, and runs out as well. So no pier that is skipped can be an answer, and jumping over them loses nothing.',
        'The start that is left gets to the last pier. Before it lie only failed stretches, each with a sum below 0. So the battery at the end is `total` minus these sums, and that covers all of them if `total` is not below 0. If it is below 0, no start can work, because every round adds up the same gains.',
      ],
      use: 'As a rule. The same thought, dropping a beginning that has become negative, also finds the stretch with the largest sum.',
      views: { gain: GAIN, battery: { type: 'row', label: 'battery after the way behind each pier' } },
      *steps({ charge, way }) {
        const n = charge.length, gain = gainOf({ charge, way }), seen = [], lost = []
        let start = 0, battery = 0, total = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { ...(start < n ? { start } : {}), battery, total }, gain: { cells: gain, tone: { gone: [...lost], ...tone } }, battery: { cells: range(0, n).map((i) => seen[i] ?? ''), tone: { gone: [...lost], ...mark } } })
        yield draw('begin', `Looked for is a start from which the battery never falls below 0. Begin at pier 0 and watch the gains, charge minus way. \`total\` adds up all of them.`, { now: [0] })
        for (let i = 0; i < n; i++) {
          battery += gain[i]; total += gain[i]; seen[i] = battery
          if (battery < 0) {
            const from = start, between = range(from + 1, i + 1), sum = battery
            for (const j of range(from, i + 1)) lost.push(j)
            const why = between.length ? `The boat came to ${piers(between)} with 0 or more. Starting there with 0 is no better, so skip ${between.length > 1 ? 'them' : 'it'} too.` : 'This pier alone cannot pay for its way.'
            yield draw(['load', 'skip'], `The gain of pier ${i} is ${gain[i]}, the battery falls to ${sum}. ${why}`, { gone: lost.filter((j) => j < from), bad: range(from, i + 1) }, { gone: lost.filter((j) => j < from), bad: [i] })
            start = i + 1; battery = 0
            if (start < n) yield draw('skip', `Go on with pier ${start} as the start and an empty battery. The total stays ${total}.`, { now: [start] })
          } else yield draw('load', `The gain of pier ${i} is ${gain[i]}, the battery is at ${battery}. ${i === start ? `Pier ${start} is a possible start.` : `Pier ${start} is still possible.`}`, { now: [start], ...(i === start ? {} : { pair: range(start + 1, i + 1) }) }, { now: [i] })
        }
        const ok = total >= 0
        yield draw('end', ok ? (start ? `From ${start} the boat gets to the last pier. ${start > 1 ? `Piers 0 to ${start - 1} are` : 'Pier 0 is'} still to come. The total is ${total}, not below 0, so the ${battery} in the battery ${start > 1 ? 'pay' : 'pays'} for ${start > 1 ? 'them' : 'it'}. The answer is ${start}.` : `From pier 0 the battery never fell below 0, all around. The answer is 0.`) : `The total is ${total}. Every round adds up the same gains, wherever it starts, so none can work. The answer is -1.`, ok ? { good: [start] } : { bad: range(0, n) })
        return ok ? start : -1
      },
      code: {
        python: `
def find_start(charge, way):
    start = battery = total = 0             #@ begin
    for i in range(len(charge)):
        gain = charge[i] - way[i]           #@ load
        battery += gain                     #@ load
        total += gain                       #@ load
        if battery < 0:                     #@ skip
            start = i + 1                   #@ skip
            battery = 0                     #@ skip
    return start if total >= 0 else -1      #@ end
`,
        js: `
function findStart(charge, way) {
  let start = 0, battery = 0, total = 0;    //@ begin
  for (let i = 0; i < charge.length; i++) {
    const gain = charge[i] - way[i];        //@ load
    battery += gain;                        //@ load
    total += gain;                          //@ load
    if (battery < 0) {                      //@ skip
      start = i + 1;                        //@ skip
      battery = 0;                          //@ skip
    }
  }
  return total >= 0 ? start : -1;           //@ end
}
`,
        java: `
class Solution {
  static int findStart(int[] charge, int[] way) {
    int start = 0, battery = 0, total = 0;  //@ begin
    for (int i = 0; i < charge.length; i++) {
      int gain = charge[i] - way[i];        //@ load
      battery += gain;                      //@ load
      total += gain;                        //@ load
      if (battery < 0) {                    //@ skip
        start = i + 1;                      //@ skip
        battery = 0;                        //@ skip
      }
    }
    return total >= 0 ? start : -1;         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findStart(const vector<int>& charge, const vector<int>& way) {
  int start = 0, battery = 0, total = 0;    //@ begin
  for (int i = 0; i < (int)charge.size(); i++) {
    int gain = charge[i] - way[i];          //@ load
    battery += gain;                        //@ load
    total += gain;                          //@ load
    if (battery < 0) {                      //@ skip
      start = i + 1;                        //@ skip
      battery = 0;                          //@ skip
    }
  }
  return total >= 0 ? start : -1;           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts where the gain is largest',
      js: `
function findStart(charge, way) {
  let total = 0, best = 0;
  for (let i = 0; i < charge.length; i++) {
    total += charge[i] - way[i];
    if (charge[i] - way[i] > charge[best] - way[best]) best = i;
  }
  return total < 0 ? -1 : best;
}
`,
    },
    {
      name: 'Goes on with the old battery after a failure',
      js: `
function findStart(charge, way) {
  let start = 0, battery = 0;
  for (let i = 0; i < charge.length; i++) {
    battery += charge[i] - way[i];
    if (battery < 0) start = i + 1;
  }
  return battery >= 0 ? start : -1;
}
`,
    },
    {
      name: 'Does not look at the total',
      js: `
function findStart(charge, way) {
  let start = 0, battery = 0;
  for (let i = 0; i < charge.length; i++) {
    battery += charge[i] - way[i];
    if (battery < 0) {
      start = i + 1;
      battery = 0;
    }
  }
  return start < charge.length ? start : -1;
}
`,
    },
    {
      name: 'Counts a battery of exactly 0 as run out',
      js: `
function findStart(charge, way) {
  let start = 0, battery = 0, total = 0;
  for (let i = 0; i < charge.length; i++) {
    battery += charge[i] - way[i];
    total += charge[i] - way[i];
    if (battery <= 0) {
      start = i + 1;
      battery = 0;
    }
  }
  return total >= 0 && start < charge.length ? start : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting where there is most to gain', text: 'It sounds right and is not. The pier with the large gain may stand just behind one with a small gain, and that small gain is missing at the end of the round. What counts is not the best pier, but the worst place on the way.', wrong: 'Starts where the gain is largest', shows: { charge: [0, 3, 8, 0], way: [4, 2, 1, 4] } },
    { title: 'Keeping the debt', text: 'A new start begins with 0, not with what was missing before. If the battery is not set back, later piers seem to fail although they are fine.', wrong: 'Goes on with the old battery after a failure', shows: { charge: [1, 3, 2], way: [3, 2, 1] } },
    { title: 'Trusting the last start without a check', text: 'The walk only goes up to the last pier and not around. That the way back to the start is covered as well follows from the total. If it is below 0, there is no answer.', wrong: 'Does not look at the total', shows: { charge: [1, 2], way: [3, 1] } },
    { title: 'Being too careful with 0', text: 'Arriving with an empty battery is allowed, since the pier has something to load. Only a value below 0 means that the boat did not get there.', wrong: 'Counts a battery of exactly 0 as run out', shows: { charge: [2, 2], way: [2, 2] } },
  ],
  questions: [
    { q: 'Why is it safe to skip all the piers in between?', a: 'The boat reached each of them with something in the battery or with exactly 0. A start there means 0. With less or the same you do not get farther, so each of them fails at the same place at the latest.' },
    { q: 'Is a total of 0 or more really enough?', a: 'Yes. Then the curve of the battery only has to be shifted so that its lowest point is at 0, and starting at this lowest point does just that. So there is always at least one start.' },
    { q: 'Can there be more than one start?', a: 'Yes, when the total is above 0. With charges 1, 4, 3 and ways 3, 2, 1 the piers 1 and 2 both work. With a total of exactly 0 all starts lie at equally low points.' },
    { q: 'What if the battery has a limited size?', a: 'Then the total does not decide any more, because charge can be lost when the battery is full. The plain trial of each start still works, the skipping has to be thought through again.' },
    { q: 'What if the boat may choose its direction?', a: 'Solve the question twice: once as it is, and once with the piers in reverse order, where the way of each pier is the one that leads to its former left neighbour.' },
  ],
  related: ['largest-sum-of-a-stretch', 'best-day-to-buy-and-sell', 'queue-in-a-ring', 'most-things-for-the-money'],
}
