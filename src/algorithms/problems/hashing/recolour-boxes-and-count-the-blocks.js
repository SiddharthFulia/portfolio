const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const blockWord = (count) => (count === 1 ? '1 block' : `${count} blocks`)
const boxWord = (count) => (count === 1 ? '1 box' : `${count} boxes`)
const countBlocks = (row) => row.filter((x, i) => !i || x !== row[i - 1]).length
// The same answers on another way, for the large tests. Groups only ever join, so each pair of neighbours has one moment
// from which on it is equal. Union by size without shortening the ways, with the time at each link, tells this moment
function byMoments({ boxes, orders }) {
  const room = boxes.length + orders.length + 1, parent = new Int32Array(room).fill(-1), since = new Float64Array(room).fill(Infinity), size = new Int32Array(room), of = new Map()
  let groups = 0
  const row = boxes.map((colour) => { if (!of.has(colour)) of.set(colour, groups++); size[of.get(colour)]++; return of.get(colour) })
  orders.forEach(([a, b], t) => {
    if (a === b || !of.has(a)) return
    let x = of.get(a), y = of.get(b)
    of.delete(a)
    if (y === undefined) { of.set(b, x); return }
    if (size[x] > size[y]) [x, y] = [y, x]
    parent[x] = y; since[x] = t; size[y] += size[x]
    of.set(b, y)
  })
  const fewer = new Int32Array(orders.length + 1)
  let blocks = 1
  for (let i = 1; i < row.length; i++) {
    let x = row[i - 1], y = row[i], moment = -1
    if (x === y) continue
    blocks++
    while (x !== y) {
      if (since[x] > since[y]) [x, y] = [y, x]
      if (since[x] === Infinity) { moment = -1; break }
      moment = since[x]; x = parent[x]
    }
    if (moment >= 0) fewer[moment]++
  }
  return orders.map((_, t) => (blocks -= fewer[t]))
}
const LONG = 100000, TOP = 1000000000

