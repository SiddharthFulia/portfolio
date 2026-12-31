const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const swapped = (cells) => cells.map((x, i) => (i % 2 ? cells[i - 1] : cells[i + 1] ?? x))
const on = (i, n) => (i < n ? i : null)

export default {
  rank: 244,
  title: 'Swap neighbours in a linked list',
  known: ['dummy node'],
  also: ['swap nodes in pairs', 'pairwise swap of a linked list', 'exchange adjacent nodes'],
  level: 'medium',
  tags: ['linked list', 'recursion'],
  topics: ['linked-lists'],
  about: 'Let the first and second node of a linked list change places, the third and fourth, and so on to the end.',

  task: [
    'Dancers stand in a long line, each with a number on the back. When the music changes, the first and the second change places, then the third and the fourth, and so on down the line. If somebody is left over at the end, that person stays.',
    'The line is a linked list and `head` is its first node. Return the first node of the new line. Move the nodes by bending their arrows. The numbers stay with the dancers.',
  ],
  call: {
    name: 'swapNeighbours',
    takes: { head: { type: 'list', label: 'Linked list', min: 0, max: 1000, least: 0, upTo: 100000, most: 7 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [7, 2, 9, 4, 6] }, out: [2, 7, 4, 9, 6], why: '7 and 2 change places, 9 and 4 do too. The 6 has no partner and stays at the end.' },
    { in: { head: [12, 35] }, out: [35, 12], why: 'One pair, and the 35 leads the line now.' },
    { in: { head: [5, 5, 3, 8] }, out: [5, 5, 8, 3], why: 'The two with a 5 change places as well, one just cannot see it.' },
    { in: { head: [] }, out: [], why: 'Nobody is in the line.' },
  ],
  limits: [
    { is: '0 to 100,000 dancers', so: 'That is up to 50,000 pairs. A recursion, a function that calls itself, would need one open call for each pair. That is too deep in most languages.' },
    { is: 'Numbers from 0 to 1,000', so: 'Numbers may repeat, so they do not tell two nodes apart.' },
  ],
  hints: [
    'Take one pair in the middle of the line. How many arrows have to be bent so that the two change places?',
    'Besides the two arrows of the pair there is a third one that led to its first node. Which node does it belong to?',
    'Stand on the node before the pair and swap the two behind you. Where do you have to stand for the next pair?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the line' } },
    *steps({ head: cells }) {
      const after = swapped(cells), draw = (say, list, tone = {}, at) => ({ say, line: { cells: list, next: chain(5), tone, at } })
      yield draw('Five dancers in a line. The arrows say who stands behind whom.', cells, {}, { head: 0 })
      yield draw('Two and two belong together, counted from the front: 7 with 2 and 9 with 4.', cells, { now: [0, 1], pair: [2, 3] })
      yield draw('In each pair the two change places. The 2 is in front of the 7 now, the 4 in front of the 9.', after, { now: [0, 1], pair: [2, 3] })
      yield draw('2 and 9 are neighbours too, but they are no pair. Nobody swaps twice.', cells, { bad: [1, 2] })
      yield draw('The 6 has no partner and stays where it is.', after, { kept: [0, 1, 2, 3], good: [4] })
      yield draw('Return the node that is first now, the 2. Along the arrows it reads 2, 7, 4, 9, 6.', after, { good: from(0, 5) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'One dancer', in: { head: [4] } },
    { name: 'Three dancers', in: { head: [1, 2, 3] } },
    { name: 'Two pairs', in: { head: [1, 2, 3, 4] } },
    { name: 'Three pairs', in: { head: [1, 2, 3, 4, 5, 6] } },
    { name: 'Seven dancers', in: { head: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'All numbers equal', in: { head: [8, 8, 8, 8] } },
    { name: 'Smallest and largest number', in: { head: [1000, 0, 0, 1000] } },
    { name: '801 dancers', in: { head: from(0, 801) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 7)) => ({ head: r.ints(n, 0, n > 7 ? 1000 : 40) }),
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000) }),

  approaches: [
    {
      id: 'array',
      name: 'Lay the nodes into an array and link them anew',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks over n nodes: collect them, swap n / 2 pairs, set n arrows. The array holds all nodes.',
      idea: [
        'In a list you see only the node in front of you. In an array you can reach every place. So collect the nodes themselves in an array, not their numbers.',
        'Swap the places 0 and 1, then 2 and 3, and so on. At the end go through the array and let each node point to the one that lies behind it now.',
      ],
      right: 'The array says who comes after whom. The swaps bring it into the wanted order, and the last walk gives every node a new arrow by that order. No old arrow is left over, so it does not matter in which way they pointed before.',
      use: 'As a first solution for any task in which nodes change their order. It needs memory for n nodes, and in return nothing can get lost on the way.',
      views: { nodes: { type: 'row', label: 'nodes in the array' }, line: { type: 'list', label: 'the line' } },
      *steps({ head: cells }) {
        const n = cells.length, nodes = [...cells], done = []
        const draw = (at, say, tone = {}, more) => ({ at, say, nodes: { cells: nodes, tone }, ...more })
        yield draw(n ? ['collect', 'put'] : 'collect', n ? `Collect ${n === 1 ? 'the only node' : `all ${n} nodes`} in an array. There you can swap two places without thinking of the arrows. These stay as they are for now.` : 'There is no node, so the array stays empty.', { now: from(0, n) }, { line: { cells, next: chain(n) } })
        for (let i = 0; i + 1 < n; i += 2) {
          [nodes[i], nodes[i + 1]] = [nodes[i + 1], nodes[i]]
          done.push(i, i + 1)
          yield draw(['pairs', 'swap'], `Swap the places ${i} and ${i + 1}: first comes ${nodes[i]} now, then ${nodes[i + 1]}.`, { good: done, now: [i, i + 1] })
        }
        if (n % 2) yield draw('pairs', `Place ${n - 1} has no partner behind it. The ${nodes[n - 1]} stays.`, { good: done, now: [n - 1] })
        if (n > 1) yield draw('link', `Now bend all arrows by the order in the array, from ${nodes[0]} to ${nodes[1]} and so on.`, { good: from(0, n) }, { line: { cells: nodes, next: chain(n), tone: { good: from(0, n) } } })
        yield draw('end', n ? `The first node of the new line is the one at place 0, the ${nodes[0]}.` : 'The new line is empty too.', { good: n ? [0] : [] }, { line: { cells: nodes, next: chain(n), tone: { good: n ? [0] : [] } } })
        return nodes
      },
      code: {
        python: `
def swap_neighbours(head):
    nodes = []
    while head:                                                   #@ collect
        nodes.append(head)                                        #@ put
        head = head.next                                          #@ put
    for i in range(0, len(nodes) - 1, 2):                         #@ pairs
        nodes[i], nodes[i + 1] = nodes[i + 1], nodes[i]           #@ swap
    for i, node in enumerate(nodes):
        node.next = nodes[i + 1] if i + 1 < len(nodes) else None  #@ link
    return nodes[0] if nodes else None                            #@ end
`,
        js: `
function swapNeighbours(head) {
  const nodes = [];
  for (let node = head; node; node = node.next) nodes.push(node);  //@ collect put
  for (let i = 0; i + 1 < nodes.length; i += 2) {                  //@ pairs
    [nodes[i], nodes[i + 1]] = [nodes[i + 1], nodes[i]];           //@ swap
  }
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].next = i + 1 < nodes.length ? nodes[i + 1] : null;    //@ link
  }
  return nodes.length ? nodes[0] : null;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode swapNeighbours(ListNode head) {
    List<ListNode> nodes = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) nodes.add(node);  //@ collect put
    for (int i = 0; i + 1 < nodes.size(); i += 2) {                              //@ pairs
      Collections.swap(nodes, i, i + 1);                                         //@ swap
    }
    for (int i = 0; i < nodes.size(); i++) {
      nodes.get(i).next = i + 1 < nodes.size() ? nodes.get(i + 1) : null;        //@ link
    }
    return nodes.isEmpty() ? null : nodes.get(0);                                //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

ListNode* swapNeighbours(ListNode* head) {
  vector<ListNode*> nodes;
  for (ListNode* node = head; node; node = node->next) nodes.push_back(node);  //@ collect put
  for (size_t i = 0; i + 1 < nodes.size(); i += 2) {                           //@ pairs
    swap(nodes[i], nodes[i + 1]);                                              //@ swap
  }
  for (size_t i = 0; i < nodes.size(); i++) {
    nodes[i]->next = i + 1 < nodes.size() ? nodes[i + 1] : nullptr;            //@ link
  }
  return nodes.empty() ? nullptr : nodes[0];                                   //@ end
}
`,
      },
    },
    {
      id: 'recursion',
      name: 'Swap one pair and hand on the rest',
      time: 'O(n)', space: 'O(n)',
      cost: 'One call for every pair. All n / 2 calls are open when the end of the line is reached.',
      idea: [
        'Look only at the first two. Everything behind them is a shorter line with the same task, so let the same function do it.',
        'What comes back is the first node of the finished rest. Hang it behind the old first node of the pair, and hang that one behind its partner. The partner leads the line now, so return it.',
      ],
      right: 'A line of one or no dancer is finished as it is. For a longer one the call returns the rest in the right order. The pair in front of it is put together from two arrows: partner to first, first to rest. So the longer line is right whenever the shorter one is.',
      use: 'When the line is short and you want few lines of code. There is no node before the pair to think about, because the call above sets that arrow.',
      views: { line: { type: 'list', label: 'the line' }, calls: { type: 'stack', label: 'pairs that wait' } },
      *steps({ head: cells }) {
        const n = cells.length, next = chain(n), open = [], done = []
        const draw = (at, say, tone = {}, places) => ({ at, say, line: { cells, next, at: places, tone: { kept: open.flatMap((i) => [i, i + 1]), good: done, ...tone } }, calls: { cells: open.map((i) => `${cells[i]} ${cells[i + 1]}`) } })
        let i = 0
        for (; i + 1 < n; i += 2) {
          open.push(i)
          yield draw('deeper', i ? `The pair ${cells[i]} and ${cells[i + 1]} waits too, until everybody behind it is done.` : `${cells[0]} will stand at the back of its pair. What comes behind it then? The finished rest. So this pair waits until the rest is done.`, { now: [i, i + 1] }, { head: i })
        }
        let rest = i < n ? i : null
        if (i < n) done.push(i)
        yield draw('last', i < n ? `The ${cells[i]} is alone. A line of one is finished, so return it as it is.` : 'Nobody is left. An empty line is finished.', {}, { rest })
        while (open.length) {
          const first = open.pop(), second = first + 1
          next[first] = rest
          yield draw('hang', rest === null ? `Back at the pair ${cells[first]} and ${cells[second]}: nothing comes behind it, so ${cells[first]} is the end of the line.` : `Back at the pair ${cells[first]} and ${cells[second]}: hang the finished rest, from ${cells[rest]} on, behind ${cells[first]}.`, { now: [first, second] }, { head: first, rest })
          next[second] = first
          done.push(first, second)
          rest = second
          yield draw('turn', `The arrow of ${cells[second]} leads to ${cells[first]}. So this part of the line begins with ${cells[second]}.`, { now: [first, second] }, { rest })
        }
        return swapped(cells)
      },
      code: {
        python: `
def swap_neighbours(head):
    if not head or not head.next:        #@ last
        return head                      #@ last
    second = head.next
    rest = swap_neighbours(second.next)  #@ deeper
    head.next = rest                     #@ hang
    second.next = head                   #@ turn
    return second                        #@ turn
`,
        js: `
function swapNeighbours(head) {
  if (!head || !head.next) return head;      //@ last
  const second = head.next;
  const rest = swapNeighbours(second.next);  //@ deeper
  head.next = rest;                          //@ hang
  second.next = head;                        //@ turn
  return second;                             //@ turn
}
`,
        java: `
class Solution {
  static ListNode swapNeighbours(ListNode head) {
    if (head == null || head.next == null) return head;  //@ last
    ListNode second = head.next;
    ListNode rest = swapNeighbours(second.next);         //@ deeper
    head.next = rest;                                    //@ hang
    second.next = head;                                  //@ turn
    return second;                                       //@ turn
  }
}
`,
        cpp: `
ListNode* swapNeighbours(ListNode* head) {
  if (!head || !head->next) return head;          //@ last
  ListNode* second = head->next;
  ListNode* rest = swapNeighbours(second->next);  //@ deeper
  head->next = rest;                              //@ hang
  second->next = head;                            //@ turn
  return second;                                  //@ turn
}
`,
      },
    },
    {
      id: 'walk',
      name: 'Walk along and stand before each pair',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three arrows for each of the n / 2 pairs, and three names to remember.',
      idea: [
        'To swap two nodes you have to bend three arrows: both of the pair, and the one that leads to the pair. The third belongs to the node before. So always stand there.',
        'For the first pair there is no such node. Put a leader in front of the line, a node of your own that is dropped at the end.',
        'When a pair is done, its old first node stands at the back of it. That is exactly the place before the next pair.',
      ],
      right: 'Before each round everything up to `before` is in its final order, and behind it the line is untouched. The three new arrows go from `before` to `two`, from `two` to `one` and from `one` to the rest. So the line stays in one piece, and two more nodes are in order. When fewer than two are left behind `before`, nothing remains to be done.',
      use: 'The one for long lists. Leaving out one of the three arrows is the usual mistake, so draw them once by hand.',
      views: { line: { type: 'list', label: 'the line, L is the leader' } },
      *steps({ head }) {
        const n = head.length + 1, cells = ['L', ...head], next = chain(n), done = []
        const draw = (at, say, places, tone = {}) => ({ at, say, line: { cells, next, at: places, tone: { kept: done, ...tone } } })
        const name = (i) => (i ? cells[i] : 'the leader')
        let before = 0
        yield draw('leader', `${n > 1 ? `Whoever leads to a pair has to lead to its other node afterwards. So always stand before the pair. For ${cells[1]} that is a leader L, put in front.` : 'Put a leader L in front of the line.'}`, { before }, { now: [0] })
        while (next[before] !== null && next[next[before]] !== null) {
          const one = next[before], two = next[one], rest = next[two]
          yield draw('look', `Behind ${name(before)} stand ${cells[one]} and ${cells[two]}. These two change places.`, { before, one, two }, { now: [one, two] })
          next[one] = rest
          yield draw('rest', rest === null ? `Nobody comes behind the pair, so the arrow of ${cells[one]} leads nowhere now.` : `First the arrow of ${cells[one]}: it skips ${cells[two]} and leads to ${cells[rest]}, so that the rest stays reachable.`, { before, one, two }, { now: [one, two] })
          next[two] = one; next[before] = two
          yield draw('turn', `Then ${cells[two]} leads to ${cells[one]}, and ${name(before)} leads to ${cells[two]}.`, { before, one, two }, { good: [one, two] })
          done.push(one, two)
          before = one
          yield draw('move', `Along the arrows ${cells[one]} is the last one of the pair. Stand there for the next pair.`, { before })
        }
        const left = next[before], after = ['L', ...swapped(head)]
        yield draw('stop', left === null ? `Behind ${name(before)} is nobody any more.` : `Behind ${name(before)} is only ${cells[left]}. One alone has nobody to swap with.`, { before }, { now: [left].filter((i) => i !== null) })
        yield { at: 'end', say: after.length > 1 ? `Laid out along the arrows, the line begins with ${after[1]}. Drop the leader and return this node.` : 'Without the leader the line is empty.', line: { cells: after, next: chain(n), tone: { gone: [0], good: from(1, n) }, at: { answer: on(1, n) } } }
        return after.slice(1)
      },
      code: {
        python: `
def swap_neighbours(head):
    leader = ListNode(0, head)               #@ leader
    before = leader                          #@ leader
    while before.next and before.next.next:  #@ look stop
        one = before.next                    #@ look
        two = one.next                       #@ look
        one.next = two.next                  #@ rest
        two.next = one                       #@ turn
        before.next = two                    #@ turn
        before = one                         #@ move
    return leader.next                       #@ end
`,
        js: `
function swapNeighbours(head) {
  const leader = new ListNode(0, head);      //@ leader
  let before = leader;                       //@ leader
  while (before.next && before.next.next) {  //@ look stop
    const one = before.next;                 //@ look
    const two = one.next;                    //@ look
    one.next = two.next;                     //@ rest
    two.next = one;                          //@ turn
    before.next = two;                       //@ turn
    before = one;                            //@ move
  }
  return leader.next;                        //@ end
}
`,
        java: `
class Solution {
  static ListNode swapNeighbours(ListNode head) {
    ListNode leader = new ListNode(0, head);                   //@ leader
    ListNode before = leader;                                  //@ leader
    while (before.next != null && before.next.next != null) {  //@ look stop
      ListNode one = before.next;                              //@ look
      ListNode two = one.next;                                 //@ look
      one.next = two.next;                                     //@ rest
      two.next = one;                                          //@ turn
      before.next = two;                                       //@ turn
      before = one;                                            //@ move
    }
    return leader.next;                                        //@ end
  }
}
`,
        cpp: `
ListNode* swapNeighbours(ListNode* head) {
  ListNode leader(0, head);                     //@ leader
  ListNode* before = &leader;                   //@ leader
  while (before->next && before->next->next) {  //@ look stop
    ListNode* one = before->next;               //@ look
    ListNode* two = one->next;                  //@ look
    one->next = two->next;                      //@ rest
    two->next = one;                            //@ turn
    before->next = two;                         //@ turn
    before = one;                               //@ move
  }
  return leader.next;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Bends only the arrows inside the pairs',
      js: `
function swapNeighbours(head) {
  if (!head || !head.next) return head;
  const answer = head.next;
  let one = head;
  while (one && one.next) {
    const two = one.next, rest = two.next;
    two.next = one;
    one.next = rest;
    one = rest;
  }
  return answer;
}
`,
    },
    {
      name: 'Returns the old first node',
      js: `
function swapNeighbours(head) {
  const leader = new ListNode(0, head);
  let before = leader;
  while (before.next && before.next.next) {
    const one = before.next, two = one.next;
    one.next = two.next;
    two.next = one;
    before.next = two;
    before = one;
  }
  return head;
}
`,
    },
    {
      name: 'Moves on by one node, so that the first one travels to the end',
      js: `
function swapNeighbours(head) {
  const leader = new ListNode(0, head);
  let before = leader;
  while (before.next && before.next.next) {
    const one = before.next, two = one.next;
    one.next = two.next;
    two.next = one;
    before.next = two;
    before = two;
  }
  return leader.next;
}
`,
    },
    {
      name: 'Loses the last node when the number is odd',
      js: `
function swapNeighbours(head) {
  if (!head || !head.next) return head;
  const answer = head.next;
  let one = head, last = null;
  while (one && one.next) {
    const two = one.next, rest = two.next;
    two.next = one;
    one.next = null;
    if (last) last.next = two;
    last = one;
    one = rest;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the arrow that leads to the pair', text: 'After a swap, the last node of the pair before still points to the old first node. So the new first one is reachable from nowhere, and the line loses a node with every further pair.', wrong: 'Bends only the arrows inside the pairs', shows: { head: [1, 2, 3, 4] } },
    { title: 'Returning `head`', text: 'After the first swap `head` is the second node. Whoever starts there misses the one that stands in front of it now. Return what follows the leader.', wrong: 'Returns the old first node', shows: { head: [6, 1] } },
    { title: 'Standing on the wrong node afterwards', text: 'After the swap `two` stands in front and `one` behind it. The next pair begins behind `one`. If you go on from `two`, you take `one` along again and again until it is at the end.', wrong: 'Moves on by one node, so that the first one travels to the end', shows: { head: [1, 2, 3] } },
    { title: 'Dropping the one who is left over', text: 'With an odd number the loop ends before the last node. It still has to hang behind the last pair, so the arrow of `one` has to lead to the rest even if the rest is a single node.', wrong: 'Loses the last node when the number is odd', shows: { head: [3, 4, 5] } },
  ],
  questions: [
    { q: 'Why not swap the numbers and leave the nodes alone?', a: 'For small numbers that works and is shorter. But if a node carries much data, copying costs time, and if somebody holds on to a node, it suddenly has another content. Bending arrows avoids both.' },
    { q: 'In which order do the three arrows have to be bent?', a: 'With names for both nodes of the pair only one rule counts: read where `two` leads before you bend its arrow, or the rest is lost. Here `one.next = two.next` comes first, so this is done.' },
    { q: 'How would I swap groups of three or more?', a: 'Then each group is turned around as a small list of its own and hooked in again at both ends. A pair is the smallest case of that: turning a group of two is a swap.' },
    { q: 'Is the recursion bad?', a: 'It is right, and easy to read. But it keeps a call open for each pair. With 100,000 nodes these are 50,000 calls, and Python stops at about 1,000, JavaScript at about 10,000.' },
  ],
  related: ['reverse-a-linked-list', 'reverse-a-part-of-a-linked-list'],
}
