const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (v) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} and ${v.at(-1)}`)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const onesOf = (row) => row.flatMap((v, c) => (v ? [c] : []))
// Do the ones of each row stand together in this order?
const fitsAll = (table, order) => table.every((row) => { const at = order.flatMap((c, k) => (row[c] ? [k] : [])); return !at.length || at.at(-1) - at[0] === at.length - 1 })
const rightOrder = (table, order) => Array.isArray(order) && order.length === table[0].length && new Set(order).size === order.length && order.every((c) => Number.isInteger(c) && c >= 0 && c < order.length) && fitsAll(table, order)
// What a row does to the tree: the lowest node above all ones, its kind, its parts, and whether an order is left
function bend(root, row) {
  paint(root, row)
  let top = root, lit
  for (;;) { lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : [])); if (lit.length !== 1) break; top = top.kids[lit[0]] }
  if (top.tone !== 1) return { top, kind: 'same', fine: true }
  const mixed = only(top, 1), full = only(top, 2), zeros = only(top, 0), before = draw(root), leavesBefore = leaves(root), bar = top.bar
  const kids = bar ? top.kids : [...mixed.slice(0, 1), ...group(top, 2), ...mixed.slice(1)], low = bar ? lit[0] : 0
  const parts = kids.flatMap((kid, k) => (k > low ? unfold(kid).reverse() : unfold(kid))), kind = parts.length === 1 ? 'bunch' : bar || !zeros.length ? 'whole' : 'part'
  if (kind === 'bunch') top.kids = [...zeros, ...parts]
  else if (kind === 'whole') { top.kids = parts; top.bar = true }
  else top.kids = [...zeros, join(parts, true)]
  return { top, kind, parts, mixed, full, bar, before, leavesBefore, above: leavesBefore.filter((c) => leaves(top).includes(c)), fine: parts.filter((p, k) => p.tone > (parts[k - 1]?.tone ?? 0)).length === 1 }
}
function bestOrder(table) {
  const root = { kids: table[0].map((_, c) => leaf(c)), bar: false, column: -1, tone: 0 }
  for (const row of table) bend(root, row)
  return leaves(root)
}
const TABLE = { type: 'grid', label: 'the table in this order of columns', look: 'table' }
const TREE = { type: 'tree', label: 'all orders that are still allowed' }
// The table with its columns in an order. `now` is a row, `done` is how many rows are finished
const sheet = (table, order, now = -1, tone = 'now', done = now) => {
  const marks = { [tone]: [], good: [] }
  table.forEach((row, r) => order.forEach((c, k) => { if (row[c] && r === now) marks[tone].push([r, k]); else if (row[c] && r < done) marks.good.push([r, k]) }))
  return { rows: table.map((row) => order.map((c) => row[c])), top: order.map(String), left: table.map((_, r) => String(r)), tone: marks }
}

// The tree of the second way, kept in plain objects
const leaf = (column) => ({ kids: [], bar: false, column, tone: 0 })
const join = (kids, bar) => ({ kids, bar, column: -1, tone: kids[0].tone })
const paint = (node, row) => { if (node.column >= 0) return (node.tone = 2 * row[node.column]); const tones = node.kids.map((kid) => paint(kid, row)); return (node.tone = tones.every((t) => t === tones[0]) ? tones[0] : 1) }
const only = (node, tone) => node.kids.filter((kid) => kid.tone === tone)
const group = (node, tone) => { const kids = only(node, tone); return kids.length < 2 ? kids : [join(kids, false)] }
const unfold = (node) => {
  if (node.tone !== 1) return [node]
  if (!node.bar) return [...group(node, 0), ...only(node, 1), ...group(node, 2)].flatMap(unfold)
  return (node.kids[0].tone > node.kids.at(-1).tone ? [...node.kids].reverse() : node.kids).flatMap(unfold)
}
const leaves = (node) => (node.column >= 0 ? [node.column] : node.kids.flatMap(leaves))
const draw = (root, tones = true) => {
  const cells = [], kids = [], tone = { now: [] }
  const walk = (node) => { const i = cells.length; cells.push(node.column >= 0 ? node.column : node.bar ? 'bar' : 'mix'); kids.push([]); if (tones && node.column >= 0 && node.tone === 2) tone.now.push(i); kids[i] = node.kids.map(walk); return i }
  return { root: walk(root), cells, kids, tone }
}

// Rows that fit to a hidden order: each one takes a piece of it, of a length between low and high
function hidden(r, high, wide, low, top) {
  const order = r.shuffle(range(0, wide))
  return range(0, high).map(() => { const size = r.int(low, Math.max(low, top)), from = r.int(0, Math.max(0, wide - size)), row = new Array(wide).fill(0); for (const c of order.slice(from, from + size)) row[c] = 1; return row })
}
const rowsOf = (wide, sets) => sets.map((set) => { const row = new Array(wide).fill(0); for (const c of set) row[c] = 1; return row })
// Two neighbours in each row, along a chain that stands in the table in no order
const chain = (n) => { const step = [7919, 7907, 7901].find((p) => n % p) ?? 1; return rowsOf(n, range(0, n).map((i) => (i ? [((i - 1) * step) % n, (i * step) % n] : [0]))) }

// Blocks of books that overlap in a single book, and rows that need several whole blocks. Book 0 stands in the middle of a block
function blocks(r, n) {
  const size = Math.max(3, Math.floor(Math.sqrt(n))), count = Math.max(1, Math.floor((n - 1) / (size - 1))), order = r.shuffle(range(1, n)), middle = (count >> 1) * (size - 1) + (size >> 1)
  order.splice(middle, 0, 0)
  return rowsOf(n, range(0, n).map((i) => { const from = i < count ? i : r.int(0, count - 1), to = i < count ? i : r.int(from, count - 1); return order.slice(from * (size - 1), (to + 1) * (size - 1) + 1) }))
}

export default {
  rank: 24011,
  title: 'Order the columns until all ones stand together',
  known: ['consecutive ones property'],
  also: ['consecutive ones', 'PQ-tree', 'PQ tree', 'interval matrix', 'interval hypergraph'],
  level: 'very hard',
  sections: ['sorting', 'tree-techniques'],
  parts: { matrices: 'tables-with-a-trick' },
  tags: ['matrix', 'tree', 'recursion', 'sorting'],
  topics: [],
  about: 'Put the books of a shelf into an order in which every reader finds all books of the own list side by side.',

  task: [
    'A reading room has one shelf. Each row of `table` stands for a reader and each column for a book. `table[r][c]` is 1 if reader `r` needs book `c`, otherwise 0. Every reader wants the own books side by side on the shelf.',
    'So put the columns into an order in which the ones of each row stand together, without a zero between them. Return the numbers of the columns from left to right, counted from 0.',
    'If several orders fit, each of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'orderColumns',
    takes: { table: { type: 'int[][]', label: 'Table', min: 0, max: 1, least: 1, upTo: 300, most: 7 } },
    gives: 'int[]',
    valid({ table }) {
      if (!table[0].length || table.some((row) => row.length !== table[0].length)) return 'All rows need the same length, at least 1.'
      if (table[0].length > 300) return 'The table may have up to 300 columns.'
    },
  },
  same: (got, want, { table }) => (want.length ? rightOrder(table, got) : Array.isArray(got) && got.length === 0),
  examples: [
    { in: { table: [[1, 1, 1, 0, 0, 0], [0, 1, 0, 0, 1, 1], [1, 1, 1, 0, 1, 0], [1, 1, 0, 0, 1, 0], [1, 1, 1, 1, 0, 0]] }, out: [5, 4, 1, 0, 2, 3], why: 'Reader 0 finds the books 1, 0 and 2 side by side, reader 1 finds 5, 4 and 1, and the others find theirs as well. Read from right to left, the order is right too.' },
    { in: { table: [[1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 1, 1]] }, out: [], why: 'Book 1 has to stand next to 0 and next to 2, so it stands between them. Then reader 2, who needs 0 and 2 but not 1, always finds a gap.' },
    { in: { table: [[0, 0, 1], [0, 0, 0]] }, out: [0, 1, 2], why: 'A single book is always together, and a reader without a wish is always content. So each order is right.' },
  ],
  limits: [
    { is: '1 to 300 rows', so: 'Every row forbids some orders. A single row that does not fit to the others is enough, and then there is no order at all.' },
    { is: '1 to 300 columns', so: 'The number of orders of 300 columns has more than 600 digits. So they can only be described together, not tried one by one.' },
  ],
  hints: [
    'Do not look for one order. Take the rows one after the other, and ask each time which orders are still allowed.',
    'After the first row, its columns form a bunch: inside it they can be mixed, and the bunch as a whole can be mixed with the other columns. How would you draw that as a tree?',
    'Now two rows overlap. The columns that only the first one needs, then the shared ones, then the ones that only the second one needs: these three parts cannot be mixed any more. What is the only thing that you can still do with them?',
  ],
  asks: {
    views: { table: TABLE },
    *steps({ table }) {
      const wide = range(0, table[0].length), order = bestOrder(table), bad = table.findIndex((row) => !fitsAll([row], wide))
      yield { say: `${many(table.length, 'reader')} and ${many(wide.length, 'book')}. Look at row ${bad}: this reader needs the books ${list(onesOf(table[bad]))}, and in between stands one that is not needed.`, table: sheet(table, wide, bad, 'bad', 0) }
      yield { say: 'Whole columns change places, so each change moves something in every row.', table: sheet(table, wide, 0, 'now', 0) }
      yield { say: `In the order ${order.join(', ')} the ones of every row stand side by side.`, table: sheet(table, order, -1, 'now', table.length) }
    },
  },
  hidden: [
    { name: 'A single book', in: { table: [[1], [0]] }, breaks: 'A table with one column. There is only one order, and it is right.' },
    { name: 'A single reader', in: { table: [[1, 0, 0, 1]] }, breaks: 'A table with one row. Its two books only have to come together.' },
    { name: 'Everybody wants everything', in: { table: [[1, 1, 1], [1, 1, 1]] }, breaks: 'Rows full of ones. They forbid nothing.' },
    { name: 'A ring of four readers', in: { table: rowsOf(5, [[0, 1], [1, 2], [2, 3], [3, 0]]) }, breaks: 'Looking only at two rows at a time. Any three of these readers can be served, but all four form a ring.', catches: ['Never says that there is no order'] },
    { name: 'One book with three neighbours', in: { table: rowsOf(4, [[0, 1], [0, 2], [0, 3]]) }, breaks: 'A book has only two sides. The third reader finds no free place next to it.', catches: ['Never says that there is no order'] },
    { name: 'A bar that has to be turned', in: { table: rowsOf(7, [[0, 1], [1, 2], [3, 4], [4, 5], [0, 5], [3, 6]]) }, breaks: 'Two bars that meet with the wrong ends. Turning one of them round brings the ends together.', catches: ['Never turns a bar round', 'Opens both rims the same way'] },
    { name: 'A bar that must not be mixed', in: { table: rowsOf(6, [[0, 1, 2], [2, 3, 4], [1, 2, 3], [0, 1], [4, 5]]) }, breaks: 'Forgetting what earlier rows have fixed. A later row must not pull them apart again.', catches: ['Mixes the branches of a bar as well'] },
    { name: 'Bunches in bunches', in: { table: rowsOf(7, [[6, 2, 4, 0, 5], [2, 4, 0], [4, 0], [5, 6], [0, 2], [6, 1]]) }, breaks: 'Opening the whole tree for a row that concerns only a small branch. Then the rest is fixed without need.', catches: ['Always begins at the root'] },
    { name: 'Same columns twice', in: { table: [[1, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 0, 1, 0]] }, breaks: 'Equal columns. Books 0 and 2 may change places, and both orders are right.' },
    { name: 'By chance, forty books', size: 40, make: (r, n) => ({ table: hidden(r, n, n, 2, 8) }), breaks: 'Sorting by a rule of thumb. In a shelf of this length it goes wrong somewhere.', catches: ['Sorts the columns as binary numbers', 'Puts the most similar column next'] },
    { name: 'Largest size, short lists', size: 300, make: (r, n) => ({ table: hidden(r, n, n, 2, 9) }), breaks: 'Greedy rules for the next book. Somewhere among 300 books, the most similar one is the wrong one.', catches: ['Puts the most similar column next', 'Sorts the columns as binary numbers'] },
    { name: 'Largest size, a long chain', size: 300, make: 'worst', breaks: 'Building a new tree for each row. The bar gets longer by one book each time, until it holds all 300.' },
    { name: 'Largest size, blocks in a row', size: 300, make: (r, n) => ({ table: blocks(r, n) }), breaks: 'Trying one order after the other. Who begins inside a block in the middle has lost already, but sees it only when the block is almost full.', catches: ['try-order-after-order'] },
    { name: 'Largest size, long lists', size: 300, make: (r, n) => ({ table: hidden(r, n, n, Math.ceil(n / 4), Math.ceil(n / 2)) }), breaks: 'Rows that overlap with almost all others. Each of them opens branches on both sides.', catches: ['try-order-after-order'] },
    { name: 'Largest size, the last reader spoils it', size: 300, make: (r, n) => { const table = hidden(r, n, n, 2, 9), last = table[n - 1].fill(0); const ring = onesOf(table[0]); table[1].fill(0); table[2].fill(0); const out = range(0, n).find((c) => !ring.includes(c)); table[1][ring[0]] = table[1][out] = 1; last[ring[1]] = last[out] = 1; table[0].fill(0); table[0][ring[0]] = table[0][ring[1]] = 1; return { table } }, breaks: 'An order that seems to work until the last row. It closes a ring, so there is none at all.', catches: ['try-order-after-order', 'Never says that there is no order'] },
  ],
  random(r) {
    const wide = r.int(1, 7), high = r.int(1, 6), table = hidden(r, high, wide, Math.min(wide, r.int(1, 2)), Math.max(1, wide - r.int(1, 2)))
    for (let k = r.pick([0, 0, 1, 2]); k > 0; k--) { const row = r.int(0, high - 1), c = r.int(0, wide - 1); table[row][c] = 1 - table[row][c] }
    return { table }
  },
  worst: (n) => ({ table: chain(n) }),

  approaches: [
    {
      id: 'try-order-after-order',
      name: 'Place the books from left to right',
      time: 'O(w! · h)', space: 'O(h + w)', growth: false,
      cost: 'Let w be the number of columns and h the number of rows. In the worst case all orders are tried, and each place looks at all rows. With 12 books that can be hundreds of millions of steps, with 300 there is no hope.',
      idea: [
        'Fill the shelf from left to right, one book at a time. For each row, remember how many of its ones have a place already.',
        'A row that has begun but is not complete needs its next book at once, otherwise there is a gap. So a book fits only if it belongs to all such rows. If no book fits, take the last one away and try another one.',
      ],
      right: 'All orders are tried, except those that begin with a gap in some row. And a gap never closes again, whatever comes later. So if there is a fitting order, it is found.',
      use: 'For up to ten or twelve columns, and to check a quicker program. The early look at the open rows saves most of the work, but not when the mistake was made at the beginning.',
      views: { table: TABLE },
      *steps({ table }) {
        let gone = []
        const wide = table[0].length, total = table.map((row) => onesOf(row).length), seen = table.map(() => 0), order = [], open = () => table.flatMap((_, r) => (seen[r] && seen[r] < total[r] ? [r] : []))
        const show = (tone) => { const rest = range(0, wide).filter((c) => !order.includes(c)), all = [...order, ...rest], marks = { [tone]: [], kept: [] }; table.forEach((row, r) => order.forEach((c, k) => { if (row[c]) marks[k === order.length - 1 ? tone : 'kept'].push([r, k]) })); return { rows: table.map((row) => all.map((c, k) => (k < order.length ? row[c] : ''))), top: all.map((c, k) => (k < order.length ? String(c) : '')), left: table.map((_, r) => String(r)), tone: marks } }
        const fits = (c) => table.every((row, r) => row[c] || !seen[r] || seen[r] === total[r])
        function* place() {
          if (order.length === wide) { yield { at: 'done', say: 'All books stand on the shelf, and no row has a gap.', vars: {}, table: show('good') }; return true }
          for (let c = 0; c < wide; c++) {
            if (order.includes(c) || !fits(c)) continue
            order.push(c); table.forEach((row, r) => { seen[r] += row[c] })
            const wait = open(), none = order.length < wide && !range(0, wide).some((v) => !order.includes(v) && fits(v))
            yield { at: !gone.length ? ['try', 'place'] : ['back', 'try', 'place'], say: `${!gone.length ? '' : gone.length === 1 ? `Book ${gone[0]} goes back. ` : `Books ${list(gone)} go back. `}Book ${c} comes to place ${order.length - 1}. ${wait.length ? `${wait.length === 1 ? 'Row' : 'Rows'} ${list(wait)} ${wait.length === 1 ? 'is' : 'are'} not complete${none ? ', and no book that is left belongs to all of them' : ''}.` : 'No row is open.'}`, vars: {}, table: show(none ? 'bad' : 'now') }
            gone = []
            if (yield* place()) return true
            gone.push(order.pop()); table.forEach((row, r) => { seen[r] -= row[c] })
          }
          return false
        }
        return (yield* place()) ? order : []
      },
      code: {
        python: `
