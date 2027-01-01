const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[1, 4, 30], [1, 0, 12], [0, 4, 15], [1, 2, 4], [2, 3, 3], [3, 4, 2], [1, 3, 14]]
const spots = (rides) => (String(rides) === String(FIRST) ? { pos: [[1.5, 0], [0, 0.85], [0.55, 2], [1.75, 1.75], [3, 0.85]] } : {})
const picture = ({ n, rides }) => ({ nodes: range(0, n), edges: rides, ...spots(rides) })
const other = (r, n, x) => (x + r.int(1, n - 1)) % n

export default {
  rank: 16005,
  title: 'Direct or with one stop',
  also: ['cheapest route with at most one stop', 'shortest path with at most two edges', 'one stop flights'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['graph', 'shortest path'],
  topics: ['graphs', 'arrays'],
  about: 'A double bass has to get to a concert. Drivers offer to take it along, and it may change the van once. What is the lowest price?',

  task: [
    'The double bass of a school orchestra stands in town `start` and is needed in town `goal`. The `n` towns are numbered from 0 to `n - 1`. Drivers have offered to take it along: an entry `[a, b, price]` of `rides` is a van that goes from `a` to `b`, in this direction only, and asks `price` for it.',
    'The bass does not like to be carried about. So it goes with one van all the way, or it changes vans once in a town in between.',
    'Return the lowest price for the whole trip, or -1 if it cannot be done like this. Several vans may go between the same two towns, at different prices.',
  ],
  call: {
    name: 'lowestFare',
    takes: {
      n: { type: 'int', label: 'Towns', min: 2, max: 1000, most: 7 },
      rides: { type: 'int[][]', label: 'Rides (from, to, price)', min: 0, max: 100000, least: 0, upTo: 100000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 999 },
    },
    gives: 'int',
    valid({ n, rides, start, goal }) {
      if (start === goal) return 'Start and goal have to be two different towns.'
      if (start >= n || goal >= n) return `There is no town ${Math.max(start, goal)}. With ${n} towns the last one is ${n - 1}.`
      for (const ride of rides) {
        if (ride.length !== 3) return 'Each ride needs two towns and a price, such as [0, 2, 15].'
        if (ride[0] >= n || ride[1] >= n) return `There is no town ${Math.max(ride[0], ride[1])}. With ${n} towns the last one is ${n - 1}.`
        if (ride[0] === ride[1]) return `A ride leads from town ${ride[0]} to itself.`
        if (ride[2] < 1) return 'Each ride costs at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 5, rides: FIRST, start: 1, goal: 4 }, out: 16, why: 'With a change in town 3 the trip costs 14 + 2 = 16. By way of town 0 it would be 27, and the direct van wants 30. The trip 1, 2, 3, 4 for 9 needs two changes.' },
    { in: { n: 4, rides: [[3, 1, 6], [1, 0, 2], [0, 2, 7]], start: 3, goal: 2 }, out: -1, why: 'The only way leads over the towns 1 and 0, and that is one change too many.' },
    { in: { n: 3, rides: [[2, 0, 9], [2, 1, 3], [1, 0, 4], [1, 0, 8]], start: 2, goal: 0 }, out: 7, why: 'Two vans go from 1 to 0. With the cheaper one the trip costs 3 + 4 = 7, which is less than 9 for the direct van.' },
  ],
  limits: [
    { is: '2 to 1,000 towns', so: 'There are at most 998 towns in which the bass could change vans.' },
    { is: '0 to 100,000 rides', so: 'Comparing each ride with each other one can take 10 billion steps. Going through the list once takes 100,000.' },
    { is: 'Each price between 1 and 100,000', met: ({ rides }) => rides.some((ride) => ride[2] === 1) && rides.some((ride) => ride[2] === 100000) },
  ],
  hints: [
    'If the town of the change were fixed, which two rides would you need to know?',
    'For each town, the cheapest ride from the start to there is enough, and the cheapest one from there to the goal. All dearer ones can be forgotten.',
    'Both prices can be collected for all towns while you go through the rides a single time.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'towns and rides, with prices', directed: true } },
    *steps(input) {
      const { start, goal } = input, draw = (say, vars, paths = {}) => ({ say, vars: { start, goal, ...vars }, map: { ...picture(input), tone: { now: [start], kept: [goal] }, paths } })
      yield draw('Each arrow is a van, and the number is what it asks for. Arrows count in one direction only.', {})
      yield draw('One van goes all the way from 1 to 4. It costs 30.', { price: 30 }, { now: [[1, 4]] })
      yield draw('With one change in town 0 it is 12 + 15 = 27.', { price: 27 }, { now: [[1, 0], [0, 4]] })
      yield draw('4 + 3 + 2 = 9 would be the cheapest, but the bass would change vans twice. Not allowed.', { price: 9 }, { bad: [[1, 2], [2, 3], [3, 4]] })
      yield draw('The best trip that is allowed changes in town 3: 14 + 2 = 16. That is the answer.', { price: 16 }, { good: [[1, 3], [3, 4]] })
    },
  },
  hidden: [
    { name: 'No rides at all', in: { n: 2, rides: [], start: 0, goal: 1 }, breaks: 'Returning the large number the search for the lowest price began with. Nobody drives, so the answer is -1.' },
    { name: 'One ride, the dearest there is', in: { n: 2, rides: [[1, 0, 100000]], start: 1, goal: 0 }, breaks: 'Looking only for trips with a change. This one needs none.', catches: ['Forgets the direct ride'] },
    { name: 'The direct ride is no bargain', in: { n: 3, rides: [[0, 2, 9], [0, 1, 4], [1, 2, 4]], start: 0, goal: 2 }, breaks: 'Stopping as soon as a direct ride is found. With a change it costs 8 and not 9.', catches: ['Takes the direct ride whenever there is one'] },
    { name: 'A bargain with two changes', in: { n: 4, rides: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 50]], start: 0, goal: 3 }, breaks: 'Searching for the cheapest way of all. It costs 3, but the bass would change vans twice.', catches: ['Allows any number of changes'] },
    { name: 'The cheap van stands first', in: { n: 3, rides: [[0, 1, 2], [0, 1, 7], [1, 2, 3], [1, 2, 6]], start: 0, goal: 2 }, breaks: 'Writing each price over the one before. The last van from 0 to 1 is the dear one.', catches: ['Keeps the last price between two towns'] },
    { name: 'A cheap ride to the wrong town', in: { n: 4, rides: [[2, 1, 1], [1, 3, 20], [2, 0, 5], [0, 3, 5]], start: 2, goal: 3 }, breaks: 'Taking the cheapest van out of the start and looking on from there. That makes 21, and by way of town 0 it is 10.', catches: ['Begins with the cheapest ride'] },
    { name: 'Two vans come towards you', in: { n: 3, rides: [[1, 0, 2], [2, 1, 2]], start: 0, goal: 2 }, breaks: 'Using a ride against its direction. Both vans go the other way.', catches: ['Uses each ride in both directions'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going on over more than one change. With 100 rides from each town there is a way of several cheap ones.', catches: ['Allows any number of changes'] },
    { name: 'Largest size, half leave, half arrive', size: 100000, make: 'worst', breaks: 'Going through all rides again for each van that leaves the start: 50,000 times 100,000 steps.', catches: ['ride-by-ride'] },
    { name: 'Largest size, every pair at top price', size: 100000, make: (r, n) => { const towns = Math.min(1000, Math.max(3, n >> 1)); return { n: towns, rides: range(0, n).map((i) => { const town = 1 + ((i >> 1) % (towns - 2)); return i % 2 ? [town, towns - 1, 100000] : [0, town, 100000] }), start: 0, goal: towns - 1 } }, want: () => 200000, breaks: 'Comparing 50,000 vans from the start with all rides, although many of them go to the same town at the same price.', catches: ['ride-by-ride', 'Forgets that there are two rides to pay'] },
  ],
  random(r, n) {
    if (n) { const towns = Math.min(1000, Math.max(3, n >> 2)); return { n: towns, rides: r.list(n, () => { const a = r.int(0, towns - 1); return [a, other(r, towns, a), r.int(1, 100000)] }), start: 0, goal: towns - 1 } }
    const few = r.int(3, 5), start = r.int(0, few - 1)
    const rides = r.list(r.int(0, 9), () => { const a = r.int(0, few - 1); return [a, other(r, few, a), r.int(1, 20)] })
    return { n: few, rides: rides.filter(([a, b], i) => rides.slice(0, i).filter((x) => x[0] === a && x[1] === b).length < 2), start, goal: other(r, few, start) }
  },
  worst: (n) => { const towns = Math.min(1000, Math.max(3, n >> 1)); return { n: towns, rides: range(0, n).map((i) => { const town = 1 + ((i * 7) % (towns - 2)), price = 1 + ((i * 7919) % 100000); return i < n >> 1 ? [0, town, price] : [town, towns - 1, price] }), start: 0, goal: towns - 1 } },

  approaches: [
    {
      id: 'ride-by-ride',
      name: 'Look for the second ride each time',
      time: 'O(m²)', space: 'O(1)',
      cost: 'With m rides, each van that leaves the start means going through the whole list once more. If half of 100,000 rides leave the start, that is 5 billion steps.',
      idea: [
        'Take every ride that begins at the start. If it ends at the goal, its price is one possible answer.',
        'If it ends somewhere else, the bass changes vans there. So go through all rides once more and look for those that lead from this town to the goal. Add up the two prices and keep the lowest sum.',
      ],
      right: 'A trip that is allowed consists of one ride or of two. Each single ride from start to goal is looked at, and so is each pair in which the second ride begins where the first one ends. No trip is left out, and no other is counted.',
      use: 'For a short list, or to check a quicker solution against it.',
      views: { map: { type: 'graph', label: 'towns and rides, with prices', directed: true } },
      *steps(input) {
        const { n, rides, start, goal } = input
        let best = Infinity
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { best: best < Infinity ? best : null }, map: { ...picture(input), tone: { pair: [start], kept: [goal], ...tone }, paths } })
        yield draw('begin', `From town ${start} to town ${goal}. No trip is known yet.`)
        for (const [a, b, price] of rides) {
          if (a !== start) continue
          if (b === goal) {
            const better = price < best
            best = Math.min(best, price)
            yield draw('direct', `A van goes straight from ${a} to ${b} for ${price}. ${better ? 'That is the best price so far.' : 'That is no better.'}`, {}, { now: [[a, b]] })
            continue
          }
          const onward = rides.filter((ride) => ride[0] === b && ride[1] === goal)
          if (!onward.length) { yield draw('look', `The van to ${b} costs ${price}. Look through all rides: none goes from ${b} to ${goal}.`, { bad: [b] }, { bad: [[a, b]] }); continue }
          const more = Math.min(...onward.map((ride) => ride[2])), better = price + more < best
          best = Math.min(best, price + more)
          yield draw(['look', 'second'], `The van to ${b} costs ${price}. From ${b} one goes on to ${goal} for ${more}: together ${price + more}${better ? '' : ', no better'}.`, { now: [b] }, { now: [[a, b], [b, goal]] })
        }
        const answer = best < Infinity ? best : -1
        yield draw('end', answer < 0 ? 'No trip with one ride or two was found. The answer is -1.' : `All rides from town ${start} are done. The lowest price is ${answer}.`)
        return answer
      },
      code: {
        python: `
def lowest_fare(n, rides, start, goal):
    best = float("inf")                              #@ begin
    for a, b, price in rides:
        if a != start:
            continue
        if b == goal:
            best = min(best, price)                  #@ direct
        for c, d, more in rides:                     #@ look
            if c == b and d == goal:                 #@ look
                best = min(best, price + more)       #@ second
    return best if best < float("inf") else -1       #@ end
`,
        js: `
function lowestFare(n, rides, start, goal) {
  let best = Infinity;                               //@ begin
  for (const [a, b, price] of rides) {
    if (a !== start) continue;
    if (b === goal) best = Math.min(best, price);    //@ direct
    for (const ride of rides) {                      //@ look
      if (ride[0] === b && ride[1] === goal) {       //@ look
        best = Math.min(best, price + ride[2]);      //@ second
      }
    }
  }
  return best < Infinity ? best : -1;                //@ end
}
`,
        java: `
class Solution {
  static int lowestFare(int n, int[][] rides, int start, int goal) {
    int best = Integer.MAX_VALUE;                    //@ begin
    for (int[] first : rides) {
      if (first[0] != start) continue;
      if (first[1] == goal) best = Math.min(best, first[2]);    //@ direct
      for (int[] second : rides) {                   //@ look
        if (second[0] == first[1] && second[1] == goal) {       //@ look
          best = Math.min(best, first[2] + second[2]);          //@ second
        }
      }
    }
    return best < Integer.MAX_VALUE ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int lowestFare(int n, const vector<vector<int>>& rides, int start, int goal) {
  int best = INT_MAX;                                //@ begin
  for (const auto& first : rides) {
    if (first[0] != start) continue;
    if (first[1] == goal) best = min(best, first[2]);           //@ direct
    for (const auto& second : rides) {               //@ look
      if (second[0] == first[1] && second[1] == goal) {         //@ look
        best = min(best, first[2] + second[2]);      //@ second
      }
    }
  }
  return best < INT_MAX ? best : -1;                 //@ end
}
`,
      },
    },
    {
      id: 'two-price-lists',
      name: 'Two price lists that meet in the middle',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each of the m rides is looked at once and each of the n towns once. With 100,000 rides and 1,000 towns that is about 101,000 steps.',
      idea: [
        'Suppose the bass changes vans in town 3. Then only two numbers matter: the lowest price from the start to 3, and the lowest price from 3 to the goal. Which other vans there are makes no difference.',
        'So keep two lists with a place for each town. `first` holds the cheapest ride from the start to this town, `second` the cheapest ride from there to the goal. One walk through the rides fills both.',
        'Then add up the two numbers of each town. The smallest sum is the best trip with a change, and the direct ride stands in `first` at the goal.',
      ],
      right: 'The two rides of a trip can be chosen on their own, because the price of one does not depend on the other. So for a fixed town the cheapest pair is the cheapest first ride with the cheapest second one. Every trip with a change uses some town, and all towns are tried. A ride that neither begins at the start nor ends at the goal cannot be part of an allowed trip.',
      use: 'Whenever a way has exactly two parts that meet somewhere. The same two lists also work with the lengths of whole ways in place of single rides.',
      views: { map: { type: 'graph', label: 'rides from the start and rides to the goal', directed: true }, prices: { type: 'grid', label: 'cheapest ride for each town' } },
      *steps(input) {
        const { n, rides, start, goal } = input, first = Array(n).fill(Infinity), second = Array(n).fill(Infinity)
        let best = Infinity
        const from = [], to = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}, cells = {}) => ({
          at, say, vars,
          map: { ...picture(input), tone: { pair: [start], kept: [goal], ...tone }, paths: { pair: from.filter(([a, b]) => b !== goal), kept: to, ...paths } },
          prices: { rows: [[...first], [...second]], top: range(0, n), left: ['first', 'second'], tone: cells },
        })
        yield draw('begin', `\`first\` is for rides out of town ${start}, \`second\` for rides into town ${goal}. Nothing is known yet.`)
        for (const [a, b, price] of rides) {
          const starts = a === start, ends = b === goal
          if (!starts && !ends) { yield draw([], `The ride from ${a} to ${b} neither begins at ${start} nor ends at ${goal}. No allowed trip can use it.`, {}, {}, { bad: [[a, b]] }); continue }
          const old = starts ? first[b] : second[a]
          if (starts) { first[b] = Math.min(first[b], price); from.push([a, b]) }
          if (ends) { second[a] = Math.min(second[a], price); to.push([a, b]) }
          const kept = old < Infinity ? (price < old ? ` ${price} is less than ${old}.` : ` ${old} was there, and it stays if it is lower.`) : ''
          yield draw([...(starts ? ['first'] : []), ...(ends ? ['second'] : [])], `${starts && ends ? `${a} to ${b} is the direct ride, for ${price}.` : starts ? `From the start to ${b} for ${price}.` : `From ${a} to the goal for ${price}.`}${kept}`, {}, {}, { now: [[a, b]] }, { now: [...(starts ? [[0, b]] : []), ...(ends ? [[1, a]] : [])] })
        }
        best = first[goal]
        yield draw('direct', best < Infinity ? `The direct ride costs ${best}. Can a change beat that?` : 'There is no direct ride. Now look for a town to change in.', { best: best < Infinity ? best : null }, {}, {}, { now: [[0, goal]] })
        let won = goal
        for (const town of range(0, n)) {
          const sum = first[town] + second[town]
          if (sum === Infinity) continue
          const better = sum < best
          if (better) { best = sum; won = town }
          yield draw('meet', `Change in town ${town}: ${first[town]} + ${second[town]} = ${sum}. ${better ? 'The best so far.' : 'No better.'}`, { town, best }, { now: [town] }, {}, { now: [[0, town], [1, town]] })
        }
        const answer = best < Infinity ? best : -1
        yield draw('end', answer < 0 ? 'No town has a number in both rows. The answer is -1.' : `The lowest price is ${answer}${won === goal ? ', with the direct ride' : `, with a change in town ${won}`}.`, { best: answer < 0 ? null : best }, answer < 0 || won === goal ? {} : { good: [won] }, answer < 0 ? {} : { good: won === goal ? [[start, goal]] : [[start, won], [won, goal]] }, answer < 0 ? {} : { good: won === goal ? [[0, goal]] : [[0, won], [1, won]] })
        return answer
      },
      code: {
        python: `
def lowest_fare(n, rides, start, goal):
    far = 10 ** 9
    first, second = [far] * n, [far] * n             #@ begin
    for a, b, price in rides:
        if a == start:
            first[b] = min(first[b], price)          #@ first
        if b == goal:
            second[a] = min(second[a], price)        #@ second

    best = first[goal]                               #@ direct
    for town in range(n):
        best = min(best, first[town] + second[town])    #@ meet
    return best if best < far else -1                #@ end
`,
        js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity);             //@ begin
  const second = Array(n).fill(Infinity);            //@ begin
  for (const [a, b, price] of rides) {
    if (a === start) first[b] = Math.min(first[b], price);     //@ first
    if (b === goal) second[a] = Math.min(second[a], price);    //@ second
  }

  let best = first[goal];                            //@ direct
  for (let town = 0; town < n; town++) {
    best = Math.min(best, first[town] + second[town]);         //@ meet
  }
  return best < Infinity ? best : -1;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lowestFare(int n, int[][] rides, int start, int goal) {
    final int FAR = 1_000_000_000;
    int[] first = new int[n], second = new int[n];
    Arrays.fill(first, FAR);                         //@ begin
    Arrays.fill(second, FAR);                        //@ begin
    for (int[] ride : rides) {
      int a = ride[0], b = ride[1], price = ride[2];
      if (a == start) first[b] = Math.min(first[b], price);      //@ first
      if (b == goal) second[a] = Math.min(second[a], price);     //@ second
    }

    int best = first[goal];                          //@ direct
    for (int town = 0; town < n; town++) {
      best = Math.min(best, first[town] + second[town]);         //@ meet
    }
    return best < FAR ? best : -1;                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lowestFare(int n, const vector<vector<int>>& rides, int start, int goal) {
  const int FAR = 1000000000;
  vector<int> first(n, FAR), second(n, FAR);         //@ begin
  for (const auto& ride : rides) {
    int a = ride[0], b = ride[1], price = ride[2];
    if (a == start) first[b] = min(first[b], price);             //@ first
    if (b == goal) second[a] = min(second[a], price);            //@ second
  }

  int best = first[goal];                            //@ direct
  for (int town = 0; town < n; town++) {
    best = min(best, first[town] + second[town]);    //@ meet
  }
  return best < FAR ? best : -1;                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Allows any number of changes',
      js: `
function lowestFare(n, rides, start, goal) {
  const far = Array(n).fill(Infinity);
  far[start] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, price] of rides) if (far[a] + price < far[b]) { far[b] = far[a] + price; changed = true; }
  }
  return far[goal] < Infinity ? far[goal] : -1;
}
`,
    },
    {
      name: 'Takes the direct ride whenever there is one',
      js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  for (const [a, b, price] of rides) {
    if (a === start) first[b] = Math.min(first[b], price);
    if (b === goal) second[a] = Math.min(second[a], price);
  }
  if (first[goal] < Infinity) return first[goal];
  const best = Math.min(...first.map((x, town) => x + second[town]));
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Forgets the direct ride',
      js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  for (const [a, b, price] of rides) {
    if (a === start) first[b] = Math.min(first[b], price);
    if (b === goal) second[a] = Math.min(second[a], price);
  }
  const best = Math.min(...first.map((x, town) => x + second[town]));
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Begins with the cheapest ride',
      js: `
function lowestFare(n, rides, start, goal) {
  const out = rides.filter((ride) => ride[0] === start).sort((x, y) => x[2] - y[2]);
  const direct = Math.min(...out.filter((ride) => ride[1] === goal).map((ride) => ride[2]));
  if (!out.length) return -1;
  const on = Math.min(...rides.filter((ride) => ride[0] === out[0][1] && ride[1] === goal).map((ride) => ride[2]));
  const best = Math.min(direct, out[0][2] + on);
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Keeps the last price between two towns',
      js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  for (const [a, b, price] of rides) {
    if (a === start) first[b] = price;
    if (b === goal) second[a] = price;
  }
  const best = Math.min(first[goal], ...first.map((x, town) => x + second[town]));
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Uses each ride in both directions',
      js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  for (const [x, y, price] of rides) for (const [a, b] of [[x, y], [y, x]]) {
    if (a === start) first[b] = Math.min(first[b], price);
    if (b === goal) second[a] = Math.min(second[a], price);
  }
  const best = Math.min(first[goal], ...first.map((x, town) => x + second[town]));
  return best < Infinity ? best : -1;
}
`,
    },
    {
      name: 'Forgets that there are two rides to pay',
      js: `
function lowestFare(n, rides, start, goal) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  for (const [a, b, price] of rides) {
    if (a === start) first[b] = Math.min(first[b], price);
    if (b === goal) second[a] = Math.min(second[a], price);
  }
  const best = Math.min(first[goal], ...first.map((x, town) => Math.max(x, second[town])));
  return best < Infinity ? best : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Searching for the cheapest way of all', text: 'The usual methods for shortest ways do not care how many rides a way has. Here a way with three cheap rides is forbidden, even if everything else costs more.', wrong: 'Allows any number of changes', shows: { n: 4, rides: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [0, 3, 8]], start: 0, goal: 3 } },
    { title: 'Trusting the direct ride', text: 'A direct van is one candidate among others. Two cheap vans can cost less together, so the towns in between have to be looked at anyway.', wrong: 'Takes the direct ride whenever there is one', shows: { n: 3, rides: [[0, 2, 7], [0, 1, 3], [1, 2, 3]], start: 0, goal: 2 } },
    { title: 'Saving a low first price at any cost', text: 'The cheapest van out of the start may end where only dear ones go on, or none at all. Only the sum of both prices says which town is the best one.', wrong: 'Begins with the cheapest ride', shows: { n: 4, rides: [[0, 1, 1], [0, 2, 3], [2, 3, 4]], start: 0, goal: 3 } },
    { title: 'Overwriting a lower price', text: 'Two vans may go between the same towns. When the second one is dearer, the lower price has to stay in the list.', wrong: 'Keeps the last price between two towns', shows: { n: 2, rides: [[0, 1, 3], [0, 1, 5]], start: 0, goal: 1 } },
  ],
  questions: [
    { q: 'Why not use Dijkstra\'s algorithm here?', a: 'It finds the cheapest way without asking how many rides it has. To make it count them, each town would need a number for zero, one and two rides. For a single change the two lists do the same with much less code.' },
    { q: 'How do I also get the town of the change?', a: 'Remember the town whenever a sum becomes the new best one. If the direct ride wins, there is no such town. That costs one more variable and no more time.' },
    { q: 'What if two changes are allowed?', a: 'Then every ride can be the one in the middle. Fill both lists as before, and for each ride from a to b add up first[a], its price and second[b]. That is still a single further walk through the rides.' },
    { q: 'Do I need neighbour lists for this?', a: 'No. Only rides that begin at the start or end at the goal matter, and one pass over the plain list finds all of them. Neighbour lists pay off when you ask for many starts or go further than two rides.' },
  ],
  related: ['cheapest-way-with-few-stops', 'route-with-a-stop-in-between', 'shortest-path-in-a-weighted-graph'],
}
