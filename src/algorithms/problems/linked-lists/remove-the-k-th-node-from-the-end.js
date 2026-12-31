const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The list with a helper node in front. The node `cut` has dropped out of the line.
const joined = (cells, cut) => {
  const all = ['·', ...cells], next = all.map((_, i) => (i + 1 < all.length ? i + 1 : null))
  if (cut) next[cut - 1] = next[cut]
  return { cells: all, next, row: all.map((_, i) => (i === cut ? 1 : 0)) }
}
const nodes = (n) => `${n} ${n === 1 ? 'node' : 'nodes'}`
const steps = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`

export default {
  rank: 60,
  title: 'Remove the k-th node from the end',
  known: ['two pointers with a gap', 'dummy node'],
  also: ['remove nth node from end of list', 'delete the k-th last node'],
  level: 'medium',
  tags: ['linked list', 'two pointers'],
  topics: ['linked-lists'],
  about: 'Take the k-th last node out of a linked list, although the list can only be walked forwards.',

  task: [
    'You get `head`, the first node of a linked list, and a whole number `k`. Counted from the end, the last node is number 1, the one before it number 2, and so on.',
    'Take node number `k` out of the list and return the first node of what is left. `k` is never larger than the number of nodes. If the only node is taken out, the answer is an empty list.',
  ],
  call: {
    name: 'removeFromEnd',
    takes: {
      head: { type: 'list', label: 'Linked list', min: -1000, max: 1000, least: 1, upTo: 100000, most: 7 },
      k: { type: 'int', label: 'Number from the end, k', min: 1, max: 100000, most: 7 },
    },
    gives: 'list',
    valid: ({ head, k }) => (k > head.length ? `Number from the end, k: the list has only ${nodes(head.length)}.` : undefined),
  },
  examples: [
    { in: { head: [6, 1, 8, 3, 5], k: 2 }, out: [6, 1, 8, 5], why: 'From the end the 5 is number 1 and the 3 is number 2. The 3 goes.' },
    { in: { head: [4, 9, 7], k: 3 }, out: [9, 7], why: 'The third from the end is the first node here. The list begins with the 9 now.' },
    { in: { head: [2], k: 1 }, out: [], why: 'The only node goes, nothing is left.' },
  ],
  limits: [
    { is: '1 to 100,000 nodes', so: 'Walking to the end anew from each node, to see how far it is, could take 5 billion steps.' },
    { is: 'k between 1 and the number of nodes', so: 'So the first node may be the one to go, and no node stands before it.', met: ({ head, k }) => k === head.length },
  ],
  hints: [
    'To take a node out you need the one before it. Its arrow has to skip the node.',
    'If the list has n nodes, which number does the node have when you count from the front?',
    'Two walkers go at the same speed, one of them k nodes ahead. When the first one has reached the end, how far from it is the second one?',
  ],
  asks: {
    views: { list: { type: 'list', label: 'the list' } },
    *steps({ head: cells }) {
      const draw = (say, tone = {}, at, cut) => ({ say, list: { cells, next: [1, 2, cut ? 4 : 3, 4, null], row: cells.map((_, i) => (i === cut ? 1 : 0)), tone, at } })
      yield draw('Five nodes, and k is 2. The second node from the end is to go.')
      yield draw('Count from the back: the node with the 5 is the first, the node with the 3 the second.', { kept: [4], now: [3] })
      yield draw('Not from the front. There the second is the node with the 1, and it stays.', { bad: [1], now: [3] })
      yield draw('The arrow of 8 skips the 3 and leads to the 5. Nobody points at the 3 any more.', { gone: [3], pair: [2, 4] }, undefined, 3)
      yield draw('Return the first node of what is left: 6, 1, 8, 5.', { gone: [3], good: [0, 1, 2, 4] }, { answer: 0 }, 3)
    },
  },
  cases: [
    { name: 'The last node goes', in: { head: [1, 2, 3, 4], k: 1 } },
    { name: 'Two nodes, the first goes', in: { head: [1, 2], k: 2 } },
    { name: 'Two nodes, the last goes', in: { head: [1, 2], k: 1 } },
    { name: 'The middle of three', in: { head: [5, 0, 9], k: 2 } },
    { name: 'The first of six', in: { head: [6, 5, 4, 3, 2, 1], k: 6 } },
    { name: 'Smallest and largest value', in: { head: [-1000, 1000, 0], k: 2 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 7)) { return { head: r.ints(n, 0, n > 7 ? 1000 : 20), k: r.int(1, n) } },
  worst: (n) => ({ head: range(0, n).map((i) => i % 1000), k: Math.ceil(n / 2) }),

  approaches: [
    {
      id: 'count',
      name: 'Count, then walk to the node before it',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk of n steps to count and a second one of n - k steps. A few names are all that is stored.',
      idea: [
        'Walk along the list and count its nodes. With n nodes, exactly n - k of them stand before the one that is to go.',
        'Put a helper node in front of the first node. It needs some value, so the code gives it a 0 that nobody ever reads. From there n - k steps lead to the node before it. Let its arrow skip one node.',
      ],
      right: 'Node number k from the end has k - 1 nodes after it, so n - k before it. Beginning at the helper node, n - k steps end on the last one of those, or on the helper itself when there are none. So a node to bend the arrow of exists in every case.',
      use: 'When the length is known or a second walk costs nothing. Most people get it right at the first try.',
      views: { list: { type: 'list', label: 'helper node, then the list' } },
      *steps({ head, k }) {
        const n = head.length, look = joined(head)
        const draw = (at, say, before, vars, tone, how = look) => ({ at, say, vars, list: { ...how, at: { before }, tone } })
        yield draw('count', `Walk along the list once and count: ${nodes(n)}.`, null, { n, k }, { kept: range(1, n + 1) })
        yield draw('begin', `${n} - ${k} = ${n - k}, so ${n - k === 0 ? 'no node stands' : `${nodes(n - k)} ${n - k === 1 ? 'stands' : 'stand'}`} before the one to go. Begin at the helper node: it stands before every node, even the first.`, 0, { n, k }, { now: [0] })
        for (let i = 1; i <= n - k; i++) yield draw('walk', `Step ${i} of ${n - k} leads to ${head[i - 1]}.`, i, { n, k }, { now: [i] })
        const cut = n - k + 1
        yield draw('cut', `The next node is ${head[cut - 1]}, the one to go. Let the arrow skip it${cut < n ? ` and lead to ${head[cut]}` : ', so that it leads nowhere'}.`, cut - 1, { n, k }, { gone: [cut], now: [cut - 1] }, joined(head, cut))
        const left = head.filter((_, i) => i !== cut - 1)
        yield draw('end', left.length ? `Return the node after the helper. The list reads ${left.join(', ')}.` : 'Nothing comes after the helper. The answer is the empty list.', null, { n, k }, { gone: [cut], good: range(1, n + 1).filter((i) => i !== cut) }, joined(head, cut))
        return left
      },
      code: {
        python: `
