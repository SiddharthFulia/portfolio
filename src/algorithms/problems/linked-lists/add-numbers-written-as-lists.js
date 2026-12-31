const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => range(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const number = (digits) => [...digits].reverse().join('')
const whole = (digits) => digits.length === 1 || digits.at(-1) !== 0
// Two numbers above each other, ones on the left.
const above = (a, b) => ({ cells: [...a, ...b], next: [...chain(a.length), ...chain(b.length).map((x) => (x === null ? null : x + a.length))], row: [...a.map(() => 0), ...b.map(() => 1)] })
const PLACES = ['ones', 'tens', 'hundreds', 'thousands']
const place = (i) => PLACES[i] ?? `digits at place ${i + 1}`

export default {
  rank: 114,
  title: 'Add two numbers written as linked lists',
  known: ['long addition', 'ripple carry'],
  also: ['add two numbers', 'sum of two linked lists', 'big number addition'],
  level: 'medium',
  tags: ['linked list', 'digit by digit', 'maths', 'simulation'],
  topics: ['linked-lists'],
  about: 'Two numbers are stored digit by digit, the last digit first. Return their sum in the same form.',

  task: [
    'A number too long for any number type is kept as a linked list with one digit in each node. The ones come first, then the tens, and so on, so 957 is the list 7, 5, 9.',
    'You get two such numbers `a` and `b` and return their sum as a list of the same kind. The numbers may differ in length. No number has a needless 0 as its last node, only the number 0 itself is a single 0.',
  ],
  call: {
    name: 'addLists',
    takes: {
      a: { type: 'list', label: 'First number, ones first', min: 0, max: 9, least: 1, upTo: 100000, most: 6 },
      b: { type: 'list', label: 'Second number, ones first', min: 0, max: 9, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'list',
    valid: ({ a, b }) => (whole(a) && whole(b) ? undefined : 'A number may not end with a needless 0, for it is the highest digit.'),
  },
  examples: [
    { in: { a: [7, 5, 9], b: [4, 6] }, out: [1, 2, 0, 1], why: '957 + 64 = 1021. The sum has one digit more than the longer number.' },
    { in: { a: [2, 4], b: [3, 1] }, out: [5, 5], why: '42 + 13 = 55. No column reaches ten, so nothing is carried.' },
    { in: { a: [0], b: [8, 0, 1] }, out: [8, 0, 1], why: '0 + 108 = 108. The number 0 is a list with a single node.' },
  ],
  limits: [
    { is: '1 to 100,000 digits in each number', so: 'A 64-bit number holds 19 digits at most, and a floating point number is exact up to 15.' },
    { is: 'Digits from 0 to 9', so: 'Two digits and a carry make 19 at the most, so the carry is never more than 1.' },
  ],
  hints: [
    'How do you add two long numbers on paper? At which end do you begin?',
    'The order of the lists is a gift: the ones stand right at the front. What has to go along from one column to the next?',
    'Go on as long as there is a digit in one of the lists or something is still carried. A missing digit counts as 0.',
  ],
  asks: {
    views: { numbers: { type: 'list', label: 'a above, b below, ones first' }, sum: { type: 'list', label: 'the sum, ones first' } },
    *steps({ a, b }) {
      const both = above(a, b), all = [1, 2, 0, 1]
      const draw = (say, tone = {}, cells = [], mark = {}) => ({ say, numbers: { ...both, tone }, sum: { cells, next: chain(cells.length), tone: mark } })
      yield draw('Two numbers, one digit in each node. The first node holds the ones.')
      yield draw('Read from the back, the upper list is 957 and the lower one 64.', { pair: [0, 1, 2], kept: [3, 4] })
      yield draw('Their sum is 1021. In the same form this is the list 1, 2, 0, 1.', {}, all, { good: [0, 1, 2, 3] })
      yield draw('7 + 4 is 11, but no node may hold an 11. One digit per node is the rule.', { now: [0, 3] }, [11, 11, 9], { bad: [0, 1] })
      yield draw('The upper number has three digits and the sum has four. The last 1 must not be lost.', {}, all, { good: [3] })
    },
  },
  cases: [
    { name: 'Zero and zero', in: { a: [0], b: [0] } },
    { name: 'One digit each, with a carry', in: { a: [5], b: [5] } },
    { name: 'A carry that runs through', in: { a: [1], b: [9, 9, 9, 9] } },
    { name: 'All nines', in: { a: [9, 9, 9, 9, 9], b: [9, 9, 9, 9, 9] } },
    { name: '20 digits', in: { a: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 3], b: [9, 8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: '18 digits and a 1', in: { a: [1], b: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9] } },
    { name: '25 digits and 24', in: { a: range(0, 25).map((i) => (i * 7 + 3) % 10), b: range(0, 24).map((i) => (i * 3 + 2) % 10) } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const some = (k) => { const digits = r.list(k, () => (r.chance(0.3) ? 9 : r.int(0, 9))); if (k > 1 && !digits[k - 1]) digits[k - 1] = r.int(1, 9); return digits }
    return n ? { a: some(n), b: some(r.int(1, n)) } : { a: some(r.int(1, 5)), b: some(r.int(1, 5)) }
  },
  worst: (n) => ({ a: range(0, n).map(() => 9), b: range(0, n).map((i) => (i ? 9 : 1)) }),

  approaches: [
    {
      id: 'columns',
      name: 'Add the columns first, settle the carries later',
      time: 'O(n + m)', space: 'O(n + m)', growth: false,
      cost: 'n and m are the numbers of digits. One walk adds the columns, a second one goes along the array of sums.',
      idea: [
        'Add the digits that stand in the same column and write the sums down as they are, up to 18. The missing digits of the shorter number count as 0.',
        'Then go through the sums from the ones on. Where a sum is ten or more, keep its last digit and add 1 to the next column. If the highest column gives a carry too, it becomes a new digit.',
      ],
      right: 'Writing 11 ones is the same as 1 one and 1 ten. So taking 10 away from a column and giving 1 to the next leaves the number as it is. After the pass from the ones upwards no column is above 9: each was settled after the last carry had come in.',
      use: 'When several numbers are added at once: first all columns, then all carries. With only two numbers the extra array is not needed.',
      views: { numbers: { type: 'list', label: 'a above, b below' }, columns: { type: 'row', label: 'sum of each column' } },
      *steps({ a, b }) {
        const both = above(a, b), columns = []
        const draw = (at, say, now, tone, vars = {}) => ({ at, say, vars, numbers: { ...both, tone: { now } }, columns: { cells: columns, tone } })
        for (let i = 0; i < Math.max(a.length, b.length); i++) {
          const x = a[i] ?? 0, y = b[i] ?? 0, has = [...(i < a.length ? [i] : []), ...(i < b.length ? [a.length + i] : [])]
          columns.push(x + y)
          yield draw('add', `Add the ${place(i)}: ${x} + ${y} = ${x + y}.${has.length < 2 ? ' The shorter number has no digit here, so take 0.' : x + y > 9 ? ' Leave it like that for now.' : ''}`, has, { now: [i] })
        }
        const done = []
        for (let i = 0; i < columns.length; i++) {
          const x = columns[i], last = i + 1 === columns.length
          if (x > 9) {
            if (last) columns.push(0)
            columns[i] = x - 10; columns[i + 1]++
          }
          done.push(i)
          yield draw(x > 9 ? ['settle', 'carry', ...(last ? ['open'] : [])] : 'settle', x > 9 ? `${x} is too much for one node. Keep ${x - 10} and give 1 to the next column, which is ${columns[i + 1]} now.` : `${x} is a single digit and stays.`, [], x > 9 ? { good: done, now: [i + 1] } : { good: done })
        }
        yield draw('end', `Every column holds one digit. Make a list of them: ${number(a)} + ${number(b)} = ${number(columns)}.`, [], { good: done })
        return columns
      },
      code: {
        python: `
def add_lists(a, b):
    columns = []
    while a or b:
        columns.append((a.value if a else 0) + (b.value if b else 0))  #@ add
        a = a and a.next                                               #@ add
        b = b and b.next                                               #@ add
    i = 0
    while i < len(columns):
        if columns[i] > 9:                                             #@ settle
            if i + 1 == len(columns):                                  #@ carry
                columns.append(0)                                      #@ open
            columns[i] -= 10                                           #@ carry
            columns[i + 1] += 1                                        #@ carry
        i += 1
    head = None
    for digit in reversed(columns):                                    #@ end
        head = ListNode(digit, head)                                   #@ end
    return head                                                        #@ end
`,
        js: `
function addLists(a, b) {
  const columns = [];
  while (a || b) {
    columns.push((a ? a.value : 0) + (b ? b.value : 0));            //@ add
    if (a) a = a.next;                                              //@ add
    if (b) b = b.next;                                              //@ add
  }
  for (let i = 0; i < columns.length; i++) {
    if (columns[i] > 9) {                                           //@ settle
      if (i + 1 === columns.length) columns.push(0);                //@ carry open
      columns[i] -= 10;                                             //@ carry
      columns[i + 1]++;                                             //@ carry
    }
  }
  let head = null;
  while (columns.length) head = new ListNode(columns.pop(), head);  //@ end
  return head;                                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode addLists(ListNode a, ListNode b) {
    List<Integer> columns = new ArrayList<>();
    while (a != null || b != null) {
      columns.add((a != null ? a.value : 0) + (b != null ? b.value : 0));  //@ add
      if (a != null) a = a.next;                                           //@ add
      if (b != null) b = b.next;                                           //@ add
    }
    for (int i = 0; i < columns.size(); i++) {
      if (columns.get(i) > 9) {                                            //@ settle
        if (i + 1 == columns.size()) columns.add(0);                       //@ carry open
        columns.set(i, columns.get(i) - 10);                               //@ carry
        columns.set(i + 1, columns.get(i + 1) + 1);                        //@ carry
      }
    }
    ListNode head = null;
    for (int i = columns.size() - 1; i >= 0; i--) {                        //@ end
      head = new ListNode(columns.get(i), head);                           //@ end
    }
    return head;                                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

ListNode* addLists(ListNode* a, ListNode* b) {
  vector<int> columns;
  while (a || b) {
    columns.push_back((a ? a->value : 0) + (b ? b->value : 0));  //@ add
    if (a) a = a->next;                                          //@ add
    if (b) b = b->next;                                          //@ add
  }
  for (size_t i = 0; i < columns.size(); i++) {
    if (columns[i] > 9) {                                        //@ settle
      if (i + 1 == columns.size()) columns.push_back(0);         //@ carry open
      columns[i] -= 10;                                          //@ carry
      columns[i + 1]++;                                          //@ carry
    }
  }
  ListNode* head = nullptr;
  for (int i = (int)columns.size() - 1; i >= 0; i--) {           //@ end
    head = new ListNode(columns[i], head);                       //@ end
  }
  return head;                                                   //@ end
}
`,
      },
    },
    {
      id: 'carry',
      name: 'One walk with a carry',
      time: 'O(n + m)', space: 'O(1)', growth: false,
      cost: 'One round for each digit of the longer number, and one more for a last carry. Besides the answer only the carry is stored.',
      idea: [
        'Walk along both lists at once, as on paper. Add the two digits and what was carried over. The last digit of the result goes into a new node, a ten goes along to the next round.',
        'Stop only when both lists are at their end and nothing is carried any more.',
      ],
      right: 'Before each round this holds: the digits written so far, with the carry in front of them, are the sum of the columns done so far. A round adds one column and keeps it true. When no column and no carry is left, the digits are the whole sum. The digit is at most 9, because the last digit of any number is.',
      use: 'The usual answer, and what a processor does in base two. With another base only the 10 changes.',
      views: { numbers: { type: 'list', label: 'a above, b below' }, sum: { type: 'list', label: 'the sum' } },
      *steps({ a, b }) {
        const both = above(a, b), sum = []
        let carry = 0
        const draw = (at, say, now, i) => ({ at, say, vars: { carry }, numbers: { ...both, at: { a: i < a.length ? i : null, b: i < b.length ? a.length + i : null }, tone: { now } }, sum: { cells: sum, next: chain(sum.length), tone: at === 'node' ? { now: [sum.length - 1], good: range(0, sum.length - 1) } : { good: range(0, sum.length) } } })
        yield draw('begin', 'Begin with the ones. Nothing is carried yet.', [], 0)
        for (let i = 0; i < a.length || i < b.length || carry; i++) {
          const x = a[i], y = b[i], old = carry, total = (x ?? 0) + (y ?? 0) + carry
          const parts = [x, y, old || undefined].filter((v) => v !== undefined), has = [...(i < a.length ? [i] : []), ...(i < b.length ? [a.length + i] : [])]
          carry = total > 9 ? 1 : 0
          sum.push(total % 10)
          const what = !has.length ? 'No digit is left, but 1 is still carried.' : `${parts.join(' + ')}${parts.length > 1 ? ` = ${total}` : ' stands alone'}${old ? ', with the 1 carried over' : ''}.`
          yield draw('node', `${what} ${!has.length ? 'It gets a node of its own.' : carry ? `Write ${total % 10}, carry 1.` : `Write ${total}, nothing to carry.`}`, has, i)
        }
        yield draw('end', `No digit and no carry is left. ${number(a)} + ${number(b)} = ${number(sum)}.`, [], Math.max(a.length, b.length))
        return sum
      },
      code: {
        python: `
def add_lists(a, b):
    helper = last = ListNode(0)           #@ begin
    carry = 0                             #@ begin
    while a or b or carry:
        total = carry                     #@ node
        if a:                             #@ node
            total += a.value              #@ node
            a = a.next
        if b:                             #@ node
            total += b.value              #@ node
            b = b.next
        last.next = ListNode(total % 10)  #@ node
        last = last.next                  #@ node
        carry = total // 10               #@ node
    return helper.next                    #@ end
`,
        js: `
function addLists(a, b) {
  const helper = new ListNode(0);          //@ begin
  let last = helper, carry = 0;            //@ begin
  while (a || b || carry) {
    let total = carry;                     //@ node
    if (a) {                               //@ node
      total += a.value;                    //@ node
      a = a.next;
    }
    if (b) {                               //@ node
      total += b.value;                    //@ node
      b = b.next;
    }
    last.next = new ListNode(total % 10);  //@ node
    last = last.next;                      //@ node
    carry = total > 9 ? 1 : 0;             //@ node
  }
  return helper.next;                      //@ end
}
`,
        java: `
class Solution {
  static ListNode addLists(ListNode a, ListNode b) {
    ListNode helper = new ListNode(0), last = helper;  //@ begin
    int carry = 0;                                     //@ begin
    while (a != null || b != null || carry > 0) {
      int total = carry;                               //@ node
      if (a != null) {                                 //@ node
        total += a.value;                              //@ node
        a = a.next;
      }
      if (b != null) {                                 //@ node
        total += b.value;                              //@ node
        b = b.next;
      }
      last.next = new ListNode(total % 10);            //@ node
      last = last.next;                                //@ node
      carry = total / 10;                              //@ node
    }
    return helper.next;                                //@ end
  }
}
`,
        cpp: `
ListNode* addLists(ListNode* a, ListNode* b) {
  ListNode helper(0), *last = &helper;      //@ begin
  int carry = 0;                            //@ begin
  while (a || b || carry) {
    int total = carry;                      //@ node
    if (a) {                                //@ node
      total += a->value;                    //@ node
      a = a->next;
    }
    if (b) {                                //@ node
      total += b->value;                    //@ node
      b = b->next;
    }
    last->next = new ListNode(total % 10);  //@ node
    last = last->next;                      //@ node
    carry = total / 10;                     //@ node
  }
  return helper.next;                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the carry after the last column',
      js: `
function addLists(a, b) {
  const helper = new ListNode(0);
  let last = helper, carry = 0;
  while (a || b) {
    const total = (a ? a.value : 0) + (b ? b.value : 0) + carry;
    last = last.next = new ListNode(total % 10);
    carry = total > 9 ? 1 : 0;
    a = a && a.next;
    b = b && b.next;
  }
  return helper.next;
}
`,
    },
    {
      name: 'Hangs on the rest of the longer number without the carry',
      js: `
function addLists(a, b) {
  const helper = new ListNode(0);
  let last = helper, carry = 0;
  while (a && b) {
    const total = a.value + b.value + carry;
    last = last.next = new ListNode(total % 10);
    carry = total > 9 ? 1 : 0;
    a = a.next;
    b = b.next;
  }
  if (a || b) last.next = a || b;
  else if (carry) last.next = new ListNode(1);
  return helper.next;
}
`,
    },
    {
      name: 'Turns the lists into ordinary numbers',
      js: `
function addLists(a, b) {
  const read = (node) => {
    let value = 0;
    for (let unit = 1; node; node = node.next, unit *= 10) value += node.value * unit;
    return value;
  };
  let sum = read(a) + read(b);
  const helper = new ListNode(0);
  let last = helper;
  do {
    last = last.next = new ListNode(sum % 10);
    sum = Math.floor(sum / 10);
  } while (sum > 0);
  return helper.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the last carry', text: 'When both lists are at their end, a 1 may still be on its way. It needs a node of its own, so the loop also has to run while something is carried.', wrong: 'Forgets the carry after the last column', shows: { a: [5], b: [5] } },
    { title: 'Copying the rest of the longer number', text: 'A carry can run on through the longer number, as in 9999 + 1. As long as something is carried, its digits change too.', wrong: 'Hangs on the rest of the longer number without the carry', shows: { a: [9, 9], b: [1] } },
    { title: 'Turning the lists into numbers', text: 'This works in every small test. From about 16 digits on, ordinary numbers are rounded or overflow, and the last digits of the sum are wrong. That is why the numbers are lists.' },
    { title: 'Stopping at the end of the shorter list', text: 'The columns beyond it still count, with a 0 for the missing digit. Check each list for itself before you read its digit.' },
  ],
  questions: [
    { q: 'Why do the ones come first?', a: 'Because adding begins there, and a linked list can only be walked from the front. With the highest digit first you would have to turn both lists around or put the digits onto two stacks.' },
    { q: 'Can I use the large numbers of Python or Java?', a: 'It gives the right answer. But turning a list of n digits into one large number and back takes about n² steps with the usual methods, and the point of the question, the carry, is hidden in the library.' },
    { q: 'How large can the carry get?', a: 'With two numbers it is 0 or 1, since 9 + 9 + 1 is 19. With three numbers it can be 2, because 27 + 2 is 29.' },
    { q: 'How do I subtract in the same way?', a: 'Borrow in place of carrying: if a column falls below 0, add 10 to it and take 1 from the next. Subtract the smaller number from the larger, and remove the needless zeros at the end.' },
  ],
  related: ['merge-two-sorted-linked-lists', 'reverse-a-linked-list'],
}
