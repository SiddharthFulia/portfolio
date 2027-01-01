const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const on = (i) => (i === -1 ? null : i)
// The places the water comes to, one after the other. Stops when one comes twice.
function wayOf(next, start) {
  const way = [], seen = new Set()
  for (let at = start; at !== -1 && !seen.has(at); at = next[at]) { seen.add(at); way.push(at) }
  return way
}
// Both ways end on the right. What they share lies in the middle, places nobody comes to stand below.
function map(next, first, second) {
  const a = wayOf(next, first), b = wayOf(next, second), pos = []
  a.forEach((p, i) => { pos[p] = [i - a.length, b.includes(p) ? 0 : -1] })
  b.forEach((p, i) => { pos[p] = [i - b.length, a.includes(p) ? 0 : 1] })
  const left = -Math.max(a.length, b.length)
  from(0, next.length).filter((p) => !pos[p]).forEach((p, k) => { pos[p] = [left + 0.5 + k, 2] })
  return { nodes: from(0, next.length), edges: next.flatMap((to, i) => (to === -1 ? [] : [[i, to]])), pos }
}
// Two ways with p and q places of their own and s in common, `spare` places beside them.
function brooks(r, p, q, s, spare) {
  const names = r.shuffle(from(0, p + q + s + spare)), next = names.map(() => -1)
  const own = names.slice(0, p), other = names.slice(p, p + q), shared = names.slice(p + q, p + q + s)
  for (const way of [[...own, ...shared], [...other, ...shared]]) way.forEach((at, i) => { next[at] = way[i + 1] ?? -1 })
  for (const at of names.slice(p + q + s)) next[at] = r.chance(0.3) ? -1 : r.pick(names.slice(0, p + q + s))
  return { next, first: own[0] ?? shared[0], second: other[0] ?? shared[0] }
}

