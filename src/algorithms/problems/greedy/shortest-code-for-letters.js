const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const total = (counts, codes) => counts.reduce((sum, c, i) => sum + c * codes[i].length, 0)
// The fewest bits that are possible, worked out with two sorted rows and without any code
function fewestBits(counts) {
  if (counts.length === 1) return counts[0]
  const plain = [...counts].sort((a, b) => a - b), sums = []
  let i = 0, j = 0, bits = 0
  const next = () => (j >= sums.length || (i < plain.length && plain[i] <= sums[j]) ? plain[i++] : sums[j++])
  for (let k = 1; k < counts.length; k++) { const s = next() + next(); bits += s; sums.push(s) }
  return bits
}
// The joints in the order in which they are made: always the two smallest nodes that are still open.
function growTree(counts) {
  const sum = [...counts], open = counts.map((_, i) => i), joints = []
  while (open.length > 1) {
    const [a, b] = [...open].sort((x, y) => sum[x] - sum[y] || x - y)
    joints.push([a, b]); open.splice(open.indexOf(a), 1); open.splice(open.indexOf(b), 1); open.push(sum.push(sum[a] + sum[b]) - 1)
  }
  return { sum, joints }
}
// Pictures of the tree after some joints. Every sign has its place from the start, so nothing jumps.
function pictures(counts, joints, sum) {
  const n = counts.length, kids = [...counts.map(() => []), ...joints], order = [], under = kids.map(() => []), code = kids.map(() => '')
  const walk = (i, bits) => { code[i] = bits; if (!kids[i].length) { order.push(i); under[i] = [i]; return } kids[i].forEach((k, bit) => walk(k, bits + bit)); under[i] = kids[i].flatMap((k) => under[k]) }
  walk(kids.length - 1, '')
  const place = kids.map((_, i) => order.indexOf(under[i][0]))
  return {
    under: (i) => under[i].map((k) => LETTERS[k]), codes: counts.map((_, i) => code[i] || '0'), kids,
    after(done, tone = {}) {
      const used = new Set(joints.slice(0, done).flat()), there = range(0, n + done)
      return { cells: there.map((i) => sum[i]), kids: there.map((i) => kids[i]), root: there.filter((i) => !used.has(i)).sort((a, b) => place[a] - place[b]), tone, notes: Object.fromEntries(range(0, n).map((i) => [i, LETTERS[i]])) }
    },
  }
}
const TREE = { type: 'tree', label: 'tree of counts: left is 0, right is 1' }
const CODES = { type: 'map', label: 'sign and its code' }
// The last two steps are the same in both ways: read one code, then all.
function* reading(counts, p, draw) {
  const n = counts.length, end = n - 1, rare = counts.indexOf(Math.min(...counts))
  if (n === 1) { yield draw('alone', `There is only one sign. The way to it has no step, but an empty code cannot be sent. So A gets the code 0, that makes ${counts[0]} bits.`, end, { good: [0] }, [['A', '0']]); return }
  const path = []; for (let at = 2 * n - 2; at !== rare; at = p.kids[at].find((k) => p.under(k).includes(LETTERS[rare]))) path.push(at)
  yield draw('read', `Read the codes from the top. The way to ${LETTERS[rare]} is ${[...p.codes[rare]].map((b) => (b === '0' ? 'left' : 'right')).join(', ')}, so its code is ${p.codes[rare]}.`, end, { now: [...path, rare] }, [[LETTERS[rare], p.codes[rare]]])
  yield draw('read', `The same for all signs. Count times length: ${counts.map((c, i) => `${c} · ${p.codes[i].length}`).join(' + ')} = ${total(counts, p.codes)} bits, and no code gives fewer.`, end, { good: range(0, n) }, p.codes.map((c, i) => [LETTERS[i], c]))
}

