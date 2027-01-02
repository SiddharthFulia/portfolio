const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const chip = (order) => order.join(' ')
// Every beginning of an order is a node: { cells, kids, at: 'chosen places' → node }.
function choices(nums) {
  const cells = ['start'], kids = [[]], at = { '': 0 }
  const open = (path) => {
    for (const i of upTo(nums.length)) if (!path.includes(i)) {
      const next = [...path, i], id = cells.push(nums[i]) - 1
      kids.push([]); kids[at[path.join()]].push(id); at[next.join()] = id
      open(next)
    }
  }
  open([])
  return { cells, kids, at }
}

export default {
  rank: 40,
  title: 'All arrangements of a list',
  known: ['permutations'],
  also: ['permutations of an array', 'generate all permutations', 'all orders of n things'],
  level: 'medium',
  tags: ['backtracking', 'recursion'],
  topics: ['stacks'],
  about: 'Write down every order in which a handful of different numbers can stand in a row, each order once.',

  task: [
    'Some people line up for a photo. `nums` holds the numbers on their shirts, and no two shirts have the same number.',
    'Return all the ways to stand in a row, each as a list of the numbers from left to right. Everybody is in every picture. Each way has to be in your answer exactly once, and it does not matter which of them comes first.',
  ],
  call: {
    name: 'allOrders',
    takes: { nums: { type: 'int[]', label: 'Numbers on the shirts', min: 0, max: 99, least: 1, upTo: 6, most: 4 } },
    gives: 'int[][]',
    valid: ({ nums }) => (new Set(nums).size < nums.length ? 'Numbers on the shirts: each number may come only once.' : undefined),
  },
  examples: [
    { in: { nums: [4, 9, 2] }, out: [[4, 9, 2], [4, 2, 9], [9, 4, 2], [9, 2, 4], [2, 4, 9], [2, 9, 4]], why: 'Each of the three can stand on the left, and then the other two can stand in two ways. That makes 3 · 2 = 6.' },
    { in: { nums: [6, 1] }, out: [[6, 1], [1, 6]], why: 'Two people can only swap places.' },
    { in: { nums: [5] }, out: [[5]], why: 'One person alone: there is a single picture.' },
  ],
  limits: [
    { is: '1 to 6 numbers', so: 'Six people can stand in 720 ways. With ten it would be 3,628,800, and no method can write down fewer.' },
    { is: 'Numbers from 0 to 99, all different', so: 'No order comes twice by itself, so you never have to compare two of them.', met: ({ nums }) => nums.includes(0) && nums.includes(99) },
  ],
  hints: [
    'Say you already had all the orders of the first two people. Where can the third one go?',
    'Or fill the row from the left. Who can stand at the first place? Who is left for the second one then?',
    'After an order is finished, take the last person out again and ask who else could stand there. Do the same one place further left when nobody is left to try.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'one picture' }, ways: { type: 'set', label: 'ways' } },
    *steps() {
      const all = ['4 9 2', '4 2 9', '9 4 2', '9 2 4', '2 4 9', '2 9 4']
      const draw = (say, cells, tone, n) => ({ say, row: { cells, tone }, ways: { cells: all.slice(0, n), tone: { good: all.slice(n - 1, n) } } })
      yield draw('Three people with the numbers 4, 9 and 2 line up for a photo.', [4, 9, 2], {}, 0)
      yield draw('4 on the left, then 9, then 2. That is one way to stand.', [4, 9, 2], { good: [0, 1, 2] }, 1)
      yield draw('9 and 2 change places. The people are the same, but the picture is another one.', [4, 2, 9], { good: [0], now: [1, 2] }, 2)
      yield draw('Somebody is missing here. Only rows with all three count.', [9, 4, ''], { bad: [2] }, 2)
      yield draw('Nobody can stand at two places either.', [9, 4, 9], { bad: [0, 2] }, 2)
      yield draw('There are 6 ways. Asked for is a list of all of them, in any order.', [2, 9, 4], { good: [0, 1, 2] }, 6)
    },
  },
  hidden: [
    { name: 'One person with the number 0', in: { nums: [0] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two people, one with the 0', in: { nums: [0, 3] }, breaks: 'Code that stores the row itself, not a copy.', catches: ['Stores the row itself, not a copy', 'Forgets which numbers are used'] },
    { name: 'Three, from large to small', in: { nums: [30, 20, 10] }, breaks: 'Code that only turns the row in a circle.', catches: ['Only turns the row in a circle', 'Stores the row itself, not a copy', 'Does not swap back', 'Forgets which numbers are used'] },
    { name: 'Four people', in: { nums: [7, 0, 12, 3] }, breaks: 'Code that does not swap back.', catches: ['Only turns the row in a circle', 'Stores the row itself, not a copy', 'Does not swap back', 'Forgets which numbers are used'] },
    { name: 'Five people', in: { nums: [1, 2, 3, 4, 5] }, breaks: 'Code that forgets which numbers are used.', catches: ['Only turns the row in a circle', 'Stores the row itself, not a copy', 'Does not swap back', 'Forgets which numbers are used'] },
    { name: 'Six people, 720 ways', in: { nums: [6, 5, 4, 3, 2, 1] }, breaks: 'Code that only turns the row in a circle, or that does not swap back.', catches: ['Only turns the row in a circle', 'Stores the row itself, not a copy', 'Does not swap back', 'Forgets which numbers are used'] },
    { name: 'Six people, smallest and largest number', in: { nums: [99, 0, 50, 7, 23, 8] }, breaks: 'Code that stores the row itself, not a copy.', catches: ['Only turns the row in a circle', 'Stores the row itself, not a copy', 'Does not swap back', 'Forgets which numbers are used'] },
  ],
  same: 'any order',
  random: (r, n = r.int(1, 4)) => ({ nums: r.shuffle(upTo(30)).slice(0, n) }),

  approaches: [
    {
      id: 'insert',
      name: 'Insert each number at all places',
      time: 'O(n · n!)', space: 'O(n · n!)',
      cost: 'n numbers can stand in 1 · 2 · 3 · … · n ways, written n!. Each of them has to be copied, which takes n steps. The shorter orders are kept in memory as well, but they are fewer.',
      idea: [
        'Begin with the first person alone. That is one order.',
        'The next person can stand before everybody, in any gap, or behind everybody. Do this with every order you have, and you get all the orders with one person more. Go on until everybody has been put in.',
      ],
      right: 'Take any finished order and send away the person who came last. The others still stand in one of the shorter orders, and the last person had one certain place in it. So every finished order comes from one shorter order and one place: it cannot be missed, and it cannot come up twice.',
      use: 'When you want a short solution without recursion and have the memory. All orders of one length exist before the first of the next length does.',
      views: { order: { type: 'row', label: 'one shorter order and the new number' }, orders: { type: 'set', label: 'orders with the new number' } },
      *steps({ nums }) {
        let orders = [[nums[0]]]
        yield { at: 'begin', say: `${nums[0]} alone can stand in one way only.`, vars: { orders: 1 }, order: { cells: orders[0], tone: { now: [0] } }, orders: { cells: orders.map(chip) } }
        for (const number of nums.slice(1)) {
          const longer = []
          for (const order of orders) for (let place = 0; place <= order.length; place++) {
            const next = [...order.slice(0, place), number, ...order.slice(place)]
            longer.push(next)
            const where = place === 0 ? 'first' : place === order.length ? 'last' : `between ${order[place - 1]} and ${order[place]}`
            yield {
              at: 'insert', say: place ? `${number} can also stand ${where}. That gives ${chip(next)}.` : `Take the order ${chip(order)} and put in ${number}. It can stand first: ${chip(next)}.`,
              vars: { number, place }, order: { cells: next, tone: { now: [place] } }, orders: { cells: longer.map(chip), tone: { now: [chip(next)] } },
            }
          }
          orders = longer
        }
        yield { at: 'end', say: orders.length > 1 ? `Everybody has been put in. These are all ${orders.length} orders.` : 'Nobody else is there, so this is the only order.', vars: { orders: orders.length }, orders: { cells: orders.map(chip), tone: { good: orders.map(chip) } } }
        return orders
      },
      code: {
        python: `
def all_orders(nums):
    orders = [[nums[0]]]                         #@ begin
    for number in nums[1:]:
        longer = []
        for order in orders:
            for place in range(len(order) + 1):
                longer.append(order[:place] + [number] + order[place:])   #@ insert
        orders = longer
    return orders                                #@ end
`,
        js: `
function allOrders(nums) {
  let orders = [[nums[0]]];                      //@ begin
  for (const number of nums.slice(1)) {
    const longer = [];
    for (const order of orders) {
      for (let place = 0; place <= order.length; place++) {
        longer.push([...order.slice(0, place), number, ...order.slice(place)]);   //@ insert
      }
    }
    orders = longer;
  }
  return orders;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allOrders(int[] nums) {
    List<List<Integer>> orders = List.of(List.of(nums[0]));   //@ begin
    for (int i = 1; i < nums.length; i++) {
      List<List<Integer>> longer = new ArrayList<>();
      for (List<Integer> order : orders) {
        for (int place = 0; place <= order.size(); place++) {
          List<Integer> next = new ArrayList<>(order);        //@ insert
          next.add(place, nums[i]);                           //@ insert
          longer.add(next);                                   //@ insert
        }
      }
      orders = longer;
    }
    return orders;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> allOrders(const vector<int>& nums) {
  vector<vector<int>> orders = {{nums[0]}};                   //@ begin
  for (size_t i = 1; i < nums.size(); i++) {
    vector<vector<int>> longer;
    for (const vector<int>& order : orders) {
      for (size_t place = 0; place <= order.size(); place++) {
        vector<int> next = order;                             //@ insert
        next.insert(next.begin() + place, nums[i]);           //@ insert
        longer.push_back(next);                               //@ insert
      }
    }
    orders = longer;
  }
  return orders;                                              //@ end
}
`,
      },
    },
    {
      id: 'choose-and-take-back',
      name: 'Choose an unused number, take it back',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'Each finished row is copied once, which takes n steps, and their number is n!. Besides the answer there is only the row being built and a mark for each number.',
      idea: [
        'Fill the row from the left. At each place try all the numbers that are not used yet, one after the other. For each of them, go on with the next place.',
        'When the row is full, write down a copy. Then take the last number out again and try the next one at that place. If none is left, go back one place further.',
      ],
      right: 'The first place gets every number once. For each of these beginnings the second place gets every number that is left once, and so on to the end. Two rows of the answer differ at the first place where the choices differed, so no row comes twice. Every order is found by choosing its numbers from left to right.',
      use: 'The pattern to know. When some beginnings cannot lead to an answer, you can stop at once instead of finishing the row, as with the queens on a chess board.',
      views: { tree: { type: 'tree', label: 'choices for each place' }, orders: { type: 'set', label: 'orders' } },
      *steps({ nums }) {
        const { cells, kids, at } = choices(nums), path = [], orders = [], tried = new Set()
        const left = () => nums.filter((_, i) => !path.includes(i))
        const draw = (mark, say, last) => {
          const way = [...upTo(path.length + 1)].map((n) => at[path.slice(0, n).join()]), shown = way.flatMap((id) => kids[id])
          return {
            at: mark, say, vars: { row: path.map((i) => nums[i]) },
            tree: { cells, kids: kids.map((k, id) => (way.includes(id) ? k : [])), tone: { gone: shown.filter((id) => tried.has(id)), [last ? 'good' : 'now']: way.slice(1) } },
            orders: { cells: orders.map(chip), tone: { good: last ? [chip(orders.at(-1))] : mark === 'end' ? orders.map(chip) : [] } },
          }
        }
        yield draw('begin', `The row is empty. ${nums.length > 1 ? `For place 0 there are ${nums.length} choices` : 'For place 0 there is one choice'}.`)
        function* fill() {
          if (path.length === nums.length) return
          for (const i of upTo(nums.length)) {
            if (path.includes(i)) continue
            const place = path.length
            path.push(i)
            const full = path.length === nums.length
            if (full) orders.push(path.map((j) => nums[j]))
            yield full
              ? draw(['choose', 'full'], `Place ${place} gets ${nums[i]}, the last one. The row is full: write down ${chip(orders.at(-1))}.`, true)
              : draw('choose', `Place ${place} gets ${nums[i]}. Left for the other places: ${spoken(left())}.`)
            yield* fill()
            tried.add(at[path.join()])
            path.pop()
            const more = upTo(nums.length).filter((j) => j > i && !path.includes(j))
            if (more.length) yield draw('back', `Take ${spoken(orders.at(-1).slice(place).reverse())} back out. Place ${place} has not had ${spoken(more.map((j) => nums[j]))} yet.`)
          }
        }
        yield* fill()
        yield draw('end', `Every choice at every place has been tried. ${orders.length === 1 ? 'There is 1 order' : `There are ${orders.length} orders`}.`)
        return orders
      },
      code: {
        python: `
def all_orders(nums):
    orders = []
    row = []                             #@ begin
    used = [False] * len(nums)           #@ begin

    def fill():
        if len(row) == len(nums):
            orders.append(row[:])        #@ full
            return
        for i, number in enumerate(nums):
            if used[i]:
                continue
            used[i] = True               #@ choose
            row.append(number)           #@ choose
            fill()
            row.pop()                    #@ back
            used[i] = False              #@ back

    fill()
    return orders                        #@ end
`,
        js: `
function allOrders(nums) {
  const orders = [];
  const row = [];                              //@ begin
  const used = nums.map(() => false);          //@ begin

  function fill() {
    if (row.length === nums.length) {
      orders.push([...row]);                   //@ full
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;                          //@ choose
      row.push(nums[i]);                       //@ choose
      fill();
      row.pop();                               //@ back
      used[i] = false;                         //@ back
    }
  }

  fill();
  return orders;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> allOrders(int[] nums) {
    List<List<Integer>> orders = new ArrayList<>();
    fill(nums, new boolean[nums.length], new ArrayList<>(), orders);   //@ begin
    return orders;                                                     //@ end
  }

  static void fill(int[] nums, boolean[] used, List<Integer> row,
                   List<List<Integer>> orders) {
    if (row.size() == nums.length) {
      orders.add(new ArrayList<>(row));        //@ full
      return;
    }
    for (int i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      used[i] = true;                          //@ choose
      row.add(nums[i]);                        //@ choose
      fill(nums, used, row, orders);
      row.remove(row.size() - 1);              //@ back
      used[i] = false;                         //@ back
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void fillRow(const vector<int>& nums, vector<bool>& used, vector<int>& row,
             vector<vector<int>>& orders) {
  if (row.size() == nums.size()) {
    orders.push_back(row);                     //@ full
    return;
  }
  for (size_t i = 0; i < nums.size(); i++) {
    if (used[i]) continue;
    used[i] = true;                            //@ choose
    row.push_back(nums[i]);                    //@ choose
    fillRow(nums, used, row, orders);
    row.pop_back();                            //@ back
    used[i] = false;                           //@ back
  }
}

vector<vector<int>> allOrders(const vector<int>& nums) {
  vector<vector<int>> orders;
  vector<int> row;                             //@ begin
  vector<bool> used(nums.size(), false);       //@ begin
  fillRow(nums, used, row, orders);
  return orders;                               //@ end
}
`,
      },
    },
    {
      id: 'swap-in-place',
      name: 'Swap inside the list, swap back',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'Each finished row is copied in n steps, and their number is n!. There is no search for unused numbers and no second list, only the calls that wait, at most n of them.',
      idea: [
        'Use the list itself as the row. The places on the left are settled, and everything to the right of them is still free. So the unused numbers need no marks: they are the ones that stand on the right.',
        'For the next place, let each free number come to the front once by a swap. Settle it, go on with the rest, and then swap back so that the next number finds the list as it was.',
      ],
      right: 'Before each turn of the loop the list is the same as when the loop began, because every swap is undone. So the loop brings each free number to this place exactly once. That is the same as choosing among the unused numbers, only without a separate row.',
      use: 'When memory or speed matters. The orders come out in a less tidy sequence than with the other way, which is fine as long as nobody needs them sorted.',
      views: { nums: { type: 'row', label: 'nums' }, orders: { type: 'set', label: 'orders' } },
      *steps({ nums }) {
        const n = nums.length, orders = []
        const draw = (at, say, place, tone = {}, vars = {}) => ({ at, say, vars: { place, ...vars }, nums: { cells: nums, at: { place }, span: place > 0 ? { settled: [0, Math.min(place, n) - 1, 'kept'] } : {}, tone }, orders: { cells: orders.map(chip), tone: { good: at === 'full' ? [chip(orders.at(-1))] : at === 'end' ? orders.map(chip) : [] } } })
        yield draw('begin', 'No place is settled yet. Begin with place 0.', 0)
        function* settle(place) {
          if (place === n) {
            orders.push([...nums])
            yield draw('full', `All places are settled. Write down ${chip(nums)}.`, place, { good: upTo(n) })
            return
          }
          for (let i = place; i < n; i++) {
            ;[nums[place], nums[i]] = [nums[i], nums[place]]
            if (place < n - 1) yield draw('swap', `${i === place ? `Leave ${nums[place]} at place ${place} and settle it` : `Swap ${nums[i]} and ${nums[place]}, so that ${nums[place]} gets place ${place}`}.${place === n - 2 ? ` That leaves ${nums[n - 1]} for place ${n - 1}.` : ''}`, place, { now: [...new Set([place, i])] }, { i })
            yield* settle(place + 1)
            ;[nums[place], nums[i]] = [nums[i], nums[place]]
            if (i > place) yield draw('back', `Swap ${nums[i]} and ${nums[place]} back. The list is ${chip(nums)} again, ${i < n - 1 ? `and ${nums[i + 1]} can come to place ${place}` : `and place ${place} has had all its numbers`}.`, place, { pair: [place, i] }, { i })
          }
        }
        yield* settle(0)
        yield draw('end', `Every number has been at every free place. ${orders.length === 1 ? 'There is 1 order' : `There are ${orders.length} orders`}.`, 0)
        return orders
      },
      code: {
        python: `
def all_orders(nums):
    orders = []

    def settle(place):
        if place == len(nums):
            orders.append(nums[:])                            #@ full
            return
        for i in range(place, len(nums)):
            nums[place], nums[i] = nums[i], nums[place]       #@ swap
            settle(place + 1)
            nums[place], nums[i] = nums[i], nums[place]       #@ back

    settle(0)                                                 #@ begin
    return orders                                             #@ end
`,
        js: `
function allOrders(nums) {
  const orders = [];

  function settle(place) {
    if (place === nums.length) {
      orders.push([...nums]);                                 //@ full
      return;
    }
    for (let i = place; i < nums.length; i++) {
      [nums[place], nums[i]] = [nums[i], nums[place]];        //@ swap
      settle(place + 1);
      [nums[place], nums[i]] = [nums[i], nums[place]];        //@ back
    }
  }

  settle(0);                                                  //@ begin
  return orders;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> allOrders(int[] nums) {
    List<int[]> orders = new ArrayList<>();
    settle(nums, 0, orders);                                  //@ begin
    return orders;                                            //@ end
  }

  static void settle(int[] nums, int place, List<int[]> orders) {
    if (place == nums.length) {
      orders.add(nums.clone());                               //@ full
      return;
    }
    for (int i = place; i < nums.length; i++) {
      swap(nums, place, i);                                   //@ swap
      settle(nums, place + 1, orders);
      swap(nums, place, i);                                   //@ back
    }
  }

  static void swap(int[] nums, int a, int b) {
    int kept = nums[a];
    nums[a] = nums[b];
    nums[b] = kept;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

void settle(vector<int>& nums, size_t place, vector<vector<int>>& orders) {
  if (place == nums.size()) {
    orders.push_back(nums);                                   //@ full
    return;
  }
  for (size_t i = place; i < nums.size(); i++) {
    swap(nums[place], nums[i]);                               //@ swap
    settle(nums, place + 1, orders);
    swap(nums[place], nums[i]);                               //@ back
  }
}

vector<vector<int>> allOrders(vector<int> nums) {
  vector<vector<int>> orders;
  settle(nums, 0, orders);                                    //@ begin
  return orders;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only turns the row in a circle',
      js: `
function allOrders(nums) {
  return nums.map((_, i) => [...nums.slice(i), ...nums.slice(0, i)]);
}
`,
    },
    {
      name: 'Stores the row itself, not a copy',
      js: `
function allOrders(nums) {
  const orders = [];
  const settle = (place) => {
    if (place === nums.length) { orders.push(nums); return; }
    for (let i = place; i < nums.length; i++) {
      [nums[place], nums[i]] = [nums[i], nums[place]];
      settle(place + 1);
      [nums[place], nums[i]] = [nums[i], nums[place]];
    }
  };
  settle(0);
  return orders;
}
`,
    },
    {
      name: 'Does not swap back',
      js: `
function allOrders(nums) {
  const orders = [];
  const settle = (place) => {
    if (place === nums.length) { orders.push([...nums]); return; }
    for (let i = place; i < nums.length; i++) {
      [nums[place], nums[i]] = [nums[i], nums[place]];
      settle(place + 1);
    }
  };
  settle(0);
  return orders;
}
`,
    },
    {
      name: 'Forgets which numbers are used',
      js: `
function allOrders(nums) {
  const orders = [], row = [];
  const fill = () => {
    if (row.length === nums.length) { orders.push([...row]); return; }
    for (const number of nums) { row.push(number); fill(); row.pop(); }
  };
  fill();
  return orders;
}
`,
    },
  ],
  mistakes: [
    { title: 'Storing the row without copying it', text: '`orders.push(row)` stores the same list again and again. It is changed later, so in the end all entries look alike. Store a copy at the moment the row is full.', wrong: 'Stores the row itself, not a copy', shows: { nums: [6, 1] } },
    { title: 'Not swapping back', text: 'The loop counts on a list that looks the same before each turn. Without the second swap some orders come twice and others never. With two numbers it still works, so test with three.', wrong: 'Does not swap back', shows: { nums: [4, 9, 2] } },
    { title: 'Using a number again', text: 'Without a mark for used numbers, rows such as 6, 6 arise. With `row.includes(number)` instead of marks it works too, but each check then walks through the row.', wrong: 'Forgets which numbers are used', shows: { nums: [6, 1] } },
    { title: 'Turning the row in a circle', text: 'Moving the first number to the end again and again gives n rows, not all of them. For two people that is enough, for three it finds 3 of 6.', wrong: 'Only turns the row in a circle', shows: { nums: [4, 9, 2] } },
  ],
  questions: [
    { q: 'How many orders do n things have?', a: 'n choices for the first place, n − 1 for the second, and so on down to 1. The product is called the factorial of n. It grows faster than any power of two: 5 things have 120 orders, 10 have 3.6 million, 20 have more than 2 quintillion.' },
    { q: 'What if a number comes twice?', a: 'Then equal orders arise more than once. Sort the numbers first, and at each place skip a number that is equal to one already tried there. Collecting everything in a set works as well, but does the work for nothing first.' },
    { q: 'How do I get the orders sorted?', a: 'Sort `nums` and use the way with unused numbers. It tries small numbers first at each place, so the rows come out in dictionary order. The way with swaps does not keep that order.' },
    { q: 'Does it work without recursion?', a: 'Yes. Inserting needs only loops. Another way goes from one order to the next larger one: find the last place where a number is smaller than its right neighbour, swap it with the next larger one behind it, and turn the rest around.' },
    { q: 'How are arrangements and selections different?', a: 'An arrangement uses all the numbers and the order counts. A selection takes some of them and the order does not count. Three numbers have 6 arrangements and 8 selections.' },
  ],
  related: ['place-n-queens'],
}