def remove_from_end(head, k):
    n = 0
    node = head
    while node:                     #@ count
        n += 1                      #@ count
        node = node.next            #@ count
    helper = ListNode(0, head)      #@ begin
    before = helper                 #@ begin
    for _ in range(n - k):
        before = before.next        #@ walk
    before.next = before.next.next  #@ cut
    return helper.next              #@ end
`,
        js: `
function removeFromEnd(head, k) {
  let n = 0;
  for (let node = head; node; node = node.next) n++;  //@ count
  const helper = new ListNode(0, head);               //@ begin
  let before = helper;                                //@ begin
  for (let i = 0; i < n - k; i++) {
    before = before.next;                             //@ walk
  }
  before.next = before.next.next;                     //@ cut
  return helper.next;                                 //@ end
}
`,
        java: `
class Solution {
  static ListNode removeFromEnd(ListNode head, int k) {
    int n = 0;
    for (ListNode node = head; node != null; node = node.next) n++;  //@ count
    ListNode helper = new ListNode(0, head);                         //@ begin
    ListNode before = helper;                                        //@ begin
    for (int i = 0; i < n - k; i++) {
      before = before.next;                                          //@ walk
    }
    before.next = before.next.next;                                  //@ cut
    return helper.next;                                              //@ end
  }
}
`,
        cpp: `
