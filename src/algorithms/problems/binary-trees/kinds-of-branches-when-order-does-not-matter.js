const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The boxes directly in each box, in the order of their numbers.
const contentsOf = (inside) => { const out = inside.map(() => []); inside.forEach((p, i) => { if (i) out[p].push(i) }); return out }
// The kind of each box, numbered from the last box to the first.
function kindsOf(inside) {
  const held = inside.map(() => []), kinds = new Map(), kind = []
  for (let i = inside.length - 1; i >= 0; i--) {
    const key = held[i].sort((a, b) => a - b).join(' ')
    if (!kinds.has(key)) kinds.set(key, kinds.size + 1)
    kind[i] = kinds.get(key)
    if (i) held[inside[i]].push(kind[i])
  }
  return kind
}
const MASK = (1n << 64n) - 1n
const mixed = (x) => { x = ((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK; x = ((x ^ (x >> 27n)) * 0x94d049bb133111ebn) & MASK; return x ^ (x >> 31n) }
// Written in base 16, where the last digits of a sum stay right when it runs over 64 bits.
const short = (x) => (x < 4096n ? x.toString(16) : `…${(x % 4096n).toString(16).padStart(3, '0')}`)
const keyed = (key) => `
function kindsOfBoxes(inside) {
  const held = inside.map(() => []), kinds = new Map();
  for (let i = inside.length - 1; i >= 0; i--) {
    const key = ${key};
    if (!kinds.has(key)) kinds.set(key, kinds.size + 1);
    if (i > 0) held[inside[i]].push(kinds.get(key));
  }
  return kinds.size;
}
`

export default {
  rank: 12017,
  title: 'Kinds of branches when order does not matter',
  also: ['count non-isomorphic rooted subtrees', 'unordered tree isomorphism classes', 'canonical form of a rooted tree'],
  level: 'hard',
  sections: ['hashing', 'tree-techniques'],
  parts: { 'binary-trees': 'compare-and-mirror' },
  tags: ['tree', 'hash map', 'sorting'],
  topics: ['trees', 'hash-tables'],
  about: 'Boxes lie in boxes, and on the way everything inside gets shaken. How many kinds of boxes can you still tell apart?',

  task: [
    'For a move boxes are packed into boxes. They are numbered from 0. Box 0 is the outermost one, and every other box lies directly in a box with a smaller number. `inside[i]` is the box in which box `i` lies, and `inside[0]` is -1. A box holds any number of others or nothing at all, so the boxes form a tree with box 0 as its root.',
    'From the outside all boxes look alike. Only what is in them counts, and that gets shaken on the way. Two boxes are of the same kind if you can rearrange what is in them, on every level, until there is no difference left. All empty boxes are of one kind.',
    'Return how many kinds of boxes there are.',
  ],
  call: {
    name: 'kindsOfBoxes',
    takes: { inside: { type: 'int[]', label: 'The box around each box', min: -1, max: 99998, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid: ({ inside }) => { const i = inside.findIndex((p, i) => (i ? p < 0 || p >= i : p !== -1)); return i < 0 ? null : i ? `box ${i} must lie in a box with a smaller number` : 'nothing is around box 0, so the list begins with -1' },
  },
  examples: [
    { in: { inside: [-1, 0, 0, 1, 1, 4, 2, 2, 6] }, out: 4, why: 'Empty boxes, boxes with one empty box, the boxes 1 and 2, and box 0. Box 1 and box 2 both hold an empty box and a box with an empty one.' },
    { in: { inside: [-1, 0, 0, 1, 1, 2, 5] }, out: 5, why: 'Box 1 holds two empty boxes side by side, box 2 holds one in the other. Both contain two boxes, but shaking does not make them equal.' },
    { in: { inside: [-1, 0, 0, 0, 0] }, out: 2, why: 'Four empty boxes of one kind, and the box around them.' },
  ],
  limits: [
    { is: '1 to 100,000 boxes', so: 'Comparing each box with all others takes up to 5 billion comparisons, and each of them has to look inside.' },
    { is: 'Up to 100,000 levels', so: 'All boxes may lie one in the other. A function that calls itself per level gets too deep.', met: ({ inside }) => inside.length === 100000 && inside.every((p, i) => p === i - 1) },
    { is: 'inside[i] is smaller than i', so: 'Go from the last box to the first, and everything in a box is done before the box itself.', met: () => true },
  ],
  hints: [
    'How do you compare two boxes when the order does not count? For each box in the first one you look for a partner in the second one. What would help you to see at once whether two inner boxes are partners?',
    'Give each kind a number as soon as it turns up for the first time, and begin with the empty boxes. What do you have to know about a box then, if the kinds of all boxes in it are known?',
    'A list of kinds describes a box, but the list may come in any order. Bring it into a form that is always the same.',
  ],
  asks: {
    views: { boxes: { type: 'tree', label: 'a line leads to each box inside' } },
    *steps({ inside }) {
      const kids = contentsOf(inside), draw = (say, tone = {}) => ({ say, boxes: { cells: range(0, inside.length), kids, root: 0, tone } })
      yield draw('Nine boxes, numbered from 0. Box 0 holds the boxes 1 and 2, box 1 holds 3 and 4, and so on.')
      yield draw('Four boxes are empty. That is the first kind.', { good: [3, 5, 7, 8] })
      yield draw('Two boxes hold one empty box. That is the second kind.', { good: [4, 6], pair: [5, 8] })
      yield draw('Box 1 holds an empty box first and then box 4. In box 2 it is the other way round.', { now: [1, 2], pair: [3, 4, 6, 7] })
      yield draw('Shake box 2, and it looks like box 1. So both are of the same kind, the third one.', { good: [1, 2], pair: [3, 4, 6, 7] })
      yield draw('No other box is like box 0. That makes four kinds.', { good: [0] })
    },
  },
  hidden: [
    { name: 'One box', in: { inside: [-1] }, breaks: 'Asking for the box around box 0. There is none, and the empty box alone is one kind.' },
    { name: 'One in the other', in: { inside: [-1, 0, 1, 2] }, breaks: 'Counting how many boxes lie directly in each. Three of them hold exactly one, and still no two are alike.' },
    { name: 'The same in another order', in: { inside: [-1, 0, 0, 1, 1, 2, 2, 3, 6] }, breaks: 'Comparing what is in two boxes from left to right.', catches: ['Keeps the order of the boxes'] },
    { name: 'Two and one', in: { inside: [-1, 0, 0, 1, 1, 2] }, breaks: 'Noting which kinds are in a box but not how many of each. Two empty boxes are more than one.', catches: ['Forgets how often a kind is inside'] },
    { name: 'Side by side, or one in the other', in: { inside: [-1, 0, 0, 1, 2, 2, 3] }, breaks: 'Comparing how many boxes are inside in all. It is two in both of them.', catches: ['Compares only how many boxes are inside'] },
    { name: 'The difference lies two levels down', in: { inside: [-1, 0, 0, 1, 2, 3, 3, 4, 7] }, breaks: 'Looking at the sizes of the boxes directly inside. Here both hold one box with two more, and only in there they differ.', catches: ['Looks at the sizes one level down'] },
    { name: 'Equal sums', in: { inside: [-1, 0, 1, 1, 0, 4, 5] }, breaks: 'Adding the numbers of the kinds because a sum does not care about the order. Two empty boxes give 1 + 1, one box of the second kind gives 2.', catches: ['Adds up the numbers of the kinds'] },
    { name: 'Numbers that run together', size: 18, make: (r, n) => ({ inside: [-1, 0, 0, 1, 2, 2, 2, 1, ...range(7, n - 1)] }), breaks: 'Writing the list as a text without gaps. Kind 1 and kind 11 read 111, and so do three boxes of kind 1.', catches: ['Writes the list without gaps'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Comparing each box with an example of every kind found so far. There are many thousands of them.', catches: ['every-example'] },
    { name: 'Largest size, one in the other', size: 100000, make: (r, n) => ({ inside: range(-1, n - 1) }), breaks: 'Writing each box down in full, with everything in it. The texts would have 10 billion letters together.', catches: ['every-example'] },
    { name: 'Largest size, all in one', size: 100000, make: (r, n) => ({ inside: range(-1, n - 1).map((_, i) => (i ? 0 : -1)) }), breaks: 'Searching a list again for each box in it. Box 0 holds 99,999 of them.' },
    { name: 'Largest size, long with short sides', size: 100000, make: (r, n) => ({ inside: range(0, n).map((i) => (i ? Math.max(0, i - r.int(1, 4)) : -1)) }), breaks: 'Recursion, and comparing in pairs. The boxes are packed thousands of levels deep, and nearly every box that is not empty has a kind of its own.', catches: ['every-example'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ inside: range(0, n).map((i) => (i ? r.int(Math.max(0, i - 60), i - 1) : -1)) }),
  worst: (n) => ({ inside: range(0, n).map((i) => (i ? Math.floor((((i * 617) % 1000) / 1000) * i) : -1)) }),

  approaches: [
    {
      id: 'every-example',
      name: 'Keep one example of each kind and compare',
      time: 'O(n² · h²)', space: 'O(n)', growth: false,
      cost: 'Each box meets the examples of all kinds so far. Two boxes that hold a and b others can need a · b steps. Over all pairs that stays below (n · h)² with h levels, but 100,000 boxes one in the other are already 5 billion pairs.',
      idea: [
        'Lay one example of each kind aside. Take the boxes one after the other and compare each with all examples. If it is like none of them, it becomes the example of a new kind.',
        'To compare two boxes, look for a partner for each box in the first one: a box in the second one that is of the same kind and not taken yet. Whether two are partners is the same question for smaller boxes. If the sizes differ, you need not look inside at all.',
      ],
      right: 'If two boxes are of the same kind, each inner box has a partner. It does not matter which one you take if several fit, because those are all of the same kind and can replace each other. So the search never has to take a choice back. Each box is either like an example or opens a new kind, so there is exactly one example per kind at the end.',
      use: 'For a few hundred boxes. It follows the definition word by word.',
      views: { boxes: { type: 'tree', label: 'below: the kind' }, examples: { type: 'row', label: 'one example of each kind', index: false } },
      *steps({ inside }) {
        const kids = contentsOf(inside), kind = kindsOf(inside), examples = [], notes = {}, n = inside.length
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, boxes: { cells: range(0, n), kids, root: 0, tone, notes: { ...notes } }, examples: { cells: examples.map((b) => `box ${b}`), tone: mark } })
        const whole = (i) => [i, ...kids[i].flatMap(whole)], held = (i) => (kids[i].length ? `holds ${kids[i].length === 1 ? 'box' : 'the boxes'} ${and(kids[i])}` : 'is empty')
        yield draw('begin', 'Take box after box and compare it with one example of each kind. There is no example yet.')
        for (let i = 0; i < n; i++) {
          const at = examples.findIndex((b) => kind[b] === kind[i])
          if (at < 0) {
            examples.push(i); notes[i] = `#${examples.length}`
            yield draw(['look', 'new'], `Box ${i} ${held(i)}. ${examples.length === 1 ? 'It is the first example.' : `${examples.length === 2 ? 'The example is different' : `None of the ${examples.length - 1} examples is like that`}, so it becomes a new one.`}`, { now: [i], pair: whole(i).slice(1) }, { now: [examples.length - 1] })
          } else {
            const b = examples[at]
            notes[i] = `#${at + 1}`
            yield draw('look', kids[i].length ? `Box ${i} ${held(i)}, box ${b} ${held(b)}. Each one finds a partner, so this is kind #${at + 1} again.` : `Box ${i} is empty like box ${b}: kind #${at + 1} again.`, { good: [i, b], pair: [...whole(i).slice(1), ...whole(b).slice(1)] }, { good: [at] })
          }
        }
        yield draw('end', `All ${n} ${n === 1 ? 'box has' : 'boxes have'} been looked at. There ${examples.length === 1 ? 'is 1 example' : `are ${examples.length} examples`}, one for each kind.`, {}, { good: range(0, examples.length) })
        return examples.length
      },
      code: {
        python: `
def kinds_of_boxes(inside):
    n = len(inside)
    contents, size = [[] for _ in range(n)], [1] * n
    for i in range(n - 1, 0, -1):
        contents[inside[i]].append(i)
        size[inside[i]] += size[i]

    def same(a, b):
        if size[a] != size[b] or len(contents[a]) != len(contents[b]):
            return False
        rest = contents[b][:]
        for box in contents[a]:
            twin = next((other for other in rest if same(box, other)), None)
            if twin is None:
                return False
            rest.remove(twin)
        return True

    examples = []                                        #@ begin
    for i in range(n):
        if not any(same(i, other) for other in examples):   #@ look
            examples.append(i)                           #@ new
    return len(examples)                                 #@ end
`,
        js: `
function kindsOfBoxes(inside) {
  const contents = inside.map(() => []), size = inside.map(() => 1);
  for (let i = inside.length - 1; i > 0; i--) {
    contents[inside[i]].push(i);
    size[inside[i]] += size[i];
  }

  function same(a, b) {
    if (size[a] !== size[b] || contents[a].length !== contents[b].length) return false;
    const rest = [...contents[b]];
    for (const box of contents[a]) {
      const twin = rest.findIndex((other) => same(box, other));
      if (twin < 0) return false;
      rest.splice(twin, 1);
    }
    return true;
  }

  const examples = [];                                   //@ begin
  for (let i = 0; i < inside.length; i++) {
    if (!examples.some((other) => same(i, other))) {     //@ look
      examples.push(i);                                  //@ new
    }
  }
  return examples.length;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int kindsOfBoxes(int[] inside) {
    int n = inside.length;
    List<List<Integer>> contents = new ArrayList<>();
    for (int i = 0; i < n; i++) contents.add(new ArrayList<>());
    int[] size = new int[n];
    Arrays.fill(size, 1);
    for (int i = n - 1; i > 0; i--) {
      contents.get(inside[i]).add(i);
      size[inside[i]] += size[i];
    }

    List<Integer> examples = new ArrayList<>();          //@ begin
    for (int i = 0; i < n; i++) {
      int box = i;
      if (examples.stream().noneMatch(one -> same(box, one, contents, size))) {   //@ look
        examples.add(i);                                 //@ new
      }
    }
    return examples.size();                              //@ end
  }

  static boolean same(int a, int b, List<List<Integer>> contents, int[] size) {
    if (size[a] != size[b]) return false;
    List<Integer> rest = new ArrayList<>(contents.get(b));
    if (contents.get(a).size() != rest.size()) return false;
    for (int box : contents.get(a)) {
      int twin = 0;
      while (twin < rest.size() && !same(box, rest.get(twin), contents, size)) twin++;
      if (twin == rest.size()) return false;
      rest.remove(twin);
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool same(int a, int b, const vector<vector<int>>& contents, const vector<int>& size) {
  if (size[a] != size[b] || contents[a].size() != contents[b].size()) return false;
  vector<int> rest = contents[b];
  for (int box : contents[a]) {
    auto twin = find_if(rest.begin(), rest.end(),
                        [&](int other) { return same(box, other, contents, size); });
    if (twin == rest.end()) return false;
    rest.erase(twin);
  }
  return true;
}

int kindsOfBoxes(vector<int> inside) {
  int n = inside.size();
  vector<vector<int>> contents(n);
  vector<int> size(n, 1);
  for (int i = n - 1; i > 0; i--) {
    contents[inside[i]].push_back(i);
    size[inside[i]] += size[i];
  }

  vector<int> examples;                                  //@ begin
  for (int i = 0; i < n; i++) {
    if (none_of(examples.begin(), examples.end(),        //@ look
                [&](int other) { return same(i, other, contents, size); })) {
      examples.push_back(i);                             //@ new
    }
  }
  return examples.size();                                //@ end
}
`,
      },
    },
    {
      id: 'sum-of-fingerprints',
      name: 'Add up fingerprints, and the order drops out',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each box is mixed once and added once, and a set counts the different sums. 100,000 boxes need 100,000 additions. Nothing is sorted.',
      idea: [
        'A sum is the same in every order. So let each box have a number, its fingerprint, and let the fingerprint of a box come from the sum of those in it.',
        'With small numbers different boxes would soon have equal sums. Therefore each number is **mixed** before it is added: a fixed sequence of shifts and multiplications turns it into one of 2⁶⁴ numbers that looks like chance. An empty box has the fingerprint 1, and each box adds its mixed fingerprint to the box around it.',
        'Go from the last box to the first. At the end count how many different fingerprints there are.',
      ],
      right: 'Boxes of the same kind hold the same kinds equally often, so their sums are equal in any order. Different kinds could get the same sum only by bad luck. 100,000 kinds make 5 billion pairs, and each pair meets with a chance of 1 in 2⁶⁴. Together that is less than one in a billion, but it is not zero. This way is fast and short, not proven for every input.',
      use: 'When you need it fast and a tiny risk is fine, or when boxes are added and taken away later: a sum is changed in one step.',
      views: { boxes: { type: 'tree', label: 'below: last hex digits of the fingerprint' }, prints: { type: 'set', label: 'different fingerprints, done so far' } },
      *steps({ inside }) {
        const n = inside.length, kids = contentsOf(inside), prints = inside.map(() => 1n), seen = new Set(), done = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, boxes: { cells: range(0, n), kids, root: 0, tone, notes: Object.fromEntries(prints.map((x, i) => [i, short(x)])) }, prints: { cells: [...seen], tone: mark } })
        yield draw('begin', 'Each box begins with the fingerprint 1, as if it were empty.')
        for (let i = n - 1; i > 0; i--) {
          const own = prints[i], add = mixed(own), p = inside[i], twin = seen.has(short(own))
          prints[p] = (prints[p] + add) & MASK
          seen.add(short(own)); done.push(i)
          yield draw('add', `Box ${i} is complete with ${short(own)}${twin ? ', a fingerprint that was there before' : ''}. Mixed it is ${short(add)}, and box ${p} gets that added.`, { now: [i], pair: [p], kept: done.filter((x) => x !== i) }, { now: [short(own)] })
        }
        const last = new Set(prints).size
        seen.add(short(prints[0]))
        yield draw('end', `Box 0 is complete too. ${last} different ${last === 1 ? 'fingerprint means 1 kind' : `fingerprints mean ${last} kinds`}.`, { good: [0], kept: done }, { good: [...seen] })
        return last
      },
      code: {
        python: `
MASK = (1 << 64) - 1

def mixed(x):
    x = (x ^ x >> 30) * 0xBF58476D1CE4E5B9 & MASK
    x = (x ^ x >> 27) * 0x94D049BB133111EB & MASK
    return x ^ x >> 31

def kinds_of_boxes(inside):
    prints = [1] * len(inside)                           #@ begin
    for i in range(len(inside) - 1, 0, -1):
        prints[inside[i]] = prints[inside[i]] + mixed(prints[i]) & MASK   #@ add
    return len(set(prints))                              #@ end
`,
        js: `
const cut = (x) => BigInt.asUintN(64, x);

function mixed(x) {
  x = cut((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n);
  x = cut((x ^ (x >> 27n)) * 0x94d049bb133111ebn);
  return x ^ (x >> 31n);
}

function kindsOfBoxes(inside) {
  const prints = inside.map(() => 1n);                   //@ begin
  for (let i = inside.length - 1; i > 0; i--) {
    prints[inside[i]] = cut(prints[inside[i]] + mixed(prints[i]));   //@ add
  }
  return new Set(prints).size;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long mixed(long x) {
    x = (x ^ (x >>> 30)) * 0xBF58476D1CE4E5B9L;
    x = (x ^ (x >>> 27)) * 0x94D049BB133111EBL;
    return x ^ (x >>> 31);
  }

  static int kindsOfBoxes(int[] inside) {
    long[] prints = new long[inside.length];
    Arrays.fill(prints, 1);                              //@ begin
    for (int i = inside.length - 1; i > 0; i--) {
      prints[inside[i]] += mixed(prints[i]);             //@ add
    }
    Set<Long> different = new HashSet<>();
    for (long print : prints) different.add(print);
    return different.size();                             //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <unordered_set>
#include <vector>
using namespace std;

uint64_t mixed(uint64_t x) {
  x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9ULL;
  x = (x ^ (x >> 27)) * 0x94D049BB133111EBULL;
  return x ^ (x >> 31);
}

int kindsOfBoxes(vector<int> inside) {
  vector<uint64_t> prints(inside.size(), 1);             //@ begin
  for (int i = (int)inside.size() - 1; i > 0; i--) {
    prints[inside[i]] += mixed(prints[i]);               //@ add
  }
  return unordered_set<uint64_t>(prints.begin(), prints.end()).size();   //@ end
}
`,
      },
    },
    {
      id: 'sorted-list-of-kinds',
      name: 'The kind is the sorted list of the kinds inside',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each box is in the list of exactly one other, so all lists together have n - 1 entries. Sorting them takes n log n steps at most, and the map reads each entry a few times.',
      idea: [
        'Give each kind a number when it turns up for the first time. Once the boxes in a box have their numbers, the box itself is described by the list of these numbers. Nobody has to look deeper again.',
        'Shaking changes the order of the list, so **sort** it. Then two boxes are of the same kind exactly if their sorted lists are equal. A map remembers which list has which number.',
        'Everything in a box has a larger number than the box. So go from the last box to the first, and each list is complete when it is needed. An empty box has the empty list.',
      ],
      right: 'Two boxes can be made equal by shaking exactly if they hold the same kinds, each equally often. The sorted list says just that: it keeps how often a kind is there and forgets only the order. If the numbers inside are right, the number of the box is right as well, and the empty boxes at the beginning are. So each number stands for one kind, and the size of the map is the answer.',
      use: 'The one to remember, and the one to take if the answer has to be certain. Molecules and family trees are compared this way.',
      views: { boxes: { type: 'tree', label: 'below: the kind' }, kinds: { type: 'map', label: 'sorted list of the kinds inside: kind' } },
      *steps({ inside }) {
        const n = inside.length, kids = contentsOf(inside), held = inside.map(() => []), kinds = new Map(), notes = {}, done = []
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { kinds: kinds.size }, boxes: { cells: range(0, n), kids, root: 0, tone, notes: { ...notes } }, kinds: { pairs: [...kinds], tone: mark } })
        yield draw('begin', 'The map is empty. Begin with the last box, so that everything in a box is done before the box.')
        for (let i = n - 1; i >= 0; i--) {
          const loose = held[i].join(' '), sorted = [...held[i]].sort((a, b) => a - b), key = sorted.length ? sorted.join(' ') : 'nothing', fresh = !kinds.has(key)
          if (fresh) kinds.set(key, `#${kinds.size + 1}`)
          const kind = kinds.get(key)
          notes[i] = kind
          if (i) held[inside[i]].push(Number(kind.slice(1)))
          const list = `Box ${i} ${sorted.length ? `holds the ${sorted.length === 1 ? 'kind' : 'kinds'} ${and(held[i])}` : 'is empty'}`
          yield draw(['sort', ...(fresh ? ['new'] : []), ...(i ? ['hand'] : [])], `${list}${loose === sorted.join(' ') ? '.' : `, sorted ${and(sorted)}.`} ${fresh ? `This list is new and gets ${kind}.` : `That is ${kind} again.`}`, { [fresh ? 'now' : 'good']: [i], pair: kids[i], kept: done.filter((x) => !kids[i].includes(x)) }, { [fresh ? 'now' : 'good']: [key] })
          done.push(i)
        }
        yield draw('end', `The map has ${kinds.size} ${kinds.size === 1 ? 'list, so there is 1 kind' : `lists, so there are ${kinds.size} kinds`}.`, { kept: done }, { good: [...kinds.keys()] })
        return kinds.size
      },
      code: {
        python: `
def kinds_of_boxes(inside):
    held = [[] for _ in inside]
    kinds = {}                                           #@ begin
    for i in range(len(inside) - 1, -1, -1):
        key = tuple(sorted(held[i]))                     #@ sort
        if key not in kinds:
            kinds[key] = len(kinds) + 1                  #@ new
        if i > 0:
            held[inside[i]].append(kinds[key])           #@ hand
    return len(kinds)                                    #@ end
`,
        js: `
function kindsOfBoxes(inside) {
  const held = inside.map(() => []);
  const kinds = new Map();                               //@ begin
  for (let i = inside.length - 1; i >= 0; i--) {
    const key = held[i].sort((a, b) => a - b).join(' '); //@ sort
    if (!kinds.has(key)) {
      kinds.set(key, kinds.size + 1);                    //@ new
    }
    if (i > 0) {
      held[inside[i]].push(kinds.get(key));              //@ hand
    }
  }
  return kinds.size;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int kindsOfBoxes(int[] inside) {
    List<List<Integer>> held = new ArrayList<>();
    for (int i = 0; i < inside.length; i++) held.add(new ArrayList<>());
    Map<List<Integer>, Integer> kinds = new HashMap<>(); //@ begin
    for (int i = inside.length - 1; i >= 0; i--) {
      List<Integer> key = held.get(i);                   //@ sort
      Collections.sort(key);                             //@ sort
      if (!kinds.containsKey(key)) {
        kinds.put(key, kinds.size() + 1);                //@ new
      }
      if (i > 0) {
        held.get(inside[i]).add(kinds.get(key));         //@ hand
      }
    }
    return kinds.size();                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int kindsOfBoxes(vector<int> inside) {
  vector<vector<int>> held(inside.size());
  map<vector<int>, int> kinds;                           //@ begin
  for (int i = (int)inside.size() - 1; i >= 0; i--) {
    vector<int>& key = held[i];                          //@ sort
    sort(key.begin(), key.end());                        //@ sort
    if (!kinds.count(key)) {
      int number = kinds.size() + 1;                     //@ new
      kinds[key] = number;                               //@ new
    }
    if (i > 0) {
      held[inside[i]].push_back(kinds[key]);             //@ hand
    }
  }
  return kinds.size();                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Keeps the order of the boxes', js: keyed("held[i].join(' ')") },
    { name: 'Forgets how often a kind is inside', js: keyed("[...new Set(held[i])].sort((a, b) => a - b).join(' ')") },
    { name: 'Adds up the numbers of the kinds', js: keyed('held[i].reduce((sum, kind) => sum + kind, 0)') },
    { name: 'Writes the list without gaps', js: keyed("held[i].sort((a, b) => a - b).join('')") },
    {
      name: 'Compares only how many boxes are inside',
      js: `
function kindsOfBoxes(inside) {
  const size = inside.map(() => 1);
  for (let i = inside.length - 1; i > 0; i--) size[inside[i]] += size[i];
  return new Set(size).size;
}
`,
    },
    {
      name: 'Looks at the sizes one level down',
      js: `
function kindsOfBoxes(inside) {
  const size = inside.map(() => 1), held = inside.map(() => []);
  for (let i = inside.length - 1; i > 0; i--) {
    size[inside[i]] += size[i];
    held[inside[i]].push(size[i]);
  }
  return new Set(held.map((list) => list.sort((a, b) => a - b).join(' '))).size;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving the list as it comes', text: 'The numbers inside arrive in the order in which the boxes are packed. Without sorting, 1 2 and 2 1 become two kinds, although shaking turns one into the other.', wrong: 'Keeps the order of the boxes', shows: { inside: [-1, 0, 0, 1, 1, 2, 2, 3, 6] } },
    { title: 'Adding the numbers instead of sorting', text: 'A sum does forget the order, but it forgets far too much: 1 + 1 is also 2. Sums only work with large mixed numbers, and even then not with certainty.', wrong: 'Adds up the numbers of the kinds', shows: { inside: [-1, 0, 0, 1, 1, 2, 5] } },
    { title: 'Using a set for what is inside', text: 'A set has no order either, so it looks like the right tool. But it keeps each kind only once, and a box with two empty boxes becomes the same as one with a single empty box.', wrong: 'Forgets how often a kind is inside', shows: { inside: [-1, 0, 0, 1, 1, 2] } },
    { title: 'Counting instead of looking inside', text: 'Equal numbers of boxes inside do not make the same kind, and the sizes of the boxes one level down do not either. The difference can lie anywhere, and only the kinds carry it all the way up.', wrong: 'Looks at the sizes one level down', shows: { inside: [-1, 0, 0, 1, 2, 3, 3, 4, 7] } },
  ],
  questions: [
    { q: 'What if a box may lie in one with a larger number?', a: 'Then find an order first. Begin with box 0, add the boxes in it, then those in them, and so on. This list read from the back gives every box after everything that is in it. The rest stays the same.' },
    { q: 'How do I take colours of the boxes into account?', a: 'Put the colour in front of the sorted list. Two boxes are of the same kind then if the colour and the list agree. In the sum of fingerprints, start each box with a mixed number of its colour instead of 1.' },
    { q: 'And if the order does matter?', a: 'Leave out the sorting and keep the list as it is. With two places per box, left and right, that is the question about parts of a tree that occur twice.' },
    { q: 'Why is a list with 99,999 entries no problem as a key?', a: 'Because there can be only one such list. Every box stands in one list only, so all keys together are as long as the number of boxes. A long key is paid for by the many short ones that are missing.' },
    { q: 'Can I see how many boxes there are of each kind?', a: 'Keep a counter per number next to the map. With it you can also say how many pairs of boxes are alike: a kind with c boxes gives c · (c - 1) / 2 pairs.' },
  ],
  related: ['same-parts-in-a-tree', 'is-it-the-same-tree-redrawn', 'size-of-every-subtree'],
}
