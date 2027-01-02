const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => range(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
const STALL = { type: 'list', label: 'the crates and the bags between them' }

/** The stall for the pictures. The crates before place `i` have their bags already. */
function stallOf(crates) {
  const cells = [...crates], bags = []
  return {
    cells, bags,
    put(place, size) { cells.splice(place + 1, 0, size); bags.push(place + 1) },
    draw(at, tone = {}) { return { cells: [...cells], next: chain(cells.length), at, tone: { kept: bags.filter((i) => !Object.values(tone).flat().includes(i)), ...tone } } },
  }
}

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const BAGS = `
function bagsBetween(head) {
  const common = (a, b) => { while (b !== 0) [a, b] = [b, a % b]; return a; };
  let node = head;
  while (node.next) {
    const size = common(node.value, node.next.value);
    node.next = new ListNode(size, node.next);
    node = node.next.next;
  }
  return head;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), BAGS)

export default {
  rank: 9010,
  title: 'Put the common divisor between neighbours',
  known: ['Euclid’s algorithm', 'insert into a linked list'],
  also: ['insert greatest common divisors in linked list', 'gcd between adjacent nodes', 'add nodes between all neighbours'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'linked-lists': 'sort-reorder-copy', numbers: 'divisors-and-gcd' },
  tags: ['linked list', 'maths'],
  topics: ['linked-lists'],
  about: 'Put a new node between every two neighbours of a linked list. It holds the largest number that divides both of them.',

  task: [
    'Crates of apples stand in a row on a market stall. They form a linked list that begins at `head`, and each node holds the number of apples in its crate.',
    'Between every two neighbouring crates you lay the bags with which **both** of them can be sold: each bag holds the same number of apples, both crates can be packed without a rest, and the bags are as large as possible. So this size is the greatest common divisor of the two numbers.',
    'Put a new node with this size between every two neighbours and return the head of the list. A single crate has no neighbour, and its list stays as it is.',
  ],
  call: {
    name: 'bagsBetween',
    takes: { head: { type: 'list', label: 'Apples in the crates', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 5 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [28, 42, 9] }, out: [28, 14, 42, 3, 9], why: '28 and 42 apples both fit into bags of 14. For 42 and 9 the largest bag has 3 apples.' },
    { in: { head: [5, 5, 20] }, out: [5, 5, 5, 5, 20], why: 'Two crates with 5 apples each need one bag of 5 each. And 20 apples are four such bags.' },
    { in: { head: [16, 27] }, out: [16, 1, 27], why: 'No larger number divides both 16 and 27, so each apple gets a bag of its own.' },
  ],
  limits: [
    { is: '1 to 50,000 crates', so: 'The list gets nearly twice as long. Each new node has to be tied in with a few steps.' },
    { is: 'Up to 1,000,000,000 apples in a crate', so: 'Trying all sizes of bags for two such crates can take a billion tries.' },
  ],
  hints: [
    'Which two nodes get a new neighbour when you put a node between them? Which arrow must not get lost?',
    'After you have put in a node, where do you go on? One step along the arrow leads to the new node, and it is not a crate.',
    'If a size divides both numbers, it also divides the remainder of one by the other. So how can you make the numbers smaller without changing the answer?',
  ],
  asks: {
    views: { stall: STALL },
    *steps({ head }) {
      const stall = stallOf(head)
      yield { say: head.length > 1 ? `${head.length} crates with ${head.join(', ')} apples. Every two neighbours need a size of bags.` : 'Only one crate, so there are no neighbours.', stall: stall.draw({ head: 0 }) }
      for (let i = 0; i + 1 < head.length; i++) {
        const size = gcd(head[i], head[i + 1])
        stall.put(2 * i, size)
        yield { say: `${head[i]} is ${head[i] / size} times ${size}, and ${head[i + 1]} is ${head[i + 1] / size} times ${size}. No larger size fits both.`, stall: stall.draw({}, { now: [2 * i + 1], pair: [2 * i, 2 * i + 2] }) }
      }
      yield { say: 'Return the head of the list.', stall: stall.draw({ head: 0 }, { good: range(0, stall.cells.length) }) }
    },
  },
  hidden: [
    { name: 'A single crate', in: { head: [12] }, breaks: 'Reading the number of a neighbour that does not exist.' },
    { name: 'The last pair', in: { head: [10, 4, 6, 15] }, breaks: 'Stopping one pair too early. 6 and 15 need a bag of 3 between them.', catches: ['Leaves out the last pair'] },
    { name: 'Three alike', in: { head: [8, 8, 8] }, breaks: 'Going on from the new node instead of the next crate. It is an 8 as well, and the next pair would never end.', catches: ['Goes on from the new node'] },
    { name: 'Each pair for itself', in: { head: [30, 12, 9, 45, 50] }, breaks: 'Taking the size from the pair before into the next one. 9 and 45 fit into bags of 9, whatever stood before them.', catches: ['Takes the size of the pair before along'] },
    { name: 'More than one remainder', in: { head: [26, 10, 35, 21] }, breaks: 'Stopping after the first remainder. 26 leaves 6 when divided by 10, but the largest common size is 2.', catches: ['Takes only one remainder'] },
    { name: 'The rest of the list', in: { head: [3, 6, 7, 14, 1] }, breaks: 'Bending the arrow to the new node before the way to the next crate is safe. Everything behind it is lost.', catches: ['Loses the crates behind'] },
    { name: 'Nearly a billion apples', size: 1000, make: (r, n) => ({ head: range(0, n).map(() => 1000000000 - r.int(0, 999)) }), breaks: 'Trying every size from the smaller number down. These neighbours have less than 1,000 in common, which comes up at the very end.', catches: ['try-every-size'] },
    { name: 'A thousand small crates by chance', size: 1000, make: (r, n) => ({ head: r.list(n, () => r.int(1, 99) * r.pick([1, 6, 12, 30])) }), breaks: 'A slip that shows only in a long list, at some pair in the middle.', catches: ['Takes the size of the pair before along', 'Takes only one remainder'] },
    { name: 'Largest size, the slowest remainders', size: 50000, make: 'worst', want: ({ head }) => head.flatMap((v, i) => (i ? [1, v] : [v])), breaks: 'Trying every size, or a call inside a call for each crate. These two numbers need more than 40 remainders each time.', catches: ['try-every-size'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Walking from the head to each place where a node is put in. That adds up to billions of steps.', catches: ['try-every-size', 'Leaves out the last pair'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ head: r.list(n, () => (n > 8 ? r.int(1, 30000) * r.pick([2, 6, 12, 30, 420, 30030]) : r.int(1, 8) * r.pick([1, 2, 3, 6]))) }),
  worst: (n) => ({ head: range(0, n).map((i) => (i % 2 ? 433494437 : 701408733)) }),

  approaches: [
    {
      id: 'try-every-size',
      name: 'Try every size from the smaller number down',
      time: 'O(n · V)', space: 'O(n)', growth: false,
      cost: 'For n crates with up to V apples: a pair can need as many tries as the smaller crate has apples. For two numbers near a billion that is a billion tries.',
      idea: [
        'A bag cannot hold more apples than the smaller crate. So begin with this number and go down by one until a size divides both numbers. At 1 the search ends for sure.',
        'Then make a new node with this size. Its arrow goes to the next crate, and the arrow of this crate goes to the new node. Go on at the next crate, which is **two** steps away now.',
      ],
      right: 'The sizes are tried from large to small, so the first one that fits is the largest. Each pair of crates is looked at once, and the new node stands between exactly these two.',
      use: 'For small numbers it is good enough, and one sees at once that it is right.',
      views: { stall: STALL },
      *steps({ head }) {
        const stall = stallOf(head)
        yield { at: 'begin', say: 'Begin at the first crate.', vars: { node: head[0] }, stall: stall.draw({ node: 0 }) }
        for (let i = 0; i + 1 < head.length; i++) {
          const [a, b] = [head[i], head[i + 1]], size = gcd(a, b), most = Math.min(a, b), tries = most - size + 1
          yield { at: ['size', ...(tries > 1 ? ['down'] : [])], say: `Begin with ${most}, the smaller of ${a} and ${b}. ${tries === 1 ? 'It divides both at once.' : `After ${tries} tries ${size} is the first that divides both.`}`, vars: { node: a, size }, stall: stall.draw({ node: 2 * i }, { pair: [2 * i, 2 * i + 1] }) }
          stall.put(2 * i, size)
          yield { at: ['put', 'next'], say: `Put ${size} in between, and go on at the crate with ${b}.`, vars: { node: b }, stall: stall.draw({ node: 2 * i + 2 }, { now: [2 * i + 1] }) }
        }
        yield { at: 'end', say: 'No crate follows. Return the head.', vars: { node: head[head.length - 1] }, stall: stall.draw({ head: 0 }, { good: range(0, stall.cells.length) }) }
        return stall.cells
      },
      code: {
        python: `
def bags_between(head):
    node = head                                #@ begin
    while node.next:
        a, b = node.value, node.next.value
        size = min(a, b)                       #@ size
        while a % size != 0 or b % size != 0:
            size -= 1                          #@ down
        node.next = ListNode(size, node.next)  #@ put
        node = node.next.next                  #@ next
    return head                                #@ end
`,
        js: `
function bagsBetween(head) {
  let node = head;                             //@ begin
  while (node.next) {
    const a = node.value, b = node.next.value;
    let size = Math.min(a, b);                 //@ size
    while (a % size !== 0 || b % size !== 0) {
      size--;                                  //@ down
    }
    node.next = new ListNode(size, node.next); //@ put
    node = node.next.next;                     //@ next
  }
  return head;                                 //@ end
}
`,
        java: `
class Solution {
  static ListNode bagsBetween(ListNode head) {
    ListNode node = head;                      //@ begin
    while (node.next != null) {
      int a = node.value, b = node.next.value;
      int size = Math.min(a, b);               //@ size
      while (a % size != 0 || b % size != 0) {
        size--;                                //@ down
      }
      node.next = new ListNode(size, node.next);   //@ put
      node = node.next.next;                   //@ next
    }
    return head;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>

ListNode* bagsBetween(ListNode* head) {
  ListNode* node = head;                       //@ begin
  while (node->next) {
    int a = node->value, b = node->next->value;
    int size = std::min(a, b);                 //@ size
    while (a % size != 0 || b % size != 0) {
      size--;                                  //@ down
    }
    node->next = new ListNode(size, node->next);   //@ put
    node = node->next->next;                   //@ next
  }
  return head;                                 //@ end
}
`,
      },
    },
    {
      id: 'remainders-and-a-step-of-two',
      name: 'Work out the size with remainders, step by two',
      time: 'O(n log V)', space: 'O(n)', growth: false,
      cost: 'For n crates with up to V apples: each pair takes at most 43 remainders, also when both numbers are near a billion. Then two arrows change.',
      idea: [
        'A size that divides both numbers also divides the **remainder** of one by the other. So replace the larger number by this remainder, and do it again with the two that are left. When the remainder is 0, the other number is the answer. This is Euclid’s algorithm.',
        'The new node gets its arrow to the next crate first, and only then the arrow of this crate is bent to it. So nothing is lost at any moment. Then go on with a step of two.',
      ],
      right: 'The common divisors of `a` and `b` are the same as those of `b` and the remainder of `a` by `b`, so the largest one never changes on the way. At the end the numbers are `a` and 0, and the largest number that divides both is `a`. The step of two leads from crate to crate, so no new node is ever taken for a crate.',
      use: 'The usual way for both parts. The step of two is needed whenever you put nodes into a list while you walk along it.',
      views: { stall: STALL },
      *steps({ head }) {
        const stall = stallOf(head)
        yield { at: 'begin', say: 'Begin at the first crate.', vars: { node: head[0] }, stall: stall.draw({ node: 0 }) }
        for (let i = 0; i + 1 < head.length; i++) {
          const pairs = [[head[i], head[i + 1]]]
          while (pairs[pairs.length - 1][1]) { const [a, b] = pairs[pairs.length - 1]; pairs.push([b, a % b]) }
          const size = pairs[pairs.length - 1][0]
          yield { at: 'size', say: `${pairs.map((p) => p.join(' and ')).join(', then ')}. The remainder is 0, so the size is ${size}.`, vars: { node: head[i], size }, stall: stall.draw({ node: 2 * i }, { pair: [2 * i, 2 * i + 1] }) }
          stall.put(2 * i, size)
          yield { at: ['put', 'next'], say: `The new ${size} leads to ${head[i + 1]}, and ${head[i]} leads to it. Two steps on stands the next crate.`, vars: { node: head[i + 1] }, stall: stall.draw({ node: 2 * i + 2 }, { now: [2 * i + 1] }) }
        }
        yield { at: 'end', say: 'This is the last crate. Return the head.', vars: { node: head[head.length - 1] }, stall: stall.draw({ head: 0 }, { good: range(0, stall.cells.length) }) }
        return stall.cells
      },
      code: {
        python: `
def common(a, b):
    while b != 0:
        a, b = b, a % b
    return a

def bags_between(head):
    node = head                                #@ begin
    while node.next:
        size = common(node.value, node.next.value)   #@ size
        node.next = ListNode(size, node.next)  #@ put
        node = node.next.next                  #@ next
    return head                                #@ end
`,
        js: `
function common(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function bagsBetween(head) {
  let node = head;                             //@ begin
  while (node.next) {
    const size = common(node.value, node.next.value);   //@ size
    node.next = new ListNode(size, node.next); //@ put
    node = node.next.next;                     //@ next
  }
  return head;                                 //@ end
}
`,
        java: `
class Solution {
  static int common(int a, int b) {
    while (b != 0) {
      int rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static ListNode bagsBetween(ListNode head) {
    ListNode node = head;                      //@ begin
    while (node.next != null) {
      int size = common(node.value, node.next.value);   //@ size
      node.next = new ListNode(size, node.next);   //@ put
      node = node.next.next;                   //@ next
    }
    return head;                               //@ end
  }
}
`,
        cpp: `
int common(int a, int b) {
  while (b != 0) {
    int rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

ListNode* bagsBetween(ListNode* head) {
  ListNode* node = head;                       //@ begin
  while (node->next) {
    int size = common(node->value, node->next->value);   //@ size
    node->next = new ListNode(size, node->next);   //@ put
    node = node->next->next;                   //@ next
  }
  return head;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Goes on from the new node', js: but(['let node = head;', 'let node = head, steps = 0;'], ['while (node.next) {', 'while (node.next && steps++ < 999) {'], ['node = node.next.next;', 'node = node.next;']) },
    { name: 'Loses the crates behind', js: but(['node.next = new ListNode(size, node.next);\n    node = node.next.next;', 'const crate = node.next;\n    node.next = new ListNode(size);\n    node = crate;']) },
    { name: 'Leaves out the last pair', js: but(['while (node.next) {', 'while (node.next && node.next.next) {']) },
    { name: 'Takes the size of the pair before along', js: but(['let node = head;', 'let node = head, size = 0;'], ['const size = common(node.value, node.next.value);', 'size = common(common(size, node.value), node.next.value);']) },
    { name: 'Takes only one remainder', js: but(['while (b !== 0) [a, b] = [b, a % b]; return a;', 'if (a < b) [a, b] = [b, a]; return a % b || b;']) },
  ],
  mistakes: [
    { title: 'Going on from the new node', text: 'One step along the arrow leads to the node that you have just put in. It gets a new neighbour as well, and so does that one, and the loop never ends. Go two steps on, or note the next crate before you begin.', wrong: 'Goes on from the new node', shows: { head: [4, 6] } },
    { title: 'The arrow in the wrong order', text: 'If this crate leads to the new node before the new node leads to the next crate, nobody knows the way to the rest any more. Tie the new node to the rest first.', wrong: 'Loses the crates behind', shows: { head: [9, 12, 8] } },
    { title: 'One remainder is not enough', text: 'The remainder of 26 by 10 is 6, but 6 divides neither of them. Only when a remainder is 0 have you found the size.', wrong: 'Takes only one remainder', shows: { head: [26, 10] } },
  ],
  questions: [
    { q: 'What if the smaller number comes first?', a: 'Then the first remainder only swaps the two: 28 by 42 leaves 28, and the next pair is 42 and 28. That costs one extra step and no extra line.' },
    { q: 'Why at most 43 remainders?', a: 'After two remainders the larger number is less than half of what it was. The slowest are neighbours in the row 1, 1, 2, 3, 5, 8, in which each number is the sum of the two before it. Up to a billion this row has 44 numbers.' },
    { q: 'Could I build a new list instead?', a: 'Yes, and then nothing can get lost. It takes twice as many new nodes. In the old list other parts of a program that hold a crate still find it at its place.' },
  ],
  related: ['greatest-common-divisor', 'insert-into-a-sorted-linked-list'],
}
