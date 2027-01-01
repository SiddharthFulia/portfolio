const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const all = (list) => list.map(t).join(', ')
const add = (list) => list.reduce((sum, x) => sum + x, 0)
const shovels = (n) => (n === 1 ? '1 shovel' : `${n} shovels`)
const fairOf = (heaps) => add(heaps) / heaps.length
// What goes over the gap behind each heap when nothing crosses the gap in front of heap `cut`
const flowsOf = (heaps, cut = 0) => {
  const n = heaps.length, fair = fairOf(heaps), flows = Array(n)
  for (let i = 0, flow = 0; i < n; i++) flows[(cut + i) % n] = flow += heaps[(cut + i) % n] - fair
  return flows
}
const costOf = (flows) => add(flows.map(Math.abs))
// The heaps as a circle, heap 0 on top. An arrow shows which way the shovels go, its number how many.
const ring = (heaps, flows, tone = {}, marked = {}) => {
  const n = heaps.length
  const arrow = (i) => { const j = (i + 1) % n, f = flows[i]; return f === undefined ? [i, j] : f < 0 ? [j, i, -f] : [i, j, f] }
  return {
    nodes: heaps, edges: range(0, n).map(arrow), tone,
    pos: range(0, n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
    paths: Object.fromEntries(Object.entries(marked).map(([name, gaps]) => [name, gaps.map((i) => arrow(i).slice(0, 2))])),
  }
}
// Takes a few shovels away, so that the rest can be shared out evenly
const even = (heaps) => { let rest = add(heaps) % heaps.length; return heaps.map((h) => { const less = Math.min(h, rest); rest -= less; return h - less }) }

export default {
  rank: 1008,
  title: 'Even out a ring of heaps',
  known: ['median'],
  also: ['circular balancing with neighbour moves', 'minimum cost to equalise a circular array', 'passing items around a circle'],
  level: 'hard',
  sections: ['sorting', 'greedy'],
  parts: { arrays: 'prefix-sums' },
  tags: ['prefix sums', 'sorting', 'binary search', 'maths'],
  topics: ['arrays', 'sorting'],
  about: 'Heaps of gravel lie around a pond, and a shovel goes only from one heap to the next. How much carrying makes them equal?',

  task: [
    'Heaps of gravel lie around a pond. The list `heaps` says how many shovels are in each of them, in the order in which you pass them on a walk round the water. Behind the last heap comes the first one again.',
    'All heaps are to become equally large. In one carry you take one shovel from a heap and put it on one of its two neighbours. Return the fewest carries that are needed.',
    'The gravel can always be shared out evenly, so the sum of all heaps is a multiple of their number.',
  ],
  call: {
    name: 'fewestCarries',
    takes: { heaps: { type: 'int[]', label: 'Shovels in each heap', min: 0, max: 1000000, least: 3, upTo: 200000, most: 8 } },
    gives: 'long',
    valid: ({ heaps }) => (add(heaps) % heaps.length ? 'The gravel cannot be shared out evenly: the sum has to be a multiple of the number of heaps.' : undefined),
  },
  examples: [
    { in: { heaps: [8, 5, 1, 2, 4] }, out: 9, why: 'Each heap should have 4. The heap with 8 gives 2 to each neighbour, the one with 5 gives 3 to the one with 1, and the one with 4 gives 2 to the one with 2. That is 2 + 2 + 3 + 2.' },
    { in: { heaps: [9, 0, 0] }, out: 6, why: 'Both empty heaps lie beside the full one. Each of them gets 3 shovels, with one carry for each shovel.' },
    { in: { heaps: [0, 3, 6, 3] }, out: 6, why: 'Three shovels have to get from the heap with 6 to the empty one. Both ways round take two carries for each.' },
  ],
  limits: [
    { is: '3 to 200,000 heaps', so: 'For each heap one walk round the ring would be 40 billion steps.' },
    { is: '0 to 1,000,000 shovels in each', so: 'When one half of the ring is full and the other empty, it takes 2,500,000,000,000,000 carries. That needs 64 bits.' },
  ],
  hints: [
    'Forget the ring for a moment and let the heaps lie in a line. How many shovels have to cross the gap behind the first heap? And behind the second?',
    'In the ring you do not know how many shovels cross the gap between the last heap and the first. Call this number x. How does it change what crosses all the other gaps?',
    'Every gap costs the distance between x and one fixed number. For which x is the sum of these distances smallest?',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'the heaps around the pond' } },
    *steps({ heaps }) {
      const blank = heaps.map(() => undefined)
      yield { say: 'Five heaps lie around a pond. They hold 20 shovels, so in the end each should have 4.', ring: ring(heaps, blank) }
      yield { say: 'One carry brings one shovel to a neighbour. After the last heap comes the first again, so these two are neighbours.', ring: ring(heaps, blank, { now: [0, 4] }, { now: [4] }) }
      yield { say: 'Suppose the top heap sends all 4 shovels it has too many to the next one, which then has to pass 5 on, and so on. That makes 11 carries.', ring: ring(heaps, flowsOf(heaps), { bad: [0, 1, 2] }, { bad: [0, 1, 2] }) }
      yield { say: 'It is better to send 2 each way: 2 + 3 + 2 + 2 = 9 carries, and then all heaps have 4.', ring: ring(heaps, flowsOf(heaps).map((f) => f - 2), { good: range(0, 5) }, { good: [0, 1, 3, 4] }) }
      yield { say: 'Nobody can do it with fewer. Return 9.', ring: ring(heaps, blank) }
    },
  },
  hidden: [
    { name: 'All gravel in the last of three', in: { heaps: [0, 0, 3] }, breaks: 'Treating the heaps as a line. The last heap lies right beside the first, so two carries are enough.', catches: ['Cuts the ring before the first heap', 'Sends everything the same way round'] },
    { name: 'No gravel at all', in: { heaps: [0, 0, 0, 0] }, breaks: 'Starting with a guess above 0. There is nothing to carry.' },
    { name: 'Two neighbours swap', in: { heaps: [20, 0, 10, 10, 10] }, breaks: 'Taking the average of what crosses the gaps. One gap needs 10 and the others nothing, and the average of 2 makes every gap cost something.', catches: ['Uses the average instead of the middle'] },
    { name: 'Rich and poor face each other', in: { heaps: [6, 3, 0, 0, 3, 6] }, breaks: 'Counting each shovel once. Six of them have to move here, and each of the six has to pass two gaps.', catches: ['Counts each shovel once'] },
    { name: 'Numbers with one and two digits', in: { heaps: [15, 15, 12, 1, 2] }, breaks: 'Sorting numbers as text, where 12 and 15 stand before 6.', catches: ['Sorts as text', 'Takes the middle one without sorting'] },
    { name: 'Only two heaps are wrong, far apart', in: { heaps: [5, 9, 5, 5, 5, 1, 5] }, breaks: 'Going the long way round. Between the two lie three heaps on one side and two on the other.', catches: ['Cuts the ring before the first heap', 'Counts each shovel once'] },
    { name: 'Largest size, one half full', size: 200000, make: (r, n) => ({ heaps: range(0, n).map((i) => (i < n >> 1 ? 1000000 : 0)) }), want: ({ heaps: { length: n } }) => 2 * (n / 4) ** 2 * 500000, breaks: 'A walk round the ring for each heap, and sums in 32 bits. No other ring of this size needs more carries.', catches: ['cut-everywhere', 'Adds up in 32 bits', 'Cuts the ring before the first heap'] },
    { name: 'Largest size, full and empty in turn', size: 200000, make: (r, n) => ({ heaps: range(0, n).map((i) => (i % 2 ? 0 : 1000000)) }), want: ({ heaps: { length: n } }) => (n / 2) * 500000, breaks: 'Stopping only when one cut beats all others. Here every cut costs the same, and only two different numbers cross the gaps.', catches: ['cut-everywhere'] },
    { name: 'Largest size, one heap has it all', size: 200000, make: (r, n) => ({ heaps: range(0, n).map((i) => (i === n >> 2 ? n * Math.floor(1000000 / n) : 0)) }), want: ({ heaps: { length: n } }) => 5 * (n / 2) ** 2, breaks: 'Sending all shovels the same way round instead of half of them each way.', catches: ['cut-everywhere', 'Sends everything the same way round', 'Cuts the ring before the first heap'] },
    { name: 'Largest size, all full', size: 200000, make: (r, n) => ({ heaps: Array(n).fill(1000000) }), want: () => 0, breaks: 'Adding up all shovels in 32 bits. There are 200 billion, and with a wrong sum the heaps no longer look equal.', catches: ['cut-everywhere', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Everything that is only right for short rings, and a walk for each heap.', catches: ['cut-everywhere', 'Adds up in 32 bits', 'Uses the average instead of the middle', 'Cuts the ring before the first heap', 'Takes the middle one without sorting'] },
  ],
  random: (r, n = r.int(3, 7)) => ({ heaps: even(r.ints(n, 0, n > 7 ? 1000000 : r.pick([4, 9, 20]))) }),
  worst(n) { const half = Math.floor(n / 2); return { heaps: range(0, n).map((i) => (i < half ? 5 : i >= n - half ? 1 : 3)) } },

  approaches: [
    {
      id: 'cut-everywhere',
      name: 'Close each gap once',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n gaps to close, and for each of them one walk round the ring adds up n numbers. With 200,000 heaps that is 40 billion additions.',
      idea: [
        'In a line there is no choice. What the first heap has too many must cross the gap behind it, or what it lacks must come from there. Then the same holds for the first two heaps together, for the first three, and so on.',
        'A ring becomes a line as soon as nobody uses one of its gaps. So close each gap in turn, work out the line that begins behind it, and keep the cheapest.',
      ],
      right: 'Some best plan leaves a gap unused. Take a plan that uses all gaps, and let one more shovel go round the whole ring. In one direction this costs as much more as it saves in the other, so one of the two does not make the plan dearer. Go on that way until nothing crosses some gap any more. And with a closed gap the numbers for all others are fixed, because each part of the line has to end up with its fair share.',
      use: 'For a few thousand heaps, and when you want to see which gap stays free.',
      views: { ring: { type: 'graph', directed: true, label: 'who sends how many, heap 0 on top' } },
      *steps({ heaps }) {
        const n = heaps.length, fair = fairOf(heaps)
        let best = Infinity, free = 0
        yield { at: 'fair', say: `${shovels(add(heaps))} in ${n} heaps: each should have ${fair}. Close one gap after the other, first the one in front of the top heap.`, vars: { fair }, ring: ring(heaps, heaps.map(() => undefined)) }
        for (let cut = 0; cut < n; cut++) {
          const flows = flowsOf(heaps, cut), cost = costOf(flows), gap = (cut + n - 1) % n, more = cost < best, used = range(0, n).filter((i) => flows[i])
          if (more) { best = cost; free = cut }
          yield {
            at: ['walk', ...(more ? ['best'] : [])],
            say: `Close the gap in front of heap ${cut}. ${used.length ? `From there on ${all(range(0, n - 1).map((i) => Math.abs(flows[(cut + i) % n])))} cross the other gaps: ${cost} in all.` : 'No heap has to send anything.'}${more ? '' : ` Not fewer than ${best}.`}`,
            vars: { fair, cut, cost, best }, ring: ring(heaps, flows, { now: [cut] }, { [more ? 'good' : 'pair']: used, gone: [gap] }),
          }
        }
        yield { at: 'end', say: `Every gap was closed once. The cheapest way needs ${best}.`, vars: { best }, ring: ring(heaps, flowsOf(heaps, free), { good: range(0, n) }) }
        return best
      },
      code: {
        python: `
def fewest_carries(heaps):
    n = len(heaps)
    fair = sum(heaps) // n                             #@ fair
    best = None
    for cut in range(n):
        flow = cost = 0
        for i in range(n):
            flow += heaps[(cut + i) % n] - fair        #@ walk
            cost += abs(flow)                          #@ walk
        if best is None or cost < best:
            best = cost                                #@ best
    return best                                        #@ end
`,
        js: `
function fewestCarries(heaps) {
  const n = heaps.length;
  let sum = 0, best = Infinity;
  for (const heap of heaps) sum += heap;
  const fair = sum / n;                                //@ fair
  for (let cut = 0; cut < n; cut++) {
    let flow = 0, cost = 0;
    for (let i = 0; i < n; i++) {
      flow += heaps[(cut + i) % n] - fair;             //@ walk
      cost += Math.abs(flow);                          //@ walk
    }
    if (cost < best) best = cost;                      //@ best
  }
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static long fewestCarries(int[] heaps) {
    int n = heaps.length;
    long sum = 0, best = Long.MAX_VALUE;
    for (int heap : heaps) sum += heap;
    long fair = sum / n;                               //@ fair
    for (int cut = 0; cut < n; cut++) {
      long flow = 0, cost = 0;
      for (int i = 0; i < n; i++) {
        flow += heaps[(cut + i) % n] - fair;           //@ walk
        cost += Math.abs(flow);                        //@ walk
      }
      if (cost < best) best = cost;                    //@ best
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestCarries(const vector<int>& heaps) {
  int n = heaps.size();
  long long sum = 0, best = LLONG_MAX;
  for (int heap : heaps) sum += heap;
  long long fair = sum / n;                            //@ fair
  for (int cut = 0; cut < n; cut++) {
    long long flow = 0, cost = 0;
    for (int i = 0; i < n; i++) {
      flow += heaps[(cut + i) % n] - fair;             //@ walk
      cost += llabs(flow);                             //@ walk
    }
    if (cost < best) best = cost;                      //@ best
  }
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'halve-the-guess',
      name: 'Guess what goes round, and halve',
      time: 'O(n log V)', space: 'O(1)',
      cost: 'V is the span between the smallest and the largest flow. It is at most 50 billion, so about 36 guesses are enough, each with one walk over the heaps.',
      idea: [
        'First let nothing cross the gap between the last heap and the first. Then every other gap has a fixed flow, and a negative one means that the shovels go backwards.',
        'Now let `x` shovels more go backwards round the whole ring. Each flow gets smaller by `x`, and a gap costs the distance between its flow and `x`.',
        'Is a larger `x` worth it? One more makes every gap dearer whose flow is at most `x`, and all the others cheaper. So count the flows up to a guess. If they are half of all gaps or more, `x` need not be larger than this guess. Halve the span until one number is left.',
      ],
      right: 'The larger the guess, the more flows lie at or below it. So there is one smallest `x` at which they make up half, and the halving finds it. Below this `x` every step up makes more gaps cheaper than dearer. From it on a step up makes at least as many dearer as cheaper. So no other number gives a smaller sum.',
      use: 'When there is no room for a second list. The heaps can even be read from a file again for each guess.',
      views: { flows: { type: 'row', label: 'flow behind each heap, with x = 0', bars: true }, span: { type: 'line', label: 'where x can still lie' } },
      *steps({ heaps }) {
        const n = heaps.length, flows = flowsOf(heaps), [from, to] = [Math.min(...flows), Math.max(...flows)]
        let low = from, high = to
        const line = (at) => ({ from, to: Math.max(to, from + 1), points: [...new Set(flows)], at, span: { possible: [low, high] } })
        yield { at: 'span', say: `With nothing over the seam the flows are ${all(flows)}. So x lies somewhere from ${t(low)} to ${t(high)}.`, vars: { low, high }, flows: { cells: flows }, span: line({}) }
        while (low < high) {
          const guess = low + Math.floor((high - low) / 2), under = range(0, n).filter((i) => flows[i] <= guess), enough = 2 * under.length >= n
          if (enough) high = guess
          else low = guess + 1
          yield {
            at: ['count', enough ? 'down' : 'up'],
            say: `Guess ${t(guess)}: ${under.length} of ${n} flows are not larger. ${enough ? 'That is half or more, so a larger x does not pay.' : 'Fewer than half, so a larger x makes more gaps cheaper than dearer.'}`,
            vars: { guess, count: under.length, low, high }, flows: { cells: flows, tone: { [enough ? 'good' : 'now']: under } }, span: line({ guess }),
          }
        }
        const cost = add(flows.map((f) => Math.abs(f - low)))
        yield { at: 'end', say: `Only x = ${t(low)} is left. The distances of the flows to it are ${all(flows.map((f) => Math.abs(f - low)))}, together ${cost}.`, vars: { x: low, cost }, flows: { cells: flows }, span: line({ x: low }) }
        return cost
      },
      code: {
        python: `
def fewest_carries(heaps):
    n = len(heaps)
    fair = sum(heaps) // n
    flow = low = high = 0
    for heap in heaps:
        flow += heap - fair                  #@ span
        low = min(low, flow)                 #@ span
        high = max(high, flow)               #@ span
    while low < high:
        guess = low + (high - low) // 2      #@ count
        flow = count = 0                     #@ count
        for heap in heaps:                   #@ count
            flow += heap - fair              #@ count
            if flow <= guess:                #@ count
                count += 1                   #@ count
        if 2 * count >= n:
            high = guess                     #@ down
        else:
            low = guess + 1                  #@ up
    flow = cost = 0                          #@ end
    for heap in heaps:                       #@ end
        flow += heap - fair                  #@ end
        cost += abs(flow - low)              #@ end
    return cost                              #@ end
`,
        js: `
function fewestCarries(heaps) {
  const n = heaps.length;
  let sum = 0, flow = 0, low = 0, high = 0, cost = 0;
  for (const heap of heaps) sum += heap;
  const fair = sum / n;
  for (const heap of heaps) {
    flow += heap - fair;                                   //@ span
    low = Math.min(low, flow);                             //@ span
    high = Math.max(high, flow);                           //@ span
  }
  while (low < high) {
    const guess = low + Math.floor((high - low) / 2);      //@ count
    let count = 0;                                         //@ count
    flow = 0;                                              //@ count
    for (const heap of heaps) {                            //@ count
      flow += heap - fair;                                 //@ count
      if (flow <= guess) count++;                          //@ count
    }
    if (2 * count >= n) high = guess;                      //@ down
    else low = guess + 1;                                  //@ up
  }
  flow = 0;                                                //@ end
  for (const heap of heaps) {                              //@ end
    flow += heap - fair;                                   //@ end
    cost += Math.abs(flow - low);                          //@ end
  }
  return cost;                                             //@ end
}
`,
        java: `
class Solution {
  static long fewestCarries(int[] heaps) {
    int n = heaps.length;
    long sum = 0, flow = 0, low = 0, high = 0, cost = 0;
    for (int heap : heaps) sum += heap;
    long fair = sum / n;
    for (int heap : heaps) {
      flow += heap - fair;                                 //@ span
      low = Math.min(low, flow);                           //@ span
      high = Math.max(high, flow);                         //@ span
    }
    while (low < high) {
      long guess = low + (high - low) / 2;                 //@ count
      int count = 0;                                       //@ count
      flow = 0;                                            //@ count
      for (int heap : heaps) {                             //@ count
        flow += heap - fair;                               //@ count
        if (flow <= guess) count++;                        //@ count
      }
      if (2 * count >= n) high = guess;                    //@ down
      else low = guess + 1;                                //@ up
    }
    flow = 0;                                              //@ end
    for (int heap : heaps) {                               //@ end
      flow += heap - fair;                                 //@ end
      cost += Math.abs(flow - low);                        //@ end
    }
    return cost;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestCarries(const vector<int>& heaps) {
  int n = heaps.size();
  long long sum = 0, flow = 0, low = 0, high = 0, cost = 0;
  for (int heap : heaps) sum += heap;
  long long fair = sum / n;
  for (int heap : heaps) {
    flow += heap - fair;                                   //@ span
    low = min(low, flow);                                  //@ span
    high = max(high, flow);                                //@ span
  }
  while (low < high) {
    long long guess = low + (high - low) / 2;              //@ count
    int count = 0;                                         //@ count
    flow = 0;                                              //@ count
    for (int heap : heaps) {                               //@ count
      flow += heap - fair;                                 //@ count
      if (flow <= guess) count++;                          //@ count
    }
    if (2 * count >= n) high = guess;                      //@ down
    else low = guess + 1;                                  //@ up
  }
  flow = 0;                                                //@ end
  for (int heap : heaps) {                                 //@ end
    flow += heap - fair;                                   //@ end
    cost += llabs(flow - low);                             //@ end
  }
  return cost;                                             //@ end
}
`,
      },
    },
    {
      id: 'take-the-middle',
      name: 'Sort the flows and take the middle one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One walk for the flows, one for the distances, and in between the sorting. The flows are kept twice, as they come and in order.',
      idea: [
        'Cut the ring in front of the first heap and work out the flows of the line. They are running sums: what all heaps up to here have too many goes over the next gap.',
        'The cut is only a first guess. Letting `x` shovels more go backwards round the ring makes every flow smaller by `x`. What is left to pay is the sum of the distances between the flows and `x`.',
        'That is the old question of the best meeting point on a line, and its answer is the middle one of the sorted values. Gravel in a ring turns into points on a line.',
      ],
      right: 'Each plan that evens out the heaps has the same flows up to one number x that goes round, because the first heap fixes the difference between its two gaps, the second between its two, and so on. Pair the smallest flow with the largest, the second with the second largest. For one pair the two distances are smallest when x lies between them, and the middle value lies between all pairs at once.',
      use: 'The usual choice. It is the shortest program, and sorting 200,000 numbers takes a moment.',
      views: { ring: { type: 'graph', directed: true, label: 'who sends how many, heap 0 on top' }, sorted: { type: 'row', label: 'flows in order', index: false } },
      *steps({ heaps }) {
        const n = heaps.length, fair = fairOf(heaps), flows = flowsOf(heaps), blank = { cells: heaps.map(() => null) }, upTo = (k) => flows.map((f, i) => (i <= k ? f : undefined))
        yield { at: 'fair', say: `${shovels(add(heaps))} in ${n} heaps: each should have ${fair}. Cut the ring in front of the top heap and go round from there.`, vars: { fair }, ring: ring(heaps, upTo(-1), {}, { gone: [n - 1] }), sorted: blank }
        for (const [i, flow] of flows.entries()) {
          const own = heaps[i] - fair, came = i ? flows[i - 1] : 0
          const has = own ? `Heap ${i} has ${Math.abs(own)} ${own > 0 ? 'too many' : 'too few'}` : `Heap ${i} is right`
          const gets = came > 0 ? ` and gets ${came}` : came < 0 ? ` and has to give ${-came} back` : ''
          const then = i === n - 1 ? 'Nothing is left over at the seam' : flow > 0 ? `So ${flow} go on to heap ${i + 1}` : flow < 0 ? `So ${-flow} must come from heap ${i + 1}` : 'So nothing crosses the next gap'
          yield { at: 'flow', say: `${has}${gets}. ${then}.`, vars: { fair, flow }, ring: ring(heaps, upTo(i), { now: [i] }, { now: i < n - 1 ? [i] : [], gone: [n - 1] }), sorted: blank }
        }
        const sorted = [...flows].sort((a, b) => a - b), middle = sorted[n >> 1], once = costOf(flows), last = flows.map((f) => f - middle), cost = costOf(last)
        yield { at: 'sort', say: `Like this it takes ${once} carries. But x more may go backwards all round. Sort the flows: the middle one is ${t(middle)}.`, vars: { middle }, ring: ring(heaps, flows), sorted: { cells: sorted, at: { middle: n >> 1 }, tone: { now: [n >> 1] } } }
        if (middle) yield { at: [], say: `So let ${Math.abs(middle)} more go ${middle > 0 ? 'backwards' : 'forwards'} round the ring. Up to there more gaps get cheaper than dearer, behind it no longer.`, vars: { middle }, ring: ring(heaps, last, {}, { pair: range(0, n).filter((i) => last[i]) }), sorted: { cells: sorted.map((f) => f - middle), at: { middle: n >> 1 }, tone: { now: [n >> 1] } } }
        yield { at: 'end', say: `${middle ? 'The gaps now cost' : 'The cut was already the best. The gaps cost'} ${all(last.map(Math.abs))}. That makes ${cost}.`, vars: { middle, cost }, ring: ring(heaps, last, { good: range(0, n) }, { good: range(0, n).filter((i) => last[i]) }), sorted: { cells: sorted.map((f) => Math.abs(f - middle)) } }
        return cost
      },
      code: {
        python: `
def fewest_carries(heaps):
    n = len(heaps)
    fair = sum(heaps) // n                             #@ fair
    flows, flow = [], 0
    for heap in heaps:
        flow += heap - fair                            #@ flow
        flows.append(flow)                             #@ flow
    middle = sorted(flows)[n // 2]                     #@ sort
    return sum(abs(flow - middle) for flow in flows)   #@ end
`,
        js: `
function fewestCarries(heaps) {
  const n = heaps.length, flows = new Float64Array(n);
  let sum = 0, flow = 0, cost = 0;
  for (const heap of heaps) sum += heap;
  const fair = sum / n;                                //@ fair
  for (let i = 0; i < n; i++) {
    flow += heaps[i] - fair;                           //@ flow
    flows[i] = flow;                                   //@ flow
  }
  const middle = flows.slice().sort()[n >> 1];         //@ sort
  for (const f of flows) cost += Math.abs(f - middle); //@ end
  return cost;                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long fewestCarries(int[] heaps) {
    int n = heaps.length;
    long sum = 0, flow = 0, cost = 0;
    for (int heap : heaps) sum += heap;
    long fair = sum / n;                               //@ fair
    long[] flows = new long[n];
    for (int i = 0; i < n; i++) {
      flow += heaps[i] - fair;                         //@ flow
      flows[i] = flow;                                 //@ flow
    }
    long[] sorted = flows.clone();                     //@ sort
    Arrays.sort(sorted);                               //@ sort
    long middle = sorted[n / 2];                       //@ sort
    for (long f : flows) cost += Math.abs(f - middle); //@ end
    return cost;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestCarries(const vector<int>& heaps) {
  int n = heaps.size();
  long long sum = 0, flow = 0, cost = 0;
  for (int heap : heaps) sum += heap;
  long long fair = sum / n;                            //@ fair
  vector<long long> flows;
  for (int heap : heaps) {
    flow += heap - fair;                               //@ flow
    flows.push_back(flow);                             //@ flow
  }
  vector<long long> sorted = flows;                    //@ sort
  sort(sorted.begin(), sorted.end());                  //@ sort
  long long middle = sorted[n / 2];                    //@ sort
  for (long long f : flows) cost += llabs(f - middle); //@ end
  return cost;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts the ring before the first heap',
      js: `
function fewestCarries(heaps) {
  const fair = heaps.reduce((a, b) => a + b, 0) / heaps.length;
  let flow = 0, cost = 0;
  for (const heap of heaps) {
    flow += heap - fair;
    cost += Math.abs(flow);
  }
  return cost;
}
`,
    },
    {
      name: 'Uses the average instead of the middle',
      js: `
function fewestCarries(heaps) {
  const n = heaps.length, fair = heaps.reduce((a, b) => a + b, 0) / n;
  let flow = 0;
  const flows = heaps.map((heap) => (flow += heap - fair));
  const middle = Math.round(flows.reduce((a, b) => a + b, 0) / n);
  return flows.reduce((cost, f) => cost + Math.abs(f - middle), 0);
}
`,
    },
    {
      name: 'Sends everything the same way round',
      js: `
function fewestCarries(heaps) {
  const fair = heaps.reduce((a, b) => a + b, 0) / heaps.length;
  let flow = 0, low = 0, high = 0, sum = 0;
  for (const heap of heaps) {
    flow += heap - fair;
    sum += flow;
    low = Math.min(low, flow);
    high = Math.max(high, flow);
  }
  return Math.min(sum - low * heaps.length, high * heaps.length - sum);
}
`,
    },
    {
      name: 'Counts each shovel once',
      js: `
function fewestCarries(heaps) {
  const fair = heaps.reduce((a, b) => a + b, 0) / heaps.length;
  let cost = 0;
  for (const heap of heaps) if (heap > fair) cost += heap - fair;
  return cost;
}
`,
    },
    {
      name: 'Takes the middle one without sorting',
      js: `
function fewestCarries(heaps) {
  const n = heaps.length, fair = heaps.reduce((a, b) => a + b, 0) / n;
  let flow = 0;
  const flows = heaps.map((heap) => (flow += heap - fair));
  const middle = flows[n >> 1];
  return flows.reduce((cost, f) => cost + Math.abs(f - middle), 0);
}
`,
    },
    {
      name: 'Sorts as text',
      js: `
function fewestCarries(heaps) {
  const n = heaps.length, fair = heaps.reduce((a, b) => a + b, 0) / n;
  let flow = 0;
  const flows = heaps.map((heap) => (flow += heap - fair));
  const middle = [...flows].sort()[n >> 1];
  return flows.reduce((cost, f) => cost + Math.abs(f - middle), 0);
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function fewestCarries(heaps) {
  const n = heaps.length, fair = Math.trunc(heaps.reduce((a, b) => (a + b) | 0, 0) / n);
  let flow = 0;
  const flows = heaps.map((heap) => (flow = (flow + heap - fair) | 0));
  const middle = [...flows].sort((a, b) => a - b)[n >> 1];
  return flows.reduce((cost, f) => (cost + Math.abs(f - middle)) | 0, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Cutting the ring at the first heap', text: 'Cut open, the ring is a line, and a line is quickly solved. But the gap in front of the first heap is only one of many, and perhaps just the one that the best plan uses most. The cut gives the flows, and then x is still missing.', wrong: 'Cuts the ring before the first heap', shows: { heaps: [0, 0, 3] } },
    { title: 'Average instead of the middle', text: 'The average makes the sum of the squared distances small. Here the distances themselves are paid, and for these one far value must not pull the others along. Only the middle one of the sorted flows is right.', wrong: 'Uses the average instead of the middle', shows: { heaps: [20, 0, 10, 10, 10] } },
    { title: 'Counting only what is moved', text: 'What the large heaps have too many is not yet the answer. A shovel that has to go three heaps further costs three carries. Count at the gaps, not at the heaps.', wrong: 'Counts each shovel once', shows: { heaps: [6, 3, 0, 0, 3, 6] } },
    { title: 'Sums that do not fit', text: 'Each heap is small enough for 32 bits, but neither the sum of 200,000 heaps nor the flows are. In Java and C++ the sum, the flows and the cost have to be 64-bit numbers.' },
  ],
  questions: [
    { q: 'What if the heap would have to go below 0 on the way?', a: 'Then change the order. In the best plan some gap is unused, so the shovels never go round in a circle. Begin with the heaps that only give, and every other heap gets its gravel before it has to pass it on.' },
    { q: 'Is there a best plan that is the only one?', a: 'With an odd number of heaps the middle flow is one number, so the amounts are fixed. With an even number every x between the two middle flows costs the same, and there may be many best plans.' },
    { q: 'Can it be done without sorting completely?', a: 'Yes. Only the middle value is needed, and quickselect finds it in linear time on average. The library function for it in C++ is `nth_element`. For 200,000 heaps the difference is hardly noticeable.' },
    { q: 'What changes when the gravel cannot be shared out evenly?', a: 'Then it has to be said which heaps may have one shovel more, and choosing them is part of the task. That is a much harder question, and the running sums alone do not answer it.' },
  ],
  related: ['cheapest-meeting-point-on-a-line', 'largest-sum-in-a-ring', 'count-stretches-with-given-sum', 'ways-to-cut-a-list-into-three-growing-parts'],
}
