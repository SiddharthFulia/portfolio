const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const bells = (n) => `${n} ${n === 1 ? 'bell' : 'bells'}`
// The mobile as it hangs from part 0: who is above whom, and the parts from the top down
function mobile(threads) {
  const n = threads.length + 1, links = range(0, n).map(() => []), above = Array(n).fill(-1), order = [0], met = Array(n).fill(false)
  for (const [a, b] of threads) { links[a]?.push(b); links[b]?.push(a) }
  met[0] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; above[w] = v; order.push(w) }
  return { n, links, above, order }
}
function drawn(threads) {
  const m = mobile(threads), cells = range(0, m.n), kids = cells.map(() => [])
  for (const v of m.order.slice(1)) kids[m.above[v]].push(v)
  const ends = cells.filter((v) => !kids[v].length)
  return { ...m, kids, ends, tree: (tone = {}, notes) => ({ cells, kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// A tree from the part above each one, with new names for all but part 0 and the two ends of a thread in any order
function strung(r, above) {
  const names = [0, ...r.shuffle(range(1, above.length))]
  return { threads: r.shuffle(range(1, above.length).map((i) => (r.chance(0.5) ? [names[i], names[above[i]]] : [names[above[i]], names[i]]))) }
}
const COUNTS = { type: 'tree', label: 'below each part: bells counted so far' }

export default {
  rank: 14011,
  title: 'How many leaves hang below each node',
  also: ['count leaves in every subtree', 'number of leaf nodes under each node of a rooted tree'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'depth-first search', 'counting'],
  topics: ['trees', 'graph-traversal'],
  about: 'A mobile of rods and bells hangs from the ceiling. If you nudge one of its parts, how many bells begin to ring?',

  task: [
    'A mobile hangs from the ceiling. Its parts are numbered from 0, and part 0 is fixed to the ceiling. All others hang on threads: each pair `[a, b]` in `threads` is a thread between two parts. It does not say which of the two hangs lower. Nothing is loose and there is no ring, so there is always one part more than there are threads.',
    'A part with nothing hanging on it is a bell. All others are rods.',
    'If you nudge a part, all bells below it ring, at any depth. A bell that is nudged rings too. Return a list that says for each part how many bells ring when it is nudged. If part 0 is the only one, it is a bell itself.',
  ],
  call: {
    name: 'bellsBelow',
    takes: { threads: { type: 'int[][]', label: 'Threads between parts', min: 0, max: 99999, least: 0, upTo: 99999, most: 9 } },
    gives: 'int[]',
    valid({ threads }) {
      const n = threads.length + 1
      if (threads.some((t) => t.length !== 2)) return 'Each thread joins two parts.'
      if (threads.some((t) => t.some((v) => v >= n))) return `With ${n - 1} ${n === 2 ? 'thread' : 'threads'} the last part is number ${n - 1}.`
      return mobile(threads).order.length < n ? 'The threads form a ring somewhere, or a part is loose.' : undefined
    },
  },
  examples: [
    { in: { threads: [[3, 0], [3, 1], [5, 3], [1, 6], [2, 1], [5, 4], [4, 7]] }, out: [3, 2, 1, 3, 1, 1, 1, 1], why: 'The bells are 2, 6 and 7. All three hang below 0 and 3, two of them below 1, and only bell 7 below 5 and 4. Part 0 has one thread only, but it is at the top and no bell.' },
    { in: { threads: [[4, 2], [2, 0], [0, 1], [3, 2]] }, out: [3, 1, 2, 1, 1], why: 'The bells are 1, 3 and 4. The last two hang below rod 2.' },
    { in: { threads: [[1, 2], [0, 1]] }, out: [1, 1, 1], why: 'One single string. At its end hangs bell 2, and it rings whichever part you nudge.' },
  ],
  limits: [
    { is: '0 to 99,999 threads', so: 'With 50,000 bells at the end of a string of 50,000 rods, going from each bell to the top makes 2.5 billion steps.' },
  ],
  hints: [
    'Which parts are bells? The number of threads alone does not tell you, because of part 0.',
    'What do you know at once about a bell? And what do you need to know about the parts right below a rod to give its number?',
    'So every rod has to wait for the parts below it. In which order do you go through the parts so that this is always the case?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the mobile, part 0 is at the ceiling' } },
    *steps({ threads }) {
      const { tree, ends } = drawn(threads)
      yield { say: 'Eight parts on seven threads. Part 0 is fixed to the ceiling, the others hang below.', tree: tree() }
      yield { say: 'Nothing hangs on 2, 6 and 7. These are the bells, all others are rods.', tree: tree({ good: ends }) }
      yield { say: 'Part 0 has just one thread as well. But something hangs on it, so it is no bell.', tree: tree({ good: ends, bad: [0] }) }
      yield { say: 'Nudge part 1: bells 2 and 6 ring, so its number is 2.', tree: tree({ now: [1], good: [2, 6] }) }
      yield { say: 'Nudge bell 7: only this one rings. Its number is 1, not 0.', tree: tree({ good: [7] }) }
      yield { say: 'The number below each part says how many bells ring. Return these numbers in the order of the parts.', tree: tree({ good: ends }, [3, 2, 1, 3, 1, 1, 1, 1]) }
    },
  },
  hidden: [
    { name: 'Only one part', in: { threads: [] }, breaks: 'Looking for parts with exactly one thread. Part 0 has none here and is a bell all the same.', catches: ['Takes every part with one thread for a bell'] },
    { name: 'Two parts', in: { threads: [[1, 0]] }, breaks: 'Taking the part on the ceiling for a bell, because it has only one thread.', catches: ['Takes every part with one thread for a bell'] },
    { name: 'Rod upon rod', in: { threads: [[0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Counting all parts below. There are four of them, but only one is a bell.', catches: ['Counts the rods as well', 'Counts only bells that hang there directly'] },
    { name: 'The other way round', in: { threads: [[2, 0], [3, 2], [1, 2]] }, breaks: 'Reading each pair as upper part and lower part. Here each one names the lower part first.', catches: ['Takes the first of each pair for the upper part'] },
    { name: 'High numbers at the top', in: { threads: [[0, 4], [4, 3], [3, 1], [3, 2]] }, breaks: 'Going through the parts from the last number to the first. Part 4 is asked before part 3 has its bells.', catches: ['Adds up in the order of the numbers'] },
    { name: 'Bells at every height', in: { threads: [[0, 1], [0, 2], [2, 3], [2, 4], [4, 5], [4, 6]] }, breaks: 'Counting only what hangs on the part itself. Part 0 has bell 1 there, and three more further down.', catches: ['Counts only bells that hang there directly'] },
    { name: 'Five hundred by chance', size: 500, make: 'random', breaks: 'Every one of these slips once more, in a mobile where the numbers say nothing about the height.', catches: ['Counts the rods as well', 'Adds up in the order of the numbers', 'Takes the first of each pair for the upper part'] },
    { name: 'Largest size, one long string', size: 100000, make: (r, n) => strung(r, range(-1, n - 1)), breaks: 'A function that calls itself from part to part. Here that would be 100,000 calls deep.', catches: ['Counts the rods as well'] },
    { name: 'Largest size, a bush at the bottom', size: 100000, make: (r, n) => strung(r, range(-1, n - 1).map((p) => Math.min(p, n >> 1))), want({ threads }) { const on = Array(threads.length + 1).fill(0); for (const [a, b] of threads) { on[a]++; on[b]++ } const ends = on.map((k, v) => v > 0 && k === 1), all = ends.filter(Boolean).length; return ends.map((e) => (e ? 1 : all)) }, breaks: 'Going from every bell up to the ceiling. 50,000 bells all pass the same 50,000 rods.', catches: ['climb-from-every-bell'] },
    { name: 'Largest size, all at the ceiling', size: 100000, make: (r, n) => strung(r, range(-1, n - 1).map((p) => Math.min(p, 0))), breaks: 'Searching through the threads of part 0 again for each bell. There are 99,999 of them.', catches: ['Counts the rods as well'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => strung(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 400), i - 1) : -1))), breaks: 'A wrong order of adding up, somewhere among 100,000 parts.', catches: ['Adds up in the order of the numbers'] },
  ],
  random(r, n = r.int(1, 9)) {
    const near = r.chance(0.5)
    return strung(r, range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)))
  },
  worst: (n) => ({ threads: range(1, n).map((i) => [Math.min(i - 1, n >> 1), i]) }),

  approaches: [
    {
      id: 'climb-from-every-bell',
      name: 'Climb from every bell to the ceiling',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each bell goes through all rods above it. If the mobile is flat, that is little. A string of 50,000 rods with 50,000 bells at the end needs 2.5 billion steps.',
      idea: [
        'First find out what hangs on what. Begin at part 0 and note for each part the one directly above it. Parts on which nothing hangs are the bells.',
        'Now ask from the side of the bells: which parts make this one ring? Itself and every part above it, up to the ceiling. So climb up from each bell and add 1 to every part on the way.',
      ],
      right: 'A bell rings exactly when it is nudged itself or when a part above it is. The climb passes just these parts, each one once, and no other. So in the end each part has got a 1 from every bell it rings.',
      use: 'When the mobile is flat, or when you also want to know which bells ring and not only how many.',
      views: { tree: COUNTS },
      *steps({ threads }) {
        const { n, above, tree, ends } = drawn(threads), count = Array(n).fill(0)
        yield { at: 'begin', say: `Nothing hangs on ${said(ends)}, so ${ends.length === 1 ? 'this is the only bell' : 'these are the bells'}. All numbers are 0 at first.`, vars: {}, tree: tree({ good: ends }, [...count]) }
        for (const bell of ends) {
          const way = []
          for (let v = bell; v >= 0; v = above[v]) { count[v]++; way.push(v) }
          yield { at: 'add', say: way.length === 1 ? `Bell ${bell} hangs on nothing else. It gets a 1.` : `Bell ${bell} rings for itself and for ${said(way.slice(1))}. Each of them gets 1 more.`, vars: { bell }, tree: tree({ good: [bell], now: way.slice(1) }, [...count]) }
        }
        yield { at: 'end', say: `All bells have climbed, and each came to part 0 in the end: ${bells(count[0])}.`, vars: {}, tree: tree({ good: ends }, [...count]) }
        return count
      },
      code: {
        python: `
def bells_below(threads):
    links = [[] for _ in range(len(threads) + 1)]
    for a, b in threads:
        links[a].append(b)
        links[b].append(a)
    above = [-1] * len(links)
    order = [0]
    for v in order:
        for w in links[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    count = [0] * len(links)                      #@ begin
    for bell in order:
        if bell > 0 and len(links[bell]) > 1:
            continue
        if bell == 0 and links[0]:
            continue
        v = bell
        while v != -1:
            count[v] += 1                         #@ add
            v = above[v]
    return count                                  #@ end
`,
        js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) {
    links[a].push(b);
    links[b].push(a);
  }
  const above = links.map(() => -1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w === above[v]) continue;
      above[w] = v;
      order.push(w);
    }
  }
  const count = links.map(() => 0);               //@ begin
  for (const bell of order) {
    if (bell > 0 && links[bell].length > 1) continue;
    if (bell === 0 && links[0].length > 0) continue;
    for (let v = bell; v !== -1; v = above[v]) {
      count[v]++;                                 //@ add
    }
  }
  return count;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bellsBelow(int[][] threads) {
    int n = threads.length + 1, end = 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] t : threads) {
      links.get(t[0]).add(t[1]);
      links.get(t[1]).add(t[0]);
    }
    int[] above = new int[n], order = new int[n];
    above[0] = -1;
    for (int i = 0; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == above[v]) continue;
        above[w] = v;
        order[end++] = w;
      }
    }
    int[] count = new int[n];                     //@ begin
    for (int bell : order) {
      if (bell > 0 && links.get(bell).size() > 1) continue;
      if (bell == 0 && links.get(0).size() > 0) continue;
      for (int v = bell; v != -1; v = above[v]) {
        count[v]++;                               //@ add
      }
    }
    return count;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bellsBelow(const vector<vector<int>>& threads) {
  int n = threads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& t : threads) {
    links[t[0]].push_back(t[1]);
    links[t[1]].push_back(t[0]);
  }
  vector<int> above(n, -1), order = {0};
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == above[v]) continue;
      above[w] = v;
      order.push_back(w);
    }
  }
  vector<int> count(n, 0);                        //@ begin
  for (int bell : order) {
    if (bell > 0 && links[bell].size() > 1) continue;
    if (bell == 0 && links[0].size() > 0) continue;
    for (int v = bell; v != -1; v = above[v]) {
      count[v]++;                                 //@ add
    }
  }
  return count;                                   //@ end
}
`,
      },
    },
    {
      id: 'hand-the-numbers-up',
      name: 'Hand the numbers up, lowest parts first',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk down puts the parts in order, one way back hands each number up once. 100,000 parts need about 300,000 small steps.',
      idea: [
        'A bell has the number 1. A rod has what the parts directly on it have together, because every bell below it hangs on exactly one of them. The rod itself adds nothing.',
        'So each part has to be finished before it hands its number up. Write the parts down as you meet them from the ceiling, then a part always stands behind the one it hangs on. Go through this list from the end to the beginning.',
      ],
      right: 'Read backwards, the list comes to all parts hanging on a rod before it comes to the rod. So a number is never handed up too early, and each one is handed up once. Whoever still has 0 when its turn comes has got nothing from below. So nothing hangs there, and it is a bell.',
      use: 'Whenever something has to be known for the branch below each node: how many, how much, the largest, the lowest.',
      views: { tree: COUNTS, order: { type: 'row', label: 'order: as met from the top' } },
      *steps({ threads }) {
        const { n, above, order, tree, kids } = drawn(threads), count = Array(n).fill(0)
        yield { at: 'begin', say: 'Write the parts down from the ceiling on. Each stands behind the one it hangs on. Now go back from the end.', vars: {}, tree: tree({}, [...count]), order: { cells: order } }
        for (let i = n - 1; i >= 0; i--) {
          const v = order[i], bell = count[v] === 0, up = above[v]
          if (bell) count[v] = 1
          if (i) count[up] += count[v]
          const last = i > 0 && !kids[up].some((w) => order.indexOf(w) < i)
          yield {
            at: [...(bell ? ['bell'] : []), ...(i ? ['add'] : [])],
            say: !i ? (bell ? 'Part 0 is alone. Nothing hangs on it, so it is the bell.' : `Part 0 is at the ceiling and hands nothing on. It has ${bells(count[0])}.`) : `${bell ? `Nothing came to ${v} from below, so it is a bell: 1.` : `Rod ${v} is complete with ${count[v]}.`} It hands ${bell ? 'this' : 'the'} ${count[v]} up to ${up}${last ? `, which has all its bells now: ${count[up]}.` : '.'}`,
            vars: { v }, tree: tree({ [bell ? 'good' : 'now']: [v], ...(i ? { pair: [up] } : {}) }, [...count]), order: { cells: order, tone: { now: [i], gone: range(i + 1, n) } },
          }
        }
        yield { at: 'end', say: 'Each thread was used once. The numbers below the parts are the answer.', vars: {}, tree: tree({ good: order.filter((v) => !kids[v].length) }, [...count]), order: { cells: order } }
        return count
      },
      code: {
        python: `