def order_columns(table):
    wide = len(table[0])
    total = [sum(row) for row in table]
    seen = [0] * len(table)              # ones of each row that have a place
    order, used = [], [False] * wide

    def fits(c):                         # a row that has begun needs its next one now
        for r, row in enumerate(table):
            if not row[c] and 0 < seen[r] < total[r]:
                return False
        return True

    def place():
        if len(order) == wide:
            return True                  #@ done
        for c in range(wide):
            if used[c] or not fits(c):   #@ try
                continue
            used[c] = True               #@ place
            order.append(c)              #@ place
            for r, row in enumerate(table):
                seen[r] += row[c]        #@ place
            if place():
                return True
            used[c] = False              #@ back
            order.pop()                  #@ back
            for r, row in enumerate(table):
                seen[r] -= row[c]        #@ back
        return False

    return order if place() else []
`,
        js: `
function orderColumns(table) {
  const wide = table[0].length;
  const total = table.map((row) => row.reduce((sum, v) => sum + v, 0));
  const seen = table.map(() => 0);       // ones of each row that have a place
  const order = [], used = new Array(wide).fill(false);

  // A row that has begun needs its next one now.
  function fits(c) {
    return table.every((row, r) => row[c] || seen[r] === 0 || seen[r] === total[r]);
  }

  function place() {
    if (order.length === wide) return true;                  //@ done
    for (let c = 0; c < wide; c++) {
      if (used[c] || !fits(c)) continue; //@ try
      used[c] = true;                    //@ place
      order.push(c);                     //@ place
      table.forEach((row, r) => { seen[r] += row[c]; });     //@ place
      if (place()) return true;
      used[c] = false;                   //@ back
      order.pop();                       //@ back
      table.forEach((row, r) => { seen[r] -= row[c]; });     //@ back
    }
    return false;
  }

  return place() ? order : [];
}
`,
        java: `
