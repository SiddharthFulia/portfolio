const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const chain = (n) => from(0, n).map((i) => (i + 1 < n ? i + 1 : null))
// The arrows of a row that is cut at some places: `ends` are the last nodes of the pieces.
const cutAt = (n, ends) => from(0, n).map((i) => (i + 1 < n && !ends.has(i) ? i + 1 : null))
const rising = (list) => [...list].sort((a, b) => a - b)

export default {
  rank: 248,
  title: 'Sort a linked list',
  known: ['merge sort', 'bottom-up merge sort', 'insertion sort'],
  also: ['sort list', 'merge sort on a linked list', 'order the nodes of a list'],
  level: 'medium',
  sections: ['sorting'],
  tags: ['linked list', 'sorting', 'divide and conquer', 'fast and slow pointers'],
  topics: ['linked-lists', 'sorting', 'divide-conquer'],
  about: 'Bring the nodes of a linked list into rising order by moving arrows, and be much faster than quadratic.',

  task: [
    'A postman has clipped his letters together, each one to the letter behind it. On every letter stands a house number. Letters to cellars have a number below zero.',
    'You get the first letter, `head`. Put the letters into rising order and return the first one. All letters stay, also when several go to the same house. Bend the arrows between the nodes. There is no way to jump to a node in the middle.',
  ],
  call: {
    name: 'sortList',
    takes: { head: { type: 'list', label: 'Linked list', min: -100000, max: 100000, least: 0, upTo: 50000, most: 7 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [6, 2, 9, 4, 2, 7] }, out: [2, 2, 4, 6, 7, 9], why: 'Two letters go to house 2, and both are in the answer.' },
    { in: { head: [30, 4, 100, 5] }, out: [4, 5, 30, 100], why: 'These are numbers, not words: 100 comes after 30, although it begins with a 1.' },
    { in: { head: [8, -3] }, out: [-3, 8], why: 'Numbers below zero come first.' },
  ],
  limits: [
    { is: '0 to 50,000 letters', so: 'Looking for the place of each letter from the front can take 1.25 billion steps. Halving and merging takes about 800,000.' },
    { is: 'Numbers between -100,000 and 100,000', so: 'All fit into 32 bits. Compare them directly instead of subtracting, that is always safe.' },
  ],
  hints: [
    'Two lists that are in order are quickly made into one: always take the smaller of the two first nodes. How do you get lists that are in order?',
    'A list with a single node is in order. So cut until only single nodes are left, and merge on the way back.',
    'You need no function that calls itself for this. Begin with single nodes and merge neighbours: first pieces of 1, then of 2, then of 4.',
  ],
  asks: {
    views: { list: { type: 'list', label: 'the letters' } },
    *steps({ head: cells }) {
      const after = rising(cells), draw = (say, list, tone = {}, at) => ({ say, list: { cells: list, next: chain(list.length), tone, at } })
      yield draw('Six letters, clipped together in no particular order. You hold the first one.', cells, {}, { head: 0 })
      yield draw('In the end no number may be smaller than the one before it.', after, { good: from(0, 6) })
      yield draw('There are two letters for house 2. Both have to stay, next to each other.', after, { pair: [0, 1] })
      yield draw('If only neighbours changed places on a single walk, this would come out. The 2 behind the 4 is still wrong.', [2, 6, 4, 2, 7, 9], { bad: [1, 2, 3] })
      yield draw('Return the first letter of the new order, a 2. Then come 2, 4, 6, 7, 9.', after, { good: from(0, 6) }, { answer: 0 })
    },
  },
  cases: [
    { name: 'No letter', in: { head: [] } },
    { name: 'One letter', in: { head: [5] } },
    { name: 'In order already', in: { head: [1, 2, 3, 4, 5] } },
    { name: 'The other way round', in: { head: [5, 4, 3, 2, 1] } },
    { name: 'All to the same house', in: { head: [7, 7, 7, 7] } },
    { name: 'The smallest at the end', in: { head: [2, 3, 4, 5, 1] } },
    { name: 'One, two and three digits', in: { head: [100, 9, 10, 99, 1] } },
    { name: 'Smallest and largest number', in: { head: [100000, 0, -100000, 100000, -1] } },
    { name: '777 letters', in: { head: from(0, 777).map((i) => (i * 389) % 777) } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 7)) {
    const [a, b] = n > 7 ? [-100000, 100000] : r.chance(0.5) ? [0, 6] : [-15, 120]
    return { head: r.ints(n, a, b) }
  },
  worst: (n) => ({ head: from(0, n) }),

  approaches: [
    {
      id: 'insert',
      name: 'Put each letter into its place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each letter the sorted part is walked from its front, on average half of it or more. In the worst case that makes n² / 2 steps.',
      idea: [
        'Keep two lists: a sorted one, which is empty at first, and the rest. Take the first letter of the rest and look for its place in the sorted list, from the front on.',
        'Hang it in where the next number is larger. In an array everything behind would have to move. In a linked list two new arrows are enough.',
      ],
      right: 'The first list is in order before and after every round, because the new letter comes behind all numbers that are smaller or equal and before the first larger one. Each round takes one letter out of the rest. So when the rest is empty, all letters are in the sorted list.',
      use: 'For short lists, or when letters arrive one at a time and the list has to be in order all along.',
      views: { list: { type: 'list', label: 'sorted above, the rest below' } },
      *steps({ head }) {
        const sorted = [], rest = [...head], n = head.length
        const draw = (at, say, tone = {}, places) => {
          const s = sorted.length
          return { at, say, list: { cells: [...sorted, ...rest], next: cutAt(n, new Set([s - 1])), row: from(0, n).map((i) => (i < s ? 0 : 1)), tone: { good: from(0, s), ...tone }, at: places } }
        }
        yield draw('begin', n ? `Nothing is sorted yet. Each of the ${n === 1 ? 'one letter' : `${n} letters`} has to find its place among those that are, one after the other.` : 'There is no letter, so nothing has to be sorted.')
        while (rest.length) {
          const x = rest[0], s = sorted.length
          let at = 0
          while (at < s && sorted[at] <= x) at++
          yield draw('seek', !s ? `Take ${x}. The sorted list is empty, so every place is right.` : at === 0 ? `Take ${x}. It is smaller than ${sorted[0]}, so it goes to the front.` : at === s ? `Take ${x}. No sorted number is larger, so it goes behind ${sorted[s - 1]}.` : `Take ${x}. Walk past ${sorted.slice(0, at).join(', ')}. Then comes ${sorted[at]}, which is larger. In between is the place.`, { now: [s] }, { before: at ? at - 1 : null, node: s })
          sorted.splice(at, 0, rest.shift())
          yield draw('put', `Hang ${x} in${at ? ` behind ${sorted[at - 1]}` : ' at the front'}. ${rest.length ? `${sorted.length} of ${n} are sorted.` : 'The rest is empty.'}`, { now: [at] })
        }
        yield draw('end', n ? `All letters are in order. The first one is ${sorted[0]}.` : 'Return the empty list.')
        return sorted
      },
      code: {
        python: `
def sort_list(head):
    gate = ListNode(0)                                          #@ begin
    while head:
        node, head = head, head.next                            #@ seek
        before = gate                                           #@ seek
        while before.next and before.next.value <= node.value:  #@ seek
            before = before.next
        node.next = before.next                                 #@ put
        before.next = node                                      #@ put
    return gate.next                                            #@ end
`,
        js: `
function sortList(head) {
  const gate = new ListNode(0);                                                   //@ begin
  let node = head;
  while (node) {
    const rest = node.next;
    let before = gate;                                                            //@ seek
    while (before.next && before.next.value <= node.value) before = before.next;  //@ seek
    node.next = before.next;                                                      //@ put
    before.next = node;                                                           //@ put
    node = rest;
  }
  return gate.next;                                                               //@ end
}
`,
        java: `
class Solution {
  static ListNode sortList(ListNode head) {
    ListNode gate = new ListNode(0), node = head;                       //@ begin
    while (node != null) {
      ListNode rest = node.next, before = gate;                         //@ seek
      while (before.next != null && before.next.value <= node.value) {  //@ seek
        before = before.next;
      }
      node.next = before.next;                                          //@ put
      before.next = node;                                               //@ put
      node = rest;
    }
    return gate.next;                                                   //@ end
  }
}
`,
        cpp: `
ListNode* sortList(ListNode* head) {
  ListNode gate(0);                                               //@ begin
  ListNode* node = head;
  while (node) {
    ListNode *rest = node->next, *before = &gate;                 //@ seek
    while (before->next && before->next->value <= node->value) {  //@ seek
      before = before->next;
    }
    node->next = before->next;                                    //@ put
    before->next = node;                                          //@ put
    node = rest;
  }
  return gate.next;                                               //@ end
}
`,
      },
    },
    {
      id: 'halve',
      name: 'Cut in half, sort both, merge them',
      time: 'O(n log n)', space: 'O(log n)',
      cost: 'After log n halvings only single letters are left. On each level all n letters are merged once. The open calls take log n places.',
      idea: [
        'Find the middle with a slow and a fast walker and cut the list there. Sort both halves in the same way. A single letter is in order.',
        'Merge the two sorted halves: compare their first letters, take the smaller one, and go on until one half is used up. What is left of the other one hangs together already, so one arrow brings all of it along.',
      ],
      right: 'The smallest letter of two sorted lists is the first of one of them, so the merge always takes the right one. If both halves are sorted, the merged list is too. The halves are shorter than the list, and a list of one letter needs no sorting. So it holds for every length.',
      use: 'The usual choice for linked lists. Unlike other fast ways to sort, it only ever goes forwards and never has to jump to a place.',
      views: { list: { type: 'list', label: 'the letters, in pieces' } },
      *steps({ head }) {
        const cells = [...head], n = cells.length, ends = new Set([n - 1])
        const draw = (at, say, tone = {}, places) => ({ at, say, list: { cells, next: cutAt(n, ends), tone, at: places } })
        const words = (a, b) => cells.slice(a, b).join(', ')
        if (n < 2) { yield draw('single', n ? `${cells[0]} is alone, so it is in order.` : 'There is no letter, so nothing has to be sorted.', { good: from(0, n) }); return cells }
        function* sort(a, b) {
          if (b - a < 2) return
          const mid = a + Math.ceil((b - a) / 2)
          ends.add(mid - 1)
          yield draw(b - a < 4 ? ['halve', 'single'] : 'halve', `${b - a === n && n > 3 ? 'Two sorted halves are quickly merged. So cut in the middle and sort both first' : `Cut ${words(a, b)} in the middle`}: ${words(a, mid)} and ${words(mid, b)}.${b - a === 2 ? ' Each of them is alone and in order.' : ''}`, { now: from(a, mid), pair: from(mid, b) })
          yield* sort(a, mid)
          yield* sort(mid, b)
          const left = cells.slice(a, mid), right = cells.slice(mid, b)
          const whole = b - a === n && n > 3 // the last merge is shown letter by letter
          if (whole) yield draw('compare', `Merge ${left.join(', ')} with ${right.join(', ')}. Both are in order, so the smallest letter of all is one of the two at the front.`, { now: [a], pair: [mid] }, { a, b: mid })
          else yield draw(['compare', left[0] <= right[0] ? 'front' : 'back'], `Merge ${left.join(', ')} with ${right.join(', ')}. ${left[0] === right[0] ? `Both begin with ${left[0]}, so take the one of the front half first.` : `The first ones are ${left[0]} and ${right[0]}, so take ${Math.min(left[0], right[0])} first.`}`, { now: from(a, mid), pair: from(mid, b) }, { a, b: mid })
          let i = 0, j = 0
          const out = []
          while (i < left.length && j < right.length) {
            const x = left[i], y = right[j], front = x <= y
            out.push(front ? left[i++] : right[j++])
            if (!whole) continue
            const l = left.slice(i), r = right.slice(j), d = out.length
            yield {
              at: ['compare', front ? 'front' : 'back'], say: x === y ? `In front are ${x} and ${y}. They are equal, so take the one of the front half.` : `In front are ${x} and ${y}. Take ${Math.min(x, y)}. All others are at least as large.`,
              list: { cells: [...out, ...l, ...r], next: cutAt(n, new Set([d - 1, d + l.length - 1])), row: [...out.map(() => 0), ...l.map(() => 1), ...r.map(() => 2)], tone: { good: from(0, d), now: l.length ? [d] : [], pair: r.length ? [d + l.length] : [] } },
            }
          }
          const over = i < left.length ? left.slice(i) : right.slice(j)
          out.push(...over)
          out.forEach((x, k) => { cells[a + k] = x })
          ends.delete(mid - 1)
          yield draw('rest', `${whole ? 'One half is used up.' : 'Go on like this until one half is used up.'} Then ${over.join(', ')} ${over.length === 1 ? 'is' : 'are'} left and ${over.length === 1 ? 'goes' : 'go'} to the end: ${words(a, b)}.`, { good: from(a, b) })
        }
        yield* sort(0, n)
        return cells
      },
      code: {
        python: `
def sort_list(head):
    if not head or not head.next:               #@ single
        return head                             #@ single
    slow, fast = head, head.next
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next  #@ halve
    back, slow.next = slow.next, None           #@ halve
    a, b = sort_list(head), sort_list(back)
    gate = end = ListNode(0)
    while a and b:
        if a.value <= b.value:                  #@ compare
            end.next, a = a, a.next             #@ front
        else:
            end.next, b = b, b.next             #@ back
        end = end.next
    end.next = a or b                           #@ rest
    return gate.next                            #@ rest
`,
        js: `
function sortList(head) {
  if (!head || !head.next) return head;                    //@ single
  let slow = head, fast = head.next;
  while (fast && fast.next) {
    slow = slow.next;                                      //@ halve
    fast = fast.next.next;
  }
  const back = slow.next;                                  //@ halve
  slow.next = null;                                        //@ halve
  let a = sortList(head), b = sortList(back);
  const gate = new ListNode(0);
  let end = gate;
  while (a && b) {
    if (a.value <= b.value) { end.next = a; a = a.next; }  //@ compare front
    else { end.next = b; b = b.next; }                     //@ back
    end = end.next;
  }
  end.next = a || b;                                       //@ rest
  return gate.next;                                        //@ rest
}
`,
        java: `
class Solution {
  static ListNode sortList(ListNode head) {
    if (head == null || head.next == null) return head;      //@ single
    ListNode slow = head, fast = head.next;
    while (fast != null && fast.next != null) {
      slow = slow.next;                                      //@ halve
      fast = fast.next.next;
    }
    ListNode back = slow.next;                               //@ halve
    slow.next = null;                                        //@ halve
    ListNode a = sortList(head), b = sortList(back);
    ListNode gate = new ListNode(0), end = gate;
    while (a != null && b != null) {
      if (a.value <= b.value) { end.next = a; a = a.next; }  //@ compare front
      else { end.next = b; b = b.next; }                     //@ back
      end = end.next;
    }
    end.next = a != null ? a : b;                            //@ rest
    return gate.next;                                        //@ rest
  }
}
`,
        cpp: `
ListNode* sortList(ListNode* head) {
  if (!head || !head->next) return head;                       //@ single
  ListNode *slow = head, *fast = head->next;
  while (fast && fast->next) {
    slow = slow->next;                                         //@ halve
    fast = fast->next->next;
  }
  ListNode* back = slow->next;                                 //@ halve
  slow->next = nullptr;                                        //@ halve
  ListNode *a = sortList(head), *b = sortList(back);
  ListNode gate(0);
  ListNode* end = &gate;
  while (a && b) {
    if (a->value <= b->value) { end->next = a; a = a->next; }  //@ compare front
    else { end->next = b; b = b->next; }                       //@ back
    end = end->next;
  }
  end->next = a ? a : b;                                       //@ rest
  return gate.next;                                            //@ rest
}
`,
      },
    },
    {
      id: 'pieces',
      name: 'Merge pieces of 1, then 2, then 4 letters',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'The size of the pieces doubles each round, so there are about log n rounds. Each round walks over all n letters. No call waits for another one.',
      idea: [
        'The halving ends at single letters in any case. So begin there: each letter is a sorted piece of size 1.',
        'Walk along the list. Cut off one piece, cut off the next one, merge the two and hang the result behind what is done already. At the end of the walk all pieces are twice as large.',
        'Begin again at the front, until one piece is as long as the list. The last piece of a round may be shorter, or have no partner. Merging it with nothing leaves it as it is.',
      ],
      right: 'Before a round all pieces of the present size are sorted. Merging two neighbours gives a sorted piece of double size, and the round covers the whole list, because it goes on exactly where the last cut was made. So the claim holds for the next round. When a piece is as long as the list, everything is in order.',
      use: 'When even the memory for the open calls counts, or a recursion is not wanted. Otherwise the way with halves is shorter to write.',
      views: { list: { type: 'list', label: 'the letters, in pieces' } },
      *steps({ head }) {
        const cells = [...head], n = cells.length
        let size = 1
        // The last node of every piece while the pieces before `at` are merged already.
        const ends = (at) => new Set(from(0, n).filter((i) => i === n - 1 || (i < at ? (i + 1) % (2 * size) === 0 : (i + 1 - at) % size === 0)))
        const draw = (name, say, at, tone = {}, places) => ({ at: name, say, vars: { size }, list: { cells, next: cutAt(n, ends(at)), tone, at: places } })
        yield { at: 'count', say: n ? `${n > 1 ? `Two sorted pieces can be merged on one walk. So sorted pieces have to grow until one has all the letters. Count them: ${n}.` : 'Count the letters: 1. One alone is in order.'}` : 'There is no letter, so nothing has to be sorted.', vars: {}, list: { cells, next: chain(n), tone: { now: from(0, n) } } }
        for (; size < n; size *= 2) {
          yield draw([size === 1 ? 'one' : 'size', 'round'], size === 1 ? 'Each letter alone is a sorted piece of size 1. Merge neighbours two by two.' : `Now the pieces have up to ${size} letters, each sorted in itself. Begin again at the front.`, 0, { good: size === 1 ? [] : from(0, n) })
          for (let at = 0; at < n; at += 2 * size) {
            const mid = Math.min(at + size, n), end = Math.min(at + 2 * size, n), a = cells.slice(at, mid), b = cells.slice(mid, end)
            yield draw('cut', b.length ? `Cut off ${a.join(', ')} and ${b.join(', ')}.` : `Cut off ${a.join(', ')}. No second piece is left to merge it with.`, at, { good: from(0, at), now: from(at, mid), pair: from(mid, end) }, { a: at, b: b.length ? mid : null })
            rising([...a, ...b]).forEach((x, k) => { cells[at + k] = x })
            yield draw('merge', b.length ? `Merge them, always the smaller first one: ${cells.slice(at, end).join(', ')}. Hang this behind what is done.` : `So ${a.join(', ')} ${a.length === 1 ? 'stays as it is and is' : 'stay as they are and are'} hung behind what is done.`, end, { good: from(0, end) })
          }
        }
        yield { at: 'end', say: n ? `One piece has all ${n === 1 ? 'there is' : `${n} letters`}. It begins with ${cells[0]}.` : 'Return the empty list.', vars: {}, list: { cells, next: chain(n), tone: { good: from(0, n) } } }
        return cells
      },
      code: {
        python: `
def cut(node, size):
    for _ in range(size - 1):
        if node:
            node = node.next
    if not node:
        return None
    rest, node.next = node.next, None
    return rest


def merge(end, a, b):
    while a and b:
        if a.value <= b.value:
            end.next, a = a, a.next
        else:
            end.next, b = b, b.next
        end = end.next
    end.next = a or b
    while end.next:
        end = end.next
    return end


def sort_list(head):
    count, node = 0, head
    while node:
        count, node = count + 1, node.next  #@ count
    gate, size = ListNode(0, head), 1       #@ one
    while size < count:                     #@ round
        end, node = gate, gate.next
        while node:
            a = node
            b = cut(a, size)                #@ cut
            node = cut(b, size)             #@ cut
            end = merge(end, a, b)          #@ merge
        size *= 2                           #@ size
    return gate.next                        #@ end
`,
        js: `
function cut(node, size) {
  for (let i = 1; i < size && node; i++) node = node.next;
  if (!node) return null;
  const rest = node.next;
  node.next = null;
  return rest;
}

function merge(end, a, b) {
  while (a && b) {
    if (a.value <= b.value) { end.next = a; a = a.next; }
    else { end.next = b; b = b.next; }
    end = end.next;
  }
  end.next = a || b;
  while (end.next) end = end.next;
  return end;
}

function sortList(head) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;  //@ count
  const gate = new ListNode(0, head);
  for (let size = 1; size < count; size *= 2) {           //@ one round size
    let end = gate, node = gate.next;
    while (node) {
      const a = node;
      const b = cut(a, size);                             //@ cut
      node = cut(b, size);                                //@ cut
      end = merge(end, a, b);                             //@ merge
    }
  }
  return gate.next;                                       //@ end
}
`,
        java: `
class Solution {
  static ListNode cut(ListNode node, int size) {
    for (int i = 1; i < size && node != null; i++) node = node.next;
    if (node == null) return null;
    ListNode rest = node.next;
    node.next = null;
    return rest;
  }

  static ListNode merge(ListNode end, ListNode a, ListNode b) {
    while (a != null && b != null) {
      if (a.value <= b.value) { end.next = a; a = a.next; }
      else { end.next = b; b = b.next; }
      end = end.next;
    }
    end.next = a != null ? a : b;
    while (end.next != null) end = end.next;
    return end;
  }

  static ListNode sortList(ListNode head) {
    int count = 0;
    for (ListNode node = head; node != null; node = node.next) count++;  //@ count
    ListNode gate = new ListNode(0, head);
    for (int size = 1; size < count; size *= 2) {                        //@ one round size
      ListNode end = gate, node = gate.next;
      while (node != null) {
        ListNode a = node;
        ListNode b = cut(a, size);                                       //@ cut
        node = cut(b, size);                                             //@ cut
        end = merge(end, a, b);                                          //@ merge
      }
    }
    return gate.next;                                                    //@ end
  }
}
`,
        cpp: `
ListNode* cut(ListNode* node, int size) {
  for (int i = 1; i < size && node; i++) node = node->next;
  if (!node) return nullptr;
  ListNode* rest = node->next;
  node->next = nullptr;
  return rest;
}

ListNode* join(ListNode* end, ListNode* a, ListNode* b) {
  while (a && b) {
    if (a->value <= b->value) { end->next = a; a = a->next; }
    else { end->next = b; b = b->next; }
    end = end->next;
  }
  end->next = a ? a : b;
  while (end->next) end = end->next;
  return end;
}

ListNode* sortList(ListNode* head) {
  int count = 0;
  for (ListNode* node = head; node; node = node->next) count++;  //@ count
  ListNode gate(0, head);
  for (int size = 1; size < count; size *= 2) {                  //@ one round size
    ListNode *end = &gate, *node = gate.next;
    while (node) {
      ListNode* a = node;
      ListNode* b = cut(a, size);                                //@ cut
      node = cut(b, size);                                       //@ cut
      end = join(end, a, b);                                     //@ merge
    }
  }
  return gate.next;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps neighbours on a single walk',
      js: `
function sortList(head) {
  for (let node = head; node && node.next; node = node.next) {
    if (node.value > node.next.value) [node.value, node.next.value] = [node.next.value, node.value];
  }
  return head;
}
`,
    },
    {
      name: 'Forgets what is left when one half is used up',
      js: `
function sortList(head) {
  if (!head || !head.next) return head;
  let slow = head, fast = head.next;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  const back = slow.next;
  slow.next = null;
  let a = sortList(head), b = sortList(back);
  const gate = new ListNode(0);
  let end = gate;
  while (a && b) {
    if (a.value <= b.value) { end.next = new ListNode(a.value); a = a.next; }
    else { end.next = new ListNode(b.value); b = b.next; }
    end = end.next;
  }
  return gate.next;
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function sortList(head) {
  const values = [];
  for (let node = head; node; node = node.next) values.push(node.value);
  values.sort();
  return values.reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
    {
      name: 'Keeps only one letter for each house',
      js: `
function sortList(head) {
  const values = new Set();
  for (let node = head; node; node = node.next) values.add(node.value);
  return [...values].sort((a, b) => a - b).reduceRight((next, value) => new ListNode(value, next), null);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one walk', text: 'A walk that swaps neighbours brings the largest number to the end. Everything else may still be out of order, and a small number moves forward by one place only. It would take up to n walks.', wrong: 'Swaps neighbours on a single walk', shows: { head: [3, 2, 1] } },
    { title: 'Losing the end of a merge', text: 'When one half is used up, the other one still has at least one letter. It has to be hung on, or every merge loses something.', wrong: 'Forgets what is left when one half is used up', shows: { head: [2, 1] } },
    { title: 'Not cutting between the halves', text: 'If the last node of the front half keeps its arrow, the front half still contains the back half. The recursion then never gets to single nodes and does not end.' },
    { title: 'Comparing numbers as text', text: 'In JavaScript `sort()` without a rule compares words, and there 100 stands before 9. Give it `(a, b) => a - b`, or compare the values yourself.', wrong: 'Sorts the numbers as if they were words', shows: { head: [9, 100] } },
    { title: 'Throwing out equal numbers', text: 'A set keeps each number once. Here two letters to one house are two letters, and both have to be there afterwards.', wrong: 'Keeps only one letter for each house', shows: { head: [4, 4] } },
  ],
  questions: [
    { q: 'Why is merge sort a good match for linked lists?', a: 'It only walks forwards, which a list can do. Merging needs no second array, because the nodes are only linked in another order. Ways that jump to and fro, such as heap sort, need n steps in a list for what an array does in one.' },
    { q: 'Is it allowed to copy the values into an array and sort them there?', a: 'It gives the right answer and is often faster in practice, since values in an array lie side by side in memory. It costs memory for n values, and the nodes keep their places while their contents change.' },
    { q: 'Do equal letters keep their old order?', a: 'Yes, in all three ways shown here. In a merge the front half goes first when both are equal, `<=` and not `<`. A sort with this property is called stable.' },
    { q: 'Why does fast begin one node further on?', a: 'With two nodes `slow` has to stay on the first one, so that one node comes into each half. If both began at the first node, `slow` would move to the second one, the back half would be empty, and the front half would never get shorter.' },
  ],
  related: ['merge-two-sorted-linked-lists', 'middle-of-a-linked-list'],
}
