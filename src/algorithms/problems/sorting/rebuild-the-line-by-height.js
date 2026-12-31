const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const TALLEST = 400
// The number on each pot: how many in front are at least as tall
const numbersOf = (line) => {
  const seen = Array(TALLEST + 1).fill(0)
  return line.map((h) => { let n = 0; for (let x = h; x <= TALLEST; x++) n += seen[x]; seen[h]++; return n })
}
// The pots of a row, set down in another order
const mixed = (line, order) => { const number = numbersOf(line); return { heights: order.map((i) => line[i]), before: order.map((i) => number[i]) } }
const fits = ({ heights, before }) => {
  if (heights.length !== before.length) return 'Every pot needs a height and a number.'
  const pots = heights.map((h, i) => [h, before[i]]).sort((a, b) => b[0] - a[0] || a[1] - b[1])
  const odd = pots.find(([h, k], i) => k > i || (i && pots[i - 1][0] === h && pots[i - 1][1] === k))
  return odd ? `There is no row in which a flower of ${odd[0]} cm has ${odd[1]} in front of it that are as tall or taller.` : undefined
}

export default {
  rank: 709,
  title: 'Rebuild a line from heights and views',
  also: ['queue reconstruction by height', 'rebuild a queue from heights and counts', 'reconstruct a line of people', 'height and number of taller in front'],
  level: 'medium',
  tags: ['sorting', 'greedy', 'segment tree'],
  topics: ['sorting', 'segment-trees'],
  about: 'Everyone knows a height and how many in front are at least as tall. Put the whole line together again from that.',

  task: [
    'A gardener had a row of sunflowers in pots. Before a storm she wrote a number on every pot: how many flowers in front of it were at least as tall. Then she carried the pots inside, and there they stand in no order.',
    'You get two lists. Pot `i` has a flower of `heights[i]` centimetres and the number `before[i]`. Return the heights as they stood in the row, from front to back. There is exactly one such row.',
  ],
  call: {
    name: 'rebuildRow',
    takes: {
      heights: { type: 'int[]', label: 'Heights', min: 10, max: TALLEST, least: 1, upTo: 20000, most: 8 },
      before: { type: 'int[]', label: 'Numbers', min: 0, max: 19999, least: 1, upTo: 20000, most: 8 },
    },
    gives: 'int[]',
    valid: fits,
  },
  examples: [
    { in: { heights: [70, 40, 90, 80, 50, 70, 60, 90], before: [3, 2, 1, 2, 0, 1, 3, 0] }, out: [50, 90, 40, 70, 90, 60, 70, 80], why: 'Check the 40: in front of it stand 50 and 90, both at least as tall, and its number is 2. The 80 at the end has 2 as well, because only the two 90 count.' },
    { in: { heights: [55, 30, 55], before: [0, 1, 1] }, out: [55, 30, 55], why: 'Only one 55 has the number 0, so it is in front. If the other 55 came second, the 30 would have two taller flowers in front.' },
    { in: { heights: [20, 45, 35], before: [0, 0, 0] }, out: [20, 35, 45], why: 'Nobody has a flower of the same height or a taller one in front, so the row rises.' },
  ],
  limits: [
    { is: '1 to 20,000 pots', so: 'Trying all orders is hopeless, already 12 pots have 479 million of them.' },
    { is: 'Heights from 10 to 400', so: 'So in a long row many flowers are equally tall, and equal ones count too.' },
    { is: 'The numbers fit to a row', so: 'You need not test whether there is an answer.', met: ({ heights }) => heights.length > 0 },
  ],
  hints: [
    'Which pots does a small flower change? Put a flower of 30 cm into a row of taller ones and look at their numbers.',
    'The number of a pot counts only flowers that are at least as tall. If all of those stand in the row already, you know the place of this pot exactly.',
    'So bring the pots into an order first, by height. Think about equal heights as well: which of two 70 has to be handled first?',
  ],
  asks: {
    views: { pots: { type: 'grid', label: 'pots: height above, number below' }, row: { type: 'row', label: 'the row, its front on the left', bars: true, index: false }, number: { type: 'row', label: 'as tall or taller in front', index: false } },
    *steps({ heights, before }) {
      const pots = (tone = {}) => ({ rows: [heights, before], tone }), draw = (say, line, tone = {}, pot = {}) => ({ say, vars: {}, pots: pots(pot), row: { cells: line, tone }, number: { cells: numbersOf(line), tone: { now: tone.now ?? [] } } })
      const line = [50, 90, 40, 70, 90, 60, 70, 80]
      yield draw('Eight pots are left over from a row of sunflowers. Each has a height and a number.', [])
      yield draw('The number counts who stood in front and was at least as tall. In this small row 70 has one such flower in front, the 90.', [90, 40, 70], { now: [2], pair: [0] })
      yield draw('The 40 stands in front of the 70 too, but it is smaller. It does not count.', [90, 40, 70], { now: [2], bad: [1] })
      yield draw('Equally tall flowers do count: the second 70 gets a 1.', [70, 70], { now: [1], pair: [0] })
      yield draw('Wanted is the one row in which every pot has exactly its number. This is it.', line, { good: range(0, 8) })
      yield draw('For example the 80 at the end: only the two 90 are as tall or taller, and its number is 2.', line, { now: [7], pair: [1, 4] }, { now: [[0, 3], [1, 3]] })
    },
  },
  cases: [
    { name: 'One pot', in: { heights: [10], before: [0] } },
    { name: 'All equally tall', in: mixed([60, 60, 60, 60, 60], [3, 0, 4, 1, 2]) },
    { name: 'The row falls', in: mixed([90, 80, 60, 50, 20], [2, 4, 0, 3, 1]) },
    { name: 'The row rises', in: mixed([20, 30, 40, 70, 80], [4, 1, 3, 0, 2]) },
    { name: 'Two equal ones in front of a tall one', in: mixed([90, 70, 70, 90], [2, 3, 1, 0]) },
    { name: 'The smallest stands last', in: mixed([50, 80, 80, 50, 60, 20], [5, 3, 0, 4, 2, 1]) },
    { name: 'Smallest and largest height', in: mixed([400, 10, 399, 400, 10, 11], [1, 5, 2, 0, 4, 3]) },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 8)) {
    const tall = r.pick([3, 6, 9]), line = Array.from({ length: n }, () => (n > 8 ? r.int(10, TALLEST) : 10 * r.int(1, tall)))
    return mixed(line, r.shuffle(range(0, n)))
  },
  worst: (n) => mixed(range(0, n).map((i) => 10 + Math.floor((i * (TALLEST - 10)) / n)), range(0, n).reverse()),

  approaches: [
    {
      id: 'from-the-front',
      name: 'Ask who can stand next, from the front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For every place two walks through all pots: one to find the next flower, one to lower the numbers.',
      idea: [
        'Fill the row from the front. The next flower must not wait for anybody, so its number has to be 0. If several have a 0, the smallest of them comes first.',
        'Once a flower stands, it is in front of all that are left. Everybody who is not taller than it has one less to wait for, so those numbers go down by one.',
      ],
      right: 'At every moment a number says how many tall flowers are still missing in front of that pot. So whoever comes next must have a 0. Suppose two pots have a 0 and the taller one went first. Then the smaller one would get a taller flower in front and could not have a 0. So it has to be the smallest, and there is never a choice.',
      use: 'For short rows, and because it is the way people solve it with real pots.',
      views: { pots: { type: 'grid', label: 'pots: height above, missing below' }, row: { type: 'row', label: 'the row, its front on the left', bars: true, index: false } },
      *steps({ heights, before }) {
        const open = [...before], row = [], n = heights.length, placed = [], ids = []
        const pots = (tone = {}) => ({ rows: [heights, open.map((k, i) => (placed.includes(i) ? '' : k))], tone: Object.fromEntries(Object.entries({ gone: placed, ...tone }).map(([t, list]) => [t, list.flatMap((i) => [[0, i], [1, i]])])) })
        yield { at: 'begin', say: `The row is empty. Below each height stands how many tall flowers are missing in front of it.`, vars: {}, pots: pots(), row: { cells: row, ids } }
        while (row.length < n) {
          const zero = range(0, n).filter((i) => open[i] === 0 && !placed.includes(i)), next = zero.reduce((a, i) => (heights[i] < heights[a] ? i : a)), h = heights[next], others = zero.filter((i) => i !== next)
          yield { at: 'search', say: others.length ? `${words(zero.map((i) => heights[i]).sort((a, b) => a - b))} have a 0. The ${others.length > 1 ? 'smallest' : 'smaller one'} must come first, or a taller one would stand in front of it. So it is ${h}.` : `Only the ${h} has a 0, so it comes next.`, vars: { 'heights[pot]': h }, pots: pots({ pair: others, now: [next] }), row: { cells: row, ids } }
          placed.push(next)
          row.push(h); ids.push(`p${next}`)
          const lower = range(0, n).filter((i) => !placed.includes(i) && heights[i] <= h)
          for (const i of lower) open[i]--
          yield { at: lower.length ? ['put', 'lower'] : 'put', say: lower.length ? `${h} stands. ${lower.length === n - placed.length ? (lower.length === 1 ? 'The last one left is' : 'All that are left are') : `${words(lower.map((i) => heights[i]))} ${lower.length === 1 ? 'is' : 'are'}`} not taller, so ${lower.length === 1 ? 'it has' : 'they have'} one less to wait for.` : placed.length === n ? `${h} stands, and no pot is left.` : `${h} stands. All others are taller, so their numbers do not count it.`, vars: { 'heights[pot]': h }, pots: pots({ good: lower }), row: { cells: row, ids, tone: { good: [row.length - 1] } } }
        }
        yield { at: 'end', say: 'The row is complete, from front to back.', vars: {}, pots: pots(), row: { cells: row, ids, tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
def rebuild_row(heights, before):
    missing, row = list(before), []                #@ begin
    pots = range(len(heights))
    while len(row) < len(heights):
        free = [i for i in pots if missing[i] == 0]   #@ search
        pot = min(free, key=lambda i: heights[i])   #@ search
        row.append(heights[pot])                 #@ put
        missing[pot] = -1
        for i in pots:
            if missing[i] > 0 and heights[i] <= heights[pot]:
                missing[i] -= 1                    #@ lower
    return row                                   #@ end
`,
        js: `
function rebuildRow(heights, before) {
  const missing = [...before], row = [], n = heights.length;   //@ begin
  while (row.length < n) {
    let pot = -1;
    for (let i = 0; i < n; i++) {
      if (missing[i] !== 0) continue;               //@ search
      if (pot < 0 || heights[i] < heights[pot]) pot = i;   //@ search
    }
    row.push(heights[pot]);                     //@ put
    missing[pot] = -1;
    for (let i = 0; i < n; i++) {
      if (missing[i] > 0 && heights[i] <= heights[pot]) missing[i]--;   //@ lower
    }
  }
  return row;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] rebuildRow(int[] heights, int[] before) {
    int n = heights.length;
    int[] missing = before.clone(), row = new int[n];   //@ begin
    for (int place = 0; place < n; place++) {
      int pot = -1;
      for (int i = 0; i < n; i++) {
        if (missing[i] != 0) continue;              //@ search
        if (pot < 0 || heights[i] < heights[pot]) pot = i;   //@ search
      }
      row[place] = heights[pot];                //@ put
      missing[pot] = -1;
      for (int i = 0; i < n; i++) {
        if (missing[i] > 0 && heights[i] <= heights[pot]) missing[i]--;   //@ lower
      }
    }
    return row;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> rebuildRow(const vector<int>& heights, vector<int> missing) {
  vector<int> row;                               //@ begin
  int n = heights.size();
  while ((int)row.size() < n) {
    int pot = -1;
    for (int i = 0; i < n; i++) {
      if (missing[i] != 0) continue;                //@ search
      if (pot < 0 || heights[i] < heights[pot]) pot = i;   //@ search
    }
    row.push_back(heights[pot]);                //@ put
    missing[pot] = -1;
    for (int i = 0; i < n; i++) {
      if (missing[i] > 0 && heights[i] <= heights[pot]) missing[i]--;   //@ lower
    }
  }
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'tallest-first',
      name: 'Tallest first, push the smaller ones in',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One sort, then n times pushing a value into a list. Each push moves what stands behind it, up to n entries. Moving is quick work for a computer, so 20,000 pots take a moment only.',
      idea: [
        'Sort the pots by height, the tallest first. Then set them down one after the other. When a pot is on its turn, everybody in the row is at least as tall as it. So its number is its place: with a 2 it goes behind the first two.',
        'Whoever comes later is not taller and pushes in somewhere. That does not disturb the others: a smaller flower does not count for them. Of two equally tall ones the smaller number goes first.',
      ],
      right: 'When a pot is set down, all flowers that count for it are in the row: the taller ones, and the equal ones in front of it, since those have smaller numbers. So behind exactly `number` flowers its count is right. Later pots are smaller, or equal with a larger number and so further back. Neither can change the count of a pot that stands. So at the end every number is right.',
      use: 'The usual answer. It is short, and up to some ten thousand pots the pushing costs hardly anything.',
      views: { pots: { type: 'grid', label: 'pots, tallest first: height and number' }, row: { type: 'row', label: 'the row, its front on the left', bars: true, index: false }, number: { type: 'row', label: 'as tall or taller in front, counted anew', index: false } },
      *steps({ heights, before }) {
        const order = range(0, heights.length).sort((a, b) => heights[b] - heights[a] || before[a] - before[b]), sorted = [order.map((i) => heights[i]), order.map((i) => before[i])], row = [], ids = [], n = order.length
        const both = (j) => [[0, j], [1, j]], draw = (at, say, vars, j, tone) => ({ at, say, vars, pots: { rows: sorted, tone: { gone: range(0, j).flatMap(both), ...(j < n && { now: both(j) }) } }, row: { cells: row, ids, tone }, number: { cells: numbersOf(row), ids, tone } })
        yield { ...draw('order', n > 1 ? 'Sort the pots: the tallest first, and of equal ones the smaller number first. The row is still empty.' : 'One pot alone needs no sorting.', {}, n, {}), pots: { rows: sorted } }
        for (const [j, i] of order.entries()) {
          const h = heights[i], k = before[i], moved = row.length - k
          row.splice(k, 0, h); ids.splice(k, 0, `p${i}`)
          yield draw('insert', !j ? `The tallest one, ${h}, stands alone at first.` : `All in the row are as tall as ${h} or taller. Its number is ${k}, so ${k ? `it goes behind the first ${k === 1 ? 'one' : k}` : 'it goes to the very front'}. ${moved ? 'The numbers of the others stay.' : ''}`.trim(), { height: h, number: k }, j, { now: [k], ...(moved && { kept: range(k + 1, row.length) }) })
        }
        yield draw('end', 'Every pot stands behind as many as its number says. Pushing in smaller flowers changed no other number.', {}, n, { good: range(0, n) })
        return row
      },
      code: {
        python: `
def rebuild_row(heights, before):
    pots = sorted(zip(heights, before), key=lambda pot: (-pot[0], pot[1]))   #@ order
    row = []
    for height, number in pots:
        row.insert(number, height)               #@ insert
    return row                                   #@ end
`,
        js: `
function rebuildRow(heights, before) {
  const pots = heights.map((height, i) => [height, before[i]]);
  pots.sort((a, b) => b[0] - a[0] || a[1] - b[1]);   //@ order
  const row = [];
  for (const [height, number] of pots) {
    row.splice(number, 0, height);               //@ insert
  }
  return row;                                    //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] rebuildRow(int[] heights, int[] before) {
    int[][] pots = new int[heights.length][];
    for (int i = 0; i < pots.length; i++) pots[i] = new int[] {heights[i], before[i]};
    Arrays.sort(pots, (a, b) -> a[0] != b[0] ? b[0] - a[0] : a[1] - b[1]);   //@ order
    List<Integer> row = new ArrayList<>();
    for (int[] pot : pots) {
      row.add(pot[1], pot[0]);                   //@ insert
    }
    return row.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> rebuildRow(const vector<int>& heights, const vector<int>& before) {
  vector<pair<int, int>> pots;
  for (size_t i = 0; i < heights.size(); i++) pots.push_back({-heights[i], before[i]});
  sort(pots.begin(), pots.end());                //@ order
  vector<int> row;
  for (auto [height, number] : pots) {
    row.insert(row.begin() + number, -height);   //@ insert
  }
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'smallest-first',
      name: 'Smallest first, into the right free place',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort and one tree over the places. For 20,000 pots each search goes down 15 levels, and nothing has to be moved.',
      idea: [
        'Mark all n places as free and go through the same order backwards: the smallest first. Everybody who is not placed yet is at least as tall. So all flowers that count for this pot will still come, and each of them needs a free place in front of it.',
        'With the number 2 a pot therefore leaves two free places and takes the third. To find it quickly, a tree keeps the number of free places in every half, quarter and so on. If the left part has enough, go left. Otherwise skip all of it and go right.',
      ],
      right: 'Take a pot with number k when it is on its turn. The pots that stand already are smaller, or equal with a larger number and so further back. None of them counts for it. All that count are still to come, and each will take a free place. So exactly k free places have to lie in front of it, which fixes the place. The tree finds it, because it always knows how many free places a skipped part holds.',
      use: 'For very long rows, or when each pot has to be told its final place at once and may not move again.',
      views: { row: { type: 'row', label: 'the row with its free places' }, free: { type: 'tree', label: 'free places in each part' } },
      *steps({ heights, before }) {
        const n = heights.length, order = range(0, n).sort((a, b) => heights[a] - heights[b] || before[b] - before[a]), row = Array(n).fill('')
        let size = 1
        while (size < n) size *= 2
        const free = Array(2 * size).fill(0)
        for (let i = 0; i < n; i++) free[size + i] = 1
        for (let v = size - 1; v > 0; v--) free[v] = free[2 * v] + free[2 * v + 1]
        const kids = range(1, 2 * size).map((v) => (v < size ? [2 * v - 1, 2 * v] : [])), draw = (at, say, vars, tone, nodes = {}) => ({ at, say, vars, row: { cells: row, tone }, free: { cells: free.slice(1), kids, tone: Object.fromEntries(Object.entries(nodes).map(([t, list]) => [t, list.map((v) => v - 1)])) } })
        const stand = () => range(0, n).filter((p) => row[p] !== '')
        yield draw(['order', 'tree'], `Sort the smallest first, of equal ones the larger number first. ${n === 1 ? 'The only place is free.' : `All ${n} places are free, and each circle counts the free places below it.`}`, {}, {})
        for (const pot of order) {
          const h = heights[pot], k = before[pot], path = [1], skipped = [], told = []
          let left = k, v = 1
          while (v < size) {
            const many = free[2 * v]
            if (many <= left) { skipped.push(2 * v); left -= many; told.push(many ? `${many} free on the left: skip ${many === 1 ? 'it' : 'them'}, ${left} to go.` : 'None free on the left: go right.'); v = 2 * v + 1 } else { told.push(`${many} free on the left, more than ${left}: go there.`); v *= 2 }
            path.push(v)
          }
          yield draw(skipped.length ? ['down', 'skip'] : 'down', [`${h} leaves ${k === 0 ? 'no free place' : k === 1 ? 'one free place' : `${k} free places`} in front.`, ...told].join(' '), { height: h, number: k }, { kept: stand(), now: [v - size] }, { gone: skipped.filter((s) => s < 2 * size), pair: path.slice(0, -1), now: [v] })
          for (const u of path) free[u]--
          row[v - size] = h
          yield draw(['put', 'less'], `${h} takes place ${v - size} for good. ${path.length > 1 ? 'Every circle on the way has one free place less.' : 'No place is free any more.'}`, { height: h, number: k }, { kept: stand().filter((p) => p !== v - size), good: [v - size] }, { good: path })
        }
        yield draw('end', 'No place is free any more. Nobody had to move a second time.', {}, { good: range(0, n) })
        return row
      },
      code: {
        python: `
def rebuild_row(heights, before):
    n, size = len(heights), 1
    order = sorted(range(n), key=lambda i: (heights[i], -before[i]))   #@ order
    while size < n:
        size *= 2
    free = [0] * size + [1] * n + [0] * (size - n)
    for node in range(size - 1, 0, -1):
        free[node] = free[2 * node] + free[2 * node + 1]   #@ tree
    row = [0] * n
    for pot in order:
        node, left = 1, before[pot]
        while node < size:
            free[node] -= 1                      #@ less
            node *= 2
            if free[node] <= left:               #@ down
                left -= free[node]               #@ skip
                node += 1                        #@ skip
        free[node] = 0
        row[node - size] = heights[pot]          #@ put
    return row                                   #@ end
`,
        js: `
function rebuildRow(heights, before) {
  const n = heights.length, order = heights.map((_, i) => i);
  const later = (a, b) => heights[a] - heights[b] || before[b] - before[a];
  order.sort(later);                             //@ order
  let size = 1;
  while (size < n) size *= 2;
  const free = Array(2 * size).fill(0).fill(1, size, size + n);
  for (let node = size - 1; node > 0; node--) {
    free[node] = free[2 * node] + free[2 * node + 1];   //@ tree
  }
  const row = Array(n);
  for (const pot of order) {
    let node = 1, left = before[pot];
    while (node < size) {
      free[node]--;                              //@ less
      node *= 2;
      if (free[node] <= left) {                  //@ down
        left -= free[node];                      //@ skip
        node++;                                  //@ skip
      }
    }
    free[node] = 0;
    row[node - size] = heights[pot];             //@ put
  }
  return row;                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] rebuildRow(int[] heights, int[] before) {
    int n = heights.length, size = 1;
    while (size < n) size *= 2;
    Integer[] order = new Integer[n];
    int[] free = new int[2 * size], row = new int[n];
    for (int i = 0; i < n; i++) {
      order[i] = i;
      free[size + i] = 1;
    }
    Arrays.sort(order, (a, b) -> heights[a] != heights[b]   //@ order
        ? heights[a] - heights[b] : before[b] - before[a]);
    for (int node = size - 1; node > 0; node--) {
      free[node] = free[2 * node] + free[2 * node + 1];   //@ tree
    }
    for (int pot : order) {
      int node = 1, left = before[pot];
      while (node < size) {
        free[node]--;                            //@ less
        node *= 2;
        if (free[node] <= left) {                //@ down
          left -= free[node];                    //@ skip
          node++;                                //@ skip
        }
      }
      free[node] = 0;
      row[node - size] = heights[pot];           //@ put
    }
    return row;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> rebuildRow(const vector<int>& heights, const vector<int>& before) {
  int n = heights.size(), size = 1;
  while (size < n) size *= 2;
  vector<pair<int, int>> pots;
  vector<int> free(2 * size), row(n);
  for (int i = 0; i < n; i++) {
    pots.push_back({heights[i], -before[i]});
    free[size + i] = 1;
  }
  sort(pots.begin(), pots.end());                //@ order
  for (int node = size - 1; node > 0; node--) {
    free[node] = free[2 * node] + free[2 * node + 1];   //@ tree
  }
  for (auto [height, number] : pots) {
    int node = 1, left = -number;
    while (node < size) {
      free[node]--;                              //@ less
      node *= 2;
      if (free[node] <= left) {                  //@ down
        left -= free[node];                      //@ skip
        node++;                                  //@ skip
      }
    }
    free[node] = 0;
    row[node - size] = height;                   //@ put
  }
  return row;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts the pots by their numbers',
      js: `
function rebuildRow(heights, before) {
  const pots = heights.map((h, i) => [h, before[i]]);
  return pots.sort((a, b) => a[1] - b[1] || a[0] - b[0]).map((pot) => pot[0]);
}
`,
    },
    {
      name: 'Sorts by height only and leaves equal ones as they come',
      js: `
function rebuildRow(heights, before) {
  const pots = heights.map((h, i) => [h, before[i]]), row = [];
  pots.sort((a, b) => b[0] - a[0]);
  for (const [h, k] of pots) row.splice(k, 0, h);
  return row;
}
`,
    },
    {
      name: 'Pushes the smallest in first',
      js: `
function rebuildRow(heights, before) {
  const pots = heights.map((h, i) => [h, before[i]]), row = [];
  pots.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [h, k] of pots) row.splice(k, 0, h);
  return row;
}
`,
    },
    {
      name: 'Takes the tallest of those that wait for nobody',
      js: `
function rebuildRow(heights, before) {
  const open = [...before], row = [], n = heights.length;
  while (row.length < n) {
    let next = -1;
    for (let i = 0; i < n; i++) if (open[i] <= 0 && open[i] > -9e8 && (next < 0 || heights[i] > heights[next])) next = i;
    if (next < 0) break;
    row.push(heights[next]);
    for (let i = 0; i < n; i++) if (heights[i] <= heights[next]) open[i]--;
    open[next] = -1e9;
  }
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the number as a place', text: 'A number is not a place, because smaller flowers in front are not counted. In 90, 80, 20, 90 the last one has only a 1, and the 20 in front of it has a 2. Number and place agree only while all smaller flowers are missing.', wrong: 'Sorts the pots by their numbers', shows: { heights: [90, 80, 20, 90], before: [0, 1, 2, 1] } },
    { title: 'Forgetting equal heights in the sort', text: 'Of two equal flowers the one with the smaller number stands in front, and it counts for the other. If it is pushed in later, it moves the other one a place too far back.', wrong: 'Sorts by height only and leaves equal ones as they come', shows: { heights: [70, 90, 70, 90], before: [2, 1, 1, 0] } },
    { title: 'Pushing in the smallest first', text: 'Then taller flowers still come, push in front of it and make its number wrong. With the smallest first you have to leave places free, not to push in.', wrong: 'Pushes the smallest in first', shows: { heights: [30, 60, 50], before: [2, 0, 1] } },
    { title: 'Taking any pot with a 0', text: 'Several pots may wait for nobody. Only the smallest of them can stand next, because every other one is taller and would have to be counted by it.', wrong: 'Takes the tallest of those that wait for nobody', shows: { heights: [40, 80], before: [0, 0] } },
  ],
  questions: [
    { q: 'Why does a smaller flower not disturb the others?', a: 'The number on a pot counts flowers that are at least as tall as its own. A smaller one is not among them, wherever it stands. So it may push in at any place, and all numbers behind it stay right.' },
    { q: 'Is there always exactly one row?', a: 'If the numbers were taken from a real row, yes. Tallest first, every step has only one place that fits. With numbers somebody made up there may be none, for example when the tallest flower has a 1.' },
    { q: 'Why does the order turn round in the last solution?', a: 'Pushing in needs all that count to be there already, so the tallest come first. Leaving free places needs all that count to be still missing, so the smallest come first. It is the same order, read from the other end.' },
    { q: 'What if the number counts smaller flowers in front?', a: 'Turn everything round. Set the smallest down first and push the taller ones in at their number, because a taller flower does not disturb a count of smaller ones.' },
    { q: 'Do I need the tree for 20,000 pots?', a: 'No. Pushing into a list moves a block of memory, and up to that size this is quick. With a million pots the moves would add up to hundreds of billions, and the tree needs 20 steps for each pot.' },
  ],
  related: ['sort-records-by-two-keys', 'smaller-numbers-to-the-right', 'count-the-inversions'],
}
