const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
// The arrows of the nodes that are still tied in. The others keep showing where they led.
const arrows = (n, gone) => range(0, n).map((i) => { let j = i + 1; while (!gone.has(i) && gone.has(j)) j++; return j < n ? j : null })

export default {
  rank: 9006,
  title: 'Remove later copies from a linked list',
  also: ['remove duplicates from an unsorted linked list', 'keep first occurrence', 'distinct values of a linked list in order'],
  level: 'easy',
  sections: ['hashing'],
  parts: { 'linked-lists': 'remove' },
  tags: ['linked list', 'hash set'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Keep the first node of each value in an unsorted linked list and take out all that come later with the same value.',

  task: [
    'At a village festival the guests write down which song they would like to hear. The slips hang on a string in the order in which they came in, a linked list that begins at `head`. The value of a node is the number of the song.',
    'Each song is played once, when its **first** wish comes up. Take all later wishes for the same song off the string. What stays keeps its order. Return the first node, or an empty list if nobody had a wish.',
  ],
  call: {
    name: 'firstWishes',
    takes: { head: { type: 'list', label: 'Songs in the order of the wishes', min: 1, max: 1000000000, least: 0, upTo: 100000, most: 9 } },
    gives: 'list',
  },
  examples: [
    { in: { head: [24, 7, 31, 24, 7, 18, 31] }, out: [24, 7, 31, 18], why: 'The second wishes for 24, 7 and 31 go. The 18 is a new song between two old ones, so it stays.' },
    { in: { head: [6, 6, 6, 2, 6] }, out: [6, 2], why: 'Four wishes for song 6, and only the first one counts.' },
    { in: { head: [9, 40, 3] }, out: [9, 40, 3], why: 'Three different songs, so nothing changes.' },
  ],
  limits: [
    { is: '0 to 100,000 wishes', so: 'Comparing every wish with all the later ones takes up to 5 billion steps.' },
    { is: 'Song numbers from 1 to 1,000,000,000', so: 'A list with a tick for every possible song would need a billion places for 100,000 wishes.' },
  ],
  hints: [
    'You stand in front of a slip. Which single question decides whether it stays or goes?',
    'Equal songs need not hang side by side. What can you write down on the way, so that you never have to look back?',
    'A slip goes when the arrow of the one before it leads past it. After that, where does your next look have to go: has the new neighbour been checked already?',
  ],
  asks: {
    views: { string: { type: 'list', label: 'the wishes on the string' } },
    *steps({ head }) {
      const n = head.length, gone = new Set([3, 4, 6])
      yield { say: `${n} wishes, and some songs are on the string twice.`, string: { cells: head } }
      yield { say: 'The 24 comes up again later. The first wish counts, the second one goes.', string: { cells: head, tone: { good: [0], bad: [3] } } }
      yield { say: 'The 18 hangs between two copies, but it is the only wish for this song. It stays.', string: { cells: head, tone: { good: [5], bad: [4, 6] } } }
      yield { say: 'Left are 24, 7, 31 and 18, in their old order.', string: { cells: head, next: arrows(n, gone), tone: { good: [0, 1, 2, 5], gone: [...gone] } } }
    },
  },
  hidden: [
    { name: 'Nobody has a wish', in: { head: [] }, breaks: 'Reading the value of the first slip before asking whether there is one.' },
    { name: 'Two wishes, one song', in: { head: [5, 5] }, breaks: 'A loop that ends before the last slip has been looked at. The last one is the copy here.', catches: ['Never looks at the last slip', 'Takes off every song that was wished twice'] },
    { name: 'Three times in a row', in: { head: [8, 8, 8, 1] }, breaks: 'Stepping on after a removal. The slip that moves up is never checked, so the third 8 stays.', catches: ['Steps on after taking a slip off'] },
    { name: 'The first and the last', in: { head: [3, 9, 4, 3] }, breaks: 'Comparing only neighbours. The two wishes for song 3 hang as far apart as they can.', catches: ['Compares only slips side by side', 'Keeps the last wish instead of the first'] },
    { name: 'The copy is the first to come back', in: { head: [2, 10, 2, 11] }, breaks: 'Keeping the later wish of two. Song 2 was wished for before song 10, so it has to stand in front.', catches: ['Keeps the last wish instead of the first', 'Takes off every song that was wished twice'] },
    { name: 'Smallest and largest number', in: { head: [1000000000, 1, 1, 1000000000] }, breaks: 'A table with a place for every song. It would need a billion places for these four slips.', catches: ['Steps on after taking a slip off', 'Never looks at the last slip'] },
    { name: 'Two songs in turn', in: { head: [1, 2, 1, 2, 1, 2] }, breaks: 'Looking one slip back. Neighbours always differ, and still four of the six have to go.', catches: ['Compares only slips side by side'] },
    { name: 'Largest size, one song only', size: 100000, make: (r, n) => ({ head: Array(n).fill(777) }), want: () => [777], breaks: 'Stepping on after each removal. Half of the 100,000 equal slips would stay on the string.', catches: ['Steps on after taking a slip off', 'Takes off every song that was wished twice'] },
    { name: 'Largest size, no song twice', size: 100000, make: 'worst', want: ({ head }) => head, breaks: 'Looking through the rest of the string for each slip. Without a single copy that is 5 billion steps.', catches: ['look-behind-each'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A list of the songs seen so far that is searched from the front. More than 40,000 songs end up in it.', catches: ['look-behind-each', 'Compares only slips side by side', 'Keeps the last wish instead of the first'] },
  ],
  random: (r, n = r.int(0, 9)) => ({ head: n > 9 ? r.ints(n, 1, n >> 1) : r.ints(n, 1, 6) }),
  worst: (n) => ({ head: range(0, n).map((i) => 3 * i + 5) }),

  approaches: [
    {
      id: 'look-behind-each',
      name: 'Look through the rest for each slip',
      time: 'O(n²)', space: 'O(1)',
      cost: 'If all songs differ, the first slip is compared with n − 1 others, the next one with n − 2, and so on. For 100,000 slips that makes 5 billion steps.',
      idea: 'Take the first slip and walk once through everything behind it. Whenever the same song comes up, lead the arrow of the slip before past it. Then the first song is done, and the same is repeated for the next slip that is still on the string.',
      right: 'When it is the turn of a slip, all copies of the songs before it have been taken off. So it is the first wish for its song and may stay. The walk behind it then finds every later wish for this song, however far away it hangs.',
      use: 'For short lists, or when there is no memory to spare at all.',
      views: { string: { type: 'list', label: 'the wishes on the string' } },
      *steps({ head }) {
        const n = head.length, gone = new Set(), done = []
        const draw = (at, say, tone = {}, places = {}) => ({ at, say, vars: {}, string: { cells: head, next: arrows(n, gone), tone: { ...tone, gone: [...gone] }, at: places } })
        if (n) yield draw([], `The ${head[0]} comes first, so it stays for sure. What about the slips behind it?`, {}, { node: 0 })
        for (let i = 0; i < n; i++) {
          if (gone.has(i)) continue
          const rest = range(i + 1, n).filter((j) => !gone.has(j)), same = rest.filter((j) => head[j] === head[i])
          for (const j of same) gone.add(j)
          done.push(i)
          yield draw(['from', ...(same.length ? ['skip'] : []), ...(same.length < rest.length ? ['pass'] : [])], rest.length ? `Compare the ${head[i]} with the ${some(rest.length, 'slip')} behind it. ${same.length ? `${some(same.length, 'copy').replace('copys', 'copies')} ${same.length === 1 ? 'goes' : 'go'}.` : 'None is the same.'}` : `Behind the ${head[i]} nothing is left.`, { now: [i], kept: done.slice(0, -1) }, { node: i })
        }
        yield draw('end', n ? `Every slip that is left is the first wish for its song: ${done.length} of ${n}.` : 'The string is empty and stays so.', { good: done })
        return done.map((i) => head[i])
      },
      code: {
        python: `
def first_wishes(head):
    node = head
    while node:
        before = node                             #@ from
        while before.next:
            if before.next.value == node.value:
                before.next = before.next.next    #@ skip
            else:
                before = before.next              #@ pass
        node = node.next                          #@ from
    return head                                   #@ end
`,
        js: `
function firstWishes(head) {
  for (let node = head; node; node = node.next) {   //@ from
    let before = node;                              //@ from
    while (before.next) {
      if (before.next.value === node.value) {
        before.next = before.next.next;             //@ skip
      } else {
        before = before.next;                       //@ pass
      }
    }
  }
  return head;                                      //@ end
}
`,
        java: `
class Solution {
  static ListNode firstWishes(ListNode head) {
    for (ListNode node = head; node != null; node = node.next) {   //@ from
      ListNode before = node;                       //@ from
      while (before.next != null) {
        if (before.next.value == node.value) {
          before.next = before.next.next;           //@ skip
        } else {
          before = before.next;                     //@ pass
        }
      }
    }
    return head;                                    //@ end
  }
}
`,
        cpp: `
ListNode* firstWishes(ListNode* head) {
  for (ListNode* node = head; node; node = node->next) {   //@ from
    ListNode* before = node;                        //@ from
    while (before->next) {
      if (before->next->value == node->value) {
        before->next = before->next->next;          //@ skip
      } else {
        before = before->next;                      //@ pass
      }
    }
  }
  return head;                                      //@ end
}
`,
      },
    },
    {
      id: 'remember-the-songs',
      name: 'Remember which songs have come up',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each slip is looked at once, and asking a hash set takes about the same short time however many songs are in it. In the worst case all n songs go into the set.',
      idea: [
        'A slip has to go exactly when its song has come up before. So do not look ahead, but remember: a set holds all songs that have been seen on the way.',
        'Stand on a slip that stays and look at the next one. If its song is in the set, lead the arrow past it and **do not move**, because a new neighbour has come up that nobody has checked. If the song is new, step on to it and put it into the set.',
      ],
      right: 'The set holds the songs of all slips from the first one to the one you stand on, and none of them twice. The next slip is a later copy if and only if its song is in there. Either it is taken off, or it joins the slips that stay. Both keep the sentence true, and each round leaves one unchecked slip less, so the walk ends.',
      use: 'The usual answer, for lists in any order. In a sorted list a look at the neighbour is enough and the set can go.',
      views: { string: { type: 'list', label: 'the wishes on the string' }, seen: { type: 'set', label: 'songs that have come up' } },
      *steps({ head }) {
        const n = head.length, gone = new Set(), stay = [], seen = []
        const draw = (at, say, node, tone = {}, mark = {}) => ({ at, say, vars: {}, string: { cells: head, next: arrows(n, gone), tone: { ...tone, gone: [...gone] }, at: node === null ? {} : { node } }, seen: { cells: [...seen], tone: mark } })
        if (!n) { yield { at: 'empty', say: 'There is no slip, so there is nothing to take off.', vars: {}, string: { cells: [] }, seen: { cells: [] } }; return [] }
        stay.push(0)
        seen.push(head[0])
        yield draw('begin', `The first slip always stays. Song ${head[0]} goes into the set.`, 0, { now: [0] }, { now: [head[0]] })
        let node = 0
        for (let j = 1; j < n; j++) {
          const x = head[j]
          if (seen.includes(x)) {
            gone.add(j)
            yield draw('skip', `${x} is in the set already, so this slip goes. Stay on the ${head[node]}${j + 1 < n ? `: its next one is the ${head[j + 1]} now` : ', whose arrow ends here now'}.`, node, { now: [node], kept: stay.filter((i) => i !== node) }, { bad: [x] })
          } else {
            node = j
            stay.push(j)
            seen.push(x)
            yield draw('keep', `${x} is new. Step on to it and put it into the set.`, node, { now: [node], kept: stay.filter((i) => i !== node) }, { now: [x] })
          }
        }
        yield draw('end', `The string is checked to its end. ${some(stay.length, 'slip')} ${stay.length === 1 ? 'stays' : 'stay'}.`, null, { good: stay })
        return stay.map((i) => head[i])
      },
      code: {
        python: `
def first_wishes(head):
    if not head:
        return None                        #@ empty
    seen, node = {head.value}, head        #@ begin
    while node.next:
        if node.next.value in seen:
            node.next = node.next.next     #@ skip
        else:
            node = node.next               #@ keep
            seen.add(node.value)           #@ keep
    return head                            #@ end
`,
        js: `
function firstWishes(head) {
  if (!head) return null;                  //@ empty
  const seen = new Set([head.value]);      //@ begin
  let node = head;                         //@ begin
  while (node.next) {
    if (seen.has(node.next.value)) {
      node.next = node.next.next;          //@ skip
    } else {
      node = node.next;                    //@ keep
      seen.add(node.value);                //@ keep
    }
  }
  return head;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode firstWishes(ListNode head) {
    if (head == null) return null;         //@ empty
    Set<Integer> seen = new HashSet<>();   //@ begin
    seen.add(head.value);                  //@ begin
    ListNode node = head;                  //@ begin
    while (node.next != null) {
      if (seen.contains(node.next.value)) {
        node.next = node.next.next;        //@ skip
      } else {
        node = node.next;                  //@ keep
        seen.add(node.value);              //@ keep
      }
    }
    return head;                           //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
using namespace std;

ListNode* firstWishes(ListNode* head) {
  if (!head) return nullptr;               //@ empty
  unordered_set<int> seen{head->value};    //@ begin
  ListNode* node = head;                   //@ begin
  while (node->next) {
    if (seen.count(node->next->value)) {
      node->next = node->next->next;       //@ skip
    } else {
      node = node->next;                   //@ keep
      seen.insert(node->value);            //@ keep
    }
  }
  return head;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only slips side by side',
      js: `
function firstWishes(head) {
  let node = head;
  while (node && node.next) {
    if (node.next.value === node.value) node.next = node.next.next;
    else node = node.next;
  }
  return head;
}
`,
    },
    {
      name: 'Steps on after taking a slip off',
      js: `
function firstWishes(head) {
  if (!head) return null;
  const seen = new Set([head.value]);
  for (let node = head; node && node.next; node = node.next) {
    if (seen.has(node.next.value)) node.next = node.next.next;
    if (node.next) seen.add(node.next.value);
  }
  return head;
}
`,
    },
    {
      name: 'Keeps the last wish instead of the first',
      js: `
function firstWishes(head) {
  const left = new Map();
  for (let node = head; node; node = node.next) left.set(node.value, (left.get(node.value) || 0) + 1);
  const front = new ListNode(0, head);
  let before = front;
  while (before.next) {
    const song = before.next.value, count = left.get(song);
    left.set(song, count - 1);
    if (count > 1) before.next = before.next.next;
    else before = before.next;
  }
  return front.next;
}
`,
    },
    {
      name: 'Takes off every song that was wished twice',
      js: `
function firstWishes(head) {
  const count = new Map();
  for (let node = head; node; node = node.next) count.set(node.value, (count.get(node.value) || 0) + 1);
  const front = new ListNode(0, head);
  let before = front;
  while (before.next) {
    if (count.get(before.next.value) > 1) before.next = before.next.next;
    else before = before.next;
  }
  return front.next;
}
`,
    },
    {
      name: 'Never looks at the last slip',
      js: `
function firstWishes(head) {
  if (!head) return null;
  const seen = new Set([head.value]);
  let node = head;
  while (node.next && node.next.next) {
    if (seen.has(node.next.value)) node.next = node.next.next;
    else { node = node.next; seen.add(node.value); }
  }
  return head;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the neighbour only', text: 'That is enough in a sorted list, where equal values hang side by side. Here a guest may wish for the same song an hour later. So you need something that remembers all songs before, not just the last one.', wrong: 'Compares only slips side by side', shows: { head: [1, 2, 1] } },
    { title: 'Moving on in any case', text: 'When a slip is taken off, a new one moves up into its place. If you step on at once, you stand on it without having asked about it. Move only when the next slip stays.', wrong: 'Steps on after taking a slip off', shows: { head: [4, 4, 4] } },
    { title: 'Keeping the wrong one of two', text: 'Counting first and taking a slip off as long as more of its kind follow keeps the **last** wish. The songs are the same then, but their order is another one.', wrong: 'Keeps the last wish instead of the first', shows: { head: [1, 2, 1] } },
    { title: 'Stopping one slip too early', text: 'Who asks for `node.next.next` in the loop, to be safe when an arrow is led past a slip, leaves out the last one. That is not needed: if the last slip goes, its arrow to nowhere is taken over, and that is right.', wrong: 'Never looks at the last slip', shows: { head: [6, 6] } },
  ],
  questions: [
    { q: 'Can I do it without extra memory in less than n² steps?', a: 'Hardly, if the order has to stay. You could sort the slips by song and place, take the copies out and sort back by place. That needs about n log n steps, but each slip has to know its old place.' },
    { q: 'Why not collect the values and build a new list?', a: 'That works and is about as fast. It makes new nodes, though. If other parts of a program hold a node of the old list, they would not see the change, and the memory is needed twice for a while.' },
    { q: 'Does a set in Python or JavaScript keep the order?', a: 'In JavaScript a `Set` gives its values back in the order in which they went in, and so does a `dict` in Python. A Python `set` and a `HashSet` in Java do not. Here it does not matter, because the order comes from the list itself.' },
    { q: 'What if a song may be played twice?', a: 'Keep a map with a count for each song instead of a set. A slip stays as long as its count is below 2, and the rest of the walk does not change.' },
  ],
  related: ['remove-every-value-that-repeats', 'remove-repeats-from-a-sorted-list', 'remove-all-nodes-with-a-value'],
}
