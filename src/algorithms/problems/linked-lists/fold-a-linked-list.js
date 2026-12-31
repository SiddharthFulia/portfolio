const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const folded = (cells) => cells.map((_, i) => (i % 2 ? cells[cells.length - 1 - (i >> 1)] : cells[i >> 1]))

export default {
  rank: 246,
  title: 'Fold a linked list',
  known: ['slow and fast pointer', 'in-place reversal'],
  also: ['reorder list', 'interleave a list with its reverse', 'first last second second last'],
  level: 'medium',
  tags: ['linked list', 'fast and slow pointers', 'two pointers'],
  topics: ['linked-lists', 'stacks'],
  about: 'Bring a linked list into the order first, last, second, last but one and so on, by moving its arrows.',

  task: [
    'Paper flags hang on a string, one behind the other, each with a number. You take the string in the middle and fold it, so that the last flag comes to lie next to the first one and the last but one next to the second.',
    'Now the flags are to be tied together anew, always one from the front and one from the back: first, last, second, last but one, and so on until none is left. You get the first flag, `head`. Return the first flag of the new string.',
  ],
  call: {
    name: 'foldList',
    takes: { head: { type: 'list', label: 'Linked list', min: 0, max: 1000, least: 0, upTo: 50000, most: 7 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [3, 9, 4, 7, 2, 8] }, out: [3, 8, 9, 2, 4, 7], why: 'From the front come 3, 9, 4 and from the back 8, 2, 7, always in turn.' },
    { in: { head: [6, 1, 5, 2, 7] }, out: [6, 7, 1, 2, 5], why: 'With an odd number the flag in the middle, the 5, has no partner. It comes last.' },
    { in: { head: [40, 90] }, out: [40, 90], why: 'First and last are in this order already.' },
  ],
  limits: [
    { is: '0 to 50,000 flags', so: 'Walking to the last flag anew for each pair makes about 600 million steps.' },
    { is: 'Numbers from 0 to 1,000', so: 'The numbers play no part, only the place of a flag in the string.' },
  ],
  hints: [
    'The flags of the front half are needed in their old order. In which order are those of the back half needed?',
    'From the end of a linked list there is no way back. What could you do with the back half, so that you can walk through it from its end?',
    'There are three small tasks in this one: find the middle, turn the back half around, and put two lists together in turn.',
  ],
  asks: {
    views: { flags: { type: 'list', label: 'the string of flags' } },
    *steps({ head: cells }) {
      const after = folded(cells), draw = (say, list, tone = {}, at) => ({ say, flags: { cells: list, next: chain(list.length), tone, at } })
      yield draw('Six flags on a string. You hold the first one, the 3.', cells, {}, { head: 0 })
      yield draw('First comes the first flag, then the last one: 3 and 8.', cells, { good: [0, 5] })
      yield draw('Then the second and the last but one: 9 and 2. At the end the two in the middle, 4 and 7.', cells, { kept: [0, 5], good: [1, 4], pair: [2, 3] })
      yield draw('3, 7, 9, 2, 4, 8 would take the back half in its old order. The last flag has to come first there.', [3, 7, 9, 2, 4, 8], { bad: [1, 3, 5] })
      yield draw('Tied together anew the string reads 3, 8, 9, 2, 4, 7. Return its first flag.', after, { good: from(0, 6) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'No flag', in: { head: [] } },
    { name: 'One flag', in: { head: [5] } },
    { name: 'Three flags', in: { head: [1, 2, 3] } },
    { name: 'Four flags', in: { head: [1, 2, 3, 4] } },
    { name: 'Five flags', in: { head: [1, 2, 3, 4, 5] } },
    { name: 'Seven flags', in: { head: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'All numbers equal', in: { head: [2, 2, 2, 2, 2, 2] } },
    { name: 'Smallest and largest number', in: { head: [0, 0, 1000, 1000, 0] } },
    { name: '801 flags', in: { head: from(0, 801) } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(0, 7)) => ({ head: r.ints(n, 0, n > 7 ? 1000 : 40) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000) }),

  approaches: [
    {
      id: 'fetch-the-last',
      name: 'Fetch the last flag again and again',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n / 2 pairs you walk to the end once. The way gets shorter by two flags each time, about n² / 4 steps in all.',
      idea: [
        'Do exactly what the task says. Stand at the first flag, walk to the last one, untie it and tie it in right behind the first.',
        'Then do the same from the second flag on. As soon as at most one flag follows, everything is in place.',
      ],
      right: 'After each round one more flag from the front and one more from the back stand in their final order. What follows is the middle part of the old string, untouched. It has the same task with two flags fewer, and a string of one or two flags is folded already.',
      use: 'For a short list. It needs no memory, and no half has to be found or turned.',
      views: { flags: { type: 'list', label: 'the string of flags' } },
      *steps({ head }) {
        const cells = [...head], n = cells.length
        const draw = (at, say, places, tone = {}) => ({ at, say, flags: { cells, next: chain(n), at: places, tone } })
        let node = 0
        while (node + 2 < n) {
          yield draw('walk', `${node ? `Behind ${cells[node]} the last flag has to come again. Walk there` : `Behind ${cells[0]} the last flag has to come, and only a walk along the whole string leads there`}: ${n - node - 1} steps to ${cells[n - 1]}.`, { node, last: n - 1 }, { good: from(0, node), now: [node], pair: [n - 1] })
          cells.splice(node + 1, 0, cells.pop())
          yield draw('tie', `Untie ${cells[node + 1]} at the end and tie it in behind ${cells[node]}. Now ${cells[n - 1]} is the last one.`, { node, last: node + 1 }, { good: from(0, node + 1), pair: [node + 1] })
          node += 2
          yield draw('next', `These two are in place. Go on from ${cells[node]}.`, { node }, { good: from(0, node), now: [node] })
        }
        yield draw('end', !n ? 'There is no flag, so there is nothing to fold.' : node + 1 < n ? `Only ${cells[node + 1]} follows ${cells[node]}. These two are in the right order.` : `Behind ${cells[node]} is nothing any more. The string is folded.`, {}, { good: from(0, n) })
        return cells
      },
      code: {
        python: `
def fold_list(head):
    node = head
    while node and node.next and node.next.next:
        before = node             #@ walk
        while before.next.next:   #@ walk
            before = before.next  #@ walk
        last = before.next
        before.next = None        #@ tie
        last.next = node.next     #@ tie
        node.next = last          #@ tie
        node = last.next          #@ next
    return head                   #@ end
`,
        js: `
function foldList(head) {
  let node = head;
  while (node && node.next && node.next.next) {
    let before = node;                              //@ walk
    while (before.next.next) before = before.next;  //@ walk
    const last = before.next;
    before.next = null;                             //@ tie
    last.next = node.next;                          //@ tie
    node.next = last;                               //@ tie
    node = last.next;                               //@ next
  }
  return head;                                      //@ end
}
`,
        java: `
class Solution {
  static ListNode foldList(ListNode head) {
    ListNode node = head;
    while (node != null && node.next != null && node.next.next != null) {
      ListNode before = node;                                 //@ walk
      while (before.next.next != null) before = before.next;  //@ walk
      ListNode last = before.next;
      before.next = null;                                     //@ tie
      last.next = node.next;                                  //@ tie
      node.next = last;                                       //@ tie
      node = last.next;                                       //@ next
    }
    return head;                                              //@ end
  }
}
`,
        cpp: `
ListNode* foldList(ListNode* head) {
  ListNode* node = head;
  while (node && node->next && node->next->next) {
    ListNode* before = node;                           //@ walk
    while (before->next->next) before = before->next;  //@ walk
    ListNode* last = before->next;
    before->next = nullptr;                            //@ tie
    last->next = node->next;                           //@ tie
    node->next = last;                                 //@ tie
    node = last->next;                                 //@ next
  }
  return head;                                         //@ end
}
`,
      },
    },
    {
      id: 'two-ends',
      name: 'Take from both ends of an array',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every node is put into the array once and gets one new arrow. The array holds all n nodes.',
      idea: [
        'The slow thing is the way to the last flag. In an array the last place is reached in one step, so collect all nodes in one.',
        'Then let `left` begin at the front and `right` at the back. Tie the left one to the right one, move `left` on, tie the right one to the new left one, move `right` on. Where they meet, the string ends.',
      ],
      right: '`left` walks through the flags in the old order, `right` through them from the end, and they take turns. That is the order asked for. They stop at the same flag, so none comes twice and none is left out. Its old arrow would lead back into the string, therefore it is removed.',
      use: 'When memory for the array is there. The arrows are set from left to right, which is easy to follow and to check.',
      views: { nodes: { type: 'row', label: 'nodes in the array' }, flags: { type: 'list', label: 'the new string so far' } },
      *steps({ head: cells }) {
        const n = cells.length, tied = []
        let left = 0, right = n - 1
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, vars: { left, right }, nodes: { cells, at: left <= right ? { left, right } : {}, tone: { kept: [...from(0, left), ...from(right + 1, n)], ...tone } }, flags: { cells: tied, next: chain(tied.length), tone: more } })
        if (!n) { yield draw('collect', 'There is no flag, so the array stays empty.'); yield draw('end', 'Return the empty list.'); return [] }
        tied.push(cells[0])
        yield draw('collect', `Flags are needed from both ends in turn. In an array both ends can be reached, so collect ${n === 1 ? 'the only node' : `all ${n} nodes`}. The new string begins with ${cells[0]}.`, { now: from(0, n) }, { good: [0] })
        while (left < right) {
          const a = left, b = right
          left++
          tied.push(cells[b])
          yield draw('back', `Tie ${cells[b]} from the back behind ${cells[a]}. left goes on to place ${left}.`, { now: [b] }, { good: [tied.length - 1] })
          if (left === right) break
          right--
          tied.push(cells[left])
          yield draw('front', `Tie ${cells[left]} from the front behind ${cells[b]}. right goes back to place ${right}.`, { now: [left] }, { good: [tied.length - 1] })
        }
        yield draw('end', `left and right both stand at ${cells[left]}. This flag is the last one now, so take its old arrow away.`, { good: [left] }, { good: from(0, n) })
        return tied
      },
      code: {
        python: `
def fold_list(head):
    nodes = []
    while head:
        nodes.append(head)               #@ collect
        head = head.next                 #@ collect
    if not nodes:
        return None
    left, right = 0, len(nodes) - 1
    while left < right:
        nodes[left].next = nodes[right]  #@ back
        left += 1                        #@ back
        if left == right:
            break
        nodes[right].next = nodes[left]  #@ front
        right -= 1                       #@ front
    nodes[left].next = None              #@ end
    return nodes[0]                      #@ end
`,
        js: `
function foldList(head) {
  const nodes = [];
  for (let node = head; node; node = node.next) nodes.push(node);  //@ collect
  if (!nodes.length) return null;
  let left = 0, right = nodes.length - 1;
  while (left < right) {
    nodes[left].next = nodes[right];                               //@ back
    left++;                                                        //@ back
    if (left === right) break;
    nodes[right].next = nodes[left];                               //@ front
    right--;                                                       //@ front
  }
  nodes[left].next = null;                                         //@ end
  return nodes[0];                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode foldList(ListNode head) {
    List<ListNode> nodes = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) nodes.add(node);  //@ collect
    if (nodes.isEmpty()) return null;
    int left = 0, right = nodes.size() - 1;
    while (left < right) {
      nodes.get(left).next = nodes.get(right);                                   //@ back
      left++;                                                                    //@ back
      if (left == right) break;
      nodes.get(right).next = nodes.get(left);                                   //@ front
      right--;                                                                   //@ front
    }
    nodes.get(left).next = null;                                                 //@ end
    return nodes.get(0);                                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* foldList(ListNode* head) {
  vector<ListNode*> nodes;
  for (ListNode* node = head; node; node = node->next) nodes.push_back(node);  //@ collect
  if (nodes.empty()) return nullptr;
  int left = 0, right = (int)nodes.size() - 1;
  while (left < right) {
    nodes[left]->next = nodes[right];                                          //@ back
    left++;                                                                    //@ back
    if (left == right) break;
    nodes[right]->next = nodes[left];                                          //@ front
    right--;                                                                   //@ front
  }
  nodes[left]->next = nullptr;                                                 //@ end
  return nodes[0];                                                             //@ end
}
`,
      },
    },
    {
      id: 'turn-and-zip',
      name: 'Turn the back half, then put both in turn',
      time: 'O(n)', space: 'O(1)',
      cost: 'Finding the middle, turning and putting together take about n / 2 steps each. Only a few names are needed.',
      idea: [
        'Walk with `slow` and `fast` to find the last node of the front half, and cut the list behind it. With an odd number the front half gets the flag in the middle.',
        'Turn the arrows of the back half. Now it begins with the last flag, and both halves can be walked in the order in which they are needed.',
        'Put them together: one from the front half, one from the back half, until the back half is used up.',
      ],
      right: 'After the turn the back half reads last, last but one and so on. Taking turns with the front half gives the order asked for. The front half is as long as the back half or one flag longer. So when the back half is used up, at most the flag in the middle is left, and it hangs at the end already.',
      use: 'The one for long lists, and good practice: each of its three parts is a task of its own that you meet again elsewhere.',
      views: { flags: { type: 'list', label: 'the flags, when folded the back half below' } },
      *steps({ head: cells }) {
        const n = cells.length
        if (!n) { yield { at: 'none', say: 'There is no flag, so return the empty list.', flags: { cells: [] } }; return [] }
        const next = chain(n)
        let slow = 0, fast = 0
        const flat = (at, say, places, tone = {}) => ({ at, say, flags: { cells, next, row: cells.map(() => 0), at: places, tone } })
        yield flat('begin', `The back half is needed from its end, so its arrows have to be turned. Where does it begin? slow takes one step at a time, fast two.`, { slow, fast })
        while (fast + 2 < n) { slow++; fast += 2; yield flat('half', `slow is at ${cells[slow]}, fast at ${cells[fast]}.`, { slow, fast }) }
        const half = slow + 1, size = n - half
        next[slow] = null
        yield flat('cut', half < n ? `fast cannot go two steps further. So ${cells[slow]} is the end of the front half. Cut behind it.` : 'fast cannot go on, and there is nothing behind slow. The back half is empty.', { slow }, { now: from(0, half), pair: from(half, n) })
        for (let i = half; i < n; i++) next[i] = i > half ? i - 1 : null
        if (size) yield flat('turn', size > 1 ? `Turn the arrows of the back half. Now its flags come in the order you need. The first one is ${cells[n - 1]}.` : `The back half is only ${cells[half]}. Turning it changes nothing.`, { front: 0, back: n - 1 }, { now: from(0, half), pair: from(half, n) })
        // Folded: the back half lies below the front half, each flag under its partner.
        const lay = [...cells.slice(0, half), ...cells.slice(half).reverse()], row = lay.map((_, i) => (i < half ? 0 : 1)), to = lay.map((_, i) => (i === half - 1 || i === n - 1 ? null : i + 1)), done = []
        const fold = (at, say, places, tone = {}) => ({ at, say, flags: { cells: lay, next: to, row, at: places, tone: { good: done, ...tone } } })
        if (size > 1) yield fold('turn', `Lay it folded: ${lay[half]} lies below ${lay[0]}, and both halves lead in the same direction.`, { front: 0, back: half }, { now: from(0, half), pair: from(half, n) })
        for (let i = 0; i < size; i++) {
          const f = i, b = half + i, after = f + 1 < half ? f + 1 : null
          to[f] = b; to[b] = after
          done.push(f, b)
          yield fold('tie', `Tie ${lay[b]} in behind ${lay[f]}. ${after === null ? 'No flag is left in the front half.' : `Its arrow leads on to ${lay[after]}.`}`, { front: after, back: b + 1 < n ? b + 1 : null }, { now: [f, b] })
        }
        yield fold('end', `The back half is used up${half > size ? `, and ${lay[half - 1]} stands at the end` : ''}. Follow the arrows from ${lay[0]}, that is the folded list.`, { answer: 0 }, { good: from(0, n) })
        return folded(cells)
      },
      code: {
        python: `
def fold_list(head):
    if not head:                                       #@ none
        return None                                    #@ none
    slow = fast = head                                 #@ begin
    while fast.next and fast.next.next:
        slow, fast = slow.next, fast.next.next         #@ half
    node, back = slow.next, None                       #@ cut
    slow.next = None                                   #@ cut
    while node:
        node.next, back, node = back, node, node.next  #@ turn
    front = head
    while back:
        f, b = front.next, back.next
        front.next, back.next = back, f                #@ tie
        front, back = f, b                             #@ tie
    return head                                        #@ end
`,
        js: `
function foldList(head) {
  if (!head) return null;             //@ none
  let slow = head, fast = head;       //@ begin
  while (fast.next && fast.next.next) {
    slow = slow.next;                 //@ half
    fast = fast.next.next;            //@ half
  }
  let node = slow.next, back = null;  //@ cut
  slow.next = null;                   //@ cut
  while (node) {
    const rest = node.next;
    node.next = back;                 //@ turn
    back = node;                      //@ turn
    node = rest;                      //@ turn
  }
  let front = head;
  while (back) {
    const f = front.next, b = back.next;
    front.next = back;                //@ tie
    back.next = f;                    //@ tie
    front = f;
    back = b;
  }
  return head;                        //@ end
}
`,
        java: `
class Solution {
  static ListNode foldList(ListNode head) {
    if (head == null) return null;           //@ none
    ListNode slow = head, fast = head;       //@ begin
    while (fast.next != null && fast.next.next != null) {
      slow = slow.next;                      //@ half
      fast = fast.next.next;                 //@ half
    }
    ListNode node = slow.next, back = null;  //@ cut
    slow.next = null;                        //@ cut
    while (node != null) {
      ListNode rest = node.next;
      node.next = back;                      //@ turn
      back = node;                           //@ turn
      node = rest;                           //@ turn
    }
    ListNode front = head;
    while (back != null) {
      ListNode f = front.next, b = back.next;
      front.next = back;                     //@ tie
      back.next = f;                         //@ tie
      front = f;
      back = b;
    }
    return head;                             //@ end
  }
}
`,
        cpp: `
ListNode* foldList(ListNode* head) {
  if (!head) return nullptr;                     //@ none
  ListNode *slow = head, *fast = head;           //@ begin
  while (fast->next && fast->next->next) {
    slow = slow->next;                           //@ half
    fast = fast->next->next;                     //@ half
  }
  ListNode *node = slow->next, *back = nullptr;  //@ cut
  slow->next = nullptr;                          //@ cut
  while (node) {
    ListNode* rest = node->next;
    node->next = back;                           //@ turn
    back = node;                                 //@ turn
    node = rest;                                 //@ turn
  }
  ListNode* front = head;
  while (back) {
    ListNode *f = front->next, *b = back->next;
    front->next = back;                          //@ tie
    back->next = f;                              //@ tie
    front = f;
    back = b;
  }
  return head;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the halves together without turning the back one',
      js: `
function foldList(head) {
  if (!head) return null;
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let back = slow.next, front = head;
  slow.next = null;
  while (back) {
    const f = front.next, b = back.next;
    front.next = back;
    back.next = f;
    front = f;
    back = b;
  }
  return head;
}
`,
    },
    {
      name: 'Loses the flag in the middle when the number is odd',
      js: `
function foldList(head) {
  const nodes = [];
  for (let node = head; node; node = node.next) nodes.push(node);
  const gate = new ListNode(0);
  let end = gate;
  for (let i = 0; i < nodes.length >> 1; i++) {
    end = end.next = nodes[i];
    end = end.next = nodes[nodes.length - 1 - i];
  }
  end.next = null;
  return gate.next;
}
`,
    },
    {
      name: 'Does not cut the front half off and ends in a circle',
      js: `
function foldList(head) {
  if (!head) return null;
  let slow = head, fast = head;
  while (fast.next && fast.next.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  let node = slow.next, back = null;
  while (node) {
    const rest = node.next;
    node.next = back;
    back = node;
    node = rest;
  }
  let front = head;
  while (back) {
    const f = front.next, b = back.next;
    front.next = back;
    back.next = f;
    front = f;
    back = b;
  }
  return head;
}
`,
    },
    {
      name: 'Moves only the very last flag',
      js: `
function foldList(head) {
  if (!head || !head.next || !head.next.next) return head;
  let before = head;
  while (before.next.next) before = before.next;
  const last = before.next;
  before.next = null;
  last.next = head.next;
  head.next = last;
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the back half as it is', text: 'Two halves put together in turn give first, middle, second and so on. The partner of the first flag is the last one, so the back half has to be read from its end.', wrong: 'Puts the halves together without turning the back one', shows: { head: [1, 2, 3, 4] } },
    { title: 'Forgetting the arrow at the end of the front half', text: 'It still leads into the back half. After tying, the last flag points back into the string, and whoever follows the arrows never comes to an end. Cut there before you go on.', wrong: 'Does not cut the front half off and ends in a circle', shows: { head: [1, 2, 3] } },
    { title: 'Losing the flag in the middle', text: 'With an odd number of flags one has no partner. If you only work in pairs, it is missing in the end. Here it belongs to the front half and stays behind the last pair by itself.', wrong: 'Loses the flag in the middle when the number is odd', shows: { head: [4, 7, 8] } },
    { title: 'Doing one round only', text: 'With up to four flags it is enough to bring the last one to the front, so small examples do not show it. From five on the next pair has to be treated as well.', wrong: 'Moves only the very last flag', shows: { head: [1, 2, 3, 4, 5] } },
  ],
  questions: [
    { q: 'Why does the front half get the flag in the middle?', a: 'Because the front half begins. Then it is needed once more than the back half, and the extra flag is left at the end, where it belongs. If the back half had it, one more step would be needed to hang it on.' },
    { q: 'Can I use a stack?', a: 'Yes. Put all nodes, or only the back half, onto a stack. Its top is the last flag, then the last but one. It is the same idea as the array and needs memory for the nodes too.' },
    { q: 'How do I get the old order back?', a: 'Take the list apart again: every second node goes into a list of its own. Turn that one around and hang it behind the other.' },
    { q: 'Where is this order useful?', a: 'Whenever things from both ends of a list should alternate, for example strong and weak ones after sorting. It is also a good test of whether somebody can cut, turn and join lists without losing a node.' },
  ],
  related: ['middle-of-a-linked-list', 'reverse-a-linked-list', 'is-a-linked-list-a-palindrome'],
}
