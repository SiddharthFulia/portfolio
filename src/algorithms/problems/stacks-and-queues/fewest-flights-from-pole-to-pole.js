const BILLION = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const flown = (k) => (k === 1 ? '1 flight' : `${k} flights`)
const placed = (xs) => `place${xs.length > 1 ? 's' : ''} ${spoken(xs)}`
// The nearest pole in front of (or behind) each one that is not lower (sign 1) or not higher (sign -1), as flights [from, to]
const nearest = (heights, sign, ahead) => range(0, heights.length).flatMap((i) => {
  const step = ahead ? 1 : -1
  for (let j = i + step; j >= 0 && j < heights.length; j += step) if (sign * heights[j] >= sign * heights[i]) return [[Math.min(i, j), Math.max(i, j)]]
  return []
})

export default {
  rank: 10017,
  title: 'Fewest flights from pole to pole',
  also: ['discrete centrifugal jumps', 'minimum discrete jumps', 'skyscraper jumps'],
  level: 'hard',
  sections: ['dp-sequences'],
  parts: { 'stacks-and-queues': 'next-larger', 'dp-sequences': 'climbing-stairs' },
  tags: ['monotonic stack', 'dynamic programming', 'breadth-first search'],
  topics: ['stacks', 'arrays'],
  about: 'A swallow wants from the first pole of a row to the last. It may fly over lower poles or below the tops of higher ones, never past both.',

  task: [
    'Poles stand in a row along a river, and you get their `heights`. A swallow sits on the top of the first one and wants to get to the top of the last one. It flies from top to top, and only forward.',
    'To the next pole it can always fly. Further than that there are two ways. It can fly over the poles between if all of them are lower than both, the pole where it starts and the pole where it lands. Or it can stay below their tops if all of them are higher than both. A pole between of the same height as one of the two is always in the way.',
    'Return the fewest flights that lead to the last pole. If there is only one pole, the answer is 0.',
  ],
  call: {
    name: 'fewestFlights',
    takes: { heights: { type: 'int[]', label: 'Heights of the poles', min: 1, max: BILLION, least: 1, upTo: 200000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { heights: [6, 4, 6, 4, 9, 8, 3, 2] }, out: 4, why: 'To the 4 next to it, from there below the 6 to the other 4, then below the 9 and the 8 to the 3, and on to the 2. Whoever takes the long flight over the first 4 needs five.' },
    { in: { heights: [3, 8, 5, 9, 4] }, out: 1, why: 'All three poles between are higher than the 3 and the 4, so one flight below their tops is enough.' },
    { in: { heights: [7, 7, 2, 5, 9] }, out: 2, why: 'The first flight goes to the second 7, the next one over the 2 and the 5 to the 9. From the first 7 the other 7 is in the way.' },
  ],
  limits: [
    { is: '1 to 200,000 poles', so: 'There are 20 billion pairs of poles. Most of them allow no flight, and you should not look at those at all.' },
    { is: 'Heights between 1 and 1,000,000,000', so: 'Only which one is higher matters. The same height can come again and again.' },
  ],
  hints: [
    'If you know the fewest flights to each pole further left, the next pole only needs to know from which ones it can be reached.',
    'Think of a flight over lower poles that lands on j. If it starts higher up than j, then it starts at the nearest pole on the left that is higher. What if it starts lower?',
    'So each flight leads to the nearest pole of some kind, seen from one of its two ends. A stack that keeps falling heights meets exactly these pairs. For flights below the tops you need a second one.',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'heights, places counted from 0' } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, heights: { cells: heights, tone } })
      yield draw('The swallow sits on the first pole and wants to get to the last one.', { now: [0], good: [7] })
      yield draw('It could fly over the 4 to the next 6, because the 4 is lower than both.', { now: [0], pair: [2], gone: [1] })
      yield draw('From the 6 to the 9 at place 4, counted from 0, it cannot fly. The 6 between is as high as its start.', { now: [0], bad: [2], pair: [4] })
      yield draw('Below the tops it works too: from this 4 to the 3, since the 9 and the 8 are higher than both.', { now: [3], pair: [6], gone: [4, 5] })
      yield draw('From the 9 to the 2 there is no way. The 8 is lower than the 9, but higher than the 2.', { now: [4], bad: [5, 6], pair: [7] })
      yield draw('Four flights lead to the end, and three are not enough.', { good: [0, 1, 3, 6, 7] })
    },
  },
  hidden: [
    { name: 'A single pole', in: { heights: [5] }, breaks: 'Counting the first pole as a flight. The swallow is there already, so the answer is 0.' },
    { name: 'Two poles of the same height', in: { heights: [3, 3] }, breaks: 'Asking for a higher or lower pole even next door. To the next pole it can always fly.' },
    { name: 'Two alike, then a higher one', in: { heights: [5, 5, 7] }, breaks: 'Letting a pole of the same height pass. The second 5 is in the way of the first, so it takes two flights.', catches: ['Leaves the same height on the stack'] },
    { name: 'A high one, then two alike', in: { heights: [8, 5, 5] }, breaks: 'Going on behind a pole of the same height. The first 5 is in the way between the 8 and the second 5, so it takes two flights.', catches: ['Lets poles of the same height pass'] },
    { name: 'A low one, then two alike', in: { heights: [2, 6, 6, 4] }, breaks: 'Leaving a pole on the stack when another of the same height comes. From the first 6 the swallow cannot get past the second. From the 2 to the 4 it can.', catches: ['Only flies over lower poles'] },
    { name: 'High start, lower end', in: { heights: [9, 2, 3, 6] }, breaks: 'Looking only forward from each pole for the next higher or lower one. The 9 finds the 2, but the flight to the 6 is found only from the 6.', catches: ['Only looks forward from each pole'] },
    { name: 'The long flight is the wrong one', in: { heights: [7, 3, 8, 8, 4] }, breaks: 'Always flying as far as possible. Over the 3 to the 8 looks good, but from the 3 one flight leads below both 8 to the end.', catches: ['Always flies as far as it can', 'Only flies over lower poles'] },
    { name: 'One pole too high for the end', in: { heights: [9, 3, 5, 2] }, breaks: 'Comparing the poles between with the start only. The 3 and the 5 are lower than the 9, but not lower than the 2.', catches: ['Compares only with the pole it starts from'] },
    { name: 'Smallest and largest heights', in: { heights: [1, BILLION, 1, BILLION] }, breaks: 'A start value of 0 or a billion that is mixed up with a real height. Two flights do it, one over or below the other kind.' },
    { name: 'The same height everywhere', in: { heights: [4, 4, 4, 4, 4] }, breaks: 'Every pole is in the way of every longer flight here. Only hops to the next one are left, four of them.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Small mistakes with the way back along the stacks. In such a row long and short flights of both kinds come together.', catches: ['Only flies over lower poles', 'Compares only with the pole it starts from'] },
    { name: 'Largest size, only five heights', size: 200000, make: (r, n) => ({ heights: r.ints(n, 1, 5) }), breaks: 'Everything that goes wrong with poles of the same height. Each height comes about 40,000 times here.', catches: ['Lets poles of the same height pass', 'Leaves the same height on the stack'] },
    { name: 'Largest size, high ends', size: 200000, make: (r, n) => ({ heights: [BILLION, ...r.ints(n - 2, 1, 900000000), BILLION - 1] }), want: () => 1, breaks: 'Finding the flight only from its start. The end is a little lower, so one single flight over 199,998 poles leads there.', catches: ['Only looks forward from each pole'] },
    { name: 'Largest size, uphill', size: 200000, make: 'worst', want: ({ heights }) => heights.length - 1, breaks: 'Trying every pole behind each start. Uphill there are only hops, but no pole tells you early that nothing more will come.', catches: ['every-pole-from-each-start'] },
    { name: 'Largest size, high and low in turn', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 ? i : BILLION - i)) }), want: ({ heights }) => heights.length >> 1, breaks: 'Trying every pole again. The high ones fall and the low ones rise, so from each start all others lie between two heights.', catches: ['every-pole-from-each-start'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ heights: r.ints(n, 1, n > 9 ? r.pick([500, BILLION]) : r.pick([3, 6, 9])) }),
  worst: (n) => ({ heights: range(0, n).map((i) => 5000 * i + 1) }),

  approaches: [
    {
      id: 'every-pole-from-each-start',
      name: 'Try every pole from each start',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each start the walk can go on to the end of the row. For 200,000 poles that is up to 20 billion steps.',
      idea: [
        'Go through the poles from left to right and note for each the fewest flights that lead there. All flights go forward, so when it is the turn of a pole, its number is final.',
        'From this pole walk on to the right. On the way keep the lowest and the highest pole that lie between. If even the highest is lower than both ends, the flight goes over them. If even the lowest is higher than both, it goes below. Each pole that can be reached gets one flight more than the start, if that is less than what it has.',
        'The walk ends early when one pole between is not lower than the start and one is not higher. Then no flight from this start gets any further.',
      ],
      right: 'The last flight on a best way comes from some pole further left, whose own number was final by then. The walk from that pole has tried this flight. So each pole gets the best of all ways that end there, and nothing that is not a way.',
      use: 'For a few thousand poles, and as a check for the quick ways.',
      views: { heights: { type: 'row', bars: true, label: 'heights, places counted from 0' }, fewest: { type: 'row', label: 'fewest flights so far' } },
      *steps({ heights }) {
        const n = heights.length, fewest = range(0, n)
        yield { at: 'begin', say: 'Hopping from pole to pole always works, so place i, counted from 0, needs at most i flights.', vars: {}, heights: { cells: heights }, fewest: { cells: [...fewest] } }
        for (let i = 0; i < n - 1; i++) {
          let low = Infinity, high = 0, stop = -1
          const reached = [], better = []
          for (let j = i + 1; j < n; j++) {
            if (low > Math.max(heights[i], heights[j]) || high < Math.min(heights[i], heights[j])) {
              reached.push(j)
              if (fewest[i] + 1 < fewest[j]) { fewest[j] = fewest[i] + 1; better.push(j) }
            }
            low = Math.min(low, heights[j])
            high = Math.max(high, heights[j])
            if (low <= heights[i] && heights[i] <= high) { stop = j; break }
          }
          yield {
            at: ['try', 'land', 'between', ...(stop < 0 ? [] : ['stop'])],
            say: `The ${heights[i]} at place ${i} leads to ${placed(reached)}. ${better.length ? `${better.length === reached.length && reached.length > 1 ? 'All get' : `Place${better.length > 1 ? 's' : ''} ${spoken(better)} get${better.length > 1 ? '' : 's'}`} better: ${flown(fewest[i] + 1)}.` : 'Nothing gets better.'}${stop >= 0 && stop < n - 1 ? ` Past place ${stop} there is no way from here.` : ''}`,
            vars: { i }, heights: { cells: heights, at: { i }, tone: { now: [i], pair: reached, gone: range(0, i) } }, fewest: { cells: [...fewest], tone: { now: [i], good: better } },
          }
        }
        yield { at: 'done', say: `The last pole is reached with ${flown(fewest[n - 1])}.`, vars: {}, heights: { cells: heights }, fewest: { cells: [...fewest], tone: { good: [n - 1] } } }
        return fewest[n - 1]
      },
      code: {
        python: `
def fewest_flights(heights):
    n = len(heights)
    fewest = list(range(n))                      #@ begin
    for i in range(n):
        here, low, high = heights[i], float('inf'), 0
        for j in range(i + 1, n):
            there = heights[j]                   #@ try
            if here < low > there or here > high < there:   #@ try
                fewest[j] = min(fewest[j], fewest[i] + 1)   #@ land
            low = there if there < low else low   #@ between
            high = there if there > high else high   #@ between
            if low <= here <= high:              #@ between
                break                            #@ stop
    return fewest[n - 1]                         #@ done
`,
        js: `
function fewestFlights(heights) {
  const n = heights.length;
  const fewest = heights.map((_, i) => i);       //@ begin
  for (let i = 0; i < n; i++) {
    let low = Infinity, high = 0;
    for (let j = i + 1; j < n; j++) {
      const a = Math.min(heights[i], heights[j]), b = Math.max(heights[i], heights[j]);   //@ try
      if (low > b || high < a) {                 //@ try
        fewest[j] = Math.min(fewest[j], fewest[i] + 1);   //@ land
      }
      low = Math.min(low, heights[j]);           //@ between
      high = Math.max(high, heights[j]);         //@ between
      if (low <= heights[i] && heights[i] <= high) break;   //@ between stop
    }
  }
  return fewest[n - 1];                          //@ done
}
`,
        java: `
class Solution {
  static int fewestFlights(int[] heights) {
    int n = heights.length;
    int[] fewest = new int[n];                   //@ begin
    for (int i = 0; i < n; i++) fewest[i] = i;   //@ begin
    for (int i = 0; i < n; i++) {
      int low = Integer.MAX_VALUE, high = 0;
      for (int j = i + 1; j < n; j++) {
        int a = Math.min(heights[i], heights[j]), b = Math.max(heights[i], heights[j]);   //@ try
        if (low > b || high < a) {               //@ try
          fewest[j] = Math.min(fewest[j], fewest[i] + 1);   //@ land
        }
        low = Math.min(low, heights[j]);         //@ between
        high = Math.max(high, heights[j]);       //@ between
        if (low <= heights[i] && heights[i] <= high) break;   //@ between stop
      }
    }
    return fewest[n - 1];                        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int fewestFlights(vector<int>& heights) {
  int n = heights.size();
  vector<int> fewest(n);                         //@ begin
  for (int i = 0; i < n; i++) fewest[i] = i;     //@ begin
  for (int i = 0; i < n; i++) {
    int low = INT_MAX, high = 0;
    for (int j = i + 1; j < n; j++) {
      int a = min(heights[i], heights[j]), b = max(heights[i], heights[j]);   //@ try
      if (low > b || high < a) {                 //@ try
        fewest[j] = min(fewest[j], fewest[i] + 1);   //@ land
      }
      low = min(low, heights[j]);                //@ between
      high = max(high, heights[j]);              //@ between
      if (low <= heights[i] && heights[i] <= high) break;   //@ between stop
    }
  }
  return fewest[n - 1];                          //@ done
}
`,
      },
    },
    {
      id: 'collect-the-flights-first',
      name: 'Collect the flights first, then go level by level',
      time: 'O(n)', space: 'O(n)',
      cost: 'Four walks with a stack, each finds at most one flight for each pole. So there are fewer than 800,000 flights for 200,000 poles, and the second part looks at each of them once.',
      idea: [
        'Take a flight over lower poles and look at its lower end. Everything between is lower still, so the other end is the nearest pole in that direction that is not lower. In the same way, seen from the higher end of a flight below the tops, the other end is the nearest pole that is not higher.',
        'So you find all flights by asking each pole four questions: which is the nearest one in front and behind that is not lower, and which that is not higher? A walk with a stack answers one of these questions for all poles.',
        'After that the poles are only points with a few arrows. Start at the first one, then take all that one flight leads to, then all that the next one leads to. The level in which the last pole turns up is the answer.',
      ],
      right: 'Each pair that is found is a real flight: between a pole and the nearest one that is not lower, all are lower than it, and so lower than the other as well. And no flight is missing, because its lower end finds it, or for a flight below the tops its higher end. Going level by level, each pole turns up in the earliest level that can reach it.',
      use: 'When you want to see the flights themselves, or when the swallow may fly back as well. Then the arrows go both ways, and the rest stays as it is.',
      views: { heights: { type: 'row', bars: true, label: 'heights, places counted from 0' }, flights: { type: 'map', label: 'place: flights from there' } },
      *steps({ heights }) {
        const n = heights.length, flights = range(0, n).map(() => [])
        const pairs = () => flights.map((to, i) => [i, [...to].sort((a, b) => a - b).join(' ')]).filter(([, to]) => to)
        yield { at: 'begin', say: 'First collect the flights. For each place, counted from 0, we note where they lead.', vars: {}, heights: { cells: heights }, flights: { pairs: pairs() } }
        for (const [sign, ahead] of [[1, false], [1, true], [-1, false], [-1, true]]) {
          const fresh = nearest(heights, sign, ahead).filter(([a, b]) => !flights[a].includes(b))
          for (const [a, b] of fresh) flights[a].push(b)
          const long = fresh.reduce((best, f) => (!best || f[1] - f[0] > best[1] - best[0] ? f : best), null)
          yield { at: ['walk', 'add'], say: `Each pole looks ${ahead ? 'ahead' : 'back'} for the nearest one that is not ${sign > 0 ? 'lower' : 'higher'}. ${fresh.length ? `${fresh.length === 1 ? 'One new flight' : `${fresh.length} new flights`}, for example ${long[0]} to ${long[1]}.` : 'All these flights are known.'}`, vars: {}, heights: { cells: heights, tone: long ? { pair: long, gone: range(long[0] + 1, long[1]) } : {} }, flights: { pairs: pairs(), tone: { now: [...new Set(fresh.map(([a]) => a))] } } }
        }
        const fewest = Array(n).fill(-1)
        fewest[0] = 0
        let level = [0], k = 0
        yield { at: 'start', say: 'Now the heights are not needed any more. The first pole costs nothing.', vars: {}, heights: { cells: heights, tone: { now: [0] } }, flights: { pairs: pairs() } }
        while (fewest[n - 1] < 0) {
          k++
          const from = level, done = range(0, n).filter((i) => fewest[i] >= 0)
          level = [...new Set(from.flatMap((i) => flights[i]))].filter((j) => fewest[j] < 0).sort((a, b) => a - b)
          for (const j of level) fewest[j] = k
          yield { at: ['fly', 'reach'], say: `${k === 1 ? 'One flight leads' : `${k} flights lead`} to ${placed(level)}${fewest[n - 1] < 0 ? '' : ', and there is the last pole'}.`, vars: {}, heights: { cells: heights, tone: { now: level, kept: done } }, flights: { pairs: pairs(), tone: { pair: from.filter((i) => flights[i].length) } } }
        }
        yield { at: 'done', say: `The last pole turned up with ${flown(fewest[n - 1])}, so no way is shorter.`, vars: {}, heights: { cells: heights, tone: { good: [n - 1] } }, flights: { pairs: pairs() } }
        return fewest[n - 1]
      },
      code: {
        python: `
def fewest_flights(heights):
    n = len(heights)
    flights = [[] for _ in range(n)]             #@ begin
    for sign in (1, -1):
        for way in (range(n), range(n - 1, -1, -1)):
            stack = []                           #@ walk
            for here in way:                     #@ walk
                while stack and sign * heights[stack[-1]] < sign * heights[here]:   #@ walk
                    stack.pop()                  #@ walk
                if stack:                        #@ walk
                    flights[min(here, stack[-1])].append(max(here, stack[-1]))   #@ add
                stack.append(here)               #@ walk

    fewest = [-1] * n                            #@ start
    fewest[0] = 0                                #@ start
    queue = [0]                                  #@ start
    for here in queue:                           #@ fly
        for there in flights[here]:              #@ fly
            if fewest[there] < 0:                #@ fly
                fewest[there] = fewest[here] + 1   #@ reach
                queue.append(there)              #@ reach
    return fewest[n - 1]                         #@ done
`,
        js: `
function fewestFlights(heights) {
  const n = heights.length;
  const flights = heights.map(() => []);         //@ begin
  for (const sign of [1, -1]) {
    for (const step of [1, -1]) {
      const stack = [];                          //@ walk
      for (let here = step > 0 ? 0 : n - 1; here >= 0 && here < n; here += step) {   //@ walk
        while (stack.length && sign * heights[stack.at(-1)] < sign * heights[here]) {   //@ walk
          stack.pop();                           //@ walk
        }
        if (stack.length) {                      //@ walk
          flights[Math.min(here, stack.at(-1))].push(Math.max(here, stack.at(-1)));   //@ add
        }
        stack.push(here);                        //@ walk
      }
    }
  }

  const fewest = Array(n).fill(-1);              //@ start
  fewest[0] = 0;                                 //@ start
  const queue = [0];                             //@ start
  for (const here of queue) {                    //@ fly
    for (const there of flights[here]) {         //@ fly
      if (fewest[there] < 0) {                   //@ fly
        fewest[there] = fewest[here] + 1;        //@ reach
        queue.push(there);                       //@ reach
      }
    }
  }
  return fewest[n - 1];                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestFlights(int[] heights) {
    int n = heights.length;
    List<List<Integer>> flights = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) flights.add(new ArrayList<>(4));   //@ begin
    int[] stack = new int[n];
    for (int sign = 1; sign >= -1; sign -= 2) {
      for (int step = 1; step >= -1; step -= 2) {
        int size = 0;                            //@ walk
        for (int here = step > 0 ? 0 : n - 1; here >= 0 && here < n; here += step) {   //@ walk
          while (size > 0 && sign * heights[stack[size - 1]] < sign * heights[here]) size--;   //@ walk
          if (size > 0) {                        //@ walk
            int other = stack[size - 1];         //@ add
            flights.get(Math.min(here, other)).add(Math.max(here, other));   //@ add
          }
          stack[size++] = here;                  //@ walk
        }
      }
    }

    int[] fewest = new int[n];                   //@ start
    Arrays.fill(fewest, -1);                     //@ start
    fewest[0] = 0;                               //@ start
    Queue<Integer> queue = new ArrayDeque<>(List.of(0));   //@ start
    while (!queue.isEmpty()) {
      int here = queue.poll();                   //@ fly
      for (int there : flights.get(here)) {      //@ fly
        if (fewest[there] < 0) {                 //@ fly
          fewest[there] = fewest[here] + 1;      //@ reach
          queue.add(there);                      //@ reach
        }
      }
    }
    return fewest[n - 1];                        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestFlights(vector<int>& heights) {
  int n = heights.size();
  vector<vector<int>> flights(n);                //@ begin
  for (int sign : {1, -1}) {
    for (int step : {1, -1}) {
      vector<int> stack;                         //@ walk
      for (int here = step > 0 ? 0 : n - 1; here >= 0 && here < n; here += step) {   //@ walk
        while (!stack.empty() && sign * heights[stack.back()] < sign * heights[here]) {   //@ walk
          stack.pop_back();                      //@ walk
        }
        if (!stack.empty()) {                    //@ walk
          flights[min(here, stack.back())].push_back(max(here, stack.back()));   //@ add
        }
        stack.push_back(here);                   //@ walk
      }
    }
  }

  vector<int> fewest(n, -1), queue = {0};        //@ start
  fewest[0] = 0;                                 //@ start
  for (size_t next = 0; next < queue.size(); next++) {   //@ fly
    int here = queue[next];                      //@ fly
    for (int there : flights[here]) {            //@ fly
      if (fewest[there] < 0) {                   //@ fly
        fewest[there] = fewest[here] + 1;        //@ reach
        queue.push_back(there);                  //@ reach
      }
    }
  }
  return fewest[n - 1];                          //@ done
}
`,
      },
    },
    {
      id: 'one-walk-with-two-stacks',
      name: 'One walk with two stacks',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each pole goes onto both stacks once and is taken off at most once. A pole that is met and stays ends the search, so that happens at most once for each stack and pole.',
      idea: [
        'Go through the row once and work out the fewest flights for each pole at the moment when you get there. For that you need the poles from which a flight lands here.',
        'For flights over lower poles keep a stack in which the heights fall from bottom to top. The new pole goes back along it from the top. Each pole that it meets is the start of a flight. A lower one is taken off, because the new pole hides it from all that come later, and the search goes on. A higher one stays and ends the search. One of the same height ends it too, but it is taken off.',
        'For flights below the tops do the same with a second stack in which the heights rise. The best start of both, and one flight more, is the number of the new pole.',
      ],
      right: 'On the falling stack lie exactly the poles that are higher than all that came after them. So everything between such a pole and the new one is lower than the pole. It is also lower than the new pole as long as the search goes on, since only lower ones have been passed. Behind the first that is not lower no flight is possible: this one is in the way. So the search meets every start and nothing else. For the rising stack the same holds upside down.',
      use: 'For long rows. Whenever a pair counts only if everything between is smaller than both, a stack meets all these pairs in one walk.',
      views: { heights: { type: 'row', bars: true, label: 'heights, places counted from 0' }, falling: { type: 'stack', label: 'falling heights, place:flights' }, rising: { type: 'stack', label: 'rising heights, place:flights' } },
      *steps({ heights }) {
        const n = heights.length, fewest = [], falling = [], rising = []
        const cells = (stack) => stack.map((i) => `${i}:${fewest[i]}`)
        const draw = (at, say, vars, tone) => ({ at, say, vars, heights: { cells: heights, tone }, falling: { cells: cells(falling) }, rising: { cells: cells(rising) } })
        const lookBack = (stack, j, sign) => {
          const met = [], marks = new Set()
          while (stack.length) {
            const i = stack.at(-1)
            met.push(i)
            marks.add('meet')
            if (sign * heights[i] > sign * heights[j]) { marks.add('stay'); break }
            stack.pop()
            marks.add('off')
            if (heights[i] === heights[j]) { marks.add('same'); break }
          }
          stack.push(j)
          return [met, marks]
        }
        yield draw('begin', 'Two empty stacks. One will keep heights that fall, the other heights that rise.', {}, {})
        for (let j = 0; j < n; j++) {
          const [over, a] = lookBack(falling, j, 1), [below, b] = lookBack(rising, j, -1), met = [...new Set([...over, ...below])]
          const from = met.reduce((best, i) => (best < 0 || fewest[i] < fewest[best] ? i : best), -1)
          fewest[j] = j ? fewest[from] + 1 : 0
          const far = (list) => list.filter((i) => i < j - 1)
          const more = [far(over).length ? `over lower ones from ${placed(far(over))}` : '', far(below).length ? `below higher ones from ${placed(far(below))}` : ''].filter(Boolean)
          yield draw(['push', 'land', ...a, ...b], j ? `To the ${heights[j]} at place ${j}: from the one before it${more.length ? `, ${more.join(', ')}` : ''}. ${met.length > 1 ? `Best from place ${from}: ` : 'That makes '}${flown(fewest[j])}.` : `The ${heights[0]} at place 0 is where the swallow sits. It costs nothing and goes onto both stacks.`, { j }, { now: [j], good: from < 0 ? [] : [from], pair: met.filter((i) => i !== from) })
        }
        yield draw('done', `The last pole has its number: ${flown(fewest[n - 1])}.`, {}, { good: [n - 1] })
        return fewest[n - 1]
      },
      code: {
        python: `
def fewest_flights(heights):
    def look_back(stack, j, sign):
        best = j
        while stack:
            i = stack[-1]                        #@ meet
            best = min(best, fewest[i] + 1)      #@ meet
            if sign * heights[i] > sign * heights[j]:   #@ meet
                break                            #@ stay
            stack.pop()                          #@ off
            if heights[i] == heights[j]:         #@ off
                break                            #@ same
        stack.append(j)                          #@ push
        return best                              #@ push

    fewest, falling, rising = [], [], []         #@ begin
    for j in range(len(heights)):
        fewest.append(min(look_back(falling, j, 1), look_back(rising, j, -1)))   #@ land
    return fewest[-1]                            #@ done
`,
        js: `
function fewestFlights(heights) {
  const fewest = [], falling = [], rising = [];  //@ begin

  function lookBack(stack, j, sign) {
    let best = j;
    while (stack.length) {
      const i = stack.at(-1);                    //@ meet
      best = Math.min(best, fewest[i] + 1);      //@ meet
      if (sign * heights[i] > sign * heights[j]) break;   //@ meet stay
      stack.pop();                               //@ off
      if (heights[i] === heights[j]) break;      //@ off same
    }
    stack.push(j);                               //@ push
    return best;                                 //@ push
  }

  for (let j = 0; j < heights.length; j++) {
    fewest.push(Math.min(lookBack(falling, j, 1), lookBack(rising, j, -1)));   //@ land
  }
  return fewest.at(-1);                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestFlights(int[] heights) {
    int n = heights.length;
    int[] fewest = new int[n];                   //@ begin
    Deque<Integer> falling = new ArrayDeque<>(), rising = new ArrayDeque<>();   //@ begin
    for (int j = 0; j < n; j++) {
      int over = lookBack(falling, j, 1, heights, fewest);   //@ land
      int below = lookBack(rising, j, -1, heights, fewest);   //@ land
      fewest[j] = Math.min(over, below);         //@ land
    }
    return fewest[n - 1];                        //@ done
  }

  private static int lookBack(Deque<Integer> stack, int j, int sign, int[] heights,
      int[] fewest) {
    int best = j;
    while (!stack.isEmpty()) {
      int i = stack.peek();                      //@ meet
      best = Math.min(best, fewest[i] + 1);      //@ meet
      if (sign * heights[i] > sign * heights[j]) break;   //@ meet stay
      stack.pop();                               //@ off
      if (heights[i] == heights[j]) break;       //@ off same
    }
    stack.push(j);                               //@ push
    return best;                                 //@ push
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestFlights(vector<int>& heights) {
  vector<int> fewest, falling, rising;           //@ begin
  auto lookBack = [&](vector<int>& stack, int j, int sign) {
    int best = j;
    while (!stack.empty()) {
      int i = stack.back();                      //@ meet
      best = min(best, fewest[i] + 1);           //@ meet
      if (sign * heights[i] > sign * heights[j]) break;   //@ meet stay
      stack.pop_back();                          //@ off
      if (heights[i] == heights[j]) break;       //@ off same
    }
    stack.push_back(j);                          //@ push
    return best;                                 //@ push
  };
  for (int j = 0; j < (int) heights.size(); j++) {
    int over = lookBack(falling, j, 1);          //@ land
    int below = lookBack(rising, j, -1);         //@ land
    fewest.push_back(min(over, below));          //@ land
  }
  return fewest.back();                          //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Only flies over lower poles',
      js: `
function fewestFlights(heights) {
  const fewest = [], stack = [];
  for (let j = 0; j < heights.length; j++) {
    let best = j;
    while (stack.length) {
      const i = stack.at(-1);
      best = Math.min(best, fewest[i] + 1);
      if (heights[i] > heights[j]) break;
      stack.pop();
      if (heights[i] === heights[j]) break;
    }
    stack.push(j);
    fewest.push(best);
  }
  return fewest.at(-1);
}
`,
    },
    {
      name: 'Always flies as far as it can',
      js: `
function fewestFlights(heights) {
  let i = 0, flights = 0;
  while (i < heights.length - 1) {
    let low = Infinity, high = 0, far = i + 1;
    for (let j = i + 1; j < heights.length; j++) {
      if (low > Math.max(heights[i], heights[j]) || high < Math.min(heights[i], heights[j])) far = j;
      low = Math.min(low, heights[j]);
      high = Math.max(high, heights[j]);
      if (low <= heights[i] && heights[i] <= high) break;
    }
    i = far;
    flights++;
  }
  return flights;
}
`,
    },
    {
      name: 'Lets poles of the same height pass',
      js: `
function fewestFlights(heights) {
  const fewest = [], falling = [], rising = [];
  function lookBack(stack, j, sign) {
    let best = j;
    while (stack.length) {
      const i = stack.at(-1);
      best = Math.min(best, fewest[i] + 1);
      if (sign * heights[i] > sign * heights[j]) break;
      stack.pop();
    }
    stack.push(j);
    return best;
  }
  for (let j = 0; j < heights.length; j++) fewest.push(Math.min(lookBack(falling, j, 1), lookBack(rising, j, -1)));
  return fewest.at(-1);
}
`,
    },
    {
      name: 'Leaves the same height on the stack',
      js: `
function fewestFlights(heights) {
  const fewest = [], falling = [], rising = [];
  function lookBack(stack, j, sign) {
    let best = j;
    while (stack.length) {
      const i = stack.at(-1);
      best = Math.min(best, fewest[i] + 1);
      if (sign * heights[i] >= sign * heights[j]) break;
      stack.pop();
    }
    stack.push(j);
    return best;
  }
  for (let j = 0; j < heights.length; j++) fewest.push(Math.min(lookBack(falling, j, 1), lookBack(rising, j, -1)));
  return fewest.at(-1);
}
`,
    },
    {
      name: 'Only looks forward from each pole',
      js: `
function fewestFlights(heights) {
  const n = heights.length, higher = Array(n).fill(-1), lower = Array(n).fill(-1), a = [], b = [];
  for (let j = 0; j < n; j++) {
    while (a.length && heights[a.at(-1)] <= heights[j]) higher[a.pop()] = j;
    while (b.length && heights[b.at(-1)] >= heights[j]) lower[b.pop()] = j;
    a.push(j);
    b.push(j);
  }
  const fewest = heights.map((_, i) => i);
  for (let i = 0; i < n; i++) {
    for (const j of [i + 1, higher[i], lower[i]]) if (j > 0 && j < n) fewest[j] = Math.min(fewest[j], fewest[i] + 1);
  }
  return fewest[n - 1];
}
`,
    },
    {
      name: 'Compares only with the pole it starts from',
      js: `
function fewestFlights(heights) {
  const n = heights.length, fewest = heights.map((_, i) => i);
  for (let i = 0; i < n; i++) {
    let low = Infinity, high = 0;
    for (let j = i + 1; j < n; j++) {
      if (low > heights[i] || high < heights[i]) fewest[j] = Math.min(fewest[j], fewest[i] + 1);
      low = Math.min(low, heights[j]);
      high = Math.max(high, heights[j]);
      if (low <= heights[i] && heights[i] <= high) break;
    }
  }
  return fewest[n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Flying as far as possible each time', text: 'A short flight can land on a pole from which a very long one starts. Which landing place is good depends on what comes behind it, so you need the best number for every pole, not only for the one furthest away.', wrong: 'Always flies as far as it can', shows: { heights: [7, 3, 8, 8, 4] } },
    { title: 'Searching only forward for the next higher pole', text: 'Seen from a high start, the next higher pole may not exist, and still there is a flight to a lower pole further on. It is found from its lower end, looking back. So each kind of flight needs both directions.', wrong: 'Only looks forward from each pole', shows: { heights: [9, 2, 3, 6] } },
    { title: 'Keeping two poles of the same height on the stack', text: 'A pole between that is as high as the start is in the way. So when a pole of the same height comes, the older one has to leave the stack, and the search ends there. If it stays, a later pole meets it and takes a flight that is not allowed.', wrong: 'Leaves the same height on the stack', shows: { heights: [5, 5, 7] } },
    { title: 'Looking at one end only', text: 'The poles between have to be lower than the start **and** lower than the landing place. It is easy to keep the highest one between and compare it only with the start.', wrong: 'Compares only with the pole it starts from', shows: { heights: [9, 3, 5, 2] } },
    { title: 'Forgetting the flights below the tops', text: 'They follow the same rule upside down, so one stack is only half of the work. The second one has the comparison turned round.', wrong: 'Only flies over lower poles', shows: { heights: [3, 8, 5, 9, 4] } },
  ],
  questions: [
    { q: 'Does it ever help to fly back?', a: 'If it were allowed, yes. With the heights 7, 3, 2, 2, 9, 8, 8, 4 the swallow needs four flights forward, but only three if it may turn back once: over to the 9, back to the 2 beside it, and from there below the 9 and both 8 to the 4. The way level by level can do that, the walk with two stacks cannot.' },
    { q: 'How many flights are possible in such a row?', a: 'Fewer than four for each pole. Each flight is the nearest pole of one kind for one of its two ends, and there are only four such questions: in front or behind, not lower or not higher. That is why the number of flights grows with n and not with its square.' },
    { q: 'How do I get the way itself and not only its length?', a: 'Note for each pole from which one its best flight came. At the end go back from the last pole along these notes and turn the list round.' },
    { q: 'What changes if poles of the same height are not in the way?', a: 'Then a pole of the same height does not end the search. It is taken off the stack like a lower one, and the search goes on behind it. It is the older of the two that leaves, because the newer one hides it.' },
    { q: 'Why can I not use the reach of each pole, as in other jump questions?', a: 'There, everything up to a certain distance can be reached, without gaps. Here the landing places are scattered: the next one, then one far away, and nothing between. So the trick of looking only at the furthest place does not work.' },
  ],
  related: ['fewest-jumps-to-the-end', 'pairs-of-towers-that-see-each-other', 'next-larger-value-to-the-right', 'cheapest-way-up-the-stairs'],
}