class Solution {
  static int[][] table;
  static int[] seen, total, order;       // seen: ones of each row that have a place
  static boolean[] used;

  // A row that has begun needs its next one now.
  static boolean fits(int c) {
    for (int r = 0; r < table.length; r++) {
      if (table[r][c] == 0 && seen[r] > 0 && seen[r] < total[r]) return false;
    }
    return true;
  }

  static boolean place(int k) {
    if (k == order.length) return true;  //@ done
    for (int c = 0; c < order.length; c++) {
      if (used[c] || !fits(c)) continue; //@ try
      used[c] = true;                    //@ place
      order[k] = c;                      //@ place
      for (int r = 0; r < table.length; r++) seen[r] += table[r][c];                 //@ place
      if (place(k + 1)) return true;
      used[c] = false;                   //@ back
      for (int r = 0; r < table.length; r++) seen[r] -= table[r][c];                 //@ back
    }
    return false;
  }

  static int[] orderColumns(int[][] given) {
    table = given;
    seen = new int[table.length];
    total = new int[table.length];
    order = new int[table[0].length];
    used = new boolean[order.length];
    for (int r = 0; r < table.length; r++) {
      for (int v : table[r]) total[r] += v;
    }
    return place(0) ? order : new int[0];
  }
}
`,
        cpp: `
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

