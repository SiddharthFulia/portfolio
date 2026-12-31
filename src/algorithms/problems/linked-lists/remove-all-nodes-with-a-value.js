const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
// Where each node leads when some are skipped. Those that are out keep their own arrow.
const around = (cells, out) => cells.map((_, i) => { let j = i + 1; if (!out.includes(i)) while (out.includes(j)) j++; return j < cells.length ? j : null })
const clips = (list) => (list.length ? list.join(', ') : 'nothing')

export default {
  rank: 726,
  title: 'Remove all nodes with a given value',
  known: ['dummy node', 'sentinel node'],
  also: ['remove linked list elements', 'delete all occurrences from a linked list', 'delete nodes with value x'],
  level: 'easy',
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'Take every node with the value x out of a linked list, also when the first ones or several in a row have to go.',

  task: [
    'Paper clips hang in a chain, each one holding the next. They come in many colours, and every colour has a number. You need all clips of colour `x` for something else.',
    'The chain is a linked list, `head` is the clip at the top, and the values are the colours. Take out every clip of colour `x` and return the first clip of what is left. The others stay in their order. If all have to go, the answer is an empty list.',
  ],
  call: {
    name: 'takeOut',
    takes: {
      head: { type: 'list', label: 'Colours of the clips', min: 1, max: 50, least: 0, upTo: 100000, most: 7 },
      x: { type: 'int', label: 'Colour to take out', min: 1, max: 50, most: 50 },
    },
    gives: 'list',
  },
  examples: [
    { in: { head: [4, 7, 4, 4, 2], x: 4 }, out: [7, 2], why: 'The first clip goes, and so do the two in a row in the middle. 7 and 2 are left.' },
    { in: { head: [5, 5, 5], x: 5 }, out: [], why: 'Every clip has the colour 5, so nothing is left.' },
    { in: { head: [6, 1, 9], x: 3 }, out: [6, 1, 9], why: 'There is no clip of colour 3. The chain stays as it is.' },
    { in: { head: [3, 3, 8, 3], x: 3 }, out: [8], why: 'Two go at the top and one at the bottom.' },
  ],
  limits: [
    { is: '0 to 100,000 clips', so: 'All of them may have to go. Starting again from the top for each one would take far too long.' },
    { is: 'Colours from 1 to 50', so: 'Clips of the same colour can hang anywhere, also side by side.' },
  ],
  hints: [
    'Which clip has to change its arrow when one is taken out: the one that goes, or the one that holds it?',
    'You have just taken one out. Is the clip that hangs there now sure to stay?',
    'Nobody holds the first clip. How can you make it one like all the others, so that it needs no rule of its own?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the chain, the top is on the left' } },
    *steps({ head: cells }) {
      const draw = (say, tone = {}, list = cells, at) => ({ say, line: { cells: list, next: chain(list.length), tone, at } })
      yield draw('Five paper clips in a chain. Each arrow leads to the clip that hangs on this one.', {}, cells, { head: 0 })
      yield draw('x = 4. All clips of colour 4 have to go, not only the first one that is found.', { bad: [0, 2, 3] })
      yield draw('One of them is the very first clip, and two hang side by side.', { bad: [0], now: [2, 3] })
      yield draw('The 7 and the 2 stay. They have to hang together again, in the same order.', { good: [1, 4], gone: [0, 2, 3] })
      yield draw('Return the first clip of the new chain, the 7. The old first one is not part of it.', { good: [0, 1] }, [7, 2], { answer: 0 })
    },
  },
  cases: [
    { name: 'No clip at all', in: { head: [], x: 7 } },
    { name: 'One clip that goes', in: { head: [9], x: 9 } },
    { name: 'One clip that stays', in: { head: [9], x: 8 } },
    { name: 'Only the last one goes', in: { head: [1, 2, 3], x: 3 } },
    { name: 'Only the first one goes', in: { head: [1, 2, 3], x: 1 } },
    { name: 'The first two go', in: { head: [5, 5, 1, 2], x: 5 } },
    { name: 'Three in a row in the middle', in: { head: [1, 6, 6, 6, 2], x: 6 } },
    { name: 'Always in turn', in: { head: [2, 1, 2, 1, 2, 1], x: 2 } },
    { name: 'Smallest and largest colour', in: { head: [50, 1, 50], x: 50 } },
    { name: '800 clips of three colours', in: { head: from(0, 800).map((i) => 1 + ((i * i) % 3)), x: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => (n > 7 ? { head: r.ints(n, 1, 50), x: r.int(1, 50) } : { head: r.ints(n, 1, 3), x: r.int(1, 3) }),
  worst: (n) => ({ head: from(0, n).map((i) => (i % 3 ? 1 : 2 + (i % 40))), x: 1 }),

  approaches: [
    {
      id: 'anew',
      name: 'Build a new chain from the ones that stay',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk along n clips. The new chain needs a node for each clip that stays.',
      idea: [
        'Do not take anything out. Walk along the chain and note the colour of each clip that may stay.',
        'Then make a new chain of these colours. No arrow of the old one is touched, so nothing can break.',
      ],
      right: 'Every clip is looked at once, and noted exactly when its colour is not x. The notes are in the order of the walk, and that is the order of the chain.',
      use: 'When somebody else still needs the old chain. Otherwise it is a waste: all nodes that stay are there already.',
      views: { line: { type: 'list', label: 'the chain' }, stay: { type: 'list', label: 'the new chain' } },
      *steps({ head: cells, x }) {
        const n = cells.length, stay = []
        const draw = (at, say, i, tone = {}, good = []) => ({ at, say, line: { cells, next: chain(n), at: { node: i }, tone }, stay: { cells: stay, next: chain(stay.length), tone: { good } } })
        yield { ...draw('start', n ? `Look at every clip once and note those whose colour is not ${x}.` : 'There is no clip, so there is nothing to note.', null), vars: { x } }
        for (let i = 0; i < n; i++) {
          if (cells[i] !== x) stay.push(cells[i])
          yield cells[i] === x ? draw('look', `This clip has the colour ${x}. It is not noted.`, i, { bad: [i] }) : draw(['look', 'note'], `${cells[i]} is not ${x}. Note it.`, i, { now: [i] }, [stay.length - 1])
        }
        yield draw('end', stay.length ? `The new chain reads ${clips(stay)}. Return its first node.` : 'Nothing was noted. Return an empty list.', null, {}, from(0, stay.length))
        return stay
      },
      code: {
        python: `
def take_out(head, x):
    stay = []                        #@ start
    while head:
        if head.value != x:          #@ look
            stay.append(head.value)  #@ note
        head = head.next
    made = None
    for value in reversed(stay):
        made = ListNode(value, made)
    return made                      #@ end
`,
        js: `
function takeOut(head, x) {
  const stay = [];                        //@ start
  for (; head; head = head.next) {
    if (head.value !== x)                 //@ look
      stay.push(head.value);              //@ note
  }
  let made = null;
  for (let i = stay.length - 1; i >= 0; i--) made = new ListNode(stay[i], made);
  return made;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode takeOut(ListNode head, int x) {
    List<Integer> stay = new ArrayList<>();  //@ start
    for (; head != null; head = head.next) {
      if (head.value != x)                   //@ look
        stay.add(head.value);                //@ note
    }
    ListNode made = null;
    for (int i = stay.size() - 1; i >= 0; i--) made = new ListNode(stay.get(i), made);
    return made;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* takeOut(ListNode* head, int x) {
  vector<int> stay;                       //@ start
  for (; head; head = head->next) {
    if (head->value != x)                 //@ look
      stay.push_back(head->value);        //@ note
  }
  ListNode* made = nullptr;
  for (int i = (int)stay.size() - 1; i >= 0; i--) made = new ListNode(stay[i], made);
  return made;                            //@ end
}
`,
      },
    },
    {
      id: 'front',
      name: 'Clear the top first, then walk along',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each clip is looked at once, either at the top or on the way down. One name to remember besides `head`.',
      idea: [
        'To take a clip out, the one that holds it has to grab the one below. So stand on a clip that stays, `at`, and look at the next one.',
        'If the next one has colour `x`, let the arrow of `at` skip it. Then stay where you are, because the clip that hangs there now may have to go too. Otherwise go on.',
        'Nobody holds the first clip, so the top needs a rule of its own: as long as the first one has colour `x`, begin one clip further down.',
      ],
      right: 'After the first part `head` is a clip that stays, or there is none. From then on all clips up to `at` are sure to stay. A step either takes out the next one or makes it the new `at`, after it was looked at. So no clip gets past without a look.',
      use: 'Short enough, and no extra node. But the question about the colour stands in two places, and forgetting one of them is the usual mistake.',
      views: { line: { type: 'list', label: 'the chain' } },
      *steps({ head: cells, x }) {
        const n = cells.length, out = []
        let head = 0, at = null
        const draw = (mark, say, tone = {}) => ({ at: mark, say, line: { cells, next: around(cells, out), at: { head: head < n ? head : null, at }, tone: { gone: out, ...tone } } })
        if (!n) yield { ...draw('look', 'There is no clip, so there is nothing to take out.'), vars: { x } }
        while (head < n && cells[head] === x) {
          out.push(head++)
          yield { ...draw('top', head < n ? `The first clip has the colour ${x}. Nobody holds it, so just begin with the next one, the ${cells[head]}.` : `The first clip has the colour ${x}, and none comes behind it.`), vars: { x } }
        }
        if (head < n) {
          at = head
          yield { ...draw('begin', `The first clip is a ${cells[head]} now, and it stays. Stand on it and look at the next one.`, { now: [at] }), vars: { x } }
          for (let i = head + 1; i < n; i++) {
            if (cells[i] === x) {
              out.push(i)
              const to = i + 1 < n ? `the ${cells[i + 1]}` : 'nothing'
              yield draw('out', `The next one is a ${x}. Skip it: the ${cells[at]} holds ${to} now. Stay here and look again.`, { now: [at] })
            } else {
              at = i
              yield draw('go', `The next one is a ${cells[i]}. It stays, so step on to it.`, { now: [at] })
            }
          }
        }
        const stay = from(0, n).filter((i) => !out.includes(i)), left = stay.map((i) => cells[i])
        yield draw('end', left.length ? `The end is reached. The chain from \`head\` on reads ${clips(left)}.` : 'No clip is left. Return an empty list.', { good: stay })
        return left
      },
      code: {
        python: `
def take_out(head, x):
    while head and head.value == x:   #@ look
        head = head.next              #@ top
    at = head                         #@ begin
    while at and at.next:
        if at.next.value == x:
            at.next = at.next.next    #@ out
        else:
            at = at.next              #@ go
    return head                       #@ end
`,
        js: `
function takeOut(head, x) {
  while (head && head.value === x)  //@ look
    head = head.next;               //@ top
  let at = head;                    //@ begin
  while (at && at.next) {
    if (at.next.value === x) {
      at.next = at.next.next;       //@ out
    } else {
      at = at.next;                 //@ go
    }
  }
  return head;                      //@ end
}
`,
        java: `
class Solution {
  static ListNode takeOut(ListNode head, int x) {
    while (head != null && head.value == x)  //@ look
      head = head.next;                      //@ top
    ListNode at = head;                      //@ begin
    while (at != null && at.next != null) {
      if (at.next.value == x) {
        at.next = at.next.next;              //@ out
      } else {
        at = at.next;                        //@ go
      }
    }
    return head;                             //@ end
  }
}
`,
        cpp: `
ListNode* takeOut(ListNode* head, int x) {
  while (head && head->value == x)  //@ look
    head = head->next;              //@ top
  ListNode* at = head;              //@ begin
  while (at && at->next) {
    if (at->next->value == x) {
      at->next = at->next->next;    //@ out
    } else {
      at = at->next;                //@ go
    }
  }
  return head;                      //@ end
}
`,
      },
    },
    {
      id: 'leader',
      name: 'Hang the chain on a clip of your own',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each clip is looked at once. One extra node, however long the chain is.',
      idea: [
        'The first clip is a special case only because nobody holds it. So hold it: put a clip of your own on top, the leader. Now every clip of the chain hangs on another one.',
        'One rule is enough from here on. Stand on `at` and look at the next clip. Skip it if it has colour `x`, and stay where you are. Otherwise step on to it.',
        'At the end the leader holds the first clip that stays. Return that one, not the leader.',
      ],
      right: 'The leader is never compared with x, so there is always a clip to stand on, even if the whole chain goes. All clips between the leader and `at` stay, and everything behind `at` has not been looked at. Each step moves this border by one clip, until nothing is behind it.',
      use: 'The one to write down. The same helper saves the special case wherever the first node of a list may change.',
      views: { line: { type: 'list', label: 'the chain, L is the leader' } },
      *steps({ head, x }) {
        const cells = ['L', ...head], n = cells.length, out = []
        let at = 0
        const name = (i) => (i ? `the ${cells[i]}` : 'the leader')
        const draw = (mark, say, tone = {}) => ({ at: mark, say, line: { cells, next: around(cells, out), at: { at }, tone: { gone: out, ...tone } } })
        yield { ...draw('leader', n > 1 ? `Put a leader L on top. Now the first clip hangs on something too, like all the others.` : 'Put a leader L on top. Nothing hangs on it.', { now: [0] }), vars: { x } }
        for (let i = 1; i < n; i++) {
          if (cells[i] === x) {
            const more = out.at(-1) === i - 1
            out.push(i)
            yield draw('out', `${more ? 'The next one is' : `Behind ${name(at)} hangs`} ${more ? 'again ' : ''}a ${x}. Skip it, so that ${name(at)} holds ${i + 1 < n ? `the ${cells[i + 1]}` : 'nothing'}. Stay here.`, { now: [at] })
          } else {
            const old = at
            at = i
            yield draw('go', `Behind ${name(old)} hangs a ${cells[i]} now. It stays, so step on to it.`, { now: [at] })
          }
        }
        const stay = from(1, n).filter((i) => !out.includes(i)), left = stay.map((i) => cells[i])
        yield draw('end', left.length ? `Nothing hangs behind ${name(at)}. Return what the leader holds: ${clips(left)}.` : 'The leader holds nothing, so the answer is an empty list.', { good: stay, gone: [0, ...out] })
        return left
      },
      code: {
        python: `
def take_out(head, x):
    leader = ListNode(0, head)      #@ leader
    at = leader                     #@ leader
    while at.next:
        if at.next.value == x:
            at.next = at.next.next  #@ out
        else:
            at = at.next            #@ go
    return leader.next              #@ end
`,
        js: `
function takeOut(head, x) {
  const leader = new ListNode(0, head);  //@ leader
  let at = leader;                       //@ leader
  while (at.next) {
    if (at.next.value === x) {
      at.next = at.next.next;            //@ out
    } else {
      at = at.next;                      //@ go
    }
  }
  return leader.next;                    //@ end
}
`,
        java: `
class Solution {
  static ListNode takeOut(ListNode head, int x) {
    ListNode leader = new ListNode(0, head);  //@ leader
    ListNode at = leader;                     //@ leader
    while (at.next != null) {
      if (at.next.value == x) {
        at.next = at.next.next;               //@ out
      } else {
        at = at.next;                         //@ go
      }
    }
    return leader.next;                       //@ end
  }
}
`,
        cpp: `
ListNode* takeOut(ListNode* head, int x) {
  ListNode leader(0, head);       //@ leader
  ListNode* at = &leader;         //@ leader
  while (at->next) {
    if (at->next->value == x) {
      at->next = at->next->next;  //@ out
    } else {
      at = at->next;              //@ go
    }
  }
  return leader.next;             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on after taking one out, so the second of two stays',
      js: `
function takeOut(head, x) {
  const leader = new ListNode(0, head);
  for (let at = leader; at && at.next; at = at.next) {
    if (at.next.value === x) at.next = at.next.next;
  }
  return leader.next;
}
`,
    },
    {
      name: 'Never looks at the first node',
      js: `
function takeOut(head, x) {
  let at = head;
  while (at && at.next) {
    if (at.next.value === x) at.next = at.next.next;
    else at = at.next;
  }
  return head;
}
`,
    },
    {
      name: 'Takes only one away at the front',
      js: `
function takeOut(head, x) {
  if (head && head.value === x) head = head.next;
  let at = head;
  while (at && at.next) {
    if (at.next.value === x) at.next = at.next.next;
    else at = at.next;
  }
  return head;
}
`,
    },
    {
      name: 'Stops after the first one it has taken out',
      js: `
function takeOut(head, x) {
  const leader = new ListNode(0, head);
  for (let at = leader; at.next; at = at.next) {
    if (at.next.value === x) { at.next = at.next.next; break; }
  }
  return leader.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stepping on after a removal', text: 'When a clip is taken out, another one moves up to its place, and nobody has looked at that one yet. Whoever steps on now stands on it without a look. With two in a row the second one stays.', wrong: 'Goes on after taking one out, so the second of two stays', shows: { head: [1, 6, 6], x: 6 } },
    { title: 'Forgetting the first node', text: 'The walk looks at the next node, so it never looks at the one it starts on. If the first node has the value x, it is still there at the end.', wrong: 'Never looks at the first node', shows: { head: [2, 5], x: 2 } },
    { title: 'Asking `if` where a loop is needed', text: 'After the first clip is gone, there is a new first one, and that may be of colour x as well. At the front the question has to be asked again and again until the answer is no.', wrong: 'Takes only one away at the front', shows: { head: [7, 7, 1], x: 7 } },
    { title: 'Being done after one', text: 'All nodes with this value have to go, not the first one only. A `break` or a `return` inside the loop ends the walk too early.', wrong: 'Stops after the first one it has taken out', shows: { head: [3, 8, 3], x: 3 } },
  ],
  questions: [
    { q: 'What is a dummy node?', a: 'A node of your own that you put in front of a list and drop at the end. It carries no value that counts. Thanks to it the first real node has one before it, like all the others, and one rule is enough for the whole list.' },
    { q: 'What happens to the nodes that were taken out?', a: 'Nothing leads to them any more. Python, JavaScript and Java clear them away by themselves. In C++ a node made with `new` stays in memory until you `delete` it, so a long-running program has to note it before the arrow skips it.' },
    { q: 'Can it be done without a leader and without a special case?', a: 'In C++ yes: walk with a pointer to the arrow itself, first to `head`, then to the `next` of a node. Whatever arrow you stand on, taking out the next node means writing this arrow anew.' },
    { q: 'Is a recursive solution shorter?', a: 'It has three lines: clean the rest of the list, then return either this node or only the rest. But it needs one open call for each node, and at 100,000 nodes most languages give up.' },
  ],
  related: ['remove-the-k-th-node-from-the-end', 'move-zeros-to-the-end'],
}
