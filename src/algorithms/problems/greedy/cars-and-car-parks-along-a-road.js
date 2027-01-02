const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const FAR = 10 ** 10
const byPlace = (parks) => [...parks].sort((a, b) => a[0] - b[0] || a[1] - b[1])
const rooms = (n) => (n === 1 ? 'The one place gets' : `The ${n} places get`)
// A best plan for the cars and parks so far, for the pictures: the park of each car, or −1 when there is no room for it yet
function plan(cars, parks) {
  const memo = new Map()
  const go = (i, j, left) => {
    if (i === cars.length) return { cost: 0 }
    const key = `${i} ${j} ${left}`
    if (memo.has(key)) return memo.get(key)
    const ways = [{ cost: 1e7 + go(i + 1, j, left).cost, park: -1, next: [i + 1, j, left] }]
    if (j < parks.length) {
      if (left) ways.unshift({ cost: Math.abs(cars[i] - parks[j][0]) + go(i + 1, j, left - 1).cost, park: j, next: [i + 1, j, left - 1] })
      const over = [i, j + 1, Math.min(cars.length, parks[j + 1]?.[1] ?? 0)], later = go(...over)
      ways.push({ ...later })
    }
    const best = ways.reduce((a, b) => (b.cost < a.cost ? b : a))
    memo.set(key, best)
    return best
  }
  const park = []
  let at = go(0, 0, Math.min(cars.length, parks[0]?.[1] ?? 0))
  while (at.next) { park.push(at.park); at = go(...at.next) }
  return park
}
// The road with its cars and parks in order, and a band from each car to its park
const ROAD = { type: 'grid', label: 'road: cars, and parks with their room' }
const BANDS = { type: 'intervals', label: 'drive of each car' }
const pointsOf = (cars, parks) => [...cars.map((x) => [x, 0]), ...parks].sort((a, b) => a[0] - b[0] || a[1] - b[1])
const road = (points, tone = {}) => ({ rows: [points.map(([, room]) => (room ? `P${room}` : 'car'))], top: points.map(([x]) => x), tone })
const bands = (cars, parks, tone = () => 'good') => {
  const bars = [], row = [], tones = {}
  plan(cars, parks).forEach((p, i) => { if (p < 0) return; bars.push([Math.min(cars[i], parks[p][0]), Math.max(cars[i], parks[p][0])]); row.push(i); (tones[tone(i, p)] ??= []).push(bars.length - 1) })
  return { bars, row, tone: tones }
}

