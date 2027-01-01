const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const mirrored = (half, middle = []) => [...half, ...middle, ...[...half].reverse()]

export default {
  rank: 241,
  title: 'Linked list that reads the same both ways',
  known: ['palindrome'],
  also: ['palindrome linked list', 'symmetric linked list', 'does a list equal its reverse'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['linked list', 'fast and slow pointers', 'stack', 'two pointers'],
  topics: ['linked-lists', 'stacks'],
  about: 'Do the values of a linked list read the same from both ends? The arrows only lead forwards.',

  task: [
    'Coloured beads hang on a thread, and every colour has a number. From each bead you can only go on to the next one. You hold the first bead, `head`.',
    'Return `true` if the colours come in the same order when the thread is read from its other end, else `false`. An empty thread counts as `true`. When you are done, the list has to be the same as before. The tests look at that too.',
  ],
  call: {
    name: 'readsSameBothWays',
    takes: { head: { type: 'list', label: 'Linked list', min: 0, max: 1000, least: 0, upTo: 100000, most: 7, stays: true } },
    gives: 'bool',
  },
  examples: [
    { in: { head: [2, 7, 4, 7, 2] }, out: true, why: 'From behind it is 2, 7, 4, 7, 2 as well. The 4 in the middle has no partner and needs none.' },
    { in: { head: [6, 3, 1, 6] }, out: false, why: 'Both ends are 6, but behind the first one comes a 3 and before the last one a 1.' },
    { in: { head: [9, 9, 4, 4] }, out: false, why: 'Every colour is there twice, yet from behind it begins with a 4.' },
    { in: { head: [5, 8, 8, 5] }, out: true, why: 'With an even number of beads the two in the middle have to be equal.' },
  ],
  limits: [
    { is: '0 to 100,000 beads', so: 'Walking to the partner of each bead anew would be about 2.5 billion steps.' },
    { is: 'Colours from 0 to 1,000', so: 'A colour may come any number of times. Only the order decides.' },
  ],
  hints: [
    'The first bead has to be compared with the last one, the second one with the last but one. Which of the two is hard to reach?',
    'A stack, a pile that is emptied from the top, gives things back in the opposite order. How much of the list has to lie on it?',
    'You could also make the back half walkable from its end. What has to happen to its arrows, and what do you owe the list afterwards?',
  ],
  asks: {
    views: { list: { type: 'list', label: 'the thread' } },
    *steps({ head: cells }) {
      const draw = (say, tone = {}, at) => ({ say, list: { cells, next: chain(5), tone, at } })
      yield draw('Five beads. You hold the first one, and every bead only knows the next.', { now: [0] }, { head: 0 })
      yield draw('Read from the other end, the last bead comes first. So the first and the last one need the same colour, here 2.', { pair: [0, 4] })
      yield draw('The second and the last but one are both 7. That fits as well.', { kept: [0, 4], pair: [1, 3] })
      yield draw('The 4 in the middle is its own partner. It does not matter that there is only one of it.', { kept: [0, 1, 3, 4], good: [2] })
      yield draw('That 7 and 4 stand side by side and differ does not matter. Neighbours are not compared.', { bad: [1, 2] })
      yield draw('All pairs fit, so the answer is true. The thread stays as it was.', { good: from(0, 5) })
    },
  },
  cases: [
    { name: 'No bead', in: { head: [] } },
    { name: 'One bead', in: { head: [8] } },
    { name: 'Two equal beads', in: { head: [3, 3] } },
    { name: 'Two different beads', in: { head: [3, 0] } },
    { name: 'All beads equal', in: { head: [1, 1, 1, 1, 1, 1] } },
    { name: 'Only the innermost pair differs', in: { head: [1, 2, 3, 4, 2, 1] } },
    { name: 'The same row twice', in: { head: [4, 5, 6, 4, 5, 6] } },
    { name: 'Two colours in turn', in: { head: [1, 2, 1, 2] } },
    { name: 'Smallest and largest colour', in: { head: [1000, 0, 0, 1000] } },
    { name: '801 beads, one wrong', in: { head: mirrored(from(0, 400), [400]).map((x, i) => (i === 700 ? x + 1 : x)) } },
    { name: 'Three beads, the same both ways', in: { head: [5, 9, 5] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 7)) {
    const half = r.ints(n >> 1, 1, n > 7 ? 1000 : 3), out = mirrored(half, n % 2 ? [r.int(1, 3)] : [])
    if (n > 7 ? false : r.chance(0.5)) out[r.int(0, n - 1)] = r.int(1, 3)
    return { head: out.slice(0, n) }
  },
  worst: (n) => ({ head: mirrored(from(0, n >> 1).map((i) => i % 1000), n % 2 ? [7] : []) }),

  approaches: [
    {
      id: 'array',
      name: 'Copy the values into an array',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk along the list and n / 2 comparisons. All n values lie in the array.',
      idea: [
        'The only trouble is that a list cannot be read from behind. An array can. So walk along the list once and write down every value.',
        'Then compare the first value with the last one, the second with the last but one, and go on until the two places meet.',
      ],
      right: 'Place `i` from the front and place `i` from behind have to hold the same value, for every `i`. The loop looks at each such pair once. When the places meet, what is left is at most one bead in the middle, and that is equal to itself.',
      use: 'When memory for a copy is there. Short, hard to get wrong, and the list is only read.',
      views: { list: { type: 'list', label: 'the thread' }, values: { type: 'row', label: 'values' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n), values = []
        for (let i = 0; i < n; i++) {
          values.push(cells[i])
          yield { at: 'copy', say: i || n < 2 ? `Write down the ${cells[i]} at place ${i}${i + 1 < n ? ' and follow the arrow' : '. Here the thread ends'}.` : `The partner of ${cells[0]} is the last bead, and no arrow leads back from there. So write everything down first, beginning with ${cells[0]}.`, list: { cells, next, at: { node: i }, tone: { now: [i] } }, values: { cells: values, tone: { now: [i] } } }
        }
        let left = 0, right = n - 1
        const draw = (at, say, tone) => ({ at, say, vars: { left, right }, list: { cells, next, tone }, values: { cells: values, at: left <= right ? { left, right } : {}, tone } })
        while (left < right) {
          const done = [...from(0, left), ...from(right + 1, n)]
          if (values[left] !== values[right]) {
            yield draw('differ', `Place ${left} holds ${values[left]} and place ${right} holds ${values[right]}. From behind it reads differently, so the answer is false.`, { kept: done, bad: [left, right] })
            return false
          }
          yield draw('equal', `Place ${left} and place ${right} both hold ${values[left]}. Move both one step inwards.`, { kept: done, pair: [left, right] })
          left++; right--
        }
        yield draw('end', n ? `No pair is left${left === right ? `, only the ${values[left]} in the middle` : ''}. The answer is true.` : 'There is no bead, so nothing can differ. The answer is true.', { good: from(0, n) })
        return true
      },
      code: {
        python: `
def reads_same_both_ways(head):
    values = []
    while head:
        values.append(head.value)          #@ copy
        head = head.next                   #@ copy
    left, right = 0, len(values) - 1
    while left < right:
        if values[left] != values[right]:  #@ differ
            return False                   #@ differ
        left += 1                          #@ equal
        right -= 1                         #@ equal
    return True                            #@ end
`,
        js: `
function readsSameBothWays(head) {
  const values = [];
  for (let node = head; node; node = node.next) {
    values.push(node.value);                           //@ copy
  }
  let left = 0, right = values.length - 1;
  while (left < right) {
    if (values[left] !== values[right]) return false;  //@ differ
    left++;                                            //@ equal
    right--;                                           //@ equal
  }
  return true;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean readsSameBothWays(ListNode head) {
    List<Integer> values = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) {
      values.add(node.value);                                         //@ copy
    }
    int left = 0, right = values.size() - 1;
    while (left < right) {
      if (!values.get(left).equals(values.get(right))) return false;  //@ differ
      left++;                                                         //@ equal
      right--;                                                        //@ equal
    }
    return true;                                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool readsSameBothWays(ListNode* head) {
  vector<int> values;
  for (ListNode* node = head; node; node = node->next) {
    values.push_back(node->value);                    //@ copy
  }
  int left = 0, right = (int)values.size() - 1;
  while (left < right) {
    if (values[left] != values[right]) return false;  //@ differ
    left++;                                           //@ equal
    right--;                                          //@ equal
  }
  return true;                                        //@ end
}
`,
      },
    },
    {
      id: 'stack',
      name: 'Put the front half onto a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bead is passed once by the slow walker and once by the fast one. The stack holds n / 2 values.',
      idea: [
        'A stack is a pile: what was put on last comes off first. So it turns an order around. If the front half lies on it, its last value is on top, and that is the partner of the first value of the back half.',
        'Two walkers find the middle: `fast` takes two steps while `slow` takes one. On its way `slow` puts each value onto the stack. When `fast` is at the end, `slow` is at the middle. With an odd number it steps over the bead in the middle.',
        'From there on compare each value with the top of the stack.',
      ],
      right: 'When `fast` has made `2 · k` steps, `slow` has put `k` values on the stack. So at the end of the thread exactly the front half lies there, the bead nearest to the middle on top. The back half is read from the middle outwards, and the stack is emptied from the middle outwards. So two partners always meet.',
      use: 'When the list may only be read, for example because others use it too, and half of the memory is worth saving.',
      views: { list: { type: 'list', label: 'the thread' }, front: { type: 'stack', label: 'front half' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n), front = []
        let slow = 0, fast = 0
        const on = (i) => (i < n ? i : null)
        const draw = (at, say, tone, mark = {}) => ({ at, say, list: { cells, next, at: ['push', 'middle'].includes([at].flat()[0]) ? { slow: on(slow), fast: on(fast) } : { slow: on(slow) }, tone }, front: { cells: front, tone: mark } })
        while (fast < n && fast + 1 < n) {
          const old = slow
          front.push(cells[slow])
          slow++; fast += 2
          yield draw('push', old ? `Put ${cells[old]} onto the stack. slow goes on one step, fast two${fast < n ? '' : ', past the end'}.` : `${cells[0]} is needed last, so it goes to the bottom of the stack. slow goes on one step, fast two${fast < n ? '. When fast is at the end, slow is halfway' : ', past the end'}.`, { kept: from(0, old), now: [old] }, { now: [front.length - 1] })
        }
        if (fast < n) {
          slow++
          yield draw(['middle', 'step'], `fast stands on the last bead, so the number is odd. slow steps over the ${cells[slow - 1]} in the middle.`, { kept: from(0, slow - 1), good: [slow - 1] })
        } else if (n) yield draw('middle', `fast has left the thread, so the number is even. slow is at the first bead of the back half, ${cells[slow]}.`, { kept: from(0, slow), now: [slow] })
        for (; slow < n; slow++) {
          const partner = n - 1 - slow, top = front.length - 1
          if (front[top] !== cells[slow]) {
            yield draw('differ', `On top lies ${front[top]}, but here is ${cells[slow]}. These two are partners, so the answer is false.`, { bad: [partner, slow] }, { bad: [top] })
            return false
          }
          yield draw('equal', `On top lies ${front[top]}, and here is ${cells[slow]} too. Take it off and go on.`, { pair: [partner, slow] }, { pair: [top] })
          front.pop()
        }
        yield draw('end', n ? 'The stack is empty and the thread is at its end. All partners were equal: true.' : 'There is no bead, so nothing can differ: true.', { good: from(0, n) })
        return true
      },
      code: {
        python: `
def reads_same_both_ways(head):
    front = []
    slow = fast = head
    while fast and fast.next:
        front.append(slow.value)       #@ push
        slow = slow.next               #@ push
        fast = fast.next.next          #@ push
    if fast:                           #@ middle
        slow = slow.next               #@ step
    while slow:
        if front.pop() != slow.value:  #@ equal differ
            return False               #@ differ
        slow = slow.next               #@ equal
    return True                        #@ end
`,
        js: `
function readsSameBothWays(head) {
  const front = [];
  let slow = head, fast = head;
  while (fast && fast.next) {
    front.push(slow.value);                        //@ push
    slow = slow.next;                              //@ push
    fast = fast.next.next;                         //@ push
  }
  if (fast) slow = slow.next;                      //@ middle step
  while (slow) {
    if (front.pop() !== slow.value) return false;  //@ equal differ
    slow = slow.next;                              //@ equal
  }
  return true;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean readsSameBothWays(ListNode head) {
    Deque<Integer> front = new ArrayDeque<>();
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
      front.push(slow.value);                       //@ push
      slow = slow.next;                             //@ push
      fast = fast.next.next;                        //@ push
    }
    if (fast != null) slow = slow.next;             //@ middle step
    while (slow != null) {
      if (front.pop() != slow.value) return false;  //@ equal differ
      slow = slow.next;                             //@ equal
    }
    return true;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool readsSameBothWays(ListNode* head) {
  vector<int> front;
  ListNode *slow = head, *fast = head;
  while (fast && fast->next) {
    front.push_back(slow->value);                   //@ push
    slow = slow->next;                              //@ push
    fast = fast->next->next;                        //@ push
  }
  if (fast) slow = slow->next;                      //@ middle step
  while (slow) {
    if (front.back() != slow->value) return false;  //@ equal differ
    front.pop_back();                               //@ equal
    slow = slow->next;                              //@ equal
  }
  return true;                                      //@ end
}
`,
      },
    },
    {
      id: 'turn-half',
      name: 'Turn the back half and walk both at once',
      time: 'O(n)', space: 'O(1)',
      cost: 'Finding the middle, turning the back half, comparing and turning it back are n / 2 steps each. A few names are all the memory.',
      idea: [
        'Find the middle with a slow and a fast walker. Then turn all arrows of the back half around. Now there is a way inwards from both ends.',
        'Walk along both ways at the same time and compare. It does not matter how the comparison ends: afterwards turn the back half around once more, so that the list is as it was.',
      ],
      right: 'After the turn the last bead comes first in its half, then the last but one. So both walkers are always the same number of steps away from their end, and they compare partners. The bead before the middle keeps its arrow all the time. That is why the thread is whole again as soon as the back half is turned back.',
      use: 'When there is no memory for a copy. Not while others read the list, because in between it falls into two pieces.',
      views: { list: { type: 'list', label: 'the thread' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n)
        let slow = 0, fast = 0
        const on = (i) => (i >= 0 && i < n ? i : null)
        const draw = (at, say, places, tone = {}) => ({ at, say, list: { cells, next, at: places, tone } })
        if (!n) { yield draw('end', 'There is no bead, so nothing can differ: true.', {}); return true }
        yield draw('middle', `Wanted is the middle, from which the arrows have to be turned. slow takes one step at a time, fast two. When fast is at the end, slow is halfway.`, { slow, fast })
        while (fast < n && fast + 1 < n) { slow++; fast += 2; yield draw('middle', `slow is at ${cells[slow]}, fast ${fast < n ? `at ${cells[fast]}` : 'has left the thread'}.`, { slow, fast: on(fast) }) }
        const middle = slow, back = from(middle, n)
        for (const i of back) next[i] = i > middle ? i - 1 : null
        yield draw('turn', back.length > 1 ? `Turn the arrows from the middle on. Now a way leads inwards from both ends, and partners can be compared one by one.` : `The back half is only the ${cells[middle]}. There is no arrow in it to turn.`, { front: 0, back: n - 1 }, { now: back })
        let same = true
        for (let i = 0; i < back.length && same; i++) {
          const j = n - 1 - i
          same = cells[i] === cells[j]
          if (!same) yield draw('differ', `${cells[i]} from the front, ${cells[j]} from behind. The answer will be false, but the list is not in order yet.`, { front: i, back: j }, { bad: [i, j] })
          else if (i === j) yield draw('equal', `Both have arrived at the bead in the middle, ${cells[i]}. It is equal to itself.`, { front: i, back: j }, { good: [i] })
          else yield draw('equal', `${cells[i]} from the front, ${cells[j]} from behind: equal. Both go one step on.`, { front: i, back: j }, { pair: [i, j] })
        }
        for (const i of back) next[i] = i + 1 < n ? i + 1 : null
        yield draw('mend', 'Turn the back half around once more. All arrows lead forwards again, as at the beginning.', {}, { now: back })
        yield draw('end', same ? 'No pair was different, so the answer is true.' : 'One pair was different, so the answer is false.', {}, same ? { good: from(0, n) } : {})
        return same
      },
      code: {
        python: `
def turn(node):
    before = None
    while node:
        node.next, before, node = before, node, node.next
    return before


def reads_same_both_ways(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next                  #@ middle
        fast = fast.next.next             #@ middle
    last = turn(slow)                     #@ turn
    front, back, same = head, last, True
    while back and same:
        same = front.value == back.value  #@ equal differ
        front = front.next                #@ equal
        back = back.next                  #@ equal
    turn(last)                            #@ mend
    return same                           #@ end
`,
        js: `
function turn(node) {
  let before = null;
  while (node) {
    const rest = node.next;
    node.next = before;
    before = node;
    node = rest;
  }
  return before;
}

function readsSameBothWays(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;                   //@ middle
    fast = fast.next.next;              //@ middle
  }
  const last = turn(slow);              //@ turn
  let front = head, back = last, same = true;
  while (back && same) {
    same = front.value === back.value;  //@ equal differ
    front = front.next;                 //@ equal
    back = back.next;                   //@ equal
  }
  turn(last);                           //@ mend
  return same;                          //@ end
}
`,
        java: `
class Solution {
  static ListNode turn(ListNode node) {
    ListNode before = null;
    while (node != null) {
      ListNode rest = node.next;
      node.next = before;
      before = node;
      node = rest;
    }
    return before;
  }

  static boolean readsSameBothWays(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
      slow = slow.next;                  //@ middle
      fast = fast.next.next;             //@ middle
    }
    ListNode last = turn(slow);          //@ turn
    ListNode front = head, back = last;
    boolean same = true;
    while (back != null && same) {
      same = front.value == back.value;  //@ equal differ
      front = front.next;                //@ equal
      back = back.next;                  //@ equal
    }
    turn(last);                          //@ mend
    return same;                         //@ end
  }
}
`,
        cpp: `
ListNode* turn(ListNode* node) {
  ListNode* before = nullptr;
  while (node) {
    ListNode* rest = node->next;
    node->next = before;
    before = node;
    node = rest;
  }
  return before;
}

bool readsSameBothWays(ListNode* head) {
  ListNode *slow = head, *fast = head;
  while (fast && fast->next) {
    slow = slow->next;                   //@ middle
    fast = fast->next->next;             //@ middle
  }
  ListNode* last = turn(slow);           //@ turn
  ListNode *front = head, *back = last;
  bool same = true;
  while (back && same) {
    same = front->value == back->value;  //@ equal differ
    front = front->next;                 //@ equal
    back = back->next;                   //@ equal
  }
  turn(last);                            //@ mend
  return same;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the first and the last bead',
      js: `
function readsSameBothWays(head) {
  let last = head;
  while (last && last.next) last = last.next;
  return !head || head.value === last.value;
}
`,
    },
    {
      name: 'Checks only that every colour has a partner somewhere',
      js: `
function readsSameBothWays(head) {
  const single = new Set();
  for (let node = head; node; node = node.next) {
    if (single.has(node.value)) single.delete(node.value);
    else single.add(node.value);
  }
  return single.size < 2;
}
`,
    },
    {
      name: 'Puts the bead in the middle onto the stack too',
      js: `
function readsSameBothWays(head) {
  const front = [];
  let slow = head, fast = head;
  while (fast) {
    front.push(slow.value);
    slow = slow.next;
    fast = fast.next && fast.next.next;
  }
  while (slow) {
    if (front.pop() !== slow.value) return false;
    slow = slow.next;
  }
  return true;
}
`,
    },
    {
      name: 'Leaves the back half turned',
      js: `
function readsSameBothWays(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let back = null;
  while (slow) {
    const rest = slow.next;
    slow.next = back;
    back = slow;
    slow = rest;
  }
  for (let front = head; back; front = front.next, back = back.next) {
    if (front.value !== back.value) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the two ends only', text: 'Equal ends are necessary, but they are one pair of many. Every pair further inside has to fit as well.', wrong: 'Compares only the first and the last bead', shows: { head: [4, 1, 2, 4] } },
    { title: 'Counting colours instead of comparing places', text: 'If every colour comes in pairs, the beads could be laid so that they read the same both ways. That is another question. Here they hang in a fixed order.', wrong: 'Checks only that every colour has a partner somewhere', shows: { head: [1, 1, 2, 2] } },
    { title: 'Forgetting the bead in the middle', text: 'With an odd number of beads one of them belongs to neither half. If it lies on the stack, every bead after it is compared with the wrong partner.', wrong: 'Puts the bead in the middle onto the stack too', shows: { head: [3, 9, 3] } },
    { title: 'Not putting the list back', text: 'A turned back half gives the right answer, but whoever walks along the list later loses beads: the arrows from the front end in the middle. Turn it back before you return, also when the answer is false.', wrong: 'Leaves the back half turned', shows: { head: [6, 1, 1, 6] } },
  ],
  questions: [
    { q: 'Do I have to treat odd and even lengths apart?', a: 'With the array and with the turned half no. In the array the two places meet or cross. In the turned half the middle bead is compared with itself. Only the stack needs a line for it, because the middle value must not lie on it.' },
    { q: 'Why not turn the whole list and compare it with the old one?', a: 'After the turn the old order is gone, there is only one list. You would need a copy, and then the array is less work. Turning only the back half leaves both orders side by side.' },
    { q: 'Can recursion do it?', a: 'Yes. Go down to the last bead, and on the way back compare with a second name that starts at the front and moves on by one each time. The open calls take as much memory as an array, and a list of 100,000 beads is too deep for most languages.' },
    { q: 'What if the values are long texts?', a: 'Nothing changes in the method, but a comparison is no longer one step. All comparisons together cost at most as many steps as there are letters in the list. In Java compare the texts with `equals`, because `==` and `!=` only ask whether both are the same object.' },
  ],
  related: ['reverse-a-linked-list', 'middle-of-a-linked-list'],
}
