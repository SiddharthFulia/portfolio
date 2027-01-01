const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const names = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
// The groups as pairs of places: 1 node, 2 nodes, 3 nodes, and what is left at the end.
const groupsOf = (n) => { const out = []; for (let start = 0, size = 1; start < n; start += size, size++) out.push({ start, end: Math.min(start + size, n), size }); return out }
const after = (cells) => groupsOf(cells.length).flatMap(({ start, end }) => { const group = cells.slice(start, end); return group.length % 2 ? group : group.reverse() })

export default {
  rank: 9013,
  title: 'Turn round groups that grow',
  known: ['in-place reversal'],
  also: ['reverse nodes in even length groups', 'reverse even groups of a linked list'],
  level: 'medium',
  parts: { 'linked-lists': 'reverse' },
  tags: ['linked list', 'counting'],
  topics: ['linked-lists'],
  about: 'The nodes of a linked list form groups of 1, 2, 3 and so on. Turn round each group that has an even number of nodes.',

  task: [
    'A string of beads is counted off: one bead, then two, then three, and each group is one bigger than the one before. The last group gets what is left, so it can be smaller than it should be.',
    'Every group that really has an even number of beads is put back the other way round. Groups with an odd number stay as they are, and the groups keep their places.',
    'The string is a linked list that begins at `head`, and each node holds the number on a bead. Return the first node of the string afterwards.',
  ],
  call: {
    name: 'turnEvenGroups',
    takes: { head: { type: 'list', label: 'Numbers on the beads', min: 0, max: 9999, least: 1, upTo: 50000, most: 10 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [7, 3, 8, 2, 9, 4, 6, 1, 5] }, out: [7, 8, 3, 2, 9, 4, 6, 1, 5], why: 'The groups are 7, then 3 and 8, then 2, 9, 4, then 6, 1, 5. Only the second has an even number. The last one should have four beads, but three are left, and three is odd.' },
    { in: { head: [4, 9, 2, 7, 5] }, out: [4, 2, 9, 5, 7], why: 'The third group should have three beads and gets two, 7 and 5. Two is even, so it is turned.' },
    { in: { head: [8, 3] }, out: [8, 3], why: 'Both groups have one bead. Nothing is turned.' },
  ],
  limits: [
    { is: '1 to 50,000 beads', so: 'They make 316 groups, because 1 + 2 + … + 315 is 49,770. Each bead needs to be looked at only once or twice.' },
    { is: 'Numbers from 0 to 9,999', so: 'Different beads can carry the same number, so a number does not tell you where a group ends.' },
  ],
  hints: [
    'The planned size of a group is easy to know. For which group does it say nothing about the real size?',
    'Walk ahead over at most as many beads as planned and count them. Only then decide, and only then bend an arrow.',
    'A turned group has to be hooked in twice: the bead before it leads to its old last bead, and its old first bead leads to the rest. From which bead does the next group begin?',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'the string', index: false } },
    *steps({ head }) {
      const groups = groupsOf(head.length), done = after(head), ids = (list) => list.map((v) => head.indexOf(v))
      const draw = (say, cells, tone = {}, span) => ({ say, beads: { cells, ids: ids(cells), tone, span: span ? { group: span } : {} } })
      const half = [...done.slice(0, 3), ...head.slice(3)]
      yield draw('Nine beads on a string. They are counted off in groups of 1, 2, 3 and so on.', head)
      yield draw('The first group is one bead. One is odd, so it stays.', head, { now: [0] }, [0, 0])
      yield draw('The second group has two beads. Two is even, so 3 and 8 change places.', half, { kept: [0], good: [1, 2] }, [1, 2])
      yield draw('The third group has three beads, an odd number. It stays.', half, { kept: [0, 1, 2], now: [3, 4, 5] }, [3, 5])
      yield draw('The fourth should have four beads, but only three are left.', half, { kept: from(0, 6), bad: [6, 7, 8] }, [groups[3].start, 8])
      yield draw('What counts is the real number. Three is odd, so the last group stays too.', done, { good: from(0, 9) })
    },
  },
  hidden: [
    { name: 'One bead', in: { head: [5] }, breaks: 'Asking for the bead behind the first one and reading its number. There is none.' },
    { name: 'Two left where four should be', in: { head: [1, 2, 3, 4, 5, 6, 7, 8] }, breaks: 'Turning only groups that are full. Here 7 and 8 are two beads, and two is even.', catches: ['Leaves the last group alone when it is not full'] },
    { name: 'Four left where five should be', in: { head: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24] }, breaks: 'Going by the planned size of five, which is odd. The last group has four beads and is turned.', catches: ['Goes by the planned size of the last group', 'Leaves the last group alone when it is not full'] },
    { name: 'Three groups, all full', in: { head: [10, 20, 30, 40, 50, 60] }, breaks: 'Forgetting to lead the turned pair on to the rest, which drops 40, 50 and 60 from the string.', catches: ['Loses everything behind a turned group', 'Turns the odd groups as well'] },
    { name: 'Four groups, all full', in: { head: [9, 8, 7, 6, 5, 4, 3, 2, 1, 0] }, breaks: 'Going on from the wrong end of the turned pair. Then the third group begins one bead too early.', catches: ['Goes on from the wrong end of a turned group'] },
    { name: 'Equal numbers side by side', in: { head: [6, 6, 1, 1, 6, 6, 1, 6] }, breaks: 'Finding the end of a group by the number on a bead instead of by the bead itself.', catches: ['Leaves the last group alone when it is not full'] },
    { name: 'Smallest and largest number', in: { head: [0, 9999, 0, 0, 9999] }, breaks: 'Taking a bead with the number 0 for the end of the string.', catches: ['Goes by the planned size of the last group'] },
    { name: 'The last group has 120 of 141', size: 9990, make: (r, n) => ({ head: from(0, n) }), breaks: 'Going by the plan far out on the string: 140 full groups use 9,870 beads, and 120 are left of a group of 141.', catches: ['Goes by the planned size of the last group', 'Leaves the last group alone when it is not full'] },
    { name: 'Largest size, numbers by chance', size: 50000, make: 'random', breaks: 'One step of a recursion for every bead. 50,000 calls inside each other are more than most languages allow.', catches: ['Turns the odd groups as well'] },
    { name: 'Largest size, counted through', size: 50000, make: 'worst', breaks: 'Walking from the first bead again for every bead. That adds up to 1.25 billion steps.', catches: ['Loses everything behind a turned group'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ head: r.ints(n, 0, n > 10 ? 9999 : 40) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 10000) }),

  approaches: [
    {
      id: 'numbers-in-an-array',
      name: 'Turn the numbers in an array',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number is read once, changes places at most once and is written back once. The array holds a copy of all n numbers.',
      idea: [
        'Write the numbers into an array. There a group is a piece between two places, and its real size is the distance between them.',
        'Go from group to group. The end is the start plus the planned size, but never more than the length of the array. If the distance is even, turn the piece. At the end write the numbers back into the nodes, which never moved.',
      ],
      right: 'The pieces lie side by side, so each number belongs to exactly one of them. Cutting the end off at the length of the array gives the last group its real size before the question “even or odd” is asked. Writing back in the order of the nodes puts every number where its bead should lie.',
      use: 'When memory does not matter, and to check the other way against. It also works when the nodes must not be linked anew.',
      views: { values: { type: 'row', label: 'values' } },
      *steps({ head }) {
        const values = [...head], ids = from(0, head.length), n = head.length
        const draw = (at, say, tone = {}, span, vars = {}) => ({ at, say, vars, values: { cells: values, ids, tone, span: span ? { group: span } : {} } })
        yield draw('copy', n === 1 ? `There is only one number, ${values[0]}.` : `Write the ${n} numbers into an array. Now a group is a piece from one place to another.`)
        for (const { start, end, size } of groupsOf(n)) {
          const count = end - start, group = values.slice(start, end), full = count === size
          const real = full ? `The group of ${size} is ${names(group)}.` : `Planned are ${size}, but only ${names(group)} ${count === 1 ? 'is' : 'are'} left. That makes ${count}.`
          yield draw('group', `${real} ${count % 2 ? 'Odd, so it stays.' : 'Even, so it has to be turned.'}`, { kept: from(0, start), now: from(start, end) }, [start, end - 1], { size, count })
          if (count % 2) continue
          values.splice(start, count, ...group.reverse())
          ids.splice(start, count, ...ids.slice(start, end).reverse())
          yield draw(['turn'], `Turned, the piece reads ${names(group)}.`, { kept: from(0, start), good: from(start, end) }, [start, end - 1], { size, count })
        }
        yield draw('write', `Write the numbers back into the nodes, from the first to the last. The string begins with ${values[0]}.`, { good: from(0, n) })
        return values
      },
      code: {
        python: `
def turn_even_groups(head):
    values, node = [], head
    while node:
        values.append(node.value)                #@ copy
        node = node.next                         #@ copy
    start, size = 0, 1
    while start < len(values):
        end = min(start + size, len(values))     #@ group
        if (end - start) % 2 == 0:               #@ group
            values[start:end] = values[start:end][::-1]  #@ turn
        start, size = end, size + 1
    node = head
    for value in values:
        node.value = value                       #@ write
        node = node.next                         #@ write
    return head                                  #@ write
`,
        js: `
function turnEvenGroups(head) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);  //@ copy
  let start = 0, size = 1;
  while (start < values.length) {
    const end = Math.min(start + size, values.length);                    //@ group
    if ((end - start) % 2 === 0) {                                        //@ group
      for (let i = start, j = end - 1; i < j; i++, j--) {                 //@ turn
        const value = values[i];                                          //@ turn
        values[i] = values[j];                                            //@ turn
        values[j] = value;                                                //@ turn
      }
    }
    start = end;
    size++;
  }
  let node = head;
  for (const value of values) {
    node.value = value;                                                   //@ write
    node = node.next;                                                     //@ write
  }
  return head;                                                            //@ write
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode turnEvenGroups(ListNode head) {
    List<Integer> values = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) values.add(node.value);  //@ copy
    int start = 0, size = 1;
    while (start < values.size()) {
      int end = Math.min(start + size, values.size());                    //@ group
      if ((end - start) % 2 == 0) {                                       //@ group
        Collections.reverse(values.subList(start, end));                  //@ turn
      }
      start = end;
      size++;
    }
    ListNode node = head;
    for (int value : values) {
      node.value = value;                                                 //@ write
      node = node.next;                                                   //@ write
    }
    return head;                                                          //@ write
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

ListNode* turnEvenGroups(ListNode* head) {
  vector<int> values;
  for (ListNode* node = head; node; node = node->next) values.push_back(node->value);  //@ copy
  int start = 0, size = 1, n = values.size();
  while (start < n) {
    int end = min(start + size, n);                                       //@ group
    if ((end - start) % 2 == 0) {                                         //@ group
      reverse(values.begin() + start, values.begin() + end);              //@ turn
    }
    start = end;
    size++;
  }
  ListNode* node = head;
  for (int value : values) {
    node->value = value;                                                  //@ write
    node = node->next;                                                    //@ write
  }
  return head;                                                            //@ write
}
`,
      },
    },
    {
      id: 'count-then-turn',
      name: 'Count a group, then bend its arrows',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk counts a group, and a second one turns it if it is even. So each bead is visited at most twice, and a handful of names is all the memory.',
      idea: [
        'Stand on `before`, the last bead of the group that is done. At the start this is the first bead, a group by itself that never changes.',
        'Walk ahead with `last`, up to the planned size or to the end of the string, and count. If the count is odd, `last` is the new `before`.',
        'If it is even, turn the arrows between `before` and the rest. Start with the first bead of the group and let it lead to the rest at once. Then lead `before` to `last`. The old first bead is now the end of the group, so the next one is counted from there.',
      ],
      right: 'Up to `before` everything is final, and behind it the string is still untouched. Counting bends nothing, so the real size is known in time, also for the last group. A turn changes only arrows inside the group and the two at its ends, so the rest is neither lost nor shifted, and the same holds again for the next group.',
      use: 'The answer to give when the nodes themselves should be linked anew, without a copy.',
      views: { beads: { type: 'list', label: 'the string' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n), done = [0]
        const draw = (at, say, places, tone = {}, vars = {}) => ({ at, say, vars, beads: { cells, next, at: places, tone: { kept: done, ...tone } } })
        let before = 0, size = 2
        yield draw('begin', `The first group is ${cells[0]} alone. One is odd, so the first bead stays the first. Count on from here.`, { before }, {}, { size })
        while (next[before] !== null) {
          const group = []
          for (let i = next[before]; i !== null && group.length < size; i = next[i]) group.push(i)
          const count = group.length, first = group[0], last = group.at(-1), rest = next[last], vars = { size, count }
          const real = count === size ? `${size} beads ahead: ${names(group.map((i) => cells[i]))}.` : `Planned are ${size}, the string ends after ${count}: ${names(group.map((i) => cells[i]))}.`
          if (count % 2) {
            yield draw(['count', 'skip'], `${real} ${count} is odd. Bend nothing and go on behind ${cells[last]}.`, { before, last }, { now: group }, vars)
            done.push(...group)
            before = last
          } else {
            yield draw('count', `${real} ${count} is even, so this group has to be turned.`, { before, last, rest }, { now: group }, vars)
            group.forEach((i, k) => { next[i] = k ? group[k - 1] : rest })
            yield draw('turn', `${cells[first]} will be the end of the group, so it leads to ${rest === null ? 'nothing' : `the rest, to ${cells[rest]}`}. ${count === 2 ? `${cells[last]} leads back to ${cells[first]}.` : 'All others lead back to the bead before them.'}`, { before, last, rest }, { pair: group }, vars)
            next[before] = last
            yield draw('hook', `Hook the group in: ${cells[before]} leads to ${cells[last]} now. ${rest === null ? 'Nothing comes behind it.' : `The next group is counted from ${cells[first]}.`}`, { before: first, rest }, { good: group }, vars)
            done.push(...group)
            before = first
          }
          size++
        }
        const all = after(cells)
        yield { at: 'end', say: `Laid out along the arrows, the string still begins with ${all[0]}. Return the head.`, vars: {}, beads: { cells: all, next: chain(n), at: { head: 0 }, tone: { good: from(0, n) } } }
        return all
      },
      code: {
        python: `
def turn_even_groups(head):
    before, size = head, 2                   #@ begin
    while before.next:
        last, count = before, 0              #@ count
        while count < size and last.next:    #@ count
            last = last.next                 #@ count
            count += 1                       #@ count
        if count % 2:
            before = last                    #@ skip
        else:
            first, rest = before.next, last.next
            node, turned = first, rest
            while node is not rest:
                after = node.next            #@ turn
                node.next = turned           #@ turn
                node, turned = after, node   #@ turn
            before.next = last               #@ hook
            before = first                   #@ hook
        size += 1
    return head                              #@ end
`,
        js: `
function turnEvenGroups(head) {
  let before = head, size = 2;               //@ begin
  while (before.next) {
    let last = before, count = 0;            //@ count
    while (count < size && last.next) {      //@ count
      last = last.next;                      //@ count
      count++;                               //@ count
    }
    if (count % 2) {
      before = last;                         //@ skip
    } else {
      const first = before.next, rest = last.next;
      let node = first, turned = rest;
      while (node !== rest) {
        const after = node.next;             //@ turn
        node.next = turned;                  //@ turn
        turned = node;                       //@ turn
        node = after;                        //@ turn
      }
      before.next = last;                    //@ hook
      before = first;                        //@ hook
    }
    size++;
  }
  return head;                               //@ end
}
`,
        java: `
class Solution {
  static ListNode turnEvenGroups(ListNode head) {
    ListNode before = head;                  //@ begin
    int size = 2;                            //@ begin
    while (before.next != null) {
      ListNode last = before;                //@ count
      int count = 0;                         //@ count
      while (count < size && last.next != null) {  //@ count
        last = last.next;                    //@ count
        count++;                             //@ count
      }
      if (count % 2 == 1) {
        before = last;                       //@ skip
      } else {
        ListNode first = before.next, rest = last.next;
        ListNode node = first, turned = rest;
        while (node != rest) {
          ListNode after = node.next;        //@ turn
          node.next = turned;                //@ turn
          turned = node;                     //@ turn
          node = after;                      //@ turn
        }
        before.next = last;                  //@ hook
        before = first;                      //@ hook
      }
      size++;
    }
    return head;                             //@ end
  }
}
`,
        cpp: `
ListNode* turnEvenGroups(ListNode* head) {
  ListNode* before = head;                   //@ begin
  int size = 2;                              //@ begin
  while (before->next) {
    ListNode* last = before;                 //@ count
    int count = 0;                           //@ count
    while (count < size && last->next) {     //@ count
      last = last->next;                     //@ count
      count++;                               //@ count
    }
    if (count % 2) {
      before = last;                         //@ skip
    } else {
      ListNode *first = before->next, *rest = last->next;
      ListNode *node = first, *turned = rest;
      while (node != rest) {
        ListNode* after = node->next;        //@ turn
        node->next = turned;                 //@ turn
        turned = node;                       //@ turn
        node = after;                        //@ turn
      }
      before->next = last;                   //@ hook
      before = first;                        //@ hook
    }
    size++;
  }
  return head;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes by the planned size of the last group',
      js: `
function turnEvenGroups(head) {
  const values = [], result = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  for (let start = 0, size = 1; start < values.length; start += size, size++) {
    const group = values.slice(start, start + size);
    if (size % 2 === 0) group.reverse();
    for (const value of group) result.push(value);
  }
  return result.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
    {
      name: 'Leaves the last group alone when it is not full',
      js: `
function turnEvenGroups(head) {
  const values = [], result = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  for (let start = 0, size = 1; start < values.length; start += size, size++) {
    const group = values.slice(start, start + size);
    if (group.length === size && size % 2 === 0) group.reverse();
    for (const value of group) result.push(value);
  }
  return result.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
    {
      name: 'Loses everything behind a turned group',
      js: `
function turnEvenGroups(head) {
  let before = head, size = 2;
  while (before && before.next) {
    let last = before, count = 0;
    while (count < size && last.next) {
      last = last.next;
      count++;
    }
    if (count % 2) before = last;
    else {
      const rest = last.next;
      let node = before.next, turned = null;
      while (node !== rest) {
        const after = node.next;
        node.next = turned;
        turned = node;
        node = after;
      }
      before.next = last;
      before = rest;
    }
    size++;
  }
  return head;
}
`,
    },
    {
      name: 'Goes on from the wrong end of a turned group',
      js: `
function turnEvenGroups(head) {
  let before = head, size = 2;
  while (before.next) {
    let last = before, count = 0;
    while (count < size && last.next) {
      last = last.next;
      count++;
    }
    if (count % 2 === 0) {
      const rest = last.next;
      let node = before.next, turned = rest;
      while (node !== rest) {
        const after = node.next;
        node.next = turned;
        turned = node;
        node = after;
      }
      before.next = last;
    }
    before = last;
    size++;
  }
  return head;
}
`,
    },
    {
      name: 'Turns the odd groups as well',
      js: `
function turnEvenGroups(head) {
  const values = [], result = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  for (let start = 0, size = 1; start < values.length; start += size, size++) {
    for (const value of values.slice(start, start + size).reverse()) result.push(value);
  }
  return result.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the plan for the last group', text: 'Every second group is planned with an even size, and for all full groups that is enough. The last one may have another number of beads, and then the plan says even where the truth is odd, or the other way round. Count first.', wrong: 'Goes by the planned size of the last group', shows: { head: [1, 2, 3, 4, 5] } },
    { title: 'Treating a short last group as no group', text: 'When a list is turned in blocks of a fixed size, a short rest often stays as it is. Here the rest is a group like any other, and if it has an even number of beads, it is turned.', wrong: 'Leaves the last group alone when it is not full', shows: { head: [1, 2, 3, 4, 5, 6, 7, 8] } },
    { title: 'Cutting the string at a turned group', text: 'The old first bead becomes the last of its group and has to lead on to the rest. If its arrow ends there, everything behind it is gone.', wrong: 'Loses everything behind a turned group', shows: { head: [1, 2, 3, 4] } },
    { title: 'Standing on the wrong bead afterwards', text: 'After a turn `last` is the first bead of its group, no longer the last. Who goes on from there counts beads of the old group a second time.', wrong: 'Goes on from the wrong end of a turned group', shows: { head: [1, 2, 3, 4] } },
  ],
  questions: [
    { q: 'How many groups does a list of n nodes have?', a: 'About the square root of 2n, because 1 + 2 + … + g is g · (g + 1) / 2. For 50,000 nodes that gives 316 groups, and the last one holds 230 nodes.' },
    { q: 'Can I work out the size of the last group without counting it?', a: 'Yes, if you know the length of the list. Take away 1, 2, 3 and so on until the next number is too large; what remains is the last group. Finding the length is a walk through the list as well, so nothing is saved.' },
    { q: 'Why is no extra node in front of the list needed here?', a: 'Such a node helps when the head can change. The first group is a single node and is never turned, so the head stays the same for every list.' },
    { q: 'How would I turn the odd groups instead?', a: 'Ask for an odd count in the same place. The first group changes nothing then either, because one node turned round is the same node.' },
  ],
  related: ['reverse-in-groups-of-k', 'reverse-a-part-of-a-linked-list', 'swap-neighbours-in-a-linked-list'],
}
