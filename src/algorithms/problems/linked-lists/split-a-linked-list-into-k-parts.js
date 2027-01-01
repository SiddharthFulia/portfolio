const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
// The chain after some cuts: each tow in a line of its own, and what is not cut yet below them.
function inLines(n, lengths) {
  const row = lengths.flatMap((length, tow) => Array(length).fill(tow)), next = range(0, n).map((i) => (i + 1 < n ? i + 1 : null))
  let end = 0
  for (const length of lengths) next[(end += length) - 1] = null
  return { row: [...row, ...Array(n - row.length).fill(lengths.length)], next }
}

export default {
  rank: 9014,
  title: 'Split a linked list into k parts',
  also: ['split linked list in parts', 'divide a list into k nearly equal sublists', 'cut a chain evenly'],
  level: 'medium',
  parts: { 'linked-lists': 'sort-reorder-copy' },
  tags: ['linked list', 'remainders'],
  topics: ['linked-lists'],
  about: 'Cut a linked list into at most k parts of nearly the same length, the longer ones first, and keep the order.',

  task: [
    'On a river a long tow of barges hangs together, one behind the other. It is a linked list: `head` is the first barge, and the value of a node says how many tonnes the barge carries. At the next lock `k` tugs wait to take over.',
    'Cut the tow into shorter ones, one for each tug. The order stays as it is: the first tug gets the first barges, the second one those that follow, and so on. The lengths may differ by at most one barge, and the longer tows come first. Nothing counts but the number of barges, not what they carry.',
    'Return the first barge of every tow, in order. No tow is empty: if there are fewer barges than tugs, the last tugs go home.',
  ],
  call: {
    name: 'shareBarges',
    takes: {
      head: { type: 'list', label: 'Tonnes on each barge', min: 0, max: 999, least: 0, upTo: 50000, most: 10 },
      k: { type: 'int', label: 'Number of tugs', min: 1, max: 1000, most: 10 },
    },
    gives: 'list[]',
  },
  examples: [
    { in: { head: [12, 7, 30, 9, 25, 16, 4], k: 3 }, out: [[12, 7, 30], [9, 25], [16, 4]], why: 'Seven barges for three tugs: two for each and one more for the first. 2, 2 and 3 would differ by one as well, but the longer tow has to come first.' },
    { in: { head: [5, 8, 5, 11, 3, 14, 2, 9, 6, 20], k: 4 }, out: [[5, 8, 5], [11, 3, 14], [2, 9], [6, 20]], why: 'Ten barges: each of the four tugs gets two, and the two that are left over go to the first two tugs, one each.' },
    { in: { head: [40, 15], k: 3 }, out: [[40], [15]], why: 'There is no barge for the third tug, so there are only two tows.' },
  ],
  limits: [
    { is: '0 to 50,000 barges', so: 'The length is not told. One walk along the list finds it, and a second one does the cutting.' },
    { is: '1 to 1,000 tugs', so: 'There can be far more tugs than barges. Then every tow has a single barge.' },
  ],
  hints: [
    'Forget the chain for a moment. If you hand out 17 sweets to 5 children one after the other, how many does each of them have in the end?',
    'The whole part of the division is what everybody gets. What does the remainder tell you, and who gets that?',
    'While you walk, count off the barges of one tow and stop **on its last one**. What do you have to remember before you cut its arrow?',
  ],
  asks: {
    views: { chain: { type: 'list', label: 'barges, one line for each tow' } },
    *steps({ head, k }) {
      const n = head.length, draw = (say, lengths, tone = {}) => ({ say, chain: { cells: head, ...inLines(n, lengths), tone } })
      yield draw(`${n} barges hang behind each other, and ${k} tugs wait.`, [])
      yield draw('Cut so that nobody gets two more than another. 4, 2 and 1 is not even enough.', [4, 2, 1], { bad: [0, 1, 2, 3, 6] })
      yield draw('2, 2 and 3 is even enough, but the longer tow has to come first.', [2, 2, 3], { bad: [4, 5, 6] })
      yield draw('3, 2 and 2 is right. The order of the barges has not changed.', [3, 2, 2], { good: range(0, n) })
    },
  },
  hidden: [
    { name: 'No barge at all', in: { head: [], k: 3 }, breaks: 'Answering with a tow for each tug. There is nothing to hand out, so the answer is an empty list.', catches: ['Sends tugs off without a barge'] },
    { name: 'One barge, three tugs', in: { head: [8], k: 3 }, breaks: 'Filling up with empty tows. Two of the three tugs go home here.', catches: ['Sends tugs off without a barge'] },
    { name: 'A single tug', in: { head: [4, 9, 4], k: 1 }, breaks: 'A cut where none belongs. The only tug takes the whole tow as it is.' },
    { name: 'Comes out even', in: { head: [3, 1, 4, 1, 5, 9], k: 3 }, breaks: 'Forgetting the arrow at the cut. The lengths are 2, 2, 2 by every rule, but the first tow would still drag all the others along.', catches: ['Leaves the arrow at the cut'] },
    { name: 'One more than there are tugs', in: { head: [6, 2, 8, 7], k: 3 }, breaks: 'Giving the longer tow to the last tug. Right is 2, 1, 1.', catches: ['Puts the longer tows at the end', 'Leaves all that is over to the last tug'] },
    { name: 'Rounded up too often', in: { head: [1, 2, 3, 4, 5], k: 4 }, breaks: 'Two barges for everybody because 5 : 4 is rounded up. The tows 2, 2 and 1 leave the fourth tug with nothing.', catches: ['Rounds up for every tow'] },
    { name: 'Three left over', in: { head: [10, 20, 30, 40, 50, 60, 70], k: 4 }, breaks: 'Hanging all three barges that are left over onto the last tow. One for each of the first three tugs is right.', catches: ['Leaves all that is over to the last tug'] },
    { name: 'The same load on every barge', in: { head: [5, 5, 5, 5, 5], k: 2 }, breaks: 'A rule that looks at the loads. All are equal, and only the count says where to cut.', catches: ['Puts the longer tows at the end'] },
    { name: 'As many barges as tugs', size: 1000, make: (r, n) => ({ head: r.ints(n, 0, 999), k: Math.min(1000, n) }), want: ({ head }) => head.map((x) => [x]), breaks: 'Looking one barge past the cut. Every tow is a single barge, and behind the last one there is nothing.', catches: ['Leaves the arrow at the cut'] },
    { name: 'Largest size, seven tugs', size: 50000, make: (r, n) => ({ head: r.ints(n, 0, 999), k: 7 }), breaks: 'A recursion with one call for each barge. 50,000 calls inside each other are too deep for most languages.', catches: ['Puts the longer tows at the end'] },
    { name: 'Largest size, 997 tugs', size: 50000, make: (r, n) => ({ head: r.ints(n, 0, 999), k: Math.max(2, Math.floor(n / 50.15)) }), breaks: 'Rounding up. With 51 barges for each tug all are gone after 981 tugs, and 16 tugs wait for nothing.', catches: ['Rounds up for every tow'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Sharing out the remainder wrongly. 50,000 barges for 138 tugs leave 44 over, and they go to the first 44 tugs, one each.', catches: ['Puts the longer tows at the end', 'Leaves all that is over to the last tug'] },
  ],
  random: (r, n = r.int(0, 10)) => ({ head: r.ints(n, 0, n > 10 ? 999 : 30), k: n > 10 ? r.int(2, Math.min(1000, n)) : r.int(1, 6) }),
  worst: (n) => ({ head: range(0, n).map((i) => i % 1000), k: Math.min(1000, Math.max(1, n >> 1)) }),

  approaches: [
    {
      id: 'deal-in-turn',
      name: 'Deal the barges out like cards',
      time: 'O(n + k)', space: 'O(k)', growth: false,
      cost: 'One walk to deal and one to cut, so each of the n barges is passed twice. The list of lengths has one entry for each of the k tugs.',
      idea: [
        'First find out only how long each tow will be. Walk along the barges and deal them out as if they were cards: one for the first tug, one for the second, and after the last tug begin again with the first. It does not matter **which** barge a tug gets in this way, only how many.',
        'Then go back to the head. The lengths are known, so count off the first tow, cut behind its last barge, and go on with the next one until a length is 0.',
      ],
      right: 'After each full round all tugs have the same number. In the last round, which may stop early, the first tugs get one more and the others none. So the lengths differ by at most one and the longer ones stand in front, which is all the task asks for. Cutting along these lengths from the head keeps the order.',
      use: 'When you want to see at once why it is fair, or when the lengths follow a more complicated rule that can be played through.',
      views: { chain: { type: 'list', label: 'barges, one line for each tow' }, sizes: { type: 'row', label: 'how many each tug gets', bars: true, index: false } },
      *steps({ head, k }) {
        const n = head.length, sizes = Array(k).fill(0), cut = []
        const draw = (at, say, vars, tone = {}, mark = {}) => ({ at, say, vars, chain: { cells: head, ...inLines(n, cut), tone }, sizes: { cells: [...sizes], tone: mark } })
        yield draw('begin', `${n ? `${some(n, 'barge')} and ${some(k, 'tug')}` : `No barge and ${some(k, 'tug')}`}. Nobody has anything yet.`, { k })
        for (let from = 0, turn = 1; from < n; from += k, turn++) {
          const now = range(from, Math.min(n, from + k)), all = now.length === k
          for (const i of now) sizes[i % k]++
          yield draw('deal', `Round ${turn}: ${all ? (k === 1 ? 'the only tug gets one.' : `one more for each of the ${k} tugs.`) : `only ${some(now.length, 'barge')} left, so ${now.length === 1 ? 'the first tug gets it' : `the first ${now.length} tugs get them`}.`}`, { k, count: now.at(-1) + 1 }, { now, gone: range(0, from) }, { now: now.map((i) => i % k) })
        }
        const tows = []
        let at = 0
        for (let tug = 0; tug < k && sizes[tug]; tug++) {
          const size = sizes[tug], last = at + size - 1
          tows.push(head.slice(at, last + 1))
          cut.push(size)
          yield draw(['cut', ...(size > 1 ? ['walk'] : [])], `Tug ${tug + 1} takes ${some(size, 'barge')}. ${last + 1 < n ? `Cut behind the ${head[last]}, and go on with the ${head[last + 1]}.` : `The ${head[last]} was the last one.`}`, { k, size }, { good: range(at, last + 1) }, { good: [tug] })
          at = last + 1
        }
        yield draw('end', tows.length ? `All is shared out: ${some(tows.length, 'tow')}${tows.length < k ? `, and ${some(k - tows.length, 'tug')} without work` : ''}.` : 'No barge, no tow.', { k }, { good: range(0, n) })
        return tows
      },
      code: {
        python: `
def share_barges(head, k):
    sizes, count, node = [0] * k, 0, head    #@ begin
    while node:
        sizes[count % k] += 1                #@ deal
        count += 1                           #@ deal
        node = node.next                     #@ deal
    tows, node = [], head
    for size in sizes:
        if size == 0:
            break
        tows.append(node)                    #@ cut
        for _ in range(size - 1):
            node = node.next                 #@ walk
        rest = node.next                     #@ cut
        node.next = None                     #@ cut
        node = rest                          #@ cut
    return tows                              #@ end
`,
        js: `
function shareBarges(head, k) {
  const sizes = new Array(k).fill(0);        //@ begin
  let count = 0;                             //@ begin
  for (let node = head; node; node = node.next) {
    sizes[count % k]++;                      //@ deal
    count++;                                 //@ deal
  }
  const tows = [];
  let node = head;
  for (const size of sizes) {
    if (size === 0) break;
    tows.push(node);                         //@ cut
    for (let i = 1; i < size; i++) node = node.next;   //@ walk
    const rest = node.next;                  //@ cut
    node.next = null;                        //@ cut
    node = rest;                             //@ cut
  }
  return tows;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode[] shareBarges(ListNode head, int k) {
    int[] sizes = new int[k];                //@ begin
    int count = 0;                           //@ begin
    for (ListNode node = head; node != null; node = node.next) {
      sizes[count % k]++;                    //@ deal
      count++;                               //@ deal
    }
    List<ListNode> tows = new ArrayList<>();
    ListNode node = head;
    for (int size : sizes) {
      if (size == 0) break;
      tows.add(node);                        //@ cut
      for (int i = 1; i < size; i++) node = node.next;   //@ walk
      ListNode rest = node.next;             //@ cut
      node.next = null;                      //@ cut
      node = rest;                           //@ cut
    }
    return tows.toArray(new ListNode[0]);    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<ListNode*> shareBarges(ListNode* head, int k) {
  vector<int> sizes(k);                      //@ begin
  int count = 0;                             //@ begin
  for (ListNode* node = head; node; node = node->next) {
    sizes[count % k]++;                      //@ deal
    count++;                                 //@ deal
  }
  vector<ListNode*> tows;
  ListNode* node = head;
  for (int size : sizes) {
    if (size == 0) break;
    tows.push_back(node);                    //@ cut
    for (int i = 1; i < size; i++) node = node->next;   //@ walk
    ListNode* rest = node->next;             //@ cut
    node->next = nullptr;                    //@ cut
    node = rest;                             //@ cut
  }
  return tows;                               //@ end
}
`,
      },
    },
    {
      id: 'divide-and-cut',
      name: 'Divide once, cut while walking',
      time: 'O(n)', space: 'O(1)',
      cost: 'n steps to count, n more to cut, and a single division in between. Besides the answer only a few numbers are kept, however many tugs there are.',
      idea: [
        'Dealing out is a division. Count the barges and divide by `k`: the whole part `least` is what every tug gets, and the remainder `extra` is what the last round still had to give. That is one more barge for each of the first `extra` tugs.',
        'So the length of a tow follows from its number, without a table. Walk `size - 1` steps to its last barge, remember what hangs behind it, cut, and begin the next tow there. When no barge is left you are done, and the tugs without work never come up.',
      ],
      right: 'If `count` = `k` · `least` + `extra`, then `extra` tows of `least` + 1 and the rest of `least` use up all barges, and `extra` is smaller than `k`. Lengths that differ by at most one cannot be anything else: some number of longer ones and the rest shorter by one, and the sum fixes how many. With fewer barges than tugs `least` is 0 and `extra` is `count`, so the first tugs get one each and the list ends there.',
      use: 'The usual answer. The same division shares out pages among printers or rows among threads.',
      views: { chain: { type: 'list', label: 'barges, one line for each tow' }, sizes: { type: 'row', label: 'how many each tug gets', index: false } },
      *steps({ head, k }) {
        const n = head.length, least = Math.floor(n / k), extra = n % k, cut = [], tows = []
        const sizes = range(0, k).map((i) => least + (i < extra ? 1 : 0))
        const draw = (at, say, vars, tone = {}, mark = {}, known = true) => ({ at, say, vars, chain: { cells: head, ...inLines(n, cut), tone }, sizes: { cells: known ? sizes : sizes.map(() => '?'), tone: mark } })
        yield draw(n ? ['begin', 'count'] : 'begin', n ? `Walk along the tow and count ${some(n, 'barge')}.` : 'There is no barge to count.', { k, count: n }, { now: range(0, n) }, {}, false)
        yield draw('divide', `${n} divided by ${k} is ${least}, and ${extra} ${extra === 1 ? 'is' : 'are'} left over. ${extra ? `So each tug gets ${least}, and ${extra === 1 ? 'the first one gets' : `the first ${extra} get`} 1 more.` : 'It comes out even.'}`, { k, count: n, least, extra }, {}, { pair: range(0, extra) })
        for (let at = 0; at < n;) {
          const tug = tows.length, size = sizes[tug], last = at + size - 1
          tows.push(head.slice(at, last + 1))
          cut.push(size)
          yield draw(['size', ...(size > 1 ? ['walk'] : []), 'cut'], `Tug ${tug + 1} gets ${tug < extra ? `${least} + 1 = ${size}` : size}. ${last + 1 < n ? `The ${head[last]} is its last barge, so cut there. The next tow begins with the ${head[last + 1]}.` : `Its last barge is the ${head[last]}, and nothing hangs behind it.`}`, { k, least, extra, size }, { good: range(at, last + 1) }, { good: [tug] })
          at = last + 1
        }
        yield draw('end', tows.length ? `No barge is left. Return ${some(tows.length, 'tow')}.` : 'There is nothing to cut. Return an empty list.', { k }, { good: range(0, n) }, {})
        return tows
      },
      code: {
        python: `
def share_barges(head, k):
    count, node = 0, head                            #@ begin
    while node:
        count += 1                                   #@ count
        node = node.next                             #@ count
    least, extra = divmod(count, k)                  #@ divide
    tows, node = [], head                            #@ divide
    while node:
        tows.append(node)                            #@ size
        size = least + (1 if len(tows) <= extra else 0)   #@ size
        for _ in range(size - 1):
            node = node.next                         #@ walk
        rest = node.next                             #@ cut
        node.next = None                             #@ cut
        node = rest                                  #@ cut
    return tows                                      #@ end
`,
        js: `
function shareBarges(head, k) {
  let count = 0;                                     //@ begin
  for (let node = head; node; node = node.next) count++;   //@ count
  const least = Math.floor(count / k), extra = count % k;  //@ divide
  const tows = [];                                   //@ divide
  let node = head;                                   //@ divide
  while (node) {
    tows.push(node);                                 //@ size
    const size = least + (tows.length <= extra ? 1 : 0);   //@ size
    for (let i = 1; i < size; i++) node = node.next; //@ walk
    const rest = node.next;                          //@ cut
    node.next = null;                                //@ cut
    node = rest;                                     //@ cut
  }
  return tows;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static ListNode[] shareBarges(ListNode head, int k) {
    int count = 0;                                   //@ begin
    for (ListNode node = head; node != null; node = node.next) count++;   //@ count
    int least = count / k, extra = count % k;        //@ divide
    List<ListNode> tows = new ArrayList<>();         //@ divide
    ListNode node = head;                            //@ divide
    while (node != null) {
      tows.add(node);                                //@ size
      int size = least + (tows.size() <= extra ? 1 : 0);   //@ size
      for (int i = 1; i < size; i++) node = node.next;     //@ walk
      ListNode rest = node.next;                     //@ cut
      node.next = null;                              //@ cut
      node = rest;                                   //@ cut
    }
    return tows.toArray(new ListNode[0]);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<ListNode*> shareBarges(ListNode* head, int k) {
  int count = 0;                                     //@ begin
  for (ListNode* node = head; node; node = node->next) count++;   //@ count
  int least = count / k, extra = count % k;          //@ divide
  vector<ListNode*> tows;                            //@ divide
  ListNode* node = head;                             //@ divide
  while (node) {
    tows.push_back(node);                            //@ size
    int size = least + ((int)tows.size() <= extra ? 1 : 0);   //@ size
    for (int i = 1; i < size; i++) node = node->next;         //@ walk
    ListNode* rest = node->next;                     //@ cut
    node->next = nullptr;                            //@ cut
    node = rest;                                     //@ cut
  }
  return tows;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the arrow at the cut',
      js: `
function shareBarges(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  const least = Math.floor(count / k), extra = count % k, tows = [];
  let node = head;
  while (node) {
    tows.push(node);
    const size = least + (tows.length <= extra ? 1 : 0);
    for (let i = 0; i < size; i++) node = node.next;
  }
  return tows;
}
`,
    },
    {
      name: 'Puts the longer tows at the end',
      js: `
function shareBarges(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  const least = Math.floor(count / k), extra = count % k, tows = [];
  let node = head;
  for (let tug = 0; tug < k; tug++) {
    const size = least + (tug >= k - extra ? 1 : 0);
    if (size === 0) continue;
    tows.push(node);
    for (let i = 1; i < size; i++) node = node.next;
    const rest = node.next;
    node.next = null;
    node = rest;
  }
  return tows;
}
`,
    },
    {
      name: 'Rounds up for every tow',
      js: `
function shareBarges(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  const size = Math.ceil(count / k), tows = [];
  let node = head;
  while (node) {
    tows.push(node);
    for (let i = 1; i < size && node.next; i++) node = node.next;
    const rest = node.next;
    node.next = null;
    node = rest;
  }
  return tows;
}
`,
    },
    {
      name: 'Leaves all that is over to the last tug',
      js: `
function shareBarges(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  const size = Math.max(1, Math.floor(count / k)), tows = [];
  let node = head;
  while (node && tows.length < k) {
    tows.push(node);
    if (tows.length === k) break;
    for (let i = 1; i < size; i++) node = node.next;
    const rest = node.next;
    node.next = null;
    node = rest;
  }
  return tows;
}
`,
    },
    {
      name: 'Sends tugs off without a barge',
      js: `
function shareBarges(head, k) {
  let count = 0;
  for (let node = head; node; node = node.next) count++;
  const least = Math.floor(count / k), extra = count % k, tows = [];
  let node = head;
  for (let tug = 0; tug < k; tug++) {
    tows.push(node);
    const size = least + (tug < extra ? 1 : 0);
    if (size === 0) continue;
    for (let i = 1; i < size; i++) node = node.next;
    const rest = node.next;
    node.next = null;
    node = rest;
  }
  return tows;
}
`,
    },
  ],
  mistakes: [
    { title: 'Marking the cut without making it', text: 'It is easy to collect the right first barges and to forget the arrows. Then the first tow still runs on to the very end, and the barges hang in several answers at once. Each tow needs an arrow that leads nowhere, and before you set it you have to remember where the next tow begins.', wrong: 'Leaves the arrow at the cut', shows: { head: [1, 2], k: 2 } },
    { title: 'Rounding up once and for all', text: 'If 9 barges go to 4 tugs, rounding up gives 3, 3, 3, and the fourth tug stands there without work. Rounding up is right for the first tow only. For the next one you would have to divide what is left by the tugs that are left.', wrong: 'Rounds up for every tow', shows: { head: [1, 2, 3, 4, 5, 6, 7, 8, 9], k: 4 } },
    { title: 'One heavy tow at the end', text: 'Rounding down for everybody leaves `extra` barges. With 7 barges and 4 tugs the tows would be 1, 1, 1 and 4. What is left over has to be spread, one for each tow from the front.', wrong: 'Leaves all that is over to the last tug', shows: { head: [1, 2, 3, 4, 5], k: 3 } },
    { title: 'Counting tugs instead of barges', text: 'A loop that runs once for each tug still makes tows when the barges are used up. Let the loop ask whether a barge is left. Then the case with too many tugs needs no line of its own.', wrong: 'Sends tugs off without a barge', shows: { head: [7], k: 2 } },
  ],
  questions: [
    { q: 'Can I do it without the remainder?', a: 'Yes. Before each cut divide the barges that are left by the tugs that are left and round up. For 10 barges and 4 tugs that gives 10 : 4 → 3, 7 : 3 → 3, 4 : 2 → 2 and 2 : 1 → 2, the same lengths. It needs a division for each tow instead of one.' },
    { q: 'Why count the list first? Is one walk not enough?', a: 'The length of the very first tow depends on how many barges there are in all. As long as you have not seen the end, you cannot know where to make the first cut, so a list that does not store its length has to be walked twice.' },
    { q: 'Do I have to make new nodes?', a: 'No. The barges stay what they are, and at most `k` arrows change. Copying the values into new lists gives the same picture but needs memory for all n nodes.' },
    { q: 'Where is this kind of division used?', a: 'Wherever work is spread evenly: files over several disks, rows of a table over several processors, guests over tables. The first `extra` groups get one more, so nobody waits longer than for a single item.' },
  ],
  related: ['sort-a-linked-list', 'merge-two-sorted-linked-lists', 'reverse-in-groups-of-k'],
}
