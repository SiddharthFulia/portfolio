const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
// Where each node leads when some are skipped. Those that are out keep their own arrow.
const around = (cells, out) => cells.map((_, i) => { let j = i + 1; if (!out.includes(i)) while (out.includes(j)) j++; return j < cells.length ? j : null })
const rising = (r, n, most) => r.ints(n, 0, most).sort((a, b) => a - b)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 727,
  title: 'Remove every value that repeats',
  known: ['dummy node'],
  also: ['remove duplicates from sorted list ii', 'keep only values that occur once', 'delete all copies from a sorted linked list'],
  level: 'medium',
  tags: ['linked list', 'hash map', 'two pointers'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'From a sorted linked list take out each value that occurs more than once, with all its copies, not all but one.',

  task: [
    'Every ticket for a concert has a code of its own. Somebody has copied tickets, and now some codes were handed in more than once. Nobody can tell which of them is the real one, so all tickets with such a code are void.',
    'The codes hang in a linked list in rising order, `head` is the first one. Take out every code that occurs more than once, together with all its copies. Return the first node of what is left, or an empty list if nothing is left.',
  ],
  call: {
    name: 'onlySingles',
    takes: { head: { type: 'list', label: 'Codes in rising order', min: 0, max: 1000000, least: 0, upTo: 100000, most: 7 } },
    gives: 'list',
    valid: ({ head }) => (head.some((v, i) => i && v < head[i - 1]) ? 'Codes in rising order: each one has to be as large as the one before, or larger.' : undefined),
  },
  examples: [
    { in: { head: [2, 2, 5, 8, 8] }, out: [5], why: 'The codes 2 and 8 were handed in twice, so both tickets of each are void. Only 5 is there once.' },
    { in: { head: [1, 4, 4, 4, 6, 9] }, out: [1, 6, 9], why: 'All three tickets with the code 4 go. The others stay in their order.' },
    { in: { head: [3, 3, 7, 7] }, out: [], why: 'Two runs side by side. No ticket is left.' },
    { in: { head: [10, 20, 30] }, out: [10, 20, 30], why: 'Every code is there only once, so nothing changes.' },
  ],
  limits: [
    { is: '0 to 100,000 tickets', so: 'Counting each code with a walk of its own would take up to 10 billion looks.' },
    { is: 'Codes from 0 to 1,000,000', so: 'The first and the last code may be copied too, so `head` can be a node that goes.' },
  ],
  hints: [
    'You stand in front of a code that you see for the first time. What do you have to know before you may keep it?',
    'The list is sorted. Where can the copies of a code be, if there are any?',
    'Keep one arrow on the last ticket that is sure to stay. When may it move on, and what does it do when it meets a run of equal codes?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the codes in rising order' } },
    *steps({ head: cells }) {
      const draw = (say, tone = {}, list = cells, at) => ({ say, line: { cells: list, next: chain(list.length), tone, at } })
      yield draw('Five tickets hang in a chain, sorted by their codes.', {}, cells, { head: 0 })
      yield draw('The code 2 is there twice and the code 8 too. So these are copies.', { bad: [0, 1, 3, 4] })
      yield draw('Keeping one ticket of each code would be wrong here: nobody knows which one is real.', { bad: [0, 2] }, [2, 5, 8])
      yield draw('All tickets with a repeated code go. The code 5 is there only once and stays.', { gone: [0, 1, 3, 4], good: [2] })
      yield draw('Return the first node of what is left, here the 5.', { good: [0] }, [5], { answer: 0 })
    },
  },
  cases: [
    { name: 'No ticket', in: { head: [] } },
    { name: 'One ticket', in: { head: [7] } },
    { name: 'All with the same code', in: { head: [5, 5, 5, 5, 5] } },
    { name: 'Copies only at the front', in: { head: [1, 1, 2, 3] } },
    { name: 'Copies only at the end', in: { head: [1, 2, 3, 3] } },
    { name: 'Two runs side by side, then a single one', in: { head: [2, 2, 6, 6, 9] } },
    { name: 'Runs and single ones in turn', in: { head: [1, 2, 2, 3, 4, 4, 5] } },
    { name: 'Three, then three', in: { head: [4, 4, 4, 5, 5, 5, 6] } },
    { name: 'Smallest and largest code', in: { head: [0, 1000000, 1000000] } },
    { name: '700 tickets', in: { head: from(0, 700).map((i) => i - (i % 7 < 3 ? i % 7 : 0)) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => ({ head: n > 7 ? rising(r, n, Math.min(1000000, 2 * n)) : rising(r, n, 6) }),
  worst: (n) => ({ head: from(0, n).map((i) => i - (i % 5 === 1 ? 1 : 0)) }),

  approaches: [
    {
      id: 'count',
      name: 'Count every code first',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over n nodes. The map holds one entry for each different code.',
      idea: [
        'Walk along the list and count in a map how often each code occurs. After that you know for every ticket whether it may stay.',
        'On a second walk take out all tickets whose code was counted more than once. The first ticket may go too, so put a leader in front, a node of your own that is dropped at the end.',
      ],
      right: 'After the first walk the count of each code is complete, so the second walk decides every ticket with full knowledge. A ticket stays exactly when its code was counted once, as the task asks.',
      use: 'When the list is not sorted: this way does not need the order at all. For a sorted list the map is not necessary.',
      views: { line: { type: 'list', label: 'the codes, L is the leader' }, count: { type: 'map', label: 'how often' } },
      *steps({ head }) {
        const cells = ['L', ...head], n = cells.length, count = new Map(), out = []
        let last = 0
        const draw = (at, say, places, tone = {}, mark = {}) => ({ at, say, line: { cells, next: around(cells, out), at: places, tone: { gone: out, ...tone } }, count: { pairs: count, tone: mark } })
        if (n === 1) yield draw('leader', 'There is no ticket. The map stays empty, and nothing hangs behind the leader.', { last })
        for (let i = 1; i < n; i++) {
          count.set(cells[i], (count.get(cells[i]) ?? 0) + 1)
          yield draw('count', `Count the ${cells[i]}: it was there ${times(count.get(cells[i]))} so far.`, { node: i }, { now: [i] }, { now: [cells[i]] })
        }
        if (n > 1) yield draw('leader', 'All codes are counted. Start again at the leader, and look at the ticket behind `last` each time.', { last })
        for (let i = 1; i < n; i++) {
          const many = count.get(cells[i])
          if (many > 1) { out.push(i); yield draw('out', `${cells[i]} was there ${times(many)}. Skip this ticket.`, { last }, {}, { bad: [cells[i]] }) } else { last = i; yield draw('stay', `${cells[i]} was there once. It stays, and \`last\` steps on to it.`, { last }, { good: [i] }, { good: [cells[i]] }) }
        }
        const stay = from(1, n).filter((i) => !out.includes(i)), left = stay.map((i) => cells[i])
        yield draw('end', left.length ? `Behind the leader hangs what is left: ${left.join(', ')}.` : 'Nothing is left behind the leader. Return an empty list.', {}, { good: stay })
        return left
      },
      code: {
        python: `
def only_singles(head):
    count = {}
    node = head
    while node:
        count[node.value] = count.get(node.value, 0) + 1  #@ count
        node = node.next
    leader = ListNode(0, head)
    last = leader                                         #@ leader
    while last.next:
        if count[last.next.value] > 1:
            last.next = last.next.next                    #@ out
        else:
            last = last.next                              #@ stay
    return leader.next                                    #@ end
`,
        js: `
function onlySingles(head) {
  const count = new Map();
  for (let node = head; node; node = node.next) {
    count.set(node.value, (count.get(node.value) ?? 0) + 1);  //@ count
  }
  const leader = new ListNode(0, head);
  let last = leader;                                          //@ leader
  while (last.next) {
    if (count.get(last.next.value) > 1) {
      last.next = last.next.next;                             //@ out
    } else {
      last = last.next;                                       //@ stay
    }
  }
  return leader.next;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode onlySingles(ListNode head) {
    Map<Integer, Integer> count = new HashMap<>();
    for (ListNode node = head; node != null; node = node.next) {
      count.merge(node.value, 1, Integer::sum);  //@ count
    }
    ListNode leader = new ListNode(0, head);
    ListNode last = leader;                      //@ leader
    while (last.next != null) {
      if (count.get(last.next.value) > 1) {
        last.next = last.next.next;              //@ out
      } else {
        last = last.next;                        //@ stay
      }
    }
    return leader.next;                          //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

ListNode* onlySingles(ListNode* head) {
  unordered_map<int, int> count;
  for (ListNode* node = head; node; node = node->next) {
    count[node->value]++;                          //@ count
  }
  ListNode leader(0, head);
  ListNode* last = &leader;                        //@ leader
  while (last->next) {
    if (count[last->next->value] > 1) {
      last->next = last->next->next;               //@ out
    } else {
      last = last->next;                           //@ stay
    }
  }
  return leader.next;                              //@ end
}
`,
      },
    },
    {
      id: 'neighbours',
      name: 'Look at the neighbour on both sides',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with two comparisons for each node. Only the code before and the last ticket that stays are remembered.',
      idea: [
        'In a sorted list equal codes hang side by side. So a code that differs from both its neighbours is there only once.',
        'Walk along and compare each code with the one before and the one behind. Remember the code before as a number, because its node may be out of the list by now.',
        'Hang each ticket that stays behind the last one that stays. At the end cut the arrow of the very last one: it may still lead to a copy.',
      ],
      right: 'If a code occurs again anywhere, sorting has put all its copies next to each other, and so at least one neighbour of every copy has the same code. If no neighbour has it, there is no copy. So two looks decide each ticket for good.',
      use: 'When every node should be judged on its own, without an inner loop. The same look to both sides finds single values in a sorted array.',
      views: { line: { type: 'list', label: 'the codes, L is the leader' } },
      *steps({ head }) {
        const cells = ['L', ...head], n = cells.length, next = chain(n), out = [], stay = []
        let last = 0
        const draw = (at, say, places, tone = {}, vars = {}) => ({ at, say, vars, line: { cells, next, at: places, tone: { gone: out, good: stay, ...tone } } })
        if (n === 1) yield draw('cut', 'There is no ticket. The leader leads nowhere.', { last })
        for (let i = 1; i < n; i++) {
          const left = i > 1 && cells[i - 1] === cells[i], right = i + 1 < n && cells[i + 1] === cells[i], before = i > 1 ? cells[i - 1] : -1
          const same = [...(left ? [i - 1] : []), ...(right ? [i + 1] : [])]
          if (same.length) {
            yield draw('look', `${cells[i]} has the same code ${left && right ? 'on both sides' : left ? 'before it' : 'behind it'}. It is a copy and goes.`, { last, node: i }, { bad: [i, ...same] }, { before })
            out.push(i)
          } else {
            next[last] = i
            stay.push(i)
            const text = i === 1 ? 'Nothing is before it' : `Before it is ${cells[i - 1]}`, rest = i + 1 < n ? `behind it ${cells[i + 1]}` : 'nothing behind it'
            yield draw(['look', 'stay'], `${text}, ${rest}. So ${cells[i]} is alone. Hang it behind ${last ? `the ${cells[last]}` : 'the leader'}.`, { last, node: i }, { good: [...stay] }, { before })
            last = i
          }
        }
        const stray = next[last]
        next[last] = null
        if (n > 1) yield draw('cut', stray === null ? `The walk is done. Behind ${last ? `the ${cells[last]}` : 'the leader'} comes nothing, as it should be.` : `The walk is done. The arrow of ${last ? `the ${cells[last]}` : 'the leader'} still led to a copy. Cut it.`, { last }, last ? { now: [last] } : {})
        const answer = stay.map((i) => cells[i])
        yield draw('end', answer.length ? `Behind the leader hangs ${answer.join(', ')}. Return it.` : 'Nothing hangs behind the leader. Return an empty list.', {})
        return answer
      },
      code: {
        python: `
def only_singles(head):
    leader = ListNode(0)
    last, before, node = leader, -1, head
    while node:
        after = node.next
        code = node.value
        if code != before and not (after and after.value == code):  #@ look
            last.next = node                                        #@ stay
            last = node
        before, node = code, after
    last.next = None                                                #@ cut
    return leader.next                                              #@ end
`,
        js: `
function onlySingles(head) {
  const leader = new ListNode(0);
  let last = leader, before = -1;
  for (let node = head; node; node = node.next) {
    const code = node.value, after = node.next;
    if (code !== before && !(after && after.value === code)) {  //@ look
      last.next = node;                                         //@ stay
      last = node;
    }
    before = code;
  }
  last.next = null;                                             //@ cut
  return leader.next;                                           //@ end
}
`,
        java: `
class Solution {
  static ListNode onlySingles(ListNode head) {
    ListNode leader = new ListNode(0), last = leader;
    int before = -1;
    for (ListNode node = head; node != null; node = node.next) {
      int code = node.value;
      ListNode after = node.next;
      if (code != before && !(after != null && after.value == code)) {  //@ look
        last.next = node;                                               //@ stay
        last = node;
      }
      before = code;
    }
    last.next = null;                                                   //@ cut
    return leader.next;                                                 //@ end
  }
}
`,
        cpp: `
ListNode* onlySingles(ListNode* head) {
  ListNode leader(0);
  ListNode* last = &leader;
  int before = -1;
  for (ListNode* node = head; node; node = node->next) {
    int code = node->value;
    ListNode* after = node->next;
    if (code != before && !(after && after->value == code)) {  //@ look
      last->next = node;                                       //@ stay
      last = node;
    }
    before = code;
  }
  last->next = nullptr;                                        //@ cut
  return leader.next;                                          //@ end
}
`,
      },
    },
    {
      id: 'runs',
      name: 'Skip each run of equal codes in one go',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every node is passed once by `end`. For each run one arrow is changed, however long the run is.',
      idea: [
        'Let `last` stand on the last ticket that is sure to stay, at the beginning on a leader in front of the list. Behind it begins a run: one code with all its copies.',
        'Send `end` ahead to the last ticket of this run. If the run has only one ticket, that one is sure to stay, and `last` steps on to it.',
        'If it has more, the arrow of `last` skips the whole run, the first one included. `last` itself does not move, because the next run has not been looked at yet.',
      ],
      right: 'In a sorted list all copies of a code form one run, so the end of the run shows how many there are. `last` steps on to a ticket only when its run is over after one, and it never leaves the tickets that stay. So everything up to `last` is right at every moment, and everything behind it is still untouched.',
      use: 'The one to remember: no map, one walk, and an arrow that waits until it is sure. If one of each should stay, the skip begins one ticket later.',
      views: { line: { type: 'list', label: 'the codes, L is the leader' } },
      *steps({ head }) {
        const cells = ['L', ...head], n = cells.length, out = []
        let last = 0, i = 1
        const name = () => (last ? `the ${cells[last]}` : 'the leader')
        const draw = (at, say, places = {}, tone = {}) => ({ at, say, line: { cells, next: around(cells, out), at: { last, ...places }, tone: { gone: out, ...tone } } })
        yield draw('leader', n > 1 ? 'Put a leader in front. `last` always stands on a node that is sure to stay, and the leader is.' : 'There is no ticket. Only the leader is there.', {}, { good: [0] })
        while (i < n) {
          let end = i
          while (end + 1 < n && cells[end + 1] === cells[i]) end++
          if (end === i) {
            const old = name()
            last = i
            yield draw(['look', 'alone'], `Behind ${old} comes ${cells[i]}, and ${i + 1 < n ? `then ${cells[i + 1]}` : 'then nothing'}. The run has one ticket, so \`last\` steps on to it.`, {}, { good: [i] })
          } else {
            yield draw('run', `Behind ${name()} begins a run of ${cells[i]}. Send \`end\` to its last ticket. It has ${end - i + 1} tickets.`, { end }, { bad: from(i, end + 1) })
            out.push(...from(i, end + 1))
            yield draw('skip', `Skip the whole run: ${name()} leads ${end + 1 < n ? `to the ${cells[end + 1]}` : 'nowhere'} now. \`last\` waits, ${end + 1 < n ? 'nobody knows yet if that one is alone' : 'the list is over'}.`)
          }
          i = end + 1
        }
        const stay = from(1, n).filter((j) => !out.includes(j)), left = stay.map((j) => cells[j])
        yield draw('end', left.length ? `Nothing is behind \`last\`. Return what the leader leads to: ${left.join(', ')}.` : 'The leader leads nowhere, so the answer is an empty list.', {}, { good: stay })
        return left
      },
      code: {
        python: `
def only_singles(head):
    leader = ListNode(0, head)                              #@ leader
    last = leader                                           #@ leader
    while last.next:
        first = end = last.next                             #@ look
        while end.next and end.next.value == first.value:   #@ run
            end = end.next                                  #@ run
        if end is first:
            last = first                                    #@ alone
        else:
            last.next = end.next                            #@ skip
    return leader.next                                      #@ end
`,
        js: `
function onlySingles(head) {
  const leader = new ListNode(0, head);                           //@ leader
  let last = leader;                                              //@ leader
  while (last.next) {
    const first = last.next;                                      //@ look
    let end = first;
    while (end.next && end.next.value === first.value)            //@ run
      end = end.next;                                             //@ run
    if (end === first) {
      last = first;                                               //@ alone
    } else {
      last.next = end.next;                                       //@ skip
    }
  }
  return leader.next;                                             //@ end
}
`,
        java: `
class Solution {
  static ListNode onlySingles(ListNode head) {
    ListNode leader = new ListNode(0, head);                      //@ leader
    ListNode last = leader;                                       //@ leader
    while (last.next != null) {
      ListNode first = last.next;                                 //@ look
      ListNode end = first;
      while (end.next != null && end.next.value == first.value)   //@ run
        end = end.next;                                           //@ run
      if (end == first) {
        last = first;                                             //@ alone
      } else {
        last.next = end.next;                                     //@ skip
      }
    }
    return leader.next;                                           //@ end
  }
}
`,
        cpp: `
ListNode* onlySingles(ListNode* head) {
  ListNode leader(0, head);                                //@ leader
  ListNode* last = &leader;                                //@ leader
  while (last->next) {
    ListNode* first = last->next;                          //@ look
    ListNode* end = first;
    while (end->next && end->next->value == first->value)  //@ run
      end = end->next;                                     //@ run
    if (end == first) {
      last = first;                                        //@ alone
    } else {
      last->next = end->next;                              //@ skip
    }
  }
  return leader.next;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps one ticket of each repeated code',
      js: `
function onlySingles(head) {
  for (let node = head; node; node = node.next) {
    while (node.next && node.next.value === node.value) node.next = node.next.next;
  }
  return head;
}
`,
    },
    {
      name: 'Takes copies out in pairs, so a third one stays',
      js: `
function onlySingles(head) {
  const leader = new ListNode(0, head);
  let last = leader;
  while (last.next && last.next.next) {
    if (last.next.value === last.next.next.value) last.next = last.next.next.next;
    else last = last.next;
  }
  return leader.next;
}
`,
    },
    {
      name: 'Steps on after a run without a look at the next one',
      js: `
function onlySingles(head) {
  const leader = new ListNode(0, head);
  let last = leader;
  while (last && last.next) {
    let end = last.next;
    while (end.next && end.next.value === last.next.value) end = end.next;
    if (end !== last.next) last.next = end.next;
    last = last.next;
  }
  return leader.next;
}
`,
    },
    {
      name: 'Begins at the first node and never judges it',
      js: `
function onlySingles(head) {
  let last = head;
  while (last && last.next) {
    let end = last.next;
    while (end.next && end.next.value === last.next.value) end = end.next;
    if (end === last.next && end.value !== last.value) last = end;
    else last.next = end.next;
  }
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving one of each', text: 'That is another task: there each value has to stay once. Here a repeated code must vanish altogether. So the arrow has to skip the run from its first ticket on, and for this it must stand in front of the run.', wrong: 'Keeps one ticket of each repeated code', shows: { head: [4, 4, 9] } },
    { title: 'Comparing in pairs only', text: 'With three equal codes a pair goes and the third one is left over. It has no equal neighbour any more and looks as if it had always been alone. Go to the end of the run before anything is taken out.', wrong: 'Takes copies out in pairs, so a third one stays', shows: { head: [1, 1, 1] } },
    { title: 'Moving `last` after a skip', text: 'After a run was skipped, `last` leads to a node that nobody has checked. If you step on to it right away and a run begins there, its first ticket stays.', wrong: 'Steps on after a run without a look at the next one', shows: { head: [2, 2, 6, 6] } },
    { title: 'Treating the first node as safe', text: 'Without a node in front of it the first ticket can never be skipped. But its code may be copied as well, and then `head` is one of those that have to go.', wrong: 'Begins at the first node and never judges it', shows: { head: [3, 3, 5] } },
  ],
  questions: [
    { q: 'What if the list is not sorted?', a: 'Then equal codes may hang far apart, and a look at the neighbours says nothing. Count all codes in a map first, or sort the list and lose the old order.' },
    { q: 'Why does `last` not move when something is skipped?', a: 'Because its promise is that it stands on a node that stays. The node behind the skipped run is a new one, and it may be the beginning of the next run. It is checked in the next round.' },
    { q: 'How do I keep one ticket of each code instead?', a: 'Let the arrow of the first ticket of a run lead behind the run. No leader is needed then, because the very first node always stays.' },
    { q: 'There are two loops inside each other. Why is it not n²?', a: 'The inner loop goes on from where the outer one stands, and the outer one goes on from where the inner one stopped. Together they pass every node only a few times.' },
  ],
  related: ['remove-repeats-from-a-sorted-list', 'remove-all-nodes-with-a-value'],
}