ListNode* removeFromEnd(ListNode* head, int k) {
  int n = 0;
  for (ListNode* node = head; node; node = node->next) n++;  //@ count
  ListNode helper(0, head);                                  //@ begin
  ListNode* before = &helper;                                //@ begin
  for (int i = 0; i < n - k; i++) {
    before = before->next;                                   //@ walk
  }
  before->next = before->next->next;                         //@ cut
  return helper.next;                                        //@ end
}
`,
      },
    },
    {
      id: 'gap',
      name: 'Two walkers, k nodes apart',
      time: 'O(n)', space: 'O(1)',
      cost: 'The front walker sees each node once, the rear one stops k nodes earlier. The list is walked in a single pass.',
      idea: [
        'Both walkers begin at a helper node in front of the list. Its value, a 0, is never read. Send the front one k steps ahead.',
        'Then both go on at the same speed. When the front one stands on the last node, the rear one stands just before the node that is to go. Bend its arrow.',
      ],
      right: 'The distance between the two never changes after the start, it is k all the time. The last node is k steps from the node before the k-th last: one step to the k-th last itself and k - 1 more to the end. So when the front walker is on the last node, the rear one is where the arrow has to be bent. Thanks to the helper this place exists even for the first node.',
      use: 'When the list comes from a source that can be read only once, or when you are asked for a single pass.',
      views: { list: { type: 'list', label: 'helper node, then the list' } },
      *steps({ head, k }) {
        const n = head.length, look = joined(head)
        let front = 0, rear = 0
        const name = (i) => (i ? head[i - 1] : 'the helper node')
        const draw = (at, say, tone, how = look, places = { rear, front }) => ({ at, say, vars: { k }, list: { ...how, at: places, tone } })
        yield draw('begin', `Both walkers stand on the helper node. It is there so that even the first node has a node before it. Front is to be ${steps(k)} ahead.`, { now: [0] })
        for (let i = 1; i <= k; i++) { front++; yield draw(['ahead', 'step'], `Front takes step ${i} of ${k} and stands on ${name(front)}.`, { kept: [rear], now: [front] }) }
        if (front === n) yield draw('walk', `Front is on the last node already, so nobody has to walk on. The first node is to go, and only the helper node stands before it.`, { kept: [rear], now: [front] })
        while (front < n) { front++; rear++; yield draw(['walk', 'together'], `Both take one step: rear to ${name(rear)}, front to ${name(front)}.${rear === 1 ? ` From now on the distance stays ${k}.${front < n ? ` When front is on the last node, rear is ${k} before it.` : ''}` : ''}${front === n ? ` That is the last node, and rear is ${k} before it, so the next one is the one to go.` : ''}`, { kept: [rear], now: [front] }) }
        const cut = rear + 1
        yield draw('cut', `After ${name(rear)} comes ${name(cut)}, number ${k} from the end. The arrow skips it${cut < n ? ` and leads to ${name(cut + 1)}` : ''}.`, { gone: [cut], now: [rear] }, joined(head, cut))
        const left = head.filter((_, i) => i !== cut - 1)
        yield draw('end', left.length ? `What comes after the helper node is the answer: ${left.join(', ')}.` : 'The only node is gone. Nothing comes after the helper node.', { gone: [cut], good: range(1, n + 1).filter((i) => i !== cut) }, joined(head, cut), {})
        return left
      },
      code: {
        python: `
def remove_from_end(head, k):
    helper = ListNode(0, head)  #@ begin
    front = rear = helper       #@ begin
    for _ in range(k):          #@ ahead
        front = front.next      #@ step
    while front.next:           #@ walk
        front = front.next      #@ together
        rear = rear.next        #@ together
    rear.next = rear.next.next  #@ cut
    return helper.next          #@ end
`,
        js: `
