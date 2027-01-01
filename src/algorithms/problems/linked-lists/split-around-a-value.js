const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const split = (cells, x) => [...cells.filter((v) => v < x), ...cells.filter((v) => v >= x)]
const things = (n) => `${n} ${n === 1 ? 'thing' : 'things'}`

export default {
  rank: 725,
  title: 'Split a linked list around a value',
  known: ['stable partition', 'dummy node'],
  also: ['partition list', 'partition a linked list around x', 'smaller nodes before the others'],
  level: 'medium',
  tags: ['linked list'],
  topics: ['linked-lists', 'sorting'],
  about: 'Bring all nodes smaller than x to the front of a linked list, so that nobody overtakes within the two groups.',

  task: [
    'Only one till is open, and the line in front of it is long. The cashier calls: whoever has fewer than `x` things in the basket may go first. Nobody overtakes a person of their own group.',
    'The line is a linked list, `head` is its first customer, and the values say how many things each one has. Bend the arrows so that all with fewer than `x` things come first and all the others behind them, both in their old order. Return the first customer of the new line. Somebody with exactly `x` things belongs to the others.',
  ],
  call: {
    name: 'fewFirst',
    takes: {
      head: { type: 'list', label: 'Things in the baskets', min: 0, max: 1000, least: 0, upTo: 100000, most: 7 },
      x: { type: 'int', label: 'Fewer than x', min: 0, max: 1000, most: 99 },
    },
    gives: 'list',
  },
  examples: [
    { in: { head: [7, 4, 9, 5, 2], x: 5 }, out: [4, 2, 7, 9, 5], why: '4 and 2 are smaller than 5 and go first. 7, 9 and 5 follow. In both groups the order is the old one.' },
    { in: { head: [3, 1, 8], x: 6 }, out: [3, 1, 8], why: 'The small ones stand in front already. They are not sorted, so 3 stays before 1.' },
    { in: { head: [6, 9], x: 2 }, out: [6, 9], why: 'Nobody has fewer than 2 things.' },
    { in: { head: [], x: 4 }, out: [], why: 'Nobody waits at the till, so the new line is empty too.' },
  ],
  limits: [
    { is: '0 to 100,000 customers', so: 'One walk along the line is enough. Going back to the front for each small one is not needed.' },
    { is: '0 to 1,000 things', so: 'Several customers can have the same number, also exactly x.' },
  ],
  hints: [
    'If you could write a new list, how often would you have to walk along the old one?',
    'Send each customer into one of two lines while you walk. What do you have to remember of a line so that the next one can join at its end?',
    'At the end both lines become one. Look at the arrow of the very last customer. Who was behind that person at the beginning?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the line, the till is on the left' } },
    *steps({ head: cells }) {
      const after = split(cells, 5), draw = (say, list, tone = {}, at) => ({ say, line: { cells: list, next: chain(5), tone, at } })
      yield draw('Five customers wait at the till. The numbers say how many things they have in the basket.', cells, {}, { head: 0 })
      yield draw('x = 5. Two customers have fewer than 5 things: the 4 and the 2.', cells, { now: [1, 4] })
      yield draw('Exactly 5 is not fewer than 5. This customer belongs to the others, with 7 and 9.', cells, { pair: [0, 2, 3] })
      yield draw('The small ones go first. The 4 was in front of the 2 and still is.', after, { now: [0, 1], pair: [2, 3, 4] })
      yield draw('Sorting them would be wrong: 2 must not overtake 4, and 5 must not overtake 7.', [2, 4, 5, 7, 9], { bad: [0, 1, 2, 3] })
      yield draw('Return the first customer of the new line, the 4. Along the arrows it reads 4, 2, 7, 9, 5.', after, { good: from(0, 5) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'One customer', in: { head: [3], x: 3 } },
    { name: 'Two in the wrong order', in: { head: [8, 1], x: 5 } },
    { name: 'Everybody is small', in: { head: [3, 1, 2], x: 9 } },
    { name: 'Everybody has exactly x', in: { head: [4, 4, 4], x: 4 } },
    { name: 'Always in turn', in: { head: [9, 1, 8, 2, 7, 3], x: 5 } },
    { name: 'The small ones at the end', in: { head: [6, 7, 8, 1, 2], x: 5 } },
    { name: 'The first one is small, the last one too', in: { head: [1, 6, 5, 2], x: 5 } },
    { name: 'Empty and very full baskets', in: { head: [1000, 0, 1000, 0], x: 1000 } },
    { name: '900 customers', in: { head: from(0, 900).map((i) => (i * 37) % 101), x: 50 } },
    { name: 'Nothing is smaller than 0', in: { head: [0, 3, 0], x: 0 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => (n > 7 ? { head: r.ints(n, 0, 1000), x: r.int(300, 700) } : { head: r.ints(n, 0, 9), x: r.int(0, 10) }),
  worst: (n) => ({ head: from(0, n).map((i) => (i % 2 ? i % 500 : 1000 - (i % 500))), x: 500 }),

  approaches: [
    {
      id: 'copy',
      name: 'Walk along twice and write a new list',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over n nodes. The new list has n nodes of its own.',
      idea: [
        'Walk along the line and write down all numbers smaller than `x`. Then walk along it a second time and write down the others behind them.',
        'Make a new list from these numbers. The old one is not touched.',
      ],
      right: 'The first walk meets the small ones in their old order, the second walk meets the others in theirs. Every number is smaller than x or it is not, so it is written down in exactly one of the two walks.',
      use: 'When the old list has to stay as it is, or to have a sure answer to compare with. It makes new nodes, so whoever holds on to an old one does not see the change.',
      views: { line: { type: 'list', label: 'the line' }, made: { type: 'list', label: 'the new list' } },
      *steps({ head: cells, x }) {
        const n = cells.length, made = []
        const draw = (at, say, i, tone, fresh = false) => ({ at, say, line: { cells, next: chain(n), at: { node: i }, tone }, made: { cells: made, next: chain(made.length), tone: { good: fresh ? [made.length - 1] : [] } } })
        yield { ...draw('start', n ? `Walk along the line twice. First take only those with fewer than ${things(x)}.` : 'Nobody waits, so the new list stays empty.', null, {}), vars: { x } }
        for (let i = 0; i < n; i++) {
          const take = cells[i] < x
          if (take) made.push(cells[i])
          yield draw(take ? 'few' : 'first', take ? `${cells[i]} is smaller than ${x}. Write it down.` : `${cells[i]} is not smaller than ${x}. Leave it for the second walk.`, i, { now: [i] }, take)
        }
        for (let i = 0; i < n; i++) {
          const take = cells[i] >= x
          if (take) made.push(cells[i])
          yield draw(take ? 'many' : 'second', take ? `Second walk: ${cells[i]} was left out before. It goes behind the others.` : `Second walk: ${cells[i]} is written down already.`, i, { now: [i] }, take)
        }
        yield { ...draw('end', n ? `The new list begins with ${made[0]}. Return its first node.` : 'Return the empty list.', null, {}), made: { cells: made, next: chain(n), tone: { good: from(0, n) }, at: { answer: n ? 0 : null } } }
        return made
      },
      code: {
        python: `
def few_first(head, x):
    order = []                        #@ start
    node = head
    while node:
        if node.value < x:            #@ first
            order.append(node.value)  #@ few
        node = node.next
    node = head
    while node:
        if node.value >= x:           #@ second
            order.append(node.value)  #@ many
        node = node.next
    made = None
    for value in reversed(order):
        made = ListNode(value, made)
    return made                       #@ end
`,
        js: `
function fewFirst(head, x) {
  const order = [];                                 //@ start
  for (let node = head; node; node = node.next) {
    if (node.value < x)                             //@ first
      order.push(node.value);                       //@ few
  }
  for (let node = head; node; node = node.next) {
    if (node.value >= x)                            //@ second
      order.push(node.value);                       //@ many
  }
  let made = null;
  for (let i = order.length - 1; i >= 0; i--) made = new ListNode(order[i], made);
  return made;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode fewFirst(ListNode head, int x) {
    List<Integer> order = new ArrayList<>();                      //@ start
    for (ListNode node = head; node != null; node = node.next) {
      if (node.value < x)                                         //@ first
        order.add(node.value);                                    //@ few
    }
    for (ListNode node = head; node != null; node = node.next) {
      if (node.value >= x)                                        //@ second
        order.add(node.value);                                    //@ many
    }
    ListNode made = null;
    for (int i = order.size() - 1; i >= 0; i--) made = new ListNode(order.get(i), made);
    return made;                                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* fewFirst(ListNode* head, int x) {
  vector<int> order;                                   //@ start
  for (ListNode* node = head; node; node = node->next) {
    if (node->value < x)                               //@ first
      order.push_back(node->value);                    //@ few
  }
  for (ListNode* node = head; node; node = node->next) {
    if (node->value >= x)                              //@ second
      order.push_back(node->value);                    //@ many
  }
  ListNode* made = nullptr;
  for (int i = (int)order.size() - 1; i >= 0; i--) made = new ListNode(order[i], made);
  return made;                                         //@ end
}
`,
      },
    },
    {
      id: 'forward',
      name: 'Bring each small one forward to the border',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk, and at most three arrows for each small node. Nothing but a few names has to be remembered.',
      idea: [
        'Keep one line and remember its border: the last small customer at the front. Walk along the line. The big ones stay where they are.',
        'When a small one comes, take it out and put it back in right behind the border. Then it is the border itself. Three arrows change: the one that led to it, its own, and that of the old border.',
        'As long as no big one was met, the small one stands right already. Then only the border moves on.',
      ],
      right: 'Up to the walker the line always consists of small ones up to the border and big ones behind it. A small one joins behind all small ones that came before it, so these keep their order. The big ones are never moved against each other, somebody only leaves from between them.',
      use: 'When only a few nodes are small and the rest should be left alone. It needs a case for the beginning, which the two lines do not.',
      views: { line: { type: 'list', label: 'the line, L is a leader in front' } },
      *steps({ head, x }) {
        let line = head.map((_, i) => i + 1), border = 0, at = 0 // the numbers of the nodes in their present order, 0 is the leader
        const cells = ['L', ...head], n = head.length
        const draw = (mark, say, tone = {}, skip = null) => {
          const order = [0, ...line], spot = (i) => order.indexOf(i), next = chain(n + 1)
          if (skip) next[spot(at)] = spot(skip) < n ? spot(skip) + 1 : null
          return { at: mark, say, line: { cells: order.map((i) => cells[i]), next, at: { border: spot(border), at: spot(at) }, tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map(spot)])) } }
        }
        yield { ...draw('start', `Put a leader L in front. No small one was met yet, so the border is at L.`), vars: { x } }
        for (;;) {
          const node = line[at ? line.indexOf(at) + 1 : 0]
          if (node === undefined) break
          if (cells[node] >= x) {
            at = node
            yield draw('stay', `${cells[node]} is not smaller than ${x}. It stays, and the walk goes on.`, { now: [node] })
          } else if (at === border) {
            border = at = node
            yield draw('grow', `${cells[node]} is smaller than ${x} and stands right behind the border already. The border moves on to it.`, { good: [node] })
          } else {
            const after = line[line.indexOf(node) + 1]
            yield draw('out', `${cells[node]} is smaller than ${x} but stands behind big ones. Take it out: ${cells[at]} leads ${after === undefined ? 'nowhere' : `to ${cells[after]}`} now.`, { now: [node] }, node)
            line = line.filter((i) => i !== node)
            line.splice(border ? line.indexOf(border) + 1 : 0, 0, node)
            const old = border
            border = node
            yield draw('hook', `Put it back in behind ${old ? `the ${cells[old]}` : 'the leader'}. Now ${cells[node]} is the last small one, so the border is here.`, { good: [node] })
          }
        }
        const after = split(head, x)
        yield draw('end', n ? `The end is reached. Drop the leader and return the node behind it, the ${after[0]}.` : 'Without the leader the line is empty.', { good: line, gone: [0] })
        return after
      },
      code: {
        python: `
def few_first(head, x):
    leader = ListNode(0, head)
    border = at = leader            #@ start
    while at.next:
        node = at.next
        if node.value >= x:
            at = node               #@ stay
        elif at is border:
            border = at = node      #@ grow
        else:
            at.next = node.next     #@ out
            node.next = border.next  #@ hook
            border.next = node      #@ hook
            border = node           #@ hook
    return leader.next              #@ end
`,
        js: `
function fewFirst(head, x) {
  const leader = new ListNode(0, head);
  let border = leader, at = leader;  //@ start
  while (at.next) {
    const node = at.next;
    if (node.value >= x) {
      at = node;                     //@ stay
    } else if (at === border) {
      border = at = node;            //@ grow
    } else {
      at.next = node.next;           //@ out
      node.next = border.next;       //@ hook
      border.next = node;            //@ hook
      border = node;                 //@ hook
    }
  }
  return leader.next;                //@ end
}
`,
        java: `
class Solution {
  static ListNode fewFirst(ListNode head, int x) {
    ListNode leader = new ListNode(0, head);
    ListNode border = leader, at = leader;  //@ start
    while (at.next != null) {
      ListNode node = at.next;
      if (node.value >= x) {
        at = node;                          //@ stay
      } else if (at == border) {
        border = at = node;                 //@ grow
      } else {
        at.next = node.next;                //@ out
        node.next = border.next;            //@ hook
        border.next = node;                 //@ hook
        border = node;                      //@ hook
      }
    }
    return leader.next;                     //@ end
  }
}
`,
        cpp: `
ListNode* fewFirst(ListNode* head, int x) {
  ListNode leader(0, head);
  ListNode *border = &leader, *at = &leader;  //@ start
  while (at->next) {
    ListNode* node = at->next;
    if (node->value >= x) {
      at = node;                              //@ stay
    } else if (at == border) {
      border = at = node;                     //@ grow
    } else {
      at->next = node->next;                  //@ out
      node->next = border->next;              //@ hook
      border->next = node;                    //@ hook
      border = node;                          //@ hook
    }
  }
  return leader.next;                         //@ end
}
`,
      },
    },
    {
      id: 'chains',
      name: 'Send them into two lines and join these',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with one arrow for each node, and two more arrows at the end.',
      idea: [
        'Open a second line. While you walk along, everybody joins the end of one of the two: those with fewer than `x` things the upper one, the others the lower one. For each line you only have to know who is last.',
        'Give both lines a leader at the start. Then there is always somebody to join behind, also for the first customer.',
        'At the end the last one of the upper line leads to the first one of the lower line. One more arrow has to be cut: the last one of the lower line still points to whoever was behind it at the beginning.',
      ],
      right: [
        'Everybody joins behind all earlier ones of the same group, so nobody overtakes there.',
        'An old arrow does no harm as long as somebody else joins, because joining writes it anew. Only the two last ones get no new arrow that way. The upper one gets its own at the join, and the lower one is cut. So no old arrow is left.',
      ],
      use: 'The one to write down: one arrow for each node and no special case. It works just as well for three or more groups.',
      views: { line: { type: 'list', label: 'the old line and the two new ones' } },
      *steps({ head, x }) {
        const n = head.length, cells = [`<${x}`, `≥${x}`, ...head], row = [1, 2, ...head.map(() => 0)], next = [null, null, ...chain(n).map((j) => (j === null ? null : j + 2))]
        let few = 0, many = 1
        const done = []
        const draw = (at, say, tone = {}, places = { few, many }) => ({ at, say, line: { cells, next, row, at: places, tone: { gone: [0, 1], kept: done, ...tone } } })
        yield { ...draw('start', `Open two lines, each with a leader: the upper one for fewer than ${things(x)}, the lower one for the others.`), vars: { x } }
        for (let i = 2; i < n + 2; i++) {
          const small = cells[i] < x, end = small ? few : many
          next[end] = i
          row[i] = small ? 1 : 2
          if (small) few = i; else many = i
          const old = next[i], stray = old !== null && !done.length
          yield draw(small ? 'few' : 'many', `${cells[i]} is ${small ? '' : 'not '}smaller than ${x} and joins the ${small ? 'upper' : 'lower'} line.${stray ? ` Its old arrow still leads to the ${cells[old]}.` : ''}`, { now: [i] })
          done.push(i)
        }
        const stale = many > 1 ? next[many] : null
        if (stale !== null) {
          // What would happen if the lines were joined now
          const round = [...from(stale, n + 2), ...from(2, stale).filter((i) => row[i] === 2)]
          next[few] = next[1]
          yield draw([], `If you joined the lines now, they would run in a circle: the old arrow of the ${cells[many]} still leads to the ${cells[stale]}.`, { bad: round })
          next[few] = null
        }
        next[many] = null
        yield draw('cut', stale !== null ? `So first cut the arrow of the ${cells[many]}. Nobody comes behind it any more.` : many > 1 ? `The last one below, the ${cells[many]}, leads nowhere. That is as it should be.` : 'Nobody is in the lower line. Its leader leads nowhere.', many > 1 ? { now: [many] } : {})
        next[few] = next[1]
        yield draw('join', next[1] === null ? 'There is no lower line to join.' : `Now join them: ${few ? `the ${cells[few]}, the last one above,` : 'the upper leader'} leads to the ${cells[next[1]]}, the first one below.`, next[1] === null ? {} : { now: few ? [few, next[1]] : [next[1]] })
        const after = split(head, x)
        yield draw('end', n ? `Drop the leaders. The line begins behind the upper one and reads ${after.join(', ')}.` : 'Both lines are empty, and so is the answer.', { good: from(2, n + 2) }, {})
        return after
      },
      code: {
        python: `
def few_first(head, x):
    upper = few = ListNode(0)    #@ start
    lower = many = ListNode(0)   #@ start
    while head:
        if head.value < x:
            few.next = head      #@ few
            few = head           #@ few
        else:
            many.next = head     #@ many
            many = head          #@ many
        head = head.next
    many.next = None             #@ cut
    few.next = lower.next        #@ join
    return upper.next            #@ end
`,
        js: `
function fewFirst(head, x) {
  const upper = new ListNode(0), lower = new ListNode(0);  //@ start
  let few = upper, many = lower;                           //@ start
  for (; head; head = head.next) {
    if (head.value < x) {
      few.next = head;                                     //@ few
      few = head;                                          //@ few
    } else {
      many.next = head;                                    //@ many
      many = head;                                         //@ many
    }
  }
  many.next = null;                                        //@ cut
  few.next = lower.next;                                   //@ join
  return upper.next;                                       //@ end
}
`,
        java: `
class Solution {
  static ListNode fewFirst(ListNode head, int x) {
    ListNode upper = new ListNode(0), few = upper;   //@ start
    ListNode lower = new ListNode(0), many = lower;  //@ start
    for (; head != null; head = head.next) {
      if (head.value < x) {
        few.next = head;                             //@ few
        few = head;                                  //@ few
      } else {
        many.next = head;                            //@ many
        many = head;                                 //@ many
      }
    }
    many.next = null;                                //@ cut
    few.next = lower.next;                           //@ join
    return upper.next;                               //@ end
  }
}
`,
        cpp: `
ListNode* fewFirst(ListNode* head, int x) {
  ListNode upper(0), lower(0);            //@ start
  ListNode *few = &upper, *many = &lower;  //@ start
  for (; head; head = head->next) {
    if (head->value < x) {
      few->next = head;                   //@ few
      few = head;                         //@ few
    } else {
      many->next = head;                  //@ many
      many = head;                        //@ many
    }
  }
  many->next = nullptr;                   //@ cut
  few->next = lower.next;                 //@ join
  return upper.next;                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the old arrow of the very last node in place',
      js: `
function fewFirst(head, x) {
  const upper = new ListNode(0), lower = new ListNode(0);
  let few = upper, many = lower;
  for (; head; head = head.next) {
    if (head.value < x) few = few.next = head;
    else many = many.next = head;
  }
  few.next = lower.next;
  return upper.next;
}
`,
    },
    {
      name: 'Puts each small one at the very front',
      js: `
function fewFirst(head, x) {
  const leader = new ListNode(0, head);
  let at = leader;
  while (at.next) {
    const node = at.next;
    if (node.value >= x || at === leader) { at = node; continue; }
    at.next = node.next;
    node.next = leader.next;
    leader.next = node;
  }
  return leader.next;
}
`,
    },
    {
      name: 'Counts those with exactly x as small',
      js: `
function fewFirst(head, x) {
  const upper = new ListNode(0), lower = new ListNode(0);
  let few = upper, many = lower;
  for (; head; head = head.next) {
    if (head.value <= x) few = few.next = head;
    else many = many.next = head;
  }
  many.next = null;
  few.next = lower.next;
  return upper.next;
}
`,
    },
    {
      name: 'Swaps numbers from both ends, as in an array',
      js: `
function fewFirst(head, x) {
  const nodes = [];
  for (let node = head; node; node = node.next) nodes.push(node);
  let left = 0, right = nodes.length - 1;
  while (left < right) {
    if (nodes[left].value < x) left++;
    else if (nodes[right].value >= x) right--;
    else [nodes[left].value, nodes[right].value] = [nodes[right].value, nodes[left].value];
  }
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the last arrow', text: 'The last one of the lower line still points to the customer who stood behind at the beginning. If that one is in the upper line, the new line runs in a circle and never ends. Cut the arrow before you join the lines.', wrong: 'Leaves the old arrow of the very last node in place', shows: { head: [6, 1], x: 5 } },
    { title: 'Turning the small ones round', text: 'Whoever puts each small one at the very front lets the later one overtake the earlier one. They have to join behind the small one that came before them.', wrong: 'Puts each small one at the very front', shows: { head: [9, 1, 2], x: 5 } },
    { title: 'Mixing up smaller and not larger', text: 'The task says fewer than x. A customer with exactly x things belongs to the second group. With `<=` this one moves to the front.', wrong: 'Counts those with exactly x as small', shows: { head: [7, 5], x: 5 } },
    { title: 'Swapping as in an array', text: 'Two walkers from both ends split an array without extra memory. But every swap carries a number past all those in between, so the order within the groups is lost.', wrong: 'Swaps numbers from both ends, as in an array', shows: { head: [8, 6, 1], x: 5 } },
  ],
  questions: [
    { q: 'Why does the forgotten arrow not show in every test?', a: 'If the last customer of the old line is one of the big ones, this arrow leads nowhere anyway. The mistake only shows when somebody small stands at the very end, so always try such a line.' },
    { q: 'What are the two leaders good for?', a: 'Without them each line begins empty, and the first one to join needs a case of its own, twice. With them there is always a node whose arrow can be set. They stay behind when the answer is returned.' },
    { q: 'Is this a step of quicksort?', a: 'Yes, splitting around a value is what quicksort does again and again. On a list it is even nicer than on an array: equal and unequal values keep their order, and no memory is needed.' },
    { q: 'Can I split into three groups in the same way?', a: 'Yes, with three lines: smaller, equal and larger. At the end two joins are needed. Cut the last arrow of the larger line, then join from the back: first equal to larger, then smaller to equal. In this order the leaders also take care of an empty line in the middle.' },
  ],
  related: ['merge-two-sorted-linked-lists', 'sort-three-kinds-in-one-walk', 'sort-a-linked-list'],
}
