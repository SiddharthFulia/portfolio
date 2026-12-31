const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The train with its engine in front, so that wagon i stands at place i.
const train = (cells) => ['E', ...cells]
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const turned = (cells, start, stop) => [...cells.slice(0, start - 1), ...cells.slice(start - 1, stop).reverse(), ...cells.slice(stop)]
const on = (i, n) => (i <= n ? i : null)

export default {
  rank: 243,
  title: 'Reverse a part of a linked list',
  known: ['dummy node', 'head insertion'],
  also: ['reverse linked list between two positions', 'reverse linked list ii', 'turn a sublist around'],
  level: 'medium',
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'Turn the nodes from one place of a linked list to another around and leave everything before and behind them.',

  task: [
    'In a goods train each wagon is hooked to the one behind it. Its wagons are a linked list, `head` is the first of them, and `value` is the number painted on it.',
    'The wagons from place `start` to place `stop` have to stand in the opposite order. All others stay where they are. Places are counted from 1, and both ends belong to the part. Return the first wagon of the new train.',
  ],
  call: {
    name: 'reversePart',
    takes: {
      head: { type: 'list', label: 'Linked list', min: 0, max: 9999, least: 1, upTo: 100000, most: 7 },
      start: { type: 'int', label: 'First place of the part', min: 1, max: 100000 },
      stop: { type: 'int', label: 'Last place of the part', min: 1, max: 100000 },
    },
    gives: 'list',
    valid: ({ head, start, stop }) => (start > stop ? 'The first place of the part must not come after the last one.' : stop > head.length ? `The last place of the part can be at most ${head.length}, there are no more nodes.` : undefined),
  },
  examples: [
    { in: { head: [14, 28, 31, 46, 53, 69], start: 2, stop: 5 }, out: [14, 53, 46, 31, 28, 69], why: 'The wagons at the places 2 to 5 are 28, 31, 46 and 53. They change their order, 14 and 69 stay.' },
    { in: { head: [15, 27, 32], start: 1, stop: 2 }, out: [27, 15, 32], why: 'The part begins with the first wagon, so another one is the first now.' },
    { in: { head: [60, 20], start: 2, stop: 2 }, out: [60, 20], why: 'A part of one wagon looks the same after the turn.' },
  ],
  limits: [
    { is: '1 to 100,000 wagons', so: 'One walk to the end of the part is enough: 100,000 steps at most.' },
    { is: 'The part can be the whole train', so: 'Then there is no wagon before it and none behind it. Both cases need care.', met: ({ head, start, stop }) => start === 1 && stop === head.length && stop > 1 },
  ],
  hints: [
    'Inside the part it is the same as turning a whole list. What is new are the two places where the part touches the rest.',
    'Which wagon does the arrow of the one before the part have to lead to in the end? And the arrow of the wagon that was first in the part?',
    'If the part begins at place 1, there is no wagon before it. A node of your own in front of the list, like an engine, removes this special case.',
  ],
  asks: {
    views: { train: { type: 'list', label: 'the train' } },
    *steps({ head: cells, start, stop }) {
      const n = cells.length, after = turned(cells, start, stop), draw = (say, list, tone = {}, at) => ({ say, train: { cells: list, next: chain(n), tone, at } })
      yield draw('Six wagons, each hooked to the next one. The first wagon is number 14.', cells, {}, { head: 0 })
      yield draw('start is 2 and stop is 5. Counted from 1, these are the wagons 28, 31, 46 and 53.', cells, { now: [1, 2, 3, 4] }, { start: 1, stop: 4 })
      yield draw('They have to stand the other way round: 53, 46, 31, 28.', after, { good: [1, 2, 3, 4] }, { start: 1, stop: 4 })
      yield draw('Wagon 14 before the part and wagon 69 behind it keep their places.', after, { kept: [0, 5], good: [1, 2, 3, 4] })
      yield draw('If only 28 and 53 changed places, 31 and 46 would still be in the old order. That is no turned part.', [14, 53, 31, 46, 28, 69], { bad: [2, 3] })
      yield draw('Return the first wagon of the new train. Read along the arrows it is 14, 53, 46, 31, 28, 69.', after, { good: from(0, n) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'A single wagon', in: { head: [7], start: 1, stop: 1 } },
    { name: 'The whole train', in: { head: [1, 2, 3, 4, 5], start: 1, stop: 5 } },
    { name: 'The part ends with the train', in: { head: [1, 2, 3, 4, 5], start: 3, stop: 5 } },
    { name: 'The part begins with the train', in: { head: [1, 2, 3, 4, 5], start: 1, stop: 4 } },
    { name: 'Two wagons, both turned', in: { head: [8, 9], start: 1, stop: 2 } },
    { name: 'Two in the middle', in: { head: [5, 6, 7, 8], start: 2, stop: 3 } },
    { name: 'Equal numbers', in: { head: [3, 3, 1, 3, 3], start: 2, stop: 4 } },
    { name: 'Smallest and largest number', in: { head: [0, 9999, 0, 9999, 5], start: 2, stop: 4 } },
    { name: '700 wagons', in: { head: from(0, 700), start: 100, stop: 600 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const size = n ?? r.int(1, 7), a = n ? r.int(1, 30) : r.int(1, size), b = n ? size - r.int(0, 9) : r.int(1, size)
    return { head: r.ints(size, 0, n ? 9999 : 99), start: Math.min(a, b), stop: Math.max(a, b) }
  },
  worst: (n) => ({ head: from(0, n).map((i) => i % 1000), start: 1, stop: n }),

  approaches: [
    {
      id: 'values',
      name: 'Turn the numbers around in an array',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks along the list, and all n numbers lie in the array in between.',
      idea: [
        'Leave the wagons where they are and only paint new numbers on them. Copy all numbers into an array.',
        'In the array both ends of the part can be reached at once: swap them, go one step inwards from both sides, and swap again. Then write the numbers back into the nodes. The list you were given is changed by this.',
      ],
      right: 'Swapping the first with the last, the second with the last but one and so on is what turning around means. The loop begins exactly at the ends of the part and stops in its middle. So no number outside is touched, and each one inside gets the place of its partner.',
      use: 'When a node holds only a small value. If nodes are large, or if somebody else points at one of them, move the nodes and not what is in them.',
      views: { train: { type: 'list', label: 'the train' }, values: { type: 'row', label: 'values' } },
      *steps({ head, start, stop }) {
        const cells = [...head], n = cells.length, values = [...head], done = []
        const draw = (at, say, tone = {}, mark = {}, places) => ({ at, say, train: { cells, next: chain(n), tone }, values: { cells: values, span: { part: [start - 1, stop - 1] }, tone: mark, at: places } })
        yield draw('copy', `The part has to be turned, and in an array you can reach both of its ends. So copy ${n === 1 ? 'the only number' : `all ${n} numbers`}. Place ${start} is index ${start - 1} there.`, { now: from(0, n) }, { now: from(0, n) })
        let i = start - 1, j = stop - 1
        if (i === j) yield draw('ends', `The part is only the ${values[i]}. There is no pair to swap.`, {}, { kept: [i] }, { i, j })
        while (i < j) {
          yield draw('ends', `${values[i]} and ${values[j]} are the ${done.length ? 'next two from outside' : 'two ends of the part'}. They have to change places.`, {}, { now: [i, j], good: done }, { i, j })
          ;[values[i], values[j]] = [values[j], values[i]]
          done.push(i, j)
          yield draw('swap', `Now ${values[i]} is on the left and ${values[j]} on the right. Go one step inwards from both sides.`, {}, { good: done }, { i, j })
          i++; j--
        }
        values.forEach((x, k) => { cells[k] = x })
        yield draw('write', 'No pair is left. Write the numbers back into the nodes, one after the other.', { good: from(0, n) }, { good: from(0, n) })
        yield draw('end', `No arrow has changed, so the first node is still the first. It holds ${cells[0]} now.`, { good: [0] }, {})
        return cells
      },
      code: {
        python: `
def reverse_part(head, start, stop):
    values = []
    node = head
    while node:
        values.append(node.value)                    #@ copy
        node = node.next                             #@ copy
    i, j = start - 1, stop - 1                       #@ ends
    while i < j:
        values[i], values[j] = values[j], values[i]  #@ swap
        i, j = i + 1, j - 1                          #@ ends
    node = head
    for value in values:
        node.value = value                           #@ write
        node = node.next                             #@ write
    return head                                      #@ end
`,
        js: `
function reversePart(head, start, stop) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);  //@ copy
  for (let i = start - 1, j = stop - 1; i < j; i++, j--) {                //@ ends
    [values[i], values[j]] = [values[j], values[i]];                      //@ swap
  }
  let node = head;
  for (const value of values) {
    node.value = value;                                                   //@ write
    node = node.next;                                                     //@ write
  }
  return head;                                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode reversePart(ListNode head, int start, int stop) {
    List<Integer> values = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) values.add(node.value);  //@ copy
    for (int i = start - 1, j = stop - 1; i < j; i++, j--) {                            //@ ends
      Collections.swap(values, i, j);                                                   //@ swap
    }
    ListNode node = head;
    for (int value : values) {
      node.value = value;                                                               //@ write
      node = node.next;                                                                 //@ write
    }
    return head;                                                                        //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

ListNode* reversePart(ListNode* head, int start, int stop) {
  vector<int> values;
  for (ListNode* node = head; node; node = node->next) values.push_back(node->value);  //@ copy
  for (int i = start - 1, j = stop - 1; i < j; i++, j--) {                             //@ ends
    swap(values[i], values[j]);                                                        //@ swap
  }
  ListNode* node = head;
  for (int value : values) {
    node->value = value;                                                               //@ write
    node = node->next;                                                                 //@ write
  }
  return head;                                                                         //@ end
}
`,
      },
    },
    {
      id: 'cut-and-hang',
      name: 'Turn the part, then hook it in again',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to the part and one through it. Whatever comes behind the part is not even looked at.',
      idea: [
        'Put an engine in front of the train, an extra node that is thrown away at the end. Now there is always something before the part, also if it begins at place 1.',
        'Walk to `before`, the last node ahead of the part. Turn the arrows inside the part as in a list of its own. Then two arrows are still wrong: `before` has to lead to the new first node of the part, and `tail`, which was its first and is its last now, to what comes behind.',
      ],
      right: 'After the turn there are three pieces: everything up to `before`, the part from its old last node back to `tail`, and the rest from `node` on. Two new arrows join them in this order. Every other arrow is either inside the part, where it was turned, or outside, where it stays.',
      use: 'When you know how to turn a whole list and want to use that. The steps are separate, so each of them can be checked alone.',
      views: { train: { type: 'list', label: 'the train, E is the engine' } },
      *steps({ head, start, stop }) {
        const n = head.length, cells = train(head), next = chain(n + 1)
        const draw = (at, say, places, tone = {}) => ({ at, say, train: { cells, next, at: places, tone } })
        let before = 0
        yield draw('engine', 'To hook the turned part in again you need the wagon before it. Put an engine E in front, then there is one in any case.', { before }, { now: [0] })
        for (let i = 1; i < start; i++) { before++; yield draw('walk', `Go on to place ${i}, wagon ${cells[i]}. ${i === start - 1 ? `The part begins behind it.` : 'The part has not begun yet.'}`, { before }, { now: [before] }) }
        const tail = before + 1
        let back = null, node = tail
        for (let i = start; i <= stop; i++) {
          next[node] = back
          const say = back === null ? `Wagon ${cells[node]} is the first of the part and will be its tail. For now its arrow leads nowhere.` : `Turn the arrow of ${cells[node]}, so that it leads back to ${cells[back]}.`
          back = node; node++
          yield draw(back === tail ? ['part', 'turn'] : 'turn', say, { before, tail, node: on(node, n) }, { good: from(tail, node) })
        }
        next[before] = back
        yield draw('front', `Hook the part in at the front: the arrow of ${before ? cells[before] : 'the engine'} leads to ${cells[back]} now.`, { before, tail, node: on(node, n) }, { now: [before, back] })
        next[tail] = on(node, n)
        yield draw('behind', node <= n ? `Hook the rest in: ${cells[tail]} was the first of the part and is its last now, so its arrow leads to ${cells[node]}.` : `Nothing comes behind the part, so ${cells[tail]} is the new end of the train.`, { before, tail, node: on(node, n) }, { now: node <= n ? [tail, node] : [tail] })
        const after = train(turned(head, start, stop))
        yield { at: 'end', say: `Laid out along the arrows it is one train again. Drop the engine and return wagon ${after[1]}.`, train: { cells: after, next: chain(n + 1), tone: { gone: [0], good: from(start, stop + 1) }, at: { answer: 1 } } }
        return after.slice(1)
      },
      code: {
        python: `
def reverse_part(head, start, stop):
    engine = ListNode(0, head)     #@ engine
    before = engine                #@ engine
    for _ in range(start - 1):
        before = before.next       #@ walk
    tail = node = before.next      #@ part
    turned = None                  #@ part
    for _ in range(stop - start + 1):
        rest = node.next           #@ turn
        node.next = turned         #@ turn
        turned, node = node, rest  #@ turn
    before.next = turned           #@ front
    tail.next = node               #@ behind
    return engine.next             #@ end
`,
        js: `
function reversePart(head, start, stop) {
  const engine = new ListNode(0, head);                  //@ engine
  let before = engine;                                   //@ engine
  for (let i = 1; i < start; i++) before = before.next;  //@ walk
  const tail = before.next;                              //@ part
  let turned = null, node = tail;                        //@ part
  for (let i = start; i <= stop; i++) {
    const rest = node.next;                              //@ turn
    node.next = turned;                                  //@ turn
    turned = node;                                       //@ turn
    node = rest;
  }
  before.next = turned;                                  //@ front
  tail.next = node;                                      //@ behind
  return engine.next;                                    //@ end
}
`,
        java: `
class Solution {
  static ListNode reversePart(ListNode head, int start, int stop) {
    ListNode engine = new ListNode(0, head);               //@ engine
    ListNode before = engine;                              //@ engine
    for (int i = 1; i < start; i++) before = before.next;  //@ walk
    ListNode tail = before.next;                           //@ part
    ListNode turned = null, node = tail;                   //@ part
    for (int i = start; i <= stop; i++) {
      ListNode rest = node.next;                           //@ turn
      node.next = turned;                                  //@ turn
      turned = node;                                       //@ turn
      node = rest;
    }
    before.next = turned;                                  //@ front
    tail.next = node;                                      //@ behind
    return engine.next;                                    //@ end
  }
}
`,
        cpp: `
ListNode* reversePart(ListNode* head, int start, int stop) {
  ListNode engine(0, head);                               //@ engine
  ListNode* before = &engine;                             //@ engine
  for (int i = 1; i < start; i++) before = before->next;  //@ walk
  ListNode* tail = before->next;                          //@ part
  ListNode *turned = nullptr, *node = tail;               //@ part
  for (int i = start; i <= stop; i++) {
    ListNode* rest = node->next;                          //@ turn
    node->next = turned;                                  //@ turn
    turned = node;                                        //@ turn
    node = rest;
  }
  before->next = turned;                                  //@ front
  tail->next = node;                                      //@ behind
  return engine.next;                                     //@ end
}
`,
      },
    },
    {
      id: 'to-the-front',
      name: 'Fetch wagon after wagon to the front',
      time: 'O(n)', space: 'O(1)',
      cost: 'After the walk to the part every further wagon in it is moved once, with three new arrows.',
      idea: [
        'Again an engine stands in front, and `before` is the last node ahead of the part. The first wagon of the part is `tail`. It never moves itself, the others are fetched past it.',
        'Take the wagon right behind `tail` out of the train and put it in right behind `before`. Do this once for each wagon of the part except the first. Each time the fetched wagon stands in front of all that were fetched earlier.',
      ],
      right: 'After every move the train is whole. Between `before` and `tail` stand the wagons fetched so far, the latest one first. So when all of the part have been fetched, they stand in the opposite order, with `tail` at the end. What follows `tail` is then the first wagon behind the part, untouched.',
      use: 'In a single pass and with a list that hangs together after each round. Nothing has to be hooked in again at the end, so nothing can be forgotten there.',
      views: { train: { type: 'list', label: 'the train, E is the engine' } },
      *steps({ head, start, stop }) {
        const n = head.length, cells = train(head), next = chain(n + 1)
        const draw = (at, say, places, tone = {}) => ({ at, say, train: { cells, next, at: places, tone } })
        const name = (i) => (i ? cells[i] : 'the engine')
        let before = 0
        yield draw('engine', 'Wagons will be fetched to the front of the part, right behind the one before it. An engine E makes sure that there is one before.', { before }, { now: [0] })
        for (let i = 1; i < start; i++) { before++; yield draw('walk', `Go on to place ${i}, wagon ${cells[i]}. ${i === start - 1 ? 'Fetched wagons will go in right behind it.' : 'The part has not begun yet.'}`, { before }, { now: [before] }) }
        const tail = before + 1, fetched = []
        yield draw('part', `Wagon ${cells[tail]} is the first of the part and will be its last. ${start === stop ? 'No other wagon belongs to the part, so nothing is fetched.' : 'All others are fetched past it.'}`, { before, tail }, { good: [tail] })
        for (let i = start; i < stop; i++) {
          const moved = next[tail], old = next[before]
          next[tail] = next[moved]
          yield draw('take', `Unhook ${cells[moved]} from ${cells[tail]}. ${next[tail] === null ? `Behind it is nothing, so ${cells[tail]} is the end for now.` : `The arrow of ${cells[tail]} now skips it and leads to ${cells[next[tail]]}.`}`, { before, tail, moved }, { good: [tail, ...fetched], now: [moved] })
          next[moved] = old; next[before] = moved
          fetched.push(moved)
          yield draw('front', `Put ${cells[moved]} between ${name(before)} and ${cells[old]}. The train is whole again.`, { before, tail, moved }, { good: [tail, ...fetched], now: [moved] })
        }
        const after = train(turned(head, start, stop))
        yield { at: 'end', say: `Laid out along the arrows, the part is turned around. Drop the engine and return wagon ${after[1]}.`, train: { cells: after, next: chain(n + 1), tone: { gone: [0], good: from(start, stop + 1) }, at: { answer: 1 } } }
        return after.slice(1)
      },
      code: {
        python: `
def reverse_part(head, start, stop):
    engine = ListNode(0, head)    #@ engine
    before = engine               #@ engine
    for _ in range(start - 1):
        before = before.next      #@ walk
    tail = before.next            #@ part
    for _ in range(stop - start):
        moved = tail.next         #@ take
        tail.next = moved.next    #@ take
        moved.next = before.next  #@ front
        before.next = moved       #@ front
    return engine.next            #@ end
`,
        js: `
function reversePart(head, start, stop) {
  const engine = new ListNode(0, head);                  //@ engine
  let before = engine;                                   //@ engine
  for (let i = 1; i < start; i++) before = before.next;  //@ walk
  const tail = before.next;                              //@ part
  for (let i = start; i < stop; i++) {
    const moved = tail.next;                             //@ take
    tail.next = moved.next;                              //@ take
    moved.next = before.next;                            //@ front
    before.next = moved;                                 //@ front
  }
  return engine.next;                                    //@ end
}
`,
        java: `
class Solution {
  static ListNode reversePart(ListNode head, int start, int stop) {
    ListNode engine = new ListNode(0, head);               //@ engine
    ListNode before = engine;                              //@ engine
    for (int i = 1; i < start; i++) before = before.next;  //@ walk
    ListNode tail = before.next;                           //@ part
    for (int i = start; i < stop; i++) {
      ListNode moved = tail.next;                          //@ take
      tail.next = moved.next;                              //@ take
      moved.next = before.next;                            //@ front
      before.next = moved;                                 //@ front
    }
    return engine.next;                                    //@ end
  }
}
`,
        cpp: `
ListNode* reversePart(ListNode* head, int start, int stop) {
  ListNode engine(0, head);                               //@ engine
  ListNode* before = &engine;                             //@ engine
  for (int i = 1; i < start; i++) before = before->next;  //@ walk
  ListNode* tail = before->next;                          //@ part
  for (int i = start; i < stop; i++) {
    ListNode* moved = tail->next;                         //@ take
    tail->next = moved->next;                             //@ take
    moved->next = before->next;                           //@ front
    before->next = moved;                                 //@ front
  }
  return engine.next;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the old first node, also when it was moved',
      js: `
function reversePart(head, start, stop) {
  const engine = new ListNode(0, head);
  let before = engine;
  for (let i = 1; i < start; i++) before = before.next;
  const tail = before.next;
  for (let i = start; i < stop; i++) {
    const moved = tail.next;
    tail.next = moved.next;
    moved.next = before.next;
    before.next = moved;
  }
  return head;
}
`,
    },
    {
      name: 'Forgets to hang the rest behind the turned part',
      js: `
function reversePart(head, start, stop) {
  const engine = new ListNode(0, head);
  let before = engine;
  for (let i = 1; i < start; i++) before = before.next;
  let turned = null, node = before.next;
  for (let i = start; i <= stop; i++) {
    const rest = node.next;
    node.next = turned;
    turned = node;
    node = rest;
  }
  before.next = turned;
  return engine.next;
}
`,
    },
    {
      name: 'Counts the places from 0',
      js: `
function reversePart(head, start, stop) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  for (let i = start, j = Math.min(stop, values.length - 1); i < j; i++, j--) {
    [values[i], values[j]] = [values[j], values[i]];
  }
  let i = 0;
  for (let node = head; node; node = node.next) node.value = values[i++];
  return head;
}
`,
    },
    {
      name: 'Swaps only the two ends of the part',
      js: `
function reversePart(head, start, stop) {
  let left = head, right = head;
  for (let i = 1; i < start; i++) left = left.next;
  for (let i = 1; i < stop; i++) right = right.next;
  [left.value, right.value] = [right.value, left.value];
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Returning `head` when the part begins at place 1', text: 'Then the old first node ends up inside the train or at its end, and everything that stands before it now is lost. Return what follows the engine, that is right in both cases.', wrong: 'Returns the old first node, also when it was moved', shows: { head: [1, 2, 3], start: 1, stop: 3 } },
    { title: 'Losing the rest of the list', text: 'The first node of the part becomes its last one. If its arrow is not bent to the node behind the part, the list ends there.', wrong: 'Forgets to hang the rest behind the turned part', shows: { head: [1, 2, 3], start: 1, stop: 2 } },
    { title: 'Being off by one', text: 'The places are counted from 1. An array begins at 0, so place `start` is index `start - 1`. With a list, `start - 1` is the number of steps from the engine to the node before the part.', wrong: 'Counts the places from 0', shows: { head: [4, 5, 6], start: 1, stop: 2 } },
    { title: 'Swapping two nodes instead of turning the part', text: 'With two or three nodes in the part both come out the same, so a short example does not show it. From four on the nodes inside have to change places as well.', wrong: 'Swaps only the two ends of the part', shows: { head: [1, 2, 3, 4], start: 1, stop: 4 } },
  ],
  questions: [
    { q: 'What is the extra node in front good for?', a: 'It gives the first real node something that stands before it. Without it you need two versions of the code, one for a part that begins at place 1 and one for all others. It costs one node and is not part of the answer.' },
    { q: 'Is one pass better than two?', a: 'Both ways without an array visit each node of the part once and need the same time. One pass matters when the list is read from a slow source, or when it has to hang together after every round.' },
    { q: 'What do I do if the last place lies behind the end of the list?', a: 'Here it cannot happen. Elsewhere decide first what is meant. To turn up to the end, stop the loop as soon as there is no node behind `tail`. To leave the list alone, look whether the last place exists before you change an arrow.' },
    { q: 'How do I turn several parts one after the other?', a: 'If the next part begins right behind, `tail` is the node before it. So it takes the place of `before`, and the same loop runs again. That is how a list is turned in groups of a fixed size. If nodes lie in between, walk over them first.' },
  ],
  related: ['reverse-a-linked-list', 'remove-the-k-th-node-from-the-end'],
}