export default {
  rank: 242,
  title: 'Where two linked lists run together',
  known: ['two pointers that switch lists'],
  also: ['intersection of two linked lists', 'first common node', 'Y shaped linked list'],
  level: 'easy',
  tags: ['linked list', 'two pointers', 'hash set'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Two linked lists may share their end. Find the first node that belongs to both of them.',

  task: [
    'Rain falls on a hillside with numbered places. From place i the water runs on to place `next[i]`, and -1 means that it has reached the lake. Two brooks begin at the places `first` and `second`.',
    'Return the first place that the water of both brooks comes to, or -1 if they reach the lake apart. No water runs in a circle. There can be places that neither brook comes to.',
    'Each brook is a linked list: a place is a node, and `next` is its arrow. Where two lists have run together, they stay together, because a node has only one arrow.',
  ],
  call: {
    name: 'firstShared',
    takes: {
      next: { type: 'int[]', label: 'Next place for each place', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 },
      first: { type: 'int', label: 'First brook begins at', min: 0, max: 99999 },
      second: { type: 'int', label: 'Second brook begins at', min: 0, max: 99999 },
    },
    gives: 'int',
    valid({ next, first, second }) {
      const n = next.length
      if (next.some((x) => x >= n) || first >= n || second >= n) return `There are only places 0 to ${n - 1}.`
      if ([first, second].some((s) => next[wayOf(next, s).at(-1)] !== -1)) return 'The water runs in a circle and never reaches the lake.'
      return undefined
    },
  },
  examples: [
    { in: { next: [3, 6, -1, 5, 5, 6, 2], first: 0, second: 4 }, out: 5, why: 'The first brook runs over 0, 3, 5, 6, 2 and the second one over 4, 5, 6, 2. The 5 is the first place on both ways.' },
    { in: { next: [2, 3, -1, -1], first: 0, second: 1 }, out: -1, why: 'One way is 0, 2 and the other 1, 3. Both end in the lake without having met.' },
    { in: { next: [1, 2, 4, 0, -1], first: 3, second: 1 }, out: 1, why: 'The first brook runs right over the place where the second one begins.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'Comparing each place of one way with each of the other can be more than 2 billion steps.' },
    { is: 'The two ways can differ much in length', so: 'So two walkers who start together do not come to the shared place at the same time.', met: ({ next, first, second }) => Math.abs(wayOf(next, first).length - wayOf(next, second).length) > 1000 },
  ],
  hints: [
    'Mark every place the first brook comes to. How do you find the answer then?',
    'From the shared place on both ways are equally long. So where does the difference in length come from?',
    'Let each of two walkers go both ways, one after the other, in a different order. How many steps has each of them made when he comes to the shared place for the last time?',
  ],
  asks: {
    views: { hill: { type: 'graph', directed: true, label: 'where the water runs' } },
    *steps({ next, first, second }) {
      const look = map(next, first, second)
      const draw = (say, tone = {}, at) => ({ say, hill: { ...look, tone, at } })
      yield draw('Seven places on a hillside. Each arrow says where the water runs next. From place 2 it runs into the lake.', {})
      yield draw('The first brook begins at place 0 and runs over 3, 5 and 6 to 2.', { now: [0, 3, 5, 6, 2] }, { first })
      yield draw('The second one begins at place 4 and runs over 5 and 6 to 2.', { now: [4, 5, 6, 2] }, { second })
      yield draw('5, 6 and 2 are on both ways. The last two do not count, only the first shared place is asked for.', { bad: [6, 2], good: [5] })
      yield draw('Place 1 runs into 6 too, but no brook begins there. It plays no part.', { bad: [1] })
      yield draw('The answer is the number 5.', { good: [5] })
    },
  },
  cases: [
    { name: 'A single place', in: { next: [-1], first: 0, second: 0 } },
    { name: 'Both begin at the same place', in: { next: [2, -1, 1], first: 0, second: 0 } },
    { name: 'The second one runs over the first start', in: { next: [-1, 0, 1, 2], first: 1, second: 3 } },
    { name: 'They meet only at the last place', in: { next: [1, 4, 3, 4, -1], first: 0, second: 2 } },
    { name: 'Equal ways of their own', in: { next: [2, 3, 4, 4, 5, -1], first: 0, second: 1 } },
    { name: 'Equally long, but apart', in: { next: [2, 3, 4, 5, -1, -1], first: 0, second: 1 } },
    { name: 'Apart, one long and one short', in: { next: [1, 2, 3, 4, -1, -1], first: 0, second: 5 } },
    { name: 'A long way and a short one', in: { next: [...from(1, 401), -1, 400], first: 0, second: 401 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n) { const s = r.int(1, n >> 1), spare = r.int(0, 3), p = r.int(1, n - s - spare - 1); return brooks(r, p, n - s - spare - p, s, spare) }
    const s = r.chance(0.25) ? 0 : r.int(1, 3), least = s ? 0 : 1, p = r.int(least, 5 - s), q = r.int(least, Math.min(5 - s, 8 - s - p))
    return brooks(r, p, q, s, r.int(0, Math.min(2, 8 - p - q - s)))
  },
  worst(n) {
    const p = Math.floor(n / 6), s = Math.floor(n / 3)
    return { next: from(0, n).map((i) => (i === n - 1 ? -1 : i === p - 1 ? n - s : i + 1)), first: 0, second: p }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare each place with each other one',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each place of the first way the whole second way is walked again. With n places in all this can be n² / 4 comparisons.',
      idea: 'Take the places of the first brook one after the other. For each of them follow the second brook from its start to the lake and look whether it comes there. The first one for which it does is the answer.',
      right: 'The outer walk goes along the first brook in the order of the water. A place is only passed over after the whole second way was looked at. So when the first hit comes, no earlier place of the first brook lies on both ways.',
      use: 'For very short lists, or to check a faster solution. It needs no memory and no idea.',
      views: { hill: { type: 'graph', directed: true, label: 'where the water runs' } },
      *steps({ next, first, second }) {
        const look = map(next, first, second), done = []
        const draw = (at, say, a, b, tone = {}) => ({ at, say, vars: { a, b }, hill: { ...look, at: { a: on(a), b: on(b) }, tone: { kept: done, ...tone } } })
        for (let a = first; a !== -1; a = next[a]) {
          yield draw(a === first ? 'begin' : 'take', a === first ? `Wanted is the first place that is on both ways. Is it ${a}, where the first brook begins? Follow the second brook from ${second} on and look.` : `Is place ${a} of the first brook on the second way too? Begin at place ${second} again and look.`, a, second, { now: [a] })
          for (let b = second; b !== -1; b = next[b]) {
            if (a === b) { yield draw('found', `Both are at place ${a}. All places before it on the first way were checked, so this is the first shared one.`, a, b, { good: [a] }); return a }
            yield draw('compare', `${b} is another place than ${a}. ${next[b] === -1 ? `Then comes the lake, so the second brook never gets to ${a}.` : `Follow the second brook to ${next[b]}.`}`, a, b, { now: [a], bad: [b] })
          }
          done.push(a)
        }
        yield draw('none', 'No place of the first brook is on the second way. The two never meet, so the answer is -1.', -1, -1)
        return -1
      },
      code: {
        python: `
def first_shared(next, first, second):
    a = first #@ begin
    while a != -1:
        b = second #@ begin take
        while b != -1:
            if a == b:    #@ compare found
                return a  #@ found
            b = next[b]   #@ compare
        a = next[a]       #@ take
    return -1             #@ none
`,
        js: `
function firstShared(next, first, second) {
  for (let a = first; a !== -1; a = next[a]) { //@ begin take
    for (let b = second; b !== -1; b = next[b]) {  //@ compare
      if (a === b) return a;                       //@ found
    }
  }
  return -1;                                       //@ none
}
`,
        java: `
class Solution {
  static int firstShared(int[] next, int first, int second) {
    for (int a = first; a != -1; a = next[a]) { //@ begin take
      for (int b = second; b != -1; b = next[b]) {  //@ compare
        if (a == b) return a;                       //@ found
      }
    }
    return -1;                                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstShared(const vector<int>& next, int first, int second) {
  for (int a = first; a != -1; a = next[a]) { //@ begin take
    for (int b = second; b != -1; b = next[b]) {  //@ compare
      if (a == b) return a;                       //@ found
    }
  }
  return -1;                                      //@ none
}
`,
      },
    },
    {
      id: 'marks',
      name: 'Mark one way, then walk the other',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each way is walked once. The set holds all places of the first way.',
      idea: [
        'Follow the first brook to the lake and put each place into a set.',
        'Then follow the second one from its start. Ask at each place whether it is in the set. The first time the answer is yes, you are done.',
      ],
      right: 'The set holds the places of the first way and no others. The second way is walked in the order of the water, so the first place found in the set is the first shared one on this way. It is also the first on the other way, because from the place where they meet both brooks run the same way.',
      use: 'The way to begin with. It needs memory for one of the lists. If the arrows can run in a circle, mark the second way too, in a set of its own, and end each walk at a place that is in its own set already.',
      views: { hill: { type: 'graph', directed: true, label: 'where the water runs' }, marked: { type: 'set', label: 'marked' } },
      *steps({ next, first, second }) {
        const look = map(next, first, second), marked = new Set()
        const draw = (at, say, places, tone = {}, mark = {}) => ({ at, say, hill: { ...look, at: places, tone: { kept: [...marked], ...tone } }, marked: { cells: marked, tone: mark } })
        for (let a = first; a !== -1; a = next[a]) {
          marked.add(a)
          yield draw('mark', `${a === first ? `Mark the whole first way. Then one look will tell whether a place is on it. Begin at ${a}` : `The first brook comes to place ${a}. Mark it`}${next[a] === -1 ? '. Then comes the lake' : ` and go on to ${next[a]}`}.`, { a }, { now: [a] }, { now: [a] })
        }
        for (let b = second; b !== -1; b = next[b]) {
          if (marked.has(b)) { yield draw('found', `Place ${b} is marked. It is the first place of the second brook where the first one comes by as well.`, { b }, { good: [b] }, { good: [b] }); return b }
          yield draw('look', `The second brook comes to place ${b}. It is not marked, so ${next[b] === -1 ? 'go on, into the lake' : `go on to ${next[b]}`}.`, { b }, { bad: [b] })
        }
        yield draw('none', 'The second brook has reached the lake without a marked place. The answer is -1.', {})
        return -1
      },
      code: {
        python: `
def first_shared(next, first, second):
    marked = set()
    while first != -1:
        marked.add(first)      #@ mark
        first = next[first]    #@ mark
    while second != -1:
        if second in marked:   #@ found
            return second      #@ found
        second = next[second]  #@ look
    return -1                  #@ none
`,
        js: `
function firstShared(next, first, second) {
  const marked = new Set();
  for (let a = first; a !== -1; a = next[a]) {
    marked.add(a);                               //@ mark
  }
  for (let b = second; b !== -1; b = next[b]) {  //@ look
    if (marked.has(b)) return b;                 //@ found
  }
  return -1;                                     //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstShared(int[] next, int first, int second) {
    Set<Integer> marked = new HashSet<>();
    for (int a = first; a != -1; a = next[a]) {
      marked.add(a);                              //@ mark
    }
    for (int b = second; b != -1; b = next[b]) {  //@ look
      if (marked.contains(b)) return b;           //@ found
    }
    return -1;                                    //@ none
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int firstShared(const vector<int>& next, int first, int second) {
  unordered_set<int> marked;
  for (int a = first; a != -1; a = next[a]) {
    marked.insert(a);                           //@ mark
  }
  for (int b = second; b != -1; b = next[b]) {  //@ look
    if (marked.count(b)) return b;              //@ found
  }
  return -1;                                    //@ none
}
`,
      },
    },
    {
      id: 'both-ways',
      name: 'Let two walkers go both ways',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each walker takes at most one step for every place of both ways, and one through the lake. Two numbers are remembered.',
      idea: [
        'Two walkers start together, `a` at the first brook and `b` at the second one, one step at a time. If one way is longer before the shared place, they miss each other there.',
        'So let whoever is in the lake begin again, at the start of the **other** brook. Then each of them has both ways behind him in the end, only in a different order, and the difference in length is gone.',
        'As soon as both stand at the same place, that is the answer. If the brooks never meet, they arrive in the lake at the same moment.',
      ],
      right: 'Say p places belong only to the first way, q only to the second and s to both. Until `a` comes to the shared place on its second way, it has gone over p + s places, the lake and q places. For `b` it is q + s, the lake and p. That is the same number of steps, so they arrive together. Before that they stand at one place only if p and q are equal, and then it is the first shared one as well.',
      use: 'When memory is short or the lists are long. It changes nothing in the lists, so others may read them at the same time.',
      views: { hill: { type: 'graph', directed: true, label: 'where the water runs' } },
      *steps({ next, first, second }) {
        const look = map(next, first, second)
        let a = first, b = second, steps = 0
        const draw = (at, say, tone) => ({ at, say, vars: { a, b }, hill: { ...look, at: { a: on(a), b: on(b) }, tone: tone ?? { now: [a].filter((x) => x !== -1), pair: [b].filter((x) => x !== -1) } } })
        yield draw('start', first === second ? `Both brooks begin at place ${a}, so a and b stand together from the start.` : `Wanted is the first shared place. a starts at ${a}, b at ${b}. If one way there is longer, they miss each other at first.`)
        const move = (name, at, other, start) => (at === -1 ? `${name} was in the lake and begins again at ${start}, where the ${other} brook starts` : next[at] === -1 ? `${name} runs into the lake` : `${name} goes on to ${next[at]}`)
        while (a !== b) {
          const say = `${move('a', a, 'second', second)}, ${move('b', b, 'first', first)}.`
          a = a === -1 ? second : next[a]
          b = b === -1 ? first : next[b]
          steps++
          yield draw('walk', say)
        }
        yield draw('end', a === -1 ? 'Both are in the lake after the same number of steps. They shared no place: -1.' : `Both stand at place ${a} after ${steps} steps. ${steps && a !== first && a !== second ? 'By now both have gone over the first part of both brooks, only in a different order. That makes the ways equally long.' : 'Here the two brooks run together.'}`, a === -1 ? {} : { good: [a] })
        return a
      },
      code: {
        python: `
def first_shared(next, first, second):
    a, b = first, second                    #@ start
    while a != b:
        a = second if a == -1 else next[a]  #@ walk
        b = first if b == -1 else next[b]   #@ walk
    return a                                #@ end
`,
        js: `
function firstShared(next, first, second) {
  let a = first, b = second;          //@ start
  while (a !== b) {
    a = a === -1 ? second : next[a];  //@ walk
    b = b === -1 ? first : next[b];   //@ walk
  }
  return a;                           //@ end
}
`,
        java: `
class Solution {
  static int firstShared(int[] next, int first, int second) {
    int a = first, b = second;         //@ start
    while (a != b) {
      a = a == -1 ? second : next[a];  //@ walk
      b = b == -1 ? first : next[b];   //@ walk
    }
    return a;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstShared(const vector<int>& next, int first, int second) {
  int a = first, b = second;         //@ start
  while (a != b) {
    a = a == -1 ? second : next[a];  //@ walk
    b = b == -1 ? first : next[b];   //@ walk
  }
  return a;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both walk at the same pace and never makes up for the length',
      js: `
function firstShared(next, first, second) {
  let a = first, b = second;
  while (a !== -1 && b !== -1) {
    if (a === b) return a;
    a = next[a];
    b = next[b];
  }
  return -1;
}
`,
    },
    {
      name: 'Returns the last shared place instead of the first',
      js: `
function firstShared(next, first, second) {
  let a = first, b = second;
  while (next[a] !== -1) a = next[a];
  while (next[b] !== -1) b = next[b];
  return a === b ? a : -1;
}
`,
    },
    {
      name: 'Changes brooks without a step in the lake',
      js: `
function firstShared(next, first, second) {
  let a = first, b = second;
  while (a !== b) {
    a = next[a] === -1 ? second : next[a];
    b = next[b] === -1 ? first : next[b];
  }
  return a;
}
`,
    },
    {
      name: 'Looks only at where the arrows lead and forgets the two starts',
      js: `
function firstShared(next, first, second) {
  const marked = new Set();
  for (let a = next[first]; a !== -1; a = next[a]) marked.add(a);
  for (let b = next[second]; b !== -1; b = next[b]) if (marked.has(b)) return b;
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Walking side by side from the start', text: 'Two walkers with the same pace meet only if both ways are equally long up to the shared place. If one is longer, they pass over the shared part one behind the other and never stand together.', wrong: 'Lets both walk at the same pace and never makes up for the length', shows: { next: [1, 2, -1, 1], first: 0, second: 2 } },
    { title: 'Leaving out the lake', text: 'If a walker jumps from the last place straight to the other start, two brooks that never meet send both of them round for ever. The step to -1 is what lets them end at the same time.', wrong: 'Changes brooks without a step in the lake', shows: { next: [-1, -1], first: 0, second: 1 } },
    { title: 'Forgetting the starting places', text: 'One brook can run right over the place where the other one begins, or both can begin at the same place. Then the start itself is the answer.', wrong: 'Looks only at where the arrows lead and forgets the two starts', shows: { next: [1, 2, -1], first: 0, second: 1 } },
    { title: 'Searching from the end', text: 'It is true that both lists end alike when they share something. But the last node is only the easiest one to see. The question is where the shared part begins.', wrong: 'Returns the last shared place instead of the first', shows: { next: [2, 2, 3, -1], first: 0, second: 1 } },
    { title: 'Comparing values instead of nodes', text: 'In a list with nodes and values, two different nodes can hold the same value. Shared means that it is one and the same node, so compare the nodes themselves: `is` in Python, `==` on references in Java, pointers in C++.' },
  ],
  questions: [
    { q: 'Can two linked lists part again after they have joined?', a: 'No. A shared node has a single arrow, so from there on both lists are the same up to the end. Two joined lists look like a Y, never like an X.' },
    { q: 'Can I use the lengths of the lists?', a: 'Yes. Count both, let the walker on the longer list go ahead by the difference, then walk side by side until both stand at the same node. Each list is walked at most twice, the same as with the two walkers. It is easy to explain, and it needs no extra memory either.' },
    { q: 'How do I find out only whether they share anything?', a: 'Walk both lists to their last node and compare these two. If they are the same node, the lists have run together somewhere, if not, they have nothing in common.' },
    { q: 'What happens with the two walkers if a list runs in a circle?', a: 'They may never stop, or they may meet at a wrong place. Check first whether each list has an end. If both run into the same circle, there may be two different first places, one for each list.' },
  ],
  related: ['does-the-list-run-in-a-circle', 'where-does-the-circle-begin'],
}
