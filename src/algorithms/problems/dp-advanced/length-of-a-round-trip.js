const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const next = (tour, i) => tour[(i + 1) % tour.length]
const lengthOf = (minutes, tour) => tour.reduce((sum, place, i) => sum + minutes[place][next(tour, i)], 0)
const isRound = (minutes, tour) => tour.length === minutes.length && new Set(tour).size === tour.length
const ROADS = { type: 'grid', label: 'minutes from the row to the column' }
const roads = (minutes, tone = {}) => ({ rows: minutes, left: range(0, minutes.length), top: range(0, minutes.length), tone })
const ways = (tour, upTo = tour.length) => range(0, upTo).map((i) => [tour[i], next(tour, i)])
const PLAN = { type: 'row', label: 'the plan, stop after stop', index: false }
const mixed = (r, n) => { const list = range(0, n); for (let i = n - 1; i > 0; i--) { const j = r.int(0, i); [list[i], list[j]] = [list[j], list[i]] } return list }
const table = (r, n, most) => range(0, n).map((a) => range(0, n).map((b) => (a === b ? 0 : r.int(1, most))))
// A plan with one place visited in the stead of another one
const spoiled = (r, n) => { const tour = mixed(r, n), i = r.int(0, n - 1); tour[i] = tour[(i + 1 + r.int(0, n - 2)) % n]; return tour }

