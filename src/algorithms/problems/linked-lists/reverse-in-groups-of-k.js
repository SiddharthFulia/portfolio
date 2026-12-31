const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
// What the belt looks like afterwards: full groups turned, the rest as it was.
function grouped(cells, k) {
  const out = []
  for (let i = 0; i < cells.length; i += k) { const group = cells.slice(i, i + k); out.push(...(group.length === k ? group.reverse() : group)) }
  return out
}
const names = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))

export default {
  rank: 245,
  title: 'Reverse a linked list in groups of k',
  known: ['dummy node', 'in-place reversal'],
  also: ['reverse nodes in k-group', 'k group reversal', 'turn a list block by block'],
  level: 'hard',
  tags: ['linked list', 'stack'],
  topics: ['linked-lists', 'stacks'],
  about: 'Turn each full group of k nodes of a linked list around. A rest of fewer than k nodes stays as it is.',

  task: [
    'Parcels ride on a belt one behind the other. A robot arm always grabs exactly `k` parcels in a row and puts them back in the opposite order. Then it grabs the next `k`. When fewer than `k` are left, it does not touch them.',
    'The belt is a linked list that begins at `head`, and each value is the number of a parcel. Return the first node of the belt after the arm is done. `k` is at least 1 and can be larger than the list is long.',
  ],
  call: {
    name: 'reverseGroups',
    takes: {
      head: { type: 'list', label: 'Linked list', min: 0, max: 9999, least: 0, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Size of a group', min: 1, max: 100000 },
    },
    gives: 'list',
  },
  examples: [
    { in: { head: [5, 1, 8, 3, 9, 2, 7, 4], k: 3 }, out: [8, 1, 5, 2, 9, 3, 7, 4], why: '5, 1, 8 and 3, 9, 2 are full groups and turn around. 7 and 4 are only two, so they stay.' },
    { in: { head: [16, 12, 14, 19], k: 2 }, out: [12, 16, 19, 14], why: 'The second group ends exactly at the end of the belt. It is full and turns too.' },
    { in: { head: [30, 80], k: 3 }, out: [30, 80], why: 'There is no full group, so nothing happens.' },
  ],
  limits: [
    { is: '0 to 100,000 parcels', so: 'Each node may be visited a few times, but counting from the front again for every group is too much.' },
    { is: 'k from 1 to 100,000', so: 'With k = 1 nothing changes. If k is larger than the list, nothing changes either.' },
  ],
  hints: [
    'Before you turn a group you have to know whether it is full. How do you find that out without having changed anything?',
    'A group that is turned has a new first and a new last node. Which two nodes outside of the group are concerned by that?',
    'Remember the node before the group. After the turn the old first node of the group is its last one. What is it for the next group?',
  ],
  asks: {
    views: { belt: { type: 'list', label: 'the belt' } },
    *steps({ head: cells, k }) {
      const after = grouped(cells, k), draw = (say, list, tone = {}, at) => ({ say, belt: { cells: list, next: chain(8), tone, at } })
      yield draw('Eight parcels on the belt. The arm grabs k = 3 at a time.', cells, {}, { head: 0 })
      yield draw('The first three are 5, 1 and 8. The arm puts them back as 8, 1, 5.', [...after.slice(0, 3), ...cells.slice(3)], { now: [0, 1, 2] })
      yield draw('The next three are 3, 9 and 2. They become 2, 9, 3.', [...after.slice(0, 6), ...cells.slice(6)], { good: [0, 1, 2], now: [3, 4, 5] })
      yield draw('7 and 4 are only two. That is no full group, so turning them to 4, 7 would be wrong.', [...after.slice(0, 6), 4, 7], { good: from(0, 6), bad: [6, 7] })
      yield draw('Return the first node, the 8. Along the arrows it reads 8, 1, 5, 2, 9, 3, 7, 4.', after, { good: from(0, 6), kept: [6, 7] }, { answer: 0 })
    },
  },
  cases: [
    { name: 'Empty belt', in: { head: [], k: 2 } },
    { name: 'k is 1', in: { head: [1, 2, 3], k: 1 } },
    { name: 'The whole list is one group', in: { head: [1, 2, 3, 4], k: 4 } },
    { name: 'One parcel too few', in: { head: [1, 2, 3, 4], k: 5 } },
    { name: 'k far larger than the list', in: { head: [1, 2, 3], k: 100000 } },
    { name: 'Three groups and one left over', in: { head: [1, 2, 3, 4, 5, 6, 7], k: 2 } },
    { name: 'Two groups of four', in: { head: [1, 2, 3, 4, 5, 6, 7, 8], k: 4 } },
    { name: 'Equal numbers', in: { head: [6, 6, 1, 6, 6], k: 3 } },
    { name: 'Smallest and largest number', in: { head: [0, 9999, 9999, 0, 0], k: 2 } },
    { name: '700 parcels in groups of 33', in: { head: from(0, 700), k: 33 } },
  ],
  large: [1000, 100000],
  random: (r, n) => ({ head: r.ints(n ?? r.int(0, 8), 0, n ? 9999 : 60), k: n ? r.int(2, 40) : r.chance(0.8) ? r.int(1, 3) : r.int(4, 9) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000), k: 7 }),

  approaches: [
    {
      id: 'pieces',
      name: 'Cut the values into groups and build a new list',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to read the values, one over the groups and one to build the new nodes. Each value is stored three more times: in both arrays and in a new node.',
      idea: [
        'Write all values into an array. In an array a group is a piece from one index to another, and whether it is full can be seen from the indices alone.',
        'Go from group to group. Copy a full one from behind, and the last one, if it is too short, from the front. Then make a new list out of the result. The old list stays as it was.',
      ],
      right: 'The pieces begin at 0, k, 2k and so on, so each value lies in exactly one of them. A piece is full if its end does not reach beyond the last value. This is checked before anything is copied, so a rest is never turned.',
      use: 'To have a right answer quickly, or to check another solution with it. For long lists it needs twice the memory.',
      views: { values: { type: 'row', label: 'values' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ head, k }) {
        const n = head.length, result = []
        const draw = (at, say, tone = {}, mark = {}, span) => ({ at, say, values: { cells: head, tone, span }, result: { cells: result, tone: mark } })
        yield draw('copy', n ? `Wanted are groups of ${k}, each of them turned. In an array a group is a piece from one place to another. So write down ${n === 1 ? 'the value' : `all ${n} values`}.` : 'The belt is empty, and so is the array.', { now: from(0, n) })
        for (let i = 0; i < n; i += k) {
          const end = Math.min(i + k, n), full = i + k <= n, group = head.slice(i, end), old = result.length
          yield draw('group', full ? `The group from place ${i} to ${end - 1} is full: ${names(group)}.` : `From place ${i} on there ${n - i === 1 ? 'is' : 'are'} only ${n - i} left. That is no full group.`, { kept: from(0, i), now: from(i, end) }, {}, { group: [i, end - 1] })
          result.push(...(full ? group.reverse() : group))
          yield draw(full ? 'back' : 'rest', full ? `Copy it from behind: ${names(result.slice(old))}.` : `Copy ${n - i === 1 ? 'it' : 'them'} in the old order.`, { kept: from(0, i), now: from(i, end) }, { good: from(old, end) }, { group: [i, end - 1] })
        }
        yield draw('build', n ? `Make a new node for each value of the result. The first one holds ${result[0]}.` : 'Without values there is no node to make.', { kept: from(0, n) }, { good: from(0, n) })
        return result
      },
      code: {
        python: `
def reverse_groups(head, k):
    values = []
    while head:
        values.append(head.value)       #@ copy
        head = head.next                #@ copy
    result = []
    for i in range(0, len(values), k):  #@ group
        group = values[i:i + k]         #@ group
        if len(group) == k:
            group.reverse()             #@ back
        result += group                 #@ back rest
    first = None
    for value in reversed(result):
        first = ListNode(value, first)  #@ build
    return first                        #@ build
`,
        js: `
function reverseGroups(head, k) {
  const values = [], result = [];
  for (let node = head; node; node = node.next) values.push(node.value);                //@ copy
  for (let i = 0; i < values.length; i += k) {                                          //@ group
    if (i + k <= values.length) {
      for (let j = i + k - 1; j >= i; j--) result.push(values[j]);                      //@ back
    } else {
      for (let j = i; j < values.length; j++) result.push(values[j]);                   //@ rest
    }
  }
  let first = null;
  for (let i = result.length - 1; i >= 0; i--) first = new ListNode(result[i], first);  //@ build
  return first;                                                                         //@ build
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode reverseGroups(ListNode head, int k) {
    List<Integer> values = new ArrayList<>(), result = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) values.add(node.value);        //@ copy
    for (int i = 0; i < values.size(); i += k) {                                              //@ group
      if (i + k <= values.size()) {
        for (int j = i + k - 1; j >= i; j--) result.add(values.get(j));                       //@ back
      } else {
        for (int j = i; j < values.size(); j++) result.add(values.get(j));                    //@ rest
      }
    }
    ListNode first = null;
    for (int i = result.size() - 1; i >= 0; i--) first = new ListNode(result.get(i), first);  //@ build
    return first;                                                                             //@ build
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* reverseGroups(ListNode* head, int k) {
  vector<int> values, result;
  for (ListNode* node = head; node; node = node->next) values.push_back(node->value);  //@ copy
  int n = values.size();
  for (int i = 0; i < n; i += k) {                                                     //@ group
    if (i + k <= n) {
      for (int j = i + k - 1; j >= i; j--) result.push_back(values[j]);                //@ back
    } else {
      for (int j = i; j < n; j++) result.push_back(values[j]);                         //@ rest
    }
  }
  ListNode* first = nullptr;
  for (int i = n - 1; i >= 0; i--) first = new ListNode(result[i], first);             //@ build
  return first;                                                                        //@ build
}
`,
      },
    },
    {
      id: 'stack',
      name: 'Pile up k nodes and take them off again',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each node goes onto the stack once and comes off once. The stack never holds more than one group.',
      idea: [
        'Put node after node onto a stack, a pile that is emptied from the top, until k of them lie there. Taken off again they come in the opposite order, and that is what the arm does.',
        'Hang each node you take off behind `end`, the last node that is in its final place. In front of the belt stands a gate, a node of your own, so that `end` has a place to begin.',
        'If the belt ends before the stack is full, do not take anything off. Hang the lowest node of the stack behind `end`. The others still follow it.',
      ],
      right: 'A group is only changed when all of its k nodes are on the stack, so a rest is seen in time. Taking off reverses the order inside the group, and the groups themselves come one after the other. In the rest no arrow was touched, so its first node brings all others along.',
      use: 'When k is small. Each step is easy to check, and the node that comes next is known before any arrow is bent.',
      views: { belt: { type: 'list', label: 'the belt, G is the gate' }, pile: { type: 'stack', label: 'stack' } },
      *steps({ head, k }) {
        const n = head.length + 1, cells = ['G', ...head], next = chain(n), pile = [], done = []
        const draw = (at, say, places, tone = {}, mark = {}) => ({ at, say, belt: { cells, next, at: places, tone: { good: done, pair: pile, ...tone } }, pile: { cells: pile.map((i) => cells[i]), tone: mark } })
        const name = (i) => (i ? cells[i] : 'the gate')
        let end = 0, node = 1
        yield draw('gate', `A stack gives back last what was put on first, so it turns a group around. The gate G in front is the end of what is finished, so far nothing else.`, { end, node: node < n ? node : null }, { now: [0] })
        while (node < n) {
          pile.push(node)
          node++
          yield draw('pile', `Put ${cells[node - 1]} onto the stack. ${pile.length === k ? `That makes ${k}, the group is full.` : `${pile.length} of ${k} are there.`}`, { end, node: node < n ? node : null }, {}, { now: [pile.length - 1] })
          if (pile.length < k) continue
          while (pile.length) {
            const top = pile.pop()
            next[end] = top
            yield draw('take', `Take ${cells[top]} from the top and hang it behind ${name(end)}.`, { end: top, node: node < n ? node : null }, { now: [top] })
            done.push(top)
            end = top
          }
        }
        if (pile.length) {
          next[end] = pile[0]
          yield draw('rest', `The belt is over, but only ${pile.length} of ${k} are on the stack. Hang the lowest one, ${cells[pile[0]]}, behind ${name(end)}. Nothing is turned.`, { end }, { kept: pile, pair: [] }, { now: [0] })
        } else yield draw('rest', `The belt is over and the stack is empty. Nothing comes behind ${name(end)}.`, { end })
        const after = ['G', ...grouped(head, k)]
        yield { at: 'end', say: n > 1 ? `Laid out along the arrows, the belt begins with ${after[1]}. Drop the gate and return this node.` : 'Behind the gate is nothing. Return the empty list.', belt: { cells: after, next: chain(n), tone: { gone: [0], good: from(1, n) }, at: { answer: n > 1 ? 1 : null } }, pile: { cells: [] } }
        return after.slice(1)
      },
      code: {
        python: `
def reverse_groups(head, k):
    gate = ListNode(0, head)              #@ gate
    end, node, pile = gate, head, []      #@ gate
    while node:
        pile.append(node)                 #@ pile
        node = node.next                  #@ pile
        if len(pile) == k:
            while pile:
                end.next = pile.pop()     #@ take
                end = end.next            #@ take
    end.next = pile[0] if pile else None  #@ rest
    return gate.next                      #@ end
`,
        js: `
function reverseGroups(head, k) {
  const gate = new ListNode(0, head), pile = [];  //@ gate
  let end = gate, node = head;              //@ gate
  while (node) {
    pile.push(node);                        //@ pile
    node = node.next;                       //@ pile
    if (pile.length === k) {
      while (pile.length) {
        end.next = pile.pop();              //@ take
        end = end.next;                     //@ take
      }
    }
  }
  end.next = pile.length ? pile[0] : null;  //@ rest
  return gate.next;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode reverseGroups(ListNode head, int k) {
    ListNode gate = new ListNode(0, head);   //@ gate
    Deque<ListNode> pile = new ArrayDeque<>();
    ListNode end = gate, node = head;  //@ gate
    while (node != null) {
      pile.push(node);                 //@ pile
      node = node.next;                //@ pile
      if (pile.size() == k) {
        while (!pile.isEmpty()) {
          end.next = pile.pop();       //@ take
          end = end.next;              //@ take
        }
      }
    }
    end.next = pile.peekLast();        //@ rest
    return gate.next;                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* reverseGroups(ListNode* head, int k) {
  ListNode gate(0, head);                        //@ gate
  vector<ListNode*> pile;
  ListNode *end = &gate, *node = head;           //@ gate
  while (node) {
    pile.push_back(node);                        //@ pile
    node = node->next;                           //@ pile
    if ((int)pile.size() == k) {
      while (!pile.empty()) {
        end->next = pile.back();                 //@ take
        end = end->next;                         //@ take
        pile.pop_back();
      }
    }
  }
  end->next = pile.empty() ? nullptr : pile[0];  //@ rest
  return gate.next;                              //@ end
}
`,
      },
    },
    {
      id: 'in-place',
      name: 'Count ahead, then turn the group in place',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each node is visited once to count and once to turn it, so 2n steps. Eight names are enough, however large k is.',
      idea: [
        'Stand on `before`, the node ahead of the group. At the beginning that is a gate in front of the belt. Go k steps ahead. If you fall off the end, the rest is too short and you are done.',
        'Otherwise you know the `last` node of the group and the `rest` behind it. Turn the arrows of the group one after the other. Let the first one lead to `rest` right away, then the end of the group is hooked in already.',
        'Now `before` has to lead to `last`. The old first node is the back end of the group, so it is the new `before`.',
      ],
      right: 'At the start of each round everything up to `before` is final, and behind it the belt is as it was given. Counting changes nothing, so a rest that is too short stays untouched. A round puts a full group in its final order and hooks it in at both ends, so the same holds again k nodes further on.',
      use: 'When k can be large, or memory is short. It is the same turning of arrows as for a whole list, only with care taken at the two seams.',
      views: { belt: { type: 'list', label: 'the belt, G is the gate' } },
      *steps({ head, k }) {
        const n = head.length + 1, cells = ['G', ...head], next = chain(n), done = []
        const draw = (at, say, places, tone = {}) => ({ at, say, belt: { cells, next, at: places, tone: { good: done, ...tone } } })
        const name = (i) => (i ? cells[i] : 'the gate')
        let before = 0
        yield draw('gate', 'Is there a full group ahead? Only then its arrows may be turned. To count and to hook it in, stand on the node before it, at first a gate G.', { before }, { now: [0] })
        for (;;) {
          const group = []
          for (let at = next[before]; at !== null && group.length < k; at = next[at]) group.push(at)
          if (group.length < k) {
            yield draw('short', group.length ? `Go ${k} steps ahead from ${name(before)}. The belt is over after ${group.length} ${group.length === 1 ? 'step' : 'steps'}, so ${names(group.map((i) => cells[i]))} ${group.length === 1 ? 'stays' : 'stay'}.` : `Behind ${name(before)} is nothing any more. All groups are done.`, { before }, { kept: group })
            break
          }
          const tail = group[0], last = group.at(-1), rest = next[last]
          yield draw('count', `Go ${k} ${k === 1 ? 'step' : 'steps'} ahead from ${name(before)}: ${names(group.map((i) => cells[i]))}. The group is full, ${rest === null ? 'nothing comes behind it' : `behind it comes ${cells[rest]}`}.`, { before, last, rest }, { now: group })
          let turned = rest
          for (const node of group) {
            const old = turned
            next[node] = turned
            turned = node
            yield draw('turn', node === tail ? `${cells[node]} will be the end of the group. ${old === null ? 'Nothing comes behind it.' : `Its arrow leads to the rest at once, to ${cells[old]}.`}` : `Turn the arrow of ${cells[node]}. It leads back to ${cells[old]}.`, { before, turned: node, rest }, { now: group, pair: [node] })
          }
          next[before] = last
          done.push(...group)
          yield draw('hook', `Hook the group in: ${name(before)} leads to ${cells[last]}. The next group begins behind ${cells[tail]}.`, { before: tail, rest })
          before = tail
        }
        const after = ['G', ...grouped(head, k)]
        yield { at: 'end', say: n > 1 ? `Laid out along the arrows, the belt begins with ${after[1]}. Return the node behind the gate.` : 'Behind the gate is nothing. Return the empty list.', belt: { cells: after, next: chain(n), tone: { gone: [0], good: from(1, n) }, at: { answer: n > 1 ? 1 : null } } }
        return after.slice(1)
      },
      code: {
        python: `
def reverse_groups(head, k):
    gate = ListNode(0, head)                 #@ gate
    before = gate                            #@ gate
    while True:
        last = before
        for _ in range(k):
            last = last.next                 #@ count short
            if not last:                     #@ short
                return gate.next             #@ end
        tail, rest = before.next, last.next  #@ count
        node, turned = tail, rest
        while node is not rest:
            after = node.next                #@ turn
            node.next = turned               #@ turn
            node, turned = after, node       #@ turn
        before.next = last                   #@ hook
        before = tail                        #@ hook
`,
        js: `
function reverseGroups(head, k) {
  const gate = new ListNode(0, head);            //@ gate
  let before = gate;                             //@ gate
  while (true) {
    let last = before;
    for (let i = 0; i < k; i++) {
      last = last.next;                          //@ count short
      if (!last) return gate.next;               //@ short end
    }
    const tail = before.next, rest = last.next;  //@ count
    let node = tail, turned = rest;
    while (node !== rest) {
      const after = node.next;                   //@ turn
      node.next = turned;                        //@ turn
      turned = node;                             //@ turn
      node = after;
    }
    before.next = last;                          //@ hook
    before = tail;                               //@ hook
  }
}
`,
        java: `
class Solution {
  static ListNode reverseGroups(ListNode head, int k) {
    ListNode gate = new ListNode(0, head);            //@ gate
    ListNode before = gate;                           //@ gate
    while (true) {
      ListNode last = before;
      for (int i = 0; i < k; i++) {
        last = last.next;                             //@ count short
        if (last == null) return gate.next;           //@ short end
      }
      ListNode tail = before.next, rest = last.next;  //@ count
      ListNode node = tail, turned = rest;
      while (node != rest) {
        ListNode after = node.next;                   //@ turn
        node.next = turned;                           //@ turn
        turned = node;                                //@ turn
        node = after;
      }
      before.next = last;                             //@ hook
      before = tail;                                  //@ hook
    }
  }
}
`,
        cpp: `
ListNode* reverseGroups(ListNode* head, int k) {
  ListNode gate(0, head);                               //@ gate
  ListNode* before = &gate;                             //@ gate
  while (true) {
    ListNode* last = before;
    for (int i = 0; i < k; i++) {
      last = last->next;                                //@ count short
      if (!last) return gate.next;                      //@ short end
    }
    ListNode *tail = before->next, *rest = last->next;  //@ count
    ListNode *node = tail, *turned = rest;
    while (node != rest) {
      ListNode* after = node->next;                     //@ turn
      node->next = turned;                              //@ turn
      turned = node;                                    //@ turn
      node = after;
    }
    before->next = last;                                //@ hook
    before = tail;                                      //@ hook
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns the rest around as well',
      js: `
function reverseGroups(head, k) {
  const values = [], result = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  for (let i = 0; i < values.length; i += k) result.push(...values.slice(i, i + k).reverse());
  return result.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
    {
      name: 'Does not hook a turned group in at its front',
      js: `
function reverseGroups(head, k) {
  let answer = null, first = head;
  while (true) {
    let last = first;
    for (let i = 1; i < k && last; i++) last = last.next;
    if (!last) return answer || head;
    const rest = last.next;
    let node = first, turned = rest;
    while (node !== rest) {
      const after = node.next;
      node.next = turned;
      turned = node;
      node = after;
    }
    if (!answer) answer = last;
    first = rest;
  }
}
`,
    },
    {
      name: 'Leaves out a full group that ends with the list',
      js: `
function reverseGroups(head, k) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  const result = [];
  for (let i = 0; i < values.length; i += k) {
    const group = values.slice(i, i + k);
    result.push(...(i + k < values.length ? group.reverse() : group));
  }
  return result.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
    {
      name: 'Stops after the first group',
      js: `
function reverseGroups(head, k) {
  let last = head;
  for (let i = 1; i < k && last; i++) last = last.next;
  if (!last) return head;
  const rest = last.next;
  let node = head, turned = rest;
  while (node !== rest) {
    const after = node.next;
    node.next = turned;
    turned = node;
    node = after;
  }
  return last;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning before counting', text: 'If you turn arrows while you count, you notice too late that the group is not full, and the rest stands the wrong way round. Go ahead k steps first and only look.', wrong: 'Turns the rest around as well', shows: { head: [1, 2, 3, 4, 5], k: 3 } },
    { title: 'Forgetting the seam at the front', text: 'The end of one group points to the old first node of the next one. After that one is turned, its new first node has to be hooked in, or everything between is lost.', wrong: 'Does not hook a turned group in at its front', shows: { head: [1, 2, 3, 4], k: 2 } },
    { title: 'Being off by one at the last group', text: 'A group is full when k nodes are there. It does not matter whether another one follows. Asking for a node behind the group leaves the last one unturned whenever the length is a multiple of k.', wrong: 'Leaves out a full group that ends with the list', shows: { head: [3, 1, 2], k: 3 } },
    { title: 'Turning only once', text: 'After the first group the work begins again behind it. The old first node is the place to go on from, and the loop ends only when fewer than k nodes are left.', wrong: 'Stops after the first group', shows: { head: [5, 6, 7, 8], k: 2 } },
  ],
  questions: [
    { q: 'What happens for k = 1 and k = 2?', a: 'With k = 1 each group is a single node, and turning it changes nothing. With k = 2 the task is to swap all neighbours. The same code does both.' },
    { q: 'How would I turn the rest as well?', a: 'Leave out the counting and turn up to k nodes, or until the belt ends. The seams stay the same. Read the task closely, both versions exist.' },
    { q: 'Can the groups be counted from the end of the list?', a: 'Find the length first. The rest, the length modulo k, then lies at the front. Walk over so many nodes and begin with the groups there.' },
    { q: 'Why is it O(n) although there is a loop inside a loop?', a: 'The inner loops run over one group, and no two groups share a node. So all rounds together count each node once and turn it once, no matter how large k is.' },
  ],
  related: ['reverse-a-part-of-a-linked-list', 'swap-neighbours-in-a-linked-list'],
}
