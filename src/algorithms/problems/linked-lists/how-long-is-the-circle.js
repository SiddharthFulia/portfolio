const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`
// Where each arrow leads: to the piece behind it, and from the last one back into the loop or nowhere.
const arrows = ({ cells, back }) => cells.map((_, i) => (i + 1 < cells.length ? i + 1 : back))

export default {
  rank: 9003,
  title: 'How long is the circle',
  known: ["Floyd's algorithm", "Brent's algorithm"],
  also: ['length of a loop in a linked list', 'count nodes in a cycle', 'cycle length linked list'],
  level: 'easy',
  sections: ['two-pointers'],
  parts: { 'linked-lists': 'fast-and-slow-pointers', 'two-pointers': 'two-walkers' },
  tags: ['linked list', 'cycle finding', 'fast and slow pointers'],
  topics: ['linked-lists'],
  about: 'A linked list may run into a circle at its end. Count how many nodes lie on that circle, or answer 0 if there is none.',

  task: [
    'A toy train rolls from one piece of track to the next. Some tracks end at a buffer. Others lead the train into a loop, and from then on it goes round for ever.',
    'The track is a linked list: `head` is the piece at which the train starts, and each piece knows the next one. The number printed on a piece is its value. Several pieces may carry the same number.',
    'Return how many pieces the loop has. If the track ends, or if there is no track at all, return 0. Pieces on the way into the loop do not count.',
  ],
  call: {
    name: 'loopLength',
    takes: { head: { type: 'ring', label: 'Track', min: 0, max: 999, least: 0, upTo: 50000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { head: { cells: [4, 7, 1, 8, 3, 6, 2], back: 4 } }, out: 3, why: 'From the 2 the train comes back to the 3. So it goes round over 3, 6 and 2. The pieces 4, 7, 1 and 8 are passed only once.' },
    { in: { head: { cells: [5, 9, 5, 1], back: null } }, out: 0, why: 'The track ends behind the 1. The number 5 is printed on two different pieces, which makes no loop.' },
    { in: { head: { cells: [2, 8], back: 0 } }, out: 2, why: 'The train is on the loop from the start, and both pieces belong to it.' },
  ],
  limits: [
    { is: '0 to 50,000 pieces', so: 'Testing for every piece whether the train comes back to it would take up to 2.5 billion steps.' },
    { is: 'Numbers from 0 to 999', so: 'With more than 1,000 pieces some numbers must repeat, so a number does not tell you which piece it is.' },
  ],
  hints: [
    'If you knew one single piece that lies on the loop for sure, how would you find out the length?',
    'Two trains on the same track, one of them twice as fast. What happens if there is a loop, and where?',
    'Where they meet, both are on the loop. Let one of them stand still and the other drive one more round.',
  ],
  asks: {
    views: { track: { type: 'list', label: 'the track' } },
    *steps({ head }) {
      const next = arrows(head), draw = (say, tone = {}, at) => ({ say, track: { cells: head.cells, next, tone, at } })
      yield draw('The train starts at 4. Each piece knows the one behind it.', {}, { head: 0 })
      yield draw('The last piece, the 2, leads back to the 3. So the track has no end.', { now: [6, 4] })
      yield draw('The train goes round over 3, 6 and 2, again and again.', { good: [4, 5, 6] })
      yield draw('4, 7, 1 and 8 are passed once. They do not belong to the loop.', { bad: [0, 1, 2, 3], good: [4, 5, 6] })
      yield draw('Three pieces lie on the loop, so the answer is 3.', { gone: [0, 1, 2, 3], good: [4, 5, 6] })
    },
  },
  hidden: [
    { name: 'No track at all', in: { head: { cells: [], back: null } }, breaks: 'Asking the first piece for the next one without looking whether there is a first piece.' },
    { name: 'One piece and a buffer', in: { head: { cells: [7], back: null } }, breaks: 'Letting the fast train jump two pieces when only one is left.', catches: ['Lets the fast train jump over the end'] },
    { name: 'One piece that leads to itself', in: { head: { cells: [5], back: 0 } }, breaks: 'Counting the steps between two pieces. Here the next piece is the same one again, and that makes 1, not 0.', catches: ['Leaves out the piece where it begins'] },
    { name: 'A long way into a short loop', in: { head: { cells: [1, 2, 3, 4, 5, 6, 7], back: 5 } }, breaks: 'Taking the number of steps until both trains meet for the length. They meet after 6 steps, and the loop has 2 pieces.', catches: ['Takes the steps until the trains meet', 'Counts the way into the loop as well'] },
    { name: 'Only the last piece goes round', in: { head: { cells: [3, 1, 4, 1, 5], back: 4 } }, breaks: 'Counting all pieces that the train comes to. Four of these five are passed only once.', catches: ['Counts the way into the loop as well', 'Takes the steps until the trains meet'] },
    { name: 'The whole track is a loop', in: { head: { cells: [2, 4, 6, 8], back: 0 } }, breaks: 'Beginning to count at 0 on the piece where one stands already.', catches: ['Leaves out the piece where it begins'] },
    { name: 'The same number on every piece', in: { head: { cells: [6, 6, 6, 6, 6], back: 2 } }, breaks: 'Recognising a piece by its number. Already the second piece looks as if it had been passed before.', catches: ['Takes equal numbers for the same piece'] },
    { name: 'Equal numbers, but a buffer', in: { head: { cells: [8, 3, 8, 3, 8], back: null } }, breaks: 'The same mistake on a track without a loop: it reports one of 2 pieces.', catches: ['Takes equal numbers for the same piece', 'Lets the fast train jump over the end'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Recognising pieces by their number: there are only 1,000 numbers for 50,000 pieces.', catches: ['Takes equal numbers for the same piece'] },
    { name: 'Largest size, one big loop', size: 50000, make: (r, n) => ({ head: { cells: r.ints(n, 0, 999), back: 0 } }), want: ({ head }) => head.cells.length, breaks: 'Driving a whole round for every piece, which is 2.5 billion steps.', catches: ['Leaves out the piece where it begins'] },
    { name: 'Largest size, a loop of one at the end', size: 50000, make: (r, n) => ({ head: { cells: r.ints(n, 0, 999), back: n - 1 } }), want: () => 1, breaks: 'Driving on from every piece to see whether the train comes back. Only for the last one it does.', catches: ['Counts the way into the loop as well'] },
    { name: 'Largest size, no loop', size: 50000, make: (r, n) => ({ head: { cells: r.ints(n, 0, 999), back: null } }), want: () => 0, breaks: 'A recursion with one call for each piece. 50,000 calls inside each other are more than Python, Java or JavaScript allow.' },
  ],
  random: (r, n = r.int(0, 9)) => ({ head: { cells: r.ints(n, 0, n > 9 ? 999 : 12), back: n && (n > 9 || r.chance(0.75)) ? r.int(0, n - 1) : null } }),
  worst: (n) => ({ head: { cells: from(0, n).map((i) => i % 1000), back: Math.floor(n / 2) } }),

  approaches: [
    {
      id: 'number-the-pieces',
      name: 'Number the pieces as you pass them',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each piece is entered into the map once and looked up once. At the end all n pieces stand in it, and that is the price of this way.',
      idea: 'Count the steps and write down for every piece at which step the train came to it. If it comes to a piece that is written down already, the loop is closed. The difference between the two steps is its length. What is written down is the piece itself, not its number, because numbers can repeat.',
      right: 'The first piece that comes a second time lies on the loop. Between its two visits the train has gone round exactly once, and it was on every piece of the loop one time. So the number of steps between them is the number of pieces. If nothing comes twice, the train reaches the buffer.',
      use: 'When memory is no matter. It also tells you where the loop begins.',
      views: { track: { type: 'list', label: 'the track' }, steps: { type: 'row', label: 'step at which each piece was reached', index: false } },
      *steps({ head }) {
        const { cells } = head, n = cells.length, next = arrows(head), seen = cells.map(() => '')
        const draw = (at, say, tone = {}, place = null, low = {}, vars = {}) => ({ at, say, vars, track: { cells, next, at: { node: place }, tone }, steps: { cells: seen, tone: low } })
        yield draw('begin', n ? 'Nothing is written down yet. The train stands at the first piece.' : 'There is no track, and nothing to write down.')
        let node = n ? 0 : null, step = 0
        while (node !== null) {
          if (seen[node] !== '') {
            const long = step - seen[node], loop = from(node, n)
            yield draw('found', `Step ${step}: this ${cells[node]} was reached at step ${seen[node]} already. One round takes ${step} − ${seen[node]} = ${long} ${long === 1 ? 'step' : 'steps'}, so the loop has ${pieces(long)}.`, { good: loop }, node, { good: [node] }, { step })
            return long
          }
          seen[node] = step
          yield draw('write', `Step ${step}: the piece with the ${cells[node]} is new. Write down ${step} for it.`, { kept: from(0, node), now: [node] }, node, { now: [node] }, { step })
          node = next[node]
          step++
        }
        yield draw('none', 'The train is at the buffer and no piece came twice. There is no loop, so the answer is 0.', { kept: from(0, n) })
        return 0
      },
      code: {
        python: `