export default {
  rank: 2015,
  title: 'Recolour boxes and count the blocks',
  also: ['change all values x to y and count segments', 'merge colours small to large', 'number of runs after replacing a value'],
  level: 'hard',
  sections: ['linked-lists', 'offline-methods'],
  parts: { hashing: 'frequency-counting', 'linked-lists': 'neighbours-that-change' },
  tags: ['hash map', 'linked list', 'counting'],
  topics: ['hash-tables', 'linked-lists', 'dsu'],
  about: 'Containers in a row are painted over, one whole colour at a time. Say after each of 100,000 orders how many blocks are left.',

  task: [
    'At a port containers stand in one long row. `boxes` says which colour each of them has, as a number. When one shipping company buys another, all its boxes are painted over.',
    'The `orders` come one after the other, and the row stays as they leave it. An order `[a, b]` says: paint every box that has colour `a` now in colour `b`. Maybe no box has colour `a` at that moment, or `a` and `b` are the same. Then nothing changes.',
    'A block is a stretch of neighbours in one colour that cannot be made longer. Return how many blocks there are after each order, one number for each.',
  ],
  call: {
    name: 'blocksAfterOrders',
    takes: {
      boxes: { type: 'int[]', label: 'Colours of the boxes', min: 1, max: TOP, least: 1, upTo: LONG, most: 8 },
      orders: { type: 'int[][]', label: 'Orders', min: 1, max: TOP, least: 1, upTo: LONG, most: 5 },
    },
    gives: 'int[]',
    valid: ({ orders }) => (orders.every((o) => o.length === 2) ? undefined : 'Each order has two colours, the old one and the new one.'),
  },
  examples: [
    { in: { boxes: [30, 50, 30, 30, 70, 50, 40], orders: [[30, 50], [50, 70], [60, 40], [40, 30]] }, out: [4, 2, 2, 2], why: 'At first there are 6 blocks. The first order makes the first four boxes one block. Then 50 becomes 70, and six boxes are equal. Nobody has a 60. The last order paints one box in 30, a colour that is free again.' },
    { in: { boxes: [5, 5, 5], orders: [[5, 5], [5, 8]] }, out: [1, 1], why: 'Painting 5 in 5 changes nothing, and after the second order all three boxes are 8. It is one block all the time.' },
    { in: { boxes: [2, 1, 2, 1, 2], orders: [[1, 2]] }, out: [1], why: 'Each painted box closes the gap between two others, so five blocks become one.' },
  ],
  limits: [
    { is: '1 to 100,000 boxes and 1 to 100,000 orders', so: 'Walking along the whole row for each order takes 10 billion steps.' },
    { is: 'Colours from 1 to 1,000,000,000', so: 'That is too many for a list with a place for each colour. Use a map.' },
  ],
  hints: [
    'The number of blocks never grows. Where can it change when boxes are painted? Only at a painted box whose neighbour has the new colour already.',
    'So keep for each colour a list of its places and look only at the painted boxes. But what if a colour with half of all boxes is painted again and again?',
    'For the number of blocks it is the same whether 30 is painted in 50 or 50 in 30. Always move the smaller list, and let a map say which list belongs to which colour now.',
  ],
  asks: {
    views: { boxes: { type: 'row', label: 'boxes' } },
    *steps({ boxes, orders }) {
      let now = [...boxes]
      const paint = (o) => { now = orders[o].reduce((a, b) => now.map((x) => (x === a ? b : x))) }
      const draw = (say, tone = {}, span = {}) => ({ say, boxes: { cells: [...now], tone, span } })
      yield draw('Seven boxes. 30 | 50 | 30 30 | 70 | 50 | 40 are six blocks.')
      paint(0)
      yield draw('Paint every 30 in 50. The first four boxes are one block now, and there are 4 blocks.', { now: [0, 2, 3], pair: [1, 5] }, { block: [0, 3] })
      paint(1)
      yield draw('Paint every 50 in 70. Now the box in between belongs to them as well: 2 blocks.', { now: [0, 1, 2, 3, 5], pair: [4] }, { block: [0, 5] })
      paint(2)
      yield draw('Paint every 60 in 40. There is no 60, so there are still 2 blocks.')
      paint(3)
      yield draw('Paint every 40 in 30. That is a new colour in the row, and it makes 2 blocks again.', { now: [6] })
    },
  },
  hidden: [
    { name: 'One box', in: { boxes: [7], orders: [[7, 9]] }, breaks: 'Looking at a neighbour that is not there. One box is one block in any colour.' },
    { name: 'A colour in itself', in: { boxes: [4, 4, 6, 4], orders: [[4, 4], [4, 6]] }, breaks: 'Emptying the list of the old colour at the end. When 4 is painted in 4, this is the new list as well.', catches: ['Loses a colour painted in itself'] },
    { name: 'A new colour', in: { boxes: [3, 8, 3], orders: [[3, 5], [5, 8]] }, breaks: 'Doing nothing when no box has the new colour yet. The 3 has to be called 5 from now on.', catches: ['Skips a colour that nobody has yet', 'Forgets that the names change places'] },
    { name: 'Nobody has it', in: { boxes: [3, 8, 3], orders: [[5, 3], [9, 9], [5, 8], [8, 3]] }, breaks: 'Assuming that the old colour is in the row. No box has a 5 or a 9.' },
    { name: 'The large group is painted', in: { boxes: [1, 1, 1, 2, 3], orders: [[1, 2], [2, 3]] }, breaks: 'Moving the small list without changing the names. All four boxes are called 2 now, also those that did not move.', catches: ['Forgets that the names change places'] },
    { name: 'The old name again', in: { boxes: [1, 1, 1, 2, 3], orders: [[1, 2], [1, 3], [3, 1], [2, 1]] }, breaks: 'Leaving the old name on the group. After the first order nobody has colour 1, until the 3 is painted in it.', catches: ['Leaves the old name on the group'] },
    { name: 'Two sides at once', in: { boxes: [6, 9, 6, 9, 6], orders: [[9, 6]] }, breaks: 'Looking at one neighbour only. Each painted box meets the new colour on both sides.', catches: ['Looks only at the right neighbour'] },
    { name: 'Neighbours painted together', in: { boxes: [2, 2, 2, 5, 2, 2], orders: [[2, 5]] }, breaks: 'Counting while painting. The first 2 is a 5 already when its neighbour is painted, but they were one block before.', catches: ['Counts while it paints'] },
    { name: 'The largest colours', in: { boxes: [1000000000, 1, 999999999, 1000000000], orders: [[1, 999999999], [1000000000, 1], [1, 999999999]] }, breaks: 'Keeping a list with a place for each colour. A billion places do not fit into the memory.', catches: ['Counts colours instead of blocks', 'Skips a colour that nobody has yet'] },
    { name: 'Largest size, by chance', size: LONG, make: 'random', breaks: 'Walking along the whole row for each order.', catches: ['paint-and-count'] },
    { name: 'Largest size, back and forth', size: LONG, make: (r, n) => ({ boxes: r.list(n, () => (r.chance(0.9) ? 1 : r.int(1000, 2000))), orders: range(0, n).map((i) => (i % 10 === 9 ? [r.int(1000, 2000), r.int(1000, 2000)] : [1 + ((i - Math.floor(i / 10)) % 2), 2 - ((i - Math.floor(i / 10)) % 2)])) }), want: byMoments, breaks: 'Moving the painted boxes each time. Here 90,000 boxes are painted back and forth between two colours.', catches: ['paint-and-count', 'lists-of-places'] },
    { name: 'Largest size, one grows', size: LONG, make: (r, n) => ({ boxes: r.shuffle(range(1, n + 1)), orders: range(1, n + 1).map((c) => [c, c % n + 1]) }), want: byMoments, breaks: 'Moving the painted boxes each time. The growing group is always the one that is painted: 1, then 2, then 3 boxes, up to 100,000.', catches: ['paint-and-count', 'lists-of-places'] },
    { name: 'Largest size, always equal halves', size: LONG, make: (r, n) => {
      const orders = [], colour = range(0, n + 1)
      for (let gap = 1; gap < n; gap *= 2) for (let c = 1; c + gap <= n; c += 2 * gap) {
        const two = [colour[c], colour[c + gap]], order = r.chance(0.5) ? two : two.reverse()
        orders.push(order); colour[c] = order[1]
      }
      return { boxes: r.shuffle(range(1, n + 1)), orders }
    }, want: byMoments, breaks: 'Walking along the whole row for each order. Two groups of the same size join again and again, which is the most work that lists can have.', catches: ['paint-and-count: python, js, cpp'], near: ['paint-and-count: java'] },
    { name: 'Largest size, two colours in turn', size: LONG, make: (r, n) => ({ boxes: range(0, n).map((i) => (i % 2 ? 3 : 4)), orders: range(0, n).map((i) => (i === n >> 1 ? [3, 4] : i < n >> 1 ? [3, 3] : [4 + i - (n >> 1) - 1, 4 + i - (n >> 1)])) }), want: ({ boxes, orders }) => orders.map((_, i) => (i < orders.length >> 1 ? boxes.length : 1)), breaks: 'Counting wrongly where every second box is painted. 100,000 blocks become a single one with one order.', catches: ['paint-and-count', 'lists-of-places'] },
  ],
  random: (r, n = 0) => {
    if (n) { const colours = r.list(Math.max(2, n >> 4), () => r.int(1, TOP)); return { boxes: r.list(n, () => r.pick(colours)), orders: r.list(n, () => [r.pick(colours), r.pick(colours)]) } }
    const colours = r.pick([[1, 2], [3, 5, 8], [10, 20, 30, 40]])
    return { boxes: r.list(r.int(1, 8), () => r.pick(colours)), orders: r.list(r.int(1, 5), () => [r.pick(colours), r.chance(0.15) ? 60 : r.pick(colours)]) }
  },
  worst: (n) => ({ boxes: range(0, n).map((i) => 1 + (i % 2)), orders: range(0, n).map((i) => (i % 2 ? [3, 1] : [1, 3])) }),

  approaches: [
    {
      id: 'paint-and-count',
      name: 'Paint the row and count again',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'Each of the q orders walks along all n boxes once, painting and counting on the way. For 1,000 boxes and 1,000 orders that are a million steps, for 100,000 of each 10 billion.',
      idea: [
        'Do what the order says. Go along the row, and give each box of the old colour the new one.',
        'A block begins at every box that has another colour than the box in front of it. So count these places on the same walk, after the box has been painted.',
      ],
      right: 'When a box is compared with the one in front of it, both are painted already, so the colours are those after the order. The first box begins a block, and every other block begins exactly where the colour changes.',
      use: 'For a few orders, or for a row of a few hundred boxes. It is also the check for the two other ways.',
      views: { boxes: { type: 'row', label: 'boxes' }, answers: { type: 'row', label: 'answers so far' } },
      *steps({ boxes, orders }) {
        let row = [...boxes]
        const answers = []
        yield { at: 'begin', say: `The row before the first order has ${blockWord(countBlocks(row))}. The places count from 0.`, vars: {}, boxes: { cells: [...row] }, answers: { cells: [] } }
        for (const [a, b] of orders) {
          const painted = range(0, row.length).filter((i) => row[i] === a)
          row = row.map((x) => (x === a ? b : x))
          const starts = range(0, row.length).filter((i) => !i || row[i] !== row[i - 1]), blocks = starts.length
          answers.push(blocks)
          yield {
            at: ['walk', 'answer'], vars: { a, b, blocks }, boxes: { cells: [...row], tone: { now: painted, good: starts.filter((i) => !painted.includes(i)) } }, answers: { cells: [...answers], tone: { now: [answers.length - 1] } },
            say: `${a === b ? `Paint ${a} in ${a}, which changes nothing` : painted.length ? `Paint ${boxWord(painted.length)} from ${a} to ${b}` : `No box has colour ${a}`}. Blocks begin at ${starts.length > 1 ? 'the places' : 'place'} ${join(starts)}: ${blocks}.`,
          }
        }
        yield { at: 'end', say: 'One walk along the whole row for each order, and all answers are there.', vars: {}, boxes: { cells: [...row] }, answers: { cells: answers } }
        return answers
      },
      code: {
        python: `
def blocks_after_orders(boxes, orders):
    row, answers = list(boxes), []                 #@ begin
    for a, b in orders:
        blocks, before = 0, None                   #@ walk
        for i in range(len(row)):                  #@ walk
            if row[i] == a:                        #@ walk
                row[i] = b
            if row[i] != before:                   #@ walk
                blocks += 1                        #@ walk
            before = row[i]                        #@ walk
        answers.append(blocks)                     #@ answer
    return answers                                 #@ end
`,
        js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], answers = [];            //@ begin
  for (const [a, b] of orders) {
    let blocks = 0, before = 0;                    //@ walk
    for (let i = 0; i < row.length; i++) {         //@ walk
      if (row[i] === a) row[i] = b;                //@ walk
      if (row[i] !== before) blocks++;             //@ walk
      before = row[i];                             //@ walk
    }
    answers.push(blocks);                          //@ answer
  }
  return answers;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] blocksAfterOrders(int[] boxes, int[][] orders) {
    int[] row = boxes.clone();                     //@ begin
    int[] answers = new int[orders.length];        //@ begin
    for (int q = 0; q < orders.length; q++) {
      int a = orders[q][0], b = orders[q][1];      //@ walk
      int blocks = 0, before = 0;                  //@ walk
      for (int i = 0; i < row.length; i++) {       //@ walk
        if (row[i] == a) row[i] = b;               //@ walk
        if (row[i] != before) blocks++;            //@ walk
        before = row[i];                           //@ walk
      }
      answers[q] = blocks;                         //@ answer
    }
    return answers;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> blocksAfterOrders(const vector<int>& boxes, const vector<vector<int>>& orders) {
  vector<int> row = boxes, answers;                //@ begin
  for (const auto& order : orders) {
    int a = order[0], b = order[1];                //@ walk
    int blocks = 0, before = 0;                    //@ walk
    for (int& box : row) {                         //@ walk
      if (box == a) box = b;                       //@ walk
      if (box != before) blocks++;                 //@ walk
      before = box;                                //@ walk
    }
    answers.push_back(blocks);                     //@ answer
  }
  return answers;                                  //@ end
}
`,
      },
    },
    {
      id: 'lists-of-places',
      name: 'Keep the places of each colour',
      time: 'O(n + p)', space: 'O(n)',
      growth: false,
      cost: 'p is the number of boxes that are painted, over all orders. If each order paints a few boxes, that is quick. But if a colour with 90,000 boxes is painted 90,000 times, p is 8 billion.',
      idea: [
        'Most boxes are not touched by an order. So keep a map from each colour to the list of its places, and go only through the boxes that are painted.',
        'The number of blocks is counted once at the start. Later it only changes at a painted box that has a neighbour in the new colour already: there two blocks become one.',
        'Look at all these neighbours first and paint afterwards. Otherwise the boxes that were painted just now would count as neighbours too.',
      ],
      right: 'A border between two blocks lies between two neighbours of different colours. Painting a in b removes exactly the borders between an a and a b, and makes no new one. Each of them touches one painted box, from the left or from the right, and is found there once.',
      use: 'When every order paints few boxes, or when the lists are needed anyway, say to tell where the boxes of a company stand.',
      views: { boxes: { type: 'row', label: 'boxes' }, places: { type: 'map', label: 'colour → its places' } },
      *steps({ boxes, orders }) {
        const row = [...boxes], places = new Map(), answers = [], show = () => [...places].filter(([, list]) => list.length).map(([colour, list]) => [colour, list.join(' ')])
        row.forEach((colour, i) => places.set(colour, [...(places.get(colour) ?? []), i]))
        let blocks = countBlocks(row)
        yield { at: 'begin', say: `Write down the places of each colour, counted from 0, and count the blocks once: ${blocks}.`, vars: { blocks }, boxes: { cells: [...row] }, places: { pairs: show() } }
        for (const [a, b] of orders) {
          const old = places.get(a) ?? []
          if (a === b || !old.length) {
            answers.push(blocks)
            yield { at: 'answer', say: a === b ? `Paint ${a} in ${a}: nothing changes, still ${blockWord(blocks)}.` : `No box has colour ${a}. Still ${blockWord(blocks)}.`, vars: { a, b, blocks }, boxes: { cells: [...row] }, places: { pairs: show() } }
            continue
          }
          const gaps = old.flatMap((i) => [i - 1, i + 1].filter((j) => row[j] === b))
          blocks -= gaps.length
          yield { at: 'join', say: `${boxWord(old.length)} ${old.length === 1 ? 'changes' : 'change'} from ${a} to ${b}. ${gaps.length ? `They meet a ${b} ${gaps.length === 1 ? 'once' : `${gaps.length} times`}, so ${gaps.length === 1 ? '1 block goes' : `${gaps.length} blocks go`}` : `No neighbour is a ${b}, so no block goes`}.`.replace('They meet', old.length === 1 ? 'It meets' : 'They meet'), vars: { a, b, blocks }, boxes: { cells: [...row], tone: { now: old, pair: [...new Set(gaps)] } }, places: { pairs: show(), tone: { now: [a], pair: (places.get(b) ?? []).length ? [b] : [] } } }
          for (const i of old) row[i] = b
          places.set(b, [...(places.get(b) ?? []), ...old])
          places.set(a, [])
          answers.push(blocks)
          yield { at: ['paint', 'answer'], say: `Paint ${old.length === 1 ? 'it' : 'them'} and hand ${old.length === 1 ? 'its place' : 'their places'} over to ${b}. Now there ${blocks === 1 ? 'is' : 'are'} ${blockWord(blocks)}.`, vars: { a, b, blocks }, boxes: { cells: [...row], tone: { good: old } }, places: { pairs: show(), tone: { good: [b] } } }
        }
        yield { at: 'end', say: `All orders are done. The answers are ${join(answers)}.`.replace('answers are', answers.length === 1 ? 'answer is' : 'answers are'), vars: { blocks }, boxes: { cells: [...row] }, places: { pairs: show() } }
        return answers
      },
      code: {
        python: `
def blocks_after_orders(boxes, orders):
    row, places, answers = list(boxes), {}, []     #@ begin
    for i, colour in enumerate(row):               #@ begin
        places.setdefault(colour, []).append(i)    #@ begin
    last = len(row) - 1                            #@ begin
    blocks = 1 + sum(row[i] != row[i + 1] for i in range(last))    #@ begin
    for a, b in orders:
        if a != b and places.get(a):
            for i in places[a]:                    #@ join
                if i > 0 and row[i - 1] == b:      #@ join
                    blocks -= 1
                if i < last and row[i + 1] == b:   #@ join
                    blocks -= 1
            for i in places[a]:                    #@ paint
                row[i] = b                         #@ paint
            places.setdefault(b, []).extend(places[a])     #@ paint
            places[a] = []                         #@ paint
        answers.append(blocks)                     #@ answer
    return answers                                 #@ end
`,
        js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], places = new Map(), answers = [];        //@ begin
  let blocks = 0;                                  //@ begin
  for (let i = 0; i < row.length; i++) {           //@ begin
    if (!places.has(row[i])) places.set(row[i], []);       //@ begin
    places.get(row[i]).push(i);                    //@ begin
    if (i === 0 || row[i] !== row[i - 1]) blocks++;        //@ begin
  }
  for (const [a, b] of orders) {
    const old = places.get(a) ?? [];
    if (a !== b && old.length > 0) {
      for (const i of old) {                       //@ join
        if (row[i - 1] === b) blocks--;            //@ join
        if (row[i + 1] === b) blocks--;            //@ join
      }
      if (!places.has(b)) places.set(b, []);       //@ paint
      const list = places.get(b);                  //@ paint
      for (const i of old) {                       //@ paint
        row[i] = b;                                //@ paint
        list.push(i);                              //@ paint
      }
      places.set(a, []);                           //@ paint
    }
    answers.push(blocks);                          //@ answer
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] blocksAfterOrders(int[] boxes, int[][] orders) {
    int[] row = boxes.clone(), answers = new int[orders.length];   //@ begin
    Map<Integer, List<Integer>> places = new HashMap<>();  //@ begin
    int last = row.length - 1, blocks = 0;         //@ begin
    for (int i = 0; i <= last; i++) {              //@ begin
      places.computeIfAbsent(row[i], colour -> new ArrayList<>()).add(i);  //@ begin
      if (i == 0 || row[i] != row[i - 1]) blocks++;        //@ begin
    }
    for (int q = 0; q < orders.length; q++) {
      int a = orders[q][0], b = orders[q][1];
      if (a != b && places.containsKey(a)) {
        List<Integer> old = places.remove(a);      //@ join
        for (int i : old) {                        //@ join
          if (i > 0 && row[i - 1] == b) blocks--;  //@ join
          if (i < last && row[i + 1] == b) blocks--;       //@ join
        }
        for (int i : old) row[i] = b;              //@ paint
        places.computeIfAbsent(b, colour -> new ArrayList<>()).addAll(old);        //@ paint
      }
      answers[q] = blocks;                         //@ answer
    }
    return answers;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> blocksAfterOrders(const vector<int>& boxes, const vector<vector<int>>& orders) {
  vector<int> row = boxes, answers;                //@ begin
  unordered_map<int, vector<int>> places;          //@ begin
  int last = (int)row.size() - 1, blocks = 0;      //@ begin
  for (int i = 0; i <= last; i++) {                //@ begin
    places[row[i]].push_back(i);                   //@ begin
    if (i == 0 || row[i] != row[i - 1]) blocks++;  //@ begin
  }
  for (const auto& order : orders) {
    int a = order[0], b = order[1];
    if (a != b && places.count(a)) {
      vector<int> old = move(places[a]);           //@ join
      places.erase(a);                             //@ join
      for (int i : old) {                          //@ join
        if (i > 0 && row[i - 1] == b) blocks--;    //@ join
        if (i < last && row[i + 1] == b) blocks--; //@ join
      }
      vector<int>& list = places[b];               //@ paint
      for (int i : old) {                          //@ paint
        row[i] = b;                                //@ paint
        list.push_back(i);                         //@ paint
      }
    }
    answers.push_back(blocks);                     //@ answer
  }
  return answers;                                  //@ end
}
`,
      },
    },
    {
      id: 'smaller-list-moves',
      name: 'Move the smaller list and swap the names',
      time: 'O(n log n + q)', space: 'O(n + q)',
      growth: false,
      cost: 'A box only moves when its group is the smaller one, and then it is in a group at least twice as large. With 100,000 boxes that happens at most 16 times to each box. An order itself takes a few look-ups.',
      idea: [
        'For the number of blocks it does not matter whether all 30s become 50 or all 50s become 30. Both make one group of the two. Only the name in the end is different.',
        'So separate the two things. The row does not hold colours but numbers of groups, and a map says which group a colour means at the moment.',
        'For an order take both groups. If the one to be painted is the larger one, swap the two names first. Then the smaller group moves, and the name that is now free stands for an empty group.',
      ],
      right: 'After the swap the new colour means the larger group and the old colour the smaller one. The smaller one moves over, so the new colour ends up with all boxes of both, and the old one with none: just what the order says. Borders vanish exactly where a moving box meets the other group, and that is counted before anything moves. Each move at least doubles the group around a box, so after 16 moves it has 65,536 boxes or more, and no larger group is left.',
      use: 'The best way here. Use it whenever groups join and something has to be written to each member: always write to the smaller side.',
      views: { boxes: { type: 'grid', label: 'colour and group of each box' }, names: { type: 'map', label: 'colour → group' } },
      *steps({ boxes, orders }) {
        const names = new Map(), places = [], row = [], answers = [], n = boxes.length
        const group = (colour) => { if (!names.has(colour)) { names.set(colour, places.length); places.push([]) } return names.get(colour) }
        boxes.forEach((colour, i) => { row.push(group(colour)); places[row[i]].push(i) })
        let blocks = countBlocks(row)
        const colours = [...boxes], both = (list) => list.flatMap((i) => [[0, i], [1, i]])
        const grid = (tone = {}) => ({ rows: [[...colours], [...row]], top: range(0, n), left: ['colour', 'group'], tone })
        yield { at: 'begin', say: `Give each colour a group, in the order in which they come. Count the blocks once: ${blocks}. Places and groups count from 0.`, vars: { blocks }, boxes: grid(), names: { pairs: [...names] } }
        for (const [a, b] of orders) {
          const known = new Set(names.keys())
          let small = group(a), large = group(b)
          const swapped = places[small].length > places[large].length, sizes = [places[small].length, places[large].length]
          if (swapped) { [small, large] = [large, small]; names.set(a, small); names.set(b, large) }
          const moving = [...places[small]]
          yield {
            at: swapped ? ['order', 'swap'] : 'order', vars: { a, b, small, large, blocks }, boxes: grid(a === b ? {} : { now: moving.map((i) => [1, i]), pair: places[large].map((i) => [1, i]) }), names: { pairs: [...names], tone: { now: [a], pair: a === b ? [] : [b] } },
            say: a === b ? `Paint ${a} in ${a}. Both are group ${small}, so there is nothing to do.` : swapped ? `Paint ${a} in ${b}: ${boxWord(sizes[0])} against ${known.has(b) && sizes[1] ? sizes[1] : 'none'}. The larger group stays, so swap the names: ${b} means group ${large} now.` : sizes[0] ? `Paint ${a} in ${b}: ${boxWord(sizes[0])} against ${sizes[1]}. Group ${small} is not larger, so it moves.` : `Paint ${a} in ${b}: no box has colour ${a}, so group ${small} is empty.`,
          }
          let gaps = []
          if (a !== b) {
            gaps = moving.flatMap((i) => [i - 1, i + 1].filter((j) => row[j] === large))
            blocks -= gaps.length
            for (const i of range(0, n)) if (colours[i] === a) colours[i] = b
            for (const i of moving) row[i] = large
            places[large].push(...moving)
            places[small] = []
          }
          answers.push(blocks)
          if (a === b || (!moving.length && !swapped)) { yield { at: 'answer', say: `Nothing was painted. Still ${blockWord(blocks)}.`, vars: { a, b, blocks }, boxes: grid(), names: { pairs: [...names] } }; continue }
          yield {
            at: [...(moving.length ? ['join', 'paint'] : []), 'answer'], vars: { a, b, small, large, blocks }, boxes: grid({ good: both(moving), pair: gaps.filter((i) => !moving.includes(i)).flatMap((i) => [[0, i], [1, i]]) }), names: { pairs: [...names], tone: { good: [b] } },
            say: moving.length ? `${moving.length === 1 ? `Place ${moving[0]} moves` : `The places ${join(moving)} move`} to group ${large} and ${moving.length === 1 ? 'meets' : 'meet'} it ${gaps.length === 1 ? 'once' : `${gaps.length} times`}. Now there ${blocks === 1 ? 'is' : 'are'} ${blockWord(blocks)}.`.replace('meets it 0 times', 'does not touch it').replace('meet it 0 times', 'do not touch it') : `No box has to move, only the name has changed. Still ${blockWord(blocks)}.`,
          }
        }
        yield { at: 'end', say: `All orders are done. The ${answers.length === 1 ? 'answer is' : 'answers are'} ${join(answers)}.`, vars: { blocks }, boxes: grid(), names: { pairs: [...names] } }
        return answers
      },
      code: {
        python: `
def blocks_after_orders(boxes, orders):
    names, places, row, answers = {}, [], [], []   #@ begin

    def group(colour):
        if colour not in names:
            names[colour] = len(places)
            places.append([])
        return names[colour]

    for i, colour in enumerate(boxes):             #@ begin
        row.append(group(colour))                  #@ begin
        places[row[i]].append(i)                   #@ begin
    last = len(row) - 1                            #@ begin
    blocks = 1 + sum(row[i] != row[i + 1] for i in range(last))    #@ begin
    for a, b in orders:
        small, large = group(a), group(b)          #@ order
        if len(places[small]) > len(places[large]):        #@ order
            small, large = large, small            #@ swap
            names[a], names[b] = small, large      #@ swap
        if a != b:
            for i in places[small]:
                if i > 0 and row[i - 1] == large:  #@ join
                    blocks -= 1
                if i < last and row[i + 1] == large:       #@ join
                    blocks -= 1
            for i in places[small]:
                row[i] = large                     #@ paint
            places[large].extend(places[small])
            places[small] = []
        answers.append(blocks)                     #@ answer
    return answers                                 #@ end
`,
        js: `
function blocksAfterOrders(boxes, orders) {
  const names = new Map(), places = [], row = [], answers = [];    //@ begin
  const group = (colour) => {
    if (!names.has(colour)) {
      names.set(colour, places.length);
      places.push([]);
    }
    return names.get(colour);
  };
  let blocks = 0;                                  //@ begin
  for (let i = 0; i < boxes.length; i++) {         //@ begin
    row.push(group(boxes[i]));                     //@ begin
    places[row[i]].push(i);                        //@ begin
    if (i === 0 || row[i] !== row[i - 1]) blocks++;        //@ begin
  }
  for (const [a, b] of orders) {
    let small = group(a), large = group(b);        //@ order
    if (places[small].length > places[large].length) {     //@ order
      [small, large] = [large, small];             //@ swap
      names.set(a, small);                         //@ swap
      names.set(b, large);                         //@ swap
    }
    if (a !== b) {
      for (const i of places[small]) {
        if (row[i - 1] === large) blocks--;        //@ join
        if (row[i + 1] === large) blocks--;        //@ join
      }
      for (const i of places[small]) {
        row[i] = large;                            //@ paint
        places[large].push(i);                     //@ paint
      }
      places[small] = [];
    }
    answers.push(blocks);                          //@ answer
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int group(int colour, Map<Integer, Integer> names, List<List<Integer>> places) {
    Integer known = names.get(colour);
    if (known != null) return known;
    names.put(colour, places.size());
    places.add(new ArrayList<>());
    return places.size() - 1;
  }

  static int[] blocksAfterOrders(int[] boxes, int[][] orders) {
    Map<Integer, Integer> names = new HashMap<>(); //@ begin
    List<List<Integer>> places = new ArrayList<>();        //@ begin
    int last = boxes.length - 1, blocks = 0;       //@ begin
    int[] row = new int[last + 1], answers = new int[orders.length];       //@ begin
    for (int i = 0; i <= last; i++) {              //@ begin
      row[i] = group(boxes[i], names, places);     //@ begin
      places.get(row[i]).add(i);                   //@ begin
      if (i == 0 || row[i] != row[i - 1]) blocks++;        //@ begin
    }
    for (int q = 0; q < orders.length; q++) {
      int a = orders[q][0], b = orders[q][1];      //@ order
      int small = group(a, names, places), large = group(b, names, places);        //@ order
      if (places.get(small).size() > places.get(large).size()) {   //@ order
        int other = small;                         //@ swap
        small = large;                             //@ swap
        large = other;                             //@ swap
        names.put(a, small);                       //@ swap
        names.put(b, large);                       //@ swap
      }
      if (a != b) {
        for (int i : places.get(small)) {
          if (i > 0 && row[i - 1] == large) blocks--;      //@ join
          if (i < last && row[i + 1] == large) blocks--;   //@ join
        }
        for (int i : places.get(small)) {
          row[i] = large;                          //@ paint
        }
        places.get(large).addAll(places.get(small));
        places.set(small, new ArrayList<>());
      }
      answers[q] = blocks;                         //@ answer
    }
    return answers;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

vector<int> blocksAfterOrders(const vector<int>& boxes, const vector<vector<int>>& orders) {
  unordered_map<int, int> names;                   //@ begin
  vector<vector<int>> places;                      //@ begin
  vector<int> row, answers;                        //@ begin
  auto group = [&](int colour) {
    auto known = names.find(colour);
    if (known != names.end()) return known->second;
    names[colour] = places.size();
    places.emplace_back();
    return (int)places.size() - 1;
  };
  int last = (int)boxes.size() - 1, blocks = 0;    //@ begin
  for (int i = 0; i <= last; i++) {                //@ begin
    row.push_back(group(boxes[i]));                //@ begin
    places[row[i]].push_back(i);                   //@ begin
    if (i == 0 || row[i] != row[i - 1]) blocks++;  //@ begin
  }
  for (const auto& order : orders) {
    int a = order[0], b = order[1];                //@ order
    int small = group(a), large = group(b);        //@ order
    if (places[small].size() > places[large].size()) {     //@ order
      swap(small, large);                          //@ swap
      names[a] = small;                            //@ swap
      names[b] = large;                            //@ swap
    }
    if (a != b) {
      for (int i : places[small]) {
        if (i > 0 && row[i - 1] == large) blocks--;        //@ join
        if (i < last && row[i + 1] == large) blocks--;     //@ join
      }
      for (int i : places[small]) {
        row[i] = large;                            //@ paint
        places[large].push_back(i);                //@ paint
      }
      vector<int>().swap(places[small]);
    }
    answers.push_back(blocks);                     //@ answer
  }
  return answers;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that the names change places',
      js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], places = new Map(), answers = [];
  let blocks = row.filter((x, i) => i === 0 || x !== row[i - 1]).length;
  row.forEach((colour, i) => places.set(colour, [...(places.get(colour) ?? []), i]));
  for (const [a, b] of orders) {
    let small = a, large = b;
    if ((places.get(a) ?? []).length > (places.get(b) ?? []).length) [small, large] = [b, a];
    if (a !== b) {
      const moving = places.get(small) ?? [];
      for (const i of moving) {
        if (row[i - 1] === large) blocks--;
        if (row[i + 1] === large) blocks--;
      }
      for (const i of moving) row[i] = large;
      places.set(large, [...(places.get(large) ?? []), ...moving]);
      places.set(small, []);
    }
    answers.push(blocks);
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves the old name on the group',
      js: `
function blocksAfterOrders(boxes, orders) {
  const parent = new Map(), answers = [];
  const find = (colour) => {
    if (!parent.has(colour)) parent.set(colour, colour);
    let x = colour;
    while (parent.get(x) !== x) x = parent.get(x);
    return x;
  };
  for (const [a, b] of orders) {
    parent.set(find(a), find(b));
    answers.push(boxes.filter((x, i) => i === 0 || find(x) !== find(boxes[i - 1])).length);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts while it paints',
      js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], places = new Map(), answers = [];
  let blocks = row.filter((x, i) => i === 0 || x !== row[i - 1]).length;
  row.forEach((colour, i) => places.set(colour, [...(places.get(colour) ?? []), i]));
  for (const [a, b] of orders) {
    if (a !== b) {
      const old = places.get(a) ?? [];
      for (const i of old) {
        if (row[i - 1] === b) blocks--;
        if (row[i + 1] === b) blocks--;
        row[i] = b;
      }
      places.set(b, [...(places.get(b) ?? []), ...old]);
      places.set(a, []);
    }
    answers.push(blocks);
  }
  return answers;
}
`,
    },
    {
      name: 'Looks only at the right neighbour',
      js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], places = new Map(), answers = [];
  let blocks = row.filter((x, i) => i === 0 || x !== row[i - 1]).length;
  row.forEach((colour, i) => places.set(colour, [...(places.get(colour) ?? []), i]));
  for (const [a, b] of orders) {
    if (a !== b) {
      const old = places.get(a) ?? [];
      for (const i of old) if (row[i + 1] === b) blocks--;
      for (const i of old) row[i] = b;
      places.set(b, [...(places.get(b) ?? []), ...old]);
      places.set(a, []);
    }
    answers.push(blocks);
  }
  return answers;
}
`,
    },
    {
      name: 'Loses a colour painted in itself',
      js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], places = new Map(), answers = [];
  let blocks = row.filter((x, i) => i === 0 || x !== row[i - 1]).length;
  row.forEach((colour, i) => {
    if (!places.has(colour)) places.set(colour, []);
    places.get(colour).push(i);
  });
  for (const [a, b] of orders) {
    const old = places.get(a) ?? [];
    for (const i of old) {
      if (a !== b && row[i - 1] === b) blocks--;
      if (a !== b && row[i + 1] === b) blocks--;
    }
    for (const i of old) row[i] = b;
    places.set(b, (places.get(b) ?? []).concat(old));
    places.set(a, []);
    answers.push(blocks);
  }
  return answers;
}
`,
    },
    {
      name: 'Skips a colour that nobody has yet',
      js: `
function blocksAfterOrders(boxes, orders) {
  let row = [...boxes];
  const answers = [];
  for (const [a, b] of orders) {
    if (row.includes(a) && row.includes(b)) row = row.map((x) => (x === a ? b : x));
    answers.push(row.filter((x, i) => i === 0 || x !== row[i - 1]).length);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts colours instead of blocks',
      js: `
function blocksAfterOrders(boxes, orders) {
  const row = [...boxes], answers = [];
  for (const [a, b] of orders) {
    for (let i = 0; i < row.length; i++) if (row[i] === a) row[i] = b;
    answers.push(new Set(row).size);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving the small group but not the names', text: 'If 30 is painted in 50 and the 50s move to the 30s, then the group of the 30s has to be called 50 afterwards. Without this the next order with 50 finds nobody.', wrong: 'Forgets that the names change places', shows: { boxes: [6, 6, 7, 8], orders: [[6, 7], [7, 8]] } },
    { title: 'Union-find on the colours', text: 'Union-find joins the two colours for good. But after the order nobody has the old colour, and when it comes back later it is a new group of its own.', wrong: 'Leaves the old name on the group', shows: { boxes: [1, 2, 3], orders: [[1, 2], [3, 1]] } },
    { title: 'Counting and painting in one loop', text: 'Two painted neighbours were one block before, and nothing is won there. Whoever has painted the first one already takes the second for a meeting with the new colour.', wrong: 'Counts while it paints', shows: { boxes: [4, 4, 9], orders: [[4, 9]] } },
    { title: 'A colour painted in itself', text: 'With a = b the old and the new list are the same. Emptying the old one loses all places of this colour, and later orders go wrong.', wrong: 'Loses a colour painted in itself', shows: { boxes: [3, 1, 3], orders: [[3, 3], [3, 1]] } },
  ],
  questions: [
    { q: 'Why does a box move at most 16 times?', a: 'It only moves when its group is not larger than the other one. So afterwards it is in a group at least twice as large: 2, 4, 8 boxes and so on. After 16 moves that are 65,536, and another move would need 131,072 boxes.' },
    { q: 'Can I answer all orders without moving anything?', a: 'Yes, if all orders are known beforehand. Groups only ever join, so for each pair of neighbours there is one moment from which on they are equal. Union-find with the time at each link tells this moment, and then the pairs are counted by time.' },
    { q: 'Why count before painting?', a: 'Before, each neighbour in the new colour is a real border that vanishes. Later the boxes that were painted in the same order look just like these neighbours. It also works to paint first if you then only count those borders once at the start, but that is harder to get right.' },
    { q: 'Could the number of blocks ever grow?', a: 'No. An order paints all boxes of a colour, so equal neighbours stay equal. It would be different if an order painted only a part of the row.' },
    { q: 'Do the lists have to be arrays?', a: 'Linked lists do as well, and then two lists are joined in one step. But the smaller group still has to be walked through, because each of its boxes gets a new group number and may meet a neighbour.' },
  ],
  related: ['largest-group-after-each-link', 'islands-while-the-water-rises', 'drops-that-flow-together'],
}