export default {
  rank: 364,
  title: 'Shortest code for letters',
  known: ['Huffman coding'],
  also: ['optimal prefix code', 'huffman tree', 'text compression'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['greedy', 'heap', 'tree'],
  topics: ['greedy-knapsack', 'heaps'],
  about: 'Give every sign a row of bits so that no row begins another one and the whole message gets as short as possible.',

  task: [
    'A weather station sends its reports as bits over a slow radio. The reports consist of a few signs, and `counts[i]` tells how often sign `i` occurs. Each sign needs a code, a row of `0` and `1` with at least one bit. In the message the codes follow each other without a gap.',
    'So that it can be read again, **no code may be the beginning of another one**. Return the codes in the order of `counts`, chosen so that the whole message has as few bits as possible. If several choices are equally short, each of them is right.',
  ],
  call: {
    name: 'shortestCodes',
    takes: { counts: { type: 'int[]', label: 'How often each sign occurs', min: 1, max: 100000, least: 1, upTo: 10000, most: 6 } },
    gives: 'string[]',
  },
  same(got, want, { counts }) {
    if (!Array.isArray(got) || got.length !== counts.length || got.some((c) => typeof c !== 'string' || !/^[01]+$/.test(c))) return false
    const sorted = [...got].sort()
    return sorted.every((c, i) => !i || !c.startsWith(sorted[i - 1])) && total(counts, got) === fewestBits(counts)
  },
  examples: [
    { in: { counts: [6, 14, 4, 7, 5] }, out: ['110', '0', '100', '111', '101'], why: 'The sign that occurs 14 times gets one bit, the others three. That makes 14 + 3 · 22 = 80 bits.' },
    { in: { counts: [3, 1, 1] }, out: ['1', '00', '01'], why: 'One bit for the frequent sign and two for the others, 3 + 2 + 2 = 7 bits. With 0 and 1 swapped it is just as good.' },
    { in: { counts: [7] }, out: ['0'], why: 'A single sign needs a bit as well, otherwise nobody could count how often it was sent.' },
  ],
  limits: [
    { is: '1 to 10,000 signs', so: 'Searching all of them for each joint means about 100 million looks. A heap needs a few hundred thousand steps.' },
    { is: 'Each count from 1 to 100,000', so: 'The top of the tree carries the sum of all counts. That is 1,000,000,000 at most and fits into 32 bits.' },
  ],
  hints: [
    'Draw the codes as a tree: 0 goes to the left, 1 to the right. Where in the tree may signs stand if no code begins another one?',
    'A sign that hangs deep has a long code. Which two signs should hang deepest, side by side?',
    'Join these two under a new node and add their counts. Now look at the rest as if this node were one sign. What does the question look like then?',
  ],
  asks: {
    views: { signs: { type: 'grid', label: 'signs, how often, and a code for each' } },
    *steps({ counts }) {
      const n = counts.length, draw = (say, codes = [], tone = {}) => ({ say, signs: { rows: [counts, range(0, n).map((i) => codes[i] ?? '')], left: ['count', 'code'], top: [...LETTERS.slice(0, n)], tone } })
      const row = (...list) => list.map((i) => [1, i])
      yield draw('A message with five different signs. For example, B occurs 14 times in it and C 4 times.')
      yield draw('Two bits give only four different codes. If all are equally long, each needs three: 36 · 3 = 108 bits.', ['000', '001', '010', '011', '100'], { pair: row(0, 1, 2, 3, 4) })
      yield draw('Short codes for frequent signs help. But with B = 0 and D = 01 nobody can tell whether 01 means D or begins with B.', ['', '0', '', '01', ''], { bad: row(1, 3) })
      yield draw('Here no code begins another one. As soon as a code is complete, the sign is clear: 0110 is B, then A.', ['110', '0', '100', '111', '101'], { good: row(0, 1, 2, 3, 4) })
      yield draw('14 signs with one bit and 22 with three make 80 bits. It does not get any shorter.', ['110', '0', '100', '111', '101'], { good: row(0, 1, 2, 3, 4) })
    },
  },
  cases: [
    { name: 'Only one sign, very often', in: { counts: [100000] } },
    { name: 'One sign, once', in: { counts: [1] } },
    { name: 'Two signs', in: { counts: [1, 9] } },
    { name: 'All equally often, a power of two', in: { counts: [5, 5, 5, 5] } },
    { name: 'All equally often, five signs', in: { counts: [2, 2, 2, 2, 2] } },
    { name: 'Each as often as all rarer ones', in: { counts: [1, 1, 2, 4, 8, 16] } },
    { name: 'A joint is smaller than the next sign', in: { counts: [12, 2, 3, 11, 10] } },
    { name: 'One in the middle stands out', in: { counts: [7, 6, 16, 4, 8] } },
    { name: 'Twenty signs', in: { counts: [31, 2, 8, 19, 5, 1, 44, 3, 12, 7, 26, 4, 9, 1, 60, 17, 6, 2, 38, 11] } },
  ],
  large: [500, 10000],
  random(r, n = null) {
    if (n) return { counts: r.ints(n, 1, 100000) }
    return { counts: r.ints(r.int(1, 6), 1, r.pick([4, 16])) }
  },
  worst: (n) => ({ counts: range(0, n).map((i) => 1 + ((i * 7919) % 99991)) }),

  approaches: [
    {
      id: 'search-the-two-smallest',
      name: 'Search the two smallest each time',
      time: 'O(k²)', space: 'O(k)',
      cost: 'k signs need k - 1 joints, and before each joint all open nodes are searched for the two smallest.',
      idea: [
        'Think of the codes as a tree. From the top, 0 leads to the left and 1 to the right, and the signs hang at the **ends** of the branches. Then no code can begin another one, because the way to a sign never goes on behind it.',
        'Build this tree from below. Join the two nodes with the smallest counts under a new node, which gets the sum. Each joint gives all signs below it one bit more, so the rare ones should be part of the most joints. Go on until only one node is left.',
      ],
      right: [
        'In a best tree two signs hang side by side at the lowest level: a sign without a neighbour there could move up and save a bit. If they are not the two rarest, swap them with these. The rare ones get the long codes, the frequent ones shorter ones, so the message does not get longer. So joining the two rarest first is never a mistake.',
        'After that the two stand side by side in any case. Together they count like one sign with the sum of their counts, plus one bit for each. So what is left is the same question with one sign less.',
      ],
      use: 'For an alphabet of a few hundred signs, where the search does not matter.',
      views: { tree: TREE, codes: CODES },
      *steps({ counts }) {
        const n = counts.length, { sum, joints } = growTree(counts), p = pictures(counts, joints, sum)
        const draw = (at, say, done, tone = {}, codes = []) => ({ at, say, vars: { open: n - done }, tree: p.after(done, tone), codes: { pairs: codes } })
        yield draw(n > 1 ? 'start' : 'alone', n > 1 ? `Looked for is a tree with the signs at its ends, the frequent ones near the top. Each count is a node of its own at first, ${n} are open.` : 'One sign makes a tree with a single node.', 0)
        for (let j = 0; j < joints.length; j++) {
          const [a, b] = joints[j], id = n + j
          yield draw('search', n - j === 2 ? `Two nodes are open, ${sum[a]} and ${sum[b]}. Their joint is the top of the tree.` : `${j ? 'Again look at all open nodes' : 'Look at all counts'}. The smallest are ${sum[a]} and ${sum[b]}. ${j ? 'What is joined gets one bit more, and here that costs least.' : `So ${LETTERS[a]} and ${LETTERS[b]} are the rarest, they get the longest codes.`}`, j, { now: [a, b] })
          yield draw('join', `Join them: ${sum[a]} + ${sum[b]} = ${sum[id]}. In front of their codes ${words(p.under(a))} ${p.under(a).length > 1 ? 'get' : 'gets'} a 0, ${words(p.under(b))} a 1. They occur ${sum[id]} times, so this costs ${sum[id]} bits.`, j + 1, { good: [id], pair: [a, b] })
        }
        yield* reading(counts, p, draw)
        return p.codes
      },
      code: {
        python: `
def shortest_codes(counts):
    n = len(counts)
    if n == 1:                                        #@ alone
        return ["0"]                                  #@ alone
    total = list(counts)
    parent, bit = {}, {}
    open_nodes = list(range(n))                       #@ start
    while len(open_nodes) > 1:
        a = min(open_nodes, key=total.__getitem__)    #@ search
        open_nodes.remove(a)
        b = min(open_nodes, key=total.__getitem__)    #@ search
        open_nodes.remove(b)
        node = len(total)
        total.append(total[a] + total[b])             #@ join
        parent[a], bit[a] = node, "0"                 #@ join
        parent[b], bit[b] = node, "1"                 #@ join
        open_nodes.append(node)                       #@ join
    codes = [""] * len(total)
    for node in range(len(total) - 2, -1, -1):        #@ read
        codes[node] = codes[parent[node]] + bit[node]          #@ read
    return codes[:n]                                  #@ read
`,
        js: `
function shortestCodes(counts) {
  const n = counts.length;
  if (n === 1) return ['0'];                          //@ alone
  const total = [...counts], parent = [], bit = [];
  const open = counts.map((_, i) => i);               //@ start
  while (open.length > 1) {
    const a = takeSmallest(open, total);              //@ search
    const b = takeSmallest(open, total);              //@ search
    parent[a] = parent[b] = total.length;             //@ join
    bit[a] = '0';                                     //@ join
    bit[b] = '1';                                     //@ join
    open.push(total.length);                          //@ join
    total.push(total[a] + total[b]);                  //@ join
  }
  const codes = new Array(total.length).fill('');
  for (let node = total.length - 2; node >= 0; node--) {      //@ read
    codes[node] = codes[parent[node]] + bit[node];    //@ read
  }
  return codes.slice(0, n);                           //@ read
}

function takeSmallest(open, total) {
  let best = 0;
  for (let i = 1; i < open.length; i++) {
    if (total[open[i]] < total[open[best]]) best = i;
  }
  const node = open[best], last = open.pop();
  if (best < open.length) open[best] = last;
  return node;
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] shortestCodes(int[] counts) {
    int n = counts.length;
    if (n == 1) return new String[] {"0"};              //@ alone
    int[] total = Arrays.copyOf(counts, 2 * n - 1), parent = new int[2 * n - 1];
    char[] bit = new char[2 * n - 1];
    int[] open = new int[n];
    for (int i = 0; i < n; i++) open[i] = i;            //@ start
    int size = n;
    for (int node = n; node < 2 * n - 1; node++) {
      int a = takeSmallest(open, size--, total);        //@ search
      int b = takeSmallest(open, size--, total);        //@ search
      total[node] = total[a] + total[b];                //@ join
      parent[a] = parent[b] = node;                     //@ join
      bit[a] = '0';                                     //@ join
      bit[b] = '1';                                     //@ join
      open[size++] = node;                              //@ join
    }
    String[] codes = new String[2 * n - 1];
    codes[2 * n - 2] = "";
    for (int node = 2 * n - 3; node >= 0; node--) {     //@ read
      codes[node] = codes[parent[node]] + bit[node];    //@ read
    }
    return Arrays.copyOf(codes, n);                     //@ read
  }

  static int takeSmallest(int[] open, int size, int[] total) {
    int best = 0;
    for (int i = 1; i < size; i++) if (total[open[i]] < total[open[best]]) best = i;
    int node = open[best];
    open[best] = open[size - 1];
    return node;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int takeSmallest(vector<int>& open, const vector<int>& total) {
  size_t best = 0;
  for (size_t i = 1; i < open.size(); i++) {
    if (total[open[i]] < total[open[best]]) best = i;
  }
  int node = open[best];
  open[best] = open.back();
  open.pop_back();
  return node;
}

vector<string> shortestCodes(const vector<int>& counts) {
  int n = counts.size();                                //@ alone
  if (n == 1) return {"0"};
  vector<int> total = counts, parent(2 * n - 1), open;
  string bit(2 * n - 1, '0');
  for (int i = 0; i < n; i++) open.push_back(i);        //@ start
  while (open.size() > 1) {
    int a = takeSmallest(open, total);                  //@ search
    int b = takeSmallest(open, total);                  //@ search
    int node = total.size();
    total.push_back(total[a] + total[b]);               //@ join
    parent[a] = parent[b] = node;                       //@ join
    bit[b] = '1';                                       //@ join
    open.push_back(node);                               //@ join
  }
  vector<string> codes(2 * n - 1);
  for (int node = 2 * n - 3; node >= 0; node--) {       //@ read
    codes[node] = codes[parent[node]] + bit[node];      //@ read
  }
  codes.resize(n);                                      //@ read
  return codes;
}
`,
      },
    },
    {
      id: 'heap-of-the-counts',
      name: 'Keep the open nodes in a heap',
      time: 'O(k log k)', space: 'O(k)',
      cost: 'Each of the k - 1 joints takes two nodes out of the heap and puts one in, with log k steps each.',
      idea: [
        'The tree grows in the same way, but nothing is searched any more. All open nodes lie in a heap that has the **smallest count** on top. Take the top off twice, join the two and put the new node back.',
        'For each node only its parent and its bit are noted. At the end go through the nodes from the last one to the first: the code of a node is the code of its parent plus its own bit.',
      ],
      right: 'The heap hands out the two smallest open nodes, just what the rule asks for, and the new node takes part like all others. A parent is always made after its children, so it stands further back in the list. Going from the back to the front, its code is ready before the children need it.',
      use: 'As a rule. If the counts are already sorted, two plain rows do the job of the heap: one for the signs and one for the joints.',
      views: { heap: { type: 'heap', label: 'open nodes, the smallest on top' }, tree: TREE, codes: CODES },
      *steps({ counts }) {
        const n = counts.length, { sum, joints } = growTree(counts), p = pictures(counts, joints, sum), heap = []
        const less = (a, b) => sum[a] < sum[b] || (sum[a] === sum[b] && a < b), swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (id) => { let i = heap.push(id) - 1; while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } return i }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(heap[kid + 1], heap[kid])) kid++; if (kid >= heap.length || less(heap[i], heap[kid])) return top; swap(i, kid); i = kid } }
        const draw = (at, say, done, tone = {}, codes = [], mark = {}) => ({ at, say, vars: { open: heap.length }, heap: { cells: heap.map((id) => sum[id]), tone: mark }, tree: p.after(done, tone), codes: { pairs: codes } })
        for (const id of range(0, n)) push(id)
        yield draw(n > 1 ? 'fill' : 'alone', n > 1 ? `Looked for is a tree that holds the rare signs deep down and the frequent ones near the top. All ${n} counts go into the heap, the smallest, ${sum[heap[0]]}, is on top.` : 'One sign makes a tree with a single node.', 0, {}, [], { now: [0] })
        for (let j = 0; j < joints.length; j++) {
          const id = n + j, a = pop(), b = pop()
          yield draw('take', `Take the two smallest off the top, ${sum[a]} and ${sum[b]}. ${heap.length ? `The others stay, they have ${sum[heap[0]]} or more and should not sink yet.` : 'The heap is empty, so this is the last joint.'}`, j, { now: [a, b] })
          const at = push(id)
          yield draw('join', `The new node has ${sum[a]} + ${sum[b]} = ${sum[id]} and goes into the heap. ${words(p.under(a))} ${p.under(a).length > 1 ? 'hang' : 'hangs'} at 0, ${words(p.under(b))} at 1.${j === 0 ? ' From now on they move together.' : ''}`, j + 1, { good: [id], pair: [a, b] }, [], { good: [at] })
        }
        yield* reading(counts, p, draw)
        return p.codes
      },
      code: {
        python: `
import heapq

def shortest_codes(counts):
    n = len(counts)
    if n == 1:                                          #@ alone
        return ["0"]                                    #@ alone
    parent, bit = [0] * (2 * n - 1), ["0"] * (2 * n - 1)
    heap = [(count, i) for i, count in enumerate(counts)]      #@ fill
    heapq.heapify(heap)                                 #@ fill
    for node in range(n, 2 * n - 1):
        first, a = heapq.heappop(heap)                  #@ take
        second, b = heapq.heappop(heap)                 #@ take
        parent[a] = parent[b] = node                    #@ join
        bit[b] = "1"                                    #@ join
        heapq.heappush(heap, (first + second, node))    #@ join
    codes = [""] * (2 * n - 1)
    for node in range(2 * n - 3, -1, -1):               #@ read
        codes[node] = codes[parent[node]] + bit[node]   #@ read
    return codes[:n]                                    #@ read
`,
        js: `
function shortestCodes(counts) {
  const n = counts.length;
  if (n === 1) return ['0'];                            //@ alone
  const parent = [], bit = [], heap = [];
  counts.forEach((count, i) => push(heap, [count, i]));       //@ fill
  for (let node = n; node < 2 * n - 1; node++) {
    const [first, a] = pop(heap);                       //@ take
    const [second, b] = pop(heap);                      //@ take
    parent[a] = parent[b] = node;                       //@ join
    bit[a] = '0';                                       //@ join
    bit[b] = '1';                                       //@ join
    push(heap, [first + second, node]);                 //@ join
  }
  const codes = new Array(2 * n - 1).fill('');
  for (let node = 2 * n - 3; node >= 0; node--) {       //@ read
    codes[node] = codes[parent[node]] + bit[node];      //@ read
  }
  return codes.slice(0, n);                             //@ read
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] shortestCodes(int[] counts) {
    int n = counts.length;
    if (n == 1) return new String[] {"0"};
    int[] total = Arrays.copyOf(counts, 2 * n - 1), parent = new int[2 * n - 1];   //@ alone
    char[] bit = new char[2 * n - 1];
    PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> total[a] - total[b]);
    for (int i = 0; i < n; i++) heap.add(i);            //@ fill
    for (int node = n; node < 2 * n - 1; node++) {
      int a = heap.poll(), b = heap.poll();             //@ take
      total[node] = total[a] + total[b];                //@ join
      parent[a] = parent[b] = node;                     //@ join
      bit[a] = '0';                                     //@ join
      bit[b] = '1';                                     //@ join
      heap.add(node);                                   //@ join
    }
    String[] codes = new String[2 * n - 1];
    codes[2 * n - 2] = "";
    for (int node = 2 * n - 3; node >= 0; node--) {     //@ read
      codes[node] = codes[parent[node]] + bit[node];    //@ read
    }
    return Arrays.copyOf(codes, n);                     //@ read
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<string> shortestCodes(const vector<int>& counts) {
  int n = counts.size();
  if (n == 1) return {"0"};
  vector<int> parent(2 * n - 1);                        //@ alone
  string bit(2 * n - 1, '0');
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> heap;
  for (int i = 0; i < n; i++) heap.push({counts[i], i});       //@ fill
  for (int node = n; node < 2 * n - 1; node++) {
    auto [first, a] = heap.top();                       //@ take
    heap.pop();                                         //@ take
    auto [second, b] = heap.top();                      //@ take
    heap.pop();                                         //@ take
    parent[a] = parent[b] = node;                       //@ join
    bit[b] = '1';                                       //@ join
    heap.push({first + second, node});                  //@ join
  }
  vector<string> codes(2 * n - 1);
  for (int node = 2 * n - 3; node >= 0; node--) {       //@ read
    codes[node] = codes[parent[node]] + bit[node];      //@ read
  }
  codes.resize(n);                                      //@ read
  return codes;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Splits the sorted counts into two halves of nearly equal sum',
      js: `
function shortestCodes(counts) {
  if (counts.length === 1) return ['0'];
  const codes = counts.map(() => ''), order = counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a]);
  const split = (list) => {
    if (list.length < 2) return;
    const all = list.reduce((sum, i) => sum + counts[i], 0);
    let left = 0, best = Infinity, cut = 1;
    for (let k = 1; k < list.length; k++) {
      left += counts[list[k - 1]];
      const gap = Math.abs(all - 2 * left);
      if (gap < best) {
        best = gap;
        cut = k;
      }
    }
    list.forEach((i, k) => { codes[i] += k < cut ? '0' : '1'; });
    split(list.slice(0, cut));
    split(list.slice(cut));
  };
  split(order);
  return codes;
}
`,
    },
    {
      name: 'Hands out 0, 1, 00, 01, 10 by frequency',
      js: `