def bells_below(threads):
    links = [[] for _ in range(len(threads) + 1)]
    for a, b in threads:
        links[a].append(b)
        links[b].append(a)
    above = [-1] * len(links)
    order = [0]
    for v in order:
        for w in links[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    count = [0] * len(links)                      #@ begin
    for v in reversed(order):
        if count[v] == 0:
            count[v] = 1                          #@ bell
        if v != 0:
            count[above[v]] += count[v]           #@ add
    return count                                  #@ end
`,
        js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) {
    links[a].push(b);
    links[b].push(a);
  }
  const above = links.map(() => -1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w === above[v]) continue;
      above[w] = v;
      order.push(w);
    }
  }
  const count = links.map(() => 0);               //@ begin
  for (let i = order.length - 1; i >= 0; i--) {
    const v = order[i];
    if (count[v] === 0) count[v] = 1;             //@ bell
    if (v !== 0) count[above[v]] += count[v];     //@ add
  }
  return count;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bellsBelow(int[][] threads) {
    int n = threads.length + 1, end = 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] t : threads) {
      links.get(t[0]).add(t[1]);
      links.get(t[1]).add(t[0]);
    }
    int[] above = new int[n], order = new int[n];
    above[0] = -1;
    for (int i = 0; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == above[v]) continue;
        above[w] = v;
        order[end++] = w;
      }
    }
    int[] count = new int[n];                     //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int v = order[i];
      if (count[v] == 0) count[v] = 1;            //@ bell
      if (v != 0) count[above[v]] += count[v];    //@ add
    }
    return count;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bellsBelow(const vector<vector<int>>& threads) {
  int n = threads.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& t : threads) {
    links[t[0]].push_back(t[1]);
    links[t[1]].push_back(t[0]);
  }
  vector<int> above(n, -1), order = {0};
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == above[v]) continue;
      above[w] = v;
      order.push_back(w);
    }
  }
  vector<int> count(n, 0);                        //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int v = order[i];
    if (count[v] == 0) count[v] = 1;              //@ bell
    if (v != 0) count[above[v]] += count[v];      //@ add
  }
  return count;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes every part with one thread for a bell',
      js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) { links[a].push(b); links[b].push(a); }
  const above = links.map(() => -1), order = [0];
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  const count = links.map((l) => (l.length === 1 ? 1 : 0));
  for (const v of order.slice(1).reverse()) count[above[v]] += count[v];
  return count;
}
`,
    },
    {
      name: 'Counts the rods as well',
      js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) { links[a].push(b); links[b].push(a); }
  const above = links.map(() => -1), order = [0];
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  const count = links.map(() => 1);
  for (const v of order.slice(1).reverse()) count[above[v]] += count[v];
  return count;
}
`,
    },
    {
      name: 'Takes the first of each pair for the upper part',
      js: `