vector<int> orderColumns(const vector<vector<int>>& table) {
  int high = table.size(), wide = table[0].size();
  vector<int> total, seen(high), order;  // seen: ones of each row that have a place
  vector<bool> used(wide);
  for (const auto& row : table) total.push_back(accumulate(row.begin(), row.end(), 0));

  // A row that has begun needs its next one now.
  auto fits = [&](int c) {
    for (int r = 0; r < high; r++) {
      if (!table[r][c] && seen[r] > 0 && seen[r] < total[r]) return false;
    }
    return true;
  };

  function<bool()> place = [&]() {
    if ((int)order.size() == wide) return true;              //@ done
    for (int c = 0; c < wide; c++) {
      if (used[c] || !fits(c)) continue; //@ try
      used[c] = true;                    //@ place
      order.push_back(c);                //@ place
      for (int r = 0; r < high; r++) seen[r] += table[r][c]; //@ place
      if (place()) return true;
      used[c] = false;                   //@ back
      order.pop_back();                  //@ back
      for (int r = 0; r < high; r++) seen[r] -= table[r][c]; //@ back
    }
    return false;
  };

  if (!place()) return {};
  return order;
}
`,
      },
    },
    {
      id: 'a-tree-of-all-allowed-orders',
      name: 'Keep all allowed orders in a tree',
      time: 'O(h · w)', space: 'O(h · w)', growth: false,
      cost: 'For each of the h rows, all nodes of the tree are looked at once. It has w leaves, and each other node has at least two branches, so there are fewer than 2 · w nodes. For 300 rows and 300 columns that is less than a million steps.',
      idea: [
        'The leaves of the tree are the columns. Two kinds of nodes hold them together. At a **mix** node the branches may stand in any order. At a bar their order is fixed, and only the whole bar can be turned round. In the beginning there is one mix node with all columns.',
        'For a row, colour the leaves with a one, and go down to the lowest node that has all of them below it. Only this part has to change. At a mix node, the branches with nothing but ones become a bunch of their own.',
        'A branch can also hold ones and zeros. It is opened: its zeros go to the outside and its ones to the inside, next to the other ones. From then on these parts form a bar. If ones still have a zero between them, no order is left. In the end, read the leaves from left to right.',
      ],
      right: 'After each row, the tree allows exactly the orders that suit all rows so far. A bunch keeps the ones together and forbids nothing else. A mixed branch can only stand at the rim of the ones, with its own ones towards them, and then only turning the whole is free. So if the tree falls apart, no order has been forgotten.',
      use: 'When many wishes have to hold at the same time and new ones come in one by one. The same tree tells whether a network can be drawn without crossings, and it puts pieces of a long text or chain into their order.',
      views: { table: TABLE, tree: TREE },
      *steps({ table }) {
        const root = { kids: table[0].map((_, c) => leaf(c)), bar: false, column: -1, tone: 0 }
        for (const [r, row] of table.entries()) {
          const ones = onesOf(row), now = () => sheet(table, leaves(root), r), { top, kind, parts, mixed, full, bar, before, leavesBefore, above, fine } = bend(root, row)
          if (kind === 'same') { yield { at: ['paint', 'top'], say: ones.length ? `Row ${r} needs ${list(ones)}. They stand together in each order that the tree allows, so nothing changes.` : `Row ${r} needs nothing, so nothing changes.`, vars: {}, table: now(), tree: draw(root) }; continue }
          yield { at: ['paint', 'top'], say: `Row ${r} needs ${list(ones)}. The lowest node above all of them is ${top === root ? 'the root' : `the ${bar ? 'bar' : 'mix'} node above ${list(above)}`}.${mixed.length ? ` There, ${mixed.length === 1 ? 'one branch is' : `${mixed.length} branches are`} mixed.` : ''}`, vars: {}, table: sheet(table, leavesBefore, r), tree: before }
          const row2 = parts.map((p) => leaves(p).join(' ')).join(' | ')
          const say = !fine ? `Opened as well as possible, the parts are ${row2}. The ones still have a gap, so there is no order.`
            : kind === 'bunch' ? `${full.length === 2 ? 'Both' : `All ${full.length}`} branches with ones move under a mix node of their own. Nothing else is fixed.`
              : `${mixed.length ? 'Zeros go to the outside, ones to the inside. ' : ''}The parts ${row2} form a bar, which can only be turned round.`
          yield { at: ['open', kind, ...(fine ? [] : ['none'])], say, vars: {}, table: now(), tree: draw(root) }
          if (!fine) return []
        }
        const order = leaves(root)
        yield { at: 'read', say: `All rows are done, and each order that this tree allows is right. From left to right, the leaves are ${order.join(', ')}.`, vars: {}, table: sheet(table, order, -1, 'now', table.length), tree: draw(root, false) }
        return order
      },
      code: {
        python: `
