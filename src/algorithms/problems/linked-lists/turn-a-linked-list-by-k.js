const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
// The runners on an oval, clockwise, the first one at the top.
const oval = (n) => from(0, n).map((i) => { const turn = 2 * Math.PI * (i / n - 0.25); return n < 2 ? [0, 0] : [Math.cos(turn), Math.sin(turn)] })
const whistles = (k) => `${k} ${k === 1 ? 'whistle' : 'whistles'}`

export default {
  rank: 724,
  title: 'Turn a linked list by k places',
  known: ['circular linked list', 'cyclic shift'],
  also: ['rotate list', 'rotate a linked list to the right by k', 'move the last k nodes to the front'],
  level: 'medium',
  tags: ['linked list', 'remainders'],
  topics: ['linked-lists'],
  about: 'The last node of a linked list goes to the front, k times in a row. With a ring only two arrows have to change.',

  task: [
    'A running group jogs in a single line. At each whistle the last runner sprints past all the others and takes the lead. Then the group jogs on until the next whistle.',
    'The line is a linked list: `head` is the runner in front, each arrow leads to the runner behind, and the values are the numbers on the shirts. The whistle blows `k` times. Return the runner who leads then, with the others behind. `k` can be 0 and can be far larger than the number of runners.',
  ],
  call: {
    name: 'turnList',
    takes: {
      head: { type: 'list', label: 'Runners', min: 0, max: 1000, least: 0, upTo: 100000, most: 7 },
      k: { type: 'int', label: 'Whistles', min: 0, max: 1000000000, most: 9999 },
    },
    gives: 'list',
  },
  examples: [
    { in: { head: [4, 9, 2, 7, 5], k: 2 }, out: [7, 5, 4, 9, 2], why: 'First the 5 sprints to the front, then the 7. The others keep their order.' },
    { in: { head: [3, 8, 6], k: 7 }, out: [6, 3, 8], why: 'After 3 whistles everybody has sprinted once, and after 6 twice. The seventh one brings the 6 to the front.' },
    { in: { head: [10, 20], k: 4 }, out: [10, 20], why: 'With two runners every second whistle brings back the old line.' },
    { in: { head: [], k: 3 }, out: [], why: 'Nobody is there to hear the whistle.' },
  ],
  limits: [
    { is: '0 to 100,000 runners', so: 'Walking to the last runner anew at each whistle makes up to 10 billion steps.' },
    { is: '0 to 1,000,000,000 whistles', so: 'Whistles that only bring back the old line must not be played.' },
  ],
  hints: [
    'How many whistles does it take until the line looks as it did at the beginning? What does that mean for a huge `k`?',
    'Play three whistles on paper, but leave every runner where you drew it and change only the arrows. What do the pictures have in common?',
    'Let the last runner have an arrow to the first one. Now nobody is first or last. At which place do you have to open this ring again?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the line, front runner on the left' } },
    *steps({ head: cells }) {
      const draw = (say, list, tone = {}, at) => ({ say, line: { cells: list, next: chain(5), tone, at } })
      yield draw('Five runners in a line. The 4 is in front, and each arrow leads to the runner behind.', cells, {}, { head: 0 })
      yield draw('The first whistle: the last one, the 5, sprints to the front. Now the 7 is last.', [5, 4, 9, 2, 7], { now: [0] })
      yield draw('The second whistle: this time the 7 has to sprint. That makes k = 2.', [7, 5, 4, 9, 2], { now: [0], pair: [1] })
      yield draw('Taking the last two and turning them round as well would be wrong: the 7 was in front of the 5, and still is.', [5, 7, 4, 9, 2], { bad: [0, 1] })
      yield draw('Return the runner in front, the 7. Along the arrows the line reads 7, 5, 4, 9, 2.', [7, 5, 4, 9, 2], { good: from(0, 5) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'One runner, many whistles', in: { head: [6], k: 1000000000 } },
    { name: 'No whistle', in: { head: [1, 2, 3], k: 0 } },
    { name: 'One whistle', in: { head: [1, 2, 3, 4], k: 1 } },
    { name: 'Everybody sprints but the first', in: { head: [1, 2, 3, 4], k: 3 } },
    { name: 'As many whistles as runners', in: { head: [1, 2, 3, 4, 5], k: 5 } },
    { name: 'One whistle more than runners', in: { head: [1, 2, 3, 4, 5], k: 6 } },
    { name: 'A billion whistles for seven', in: { head: [1, 2, 3, 4, 5, 6, 7], k: 1000000000 } },
    { name: 'Smallest and largest number', in: { head: [1000, 0, 0], k: 1 } },
    { name: '700 runners', in: { head: from(0, 700), k: 450 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => ({ head: r.ints(n, 0, n > 7 ? 1000 : 40), k: n > 7 ? r.int(0, 1000000000) : r.int(0, 20) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000), k: n - 1 }),

  approaches: [
    {
      id: 'sprint',
      name: 'Play the whistles one by one',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'Every whistle costs a walk to the end of the line, up to n steps. With the remainder k is smaller than n, so in the worst case it is about n².',
      idea: [
        'Do what the group does. Walk to the last runner, but remember the one before, because that one becomes the last. Then bend two arrows: the runner before leads nowhere now, and the last one leads to the old front runner.',
        'With n runners the line is the old one again after n whistles, since everybody has sprinted once. So a billion whistles need not be played. Only the remainder of `k` divided by n counts.',
      ],
      right: 'Each round does exactly what one whistle asks for: the last one goes to the front, and nobody else changes the order. Whole rounds of n whistles may be left out, because after them the line is the same as before.',
      use: 'For short lines, or to look at the arrows once. Mind how little changes: after every whistle one arrow is new and one is gone.',
      views: { line: { type: 'list', label: 'the runners stay, the arrows change' } },
      *steps({ head: cells, k }) {
        const n = cells.length, next = chain(n), turns = n ? k % n : 0
        let head = 0, last = n - 1
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, line: { cells, next, at: { head: n ? head : null, ...more }, tone } })
        yield { ...draw('count', !n ? 'Nobody is in the line, so there is nothing to do.' : k < n ? `Count the runners: ${n}. ${k ? `${whistles(k)} to play.` : 'There is no whistle to play.'}` : `After ${whistles(n)} the line is the old one again. So of ${k} only the remainder of ${k} divided by ${n} counts: ${turns}.`), vars: { k } }
        for (let turn = 1; turn <= turns; turn++) {
          const before = (last + n - 1) % n
          yield draw('walk', `Whistle ${turn}: walk along the arrows to the last runner, the ${cells[last]}. In front of it is the ${cells[before]}.`, { now: [last], pair: [before] })
          next[before] = null
          next[last] = head
          const say = `The ${cells[last]} gets an arrow to the ${cells[head]} and leads now. The ${cells[before]} is the end of the line.`
          head = last; last = before
          yield draw('front', say, { good: [head], pair: [last] })
          if (turn === 1 && turns > 1) yield draw([], 'Compare it with the picture before this whistle: one arrow is new and one is gone. The others are untouched.', { good: [head] })
        }
        const after = from(0, n).map((i) => cells[(head + i) % n])
        yield draw('end', n ? `No whistle is left. The ${cells[head]} leads, and along the arrows it reads ${after.join(', ')}.` : 'Return the empty line.', { good: from(0, n) })
        return after
      },
      code: {
        python: `
def turn_list(head, k):
    size, node = 0, head
    while node:                          #@ count
        size, node = size + 1, node.next #@ count
    for _ in range(k % size if size else 0):
        before = head
        while before.next.next:          #@ walk
            before = before.next
        last = before.next               #@ walk
        before.next = None               #@ front
        last.next = head                 #@ front
        head = last                      #@ front
    return head                          #@ end
`,
        js: `
function turnList(head, k) {
  let size = 0;
  for (let node = head; node; node = node.next) size++;           //@ count
  for (let turns = size ? k % size : 0; turns > 0; turns--) {
    let before = head;
    while (before.next.next) before = before.next;                //@ walk
    const last = before.next;                                     //@ walk
    before.next = null;                                           //@ front
    last.next = head;                                             //@ front
    head = last;                                                  //@ front
  }
  return head;                                                    //@ end
}
`,
        java: `
class Solution {
  static ListNode turnList(ListNode head, int k) {
    int size = 0;
    for (ListNode node = head; node != null; node = node.next) size++;  //@ count
    for (int turns = size > 0 ? k % size : 0; turns > 0; turns--) {
      ListNode before = head;
      while (before.next.next != null) before = before.next;            //@ walk
      ListNode last = before.next;                                      //@ walk
      before.next = null;                                               //@ front
      last.next = head;                                                 //@ front
      head = last;                                                      //@ front
    }
    return head;                                                        //@ end
  }
}
`,
        cpp: `
ListNode* turnList(ListNode* head, int k) {
  int size = 0;
  for (ListNode* node = head; node; node = node->next) size++;  //@ count
  for (int turns = size ? k % size : 0; turns > 0; turns--) {
    ListNode* before = head;
    while (before->next->next) before = before->next;           //@ walk
    ListNode* last = before->next;                              //@ walk
    before->next = nullptr;                                     //@ front
    last->next = head;                                          //@ front
    head = last;                                                //@ front
  }
  return head;                                                  //@ end
}
`,
      },
    },
    {
      id: 'blocks',
      name: 'Cut an array into two blocks and swap them',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to collect the nodes, one copy in the new order, one walk to set the arrows. The arrays hold all n nodes.',
      idea: [
        'After k whistles the last k runners are in front, and in the order in which they ran before. Behind them come all the others. So the answer is made of two blocks that have changed places.',
        'In a list you cannot jump to the k-th last runner. So collect the nodes in an array, cut it there, and put the rear block in front. Then set all arrows by the new order.',
      ],
      right: 'The first whistle brings the last runner to the front, the second one puts the runner before that in front of it, and so on. So the last k stand in front in their old order, and the others have not moved among themselves. That is the rear block followed by the front block.',
      use: 'When you want to see the result as two blocks, or when the nodes have to be laid out in an array anyway.',
      views: { nodes: { type: 'row', label: 'nodes in the array' }, line: { type: 'list', label: 'the line' } },
      *steps({ head: cells, k }) {
        const n = cells.length, cut = n ? n - (k % n) : 0
        if (!n) { yield { at: 'none', say: 'Nobody is in the line. Return it as it is.', nodes: { cells }, line: { cells } }; return [] }
        yield { at: 'collect', say: `Collect the ${n === 1 ? 'only node' : `${n} nodes`} in an array. There every place can be reached at once.`, vars: { k }, nodes: { cells, tone: { now: from(0, n) } }, line: { cells, next: chain(n) } }
        yield { at: 'cut', say: `${k >= n ? `${k} divided by ${n} leaves ${k % n}. ` : ''}${k % n ? `The last ${k % n === 1 ? 'one sprints' : `${k % n} sprint`}, so cut before place ${n} − ${k % n} = ${cut}.` : 'Nobody has to sprint, so the rear block is empty.'}`, vars: { k, cut }, nodes: { cells, tone: { pair: from(0, cut), now: from(cut, n) }, span: { rear: [cut, n - 1] } } }
        const order = [...cells.slice(cut), ...cells.slice(0, cut)], many = n - cut
        yield { at: 'swap', say: many ? `Now the rear block comes first: ${order.slice(0, many).join(', ')}. Behind it the front block: ${order.slice(many).join(', ')}.` : 'The order stays as it is.', vars: { k, cut }, nodes: { cells: order, tone: { now: from(0, many), pair: from(many, n) }, span: { rear: [0, many - 1] } } }
        yield { at: 'link', say: `Let every node point to the one behind it in the array. The last one, the ${order[n - 1]}, leads nowhere.`, vars: { k, cut }, nodes: { cells: order, tone: { kept: from(0, n) } }, line: { cells: order, next: chain(n), tone: { good: from(0, n) } } }
        yield { at: 'end', say: `Return the node at place 0, the ${order[0]}.`, vars: { k, cut }, nodes: { cells: order, tone: { good: [0] } }, line: { cells: order, next: chain(n), tone: { good: from(0, n) }, at: { answer: 0 } } }
        return order
      },
      code: {
        python: `
def turn_list(head, k):
    if not head:
        return None                       #@ none
    nodes = []
    while head:
        nodes.append(head)                #@ collect
        head = head.next                  #@ collect
    cut = len(nodes) - k % len(nodes)     #@ cut
    order = nodes[cut:] + nodes[:cut]     #@ swap
    for one, two in zip(order, order[1:]):
        one.next = two                    #@ link
    order[-1].next = None                 #@ link
    return order[0]                       #@ end
`,
        js: `
function turnList(head, k) {
  if (!head) return null;                                          //@ none
  const nodes = [];
  for (let node = head; node; node = node.next) nodes.push(node);  //@ collect
  const cut = nodes.length - k % nodes.length;                     //@ cut
  const order = nodes.slice(cut).concat(nodes.slice(0, cut));      //@ swap
  for (let i = 0; i < order.length; i++) {
    order[i].next = i + 1 < order.length ? order[i + 1] : null;    //@ link
  }
  return order[0];                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode turnList(ListNode head, int k) {
    if (head == null) return null;                                               //@ none
    List<ListNode> nodes = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) nodes.add(node);  //@ collect
    int size = nodes.size();
    int cut = size - k % size;                                                   //@ cut
    List<ListNode> order = new ArrayList<>();
    order.addAll(nodes.subList(cut, size));                                      //@ swap
    order.addAll(nodes.subList(0, cut));                                         //@ swap
    for (int i = 0; i < size; i++) {
      order.get(i).next = i + 1 < size ? order.get(i + 1) : null;                //@ link
    }
    return order.get(0);                                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

ListNode* turnList(ListNode* head, int k) {
  if (!head) return nullptr;                                                   //@ none
  vector<ListNode*> nodes;
  for (ListNode* node = head; node; node = node->next) nodes.push_back(node);  //@ collect
  int size = nodes.size();
  int cut = size - k % size;                                                   //@ cut
  rotate(nodes.begin(), nodes.begin() + cut, nodes.end());                     //@ swap
  for (int i = 0; i < size; i++) {
    nodes[i]->next = i + 1 < size ? nodes[i + 1] : nullptr;                    //@ link
  }
  return nodes[0];                                                             //@ end
}
`,
      },
    },
    {
      id: 'ring',
      name: 'Close the ring and open it at another place',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to the last node and one walk of at most n steps to the cut. Only two arrows are changed, whatever k is.',
      idea: [
        'Picture the runners on a round track. A sprint to the front is nothing but a new arrow from the last one to the first one, and a gap that opens one place further back. The order round the track never changes. Only the gap moves.',
        'So walk to the last runner, count on the way, and close the ring. After k whistles the gap has moved k places back. An arrow only leads forward along the ring, but k places back is the same as n − k places on.',
        'Walk that far from the old last runner. There the ring is cut open.',
      ],
      right: 'Every whistle turns the runner before the last one into the last one, so the end of the line moves back by exactly one place on the ring. After k whistles it is k places back. In a ring of n places that is n − k steps on, with k as the remainder. If the remainder is 0, these are n steps, one whole round, and the ring is cut where it was closed.',
      use: 'The one to remember: no memory, no special case, and the same work for one whistle and for a billion.',
      views: { ring: { type: 'graph', directed: true, label: 'the runners on a round track' } },
      *steps({ head: cells, k }) {
        const n = cells.length
        if (!n) { yield { at: 'none', say: 'Nobody is in the line. Return it as it is.', ring: { nodes: ['-'], edges: [], tone: { gone: [0] } } }; return [] }
        const pos = oval(n), arrows = new Map(chain(n).flatMap((to, i) => (to === null ? [] : [[i, to]])))
        const draw = (at, say, last, tone = {}, more = {}) => ({ at, say, ring: { nodes: cells, pos, edges: [...arrows], notes: { [last]: 'node', ...more.notes }, tone, paths: more.paths }, vars: { size: n, k, ...more.vars } })
        yield draw('count', `Walk to the last runner, the ${cells[n - 1]}, and count: ${n}. Between the last and the first one is a gap.`, n - 1, { now: [n - 1] }, { notes: { ...(n > 1 && { 0: 'first' }), [n - 1]: 'last' } })
        arrows.set(n - 1, 0)
        yield draw('close', n > 1 ? `Let the ${cells[n - 1]} lead to the ${cells[0]}. The ring is closed, and nobody is first or last any more.` : 'Let it lead to itself. A ring of one.', n - 1, { pair: [n - 1, 0] }, { paths: { now: [[n - 1, 0]] } })
        const steps = n - (k % n)
        yield draw('steps', `${k >= n ? `${k} divided by ${n} leaves ${k % n}. ` : ''}The gap belongs ${k % n} ${k % n === 1 ? 'place' : 'places'} further back. Arrows only lead on, so go ${n} − ${k % n} = ${steps} on.`, n - 1, { now: [n - 1] }, { vars: { steps } })
        let last = n - 1
        for (let i = 1; i <= steps; i++) {
          last = (last + 1) % n
          yield draw('walk', `Step ${i} of ${steps}, to the ${cells[last]}.${i === steps ? ` This is the new last runner${steps === n ? ', and also the old one' : ''}.` : ''}`, last, { now: [last] }, { vars: { steps } })
        }
        const head = (last + 1) % n
        if (n > 1) yield draw('head', `Behind the ${cells[last]} runs the ${cells[head]}. That one will lead the line. Remember it before the arrow is cut.`, last, { now: [last], good: [head] }, { vars: { steps } })
        arrows.delete(last)
        const after = from(0, n).map((i) => cells[(head + i) % n])
        yield draw('cut', `Cut the arrow of the ${cells[last]}. The gap is here now, and nobody had to move.`, last, { now: n > 1 ? [last] : [], good: [head] }, { vars: { steps }, notes: { ...(n > 1 && { [head]: 'first' }), [last]: 'last' } })
        yield draw('end', `Return the ${cells[head]}. Along the arrows it reads ${after.join(', ')}.`, last, { good: from(0, n) }, { vars: { steps }, notes: { ...(n > 1 && { [head]: 'first' }), [last]: 'last' } })
        return after
      },
      code: {
        python: `
def turn_list(head, k):
    if not head:
        return None                  #@ none
    node, size = head, 1
    while node.next:                 #@ count
        node, size = node.next, size + 1   #@ count
    node.next = head                 #@ close
    steps = size - k % size          #@ steps
    for _ in range(steps):
        node = node.next             #@ walk
    head = node.next                 #@ head
    node.next = None                 #@ cut
    return head                      #@ end
`,
        js: `
function turnList(head, k) {
  if (!head) return null;                                //@ none
  let node = head, size = 1;
  for (; node.next; node = node.next) size++;            //@ count
  node.next = head;                                      //@ close
  const steps = size - k % size;                         //@ steps
  for (let i = 0; i < steps; i++) node = node.next;      //@ walk
  head = node.next;                                      //@ head
  node.next = null;                                      //@ cut
  return head;                                           //@ end
}
`,
        java: `
class Solution {
  static ListNode turnList(ListNode head, int k) {
    if (head == null) return null;                       //@ none
    ListNode node = head;
    int size = 1;
    for (; node.next != null; node = node.next) size++;  //@ count
    node.next = head;                                    //@ close
    int steps = size - k % size;                         //@ steps
    for (int i = 0; i < steps; i++) node = node.next;    //@ walk
    head = node.next;                                    //@ head
    node.next = null;                                    //@ cut
    return head;                                         //@ end
  }
}
`,
        cpp: `
ListNode* turnList(ListNode* head, int k) {
  if (!head) return nullptr;                          //@ none
  ListNode* node = head;
  int size = 1;
  for (; node->next; node = node->next) size++;       //@ count
  node->next = head;                                  //@ close
  int steps = size - k % size;                        //@ steps
  for (int i = 0; i < steps; i++) node = node->next;  //@ walk
  head = node->next;                                  //@ head
  node->next = nullptr;                               //@ cut
  return head;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Cuts k places from the front instead of from the end',
      js: `
function turnList(head, k) {
  if (!head) return null;
  let last = head, size = 1;
  for (; last.next; last = last.next) size++;
  last.next = head;
  for (let i = 0; i < k % size; i++) last = last.next;
  head = last.next;
  last.next = null;
  return head;
}
`,
    },
    {
      name: 'Does nothing when k is larger than the list',
      js: `
function turnList(head, k) {
  let front = head;
  for (let i = 0; i < k; i++) {
    if (!front) return head;
    front = front.next;
  }
  if (!front || !k) return head;
  let rear = head;
  while (front.next) { front = front.next; rear = rear.next; }
  const first = rear.next;
  rear.next = null;
  front.next = head;
  return first;
}
`,
    },
    {
      name: 'Walks one step too few to the cut',
      js: `
function turnList(head, k) {
  if (!head) return null;
  let last = head, size = 1;
  for (; last.next; last = last.next) size++;
  last.next = head;
  for (let i = 1; i < size - k % size; i++) last = last.next;
  head = last.next;
  last.next = null;
  return head;
}
`,
    },
    {
      name: 'Closes the ring and forgets to cut it open',
      js: `
function turnList(head, k) {
  if (!head) return null;
  let last = head, size = 1;
  for (; last.next; last = last.next) size++;
  if (k % size === 0) return head;
  last.next = head;
  for (let i = 0; i < size - k % size; i++) last = last.next;
  return last.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting from the wrong end', text: 'The last k runners go to the front, so the cut lies k places before the end. Whoever walks k places from the front sends the first ones to the back and turns the line the other way.', wrong: 'Cuts k places from the front instead of from the end', shows: { head: [1, 2, 3], k: 1 } },
    { title: 'Taking a large `k` for no whistle at all', text: 'With 3 runners and 7 whistles nobody is 7 places from the end. But the first six whistles only bring back the old line. Take the remainder of `k` divided by the number of runners first.', wrong: 'Does nothing when k is larger than the list', shows: { head: [1, 2], k: 3 } },
    { title: 'Being off by one at the cut', text: 'From the old last node it is n − k steps to the new last one. From `head` it would be one less, because `head` is already one step further on. Mixing up the two starting points moves the cut.', wrong: 'Walks one step too few to the cut', shows: { head: [1, 2, 3, 4], k: 1 } },
    { title: 'Leaving the ring closed', text: 'If the arrow of the new last node is not cut, the line has no end. Whoever reads it goes round for ever, and the tests only see a list that never stops.', wrong: 'Closes the ring and forgets to cut it open', shows: { head: [8, 3], k: 1 } },
  ],
  questions: [
    { q: 'Why is it n − k steps and not k?', a: 'The gap moves back by k places, but the arrows lead only one way. On a clock, going back by 2 hours ends at the same mark as going on by 10. In a ring of n nodes it is k back or n − k on.' },
    { q: 'What if the front runner should drop to the back instead?', a: 'Then the gap moves the other way, k places on. From the old last node walk k steps with k as the remainder, and cut there. It is the same ring and the same two arrows.' },
    { q: 'Is this not the same as turning an array?', a: 'The result is, the work is not. In an array each number has its place, so nearly all of them have to move. In a list the nodes stay where they are, and two arrows say it all.' },
    { q: 'Can I do it without closing a ring?', a: 'Yes. Let one walker go k steps ahead, then move two walkers together until the front one is at the end. The rear one stands at the cut. But a remainder of 0 then needs a line of its own.' },
    { q: 'What happens with an empty list?', a: 'It has to be caught first. The remainder of `k` divided by 0 stops the program in most languages, and there is no last node to walk to.' },
  ],
  related: ['rotate-a-list-by-k', 'remove-the-k-th-node-from-the-end', 'where-does-the-circle-begin'],
}
