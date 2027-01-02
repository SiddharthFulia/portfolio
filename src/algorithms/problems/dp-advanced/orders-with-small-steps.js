const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const MOD = 1000000007
const wayOf = (order) => add(order.slice(1).map((h, i) => Math.abs(h - order[i])))
const sumOf = (order) => order.slice(1).map((h, i) => Math.abs(h - order[i])).join(' + ')
const ordersOf = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => ordersOf([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest])))
// The pieces of a route when only its lowest shelves are placed
const piecesOf = (order, upTo) => order.reduce((list, h, i) => { if (h > upTo) return list; if (i && order[i - 1] <= upTo) list.at(-1).push(h); else list.push([h]); return list }, [])
const looseOf = (order, upTo) => 2 * piecesOf(order, upTo).length - (order[0] <= upTo) - (order.at(-1) <= upTo)
// The route that is shown as an example: one that fits, with as many pieces at a time as possible
const exampleOf = (heights, limit) => { const fit = ordersOf(heights).filter((o) => wayOf(o) <= limit), most = (o) => Math.max(...heights.map((h) => piecesOf(o, h).length)); return fit.sort((a, b) => most(b) - most(a) || (looseOf(b, Math.min(...heights)) - looseOf(a, Math.min(...heights))))[0] ?? [...heights].sort((a, b) => a - b) }
const ROUTES = { type: 'grid', label: 'routes, and the centimetres at the end' }
const routes = (list, limit) => ({ rows: list.map((o) => [...o, wayOf(o)]), tone: { good: list.flatMap((o, r) => (wayOf(o) <= limit ? [[r, o.length]] : [])), bad: list.flatMap((o, r) => (wayOf(o) > limit ? [[r, o.length]] : [])) } })
const someHeights = (r, n, top) => { const all = range(0, top + 1); for (let i = 0; i < n; i++) { const j = r.int(i, top); [all[i], all[j]] = [all[j], all[i]] } return all.slice(0, n) }
const factorial = (n) => { let all = 1n; for (let i = 2; i <= n; i++) all = (all * BigInt(i)) % BigInt(MOD); return Number(all) }

