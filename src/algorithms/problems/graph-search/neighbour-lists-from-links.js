const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const key = (a, b) => `${Math.min(a, b)} ${Math.max(a, b)}`
const table = (lists) => lists.map((l, i) => [i, l.join(', ') || '–'])
const rising = (xs) => [...xs].sort((a, b) => a - b)

export default {
  rank: 136,
  title: 'Neighbour lists from links',
  known: ['adjacency list', 'adjacency matrix'],
  also: ['graph representation', 'edge list to adjacency list', 'build a graph'],
  level: 'easy',
  tags: ['graph', 'sorting'],
  topics: ['graphs'],
  about: 'Garden plots share fences, and the fences come as a mixed-up list. Write down for each plot who its neighbours are.',

  task: [
    'A garden colony has `n` plots, numbered from 0 to `n - 1`. The list `fences` holds pairs such as `[3, 1]`: plots 3 and 1 have a fence in common, so they are neighbours. Each pair stands in the list once at most, and either of the two may be named first.',
    'Return a list with `n` entries. Entry `i` is the list of all neighbours of plot `i`, from the smallest number to the largest. A plot without neighbours gets an empty list.',
  ],
  call: {
    name: 'neighbourLists',
    takes: {
      n: { type: 'int', label: 'Plots', min: 1, max: 20000, most: 12 },
      fences: { type: 'int[][]', label: 'Fences', min: 0, max: 19999, least: 0, upTo: 20000, most: 9 },
    },
    gives: 'int[][]',
    valid({ n, fences }) {
      if (fences.some((f) => f.length !== 2)) return 'Each fence needs two plots, such as [0, 3].'
      const far = fences.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no plot ${far}. With ${n} plots the last one is ${n - 1}.`
      const same = fences.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a plot is no neighbour of itself.`
      const seen = new Set()
      for (const [a, b] of fences) { if (seen.has(key(a, b))) return `The fence between ${a} and ${b} is named twice.`; seen.add(key(a, b)) }
    },
  },
  examples: [
    { in: { n: 6, fences: [[3, 1], [0, 3], [5, 3], [1, 0], [4, 1], [3, 4]] }, out: [[1, 3], [0, 3, 4], [], [0, 1, 4, 5], [1, 3], [3]], why: 'Plot 3 stands in four of the fences, next to 1, 0, 5 and 4. Plot 2 stands in none, but still has its entry.' },
    { in: { n: 3, fences: [[2, 0]] }, out: [[2], [], [0]], why: 'One fence gives two entries: 2 is a neighbour of 0, and 0 is one of 2.' },
  ],
  limits: [
    { is: '1 to 20,000 plots', so: 'A table with a cell for every pair of plots would have 400 million cells.' },
    { is: '0 to 20,000 fences', so: 'The answer has two entries for each fence, so it stays small. Work that grows with the answer is what you want.' },
    { is: 'One plot can have all others as neighbours', met: ({ n, fences }) => { const count = Array(n).fill(0); for (const f of fences) for (const x of f) count[x]++; return n > 2 && Math.max(...count.slice(0, 9)) === n - 1 } },
  ],
  hints: [
    'What does a single fence tell you, and about how many plots?',
    'Begin with an empty list for each plot. How many times do you have to go through the fences to fill all of them?',
    'Can the lists come out sorted without sorting? Think about what happens if the plots enter themselves with their neighbours, one after the other, beginning with 0.',
  ],
  asks: {
    views: { garden: { type: 'graph', label: 'a line is a fence in common' }, lists: { type: 'map', label: 'neighbours of each plot' } },
    *steps({ n, fences }) {
      const want = nodesOf(n).map((i) => rising(fences.filter((f) => f.includes(i)).map(([a, b]) => (a === i ? b : a))))
      const draw = (say, known, tone = {}, paths = {}) => ({ say, garden: { nodes: nodesOf(n), edges: fences, tone, paths }, lists: { pairs: table(want.map((l, i) => (known.includes(i) ? l : []))), tone: { ...(tone.now && { now: tone.now }), ...(tone.good && { good: tone.good }) } } })
      yield draw('Six plots and six fences. Asked for is the list of neighbours of each plot.', [])
      yield draw('Plot 3 has a fence with 0, 1, 4 and 5. In its list they stand from small to large.', [3], { now: [3], pair: [0, 1, 4, 5] }, { now: [[3, 1], [0, 3], [5, 3], [3, 4]] })
      yield draw('The fence between 3 and 5 counts for both sides: 3 stands in the list of 5 too.', [3, 5], { now: [5], pair: [3] }, { now: [[5, 3]] })
      yield draw('Plot 2 has no fence with anybody. Its list is empty, but it must not be missing.', [3, 5], { now: [2] })
      yield draw('This is the whole answer, one list for each plot.', nodesOf(n), { good: nodesOf(n) })
    },
  },
  cases: [
    { name: 'One plot', in: { n: 1, fences: [] } },
    { name: 'No fences at all', in: { n: 4, fences: [] } },
    { name: 'Two neighbours', in: { n: 2, fences: [[1, 0]] } },
    { name: 'Numbers with two digits', in: { n: 12, fences: [[11, 2], [10, 11], [11, 1], [9, 11]] } },
    { name: 'One plot in the middle of all', in: { n: 7, fences: [[3, 6], [0, 3], [3, 4], [2, 3], [3, 5], [1, 3]] } },
    { name: 'Everybody next to everybody', in: { n: 4, fences: [[3, 2], [3, 1], [3, 0], [2, 1], [2, 0], [1, 0]] } },
    { name: 'The last plot has no neighbour', in: { n: 5, fences: [[2, 1], [1, 0], [3, 1]] } },
    { name: 'A row of ten and two', in: { n: 12, fences: [[0, 10], [0, 9], [0, 2], [11, 0], [10, 2]] } },
  ],
  large: [2000, 20000],
  random(r, size) {
    const n = size ?? r.int(2, 12), most = size ?? r.int(1, Math.min(9, (n * (n - 1)) / 2)), pairs = new Map()
    while (pairs.size < most) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b) pairs.set(key(a, b), [a, b]) }
    return { n, fences: [...pairs.values()] }
  },
  worst: (n) => ({ n, fences: nodesOf(n - 1).map((i) => (i % 2 ? [n - 1 - i, 0] : [0, n - 1 - i])) }),

  approaches: [
    {
      id: 'all-fences-for-each-plot',
      name: 'Go through all fences for each plot',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'With m fences: for each of the n plots the whole list is read. The sorting of the lists hardly counts next to that. No memory is needed apart from the answer.',
      idea: [
        'Fill one list after the other. For plot `i`, read all fences and look whether `i` stands on one of the two sides. If so, the other side is a neighbour.',
        'Sort what you have found, and go on with the next plot.',
      ],
      right: 'Two plots are neighbours exactly when a fence names both of them. For each plot no fence is left out, so no neighbour is missing, and nobody else gets into the list.',
      use: 'If you need the neighbours of one single plot, once. For all of them you read the same list over and over.',
      views: { garden: { type: 'graph', label: 'plots and fences' }, lists: { type: 'map', label: 'neighbours of each plot' } },
      *steps({ n, fences }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n)
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, garden: { nodes, edges: fences, tone, paths }, lists: { pairs: table(near), tone: { now: tone.now ?? [], good: tone.good ?? [] } } })
        yield draw('begin', `${n === 1 ? 'One plot, and its list is empty' : `${n} plots, and every list is empty`} at first.`)
        for (const plot of nodes) {
          const mine = fences.filter((f) => f.includes(plot))
          for (const [a, b] of mine) near[plot].push(a === plot ? b : a)
          const found = near[plot]
          const after = rising(found), sorted = found.join() === after.join()
          yield draw(mine.length ? ['read', 'name'] : 'read', `Plot ${plot}: read all fences. ${mine.length ? `${mine.length === 1 ? 'One of them names' : `${mine.length} of them name`} ${plot}, next to ${list(found)}.` : 'None of them names it, so the list stays empty.'}`, { now: [plot], pair: found }, { now: mine })
          near[plot] = after
          if (!sorted) yield draw('sort', `Sort this list: ${list(after)}.`, { now: [plot], pair: after }, { now: mine })
        }
        yield draw('end', 'All lists are finished.', { good: nodes })
        return near
      },
      code: {
        python: `
def neighbour_lists(n, fences):
    result = []                                #@ begin
    for plot in range(n):
        near = []                              #@ read
        for a, b in fences:                    #@ read
            if a == plot:                      #@ read
                near.append(b)                 #@ name
            elif b == plot:                    #@ read
                near.append(a)                 #@ name
        near.sort()                            #@ sort
        result.append(near)
    return result                              #@ end
`,
        js: `
function neighbourLists(n, fences) {
  const result = [];                           //@ begin
  for (let plot = 0; plot < n; plot++) {
    const near = [];                           //@ read
    for (const [a, b] of fences) {             //@ read
      if (a === plot) near.push(b);            //@ read name
      else if (b === plot) near.push(a);       //@ read name
    }
    near.sort((x, y) => x - y);                //@ sort
    result.push(near);
  }
  return result;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> neighbourLists(int n, int[][] fences) {
    List<List<Integer>> result = new ArrayList<>();   //@ begin
    for (int plot = 0; plot < n; plot++) {
      List<Integer> near = new ArrayList<>();  //@ read
      for (int[] fence : fences) {             //@ read
        if (fence[0] == plot) near.add(fence[1]);   //@ read name
        else if (fence[1] == plot) near.add(fence[0]);   //@ read name
      }
      Collections.sort(near);                  //@ sort
      result.add(near);
    }
    return result;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> neighbourLists(int n, const vector<vector<int>>& fences) {
  vector<vector<int>> result;                  //@ begin
  for (int plot = 0; plot < n; plot++) {
    vector<int> near;                          //@ read
    for (const auto& fence : fences) {         //@ read
      if (fence[0] == plot) near.push_back(fence[1]);   //@ read name
      else if (fence[1] == plot) near.push_back(fence[0]);   //@ read name
    }
    sort(near.begin(), near.end());            //@ sort
    result.push_back(near);
  }
  return result;                               //@ end
}
`,
      },
    },
    {
      id: 'both-sides-then-sort',
      name: 'Enter each fence on both sides, then sort',
      time: 'O(n + m log m)', space: 'O(1)',
      cost: 'One pass over the m fences makes 2 · m entries in total. Sorting costs the most if they all stand in one list. Everything is done in the answer itself.',
      idea: [
        'Put down an empty list for every plot before you begin. Then read the fences once. A fence between `a` and `b` tells you two things, so make two entries: `b` into the list of `a`, and `a` into the list of `b`.',
        'The lists are now complete but in the order of the fences. Sort each of them.',
      ],
      right: 'Each fence is entered on both of its sides, so every plot gets each of its neighbours exactly once. The sorting changes only the order. And since all lists were there from the beginning, a plot without a fence has one too.',
      use: 'The standard way to begin almost any problem on graphs. Mostly you can leave out the sorting, because the order of the neighbours rarely matters.',
      views: { garden: { type: 'graph', label: 'plots and fences' }, lists: { type: 'map', label: 'neighbours of each plot' } },
      *steps({ n, fences }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n), used = []
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, garden: { nodes, edges: fences, tone, paths: { kept: used, ...paths } }, lists: { pairs: table(near), tone: { now: tone.now ?? [], good: tone.good ?? [] } } })
        yield draw('begin', 'Give each plot an empty list, even if it may stay empty.')
        for (const [a, b] of fences) {
          near[a].push(b)
          near[b].push(a)
          yield draw('enter', `Fence ${a}–${b}: write ${b} into the list of ${a}, and ${a} into the list of ${b}.`, { now: [a, b] }, { now: [[a, b]] })
          used.push([a, b])
        }
        for (const plot of nodes) {
          const after = rising(near[plot])
          if (after.join() === near[plot].join()) continue
          const from = near[plot].join(', ')
          near[plot] = after
          yield draw('sort', `Sort the list of ${plot}: ${from} becomes ${after.join(', ')}.`, { now: [plot] })
        }
        yield draw('end', 'Every list is in order now. Lists that were in order before stay as they are.', { good: nodes })
        return near
      },
      code: {
        python: `
def neighbour_lists(n, fences):
    near = [[] for _ in range(n)]              #@ begin
    for a, b in fences:                        #@ enter
        near[a].append(b)                      #@ enter
        near[b].append(a)                      #@ enter

    for plots in near:                         #@ sort
        plots.sort()                           #@ sort
    return near                                #@ end
`,
        js: `
function neighbourLists(n, fences) {
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of fences) {               //@ enter
    near[a].push(b);                           //@ enter
    near[b].push(a);                           //@ enter
  }

  for (const plots of near) {                  //@ sort
    plots.sort((x, y) => x - y);               //@ sort
  }
  return near;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> neighbourLists(int n, int[][] fences) {
    List<List<Integer>> near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
    for (int[] fence : fences) {               //@ enter
      near.get(fence[0]).add(fence[1]);        //@ enter
      near.get(fence[1]).add(fence[0]);        //@ enter
    }

    for (List<Integer> plots : near) {         //@ sort
      Collections.sort(plots);                 //@ sort
    }
    return near;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> neighbourLists(int n, const vector<vector<int>>& fences) {
  vector<vector<int>> near(n);                 //@ begin
  for (const auto& fence : fences) {           //@ enter
    near[fence[0]].push_back(fence[1]);        //@ enter
    near[fence[1]].push_back(fence[0]);        //@ enter
  }

  for (auto& plots : near) {                   //@ sort
    sort(plots.begin(), plots.end());          //@ sort
  }
  return near;                                 //@ end
}
`,
      },
    },
    {
      id: 'plots-enter-themselves-in-turn',
      name: 'Let the plots enter themselves in turn',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the m fences makes two entries in the first lists and two in the second. Nothing is sorted. The first lists are the extra memory.',
      idea: [
        'First collect the neighbours of each plot in any order, just as they come. These lists are only a help.',
        'Then put down a second set of empty lists. Go through the plots from 0 upwards. Each plot looks up its neighbours and writes its own number at the end of their new lists.',
        'As plot 0 writes first, then 1, then 2 and so on, the numbers in every new list come in rising order.',
      ],
      right: 'If `b` is a neighbour of `a`, then `a` is one of `b`. So when it is the turn of `b`, it finds `a` in its first list and writes itself into the new list of `a`. Every neighbour gets in this way, exactly once, and a smaller one always before a larger one.',
      use: 'With very many entries, or if you want to see how a fixed order replaces sorting. The same thought makes radix sort work.',
      views: { garden: { type: 'graph', label: 'plots and fences' }, first: { type: 'map', label: 'first lists, in any order' }, lists: { type: 'map', label: 'new lists' } },
      *steps({ n, fences }) {
        const any = nodesOf(n).map(() => []), near = nodesOf(n).map(() => []), nodes = nodesOf(n)
        const draw = (at, say, tone = {}, a = {}, b = {}, paths = {}) => ({ at, say, garden: { nodes, edges: fences, tone, paths }, first: { pairs: table(any), tone: a }, lists: { pairs: table(near), tone: b } })
        yield draw('begin', 'Two sets of empty lists. The first may be out of order, the second will be the answer.')
        for (const [a, b] of fences) {
          any[a].push(b)
          any[b].push(a)
          yield draw('enter', `Fence ${a}–${b}: enter it on both sides of the first lists.`, { now: [a, b] }, { now: [a, b] }, {}, { now: [[a, b]] })
        }
        for (const plot of nodes) {
          for (const other of any[plot]) near[other].push(plot)
          yield draw(any[plot].length ? ['write', 'add'] : 'write', any[plot].length ? `Plot ${plot} has the ${any[plot].length === 1 ? 'neighbour' : 'neighbours'} ${list(any[plot])}. Write ${plot} at the end of ${any[plot].length === 1 ? 'its new list' : 'their new lists'}.` : `Plot ${plot} has no neighbours, so there is nothing to write.`, { now: [plot], pair: any[plot] }, { now: [plot] }, { pair: any[plot] }, { now: any[plot].map((x) => [plot, x]) })
        }
        yield draw('end', 'All plots have written themselves down. Every new list is in rising order.', { good: nodes }, {}, { good: nodes })
        return near
      },
      code: {
        python: `
def neighbour_lists(n, fences):
    any_order = [[] for _ in range(n)]         #@ begin
    near = [[] for _ in range(n)]              #@ begin
    for a, b in fences:                        #@ enter
        any_order[a].append(b)                 #@ enter
        any_order[b].append(a)                 #@ enter

    for plot in range(n):                      #@ write
        for other in any_order[plot]:          #@ write
            near[other].append(plot)           #@ add
    return near                                #@ end
`,
        js: `
function neighbourLists(n, fences) {
  const anyOrder = Array.from({ length: n }, () => []);   //@ begin
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of fences) {               //@ enter
    anyOrder[a].push(b);                       //@ enter
    anyOrder[b].push(a);                       //@ enter
  }

  for (let plot = 0; plot < n; plot++) {       //@ write
    for (const other of anyOrder[plot]) near[other].push(plot);   //@ write add
  }
  return near;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> neighbourLists(int n, int[][] fences) {
    List<List<Integer>> anyOrder = new ArrayList<>(), near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) {              //@ begin
      anyOrder.add(new ArrayList<>());         //@ begin
      near.add(new ArrayList<>());             //@ begin
    }
    for (int[] fence : fences) {               //@ enter
      anyOrder.get(fence[0]).add(fence[1]);    //@ enter
      anyOrder.get(fence[1]).add(fence[0]);    //@ enter
    }

    for (int plot = 0; plot < n; plot++) {     //@ write
      for (int other : anyOrder.get(plot)) near.get(other).add(plot);   //@ write add
    }
    return near;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> neighbourLists(int n, const vector<vector<int>>& fences) {
  vector<vector<int>> anyOrder(n), near(n);    //@ begin
  for (const auto& fence : fences) {           //@ enter
    anyOrder[fence[0]].push_back(fence[1]);    //@ enter
    anyOrder[fence[1]].push_back(fence[0]);    //@ enter
  }

  for (int plot = 0; plot < n; plot++) {       //@ write
    for (int other : anyOrder[plot]) near[other].push_back(plot);   //@ write add
  }
  return near;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Enters each fence on one side only',
      js: `
function neighbourLists(n, fences) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of fences) near[a].push(b);
  return near.map((plots) => plots.sort((x, y) => x - y));
}
`,
    },
    {
      name: 'Leaves the order of the fences',
      js: `
