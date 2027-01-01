const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const levelsOf = (xs) => [...new Set(xs)].sort((a, b) => a - b)
const loads = (n) => (n === 1 ? '1 barrow' : `${n} barrows`)
// The smallest value from the left up to each place: the cheapest way if the last terrace may end this high or lower.
const upTo = (xs) => xs.map((_, i) => Math.min(...xs.slice(0, i + 1)))

// A heap for the drawing, the largest pin on top.
function pinHeap() {
  const a = []
  const up = (i) => { for (let p; i > 0 && a[(p = (i - 1) >> 1)] < a[i]; i = p) [a[i], a[p]] = [a[p], a[i]] }
  const down = (i) => { for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c] > a[m]) m = c; if (m === i) return; [a[i], a[m]] = [a[m], a[i]]; i = m } }
  return { a, push: (x) => { a.push(x); up(a.length - 1) }, slide: (x) => { a[0] = x; down(0) } }
}

export default {
  rank: 19026,
  title: 'Cheapest way to make a list rise',
  also: ['make an array non-decreasing with the fewest steps', 'slope trick', 'isotonic regression with absolute values'],
  level: 'very hard',
  sections: ['heaps', 'dp-advanced'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'greedy', 'heap'],
  topics: ['heaps'],
  about: 'Terraces on a slope, each one raised or lowered with barrows of soil. How few are enough so that none lies lower than the one before?',

  task: [
    'A garden on a slope has terraces in a row, and `heights` holds their heights in centimetres, from the lowest path to the house. No terrace may be lower than the one before it, otherwise the rain water stays there.',
    'One barrow of soil raises one terrace by one centimetre, or lowers it by one if you take the soil away. The soil comes from outside and goes outside, so what you take from one terrace does not help another.',
    'Return the smallest number of barrows after which no terrace is lower than the one before it. Terraces of the same height are fine.',
  ],
  call: {
    name: 'fewestBarrows',
    takes: { heights: { type: 'int[]', label: 'Heights in centimetres', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { heights: [2, 6, 4, 1, 3, 5] }, out: 6, why: 'Lower the 6 to 3 and the 4 to 3, and raise the 1 to 3: 3 + 1 + 2 = 6. Then the heights are 2, 3, 3, 3, 3, 5.' },
    { in: { heights: [1, 4, 4, 7] }, out: 0, why: 'No terrace is lower than the one before it, so there is nothing to do.' },
    { in: { heights: [8, 3] }, out: 5, why: 'The two have to meet somewhere between 3 and 8. Wherever that is, it takes 5 barrows.' },
  ],
  limits: [
    { is: '1 to 100,000 terraces', so: 'A table of every terrace against every height that occurs would have 10 billion entries.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'You can’t try every height, and the sum can reach 50,000 billion. Use 64 bits for it.' },
  ],
  hints: [
    'When the first terraces are done, all that matters for the next one is how high the last of them ended. Note the cheapest cost for each possible height.',
    'Draw this cost as a curve: height to the right, cost upwards. If you let “at most this high” count, it falls, gets flatter step by step and ends level. What does a new terrace do to such a curve?',
    'The curve is known if you know where it bends. A new terrace adds a bend or two at its own height, and may take away the one furthest to the right. Which structure hands you the largest value quickly?',
  ],
  asks: {
    views: { garden: { type: 'grid', label: 'terraces, before and after' } },
    *steps({ heights }) {
      const draw = (say, then, tone = {}) => ({ say, garden: { rows: [heights, then, then.map((h, i) => (h === '' ? '' : Math.abs(h - heights[i])))], left: ['before', 'after', 'barrows'], tone } })
      yield draw('Six terraces. 4 is lower than the 6 before it, and 1 is lower than the 4.', heights.map(() => ''), { bad: [[0, 2], [0, 3]] })
      yield draw('Only raise? Then all behind the 6 have to go up to it: 2 + 5 + 3 + 1 = 11 barrows.', [2, 6, 6, 6, 6, 6], { now: [[1, 2], [1, 3], [1, 4], [1, 5]] })
      yield draw('Only lower? Then all before the 1 have to go down to it: 1 + 5 + 3 = 9 barrows.', [1, 1, 1, 1, 3, 5], { now: [[1, 0], [1, 1], [1, 2]] })
      yield draw('Both together are best. 6, 4, 1 and 3 meet at 3, and that takes 3 + 1 + 2 = 6 barrows.', [2, 3, 3, 3, 3, 5], { good: [[1, 1], [1, 2], [1, 3], [1, 4]] })
    },
  },
  hidden: [
    { name: 'A single terrace at 0', in: { heights: [0] }, breaks: 'Code that always compares with a terrace before it. Here is none, and nothing has to be done.' },
    { name: 'Equal neighbours', in: { heights: [3, 3, 5, 5, 5] }, breaks: 'Asking for a real step up between neighbours. The same height is allowed.', catches: ['Wants each terrace to be higher'] },
    { name: 'Down all the way', in: { heights: [5, 4, 3, 2, 1] }, breaks: 'Raising everything to the 5 or lowering everything to the 1, which takes 10 each time. Meeting in the middle takes 6.', catches: ['Only raises', 'All up or all down', 'Adds up the falls'] },
    { name: 'One high terrace at the front', in: { heights: [9, 1, 1, 1] }, breaks: 'Only raising. That would lift three terraces by 8 instead of lowering one.', catches: ['Only raises'] },
    { name: 'One low terrace at the end', in: { heights: [4, 4, 4, 1] }, breaks: 'Lowering all terraces that are in the way. It is cheaper to raise the last one.' },
    { name: 'Two high, two low', in: { heights: [9, 9, 1, 3] }, breaks: 'Counting each fall once. The one from 9 to 1 concerns two terraces on each side.', catches: ['Adds up the falls'] },
    { name: 'A hill and a valley', in: { heights: [5, 3, 1, 2, 4] }, breaks: 'A single pin for each terrace. When 2 comes, a pin is missing at 3 and the last barrow is forgotten.', catches: ['Sets too few pins'] },
    { name: 'Two hundred terraces', make: (r) => ({ heights: r.ints(200, 0, 40) }), breaks: 'Small mistakes that only show on a longer list, with many equal heights among them.', catches: ['Sets too few pins', 'All up or all down', 'Wants each terrace to be higher'] },
    { name: 'Two thousand high terraces', make: (r) => ({ heights: r.ints(2000, 0, 1000000000) }), breaks: 'A sum in 32 bits. About 500 billion barrows are needed.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, by chance', make: 'random', size: 100000, breaks: 'A table over all heights that occur. Nearly 100,000 different ones meet 100,000 terraces.', catches: ['table-of-heights'] },
    { name: 'Largest size, falling', make: 'worst', size: 100000, want: () => 25000000000000, breaks: 'A sorted list instead of a heap. Every new height belongs to its very beginning, and all others have to move.', catches: ['table-of-heights'] },
    { name: 'Largest size, high and then low', make: () => ({ heights: range(0, 100000).map((i) => (i < 50000 ? 1000000000 : 0)) }), want: () => 50000000000000, breaks: 'A sum that is too small for the largest answer there is, 50,000 billion.', catches: ['Adds up in 32 bits'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ heights: r.ints(n, 0, n > 8 ? 1000000000 : r.pick([3, 6, 9])) }),
  worst: (n) => ({ heights: range(0, n).map((i) => (n - i) * 10000) }),

  approaches: [
    {
      id: 'table-of-heights',
      name: 'Try every height that occurs',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each terrace you go once through all heights that occur. 2,000 terraces take 4 million steps, 100,000 would take 10 billion.',
      idea: [
        'Go from terrace to terrace. For each height the last one could end at, note the fewest barrows so far.',
        'The next terrace may end at height h if the one before ended at h or lower. So its cost is the smallest entry up to h, plus the barrows from its own height to h. While you go through the heights from small to large, you carry this smallest entry along.',
        'Which heights do you have to try? Only those that occur in the list. In between there is never anything to gain.',
      ],
      right: 'The table tries every height for every terrace and always takes the cheapest one that is allowed before it, so the only question is why other heights don’t matter. Take a best result and look at neighbours that end together at a height that does not occur in the list. Move them all up by one: some cost one more, the others one less. Moving them down does the exact opposite. So one of the two directions is not more expensive, and you can go on in it until a height of the list is reached, or the next group, which then moves along.',
      use: 'For a few thousand terraces, or when only few different heights occur. It is also the place to start if the barrows cost something else than the plain distance.',
      views: { table: { type: 'grid', label: 'fewest barrows if this terrace ends at …' } },
      *steps({ heights }) {
        const n = heights.length, levels = levelsOf(heights), rows = [], from = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: heights.map((_, i) => levels.map((_, j) => rows[i]?.[j] ?? '')), top: levels, left: heights, tone, arrows } })
        yield draw('begin', `The columns are the ${levels.length} heights that occur, the rows are the terraces with their own heights.`, {})
        let before = levels.map(() => 0)
        for (let i = 0; i < n; i++) {
          const low = upTo(before)
          from.push(low.map((v) => before.indexOf(v)))
          rows.push(low.map((v, j) => v + Math.abs(levels[j] - heights[i])))
          const best = Math.min(...rows[i]), j = rows[i].indexOf(best)
          yield draw('fill', i === 0
            ? `The first terrace is ${heights[0]} high. Each centimetre up or down from there takes one barrow.`
            : `Terrace ${i + 1} is ${heights[i]} high. Ending at ${levels[j]} is cheapest: ${low[j]} for the ones before, plus ${Math.abs(levels[j] - heights[i])}. That makes ${best}.`, { height: heights[i] }, { now: levels.map((_, c) => [i, c]).filter(([, c]) => c !== j), good: [[i, j]] }, i ? [[[i - 1, from[i][j]], [i, j]]] : [])
          before = rows[i]
        }
        const best = Math.min(...before), way = []
        for (let i = n - 1, j = before.indexOf(best); i >= 0; j = from[i][j], i--) way.unshift([i, j])
        yield draw('end', `The smallest entry in the last row is ${best}. Going back, the terraces end at ${spoken(way.map(([, j]) => levels[j]))}.`, {}, { good: way }, way.slice(1).map((to, i) => [way[i], to]))
        return best
      },
      code: {
        python: `
def fewest_barrows(heights):
    levels = sorted(set(heights))                      #@ begin
    cost = [0] * len(levels)                           #@ begin
    for height in heights:
        cheapest = cost[0]
        for i, level in enumerate(levels):
            cheapest = min(cheapest, cost[i])          #@ fill
            cost[i] = cheapest + abs(level - height)   #@ fill
    return min(cost)                                   #@ end
`,
        js: `
function fewestBarrows(heights) {
  const levels = [...new Set(heights)].sort((a, b) => a - b);  //@ begin
  const cost = new Array(levels.length).fill(0);       //@ begin
  for (const height of heights) {
    let cheapest = cost[0];
    for (let i = 0; i < levels.length; i++) {
      cheapest = Math.min(cheapest, cost[i]);          //@ fill
      cost[i] = cheapest + Math.abs(levels[i] - height);  //@ fill
    }
  }
  let best = cost[0];
  for (const value of cost) best = Math.min(best, value);
  return best;                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long fewestBarrows(int[] heights) {
    int[] levels = Arrays.stream(heights).sorted().distinct().toArray();  //@ begin
    long[] cost = new long[levels.length];             //@ begin
    for (int height : heights) {
      long cheapest = cost[0];
      for (int i = 0; i < levels.length; i++) {
        cheapest = Math.min(cheapest, cost[i]);        //@ fill
        cost[i] = cheapest + Math.abs(levels[i] - height);  //@ fill
      }
    }
    return Arrays.stream(cost).min().getAsLong();      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

long long fewestBarrows(vector<int> heights) {
  vector<int> levels = heights;                        //@ begin
  sort(levels.begin(), levels.end());                  //@ begin
  levels.erase(unique(levels.begin(), levels.end()), levels.end());  //@ begin
  vector<long long> cost(levels.size(), 0);            //@ begin
  for (int height : heights) {
    long long cheapest = cost[0];
    for (size_t i = 0; i < levels.size(); i++) {
      cheapest = min(cheapest, cost[i]);               //@ fill
      cost[i] = cheapest + abs(levels[i] - height);    //@ fill
    }
  }
  return *min_element(cost.begin(), cost.end());       //@ end
}
`,
      },
    },
    {
      id: 'pins-in-a-heap',
      name: 'Keep only the bends of the curve',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each terrace puts one pin into the heap and moves at most one. With 100,000 pins each of these passes at most 17 levels.',
      idea: [
        'Look at one row of the table as a curve, and let an ending height of “at most h” count. Then the curve never rises: the more height you allow, the cheaper. It falls steeply at first, then less and less, and ends level. Put a pin wherever it gets flatter by one.',
        'A new terrace of height x costs one barrow for each centimetre away from x. That makes the curve steeper by one on the left of x and lets it rise by one more on the right. So there are two new pins at x.',
        'But now the curve rises behind the pin furthest to the right. Nobody has to go there, “at most” also allows a lower end. So it is cut level from that pin on, and the pin goes.',
        'Two pins at x and the largest one gone: that is one new pin at x, and if a pin stands higher than x, the highest one slides down to x. How far it slides is what the answer grows by.',
      ],
      right: 'The pins describe the curve completely: it is level behind the last one, and each pin to the left makes it steeper by one. Only its lowest value is missing, and that is the answer. If no pin is higher than x, the curve is level at x already, and the terrace stays as it is. If the highest pin p is above x, then between x and p the old curve falls by at least one per centimetre, and the new cost rises by exactly one. So going up to p never costs more, and behind p it only rises. The cheapest place is p, and p - x is added.',
      use: 'For long lists. Keeping the bends instead of the curve helps whenever costs grow evenly with the distance and the curve only ever gets flatter.',
      views: { curve: { type: 'grid', label: 'barrows to end at most this high' }, pins: { type: 'heap', label: 'pins, the highest on top' } },
      *steps({ heights }) {
        const levels = levelsOf(heights), heap = pinHeap()
        let curve = levels.map(() => 0), barrows = 0
        const col = (h) => levels.indexOf(h)
        const draw = (at, say, vars, rows, tone = {}, pinTone = {}) => ({ at, say, vars, curve: { rows: [...rows, levels.map((h) => heap.a.filter((p) => p === h).length || '')], top: levels, left: ['before', 'own', 'sum', 'pins'], tone }, pins: { cells: [...heap.a], tone: pinTone } })
        const none = levels.map(() => '')
        yield draw('begin', 'No terrace yet. The curve is level at 0, and there is no pin.', { barrows }, [curve, none, none])
        for (let i = 0; i < heights.length; i++) {
          const height = heights[i], own = levels.map((h) => Math.abs(h - height)), sum = curve.map((v, j) => v + own[j]), flat = upTo(sum)
          const high = heap.a[0] ?? -1, c = col(height)
          heap.push(height)
          if (high <= height) {
            yield draw('pin', `Terrace ${i + 1}, height ${height}: ${high < 0 ? 'the first pin' : 'no pin is higher, so the curve is level here already. A pin'} at ${height}, and ${loads(barrows)} as before.`, { height, barrows }, [curve, own, flat], { now: [[3, c]], good: range(c, levels.length).map((j) => [2, j]) }, { now: [heap.a.indexOf(height)] })
          } else {
            const p = col(high)
            yield draw('pin', `Terrace ${i + 1}, height ${height}: a pin there. But one stands at ${high}, and only from ${high} on was it cheapest before. Behind it the sum rises.`, { height, barrows }, [curve, own, sum], { now: [[3, c]], pair: [[3, p], [2, p]], bad: range(p + 1, levels.length).map((j) => [2, j]) }, { now: [heap.a.lastIndexOf(height)], pair: [0] })
            barrows += high - height
            heap.slide(height)
            yield draw('slide', `Cheapest is ${high}, for ${high - height} more: ${loads(barrows)}. Behind it the curve is cut level, and the pin slides from ${high} to ${height}.`, { height, barrows }, [curve, own, flat], { now: [[3, c]], good: range(p, levels.length).map((j) => [2, j]) }, { now: heap.a.flatMap((v, k) => (v === height ? [k] : [])) })
          }
          curve = flat
        }
        yield draw('end', `All terraces are in. The level part of the curve lies at ${barrows}, so that is the answer.`, { barrows }, [curve, none, none], { good: range(0, levels.length).filter((j) => curve[j] === barrows).map((j) => [0, j]) })
        return barrows
      },
      code: {
        python: `
from heapq import heappush, heapreplace

def fewest_barrows(heights):
    pins, barrows = [], 0                              #@ begin
    for height in heights:
        heappush(pins, -height)                        #@ pin
        highest = -pins[0]
        if highest > height:
            barrows += highest - height                #@ slide
            heapreplace(pins, -height)                 #@ slide
    return barrows                                     #@ end
`,
        js: `
function fewestBarrows(heights) {
  const pins = [];                                     //@ begin
  let barrows = 0;                                     //@ begin

  function push(value) {
    let i = pins.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (pins[up] >= value) break;
      pins[i] = pins[up];
      i = up;
    }
    pins[i] = value;
  }

  function replaceTop(value) {
    let i = 0;
    while (2 * i + 1 < pins.length) {
      let child = 2 * i + 1;
      if (child + 1 < pins.length && pins[child + 1] > pins[child]) child++;
      if (pins[child] <= value) break;
      pins[i] = pins[child];
      i = child;
    }
    pins[i] = value;
  }

  for (const height of heights) {
    push(height);                                      //@ pin
    if (pins[0] > height) {
      barrows += pins[0] - height;                     //@ slide
      replaceTop(height);                              //@ slide
    }
  }
  return barrows;                                      //@ end
}
`,
        java: `
import java.util.Collections;
import java.util.PriorityQueue;

class Solution {
  static long fewestBarrows(int[] heights) {
    PriorityQueue<Integer> pins = new PriorityQueue<>(Collections.reverseOrder());  //@ begin
    long barrows = 0;                                  //@ begin
    for (int height : heights) {
      pins.add(height);                                //@ pin
      if (pins.peek() > height) {
        barrows += pins.poll() - height;               //@ slide
        pins.add(height);                              //@ slide
      }
    }
    return barrows;                                    //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

long long fewestBarrows(vector<int> heights) {
  priority_queue<int> pins;                            //@ begin
  long long barrows = 0;                               //@ begin
  for (int height : heights) {
    pins.push(height);                                 //@ pin
    if (pins.top() > height) {
      barrows += pins.top() - height;                  //@ slide
      pins.pop();                                      //@ slide
      pins.push(height);                               //@ slide
    }
  }
  return barrows;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only raises',
      js: `
function fewestBarrows(heights) {
  let high = 0, barrows = 0;
  for (const height of heights) {
    high = Math.max(high, height);
    barrows += high - height;
  }
  return barrows;
}
`,
    },
    {
      name: 'All up or all down',
      js: `
function fewestBarrows(heights) {
  let high = 0, up = 0, low = Infinity, down = 0;
  for (const height of heights) {
    high = Math.max(high, height);
    up += high - height;
  }
  for (let i = heights.length - 1; i >= 0; i--) {
    low = Math.min(low, heights[i]);
    down += heights[i] - low;
  }
  return Math.min(up, down);
}
`,
    },
    {
      name: 'Adds up the falls',
      js: `
function fewestBarrows(heights) {
  let barrows = 0;
  for (let i = 1; i < heights.length; i++) barrows += Math.max(0, heights[i - 1] - heights[i]);
  return barrows;
}
`,
    },
    {
      name: 'Sets too few pins',
      js: `
function fewestBarrows(heights) {
  const pins = [];
  let barrows = 0;
  for (const height of heights) {
    let place = pins.length;
    while (place > 0 && pins[place - 1] > height) place--;
    pins.splice(place, 0, height);
    if (pins[pins.length - 1] > height) barrows += pins.pop() - height;
  }
  return barrows;
}
`,
    },
    {
      name: 'Wants each terrace to be higher',
      js: `
function fewestBarrows(heights) {
  const pins = [];
  let barrows = 0;
  heights.forEach((own, i) => {
    const height = own - i;
    const insert = () => {
      let place = pins.length;
      while (place > 0 && pins[place - 1] > height) place--;
      pins.splice(place, 0, height);
    };
    insert();
    insert();
    barrows += pins.pop() - height;
  });
  return barrows;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function fewestBarrows(heights) {
  const pins = [];
  let barrows = 0;
  for (const height of heights) {
    let i = pins.length;
    for (let up; i > 0 && pins[(up = (i - 1) >> 1)] < height; i = up) pins[i] = pins[up];
    pins[i] = height;
    if (pins[0] <= height) continue;
    barrows = (barrows + pins[0] - height) | 0;
    i = 0;
    while (2 * i + 1 < pins.length) {
      let child = 2 * i + 1;
      if (child + 1 < pins.length && pins[child + 1] > pins[child]) child++;
      if (pins[child] <= height) break;
      pins[i] = pins[child];
      i = child;
    }
    pins[i] = height;
  }
  return barrows;
}
`,
    },
  ],
  mistakes: [
    { title: 'Setting only one pin and dropping the highest', text: 'A new terrace bends the curve twice at its height, once for the way up and once for the way down. Whoever sets one pin and throws the highest away is left with one too few, and a later terrace then seems to cost nothing.', wrong: 'Sets too few pins', shows: { heights: [5, 3, 1, 2, 4] } },
    { title: 'Mending each fall by itself', text: 'The sum of all falls looks right for a single dip. But after a fall the terraces before it and behind it have to meet, and there can be several on both sides.', wrong: 'Adds up the falls', shows: { heights: [9, 9, 1, 3] } },
    { title: 'Deciding for one direction', text: 'Raising everything or lowering everything is simple to add up, and for one high or one low terrace the better of the two is right. In a longer fall the best meeting point lies in the middle.', wrong: 'All up or all down', shows: { heights: [5, 4, 3, 2, 1] } },
    { title: 'Reading the final heights from the pins', text: 'A pin that slides does not mean that its terrace ends there. The pins only describe the curve. For the heights themselves you need one more pass from the end, see the questions below.' },
  ],
  questions: [
    { q: 'How do I get the heights of the terraces at the end?', a: 'Note for each terrace the highest pin right after its step. This is the lowest height at which the curve is level, so the cheapest end for the terraces up to here. Then go back from the last terrace: each one ends at its noted height, or at the height of the one behind it if that is lower.' },
    { q: 'What if each terrace has to be at least one centimetre higher than the one before?', a: 'Subtract its place from each height: 0 from the first, 1 from the second and so on. A list that rises by at least one each time then becomes one that never falls, and the distances stay the same. So you solve this question with the new numbers.' },
    { q: 'What if it should fall instead of rise?', a: 'Turn the list around, or put a minus in front of each height. If both directions are allowed, work out both and take the smaller one.' },
    { q: 'Is there a way without the curve?', a: 'Yes. Put neighbours that have to end at the same height into a group. The best height of a group is its middle value. When a new group would end lower than the one before it, join the two. With heaps that can be joined quickly this takes O(n log n) as well.' },
    { q: 'What if a centimetre costs more on some terraces?', a: 'With a whole number w as price, a terrace sets w pins more at its height instead of one. So you don’t store single pins but heights with a number, and take as many from the top as needed.' },
  ],
  related: ['one-sack-of-grain-a-day', 'middle-value-of-a-stream', 'swap-between-two-rows-so-both-rise', 'longest-rising-row-with-steps-of-at-most-k'],
}
