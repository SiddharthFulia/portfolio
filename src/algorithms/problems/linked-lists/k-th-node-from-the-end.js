const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export default {
  rank: 9002,
  title: 'K-th node from the end',
  also: ['kth to last element of a linked list', 'nth node from the end', 'k-th last node'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'linked-lists': 'fast-and-slow-pointers', 'two-pointers': 'two-walkers' },
  tags: ['linked list', 'two pointers'],
  topics: ['linked-lists'],
  about: 'Read the value of the k-th node counted from the end of a linked list, without going back a single step.',

  task: [
    'A weather station writes down one temperature a day, in whole degrees, and hangs each new reading behind the last one. The readings are a linked list, and `head` is the oldest of them.',
    'Return the reading that is number `k` counted from the end. With `k` = 1 that is the newest one, with `k` = 2 the one from the day before, and so on. `k` is never larger than the number of readings, but that number is not told.',
  ],
  call: {
    name: 'readingFromEnd',
    takes: {
      head: { type: 'list', label: 'Readings, the oldest first', min: -90, max: 60, least: 1, upTo: 50000, most: 9 },
      k: { type: 'int', label: 'Counted from the end', min: 1, max: 50000 },
    },
    gives: 'int',
    valid: ({ head, k }) => (k > head.length ? `There are only ${head.length} readings, so k can be at most ${head.length}.` : undefined),
  },
  examples: [
    { in: { head: [12, 9, 15, 7, 11, 18, 14], k: 3 }, out: 11, why: 'The newest reading is 14, the one before it 18, and the third from the end is 11.' },
    { in: { head: [3, -4, 0], k: 3 }, out: 3, why: 'There are three readings, so the third from the end is the oldest.' },
    { in: { head: [6, 2, 5, 8], k: 1 }, out: 8, why: 'Number 1 from the end is the last node itself.' },
  ],
  limits: [
    { is: '1 to 50,000 readings', so: 'Walking on to the end from every node to see how far it is would take 1.25 billion steps.' },
    { is: 'k from 1 to the number of readings', so: 'The node always exists. With the largest k it is the head.' },
  ],
  hints: [
    'If you knew how many nodes there are, at which place from the front would the wanted node stand?',
    'You can find it without knowing the length. What is the distance between the wanted node and the place behind the last node?',
    'Send one walker k nodes ahead, then let both go on at the same speed. Where is the second one when the first falls off the end?',
  ],
  asks: {
    views: { days: { type: 'list', label: 'readings, the oldest first' } },
    *steps({ head, k }) {
      const n = head.length, draw = (say, tone = {}, at) => ({ say, days: { cells: head, tone, at } })
      yield draw('Seven readings, one behind the other. The arrows lead only from old to new.', {}, { head: 0 })
      yield draw('Count from the end: 14 is number 1, 18 is number 2.', { pair: [n - 1, n - 2] })
      yield draw(`Asked for is number ${k} from the end, the ${head[n - k]}.`, { pair: [n - 1, n - 2], good: [n - k] }, { answer: n - k })
      yield draw(`Number ${k} from the front would be ${head[k - 1]}. That is another node.`, { bad: [k - 1], good: [n - k] })
    },
  },
  hidden: [
    { name: 'Only one reading', in: { head: [-7], k: 1 }, breaks: 'Sending the front walker k + 1 steps ahead. There is no second step to take here.', catches: ['Leaves one node too many between the walkers'] },
    { name: 'The newest of two', in: { head: [20, 31], k: 1 }, breaks: 'Sending the front walker only k − 1 steps ahead. Then the back one falls off the end together with it.', catches: ['Leaves one node too few between the walkers', 'Counts from the front'] },
    { name: 'The oldest of four', in: { head: [4, -1, 6, 2], k: 4 }, breaks: 'Asking for the node before the wanted one. With k as large as the list there is none.', catches: ['Leaves one node too many between the walkers'] },
    { name: 'Exactly in the middle', in: { head: [1, 2, 3, 4, 5], k: 3 }, breaks: 'Being off by one in either direction. From both ends the 3 is the third node.', catches: ['Leaves one node too many between the walkers', 'Leaves one node too few between the walkers'] },
    { name: 'The ring of four is not full twice', in: { head: [9, 8, 7, 6, 5, 4], k: 4 }, breaks: 'Keeping the last four readings in a ring and taking its first place. After six readings the oldest of them lies at the third.', catches: ['Takes the first place of the ring for the oldest'] },
    { name: 'A day with 0 degrees', in: { head: [6, 4, 4, 0, 8, 7], k: 4 }, breaks: 'Taking a reading of 0 for the end of the list, as `while node.value` does.', catches: ['Stops at a reading of 0'] },
    { name: 'Nearly all the same', in: { head: [5, 5, 5, 9, 5, 5], k: 2 }, breaks: 'A slip by one towards the front. Only the node before the wanted one holds a 9.', catches: ['Leaves one node too many between the walkers'] },
    { name: 'Largest size, readings by chance', size: 50000, make: 'random', breaks: 'Going back from the end again and again to find the node before. Every step back costs a walk from the head.', catches: ['Counts from the front'] },
    { name: 'Largest size, the newest', size: 50000, make: (r, n) => ({ head: [...r.ints(n - 1, -90, 59), 60], k: 1 }), want: () => 60, breaks: 'Walking on from every node to see whether the end is near. That is 1.25 billion steps.', catches: ['Leaves one node too few between the walkers', 'Stops at a reading of 0'] },
    { name: 'Largest size, the oldest', size: 50000, make: (r, n) => ({ head: [-90, ...r.ints(n - 1, -89, 60)], k: n }), want: () => -90, breaks: 'A recursion that counts on its way back. 50,000 calls inside each other are too many in most languages.', catches: ['Leaves one node too many between the walkers'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ head: r.ints(n, -90, 60), k: r.int(1, n) }),
  worst: (n) => ({ head: from(0, n).map((i) => (i % 150) - 90), k: Math.ceil(n / 2) }),

  approaches: [
    {
      id: 'count-first',
      name: 'Count the nodes, then walk to the place',
      time: 'O(n)', space: 'O(1)',
      cost: 'First all n nodes are visited, then n − k of them once more. For the newest reading that makes nearly 2n steps, for the oldest only n.',
      idea: 'Walk through the list once only to count the nodes. Of n nodes, the k-th from the end has k − 1 nodes behind it and n − k before it. So begin at the head again and take n − k steps.',
      right: 'Behind the wanted node lie k − 1 others, and it is one itself, so n − k nodes are left for the front. After exactly that many steps from the head all of them are passed, and the walker stands on the wanted one.',
      use: 'When the length is known anyway, or when a second walk is no trouble.',
      views: { days: { type: 'list', label: 'readings, the oldest first' } },
      *steps({ head, k }) {
        const n = head.length, left = n - k
        const draw = (at, say, tone, places, vars) => ({ at, say, vars, days: { cells: head, tone, at: places } })
        yield draw('count', `Walk to the end and count. There ${n === 1 ? 'is 1 node' : `are ${n} nodes`}.`, { now: from(0, n) }, { node: n - 1 }, { count: n })
        yield draw('back', `The wanted node and all behind it are ${some(k, 'node')}. So ${n} − ${k} = ${left} ${left === 1 ? 'lies' : 'lie'} before it. Go back to the head.`, { pair: from(left, n) }, { node: 0 }, { count: n, k })
        for (let i = 1; i <= left; i++) yield draw('walk', `Step ${i} of ${left}: ${head[i]} has ${some(n - 1 - i, 'node')} behind it${i < left ? `, and ${k - 1} are wanted.` : ', as it should be.'}`, { kept: from(0, i), now: [i], pair: from(left, n).filter((j) => j !== i) }, { node: i }, { count: n, k })
        yield draw('end', `Here it is: number ${k} from the end is ${head[left]}.`, { good: [left], kept: from(0, left) }, { node: left }, { count: n, k })
        return head[left]
      },
      code: {
        python: `
def reading_from_end(head, k):
    count, node = 0, head
    while node:
        count += 1              #@ count
        node = node.next        #@ count
    node = head                 #@ back
    for _ in range(count - k):
        node = node.next        #@ walk
    return node.value           #@ end
`,
        js: `
function readingFromEnd(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;     //@ count
  let node = head;                                           //@ back
  for (let i = 0; i < count - k; i++) node = node.next;      //@ walk
  return node.value;                                         //@ end
}
`,
        java: `
class Solution {
  static int readingFromEnd(ListNode head, int k) {
    int count = 0;
    for (ListNode node = head; node != null; node = node.next) count++;  //@ count
    ListNode node = head;                                    //@ back
    for (int i = 0; i < count - k; i++) node = node.next;    //@ walk
    return node.value;                                       //@ end
  }
}
`,
        cpp: `
int readingFromEnd(ListNode* head, int k) {
  int count = 0;
  for (ListNode* node = head; node; node = node->next) count++;  //@ count
  ListNode* node = head;                                     //@ back
  for (int i = 0; i < count - k; i++) node = node->next;     //@ walk
  return node->value;                                        //@ end
}
`,
      },
    },
    {
      id: 'ring-of-k',
      name: 'Keep only the last k readings',
      time: 'O(n)', space: 'O(k)',
      cost: 'One walk with one entry per node. The ring has k places, so in the worst case, for the oldest reading, it holds the whole list.',
      idea: [
        'A reading that already has k newer ones behind it can be forgotten. So k places are enough, and each new reading goes over the oldest one.',
        'Fill the places in turn and begin again at the first when all are full: reading number i, counted from 0, goes to place `i % k`. When the list is over, the place that would be written to next holds the oldest reading that is left, and that is the k-th from the end.',
      ],
      right: 'k readings in a row fall on k different places, because their numbers leave different remainders. So at the end the ring holds exactly the last k. The next one would take the place of the reading k steps before it, and that is the oldest of them.',
      use: 'When the readings arrive one by one and cannot be walked through a second time, not even by a second walker.',
      views: { days: { type: 'list', label: 'readings, the oldest first' }, ring: { type: 'row', label: 'ring with k places' } },
      *steps({ head, k }) {
        const ring = Array(k).fill(''), n = head.length
        yield { at: 'begin', say: `Number ${k} from the end is asked for, so ${k === 1 ? 'one place is' : `${k} places are`} enough.`, vars: { k }, days: { cells: head }, ring: { cells: ring } }
        for (let i = 0; i < n; i++) {
          const old = ring[i % k], place = i % k
          ring[place] = head[i]
          yield { at: 'store', say: old === '' ? `${head[i]} goes to place ${place}, counted from 0. It is still free.` : `${head[i]} goes to place ${place}, counted from 0. There lay ${old}, which has ${some(k, 'newer reading')} behind it now.`, vars: { k, count: i + 1 }, days: { cells: head, at: { node: i }, tone: { now: [i], pair: from(Math.max(0, i - k + 1), i), gone: from(0, Math.max(0, i - k + 1)) } }, ring: { cells: ring, tone: { now: [place] } } }
        }
        yield { at: 'end', say: `The list is over. The next reading would go over ${ring[n % k]} at place ${n % k}, counted from 0. So ${ring[n % k]} is the oldest of the last ${k}.`, vars: { k, count: n }, days: { cells: head, tone: { good: [n - k], gone: from(0, n - k) } }, ring: { cells: ring, tone: { good: [n % k] } } }
        return ring[n % k]
      },
      code: {
        python: `
def reading_from_end(head, k):
    ring, count, node = [0] * k, 0, head    #@ begin
    while node:
        ring[count % k] = node.value        #@ store
        count += 1                          #@ store
        node = node.next
    return ring[count % k]                  #@ end
`,
        js: `
function readingFromEnd(head, k) {
  const ring = new Array(k).fill(0);        //@ begin
  let count = 0;                            //@ begin
  for (let node = head; node; node = node.next) {
    ring[count % k] = node.value;           //@ store
    count++;                                //@ store
  }
  return ring[count % k];                   //@ end
}
`,
        java: `
class Solution {
  static int readingFromEnd(ListNode head, int k) {
    int[] ring = new int[k];                //@ begin
    int count = 0;                          //@ begin
    for (ListNode node = head; node != null; node = node.next) {
      ring[count % k] = node.value;         //@ store
      count++;                              //@ store
    }
    return ring[count % k];                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int readingFromEnd(ListNode* head, int k) {
  vector<int> ring(k);                      //@ begin
  int count = 0;                            //@ begin
  for (ListNode* node = head; node; node = node->next) {
    ring[count % k] = node->value;          //@ store
    count++;                                //@ store
  }
  return ring[count % k];                   //@ end
}
`,
      },
    },
    {
      id: 'two-walkers',
      name: 'Two walkers, k nodes apart',
      time: 'O(n)', space: 'O(1)',
      cost: 'The front walker visits each node once, the back one n − k of them. Only two names are kept.',
      idea: [
        'Nobody has to know the length. What matters is the distance to the end: the wanted node is k steps away from the place behind the last node.',
        'So measure this distance at the front of the list, where you are. Send one walker k steps ahead. Then move both by one step at a time, like the two ends of a stick. When the front end drops off the list, the back end lies on the answer.',
      ],
      right: 'Both walkers take the same steps, so the distance between them is k all the time. When the front one is on the place behind the last node, the back one is k steps before it. The last node is one step before that place, so the back walker stands on number k from the end.',
      use: 'The usual answer: no extra memory, and the list is followed from front to back only.',
      views: { days: { type: 'list', label: 'readings, the oldest first' } },
      *steps({ head, k }) {
        const n = head.length
        const draw = (at, say, back, front, tone = {}) => ({ at, say, vars: { k }, days: { cells: head, at: { back, front: front < n ? front : null }, tone: { pair: from(back, Math.min(front, n)), gone: from(0, back), ...tone } } })
        yield draw('begin', `Number ${k} from the end is ${k === 1 ? '1 step' : `${k} steps`} away from the place behind the last node. Both walkers begin at the head.`, 0, 0)
        yield draw('ahead', `Send the front walker ${some(k, 'step')} ahead. ${k < n ? `It stands on ${head[k]}.` : 'It is off the end already.'} Between them lies a stick of length ${k}.`, 0, k)
        for (let i = 1; i + k <= n; i++) yield draw('both', i + k < n ? `Both go one step. The stick covers ${some(k, 'node')}, but ${some(n - i - k, 'node')} still ${n - i - k === 1 ? 'lies' : 'lie'} beyond it.` : 'Both go one step, and the front one drops off the list. The stick ends where the list ends.', i, i + k)
        yield draw('end', `So the back walker stands on number ${k} from the end: ${head[n - k]}.`, n - k, n, { good: [n - k], pair: from(n - k + 1, n) })
        return head[n - k]
      },
      code: {
        python: `
def reading_from_end(head, k):
    front = back = head                      #@ begin
    for _ in range(k):
        front = front.next                   #@ ahead
    while front:
        front, back = front.next, back.next  #@ both
    return back.value                        #@ end
`,
        js: `
function readingFromEnd(head, k) {
  let front = head, back = head;                    //@ begin
  for (let i = 0; i < k; i++) front = front.next;   //@ ahead
  while (front) {
    front = front.next;                             //@ both
    back = back.next;                               //@ both
  }
  return back.value;                                //@ end
}
`,
        java: `
class Solution {
  static int readingFromEnd(ListNode head, int k) {
    ListNode front = head, back = head;             //@ begin
    for (int i = 0; i < k; i++) front = front.next; //@ ahead
    while (front != null) {
      front = front.next;                           //@ both
      back = back.next;                             //@ both
    }
    return back.value;                              //@ end
  }
}
`,
        cpp: `
int readingFromEnd(ListNode* head, int k) {
  ListNode *front = head, *back = head;             //@ begin
  for (int i = 0; i < k; i++) front = front->next;  //@ ahead
  while (front) {
    front = front->next;                            //@ both
    back = back->next;                              //@ both
  }
  return back->value;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves one node too many between the walkers',
      js: `
function readingFromEnd(head, k) {
  let front = head, back = head;
  for (let i = 0; i < k; i++) front = front.next;
  while (front.next) {
    front = front.next;
    back = back.next;
  }
  return back.value;
}
`,
    },
    {
      name: 'Leaves one node too few between the walkers',
      js: `
function readingFromEnd(head, k) {
  let front = head, back = head;
  for (let i = 1; i < k; i++) front = front.next;
  while (front) {
    front = front.next;
    back = back.next;
  }
  return back.value;
}
`,
    },
    {
      name: 'Counts from the front',
      js: `
function readingFromEnd(head, k) {
  let node = head;
  for (let i = 1; i < k; i++) node = node.next;
  return node.value;
}
`,
    },
    {
      name: 'Takes the first place of the ring for the oldest',
      js: `
function readingFromEnd(head, k) {
  const ring = new Array(k);
  let count = 0;
  for (let node = head; node; node = node.next) {
    ring[count % k] = node.value;
    count++;
  }
  return ring[0];
}
`,
    },
    {
      name: 'Stops at a reading of 0',
      js: `
function readingFromEnd(head, k) {
  let count = 0;
  for (let node = head; node && node.value; node = node.next) count++;
  let node = head;
  for (let i = 0; i < count - k; i++) node = node.next;
  return node.value;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping on the last node instead of behind it', text: 'The distance of k is measured to the place behind the last node. If the loop ends while the front walker is still on the last node, the back one is a step short. With the largest k it even crashes, because the front walker is off the list before the loop begins.', wrong: 'Leaves one node too many between the walkers', shows: { head: [10, 20, 30, 40], k: 2 } },
    { title: 'Sending the front walker only k − 1 steps ahead', text: 'That is right only if the loop also stops on the last node. Both belong together: k steps and “until it is off the list”, or k − 1 steps and “until it is on the last node”.', wrong: 'Leaves one node too few between the walkers', shows: { head: [10, 20, 30, 40], k: 2 } },
    { title: 'Reading the ring from its first place', text: 'In a ring the oldest entry wanders. It lies where the next reading would be written, and that is the first place only when the number of readings is a multiple of k.', wrong: 'Takes the first place of the ring for the oldest', shows: { head: [10, 20, 30, 40], k: 3 } },
    { title: 'Asking the value whether the list goes on', text: 'In Python and JavaScript a 0 counts as false. So `while node.value` ends at the first day with 0 degrees. Ask for the node, not for what it holds.', wrong: 'Stops at a reading of 0', shows: { head: [10, 0, 30, 40], k: 2 } },
  ],
  questions: [
    { q: 'Is one walk with two walkers faster than counting first?', a: 'Hardly. Both follow about 2n − k arrows, only in another order. The real gain is that the two walkers need not know the length, and that they never begin again at the head.' },
    { q: 'What should happen when k is larger than the list?', a: 'Here that is ruled out. Otherwise the front walker notices it: if it falls off the list before it has taken its k steps, there is no such node, and you return whatever the caller agreed on.' },
    { q: 'How does this help to remove that node?', a: 'To remove a node you need the one before it. Let the walkers be k + 1 apart and put an extra node in front of the list, so that there is a node before the head as well.' },
    { q: 'Can I use a recursion that counts on the way back?', a: 'It works for short lists: the last call returns 1, the one before it 2, and number k keeps its value. But each node needs a call of its own, and a list with some ten thousand nodes breaks the call stack in most languages.' },
  ],
  related: ['remove-the-k-th-node-from-the-end', 'middle-of-a-linked-list', 'where-two-lists-join'],
}
