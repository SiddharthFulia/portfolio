const chain = (n) => Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : null))

export default {
  rank: 12,
  title: 'Reverse a linked list',
  known: ['in-place reversal', 'three pointers'],
  also: ['turn a linked list around', 'reverse a singly linked list', 'flip a linked list'],
  level: 'easy',
  tags: ['linked list', 'recursion', 'stack'],
  topics: ['linked-lists', 'stacks'],
  about: 'Turn all arrows of a linked list around, so that it begins with the node that was the last one.',

  task: [
    'You get `head`, the first node of a linked list. Every node has a `value` and an arrow `next` to the node behind it. The arrow of the last node leads nowhere.',
    'Turn the list around and return its new first node, the one that was last before. An empty list stays empty.',
  ],
  call: {
    name: 'turnAround',
    takes: { head: { type: 'list', label: 'Linked list', min: -1000, max: 1000, least: 0, upTo: 100000, most: 7 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [4, 9, 2, 7] }, out: [7, 2, 9, 4], why: 'The 7 was last and comes first now. The 4 has become the end.' },
    { in: { head: [5, 5, 8] }, out: [8, 5, 5], why: 'Equal values are fine. Both nodes with a 5 move to the back.' },
    { in: { head: [] }, out: [], why: 'Without a node there is no arrow to turn.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'One walk along the list is 100,000 steps. Walking to its end anew for each node would be 5 billion.' },
    { is: 'Values between -1,000 and 1,000', so: 'Values may repeat, so a value does not tell you which node it is in.' },
  ],
  hints: [
    'Look at a single node in the middle of the list. Which one thing about it has to change?',
    'As soon as you bend an arrow, the way to the rest of the list is lost. What do you have to write down before?',
    'Walk with three names: the first node of the part that is turned already, the node you are at, and the rest behind it.',
  ],
  asks: {
    views: { list: { type: 'list', label: 'the list' } },
    *steps({ head: cells }) {
      const draw = (say, next, tone = {}, at) => ({ say, list: { cells, next, tone, at } })
      yield draw('Four nodes. Each knows only the one behind it, and the arrow of 7 leads nowhere.', chain(4), {}, { head: 0 })
      yield draw('All arrows are to point the other way: 9 to 4, 2 to 9 and 7 to 2.', [null, 0, 1, 2], { pair: [0, 1, 2, 3] })
      yield draw('The 4 was the first and is the end now. Its arrow leads nowhere.', [null, 0, 1, 2], { now: [0] })
      yield draw('An old arrow that stays is a mistake. From 4 back to 9, the list would never come to an end.', [1, 0, 1, 2], { bad: [0, 1] })
      yield draw('Return the node 7. From there the list reads 7, 2, 9, 4.', [null, 0, 1, 2], { good: [3] }, { answer: 3 })
    },
  },
  cases: [
    { name: 'A single node', in: { head: [3] } },
    { name: 'Two nodes', in: { head: [1, 2] } },
    { name: 'The same from both sides', in: { head: [6, 1, 6] } },
    { name: 'All values equal', in: { head: [4, 4, 4, 4] } },
    { name: 'Smallest and largest value', in: { head: [-1000, 0, 1000] } },
    { name: '800 nodes', in: { head: Array.from({ length: 800 }, (_, i) => i) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => ({ head: r.ints(n, 0, n > 7 ? 1000 : 20) }),
  worst: (n) => ({ head: Array.from({ length: n }, (_, i) => i % 1000) }),

  approaches: [
    {
      id: 'values',
      name: 'Copy the values and write them back',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks along the list. In between, all n values lie on the stack.',
      idea: [
        'Leave the arrows as they are and move only the values. On a first walk put each value onto a stack.',
        'Walk a second time from the start and write into each node what lies on top of the stack. The list you were given is changed by this.',
      ],
      right: 'A stack gives back last what came first. So the first node receives the last value, the second one the last but one, and so on to the end. Both walks visit the same nodes, so the stack is empty exactly when the second walk is over.',
      use: 'When values are small and nobody else holds on to a node. If another part of the program points at the node with the 4, it finds a different value there afterwards.',
      views: { list: { type: 'list', label: 'the list' }, values: { type: 'stack', label: 'values' } },
      *steps({ head }) {
        const cells = [...head], n = cells.length, values = []
        const draw = (at, say, node, tone = {}) => ({ at, say, list: { cells, next: chain(n), at: { node }, tone }, values: { cells: values, tone: at === 'collect' ? { now: [values.length - 1] } : {} } })
        for (let i = 0; i < n; i++) {
          values.push(cells[i])
          yield draw('collect', `Put the ${cells[i]} onto the stack${i ? ', on top of what was there' : ' and leave the node as it is'}.`, i, { now: [i] })
        }
        if (n) yield draw('again', `All ${n} values are on the stack. Go back to the first node.`, 0)
        for (let i = 0; i < n; i++) {
          const old = cells[i]
          cells[i] = values.pop()
          yield draw('write', `Take ${cells[i]} from the top and write it over the ${old}.`, i, { good: Array.from({ length: i }, (_, k) => k), now: [i] })
        }
        yield draw('end', n ? 'The stack is empty and every node has its new value. The first node is still the first.' : 'There is no node, so nothing has to be done.', null, { good: cells.map((_, i) => i) })
        return cells
      },
      code: {
        python: `
def turn_around(head):
    values = []
    node = head
    while node:
        values.append(node.value)  #@ collect
        node = node.next           #@ collect
    node = head                    #@ again
    while node:
        node.value = values.pop()  #@ write
        node = node.next           #@ write
    return head                    #@ end
`,
        js: `
function turnAround(head) {
  const values = [];
  for (let node = head; node; node = node.next) {
    values.push(node.value);                       //@ collect
  }
  for (let node = head; node; node = node.next) {  //@ again
    node.value = values.pop();                     //@ write
  }
  return head;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode turnAround(ListNode head) {
    Deque<Integer> values = new ArrayDeque<>();
    for (ListNode node = head; node != null; node = node.next) {
      values.push(node.value);                                    //@ collect
    }
    for (ListNode node = head; node != null; node = node.next) {  //@ again
      node.value = values.pop();                                  //@ write
    }
    return head;                                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* turnAround(ListNode* head) {
  vector<int> values;
  for (ListNode* node = head; node; node = node->next) {
    values.push_back(node->value);                        //@ collect
  }
  for (ListNode* node = head; node; node = node->next) {  //@ again
    node->value = values.back();                          //@ write
    values.pop_back();                                    //@ write
  }
  return head;                                            //@ end
}
`,
      },
    },
    {
      id: 'recursion',
      name: 'Turn the rest first, then join yourself',
      time: 'O(n)', space: 'O(n)',
      cost: 'One call for each node, and all of them are open when the end of the list is reached.',
      idea: [
        'Suppose somebody had turned everything behind the current node already. Then only this node is missing: it belongs behind the last one of the turned part.',
        'That last one is easy to find. It is the old neighbour, and the arrow of the current node still leads to it. Let the neighbour point back, and let the current node point nowhere.',
      ],
      right: 'A list of one node is turned already. For a longer one, the call for the rest returns a list that is turned and ends with the old neighbour, because that was its first node. Hanging the current node behind it makes the turned list one node longer, and this node is the new end.',
      use: 'To practise thinking from the end. For long lists it is the wrong tool: Python stops at about 1,000 open calls, JavaScript at about 10,000.',
      views: { list: { type: 'list', label: 'the list' }, calls: { type: 'stack', label: 'open calls' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n), open = []
        const draw = (at, say, head, tone = {}, first = null) => ({ at, say, list: { cells, next, at: { head, first }, tone }, calls: { cells: open.map((i) => cells[i]) } })
        if (!n) { yield draw('last', 'There is no node, so the list is turned already.', null); return [] }
        const back = (i) => Array.from({ length: n - i }, (_, k) => i + k)
        for (let i = 0; i < n - 1; i++) {
          open.push(i)
          yield draw('deeper', `The ${cells[i]} waits until everything behind it is turned. Go on to ${cells[i + 1]}.`, i, { kept: open })
        }
        open.push(n - 1)
        yield draw('last', `Nothing stands behind ${cells[n - 1]}. It is the new first node.`, n - 1, { kept: open.slice(0, -1), good: [n - 1] })
        for (let i = n - 2; i >= 0; i--) {
          open.pop()
          next[i + 1] = i; next[i] = null
          yield draw('turn', `Back at ${cells[i]}: its neighbour ${cells[i + 1]} now points to it, and ${cells[i]} points nowhere.`, i, { kept: open.slice(0, -1), good: back(i) })
        }
        open.pop()
        yield draw(n > 1 ? 'back' : 'last', `All calls are closed. The turned list begins with ${cells[n - 1]}.`, 0, { good: back(0) }, n > 1 ? n - 1 : null)
        return [...cells].reverse()
      },
      code: {
        python: `
def turn_around(head):
    if not head or not head.next:   #@ last
        return head                 #@ last
    first = turn_around(head.next)  #@ deeper
    head.next.next = head           #@ turn
    head.next = None                #@ turn
    return first                    #@ back
`,
        js: `
function turnAround(head) {
  if (!head || !head.next) return head;  //@ last
  const first = turnAround(head.next);   //@ deeper
  head.next.next = head;                 //@ turn
  head.next = null;                      //@ turn
  return first;                          //@ back
}
`,
        java: `
class Solution {
  static ListNode turnAround(ListNode head) {
    if (head == null || head.next == null) return head;  //@ last
    ListNode first = turnAround(head.next);              //@ deeper
    head.next.next = head;                               //@ turn
    head.next = null;                                    //@ turn
    return first;                                        //@ back
  }
}
`,
        cpp: `
ListNode* turnAround(ListNode* head) {
  if (!head || !head->next) return head;     //@ last
  ListNode* first = turnAround(head->next);  //@ deeper
  head->next->next = head;                   //@ turn
  head->next = nullptr;                      //@ turn
  return first;                              //@ back
}
`,
      },
    },
    {
      id: 'arrows',
      name: 'Turn arrow after arrow',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each node is visited once and gets one new arrow. Three names are all that has to be remembered.',
      idea: [
        'Walk along the list and split it in two: `turned` is the first node of the part whose arrows already point back, `node` is the one whose turn it is.',
        'In every round note the node behind, called `rest`, then bend the arrow of `node` back to `turned`. Now `node` heads the turned part, and the walk goes on at `rest`.',
      ],
      right: 'At the start of each round two lists lie there: the turned one with everything before `node`, last node first, and the untouched one from `node` on. A round moves one node from the head of the second to the head of the first. When the second is empty, the first holds all nodes in the opposite order.',
      use: 'The way to know by heart. It creates no nodes, works at any length, and is a building block for turning only a piece of a list.',
      views: { list: { type: 'list', label: 'the list' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n)
        let turned = null
        const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k)
        const draw = (at, say, places, now) => ({ at, say, list: { cells, next, at: places, tone: { good: range(0, now), now: now < n ? [now] : [] } } })
        yield draw('begin', n ? `Nothing is turned yet. Begin at the first node, ${cells[0]}.` : 'There is no node. The turned list stays empty.', { node: n ? 0 : null }, 0)
        for (let node = 0; node < n; node++) {
          const rest = node + 1 < n ? node + 1 : null
          yield draw('keep', rest === null ? `Behind ${cells[node]} comes nothing more, so rest is empty.` : `Note that the rest begins with ${cells[rest]}. After the turn no arrow leads there.`, { turned, node, rest }, node)
          next[node] = turned
          yield draw('turn', turned === null ? `Turn the arrow of ${cells[node]}. No node was turned before it, so it leads nowhere: this is the new end.` : `Turn the arrow of ${cells[node]}: it points back to ${cells[turned]} now.`, { turned, node, rest }, node)
          turned = node
          yield draw('move', `The turned part begins with ${cells[node]} now. ${rest === null ? 'No node is left to turn.' : `Go on with ${cells[rest]}.`}`, { turned, node: rest }, node + 1)
        }
        if (n) yield draw('end', `The walk is over. The list begins with ${cells[turned]}, which was last before.`, { turned }, n)
        else yield draw('end', 'Return the empty list.', {}, 0)
        return [...cells].reverse()
      },
      code: {
        python: `
def turn_around(head):
    turned = None           #@ begin
    node = head             #@ begin
    while node:
        rest = node.next    #@ keep
        node.next = turned  #@ turn
        turned = node       #@ move
        node = rest         #@ move
    return turned           #@ end
`,
        js: `
function turnAround(head) {
  let turned = null, node = head;  //@ begin
  while (node) {
    const rest = node.next;        //@ keep
    node.next = turned;            //@ turn
    turned = node;                 //@ move
    node = rest;                   //@ move
  }
  return turned;                   //@ end
}
`,
        java: `
class Solution {
  static ListNode turnAround(ListNode head) {
    ListNode turned = null, node = head;  //@ begin
    while (node != null) {
      ListNode rest = node.next;          //@ keep
      node.next = turned;                 //@ turn
      turned = node;                      //@ move
      node = rest;                        //@ move
    }
    return turned;                        //@ end
  }
}
`,
        cpp: `
ListNode* turnAround(ListNode* head) {
  ListNode *turned = nullptr, *node = head;  //@ begin
  while (node) {
    ListNode* rest = node->next;             //@ keep
    node->next = turned;                     //@ turn
    turned = node;                           //@ move
    node = rest;                             //@ move
  }
  return turned;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Bends the arrow before it has noted the rest',
      js: `
function turnAround(head) {
  let turned = null, node = head;
  while (node) {
    node.next = turned;
    turned = node;
    node = node.next;
  }
  return turned;
}
`,
    },
    {
      name: 'Stops at the last node and loses it',
      js: `
function turnAround(head) {
  let turned = null, node = head;
  while (node && node.next) {
    const rest = node.next;
    node.next = turned;
    turned = node;
    node = rest;
  }
  return turned;
}
`,
    },
    {
      name: 'Leaves the old arrow of the first node in place',
      js: `
function turnAround(head) {
  if (!head || !head.next) return head;
  const first = turnAround(head.next);
  head.next.next = head;
  return first;
}
`,
    },
  ],
  mistakes: [
    { title: 'Bending the arrow first', text: 'After `node.next = turned` the way to the rest is gone. The next line then walks backwards, and the loop ends after the first node. Note the rest before you touch the arrow.', wrong: 'Bends the arrow before it has noted the rest', shows: { head: [1, 2, 3] } },
    { title: 'Ending the loop one node too early', text: 'A loop that runs while `node.next` exists never turns the last node, and that is the one to be returned. Run while `node` itself exists.', wrong: 'Stops at the last node and loses it', shows: { head: [1, 2] } },
    { title: 'Keeping the old arrow of the first node', text: 'In the recursion the first node still points to the second, which now points back. Whoever walks along the list goes to and fro between the two for ever.', wrong: 'Leaves the old arrow of the first node in place', shows: { head: [6, 3] } },
    { title: 'Returning `head`', text: 'After the turn `head` is the last node, with nothing behind it. The new first node is the one the walk reached last, `turned`.' },
  ],
  questions: [
    { q: 'Why are three pointers needed?', a: 'One for the node whose arrow is bent, one for where the arrow shall lead, and one for where the walk goes on. The third cannot be left out, because the bent arrow was the only way there.' },
    { q: 'Can I walk backwards instead of turning the list?', a: 'Not in a list with single arrows, a node does not know who points to it. If you only need to read the values from the back, put them onto a stack and leave the list alone.' },
    { q: 'How do I turn only a part of the list?', a: 'Walk to the node before the part and remember it. Turn the arrows inside the part as here. Then hang its new first node behind the remembered one, and what follows the part behind its new last node. If the part begins with the first node, none stands before it. Then put a node of your own in front, and at the end return the node behind it.' },
    { q: 'What is a turned list good for?', a: 'For example to compare the front half with the back half: turn the back half, then walk along both at once. That shows whether a list reads the same from both sides, without extra memory.' },
  ],
}
