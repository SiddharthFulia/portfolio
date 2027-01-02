const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const animals = (d, c) => (d + c === 0 ? 'no animal' : [d ? `${d} ${d === 1 ? 'dog' : 'dogs'}` : '', c ? `${c} ${c === 1 ? 'cat' : 'cats'}` : ''].filter(Boolean).join(' and '))
// The campsite as it hangs from tent 0
function site(paths) {
  const n = paths.length + 1, links = range(0, n).map(() => []), above = Array(n).fill(-1), order = [0], met = Array(n).fill(false), kids = range(0, n).map(() => [])
  for (const [a, b] of paths) { links[a]?.push(b); links[b]?.push(a) }
  met[0] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; above[w] = v; kids[v].push(w); order.push(w) }
  const side = (a, b) => { const part = [a], from = [b]; for (let i = 0; i < part.length; i++) for (const w of links[part[i]]) if (w !== from[i]) { part.push(w); from.push(part[i]) } return part }
  return { n, above, order, side, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
// Paths from the tent before each one, with new names for all tents and the two ends of a path in any order
function pitched(r, before, pet) {
  const n = before.length, names = r.shuffle(range(0, n)), pets = Array(n)
  for (let i = 0; i < n; i++) pets[names[i]] = pet(i)
  return { paths: r.shuffle(range(1, n).map((i) => (r.chance(0.5) ? [names[i], names[before[i]]] : [names[before[i]], names[i]]))), pets }
}
const betweenAll = ({ pets }) => pets.filter((p) => p === 0).length + 1
const noted = (pets) => pets.map((p) => ['', 'dog', 'cat'][p])
const CAMP = { type: 'tree', label: 'the campsite with its animals' }

export default {
  rank: 14017,
  title: 'Groups of equal colour after cutting one line',
  also: ['count edges whose removal separates two colours', 'cut a tree so that no component has both red and blue', 'nice edges in a coloured tree'],
  level: 'medium',
  sections: ['hashing'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'counting', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Dogs and cats on one campsite, and a single path may be closed. Which ones would keep the animals apart?',

  task: [
    'A campsite has tents, numbered from 0. Each pair `[a, b]` in `paths` is a path between two tents. You can walk from every tent to every other one, and there is only one way to do it. So there is always one tent more than there are paths.',
    'In `pets[i]` you find who lives in tent `i`: 1 is a dog, 2 is a cat, and 0 means that there is no animal.',
    'You may close exactly one path. Then the campsite falls into two parts. The path is a good choice if no part has both a dog and a cat in it. Return how many of the paths are a good choice.',
  ],
  call: {
    name: 'goodPaths',
    takes: {
      paths: { type: 'int[][]', label: 'Paths between tents', min: 0, max: 199999, least: 1, upTo: 199999, most: 8 },
      pets: { type: 'int[]', label: 'Who lives in the tent', min: 0, max: 2, least: 2, upTo: 200000, most: 9 },
    },
    gives: 'int',
    valid({ paths, pets }) {
      const n = paths.length + 1
      if (paths.some((p) => p.length !== 2)) return 'Each path joins two tents.'
      if (paths.some((p) => p.some((v) => v >= n))) return `With ${n - 1} ${n === 2 ? 'path' : 'paths'} the last tent is number ${n - 1}.`
      if (pets.length !== n) return `There are ${n} tents, so ${n} entries for the animals are needed.`
      return site(paths).order.length < n ? 'The paths form a ring somewhere, or a tent cannot be reached.' : undefined
    },
  },
  examples: [
    { in: { paths: [[4, 0], [0, 5], [1, 0], [2, 1], [2, 6], [3, 2], [1, 7]], pets: [0, 0, 0, 2, 1, 1, 2, 0] }, out: 2, why: 'The dogs live in 4 and 5, the cats in 3 and 6. Between 0 and 1 or between 1 and 2 all dogs are on one side and all cats on the other. If you close the path to 4, one dog is alone, but the other one is still with the cats.' },
    { in: { paths: [[0, 1], [2, 1], [3, 2]], pets: [1, 2, 1, 2] }, out: 0, why: 'Dog, cat, dog and cat live in a row. Whichever path you close, at least one part still has both animals.' },
    { in: { paths: [[1, 0], [0, 2], [3, 0]], pets: [1, 0, 0, 1] }, out: 3, why: 'There is no cat at all. So no part can have both animals, and every path is a good choice.' },
  ],
  limits: [
    { is: '1 to 199,999 paths', so: 'Walking through a part anew for each path takes up to 20 billion steps, for example if all tents stand in one row.' },
  ],
  hints: [
    'After you have closed a path, what do you have to know about each of the two parts?',
    'If you know how many dogs and cats there are in one part and in the whole campsite, do you have to look at the other part?',
    'Hang the campsite on tent 0. Then each path has exactly one part below it. How do you get the two numbers for all of these parts in one go?',
  ],
  asks: {
    views: { tree: CAMP },
    *steps({ paths, pets }) {
      const { tree, side, n } = site(paths), cut = (a, b) => { const part = side(a, b); return { good: part, pair: range(0, n).filter((v) => !part.includes(v)) } }
      yield { say: 'Eight tents and seven paths. Two tents have a dog, two have a cat, four have no animal.', tree: tree({}, noted(pets)) }
      yield { say: 'Close the path between 0 and 1: dogs on one side, cats on the other. A good choice.', tree: tree(cut(0, 1), noted(pets)) }
      yield { say: 'Close the one between 1 and 2: the same again. Tents without an animal may be on either side.', tree: tree(cut(2, 1), noted(pets)) }
      yield { say: 'Close the one between 0 and 4: a dog by itself, but the other dog is with the cats. Not good.', tree: tree({ ...cut(4, 0), bad: [5, 3, 6], pair: [0, 1, 2, 7] }, noted(pets)) }
      yield { say: 'All other paths leave a dog with a cat as well. Return 2.', tree: tree({}, noted(pets)) }
    },
  },
  hidden: [
    { name: 'Two tents', in: { paths: [[1, 0]], pets: [2, 1] }, breaks: 'Looking for a path with an animal on neither end. Here the only path is the good one.' },
    { name: 'Only dogs', in: { paths: [[0, 1], [1, 2], [2, 3]], pets: [1, 1, 0, 1] }, breaks: 'Asking for all dogs on one side and all cats on the other. Without cats the dogs may be on both sides.', catches: ['Wants all dogs on one side'] },
    { name: 'No animal at all', in: { paths: [[0, 1], [0, 2]], pets: [0, 0, 0] }, breaks: 'Returning 0 because there is nothing to keep apart. Nobody is with the wrong animal, so both paths are good.' },
    { name: 'The rest is mixed', in: { paths: [[0, 1], [1, 2], [2, 3]], pets: [1, 2, 0, 2] }, breaks: 'Looking at one part only. Tent 3 by itself is fine, but in the other part a dog and a cat are left.', catches: ['Looks only at the part below'] },
    { name: 'Empty tents on the way', in: { paths: [[0, 1], [1, 2], [2, 3]], pets: [2, 0, 0, 1] }, breaks: 'Taking empty tents for a third kind of animal. They may be in any part, so all three paths are good.', catches: ['Counts empty tents as a third kind'] },
    { name: 'The far end first', in: { paths: [[2, 0], [1, 2], [3, 1]], pets: [1, 2, 0, 2] }, breaks: 'Believing that the first tent of each pair is the one nearer to tent 0.', catches: ['Takes the first of each pair for the upper one'] },
    { name: 'Three hundred in two groups', size: 300, make: (r, n) => pitched(r, range(0, n).map((i) => (i ? (i < n >> 1 ? r.int(0, i - 1) : r.int(Math.max((n >> 1) - 1, i - 9), i - 1)) : -1)), (i) => (i < n >> 1 ? r.int(0, 1) : i < (n >> 1) + 20 ? 0 : 2 * r.int(0, 1))), breaks: 'A path that is good in the middle, or one that is not at the edge. The groups have empty tents between them.', catches: ['Looks only at the part below', 'Counts empty tents as a third kind'] },
    { name: 'Largest size, all in one row', size: 200000, make: (r, n) => pitched(r, range(-1, n - 1), (i) => (i < Math.floor(n / 3) ? 1 : i < Math.floor((2 * n) / 3) ? 0 : 2)), want: betweenAll, breaks: 'Walking through a part again for each path. Or a function that calls itself from tent to tent, 200,000 calls deep.', catches: ['close-and-walk', 'Looks only at the part below'] },
    { name: 'Largest size, a row with a bush', size: 200000, make: (r, n) => pitched(r, range(-1, n - 1).map((p) => Math.min(p, n >> 1)), (i) => (i < n >> 2 ? 1 : i <= n >> 1 ? 0 : 2)), want: ({ pets }) => pets.filter((p) => p === 0).length, breaks: 'Walking through the long row again for each of the 100,000 tents at its end.', catches: ['close-and-walk', 'Looks only at the part below'] },
    { name: 'Largest size, all around one', size: 200000, make: (r, n) => pitched(r, range(-1, n - 1).map((p) => Math.min(p, 0)), (i) => (i === 1 ? 1 : i === 2 ? 2 : 0)), want: () => 2, breaks: 'Searching for the two animals again and again. Only the paths of the one dog and the one cat are good.', catches: ['close-and-walk'] },
    { name: 'Largest size, only cats', size: 200000, make: (r, n) => pitched(r, range(0, n).map((i) => (i ? r.int(Math.max(0, i - 400), i - 1) : -1)), () => 2 * r.int(0, 1)), want: ({ paths }) => paths.length, breaks: 'Asking for all cats in one part. There is no dog, so every path is a good choice.', catches: ['close-and-walk', 'Wants all dogs on one side'] },
  ],
  random(r, n = r.int(2, 9)) {
    const near = r.chance(0.5), before = range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)), half = r.int(0, n)
    return pitched(r, before, r.chance(0.7) ? (i) => r.pick([0, i < half ? 1 : 2]) : () => r.int(0, 2))
  },
  worst: (n) => ({ paths: range(1, n).map((i) => [i, i - 1]), pets: range(0, n).map((i) => (i < n >> 1 ? 1 : 2)) }),

  approaches: [
    {
      id: 'close-and-walk',
      name: 'Close each path and walk through one part',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each path one part is walked through, and that can be nearly the whole campsite. With 200,000 tents in a row it makes about 20 billion steps.',
      idea: [
        'Count all dogs and all cats once. Then try the paths one by one.',
        'Close a path and walk through everything that can still be reached from one of its ends. Count the dogs and the cats there. What is not in this part is in the other one, so subtract to get its numbers.',
        'The path is good if each of the two parts has no dogs or no cats.',
      ],
      right: 'There is only one way between two tents, so closing a path makes exactly two parts, and the walk finds all tents of one of them. The condition is checked just as it stands in the task.',
      use: 'For a few hundred tents, or if you only want to know it for a single path.',
      views: { tree: CAMP },
      *steps({ paths, pets }) {
        const { n, side, tree } = site(paths), D = pets.filter((p) => p === 1).length, C = pets.filter((p) => p === 2).length
        let good = 0
        yield { at: 'begin', say: `On the whole campsite there ${D + C === 1 ? 'is' : D + C ? 'are' : 'is'} ${animals(D, C)}.`, vars: { good }, tree: tree({}, noted(pets)) }
        for (const [a, b] of paths) {
          const part = side(a, b), d = part.filter((v) => pets[v] === 1).length, c = part.filter((v) => pets[v] === 2).length, fine = (!d || !c) && (d === D || c === C)
          if (fine) good++
          yield { at: fine ? ['walk', 'good'] : 'walk', say: `Close the path between ${a} and ${b}. On the side of ${a}: ${animals(d, c)}. On the other: ${animals(D - d, C - c)}. ${fine ? 'A good choice' : 'Not good'}.`, vars: { good }, tree: tree({ good: part, pair: range(0, n).filter((v) => !part.includes(v)) }, noted(pets)) }
        }
        yield { at: 'end', say: `All paths have been tried. ${good === 0 ? 'None' : good} of them ${good === 1 ? 'is' : 'are'} good.`, vars: { good }, tree: tree({}, noted(pets)) }
        return good
      },
      code: {
        python: `
def good_paths(paths, pets):
    links = [[] for _ in pets]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    all_dogs, all_cats = pets.count(1), pets.count(2)
    good = 0                                      #@ begin
    for a, b in paths:
        dogs = cats = 0
        walk = [(a, b)]
        for v, came in walk:
            dogs += pets[v] == 1                  #@ walk
            cats += pets[v] == 2                  #@ walk
            for w in links[v]:
                if w != came:
                    walk.append((w, v))
        here = dogs == 0 or cats == 0
        there = dogs == all_dogs or cats == all_cats
        if here and there:
            good += 1                             #@ good
    return good                                   #@ end
`,
        js: `
function goodPaths(paths, pets) {
  const links = pets.map(() => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const allDogs = pets.filter((p) => p === 1).length;
  const allCats = pets.filter((p) => p === 2).length;
  let good = 0;                                   //@ begin
  for (const [a, b] of paths) {
    let dogs = 0, cats = 0;
    const walk = [a], from = [b];
    for (let i = 0; i < walk.length; i++) {
      const v = walk[i];
      if (pets[v] === 1) dogs++;                  //@ walk
      if (pets[v] === 2) cats++;                  //@ walk
      for (const w of links[v]) {
        if (w !== from[i]) {
          walk.push(w);
          from.push(v);
        }
      }
    }
    const here = dogs === 0 || cats === 0;
    const there = dogs === allDogs || cats === allCats;
    if (here && there) good++;                    //@ good
  }
  return good;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int goodPaths(int[][] paths, int[] pets) {
    int n = pets.length, allDogs = 0, allCats = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int p : pets) {
      links.add(new ArrayList<>());
      if (p == 1) allDogs++;
      if (p == 2) allCats++;
    }
    for (int[] path : paths) {
      links.get(path[0]).add(path[1]);
      links.get(path[1]).add(path[0]);
    }
    int good = 0;                                 //@ begin
    int[] walk = new int[n], from = new int[n];
    for (int[] path : paths) {
      int dogs = 0, cats = 0, found = 1;
      walk[0] = path[0];
      from[0] = path[1];
      for (int i = 0; i < found; i++) {
        int v = walk[i];
        if (pets[v] == 1) dogs++;                 //@ walk
        if (pets[v] == 2) cats++;                 //@ walk
        for (int w : links.get(v)) {
          if (w != from[i]) {
            walk[found] = w;
            from[found++] = v;
          }
        }
      }
      boolean here = dogs == 0 || cats == 0;
      boolean there = dogs == allDogs || cats == allCats;
      if (here && there) good++;                  //@ good
    }
    return good;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int goodPaths(const vector<vector<int>>& paths, const vector<int>& pets) {
  int n = pets.size();
  vector<vector<int>> links(n);
  for (const vector<int>& path : paths) {
    links[path[0]].push_back(path[1]);
    links[path[1]].push_back(path[0]);
  }
  int allDogs = count(pets.begin(), pets.end(), 1);
  int allCats = count(pets.begin(), pets.end(), 2);
  int good = 0;                                   //@ begin
  vector<int> walk(n), from(n);
  for (const vector<int>& path : paths) {
    int dogs = 0, cats = 0, found = 1;
    walk[0] = path[0];
    from[0] = path[1];
    for (int i = 0; i < found; i++) {
      int v = walk[i];
      if (pets[v] == 1) dogs++;                   //@ walk
      if (pets[v] == 2) cats++;                   //@ walk
      for (int w : links[v]) {
        if (w != from[i]) {
          walk[found] = w;
          from[found++] = v;
        }
      }
    }
    bool here = dogs == 0 || cats == 0;
    bool there = dogs == allDogs || cats == allCats;
    if (here && there) good++;                    //@ good
  }
  return good;                                    //@ end
}
`,
      },
    },
    {
      id: 'two-counters-from-below',
      name: 'Two counters for each tent, from below',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk from tent 0 to all others, and then each tent once more in the opposite order. For each path the answer takes four comparisons.',
      idea: [
        'Hang the campsite on tent 0. Now every path has exactly one tent at its lower end, and below it is one of the two parts.',
        'For each tent you need two numbers: how many dogs and how many cats there are in it and below it. Go from the last tent of the walk to the first. Each one hands its two numbers on to the tent above. So they are complete when its turn comes.',
        'At this moment check the path above the tent. The part below needs 0 dogs or 0 cats. The other part needs the same, and that is so if all dogs or all cats are below.',
      ],
      right: 'The walk meets every tent before those below it, so backwards all of these come first. So the two counters of a tent are complete when it is checked. Every path has its own lower tent, and only tent 0 has no path above it, so each path is checked once.',
      use: 'For every question of the kind “what if I cut here”: count below, and take the rest from the total.',
      views: { tree: CAMP, dogs: { type: 'row', label: 'dogs in and below each tent' }, cats: { type: 'row', label: 'cats in and below each tent' } },
      *steps({ paths, pets }) {
        const { n, above, order, side, tree } = site(paths), dogs = pets.map((p) => (p === 1 ? 1 : 0)), cats = pets.map((p) => (p === 2 ? 1 : 0))
        const D = dogs.reduce((s, x) => s + x, 0), C = cats.reduce((s, x) => s + x, 0), rows = (tone = {}) => ({ dogs: { cells: [...dogs], tone }, cats: { cells: [...cats], tone } })
        let good = 0
        yield { at: 'begin', say: `Hang the campsite on tent 0. In all there ${D + C > 1 ? 'are' : 'is'} ${animals(D, C)}. At first each tent counts only its own animal.`, vars: { good }, tree: tree({}, noted(pets)), ...rows() }
        for (const v of order.slice(1).reverse()) {
          const d = dogs[v], c = cats[v], fine = (!d || !c) && (d === D || c === C), p = above[v]
          if (fine) good++
          dogs[p] += d
          cats[p] += c
          yield { at: fine ? ['check', 'good', 'hand'] : ['check', 'hand'], say: `The path above ${v}: ${animals(d, c)} below, ${animals(D - d, C - c)} in the rest. ${fine ? 'A good choice' : 'Not good'}. ${d + c ? `Hand ${d + c === 1 ? 'it' : 'them'} on to ${p}.` : `Nothing to hand on to ${p}.`}`, vars: { v, good }, tree: tree({ now: [v], good: side(v, p).slice(1), pair: [p] }, noted(pets)), ...rows({ now: [v], pair: [p] }) }
        }
        yield { at: 'end', say: `Above tent 0 there is no path. ${good === 0 ? 'None' : good} of the ${n - 1} ${n === 2 ? 'path' : 'paths'} ${good === 1 ? 'is' : 'are'} good.`, vars: { good }, tree: tree({ now: [0] }, noted(pets)), ...rows() }
        return good
      },
      code: {
        python: `
def good_paths(paths, pets):
    n = len(pets)
    links = [[] for _ in range(n)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    above, order = [-1] * n, [0]
    for v in order:
        for w in links[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    dogs = [int(p == 1) for p in pets]
    cats = [int(p == 2) for p in pets]
    all_dogs, all_cats = sum(dogs), sum(cats)
    good = 0                                      #@ begin
    for v in reversed(order[1:]):
        below = dogs[v] == 0 or cats[v] == 0      #@ check
        rest = dogs[v] == all_dogs or cats[v] == all_cats  #@ check
        if below and rest:
            good += 1                             #@ good
        dogs[above[v]] += dogs[v]                 #@ hand
        cats[above[v]] += cats[v]                 #@ hand
    return good                                   #@ end
`,
        js: `
function goodPaths(paths, pets) {
  const n = pets.length, links = pets.map(() => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const above = Array(n).fill(-1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w !== above[v]) {
        above[w] = v;
        order.push(w);
      }
    }
  }
  const dogs = pets.map((p) => (p === 1 ? 1 : 0));
  const cats = pets.map((p) => (p === 2 ? 1 : 0));
  const allDogs = pets.filter((p) => p === 1).length;
  const allCats = pets.filter((p) => p === 2).length;
  let good = 0;                                   //@ begin
  for (let i = n - 1; i > 0; i--) {
    const v = order[i];
    const below = dogs[v] === 0 || cats[v] === 0; //@ check
    const rest = dogs[v] === allDogs || cats[v] === allCats; //@ check
    if (below && rest) good++;                    //@ good
    dogs[above[v]] += dogs[v];                    //@ hand
    cats[above[v]] += cats[v];                    //@ hand
  }
  return good;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int goodPaths(int[][] paths, int[] pets) {
    int n = pets.length, allDogs = 0, allCats = 0;
    int[] dogs = new int[n], cats = new int[n];
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) {
      links.add(new ArrayList<>());
      if (pets[v] == 1) dogs[v] = 1;
      if (pets[v] == 2) cats[v] = 1;
      allDogs += dogs[v];
      allCats += cats[v];
    }
    for (int[] path : paths) {
      links.get(path[0]).add(path[1]);
      links.get(path[1]).add(path[0]);
    }
    int[] above = new int[n], order = new int[n];
    above[0] = -1;
    int met = 1;
    for (int i = 0; i < n; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w != above[v]) {
          above[w] = v;
          order[met++] = w;
        }
      }
    }
    int good = 0;                                 //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];
      boolean below = dogs[v] == 0 || cats[v] == 0; //@ check
      boolean rest = dogs[v] == allDogs || cats[v] == allCats; //@ check
      if (below && rest) good++;                  //@ good
      dogs[above[v]] += dogs[v];                  //@ hand
      cats[above[v]] += cats[v];                  //@ hand
    }
    return good;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int goodPaths(const vector<vector<int>>& paths, const vector<int>& pets) {
  int n = pets.size();
  vector<vector<int>> links(n);
  for (const vector<int>& path : paths) {
    links[path[0]].push_back(path[1]);
    links[path[1]].push_back(path[0]);
  }
  vector<int> above(n, -1), order = {0}, dogs(n), cats(n);
  for (int i = 0; i < (int)order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w != above[v]) {
        above[w] = v;
        order.push_back(w);
      }
    }
  }
  for (int v = 0; v < n; v++) {
    dogs[v] = pets[v] == 1;
    cats[v] = pets[v] == 2;
  }
  int allDogs = count(pets.begin(), pets.end(), 1);
  int allCats = count(pets.begin(), pets.end(), 2);
  int good = 0;                                   //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];
    bool below = dogs[v] == 0 || cats[v] == 0;    //@ check
    bool rest = dogs[v] == allDogs || cats[v] == allCats; //@ check
    if (below && rest) good++;                    //@ good
    dogs[above[v]] += dogs[v];                    //@ hand
    cats[above[v]] += cats[v];                    //@ hand
  }
  return good;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Looks only at the part below', 'd === 0 || c === 0', true],
    ['Wants all dogs on one side', '(d === D && c === 0) || (d === 0 && c === C)', true],
    ['Counts empty tents as a third kind', '[d, c, e].filter(Boolean).length === 1 && [D - d, C - c, E - e].filter(Boolean).length === 1', true],
    ['Takes the first of each pair for the upper one', '(d === 0 || c === 0) && (d === D || c === C)', false],
  ].map(([name, check, both]) => ({
    name,
    js: `
function goodPaths(paths, pets) {
  const n = pets.length, links = pets.map(() => []);
  for (const [a, b] of paths) { links[a].push(b); ${both ? 'links[b].push(a);' : ''} }
  const above = Array(n).fill(-1), order = [0], kinds = [1, 2, 0].map((k) => pets.map((p) => (p === k ? 1 : 0)));
  for (const v of order) for (const w of links[v]) if (w !== above[v]) { above[w] = v; order.push(w); }
  const [D, C, E] = kinds.map((list) => list.reduce((s, x) => s + x, 0));
  let good = 0;
  for (const v of order.slice(1).reverse()) {
    const [d, c, e] = kinds.map((list) => list[v]);
    if (${check}) good++;
    for (const list of kinds) list[above[v]] += list[v];
  }
  return good;
}
`,
  })),
  mistakes: [
    { title: 'Looking at one part only', text: 'A single tent at the edge never has both animals. But what about the rest? It has to be free of one kind as well, and that is easy to forget because nobody walks through it.', wrong: 'Looks only at the part below', shows: { paths: [[0, 1], [1, 2]], pets: [1, 2, 2] } },
    { title: 'Asking for too much', text: '“All dogs here, all cats there” sounds like the same condition. But if there are only dogs, they may be spread over both parts, and every path is good.', wrong: 'Wants all dogs on one side', shows: { paths: [[0, 1]], pets: [1, 1] } },
    { title: 'Letting empty tents decide', text: 'A tent without an animal disturbs nobody. Leave it out of both counters.', wrong: 'Counts empty tents as a third kind', shows: { paths: [[0, 1], [1, 2]], pets: [1, 0, 2] } },
    { title: 'Trusting the order in a pair', text: 'Which tent of a pair is above only shows when you walk from tent 0. Write down each path at both of its ends.', wrong: 'Takes the first of each pair for the upper one', shows: { paths: [[1, 0]], pets: [1, 2] } },
  ],
  questions: [
    { q: 'Does it matter which tent the campsite hangs on?', a: 'No. Another tent at the top only changes which of the two parts is the one below. The condition is the same for both, so the count stays the same.' },
    { q: 'If there are dogs and cats, how do the good paths lie?', a: 'In one row. They are the paths you have to go through to get from the group of the dogs to the group of the cats. If these groups overlap, there is no good path.' },
    { q: 'What if there were ten kinds of animals?', a: 'Then keep for each tent how many different kinds are complete below it and how many have begun. For many kinds join small groups into large ones, so that no animal is moved too often.' },
  ],
  related: ['the-line-that-splits-a-tree-most-evenly', 'cut-a-tree-into-even-groups', 'size-of-every-subtree'],
}
