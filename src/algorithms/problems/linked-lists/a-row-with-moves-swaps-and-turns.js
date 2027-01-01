const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TURN = [1, 0, 0]

export default {
  rank: 9017,
  title: 'A row with moves, swaps and turns',
  also: ['dancers in a row', 'doubly linked list with reverse flag', 'move element before or after another', 'swap nodes in a doubly linked list'],
  level: 'hard',
  sections: ['design'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['linked list', 'simulation'],
  topics: ['linked-lists', 'arrays'],
  about: 'Send dancers beside each other, let two swap, turn round the whole row: 100,000 orders, and the rest stands still.',

  task: [
    'On a stage `n` dancers stand in a row, numbered from 1 to `n` from left to right. The dance master calls out orders, each with three numbers `[kind, x, y]`.',
    'Kind 1 turns the whole row round, so that the first dancer becomes the last; it is written `[1, 0, 0]`. Kind 2 lets the dancers `x` and `y` change places. Kind 3 sends dancer `x` to the place directly **right** of dancer `y`, kind 4 to the place directly **left** of `y`.',
    'Left and right always mean what you see in front of you at that moment. `x` and `y` are never the same dancer. Return the numbers of the dancers from left to right after the last order.',
  ],
  call: {
    name: 'rowAfterOrders',
    takes: {
      n: { type: 'int', label: 'Number of dancers', min: 1, max: 100000, most: 8 },
      orders: { type: 'int[][]', label: 'Orders (kind, x, y)', min: 0, max: 100000, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'int[]',
    valid({ n, orders }) {
      for (const order of orders) {
        if (order.length !== 3) return 'Every order has three numbers: the kind, x and y.'
        const [kind, x, y] = order
        if (kind < 1 || kind > 4) return 'There are only the kinds 1, 2, 3 and 4.'
        if (kind === 1 ? x || y : x < 1 || y < 1 || x > n || y > n || x === y) return kind === 1 ? 'A turn is written 1, 0, 0.' : 'Kinds 2, 3 and 4 need two different dancers of the row.'
      }
    },
  },
  examples: [
    { in: { n: 5, orders: [[4, 5, 2], [1, 0, 0], [3, 4, 3], [2, 2, 5]] }, out: [3, 4, 5, 2, 1], why: '5 goes left of 2: 1, 5, 2, 3, 4. Turned round: 4, 3, 2, 5, 1. Then 4 goes right of 3, which gives 3, 4, 2, 5, 1. At last 2 and 5 change places.' },
    { in: { n: 4, orders: [[2, 1, 4], [3, 2, 3]] }, out: [4, 3, 2, 1], why: 'The two ends change places: 4, 2, 3, 1. Then 2 goes right of 3.' },
    { in: { n: 3, orders: [[3, 2, 1]] }, out: [1, 2, 3], why: 'Dancer 2 stands right of 1 already, so nothing changes.' },
  ],
  limits: [
    { is: '1 to 100,000 dancers', so: 'In an array one single move can push 100,000 dancers along, and before that the dancer has to be found.' },
    { is: '0 to 100,000 orders', so: 'Both together are up to 10 billion steps. An order has to cost the same few steps, however long the row is.' },
  ],
  hints: [
    'When a dancer moves, most of the others keep both their neighbours. For how many does something change?',
    'Let each dancer know its left and its right neighbour. You have the number of the dancer, so you have the dancer without searching. Draw the arrows for two dancers that change places, and then for two that stand side by side.',
    'Do you have to turn anything when the row is turned round? It is enough to know that left now means right.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the dancers as you see them', index: false } },
    *steps() {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, ids: cells.map((x) => `b${x}`), tone } })
      yield draw('Five dancers, numbered from left to right.', [1, 2, 3, 4, 5])
      yield draw('Order 4, 5, 2: dancer 5 goes directly left of dancer 2. The others close up.', [1, 5, 2, 3, 4], { now: [1], pair: [2] })
      yield draw('Order 1, 0, 0: the whole row is turned round.', [4, 3, 2, 5, 1], { now: [0, 1, 2, 3, 4] })
      yield draw('Order 3, 4, 3: dancer 4 goes directly right of dancer 3. Right is what you see now, after the turn.', [3, 4, 2, 5, 1], { now: [1], pair: [0] })
      yield draw('Order 2, 2, 5: the dancers 2 and 5 change places.', [3, 4, 5, 2, 1], { now: [2, 3] })
      yield draw('No order is left. Return the row from left to right.', [3, 4, 5, 2, 1], { good: [0, 1, 2, 3, 4] })
    },
  },
  hidden: [
    { name: 'One dancer', in: { n: 1, orders: [[1, 0, 0]] }, breaks: 'Code that expects two different ends. The only dancer is the first and the last one, before the turn and after it.' },
    { name: 'No order at all', in: { n: 4, orders: [] }, breaks: 'Code that builds the row only while it works through the orders. Nothing happens, so the dancers stand as at the start.' },
    { name: 'Two neighbours change places', in: { n: 4, orders: [[2, 2, 3]] }, breaks: 'Setting four arrows as if the dancers stood apart. Dancer 3 is the right neighbour of 2, and it ends up as its own neighbour.', catches: ['Swaps neighbours as if they stood apart'] },
    { name: 'The same two, named the other way', in: { n: 4, orders: [[2, 3, 2]] }, breaks: 'Handling neighbours only when the first one named stands left. Here the right one comes first in the order.', catches: ['Swaps neighbours as if they stood apart'] },
    { name: 'Left of a dancer after a turn', in: { n: 4, orders: [[1, 0, 0], [4, 1, 4]] }, breaks: 'Remembering the turn but not swapping left and right. The row reads 4, 3, 2, 1, and the 1 has to go to the very front.', catches: ['Forgets that left and right change sides'] },
    { name: 'It stands there already', in: { n: 3, orders: [[4, 1, 2], [3, 3, 2]] }, breaks: 'Looking up the place of `y` first and taking `x` out afterwards. Everything behind `x` has moved up by one then.', catches: ['Looks for the place before the dancer is taken out'] },
    { name: 'From one end to the other', in: { n: 5, orders: [[4, 5, 1], [3, 1, 4], [2, 5, 1]] }, breaks: 'Dancers without a neighbour on one side. The last one goes to the front, the next one to the back, and then the two ends change places.', catches: ['Leaves the old arrows to the dancer that moved'] },
    { name: 'Turned at the very end', in: { n: 4, orders: [[2, 1, 2], [1, 0, 0]] }, breaks: 'Following the arrows from the old first dancer. The row is turned, so it has to be read from the other end: 4, 3, 1, 2.', catches: ['Reads a turned row from the old side'] },
    { name: 'Largest size, turned all the time', size: 100000, make: (r, m, n = m - (m % 4)) => ({ n, orders: range(0, n).map((i) => (i % 2 ? [i % 4 === 1 ? 3 : 4, (i + 1) / 2, n] : TURN)) }), want: ({ n }) => [...range(n / 2 + 1, n), ...range(1, n / 2 + 1), n], breaks: 'Really turning the row, or setting all arrows anew: 50,000 turns of 100,000 dancers are 5 billion steps.', catches: ['array', 'Forgets that left and right change sides'] },
    { name: 'Largest size, from the front to the back', size: 100000, make: 'worst', want: ({ n }) => range(1, n + 1), breaks: 'Searching for a dancer from the front and moving the rest up. Each order takes the first dancer and puts it beside the last one.', catches: ['array'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'An array: two searches and up to 100,000 dancers to shift for each order. And many swaps meet two dancers that still stand side by side.', catches: ['array', 'Swaps neighbours as if they stood apart', 'Forgets that left and right change sides'] },
  ],
  random(r, n = r.int(1, 8)) {
    const order = () => {
      const kind = r.int(1, 4), x = r.int(1, n), y = r.chance(0.3) ? x + r.pick([-1, 1]) : r.int(1, n)
      return kind === 1 || x === y || y < 1 || y > n ? TURN : [kind, x, y]
    }
    return { n, orders: r.list(n > 8 ? n : r.int(0, 6), order) }
  },
  worst: (n) => ({ n, orders: [...range(1, n).map((x) => [4, x, n]), ...(n > 1 ? [[3, n, n - 1]] : [])] }),

  approaches: [
    {
      id: 'array',
      name: 'Carry out every order in an array',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With as many orders as dancers: each order looks through up to n places for its dancers, and a move or a turn touches up to n more. 100,000 orders make up to 10 billion steps and more.',
      idea: 'Keep the row as a list and do with it what the order says. For a move take `x` out first, then look for `y` and put `x` in before or behind it. For a swap find both places. For a turn reverse the list.',
      right: 'The list always shows the row as you see it, so left is before and right is behind, also after a turn. Because `x` is out of the row before `y` is looked for, the place found is the one that is valid when `x` is put in.',
      use: 'For a few thousand dancers, and as the check for a faster way: hardly anything can go wrong here.',
      views: { row: { type: 'row', label: 'row' } },
      *steps({ n, orders }) {
        let row = range(1, n + 1)
        const view = (tone = {}) => ({ cells: [...row], ids: row.map((x) => `b${x}`), tone })
        yield { at: 'begin', say: n === 1 ? 'One dancer.' : `The dancers 1 to ${n} in their first order.`, vars: {}, row: view() }
        for (const [kind, x, y] of orders) {
          if (kind === 1) {
            row = [...row].reverse()
            yield { at: 'turn', say: `Turn the row round. ${n === 1 ? 'The only dancer stays' : `${n >> 1} ${n >> 1 === 1 ? 'pair changes' : 'pairs change'}`} places.`.replace('stays places', 'stays where it is'), vars: {}, row: view({ now: range(0, n) }) }
          } else if (kind === 2) {
            const i = row.indexOf(x), j = row.indexOf(y)
            row[i] = y
            row[j] = x
            yield { at: 'swap', say: `Search for ${x} and for ${y}: places ${i} and ${j}, counted from 0. They change places.`, vars: { i, j }, row: view({ now: [i, j] }) }
          } else {
            const from = row.indexOf(x)
            row.splice(from, 1)
            yield { at: 'out', say: `Search for ${x}: place ${from}, counted from 0. Take ${x} out, and ${from === n - 1 ? 'no other dancer has' : `${n - 1 - from} ${n - 1 - from === 1 ? 'dancer has' : 'dancers have'}`} to move up.`, vars: {}, row: view() }
            const j = row.indexOf(y)
            row.splice(j + 4 - kind, 0, x)
            yield { at: 'in', say: `Search for ${y}: place ${j}, counted from 0. Put ${x} ${kind === 4 ? 'left' : 'right'} of it.`, vars: { j }, row: view({ now: [j + 4 - kind], pair: [j + kind - 3] }) }
          }
        }
        yield { at: 'end', say: `${orders.length ? 'All orders are done.' : 'There is no order.'} Return the row.`, vars: {}, row: view({ good: range(0, n) }) }
        return row
      },
      code: {
        python: `
def row_after_orders(n, orders):
    row = list(range(1, n + 1))                 #@ begin
    for kind, x, y in orders:
        if kind == 1:
            row.reverse()                       #@ turn
        elif kind == 2:
            i, j = row.index(x), row.index(y)   #@ swap
            row[i], row[j] = y, x               #@ swap
        else:
            row.remove(x)                       #@ out
            j = row.index(y)                    #@ in
            row.insert(j + 4 - kind, x)         #@ in
    return row                                  #@ end
`,
        js: `
function rowAfterOrders(n, orders) {
  const row = Array.from({ length: n }, (_, i) => i + 1);   //@ begin
  for (const [kind, x, y] of orders) {
    if (kind === 1) {
      row.reverse();                                        //@ turn
    } else if (kind === 2) {
      const i = row.indexOf(x), j = row.indexOf(y);         //@ swap
      row[i] = y;                                           //@ swap
      row[j] = x;                                           //@ swap
    } else {
      row.splice(row.indexOf(x), 1);                        //@ out
      const j = row.indexOf(y);                             //@ in
      row.splice(j + 4 - kind, 0, x);                       //@ in
    }
  }
  return row;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rowAfterOrders(int n, int[][] orders) {
    List<Integer> row = new ArrayList<>();
    for (int dancer = 1; dancer <= n; dancer++) row.add(dancer);        //@ begin
    for (int[] order : orders) {
      int kind = order[0], x = order[1], y = order[2];
      if (kind == 1) {
        Collections.reverse(row);                           //@ turn
      } else if (kind == 2) {
        int i = row.indexOf(x), j = row.indexOf(y);         //@ swap
        row.set(i, y);                                      //@ swap
        row.set(j, x);                                      //@ swap
      } else {
        row.remove(row.indexOf(x));                         //@ out
        int j = row.indexOf(y);                             //@ in
        row.add(j + 4 - kind, x);                           //@ in
      }
    }
    return row.stream().mapToInt(dancer -> dancer).toArray();     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> rowAfterOrders(int n, vector<vector<int>>& orders) {
  vector<int> row(n);
  iota(row.begin(), row.end(), 1);                          //@ begin
  for (auto& order : orders) {
    int kind = order[0], x = order[1], y = order[2];
    if (kind == 1) {
      reverse(row.begin(), row.end());                      //@ turn
    } else if (kind == 2) {
      auto i = find(row.begin(), row.end(), x);             //@ swap
      auto j = find(row.begin(), row.end(), y);             //@ swap
      swap(*i, *j);                                         //@ swap
    } else {
      row.erase(find(row.begin(), row.end(), x));           //@ out
      auto j = find(row.begin(), row.end(), y);             //@ in
      row.insert(j + 4 - kind, x);                          //@ in
    }
  }
  return row;                                               //@ end
}
`,
      },
    },
    {
      id: 'arrows-and-a-flag',
      name: 'Two arrows for each dancer, and a flag',
      time: 'O(n)', space: 'O(n)',
      cost: 'With as many orders as dancers: a move changes 6 arrows, a swap 12, a turn only one flag. Building the chain and reading it at the end take n steps each.',
      idea: [
        'Each dancer keeps two arrows: who stands before it and who behind it. The number of a dancer is also its place in the two lists of arrows, so nobody has to be searched for. Taking a dancer out ties its two neighbours together, putting it in ties it to two others.',
        'A turn changes no arrow. It only says that from now on the row is read from the other end. So a flag is enough. While it is set, “left of `y`” means behind `y` in the arrows, and “right of `y`” means before it.',
        'A swap is two moves: `y` goes behind `x`, and then `x` goes to where `y` stood before. That place is described by the dancer before `y`. If this is `x` itself, the two stand side by side, and `x` goes behind `y` instead.',
      ],
      right: 'After every order the arrows, read from the side that the flag names, give the row as you see it. A turn keeps that, because it changes the side and nothing else. For a move only three places in the chain are touched: the old gap, the new gap and the dancer itself. In a swap it does not matter from which side one reads, since both dancers only trade places. So the sentence is still true at the end, when the row is read once.',
      use: 'When things are moved by name and never by their place. If you are asked “who stands at place 500?” in between, the chain has to be walked, and a balanced tree is better.',
      views: { chain: { type: 'list', label: 'arrows to the one behind' }, row: { type: 'row', label: 'what you see', index: false } },
      *steps({ n, orders }) {
        const before = range(0, n + 2).map((i) => i - 1), after = range(0, n + 2).map((i) => i + 1)
        let turned = false
        const inside = (x) => x >= 1 && x <= n
        const read = () => { const out = []; for (let at = turned ? before[n + 1] : after[0]; inside(at); at = turned ? before[at] : after[at]) out.push(at); return out }
        const chain = (tone = {}) => ({ cells: range(1, n + 1), next: range(1, n + 1).map((x) => (inside(after[x]) ? after[x] - 1 : null)), at: inside(after[0]) ? { first: after[0] - 1 } : {}, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter(inside).map((x) => x - 1)])) })
        const row = (tone = {}) => { const cells = read(); return { cells, ids: cells.map((x) => `b${x}`), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((x) => cells.indexOf(x)).filter((i) => i >= 0)])) } }
        const take = (x) => { after[before[x]] = after[x]; before[after[x]] = before[x] }
        const put = (x, left) => { const right = after[left]; before[x] = left; after[x] = right; after[left] = x; before[right] = x }
        yield { at: 'begin', say: n === 1 ? 'One dancer, with nobody before or behind.' : 'Each dancer points to the one behind, and back to the one before. Only the first kind of arrow is drawn.', vars: { turned }, chain: chain(), row: row() }
        for (const [kind, x, y] of orders) {
          if (kind === 1) {
            turned = !turned
            yield { at: 'turn', say: `Turn round: the flag says ${turned ? 'yes' : 'no'}, and no arrow changes. The row is read from ${turned ? 'the last dancer back to the first' : 'the first dancer again'}.`, vars: { turned }, chain: chain(), row: row({ now: range(1, n + 1) }) }
            continue
          }
          let left
          if (kind === 2) {
            const beside = before[y] === x || after[y] === x
            left = before[y] !== x ? before[y] : y
            take(y)
            put(y, x)
            take(x)
            yield { at: 'swap', say: `${x} and ${y} change places${beside ? ', and they stand side by side' : ''}. ${y} takes the place of ${x}, and ${x} is out for a moment.`, vars: { turned, left: inside(left) ? left : 'none' }, chain: chain({ pair: [y], gone: [x] }), row: row({ pair: [y] }) }
          } else {
            take(x)
            left = (kind === 4) !== turned ? before[y] : y
            yield { at: 'side', say: `Order: ${x} to the ${kind === 4 ? 'left' : 'right'} of ${y}. Take ${x} out.${turned ? ` The row is turned, so in the arrows ${x} belongs ${kind === 4 ? 'behind' : 'before'} ${y}.` : ''}`, vars: { turned, left: inside(left) ? left : 'none' }, chain: chain({ pair: [y], gone: [x] }), row: row({ pair: [y] }) }
          }
          const right = after[left]
          put(x, left)
          yield { at: 'put', say: `${inside(left) && inside(right) ? `Tie ${x} in between ${left} and ${right}.` : inside(left) ? `Tie ${x} in behind ${left}, at the end of the arrows.` : `Tie ${x} in before ${right}, at the start of the arrows.`} No other dancer is touched.`, vars: { turned }, chain: chain({ now: [x], pair: [left, right] }), row: row({ now: [x], pair: [y] }) }
        }
        const out = read()
        yield { at: 'read', say: `Read the chain ${turned ? 'from its last dancer, against the arrows' : 'from its first dancer'}.`, vars: { turned }, chain: chain(), row: row({ good: range(1, n + 1) }) }
        return out
      },
      code: {
        python: `
def row_after_orders(n, orders):
    before, after = list(range(-1, n + 1)), list(range(1, n + 3))   #@ begin
    turned = False                                                  #@ begin

    def take(x):
        after[before[x]] = after[x]
        before[after[x]] = before[x]

    def put(x, left):
        right = after[left]
        before[x], after[x] = left, right
        after[left] = before[right] = x

    for kind, x, y in orders:
        if kind == 1:
            turned = not turned                                     #@ turn
            continue
        if kind == 2:
            left = before[y] if before[y] != x else y               #@ swap
            take(y)                                                 #@ swap
            put(y, x)                                               #@ swap
            take(x)                                                 #@ swap
        else:
            take(x)                                                 #@ side
            left = before[y] if (kind == 4) != turned else y        #@ side
        put(x, left)                                                #@ put

    row, at = [], before[n + 1] if turned else after[0]             #@ read
    while 1 <= at <= n:                                             #@ read
        row.append(at)                                              #@ read
        at = before[at] if turned else after[at]                    #@ read
    return row                                                      #@ read
`,
        js: `
function rowAfterOrders(n, orders) {
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1);    //@ begin
  const after = Array.from({ length: n + 2 }, (_, i) => i + 1);     //@ begin
  let turned = false;                                               //@ begin
  const take = (x) => {
    after[before[x]] = after[x];
    before[after[x]] = before[x];
  };
  const put = (x, left) => {
    const right = after[left];
    before[x] = left;
    after[x] = right;
    after[left] = before[right] = x;
  };
  for (const [kind, x, y] of orders) {
    if (kind === 1) {
      turned = !turned;                                             //@ turn
      continue;
    }
    let left;
    if (kind === 2) {
      left = before[y] !== x ? before[y] : y;                       //@ swap
      take(y);                                                      //@ swap
      put(y, x);                                                    //@ swap
      take(x);                                                      //@ swap
    } else {
      take(x);                                                      //@ side
      left = (kind === 4) !== turned ? before[y] : y;               //@ side
    }
    put(x, left);                                                   //@ put
  }
  const row = [];                                                   //@ read
  let at = turned ? before[n + 1] : after[0];                       //@ read
  while (at >= 1 && at <= n) {                                      //@ read
    row.push(at);                                                   //@ read
    at = turned ? before[at] : after[at];                           //@ read
  }
  return row;                                                       //@ read
}
`,
        java: `
class Solution {
  static int[] before, after;

  static void take(int x) {
    after[before[x]] = after[x];
    before[after[x]] = before[x];
  }

  static void put(int x, int left) {
    int right = after[left];
    before[x] = left;
    after[x] = right;
    after[left] = before[right] = x;
  }

  static int[] rowAfterOrders(int n, int[][] orders) {
    before = new int[n + 2];
    after = new int[n + 2];
    for (int i = 0; i <= n + 1; i++) {                              //@ begin
      before[i] = i - 1;                                            //@ begin
      after[i] = i + 1;                                             //@ begin
    }
    boolean turned = false;                                         //@ begin
    for (int[] order : orders) {
      int kind = order[0], x = order[1], y = order[2], left;
      if (kind == 1) {
        turned = !turned;                                           //@ turn
        continue;
      }
      if (kind == 2) {
        left = before[y] != x ? before[y] : y;                      //@ swap
        take(y);                                                    //@ swap
        put(y, x);                                                  //@ swap
        take(x);                                                    //@ swap
      } else {
        take(x);                                                    //@ side
        left = (kind == 4) != turned ? before[y] : y;               //@ side
      }
      put(x, left);                                                 //@ put
    }
    int[] row = new int[n];                                         //@ read
    int at = turned ? before[n + 1] : after[0];                     //@ read
    for (int i = 0; i < n; i++) {                                   //@ read
      row[i] = at;                                                  //@ read
      at = turned ? before[at] : after[at];                         //@ read
    }
    return row;                                                     //@ read
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> rowAfterOrders(int n, vector<vector<int>>& orders) {
  vector<int> before(n + 2), after(n + 2);
  for (int i = 0; i <= n + 1; i++) {                                //@ begin
    before[i] = i - 1;                                              //@ begin
    after[i] = i + 1;                                               //@ begin
  }
  bool turned = false;                                              //@ begin
  auto take = [&](int x) {
    after[before[x]] = after[x];
    before[after[x]] = before[x];
  };
  auto put = [&](int x, int left) {
    int right = after[left];
    before[x] = left;
    after[x] = right;
    after[left] = before[right] = x;
  };
  for (auto& order : orders) {
    int kind = order[0], x = order[1], y = order[2], left;
    if (kind == 1) {
      turned = !turned;                                             //@ turn
      continue;
    }
    if (kind == 2) {
      left = before[y] != x ? before[y] : y;                        //@ swap
      take(y);                                                      //@ swap
      put(y, x);                                                    //@ swap
      take(x);                                                      //@ swap
    } else {
      take(x);                                                      //@ side
      left = (kind == 4) != turned ? before[y] : y;                 //@ side
    }
    put(x, left);                                                   //@ put
  }
  vector<int> row;                                                  //@ read
  int at = turned ? before[n + 1] : after[0];                       //@ read
  while (at >= 1 && at <= n) {                                      //@ read
    row.push_back(at);                                              //@ read
    at = turned ? before[at] : after[at];                           //@ read
  }
  return row;                                                       //@ read
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets that left and right change sides',
      js: `
function rowAfterOrders(n, orders) {
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1), after = Array.from({ length: n + 2 }, (_, i) => i + 1);
  const take = (x) => { after[before[x]] = after[x]; before[after[x]] = before[x]; };
  const put = (x, left) => { const right = after[left]; before[x] = left; after[x] = right; after[left] = before[right] = x; };
  let turned = false;
  for (const [kind, x, y] of orders) {
    if (kind === 1) { turned = !turned; continue; }
    let left;
    if (kind === 2) { left = before[y] !== x ? before[y] : y; take(y); put(y, x); take(x); }
    else { take(x); left = kind === 4 ? before[y] : y; }
    put(x, left);
  }
  const row = [];
  for (let at = turned ? before[n + 1] : after[0]; at >= 1 && at <= n; at = turned ? before[at] : after[at]) row.push(at);
  return row;
}
`,
    },
    {
      name: 'Swaps neighbours as if they stood apart',
      js: `
