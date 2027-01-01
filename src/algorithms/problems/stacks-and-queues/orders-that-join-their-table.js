const BILLION = 1000000000
const times = (k, f) => Array.from({ length: Math.max(0, k) }, (_, i) => f(i))
const cooks = (k) => times(k, () => ['cook'])
// The waiting orders as the kitchen sees them, [table, dish] from front to back: the plain way, for the drawings
const join = (waiting, table, dish) => {
  const last = waiting.findLastIndex(([t]) => t === table), at = last < 0 ? waiting.length : last + 1
  waiting.splice(at, 0, [table, dish])
  return at
}
const words = (waiting) => waiting.map(([t, d]) => `${t}:${d}`)

export default {
  rank: 10012,
  title: 'Orders that join their table',
  also: ['team queue', 'group queue', 'queue of queues'],
  level: 'medium',
  sections: ['hashing'],
  parts: { 'stacks-and-queues': 'simulate', hashing: 'hash-maps-and-caches' },
  tags: ['queue', 'hash map', 'simulation'],
  topics: ['queues', 'hash-tables'],
  about: 'A new order in the kitchen goes right behind the last one of the same table. Which dish is cooked next?',

  task: [
    'In a small kitchen the orders hang in a row, and the cook always takes the one in front. So that a table can eat together, a new order does not always go to the end. If orders of the same table are still hanging there, it goes directly behind the last one of them. Only if there is none, it goes to the end of the row.',
    'Build a class `KitchenQueue`. `order(table, dish)` hangs up the order of a dish for a table. `cook()` takes the order in front away and returns its dish, or -1 if nothing hangs there.',
    'Tables and dishes are numbers of the till, so they can be large. When the last order of a table has been cooked and the table orders again, it begins at the end of the row like anybody new.',
  ],
  call: {
    kind: 'class',
    name: 'KitchenQueue',
    takes: { calls: { type: 'calls', label: 'Orders and cooking, in turn', min: 1, max: BILLION, least: 1, upTo: 200000, most: 14 } },
    does: { order: { takes: { table: 'int', dish: 'int' } }, cook: { gives: 'int' } },
  },
  examples: [
    { in: { calls: [['order', 4, 11], ['order', 7, 12], ['order', 4, 13], ['cook'], ['order', 7, 14], ['order', 4, 15], ['cook'], ['cook'], ['order', 4, 16], ['cook'], ['cook'], ['cook']] }, out: [null, null, null, 11, null, null, 13, 15, null, 12, 14, 16], why: 'Dish 13 passes the 12, because 11 of the same table still hangs there. After 15 nothing of table 4 is left. So 16 goes to the end, behind the two orders of table 7.' },
    { in: { calls: [['order', 3, 21], ['order', 1, 22], ['order', 2, 23], ['cook'], ['cook'], ['cook']] }, out: [null, null, null, 21, 22, 23], why: 'Three different tables. Nobody has anyone to join, so they are cooked in the order in which they came.' },
    { in: { calls: [['cook'], ['order', 5, 8], ['cook'], ['cook']] }, out: [-1, null, 8, -1], why: 'At the beginning nothing hangs there, and after dish 8 nothing is left.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'If each order looks through the row for its table, that can be more than 10 billion looks.' },
    { is: 'Tables and dishes between 1 and 1,000,000,000', so: 'A list with one place for each possible table would be far too long. Use a map.' },
  ],
  hints: [
    'Look at the row at any moment. Can the orders of one table ever be split by the order of another?',
    'So the row is made of blocks. Which two places can a new order go to, and how do you find them without searching?',
    'Only the order of the tables and the order within each table have to be kept. What happens to a table whose last order is cooked?',
  ],
  asks: {
    views: { row: { type: 'queue', label: 'table:dish, the left one is cooked next' } },
    *steps() {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, tone } })
      yield draw('Table 4 orders dish 11, then table 7 orders dish 12. They are cooked from left to right.', ['4:11', '7:12'])
      yield draw('Table 4 orders dish 13. Its 11 still hangs there, so 13 goes right behind it and passes the 12.', ['4:11', '4:13', '7:12'], { pair: [0], now: [1] })
      yield draw('11 is cooked. Dish 14 joins table 7, and dish 15 joins table 4.', ['4:13', '4:15', '7:12', '7:14'], { now: [1, 3] })
      yield draw('13 and 15 are cooked. Now nothing of table 4 is left in the row.', ['7:12', '7:14'])
      yield draw('Table 4 orders dish 16. There is nobody to join, so it goes to the end.', ['7:12', '7:14', '4:16'], { now: [2] })
      yield draw('That it was in front before does not count any more. 12, 14 and 16 are cooked in this order.', ['7:12', '7:14', '4:16'], { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'An empty kitchen', in: { calls: [['cook']] }, breaks: 'Taking something out of an empty row. The answer is -1, and the row stays empty.' },
    { name: 'One table after a break', in: { calls: [['order', 1, 5], ['cook'], ['cook'], ['order', 1, 6], ['cook']] }, breaks: 'Believing that a table still stands in the row because it has been there once. Dish 6 is never cooked then.', catches: ['Forgets that a table has left the row'] },
    { name: 'Three orders of one table', in: { calls: [['order', 2, 31], ['order', 2, 32], ['order', 2, 33], ['cook'], ['cook'], ['cook']] }, breaks: 'Joining at the wrong end of the table. The new order goes behind the last one, not behind the first one or in front.', catches: ['Goes behind the first order of its table', 'Cooks the newest order of a table first'] },
    { name: 'Four orders of the table behind', in: { calls: [['order', 5, 35], ['order', 6, 36], ['order', 6, 37], ['order', 5, 38], ['order', 6, 39], ['order', 6, 40], ['cook'], ['cook'], ['cook'], ['cook'], ['cook'], ['cook']] }, breaks: 'Searching from the front and stopping at the first order of the table. The new one has to pass all of them.', catches: ['Goes behind the first order of its table', 'Cooks the newest order of a table first', 'Cooks for the tables in turns'] },
    { name: 'A table between two others', in: { calls: [['order', 1, 41], ['order', 2, 42], ['order', 3, 43], ['order', 2, 44], ['cook'], ['cook'], ['cook'], ['cook']] }, breaks: 'Going to the end, alone or with the whole table. Dish 44 stands before 43, and table 2 keeps its place.', catches: ['Puts every order at the end', 'Moves the whole table to the end'] },
    { name: 'Gone and back again', in: { calls: [['order', 1, 51], ['order', 2, 52], ['cook'], ['order', 1, 53], ['cook'], ['cook']] }, breaks: 'Keeping the old place of a table whose orders are all cooked. Dish 53 comes after the 52.', catches: ['Forgets that a table has left the row'] },
    { name: 'The table in front goes on', in: { calls: [['order', 6, 61], ['order', 7, 62], ['order', 6, 63], ['cook'], ['order', 6, 64], ['cook'], ['cook'], ['cook']] }, breaks: 'Changing to the next table after each dish. As long as table 6 has orders in front, nobody else is served.', catches: ['Cooks for the tables in turns', 'Moves the whole table to the end'] },
    { name: 'The same dish at two tables', in: { calls: [['order', 8, 70], ['order', 9, 70], ['order', 9, 71], ['order', 8, 72], ['cook'], ['cook'], ['cook'], ['cook']] }, breaks: 'Searching for the dish and not for the table. Dish 70 hangs there twice, and the 72 belongs to the first one.', catches: ['Puts every order at the end'] },
    { name: 'Smallest and largest numbers', in: { calls: [['order', BILLION, 1], ['order', 1, BILLION], ['order', BILLION, BILLION], ['cook'], ['cook'], ['cook'], ['cook']] }, breaks: 'A list with one place for each table number. Table 1,000,000,000 would need a billion places.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'A table that is not taken out of the map when it leaves. Here tables come and go all the time.', catches: ['Forgets that a table has left the row', 'Puts every order at the end', 'Cooks for the tables in turns'] },
    { name: 'Largest size, one table', size: 200000, make: (r, n) => ({ calls: [...times(n >> 1, (i) => ['order', 77, i + 1]), ...cooks(n - (n >> 1))] }), want: ({ calls }) => calls.map(([verb], i) => (verb === 'order' ? null : i - (calls.length >> 1) < calls.length >> 1 ? i - (calls.length >> 1) + 1 : -1)), breaks: 'Searching for the last order from the front, or going behind the first one. All 100,000 belong to the same table.', catches: ['Goes behind the first order of its table', 'Cooks the newest order of a table first'] },
    { name: 'Largest size, every table once', size: 200000, make: 'worst', want: ({ calls }) => { let k = 0; return calls.map(([verb]) => (verb === 'order' ? null : calls[k++][2])) }, breaks: 'Looking through the row for a table that is not there. With 112,500 orders that makes over 6 billion looks.', catches: ['search-the-row'] },
  ],
  random: (r, n = r.int(3, 13)) => {
    const big = n > 14, names = big ? r.ints(40, 1, BILLION) : r.pick([[1, 2], [1, 2, 3], [2, 5, 8]])
    let dish = 0, waiting = 0
    return { calls: times(n, () => {
      const order = big ? r.chance(0.48) : r.chance(waiting ? 0.6 : 0.9)
      waiting = Math.max(0, waiting + (order ? 1 : -1))
      return order ? ['order', r.pick(names), big ? r.int(1, BILLION) : ++dish] : ['cook']
    }) }
  },
  worst: (n) => { const orders = (n >> 1) + (n >> 4); return { calls: [...times(orders, (i) => ['order', i * 5000 + 7, i + 1]), ...cooks(n - orders)] } },

  approaches: [
    {
      id: 'search-the-row',
      name: 'Search the row for the table',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. An order of a table that is not there looks at every waiting order. And an order that goes into the middle moves all those behind it by one place.',
      idea: [
        'Keep the row as one list. For a new order go from the end to the front until you find an order of the same table, and put the new one behind it. If you reach the front without finding one, put it at the end.',
        'Cooking is quick: take the order in front, and remember that the row begins one place later now.',
      ],
      right: 'The search begins at the end, so the first order of this table that it meets is the last one in the row. That is exactly where the task wants the new order. Nothing else is moved out of its order.',
      use: 'For a real kitchen with twenty orders in the row. There a search is as quick as anything else.',
      views: { row: { type: 'queue', label: 'table:dish, the left one is cooked next' } },
      *steps({ calls }) {
        const waiting = [], out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, row: { cells: words(waiting), tone } })
        yield draw('begin', 'The row is one list, and nothing hangs in it yet.')
        for (const [verb, table, dish] of calls) {
          if (verb === 'cook') {
            const shown = words(waiting), [t, d] = waiting.shift() ?? []
            out.push(d ?? -1)
            yield { at: [d ? 'cook' : 'none'], say: d ? `\`cook\` takes the order in front: dish ${d} for table ${t}.` : '`cook`: nothing hangs there, so the answer is -1.', vars: {}, row: { cells: shown, tone: d ? { good: [0] } : {} } }
            continue
          }
          out.push(null)
          const before = waiting.length, at = join(waiting, table, dish), found = at > 0 && waiting[at - 1][0] === table, looks = before - at + (found ? 1 : 0)
          yield draw(['look', 'put'], found
            ? `Table ${table} orders dish ${dish}. From the end ${looks === 1 ? 'the first look finds' : `it takes ${looks} looks to find`} its last order, ${waiting[at - 1][1]}. So ${dish} goes behind it.`
            : `Table ${table} orders dish ${dish}. ${before ? `${before === 1 ? 'The one waiting order is of another table' : `${before === 2 ? 'Both' : `All ${before}`} waiting orders are of other tables`}` : 'The row is empty'}, so it goes to the end.`, { now: [at], ...(found ? { pair: [at - 1], gone: times(before - at, (i) => at + 1 + i) } : { gone: times(before, (i) => i) }) })
        }
        yield draw([], `All ${calls.length} calls are done. ${waiting.length ? `${waiting.length === 1 ? 'One order is' : `${waiting.length} orders are`} still waiting.` : 'The row is empty.'}`)
        return out
      },
      code: {
        python: `
class KitchenQueue:
    def __init__(self):
        self.row = []                            #@ begin
        self.front = 0                           #@ begin

    def order(self, table, dish):
        i = len(self.row)                        #@ look
        while i > self.front and self.row[i - 1][0] != table:   #@ look
            i -= 1
        if i == self.front:                      #@ look
            i = len(self.row)
        self.row.insert(i, (table, dish))        #@ put

    def cook(self):
        if self.front == len(self.row):
            return -1                            #@ none
        self.front += 1                          #@ cook
        return self.row[self.front - 1][1]       #@ cook
`,
        js: `
class KitchenQueue {
  constructor() {
    this.row = [];                               //@ begin
    this.front = 0;                              //@ begin
  }
  order(table, dish) {
    let i = this.row.length;                     //@ look
    while (i > this.front && this.row[i - 1].table !== table) i--;   //@ look
    if (i === this.front) i = this.row.length;   //@ look
    this.row.splice(i, 0, { table, dish });      //@ put
  }
  cook() {
    if (this.front === this.row.length) return -1;   //@ none
    return this.row[this.front++].dish;          //@ cook
  }
}
`,
        java: `
import java.util.*;

class KitchenQueue {
  private final List<int[]> row = new ArrayList<>();   //@ begin
  private int front = 0;                         //@ begin

  void order(int table, int dish) {
    int i = row.size();                          //@ look
    while (i > front && row.get(i - 1)[0] != table) i--;   //@ look
    if (i == front) i = row.size();              //@ look
    row.add(i, new int[]{table, dish});          //@ put
  }

  int cook() {
    if (front == row.size()) return -1;          //@ none
    return row.get(front++)[1];                  //@ cook
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class KitchenQueue {
  vector<pair<int, int>> row;                    //@ begin
  size_t front = 0;                              //@ begin

 public:
  void order(int table, int dish) {
    size_t i = row.size();                       //@ look
    while (i > front && row[i - 1].first != table) i--;   //@ look
    if (i == front) i = row.size();              //@ look
    row.insert(row.begin() + i, {table, dish});  //@ put
  }
  int cook() {
    if (front == row.size()) return -1;          //@ none
    return row[front++].second;                  //@ cook
  }
};
`,
      },
    },
    {
      id: 'bookmark-for-each-table',
      name: 'A linked row with a bookmark for each table',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Each one looks into the map once and changes two links. No order is ever moved.',
      idea: [
        'In a linked row each order knows which one comes after it. Then a new order can be put in anywhere by changing two links, without moving the others. You only have to know behind which one.',
        'For that a map keeps a bookmark for each table: its last waiting order. A new order goes behind the bookmark and becomes the bookmark itself. Without a bookmark it goes behind the end of the row.',
        'When the order that is cooked is the bookmark, it was the last one of its table, and the bookmark is thrown away.',
      ],
      right: 'The bookmark is always the last waiting order of its table: each new one of this table goes behind it and takes over. The orders of a table are cooked from front to back, so the bookmark is the last of them to go. When it goes, nothing of this table is left, and the next order rightly finds no bookmark.',
      use: 'When things have to be put into the middle of a row, and a map can tell where. Many caches are built in this way.',
      views: { row: { type: 'queue', label: 'table:dish, the left one is cooked next' }, last: { type: 'map', label: 'bookmark: last dish of each table' } },
      *steps({ calls }) {
        const waiting = [], out = [], last = new Map()
        const marks = (tone = {}) => ({ pairs: [...last], tone })
        yield { at: 'begin', say: 'The row is linked, and there are no bookmarks yet.', vars: {}, row: { cells: [] }, last: marks() }
        for (const [verb, table, dish] of calls) {
          if (verb === 'cook') {
            const shown = words(waiting), [t, d] = waiting.shift() ?? []
            out.push(d ?? -1)
            const gone = d && !waiting.some(([x]) => x === t), was = new Map(last)
            if (gone) last.delete(t)
            yield { at: d ? ['cook', ...(gone ? ['gone'] : [])] : 'none', say: d ? `\`cook\` takes dish ${d}. ${gone ? `It was the bookmark of table ${t}, so nothing of this table is left. The bookmark goes too.` : `The bookmark of table ${t} is ${last.get(t)}, so more of it is waiting.`}` : '`cook`: nothing hangs there, so the answer is -1.', vars: {}, row: { cells: shown, tone: d ? { good: [0] } : {} }, last: gone ? { pairs: [...was], tone: { bad: [t] } } : marks(d ? { pair: [t] } : {}) }
            continue
          }
          out.push(null)
          const known = last.get(table), at = join(waiting, table, dish), atEnd = at === waiting.length - 1
          last.set(table, dish)
          yield { at: ['find', 'link', ...(atEnd ? ['end'] : []), 'mark'], say: known === undefined ? `Table ${table} has no bookmark, so dish ${dish} goes ${waiting.length === 1 ? 'into the empty row' : 'to the end'}. It is the bookmark of its table now.` : `The bookmark of table ${table} is ${known}. Dish ${dish} is linked in right behind it and is the new bookmark.`, vars: {}, row: { cells: words(waiting), tone: { now: [at], ...(known === undefined ? {} : { pair: [at - 1] }) } }, last: marks({ now: [table] }) }
        }
        yield { at: [], say: `All ${calls.length} calls are done, and nobody had to search.`, vars: {}, row: { cells: words(waiting) }, last: marks() }
        return out
      },
      code: {
        python: `
class KitchenQueue:
    def __init__(self):
        # table, dish, next. The order that was cooked last stays in front.
        self.orders = [[0, 0, -1]]               #@ begin
        self.front = self.end = 0                #@ begin
        self.last = {}                           #@ begin

    def order(self, table, dish):
        new = len(self.orders)
        behind = self.last.get(table, self.end)  #@ find
        self.orders.append([table, dish, self.orders[behind][2]])   #@ link
        self.orders[behind][2] = new             #@ link
        if behind == self.end:
            self.end = new                       #@ end
        self.last[table] = new                   #@ mark

    def cook(self):
        first = self.orders[self.front][2]
        if first < 0:
            return -1                            #@ none
        table, dish, _ = self.orders[first]      #@ cook
        if self.last[table] == first:            #@ cook
            del self.last[table]                 #@ gone
        self.front = first                       #@ cook
        return dish                              #@ cook
`,
        js: `
class KitchenQueue {
  constructor() {
    // The order that was cooked last stays in front.
    this.front = this.end = { table: 0, dish: 0, next: null };   //@ begin
    this.last = new Map();                       //@ begin
  }
  order(table, dish) {
    const behind = this.last.get(table) ?? this.end;   //@ find
    const fresh = { table, dish, next: behind.next };   //@ link
    behind.next = fresh;                         //@ link
    if (behind === this.end) {
      this.end = fresh;                          //@ end
    }
    this.last.set(table, fresh);                 //@ mark
  }
  cook() {
    const first = this.front.next;
    if (!first) return -1;                       //@ none
    if (this.last.get(first.table) === first) {  //@ cook
      this.last.delete(first.table);             //@ gone
    }
    this.front = first;                          //@ cook
    return first.dish;                           //@ cook
  }
}
`,
        java: `
import java.util.*;

class KitchenQueue {
  private static class Order {
    int table, dish;
    Order next;
  }

  // The order that was cooked last stays in front.
  private Order front = new Order(), end = front;   //@ begin
  private final Map<Integer, Order> last = new HashMap<>();   //@ begin

  void order(int table, int dish) {
    Order behind = last.getOrDefault(table, end);   //@ find
    Order fresh = new Order();                   //@ link
    fresh.table = table;                         //@ link
    fresh.dish = dish;                           //@ link
    fresh.next = behind.next;                    //@ link
    behind.next = fresh;                         //@ link
    if (behind == end) {
      end = fresh;                               //@ end
    }
    last.put(table, fresh);                      //@ mark
  }

  int cook() {
    Order first = front.next;
    if (first == null) return -1;                //@ none
    if (last.get(first.table) == first) {        //@ cook
      last.remove(first.table);                  //@ gone
    }
    front = first;                               //@ cook
    return first.dish;                           //@ cook
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class KitchenQueue {
  struct Order { int table, dish, next; };
  // The order that was cooked last stays in front.
  vector<Order> orders = {{0, 0, -1}};           //@ begin
  int front = 0, end = 0;                        //@ begin
  unordered_map<int, int> last;                  //@ begin

 public:
  void order(int table, int dish) {
    int fresh = orders.size();
    auto mark = last.find(table);                //@ find
    int behind = mark == last.end() ? end : mark->second;   //@ find
    orders.push_back({table, dish, orders[behind].next});   //@ link
    orders[behind].next = fresh;                 //@ link
    if (behind == end) {
      end = fresh;                               //@ end
    }
    last[table] = fresh;                         //@ mark
  }
  int cook() {
    int first = orders[front].next;
    if (first < 0) return -1;                    //@ none
    if (last[orders[first].table] == first) {    //@ cook
      last.erase(orders[first].table);           //@ gone
    }
    front = first;                               //@ cook
    return orders[first].dish;                   //@ cook
  }
};
`,
      },
    },
    {
      id: 'queue-of-tables',
      name: 'A queue of tables, each with its own queue',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. An order goes to the end of one short queue, and cooking takes from the front of one. The map finds the queue of a table in one step on average.',
      idea: [
        'The orders of a table always hang side by side: the first one goes to the end of the row, and all others behind one of their own. So the row is made of blocks, one for each table.',
        'Keep the blocks apart. One queue holds the tables in the order in which their blocks stand. And a map gives each table a queue of its own with its dishes.',
        'A new order goes to the end of the queue of its table. If the table has none, it gets one and lines up behind the other tables. To cook, take the first dish of the first table. When its queue is empty, the table leaves the row and the map.',
      ],
      right: 'Write the queues of all tables one behind the other, in the order of the tables: that is the row of the task. A new order at the end of its own queue stands right behind the last one of its table, and the queue of a new table stands behind all others. Cooking takes the very first dish. So after every call both pictures show the same row.',
      use: 'Whenever a queue has groups that stay together. Nothing has to be put into the middle, so plain queues do.',
      views: { tables: { type: 'queue', label: 'tables, the left one is served' }, dishes: { type: 'map', label: 'waiting dishes of each table' } },
      *steps({ calls }) {
        const waiting = new Map(), out = []
        const text = (list) => (list.length ? list.slice(0, 5).join(' ') + (list.length > 5 ? ' …' : '') : 'none')
        const draw = (at, say, tone = {}, keys = {}) => ({ at, say, vars: {}, tables: { cells: [...waiting.keys()], tone }, dishes: { pairs: [...waiting].map(([t, list]) => [t, text(list)]), tone: keys } })
        yield draw('begin', 'No table is waiting, and the map is empty.')
        for (const [verb, table, dish] of calls) {
          if (verb === 'cook') {
            const [first] = waiting.keys()
            if (first === undefined) { out.push(-1); yield draw('none', '`cook`: no table is waiting, so the answer is -1.'); continue }
            const list = waiting.get(first), d = list.shift()
            out.push(d)
            if (list.length) yield draw('cook', `\`cook\` serves table ${first}, which is in front: dish ${d}. ${list.length === 1 ? 'One more dish of it waits' : `${list.length} more of it wait`}, so the table stays.`, { good: [0] }, { good: [first] })
            else {
              yield draw(['cook', 'leave'], `\`cook\` serves table ${first}: dish ${d}. That was its last one, so the table leaves the queue and the map.`, { bad: [0] }, { bad: [first] })
              waiting.delete(first)
            }
            continue
          }
          out.push(null)
          const known = waiting.has(table)
          if (!known) waiting.set(table, [])
          waiting.get(table).push(dish)
          const place = [...waiting.keys()].indexOf(table)
          yield draw(['look', ...(known ? [] : ['line']), 'add'], known ? `Table ${table} is waiting already. Dish ${dish} goes to the end of its own queue, and the tables stay as they are.` : `Table ${table} is not in the row. It lines up ${waiting.size > 1 ? 'behind the others' : 'as the only one'}, with ${dish} as its first dish.`, { [known ? 'pair' : 'now']: [place] }, { now: [table] })
        }
        yield draw([], `All ${calls.length} calls are done. ${waiting.size ? `${waiting.size === 1 ? 'One table is' : `${waiting.size} tables are`} still waiting.` : 'No table is waiting any more.'}`)
        return out
      },
      code: {
        python: `
from collections import deque

class KitchenQueue:
    def __init__(self):
        self.tables = deque()                    #@ begin
        self.dishes = {}                         #@ begin

    def order(self, table, dish):
        if table not in self.dishes:             #@ look
            self.dishes[table] = deque()         #@ line
            self.tables.append(table)            #@ line
        self.dishes[table].append(dish)          #@ add

    def cook(self):
        if not self.tables:
            return -1                            #@ none
        table = self.tables[0]                   #@ cook
        dish = self.dishes[table].popleft()      #@ cook
        if not self.dishes[table]:               #@ cook
            del self.dishes[table]               #@ leave
            self.tables.popleft()                #@ leave
        return dish                              #@ cook
`,
        js: `
class KitchenQueue {
  constructor() {
    // Each queue is a list and the place where it begins.
    this.tables = { list: [], front: 0 };        //@ begin
    this.dishes = new Map();                     //@ begin
  }
  order(table, dish) {
    if (!this.dishes.has(table)) {               //@ look
      this.dishes.set(table, { list: [], front: 0 });   //@ line
      this.tables.list.push(table);              //@ line
    }
    this.dishes.get(table).list.push(dish);      //@ add
  }
  cook() {
    if (!this.dishes.size) return -1;            //@ none
    const table = this.tables.list[this.tables.front];   //@ cook
    const queue = this.dishes.get(table);        //@ cook
    const dish = queue.list[queue.front++];      //@ cook
    if (queue.front === queue.list.length) {     //@ cook
      this.dishes.delete(table);                 //@ leave
      this.tables.front++;                       //@ leave
    }
    return dish;                                 //@ cook
  }
}
`,
        java: `
import java.util.*;

class KitchenQueue {
  private final Deque<Integer> tables = new ArrayDeque<>();   //@ begin
  private final Map<Integer, Deque<Integer>> dishes = new HashMap<>();   //@ begin

  void order(int table, int dish) {
    if (!dishes.containsKey(table)) {            //@ look
      dishes.put(table, new ArrayDeque<>(2));    //@ line
      tables.addLast(table);                     //@ line
    }
    dishes.get(table).addLast(dish);             //@ add
  }

  int cook() {
    if (tables.isEmpty()) return -1;             //@ none
    int table = tables.peekFirst();              //@ cook
    Deque<Integer> queue = dishes.get(table);    //@ cook
    int dish = queue.pollFirst();                //@ cook
    if (queue.isEmpty()) {                       //@ cook
      dishes.remove(table);                      //@ leave
      tables.pollFirst();                        //@ leave
    }
    return dish;                                 //@ cook
  }
}
`,
        cpp: `
#include <queue>
#include <unordered_map>
using namespace std;

class KitchenQueue {
  queue<int> tables;                             //@ begin
  unordered_map<int, queue<int>> dishes;         //@ begin

 public:
  void order(int table, int dish) {
    if (!dishes.count(table)) {                  //@ look
      tables.push(table);                        //@ line
    }
    dishes[table].push(dish);                    //@ add
  }
  int cook() {
    if (tables.empty()) return -1;               //@ none
    int table = tables.front();                  //@ cook
    queue<int>& own = dishes[table];             //@ cook
    int dish = own.front();                      //@ cook
    own.pop();                                   //@ cook
    if (own.empty()) {                           //@ cook
      dishes.erase(table);                       //@ leave
      tables.pop();                              //@ leave
    }
    return dish;                                 //@ cook
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts every order at the end',
      js: `
class KitchenQueue {
  constructor() { this.row = []; this.front = 0; }
  order(table, dish) { this.row.push(dish); }
  cook() { return this.front < this.row.length ? this.row[this.front++] : -1; }
}
`,
    },
    {
      name: 'Forgets that a table has left the row',
      js: `
class KitchenQueue {
  constructor() { this.tables = []; this.first = 0; this.dishes = new Map(); }
  order(table, dish) {
    if (!this.dishes.has(table)) {
      this.dishes.set(table, { list: [], front: 0 });
      this.tables.push(table);
    }
    this.dishes.get(table).list.push(dish);
  }
  cook() {
    while (this.first < this.tables.length) {
      const queue = this.dishes.get(this.tables[this.first]);
      if (queue.front < queue.list.length) return queue.list[queue.front++];
      this.first++;
    }
    return -1;
  }
}
`,
    },
    {
      name: 'Moves the whole table to the end',
      js: `
class KitchenQueue {
  constructor() { this.tables = []; }
  order(table, dish) {
    const at = this.tables.findIndex((t) => t.table === table);
    const own = at < 0 ? { table, list: [], front: 0 } : this.tables.splice(at, 1)[0];
    own.list.push(dish);
    this.tables.push(own);
  }
  cook() {
    if (!this.tables.length) return -1;
    const own = this.tables[0], dish = own.list[own.front++];
    if (own.front === own.list.length) this.tables.shift();
    return dish;
  }
}
`,
    },
    {
      name: 'Cooks for the tables in turns',
      js: `
class KitchenQueue {
  constructor() { this.tables = []; }
  order(table, dish) {
    const own = this.tables.find((t) => t.table === table);
    if (own) own.list.push(dish);
    else this.tables.push({ table, list: [dish], front: 0 });
  }
  cook() {
    if (!this.tables.length) return -1;
    const own = this.tables.shift(), dish = own.list[own.front++];
    if (own.front < own.list.length) this.tables.push(own);
    return dish;
  }
}
`,
    },
    {
      name: 'Goes behind the first order of its table',
      js: `
class KitchenQueue {
  constructor() { this.tables = []; }
  order(table, dish) {
    const own = this.tables.find((t) => t.table === table);
    if (own) own.behind.push(dish);
    else this.tables.push({ table, first: dish, behind: [] });
  }
  cook() {
    if (!this.tables.length) return -1;
    const own = this.tables[0], dish = own.first;
    if (own.behind.length) own.first = own.behind.pop();
    else this.tables.shift();
    return dish;
  }
}
`,
    },
    {
      name: 'Cooks the newest order of a table first',
      js: `
class KitchenQueue {
  constructor() { this.tables = []; }
  order(table, dish) {
    const own = this.tables.find((t) => t.table === table);
    if (own) own.list.push(dish);
    else this.tables.push({ table, list: [dish] });
  }
  cook() {
    if (!this.tables.length) return -1;
    const own = this.tables[0], dish = own.list.pop();
    if (!own.list.length) this.tables.shift();
    return dish;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Not taking an empty table out of the map', text: 'If the map still knows the table, the next order is added to a queue that stands nowhere in the row. It waits there for good. With the last dish the table has to leave both structures.', wrong: 'Forgets that a table has left the row', shows: { calls: [['order', 3, 1], ['order', 4, 2], ['cook'], ['order', 3, 3], ['cook'], ['cook']] } },
    { title: 'Giving the table a new place', text: 'A new order joins its table where the table stands. If you take the table out and put it at the end, those who have waited longest wait even longer.', wrong: 'Moves the whole table to the end', shows: { calls: [['order', 1, 1], ['order', 2, 2], ['order', 1, 3], ['cook'], ['cook']] } },
    { title: 'Going on to the next table too early', text: 'The table in front keeps the cook until its queue is empty, and orders that come meanwhile belong to it as well.', wrong: 'Cooks for the tables in turns', shows: { calls: [['order', 1, 1], ['order', 1, 2], ['order', 2, 3], ['cook'], ['cook']] } },
    { title: 'Searching from the front', text: 'The first order of the table that you meet from the front is its oldest. The new one has to stand behind the last of them, so either search from the end or go on to where the block ends.', wrong: 'Goes behind the first order of its table', shows: { calls: [['order', 1, 1], ['order', 1, 2], ['order', 1, 3], ['cook'], ['cook']] } },
  ],
  questions: [
    { q: 'Can a table keep the kitchen busy for ever?', a: 'Yes, as long as it orders again before its last dish is cooked. The rule is friendly to tables and hard on those behind. In a real system you would limit how many orders may join.' },
    { q: 'How do I let an order be cancelled?', a: 'The linked row is made for that. Link each order in both directions and keep a map from the dish to its order. Then it can be taken out from the middle with two changes. If it was the bookmark, the one before it takes over, if it is of the same table.' },
    { q: 'What if I know that there are at most 1,000 tables?', a: 'Then a plain list with one queue for each table number replaces the map. The rest stays the same. The map is only needed because the numbers can be large.' },
    { q: 'Which of the two quick ways should I take?', a: 'Both take a few steps for each call. Queues are easier to get right, and every language has them. The linked row needs only one map entry for each table, and it lets you take an order out of the middle.' },
    { q: 'Is this a priority queue?', a: 'No. There each entry has a rank, and the best rank goes first. Here nobody has a rank. Only the time of arrival counts, for the table as a whole and then within the table.' },
  ],
  related: ['round-robin-finish-order', 'queue-from-two-stacks', 'skiers-who-wait-for-their-colour', 'store-that-forgets-what-was-used-longest-ago'],
}
