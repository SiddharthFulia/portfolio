const chain = (n) => Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : null))
const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 59,
  title: 'Middle of a linked list',
  known: ['slow and fast pointer'],
  also: ['find the middle node', 'half of a linked list', 'split a linked list in the middle'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['linked list', 'fast and slow pointers'],
  topics: ['linked-lists'],
  about: 'Find the node in the middle of a linked list whose length nobody has told you.',

  task: [
    'You get `head`, the first node of a linked list with at least one node. How many there are is not known.',
    'Return the node in the middle. If the number of nodes is even there are two in the middle, and the second of them is asked for. The page shows the node you return together with everything behind it.',
  ],
  call: {
    name: 'middleOf',
    takes: { head: { type: 'list', label: 'Linked list', min: -1000, max: 1000, least: 1, upTo: 100000, most: 8 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [8, 3, 5, 1, 9, 4] }, out: [1, 9, 4], why: 'Six nodes have two in the middle, the 5 and the 1. The second one is the 1.' },
    { in: { head: [7, 2, 6] }, out: [2, 6], why: 'With three nodes the middle is plain: one before it, one behind it.' },
    { in: { head: [5] }, out: [5], why: 'A single node is its own middle.' },
  ],
  limits: [
    { is: '1 to 100,000 nodes', so: 'Counting first costs 100,000 steps and the way to the middle 50,000 more. Both ways here take as many.' },
    { is: 'Values between -1,000 and 1,000', so: 'The values play no part. Only the place of a node counts.' },
  ],
  hints: [
    'If you knew the length, how many steps would you take from the first node?',
    'You can find out the length with a walk of its own. But could one walk be enough?',
    'Two walkers start together, and one of them takes two steps at a time. Where is the other one when it arrives?',
  ],
  asks: {
    views: { list: { type: 'list', label: 'the list' } },
    *steps({ head: cells }) {
      const draw = (say, tone = {}, at) => ({ say, list: { cells, next: chain(6), tone, at } })
      yield draw('A linked list. You hold only its first node, and it does not say how long it is.', { now: [0] }, { head: 0 })
      yield draw('Here there are six nodes. So 5 and 1 share the middle.', { pair: [2, 3] })
      yield draw('Of two in the middle the second one counts. The 5 is not the answer.', { bad: [2], good: [3] })
      yield draw('Return the node 1. With all that hangs behind it, this is shown as 1, 9, 4.', { good: [3], kept: [4, 5] }, { answer: 3 })
    },
  },
  cases: [
    { name: 'Two nodes', in: { head: [1, 2] } },
    { name: 'Four nodes', in: { head: [1, 2, 3, 4] } },
    { name: 'Five nodes', in: { head: [1, 2, 3, 4, 5] } },
    { name: 'All values equal', in: { head: [3, 3, 3, 3, 3, 3, 3] } },
    { name: 'Smallest and largest value', in: { head: [1000, -1000] } },
    { name: '999 nodes', in: { head: from(0, 999) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 8)) => ({ head: r.ints(n, 0, n > 8 ? 1000 : 30) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000) }),

  approaches: [
    {
      id: 'count',
      name: 'Count the nodes, then walk half the way',
      time: 'O(n)', space: 'O(1)',
      cost: 'n steps to count and n / 2 to the middle. One number has to be remembered.',
      idea: ['Walk along the list to the end and count its nodes. Begin again at the first node and take half as many steps, rounded down.'],
      right: 'After `count // 2` steps you have left just as many nodes behind you. With an odd number the rest is one node longer than that, the middle itself included. With an even number both halves are equally long, and you stand at the first node of the back half, the second of the two in the middle.',
      use: 'When you need the length anyway. It is easy to get right, and just as fast as the other way.',
      views: { list: { type: 'list', label: 'the list' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n)
        const draw = (at, say, places, vars, tone) => ({ at, say, vars, list: { cells, next, at: places, tone } })
        for (let node = 0; node < n; node++) yield draw('count', `${node ? 'One step on' : 'Begin at the front'}: node ${node + 1} holds ${cells[node]}.`, { node }, { count: node + 1 }, { kept: from(0, node), now: [node] })
        const half = Math.floor(n / 2)
        yield draw('again', `The end is reached after ${n} ${n === 1 ? 'node' : 'nodes'}. Half of that, rounded down, is ${half}. Go back to the front.`, { node: 0 }, { count: n }, { now: [0] })
        for (let i = 1; i <= half; i++) yield draw('walk', `Step ${i} of ${half} leads to ${cells[i]}.`, { node: i }, { count: n, step: i }, { kept: from(0, i), now: [i] })
        yield draw('end', `${half ? `${half} ${half === 1 ? 'node lies' : 'nodes lie'} before it and ${n - half - 1} behind it` : 'No node lies before it'}. The middle is ${cells[half]}.`, { node: half }, { count: n }, { good: [half] })
        return cells.slice(half)
      },
      code: {
        python: `
def middle_of(head):
    count = 0
    node = head
    while node:
        count += 1        #@ count
        node = node.next  #@ count
    node = head           #@ again
    for _ in range(count // 2):
        node = node.next  #@ walk
    return node           #@ end
`,
        js: `
function middleOf(head) {
  let count = 0;
  for (let node = head; node; node = node.next) {
    count++;           //@ count
  }
  let node = head;     //@ again
  for (let step = 1; step <= Math.floor(count / 2); step++) {
    node = node.next;  //@ walk
  }
  return node;         //@ end
}
`,
        java: `
class Solution {
  static ListNode middleOf(ListNode head) {
    int count = 0;
    for (ListNode node = head; node != null; node = node.next) {
      count++;             //@ count
    }
    ListNode node = head;  //@ again
    for (int step = 1; step <= count / 2; step++) {
      node = node.next;    //@ walk
    }
    return node;           //@ end
  }
}
`,
        cpp: `
ListNode* middleOf(ListNode* head) {
  int count = 0;
  for (ListNode* node = head; node; node = node->next) {
    count++;              //@ count
  }
  ListNode* node = head;  //@ again
  for (int step = 1; step <= count / 2; step++) {
    node = node->next;    //@ walk
  }
  return node;            //@ end
}
`,
      },
    },
    {
      id: 'half-speed',
      name: 'One walker goes twice as fast',
      time: 'O(n)', space: 'O(1)',
      cost: 'The fast walker makes n steps, the slow one n / 2. That is as many as with counting, but in a single walk.',
      idea: [
        'Let two walkers begin at the first node. In every round the slow one takes one step and the fast one two.',
        'As soon as the fast one is on the last node or past it, stop. The slow one has come half as far, so it stands in the middle.',
      ],
      right: 'After k rounds the slow one is k nodes from the front and the fast one 2k. With an odd number of nodes the fast one ends on the last node, number 2k + 1, and k nodes lie on each side of the slow one. With an even number it ends just beyond the last node. Then the list has 2k nodes, and the slow one has k behind its back: it stands at the first node of the second half.',
      use: 'When the list is still arriving: the middle is known as soon as the end is. The nodes have to stay in memory, because the slow walker reads the first half again. Also as the first step of sorting a linked list or of comparing its two halves.',
      views: { list: { type: 'list', label: 'the list' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n)
        let slow = 0, fast = 0
        const draw = (at, say, tone) => ({ at, say, list: { cells, next, at: { slow, fast: fast < n ? fast : null }, tone } })
        yield draw('begin', `Slow and fast both begin at the first node, ${cells[0]}.`, { now: [0] })
        while (fast + 1 < n) {
          slow++; fast += 2
          yield draw('move', `Slow takes one step to ${cells[slow]}, fast ${fast < n ? `takes two to ${cells[fast]}` : 'takes two and is past the end'}.`, { kept: [slow], now: fast < n ? [fast] : [] })
        }
        yield draw('end', `${fast < n ? `Fast stands on the last node${n === 1 ? '' : ` after ${fast} steps`}` : `Fast has gone ${fast} steps and left the list`}. Slow has gone ${slow} and stands in the middle, at ${cells[slow]}.`, { good: [slow] })
        return cells.slice(slow)
      },
      code: {
        python: `
def middle_of(head):
    slow = fast = head         #@ begin
    while fast and fast.next:
        slow = slow.next       #@ move
        fast = fast.next.next  #@ move
    return slow                #@ end
`,
        js: `
function middleOf(head) {
  let slow = head, fast = head;  //@ begin
  while (fast && fast.next) {
    slow = slow.next;            //@ move
    fast = fast.next.next;       //@ move
  }
  return slow;                   //@ end
}
`,
        java: `
class Solution {
  static ListNode middleOf(ListNode head) {
    ListNode slow = head, fast = head;  //@ begin
    while (fast != null && fast.next != null) {
      slow = slow.next;                 //@ move
      fast = fast.next.next;            //@ move
    }
    return slow;                        //@ end
  }
}
`,
        cpp: `
ListNode* middleOf(ListNode* head) {
  ListNode *slow = head, *fast = head;  //@ begin
  while (fast && fast->next) {
    slow = slow->next;                  //@ move
    fast = fast->next->next;            //@ move
  }
  return slow;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first of two middle nodes',
      js: `
function middleOf(head) {
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}
`,
    },
    {
      name: 'Rounds half of the length up',
      js: `
function middleOf(head) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  let node = head;
  for (let step = 1; step <= Math.ceil(count / 2); step++) node = node.next;
  return node;
}
`,
    },
    {
      name: 'Checks only the fast node and not the one behind it',
      js: `
function middleOf(head) {
  let slow = head, fast = head;
  while (fast) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ending on the first of the two', text: 'The condition of the loop decides which one you get. `fast && fast.next` gives the second, `fast.next && fast.next.next` the first. Cutting a list for sorting needs the first one, this question the second.', wrong: 'Takes the first of two middle nodes', shows: { head: [1, 2] } },
    { title: 'Rounding in the wrong direction', text: 'With seven nodes three steps lead to the middle, not four. Counted from the first node, the number of steps is one less than the number of the node.', wrong: 'Rounds half of the length up', shows: { head: [1, 2, 3] } },
    { title: 'Taking two steps where only one is left', text: 'With an odd number of nodes the fast walker ends on the last one. It exists, but it has no node behind it, and `fast.next.next` fails. Check both.', wrong: 'Checks only the fast node and not the one behind it', shows: { head: [4] } },
  ],
  questions: [
    { q: 'Is one walk faster than counting first?', a: 'Hardly. Counting makes n steps and then n / 2, the two walkers together make the same number. The gain is that the slow one stands in the middle as soon as the end is found, which matters when the list arrives bit by bit.' },
    { q: 'How do I get the node before the middle?', a: 'Let a third name trail behind the slow walker by one node. You need it when you want to take the middle node out or cut the list in front of it.' },
    { q: 'Can I find the node after a third of the list too?', a: 'Yes, with a fast walker that takes three steps per round. When it reaches the end, the slow one has done a third of the way.' },
    { q: 'Why does a linked list not know its length?', a: 'A node knows only its value and the next node. Some libraries keep the length beside the first node and correct it with every change. Then the middle is found by walking half the way.' },
  ],
  related: ['does-the-list-run-in-a-circle'],
}