class Node:
    def __init__(self, kids, tone=0, bar=False, column=-1):
        self.kids, self.tone, self.bar, self.column = kids, tone, bar, column

def order_columns(table):
    def paint(node, row):                # 0: only zeros below, 2: only ones, 1: both
        if node.column >= 0:
            node.tone = 2 * row[node.column]
        else:
            tones = {paint(kid, row) for kid in node.kids}   #@ paint
            node.tone = tones.pop() if len(tones) == 1 else 1                        #@ paint
        return node.tone

    def branches(node, tone):            # those of one tone, if not mixed as a single branch
        kids = [kid for kid in node.kids if kid.tone == tone]
        return kids if len(kids) < 2 or tone == 1 else [Node(kids, tone)]

    def unfold(node, turned):            # the parts of a mixed branch: zeros left, ones right
        if node.tone != 1:
            return [node]
        kids = node.kids
        if not node.bar:
            kids = branches(node, 0) + branches(node, 1) + branches(node, 2)
        elif kids[0].tone > kids[-1].tone:
            kids = kids[::-1]
        parts = [part for kid in kids for part in unfold(kid, False)]
        return parts[::-1] if turned else parts

    root = Node([Node([], column=c) for c in range(len(table[0]))])
    for row in table:
        paint(root, row)                 #@ paint
        top = root                       #@ top
        while True:                      # down to the lowest node above all ones
            lit = [k for k, kid in enumerate(top.kids) if kid.tone]                  #@ top
            if len(lit) != 1:
                break
            top = top.kids[lit[0]]
        if top.tone != 1:
            continue                     # they stand together already
        kids, low = top.kids, lit[0]
        if not top.bar:
            mixed, low = branches(top, 1), 0
            kids = mixed[:1] + branches(top, 2) + mixed[1:]
        parts = []
        for k, kid in enumerate(kids):   #@ open
            parts += unfold(kid, k > low)                    #@ open
        zeros = [kid for kid in top.kids if kid.tone == 0]
        if len(parts) == 1:
            top.kids = zeros + parts     #@ bunch
        elif top.bar or not zeros:
            top.kids, top.bar = parts, True                  #@ whole
        else:
            top.kids = zeros + [Node(parts, bar=True)]       #@ part
        tones = [part.tone for part in parts]
        first, ones = tones.index(2), tones.count(2)
        if tones[first:first + ones] != [2] * ones:
            return []                    #@ none

    order = []
    def read(node):
        if node.column >= 0:
            order.append(node.column)    #@ read
        for kid in node.kids:            #@ read
            read(kid)
    read(root)
    return order
