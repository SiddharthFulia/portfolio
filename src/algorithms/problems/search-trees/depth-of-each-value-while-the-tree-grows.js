const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
// Different numbers up to most, in any order
const different = (r, n, most) => {
  const all = new Set()
  while (all.size < n) all.add(r.int(1, most))
  return r.shuffle([...all])
}
// The tree after all birds have landed: the two below each one, the one above, and the depth
const landed = (birds) => {
  const kids = birds.map(() => [null, null]), above = birds.map(() => null), depth = birds.map(() => 0)
  for (let i = 1; i < birds.length; i++) for (let at = 0; ;) {
    const side = birds[i] < birds[at] ? 0 : 1
    if (kids[at][side] === null) { kids[at][side] = i; above[i] = at; depth[i] = depth[at] + 1; break }
    at = kids[at][side]
  }
  return { kids, above, depth }
}
// The tree as it stood when the first n had landed
const early = (birds, n, tone = {}, notes) => ({ cells: birds.slice(0, n), kids: landed(birds.slice(0, n)).kids, tone, ...(notes ? { notes } : {}) })
// 1, n, 2, n - 1 and so on: each one lands between the two before it
const inwards = (n) => range(0, n).map((i) => (i % 2 ? n - (i >> 1) : 1 + (i >> 1)))