function rowAfterOrders(n, orders) {
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1), after = Array.from({ length: n + 2 }, (_, i) => i + 1);
  const tie = (a, b) => { after[a] = b; before[b] = a; };
  let turned = false;
  for (const [kind, x, y] of orders) {
    if (kind === 1) { turned = !turned; continue; }
    if (kind === 2) {
      const a = before[x], b = after[x], c = before[y], d = after[y];
      tie(a, y); tie(y, b); tie(c, x); tie(x, d);
      continue;
    }
    tie(before[x], after[x]);
    const left = (kind === 4) !== turned ? before[y] : y, right = after[left];
    tie(left, x); tie(x, right);
  }
  const row = [];
  for (let at = turned ? before[n + 1] : after[0]; at >= 1 && at <= n && row.length < n; at = turned ? before[at] : after[at]) row.push(at);
  return row;
}
`,
    },
    {
      name: 'Reads a turned row from the old side',
      js: `
function rowAfterOrders(n, orders) {
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1), after = Array.from({ length: n + 2 }, (_, i) => i + 1);
  const take = (x) => { after[before[x]] = after[x]; before[after[x]] = before[x]; };
  const put = (x, left) => { const right = after[left]; before[x] = left; after[x] = right; after[left] = before[right] = x; };
  let turned = false;
  for (const [kind, x, y] of orders) {
    if (kind === 1) { turned = !turned; continue; }
    let left;
    if (kind === 2) { left = before[y] !== x ? before[y] : y; take(y); put(y, x); take(x); }
    else { take(x); left = (kind === 4) !== turned ? before[y] : y; }
    put(x, left);
  }
  const row = [];
  for (let at = after[0]; at >= 1 && at <= n; at = after[at]) row.push(at);
  return row;
}
`,
    },
    {
      name: 'Looks for the place before the dancer is taken out',
      js: `