`,
        js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));                  //@ paint
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);                       //@ paint
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (!node.bar) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    else if (kids[0].tone > kids.at(-1).tone) kids.reverse();
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);                    //@ paint
    let top = root, lit;                 //@ top
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));                     //@ top
      if (lit.length !== 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, k > low));                    //@ open
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];   //@ bunch
    } else if (top.bar || !zeros.length) {
      top.kids = parts;                  //@ whole
      top.bar = true;                    //@ whole
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];         //@ part
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) return [];           //@ none
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);           //@ read
    node.kids.forEach(read);             //@ read
  })(root);
  return order;
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    List<Node> kids = new ArrayList<>();
    boolean bar;
    int column = -1, tone;
  }
  static Node branch(List<Node> kids, int tone, boolean bar) {
    Node node = new Node();
    node.kids = kids;
    node.tone = tone;
    node.bar = bar;
    return node;
  }

  // 0: only zeros below, 2: only ones, 1: both.
  static int paint(Node node, int[] row) {
    if (node.column >= 0) return node.tone = 2 * row[node.column];
    int seen = 0;                        // one bit for each tone
    for (Node kid : node.kids) seen |= 1 << paint(kid, row); //@ paint
    return node.tone = seen == 1 ? 0 : seen == 4 ? 2 : 1;    //@ paint
  }

  // Those of one tone, if not mixed as a single branch.
  static List<Node> branches(Node node, int tone) {
    List<Node> kids = new ArrayList<>(node.kids);
    kids.removeIf(kid -> kid.tone != tone);
    return kids.size() < 2 || tone == 1 ? kids : List.of(branch(kids, tone, false));
  }

  // The parts of a mixed branch: zeros left, ones right.
  static List<Node> unfold(Node node, boolean turned) {
    if (node.tone != 1) return List.of(node);
    List<Node> kids = new ArrayList<>(), parts = new ArrayList<>();
    if (node.bar) kids.addAll(node.kids);
    else for (int tone = 0; tone < 3; tone++) kids.addAll(branches(node, tone));
    if (kids.get(0).tone > kids.get(kids.size() - 1).tone) Collections.reverse(kids);
    for (Node kid : kids) parts.addAll(unfold(kid, false));
    if (turned) Collections.reverse(parts);
    return parts;
  }

  static int[] orderColumns(int[][] table) {
    Node root = new Node();
    for (int c = 0; c < table[0].length; c++) {
      root.kids.add(new Node());
      root.kids.get(c).column = c;
    }
    for (int[] row : table) {
      paint(root, row);                  //@ paint
      Node top = root;                   //@ top
      while (true) {                     // down to the lowest node above all ones
        List<Node> lit = new ArrayList<>(top.kids);          //@ top
        lit.removeIf(kid -> kid.tone == 0);                  //@ top
        if (lit.size() != 1) break;
        top = lit.get(0);
      }
      if (top.tone != 1) continue;       // they stand together already
      List<Node> kids = top.kids, parts = new ArrayList<>(), zeros = new ArrayList<>(kids);
      if (!top.bar) {
        kids = branches(top, 1);
        kids.addAll(Math.min(1, kids.size()), branches(top, 2));
      }
      boolean turned = false;            // true behind the first branch with ones
      for (Node kid : kids) {            //@ open
        parts.addAll(unfold(kid, turned));                   //@ open
        turned |= kid.tone > 0;          //@ open
      }
      zeros.removeIf(kid -> kid.tone > 0);
      if (parts.size() == 1) zeros.addAll(parts);            //@ bunch
      else if (top.bar || zeros.isEmpty()) top.bar = true;   //@ whole
      else zeros.add(branch(parts, 0, true));                //@ part
      top.kids = top.bar ? parts : zeros;
      int runs = 0;                      // how often do ones begin?
      for (int k = 0; k < parts.size(); k++) {
        if (parts.get(k).tone > (k > 0 ? parts.get(k - 1).tone : 0)) runs++;
      }
      if (runs != 1) return new int[0];  //@ none
    }
    List<Integer> order = new ArrayList<>();
    read(root, order);
    return order.stream().mapToInt(c -> c).toArray();
  }

  static void read(Node node, List<Integer> order) {
    if (node.column >= 0) order.add(node.column);            //@ read
    for (Node kid : node.kids) read(kid, order);             //@ read
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

struct Node {
  vector<Node*> kids;
  int tone, column;
  bool bar;
};
using List = vector<Node*>;
deque<Node> pool;
Node* make(const List& kids, int tone, bool bar, int column = -1) {
  pool.push_back({kids, tone, column, bar});
  return &pool.back();
}

void append(List& to, const List& more) { to.insert(to.end(), more.begin(), more.end()); }

// 0: only zeros below, 2: only ones, 1: both.
int paint(Node* node, const vector<int>& row) {
  if (node->column >= 0) return node->tone = 2 * row[node->column];
  int seen = 0;                          // one bit for each tone
  for (Node* kid : node->kids) seen |= 1 << paint(kid, row); //@ paint
  return node->tone = seen == 1 ? 0 : seen == 4 ? 2 : 1;     //@ paint
}

// Those of one tone, if not mixed as a single branch.
List branches(Node* node, int tone) {
  List kids;
  for (Node* kid : node->kids) if (kid->tone == tone) kids.push_back(kid);
  return kids.size() < 2 || tone == 1 ? kids : List{make(kids, tone, false)};
}

// The parts of a mixed branch: zeros left, ones right.
List unfold(Node* node, bool turned) {
  if (node->tone != 1) return {node};
  List kids, parts;
  if (node->bar) kids = node->kids;
  else for (int tone = 0; tone < 3; tone++) append(kids, branches(node, tone));
  if (kids[0]->tone > kids.back()->tone) reverse(kids.begin(), kids.end());
  for (Node* kid : kids) append(parts, unfold(kid, false));
  if (turned) reverse(parts.begin(), parts.end());
  return parts;
}

void read(Node* node, vector<int>& order) {
  if (node->column >= 0) order.push_back(node->column);      //@ read
  for (Node* kid : node->kids) read(kid, order);             //@ read
}

vector<int> orderColumns(const vector<vector<int>>& table) {
  Node* root = make({}, 0, false);
  for (size_t c = 0; c < table[0].size(); c++) root->kids.push_back(make({}, 0, false, c));
  for (const auto& row : table) {
    paint(root, row);                    //@ paint
    Node* top = root;                    //@ top
    while (true) {                       // down to the lowest node above all ones
      List lit;                          //@ top
      for (Node* kid : top->kids) if (kid->tone) lit.push_back(kid);                 //@ top
      if (lit.size() != 1) break;
      top = lit[0];
    }
    if (top->tone != 1) continue;        // they stand together already
    List kids = top->kids, parts, zeros;
    for (Node* kid : kids) if (!kid->tone) zeros.push_back(kid);
    if (!top->bar) {
      List ones = branches(top, 2);
      kids = branches(top, 1);
      kids.insert(kids.begin() + !kids.empty(), ones.begin(), ones.end());
    }
    bool turned = false;                 // true behind the first branch with ones
    for (Node* kid : kids) {             //@ open
      append(parts, unfold(kid, turned));                    //@ open
      turned |= kid->tone > 0;           //@ open
    }
    if (parts.size() == 1) append(zeros, parts);             //@ bunch
    else if (top->bar || zeros.empty()) top->bar = true;     //@ whole
    else zeros.push_back(make(parts, 0, true));              //@ part
    top->kids = top->bar ? parts : zeros;
    int runs = 0;                        // how often do ones begin?
    for (size_t k = 0; k < parts.size(); k++) {
      runs += parts[k]->tone > (k ? parts[k - 1]->tone : 0);
    }
    if (runs != 1) return {};            //@ none
  }
  vector<int> order;
  read(root, order);
  return order;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Sorts the columns as binary numbers',
      js: `
