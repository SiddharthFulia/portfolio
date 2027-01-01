const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letter = (i) => String.fromCharCode(65 + (i % 26))
const byArrival = (arrivals) => range(0, arrivals.length).sort((a, b) => arrivals[a] - arrivals[b])
// One line for each dock. `stays` are [dock, from, to, name], in the order in which they begin
const plan = (stays, time, tone = {}) => ({ bars: stays.map(([, from, to, name]) => [from, to, name]), row: stays.map((stay) => stay[0] - 1), at: { time }, tone })
const PLAN = { type: 'intervals', label: 'one line for each dock, dock 1 on top' }
const byNumber = (a, b) => a < b
const bySoonest = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function add(heap, x, before) {
  let i = heap.push(x) - 1
  for (; i > 0 && before(heap[i], heap[(i - 1) >> 1]); i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap, before) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const counted = (ships) => ships.slice(1).map((c, i) => `dock ${i + 1} has ${c}`).join(', ')
// The wrong answers differ from the best way in one place only
const almost = ({ order = 'arrivals[a] - arrivals[b]', done = 'busy[0][0] <= start', tie = 'x[1] - y[1]', wait = '[start, dock] = take(busy);', from = 'start', bits = '', win = '>' }) => `
function mostShips(docks, arrivals, minutes) {
  const order = arrivals.map((_, i) => i).sort((a, b) => ${order});
  const ships = new Array(docks + 1).fill(0), free = [], busy = [];
  for (let d = 1; d <= docks; d++) free.push([0, d]);
  for (const i of order) {
    let start = arrivals[i], dock = 0;
    while (busy.length > 0 && ${done}) add(free, [0, take(busy)[1]]);
    if (free.length > 0) dock = take(free)[1];
    else { ${wait} }
    add(busy, [(${from} + minutes[i])${bits}, dock]);
    ships[dock]++;
  }
  let best = 1;
  for (let d = 2; d <= docks; d++) if (ships[d] ${win} ships[best]) best = d;
  return [best, ships[best]];
}

function before(x, y) {
  return x[0] !== y[0] ? x[0] < y[0] : ${tie} < 0;
}

function add(heap, x) {
  let i = heap.length;
  while (i > 0 && before(x, heap[(i - 1) >> 1])) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function take(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (!before(heap[child], last)) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`

export default {
  rank: 11016,
  title: 'Which dock unloads the most ships',
  also: ['meeting rooms iii', 'most booked room', 'two heaps for free and busy', 'room scheduling with delays', 'earliest free resource'],
  level: 'hard',
  sections: ['greedy', 'sorting'],
  parts: { heaps: 'scheduling-and-sweep-line', greedy: 'interval-scheduling' },
  tags: ['heap', 'two heaps', 'simulation', 'sorting'],
  topics: ['heaps'],
  about: 'Ships go to the free dock with the smallest number, or wait until one is done. Find the dock that unloads the most of them.',

  task: [
    'A harbour has `docks` docks, numbered from 1. Ship `i` arrives at minute `arrivals[i]` and needs a dock for `minutes[i]` minutes to be unloaded. No two ships arrive at the same minute, and the list is **not** sorted by time.',
    'A ship takes the free dock with the smallest number. A dock that finishes in the very minute of the arrival is free already. If no dock is free, the ships wait, and whoever arrived first takes the next dock that gets free. If several get free at the same time, it is again the smallest number. A ship that had to wait still needs all its minutes.',
    'Return two numbers: the number of the dock that has unloaded the most ships in the end, and how many ships that were. If several docks have the most, take the one with the smallest number.',
  ],
  call: {
    name: 'mostShips',
    takes: {
      docks: { type: 'int', label: 'Docks', min: 1, max: 100000, most: 4 },
      arrivals: { type: 'int[]', label: 'Minute of each arrival', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      minutes: { type: 'int[]', label: 'Minutes each ship needs', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid({ arrivals, minutes }) {
      if (arrivals.length !== minutes.length) return 'Each ship needs an arrival and its minutes.'
      return new Set(arrivals).size < arrivals.length ? 'Two ships arrive at the same minute.' : undefined
    },
  },
  examples: [
    { in: { docks: 3, arrivals: [8, 2, 10, 6, 3, 5], minutes: [2, 6, 1, 3, 5, 3] }, out: [2, 3], why: 'The ships of the minutes 2, 3 and 5 go to the docks 1, 2 and 3, and all three are done at 8. The ship from minute 6 has waited and gets dock 1. The ones from 8 and 10 both find dock 2 free.' },
    { in: { docks: 2, arrivals: [5, 0], minutes: [7, 8] }, out: [1, 1], why: 'The ship from minute 0 takes dock 1, the one from minute 5 takes dock 2. Each has unloaded one ship, so the smaller number is the answer.' },
    { in: { docks: 2, arrivals: [7, 5, 4], minutes: [8, 7, 9] }, out: [2, 2], why: 'At minute 7 both docks are taken, until 13 and until 12. The ship waits five minutes for dock 2.' },
  ],
  limits: [
    { is: '1 to 100,000 docks and 1 to 200,000 ships', so: 'Asking all docks for each ship would take up to 20 billion steps.', met: ({ docks, arrivals }) => docks === 100000 && arrivals.length === 200000 },
    { is: 'Arrivals from 0 to 1,000,000,000, all different', so: 'It is always clear which ship has its turn.' },
    { is: 'Each ship needs 1 to 1,000,000,000 minutes', so: 'With one dock the last ship may begin after 200 trillion minutes. That does not fit into 32 bits.' },
  ],
  hints: [
    'Put the ships in the order in which they arrive. What do you have to know about each dock to place the next ship?',
    'There are two different questions: which free dock has the smallest number, and which busy dock is done next? One order cannot answer both.',
    'Suppose no dock is free. Do you have to go on minute by minute, or can you jump to the moment that matters?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ docks, arrivals, minutes }) {
      const free = Array(docks + 1).fill(0), stays = [], ships = Array(docks + 1).fill(0)
      const text = [
        () => 'Three docks. The first ship arrives at minute 2, and dock 1 has the smallest number.',
        () => 'The next ones come at 3 and 5. They take the docks 2 and 3. All three docks are busy until 8.',
        () => 'At minute 6 ship D arrives and has to wait. At 8 all docks get free, so it takes number 1.',
        () => 'Ship E arrives at 8. Dock 1 has just been taken, and 2 is the smallest free number.',
        () => 'At minute 10 dock 2 is done in this very minute, so it counts as free and gets ship F.',
      ]
      for (const [turn, i] of byArrival(arrivals).entries()) {
        let dock = range(1, docks + 1).find((d) => free[d] <= arrivals[i])
        dock ??= range(1, docks + 1).reduce((a, b) => (free[b] < free[a] ? b : a))
        const from = Math.max(arrivals[i], free[dock])
        free[dock] = from + minutes[i]
        ships[dock]++
        stays.push([dock, from, free[dock], letter(turn)])
        if (turn === 1) continue
        yield { say: text[turn === 0 ? 0 : turn - 1](), plan: plan(stays, arrivals[i], { now: turn === 2 ? [1, 2] : [turn] }) }
      }
      const most = Math.max(...ships)
      yield { say: `Count the ships: ${counted(ships)}. The answer is dock ${ships.indexOf(most)} with ${most} ships.`, plan: plan(stays, Math.max(...free), { good: stays.flatMap((s, k) => (s[0] === ships.indexOf(most) ? [k] : [])) }) }
    },
  },
  hidden: [
    { name: 'One ship, five docks', in: { docks: 5, arrivals: [30], minutes: [12] }, breaks: 'Mixing up the numbers from 1 with places from 0. Four docks never see a ship.' },
    { name: 'Done in the minute of the arrival', in: { docks: 3, arrivals: [5, 7, 4], minutes: [1, 6, 3] }, breaks: 'Asking for an end before the arrival. Dock 1 is done at 7, and in this minute it is free.', catches: ['Counts a dock as busy in its last minute'] },
    { name: 'Always on time', in: { docks: 2, arrivals: [0, 3, 6], minutes: [3, 3, 3] }, breaks: 'Sending every second ship to dock 2, because dock 1 seems to be busy still.', catches: ['Counts a dock as busy in its last minute'] },
    { name: 'Free for longer does not count', in: { docks: 2, arrivals: [1, 5, 0], minutes: [2, 2, 4] }, breaks: 'Taking the dock that was done first. At minute 5 both are free, and then only the number matters.', catches: ['Takes the dock that was free first'] },
    { name: 'The list is not sorted', in: { docks: 2, arrivals: [5, 1, 6], minutes: [7, 9, 1] }, breaks: 'Going through the ships as they stand in the list. The second one in it arrives first.', catches: ['Does not sort by arrival'] },
    { name: 'A late start moves the end', in: { docks: 2, arrivals: [4, 2, 5, 8], minutes: [5, 9, 5, 5] }, breaks: 'Counting the minutes from the arrival. The ship from minute 5 begins at 9 and blocks its dock until 14.', catches: ['Counts the minutes from the arrival'] },
    { name: 'Two docks done together', in: { docks: 2, arrivals: [4, 5, 6], minutes: [6, 5, 4] }, breaks: 'Taking any dock that gets free next. Both are done at 10, so the third ship goes to dock 1.', catches: ['Takes the larger number when two docks finish together'] },
    { name: 'Three docks done together', in: { docks: 3, arrivals: [3, 0, 1, 2], minutes: [2, 6, 5, 4] }, breaks: 'A heap of busy docks that only knows the ends. All three are done at 6, and number 1 is next.', catches: ['Takes the larger number when two docks finish together', 'Sends ships away when all docks are busy'] },
    { name: 'Six giants at two docks', in: { docks: 2, arrivals: [3, 1, 6, 2, 9, 4], minutes: [1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1000000000] }, breaks: 'Adding up in 32 bits. After three ships dock 1 is busy until 3,000,000,001.', catches: ['Keeps the ends in 32 bits', 'Returns the last of equally busy docks'] },
    { name: 'Ends beyond 32 bits', in: { docks: 2, arrivals: [10, 20, 30, 40, 50, 60], minutes: [800000000, 600000000, 1000000000, 1000000000, 600000000, 700000000] }, breaks: 'An end in 32 bits turns negative. Then the dock looks free, and ships go to it that should wait.', catches: ['Keeps the ends in 32 bits'] },
    { name: 'Many ships, a hundred docks', size: 40000, make: (r, n) => ({ docks: 100, ...spread(r, n, 100 * Math.floor(1000000000 / n)) }), breaks: 'A mix of free docks and waiting ships over the whole day. Two different ways have to agree here.', catches: ['Counts the minutes from the arrival', 'Takes the dock that was free first'] },
    { name: 'Long waiting at three docks', size: 100000, make: (r, n) => ({ docks: 3, ...spread(r, n, 500000000) }), breaks: 'A clock that is too small. The last ships begin after 16 trillion minutes.', catches: ['Keeps the ends in 32 bits', 'Counts the minutes from the arrival'] },
    { name: 'Largest size, one dock', size: 200000, make: (r, n) => ({ docks: 1, arrivals: range(0, n).map((i) => (i === n - 1 ? 1000000000 : i)), minutes: Array(n).fill(1000000000) }), want: ({ arrivals }) => [1, arrivals.length], breaks: 'Looking through all waiting ships again and again. Nearly all 200,000 are waiting.' },
    { name: 'Largest size, every dock is taken', size: 200000, make: 'worst', breaks: 'Asking all docks for each ship. There are 100,000 docks, and after a while none is free.', catches: ['ask-every-dock'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ docks: Math.max(1, n >> 1), ...spread(r, n, 1000000000) }), breaks: 'Searching for the free dock with the smallest number one by one. Most of the time tens of thousands are busy.', catches: ['ask-every-dock'] },
  ],
  random(r, n = r.int(2, 8)) { return n > 8 ? { docks: 50, ...spread(r, n, 50 * Math.floor(1000000000 / n)) } : { docks: r.int(1, 4), arrivals: r.shuffle(range(0, n + 5)).slice(0, n), minutes: r.ints(n, 1, 9) } },
  worst: (n) => ({ docks: Math.max(1, n >> 1), arrivals: range(0, n).map((i) => n - i), minutes: range(0, n).map((i) => 900000000 + ((i * 7919) % 99991)) }),

  approaches: [
    {
      id: 'ask-every-dock',
      name: 'Ask every dock for each ship',
      time: 'O(n log n + n · d)', space: 'O(n + d)', growth: false,
      cost: 'For each of the n ships up to d docks are asked. With 200,000 ships and 100,000 docks that makes up to 20 billion steps.',
      idea: [
        'Sort the ships by arrival. Remember for each dock the minute from which it is free.',
        'For the next ship go through the docks from number 1. The first one that is free by then gets it. If there is none, take the dock that is free soonest, and let the ship begin only then. Either way write down the new end for this dock and count the ship.',
      ],
      right: 'Ships are placed in the order of their arrival, and that is also the order in which waiting ships have their turn. A later ship never changes what an earlier one has done. Only the times from which the docks are free matter for the next ship, and they are all known. Going through the docks by number settles every tie.',
      use: 'With a few hundred docks. It also shows how the two heaps of the faster way have to behave.',
      views: { plan: PLAN, docks: { type: 'grid', label: 'docks' } },
      *steps({ docks, arrivals, minutes }) {
        const free = Array(docks + 1).fill(0), ships = Array(docks + 1).fill(0), stays = []
        const grid = (tone) => ({ rows: [free.slice(1), ships.slice(1)], top: range(1, docks + 1).map(String), left: ['free at', 'ships'], tone })
        yield { at: 'begin', say: `Sort the ships by arrival and call them A, B, C and so on. All docks are free from the start.`, vars: {}, plan: plan([], 0), docks: grid({}) }
        for (const [turn, i] of byArrival(arrivals).entries()) {
          const now = arrivals[i], open = range(1, docks + 1).find((d) => free[d] <= now)
          const dock = open ?? range(1, docks + 1).reduce((a, b) => (free[b] < free[a] ? b : a))
          yield { at: 'ask', say: open ? `Ship ${letter(turn)} arrives at ${now}. ${dock === 1 ? 'Dock 1 is free' : `${dock === 2 ? 'Dock 1 is' : `The docks 1 ${dock === 3 ? 'and' : 'to'} ${dock - 1} are`} busy, dock ${dock} is free`}.` : `Ship ${letter(turn)} arrives at ${now}, and no dock is free. Dock ${dock} is the first to be done, at ${free[dock]}.`, vars: {}, plan: plan(stays, now), docks: grid({ bad: range(1, open ?? docks + 1).filter((d) => d !== dock).map((d) => [0, d - 1]), now: [[0, dock - 1]] }) }
          const from = Math.max(now, free[dock])
          free[dock] = from + minutes[i]
          ships[dock]++
          stays.push([dock, from, free[dock], letter(turn)])
          yield { at: 'go', say: `It ${from > now ? `waits until ${from} and then` : ''} needs ${minutes[i]} ${minutes[i] === 1 ? 'minute' : 'minutes'}, so dock ${dock} is free again at ${free[dock]}. That is its ${ships[dock] === 1 ? 'first' : `${['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][ships[dock]] ?? 'next'}`} ship.`.replace('  ', ' '), vars: {}, plan: plan(stays, now, { now: [turn] }), docks: grid({ now: [[0, dock - 1], [1, dock - 1]] }) }
        }
        const best = ships.indexOf(Math.max(...ships.slice(1)), 1)
        yield { at: 'end', say: `All ships are placed: ${counted(ships)}. Dock ${best} has the most.`, vars: { best }, plan: plan(stays, Math.max(...free), { good: stays.flatMap((s, k) => (s[0] === best ? [k] : [])) }), docks: grid({ good: [[1, best - 1]] }) }
        return [best, ships[best]]
      },
      code: {
        python: `
def most_ships(docks, arrivals, minutes):
    free, ships = [0] * (docks + 1), [0] * (docks + 1)   #@ begin
    for now, length in sorted(zip(arrivals, minutes)):   #@ begin
        dock = 1                                         #@ ask
        for d in range(1, docks + 1):                    #@ ask
            if free[d] <= now:                           #@ ask
                dock = d
                break
            if free[d] < free[dock]:
                dock = d
        free[dock] = max(now, free[dock]) + length       #@ go
        ships[dock] += 1                                 #@ go
    best = max(range(1, docks + 1), key=lambda d: ships[d])   #@ end
    return [best, ships[best]]                           #@ end
`,
        js: `
function mostShips(docks, arrivals, minutes) {
  const order = arrivals.map((_, i) => i).sort((a, b) => arrivals[a] - arrivals[b]);   //@ begin
  const free = new Array(docks + 1).fill(0), ships = new Array(docks + 1).fill(0);   //@ begin
  for (const i of order) {
    let dock = 1;                                        //@ ask
    for (let d = 1; d <= docks; d++) {                   //@ ask
      if (free[d] <= arrivals[i]) {                      //@ ask
        dock = d;
        break;
      }
      if (free[d] < free[dock]) dock = d;
    }
    free[dock] = Math.max(arrivals[i], free[dock]) + minutes[i];   //@ go
    ships[dock]++;                                       //@ go
  }
  let best = 1;                                          //@ end
  for (let d = 2; d <= docks; d++) if (ships[d] > ships[best]) best = d;   //@ end
  return [best, ships[best]];                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mostShips(int docks, int[] arrivals, int[] minutes) {
    Integer[] order = new Integer[arrivals.length];      //@ begin
    for (int i = 0; i < order.length; i++) order[i] = i;  //@ begin
    Arrays.sort(order, (a, b) -> Integer.compare(arrivals[a], arrivals[b]));   //@ begin
    long[] free = new long[docks + 1];                   //@ begin
    int[] ships = new int[docks + 1];                    //@ begin
    for (int i : order) {
      int dock = 1;                                      //@ ask
      for (int d = 1; d <= docks; d++) {                 //@ ask
        if (free[d] <= arrivals[i]) {                    //@ ask
          dock = d;
          break;
        }
        if (free[d] < free[dock]) dock = d;
      }
      free[dock] = Math.max(arrivals[i], free[dock]) + minutes[i];   //@ go
      ships[dock]++;                                     //@ go
    }
    int best = 1;                                        //@ end
    for (int d = 2; d <= docks; d++) if (ships[d] > ships[best]) best = d;   //@ end
    return new int[] {best, ships[best]};                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> mostShips(int docks, const vector<int>& arrivals, const vector<int>& minutes) {
  vector<int> order(arrivals.size());                    //@ begin
  iota(order.begin(), order.end(), 0);                   //@ begin
  auto earlier = [&](int a, int b) { return arrivals[a] < arrivals[b]; }; //@ begin
  sort(order.begin(), order.end(), earlier);             //@ begin
  vector<long long> free(docks + 1, 0);                  //@ begin
  vector<int> ships(docks + 1, 0);                       //@ begin
  for (int i : order) {
    int dock = 1;                                        //@ ask
    for (int d = 1; d <= docks; d++) {                   //@ ask
      if (free[d] <= arrivals[i]) {                      //@ ask
        dock = d;
        break;
      }
      if (free[d] < free[dock]) dock = d;
    }
    free[dock] = max<long long>(arrivals[i], free[dock]) + minutes[i];   //@ go
    ships[dock]++;                                       //@ go
  }
  int best = max_element(ships.begin() + 1, ships.end()) - ships.begin(); //@ end
  return {best, ships[best]};                            //@ end
}
`,
      },
    },
    {
      id: 'free-and-busy',
      name: 'Two heaps: free docks and busy docks',
      time: 'O((n + d) log n)', space: 'O(n + d)', growth: false,
      cost: 'Sorting takes about 3.5 million comparisons for 200,000 ships. After that each ship moves at most a few docks between the heaps, each time through up to 17 levels.',
      idea: [
        'Two questions come up again and again, and each gets a heap of its own. The **free** docks are ordered by number. The **busy** docks are ordered by the minute in which they are done, and with a tie by number.',
        'When a ship arrives, first bring back all docks that are done by then. Each one moves from the busy heap to the free heap.',
        'If a dock is free, take the smallest number. If not, take the top of the busy heap: the ship begins when this dock is done. There is no need to go through the minutes in between. Then the dock goes into the busy heap with its new end.',
      ],
      right: 'After bringing back the docks, the free heap holds exactly those that are done by the minute of the arrival, so its top is the dock of the rule. If it is empty, the ship waits for the earliest end, and that is the top of the busy heap, with the smaller number first. Nobody else can come in between: all ships that arrived earlier have their dock already.',
      use: 'When things go back and forth between two states and each state has an order of its own: machines, rooms, drivers, connections to a database.',
      views: { plan: PLAN, free: { type: 'heap', label: 'free docks, by number' }, busy: { type: 'heap', label: 'busy docks, as end·number' } },
      *steps({ docks, arrivals, minutes }) {
        const free = range(1, docks + 1), busy = [], ships = Array(docks + 1).fill(0), stays = []
        const both = (f = {}, b = {}) => ({ free: { cells: [...free], tone: f }, busy: { cells: busy.map(([end, d]) => `${end}·${d}`), tone: b } })
        yield { at: 'begin', say: 'Sort the ships by arrival and call them A, B, C and so on. All docks are free.', vars: {}, plan: plan([], 0), ...both() }
        for (const [turn, i] of byArrival(arrivals).entries()) {
          const now = arrivals[i], name = letter(turn), back = []
          let start = now
          while (busy.length && busy[0][0] <= now) { const [, d] = takeTop(busy, bySoonest); add(free, d, byNumber); back.push(d) }
          if (back.length) yield { at: ['next', 'back'], say: `Ship ${name} arrives at ${now}. By then ${back.length === 1 ? `dock ${back[0]} is` : `the docks ${back.slice(0, -1).join(', ')} and ${back.at(-1)} are`} done and ${back.length === 1 ? 'goes' : 'go'} back to the free ones.`, vars: { start }, plan: plan(stays, now), ...both({ now: free.flatMap((d, k) => (back.includes(d) ? [k] : [])) }) }
          const open = free.length > 0, old = open ? 0 : busy[0][0]
          let dock
          if (open) dock = takeTop(free, byNumber); else [start, dock] = takeTop(busy, bySoonest)
          ships[dock]++
          stays.push([dock, start, start + minutes[i], name])
          const at = add(busy, [start + minutes[i], dock], bySoonest)
          yield { at: [...(back.length ? [] : ['next']), open ? 'open' : 'wait', 'go'], say: open ? `${back.length ? `The smallest free number is ${dock}.` : `Ship ${name} arrives at ${now}, and dock ${dock} is the smallest free one.`} It will be done at ${start + minutes[i]} and goes to the busy ones.` : `Ship ${name} arrives at ${now}, and nobody is free. Dock ${dock} is done first, at ${old}. So the ship begins at ${old} and is done at ${start + minutes[i]}.`, vars: { start, dock }, plan: plan(stays, now, { now: [turn] }), ...both({}, { now: [at] }) }
        }
        const best = ships.indexOf(Math.max(...ships.slice(1)), 1)
        yield { at: 'end', say: `All ships are placed: ${counted(ships)}. Dock ${best} has the most.`, vars: {}, plan: plan(stays, Math.max(...stays.map((s) => s[2])), { good: stays.flatMap((s, k) => (s[0] === best ? [k] : [])) }), ...both() }
        return [best, ships[best]]
      },
      code: {
        python: `
from heapq import heappop, heappush

def most_ships(docks, arrivals, minutes):
    ships = [0] * (docks + 1)                            #@ begin
    free, busy = list(range(1, docks + 1)), []           #@ begin
    for start, length in sorted(zip(arrivals, minutes)):   #@ next begin
        while busy and busy[0][0] <= start:              #@ next
            heappush(free, heappop(busy)[1])             #@ back
        if free:                                         #@ open wait
            dock = heappop(free)                         #@ open
        else:
            start, dock = heappop(busy)                  #@ wait
        heappush(busy, (start + length, dock))           #@ go
        ships[dock] += 1                                 #@ go
    most = max(ships)                                    #@ end
    return [ships.index(most), most]                     #@ end
`,
        js: `
function mostShips(docks, arrivals, minutes) {
  const order = arrivals.map((_, i) => i).sort((a, b) => arrivals[a] - arrivals[b]);   //@ begin
  const ships = new Array(docks + 1).fill(0);            //@ begin
  const free = ships.map((_, i) => i + 1).slice(0, docks), busy = [];   //@ begin
  for (const i of order) {                               //@ next
    let start = arrivals[i], dock;                       //@ next
    while (busy.length > 0 && busy[0][0] <= start) {     //@ next
      add(free, takeTop(busy, bySoonest)[1], byNumber);  //@ back
    }
    if (free.length > 0) {                               //@ open wait
      dock = takeTop(free, byNumber);                    //@ open
    } else {
      [start, dock] = takeTop(busy, bySoonest);          //@ wait
    }
    add(busy, [start + minutes[i], dock], bySoonest);    //@ go
    ships[dock]++;                                       //@ go
  }
  let best = 1;                                          //@ end
  for (let d = 2; d <= docks; d++) if (ships[d] > ships[best]) best = d;   //@ end
  return [best, ships[best]];                            //@ end
}

const byNumber = (a, b) => a < b;
const bySoonest = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

function add(heap, x, before) {
  let i = heap.length;
  while (i > 0 && before(x, heap[(i - 1) >> 1])) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function takeTop(heap, before) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (before(last, heap[child])) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mostShips(int docks, int[] arrivals, int[] minutes) {
    Integer[] order = new Integer[arrivals.length];      //@ begin
    for (int i = 0; i < order.length; i++) order[i] = i;  //@ begin
    Arrays.sort(order, (a, b) -> Integer.compare(arrivals[a], arrivals[b]));   //@ begin
    int[] ships = new int[docks + 1];                    //@ begin
    PriorityQueue<Integer> free = new PriorityQueue<>();   //@ begin
    for (int d = 1; d <= docks; d++) free.add(d);        //@ begin
    PriorityQueue<long[]> busy = new PriorityQueue<>(    //@ begin
        (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(a[1], b[1]));   //@ begin
    for (int i : order) {                                //@ next
      long start = arrivals[i];                          //@ next
      while (!busy.isEmpty() && busy.peek()[0] <= start) {   //@ next
        free.add((int) busy.poll()[1]);                  //@ back
      }
      int dock;
      if (!free.isEmpty()) {                             //@ open wait
        dock = free.poll();                              //@ open
      } else {
        start = busy.peek()[0];                          //@ wait
        dock = (int) busy.poll()[1];                     //@ wait
      }
      busy.add(new long[] {start + minutes[i], dock});   //@ go
      ships[dock]++;                                     //@ go
    }
    int best = 1;                                        //@ end
    for (int d = 2; d <= docks; d++) if (ships[d] > ships[best]) best = d;   //@ end
    return new int[] {best, ships[best]};                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> mostShips(int docks, const vector<int>& arrivals, const vector<int>& minutes) {
  vector<int> order(arrivals.size()), ships(docks + 1, 0);   //@ begin
  iota(order.begin(), order.end(), 0);                   //@ begin
  auto earlier = [&](int a, int b) { return arrivals[a] < arrivals[b]; }; //@ begin
  sort(order.begin(), order.end(), earlier);             //@ begin
  using Busy = pair<long long, int>;
  priority_queue<int, vector<int>, greater<int>> free;   //@ begin
  priority_queue<Busy, vector<Busy>, greater<Busy>> busy;   //@ begin
  for (int d = 1; d <= docks; d++) free.push(d);         //@ begin
  for (int i : order) {                                  //@ next
    long long start = arrivals[i];                       //@ next
    while (!busy.empty() && busy.top().first <= start) { //@ next
      free.push(busy.top().second);                      //@ back
      busy.pop();                                        //@ back
    }
    int dock;
    if (!free.empty()) {                                 //@ open wait
      dock = free.top();                                 //@ open
      free.pop();                                        //@ open
    } else {
      start = busy.top().first;                          //@ wait
      dock = busy.top().second;                          //@ wait
      busy.pop();                                        //@ wait
    }
    busy.push({start + minutes[i], dock});               //@ go
    ships[dock]++;                                       //@ go
  }
  int best = max_element(ships.begin() + 1, ships.end()) - ships.begin(); //@ end
  return {best, ships[best]};                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the dock that was free first', js: almost({ done: 'false', wait: 'let end; [end, dock] = take(busy); start = Math.max(start, end);' }) },
    { name: 'Counts a dock as busy in its last minute', js: almost({ done: 'busy[0][0] < start' }) },
    { name: 'Counts the minutes from the arrival', js: almost({ from: 'arrivals[i]' }) },
    { name: 'Does not sort by arrival', js: almost({ order: 'a - b' }) },
    { name: 'Sends ships away when all docks are busy', js: almost({ wait: 'continue;' }) },
    { name: 'Takes the larger number when two docks finish together', js: almost({ tie: '(x[0] === 0 ? x[1] - y[1] : y[1] - x[1])' }) },
    { name: 'Keeps the ends in 32 bits', js: almost({ bits: ' | 0' }) },
    { name: 'Returns the last of equally busy docks', js: almost({ win: '>=' }) },
  ],
  mistakes: [
    { title: 'One heap for all docks', text: 'A single heap by the time from which a dock is free looks tempting. But if several are free, it hands out the one that was done first, and the task wants the smallest number. Free and busy docks need two orders.', wrong: 'Takes the dock that was free first', shows: { docks: 2, arrivals: [1, 5, 0], minutes: [2, 2, 4] } },
    { title: 'The end of a ship that had to wait', text: 'A ship that begins late is also done later. Add its minutes to the moment when it gets the dock, not to its arrival.', wrong: 'Counts the minutes from the arrival', shows: { docks: 2, arrivals: [4, 2, 5, 8], minutes: [5, 9, 5, 5] } },
    { title: 'Free in the last minute', text: 'A dock that is done at minute 7 can take a ship that arrives at 7. Bring back the docks with an end that is less than **or equal to** the arrival.', wrong: 'Counts a dock as busy in its last minute', shows: { docks: 3, arrivals: [5, 7, 4], minutes: [1, 6, 3] } },
    { title: 'Forgetting the number in the busy heap', text: 'Two docks can be done in the same minute. If the heap only compares the end, any of them may come out on top. The number belongs into the comparison as well.', wrong: 'Takes the larger number when two docks finish together', shows: { docks: 2, arrivals: [4, 5, 6], minutes: [6, 5, 4] } },
  ],
  questions: [
    { q: 'Why may I skip the minutes while everybody waits?', a: 'Nothing happens in them. The state of the harbour only changes when a ship arrives or a dock is done. All arrivals up to now have been dealt with, so the next thing that matters is the earliest end.' },
    { q: 'A waiting ship begins at 50, and the next one arrives at 7. Is the order still right?', a: 'Yes. The ship from minute 7 came after the waiting one, so it has its turn after it. It finds no dock that is done by 7, and waits for the earliest end like the one before.' },
    { q: 'Is there a way with one structure?', a: 'Yes, a tree over the docks that keeps the earliest free time of each part. Going down from the top you find the first dock that is free by a given minute, or the one that is free soonest. It takes the same time, but it is longer to write.' },
    { q: 'What if two ships could arrive in the same minute?', a: 'Then the task has to say who goes first, for example the one that stands further in front in the list. With a sort that keeps equal entries in order, nothing else changes.' },
  ],
  related: ['which-server-takes-the-task', 'shortest-task-first', 'tasks-with-a-pause-between-equal-ones', 'how-many-rooms-are-needed', 'waiting-room-with-urgent-cases'],
}

// Ships spread over the whole time, needing `length` minutes at most
function spread(r, n, length) {
  const step = Math.floor(1000000000 / n)
  return { arrivals: r.shuffle(range(0, n)).map((i) => i * step + r.int(0, step - 1)), minutes: r.ints(n, 1, Math.min(1000000000, 2 * length)) }
}