export default {
  rank: 21007,
  title: 'Length of a round trip',
  known: ['length of a Hamiltonian cycle'],
  also: ['check a travelling salesman tour', 'validate a round trip', 'tour length in a distance matrix'],
  level: 'easy',
  sections: ['graph-search', 'matrices'],
  parts: { 'dp-advanced': 'bitmask-dp', 'graph-search': 'states-as-points', matrices: 'paths-and-distances' },
  tags: ['bitmask', 'matrix', 'bit tricks'],
  topics: [],
  about: 'Some plans for the daily round of an ice-cream van are on the table. Which one visits every place once and is the shortest?',

  task: [
    'An ice-cream van drives a round every day. The places have the numbers 0, 1, 2 and so on, and `minutes[a][b]` is the time from place `a` to place `b`. Uphill takes longer than downhill, so `minutes[b][a]` can be different.',
    'In `plans` lie some proposals, each one a list of stops in order. The van may begin anywhere, but after the last stop it drives back to the first one. A plan is only good if it stops at **every** place exactly once. Return how many minutes the shortest good plan takes, with the way back, or -1 if there is no good one.',
  ],
  call: {
    name: 'shortestRound',
    takes: {
      minutes: { type: 'int[][]', label: 'Minutes from place to place', min: 0, max: 100000, least: 2, upTo: 30, most: 5 },
      plans: { type: 'int[][]', label: 'Plans', min: 0, max: 29, least: 1, upTo: 20000, most: 5 },
    },
    gives: 'int',
    valid({ minutes, plans }) {
      const n = minutes.length
      if (minutes.some((row) => row.length !== n)) return 'Minutes: each place needs a time to every place, so as many columns as rows.'
      if (plans.some((plan) => !plan.length || plan.length > 40)) return 'Plans: each one has 1 to 40 stops.'
      if (plans.some((plan) => plan.some((place) => place >= n))) return `Plans: the places go from 0 to ${n - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { minutes: [[0, 4, 9, 7], [5, 0, 3, 8], [6, 2, 0, 4], [3, 5, 6, 0]], plans: [[2, 0, 1, 3], [1, 2, 3], [0, 1, 2, 3], [1, 2, 1, 2]] }, out: 14, why: 'The first plan takes 6 + 4 + 8 + 6 = 24 minutes, the third one 4 + 3 + 4 + 3 = 14. The second plan never comes to place 0, and the last one leaves out 0 and 3.' },
    { in: { minutes: [[0, 8], [3, 0]], plans: [[1, 0]] }, out: 11, why: '3 minutes from place 1 to place 0 and 8 minutes back.' },
    { in: { minutes: [[0, 1, 1], [1, 0, 1], [1, 1, 0]], plans: [[0, 2], [2, 1, 0, 1]] }, out: -1, why: 'The first plan leaves out place 1, and the second one stops there twice.' },
  ],
  limits: [
    { is: '2 to 30 places', so: 'Thirty ticks fit into one whole number with 32 bits.' },
    { is: 'Up to 20,000 plans with 1 to 40 stops each', so: 'Each plan can be walked through once or twice. That is less than a million stops.', met: ({ plans }) => plans.length === 20000 && plans.some((plan) => plan.length === 40) },
    { is: '`minutes` from 0 to 100,000', so: 'A round takes 3 million minutes at most.' },
  ],
  hints: [
    'Split the question in two: is the plan good, and how long does it take? For the second one you add up one number from the table for each stop.',
    'How many drives does a round with four stops have? Which one is forgotten when you go from stop to stop only?',
    'To see whether every place is there, tick each one off. Thirty ticks can be the bits of a single number: bit 5 is 1 when place 5 has been visited. How does the number look when all are ticked?',
  ],
  asks: {
    views: { roads: ROADS, plan: PLAN },
    *steps({ minutes, plans }) {
      const [a, b, c, d] = plans, show = (say, plan, look, tone = {}) => ({ say, roads: roads(minutes, { [look]: ways(plan) }), plan: { cells: plan, tone } })
      yield { say: `From place 0 to place 1 it takes ${minutes[0][1]} minutes, but from 1 to 0 it takes ${minutes[1][0]}.`, roads: roads(minutes, { now: [[0, 1], [1, 0]] }), plan: { cells: a } }
      yield show(`The first plan: ${a.map((p, i) => minutes[p][next(a, i)]).join(' + ')} = ${lengthOf(minutes, a)} minutes. The last drive leads back from ${a.at(-1)} to ${a[0]}.`, a, 'pair')
      yield show('The next plan is shorter, but it never comes to place 0. It does not count.', b, 'bad')
      yield show(`The third one visits every place once and takes ${lengthOf(minutes, c)} minutes.`, c, 'good', { good: range(0, c.length) })
      yield show(`Four stops, but 1 and 2 come twice, and 0 and 3 are missing. Return ${lengthOf(minutes, c)}.`, d, 'bad', { bad: [2, 3] })
    },
  },
  hidden: [
    { name: 'The way back is the longest', in: { minutes: [[0, 1, 9], [2, 0, 1], [90, 5, 0]], plans: [[0, 1, 2], [0, 2, 1]] }, breaks: 'Forgetting the drive from the last stop to the first one. It takes 90 minutes here, and so the other plan is the shorter one.', catches: ['Forgets the way back'] },
    { name: 'Up and down the hill', in: { minutes: [[0, 2, 30], [40, 0, 3], [4, 50, 0]], plans: [[1, 2, 0]] }, breaks: 'Reading the table with row and column swapped. Against the hill the same round takes 120 minutes.', catches: ['Reads the table the wrong way round'] },
    { name: 'One left out, one twice', in: { minutes: [[0, 7, 7, 7], [7, 0, 1, 7], [7, 1, 0, 7], [7, 7, 7, 0]], plans: [[0, 1, 2, 1], [3, 1, 0, 2]] }, breaks: 'Checking only how many stops there are. The first plan has four, but place 3 is not among them.', catches: ['Counts only the stops'] },
    { name: 'All there, one of them twice', in: { minutes: [[0, 9, 1], [9, 0, 1], [1, 1, 0]], plans: [[0, 2, 1, 2], [0, 1, 2]] }, breaks: 'Checking only that no place is missing. The first plan stops twice at place 2, and with that it is even shorter.', catches: ['Checks only that none is missing'] },
    { name: 'Begins somewhere else', in: { minutes: [[0, 3, 8], [6, 0, 2], [1, 20, 0]], plans: [[1, 2, 0], [2, 1, 0]] }, breaks: 'Driving back to place 0 in the end. The van goes back to where this plan began.', catches: ['Always drives back to place 0'] },
    { name: 'No good plan', in: { minutes: [[0, 5, 5], [5, 0, 5], [5, 5, 0]], plans: [[0], [1, 2], [2, 0, 2]] }, breaks: 'Returning 0 or a huge number when no plan is good. The task wants -1.' },
    { name: 'No minutes at all', in: { minutes: [[0, 0], [0, 0]], plans: [[0, 1]] }, breaks: 'Taking a round of 0 minutes for no plan at all.' },
    { name: 'The longest drives', in: { minutes: [[0, 100000, 1], [1, 0, 100000], [100000, 1, 0]], plans: [[2, 0, 1], [0, 2, 0, 1]] }, breaks: 'A start value for the shortest round that is not large enough. This one takes 300,000 minutes.', catches: ['Checks only that none is missing', 'Reads the table the wrong way round'] },
    { name: 'Thirty places, some plans', size: 300, make: (r, n) => ({ minutes: table(r, 30, 100000), plans: range(0, n).map((i) => (i % 3 ? mixed(r, 30) : spoiled(r, 30))) }), breaks: 'A tick list that is too short for place 29, or plans that are not checked at all.', catches: ['Reads the table the wrong way round', 'Forgets the way back'] },
    { name: 'Most plans, by chance', size: 20000, make: 'worst', breaks: 'Something slow for each stop. There are 600,000 of them.', catches: ['Counts only the stops'] },
    { name: 'Again and again through the middle', size: 20000, make: (r, n) => ({ minutes: range(0, 30).map((a) => range(0, 30).map((b) => (a === b ? 0 : a && b ? r.int(500, 900) : r.int(1, 9)))), plans: range(0, n).map((i) => (i % 500 === 2 ? mixed(r, 30) : mixed(r, 29).flatMap((p, k) => (k % 3 && k !== 1 ? [p + 1] : [0, p + 1])))) }), breaks: 'Plans with 40 stops that come to every place, but eleven times to place 0. That makes them short, and it is not allowed.', catches: ['Checks only that none is missing'] },
  ],
  random: (r, n = r.int(2, 4)) => ({ minutes: table(r, n, 9), plans: range(0, r.int(1, 4)).map(() => (r.chance(0.6) ? mixed(r, n) : r.chance(0.5) ? spoiled(r, n) : r.ints(r.int(1, 5), 0, n - 1))) }),
  worst: (n) => ({ minutes: range(0, 30).map((a) => range(0, 30).map((b) => (a === b ? 0 : ((a * 7919 + b * 104729) % 99991) + 10))), plans: range(0, n).map((i) => { const step = [1, 7, 11, 13, 17, 19, 23, 29][i % 8]; return range(0, 30).map((k) => (k * step + (i >> 3)) % 30).map((p, k, list) => (k === (i * 5) % 30 && i % 2 ? list[(k + 1) % 30] : p)) }) }),

  approaches: [
    {
      id: 'look-back-at-every-stop',
      name: 'Look back at every stop',
      time: 'O(p · n²)', space: 'O(1)',
      growth: false,
      cost: 'p is the number of plans and n the number of places. Each stop is compared with all stops before it, which is up to 435 comparisons for a plan with 30 stops.',
      idea: [
        'Go through each plan on its own. Add up the minutes from each stop to the next one, and from the last one to the first.',
        'To find out whether the plan is good, look back at every stop: did this place come before? If no place comes twice, and there are as many stops as places, then every place is there.',
      ],
      right: 'A plan with n stops, all different and all out of n places, cannot leave one out, because there is no other place left to fill its stop. So counting the stops and looking for repeats is enough. The sum contains each drive of the round once, for stop i is always joined to the one behind it, and the last to the first.',
      use: 'For short lists, or when the places have names and not numbers.',
      views: { roads: ROADS, plan: PLAN },
      *steps({ minutes, plans }) {
        const n = minutes.length
        let best = -1, winner
        for (const [p, plan] of plans.entries()) {
          let length = 0
          if (plan.length !== n) {
            yield { at: [], say: `Plan ${p} has ${plan.length} ${plan.length === 1 ? 'stop' : 'stops'}, but there are ${n} places. It cannot be good.`, vars: { best }, roads: roads(minutes), plan: { cells: plan, tone: { gone: range(0, plan.length) } } }
            continue
          }
          const twice = plan.findIndex((place, i) => plan.indexOf(place) < i), all = twice < 0
          for (const [i, place] of (all ? plan : plan.slice(0, twice + 1)).entries()) {
            if (i === twice) {
              yield { at: 'twice', say: `Stop ${i}: place ${place} came before, as stop ${plan.indexOf(place)}. So another place must be missing, and plan ${p} is no good.`, vars: {}, roads: roads(minutes, { gone: ways(plan, i) }), plan: { cells: plan, tone: { bad: [plan.indexOf(place), i] } } }
              break
            }
            length += minutes[place][next(plan, i)]
            yield { at: 'add', say: `Plan ${p}: ${i ? `${place} did not come before. ` : ''}From ${place} ${i === n - 1 ? 'back ' : ''}to ${next(plan, i)}: ${minutes[place][next(plan, i)]}, ${length} in all.`, vars: { length }, roads: roads(minutes, { now: [[place, next(plan, i)]], pair: ways(plan, i) }), plan: { cells: plan, tone: { now: [i], kept: range(0, i) } } }
          }
          if (!all) continue
          const better = best < 0 || length < best, before = best
          if (better) [best, winner] = [length, plan]
          yield { at: better ? 'best' : [], say: `Plan ${p} is good and takes ${length}. ${better ? (before < 0 ? 'It is the first good one.' : `Shorter than ${before}.`) : `Not shorter than ${best}.`}`, vars: { best }, roads: roads(minutes, { [better ? 'good' : 'kept']: ways(plan) }), plan: { cells: plan, tone: { [better ? 'good' : 'kept']: range(0, n) } } }
        }
        yield { at: 'end', say: best < 0 ? 'No plan was good. Return -1.' : `The shortest good plan takes ${best} minutes.`, vars: { best }, ...(winner && { roads: roads(minutes, { good: ways(winner) }), plan: { cells: winner, tone: { good: range(0, n) } } }) }
        return best
      },
      code: {
        python: `
def shortest_round(minutes, plans):
    best = -1
    for plan in plans:
        stops = len(plan)
        good, length = stops == len(minutes), 0
        for i in range(stops):
            for before in range(i):
                if plan[before] == plan[i]:
                    good = False                   #@ twice
            length += minutes[plan[i]][plan[(i + 1) % stops]]   #@ add
        if good and (best < 0 or length < best):
            best = length                          #@ best
    return best                                    #@ end
`,
        js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    const stops = plan.length;
    let good = stops === minutes.length, length = 0;
    for (let i = 0; i < stops; i++) {
      for (let before = 0; before < i; before++) {
        if (plan[before] === plan[i]) good = false;   //@ twice
      }
      length += minutes[plan[i]][plan[(i + 1) % stops]];   //@ add
    }
    if (good && (best < 0 || length < best)) best = length;   //@ best
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int shortestRound(int[][] minutes, int[][] plans) {
    int best = -1;
    for (int[] plan : plans) {
      int stops = plan.length, length = 0;
      boolean good = stops == minutes.length;
      for (int i = 0; i < stops; i++) {
        for (int before = 0; before < i; before++) {
          if (plan[before] == plan[i]) good = false;   //@ twice
        }
        length += minutes[plan[i]][plan[(i + 1) % stops]];   //@ add
      }
      if (good && (best < 0 || length < best)) best = length;   //@ best
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestRound(vector<vector<int>>& minutes, vector<vector<int>>& plans) {
  int best = -1;
  for (const vector<int>& plan : plans) {
    size_t stops = plan.size();
    bool good = stops == minutes.size();
    int length = 0;
    for (size_t i = 0; i < stops; i++) {
      for (size_t before = 0; before < i; before++) {
        if (plan[before] == plan[i]) good = false;   //@ twice
      }
      length += minutes[plan[i]][plan[(i + 1) % stops]];   //@ add
    }
    if (good && (best < 0 || length < best)) best = length;   //@ best
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-number-as-tick-list',
      name: 'One number as a tick list',
      time: 'O(p · n)', space: 'O(1)',
      growth: false,
      cost: 'p is the number of plans and n the number of places. Each stop costs one addition and one tick. A tick is a single step for the computer, and so is looking at all ticks at once.',
      idea: [
        'Give each place one bit of a number: bit 0 belongs to place 0, bit 1 to place 1 and so on. `seen` starts at 0, so nothing is ticked. Place 3 is ticked with `seen |= 1 << 3`. If it was ticked before, nothing changes.',
        'When all n places are ticked, the lowest n bits are 1, and that is the number 2ⁿ - 1. One comparison tells whether a place is missing.',
        'If all are ticked and the plan has exactly n stops, each place has come once. The minutes are added up along the way.',
      ],
      right: 'A bit turns to 1 exactly when its place comes up, and it never goes back to 0. So the number is 2ⁿ - 1 only if all n places were there. With n stops for n places none can have come twice, for then another one would have had no stop.',
      use: 'Whenever you have to remember which of up to about 30 things are done. Dynamic programming over sets is built on it: there the number is the index of a table.',
      views: { roads: ROADS, plan: PLAN, ticks: { type: 'row', label: 'seen: a tick for each place' } },
      *steps({ minutes, plans }) {
        const n = minutes.length, all = 2 ** n - 1, ticks = (seen, tone = {}) => ({ cells: range(0, n).map((p) => (seen >> p) & 1), tone })
        let best = -1, winner
        yield { at: 'all', say: `With all ${n} places ticked, the number is ${range(0, n).map((p) => 2 ** p).join(' + ')} = ${all}.`, vars: { all, best }, roads: roads(minutes), plan: { cells: plans[0] }, ticks: ticks(all, { good: range(0, n) }) }
        for (const [p, plan] of plans.entries()) {
          let seen = 0, length = 0
          for (const [i, place] of plan.entries()) {
            const known = (seen >> place) & 1
            seen |= 1 << place
            length += minutes[place][next(plan, i)]
            yield { at: ['tick', 'add'], say: `Plan ${p}, place ${place}: ${known ? 'it has its tick already, nothing changes' : `tick it, that adds ${2 ** place}`}. ${i === plan.length - 1 ? 'Back' : 'On'} to ${next(plan, i)} it takes ${minutes[place][next(plan, i)]}, ${length} in all.`, vars: { seen, length }, roads: roads(minutes, { now: [[place, next(plan, i)]], pair: ways(plan, i) }), plan: { cells: plan, tone: { now: [i], kept: range(0, i) } }, ticks: ticks(seen, { [known ? 'bad' : 'now']: [place] }) }
          }
          const good = seen === all && plan.length === n, missing = range(0, n).filter((x) => !((seen >> x) & 1)), better = good && (best < 0 || length < best), before = best
          if (better) [best, winner] = [length, plan]
          yield { at: better ? 'best' : [], say: !good ? (missing.length ? `${seen} is not ${all}: ${missing.length === 1 ? `place ${missing[0]} has` : `the places ${spoken(missing)} have`} no tick. Plan ${p} is no good.` : `All are ticked, but with ${plan.length} stops for ${n} places one came twice. Plan ${p} is no good.`) : `seen is ${all}, and there are ${n} stops. Plan ${p} is good and takes ${length}, ${better ? (before < 0 ? 'the first good one' : `shorter than ${before}`) : `not shorter than ${best}`}.`, vars: { best }, roads: roads(minutes, { [better ? 'good' : good ? 'kept' : 'gone']: ways(plan) }), plan: { cells: plan, tone: { [better ? 'good' : good ? 'kept' : 'gone']: range(0, plan.length) } }, ticks: ticks(seen, good ? { good: range(0, n) } : { bad: missing }) }
        }
        yield { at: 'end', say: best < 0 ? 'No plan was good. Return -1.' : `The shortest good plan takes ${best} minutes.`, vars: { best }, ...(winner && { roads: roads(minutes, { good: ways(winner) }), plan: { cells: winner, tone: { good: range(0, n) } } }) }
        return best
      },
      code: {
        python: `
def shortest_round(minutes, plans):
    places = len(minutes)
    all, best = (1 << places) - 1, -1              #@ all
    for plan in plans:
        seen = length = 0
        for i, place in enumerate(plan):
            seen |= 1 << place                     #@ tick
            length += minutes[place][plan[(i + 1) % len(plan)]]   #@ add
        if seen == all and len(plan) == places and (best < 0 or length < best):
            best = length                          #@ best
    return best                                    #@ end
`,
        js: `
function shortestRound(minutes, plans) {
  const places = minutes.length, all = 2 ** places - 1;
  let best = -1;                                   //@ all
  for (const plan of plans) {
    let seen = 0, length = 0;
    for (let i = 0; i < plan.length; i++) {
      seen |= 1 << plan[i];                        //@ tick
      length += minutes[plan[i]][plan[(i + 1) % plan.length]];   //@ add
    }
    if (seen === all && plan.length === places && (best < 0 || length < best)) {
      best = length;                               //@ best
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int shortestRound(int[][] minutes, int[][] plans) {
    int places = minutes.length, all = (1 << places) - 1, best = -1;   //@ all
    for (int[] plan : plans) {
      int seen = 0, length = 0;
      for (int i = 0; i < plan.length; i++) {
        seen |= 1 << plan[i];                      //@ tick
        length += minutes[plan[i]][plan[(i + 1) % plan.length]];   //@ add
      }
      if (seen == all && plan.length == places && (best < 0 || length < best)) {
        best = length;                             //@ best
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int shortestRound(vector<vector<int>>& minutes, vector<vector<int>>& plans) {
  size_t places = minutes.size();
  int all = (1 << places) - 1, best = -1;          //@ all
  for (const vector<int>& plan : plans) {
    int seen = 0, length = 0;
    for (size_t i = 0; i < plan.size(); i++) {
      seen |= 1 << plan[i];                        //@ tick
      length += minutes[plan[i]][plan[(i + 1) % plan.size()]];   //@ add
    }
    if (seen == all && plan.size() == places && (best < 0 || length < best)) {
      best = length;                               //@ best
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets the way back',
      js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    if (plan.length !== minutes.length || new Set(plan).size !== plan.length) continue;
    let length = 0;
    for (let i = 1; i < plan.length; i++) length += minutes[plan[i - 1]][plan[i]];
    if (best < 0 || length < best) best = length;
  }
  return best;
}
`,
    },
    {
      name: 'Counts only the stops',
      js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    if (plan.length !== minutes.length) continue;
    let length = 0;
    for (let i = 0; i < plan.length; i++) length += minutes[plan[i]][plan[(i + 1) % plan.length]];
    if (best < 0 || length < best) best = length;
  }
  return best;
}
`,
    },
    {
      name: 'Checks only that none is missing',
      js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    if (new Set(plan).size !== minutes.length) continue;
    let length = 0;
    for (let i = 0; i < plan.length; i++) length += minutes[plan[i]][plan[(i + 1) % plan.length]];
    if (best < 0 || length < best) best = length;
  }
  return best;
}
`,
    },
    {
      name: 'Reads the table the wrong way round',
      js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    if (plan.length !== minutes.length || new Set(plan).size !== plan.length) continue;
    let length = 0;
    for (let i = 0; i < plan.length; i++) length += minutes[plan[(i + 1) % plan.length]][plan[i]];
    if (best < 0 || length < best) best = length;
  }
  return best;
}
`,
    },
    {
      name: 'Always drives back to place 0',
      js: `
function shortestRound(minutes, plans) {
  let best = -1;
  for (const plan of plans) {
    if (plan.length !== minutes.length || new Set(plan).size !== plan.length) continue;
    let length = minutes[plan.at(-1)][0];
    for (let i = 1; i < plan.length; i++) length += minutes[plan[i - 1]][plan[i]];
    if (best < 0 || length < best) best = length;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the way back', text: 'A round with four stops has four drives, not three. Join stop i with stop (i + 1) % n, and the last one finds its way to the first by itself.', wrong: 'Forgets the way back', shows: { minutes: [[0, 2], [6, 0]], plans: [[0, 1]] } },
    { title: 'Checking only the number of stops', text: 'The right number of stops does not say that they are all different. If one place comes twice, another one has to be missing.', wrong: 'Counts only the stops', shows: { minutes: [[0, 1, 9], [1, 0, 9], [9, 9, 0]], plans: [[2, 1, 0], [0, 1, 0]] } },
    { title: 'Checking only that all are there', text: 'The other half of the same slip. A plan can come to every place and stop at one of them twice. Besides the full tick list you need the number of stops.', wrong: 'Checks only that none is missing', shows: { minutes: [[0, 7, 1], [7, 0, 1], [1, 1, 0]], plans: [[1, 0, 2], [2, 0, 2, 1]] } },
  ],
  questions: [
    { q: 'How do you find the best round without any plans?', a: 'Trying all orders is hopeless beyond a dozen places. But the tick list helps: for each set of visited places and each last stop, keep the shortest way so far. That is a table with 2ⁿ · n entries, and it works up to about 20 places.' },
    { q: 'Does it matter where a plan begins?', a: 'Not for its length. The round 2, 0, 1, 3 has the same four drives as 0, 1, 3, 2. So when you search for the best round, you can fix the first stop and save a factor of n.' },
    { q: 'What do I do with more than 32 places?', a: 'Use a number with 64 bits up to 64 places. In JavaScript the bit operations end at 32 bits, so take a BigInt or two numbers. Beyond that a list of true and false does the same.' },
    { q: 'Why not use a set for the ticks?', a: 'That works as well and reads nicely. A set has to find each entry by its hash, though, and it cannot be the index of a table. The number can, and that is why the bitmask is worth knowing.' },
  ],
  related: ['shortest-round-trip-through-all-towns', 'different-hats-for-everyone', 'smallest-team-with-all-skills'],
}