function removeFromEnd(head, k) {
  const helper = new ListNode(0, head);  //@ begin
  let front = helper, rear = helper;     //@ begin
  for (let i = 0; i < k; i++) {          //@ ahead
    front = front.next;                  //@ step
  }
  while (front.next) {                   //@ walk
    front = front.next;                  //@ together
    rear = rear.next;                    //@ together
  }
  rear.next = rear.next.next;            //@ cut
  return helper.next;                    //@ end
}
`,
        java: `
class Solution {
  static ListNode removeFromEnd(ListNode head, int k) {
    ListNode helper = new ListNode(0, head);  //@ begin
    ListNode front = helper, rear = helper;   //@ begin
    for (int i = 0; i < k; i++) {             //@ ahead
      front = front.next;                     //@ step
    }
    while (front.next != null) {              //@ walk
      front = front.next;                     //@ together
      rear = rear.next;                       //@ together
    }
    rear.next = rear.next.next;               //@ cut
    return helper.next;                       //@ end
  }
}
`,
        cpp: `
ListNode* removeFromEnd(ListNode* head, int k) {
  ListNode helper(0, head);                    //@ begin
  ListNode *front = &helper, *rear = &helper;  //@ begin
  for (int i = 0; i < k; i++) {                //@ ahead
    front = front->next;                       //@ step
  }
  while (front->next) {                        //@ walk
    front = front->next;                       //@ together
    rear = rear->next;                         //@ together
  }
  rear->next = rear->next->next;               //@ cut
  return helper.next;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts from the front',
      js: `
function removeFromEnd(head, k) {
  const helper = new ListNode(0, head);
  let before = helper;
  for (let i = 1; i < k; i++) before = before.next;
  before.next = before.next.next;
  return helper.next;
}
`,
    },
    {
      name: 'Has no node to bend when the first one is to go',
      js: `
function removeFromEnd(head, k) {
  let front = head, rear = head;
  for (let i = 0; i < k; i++) front = front.next;
  while (front.next) {
    front = front.next;
    rear = rear.next;
  }
  rear.next = rear.next.next;
  return head;
}
`,
    },
    {
      name: 'Lets the front walker run past the last node',
      js: `
function removeFromEnd(head, k) {
  const helper = new ListNode(0, head);
  let front = helper, rear = helper;
  for (let i = 0; i < k; i++) front = front.next;
  while (front) {
    front = front.next;
    rear = rear.next;
  }
  if (rear.next) rear.next = rear.next.next;
  return helper.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the first node can be the one', text: 'If both walkers begin at the first node, there is nobody before it whose arrow could skip it. A helper node in front makes this case like all others.', wrong: 'Has no node to bend when the first one is to go', shows: { head: [3, 8], k: 2 } },
    { title: 'Stopping one node too late', text: 'The front walker has to stop on the last node, not behind it. Otherwise the rear one already stands on the node that should go, and the one behind it is lost.', wrong: 'Lets the front walker run past the last node', shows: { head: [1, 2, 3], k: 2 } },
    { title: 'Counting from the wrong side', text: 'In a list of n nodes, number k from the end is number n - k + 1 from the front. Both are the same only in the very middle.', wrong: 'Counts from the front', shows: { head: [1, 2, 3], k: 1 } },
    { title: 'Returning `head`', text: 'When the first node was taken out, `head` still names it. Return what comes after the helper node.' },
  ],
  questions: [
    { q: 'Why do I need the node before the one that goes?', a: 'Because the arrow that leads to a node is stored in its predecessor. A node with single arrows does not know who points to it, so you have to come from the front.' },
    { q: 'What does the helper node cost?', a: 'One node, whatever the length of the list. It saves the question whether the first node is concerned, and with it the most frequent mistake.' },
    { q: 'What if `k` could be larger than the list?', a: 'Then the front walker falls off the end while it takes its lead. Check in that loop whether there is a next node, and return the list unchanged if not.' },
    { q: 'Do I have to free the node that was taken out?', a: 'In Python, JavaScript and Java nobody points at it any more, and it is cleaned up by itself. In C++ keep it under a name and call `delete` if it was made with `new`.' },
  ],
  related: ['middle-of-a-linked-list'],
}