export default {
  rank: 21024,
  title: 'Orders with small steps',
  known: ['connected components DP'],
  also: ['permutations with a small sum of neighbouring differences', 'insert in sorted order and keep open groups', 'open and close trick'],
  level: 'very hard',
  sections: ['sorting', 'dp-sequences'],
  parts: { 'dp-advanced': 'counting-permutations', sorting: 'sorted-neighbours', 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'sorting', 'counting', 'remainders'],
  topics: [],
  about: 'A robot arm takes one box from every shelf. In how many orders does it get by with the way its battery allows?',

  task: [
    'A robot arm runs up and down a rail beside some shelves. `heights` tells how high each shelf is, in centimetres, and no two are equally high. The arm has to take one box from every shelf, in any order. It starts where it takes the first box and stops where it takes the last one.',
    'Between two boxes it moves straight up or down, and with the charge that is left it can move `limit` centimetres in all. Return in how many orders it can take the boxes. The number can get huge, so return the remainder that is left when it is divided by 1,000,000,007.',
  ],
  call: {
    name: 'countOrders',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the shelves', min: 0, max: 1000, least: 1, upTo: 100, most: 5 },
      limit: { type: 'int', label: 'Centimetres in all', min: 0, max: 500, most: 14 },
    },
    gives: 'int',
    valid: ({ heights }) => (new Set(heights).size === heights.length ? undefined : 'No two shelves may be equally high.'),
  },
  examples: [
    { in: { heights: [4, 1, 5, 2], limit: 6 }, out: 8, why: 'Going only up or only down takes 4 cm. Four orders take 5 cm, such as 5, 4, 1, 2. Two take 6 cm: 2, 1, 5, 4 and the same backwards.' },
    { in: { heights: [3, 9, 7], limit: 9 }, out: 4, why: '3, 7, 9 and 9, 7, 3 take 6 cm. 3, 9, 7 and 7, 9, 3 take 8. The other two begin or end with 9 or 7 and take 10.' },
    { in: { heights: [12, 2], limit: 9 }, out: 0, why: 'The two shelves are 10 cm apart, and that is too far in both directions.' },
    { in: { heights: [6], limit: 0 }, out: 1, why: 'With one shelf the arm does not move at all.' },
  ],
  limits: [
    { is: '1 to 100 shelves', so: '100 shelves have more orders than there are atoms in the universe, and 2¹⁰⁰ sets of them. So the table may know nothing about which shelves have been visited.' },
    { is: 'Heights from 0 to 1,000', so: 'The shelves are not sorted, and no height comes twice.', met: ({ heights }) => heights.includes(0) && heights.includes(1000) },
    { is: 'Up to 500 centimetres in all', so: 'That is few enough for a table with a column for every centimetre.' },
  ],
  hints: [
    'Following the route from box to box means remembering who was there and where the arm is. Try something else: put the shelves into the route from the lowest to the highest, each at some place, not at the end.',
    'After a few shelves the route consists of loose pieces. Everything that is still to come is higher than all of them. What does that say about the two neighbours that a loose end will get one day?',
    'Go up from one shelf height to the next one: each loose end will have to be left in this direction, so each costs the gap once. Then it is enough to know how many pieces there are, how many ends of the whole route are fixed, and what has been paid.',
  ],
  asks: {
    views: { routes: ROUTES },
    *steps({ heights, limit }) {
      const sorted = [...heights].sort((a, b) => a - b), other = [2, 1, 5, 4], far = [1, 4, 2, 5], show = (list) => routes(list, limit)
      yield { say: `Shelves at ${spoken(sorted)} cm, in any order. The arm may move ${limit} cm in all.`, routes: { rows: [[...heights, '']] } }
      yield { say: `From the bottom to the top: ${sumOf(sorted)} = ${wayOf(sorted)} cm. That fits.`, routes: show([sorted]) }
      yield { say: `${other.join(', ')}: ${sumOf(other)} = ${wayOf(other)}. Down counts like up. It just fits.`, routes: show([sorted, other]) }
      yield { say: `${far.join(', ')}: ${sumOf(far)} = ${wayOf(far)}. Too far, this order does not count.`, routes: show([sorted, other, far]) }
      const fit = ordersOf(sorted).filter((o) => wayOf(o) <= limit)
      yield { say: `Every order can also be taken backwards, and that is another one. ${fit.length} of ${ordersOf(sorted).length} orders fit. Return ${fit.length}.`, routes: show(fit) }
    },
  },
  hidden: [
    { name: 'One shelf at the very top', in: { heights: [1000], limit: 500 }, breaks: 'A single shelf is the beginning and the end at the same time. A count that wants two fixed ends finds no order here.' },
    { name: 'Two shelves, just enough', in: { heights: [8, 3], limit: 5 }, breaks: 'Counting the way back to the first box. The arm stops at the last one, so 5 cm are enough.', catches: ['Pays for the way back to the first box', 'Counts an order and its reverse only once'] },
    { name: 'Two shelves, one centimetre short', in: { heights: [3, 8], limit: 4 }, breaks: 'Comparing with < or ≤ at the wrong place. 5 cm are needed, and only 4 are there.' },
    { name: 'Five shelves, no limit', in: { heights: [3, 1, 5, 2, 4], limit: 30 }, breaks: 'Joining two pieces without choosing which ones. With three pieces there are two neighbouring pairs, and all 120 orders are only found with that.', catches: ['Joins two pieces in one way only', 'Counts only what uses up the limit'] },
    { name: 'Only straight up or down', in: { heights: [10, 2, 7, 4, 15], limit: 13 }, breaks: 'Looking only at where the arm begins and ends. Every detour in between is too much here.', catches: ['Looks only at the first and the last shelf', 'Pays for the way back to the first box'] },
    { name: 'Two groups far apart', in: { heights: [101, 3, 102, 1, 2, 100], limit: 106 }, breaks: 'A gap that is not multiplied by the number of loose ends. Crossing the gap of 97 cm more than once is not possible.', catches: ['Looks only at the first and the last shelf', 'Pays for the way back to the first box', 'Counts an order and its reverse only once'] },
    { name: 'Seven shelves, half the orders', in: { heights: [6, 0, 9, 4, 13, 1, 11], limit: 34 }, breaks: 'A small slip in one of the five ways to place a shelf. Here all of them are needed.', catches: ['Joins two pieces in one way only', 'Counts only what uses up the limit', 'Looks only at the first and the last shelf'] },
    { name: 'Thirteen shelves, any order', size: 13, make: (r, n) => ({ heights: r.shuffle(range(1, Math.min(13, n) + 1)), limit: 85 }), want: ({ heights }) => factorial(heights.length), breaks: 'Trying the orders one after the other. There are 6 billion, and all of them fit.', catches: ['try-every-order', 'Joins two pieces in one way only', 'Counts only what uses up the limit'], near: ['who-has-been-visited: python'] },
    { name: 'Twenty-five shelves, any order', size: 25, make: (r, n) => ({ heights: r.shuffle(range(1, Math.min(25, n) + 1)), limit: 500 }), want: ({ heights }) => factorial(heights.length), breaks: 'A table with a row for each set of shelves. 33 million sets, 25 last shelves for each and 500 centimetres fit into no memory.', catches: ['try-every-order', 'who-has-been-visited', 'Joins two pieces in one way only'] },
    { name: 'Most shelves, one above the other', size: 100, make: (r, n) => ({ heights: r.shuffle(range(0, n)), limit: 500 }), breaks: 'The sets again, in the case with the most pieces at a time: the gaps are as small as they can be.', catches: ['try-every-order', 'who-has-been-visited'] },
    { name: 'Most shelves, by chance', size: 100, make: 'random', breaks: 'Any table over the shelves that have been visited, and sums that go beyond 32 bits before the remainder is taken.', catches: ['try-every-order', 'who-has-been-visited'] },
    { name: 'Most shelves, not a centimetre to spare', size: 100, make: (r, n) => ({ heights: r.shuffle(range(0, n).map((i) => 5 * i + (i === n - 1 ? 5 : 0))), limit: Math.min(500, 5 * n) }), want: () => 2, breaks: 'A route that turns round at a loose end and gets it for nothing. Only straight up and straight down are left.', catches: ['who-has-been-visited', 'Pays for the way back to the first box'], near: ['try-every-order'] },
    { name: 'The highest shelf is out of reach', size: 100, make: (r, n) => ({ heights: r.shuffle([...range(0, n - 1), 1000]), limit: 500 }), want: () => 0, breaks: 'A cost that is larger than the table is wide. Going up to 1,000 cm takes more than is there.', catches: ['who-has-been-visited', 'Looks only at the first and the last shelf'], near: ['try-every-order'] },
  ],
  random: (r, n) => (n ? { heights: someHeights(r, Math.min(100, n), Math.min(1000, 4 * n)), limit: 500 } : { heights: someHeights(r, r.int(1, 5), r.pick([5, 7, 9])), limit: r.int(0, 14) }),
  worst: (n) => ({ heights: range(0, Math.min(100, n)).map((i) => (i * 37) % 101), limit: 500 }),

  approaches: [
    {
      id: 'try-every-order',
      name: 'Try every order',
      time: 'O(n!)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of shelves. 8 of them have 40,320 orders, 12 already 479 million. Stopping as soon as the way gets too long helps only when the limit is small.',
      idea: [
        'Build the route box by box. Keep the last shelf, the way so far and the shelves that have been visited. Then go on to each shelf that is still missing, and come back to try the next one.',
        'If the way gets longer than the limit, leave this beginning alone: it can only get longer. When all shelves have been visited, one order is found.',
      ],
      right: 'For each place in the order every shelf that is left is tried once, so each order comes up exactly once. A beginning that is given up has used up more than the limit already, and no step gives anything back.',
      use: 'Up to about ten shelves, or to see the orders themselves and not only their number.',
      views: { routes: ROUTES },
      *steps({ heights, limit }) {
        if (heights.length === 1) {
          yield { at: 'start', say: 'There is only one shelf to begin with.', vars: {}, routes: { rows: [heights] } }
          yield { at: ['found', 'end'], say: 'The arm does not have to move. That is 1 order.', vars: {}, routes: routes([heights], limit) }
          return 1
        }
        let found = 0
        for (const a of heights) for (const b of heights) {
          if (a === b) continue
          const far = Math.abs(a - b), list = ordersOf(heights.filter((h) => h !== a && h !== b)).map((rest) => [a, b, ...rest]), fit = list.filter((o) => wayOf(o) <= limit)
          found += fit.length
          yield {
            at: ['start', 'next', ...(far > limit ? ['stop'] : []), ...(fit.length ? ['found'] : [])],
            say: far > limit ? `First ${a}, then ${b}: that alone takes ${far} cm. Nothing with this beginning fits.` : `First ${a}, then ${b}: ${far} cm. ${list.length === 1 ? (fit.length ? 'It fits.' : 'In the end it is too far.') : `Of the ${list.length} orders that begin like this, ${fit.length === 1 ? '1 fits' : fit.length ? `${fit.length} fit` : 'none fits'}.`}`,
            vars: { found }, routes: far > limit ? { rows: [[a, b, far]], tone: { bad: [[0, 2]] } } : routes(list, limit),
          }
        }
        yield { at: 'end', say: `Every beginning has been tried. Return ${found}.`, vars: { found } }
        return found
      },
      code: {
        python: `
def count_orders(heights, limit):
    n = len(heights)
    used = [False] * n
    found = 0

    def go(last, way, count):
        nonlocal found
        if way > limit:
            return                             #@ stop
        if count == n:
            found += 1                         #@ found
            return
        for i in range(n):
            if not used[i]:
                used[i] = True
                go(heights[i], way + abs(heights[i] - last), count + 1)   #@ next
                used[i] = False

    for i in range(n):
        used[i] = True
        go(heights[i], 0, 1)                   #@ start
        used[i] = False
    return found % 1000000007                  #@ end
`,
        js: `
function countOrders(heights, limit) {
  const n = heights.length, used = new Array(n).fill(false);
  let found = 0;
  function go(last, way, count) {
    if (way > limit) return;                   //@ stop
    if (count === n) {
      found++;                                 //@ found
      return;
    }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      go(heights[i], way + Math.abs(heights[i] - last), count + 1);   //@ next
      used[i] = false;
    }
  }
  for (let i = 0; i < n; i++) {
    used[i] = true;
    go(heights[i], 0, 1);                      //@ start
    used[i] = false;
  }
  return found % 1000000007;                   //@ end
}
`,
        java: `
class Solution {
  static int[] heights;
  static boolean[] used;
  static int limit;
  static long found;

  static int countOrders(int[] shelves, int most) {
    heights = shelves;
    used = new boolean[shelves.length];
    limit = most;
    found = 0;
    for (int i = 0; i < heights.length; i++) {
      used[i] = true;
      go(heights[i], 0, 1);                    //@ start
      used[i] = false;
    }
    return (int) (found % 1000000007);         //@ end
  }

  static void go(int last, int way, int count) {
    if (way > limit) return;                   //@ stop
    if (count == heights.length) {
      found++;                                 //@ found
      return;
    }
    for (int i = 0; i < heights.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      go(heights[i], way + Math.abs(heights[i] - last), count + 1);   //@ next
      used[i] = false;
    }
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

void go(vector<int>& heights, vector<char>& used, int limit, int last, int way,
        size_t count, long long& found) {
  if (way > limit) return;                     //@ stop
  if (count == heights.size()) {
    found++;                                   //@ found
    return;
  }
  for (size_t i = 0; i < heights.size(); i++) {
    if (used[i]) continue;
    used[i] = 1;
    int further = way + abs(heights[i] - last);
    go(heights, used, limit, heights[i], further, count + 1, found);   //@ next
    used[i] = 0;
  }
}

int countOrders(vector<int>& heights, int limit) {
  vector<char> used(heights.size(), 0);
  long long found = 0;
  for (size_t i = 0; i < heights.size(); i++) {
    used[i] = 1;
    go(heights, used, limit, heights[i], 0, 1, found);   //@ start
    used[i] = 0;
  }
  return found % 1000000007;                   //@ end
}
`,
      },
    },
    {
      id: 'who-has-been-visited',
      name: 'Remember who has been visited and who was last',
      time: 'O(2ⁿ · n² · L)', space: 'O(2ⁿ · n · L)',
      growth: false,
      cost: 'n is the number of shelves and L the limit. For 12 shelves that is 4,096 sets with up to 12 last shelves each and a column for every centimetre. With 25 shelves the table would have about 420 billion cells.',
      idea: [
        'Two beginnings of a route can go on in the same ways if the same shelves have been visited, the arm stands at the same shelf and the way was equally long. So they need not be followed separately, it is enough to count them.',
        'Keep a row of counts for each set of shelves and each last shelf: how many routes are there with a way of 0, 1, 2 … centimetres? To go on to another shelf, move this row along by the distance and add it to the row of the larger set.',
      ],
      right: 'What a route still costs depends only on the shelves that are missing and on where the arm is. Both are in the name of the row, and the way so far is the column. Each route is counted in the row of its last shelf, and it got there from exactly one other row, the one without that shelf.',
      use: 'Up to about 15 things, and for any costs between them, also those that have nothing to do with heights.',
      views: { ways: { type: 'grid', label: 'last shelf down, centimetres across' }, taken: { type: 'row', label: 'shelves visited', index: false } },
      *steps({ heights, limit }) {
        const n = heights.length, ways = new Map(), cols = range(0, limit + 1)
        const grid = (rows, tone) => ({ rows: rows.map(([, row]) => row.map((x) => x || '')), left: rows.map(([i]) => heights[i]), top: cols, tone })
        for (const i of range(0, n)) ways.set(`${2 ** i},${i}`, cols.map((c) => (c ? 0 : 1)))
        yield { at: 'single', say: `${n === 1 ? 'The shelf can be the first one' : 'Each shelf can be the first one'}, with a way of 0 cm.`, vars: {}, ways: grid(range(0, n).map((i) => [i, ways.get(`${2 ** i},${i}`)]), { now: range(0, n).map((i) => [i, 0]) }), taken: { cells: heights } }
        for (let set = 1; set < 2 ** n; set++) {
          const inside = range(0, n).filter((i) => (set >> i) & 1), rows = []
          for (const last of inside) {
            const from = set - 2 ** last
            if (from) ways.set(`${set},${last}`, cols.map((c) => add(inside.filter((i) => i !== last).map((i) => ways.get(`${from},${i}`)[c - Math.abs(heights[i] - heights[last])] ?? 0))))
            rows.push([last, ways.get(`${set},${last}`)])
          }
          if (inside.length === 1) continue
          const all = add(rows.flatMap(([, row]) => row)), names = inside.map((i) => heights[i])
          yield {
            at: all ? ['move'] : [], say: all ? `Visited: ${spoken(names)}. Each can be the last one. The row comes from the set without it, moved by the distance. ${many(all, 'route')}.` : `Visited: ${spoken(names)}. However the arm goes, it is more than ${limit} cm. No route.`,
            vars: {}, ways: grid(rows, { now: rows.flatMap(([, row], r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) }), taken: { cells: heights, tone: { now: inside } },
          }
        }
        const full = range(0, n).map((i) => [i, ways.get(`${2 ** n - 1},${i}`)]), answer = add(full.flatMap(([, row]) => row)) % MOD
        yield { at: 'end', say: `All shelves have been visited. Everything in the table stays within ${limit} cm. Together ${answer}.`, vars: {}, ways: grid(full, { good: full.flatMap(([, row], r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) }), taken: { cells: heights, tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def count_orders(heights, limit):
    n = len(heights)
    ways = [[None] * n for _ in range(1 << n)]
    for i in range(n):
        ways[1 << i][i] = [1] + [0] * limit    #@ single
    for group in range(1 << n):
        for last in range(n):
            row = ways[group][last]
            if row is None:
                continue
            for i in range(n):
                far = abs(heights[i] - heights[last])
                if group >> i & 1 or far > limit:
                    continue
                moved = [0] * far + row[:limit + 1 - far]
                old = ways[group | 1 << i][i]
                if old is not None:
                    moved = [(a + b) % 1000000007 for a, b in zip(old, moved)]
                ways[group | 1 << i][i] = moved   #@ move
    return sum(sum(row) for row in ways[-1] if row) % 1000000007   #@ end
`,
        js: `
function countOrders(heights, limit) {
  const n = heights.length, size = 2 ** n;
  const ways = Array.from({ length: size }, () => new Array(n).fill(null));
  for (let i = 0; i < n; i++) {
    ways[1 << i][i] = new Array(limit + 1).fill(0);
    ways[1 << i][i][0] = 1;                    //@ single
  }
  for (let set = 1; set < size; set++) {
    for (let last = 0; last < n; last++) {
      const row = ways[set][last];
      if (!row) continue;
      for (let i = 0; i < n; i++) {
        const far = Math.abs(heights[i] - heights[last]);   //@ move
        if ((set >> i) & 1 || far > limit) continue;
        const to = ways[set | (1 << i)];
        if (!to[i]) to[i] = new Array(limit + 1).fill(0);
        for (let way = far; way <= limit; way++) {
          to[i][way] = (to[i][way] + row[way - far]) % 1000000007;
        }
      }
    }
  }
  let answer = 0;
  for (const row of ways[size - 1]) {
    if (row) for (const count of row) answer = (answer + count) % 1000000007;
  }
  return answer;                               //@ end
}
`,
        java: `
class Solution {
  static int countOrders(int[] heights, int limit) {
    int n = heights.length, size = (int) Math.pow(2, n);
    long[][][] ways = new long[size][n][];
    for (int i = 0; i < n; i++) {
      ways[1 << i][i] = new long[limit + 1];
      ways[1 << i][i][0] = 1;                  //@ single
    }
    for (int set = 1; set < size; set++) {
      for (int last = 0; last < n; last++) {
        long[] row = ways[set][last];
        if (row == null) continue;
        for (int i = 0; i < n; i++) {
          int far = Math.abs(heights[i] - heights[last]);   //@ move
          if ((set >> i & 1) == 1 || far > limit) continue;
          long[][] to = ways[set | 1 << i];
          if (to[i] == null) to[i] = new long[limit + 1];
          for (int way = far; way <= limit; way++) {
            to[i][way] = (to[i][way] + row[way - far]) % 1000000007;
          }
        }
      }
    }
    long answer = 0;
    for (long[] row : ways[size - 1]) {
      if (row != null) for (long count : row) answer += count;
    }
    return (int) (answer % 1000000007);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

int countOrders(vector<int>& heights, int limit) {
  int n = heights.size();
  size_t size = size_t(1) << min(n, 62);       // a number has no more bits
  vector<vector<vector<long long>>> ways(size, vector<vector<long long>>(n));
  for (int i = 0; i < n; i++) {
    ways[1 << i][i].assign(limit + 1, 0);
    ways[1 << i][i][0] = 1;                    //@ single
  }
  for (size_t set = 1; set < size; set++) {
    for (int last = 0; last < n; last++) {
      vector<long long>& row = ways[set][last];
      if (row.empty()) continue;
      for (int i = 0; i < n; i++) {
        int far = abs(heights[i] - heights[last]);   //@ move
        if ((set >> i & 1) || far > limit) continue;
        vector<long long>& to = ways[set | size_t(1) << i][i];
        if (to.empty()) to.assign(limit + 1, 0);
        for (int way = far; way <= limit; way++) {
          to[way] = (to[way] + row[way - far]) % 1000000007;
        }
      }
    }
  }
  long long answer = 0;
  for (auto& row : ways[size - 1]) {
    for (long long count : row) answer += count;
  }
  return answer % 1000000007;                  //@ end
}
`,
      },
    },
    {
      id: 'pieces-with-loose-ends',
      name: 'Place them from low to high, count loose ends',
      time: 'O(n² · L)', space: 'O(n · L)',
      growth: false,
      cost: 'n is the number of shelves and L the limit. Each shelf gives a table: a row for each number of pieces and of fixed ends, a column for each centimetre. Many pieces soon cost too much: with 500 cm there are never more than 23 at a time.',
      idea: [
        'Put the shelves into the route from the lowest to the highest. Then the route consists of pieces at first, which grow and are joined later. Whatever comes next is higher than all that is there.',
        'So a loose end of a piece will get a higher neighbour. On the way there the arm passes every height in between. Going up from one shelf height to the next therefore costs the gap once for each loose end, and nobody has to know which shelf sits there.',
        'The next shelf can be a piece of its own, be put to a loose end, or join two pieces. Two ends are different: the beginning and the end of the whole route. Once they are fixed, nothing will ever follow there, and they cost nothing. For each number of pieces and fixed ends, and for each cost, keep only the number of ways.',
      ],
      right: 'The way between two neighbours in the route is the sum of all gaps between their heights. In each of these gaps the lower one is placed and the higher one is not, so there is a loose end exactly then. Counting loose ends gap by gap gives the same total as adding up the ways. And each route is built in one way only: take the higher shelves out of it, and what is left shows which pieces there were at every moment.',
      use: 'When orders are counted or chosen and the price of two neighbours depends on which of them is larger. The same pieces help with orders that go up and down, with distances, and with bounds on neighbours.',
      views: { route: { type: 'grid', label: 'one route, shelf by shelf, and its cost' }, ways: { type: 'grid', label: 'pieces / loose ends down, centimetres across' } },
      *steps({ heights, limit }) {
        const h = [...heights].sort((a, b) => a - b), n = h.length, cols = range(0, limit + 1), example = exampleOf(heights, limit)
        if (n === 1) {
          yield { at: 'one', say: 'With one shelf there is one order, and the arm does not move.', vars: {}, route: { rows: [h] }, ways: { rows: [[1]], left: ['1 / 0'], top: [0] } }
          yield { at: [], say: 'Return 1.', vars: {} }
          return 1
        }
        // The example route, a row for each shelf that has been placed
        const drawn = (upTo, tone = {}) => ({ rows: range(0, n).map((i) => [...example.map((x) => (i <= upTo && x <= h[i] ? x : '')), i && i <= upTo + (tone.pay ? 1 : 0) ? looseOf(example, h[i - 1]) * (h[i] - h[i - 1]) : '']), left: h.map((x) => `up to ${x}`), top: [...example.map((_, i) => i + 1), 'cm'], tone: tone.pay ? { bad: [[upTo + 1, n]] } : { now: upTo < 0 ? [] : [[upTo, example.indexOf(h[upTo])]] } })
        const table = (ways, tone = 'now') => { const rows = [...ways].filter(([, row]) => row.some(Boolean)).sort(([a], [b]) => (a < b ? -1 : 1)); return rows.length ? { rows: rows.map(([, row]) => row.map((x) => x || '')), left: rows.map(([key]) => { const [p, e] = key.split(',').map(Number); return `${p} / ${2 * p - e}` }), top: cols, tone: { [tone]: rows.flatMap(([, row], r) => row.flatMap((x, c) => (x ? [[r, c]] : []))) } } : { rows: [cols.map(() => '')], top: cols } }
        let ways = new Map([['0,0', cols.map((c) => (c ? 0 : 1))]])
        yield { at: ['sort', 'empty'], say: `Sorted: ${spoken(h)}. Nothing is placed yet, and nothing has been paid. Above, one route will grow along with the count.`, vars: {}, route: drawn(-1), ways: table(ways) }
        for (let i = 0; i < n; i++) {
          const gap = i ? h[i] - h[i - 1] : 0
          if (i) {
            const risen = new Map([...ways].map(([key, row]) => { const [p, e] = key.split(',').map(Number), rise = gap * (2 * p - e); return [key, cols.map((c) => row[c - rise] ?? 0)] }))
            yield { at: [...(ways.size ? ['rise'] : [])], say: `Up from ${h[i - 1]} to ${h[i]}: every loose end costs ${gap}. The route above has ${many(looseOf(example, h[i - 1]), 'loose end')} and pays ${looseOf(example, h[i - 1]) * gap}. What passes ${limit} falls out.`, vars: { gap }, route: drawn(i - 1, { pay: true }), ways: table(risen, 'pair') }
          }
          const later = new Map()
          let placed = false
          for (const [key, row] of ways) {
            const [pieces, ends] = key.split(',').map(Number), loose = 2 * pieces - ends, rise = gap * loose
            if (rise > limit) continue
            placed = true
            for (const [p, e, times] of [[pieces + 1, ends, pieces + 1 - ends], [pieces + 1, ends + 1, 2 - ends], [pieces, ends, loose], [pieces, ends + 1, pieces ? 2 - ends : 0], [pieces - 1, ends, pieces - 1]]) {
              if (times > 0) later.set(`${p},${e}`, cols.map((c) => ((later.get(`${p},${e}`)?.[c] ?? 0) + times * (row[c - rise] ?? 0)) % MOD))
            }
          }
          ways = new Map([...later].filter(([, row]) => row.some(Boolean)))
          const was = i ? piecesOf(example, h[i - 1]).length : 0, is = piecesOf(example, h[i]).length, edge = example[0] === h[i] || example.at(-1) === h[i]
          yield { at: placed ? ['place'] : [], say: `Place ${h[i]}: alone, at a loose end, or between two pieces. Above it ${is > was ? 'is a new piece' : is < was ? 'joins two pieces' : 'goes to a loose end'}${edge ? ', and there the route begins or ends' : ''}.`, vars: { gap }, route: drawn(i), ways: table(ways) }
        }
        const answer = add(ways.get('1,2') ?? [0]) % MOD
        yield { at: 'end', say: answer ? `One piece without loose ends is a finished route. Within ${limit} cm there are ${answer}.` : `No finished route is left within ${limit} cm. Return 0.`, vars: {}, route: drawn(n - 1), ways: table(new Map([...ways].filter(([key]) => key === '1,2')), 'good') }
        return answer
      },
      code: {
        python: `
def count_orders(heights, limit):
    h = sorted(heights)                        #@ sort
    n = len(h)
    if n == 1:
        return 1                               #@ one
    ways = {(0, 0): [1] + [0] * limit}         #@ empty
    for i in range(n):
        gap = h[i] - h[i - 1] if i else 0
        later = {}
        for (pieces, ends), row in ways.items():
            loose = 2 * pieces - ends
            rise = gap * loose                 #@ rise
            if rise > limit:
                continue
            row = [0] * rise + row[:limit + 1 - rise]
            for state, times in (
                ((pieces + 1, ends), pieces + 1 - ends),   #@ place
                ((pieces + 1, ends + 1), 2 - ends),        #@ place
                ((pieces, ends), loose),                   #@ place
                ((pieces, ends + 1), 2 - ends if pieces else 0),   #@ place
                ((pieces - 1, ends), pieces - 1),          #@ place
            ):
                if times > 0:
                    old = later.get(state) or [0] * (limit + 1)
                    later[state] = [a + times * b for a, b in zip(old, row)]
        ways = {state: [count % 1000000007 for count in row]
                for state, row in later.items() if any(row)}
    return sum(ways.get((1, 2), [0])) % 1000000007   #@ end
`,
        js: `
function countOrders(heights, limit) {
  const h = heights.slice().sort((a, b) => a - b), n = h.length;   //@ sort
  if (n === 1) return 1;                       //@ one
  const table = () => Array.from({ length: n + 2 }, () => [null, null, null]);
  let ways = table();
  ways[0][0] = new Array(limit + 1).fill(0);
  ways[0][0][0] = 1;                           //@ empty
  for (let i = 0; i < n; i++) {
    const gap = i ? h[i] - h[i - 1] : 0, later = table();
    for (let pieces = 0; pieces <= i; pieces++) {
      for (let ends = 0; ends <= 2; ends++) {
        const row = ways[pieces][ends];
        if (!row) continue;
        const loose = 2 * pieces - ends, rise = gap * loose;   //@ rise
        if (rise > limit) continue;
        const add = (p, e, times) => {
          if (times <= 0) return;
          if (!later[p][e]) later[p][e] = new Array(limit + 1).fill(0);
          const to = later[p][e];
          for (let way = rise; way <= limit; way++) to[way] += times * row[way - rise];
        };
        add(pieces + 1, ends, pieces + 1 - ends);   //@ place
        add(pieces + 1, ends + 1, 2 - ends);        //@ place
        add(pieces, ends, loose);                   //@ place
        add(pieces, ends + 1, pieces ? 2 - ends : 0);   //@ place
        add(pieces - 1, ends, pieces - 1);          //@ place
      }
    }
    for (const row of later.flat()) {
      if (row) for (let way = 0; way <= limit; way++) row[way] %= 1000000007;
    }
    ways = later;
  }
  const done = ways[1][2] || [];
  return done.reduce((total, count) => (total + count) % 1000000007, 0);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countOrders(int[] heights, int limit) {
    int[] h = heights.clone();
    Arrays.sort(h);                            //@ sort
    int n = h.length;
    if (n == 1) return 1;                      //@ one
    long[][][] ways = new long[n + 2][4][];
    ways[0][0] = new long[limit + 1];
    ways[0][0][0] = 1;                         //@ empty
    for (int i = 0; i < n; i++) {
      int gap = i > 0 ? h[i] - h[i - 1] : 0;
      long[][][] later = new long[n + 2][4][];
      for (int pieces = 0; pieces <= i; pieces++) {
        for (int ends = 0; ends <= 2; ends++) {
          long[] row = ways[pieces][ends];
          if (row == null) continue;
          int loose = 2 * pieces - ends, rise = gap * loose;   //@ rise
          if (rise > limit) continue;
          add(later, pieces + 1, ends, pieces + 1 - ends, row, rise);   //@ place
          add(later, pieces + 1, ends + 1, 2 - ends, row, rise);        //@ place
          add(later, pieces, ends, loose, row, rise);                   //@ place
          add(later, pieces, ends + 1, pieces > 0 ? 2 - ends : 0, row, rise);   //@ place
          add(later, pieces - 1, ends, pieces - 1, row, rise);          //@ place
        }
      }
      ways = later;
    }
    long answer = 0;
    if (ways[1][2] != null) for (long count : ways[1][2]) answer += count;
    return (int) (answer % 1000000007);        //@ end
  }

  static void add(long[][][] later, int p, int e, int times, long[] row, int rise) {
    if (times <= 0) return;
    if (later[p][e] == null) later[p][e] = new long[row.length];
    long[] to = later[p][e];
    for (int way = rise; way < row.length; way++) {
      to[way] = (to[way] + times * row[way - rise]) % 1000000007;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

typedef vector<long long> Row;
typedef vector<vector<Row>> Table;

void add(Table& later, int p, int e, int times, const Row& row, int rise) {
  if (times <= 0) return;
  Row& to = later[p][e];
  if (to.empty()) to.assign(row.size(), 0);
  for (int way = rise; way < (int)row.size(); way++) {
    to[way] = (to[way] + times * row[way - rise]) % 1000000007;
  }
}

int countOrders(vector<int>& heights, int limit) {
  vector<int> h = heights;
  sort(h.begin(), h.end());                    //@ sort
  int n = h.size();
  if (n == 1) return 1;                        //@ one
  Table ways(n + 2, vector<Row>(4));
  ways[0][0].assign(limit + 1, 0);
  ways[0][0][0] = 1;                           //@ empty
  for (int i = 0; i < n; i++) {
    int gap = i ? h[i] - h[i - 1] : 0;
    Table later(n + 2, vector<Row>(4));
    for (int pieces = 0; pieces <= i; pieces++) {
      for (int ends = 0; ends <= 2; ends++) {
        const Row& row = ways[pieces][ends];
        if (row.empty()) continue;
        int loose = 2 * pieces - ends, rise = gap * loose;   //@ rise
        if (rise > limit) continue;
        add(later, pieces + 1, ends, pieces + 1 - ends, row, rise);   //@ place
        add(later, pieces + 1, ends + 1, 2 - ends, row, rise);        //@ place
        add(later, pieces, ends, loose, row, rise);                   //@ place
        add(later, pieces, ends + 1, pieces ? 2 - ends : 0, row, rise);   //@ place
        add(later, pieces - 1, ends, pieces - 1, row, rise);          //@ place
      }
    }
    ways.swap(later);
  }
  long long answer = 0;
  for (long long count : ways[1][2]) answer += count;
  return answer % 1000000007;                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Pays for the way back to the first box',
      js: `
function countOrders(heights, limit) {
  const h = heights.slice().sort((a, b) => a - b), n = h.length;
  if (n === 1) return 1;
  let ways = Array.from({ length: n + 2 }, () => new Array(limit + 1).fill(0));
  ways[1][0] = n;
  for (let i = 1; i < n; i++) {
    const later = Array.from({ length: n + 2 }, () => new Array(limit + 1).fill(0));
    for (let pieces = 1; pieces <= i; pieces++) {
      const rise = (h[i] - h[i - 1]) * 2 * pieces;
      for (let way = rise; way <= limit; way++) {
        const now = ways[pieces][way - rise];
        if (!now) continue;
        later[pieces + 1][way] = (later[pieces + 1][way] + now * pieces) % 1000000007;
        if (i < n - 1) later[pieces][way] = (later[pieces][way] + now * 2 * pieces) % 1000000007;
        if (pieces > 1) later[pieces - 1][way] = (later[pieces - 1][way] + now * pieces) % 1000000007;
        if (i === n - 1 && pieces === 1) later[1][way] = (later[1][way] + now) % 1000000007;
      }
    }
    ways = later;
  }
  return ways[1].reduce((total, count) => (total + count) % 1000000007, 0);
}
`,
    },
    {
      name: 'Joins two pieces in one way only',
      js: `
function countOrders(heights, limit) {
  const h = heights.slice().sort((a, b) => a - b), n = h.length;
  if (n === 1) return 1;
  let ways = new Map([['0,0', new Array(limit + 1).fill(0)]]);
  ways.get('0,0')[0] = 1;
  for (let i = 0; i < n; i++) {
    const gap = i ? h[i] - h[i - 1] : 0, later = new Map();
    for (const [key, row] of ways) {
      const [pieces, ends] = key.split(',').map(Number), loose = 2 * pieces - ends, rise = gap * loose;
      if (rise > limit) continue;
      for (const [p, e, times] of [[pieces + 1, ends, pieces + 1 - ends], [pieces + 1, ends + 1, 2 - ends], [pieces, ends, loose], [pieces, ends + 1, pieces ? 2 - ends : 0], [pieces - 1, ends, pieces > 1 ? 1 : 0]]) {
        if (times <= 0) continue;
        if (!later.has(p + ',' + e)) later.set(p + ',' + e, new Array(limit + 1).fill(0));
        const to = later.get(p + ',' + e);
        for (let way = rise; way <= limit; way++) to[way] = (to[way] + times * row[way - rise]) % 1000000007;
      }
    }
    ways = later;
  }
  return (ways.get('1,2') || []).reduce((total, count) => (total + count) % 1000000007, 0);
}
`,
    },
    {
      name: 'Counts only what uses up the limit',
      js: `
function countOrders(heights, limit) {
  const h = heights.slice().sort((a, b) => a - b), n = h.length;
  if (n === 1) return 1;
  let ways = new Map([['0,0', new Array(limit + 1).fill(0)]]);
  ways.get('0,0')[0] = 1;
  for (let i = 0; i < n; i++) {
    const gap = i ? h[i] - h[i - 1] : 0, later = new Map();
    for (const [key, row] of ways) {
      const [pieces, ends] = key.split(',').map(Number), loose = 2 * pieces - ends, rise = gap * loose;
      if (rise > limit) continue;
      for (const [p, e, times] of [[pieces + 1, ends, pieces + 1 - ends], [pieces + 1, ends + 1, 2 - ends], [pieces, ends, loose], [pieces, ends + 1, pieces ? 2 - ends : 0], [pieces - 1, ends, pieces - 1]]) {
        if (times <= 0) continue;
        if (!later.has(p + ',' + e)) later.set(p + ',' + e, new Array(limit + 1).fill(0));
        const to = later.get(p + ',' + e);
        for (let way = rise; way <= limit; way++) to[way] = (to[way] + times * row[way - rise]) % 1000000007;
      }
    }
    ways = later;
  }
  return ways.has('1,2') ? ways.get('1,2')[limit] : 0;
}
`,
    },
    {
      name: 'Looks only at the first and the last shelf',
      js: `
function countOrders(heights, limit) {
  const n = heights.length;
  if (n === 1) return 1;
  let between = 1, pairs = 0;
  for (let i = 2; i <= n - 2; i++) between = Number((BigInt(between) * BigInt(i)) % 1000000007n);
  for (const a of heights) for (const b of heights) if (a !== b && Math.abs(a - b) <= limit) pairs++;
  return Number((BigInt(between) * BigInt(pairs)) % 1000000007n);
}
`,
    },
    {
      name: 'Counts an order and its reverse only once',
      js: `
function countOrders(heights, limit) {
  const n = heights.length, used = new Array(n).fill(false);
  if (n > 12) return 1;
  let found = 0;
  function go(first, last, way, count) {
    if (way > limit) return;
    if (count === n) { if (n === 1 || heights[first] < heights[last]) found++; return; }
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      go(first, i, way + Math.abs(heights[i] - heights[last]), count + 1);
      used[i] = false;
    }
  }
  for (let i = 0; i < n; i++) { used[i] = true; go(i, i, 0, 1); used[i] = false; }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Closing the route to a ring', text: 'If the first and the last shelf are treated like all others, each has a neighbour on both sides, and the arm pays for a way back that nobody asked for. That is what the count of fixed ends is for.', wrong: 'Pays for the way back to the first box', shows: { heights: [2, 6, 3], limit: 7 } },
    { title: 'Joining without choosing', text: 'The pieces already stand in the order of the route, so only neighbours can be joined. Among 4 pieces there are 3 such pairs, and each leads to other routes. Multiply by the number of pieces minus 1.', wrong: 'Joins two pieces in one way only', shows: { heights: [1, 2, 3, 4, 5], limit: 14 } },
    { title: 'Reading only the last column', text: 'The column of the limit holds the routes that use up the charge to the last centimetre. All shorter ones count as well, so add up the whole row.', wrong: 'Counts only what uses up the limit', shows: { heights: [1, 3], limit: 6 } },
  ],
  questions: [
    { q: 'Why does each loose end cost exactly the gap?', a: 'A loose end belongs to a shelf that is placed already, and its neighbour will be a higher one. The arm covers the whole distance between the two. Cut this distance at all shelf heights in between: each part is a gap, and it is paid when the count rises through it.' },
    { q: 'Why is the number of ways to put in a new piece one more than the pieces, minus the fixed ends?', a: 'The pieces stand in the order of the route. In front of, between and behind them there is one more place than there are pieces. If the first piece is already the beginning of the route, nothing may come in front of it, and the same holds at the end.' },
    { q: 'What if two shelves are equally high?', a: 'Nothing changes in the code: the gap between them is 0, so the second one costs nothing extra, and the two boxes are still told apart. The task only leaves it out so that every sample can be read by its heights.' },
    { q: 'Could I also find the orders themselves?', a: 'Yes, if you keep the table of each shelf. Go backwards from the finished route and choose at each shelf one of the five ways that led there. If you weigh the choice by the counts, every order comes up with the same chance.' },
    { q: 'What if all orders are asked for, whatever their length?', a: 'Then it is 1 · 2 · 3 and so on up to the number of shelves. With a large limit the table has to give the same, and that is a good test for your five ways.' },
  ],
  related: ['orders-with-exactly-k-inversions', 'orders-that-follow-up-and-down-signs', 'orders-with-k-new-records', 'shortest-round-trip-through-all-towns', 'cheapest-way-from-terrace-to-terrace'],
}