export default {
  rank: 22005,
  title: 'Cars and car parks along a road',
  known: ['Greedy with a way back'],
  also: ['mice and holes', 'minimum cost matching on a line with capacities', 'regret greedy', 'assign workers to places on a line'],
  level: 'very hard',
  sections: ['heaps', 'dp-advanced'],
  parts: { greedy: 'sort-and-pair', heaps: 'undo-and-combine', 'dp-advanced': 'dp-optimisation' },
  tags: ['greedy', 'heap', 'stack', 'sorting', 'dynamic programming'],
  topics: ['heaps', 'sorting'],
  about: 'Every car on a straight road needs a place in a car park, and the parks have limited room. Find the shortest drive for all together.',

  task: [
    'Cars and car parks lie along one straight road. `cars[i]` is the position of a car, and each car park is given as `[position, room]`. The lists are in no order, and several cars or parks may be at the same position.',
    'Every car drives to one car park, forward or back, and no car park takes more cars than it has room for. A car at 12 that parks at 7 drives a distance of 5.',
    'Return the smallest distance that all cars can drive together. If there is not enough room for all of them, return -1.',
  ],
  call: {
    name: 'shortestDrive',
    takes: {
      cars: { type: 'int[]', label: 'Positions of the cars', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      parks: { type: 'int[][]', label: 'Car parks, position and room', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'long',
    valid({ parks }) {
      const odd = parks.find((p) => p.length !== 2 || p[1] < 1)
      if (odd) return `[${odd.join(', ')}] is no car park. Write its position and a room of 1 or more.`
    },
  },
  examples: [
    { in: { cars: [5, 10, 17, 19], parks: [[18, 1], [4, 1], [15, 2], [9, 1]] }, out: 5, why: 'The cars drive 5 to 4, 10 to 9, 17 to 15 and 19 to 18, that is 1 + 1 + 2 + 1. The park at 18 is nearer for the car at 17, but then the last car would have to drive back to 15.' },
    { in: { cars: [3, 8, 3], parks: [[5, 2]] }, out: -1, why: 'Three cars and two places.' },
    { in: { cars: [6, 2], parks: [[3, 9]] }, out: 4, why: 'Both cars park at 3, and the other places stay empty.' },
  ],
  limits: [
    { is: '1 to 100,000 cars and 1 to 100,000 car parks', so: 'A table with a cell for each park and each number of cars would have 10 billion cells.' },
    { is: 'Room from 1 to 1,000,000,000', so: 'There is no room for every place as an entry of its own. Keep a park as one entry with a number.' },
    { is: 'Positions from 0 to 1,000,000,000', so: 'The answer can reach 10 to the power of 14, and sums on the way may be ten times as large. That fits into 64 bits.' },
  ],
  hints: [
    'Go along the road from left to right. A car that only knows the parks behind it takes the nearest free place. What could a park that comes later make better?',
    'A later park may take a car over, if that is nearer for it. But what if another car comes after that and needs just this place? How much does it cost to send the first car back?',
    'Write a price tag on everything that can still be changed: how far to the right a car would like to be taken over, and for how much a place can be had again. Each tag is a single number. What happens to it when it is used?',
  ],
  asks: {
    views: { road: ROAD, bands: BANDS },
    *steps({ cars, parks }) {
      const points = pointsOf(cars, parks), draw = (say, tone, list, kind) => ({ say, road: road(points, tone), bands: { bars: list, row: list.map((_, i) => i), tone: kind } })
      yield draw('Four cars at 5, 10, 17 and 19, and four car parks. P2 is a park with room for two cars.', {}, [], {})
      yield draw('The car at 17 has the nearest park at 18. It has room for one car.', { now: [[0, 5], [0, 6]] }, [[17, 18]], { now: [0] })
      yield draw('Then the car at 19 finds it full and has to drive back to 15, a distance of 4.', { now: [[0, 7]], bad: [[0, 6]] }, [[17, 18], [15, 19]], { bad: [1] })
      yield draw('If the car at 17 drives back to 15, the last one gets the near park. 2 + 1 is less than 1 + 4.', { good: [[0, 4], [0, 6]] }, [[15, 17], [18, 19]], { good: [0, 1] })
      yield draw('With the other two cars the distance is 1 + 1 + 2 + 1 = 5. Asked for is only this number.', {}, [[4, 5], [9, 10], [15, 17], [18, 19]], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'One place short at the far end', in: { cars: [0, 1000000000, 1000000000], parks: [[1000000000, 1], [0, 2]] }, breaks: 'A search for a free place that ends after a while. One car at the far end has to drive the whole road.' },
    { name: 'The whole road before one car', in: { cars: [0], parks: [[1000000000, 1]] }, breaks: 'Code that only looks at parks on the left of a car. The only one lies at the other end of the road.' },
    { name: 'The list has another order', in: { cars: [12, 10], parks: [[11, 1], [14, 1]] }, breaks: 'Letting the cars choose in the order of the list, or fixing the shortest drive first. Both cars are 1 from 11, and the wrong one may take it.', catches: ['Each car takes the nearest free place', 'The shortest drive of all first'] },
    { name: 'The first car has to step back', in: { cars: [8, 11], parks: [[3, 1], [10, 1]] }, breaks: 'Sending the car at 8 to 10, because that is near. Then the car at 11 has to drive 8 back to the park at 3.', catches: ['Each car takes the nearest free place'] },
    { name: 'More places than cars', in: { cars: [20, 23], parks: [[2, 2], [21, 1], [25, 2]] }, breaks: 'Giving the first car the first place, the second car the second one, and so on. The places at 2 are not needed at all.', catches: ['Cars and places in order, from the left'] },
    { name: 'Two groups far from each other', in: { cars: [3, 60], parks: [[4, 1], [30, 1], [59, 1]] }, breaks: 'Shifting all cars along the places as one block. The best places do not lie side by side here.', catches: ['Cars on neighbouring places'] },
    { name: 'A place that is given back', in: { cars: [7, 12, 14], parks: [[6, 2], [13, 1]] }, breaks: 'Letting a later park take a car over for good. The park at 13 takes the car at 12, but the car at 14 needs this place more.', catches: ['Takes cars over, but never gives a place back'] },
    { name: 'A full park in the middle', in: { cars: [9, 10, 11, 12], parks: [[10, 2], [20, 5], [1, 5]] }, breaks: 'Not counting how many cars a park has taken already. Two of the four do not fit in at 10.', catches: ['Sends each car to the nearest park, full or not'] },
    { name: 'One place too few', in: { cars: [5, 5, 5, 5], parks: [[5, 1], [6, 2]] }, breaks: 'Code that returns a distance although one car has no place, or never comes to an end while it searches one.', catches: ['Sends each car to the nearest park, full or not'] },
    { name: 'All at the same position', in: { cars: [4, 4, 4], parks: [[4, 1], [4, 2], [9, 3]] }, breaks: 'Code that loses a car or a park when several stand at one position. Nobody has to drive at all.' },
    { name: 'A thousand cars, a thousand parks', size: 1000, make: 'random', breaks: 'Whatever is right only for a few cars. A table, heaps and stacks have to agree here.', catches: ['Each car takes the nearest free place', 'Cars on neighbouring places', 'Takes cars over, but never gives a place back'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'The table with a cell for each park and each number of cars. That makes 10 billion cells.', catches: ['park-by-park'] },
    { name: 'Largest size, huge car parks', size: 100000, make: (r, n) => ({ cars: r.ints(n, 0, 1000000000), parks: Array.from({ length: n }, () => [r.int(0, 1000000000), 1000000000]) }), want({ cars, parks }) { const at = parks.map((p) => p[0]).sort((a, b) => a - b), c = [...cars].sort((a, b) => a - b); let j = 0, all = 0; for (const x of c) { while (j + 1 < at.length && Math.abs(at[j + 1] - x) <= Math.abs(at[j] - x)) j++; all += Math.abs(at[j] - x) } return all }, breaks: 'An entry for every single place. Each park has room for a billion cars, and there are 100,000 parks.', catches: ['park-by-park'] },
    { name: 'Largest size, from one end to the other', size: 100000, make: (r, n) => ({ cars: Array(n).fill(0), parks: Array.from({ length: n }, () => [1000000000, 1]) }), want: ({ cars }) => cars.length * 1000000000, breaks: 'Sums in 32 bits, and a far place that is not far enough. Every car drives a billion, 10 to the power of 14 in all.', catches: ['park-by-park'] },
    { name: 'Largest size, one place missing', size: 100000, make: (r, n) => ({ cars: r.ints(n, 0, 1000000000), parks: [[r.int(0, 1000000000), n - 2], [r.int(0, 1000000000), 1]] }), want: () => -1, breaks: 'Code that compares the cars with the number of parks, or sends the last car to a full one.', catches: ['Sends each car to the nearest park, full or not'] },
  ],
  random(r, n = r.int(1, 6)) {
    const end = n > 6 ? 1000000000 : r.pick([8, 20]), many = n > 6 ? n : r.int(1, 4)
    return { cars: r.ints(n, 0, end), parks: Array.from({ length: many }, () => [r.int(0, end), r.int(1, 3)]) }
  },
  worst: (n) => ({ cars: range(0, n).map((i) => (i * 7919) % 99991), parks: range(0, n).map((i) => [(i * 104729) % 99989, 1 + (i % 2)]) }),

  approaches: [
    {
      id: 'park-by-park',
      name: 'Park by park in a table',
      time: 'O(n · m)', space: 'O(n)',
      growth: false,
      cost: 'For each of the m parks the row of n + 1 cells is filled once. The window of cells that a park can begin from moves along with it, so a cell costs only a few steps. 1,000 cars and 1,000 parks are a million cells.',
      idea: [
        'Two cars never have to cross. If the left one parks further right than the right one, the two can change their places, and nobody drives more in sum. So with everything sorted the first few cars go to the first park, the next few to the second, and so on.',
        'Keep in a row what it costs to park the first `i` cars in the parks so far. A new park takes the last few of them, none or as many as it has room for. So each cell looks back at up to `room` cells of the row before.',
        'Looking back gets quick when the drive to the new park is added up from the left: then each cell only needs the smallest of a window that moves along. A short queue holds its candidates.',
      ],
      right: 'Because no two cars cross in some best plan, each park takes a stretch of neighbouring cars, and the stretches follow each other like the parks. The row goes through all such cuts: for each number of cars and each park it takes the best way to let this park have the last few. What costs infinity stands for too little room.',
      use: 'For a few thousand cars and parks, or when a park has a price of its own or must not stay half empty.',
      views: { road: ROAD, table: { type: 'grid', look: 'table', label: 'shortest drive for the first cars' } },
      *steps({ cars, parks }) {
        const c = [...cars].sort((a, b) => a - b), p = byPlace(parks), n = c.length, points = pointsOf(c, p), rows = [[0, ...Array(n).fill(Infinity)]], from = [[]]
        for (const [y, room] of p) {
          const old = rows.at(-1), next = [], source = []
          for (let i = 0; i <= n; i++) {
            let best = i, cost = old[i], drive = 0
            for (let k = i - 1; k >= 0 && k >= i - room; k--) { drive += Math.abs(c[k] - y); if (old[k] + drive < cost) { cost = old[k] + drive; best = k } }
            next.push(cost); source.push(best)
          }
          rows.push(next); from.push(source)
        }
        const total = rows.at(-1)[n], way = []
        if (total < Infinity) for (let j = p.length, i = n; j > 0; j--) { way[j] = [from[j][i], i]; i = from[j][i] }
        const draw = (upTo, tone = {}, arrows = []) => ({ rows: rows.slice(0, upTo + 1).map((row) => row.map((v) => (v === Infinity ? '–' : v))), left: ['none', ...p.map(([y]) => `at ${y}`)].slice(0, upTo + 1), top: range(0, n + 1), tone, arrows })
        yield { at: 'begin', say: 'Sort cars and parks. Without any park only zero cars can be parked, and that costs nothing.', vars: {}, road: road(points), table: draw(0, { now: [[0, 0]] }) }
        for (const [j, [y, room]] of p.entries()) {
          const k = points.findIndex(([x, r]) => x === y && r === room), w = way[j + 1]
          const took = w ? c.slice(w[0], w[1]) : []
          const say = !w ? `The park at ${y} has room for ${room}. Each cell looks back at the ${room === 1 ? 'cell' : `${room} cells`} before it in the row above.`
            : took.length ? `The park at ${y}, room ${room}. In the best plan it takes ${took.length === 1 ? `the car at ${took[0]}` : `the cars at ${took.join(', ')}`}: ${rows[j][w[0]]} + ${took.map((x) => Math.abs(x - y)).join(' + ')} = ${rows[j + 1][w[1]]}.`
              : `The park at ${y}, room ${room}. In the best plan it stays empty, so the ${rows[j][w[0]]} is taken over from above.`
          yield { at: 'fill', say, vars: {}, road: road(points, { now: [[0, k]] }), table: draw(j + 1, w ? { now: [[j + 1, w[1]]], pair: [[j, w[0]]] } : {}, w ? [[[j, w[0]], [j + 1, w[1]]]] : []) }
        }
        yield { at: 'end', say: total === Infinity ? 'The last cell is still without a number: there is not enough room for all cars.' : `All ${n === 1 ? 'parks, one car' : `parks, all ${n} cars`}: the last cell says ${total}.`, vars: {}, road: road(points), table: draw(p.length, { [total === Infinity ? 'bad' : 'good']: [[p.length, n]] }) }
        return total === Infinity ? -1 : total
      },
      code: {
        python: `
from collections import deque

def shortest_drive(cars, parks):
    cars, n, far = sorted(cars), len(cars), float("inf")   #@ begin
    best = [0] + [far] * n                             #@ begin
    for y, room in sorted(parks):
        window, drive = deque(), 0
        for i in range(n + 1):                         #@ fill
            if i > 0:                                  #@ fill
                drive += abs(cars[i - 1] - y)          #@ fill
            value = best[i] - drive                    #@ fill
            while window and window[-1][1] >= value:
                window.pop()
            window.append((i, value))                  #@ fill
            if window[0][0] < i - room:
                window.popleft()
            best[i] = drive + window[0][1]             #@ fill
    return -1 if best[n] == far else best[n]           #@ end
`,
        js: `
function shortestDrive(cars, parks) {
  const sorted = [...cars].sort((a, b) => a - b), n = sorted.length;   //@ begin
  const best = [0];                                    //@ begin
  for (let i = 1; i <= n; i++) best.push(Infinity);    //@ begin
  for (const [y, room] of [...parks].sort((a, b) => a[0] - b[0])) {
    const window = [], values = [];
    let first = 0, drive = 0;
    for (let i = 0; i <= n; i++) {                     //@ fill
      if (i > 0) drive += Math.abs(sorted[i - 1] - y);   //@ fill
      const value = best[i] - drive;                   //@ fill
      while (window.length > first && values[values.length - 1] >= value) {
        window.pop();
        values.pop();
      }
      window.push(i);                                  //@ fill
      values.push(value);                              //@ fill
      if (window[first] < i - room) first++;
      best[i] = drive + values[first];                 //@ fill
    }
  }
  return best[n] === Infinity ? -1 : best[n];          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestDrive(int[] cars, int[][] parks) {
    int[] sorted = cars.clone();                       //@ begin
    Arrays.sort(sorted);                               //@ begin
    int[][] order = parks.clone();                     //@ begin
    Arrays.sort(order, (a, b) -> Integer.compare(a[0], b[0]));   //@ begin
    int n = sorted.length;
    long far = 1L << 60;
    long[] best = new long[n + 1], values = new long[n + 1];   //@ begin
    Arrays.fill(best, far);                            //@ begin
    best[0] = 0;                                       //@ begin
    int[] window = new int[n + 1];
    for (int[] park : order) {
      int first = 0, last = 0;
      long drive = 0;
      for (int i = 0; i <= n; i++) {                   //@ fill
        if (i > 0) drive += Math.abs(sorted[i - 1] - park[0]);   //@ fill
        long value = best[i] - drive;                  //@ fill
        while (last > first && values[last - 1] >= value) last--;
        window[last] = i;                              //@ fill
        values[last++] = value;                        //@ fill
        if (window[first] < i - park[1]) first++;
        best[i] = Math.min(far, drive + values[first]);   //@ fill
      }
    }
    return best[n] >= far / 2 ? -1 : best[n];          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long shortestDrive(vector<int> cars, vector<vector<int>> parks) {
  sort(cars.begin(), cars.end());                      //@ begin
  sort(parks.begin(), parks.end());                    //@ begin
  const int n = cars.size();
  const long long far = 1LL << 60;
  vector<long long> best(n + 1, far), values(n + 1);   //@ begin
  best[0] = 0;                                         //@ begin
  vector<int> window(n + 1);
  for (auto& park : parks) {
    int first = 0, last = 0;
    long long drive = 0;
    for (int i = 0; i <= n; i++) {                     //@ fill
      if (i > 0) drive += abs(cars[i - 1] - park[0]);  //@ fill
      long long value = best[i] - drive;               //@ fill
      while (last > first && values[last - 1] >= value) last--;
      window[last] = i;                                //@ fill
      values[last++] = value;                          //@ fill
      if (window[first] < i - park[1]) first++;
      best[i] = min(far, drive + values[first]);       //@ fill
    }
  }
  return best[n] >= far / 2 ? -1 : best[n];            //@ end
}
`,
      },
    },
    {
      id: 'two-heaps',
      name: 'Two heaps with price tags',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'Sorting all points takes the most. Each car puts one tag into each heap at most and takes each out again once, and a park puts in one entry for all its free places. So there are only a few steps in a heap for every point.',
      idea: [
        'Go along the road from left to right. A car takes a place behind it at once. For the price it pays, it would rather drive forward: if it pays 2, every park up to 2 further on is better. So the car at 17 that pays 2 has the **reach** 19.',
        'Each place behind has a tag, its position. A car at x pays x minus the tag, so it takes the largest one. When a park comes within the reach of a car, it takes the car over and saves the rest of the reach. The widest reach goes first.',
        'A place that was taken over can be had once more: its car goes back to where it was, and what was saved is lost again. That is as if the place lay further left by just this loss. So it goes back to the others with such a tag, and nobody has to know where it came from.',
        'So that no car is ever without a place, put a park with room for all very far to the left. Who is there has a reach over the whole road.',
      ],
      right: [
        'After each point the plan is the best one for everything seen so far. Say it was before, and one car is new. Compare with a best plan that has this car too. The two differ by a chain: the new car takes a place, the car that had it takes another one, and so on. Any other difference would have made the old plan better already, and that is impossible.',
        'The whole chain lies behind you, and all that is still open is the distance from x. So each chain costs x minus a fixed number, and that is its tag. The largest tag is the cheapest chain. With a new park it is the same: one place after the other, as long as the best chain saves something.',
      ],
      use: 'When something is matched along a line and room is limited. It also holds when a place has a fee, because nothing is said about the order of the tags.',
      views: { road: ROAD, bands: BANDS, tags: { type: 'grid', label: 'tags of places, their room, reach of cars' } },
      *steps({ cars, parks }) {
        const points = pointsOf(cars, parks), n = cars.length, spare = sum(parks.map((p) => p[1]))
        if (spare < n) { yield { at: 'room', say: `${n} cars and ${spare === 1 ? 'one place' : `${spare} places`}: that is not enough, so the answer is −1.`, vars: {}, road: road(points, { bad: points.flatMap(([, room], i) => (room ? [[0, i]] : [])) }), bands: { bars: [], row: [] }, tags: { rows: [['']], left: ['place'] } }; return -1 }
        const places = [{ tag: -FAR, room: n }], reach = [], shown = points.length > 4 ? 5 : points.length + 1
        let total = 0, before = []
        const sign = (v) => (v > 1e9 || v < -1e9 ? (v > 0 ? 'all' : 'far') : v), fill = (list) => range(0, shown).map((i) => list[i] ?? '')
        const tags = (now = [], mine = []) => ({ rows: [fill(places.map((p) => sign(p.tag))), fill(places.map((p) => (p.room === n && p.tag < -1e9 ? 'all' : p.room))), fill(reach.map(sign))], left: ['place', 'room', 'reach'], tone: { now: now.filter((i) => i < shown).flatMap((i) => [[0, i], [1, i]]), pair: mine.filter((i) => i < shown).map((i) => [2, i]) } })
        const state = (k) => {
          const c = points.slice(0, k + 1).filter((p) => !p[1]).map((p) => p[0]), p = points.slice(0, k + 1).filter((q) => q[1]), where = plan(c, p).map((j) => (j < 0 ? 'none' : `${p[j][0]}`)), old = before
          before = where
          return bands(c, p, (i) => (where[i] === old[i] ? 'good' : 'now'))
        }
        const order = () => { places.sort((a, b) => b.tag - a.tag); reach.sort((a, b) => b - a) }
        yield { at: 'begin', say: 'Go along the road from the left. A park far away on the left has room for everybody, so each car has a place at first.', vars: { total }, road: road(points), bands: { bars: [], row: [] }, tags: tags([0]) }
        for (const [k, [x, room]] of points.entries()) {
          const here = { now: [[0, k]] }
          if (!room) {
            const top = places[0], price = x - top.tag, back = top.from
            total += price
            if (!--top.room) places.shift()
            reach.push(x + price); order()
            const say = price > 1e9 ? `The car at ${x} finds no place yet and goes to the far park for now. Every park that comes is within its reach.`
              : `The car at ${x} takes the largest tag, ${top.tag}: ${back === undefined ? `a free place at ${top.tag}` : `the place at ${back}, and the car there goes back`}. It pays ${x} − ${top.tag} = ${price}, so its reach is ${x + price}.`
            yield { at: ['park', 'reach'], say, vars: total < 1e9 ? { x, total } : { x }, road: road(points, here), bands: state(k), tags: tags([], [reach.indexOf(x + price)]) }
            continue
          }
          let left = room
          while (left && reach.length && reach[0] > x) {
            const gain = reach.shift() - x
            total -= gain; left--
            places.push({ tag: x - gain, room: 1, from: x }); order()
            const say = gain > 1e9 ? `The park at ${x} takes a car over from the far park. Its place could be had again only if this car went back there.`
              : `The park at ${x} is within the reach ${x + gain}. It takes that car over and saves ${gain}. The place can be had again, for the tag ${x} − ${gain} = ${x - gain}.`
            yield { at: ['take', 'back'], say, vars: total < 1e9 ? { x, total } : { x }, road: road(points, here), bands: state(k), tags: tags([places.findIndex((p) => p.from === x && p.tag === x - gain)]) }
          }
          if (!left) continue
          const waits = reach.length
          places.push({ tag: x, room: left }); order()
          yield { at: 'free', say: `${left < room ? `Of the park at ${x} ${left === 1 ? 'one place stays' : `${left} places stay`} free, with the tag ${x}.` : `${waits ? `No reach goes beyond the park at ${x}, so no car moves.` : points.slice(0, k).some((p) => !p[1]) ? `No car wants to move to ${x}.` : `The park at ${x} comes before all cars.`} ${rooms(left)} the tag ${x}.`}`, vars: total < 1e9 ? { x, total } : { x }, road: road(points, here), bands: state(k), tags: tags([places.findIndex((p) => p.tag === x && p.from === undefined)]) }
        }
        yield { at: 'end', say: `The road ends. All cars have a place, and together they drive ${total}.`, vars: { total }, road: road(points), bands: state(points.length - 1), tags: tags() }
        return total
      },
      code: {
        python: `
from heapq import heappush, heappop, heapreplace

def shortest_drive(cars, parks):
    if sum(room for _, room in parks) < len(cars):     #@ room
        return -1                                      #@ room
    points = sorted([(x, 0) for x in cars] + [(y, room) for y, room in parks])   #@ begin
    places, reach, total = [(10 ** 10, len(cars))], [], 0   #@ begin
    for x, room in points:
        if room == 0:
            minus, left = places[0]                    #@ park
            price = x + minus                          #@ park
            total += price                             #@ park
            if left > 1:
                heapreplace(places, (minus, left - 1))
            else:
                heappop(places)
            heappush(reach, -(x + price))              #@ reach
            continue
        while room > 0 and reach and -reach[0] > x:
            gain = -heappop(reach) - x                 #@ take
            total -= gain                              #@ take
            room -= 1                                  #@ take
            heappush(places, (gain - x, 1))            #@ back
        if room > 0:
            heappush(places, (-x, room))               #@ free
    return total                                       #@ end
`,
        js: `
function shortestDrive(cars, parks) {
  let room = 0, total = 0;
  for (const park of parks) room += park[1];           //@ room
  if (room < cars.length) return -1;                   //@ room
  const points = cars.map((x) => [x, 0]).concat(parks);   //@ begin
  points.sort((a, b) => a[0] - b[0]);                  //@ begin
  const places = [[-1e10, cars.length]], reach = [];   //@ begin
  for (const [x, size] of points) {
    if (size === 0) {
      const top = places[0], price = x - top[0];       //@ park
      total += price;                                  //@ park
      if (--top[1] === 0) takeTop(places);
      add(reach, [x + price, 1]);                      //@ reach
      continue;
    }
    let left = size;
    while (left > 0 && reach.length > 0 && reach[0][0] > x) {
      const gain = takeTop(reach)[0] - x;              //@ take
      total -= gain;                                   //@ take
      left--;                                          //@ take
      add(places, [x - gain, 1]);                      //@ back
    }
    if (left > 0) add(places, [x, left]);              //@ free
  }
  return total;                                        //@ end
}

function add(heap, entry) {
  let i = heap.length;
  heap.push(entry);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up][0] >= entry[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = entry;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    if (kid + 1 < n && heap[kid + 1][0] > heap[kid][0]) kid++;
    if (heap[kid][0] <= last[0]) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestDrive(int[] cars, int[][] parks) {
    int n = cars.length;
    long space = 0, total = 0;
    for (int[] park : parks) space += park[1];         //@ room
    if (space < n) return -1;                          //@ room
    int[][] points = Arrays.copyOf(parks, parks.length + n);   //@ begin
    for (int i = 0; i < n; i++) points[parks.length + i] = new int[] {cars[i], 0};   //@ begin
    Arrays.sort(points, (a, b) -> Integer.compare(a[0], b[0]));   //@ begin
    PriorityQueue<long[]> places = new PriorityQueue<>((a, b) -> Long.compare(b[0], a[0]));
    PriorityQueue<Long> reach = new PriorityQueue<>(Collections.reverseOrder());
    places.add(new long[] {-10000000000L, n});         //@ begin
    for (int[] point : points) {
      long x = point[0], room = point[1];
      if (room == 0) {
        long[] top = places.peek();                    //@ park
        long price = x - top[0];                       //@ park
        total += price;                                //@ park
        if (--top[1] == 0) places.poll();
        reach.add(x + price);                          //@ reach
        continue;
      }
      while (room > 0 && !reach.isEmpty() && reach.peek() > x) {
        long gain = reach.poll() - x;                  //@ take
        total -= gain;                                 //@ take
        room--;                                        //@ take
        places.add(new long[] {x - gain, 1});          //@ back
      }
      if (room > 0) places.add(new long[] {x, room});  //@ free
    }
    return total;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long shortestDrive(const vector<int>& cars, const vector<vector<int>>& parks) {
  long long space = 0, total = 0;
  for (auto& park : parks) space += park[1];           //@ room
  if (space < (long long)cars.size()) return -1;       //@ room
  vector<pair<int, int>> points;                       //@ begin
  for (int x : cars) points.push_back({x, 0});         //@ begin
  for (auto& park : parks) points.push_back({park[0], park[1]});   //@ begin
  sort(points.begin(), points.end());                  //@ begin
  priority_queue<pair<long long, int>> places;
  priority_queue<long long> reach;
  places.push({-10000000000LL, (int)cars.size()});     //@ begin
  for (auto [x, size] : points) {
    int room = size;
    if (room == 0) {
      auto [tag, left] = places.top();                 //@ park
      long long price = x - tag;                       //@ park
      total += price;                                  //@ park
      places.pop();
      if (left > 1) places.push({tag, left - 1});
      reach.push(x + price);                           //@ reach
      continue;
    }
    while (room > 0 && !reach.empty() && reach.top() > x) {
      long long gain = reach.top() - x;                //@ take
      reach.pop();                                     //@ take
      total -= gain;                                   //@ take
      room--;                                          //@ take
      places.push({x - gain, 1});                      //@ back
    }
    if (room > 0) places.push({x, room});              //@ free
  }
  return total;                                        //@ end
}
`,
      },
    },
    {
      id: 'two-stacks',
      name: 'Two stacks, the newest tag on top',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'Only the sorting takes more than one step for each point. After it every car and every place is put on a stack once and taken off once, so 200,000 points are less than a million steps.',
      idea: [
        'The tags and the reach stay as they are. But look at what is added: a car that takes the tag t gets the reach 2x − t, and a place that is taken over from the reach r gets the tag 2x − r. Both are counted from the point where you stand.',
        'In this task the newest entry is never smaller than the ones that are there already. So the largest one always lies on top, and a stack is enough where you would expect a heap.',
      ],
      right: [
        'Take any tag t and any reach r, and say t + r were more than 2x. Then the car with the reach r could drive on to x and save r − x, and from x a place could be had for x − t. Together that saves something, although all of it lies behind you. But the plan up to here was the best one. So t + r is at most 2x.',
        'That means 2x − r is at least as large as every tag t, and 2x − t at least as large as every reach r. Exactly these two numbers are the new entries. A free place at x has the tag x, and no older tag lies further right.',
      ],
      use: 'For this task as it stands, in any size. As soon as places have a fee or cars a weight, the newest tag may be a small one, and the heaps are needed again.',
      views: { road: ROAD, bands: BANDS, places: { type: 'stack', label: 'tags of places' }, reach: { type: 'stack', label: 'reach of cars' } },
      *steps({ cars, parks }) {
        const points = pointsOf(cars, parks), n = cars.length, spare = sum(parks.map((p) => p[1]))
        if (spare < n) { yield { at: 'room', say: `There ${spare === 1 ? 'is one place' : `are ${spare} places`} for ${n} cars, so nobody has to search: −1.`, vars: {}, road: road(points), bands: { bars: [], row: [] }, places: { cells: [] }, reach: { cells: [] } }; return -1 }
        const places = [[-FAR, n]], reach = [], sign = (v) => (v > 1e9 ? 'all' : v < -1e9 ? 'far' : v)
        let total = 0
        const draw = (k, now, tone = {}) => {
          const c = points.slice(0, k + 1).filter((p) => !p[1]).map((p) => p[0]), p = points.slice(0, k + 1).filter((q) => q[1])
          return { road: road(points, now ? { now: [[0, k]] } : {}), bands: bands(c, p), places: { cells: places.map(([t, left]) => (left > 1 && t > -FAR ? `${t} ×${left}` : sign(t))), tone: tone.place ? { now: [places.length - 1] } : {} }, reach: { cells: reach.map(sign), tone: tone.reach ? { now: [reach.length - 1] } : {} } }
        }
        const sums = (x) => (total < 1e9 ? { x, total } : { x })
        yield { at: 'begin', say: 'Two stacks. In the first one lies only the far park, and the second one is empty.', vars: { total }, ...draw(-1, false, { place: true }) }
        for (const [k, [x, room]] of points.entries()) {
          if (!room) {
            const top = places.at(-1), price = x - top[0]
            total += price
            if (!--top[1]) places.pop()
            reach.push(x + price)
            yield { at: ['park', 'reach'], say: price > 1e9 ? `Car at ${x}: only the far park is left. Its reach goes on top, and no other can be wider.` : `Car at ${x}: the tag on top is ${top[0]}, so it pays ${price}. Its reach ${x + price} goes on the other stack${reach.length > 1 ? `, above ${sign(reach.at(-2))}` : ''}.`, vars: sums(x), ...draw(k, true, { reach: true }) }
            continue
          }
          let left = room
          while (left && reach.length && reach.at(-1) > x) {
            const gain = reach.pop() - x
            total -= gain; left--; places.push([x - gain, 1])
            yield { at: ['take', 'back'], say: gain > 1e9 ? `Park at ${x}: the reach on top comes from the far park. The car moves here, and a far tag goes on top.` : `Park at ${x}: the reach on top is ${x + gain}, so it saves ${gain}. The new tag ${x - gain} goes on top${places.length > 1 ? `, above ${sign(places.at(-2)[0])}` : ''}.`, vars: sums(x), ...draw(k, true, { place: true }) }
          }
          if (!left) continue
          places.push([x, left])
          yield { at: 'free', say: `Park at ${x}: ${reach.length ? `the reach on top, ${sign(reach.at(-1))}, is not beyond it. ` : 'no car wants to move. '}${left === 1 ? 'Its free place goes' : `Its ${left} free places go`} on top with the tag ${x}.`, vars: sums(x), ...draw(k, true, { place: true }) }
        }
        yield { at: 'end', say: `After the last point the sum is ${total}. Nothing had to be searched, always only the top was looked at.`, vars: { total }, ...draw(points.length - 1, false) }
        return total
      },
      code: {
        python: `
def shortest_drive(cars, parks):
    if sum(room for _, room in parks) < len(cars):     #@ room
        return -1                                      #@ room
    points = sorted([(x, 0) for x in cars] + [(y, room) for y, room in parks])   #@ begin
    places, free, reach, total = [-10 ** 10], [len(cars)], [], 0   #@ begin
    for x, room in points:
        if room == 0:
            price = x - places[-1]                     #@ park
            total += price                             #@ park
            free[-1] -= 1                              #@ park
            if free[-1] == 0:
                places.pop()
                free.pop()
            reach.append(x + price)                    #@ reach
            continue
        while room > 0 and reach and reach[-1] > x:
            gain = reach.pop() - x                     #@ take
            total -= gain                              #@ take
            room -= 1                                  #@ take
            places.append(x - gain)                    #@ back
            free.append(1)                             #@ back
        if room > 0:
            places.append(x)                           #@ free
            free.append(room)                          #@ free
    return total                                       #@ end
`,
        js: `
function shortestDrive(cars, parks) {
  let room = 0, total = 0;
  for (const park of parks) room += park[1];           //@ room
  if (room < cars.length) return -1;                   //@ room
  const points = cars.map((x) => [x, 0]).concat(parks);   //@ begin
  points.sort((a, b) => a[0] - b[0]);                  //@ begin
  const places = [-1e10], free = [cars.length], reach = [];   //@ begin
  for (const [x, size] of points) {
    if (size === 0) {
      const price = x - places[places.length - 1];     //@ park
      total += price;                                  //@ park
      if (--free[free.length - 1] === 0) {             //@ park
        places.pop();
        free.pop();
      }
      reach.push(x + price);                           //@ reach
      continue;
    }
    let left = size;
    while (left > 0 && reach.length > 0 && reach[reach.length - 1] > x) {
      const gain = reach.pop() - x;                    //@ take
      total -= gain;                                   //@ take
      left--;                                          //@ take
      places.push(x - gain);                           //@ back
      free.push(1);                                    //@ back
    }
    if (left > 0) {
      places.push(x);                                  //@ free
      free.push(left);                                 //@ free
    }
  }
  return total;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long shortestDrive(int[] cars, int[][] parks) {
    int n = cars.length, m = parks.length;
    long space = 0, total = 0;
    for (int[] park : parks) space += park[1];         //@ room
    if (space < n) return -1;                          //@ room
    int[][] points = Arrays.copyOf(parks, m + n);      //@ begin
    for (int i = 0; i < n; i++) points[m + i] = new int[] {cars[i], 0};   //@ begin
    Arrays.sort(points, (a, b) -> Integer.compare(a[0], b[0]));   //@ begin
    long[] places = new long[2 * n + m + 1], reach = new long[n];
    int[] free = new int[2 * n + m + 1];
    int top = 0, waiting = 0;
    places[0] = -10000000000L;                         //@ begin
    free[0] = n;                                       //@ begin
    for (int[] point : points) {
      long x = point[0];
      int room = point[1];
      if (room == 0) {
        long price = x - places[top];                  //@ park
        total += price;                                //@ park
        if (--free[top] == 0) top--;                   //@ park
        reach[waiting++] = x + price;                    //@ reach
        continue;
      }
      while (room > 0 && waiting > 0 && reach[waiting - 1] > x) {
        long gain = reach[--waiting] - x;                //@ take
        total -= gain;                                 //@ take
        room--;                                        //@ take
        places[++top] = x - gain;                      //@ back
        free[top] = 1;                                 //@ back
      }
      if (room > 0) {
        places[++top] = x;                             //@ free
        free[top] = room;                              //@ free
      }
    }
    return total;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

long long shortestDrive(const vector<int>& cars, const vector<vector<int>>& parks) {
  long long space = 0, total = 0;
  for (auto& park : parks) space += park[1];           //@ room
  if (space < (long long)cars.size()) return -1;       //@ room
  vector<pair<int, int>> points;                       //@ begin
  for (int x : cars) points.push_back({x, 0});         //@ begin
  for (auto& park : parks) points.push_back({park[0], park[1]});   //@ begin
  sort(points.begin(), points.end());                  //@ begin
  vector<pair<long long, int>> places = {{-10000000000LL, (int)cars.size()}};   //@ begin
  vector<long long> reach;
  for (auto [x, size] : points) {
    int room = size;
    if (room == 0) {
      long long price = x - places.back().first;       //@ park
      total += price;                                  //@ park
      if (--places.back().second == 0) places.pop_back();   //@ park
      reach.push_back(x + price);                      //@ reach
      continue;
    }
    while (room > 0 && !reach.empty() && reach.back() > x) {
      long long gain = reach.back() - x;               //@ take
      reach.pop_back();                                //@ take
      total -= gain;                                   //@ take
      room--;                                          //@ take
      places.push_back({x - gain, 1});                 //@ back
    }
    if (room > 0) places.push_back({x, room});         //@ free
  }
  return total;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Each car takes the nearest free place',
      js: `
function shortestDrive(cars, parks) {
  const left = parks.map((p) => p[1]);
  if (left.reduce((a, b) => a + b, 0) < cars.length) return -1;
  let total = 0;
  for (const x of cars) {
    let best = -1;
    for (let j = 0; j < parks.length; j++) {
      if (left[j] === 0) continue;
      if (best < 0 || Math.abs(parks[j][0] - x) < Math.abs(parks[best][0] - x)) best = j;
    }
    left[best]--;
    total += Math.abs(parks[best][0] - x);
  }
  return total;
}
`,
    },
    {
      name: 'The shortest drive of all first',
      js: `
function shortestDrive(cars, parks) {
  const left = parks.map((p) => p[1]), parked = cars.map(() => false), pairs = [];
  if (left.reduce((a, b) => a + b, 0) < cars.length) return -1;
  cars.forEach((x, i) => parks.forEach(([y], j) => pairs.push([Math.abs(x - y), i, j])));
  pairs.sort((a, b) => a[0] - b[0]);
  let total = 0;
  for (const [drive, i, j] of pairs) {
    if (parked[i] || left[j] === 0) continue;
    parked[i] = true;
    left[j]--;
    total += drive;
  }
  return total;
}
`,
    },
    {
      name: 'Cars and places in order, from the left',
      js: `
function shortestDrive(cars, parks) {
  const c = [...cars].sort((a, b) => a - b), p = [...parks].sort((a, b) => a[0] - b[0]);
  let j = 0, used = 0, total = 0;
  for (const x of c) {
    while (j < p.length && used === p[j][1]) {
      j++;
      used = 0;
    }
    if (j === p.length) return -1;
    used++;
    total += Math.abs(x - p[j][0]);
  }
  return total;
}
`,
    },
    {
      name: 'Cars on neighbouring places',
      js: `
function shortestDrive(cars, parks) {
  const c = [...cars].sort((a, b) => a - b), places = [];
  for (const [y, room] of [...parks].sort((a, b) => a[0] - b[0])) {
    for (let k = 0; k < Math.min(room, c.length); k++) places.push(y);
  }
  let best = Infinity;
  for (let first = 0; first + c.length <= places.length; first++) {
    let total = 0;
    for (let i = 0; i < c.length; i++) total += Math.abs(c[i] - places[first + i]);
    best = Math.min(best, total);
  }
  return best === Infinity ? -1 : best;
}
`,
    },
    {
      name: 'Takes cars over, but never gives a place back',
      js: `
function shortestDrive(cars, parks) {
  if (parks.reduce((sum, p) => sum + p[1], 0) < cars.length) return -1;
  const points = cars.map((x) => [x, 0]).concat(parks).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const places = [], reach = [];
  let total = 0;
  for (const [x, size] of points) {
    if (size === 0) {
      const top = places[places.length - 1], price = top ? x - top[0] : 1e10 + x;
      if (top && --top[1] === 0) places.pop();
      total += price;
      reach.push(x + price);
      reach.sort((a, b) => a - b);
    } else {
      let left = size;
      while (left > 0 && reach.length > 0 && reach[reach.length - 1] > x) {
        total -= reach.pop() - x;
        left--;
      }
      if (left > 0) places.push([x, left]);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Sends each car to the nearest park, full or not',
      js: `
function shortestDrive(cars, parks) {
  const at = parks.map((p) => p[0]).sort((a, b) => a - b);
  let j = 0, total = 0;
  for (const x of [...cars].sort((a, b) => a - b)) {
    while (j + 1 < at.length && Math.abs(at[j + 1] - x) <= Math.abs(at[j] - x)) j++;
    total += Math.abs(at[j] - x);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'The nearest place for each car', text: 'The first car takes what the second one needs more. It does not help to go along the road in order either, because the car that comes later is the one that pays.', wrong: 'Each car takes the nearest free place', shows: { cars: [7, 12, 14], parks: [[6, 2], [13, 1]] } },
    { title: 'Filling the places from the left', text: 'With as many places as cars the order decides everything: the first car gets the first place, and so on. With more places some stay empty, and which ones is the real question.', wrong: 'Cars and places in order, from the left', shows: { cars: [20, 23], parks: [[2, 2], [21, 1], [25, 2]] } },
    { title: 'Changing the plan only once', text: 'A park takes a car over, and that looks final. But the next car may pay a little more in the same plan than it would cost to send the first one back. So the place needs a new tag, and it goes back among the others.', wrong: 'Takes cars over, but never gives a place back', shows: { cars: [7, 12, 14], parks: [[6, 2], [13, 1]] } },
    { title: 'A far place that is not far enough', text: 'The far park must cost more than any real drive, or a car stays there although a place is free. With positions up to a billion, 10 to the power of 10 is enough, because one more car in a plan never changes it by more than the length of the road.' },
  ],
  questions: [
    { q: 'Why does a car that was taken over get no new reach?', a: 'It stands in the park at y now. Every park that still comes lies at y or further right, so moving on would only cost. If a later car takes its place, that car gets a reach of its own, and there the whole chain is counted.' },
    { q: 'Is this a flow in a network?', a: 'Yes, the cheapest flow from the cars to the parks. A general method would find chains by searching the network again and again. On a line every chain that ends behind you is only a number, and a heap has the best one on top.' },
    { q: 'What if a park charges a fee?', a: 'Then a free place at y with the fee f gets the tag y − f, and a park takes a car over only if its reach is beyond y + f. The newest tag may be a small one now, so take the heaps. Cars that stand in a park may then move on to a later one that is cheaper, so they need a reach after all.' },
    { q: 'How do I find out where each car parks?', a: 'Once the number is known, use that cars never have to cross. Or note how many places of each park are taken at the end, and give them to the cars in the order of the road.' },
    { q: 'What if the road is a ring?', a: 'Then a car can also drive over the point where the road begins. In a best plan some stretch of the ring may not be used at all, but nobody knows which one. Usually the drives over each stretch are counted then, and all are shifted by their middle value when every place is needed.' },
  ],
  related: ['match-sizes-to-wishes', 'k-stands-on-a-round-market-never-side-by-side', 'wheat-on-a-fields-and-maize-on-b', 'fewest-stops-for-fuel'],
}
