const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairsOf = (head) => range(0, head.length / 2).map((i) => head[i] + head[head.length - 1 - i])
const most = (list) => list.reduce((a, b) => (b > a ? b : a), 0)

export default {
  rank: 9008,
  title: 'Largest pair sum from both ends of a list',
  known: ['slow and fast pointer'],
  also: ['maximum twin sum of a linked list', 'pair the first with the last node', 'twin nodes'],
  level: 'easy',
  sections: ['stacks-and-queues', 'two-pointers'],
  parts: { 'linked-lists': 'fast-and-slow-pointers', 'two-pointers': 'from-both-ends' },
  tags: ['linked list', 'fast and slow pointers', 'stack'],
  topics: ['linked-lists', 'stacks'],
  about: 'The first node belongs to the last one, the second to the last but one. Find the pair with the largest sum.',

  task: [
    'Children stand in a line in front of a playground full of seesaws. The line is a linked list: `head` is the first child, and the value of a node is the weight of the child in kilograms.',
    'They sit down in pairs, always one from the front and one from the back: the first child with the last one, the second with the last but one, and so on. The number of children is even, so nobody is left over.',
    'Return how much weight a seesaw has to bear at most, which is the largest sum of such a pair. You may change the arrows of the list.',
  ],
  call: {
    name: 'heaviestPair',
    takes: { head: { type: 'list', label: 'Weights, the first child first', min: 8, max: 150, least: 2, upTo: 50000, most: 10 } },
    gives: 'int',
    valid: ({ head }) => (head.length % 2 ? 'The number of children has to be even.' : undefined),
  },
  examples: [
    { in: { head: [41, 27, 55, 38, 63, 19] }, out: 93, why: 'The pairs are 41 + 19 = 60, 27 + 63 = 90 and 55 + 38 = 93. The two heaviest children, 63 and 55, do not sit together.' },
    { in: { head: [20, 35, 62, 17, 48, 26, 71, 33] }, out: 106, why: 'The second child weighs 35 and the last but one 71. The other three pairs make 53, 88 and 65.' },
  ],
  limits: [
    { is: '2 to 50,000 children', so: 'Walking to the partner anew for each child would take more than 600 million steps.' },
    { is: 'Weights from 8 to 150', so: 'No sum is above 300, so any whole number type will do.' },
  ],
  hints: [
    'The first child can be reached at once. What makes it hard to get from there to the last one, and then to the last but one?',
    'Begin with the two children in the middle of the line instead. They stand side by side. Where are the partners of the next pair?',
    'From the middle one walker has to go forwards and the other one backwards. What do you have to do with the front half on the way to the middle?',
  ],
  asks: {
    views: { line: { type: 'list', label: 'the line of children' } },
    *steps({ head }) {
      const draw = (say, tone = {}) => ({ say, line: { cells: head, tone } })
      yield draw('Six children stand in line, and three seesaws wait.')
      yield draw('The first one sits down with the last one: 41 + 19 = 60.', { pair: [0, 5] })
      yield draw('The second one with the last but one: 27 + 63 = 90.', { gone: [0, 5], pair: [1, 4] })
      yield draw('The two in the middle make 55 + 38 = 93. That is the most a seesaw has to bear.', { gone: [0, 1, 4, 5], good: [2, 3] })
      yield draw('63 and 55 would make 118, but these two do not sit together.', { bad: [2, 4] })
    },
  },
  hidden: [
    { name: 'Two children', in: { head: [12, 90] }, breaks: 'Leaving out a node in the middle, as for an odd number. These two are the only pair.', catches: ['Leaves one child out in the middle'] },
    { name: 'The heavy pair sits outside', in: { head: [80, 10, 20, 75] }, breaks: 'Pairing each child with its neighbour. Then the 80 sits with the 10, and the largest sum is 95 and not 155.', catches: ['Pairs children who stand side by side', 'Leaves one child out in the middle'] },
    { name: 'The heavy pair sits in the middle', in: { head: [10, 80, 75, 20] }, breaks: 'Looking at the first and the last child only. They make 30, and the two between them 155.', catches: ['Looks only at the first and the last', 'Pairs children who stand side by side'] },
    { name: 'Two heavy ones in front', in: { head: [140, 130, 9, 12] }, breaks: 'Adding the two largest weights. 140 and 130 both stand in the front half, so they never meet.', catches: ['Adds the two heaviest', 'Pairs children who stand side by side'] },
    { name: 'From light to heavy', in: { head: [10, 20, 30, 40, 50, 60] }, breaks: 'Putting the halves together without turning one. Each right pair makes 70 here, but 30 + 60 would be 90.', catches: ['Pairs the halves in the same direction', 'Adds the two heaviest'] },
    { name: 'All weigh the same', in: { head: [44, 44, 44, 44, 44, 44] }, breaks: 'Starting with a best sum that is too large, or returning a single weight. Every pair makes 88.' },
    { name: 'The lightest and the heaviest', in: { head: [150, 8, 8, 150] }, breaks: 'Pairs that are off by one place. The two of 150 stand at the very ends and make 300 together.', catches: ['Leaves one child out in the middle', 'Pairs the halves in the same direction'] },
    { name: 'Largest size, from light to heavy', size: 50000, make: (r, m, n = m + (m % 2)) => ({ head: range(0, n).map((i) => 8 + Math.floor((143 * i) / n)) }), breaks: 'Halves that run in the same direction. The heaviest of both halves would meet, and no right pair weighs that much.', catches: ['Pairs the halves in the same direction', 'Adds the two heaviest'] },
    { name: 'Largest size, two in the middle', size: 50000, make: (r, m, n = m + (m % 2)) => ({ head: range(0, n).map((i) => (i === n / 2 || i === n / 2 - 1 ? 150 : r.int(8, 99))) }), want: () => 300, breaks: 'A middle that is off by one. Only the 25,000th and the 25,001st child weigh 150, and they sit together.', catches: ['Looks only at the first and the last', 'Leaves one child out in the middle'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Recursion down to the end of the line. 50,000 calls inside each other are too many in most languages.', catches: ['Looks only at the first and the last'] },
  ],
  random: (r, m = 2 * r.int(1, 5), n = m + (m % 2)) => ({ head: r.ints(n, 8, 150) }),
  worst: (m, n = m + (m % 2)) => ({ head: range(0, n).map((i) => 8 + ((i * 37) % 143)) }),

  approaches: [
    {
      id: 'copy-to-array',
      name: 'Copy the weights into an array',
      time: 'O(n)', space: 'O(n)',
      cost: 'n steps to copy and n / 2 to add. The array holds all n weights a second time.',
      idea: 'In a linked list nobody can go back, in an array you can jump to every place. So write all weights into an array first. Then one finger begins at the left end and one at the right end. Add what they point at, move both inwards by one place, and keep the largest sum.',
      right: 'If the left finger has moved i places from the front, the right one has moved i places from the back. That is exactly the rule for who sits with whom. They stop when they pass each other, and by then every child has been counted in one pair.',
      use: 'When memory does not matter. It is the quickest one to write, and hard to get wrong.',
      views: { weights: { type: 'row', label: 'weights', index: false } },
      *steps({ head }) {
        let best = 0
        const n = head.length
        yield { at: 'copy', say: `Walk along the line once and write down the ${n} weights.`, vars: {}, weights: { cells: head, tone: { now: range(0, n) } } }
        for (let left = 0, right = n - 1; left < right; left++, right--) {
          const sum = head[left] + head[right], old = best
          best = Math.max(best, sum)
          yield { at: 'pair', say: `${head[left]} + ${head[right]} = ${sum}${left === 0 ? ', the first sum.' : sum > old ? `, more than ${old}.` : sum === old ? ', as much as before.' : `, not more than ${old}.`}`, vars: { best }, weights: { cells: head, at: { left, right }, tone: { now: [left, right], gone: [...range(0, left), ...range(right + 1, n)] } } }
        }
        yield { at: 'end', say: `The fingers have passed each other. A seesaw has to bear ${best} at most.`, vars: { best }, weights: { cells: head, tone: { good: range(0, n).filter((i) => head[i] + head[n - 1 - i] === best) } } }
        return best
      },
      code: {
        python: `
def heaviest_pair(head):
    weights = []
    while head:
        weights.append(head.value)                      #@ copy
        head = head.next                                #@ copy
    best, left, right = 0, 0, len(weights) - 1
    while left < right:
        best = max(best, weights[left] + weights[right])   #@ pair
        left, right = left + 1, right - 1
    return best                                         #@ end
`,
        js: `
function heaviestPair(head) {
  const weights = [];
  for (let node = head; node; node = node.next) weights.push(node.value);   //@ copy
  let best = 0;
  for (let left = 0, right = weights.length - 1; left < right; left++, right--) {
    best = Math.max(best, weights[left] + weights[right]);   //@ pair
  }
  return best;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int heaviestPair(ListNode head) {
    List<Integer> weights = new ArrayList<>();
    for (ListNode node = head; node != null; node = node.next) weights.add(node.value);   //@ copy
    int best = 0;
    for (int left = 0, right = weights.size() - 1; left < right; left++, right--) {
      best = Math.max(best, weights.get(left) + weights.get(right));   //@ pair
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int heaviestPair(ListNode* head) {
  vector<int> weights;
  for (ListNode* node = head; node; node = node->next) weights.push_back(node->value);   //@ copy
  int best = 0;
  for (int left = 0, right = (int)weights.size() - 1; left < right; left++, right--) {
    best = max(best, weights[left] + weights[right]);   //@ pair
  }
  return best;                                          //@ end
}
`,
      },
    },
    {
      id: 'front-half-on-a-stack',
      name: 'Put the front half on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'The fast walker needs n / 2 rounds to get to the end, and the back half takes as many again. The stack holds half of the weights.',
      idea: [
        'The back half can be read in its own order. Only the front half is needed backwards, and that is what a stack is for: what went in last comes out first.',
        'Let two walkers start together, one of them twice as fast. In every round the weight under the slow one goes on the stack. When the fast one is at the end, the slow one stands on the first child of the back half. From now on take one weight off the stack for each child you pass.',
      ],
      right: 'The child nearest to the middle went on the stack last, so it meets the first child of the back half, and these two stand side by side in the middle. With each step both move outwards by one, one on the stack and one in the list. So partners always meet, and the stack is empty exactly when the list ends.',
      use: 'When the list must not be changed but half of the memory is to be saved, or when the line arrives piece by piece.',
      views: { line: { type: 'list', label: 'the line of children' }, stack: { type: 'stack', label: 'front half' } },
      *steps({ head }) {
        const n = head.length, stack = []
        let slow = 0, fast = 0, best = 0
        const draw = (at, say, tone = {}, mark = {}, vars = {}) => ({ at, say, vars, line: { cells: head, tone, at: { slow: slow < n ? slow : null, fast: fast < n ? fast : null } }, stack: { cells: [...stack], tone: mark } })
        yield draw('begin', 'Both walkers begin with the first child. The stack is empty.')
        while (fast < n) {
          stack.push(head[slow])
          slow++
          fast += 2
          yield draw('push', `Put the ${stack.at(-1)} on the stack. The slow one goes to the ${head[slow]}, the fast one ${fast < n ? `two steps, to the ${head[fast]}` : 'off the end'}.`, { kept: range(0, slow), now: [slow] }, { now: [stack.length - 1] })
        }
        while (slow < n) {
          const top = stack.at(-1), old = best
          best = Math.max(best, top + head[slow])
          const mate = n - 1 - slow
          yield draw([], `On top lies the ${top}, the partner of the ${head[slow]}.`, { kept: range(0, mate), pair: [mate, slow], gone: range(mate + 1, slow) }, { pair: [stack.length - 1] }, old ? { best: old } : {})
          stack.pop()
          slow++
          yield draw('pair', `${top} + ${head[slow - 1]} = ${top + head[slow - 1]}. ${top + head[slow - 1] > old ? 'That is the largest so far.' : `The best stays ${old}.`}`, { kept: range(0, mate), gone: range(mate, slow) }, {}, { best })
        }
        yield draw('end', `The stack is empty and the line has ended. The answer is ${best}.`, { good: range(0, n).filter((i) => head[i] + head[n - 1 - i] === best) }, {}, { best })
        return best
      },
      code: {
        python: `
def heaviest_pair(head):
    stack, slow, fast = [], head, head                  #@ begin
    while fast:
        stack.append(slow.value)                        #@ push
        slow, fast = slow.next, fast.next.next          #@ push
    best = 0
    while slow:
        best = max(best, stack.pop() + slow.value)      #@ pair
        slow = slow.next                                #@ pair
    return best                                         #@ end
`,
        js: `
function heaviestPair(head) {
  const stack = [];                                     //@ begin
  let slow = head, fast = head;                         //@ begin
  while (fast) {
    stack.push(slow.value);                             //@ push
    slow = slow.next;                                   //@ push
    fast = fast.next.next;                              //@ push
  }
  let best = 0;
  while (slow) {
    best = Math.max(best, stack.pop() + slow.value);    //@ pair
    slow = slow.next;                                   //@ pair
  }
  return best;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int heaviestPair(ListNode head) {
    Deque<Integer> stack = new ArrayDeque<>();          //@ begin
    ListNode slow = head, fast = head;                  //@ begin
    while (fast != null) {
      stack.push(slow.value);                           //@ push
      slow = slow.next;                                 //@ push
      fast = fast.next.next;                            //@ push
    }
    int best = 0;
    while (slow != null) {
      best = Math.max(best, stack.pop() + slow.value);  //@ pair
      slow = slow.next;                                 //@ pair
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int heaviestPair(ListNode* head) {
  vector<int> stack;                                    //@ begin
  ListNode *slow = head, *fast = head;                  //@ begin
  while (fast) {
    stack.push_back(slow->value);                       //@ push
    slow = slow->next;                                  //@ push
    fast = fast->next->next;                            //@ push
  }
  int best = 0;
  while (slow) {
    best = max(best, stack.back() + slow->value);       //@ pair
    stack.pop_back();                                   //@ pair
    slow = slow->next;                                  //@ pair
  }
  return best;                                          //@ end
}
`,
      },
    },
    {
      id: 'turn-the-front-half',
      name: 'Turn the front half on the way',
      time: 'O(n)', space: 'O(1)',
      cost: 'n / 2 rounds to the middle and n / 2 from there outwards. Nothing is stored, because the order is kept in the arrows themselves.',
      idea: [
        'The stack only remembered the way back. The nodes can do that themselves: whenever the slow walker leaves a child, it turns the arrow of this child round, towards the front of the line.',
        'In the middle two lists begin. One leads from the last child of the front half back to the first one, the other one forwards to the end. Walk through both at the same time, from the inside outwards, and add what you meet.',
      ],
      right: 'When the fast walker has left the line, the slow one has turned n / 2 arrows. The child at the start of the turned half and the one at the start of the other half stand side by side in the middle, so they are partners. After i more steps both are i places farther out, one to the left and one to the right, and partners again. Both halves are equally long, so they end together.',
      use: 'When memory is short and the arrows may be changed. If the list is needed afterwards, turn the front half back in the same way.',
      views: { line: { type: 'list', label: 'the line of children' } },
      *steps({ head }) {
        const n = head.length, next = range(0, n).map((i) => (i + 1 < n ? i + 1 : null))
        let front = null, slow = 0, fast = 0, best = 0
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, line: { cells: head, next: [...next], tone, at: { front, slow: slow !== null && slow < n ? slow : null, fast: fast < n ? fast : null } } })
        yield draw('begin', 'Both walkers begin with the first child. All arrows lead to the right.')
        while (fast < n) {
          fast += 2
          next[slow] = front
          front = slow++
          yield draw('turn', `Turn the arrow of the ${head[front]} round: it ${next[front] === null ? 'leads nowhere, because nobody stands before it' : `leads to the ${head[next[front]]}`}. The fast walker ${fast < n ? `is on the ${head[fast]}` : 'has left the line'}.`, { now: [front] })
        }
        while (slow < n) {
          const sum = head[front] + head[slow], old = best
          best = Math.max(best, sum)
          yield draw('pair', `${head[front]} + ${head[slow]} = ${sum}. ${old === 0 ? 'These two stand side by side in the middle.' : sum > old ? `That is more than ${old}.` : `${old} is still the largest.`}`, { pair: [front, slow], gone: range(front + 1, slow) }, { best })
          front = next[front]
          slow++
        }
        yield draw('end', `Both halves are at their end. A seesaw has to bear ${best}.`, { good: range(0, n).filter((i) => head[i] + head[n - 1 - i] === best) }, { best })
        return best
      },
      code: {
        python: `
def heaviest_pair(head):
    front, slow, fast = None, head, head                #@ begin
    while fast:
        fast = fast.next.next                           #@ turn
        rest = slow.next                                #@ turn
        slow.next = front                               #@ turn
        front, slow = slow, rest                        #@ turn
    best = 0
    while slow:
        best = max(best, front.value + slow.value)      #@ pair
        front, slow = front.next, slow.next
    return best                                         #@ end
`,
        js: `
function heaviestPair(head) {
  let front = null, slow = head, fast = head;           //@ begin
  while (fast) {
    fast = fast.next.next;                              //@ turn
    const rest = slow.next;                             //@ turn
    slow.next = front;                                  //@ turn
    front = slow;                                       //@ turn
    slow = rest;                                        //@ turn
  }
  let best = 0;
  while (slow) {
    best = Math.max(best, front.value + slow.value);    //@ pair
    front = front.next;
    slow = slow.next;
  }
  return best;                                          //@ end
}
`,
        java: `
class Solution {
  static int heaviestPair(ListNode head) {
    ListNode front = null, slow = head, fast = head;    //@ begin
    while (fast != null) {
      fast = fast.next.next;                            //@ turn
      ListNode rest = slow.next;                        //@ turn
      slow.next = front;                                //@ turn
      front = slow;                                     //@ turn
      slow = rest;                                      //@ turn
    }
    int best = 0;
    while (slow != null) {
      best = Math.max(best, front.value + slow.value);  //@ pair
      front = front.next;
      slow = slow.next;
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int heaviestPair(ListNode* head) {
  ListNode *front = nullptr, *slow = head, *fast = head;   //@ begin
  while (fast) {
    fast = fast->next->next;                            //@ turn
    ListNode* rest = slow->next;                        //@ turn
    slow->next = front;                                 //@ turn
    front = slow;                                       //@ turn
    slow = rest;                                        //@ turn
  }
  int best = 0;
  while (slow) {
    best = max(best, front->value + slow->value);       //@ pair
    front = front->next;
    slow = slow->next;
  }
  return best;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the two heaviest',
      js: `
function heaviestPair(head) {
  let first = 0, second = 0;
  for (let node = head; node; node = node.next) {
    if (node.value > first) { second = first; first = node.value; }
    else if (node.value > second) second = node.value;
  }
  return first + second;
}
`,
    },
    {
      name: 'Pairs the halves in the same direction',
      js: `
function heaviestPair(head) {
  let slow = head, fast = head;
  while (fast) { slow = slow.next; fast = fast.next.next; }
  let best = 0;
  for (let front = head; slow; front = front.next, slow = slow.next) best = Math.max(best, front.value + slow.value);
  return best;
}
`,
    },
    {
      name: 'Looks only at the first and the last',
      js: `
function heaviestPair(head) {
  let node = head;
  while (node.next) node = node.next;
  return head.value + node.value;
}
`,
    },
    {
      name: 'Leaves one child out in the middle',
      js: `
function heaviestPair(head) {
  const stack = [];
  let slow = head, fast = head, best = 0;
  while (fast) { stack.push(slow.value); slow = slow.next; fast = fast.next.next; }
  slow = slow.next;
  while (slow) { best = Math.max(best, stack.pop() + slow.value); slow = slow.next; }
  return best;
}
`,
    },
    {
      name: 'Pairs children who stand side by side',
      js: `
function heaviestPair(head) {
  let best = 0;
  for (let node = head; node; node = node.next.next) best = Math.max(best, node.value + node.next.value);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the two largest values', text: 'Who sits with whom is fixed by the places in the line. The two heaviest children are partners only if they stand equally far from the two ends, and that is rare.', wrong: 'Adds the two heaviest', shows: { head: [50, 60, 10, 20] } },
    { title: 'Two halves that run the same way', text: 'After finding the middle it is tempting to walk through both halves from left to right. Then the first child meets the first one of the back half and not the last child of the line. One of the halves has to be read backwards.', wrong: 'Pairs the halves in the same direction', shows: { head: [50, 60, 10, 20] } },
    { title: 'A rule for odd lengths', text: 'If you test whether a list reads the same both ways, the node in the middle of an odd list is left out. Here the number is even, and nobody may be left out. One step too far in the middle moves all pairs by one.', wrong: 'Leaves one child out in the middle', shows: { head: [50, 60, 10, 20] } },
    { title: 'Moving the fast walker too late', text: 'When you turn arrows on the way, move the fast walker **before** you turn the arrow of the slow one. In the first round both stand on the same child. If its arrow is turned already, the fast one walks off to nowhere.' },
  ],
  questions: [
    { q: 'Why does the walk begin in the middle and not at the ends?', a: 'For the largest sum it does not matter in which order the pairs come. From the middle both partners can be reached by going forwards in two lists. From the ends one of them would have to go backwards.' },
    { q: 'Is it better to turn the front half or the back half?', a: 'Both work. The front half can be turned while you look for the middle, so it saves a walk. The back half is the better choice if the first node has to stay the head of a list that others still use.' },
    { q: 'What if the number of nodes is odd?', a: 'Then the node in the middle has no partner, and the task has to say what it counts. The fast walker ends on the last node instead of behind it, and the slow one on the middle, so you can treat that node apart.' },
    { q: 'Could I use recursion?', a: 'Yes: go down to the last child and add on the way back, while a second name walks forwards from the head. It is short, but each child needs an open call, and a line of some ten thousand children is too deep for most languages.' },
  ],
  related: ['is-a-linked-list-a-palindrome', 'fold-a-linked-list', 'middle-of-a-linked-list'],
}