function orderColumns(table) {
  const word = (c) => table.map((row) => row[c]).join('');
  const order = table[0].map((_, c) => c).sort((a, b) => (word(a) < word(b) ? 1 : word(a) > word(b) ? -1 : a - b));
  const fits = table.every((row) => {
    const ones = order.flatMap((c, k) => (row[c] ? [k] : []));
    return !ones.length || ones.at(-1) - ones[0] === ones.length - 1;
  });
  return fits ? order : [];
}
`,
    },
    {
      name: 'Puts the most similar column next',
      js: `
function orderColumns(table) {
  const order = [0], left = new Set(table[0].map((_, c) => c).slice(1));
  while (left.size) {
    let best = -1, least = Infinity;
    for (const c of left) {
      const away = table.filter((row) => row[c] !== row[order.at(-1)]).length;
      if (away < least) { least = away; best = c; }
    }
    order.push(best);
    left.delete(best);
  }
  const fits = table.every((row) => {
    const ones = order.flatMap((c, k) => (row[c] ? [k] : []));
    return !ones.length || ones.at(-1) - ones[0] === ones.length - 1;
  });
  return fits ? order : [];
}
`,
    },
    {
      name: 'Never turns a bar round',
      js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (!node.bar) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);
    let top = root, lit;
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));
      if (lit.length !== 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, k > low));
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];
    } else if (top.bar || !zeros.length) {
      top.kids = parts;
      top.bar = true;
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) return [];
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);
    node.kids.forEach(read);
  })(root);
  return order;
}
`,
    },
    {
      name: 'Mixes the branches of a bar as well',
      js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (node.kids.length) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);
    let top = root, lit;
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));
      if (lit.length !== 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    top.bar = false;
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, k > low));
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];
    } else if (top.bar || !zeros.length) {
      top.kids = parts;
      top.bar = true;
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) return [];
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);
    node.kids.forEach(read);
  })(root);
  return order;
}
`,
    },
    {
      name: 'Opens both rims the same way',
      js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (!node.bar) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    else if (kids[0].tone > kids.at(-1).tone) kids.reverse();
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);
    let top = root, lit;
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));
      if (lit.length !== 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, false));
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];
    } else if (top.bar || !zeros.length) {
      top.kids = parts;
      top.bar = true;
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) return [];
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);
    node.kids.forEach(read);
  })(root);
  return order;
}
`,
    },
    {
      name: 'Always begins at the root',
      js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (!node.bar) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    else if (kids[0].tone > kids.at(-1).tone) kids.reverse();
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);
    let top = root, lit;
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));
      if (lit.length !== 1 || top.kids[lit[0]].tone === 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, k > low));
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];
    } else if (top.bar || !zeros.length) {
      top.kids = parts;
      top.bar = true;
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) return [];
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);
    node.kids.forEach(read);
  })(root);
  return order;
}
`,
    },
    {
      name: 'Never says that there is no order',
      js: `