function neighbourLists(n, fences) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of fences) { near[a].push(b); near[b].push(a); }
  return near;
}
`,
    },
    {
      name: 'Makes lists only for plots that have a fence',
      js: `
function neighbourLists(n, fences) {
  const near = new Map();
  for (const [a, b] of fences) for (const [x, y] of [[a, b], [b, a]]) near.set(x, [...(near.get(x) ?? []), y]);
  return [...near.keys()].sort((x, y) => x - y).map((plot) => near.get(plot).sort((x, y) => x - y));
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function neighbourLists(n, fences) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of fences) { near[a].push(b); near[b].push(a); }
  return near.map((plots) => plots.sort());
}
`,
    },
  ],
  mistakes: [
    { title: 'Entering a fence on one side only', text: 'The pair `[3, 1]` says as much about 1 as about 3. With one entry instead of two, half of the neighbours are missing, and later searches get stuck for no visible reason.', wrong: 'Enters each fence on one side only', shows: { n: 2, fences: [[0, 1]] } },
    { title: 'Creating a list when the first neighbour comes', text: 'Then a plot without neighbours has no entry, and all later ones move up by one place. Create the `n` lists first.', wrong: 'Makes lists only for plots that have a fence', shows: { n: 3, fences: [[0, 2]] } },
    { title: 'Using sort() in JavaScript without a rule', text: 'Without a comparison it sorts numbers as text, and then 10 comes before 9. With up to ten plots nobody notices. Write `sort((x, y) => x - y)`.', wrong: 'Sorts the numbers as if they were words', shows: { n: 11, fences: [[0, 9], [0, 10]] } },
    { title: 'One and the same list for everybody', text: 'In Python `[[]] * n` and in JavaScript `Array(n).fill([])` put the same list into all `n` places. What you enter for one plot then appears for all of them. Create a new list for each.' },
    { title: 'Overlooking that an order is asked for', text: 'The fences come in any order, so the lists do too. Sort them at the end, or fill them in rising order from the start.', wrong: 'Leaves the order of the fences', shows: { n: 3, fences: [[0, 2], [0, 1]] } },
  ],
  questions: [
    { q: 'Why not a table with a row and a column for each plot?', a: 'That is the adjacency matrix. It tells at once whether two plots are neighbours, but it needs n² cells, however few fences there are, and to list the neighbours you go through a whole row. It pays off when almost everybody is next to everybody.' },
    { q: 'What if each link has a length or a price?', a: 'Then store pairs: into the list of `a` goes `b` together with the number. Where the lists are sorted, compare the pairs by their plot, in JavaScript with `(x, y) => x[0] - y[0]`. Then Dijkstra can begin right away.' },
    { q: 'What changes with arrows instead of fences?', a: 'An arrow from `a` to `b` is entered in the list of `a` only. In the third solution enter it in the first list of `b` instead, because the second pass turns it round. If you also need to know who points at a plot, build a second set of lists with all arrows turned round.' },
    { q: 'How do I check quickly whether two plots are neighbours?', a: 'With sorted lists by halving, in about log n steps. Or keep a set for each plot instead of a list, then one lookup is enough. For most searches you never ask this question.' },
    { q: 'Can the lists be stored more tightly?', a: 'Yes. Put all of them into one long array, one behind the other, and note for each plot where its part begins. This is known as compressed sparse row, and large graphs are nearly always stored like this.' },
  ],
  related: ['walk-a-graph-in-rings', 'walk-a-graph-to-the-end-first', 'count-connected-groups', 'shortest-path-in-a-weighted-graph'],
}
