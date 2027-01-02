const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (x) => (x < 0 ? `−${-x}` : `+${x}`)
const barsOf = (orders) => orders.map(([a, b, cm]) => [a, b, signed(cm)])

export default {
  rank: 181,
  title: 'Add to many ranges, then read the list',
  known: ['difference array'],
  also: ['range addition', 'range update', 'imos method'],
  level: 'medium',
  sections: ['range-queries', 'offline-methods'],
  tags: ['difference array', 'prefix sums', 'sweep line'],
  topics: ['arrays'],
  about: 'Carry out many orders of the kind “add this to all places from here to there” and give the list at the end.',

  task: [
    'A road is divided into `sections` pieces of equal length, numbered from 0. At first all of them have height 0. Then many orders come in, each as `[first, last, cm]`: raise all sections from `first` to `last` by `cm` centimetres, both ends included. A negative number means that the sections are dug down.',
    'Nobody measures the road in between. Return the heights of all sections after the last order.',
  ],
  call: {
    name: 'heightsAfter',
    takes: {
      sections: { type: 'int', label: 'Number of sections', min: 1, max: 100000, most: 8 },
      orders: { type: 'int[][]', label: 'Orders: first, last, cm', min: -1000, max: 99999, least: 0, upTo: 100000, most: 5 },
    },
    gives: 'int[]',
    valid({ sections, orders }) {
      const show = (o) => `[${o.join(', ')}]`
      const short = orders.find((o) => o.length !== 3)
      if (short) return `Orders: ${show(short)} needs three numbers, such as [1, 4, 3].`
      const odd = orders.find(([first, last]) => first < 0 || first > last)
      if (odd) return `Orders: ${show(odd)} has to begin at 0 or later and may not end before it begins.`
      const far = orders.find(([, last]) => last >= sections)
      if (far) return `Orders: ${show(far)} goes too far, the last section is ${sections - 1}.`
      const much = orders.find(([, , cm]) => cm > 1000)
      if (much) return `Orders: ${show(much)} adds more than 1,000.`
    },
  },
  examples: [
    { in: { sections: 8, orders: [[1, 4, 3], [3, 6, 2], [0, 3, -1], [6, 7, 4]] }, out: [-1, 2, 2, 4, 5, 2, 6, 4], why: 'Section 3 lies in the first three orders: 3 + 2 − 1 = 4. Section 7 only belongs to the last one.' },
    { in: { sections: 5, orders: [[1, 3, 2], [1, 1, 5]] }, out: [0, 7, 2, 2, 0], why: 'Both orders begin at section 1, so it gets 2 + 5. Sections 0 and 4 are in no order and stay at 0.' },
    { in: { sections: 3, orders: [] }, out: [0, 0, 0], why: 'No order came in, so the road is as flat as before.' },
  ],
  limits: [
    { is: '1 to 100,000 sections' },
    { is: '0 to 100,000 orders', so: 'If every order covers the whole road, raising the sections one by one takes 10 billion additions.' },
    { is: 'Each order adds between -1,000 and 1,000', so: 'No height goes beyond 100 million, 32 bits are enough.', met: ({ orders }) => orders.some((o) => o[2] === -1000) && orders.some((o) => o[2] === 1000) },
  ],
  hints: [
    'An order that covers a thousand sections does the same to each of them. Where does something really change along the road?',
    'Walk along the finished road. The height differs from the one before only where an order begins, or right after one has ended.',
    'So note two things per order and not thousands: from where on it counts, and from where on it no longer does. What do you have to do with these notes at the end?',
  ],
  asks: {
    views: { orders: { type: 'intervals', label: 'orders: from where to where, and how much' }, road: { type: 'row', label: 'height of each section' } },
    *steps({ sections, orders }) {
      const bars = barsOf(orders), row = orders.map((_, i) => i), flat = Array(sections).fill(0), one = flat.map((_, i) => (i >= 1 && i <= 4 ? 3 : 0))
      const all = flat.map((_, i) => orders.reduce((sum, [a, b, cm]) => sum + (i >= a && i <= b ? cm : 0), 0))
      yield { say: 'A road with 8 sections, all at height 0, and four orders.', orders: { bars, row }, road: { cells: flat } }
      yield { say: 'The first order raises the sections 1 to 4 by 3 cm. Both ends belong to it.', orders: { bars, row, tone: { now: [0] } }, road: { cells: one, tone: { good: range(1, 5) } } }
      yield { say: 'Section 5 comes right after the end, so this order does nothing to it.', orders: { bars, row, tone: { now: [0] } }, road: { cells: one, tone: { bad: [5] } } }
      yield { say: 'Where orders overlap, all of them count. Section 3 lies in three orders: 3 + 2 − 1 = 4.', orders: { bars, row, tone: { pair: [0, 1, 2] } }, road: { cells: flat.map((_, i) => (i === 3 ? 4 : '')), tone: { good: [3] } } }
      yield { say: 'Asked for are the heights of all 8 sections when every order is done.', orders: { bars, row }, road: { cells: all, tone: { good: range(0, sections) } } }
    },
  },
  hidden: [
    { name: 'One section', in: { sections: 1, orders: [[0, 0, 7], [0, 0, -9]] }, breaks: 'Code that overwrites the box where two orders meet.', catches: ['Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Squeezes the end of an order into the last box'] },
    { name: 'The whole road at once', in: { sections: 5, orders: [[0, 4, 6]] }, breaks: 'Code that squeezes the end of an order into the last box.', catches: ['Takes the amount back at the last section itself', 'Squeezes the end of an order into the last box', 'Returns the changes without adding them up'] },
    { name: 'Only the last section', in: { sections: 4, orders: [[3, 3, 8]] }, breaks: 'Code that takes the amount back at the last section itself.', catches: ['Takes the amount back at the last section itself', 'Squeezes the end of an order into the last box'] },
    { name: 'One ends, the next begins', in: { sections: 6, orders: [[0, 2, 5], [3, 5, 5]] }, breaks: 'Code that returns the changes without adding them up.', catches: ['Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Squeezes the end of an order into the last box', 'Returns the changes without adding them up'] },
    { name: 'Raised and dug down again', in: { sections: 4, orders: [[1, 2, 9], [1, 2, -9]] }, breaks: 'Code that overwrites the box where two orders meet.', catches: ['Overwrites the box where two orders meet'] },
    { name: 'The same order three times', in: { sections: 4, orders: [[1, 2, 4], [1, 2, 4], [1, 2, 4]] }, breaks: 'Code that returns the changes without adding them up, or that takes the amount back at the last section itself.', catches: ['Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Returns the changes without adding them up'] },
    { name: 'Three orders end at one section', in: { sections: 6, orders: [[0, 3, 1], [2, 3, 10], [3, 3, 100]] }, breaks: 'Code that overwrites the box where two orders meet, or that returns the changes without adding them up.', catches: ['Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Returns the changes without adding them up'] },
    { name: 'Largest amounts', in: { sections: 5, orders: [[0, 3, 1000], [2, 4, -1000], [1, 2, 1000]] }, breaks: 'Code that squeezes the end of an order into the last box, or that takes the amount back at the last section itself.', catches: ['Takes the amount back at the last section itself', 'Squeezes the end of an order into the last box', 'Returns the changes without adding them up'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Raise every section of each order” runs out of time here in some languages.', catches: ['one-by-one: js, python', 'Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Squeezes the end of an order into the last box', 'Returns the changes without adding them up'], near: ['one-by-one: java, cpp'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Raise every section of each order” runs out of time here.', catches: ['one-by-one', 'Takes the amount back at the last section itself', 'Overwrites the box where two orders meet', 'Squeezes the end of an order into the last box', 'Returns the changes without adding them up'] },
  ],
  random(r, n = r.int(1, 8)) {
    const big = n > 8, far = big ? 1000 : 9
    return { sections: n, orders: r.list(big ? n : r.int(0, 5), () => { const a = r.int(0, n - 1); return [a, r.chance(0.2) ? n - 1 : r.int(a, n - 1), r.int(-far, far)] }) }
  },
  worst: (n) => ({ sections: n, orders: Array.from({ length: n }, (_, i) => [0, n - 1, i % 3 ? 5 : -7]) }),

  approaches: [
    {
      id: 'one-by-one',
      name: 'Raise every section of each order',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'With n sections and q orders, each order can touch the whole road, n additions each. Apart from the answer nothing is stored.',
      idea: ['Do what the orders say. Take one after the other and add its centimetres to each section from `first` to `last`.'],
      right: 'Each order is added to exactly the sections it names, once. Adding does not depend on the order in which it is done, so at the end every section holds the sum of all orders that cover it.',
      use: 'For a few short orders, or when somebody wants to read the heights in between.',
      growth: false,
      views: { orders: { type: 'intervals', label: 'orders' }, road: { type: 'row', label: 'height of each section' } },
      *steps({ sections, orders }) {
        const bars = barsOf(orders), row = orders.map((_, i) => i), road = Array(sections).fill(0)
        yield { at: 'flat', say: `The road starts flat: ${sections} ${sections === 1 ? 'section' : 'sections'} at height 0.`, vars: {}, orders: { bars, row }, road: { cells: road } }
        for (let q = 0; q < orders.length; q++) {
          const [first, last, cm] = orders[q]
          for (let i = first; i <= last; i++) {
            road[i] += cm
            yield { at: i === first ? ['order', 'raise'] : 'raise', say: `${i === first ? `Order ${q + 1}: ${signed(cm)} for sections ${first} to ${last}. ` : ''}Section ${i} goes from ${road[i] - cm} to ${road[i]}.`, vars: { first, last, cm, i }, orders: { bars, row, at: { i }, tone: { gone: range(0, q), now: [q] } }, road: { cells: road, at: { i }, tone: { kept: range(first, i), now: [i] } } }
          }
        }
        yield { at: 'end', say: orders.length ? 'All orders are done. These are the heights.' : 'There is no order, so the road stays flat.', vars: {}, orders: { bars, row }, road: { cells: road, tone: { good: range(0, sections) } } }
        return road
      },
      code: {
        python: `
def heights_after(sections, orders):
    road = [0] * sections                #@ flat
    for first, last, cm in orders:       #@ order
        for i in range(first, last + 1):
            road[i] += cm                #@ raise
    return road                          #@ end
`,
        js: `
function heightsAfter(sections, orders) {
  const road = Array(sections).fill(0);        //@ flat
  for (const [first, last, cm] of orders) {    //@ order
    for (let i = first; i <= last; i++) {
      road[i] += cm;                           //@ raise
    }
  }
  return road;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] heightsAfter(int sections, int[][] orders) {
    int[] road = new int[sections];              //@ flat
    for (int[] order : orders) {                 //@ order
      for (int i = order[0]; i <= order[1]; i++) {
        road[i] += order[2];                     //@ raise
      }
    }
    return road;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> heightsAfter(int sections, const vector<vector<int>>& orders) {
  vector<int> road(sections, 0);               //@ flat
  for (const auto& order : orders) {           //@ order
    for (int i = order[0]; i <= order[1]; i++) {
      road[i] += order[2];                     //@ raise
    }
  }
  return road;                                 //@ end
}
`,
      },
    },
    {
      id: 'sorted-ends',
      name: 'Sort the beginnings and the ends',
      time: 'O(n + q log q)', space: 'O(q)',
      cost: 'q orders give 2q changes, and sorting them takes q log q steps. The walk along the road passes each section and each change once.',
      idea: [
        'Along the road the height only changes where an order begins or has just ended. So turn each order into two changes: `+cm` at `first`, and `−cm` at `last + 1`, the first section that no longer belongs to it.',
        'Sort all changes by their section. Then walk along the road with one running height. At each section first take in the changes that are due there, then write the height down.',
      ],
      right: 'At section i the running height contains every order that has begun by then, and the orders that ended before i were taken out again. What remains are exactly the orders that cover i.',
      use: 'When the road is far longer than the number of orders and only the places of change matter, not every single section.',
      growth: false,
      views: { changes: { type: 'grid', label: 'changes, sorted by section' }, road: { type: 'row', label: 'height of each section' } },
      *steps({ sections, orders }) {
        const changes = orders.flatMap(([first, last, cm]) => [[first, cm], [last + 1, -cm]]).sort((a, b) => a[0] - b[0])
        const cells = changes.map(([, cm]) => signed(cm)), road = Array(sections).fill('')
        const table = { rows: orders.length ? [changes.map(([at]) => at), cells] : [['–'], ['–']], left: ['at', 'cm'] }
        const both = (from, to) => range(from, to).flatMap((i) => [[0, i], [1, i]])
        const show = (from, to) => ({ ...table, tone: { gone: both(0, from), now: both(from, to) } })
        let height = 0, next = 0
        yield { at: 'sort', say: orders.length ? `${orders.length} orders make ${changes.length} changes: each amount where it begins, and its opposite one section after its end. Sort them by section.` : 'There are no orders, so there are no changes.', vars: { height }, changes: table, road: { cells: road } }
        for (let i = 0; i < sections; i++) {
          const before = next, old = height
          while (next < changes.length && changes[next][0] === i) height += changes[next++][1]
          road[i] = height
          const due = cells.slice(before, next)
          yield { at: due.length ? ['due', 'write'] : 'write', say: due.length ? `Section ${i}: ${due.join(' and ')} ${due.length > 1 ? 'are' : 'is'} due here. The height goes from ${old} to ${height}.` : `Section ${i}: nothing begins or ends here, so the height is still ${height}.`, vars: { i, height }, changes: show(before, next), road: { cells: road, at: { i }, tone: due.length ? { good: [i] } : { now: [i] } } }
        }
        yield { at: 'end', say: next < changes.length ? 'The road is finished. Changes behind its last section have nothing left to change.' : 'The road is finished, and all changes are used.', vars: { height }, changes: show(cells.length, cells.length), road: { cells: road } }
        return road
      },
      code: {
        python: `
def heights_after(sections, orders):
    changes = []
    for first, last, cm in orders:
        changes.append((first, cm))        #@ sort
        changes.append((last + 1, -cm))    #@ sort
    changes.sort()                         #@ sort

    road, height, upcoming = [], 0, 0
    for i in range(sections):
        while upcoming < len(changes) and changes[upcoming][0] == i:
            height += changes[upcoming][1] #@ due
            upcoming += 1                  #@ due
        road.append(height)                #@ write
    return road                            #@ end
`,
        js: `
function heightsAfter(sections, orders) {
  const changes = [];
  for (const [first, last, cm] of orders) {
    changes.push([first, cm], [last + 1, -cm]);     //@ sort
  }
  changes.sort((a, b) => a[0] - b[0]);              //@ sort

  const road = [];
  let height = 0, next = 0;
  for (let i = 0; i < sections; i++) {
    while (next < changes.length && changes[next][0] === i) {
      height += changes[next][1];                   //@ due
      next++;                                       //@ due
    }
    road.push(height);                              //@ write
  }
  return road;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] heightsAfter(int sections, int[][] orders) {
    List<int[]> changes = new ArrayList<>();
    for (int[] order : orders) {
      changes.add(new int[]{order[0], order[2]});           //@ sort
      changes.add(new int[]{order[1] + 1, -order[2]});      //@ sort
    }
    changes.sort((a, b) -> Integer.compare(a[0], b[0]));    //@ sort

    int[] road = new int[sections];
    int height = 0, next = 0;
    for (int i = 0; i < sections; i++) {
      while (next < changes.size() && changes.get(next)[0] == i) {
        height += changes.get(next)[1];                     //@ due
        next++;                                             //@ due
      }
      road[i] = height;                                     //@ write
    }
    return road;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> heightsAfter(int sections, const vector<vector<int>>& orders) {
  vector<pair<int, int>> changes;
  for (const auto& order : orders) {
    changes.push_back({order[0], order[2]});         //@ sort
    changes.push_back({order[1] + 1, -order[2]});    //@ sort
  }
  sort(changes.begin(), changes.end());              //@ sort

  vector<int> road(sections);
  int height = 0;
  size_t next = 0;
  for (int i = 0; i < sections; i++) {
    while (next < changes.size() && changes[next].first == i) {
      height += changes[next].second;                //@ due
      next++;                                        //@ due
    }
    road[i] = height;                                //@ write
  }
  return road;                                       //@ end
}
`,
      },
    },
    {
      id: 'note-the-changes',
      name: 'Note where each order begins and ends',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'Two additions per order, however long it is, and one per section in the walk at the end. The list of changes has n + 1 places.',
      idea: [
        'Sorting is not needed when there is a box for every section. `change[i]` holds by how much section i is higher than section i − 1.',
        'An order from `first` to `last` touches just two boxes: `change[first]` gets `cm` added, `change[last + 1]` gets it taken away. All sections in between keep their difference to the neighbour, because both rise together.',
        'When all orders are noted, walk once from left to right and add up the changes. The running sum is the height.',
      ],
      right: 'The sum of the changes from 0 to i is the height of section i. An order adds its `cm` to this sum exactly for the sections from `first` on, and takes it out again for those after `last`. So it counts for its own sections and no others. Several orders just add up in the boxes.',
      use: 'The usual choice when all changes come first and the list is read afterwards. If reading and changing take turns, a tree over the list is needed.',
      growth: false,
      views: { orders: { type: 'intervals', label: 'orders' }, change: { type: 'row', label: 'change: step to the section before' }, road: { type: 'row', label: 'height of each section', index: false } },
      *steps({ sections, orders }) {
        const bars = barsOf(orders), row = orders.map((_, i) => i), change = Array(sections + 1).fill(0), road = Array(sections).fill('')
        yield { at: 'boxes', say: 'Inside an order the road is level. It goes up or down only where one begins or ends. So note just that: one box per section, and one more behind the end.', vars: {}, orders: { bars, row }, change: { cells: change }, road: { cells: road } }
        for (let q = 0; q < orders.length; q++) {
          const [first, last, cm] = orders[q], tone = { gone: range(0, q), now: [q] }
          change[first] += cm
          yield { at: ['order', 'begin'], say: `Order ${q + 1} begins at section ${first}. From there on the road is ${cm < 0 ? `${-cm} lower` : `${cm} higher`}, so box ${first} gets ${signed(cm)}.`, vars: { first, last, cm }, orders: { bars, row, tone }, change: { cells: change, at: { first }, tone: { good: [first] } } }
          change[last + 1] -= cm
          yield { at: 'over', say: `Section ${last} is the last of the order. Box ${last + 1} takes the ${Math.abs(cm)} back with ${signed(-cm)}.${q ? '' : ' The boxes in between stay as they are.'}`, vars: { first, last, cm }, orders: { bars, row, tone }, change: { cells: change, at: { 'last+1': last + 1 }, tone: { pair: [first], bad: [last + 1] } } }
        }
        let height = 0
        for (let i = 0; i < sections; i++) {
          const old = height
          height += change[i]
          road[i] = height
          yield { at: 'sum', say: `${i ? '' : 'Now add up from the left. '}Section ${i}: ${change[i] ? `the road goes ${change[i] < 0 ? 'down' : 'up'} by ${Math.abs(change[i])} here, from ${old} to ${height}` : `no step here, the height is still ${height}`}.`, vars: { i, height }, orders: { bars, row, at: { i } }, change: { cells: change, at: { i }, tone: { kept: range(0, i), now: [i] } }, road: { cells: road, tone: { good: [i] } } }
        }
        yield { at: 'end', say: `These are the heights. The box behind the end is not read, there is no section ${sections}.`, vars: {}, orders: { bars, row }, change: { cells: change, tone: { gone: [sections] } }, road: { cells: road, tone: { good: range(0, sections) } } }
        return road
      },
      code: {
        python: `
def heights_after(sections, orders):
    change = [0] * (sections + 1)       #@ boxes
    for first, last, cm in orders:      #@ order
        change[first] += cm             #@ begin
        change[last + 1] -= cm          #@ over

    road, height = [], 0
    for i in range(sections):
        height += change[i]             #@ sum
        road.append(height)             #@ sum
    return road                         #@ end
`,
        js: `
function heightsAfter(sections, orders) {
  const change = Array(sections + 1).fill(0);    //@ boxes
  for (const [first, last, cm] of orders) {      //@ order
    change[first] += cm;                         //@ begin
    change[last + 1] -= cm;                      //@ over
  }

  const road = [];
  let height = 0;
  for (let i = 0; i < sections; i++) {
    height += change[i];                         //@ sum
    road.push(height);                           //@ sum
  }
  return road;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] heightsAfter(int sections, int[][] orders) {
    int[] change = new int[sections + 1];    //@ boxes
    for (int[] order : orders) {             //@ order
      change[order[0]] += order[2];          //@ begin
      change[order[1] + 1] -= order[2];      //@ over
    }

    int[] road = new int[sections];
    int height = 0;
    for (int i = 0; i < sections; i++) {
      height += change[i];                   //@ sum
      road[i] = height;                      //@ sum
    }
    return road;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> heightsAfter(int sections, const vector<vector<int>>& orders) {
  vector<int> change(sections + 1, 0);     //@ boxes
  for (const auto& order : orders) {       //@ order
    change[order[0]] += order[2];          //@ begin
    change[order[1] + 1] -= order[2];      //@ over
  }

  vector<int> road(sections);
  int height = 0;
  for (int i = 0; i < sections; i++) {
    height += change[i];                   //@ sum
    road[i] = height;                      //@ sum
  }
  return road;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the amount back at the last section itself',
      js: `
function heightsAfter(sections, orders) {
  const change = Array(sections + 1).fill(0);
  for (const [first, last, cm] of orders) {
    change[first] += cm;
    change[last] -= cm;
  }
  let height = 0;
  return change.slice(0, sections).map((x) => (height += x));
}
`,
    },
    {
      name: 'Overwrites the box where two orders meet',
      js: `
function heightsAfter(sections, orders) {
  const change = Array(sections + 1).fill(0);
  for (const [first, last, cm] of orders) {
    change[first] = cm;
    change[last + 1] = -cm;
  }
  let height = 0;
  return change.slice(0, sections).map((x) => (height += x));
}
`,
    },
    {
      name: 'Squeezes the end of an order into the last box',
      js: `
function heightsAfter(sections, orders) {
  const change = Array(sections).fill(0);
  for (const [first, last, cm] of orders) {
    change[first] += cm;
    change[Math.min(last + 1, sections - 1)] -= cm;
  }
  let height = 0;
  return change.map((x) => (height += x));
}
`,
    },
    {
      name: 'Returns the changes without adding them up',
      js: `
function heightsAfter(sections, orders) {
  const change = Array(sections + 1).fill(0);
  for (const [first, last, cm] of orders) {
    change[first] += cm;
    change[last + 1] -= cm;
  }
  return change.slice(0, sections);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the amount back one section too early', text: 'The last section still belongs to the order. The amount has to go out at `last + 1`, the first section that is no longer covered.', wrong: 'Takes the amount back at the last section itself', shows: { sections: 4, orders: [[1, 2, 9]] } },
    { title: 'Setting the box and not adding to it', text: 'Several orders can begin or end at the same section, and all of them count. With `=` only the last one would survive, so use `+=` and `-=`.', wrong: 'Overwrites the box where two orders meet', shows: { sections: 5, orders: [[1, 3, 2], [1, 1, 5]] } },
    { title: 'No box behind the end', text: 'An order up to the last section ends behind the road. Give the list one more place, or skip the second note in this case. Moving it into the last box lowers a section that should be raised.', wrong: 'Squeezes the end of an order into the last box', shows: { sections: 5, orders: [[0, 4, 6]] } },
    { title: 'Forgetting the walk at the end', text: 'The boxes hold steps from one section to the next, not heights. Only adding them up from the left makes heights of them.', wrong: 'Returns the changes without adding them up', shows: { sections: 5, orders: [[0, 4, 6]] } },
  ],
  questions: [
    { q: 'What is a difference array?', a: 'A list that holds for each place how much it differs from the place before. Adding to a whole range changes only two of these differences. A running sum turns them back into the values.' },
    { q: 'How is this related to prefix sums?', a: 'They are opposites. Prefix sums make many questions about ranges cheap when the list stands still. Differences make many changes of ranges cheap when nobody asks in between. The prefix sums of the differences are the list itself.' },
    { q: 'What if the road is not flat at the beginning?', a: 'Work out the changes as if it were, and add the height at the beginning to each section at the end. The orders do not care about what was there before.' },
    { q: 'What if I need heights between the orders?', a: 'Then the walk at the end would have to run again and again. A Fenwick tree over the differences gives a single height, and takes a new order, in about log n steps.' },
    { q: 'Does it work in two dimensions?', a: 'Yes. For a rectangle in a grid four corners are noted instead of two ends, and the running sums go along the rows first and then down the columns.' },
  ],
}