function shortestCodes(counts) {
  const codes = [];
  counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a]).forEach((i, k) => { codes[i] = (k + 2).toString(2).slice(1); });
  return codes;
}
`,
    },
    {
      name: 'Gives each rarer sign one bit more',
      js: `
function shortestCodes(counts) {
  const codes = [], last = counts.length - 1;
  counts.map((_, i) => i).sort((a, b) => counts[b] - counts[a]).forEach((i, k) => { codes[i] = '1'.repeat(k) + (k < last || !last ? '0' : ''); });
  return codes;
}
`,
    },
    {
      name: 'Gives a single sign an empty code',
      js: `
function shortestCodes(counts) {
  let nodes = counts.map((count, i) => ({ count, signs: [i] }));
  const codes = counts.map(() => '');
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.count - b.count);
    const [a, b] = nodes.splice(0, 2);
    for (const i of a.signs) codes[i] = '0' + codes[i];
    for (const i of b.signs) codes[i] = '1' + codes[i];
    nodes.push({ count: a.count + b.count, signs: [...a.signs, ...b.signs] });
  }
  return codes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing from the top instead of joining from below', text: 'Cutting the sorted counts into two nearly equal parts, again and again, sounds just as good. With 14, 7, 6, 5 and 4 it gives 14 and 7 two bits each and needs 81 bits, one more than necessary. The cut at the top is made before anyone knows what it costs further down.', wrong: 'Splits the sorted counts into two halves of nearly equal sum', shows: { counts: [14, 7, 6, 5, 4] } },
    { title: 'Codes that begin other codes', text: 'The row 0, 1, 00, 01 is short, but the message 00 could mean the third sign once or the first one twice. In the tree a sign would stand in the middle of a way.', wrong: 'Hands out 0, 1, 00, 01, 10 by frequency', shows: { counts: [5, 3, 2] } },
    { title: 'A long chain for every message', text: 'The codes 0, 10, 110 and 111 pay off only when the most frequent sign occurs more often than the two rarest together. With equal counts a flat tree is better.', wrong: 'Gives each rarer sign one bit more', shows: { counts: [5, 5, 5, 5] } },
    { title: 'Forgetting the single sign', text: 'With one sign there is no joint, so its way in the tree has no step and the code comes out empty. Return "0" in this case.', wrong: 'Gives a single sign an empty code', shows: { counts: [7] } },
  ],
  questions: [
    { q: 'How does the receiver know where a code ends?', a: 'It walks down the tree, one step for each bit. When it arrives at a sign, the code is over, and it starts again at the top. No pause between the codes is needed.' },
    { q: 'Does it matter which side gets the 0?', a: 'No. Swapping the two sides of a joint changes the codes but not their lengths. With equal counts even the lengths can differ from tree to tree, only the number of bits in all stays the same.' },
    { q: 'What does the receiver have to know besides the bits?', a: 'The tree. The length of each code is enough only if both sides build the codes from the lengths by the same rule. One of the two has to be sent along or agreed on before. For very short messages this can cost more than the code saves.' },
    { q: 'Is there any shorter way to write the message?', a: 'Not with one fixed code for each single sign. Methods that look at several signs at once, or that give a sign a fraction of a bit, can save more.' },
    { q: 'What is the link to joining ropes?', a: 'The number of bits is the sum of all joints, just as the ropes pay for each joint with their length. A sign is paid once for each joint above it, and that is the length of its code.' },
  ],
  related: ['join-ropes-at-the-lowest-cost', 'build-a-min-heap', 'smash-the-two-heaviest', 'word-store-as-a-tree-of-letters'],
}
