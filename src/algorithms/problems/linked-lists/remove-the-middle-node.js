const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export default {
  rank: 9005,
  title: 'Remove the middle node',
  known: ['slow and fast pointer', 'dummy node'],
  also: ['delete the middle node of a linked list', 'remove middle element', 'take out the centre of a list'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'linked-lists': 'remove', 'two-pointers': 'two-walkers' },
  tags: ['linked list', 'fast and slow pointers'],
  topics: ['linked-lists'],
  about: 'Take the node in the middle out of a linked list, and close the gap with the node before it.',

  task: [
    'A choir stands in one long row, and every singer knows only who stands next on the right. The row is a linked list: `head` is the singer on the far left, and the value of a node is the age of the singer.',
    'The one in the middle steps forward for the solo, and the row closes up. With an even number of singers there are two in the middle. Then it is the one farther right who steps out.',
    'Return the first node of the row that is left. If the soloist was the only singer, the row is empty.',
  ],
  call: {
    name: 'withoutSoloist',
    takes: { head: { type: 'list', label: 'Ages from left to right', min: 6, max: 99, least: 1, upTo: 50000, most: 9 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [31, 54, 22, 47, 63, 38] }, out: [31, 54, 22, 63, 38], why: 'Six singers, so the 22 and the 47 both stand in the middle. The one farther right steps out.' },
    { in: { head: [44, 26, 71] }, out: [44, 71], why: 'Of three singers the second one is the middle.' },
    { in: { head: [58, 33] }, out: [58], why: 'With two singers the second one is the one farther right, and it is the last of the row as well.' },
  ],
  limits: [
    { is: '1 to 50,000 singers', so: 'The number is not told. Counting them takes a walk of its own, or a second walker.' },
    { is: 'Ages from 6 to 99', so: 'Many singers have the same age, so an age does not tell you who it is.' },
  ],
  hints: [
    'Whose arrow has to change so that somebody is missing from the row: that of the soloist, or that of a neighbour?',
    'You have to stop one node **before** the middle. What could you put in front of the row so that even the first singer has someone before?',
    'Two walkers, one of them twice as fast, find the middle. Let the slow one begin one node farther back than usual.',
  ],
  asks: {
    views: { choir: { type: 'list', label: 'the row, from left to right' } },
    *steps({ head }) {
      const n = head.length, m = n >> 1, skip = range(0, n).map((i) => (i === m - 1 ? m + 1 : i + 1 < n ? i + 1 : null))
      yield { say: `${n} singers. Each one only knows who comes next on the right.`, choir: { cells: head } }
      yield { say: `Two stand in the middle: ${head[m - 1]} and ${head[m]} both have 2 or 3 singers on each side.`, choir: { cells: head, tone: { pair: [m - 1, m] } } }
      yield { say: `The one farther right steps out, so it is the ${head[m]} and not the ${head[m - 1]}.`, choir: { cells: head, tone: { bad: [m - 1], now: [m] } } }
      yield { say: `The row closes up: after the ${head[m - 1]} now comes the ${head[m + 1]}.`, choir: { cells: head, next: skip, tone: { gone: [m], good: range(0, n).filter((i) => i !== m) } } }
    },
  },
  hidden: [
    { name: 'The only singer', in: { head: [17] }, breaks: 'Asking for the node before the middle when there is none. The only singer steps out and the row is empty.', catches: ['Leaves a single singer standing', 'Lets both walkers begin in front of the row'] },
    { name: 'The soloist stands last', in: { head: [12, 80] }, breaks: 'Writing the next singer over the soloist. Nobody stands behind the second of two.', catches: ['Writes the next singer over the soloist', 'Takes the first of two middles'] },
    { name: 'Two of the same age', in: { head: [50, 50] }, breaks: 'Returning the row as it was. Both are 50, but one singer has to be missing.', catches: ['Writes the next singer over the soloist'] },
    { name: 'One on each side', in: { head: [6, 99, 7] }, breaks: 'Stopping on the middle and bending **its** arrow. Then the 7 is missing and the 99 stays.', catches: ['Takes out the one behind the middle', 'Lets both walkers begin in front of the row'] },
    { name: 'Two middles', in: { head: [20, 21, 22, 23] }, breaks: 'Taking the first of the two in the middle. The one farther right is the 22.', catches: ['Takes the first of two middles', 'Takes out the one behind the middle'] },
    { name: 'Five in the row', in: { head: [8, 16, 24, 32, 40] }, breaks: 'Walkers that start at the same place in front of the row. With an odd number the slow one comes one step too far.', catches: ['Lets both walkers begin in front of the row'] },
    { name: 'All of one age but one', in: { head: [30, 30, 30, 9, 30, 30] }, breaks: 'A slip by one to either side. Then the 9 would still be in the row.', catches: ['Takes the first of two middles', 'Takes out the one behind the middle'] },
    { name: 'Largest size, one is older', size: 50000, make: (r, n) => ({ head: range(0, n).map((i) => (i === n >> 1 ? 99 : 40)) }), want: ({ head }) => head.filter((x) => x === 40), breaks: 'A slip by one in a long row. 49,999 singers are 40, and only the one in the middle is 99.', catches: ['Takes the first of two middles', 'Takes out the one behind the middle'] },
    { name: 'Largest odd size, by chance', size: 49999, make: (r, n) => ({ head: r.ints(n, 6, 99) }), breaks: 'A recursion with one call for each singer. Python stops long before 49,999 calls inside each other.', catches: ['Lets both walkers begin in front of the row'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ head: r.ints(n, 6, 99) }),
  worst: (n) => ({ head: range(0, n).map((i) => 6 + (i % 94)) }),

  approaches: [
    {
      id: 'count-first',
      name: 'Count, then stop one before the middle',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk of n steps to count, and a second one of half that length. In a row of 50,000 singers that makes 75,000 steps.',
      idea: [
        'To take a node out of a linked list you lead the arrow of the node **before** it past it. So the question is not where the middle is, but where the node before it is.',
        'Put an extra node in front of the row, here called S. Count the singers, and then take `count // 2` steps from S. You stand on the one before the soloist, and its arrow jumps over the next node.',
      ],
      right: 'Count the singers from 1. The middle one has number `count // 2` + 1, also for an even count, where that is the second of the two. S comes before number 1, so after `count // 2` steps you are on number `count // 2`, right before the soloist. With a single singer you take no step and stay on S, whose arrow then leads to nobody.',
      use: 'When the length is stored next to the list anyway. Then only the short walk is left.',
      views: { choir: { type: 'list', label: 'the row, S is an extra node in front' } },
      *steps({ head }) {
        const n = head.length, m = n >> 1, cells = ['S', ...head], next = cells.map((_, i) => (i < n ? i + 1 : null))
        const draw = (at, say, tone, places, vars) => ({ at, say, vars, choir: { cells, next: [...next], tone, at: places } })
        yield draw('count', `Walk to the end and count: ${some(n, 'singer')}.`, { now: range(1, n + 1) }, {}, { count: n })
        yield draw('front', `Go back to S, the node in front. Half of ${n}, rounded down, is ${m}, so take ${some(m, 'step')}.`, {}, { before: 0 }, { count: n })
        for (let i = 1; i <= m; i++) yield draw('walk', `Step ${i}: here stands the ${head[i - 1]}.${i === m ? ` The next one, the ${head[m]}, is the middle.` : ''}`, { now: [i], ...(i === m ? { pair: [m + 1] } : {}) }, { before: i }, { count: n })
        next[m] = m + 2 <= n ? m + 2 : null
        yield draw('skip', `Lead the arrow past the ${head[m]}${m + 1 < n ? `, straight to the ${head[m + 1]}` : '. Nobody comes after it, so the arrow ends here'}.`, { gone: [m + 1], now: [m] }, { before: m }, { count: n })
        const left = head.filter((_, i) => i !== m)
        yield draw('end', left.length ? `The row begins behind S, with the ${left[0]}.` : 'Nobody is left behind S. The row is empty.', { gone: [m + 1], good: range(1, n + 1).filter((i) => i !== m + 1) }, {}, { count: n })
        return left
      },
      code: {
        python: `
def without_soloist(head):
    count, node = 0, head
    while node:
        count += 1                  #@ count
        node = node.next            #@ count
    front = before = ListNode(0, head)    #@ front
    for _ in range(count // 2):
        before = before.next        #@ walk
    before.next = before.next.next  #@ skip
    return front.next               #@ end
`,
        js: `
function withoutSoloist(head) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;   //@ count
  const front = new ListNode(0, head);   //@ front
  let before = front;                    //@ front
  for (let i = 0; i < count >> 1; i++) before = before.next;   //@ walk
  before.next = before.next.next;        //@ skip
  return front.next;                     //@ end
}
`,
        java: `
class Solution {
  static ListNode withoutSoloist(ListNode head) {
    int count = 0;
    for (ListNode node = head; node != null; node = node.next) count++;   //@ count
    ListNode front = new ListNode(0, head);   //@ front
    ListNode before = front;                  //@ front
    for (int i = 0; i < count / 2; i++) before = before.next;   //@ walk
    before.next = before.next.next;           //@ skip
    return front.next;                        //@ end
  }
}
`,
        cpp: `
ListNode* withoutSoloist(ListNode* head) {
  int count = 0;
  for (ListNode* node = head; node; node = node->next) count++;   //@ count
  ListNode front(0, head);               //@ front
  ListNode* before = &front;             //@ front
  for (int i = 0; i < count / 2; i++) before = before->next;   //@ walk
  before->next = before->next->next;     //@ skip
  return front.next;                     //@ end
}
`,
      },
    },
    {
      id: 'slow-one-node-behind',
      name: 'Two walkers, the slow one a node farther back',
      time: 'O(n)', space: 'O(1)',
      cost: 'The fast walker passes every node once, the slow one half of them: again one and a half times n steps, but the row is walked through only once from its left end.',
      idea: [
        'If one walker takes two steps while the other takes one, the slow one is in the middle when the fast one is at the end. But in the middle it is too late: you need the node before it.',
        'So give the slow walker a worse start. The fast one begins on the first singer, the slow one on the extra node S in front. Everything else stays as it is, and the slow one ends exactly one node before the middle.',
      ],
      right: 'Had the slow one begun on the first singer, it would end on the middle, and on the second one of two. From S it takes the same number of steps and begins one node earlier, so it also ends one node earlier. That node always exists, because S stands even before the first singer.',
      use: 'The usual answer, and the one that works while the row is still coming in.',
      views: { choir: { type: 'list', label: 'the row, S is an extra node in front' } },
      *steps({ head }) {
        const n = head.length, cells = ['S', ...head], next = cells.map((_, i) => (i < n ? i + 1 : null))
        let slow = 0, fast = 1
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, choir: { cells, next: [...next], tone, at: { slow, fast: fast <= n ? fast : null } } })
        yield draw('front', `The fast walker begins on the ${head[0]}. The slow one begins on S, one node farther back.`, { now: [0, 1] })
        while (fast < n) {
          const old = slow++
          fast += 2
          yield draw('move', `Round ${slow}: the slow one goes one step, to the ${head[slow - 1]}. The fast one goes two, ${fast < n ? `to the ${head[fast - 1]}` : fast === n ? `to the ${head[n - 1]}, the last in the row` : 'past the end of the row'}.`, { now: fast <= n ? [slow, fast] : [slow], kept: range(0, old + 1) })
        }
        const m = slow
        yield draw([], `Stop. The slow walker is one node before the middle, and the ${head[m]} is the soloist.`, { now: [slow], pair: [m + 1] })
        next[m] = m + 2 <= n ? m + 2 : null
        yield draw('skip', `Its arrow jumps over the ${head[m]}${m + 1 < n ? ` to the ${head[m + 1]}` : ' and leads nowhere now'}.`, { now: [m], gone: [m + 1] })
        const left = head.filter((_, i) => i !== m)
        slow = null
        fast = n + 1
        yield draw('end', left.length ? `Return the node behind S, the ${left[0]}.` : 'Behind S there is nobody any more. Return an empty row.', { gone: [m + 1], good: range(1, n + 1).filter((i) => i !== m + 1) })
        return left
      },
      code: {
        python: `
def without_soloist(head):
    front = ListNode(0, head)        #@ front
    slow, fast = front, head         #@ front
    while fast and fast.next:
        slow = slow.next             #@ move
        fast = fast.next.next        #@ move
    slow.next = slow.next.next       #@ skip
    return front.next                #@ end
`,
        js: `
function withoutSoloist(head) {
  const front = new ListNode(0, head);   //@ front
  let slow = front, fast = head;         //@ front
  while (fast && fast.next) {
    slow = slow.next;                    //@ move
    fast = fast.next.next;               //@ move
  }
  slow.next = slow.next.next;            //@ skip
  return front.next;                     //@ end
}
`,
        java: `
class Solution {
  static ListNode withoutSoloist(ListNode head) {
    ListNode front = new ListNode(0, head);   //@ front
    ListNode slow = front, fast = head;       //@ front
    while (fast != null && fast.next != null) {
      slow = slow.next;                       //@ move
      fast = fast.next.next;                  //@ move
    }
    slow.next = slow.next.next;               //@ skip
    return front.next;                        //@ end
  }
}
`,
        cpp: `
ListNode* withoutSoloist(ListNode* head) {
  ListNode front(0, head);               //@ front
  ListNode *slow = &front, *fast = head; //@ front
  while (fast && fast->next) {
    slow = slow->next;                   //@ move
    fast = fast->next->next;             //@ move
  }
  slow->next = slow->next->next;         //@ skip
  return front.next;                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes out the one behind the middle',
      js: `
function withoutSoloist(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  if (!slow.next) return head.next ? head : null;
  slow.next = slow.next.next;
  return head;
}
`,
    },
    {
      name: 'Takes the first of two middles',
      js: `
function withoutSoloist(head) {
  const front = new ListNode(0, head);
  let slow = front, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  slow.next = slow.next.next;
  return front.next;
}
`,
    },
    {
      name: 'Lets both walkers begin in front of the row',
      js: `
function withoutSoloist(head) {
  const front = new ListNode(0, head);
  let slow = front, fast = front;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  slow.next = slow.next.next;
  return front.next;
}
`,
    },
    {
      name: 'Writes the next singer over the soloist',
      js: `
function withoutSoloist(head) {
  if (!head.next) return null;
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  if (slow.next) {
    slow.value = slow.next.value;
    slow.next = slow.next.next;
  }
  return head;
}
`,
    },
    {
      name: 'Leaves a single singer standing',
      js: `
function withoutSoloist(head) {
  if (!head.next) return head;
  let slow = head, fast = head.next.next;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  slow.next = slow.next.next;
  return head;
}
`,

    },
  ],
  mistakes: [
    { title: 'Standing on the middle and bending its arrow', text: 'The arrow of the soloist says who comes after the soloist. If you lead it farther on, that next singer is the one who disappears. The arrow that has to change belongs to the node before, so stop there.', wrong: 'Takes out the one behind the middle', shows: { head: [10, 20, 30] } },
    { title: 'Asking two nodes ahead', text: '`while fast.next and fast.next.next` looks much like the right condition, but it ends one round earlier when the number is even. The slow walker is then on the node before the **first** middle.', wrong: 'Takes the first of two middles', shows: { head: [10, 20] } },
    { title: 'Moving both walkers in front of the row', text: 'Only the slow one may begin on the extra node. If the fast one begins there too, it has one node more to go. For an odd number that costs a round more, and the singer after the soloist is taken.', wrong: 'Lets both walkers begin in front of the row', shows: { head: [10, 20, 30] } },
    { title: 'The trick with the copied value', text: 'You can also write the next value over the middle node and take out the next node instead. That saves the node before, but it fails when nobody comes next, and that is so in a row of two. Other parts of a program may also still hold the node that has vanished.', wrong: 'Writes the next singer over the soloist', shows: { head: [10, 20] } },
  ],
  questions: [
    { q: 'Do I need the extra node in front?', a: 'No, but without it a row with one singer is a case of its own, because nobody stands before the soloist. You would return an empty row for it first, and then let the fast walker begin on the third node instead.' },
    { q: 'What happens to the node that was taken out?', a: 'Nothing leads to it any more. In Python, Java and JavaScript its memory is cleared away at some point. In C++ you would delete it yourself, after its arrow has been read.' },
    { q: 'How do I take out the first of two middles instead?', a: 'Let the loop ask for `fast.next` and `fast.next.next`. For an even number it then ends one round earlier, and for an odd number nothing changes.' },
    { q: 'Could a list with arrows in both directions do it from the middle?', a: 'Yes. There the middle node knows the one before it, so you may stop on the middle itself. You then have two arrows to lead past it, one in each direction.' },
  ],
  related: ['middle-of-a-linked-list', 'remove-the-k-th-node-from-the-end', 'remove-all-nodes-with-a-value'],
}
