const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const grouped = (digits) => digits.join('').replace(/\B(?=(\d{3})+$)/g, ',')

export default {
  rank: 9007,
  title: 'Add one to a number written as a list',
  also: ['plus one linked list', 'increment a number stored in a linked list', 'add 1 to a linked list, most significant digit first'],
  level: 'easy',
  parts: { 'linked-lists': 'two-lists' },
  tags: ['linked list', 'digit by digit'],
  topics: ['linked-lists'],
  about: 'The digits of a number hang in a linked list, the highest one first. Count on by one, although no arrow leads back.',

  task: [
    'Above the gate of a stadium hangs a row of boards, each with one digit. Together they show how many visitors have come in so far. The boards are a linked list: `head` is the highest digit, and each board knows only the next one on its right. So 2,038 is the list 2, 0, 3, 8.',
    'One more visitor comes in. Return the first board of the list that shows the new number. If it has one digit more than before, a new board comes in front.',
    'Only the number 0 itself begins with a 0. You may change the digits on the boards.',
  ],
  call: {
    name: 'oneMoreVisitor',
    takes: { head: { type: 'list', label: 'Digits, the highest first', min: 0, max: 9, least: 1, upTo: 9999, most: 8 } },
    gives: 'list',
    valid: ({ head }) => (head.length > 1 && head[0] === 0 ? 'Digits: only the number 0 may begin with a 0.' : undefined),
  },
  examples: [
    { in: { head: [9, 2, 9, 9] }, out: [9, 3, 0, 0], why: 'After 9,299 comes 9,300. The two 9s at the end become 0 and the 2 becomes a 3. The 9 in front stays.' },
    { in: { head: [9, 9, 9, 9, 9] }, out: [1, 0, 0, 0, 0, 0], why: 'After 99,999 comes 100,000, so a sixth board is needed in front.' },
    { in: { head: [4, 0, 6, 1, 8] }, out: [4, 0, 6, 1, 9], why: 'The last digit is no 9. It grows by one, and nothing else happens.' },
  ],
  limits: [
    { is: '1 to 9,999 digits', so: 'No number type holds that many digits. 64 bits are enough for 19 of them at most.' },
    { is: 'Each digit from 0 to 9', so: 'Adding 1 turns a 9 into a 0 and a handed-on 1. So at most one board grows, and the others only fall to 0.' },
  ],
  hints: [
    'Write down a few pairs: 1,299 and 1,300, 4,018 and 4,019, 999 and 1,000. Which boards change, and how?',
    'The boards that change are all at the end. Which board is the leftmost of them, and how do you recognise it?',
    'You walk from left to right and cannot go back. Which one board do you have to remember on the way, and when is it replaced by a later one?',
  ],
  asks: {
    views: { before: { type: 'list', label: 'before' }, after: { type: 'list', label: 'with one visitor more' } },
    *steps({ head }) {
      yield { say: 'The boards show 9,299. The arrows lead from the highest digit to the lowest.', before: { cells: head }, after: { cells: ['?', '?', '?', '?'] } }
      yield { say: 'Adding begins on the right. A board has one digit, so a 10 does not fit on it.', before: { cells: head, tone: { now: [3] } }, after: { cells: ['?', '?', '?', 10], tone: { bad: [3] } } }
      yield { say: 'The 9 becomes 0 and hands a 1 on to its left neighbour. But no arrow leads there.', before: { cells: head, tone: { now: [2, 3] } }, after: { cells: ['?', '?', '?', 0], tone: { now: [3] } } }
      yield { say: 'The new number is 9,300.', before: { cells: head, tone: { pair: [1, 2, 3] } }, after: { cells: [9, 3, 0, 0], tone: { good: [1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'The very first visitor', in: { head: [0] }, breaks: 'Taking a 0 for an empty list, as `while node.value` does. After 0 comes 1.' },
    { name: 'A single nine', in: { head: [9] }, breaks: 'Forgetting the new board. One digit becomes two here: 10.', catches: ['Has no board for a new first digit', 'Adds only to the last board'] },
    { name: 'The nines stand in front', in: { head: [9, 9, 4] }, breaks: 'Turning every 9 into a 0. These two do not change, because the 4 takes the 1 and hands nothing on.', catches: ['Makes a 0 of every 9'] },
    { name: 'A nine that stays and one that goes', in: { head: [3, 9, 5, 9] }, breaks: 'Treating all 9s alike. Right is 3,960: only the last one falls to 0.', catches: ['Makes a 0 of every 9', 'Adds only to the last board'] },
    { name: 'A zero takes the one', in: { head: [7, 0, 9, 9] }, breaks: 'Looking for a digit from 1 to 8. The 0 is below 9 as well and becomes 1, so 7,100 is right.', catches: ['Adds only to the last board', 'Returns the turned list'] },
    { name: 'Only the first digit grows', in: { head: [1, 9, 9, 9] }, breaks: 'Handing the 1 on only once. It runs through three boards and arrives at the very first one.', catches: ['Adds only to the last board'] },
    { name: 'Seventeen digits', in: { head: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 8] }, breaks: 'Making an ordinary number of the digits. In JavaScript whole numbers are exact only up to about 16 digits.', catches: ['Makes one large number of the boards'] },
    { name: 'The longest number of nines', size: 9999, make: 'worst', want: ({ head }) => [1, ...head.map(() => 0)], breaks: 'A recursion with one call for each board, or no new board in front. All 9,999 digits become 0.', catches: ['Has no board for a new first digit', 'Makes one large number of the boards'] },
    { name: 'Longest, all behind the first are 9', size: 9999, make: (r, n) => ({ head: [3, ...Array(n - 1).fill(9)] }), want: ({ head }) => [4, ...Array(head.length - 1).fill(0)], breaks: 'Walking from the head to the board before, again and again. That makes 50 million steps for one visitor.', catches: ['Adds only to the last board'] },
    { name: 'Longest, by chance', size: 9999, make: 'random', breaks: 'Returning the boards in the turned order. Digits by chance read differently from the other side.', catches: ['Returns the turned list', 'Makes a 0 of every 9'] },
  ],
  random: (r, n = r.int(1, 7)) => { const nines = r.chance(0.6) ? r.int(0, Math.min(n, 9)) : 0; return { head: range(0, n).map((i) => (i >= n - nines ? 9 : i || n === 1 ? r.pick([0, 9, r.int(0, 9)]) : r.int(1, 9))) } },
  worst: (n) => ({ head: Array(n).fill(9) }),

  approaches: [
    {
      id: 'turn-add-turn',
      name: 'Turn the list, add, turn it back',
      time: 'O(n)', space: 'O(1)',
      cost: 'Turning takes n steps each time, and the adding at most n more. That is three walks over the list, without any extra memory.',
      idea: [
        'On paper you add from the right. So make the right end the front: turn all arrows round, and the lowest digit is the first one.',
        'Now add as usual. As long as you meet a 9, write a 0 and go on with the 1 in your hand. The first digit that is no 9 takes it in. If there are only 9s, hang on a board with a 0 that can take it. At the end turn the list once more.',
      ],
      right: 'A 9 and a 1 make ten, which is a 0 on this board and a 1 for the next higher one. A digit below 9 grows by one and hands nothing on, so all higher digits stay. Turning twice gives back the old order, and a board that was hung on behind the highest digit then stands in front.',
      use: 'When you have a function for turning a list at hand, or when more than a 1 is to be added and carries can happen anywhere.',
      views: { boards: { type: 'list', label: 'the boards in the order of the arrows' } },
      *steps({ head }) {
        const low = [...head].reverse()
        const draw = (at, say, cells, tone = {}, node) => ({ at, say, vars: {}, boards: { cells: [...cells], tone, at: node === undefined ? {} : { node } } })
        yield draw([], `The boards show ${grouped(head)}. The 1 has to come in on the right, and the arrows begin on the left.`, head)
        yield draw('turn', 'Turn all arrows round. Now the lowest digit comes first, and the walk goes the way the 1 goes.', low, { now: [0] }, 0)
        let i = 0
        while (low[i] === 9) {
          low[i++] = 0
          const more = i === low.length
          if (more) low.push(0)
          yield draw(['carry', ...(more ? ['new'] : [])], `9 + 1 is 10: a 0 stays here, and the 1 goes on.${more ? ' There is no board left, so a new one with a 0 is hung on.' : ''}`, low, { kept: range(0, i), now: [i] }, i)
        }
        low[i]++
        yield draw('raise', `${low[i] - 1} + 1 is ${low[i]}. No 1 is left over, so ${i === low.length - 1 ? 'that was all' : 'the boards behind it stay as they are'}.`, low, { kept: range(0, i), good: [i] }, i)
        const out = [...low].reverse()
        yield draw('back', `Turn the list back and return it: ${grouped(out)}.`, out, { good: range(0, out.length) })
        return out
      },
      code: {
        python: `
def turned(head):
    before = None
    while head:
        rest = head.next
        head.next = before
        before, head = head, rest
    return before

def one_more_visitor(head):
    lowest = turned(head)               #@ turn
    node = lowest                       #@ turn
    while node.value == 9:
        node.value = 0                  #@ carry
        if not node.next:
            node.next = ListNode(0)     #@ new
        node = node.next                #@ carry
    node.value += 1                     #@ raise
    return turned(lowest)               #@ back
`,
        js: `
function turned(head) {
  let before = null;
  while (head) {
    const rest = head.next;
    head.next = before;
    before = head;
    head = rest;
  }
  return before;
}

function oneMoreVisitor(head) {
  const lowest = turned(head);                     //@ turn
  let node = lowest;                               //@ turn
  while (node.value === 9) {
    node.value = 0;                                //@ carry
    if (!node.next) node.next = new ListNode(0);   //@ new
    node = node.next;                              //@ carry
  }
  node.value++;                                    //@ raise
  return turned(lowest);                           //@ back
}
`,
        java: `
class Solution {
  static ListNode turned(ListNode head) {
    ListNode before = null;
    while (head != null) {
      ListNode rest = head.next;
      head.next = before;
      before = head;
      head = rest;
    }
    return before;
  }

  static ListNode oneMoreVisitor(ListNode head) {
    ListNode lowest = turned(head);                //@ turn
    ListNode node = lowest;                        //@ turn
    while (node.value == 9) {
      node.value = 0;                              //@ carry
      if (node.next == null) node.next = new ListNode(0);   //@ new
      node = node.next;                            //@ carry
    }
    node.value++;                                  //@ raise
    return turned(lowest);                         //@ back
  }
}
`,
        cpp: `
ListNode* turned(ListNode* head) {
  ListNode* before = nullptr;
  while (head) {
    ListNode* rest = head->next;
    head->next = before;
    before = head;
    head = rest;
  }
  return before;
}

ListNode* oneMoreVisitor(ListNode* head) {
  ListNode* lowest = turned(head);                 //@ turn
  ListNode* node = lowest;                         //@ turn
  while (node->value == 9) {
    node->value = 0;                               //@ carry
    if (!node->next) node->next = new ListNode(0); //@ new
    node = node->next;                             //@ carry
  }
  node->value++;                                   //@ raise
  return turned(lowest);                           //@ back
}
`,
      },
    },
    {
      id: 'last-board-below-nine',
      name: 'Remember the last board that is no 9',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over all n boards, and then once more over the 9s at the end. No arrow is turned.',
      idea: [
        'The 1 runs through the 9s at the end and stops at the first digit from the right that is no 9. Seen from the left, that is the **last** digit that is no 9. So you can find it while walking forwards: each time you meet such a digit, it takes the place of the one remembered before.',
        'At the end of the list the remembered board grows by one, and all boards behind it are 9s and become 0. Put a board with a 0 in front before you start. If all digits are 9, it is the one that is remembered, and it becomes the new first digit.',
      ],
      right: 'Behind the remembered board there are only 9s, or a later board would have been remembered. Adding 1 turns exactly these into 0 and hands a 1 to the remembered one. That digit is 8 at most, so it becomes 9 at most, and nothing is handed on any farther.',
      use: 'The shortest answer, in one walk. It works for adding 1 only. For larger numbers you need the digits from the right.',
      views: { boards: { type: 'list', label: 'the boards, with an extra 0 in front' } },
      *steps({ head }) {
        const cells = [0, ...head], n = cells.length
        let last = 0
        const draw = (at, say, tone = {}, node = null) => ({ at, say, vars: {}, boards: { cells: [...cells], tone, at: { last, node } } })
        yield draw('front', 'Put a 0 in front. It does not change the number, and it is the first board to remember.', { pair: [0] })
        for (let i = 1; i < n; i++) {
          if (cells[i] === 9) yield draw([], `A 9 cannot take a 1 in. Keep the ${cells[last]} in mind.`, { now: [i], pair: [last] }, i)
          else {
            const old = last
            last = i
            yield draw('found', `${cells[i]} is below 9 and stands farther right than the ${cells[old]}. Remember this one instead.`, { pair: [i], gone: old ? [old] : [] }, i)
          }
        }
        cells[last]++
        yield draw('raise', `The walk is over. Behind the ${cells[last] - 1} there ${n - 1 === last ? 'is no 9' : 'are only 9s'}, so the 1 ends up here: it becomes ${cells[last]}.`, { good: [last], now: range(last + 1, n) })
        if (last < n - 1) {
          cells.fill(0, last + 1)
          yield draw('zero', `The ${n - 1 - last === 1 ? '9 behind it becomes' : `${n - 1 - last} boards behind it become`} 0.`, { good: [last], now: range(last + 1, n) })
        }
        const out = cells[0] ? cells : cells.slice(1)
        yield draw(cells[0] ? 'longer' : 'end', cells[0] ? `The extra board shows a 1 now, so it belongs to the number: ${grouped(out)}.` : `The extra board is still 0, so leave it out: ${grouped(out)}.`, { good: range(cells[0] ? 0 : 1, n), gone: cells[0] ? [] : [0] })
        return out
      },
      code: {
        python: `
def one_more_visitor(head):
    front = ListNode(0, head)       #@ front
    last, node = front, head        #@ front
    while node:
        if node.value != 9:
            last = node             #@ found
        node = node.next
    last.value += 1                 #@ raise
    node = last.next
    while node:
        node.value = 0              #@ zero
        node = node.next            #@ zero
    if front.value == 1:
        return front                #@ longer
    return head                     #@ end
`,
        js: `
function oneMoreVisitor(head) {
  const front = new ListNode(0, head);         //@ front
  let last = front;                            //@ front
  for (let node = head; node; node = node.next) {
    if (node.value !== 9) last = node;         //@ found
  }
  last.value++;                                //@ raise
  for (let node = last.next; node; node = node.next) {
    node.value = 0;                            //@ zero
  }
  if (front.value === 1) return front;         //@ longer
  return head;                                 //@ end
}
`,
        java: `
class Solution {
  static ListNode oneMoreVisitor(ListNode head) {
    ListNode front = new ListNode(0, head);    //@ front
    ListNode last = front;                     //@ front
    for (ListNode node = head; node != null; node = node.next) {
      if (node.value != 9) last = node;        //@ found
    }
    last.value++;                              //@ raise
    for (ListNode node = last.next; node != null; node = node.next) {
      node.value = 0;                          //@ zero
    }
    if (front.value == 1) return front;        //@ longer
    return head;                               //@ end
  }
}
`,
        cpp: `
ListNode* oneMoreVisitor(ListNode* head) {
  ListNode* front = new ListNode(0, head);     //@ front
  ListNode* last = front;                      //@ front
  for (ListNode* node = head; node; node = node->next) {
    if (node->value != 9) last = node;         //@ found
  }
  last->value++;                               //@ raise
  for (ListNode* node = last->next; node; node = node->next) {
    node->value = 0;                           //@ zero
  }
  if (front->value == 1) return front;         //@ longer
  return head;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds only to the last board',
      js: `
function oneMoreVisitor(head) {
  let node = head;
  while (node.next) node = node.next;
  node.value = (node.value + 1) % 10;
  return head;
}
`,
    },
    {
      name: 'Makes a 0 of every 9',
      js: `
function oneMoreVisitor(head) {
  const front = new ListNode(0, head);
  let last = front;
  for (let node = head; node; node = node.next) if (node.value !== 9) last = node;
  last.value++;
  for (let node = head; node; node = node.next) if (node.value === 9 && node !== last) node.value = 0;
  return front.value ? front : head;
}
`,
    },
    {
      name: 'Has no board for a new first digit',
      js: `
function oneMoreVisitor(head) {
  let last = null;
  for (let node = head; node; node = node.next) if (node.value !== 9) last = node;
  if (last) last.value++;
  for (let node = last ? last.next : head; node; node = node.next) node.value = 0;
  return head;
}
`,
    },
    {
      name: 'Returns the turned list',
      js: `
function oneMoreVisitor(head) {
  let before = null;
  while (head) { const rest = head.next; head.next = before; before = head; head = rest; }
  let node = before;
  while (node.value === 9) {
    node.value = 0;
    if (!node.next) node.next = new ListNode(0);
    node = node.next;
  }
  node.value++;
  return before;
}
`,
    },
    {
      name: 'Makes one large number of the boards',
      js: `
function oneMoreVisitor(head) {
  let number = 0;
  for (let node = head; node; node = node.next) number = number * 10 + node.value;
  const front = new ListNode(0);
  let last = front;
  for (const digit of String(number + 1)) { last.next = new ListNode(Number(digit)); last = last.next; }
  return front.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing the last board and nothing else', text: 'In nine of ten cases that is right, so a quick test does not show it. But when the last digit is 9, the 1 has to go on to the left, through every other 9 that stands there.', wrong: 'Adds only to the last board', shows: { head: [1, 9] } },
    { title: 'Turning all 9s into 0', text: 'Only the 9s **behind** the board that grows are passed by the 1. A 9 farther left never notices anything. So begin writing zeros at the remembered board and not at the head.', wrong: 'Makes a 0 of every 9', shows: { head: [9, 1] } },
    { title: 'No board for the new digit', text: '9, 99 and 999 are the only kind of number that gets longer, and they are easy to overlook. An extra board with a 0 in front takes the 1 in without a case of its own.', wrong: 'Has no board for a new first digit', shows: { head: [9, 9, 9] } },
    { title: 'Forgetting to turn back', text: 'After turning the list once the lowest digit is in front. If you return it like that, 13 becomes 41 and not 14. Numbers that read the same both ways hide the mistake.', wrong: 'Returns the turned list', shows: { head: [1, 3] } },
    { title: 'Going over an ordinary number', text: 'Digits to number, add 1, number to digits: that works up to about 16 digits in JavaScript and 19 in Java and C++. Beyond that digits are lost, and no error says so.' },
  ],
  questions: [
    { q: 'Can recursion add the one?', a: 'Yes. Each call first asks the next board and gets back whether a 1 comes in from there. It is short to write, but it needs one open call for each board, and with some thousand digits Python and others stop with an error.' },
    { q: 'How would I add 7 instead of 1?', a: 'Not with the remembered board: 4 + 7 hands a 1 on as well, although 4 is no 9. Turn the list, add the 7 to the first board and carry on as on paper. After the first board only a 0 or a 1 is handed on.' },
    { q: 'Can Python just make a number out of it?', a: 'Python calculates with any length. But since version 3.11 it refuses to read a text of more than 4,300 digits as a number unless you raise that limit, and turning digits into a number and back takes far longer than one walk.' },
    { q: 'How do I take one away instead?', a: 'The other way round: remember the last board that is no 0, take 1 away from it, and make all the 0s behind it 9. If the first digit falls to 0, its board is left out, but the number 0 itself keeps one.' },
  ],
  related: ['add-one-to-a-row-of-digits', 'add-numbers-written-as-lists', 'reverse-a-linked-list'],
}
