const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
const text = (x) => String(x).replace('-', '−')
const withIt = (head, x) => { const i = head.findIndex((v) => v >= x), at = i < 0 ? head.length : i; return { at, all: [...head.slice(0, at), x, ...head.slice(at)] } }

export default {
  rank: 9004,
  title: 'Insert into a sorted linked list',
  known: ['dummy node'],
  also: ['sorted insert linked list', 'add a node in sorted order', 'keep a linked list sorted'],
  level: 'easy',
  sections: ['sorting'],
  parts: { 'linked-lists': 'sort-reorder-copy', sorting: 'swaps-and-flips' },
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'Put one more value into a sorted linked list so that it stays sorted, also when it belongs at the very front.',

  task: [
    'At a golf tournament the board shows the results from the best to the worst. Fewer strokes are better, and a result below par is negative, so the smallest number stands first.',
    'The board is a linked list that begins at `head`. One more player comes in with the result `x`. Put it into the list so that the order is right again, and return the first node.',
    'The same result can stand there several times. Nobody is left out. At the start of the day the board is empty, and then the answer is a list with `x` alone.',
  ],
  call: {
    name: 'addResult',
    takes: {
      head: { type: 'list', label: 'Results on the board', min: -60, max: 120, least: 0, upTo: 50000, most: 8 },
      x: { type: 'int', label: 'New result', min: -60, max: 120 },
    },
    gives: 'list',
    valid: ({ head }) => (head.some((v, i) => i && v < head[i - 1]) ? 'The results on the board have to rise from left to right.' : undefined),
  },
  examples: [
    { in: { head: [-4, -1, 2, 5, 9], x: 3 }, out: [-4, -1, 2, 3, 5, 9], why: 'The 3 belongs between 2 and 5.' },
    { in: { head: [-2, 0, 0, 6], x: -5 }, out: [-5, -2, 0, 0, 6], why: 'Nobody was better than −5, so the new node is the first one now.' },
    { in: { head: [1, 4, 4], x: 4 }, out: [1, 4, 4, 4], why: 'Equal results all stay on the board. On which side of them the new one goes makes no difference.' },
  ],
  limits: [
    { is: '0 to 50,000 results', so: 'One walk is enough. The list is sorted already, so it need not be sorted again.' },
    { is: 'Results from -60 to 120', so: 'Zero and negative numbers are results like any other.' },
  ],
  hints: [
    'You see that you are too far only when you stand on the first larger result. Which node did you need instead?',
    'Look at the value of the next node before you go there. Stop on the last node that is still smaller.',
    'When the new result is the smallest of all, there is no node before it. An extra node in front of the list saves you a case of its own.',
  ],
  asks: {
    views: { board: { type: 'list', label: 'the board' } },
    *steps({ head, x }) {
      const { at, all } = withIt(head, x), draw = (say, cells, tone = {}, places) => ({ say, board: { cells, next: chain(cells.length), tone, at: places } })
      yield draw('Five results, the smallest first. Below par means negative.', head, {}, { head: 0 })
      yield draw(`A player comes in with ${x}. Behind the 9 the order would be broken.`, [...head, x], { bad: [head.length] })
      yield draw(`In front of the 2 it would be broken as well.`, [...head.slice(0, at - 1), x, ...head.slice(at - 1)], { bad: [at - 1, at] })
      yield draw('Between 2 and 5 it fits. All others keep their order.', all, { good: [at] })
      yield draw('Return the first node of the new list.', all, { kept: from(0, all.length) }, { answer: 0 })
    },
  },
  hidden: [
    { name: 'An empty board', in: { head: [], x: -3 }, breaks: 'Reading the first result before looking whether there is one.', catches: ['Forgets that the new result can be the first'] },
    { name: 'Better than the only one', in: { head: [0], x: -1 }, breaks: 'Starting on the first node and only looking behind it. Then −1 lands behind the 0.', catches: ['Forgets that the new result can be the first'] },
    { name: 'Worse than all others', in: { head: [-8, -3, 1], x: 4 }, breaks: 'Waiting for a larger result to come. None does, and the new one is never hung in.', catches: ['Hangs it in only in front of a larger one', 'Goes one node too far'] },
    { name: 'Right behind the first', in: { head: [-6, 10, 20, 30], x: 0 }, breaks: 'Bending the arrow of the node before too early. Then nobody knows the way to 10, 20 and 30 any more.', catches: ['Bends the arrows in the wrong order'] },
    { name: 'Everybody the same', in: { head: [3, 3, 3], x: 3 }, breaks: 'Treating the board like a set, in which a number stands only once. Here four players have a 3.', catches: ['Leaves out a result that is there already'] },
    { name: 'Exactly par', in: { head: [-5, 0, 5], x: 0 }, breaks: 'Taking a 0 for “nothing there”, or returning the new node instead of the head.', catches: ['Returns the new node', 'Leaves out a result that is there already'] },
    { name: 'Smallest and largest number', in: { head: [-60, -60, 120, 120], x: 120 }, breaks: 'A mark of your own, such as 100, for “larger than every result”.', catches: ['Leaves out a result that is there already'] },
    { name: '9,000 results, the new one is last', size: 9000, make: (r, n) => ({ head: r.ints(n, -60, 119).sort((a, b) => a - b), x: 120 }), breaks: 'Giving up at the last node. There is nothing larger than 120 to stop at.', catches: ['Hangs it in only in front of a larger one', 'Goes one node too far'] },
    { name: 'Largest size, results by chance', size: 50000, make: 'random', breaks: 'Starting at the head again after every step. The place lies far inside the list, so that adds up to many millions of steps.', catches: ['Returns the new node'] },
    { name: 'Largest size, the new one is first', size: 50000, make: (r, n) => ({ head: r.ints(n, 0, 120).sort((a, b) => a - b), x: -60 }), breaks: 'Returning the old head. The new node stands before it, and nobody would see it.', catches: ['Forgets that the new result can be the first'] },
  ],
  random: (r, n = r.int(0, 8)) => ({ head: r.ints(n, n > 8 ? -60 : -9, n > 8 ? 120 : 15).sort((a, b) => a - b), x: n > 8 ? r.int(-20, 90) : r.int(-10, 16) }),
  worst: (n) => ({ head: from(0, n).map((i) => Math.floor((i * 170) / n) - 60), x: 120 }),

  approaches: [
    {
      id: 'let-it-sink',
      name: 'Hang it in front and let it change places',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most one swap for each node, so 50,000 swaps when the new result is the worst of all. Each swap writes two numbers.',
      idea: [
        'The front is the one place where a new node is hung in without any search: it leads to the old head, and that is all.',
        'Now only this one number stands wrong. Compare it with the number behind it. If that one is smaller, let the two numbers change places and go one node on. Stop as soon as the number behind is not smaller, or there is none. The arrows stay as they are, only the numbers move.',
      ],
      right: 'After each swap everything before the walker is sorted and not larger than `x`, because the numbers that moved forward did so in their old order. Behind the walker nothing was touched. When the next number is not smaller than `x`, both parts fit together and the whole list is sorted.',
      use: 'Short to write, and no node before the place is needed. Not for nodes that other parts of a program point to, because their numbers change.',
      views: { board: { type: 'list', label: 'the board' } },
      *steps({ head, x }) {
        const cells = [x, ...head], n = cells.length
        const draw = (at, say, node, tone = {}) => ({ at, say, vars: { x }, board: { cells, next: chain(n), at: { node }, tone: { kept: from(0, node), ...tone } } })
        yield draw('front', `Hang ${text(x)} in front of the list. ${n > 1 ? 'All others are in order, only this one may stand wrong.' : 'It is the only node.'}`, 0, { now: [0] })
        let node = 0
        while (node + 1 < n && cells[node + 1] < cells[node]) {
          const small = cells[node + 1]
          cells[node + 1] = cells[node]
          cells[node] = small
          node++
          yield draw('swap', `${text(small)} is smaller than ${text(x)} and has to stand before it. The two numbers change places.`, node, { pair: [node - 1], now: [node] })
        }
        yield draw('end', node + 1 < n ? `Behind it comes ${text(cells[node + 1])}, and that is not smaller. So ${text(x)} stays here and the list is sorted.` : `Nothing comes behind ${text(x)}, so it stays here. The list is sorted.`, node, { good: [node] })
        return cells
      },
      code: {
        python: `
def add_result(head, x):
    head = ListNode(x, head)                   #@ front
    node = head                                #@ front
    while node.next and node.next.value < x:
        node.value = node.next.value           #@ swap
        node.next.value = x                    #@ swap
        node = node.next                       #@ swap
    return head                                #@ end
`,
        js: `
function addResult(head, x) {
  const first = new ListNode(x, head);           //@ front
  let node = first;                              //@ front
  while (node.next && node.next.value < x) {
    node.value = node.next.value;                //@ swap
    node.next.value = x;                         //@ swap
    node = node.next;                            //@ swap
  }
  return first;                                  //@ end
}
`,
        java: `
class Solution {
  static ListNode addResult(ListNode head, int x) {
    ListNode first = new ListNode(x, head);      //@ front
    ListNode node = first;                       //@ front
    while (node.next != null && node.next.value < x) {
      node.value = node.next.value;              //@ swap
      node.next.value = x;                       //@ swap
      node = node.next;                          //@ swap
    }
    return first;                                //@ end
  }
}
`,
        cpp: `
ListNode* addResult(ListNode* head, int x) {
  ListNode* first = new ListNode(x, head);       //@ front
  ListNode* node = first;                        //@ front
  while (node->next && node->next->value < x) {
    node->value = node->next->value;             //@ swap
    node->next->value = x;                       //@ swap
    node = node->next;                           //@ swap
  }
  return first;                                  //@ end
}
`,
      },
    },
    {
      id: 'look-ahead',
      name: 'Look one node ahead, with a gate in front',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk that ends at the right place, so at most n steps, and then two arrows. In the best case, a new smallest result, no step at all.',
      idea: [
        'To hang in a node you need the one before the place, because its arrow has to bend. Standing on the first larger result is too late, as no arrow leads back. So stay on `before` and look at the value of the node behind it.',
        'Before the head there is no node. Put one there yourself, a gate whose value nobody reads. Then a new first result is a case like all the others.',
        'Go on as long as the next result is smaller than `x`. Then let the new node lead to the next one first, and only after that `before` to the new node.',
      ],
      right: 'The walk passes only results smaller than `x`, so all of them stay before it. The list is sorted, so once one result is not smaller, none behind it is. The new node stands exactly between these two parts. Its own arrow is set while `before` still knows the rest, so nothing gets lost.',
      use: 'The way to remember: the same look ahead and the same gate work for removing nodes and for merging lists.',
      views: { board: { type: 'list', label: 'the board, G is the gate' } },
      *steps({ head, x }) {
        const cells = ['G', ...head], n = cells.length
        const draw = (at, say, before, tone = {}) => ({ at, say, vars: { x }, board: { cells, next: chain(n), at: { before }, tone: { kept: from(0, before), ...tone } } })
        yield draw('gate', 'Put a gate G before the list. From here the first result is the next node, like any other.', 0, { now: [0] })
        let before = 0
        while (before + 1 < n && cells[before + 1] < x) {
          before++
          yield draw('walk', `The next result is ${text(cells[before])}, smaller than ${text(x)}. Step onto it.`, before, { now: [before] })
        }
        const rest = before + 1 < n ? cells[before + 1] : null, put = before + 1
        const all = [...cells.slice(0, put), x, ...cells.slice(put)], next = chain(n + 1)
        next[before] = rest === null ? null : put + 1
        yield { at: 'new', say: rest === null ? `No node follows. Make a new one for ${text(x)}, with nothing behind it.` : `The next result is ${text(rest)}, and that is not smaller. So ${text(x)} belongs before it. Make the new node and let it lead to ${text(rest)}.`, vars: { x }, board: { cells: all, next, at: { before, node: put }, tone: { kept: from(0, put), now: [put] } } }
        next[before] = put
        yield { at: 'hook', say: `Now ${before ? text(cells[before]) : 'the gate'} can let go and lead to the new node. Nothing was lost on the way.`, vars: { x }, board: { cells: all, next, at: { before, node: put }, tone: { kept: from(0, before), pair: [before], good: [put] } } }
        yield { at: 'end', say: `Return the node behind the gate. It holds ${text(all[1])}.`, vars: { x }, board: { cells: all, next, at: { answer: 1 }, tone: { gone: [0], good: from(1, n + 1) } } }
        return all.slice(1)
      },
      code: {
        python: `
def add_result(head, x):
    gate = ListNode(0, head)                       #@ gate
    before = gate                                  #@ gate
    while before.next and before.next.value < x:
        before = before.next                       #@ walk
    node = ListNode(x, before.next)                #@ new
    before.next = node                             #@ hook
    return gate.next                               #@ end
`,
        js: `
function addResult(head, x) {
  const gate = new ListNode(0, head);              //@ gate
  let before = gate;                               //@ gate
  while (before.next && before.next.value < x) {
    before = before.next;                          //@ walk
  }
  const node = new ListNode(x, before.next);       //@ new
  before.next = node;                              //@ hook
  return gate.next;                                //@ end
}
`,
        java: `
class Solution {
  static ListNode addResult(ListNode head, int x) {
    ListNode gate = new ListNode(0, head);         //@ gate
    ListNode before = gate;                        //@ gate
    while (before.next != null && before.next.value < x) {
      before = before.next;                        //@ walk
    }
    ListNode node = new ListNode(x, before.next);  //@ new
    before.next = node;                            //@ hook
    return gate.next;                              //@ end
  }
}
`,
        cpp: `
ListNode* addResult(ListNode* head, int x) {
  ListNode gate(0, head);                          //@ gate
  ListNode* before = &gate;                        //@ gate
  while (before->next && before->next->value < x) {
    before = before->next;                         //@ walk
  }
  ListNode* node = new ListNode(x, before->next);  //@ new
  before->next = node;                             //@ hook
  return gate.next;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes one node too far',
      js: `
function addResult(head, x) {
  if (!head || head.value >= x) return new ListNode(x, head);
  let node = head;
  while (node.value < x) node = node.next;
  node.next = new ListNode(x, node.next);
  return head;
}
`,
    },
    {
      name: 'Forgets that the new result can be the first',
      js: `
function addResult(head, x) {
  let before = head;
  while (before.next && before.next.value < x) before = before.next;
  before.next = new ListNode(x, before.next);
  return head;
}
`,
    },
    {
      name: 'Hangs it in only in front of a larger one',
      js: `
function addResult(head, x) {
  const gate = new ListNode(0, head);
  for (let before = gate; before.next; before = before.next) {
    if (before.next.value >= x) {
      before.next = new ListNode(x, before.next);
      return gate.next;
    }
  }
  return gate.next;
}
`,
    },
    {
      name: 'Bends the arrows in the wrong order',
      js: `
function addResult(head, x) {
  const gate = new ListNode(0, head), node = new ListNode(x);
  let before = gate;
  while (before.next && before.next.value < x) before = before.next;
  if (!before.next) {
    before.next = node;
    return gate.next;
  }
  before.next = node;
  node.next = before.next;
  return gate.next;
}
`,
    },
    {
      name: 'Leaves out a result that is there already',
      js: `
function addResult(head, x) {
  const gate = new ListNode(0, head);
  let before = gate;
  while (before.next && before.next.value < x) before = before.next;
  if (before.next && before.next.value === x) return gate.next;
  before.next = new ListNode(x, before.next);
  return gate.next;
}
`,
    },
    {
      name: 'Returns the new node',
      js: `
function addResult(head, x) {
  const gate = new ListNode(0, head);
  let before = gate;
  while (before.next && before.next.value < x) before = before.next;
  before.next = new ListNode(x, before.next);
  return before.next;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping on the first larger result', text: 'There the place is behind you, and a linked list has no way back. What is hung in behind this node stands one place too late. And if no larger result comes, the walk falls off the end.', wrong: 'Goes one node too far', shows: { head: [1, 2, 8, 9], x: 5 } },
    { title: 'Starting on the head', text: 'Who stands on the first node and looks at the second can never put anything before the first. Either treat this case on its own, or begin on a node in front of the head.', wrong: 'Forgets that the new result can be the first', shows: { head: [3, 7], x: 1 } },
    { title: 'Letting go of the rest too early', text: 'If `before` leads to the new node first, the only way to the rest is gone. The new node then finds itself behind `before` and leads to itself for ever. First the new arrow, then the old one.', wrong: 'Bends the arrows in the wrong order', shows: { head: [2, 6], x: 4 } },
    { title: 'Nothing larger, nothing hung in', text: 'If the work is done only when a larger result is found, the worst result of all never gets onto the board. Look for the place in the loop and hang in after it.', wrong: 'Hangs it in only in front of a larger one', shows: { head: [1, 2], x: 3 } },
  ],
  questions: [
    { q: 'Can the place be found faster by halving?', a: 'Not in a linked list. Halving needs to jump into the middle, and here the only way to the middle is through all nodes before it. In an array the place is found quickly, but then the entries behind it have to move.' },
    { q: 'Does it matter on which side of an equal result the new one goes?', a: 'For the numbers alone it does not. If the nodes carry names as well and the earlier player should stay in front, go on while the next result is smaller or equal.' },
    { q: 'What if many results come in, one after the other?', a: 'Each one may cost a walk through the whole list, so n of them cost about n² steps. That is insertion sort. For many values sort them first and merge both lists, or use a tree that keeps its order.' },
    { q: 'What is the node in front of the list good for?', a: 'It gives every node one before it, also the head. Without it you need a second piece of code for a new first node and another one for the empty list.' },
  ],
  related: ['insert-into-a-sorted-ring', 'merge-two-sorted-linked-lists', 'where-would-it-be-inserted'],
}