def loop_length(head):
    reached, step, node = {}, 0, head       #@ begin
    while node:
        if node in reached:                 #@ found
            return step - reached[node]     #@ found
        reached[node] = step                #@ write
        node = node.next                    #@ write
        step += 1                           #@ write
    return 0                                #@ none
`,
        js: `
function loopLength(head) {
  const reached = new Map();                              //@ begin
  let step = 0;                                           //@ begin
  for (let node = head; node; node = node.next) {
    if (reached.has(node)) return step - reached.get(node);  //@ found
    reached.set(node, step);                              //@ write
    step++;                                               //@ write
  }
  return 0;                                               //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int loopLength(ListNode head) {
    Map<ListNode, Integer> reached = new HashMap<>();     //@ begin
    int step = 0;                                         //@ begin
    for (ListNode node = head; node != null; node = node.next) {
      if (reached.containsKey(node)) return step - reached.get(node);  //@ found
      reached.put(node, step);                            //@ write
      step++;                                             //@ write
    }
    return 0;                                             //@ none
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

int loopLength(ListNode* head) {
  unordered_map<ListNode*, int> reached;                  //@ begin
  int step = 0;                                           //@ begin
  for (ListNode* node = head; node; node = node->next) {
    auto before = reached.find(node);
    if (before != reached.end()) return step - before->second;  //@ found
    reached[node] = step;                                 //@ write
    step++;                                               //@ write
  }
  return 0;                                               //@ none
}
`,
      },
    },
    {
      id: 'meet-then-count',
      name: 'Two trains meet, then one more round',
      time: 'O(n)', space: 'O(1)',
      cost: 'The slow train needs at most n steps until they meet, the fast one twice as many, and the last round at most n. That makes 4n steps, and only three names are kept.',
      idea: [
        'Send off a slow train that moves by one piece and a fast one that moves by two. If the track ends, the fast one gets to the buffer.',
        'If there is a loop, both are on it at some time, and the fast one catches up by one piece with each move. So they meet. The place where that happens tells you nothing about the length, but it lies on the loop for sure. Stop one train there and let the other go round once, counting.',
      ],
      right: 'When both are on the loop, the gap from the fast train to the slow one shrinks by exactly 1 with every move, so it becomes 0 and is never jumped over. Only pieces of the loop are passed twice, and therefore the meeting place is one of them. A round that begins and ends there touches each piece of the loop once.',
      use: 'When no memory is to be spent. The same meeting is the first half of finding out where a loop begins.',
      views: { track: { type: 'list', label: 'the track' } },
      *steps({ head }) {
        const { cells } = head, n = cells.length, next = arrows(head)
        const draw = (at, say, places = {}, tone = {}, vars = {}) => ({ at, say, vars, track: { cells, next, at: places, tone } })
        yield draw('begin', n ? 'The slow and the fast train both stand at the first piece.' : 'There is no track, so there is no train to send off.', n ? { slow: 0, fast: 0 } : {})
        let slow = 0, fast = n ? 0 : null, moves = 0
        while (fast !== null && next[fast] !== null) {
          slow = next[slow]
          fast = next[next[fast]]
          moves++
          if (slow === fast) {
            yield draw(['move', 'meet'], `Move ${moves}: both are at ${cells[slow]}. So this piece lies on the loop. From here one round has to be counted.`, { slow, fast }, { good: [slow] }, { length: 1 })
            let node = next[slow], length = 1
            const round = [slow]
            while (node !== slow) {
              length++
              round.push(node)
              yield draw('count', `${cells[node]} is another piece, the ${length === 2 ? 'second' : length === 3 ? 'third' : `${length}th`} of this round.`, { slow, node }, { good: round.slice(0, -1), now: [node] }, { length })
              node = next[node]
            }
            yield draw('round', `The next piece is the one where the count began. The loop has ${pieces(length)}.`, { slow }, { good: round }, { length })
            return length
          }
          yield draw('move', `Move ${moves}: the slow train is at ${cells[slow]}, the fast one ${fast === null ? 'has reached the buffer' : `at ${cells[fast]}`}.`, { slow, fast }, { now: fast === null ? [slow] : [slow, fast] })
        }
        yield draw('none', 'The fast train cannot move on by two pieces. The track ends, so the answer is 0.')
        return 0
      },
      code: {
        python: `
def loop_length(head):
    slow = fast = head                    #@ begin
    while fast and fast.next:
        slow = slow.next                  #@ move
        fast = fast.next.next             #@ move
        if slow is fast:
            length, node = 1, slow.next   #@ meet
            while node is not slow:
                length += 1               #@ count
                node = node.next          #@ count
            return length                 #@ round
    return 0                              #@ none
`,
        js: `
function loopLength(head) {
  let slow = head, fast = head;           //@ begin
  while (fast && fast.next) {
    slow = slow.next;                     //@ move
    fast = fast.next.next;                //@ move
    if (slow === fast) {
      let length = 1;                     //@ meet
      for (let node = slow.next; node !== slow; node = node.next) length++;  //@ count
      return length;                      //@ round
    }
  }
  return 0;                               //@ none
}
`,
        java: `
class Solution {
  static int loopLength(ListNode head) {
    ListNode slow = head, fast = head;    //@ begin
    while (fast != null && fast.next != null) {
      slow = slow.next;                   //@ move
      fast = fast.next.next;              //@ move
      if (slow == fast) {
        int length = 1;                   //@ meet
        for (ListNode node = slow.next; node != slow; node = node.next) length++;  //@ count
        return length;                    //@ round
      }
    }
    return 0;                             //@ none
  }
}
`,
        cpp: `
int loopLength(ListNode* head) {
  ListNode *slow = head, *fast = head;    //@ begin
  while (fast && fast->next) {
    slow = slow->next;                    //@ move
    fast = fast->next->next;              //@ move
    if (slow == fast) {
      int length = 1;                     //@ meet
      for (ListNode* node = slow->next; node != slow; node = node->next) length++;  //@ count
      return length;                      //@ round
    }
  }
  return 0;                               //@ none
}
`,
      },
    },
    {
      id: 'move-the-flag',
      name: 'One train and a flag that moves on',
      time: 'O(n)', space: 'O(1)',
      cost: 'One train, one step at a time. The stretches between two flags double, and the train has to be back after less than 3n steps in all, the last round included.',
      idea: [
        'If a flag stood on the loop, one round would be enough: count the steps from the flag until the train is back at it. But from the start nobody knows where the loop is.',
        'So plant the flag and wait for 1 step. If the train does not come by, plant it anew where the train is, and wait for 2 steps, then 4, then 8. Each time the count begins at 0 again. At some time the flag is on the loop and the wait is long enough for a whole round.',
      ],
      right: 'The train can only come back to the flag if the flag stands on the loop, and the first time it does, it has made exactly one round since the count began. Both will happen: the flag moves forward, so it gets onto the loop and stays there, and the wait doubles until it is as long as the loop. If the track ends, the train finds the buffer first.',
      use: 'When each step is costly, for example when the next piece has to be worked out. It needs no second train, and the length falls out without an extra round.',
      views: { track: { type: 'list', label: 'the track' } },
      *steps({ head }) {
        const { cells } = head, n = cells.length, next = arrows(head)
        const draw = (at, say, places = {}, tone = {}, vars = {}) => ({ at, say, vars, track: { cells, next, at: places, tone } })
        if (!n) { yield draw('empty', 'There is no track, so the answer is 0.'); return 0 }
        let flag = 0, node = next[0], steps = 1, limit = 1, way = [0]
        const seen = () => ({ kept: way.filter((i) => i !== flag && i !== node), pair: [flag] })
        yield draw('begin', `Plant the flag at ${cells[0]} and go one step. ${node === null ? 'There the track ends.' : `The train is at ${cells[node]}.`}`, { flag, train: node }, seen(), { steps, limit })
        while (node !== null && node !== flag) {
          if (steps === limit) {
            flag = node; steps = 0; limit *= 2; way = [node]
            yield draw('plant', `${limit / 2 === 1 ? 'One step' : `${limit / 2} steps`} without coming back to the flag. Plant it here, at ${cells[node]}, and wait twice as long: ${limit} steps.`, { flag, train: node }, { pair: [flag] }, { steps, limit })
          }
          node = next[node]
          steps++
          if (node !== null && node !== flag) { way.push(node); yield draw('go', `Step ${steps} of ${limit}: the train is at ${cells[node]}, the flag is at ${cells[flag]}.`, { flag, train: node }, { ...seen(), now: [node] }, { steps, limit }) }
        }
        if (node === null) { yield draw('end', 'The track ends here. There is no loop, so the answer is 0.', { flag }, {}, { steps, limit }); return 0 }
        yield draw('end', `The train is back at the flag after ${steps === 1 ? '1 step' : `${steps} steps`}. That was one round, so the loop has ${pieces(steps)}.`, { flag, train: node }, { good: way }, { steps, limit })
        return steps
      },
      code: {
        python: `
def loop_length(head):
    if not head:                          #@ empty
        return 0                          #@ empty
    flag, node = head, head.next          #@ begin
    steps = limit = 1                     #@ begin
    while node and node is not flag:
        if steps == limit:
            flag, steps = node, 0         #@ plant
            limit *= 2                    #@ plant
        node = node.next                  #@ go
        steps += 1                        #@ go
    return steps if node else 0           #@ end
`,
        js: `
function loopLength(head) {
  if (!head) return 0;                    //@ empty
  let flag = head, node = head.next;      //@ begin
  let steps = 1, limit = 1;               //@ begin
  while (node && node !== flag) {
    if (steps === limit) {
      flag = node;                        //@ plant
      steps = 0;                          //@ plant
      limit *= 2;                         //@ plant
    }
    node = node.next;                     //@ go
    steps++;                              //@ go
  }
  return node ? steps : 0;                //@ end
}
`,
        java: `
class Solution {
  static int loopLength(ListNode head) {
    if (head == null) return 0;           //@ empty
    ListNode flag = head, node = head.next;  //@ begin
    int steps = 1, limit = 1;             //@ begin
    while (node != null && node != flag) {
      if (steps == limit) {
        flag = node;                      //@ plant
        steps = 0;                        //@ plant
        limit *= 2;                       //@ plant
      }
      node = node.next;                   //@ go
      steps++;                            //@ go
    }
    return node != null ? steps : 0;      //@ end
  }
}
`,
        cpp: `
int loopLength(ListNode* head) {
  if (!head) return 0;                    //@ empty
  ListNode *flag = head, *node = head->next;  //@ begin
  int steps = 1, limit = 1;               //@ begin
  while (node && node != flag) {
    if (steps == limit) {
      flag = node;                        //@ plant
      steps = 0;                          //@ plant
      limit *= 2;                         //@ plant
    }
    node = node->next;                    //@ go
    steps++;                              //@ go
  }
  return node ? steps : 0;                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the way into the loop as well',
      js: `
function loopLength(head) {
  const passed = new Set();
  let node = head;
  while (node && !passed.has(node)) {
    passed.add(node);
    node = node.next;
  }
  return node ? passed.size : 0;
}
`,
    },
    {
      name: 'Takes the steps until the trains meet',
      js: `
function loopLength(head) {
  let slow = head, fast = head, steps = 0;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    steps++;
    if (slow === fast) return steps;
  }
  return 0;
}
`,
    },
    {
      name: 'Takes equal numbers for the same piece',
      js: `
function loopLength(head) {
  const reached = new Map();
  let step = 0;
  for (let node = head; node; node = node.next) {
    if (reached.has(node.value)) return step - reached.get(node.value);
    reached.set(node.value, step);
    step++;
  }
  return 0;
}
`,
    },
    {
      name: 'Leaves out the piece where it begins',
      js: `
function loopLength(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let length = 0;
      for (let node = slow.next; node !== slow; node = node.next) length++;
      return length;
    }
  }
  return 0;
}
`,
    },
    {
      name: 'Lets the fast train jump over the end',
      js: `
function loopLength(head) {
  let slow = head, fast = head;
  while (fast) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let length = 1;
      for (let node = slow.next; node !== slow; node = node.next) length++;
      return length;
    }
  }
  return 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting everything the train has passed', text: 'The number of different pieces is the length of the loop plus the way into it. It is right only when the train starts on the loop.', wrong: 'Counts the way into the loop as well', shows: { head: { cells: [1, 2, 3, 4], back: 2 } } },
    { title: 'Believing that the meeting tells the length', text: 'The trains meet after a number of steps that is a multiple of the length, so for a short way into a long loop it is right by luck. When the way in is longer than the loop, the multiple is too large.', wrong: 'Takes the steps until the trains meet', shows: { head: { cells: [1, 2, 3, 4], back: 3 } } },
    { title: 'Recognising a piece by its number', text: 'Two pieces can carry the same number. Put the node itself into the map or the set, and compare nodes with nodes.', wrong: 'Takes equal numbers for the same piece', shows: { head: { cells: [5, 2, 5], back: null } } },
    { title: 'Looking only one piece ahead', text: 'The fast train moves by two. Before it does, both the piece it stands on and the one behind it have to exist.', wrong: 'Lets the fast train jump over the end', shows: { head: { cells: [1, 2, 3], back: null } } },
  ],
  questions: [
    { q: 'Why can the fast train not jump over the slow one?', a: 'On the loop the distance between them changes by exactly 1 with each move, because one goes two pieces and the other one. A number that shrinks by 1 each time cannot get past 0 without being 0.' },
    { q: 'After how many steps do the two trains meet?', a: 'After the smallest multiple of the loop length that is not shorter than the way into the loop, and at least after one full length. At that moment the fast train is ahead by whole rounds.' },
    { q: 'How do I find where the loop begins once I know its length?', a: 'Send one train ahead by exactly that length and let a second one start at the head. Move both by one piece at a time. They meet at the first piece of the loop.' },
    { q: 'Does this also work for numbers that follow from each other by a rule?', a: 'Yes. Wherever each thing leads to exactly one next thing, such as a list, a game without choices or a generator of chance numbers, the way ends in a loop or stops, and the same walk measures it.' },
  ],
  related: ['does-the-list-run-in-a-circle', 'where-does-the-circle-begin', 'insert-into-a-sorted-ring'],
}