function orderColumns(table) {
  const branch = (kids, tone, bar) => ({ kids, tone, bar, column: -1 });

  // 0: only zeros below, 2: only ones, 1: both.
  function paint(node, row) {
    if (node.column >= 0) return (node.tone = 2 * row[node.column]);
    const tones = new Set(node.kids.map((kid) => paint(kid, row)));
    return (node.tone = tones.size === 1 ? [...tones][0] : 1);
  }
  // Those of one tone, if not mixed as a single branch.
  function branches(node, tone) {
    const kids = node.kids.filter((kid) => kid.tone === tone);
    return kids.length < 2 || tone === 1 ? kids : [branch(kids, tone, false)];
  }
  // The parts of a mixed branch: zeros left, ones right.
  function unfold(node, turned) {
    if (node.tone !== 1) return [node];
    let kids = [...node.kids];
    if (!node.bar) kids = [0, 1, 2].flatMap((tone) => branches(node, tone));
    else if (kids[0].tone > kids.at(-1).tone) kids.reverse();
    const parts = kids.flatMap((kid) => unfold(kid, false));
    return turned ? parts.reverse() : parts;
  }

  const root = branch([], 0, false);
  table[0].forEach((_, column) => root.kids.push({ ...branch([], 0, false), column }));
  for (const row of table) {
    paint(root, row);
    let top = root, lit;
    for (;;) {                           // down to the lowest node above all ones
      lit = top.kids.flatMap((kid, k) => (kid.tone ? [k] : []));
      if (lit.length !== 1) break;
      top = top.kids[lit[0]];
    }
    if (top.tone !== 1) continue;        // they stand together already
    let { kids } = top, low = lit[0];
    if (!top.bar) {
      const mixed = branches(top, 1);
      kids = [...mixed.slice(0, 1), ...branches(top, 2), ...mixed.slice(1)];
      low = 0;
    }
    const parts = kids.flatMap((kid, k) => unfold(kid, k > low));
    const zeros = top.kids.filter((kid) => kid.tone === 0);
    if (parts.length === 1) {
      top.kids = [...zeros, ...parts];
    } else if (top.bar || !zeros.length) {
      top.kids = parts;
      top.bar = true;
    } else {
      top.kids = [...zeros, branch(parts, 0, true)];
    }
    let runs = 0, last = 0;              // how often do ones begin?
    for (const { tone } of parts) {
      if (tone > last) runs++;
      last = tone;
    }
    if (runs !== 1) continue;
  }

  const order = [];
  (function read(node) {
    if (node.column >= 0) order.push(node.column);
    node.kids.forEach(read);
  })(root);
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting the columns', text: 'Read each column as a binary number and sort: that puts similar columns side by side, but only from the view of the first rows. A later row can need two columns that the first row has sent to different ends.', wrong: 'Sorts the columns as binary numbers', shows: { table: [[1, 1, 0, 0], [1, 0, 1, 0], [0, 0, 1, 1]] } },
    { title: 'Bars that are not turned', text: 'A bar has two directions, and both are allowed. If its ones stand at the wrong end, turn it round before you say that there is a gap.', wrong: 'Never turns a bar round', shows: { table: [[1, 1, 0, 0, 0], [0, 1, 1, 0, 0], [1, 0, 0, 1, 0]] } },
    { title: 'Opening more than needed', text: 'Only the branch below the lowest common node has to change. Whoever opens the tree from the root fixes places that no row has asked for, and a later row fails for no reason.', wrong: 'Always begins at the root', shows: { table: [[1, 1, 0, 1, 1], [1, 1, 0, 0, 0], [1, 0, 0, 0, 1]] } },
    { title: 'An order that does not fit', text: 'The tree always gives some order, also when a row has just torn it. So check after each row whether its ones have come together.', wrong: 'Never says that there is no order', shows: { table: [[1, 1, 0, 0], [0, 1, 0, 1], [1, 0, 0, 1]] } },
  ],
  questions: [
    { q: 'Why is a mixed branch opened with its ones to the inside?', a: 'The ones of the row have to form one block. A branch that holds zeros as well can only lie at the edge of this block. Its ones have to touch the others, so its zeros go to the far side.' },
    { q: 'Why can there be at most two mixed branches?', a: 'A block has two ends, and each mixed branch needs one of them. With three of them, one would lie in the middle, and its zeros would make a gap. The check for a gap finds that by itself.' },
    { q: 'How many orders does the tree allow?', a: 'Multiply over all nodes: a mix node with 3 branches gives 3 · 2 · 1 orders, and a bar always gives 2. For sample 1 all readers together leave only two, the one shown and the same from right to left.' },
    { q: 'Can the order of the rows change the result?', a: 'It can change which fitting order comes out and how the tree looks on the way. Whether there is an order does not depend on it, because the tree always holds all orders that suit the rows so far.' },
    { q: 'What about ones that stand together in a ring?', a: 'If the shelf is a round one, choose a column and turn over all rows that have a one there, so that ones become zeros. Ones together in a ring means the same as zeros together, and then the method for a straight shelf works.' },
  ],
  related: ['turn-off-all-the-lamps', 'swap-rows-and-columns'],
}