function bellsBelow(threads) {
  const kids = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) kids[a].push(b);
  return kids.map((_, top) => {
    const order = [top];
    let count = 0;
    for (const v of order) { order.push(...kids[v]); if (!kids[v].length) count++; }
    return count;
  });
}
`,
    },
    {
      name: 'Adds up in the order of the numbers',
      js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) { links[a].push(b); links[b].push(a); }
  const above = links.map(() => -1), order = [0];
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  const count = links.map((l, v) => (l.length - (v ? 1 : 0) === 0 ? 1 : 0));
  for (let v = links.length - 1; v > 0; v--) count[above[v]] += count[v];
  return count;
}
`,
    },
    {
      name: 'Counts only bells that hang there directly',
      js: `
function bellsBelow(threads) {
  const links = Array.from({ length: threads.length + 1 }, () => []);
  for (const [a, b] of threads) { links[a].push(b); links[b].push(a); }
  const above = links.map(() => -1), order = [0];
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  const bell = links.map((l, v) => l.length - (v ? 1 : 0) === 0);
  return links.map((l, v) => (bell[v] ? 1 : l.filter((w) => w !== above[v] && bell[w]).length));
}
`,
    },
  ],
  mistakes: [
    { title: 'One thread means bell', text: 'That is true for every part but the one at the ceiling. Part 0 often has a single thread, and something hangs on it. So do not count threads there, ask whether anything came from below.', wrong: 'Takes every part with one thread for a bell', shows: { threads: [[0, 2], [2, 1]] } },
    { title: 'Adding 1 for the rod too', text: 'This habit comes from counting all nodes of a branch. Here a rod only adds up what it gets. Only a bell begins with 1.', wrong: 'Counts the rods as well', shows: { threads: [[2, 1], [0, 2], [3, 2]] } },
    { title: 'Trusting the numbers of the parts', text: 'A loop from the last number down to 1 works only if each part hangs on one with a smaller number. Nobody promises that here. Use the order in which the walk from the ceiling met them.', wrong: 'Adds up in the order of the numbers', shows: { threads: [[3, 0], [3, 2], [1, 2]] } },
    { title: 'Calling a function for each part', text: 'It is short and right, and it ends with an error on a string of 100,000 parts. Python allows about 1,000 calls inside one another. A list with the order does the same work without any.' },
  ],
  questions: [
    { q: 'How do you find out which end of a thread hangs lower?', a: 'By walking from part 0. Whatever you reach over a thread hangs on the part you come from. The one you came from is the only neighbour that is not below.' },
    { q: 'Does the walk have to go level by level?', a: 'No. Any order is fine in which a part comes after the one it hangs on. A walk that goes deep first and uses a stack has this property too.' },
    { q: 'How would you count the rods instead?', a: 'Begin with 0 at the bells and with 1 at every rod, and add up in the same way. Or take the number of all parts in the branch and subtract the bells.' },
    { q: 'What if you want to know which bells ring, not how many?', a: 'Number the bells in the order of a walk that goes deep first. Then the bells below any part stand side by side, and two numbers are enough for each part: its first and its last bell.' },
  ],
  related: ['size-of-every-subtree', 'k-ways-from-the-top-that-collect-the-most', 'cut-a-tree-into-even-groups'],
}
