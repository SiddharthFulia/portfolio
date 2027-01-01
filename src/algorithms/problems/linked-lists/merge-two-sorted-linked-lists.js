const upTo = (n) => Array.from({ length: n }, (_, i) => i)
// A long list goes on in a second line, back from right to left.
function snake(values) {
  const n = values.length, fold = Math.min(n, Math.max(4, Math.ceil(n / 2)))
  const order = [...upTo(fold), ...upTo(n - fold).map((k) => n - 1 - k)], spot = (i) => order.indexOf(i)
  return { cells: order.map((i) => values[i]), next: order.map((i) => (i + 1 < n ? spot(i + 1) : null)), row: order.map((i) => (i < fold ? 0 : 1)) }
}
const rises = (list) => list.every((x, i) => !i || list[i - 1] <= x)

export default {
  rank: 21,
  title: 'Merge two sorted linked lists',
  known: ['merge step of merge sort', 'dummy node'],
  also: ['merge two sorted lists', 'join sorted linked lists', 'zip two ordered chains'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['linked list', 'two pointers', 'recursion', 'sorting'],
  topics: ['linked-lists', 'sorting'],
  about: 'Join two linked lists that are in order to a single one in order, by moving their arrows.',

  task: [
    'You get the first nodes `a` and `b` of two linked lists. In both the values never get smaller from one node to the next.',
    'Join them to one list that holds all nodes of both and is in order as well, and return its first node. Equal values all stay. One list or both may be empty.',
  ],
  call: {
    name: 'mergeLists',
    takes: {
      a: { type: 'list', label: 'First list, in order', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 5 },
      b: { type: 'list', label: 'Second list, in order', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 5 },
    },
    gives: 'list',
    valid: ({ a, b }) => (!rises(a) ? 'First list: the values must not get smaller.' : !rises(b) ? 'Second list: the values must not get smaller.' : undefined),
  },
  examples: [
    { in: { a: [2, 5, 9], b: [3, 5, 6, 12] }, out: [2, 3, 5, 5, 6, 9, 12], why: 'Both nodes with a 5 are in the answer. Behind the 9 only the 12 of the second list is left.' },
    { in: { a: [7, 8], b: [1, 4] }, out: [1, 4, 7, 8], why: 'The second list comes first as a whole.' },
    { in: { a: [], b: [3] }, out: [3], why: 'With one list empty, the other one is the answer.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes in each list', so: 'Together 200,000 nodes. Looking for the place of each node from the front could take 10 billion steps.' },
    { is: 'Values between -1,000,000 and 1,000,000', so: 'Both lists are in order already. An answer that sorts again does not make use of it.' },
  ],
  hints: [
    'Which nodes can possibly be the very first of the answer? There are only two.',
    'When the first node is chosen and taken away, what is left are again two lists in order.',
    'Keep the last node of the joined list at hand, and let its arrow point at the smaller of the two heads. What do you do when one list is used up?',
  ],
  asks: {
    views: { lists: { type: 'list', label: 'a above, b below' }, answer: { type: 'row', label: 'the joined list', index: false } },
    *steps({ a, b }) {
      const all = [2, 3, 5, 5, 6, 9, 12], cells = [...a, ...b]
      const look = { cells, next: [1, 2, null, 4, 5, 6, null], row: [0, 0, 0, 1, 1, 1, 1] }
      const draw = (say, n, tone = {}, mark = {}) => ({ say, lists: { ...look, tone }, answer: { cells: all.slice(0, n), tone: mark } })
      yield draw('Two linked lists. In each of them the values rise from left to right.', 0)
      yield draw('Together they are to become one list, again in order. It begins with the 2 of the first list.', 1, { good: [0] }, { good: [0] })
      yield draw('Then come the 3 of the second list and the 5 of the first.', 3, { good: [0, 1, 3] }, { good: [0, 1, 2] })
      yield draw('The second 5 stays too. A list in which it is missing would be wrong.', 4, { good: [0, 1, 3, 4] }, { good: [0, 1, 2, 3] })
      yield draw('All seven nodes are in the answer: 2, 3, 5, 5, 6, 9, 12.', 7, { good: upTo(7) }, { good: upTo(7) })
    },
  },
  cases: [
    { name: 'Both lists empty', in: { a: [], b: [] } },
    { name: 'Second list empty', in: { a: [1, 2, 3], b: [] } },
    { name: 'One node each', in: { a: [2], b: [1] } },
    { name: 'All values equal', in: { a: [4, 4], b: [4, 4, 4] } },
    { name: 'One value between all others', in: { a: [1, 9], b: [5] } },
    { name: 'All of a before all of b', in: { a: [1, 2, 3], b: [4, 5] } },
    { name: 'Smallest and largest values', in: { a: [-1000000, 1000000], b: [-1000000, 0, 1000000] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const some = (k) => r.ints(k, n ? -n : 0, n ?? 15).sort((x, y) => x - y)
    return { a: some(n ?? r.int(0, 5)), b: some(n ?? r.int(0, 5)) }
  },
  worst: (n) => ({ a: Array.from({ length: n }, (_, i) => 2 * i), b: Array.from({ length: n }, (_, i) => 2 * i + 1) }),

  approaches: [
    {
      id: 'sort',
      name: 'Collect all values and sort them',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)',
      cost: 'n and m are the lengths of the lists. Collecting and building are one walk each, only the sorting can take more than that.',
      idea: [
        'Walk along both lists and write every value into one array. Sort the array.',
        'Then build a new linked list from it, value by value. The old nodes stay as they were.',
      ],
      right: 'Every value of both lists gets into the array exactly once, so none is lost and none is doubled. Sorting brings them into order, and the new list repeats that order.',
      use: 'When you need the values in an array anyway, or when there are many lists that are not in order themselves.',
      views: { lists: { type: 'list', label: 'a above, b below' }, values: { type: 'row', label: 'values' }, joined: { type: 'list', label: 'the new list' } },
      *steps({ a, b }) {
        const cells = [...a, ...b], look = { cells, next: cells.map((_, i) => (i === a.length - 1 || i === cells.length - 1 ? null : i + 1)), row: cells.map((_, i) => (i < a.length ? 0 : 1)) }
        const count = (list, name) => (list.length ? `Write the ${list.length === 1 ? 'value' : `${list.length} values`} of ${name} into the array: ${list.join(', ')}.` : `The list ${name} is empty and adds nothing.`)
        yield { at: 'collect', say: count(a, 'a'), lists: { ...look, tone: { now: upTo(a.length) } }, values: { cells: a, tone: { now: upTo(a.length) } } }
        yield { at: 'collect', say: count(b, 'b'), lists: { ...look, tone: { now: upTo(b.length).map((i) => a.length + i) } }, values: { cells, tone: { now: upTo(b.length).map((i) => a.length + i) } } }
        const values = [...cells].sort((x, y) => x - y)
        yield { at: 'sort', say: 'Sort the array. This would also work if the lists were not in order.', lists: { ...look, tone: {} }, values: { cells: values, tone: { good: upTo(values.length) } } }
        const joined = snake(values)
        yield { at: 'build', say: values.length ? `Take the values from the back, beginning with ${values.at(-1)}. Make a new node for each and put it in front of the nodes made before.` : 'There is no value, so there is no node to make.', joined: { ...joined, tone: { good: upTo(values.length) } } }
        yield { at: 'end', say: 'Return the first of the new nodes. The old lists are as they were.', joined: { ...joined, tone: { good: values.length ? [0] : [] } } }
        return values
      },
      code: {
        python: `
def merge_lists(a, b):
    values = []
    for node in (a, b):
        while node:
            values.append(node.value)  #@ collect
            node = node.next           #@ collect
    values.sort()                      #@ sort
    head = None
    for x in reversed(values):         #@ build
        head = ListNode(x, head)       #@ build
    return head                        #@ end
`,
        js: `
function mergeLists(a, b) {
  const values = [];
  for (let node of [a, b]) {
    for (; node; node = node.next) values.push(node.value);  //@ collect
  }
  values.sort((x, y) => x - y);                              //@ sort
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {             //@ build
    head = new ListNode(values[i], head);                    //@ build
  }
  return head;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode mergeLists(ListNode a, ListNode b) {
    List<Integer> values = new ArrayList<>();
    for (ListNode node = a; node != null; node = node.next) values.add(node.value);  //@ collect
    for (ListNode node = b; node != null; node = node.next) values.add(node.value);  //@ collect
    Collections.sort(values);                                                        //@ sort
    ListNode head = null;
    for (int i = values.size() - 1; i >= 0; i--) {                                   //@ build
      head = new ListNode(values.get(i), head);                                      //@ build
    }
    return head;                                                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

ListNode* mergeLists(ListNode* a, ListNode* b) {
  vector<int> values;
  for (ListNode* node : {a, b}) {
    for (; node; node = node->next) values.push_back(node->value);  //@ collect
  }
  sort(values.begin(), values.end());                               //@ sort
  ListNode* head = nullptr;
  for (int i = (int)values.size() - 1; i >= 0; i--) {               //@ build
    head = new ListNode(values[i], head);                           //@ build
  }
  return head;                                                      //@ end
}
`,
      },
    },
    {
      id: 'recursion',
      name: 'Smaller head first, the rest is the same task',
      time: 'O(n + m)', space: 'O(n + m)', growth: false,
      cost: 'Each call settles one node. All calls stay open until one list is used up, up to n + m of them.',
      idea: [
        'Compare the two heads. The smaller one is the first node of the answer.',
        'What has to follow it is the merge of everything that is left, and that is the same question with one node less. When a list is empty, the other one is the answer as it stands.',
      ],
      right: 'The smallest value of all is one of the two heads, because each list begins with its smallest. So the first node is right. The call for the rest gets two lists in order and with fewer nodes, and returns them joined. Its values are not smaller than the first node, so the whole is in order.',
      use: 'To see why the method is right, or for short lists. Two lists of 1,000 nodes are too much for it in Python, where only about 1,000 calls may be open.',
      views: { lists: { type: 'list', label: 'a above, b below' }, calls: { type: 'stack', label: 'waiting for their next node' } },
      *steps({ a, b }) {
        const cells = [...a, ...b], end = cells.length, n = a.length
        const next = cells.map((_, i) => (i === n - 1 || i === end - 1 ? null : i + 1)), row = cells.map((_, i) => (i < n ? 0 : 1)), waiting = []
        let i = 0, j = n
        const draw = (at, say, tone = {}) => ({ at, say, lists: { cells, next, row, at: { a: i < n ? i : null, b: j < end ? j : null }, tone }, calls: { cells: waiting.map((k) => cells[k]) } })
        while (i < n && j < end) {
          const first = cells[i] <= cells[j], node = first ? i : j
          const say = cells[i] === cells[j] ? `Both heads are ${cells[i]}. Take the one of a.` : `${cells[node]} is smaller than ${cells[first ? j : i]}, so it comes first.`
          waiting.push(node)
          if (first) i++; else j++
          yield draw(first ? 'take' : 'take-b', `${say} It waits for what follows.`, { kept: waiting.slice(0, -1), now: [node] })
        }
        const left = i < n ? upTo(n - i).map((k) => i + k) : upTo(end - j).map((k) => j + k)
        yield draw('rest', left.length ? `${i < n ? 'b' : 'a'} is empty. What is left of ${i < n ? 'a' : 'b'} stays as it is: ${left.map((k) => cells[k]).join(', ')}.` : 'Both lists are empty, so nothing has to be joined.', { kept: waiting, good: left })
        const done = [...left]
        while (waiting.length) {
          const node = waiting.pop()
          next[node] = done[0]
          yield draw(node < n ? 'join' : 'join-b', `The arrow of ${cells[node]} goes to ${cells[done[0]]}, the first node of what came back.`, { kept: waiting, good: [node, ...done] })
          done.unshift(node)
        }
        return done.map((k) => cells[k])
      },
      code: {
        python: `
def merge_lists(a, b):
    if not a or not b:                   #@ rest
        return a or b                    #@ rest
    if a.value <= b.value:               #@ take take-b
        a.next = merge_lists(a.next, b)  #@ take join
        return a                         #@ join
    b.next = merge_lists(a, b.next)      #@ take-b join-b
    return b                             #@ join-b
`,
        js: `
function mergeLists(a, b) {
  if (!a || !b) return a || b;       //@ rest
  if (a.value <= b.value) {          //@ take take-b
    a.next = mergeLists(a.next, b);  //@ take join
    return a;                        //@ join
  }
  b.next = mergeLists(a, b.next);    //@ take-b join-b
  return b;                          //@ join-b
}
`,
        java: `
class Solution {
  static ListNode mergeLists(ListNode a, ListNode b) {
    if (a == null) return b;           //@ rest
    if (b == null) return a;           //@ rest
    if (a.value <= b.value) {          //@ take take-b
      a.next = mergeLists(a.next, b);  //@ take join
      return a;                        //@ join
    }
    b.next = mergeLists(a, b.next);    //@ take-b join-b
    return b;                          //@ join-b
  }
}
`,
        cpp: `
ListNode* mergeLists(ListNode* a, ListNode* b) {
  if (!a || !b) return a ? a : b;      //@ rest
  if (a->value <= b->value) {          //@ take take-b
    a->next = mergeLists(a->next, b);  //@ take join
    return a;                          //@ join
  }
  b->next = mergeLists(a, b->next);    //@ take-b join-b
  return b;                            //@ join-b
}
`,
      },
    },
    {
      id: 'heads',
      name: 'Hang on the smaller head, again and again',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'Each round moves one node with a single comparison. The rest of the longer list is hung on in one go.',
      idea: [
        'Begin with a helper node in front of everything, so that there is always a last node to hang something on. Compare the heads of both lists, let the arrow of the last node point at the smaller one, and go on by one in that list.',
        'When one list is used up, hang on all that is left of the other. The answer begins behind the helper node.',
      ],
      right: 'The smaller of the two heads is the smallest value not yet joined, because everything behind a head is at least as large. So the joined list grows in order, with no value left out before it. What remains at the end is in order itself and not smaller than anything joined so far.',
      use: 'The standard way, at any length and without new nodes for the values. It is also the core of sorting a linked list by halves.',
      views: { lists: { type: 'list', label: 'helper node and a above, b below' } },
      *steps({ a, b }) {
        const cells = ['·', ...a, ...b], end = cells.length, n = a.length + 1
        const next = cells.map((_, i) => (i === 0 || i === n - 1 || i === end - 1 ? null : i + 1)), row = cells.map((_, i) => (i < n ? 0 : 1)), done = []
        let i = 1, j = n, last = 0
        const draw = (at, say, tone = {}, tail = last) => ({ at, say, lists: { cells, next, row, at: { last: tail, a: i < n ? i : null, b: j < end ? j : null }, tone: { good: done, ...tone } } })
        yield draw('begin', 'The helper node stands in front. It holds no value and is the last node of an empty list.')
        while (i < n && j < end) {
          const first = cells[i] <= cells[j], node = first ? i : j, other = first ? j : i
          const why = cells[i] === cells[j] ? `Both heads are ${cells[i]}, take the one of a.` : `${cells[node]} is smaller than ${cells[other]}.`
          const behind = last ? `behind ${cells[last]}` : 'behind the helper node'
          next[last] = node; last = node; done.push(node)
          if (first) i++; else j++
          yield draw(first ? 'from-a' : 'from-b', `${why} Hang it on ${behind} and go on in ${first ? 'a' : 'b'}.`, { now: [node] })
        }
        const left = i < n ? upTo(n - i).map((k) => i + k) : upTo(end - j).map((k) => j + k)
        if (left.length) next[last] = left[0]
        done.push(...left)
        yield draw('rest', left.length ? `${i < n ? 'b' : 'a'} is used up. ${left.length === 1 ? `Only ${cells[left[0]]} is left` : `Of ${i < n ? 'a' : 'b'} there are ${left.length} nodes left`}: one arrow hangs on all that remains.` : 'Both lists are empty, so nothing is hung on.', {}, null)
        yield draw('end', left.length ? `The answer begins behind the helper node, with ${cells[next[0]]}.` : 'Behind the helper node stands nothing. The answer is empty.', {}, null)
        return done.map((k) => cells[k])
      },
      code: {
        python: `
def merge_lists(a, b):
    helper = last = ListNode(0)       #@ begin
    while a and b:
        if a.value <= b.value:
            last.next, a = a, a.next  #@ from-a
        else:
            last.next, b = b, b.next  #@ from-b
        last = last.next              #@ from-a from-b
    last.next = a or b                #@ rest
    return helper.next                #@ end
`,
        js: `
function mergeLists(a, b) {
  const helper = new ListNode(0);  //@ begin
  let last = helper;               //@ begin
  while (a && b) {
    if (a.value <= b.value) {
      last.next = a;               //@ from-a
      a = a.next;                  //@ from-a
    } else {
      last.next = b;               //@ from-b
      b = b.next;                  //@ from-b
    }
    last = last.next;              //@ from-a from-b
  }
  last.next = a || b;              //@ rest
  return helper.next;              //@ end
}
`,
        java: `
class Solution {
  static ListNode mergeLists(ListNode a, ListNode b) {
    ListNode helper = new ListNode(0), last = helper;  //@ begin
    while (a != null && b != null) {
      if (a.value <= b.value) {
        last.next = a;                                 //@ from-a
        a = a.next;                                    //@ from-a
      } else {
        last.next = b;                                 //@ from-b
        b = b.next;                                    //@ from-b
      }
      last = last.next;                                //@ from-a from-b
    }
    last.next = a != null ? a : b;                     //@ rest
    return helper.next;                                //@ end
  }
}
`,
        cpp: `
ListNode* mergeLists(ListNode* a, ListNode* b) {
  ListNode helper(0), *last = &helper;  //@ begin
  while (a && b) {
    if (a->value <= b->value) {
      last->next = a;                   //@ from-a
      a = a->next;                      //@ from-a
    } else {
      last->next = b;                   //@ from-b
      b = b->next;                      //@ from-b
    }
    last = last->next;                  //@ from-a from-b
  }
  last->next = a ? a : b;               //@ rest
  return helper.next;                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets what is left of the longer list',
      js: `
function mergeLists(a, b) {
  const helper = new ListNode(0);
  let last = helper;
  while (a && b) {
    if (a.value <= b.value) { last.next = new ListNode(a.value); a = a.next; }
    else { last.next = new ListNode(b.value); b = b.next; }
    last = last.next;
  }
  return helper.next;
}
`,
    },
    {
      name: 'Takes from both lists in turn without comparing',
      js: `
function mergeLists(a, b) {
  const helper = new ListNode(0);
  let last = helper;
  while (a && b) {
    const [p, q] = a.value <= b.value ? [a, b] : [b, a];
    a = a.next;
    b = b.next;
    last.next = p;
    p.next = q;
    last = q;
  }
  last.next = a || b;
  return helper.next;
}
`,
    },
    {
      name: 'Keeps only one of two equal values',
      js: `
function mergeLists(a, b) {
  const helper = new ListNode(0);
  let last = helper;
  while (a && b) {
    if (a.value === b.value) b = b.next;
    else if (a.value < b.value) { last = last.next = a; a = a.next; }
    else { last = last.next = b; b = b.next; }
  }
  last.next = a || b;
  return helper.next;
}
`,
    },
    {
      name: 'Reads the first values before checking for an empty list',
      js: `
function mergeLists(a, b) {
  const head = a.value <= b.value ? a : b;
  let last = null;
  while (a && b) {
    const small = a.value <= b.value ? a : b;
    if (small === a) a = a.next; else b = b.next;
    if (last) last.next = small;
    last = small;
  }
  last.next = a || b;
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when one list is used up', text: 'The other list still has nodes, and they belong to the end of the answer. No loop is needed for them: they hang together already, so one arrow is enough.', wrong: 'Forgets what is left of the longer list', shows: { a: [1], b: [2, 3] } },
    { title: 'Going on in both lists at once', text: 'In a round only one node is used up. The other head stays where it is and is compared again, maybe many times.', wrong: 'Takes from both lists in turn without comparing', shows: { a: [1, 2], b: [5, 6] } },
    { title: 'Dropping equal values', text: 'If both heads are equal, take one of them and leave the other for the next round. The answer has as many nodes as both lists together.', wrong: 'Keeps only one of two equal values', shows: { a: [3], b: [3] } },
    { title: 'Working without a helper node', text: 'Then the first node needs a treatment of its own, and an empty list makes it fail. With the helper node the first one is hung on like all others.', wrong: 'Reads the first values before checking for an empty list', shows: { a: [], b: [1] } },
  ],
  questions: [
    { q: 'What is the helper node for?', a: 'It gives the first node somebody to hang on. Without it you would have to ask in each round whether the joined list is still empty. At the end you return the node behind it and forget the helper.' },
    { q: 'Why take from the first list when both are equal?', a: 'For the values it makes no difference. But if the nodes carry more than the value, equal ones keep their order this way, those of the first list first. Sorting that does this is called stable.' },
    { q: 'How do I merge more than two lists?', a: 'Merge them in pairs, then the results in pairs, until one is left. Or keep the heads of all lists in a heap and take out the smallest each time. Both take O(n log k) for n nodes in k lists.' },
    { q: 'Are the old lists still there afterwards?', a: 'Not as they were. Their nodes are the same, but the arrows lead to and fro between them. If you still need the old lists, make new nodes.' },
    { q: 'Can this be used to sort a linked list?', a: 'Yes. Cut it in the middle, sort both halves in the same way and merge them. This is merge sort, and for linked lists it needs no second array.' },
  ],
  related: ['reverse-a-linked-list'],
}
