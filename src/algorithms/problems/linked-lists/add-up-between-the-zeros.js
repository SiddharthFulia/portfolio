const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
/** A belt with n nodes: a divider may stand wherever something was bought before it and after it. */
const beltOf = (r, n, divider, price) => {
  const belt = [0]
  while (belt.length < n - 1) belt.push(belt[belt.length - 1] && belt.length < n - 2 && r.chance(divider) ? 0 : price())
  return [...belt, 0]
}

export default {
  rank: 9009,
  title: 'Add up between the zeros',
  also: ['merge nodes in between zeros', 'sum of each group in a linked list', 'collapse groups of a list into their sums'],
  level: 'easy',
  parts: { 'linked-lists': 'sort-reorder-copy' },
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'Zeros cut a linked list of prices into groups. Turn each group into one node with its sum, in a single walk.',

  task: [
    'The things on the belt of a till lie one behind the other, and between two customers there is a bar. A machine has read the belt into a linked list: `belt` is the first node, a price in cents stands for a thing, and a 0 stands for a bar.',
    'Return a linked list with one node for each customer: what this customer has to pay, in the order of the belt.',
    'There is a bar at the very beginning and one at the very end. No two bars lie directly behind each other, so everybody buys something. You may change the nodes of the belt or make new ones.',
  ],
  call: {
    name: 'toPay',
    takes: { belt: { type: 'list', label: 'Prices on the belt, 0 is a bar', min: 0, max: 20000, least: 3, upTo: 100000, most: 9 } },
    gives: 'list',
    valid({ belt }) {
      if (belt[0] !== 0 || belt[belt.length - 1] !== 0) return 'The belt has to begin and to end with a 0.'
      if (belt.some((x, i) => i && x === 0 && belt[i - 1] === 0)) return 'Two zeros may not stand directly behind each other.'
    },
  },
  examples: [
    { in: { belt: [0, 85, 40, 0, 60, 0] }, out: [125, 60], why: 'Two customers. The first one pays 85 + 40, and the second one bought a single thing for 60.' },
    { in: { belt: [0, 70, 70, 70, 0] }, out: [210], why: 'One customer with three things of the same price. Two bars make only one group.' },
    { in: { belt: [0, 5, 20, 0, 8, 0, 8, 0] }, out: [25, 8, 8], why: 'The last two customers pay the same, but each of them has a node in the answer.' },
  ],
  limits: [
    { is: '3 to 100,000 nodes', so: 'There are at least two bars and one thing. A recursion from node to node would go far too deep.' },
    { is: 'Prices from 1 to 20,000 cents', so: 'Even if one customer buys everything, the sum is below 2,000,000,000 and fits into 32 bits.', met: ({ belt }) => belt.includes(20000) && belt.includes(1) },
  ],
  hints: [
    'Walk along the belt and keep a running sum. At which nodes do you have to do something else than add?',
    'The first bar closes nothing, because nobody was there before it. Each other bar closes exactly one customer.',
    'When a bar closes a group, nobody needs its 0 any more. What could you write on that node instead?',
  ],
  asks: {
    views: { belt: { type: 'list', label: 'the belt, 0 is a bar' }, pays: { type: 'list', label: 'what to return' } },
    *steps({ belt }) {
      const bars = range(0, belt.length).filter((i) => belt[i] === 0), sums = bars.slice(1).map((end, k) => belt.slice(bars[k], end).reduce((a, b) => a + b, 0))
      yield { say: `${belt.length} nodes on the belt. The ${bars.length} zeros are bars, the other numbers are prices.`, belt: { cells: belt, tone: { pair: bars } }, pays: { cells: [] } }
      for (let k = 0; k < sums.length; k++) {
        const things = range(bars[k] + 1, bars[k + 1])
        yield { say: `Customer ${k + 1} ${things.length > 1 ? `pays ${things.map((i) => belt[i]).join(' + ')} = ${sums[k]}` : `has one thing between two bars and pays ${sums[k]}`}.`, belt: { cells: belt, tone: { pair: [bars[k], bars[k + 1]], good: things } }, pays: { cells: sums.slice(0, k + 1), tone: { good: [k] } } }
      }
      yield { say: `Nobody stands before the first bar or behind the last one. They add no 0 to the answer.`, belt: { cells: belt, tone: { bad: [0, belt.length - 1] } }, pays: { cells: sums } }
    },
  },
  hidden: [
    { name: 'One thing on the belt', in: { belt: [0, 9, 0] }, breaks: 'A 0 too much, in front or behind. There is one customer, so the answer has one node.' },
    { name: 'One thing for each customer', in: { belt: [0, 7, 0, 90, 0, 7, 0] }, breaks: 'A sum that is not set back to 0. The second customer would pay the 7 of the first one as well.', catches: ['Goes on adding behind a bar', 'Jumps over the first thing behind a bar', 'Takes the next bar for the end of the belt'] },
    { name: 'Two customers pay the same', in: { belt: [0, 30, 20, 0, 50, 0] }, breaks: 'Writing a sum only when somebody new begins. Nobody comes after the second customer, and that 50 is lost.', catches: ['Goes on adding behind a bar', 'Takes the next bar for the end of the belt'] },
    { name: 'Two things behind the last but one bar', in: { belt: [0, 11, 0, 4, 6, 0] }, breaks: 'Going on to the next node twice at a bar. Then the 4 is never seen, and the last customer pays 6.', catches: ['Jumps over the first thing behind a bar'] },
    { name: 'One customer with a full belt', in: { belt: [0, 1, 2, 3, 4, 5, 6, 0] }, breaks: 'Joining a thing with its neighbour only once. This customer has six things, and the sum is 21.', catches: ['Joins a thing only once with the next one'] },
    { name: 'Largest size, one customer', size: 100000, make: (r, n) => ({ belt: [0, ...Array(n - 2).fill(20000), 0] }), want: ({ belt }) => [(belt.length - 2) * 20000], breaks: 'A recursion that first goes to the end of the belt: 100,000 calls inside each other are too many.', catches: ['Joins a thing only once with the next one'] },
    { name: 'Longest belt, one thing each', size: 99999, make: (r, n) => ({ belt: range(0, n | 1).map((i) => (i % 2 ? r.int(1, 20000) : 0)) }), want: ({ belt }) => belt.filter((x) => x), breaks: 'Building the answer by walking to its end for every new node. With 49,999 customers that is more than a billion steps.', catches: ['Goes on adding behind a bar', 'Jumps over the first thing behind a bar', 'Takes the next bar for the end of the belt'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Any slip at a bar, 10,000 times and more. Groups of one thing and of many follow each other without any order.', catches: ['Goes on adding behind a bar', 'Jumps over the first thing behind a bar', 'Joins a thing only once with the next one', 'Takes the next bar for the end of the belt'] },
  ],
  random: (r, n = r.int(3, 9)) => ({ belt: beltOf(r, n, n > 9 ? 0.2 : 0.5, () => r.int(1, n > 9 ? 20000 : 9)) }),
  worst: (n) => ({ belt: range(0, n).map((i) => (i === n - 1 || (i % 2 === 0 && i < n - 2) ? 0 : 5)) }),

  approaches: [
    {
      id: 'copy-and-cut',
      name: 'Copy the prices and cut them at the bars',
      time: 'O(n)', space: 'O(n)',
      cost: 'One step for each node to copy it and one more to add it: 200,000 steps for the longest belt. The copy takes as much room as the belt.',
      idea: [
        'In a row with places you can point at two bars at once. So write all prices into an array first. The bar at the front is `begin`.',
        'Look for the next 0, that is `end`. Everything between `begin` and `end` belongs to one customer: add it up and hang a new node with the sum behind the answer. Then `end` becomes the new `begin`.',
      ],
      right: 'Each bar but the first one is `end` exactly once, and `begin` is then the bar right before it, because it moves along every time. So the things between the two are those of one customer, nothing is added twice, and the sums come in the order of the belt.',
      use: 'When you want to keep the belt as it is, or need the groups themselves and not only their sums.',
      views: { prices: { type: 'row', label: 'prices, copied from the belt' }, pays: { type: 'list', label: 'the answer' } },
      *steps({ belt }) {
        const pays = []
        yield { at: 'copy', say: `Copy the ${belt.length} nodes into an array. Now two places can be held at once.`, vars: { begin: 0 }, prices: { cells: belt, tone: { now: range(0, belt.length) } }, pays: { cells: [] } }
        let begin = 0
        for (let end = 1; end < belt.length; end++) {
          if (belt[end]) continue
          const things = range(begin + 1, end), total = things.reduce((sum, i) => sum + belt[i], 0)
          yield { at: 'add', say: `Between this bar and the next one ${things.length === 1 ? `lies one thing: ${total}` : `lie ${things.length} things: ${things.map((i) => belt[i]).join(' + ')} = ${total}`}.`, vars: { begin, end, total }, prices: { cells: belt, at: { begin, end }, tone: { pair: [begin, end], now: things } } }
          pays.push(total)
          yield { at: 'write', say: `Hang ${total} behind the answer. The bar that closed this group opens the next one${end === belt.length - 1 ? ', but the belt ends here' : ''}.`, vars: { begin: end, end, total }, prices: { cells: belt, at: { begin: end }, tone: { kept: range(0, end) } }, pays: { cells: [...pays], tone: { now: [pays.length - 1] } } }
          begin = end
        }
        yield { at: 'end', say: `${pays.length === 1 ? 'One customer, one node' : `${pays.length} customers, ${pays.length} nodes`}. The belt itself has not changed.`, vars: {}, prices: { cells: belt, tone: { kept: range(0, belt.length) } }, pays: { cells: [...pays], tone: { good: range(0, pays.length) } } }
        return pays
      },
      code: {
        python: `
def to_pay(belt):
    prices, node = [], belt
    while node:
        prices.append(node.value)            #@ copy
        node = node.next                     #@ copy
    front = last = ListNode(0)
    begin = 0
    for end in range(1, len(prices)):
        if prices[end] != 0:
            continue
        total = sum(prices[i] for i in range(begin + 1, end))   #@ add
        last.next = ListNode(total)          #@ write
        last = last.next                     #@ write
        begin = end                          #@ write
    return front.next                        #@ end
`,
        js: `
function toPay(belt) {
  const prices = [];
  for (let node = belt; node; node = node.next) prices.push(node.value);   //@ copy
  const front = new ListNode(0);
  let last = front, begin = 0;
  for (let end = 1; end < prices.length; end++) {
    if (prices[end] !== 0) continue;
    let total = 0;
    for (let i = begin + 1; i < end; i++) total += prices[i];   //@ add
    last.next = new ListNode(total);         //@ write
    last = last.next;                        //@ write
    begin = end;                             //@ write
  }
  return front.next;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode toPay(ListNode belt) {
    List<Integer> prices = new ArrayList<>();
    for (ListNode node = belt; node != null; node = node.next) prices.add(node.value);   //@ copy
    ListNode front = new ListNode(0), last = front;
    int begin = 0;
    for (int end = 1; end < prices.size(); end++) {
      if (prices.get(end) != 0) continue;
      int total = 0;
      for (int i = begin + 1; i < end; i++) total += prices.get(i);   //@ add
      last.next = new ListNode(total);       //@ write
      last = last.next;                      //@ write
      begin = end;                           //@ write
    }
    return front.next;                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* toPay(ListNode* belt) {
  vector<int> prices;
  for (ListNode* node = belt; node; node = node->next) prices.push_back(node->value);   //@ copy
  ListNode front(0);
  ListNode* last = &front;
  int begin = 0;
  for (int end = 1; end < (int)prices.size(); end++) {
    if (prices[end] != 0) continue;
    int total = 0;
    for (int i = begin + 1; i < end; i++) total += prices[i];   //@ add
    last->next = new ListNode(total);        //@ write
    last = last->next;                       //@ write
    begin = end;                             //@ write
  }
  return front.next;                         //@ end
}
`,
      },
    },
    {
      id: 'the-bar-becomes-the-receipt',
      name: 'Write the sum on the bar that closes the group',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each node is looked at once: 100,000 steps for the longest belt. No node is made, only a sum and two places are remembered.',
      idea: [
        'The number of sums is the number of bars without the first one. So there is already a node for every sum: the bar that closes the group. Its 0 has done its work the moment you read it.',
        'Carry a running sum along the belt. At a bar write the sum on it, lead the arrow of the `last` finished bar straight to it, and begin again with 0. The first bar takes the part of the node in front.',
      ],
      right: 'When the walk comes to a bar, the sum holds exactly what came after the bar before, because it was set back there. The arrow from `last` jumps over the things of this customer and over nothing else. And the last node of the belt is a bar with no arrow, so the answer ends by itself.',
      use: 'The usual answer when the old list may be changed.',
      views: { belt: { type: 'list', label: 'the belt, changed on the way' } },
      *steps({ belt }) {
        const n = belt.length, cells = [...belt], next = belt.map((_, i) => (i + 1 < n ? i + 1 : null)), gone = [], good = []
        let last = 0, total = 0
        const draw = (at, say, node, tone = {}) => ({ at, say, vars: { total }, belt: { cells: [...cells], next: [...next], at: { last, node }, tone: { gone: [...gone], good: [...good], ...tone } } })
        yield draw('begin', 'The first bar closes nothing. It only holds the beginning, so it is the `last` one for now.', null, { pair: [0] })
        for (let node = 1; node < n; node++) {
          if (belt[node]) {
            total += belt[node]
            yield draw('add', `A thing for ${belt[node]}. The sum is ${total}.`, node, { now: [node] })
            continue
          }
          cells[node] = total
          next[last] = node
          gone.push(...range(last + 1, node))
          good.push(node)
          const from = last
          last = node
          yield { ...draw('close', `A bar, so this customer is done: write ${total} on it. ${from ? `The ${cells[from]}` : 'The first bar'} now leads straight here.`, null, { now: [node] }), vars: { total } }
          total = 0
          if (node + 1 < n) yield draw('again', `The next customer begins with a sum of 0.`, null)
        }
        gone.push(0)
        yield draw('end', `Return what comes behind the first bar: ${good.map((i) => cells[i]).join(', ')}.`, null)
        return good.map((i) => cells[i])
      },
      code: {
        python: `
def to_pay(belt):
    last, total = belt, 0             #@ begin
    node = belt.next
    while node:
        if node.value != 0:
            total += node.value       #@ add
        else:
            node.value = total        #@ close
            last.next = node          #@ close
            last = node               #@ close
            total = 0                 #@ again
        node = node.next
    return belt.next                  #@ end
`,
        js: `
function toPay(belt) {
  let last = belt, total = 0;         //@ begin
  for (let node = belt.next; node; node = node.next) {
    if (node.value !== 0) {
      total += node.value;            //@ add
    } else {
      node.value = total;             //@ close
      last.next = node;               //@ close
      last = node;                    //@ close
      total = 0;                      //@ again
    }
  }
  return belt.next;                   //@ end
}
`,
        java: `
class Solution {
  static ListNode toPay(ListNode belt) {
    ListNode last = belt;             //@ begin
    int total = 0;                    //@ begin
    for (ListNode node = belt.next; node != null; node = node.next) {
      if (node.value != 0) {
        total += node.value;          //@ add
      } else {
        node.value = total;           //@ close
        last.next = node;             //@ close
        last = node;                  //@ close
        total = 0;                    //@ again
      }
    }
    return belt.next;                 //@ end
  }
}
`,
        cpp: `
ListNode* toPay(ListNode* belt) {
  ListNode* last = belt;              //@ begin
  int total = 0;                      //@ begin
  for (ListNode* node = belt->next; node; node = node->next) {
    if (node->value != 0) {
      total += node->value;           //@ add
    } else {
      node->value = total;            //@ close
      last->next = node;              //@ close
      last = node;                    //@ close
      total = 0;                      //@ again
    }
  }
  return belt->next;                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes on adding behind a bar',
      js: `
function toPay(belt) {
  let last = belt, total = 0;
  for (let node = belt.next; node; node = node.next) {
    if (node.value) total += node.value;
    else {
      node.value = total;
      last = last.next = node;
    }
  }
  return belt.next;
}
`,
    },
    {
      name: 'Jumps over the first thing behind a bar',
      js: `
function toPay(belt) {
  let last = belt, total = 0;
  for (let node = belt.next; node; node = node.next) {
    if (node.value) total += node.value;
    else {
      node.value = total;
      last = last.next = node;
      total = 0;
      if (node.next) node = node.next;
    }
  }
  return belt.next;
}
`,
    },
    {
      name: 'Joins a thing only once with the next one',
      js: `
function toPay(belt) {
  const front = new ListNode(0);
  let last = front, node = belt.next;
  while (node) {
    last = last.next = new ListNode(node.value);
    if (node.next.value) {
      last.value += node.next.value;
      node = node.next;
    }
    while (node.value) node = node.next;
    node = node.next;
  }
  return front.next;
}
`,
    },
    {
      name: 'Takes the next bar for the end of the belt',
      js: `
function toPay(belt) {
  let node = belt.next, total = 0;
  while (node.value !== 0) {
    total += node.value;
    node = node.next;
  }
  return new ListNode(total);
}
`,
    },
  ],
  mistakes: [
    { title: 'Not setting the sum back', text: 'Without that line each customer also pays for all who came before. With a single customer it does not show, so try two.', wrong: 'Goes on adding behind a bar', shows: { belt: [0, 8, 0, 6, 0] } },
    { title: 'A 0 at the front of the answer', text: 'If the walk begins on the first bar, it finds a 0 at once and writes down a sum of nothing. Begin on the node behind it: then every bar you meet has a customer before it.' },
    { title: 'A 0 at the end of the answer', text: 'You can also collect each group in the bar that **opens** it and take the things out one by one. But then the last bar opens a group that does not exist, and it has to be cut off in an extra step.' },
    { title: 'One step too many behind a bar', text: 'A loop that goes on by itself and a second step inside the branch for the bar: together they pass over the first thing of the next customer. Let only one place of the code move on.', wrong: 'Jumps over the first thing behind a bar', shows: { belt: [0, 8, 0, 6, 3, 0] } },
    { title: 'An `if` where a loop belongs', text: 'Joining a node with the one behind it is right for two things. A customer may have any number of them, so go on joining until a bar comes.', wrong: 'Joins a thing only once with the next one', shows: { belt: [0, 8, 6, 3, 0] } },
  ],
  questions: [
    { q: 'Is it allowed to change the values of the list?', a: 'Here it is, the task says so. If others still read the old belt, hang a new node behind the answer at each closing bar instead. The walk stays the same, only the room grows with the number of customers.' },
    { q: 'What if two bars could lie directly behind each other?', a: 'Then there is a customer who bought nothing, and the same code writes a 0 for them. If such customers should not count, pass over a bar when the sum is 0.' },
    { q: 'Why does the answer begin at `belt.next`?', a: 'The first bar belongs to nobody. It serves as a node in front of the answer, so that the first sum is hung up like all others. What you return is the node behind it.' },
  ],
  related: ['remove-runs-with-sum-zero', 'remove-all-nodes-with-a-value', 'number-from-a-list-of-bits'],
}