export default {
  rank: 13010,
  title: 'Depth of each value while the tree grows',
  also: ['depth of each insertion into a binary search tree', 'BST insertion depth', 'unbalanced tree insertion'],
  level: 'hard',
  sections: ['binary-trees', 'linked-lists'],
  parts: { 'search-trees': 'insert-and-delete', 'binary-trees': 'depth-and-balance', 'linked-lists': 'neighbours-that-change' },
  tags: ['tree', 'sorting', 'linked list', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Ringed birds land in a tree one by one and hop past others until they find a free place. How many does each of them pass?',

  task: [
    'Birds with numbered rings land in a tree, one after another. The first one sits down at the very top. Every later one begins there too. At each bird it meets it compares the numbers: with a smaller one it hops on to the left, with a larger one to the right, until the place is free. There it stays.',
    'A newcomer greets every bird that it passes on its way. You get `birds`, the numbers in the order of landing, all different. Return how many birds each one greets, in the same order.',
    'Nobody ever moves again, so the tree can become very crooked.',
  ],
  call: {
    name: 'greetings',
    takes: { birds: { type: 'int[]', label: 'Rings in the order of landing', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 9 } },
    gives: 'int[]',
    valid({ birds }) {
      const seen = new Set()
      for (const x of birds) {
        if (seen.has(x)) return `Ring ${x} is there twice. Each bird has a number of its own.`
        seen.add(x)
      }
    },
  },
  examples: [
    { in: { birds: [52, 17, 88, 46, 71, 29, 48] }, out: [0, 1, 1, 2, 2, 3, 3], why: '46 passes 52 and 17. Then 29 passes 52, 17 and 46, and so does 48, only to the other side at the end.' },
    { in: { birds: [12, 25, 37, 61] }, out: [0, 1, 2, 3], why: 'Each bird has the largest number so far. It passes all others.' },
    { in: { birds: [90, 10, 80, 20, 70] }, out: [0, 1, 2, 3, 4], why: 'Each one fits between the two before it, so again everybody is greeted.' },
  ],
  limits: [
    { is: '1 to 200,000 birds', so: 'In the worst case they all sit below each other. Then there are 20 billion greetings, too many to count one by one.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'Only the order of the numbers counts.' },
  ],
  hints: [
    'Where does a new bird end up? Think of the two birds already there whose numbers are next to its own, the next smaller and the next larger one.',
    'One of these two sits below the other. Why does the new bird always land directly below the deeper one?',
    'Finding these two in a growing crowd is hard. But what if all numbers stand in a row by size from the beginning, and the birds fly away again, the last one first?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'order of landing', index: false }, tree: { type: 'tree', label: 'the tree, with the greetings' } },
    *steps({ birds }) {
      const { depth } = landed(birds), notes = (n) => Object.fromEntries(range(0, n).map((i) => [i, depth[i]]))
      const draw = (say, n, way, tone = { now: [n - 1], pair: way }) => ({ say, row: { cells: birds, tone }, tree: early(birds, n, tone, notes(n)) })
      yield draw('52 lands first and greets nobody. 17 goes to its left, 88 to its right, with one greeting each.', 3, [0], { now: [0, 1, 2] })
      yield draw('46 is smaller than 52, so it hops left. There is 17, which is smaller, so 46 sits down on its right. 2 greetings.', 4, [0, 1])
      yield draw('71 passes 52 and 88. That makes 2 as well.', 5, [0, 2])
      yield draw('29 passes 52, 17 and 46, and lands on the left below 46. 3 greetings.', 6, [0, 1, 3])
      yield draw('48 goes the same way, but to the right of 46. The answer is one number for each bird: 0, 1, 1, 2, 2, 3, 3.', 7, [0, 1, 3], { good: range(0, 7) })
    },
  },
  hidden: [
    { name: 'A single bird', in: { birds: [1000000000] }, breaks: 'Counting the bird itself. Nobody is there yet, so it greets nobody.' },
    { name: 'The nearer number sits higher', in: { birds: [100, 10, 90] }, breaks: 'Landing below the nearer number. 90 is close to 100, but there 10 has the place on the left already.', catches: ['Lands below the nearer number', 'Lands below the higher of the two'] },
    { name: 'The larger one came later', in: { birds: [40, 80, 60] }, breaks: 'Looking only at the next smaller number. 60 lands below 80, not below 40.', catches: ['Lands below the next smaller one'] },
    { name: 'Somebody squeezes in later', in: { birds: [1, 30, 20, 15] }, breaks: 'Taking the neighbours from the complete row. When 30 lands, 20 is not there yet, so it sits below 1.', catches: ['Looks at birds that land later'] },
    { name: 'Crooked from the beginning', in: { birds: [5, 6, 9, 8, 7] }, breaks: 'Counting with a tree whose levels are full. Here every bird has a level of its own.', catches: ['Thinks that all levels fill up'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Filling the levels in thought. By chance the tree becomes about 40 levels deep, not 18.', catches: ['Thinks that all levels fill up', 'Lands below the nearer number'] },
    { name: 'Largest size, always the largest so far', size: 200000, make: 'worst', want: ({ birds }) => birds.map((_, i) => i), breaks: 'Hopping from bird to bird. The last one alone passes 199,999 others.', catches: ['hop-from-the-top'] },
    { name: 'Largest size, between the last two', size: 200000, make: (r, n) => ({ birds: inwards(n) }), want: ({ birds }) => birds.map((_, i) => i), breaks: 'Hopping from bird to bird, or looking to one side only. The next smaller and the next larger one are the deeper one by turns.', catches: ['hop-from-the-top', 'Lands below the next smaller one'] },
    { name: 'Largest size, two long branches', size: 200000, make: (r, n) => ({ birds: [n >> 1, ...range(0, n - 1).map((i) => (i % 2 ? (n >> 1) + 1 + (i >> 1) : (n >> 1) - 1 - (i >> 1)))].filter((x) => x > 0) }), want: ({ birds }) => birds.map((x) => Math.abs(x - birds[0])), breaks: 'Hopping from bird to bird. Two branches of 100,000 grow at the same time.', catches: ['hop-from-the-top'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ birds: different(r, n, n > 30 ? 1000000000 : 6 * n) }),
  worst: (n) => ({ birds: range(1, n + 1) }),

  approaches: [
    {
      id: 'hop-from-the-top',
      name: 'Hop through the tree for each bird',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each bird costs as many steps as it gives greetings. With well mixed numbers that is about 20, but if each one is the largest so far, 200,000 birds take 20 billion steps.',
      idea: [
        'Do what the birds do. Keep for each one who sits on its left and who on its right below it.',
        'A new bird begins at the first one and goes left or right until the place is free. Count the hops, and take the place.',
      ],
      right: 'The steps are exactly those of the task, and each hop leads past exactly one bird. So the number of hops is the number of greetings.',
      use: 'When the numbers come in a random order, or when the finished tree is needed afterwards.',
      views: { tree: { type: 'tree', label: 'the tree, with the greetings' }, row: { type: 'row', label: 'order of landing', index: false } },
      *steps({ birds }) {
        const { above, depth } = landed(birds), n = birds.length, notes = { 0: 0 }
        yield { at: 'first', say: `${birds[0]} takes the place at the top. It greets nobody.`, tree: early(birds, 1, { now: [0] }, { ...notes }), row: { cells: birds, tone: { now: [0] } } }
        for (let i = 1; i < n; i++) {
          const way = []
          for (let at = above[i]; at !== null; at = above[at]) way.unshift(at)
          notes[i] = depth[i]
          const last = way.at(-1)
          yield { at: ['hop', 'sit'], say: way.length > 5 ? `${birds[i]} passes ${way.length} birds and sits down below ${birds[last]}.` : `${birds[i]} passes ${listed(way.map((k) => birds[k]))} and sits down on the ${birds[i] < birds[last] ? 'left' : 'right'} below ${birds[last]}. Greetings: ${way.length}.`, vars: { hops: way.length }, tree: early(birds, i + 1, { now: [i], pair: way }, { ...notes }), row: { cells: birds, tone: { kept: range(0, i), now: [i] } } }
        }
        yield { at: 'done', say: `All ${n === 1 ? 'birds have' : `${n} birds have`} landed, and each has its number of greetings.`, tree: early(birds, n, { good: range(0, n) }, notes), row: { cells: birds, tone: { good: range(0, n) } } }
        return depth
      },
      code: {
        python: `
def greetings(birds):
    n = len(birds)
    left, right, out = [0] * n, [0] * n, [0] * n   #@ first
    for i in range(1, n):
        at, hops = 0, 0
        while True:
            hops += 1                              #@ hop
            side = left if birds[i] < birds[at] else right   #@ hop
            if side[at] == 0:
                break
            at = side[at]
        side[at] = i                               #@ sit
        out[i] = hops                              #@ sit
    return out                                     #@ done
`,
        js: `
function greetings(birds) {
  const n = birds.length;
  const left = Array(n).fill(0), right = Array(n).fill(0), out = Array(n).fill(0);   //@ first
  for (let i = 1; i < n; i++) {
    let at = 0, hops = 0, side;
    while (true) {
      hops++;                                      //@ hop
      side = birds[i] < birds[at] ? left : right;  //@ hop
      if (side[at] === 0) break;
      at = side[at];
    }
    side[at] = i;                                  //@ sit
    out[i] = hops;                                 //@ sit
  }
  return out;                                      //@ done
}
`,
        java: `
class Solution {
  static int[] greetings(int[] birds) {
    int n = birds.length;
    int[] left = new int[n], right = new int[n], out = new int[n];   //@ first
    for (int i = 1; i < n; i++) {
      int at = 0, hops = 0;
      int[] side;
      while (true) {
        hops++;                                    //@ hop
        side = birds[i] < birds[at] ? left : right;   //@ hop
        if (side[at] == 0) break;
        at = side[at];
      }
      side[at] = i;                                //@ sit
      out[i] = hops;                               //@ sit
    }
    return out;                                    //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> greetings(vector<int>& birds) {
  int n = birds.size();
  vector<int> left(n, 0), right(n, 0), out(n, 0);   //@ first
  for (int i = 1; i < n; i++) {
    int at = 0, hops = 0;
    while (true) {
      hops++;                                      //@ hop
      vector<int>& side = birds[i] < birds[at] ? left : right;   //@ hop
      if (side[at] == 0) {
        side[at] = i;                              //@ sit
        break;
      }
      at = side[at];
    }
    out[i] = hops;                                 //@ sit
  }
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'finished-tree-first',
      name: 'Build the finished tree with a pile',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. In the walk over the row each bird is put on the pile once and taken off at most once, and the depths take one step each.',
      idea: [
        'Nobody moves after landing. So the depth of a bird in the finished tree is the one it had from the beginning, and the order in which the tree is built does not matter.',
        'Put the birds in a row by their numbers and go through it once. The pile holds the way from the top down to the right edge of the tree built so far. Birds further down landed later.',
        'For a new one take off all that landed later. The last of them sits below the new one, on its left. And the new one sits below the bird that is now on top of the pile. This may change once more, when a later one comes in between.',
        'In the end you know for each bird who sits above it. That one landed earlier, so go through the birds in the order of landing and add 1 each time.',
      ],
      right: 'In every part of the tree the bird that landed first sits on top, smaller numbers on its left, larger ones on its right. There is only one such tree for a row. The walk keeps exactly this rule for all numbers so far: whoever landed later than the new one and has a smaller number belongs to its left branch, and whoever landed earlier stays above it.',
      use: 'When the finished tree itself is asked for too, or the order of landing comes as a number beside each bird.',
      views: { row: { type: 'row', label: 'birds by number', index: false }, came: { type: 'row', label: 'landed as number', index: false }, tree: { type: 'tree', label: 'the tree built so far' } },
      *steps({ birds }) {
        const n = birds.length, order = range(0, n).sort((a, b) => birds[a] - birds[b]), row = order.map((i) => birds[i]), came = order.map((i) => i + 1), place = new Map(order.map((i, k) => [i, k]))
        const above = birds.map(() => null), waiting = [], there = [], depth = birds.map(() => 0)
        const draw = (tone, notes) => {
          const on = [...there], kids = birds.map(() => [null, null])
          for (const i of on) if (above[i] !== null) kids[above[i]][birds[i] < birds[above[i]] ? 0 : 1] = i
          const rows = Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.map((i) => place.get(i))]))
          return { row: { cells: row, tone: rows }, came: { cells: came, tone: rows }, tree: { cells: birds, kids, root: on.filter((i) => above[i] === null), tone, ...(notes ? { notes } : {}) } }
        }
        yield { at: 'sort', say: n === 1 ? 'There is only one bird, so the row has one place.' : 'Put the birds in a row by number. Below each one stands as which bird it landed.', ...draw({}) }
        for (const time of order) {
          const off = []
          while (waiting.length && waiting.at(-1) > time) off.push(waiting.pop())
          if (off.length) above[off.at(-1)] = time
          if (waiting.length) above[time] = waiting.at(-1)
          const top = waiting.at(-1)
          waiting.push(time)
          there.push(time)
          const one = off.length === 1
          const say = `${birds[time]} landed ${nth(time + 1)}. ${off.length ? `${listed(off.map((i) => birds[i]))} came later, so ${one ? 'it goes' : `${birds[off.at(-1)]} goes`} below it on the left.` : ''}${off.length && top !== undefined ? ' ' : ''}${top !== undefined ? `${birds[top]} came earlier and sits above it.` : off.length ? ' Nobody is above it.' : 'The pile is empty, so nobody is above it yet.'}`
          yield { at: [...(off.length ? ['later', 'below'] : []), ...(top !== undefined ? ['above'] : []), 'keep'], say, ...draw({ now: [time], pair: waiting.filter((i) => i !== time), kept: there.filter((i) => !waiting.includes(i)) }) }
        }
        const notes = {}
        for (let i = 0; i < n; i++) {
          if (i) depth[i] = depth[above[i]] + 1
          notes[i] = depth[i]
          if (i) yield { at: 'depth', say: `${birds[i]} sits below ${birds[above[i]]}, which has ${depth[above[i]]}. So it gives ${depth[i]}.`, ...draw({ now: [i], pair: [above[i]], kept: range(0, i).filter((k) => k !== above[i]) }, { ...notes }) }
        }
        yield { at: 'done', say: `Return the numbers in the order of landing${n < 10 ? `: ${depth.join(', ')}` : ''}.`, ...draw({ good: range(0, n) }, notes) }
        return depth
      },
      code: {
        python: `
def greetings(birds):
    n = len(birds)
    order = sorted(range(n), key=birds.__getitem__)   #@ sort
    above, out, waiting = [0] * n, [0] * n, []
    for time in order:
        last = -1
        while waiting and waiting[-1] > time:
            last = waiting.pop()                   #@ later
        if last >= 0:
            above[last] = time                     #@ below
        if waiting:
            above[time] = waiting[-1]              #@ above
        waiting.append(time)                       #@ keep
    for i in range(1, n):
        out[i] = out[above[i]] + 1                 #@ depth
    return out                                     #@ done
`,
        js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i);
  order.sort((a, b) => birds[a] - birds[b]);       //@ sort
  const above = Array(n).fill(0), out = Array(n).fill(0), waiting = [];
  for (const time of order) {
    let last = -1;
    while (waiting.length > 0 && waiting[waiting.length - 1] > time) {
      last = waiting.pop();                        //@ later
    }
    if (last >= 0) above[last] = time;             //@ below
    if (waiting.length > 0) {
      above[time] = waiting[waiting.length - 1];   //@ above
    }
    waiting.push(time);                            //@ keep
  }
  for (let i = 1; i < n; i++) out[i] = out[above[i]] + 1;   //@ depth
  return out;                                      //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] greetings(int[] birds) {
    int n = birds.length, size = 0;
    long[] order = new long[n];
    for (int i = 0; i < n; i++) order[i] = ((long) birds[i] << 20) + i;
    Arrays.sort(order);                            //@ sort
    int[] above = new int[n], out = new int[n], waiting = new int[n];
    for (long pair : order) {
      int time = (int) (pair % (1 << 20)), last = -1;
      while (size > 0 && waiting[size - 1] > time) {
        last = waiting[--size];                    //@ later
      }
      if (last >= 0) above[last] = time;           //@ below
      if (size > 0) above[time] = waiting[size - 1];   //@ above
      waiting[size++] = time;                      //@ keep
    }
    for (int i = 1; i < n; i++) out[i] = out[above[i]] + 1;   //@ depth
    return out;                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> greetings(vector<int>& birds) {
  int n = birds.size();
  vector<int> order(n), above(n, 0), out(n, 0), waiting;
  for (int i = 0; i < n; i++) order[i] = i;
  sort(order.begin(), order.end(),                 //@ sort
       [&](int a, int b) { return birds[a] < birds[b]; });
  for (int time : order) {
    int last = -1;
    while (!waiting.empty() && waiting.back() > time) {
      last = waiting.back();                       //@ later
      waiting.pop_back();                          //@ later
    }
    if (last >= 0) above[last] = time;             //@ below
    if (!waiting.empty()) above[time] = waiting.back();   //@ above
    waiting.push_back(time);                       //@ keep
  }
  for (int i = 1; i < n; i++) out[i] = out[above[i]] + 1;   //@ depth
  return out;                                      //@ done
}
`,
      },
    },
    {
      id: 'fly-away-backwards',
      name: 'Let the birds fly away, the last one first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps and is the only part that is not linear. Taking a bird out of the row changes two entries, and each depth looks at two birds.',
      idea: [
        'A newcomer always lands below one of two birds: the next smaller number that is already there, or the next larger one. And it is the deeper of the two. So its greetings are the larger number of both, plus 1.',
        'To find these two while the crowd grows you would need a tree that keeps itself balanced. It is easier backwards. Link all birds in a row by number, each with its neighbour on the left and on the right.',
        'Now they leave, the last one first. At that moment exactly those are in the row that were there when it landed. So its two neighbours are the ones it met. Note them and close the gap. Afterwards go forward once and work out the depths.',
      ],
      right: 'Let a be the next smaller and b the next larger one. No number lies between them, so one of the two sits below the other, say b below a. A newcomer x compares like b with everybody above b, because nobody there lies between b and x. So it comes to b, hops to its left and finds the place free: whoever sat there would lie between a and b. If one of the two is missing, the other one is met in the same way.',
      use: 'The one to take when only the depths are asked for. The trick with going backwards helps whenever things are added one by one and their neighbours count.',
      views: { row: { type: 'row', label: 'the row by number', index: false }, out: { type: 'row', label: 'greetings of each', index: false }, tree: { type: 'tree', label: 'who is there' } },
      *steps({ birds }) {
        const n = birds.length, order = range(0, n).sort((a, b) => birds[a] - birds[b]), row = order.map((i) => birds[i]), place = new Map(order.map((i, k) => [i, k]))
        const left = Array(n + 1).fill(n), right = Array(n + 1).fill(n), depth = Array(n + 1).fill(-1), out = Array(n).fill('')
        order.forEach((i, k) => { if (k) { left[i] = order[k - 1]; right[order[k - 1]] = i } })
        const where = (is) => is.map((i) => place.get(i)), name = (i) => birds[i]
        const sides = (i) => [left[i], right[i]].filter((k) => k < n)
        yield { at: 'sort', say: n === 1 ? 'There is only one bird. It has no neighbours.' : 'Link all birds in a row by number. All have landed, so everybody is there.', row: { cells: row }, out: { cells: [...out] }, tree: early(birds, n) }
        for (let i = n - 1; i >= 0; i--) {
          const two = sides(i)
          const say = `${name(i)} landed ${i === n - 1 && n > 1 ? 'last' : nth(i + 1)}. ${two.length === 2 ? `Then ${name(two[0])} and ${name(two[1])} were next to it. Note them, and it leaves the row.` : two.length ? `Then only ${name(two[0])} was next to it. Note it, and ${name(i)} leaves.` : 'Nobody else was there.'}`
          yield { at: 'away', say, row: { cells: row, tone: { now: where([i]), pair: where(two), gone: where(range(i + 1, n)) } }, tree: early(birds, i + 1, { now: [i], pair: two }) }
          right[left[i]] = right[i]
          left[right[i]] = left[i]
        }
        for (let i = 0; i < n; i++) {
          const two = sides(i)
          depth[i] = Math.max(depth[left[i]], depth[right[i]]) + 1
          out[place.get(i)] = depth[i]
          const say = two.length === 2 ? `${name(i)} met ${name(two[0])} with ${depth[two[0]]} and ${name(two[1])} with ${depth[two[1]]}. It lands below the deeper one, so ${depth[i]}.` : two.length ? `${name(i)} met only ${name(two[0])} with ${depth[two[0]]}. It lands below it, so ${depth[i]}.` : `${name(i)} comes back first and greets nobody: 0.`
          yield { at: 'deeper', say, row: { cells: row, tone: { now: where([i]), pair: where(two), gone: where(range(i + 1, n)) } }, out: { cells: [...out], tone: { now: where([i]), pair: where(two) } }, tree: early(birds, i + 1, { now: [i], pair: two }) }
        }
        const answer = depth.slice(0, n)
        yield { at: 'done', say: `Return them in the order of landing${n < 10 ? `: ${answer.join(', ')}` : ''}.`, row: { cells: row, tone: { good: range(0, n) } }, out: { cells: out, tone: { good: range(0, n) } }, tree: early(birds, n, { good: range(0, n) }) }
        return answer
      },
      code: {
        python: `
def greetings(birds):
    n = len(birds)
    order = sorted(range(n), key=birds.__getitem__)   #@ sort
    left, right, out = [n] * (n + 1), [n] * (n + 1), [-1] * (n + 1)
    for a, b in zip(order, order[1:]):
        right[a], left[b] = b, a
    for i in range(n - 1, -1, -1):
        right[left[i]] = right[i]                  #@ away
        left[right[i]] = left[i]                   #@ away
    for i in range(n):
        out[i] = max(out[left[i]], out[right[i]]) + 1   #@ deeper
    return out[:n]                                 #@ done
`,
        js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i);
  order.sort((a, b) => birds[a] - birds[b]);       //@ sort
  const left = Array(n + 1).fill(n), right = Array(n + 1).fill(n);
  const out = Array(n + 1).fill(-1);
  for (let k = 1; k < n; k++) {
    right[order[k - 1]] = order[k];
    left[order[k]] = order[k - 1];
  }
  for (let i = n - 1; i >= 0; i--) {
    right[left[i]] = right[i];                     //@ away
    left[right[i]] = left[i];                      //@ away
  }
  for (let i = 0; i < n; i++) {
    out[i] = Math.max(out[left[i]], out[right[i]]) + 1;   //@ deeper
  }
  return out.slice(0, n);                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] greetings(int[] birds) {
    int n = birds.length;
    long[] order = new long[n];
    for (int i = 0; i < n; i++) order[i] = ((long) birds[i] << 20) + i;
    Arrays.sort(order);                            //@ sort
    int[] left = new int[n + 1], right = new int[n + 1], out = new int[n + 1];
    Arrays.fill(left, n);
    Arrays.fill(right, n);
    out[n] = -1;
    for (int k = 1; k < n; k++) {
      int a = (int) (order[k - 1] % (1 << 20)), b = (int) (order[k] % (1 << 20));
      right[a] = b;
      left[b] = a;
    }
    for (int i = n - 1; i >= 0; i--) {
      right[left[i]] = right[i];                   //@ away
      left[right[i]] = left[i];                    //@ away
    }
    for (int i = 0; i < n; i++) {
      out[i] = Math.max(out[left[i]], out[right[i]]) + 1;   //@ deeper
    }
    return Arrays.copyOf(out, n);                  //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> greetings(vector<int>& birds) {
  int n = birds.size();
  vector<int> order(n), left(n + 1, n), right(n + 1, n), out(n + 1, -1);
  for (int i = 0; i < n; i++) order[i] = i;
  sort(order.begin(), order.end(),                 //@ sort
       [&](int a, int b) { return birds[a] < birds[b]; });
  for (int k = 1; k < n; k++) {
    right[order[k - 1]] = order[k];
    left[order[k]] = order[k - 1];
  }
  for (int i = n - 1; i >= 0; i--) {
    right[left[i]] = right[i];                     //@ away
    left[right[i]] = left[i];                      //@ away
  }
  for (int i = 0; i < n; i++) {
    out[i] = max(out[left[i]], out[right[i]]) + 1;   //@ deeper
  }
  out.pop_back();                                  //@ done
  return out;                                      //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lands below the nearer number',
      js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i).sort((a, b) => birds[a] - birds[b]);
  const left = Array(n + 1).fill(n), right = Array(n + 1).fill(n), out = Array(n + 1).fill(-1);
  for (let k = 1; k < n; k++) { right[order[k - 1]] = order[k]; left[order[k]] = order[k - 1]; }
  for (let i = n - 1; i >= 0; i--) { right[left[i]] = right[i]; left[right[i]] = left[i]; }
  for (let i = 0; i < n; i++) {
    const a = left[i], b = right[i];
    const nearer = a === n ? b : b === n ? a : birds[i] - birds[a] <= birds[b] - birds[i] ? a : b;
    out[i] = out[nearer] + 1;
  }
  return out.slice(0, n);
}
`,
    },
    {
      name: 'Lands below the higher of the two',
      js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i).sort((a, b) => birds[a] - birds[b]);
  const left = Array(n + 1).fill(n), right = Array(n + 1).fill(n), out = Array(n + 1).fill(-1);
  for (let k = 1; k < n; k++) { right[order[k - 1]] = order[k]; left[order[k]] = order[k - 1]; }
  for (let i = n - 1; i >= 0; i--) { right[left[i]] = right[i]; left[right[i]] = left[i]; }
  for (let i = 0; i < n; i++) {
    const a = left[i], b = right[i];
    out[i] = (a === n || b === n ? Math.max(out[a], out[b]) : Math.min(out[a], out[b])) + 1;
  }
  return out.slice(0, n);
}
`,
    },
    {
      name: 'Lands below the next smaller one',
      js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i).sort((a, b) => birds[a] - birds[b]);
  const left = Array(n + 1).fill(n), right = Array(n + 1).fill(n), out = Array(n + 1).fill(-1);
  for (let k = 1; k < n; k++) { right[order[k - 1]] = order[k]; left[order[k]] = order[k - 1]; }
  for (let i = n - 1; i >= 0; i--) { right[left[i]] = right[i]; left[right[i]] = left[i]; }
  for (let i = 0; i < n; i++) out[i] = out[left[i] < n ? left[i] : right[i]] + 1;
  return out.slice(0, n);
}
`,
    },
    {
      name: 'Looks at birds that land later',
      js: `
function greetings(birds) {
  const n = birds.length, order = birds.map((x, i) => i).sort((a, b) => birds[a] - birds[b]);
  const left = Array(n).fill(n), right = Array(n).fill(n), out = Array(n + 1).fill(-1);
  for (let k = 1; k < n; k++) { right[order[k - 1]] = order[k]; left[order[k]] = order[k - 1]; }
  for (let i = 0; i < n; i++) out[i] = Math.max(out[left[i]], out[right[i]]) + 1;
  return out.slice(0, n);
}
`,
    },
    {
      name: 'Thinks that all levels fill up',
      js: `
function greetings(birds) {
  return birds.map((x, i) => 31 - Math.clz32(i + 1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the nearer number', text: 'How close two numbers are says nothing about who sits above whom. 90 is nearer to 100 than to 10, but the 10 landed earlier on that side, so 90 has to go around it.', wrong: 'Lands below the nearer number', shows: { birds: [100, 10, 90] } },
    { title: 'Looking to one side only', text: 'The bird above a newcomer can have a smaller or a larger number. Which of the two is deeper changes from landing to landing.', wrong: 'Lands below the next smaller one', shows: { birds: [40, 80, 60] } },
    { title: 'Using neighbours that are not there yet', text: 'In the complete row somebody may stand between two birds who lands much later. Only those that are already in the tree count. That is why the row is taken apart backwards.', wrong: 'Looks at birds that land later', shows: { birds: [1, 30, 20, 15] } },
    { title: 'Counting on a flat tree', text: 'Without any balancing a tree of 200,000 can have 200,000 levels. It is only flat when somebody keeps it flat.', wrong: 'Thinks that all levels fill up', shows: { birds: [5, 6, 9, 8, 7] } },
  ],
  questions: [
    { q: 'How do I do it if the birds are not known in advance?', a: 'Keep those who are there in an ordered set that finds the next smaller and the next larger number, such as `TreeMap` in Java or `map` in C++. Each landing then costs about log n steps, and the rule with the deeper neighbour stays the same.' },
    { q: 'Why does the newcomer land below the one that came later?', a: 'Of the two neighbours one sits below the other, and who sits below landed later. So the deeper one and the later one are the same bird. You can use either rule.' },
    { q: 'How deep does such a tree become by chance?', a: 'On average a newcomer among n birds greets about 2 · ln n others. For 200,000 that is some 22, and the deepest one has about 40 to 50.' },
    { q: 'What do sorted numbers have to do with it?', a: 'If the numbers only rise or only fall, the tree is a single branch. That is the usual case in practice, such as dates or running numbers, and the reason why balanced trees were invented.' },
  ],
  related: ['insert-into-a-search-tree', 'next-larger-value-in-a-search-tree', 'orders-that-build-the-same-search-tree', 'insert-into-a-balanced-tree'],
}