function rowAfterOrders(n, orders) {
  const row = Array.from({ length: n }, (_, i) => i + 1);
  for (const [kind, x, y] of orders) {
    const i = row.indexOf(x), j = row.indexOf(y);
    if (kind === 1) row.reverse();
    else if (kind === 2) { row[i] = y; row[j] = x; }
    else { row.splice(i, 1); row.splice(j + 4 - kind, 0, x); }
  }
  return row;
}
`,
    },
    {
      name: 'Leaves the old arrows to the dancer that moved',
      js: `
function rowAfterOrders(n, orders) {
  const before = Array.from({ length: n + 2 }, (_, i) => i - 1), after = Array.from({ length: n + 2 }, (_, i) => i + 1);
  const tie = (a, b) => { after[a] = b; before[b] = a; };
  let turned = false;
  for (const [kind, x, y] of orders) {
    if (kind === 1) { turned = !turned; continue; }
    if (kind === 2) {
      if (after[y] === x) { const a = before[y], d = after[x]; tie(a, x); tie(x, y); tie(y, d); continue; }
      if (after[x] === y) { const a = before[x], d = after[y]; tie(a, y); tie(y, x); tie(x, d); continue; }
      const a = before[x], b = after[x], c = before[y], d = after[y];
      tie(a, y); tie(y, b); tie(c, x); tie(x, d);
      continue;
    }
    const left = (kind === 4) !== turned ? before[y] : y, right = after[left];
    if (left === x || right === x) continue;
    tie(left, x); tie(x, right);
  }
  const row = [];
  for (let at = turned ? before[n + 1] : after[0]; at >= 1 && at <= n && row.length < n; at = turned ? before[at] : after[at]) row.push(at);
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping two neighbours with the usual four arrows', text: 'If `y` is the right neighbour of `x`, the rule “`y` gets the neighbours of `x`” makes `y` its own neighbour. Two dancers side by side need a rule of their own, or a swap made of two moves.', wrong: 'Swaps neighbours as if they stood apart', shows: { n: 3, orders: [[2, 1, 2]] } },
    { title: 'Left stays left in the arrows', text: 'After a turn the dancer you see on the left is the one behind in the arrows. So while the flag is set, kind 3 and kind 4 trade their meaning. A swap is the same from both sides.', wrong: 'Forgets that left and right change sides', shows: { n: 3, orders: [[1, 0, 0], [4, 1, 2]] } },
    { title: 'Using a place that is no longer true', text: 'In an array all dancers behind `x` move up when it is taken out. A place found before that is off by one, whenever `x` stood before `y`. With arrows the same happens if you ask for the neighbour of `y` while `x` still stands there.', wrong: 'Looks for the place before the dancer is taken out', shows: { n: 3, orders: [[4, 1, 3]] } },
    { title: 'Forgetting the gap', text: 'A dancer that moves belongs to two places for a moment. Tie its old neighbours together first. Otherwise the old left neighbour still leads to it, and part of the row is lost when it is read.', wrong: 'Leaves the old arrows to the dancer that moved', shows: { n: 4, orders: [[3, 1, 3]] } },
  ],
  questions: [
    { q: 'What are the places 0 and n + 1 good for?', a: 'They are posts at the two ends. The first dancer then has someone before it and the last one someone behind it, so no order needs a special case for the ends.' },
    { q: 'Could the turn be done in the arrows?', a: 'Yes, by exchanging the two arrows of every dancer, but that costs n steps for each turn. The flag costs one. This is a common trick: do not carry out a change for all, only note that it is there.' },
    { q: 'Why does no dancer have to be searched for?', a: 'The dancers are numbered from 1 to n, so the number leads directly to its two arrows in the lists. If they had names instead, a hash map from the name to the node would do the same.' },
    { q: 'What if somebody asks for the dancer at place k after each order?', a: 'A chain cannot jump to place k. A balanced tree that counts the dancers below each node finds it in log n steps and can also be cut and turned, but it is much more work.' },
  ],
  related: ['reverse-a-linked-list', 'move-to-the-front-of-a-pile'],
}
