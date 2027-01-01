const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const strings = (k) => (k === 1 ? '1 string' : `${k} strings`)
// Where the knots of the first sample lie
const SPOTS = { '[[0,3],[3,4],[7,3],[1,3],[6,1],[2,6],[5,2]]': [[0, 0], [2, 1], [4, 1], [1, 1], [0, 1.1], [5, 1], [3, 1], [0, 2.2]] }
const spotsOf = (links) => SPOTS[JSON.stringify(links)]
const nearOf = (n, links) => {
  const near = Array.from({ length: n }, () => [])
  for (const [a, b] of links) { near[a].push(b); near[b].push(a) }
  return near
}
// All knots from one of them on, nearest first, with the knot before each and its depth
function walkFrom(near, start) {
  const line = [start], before = Array(near.length).fill(-1), depth = Array(near.length).fill(0)
  before[start] = start
  for (const knot of line) for (const other of near[knot]) if (before[other] < 0) { before[other] = knot; depth[other] = depth[knot] + 1; line.push(other) }
  return { line, before, depth }
}

export default {
  rank: 298,
  title: 'Roots for the lowest tree',
  known: ['centre of a tree'],
  also: ['center of a tree', 'minimum height trees', 'tree center by peeling leaves'],
  level: 'medium',
  sections: ['tree-techniques'],
  tags: ['tree', 'graph', 'breadth-first search', 'topological order'],
  topics: ['trees', 'graph-traversal', 'topological-sort'],
  about: 'Knots and strings without a circle. Lift them at one knot and the rest hangs down. Where does it hang least deep?',

  task: [
    'On a table lie `n` knots, numbered from 0 to `n - 1`, with `n - 1` strings of the same length between them. A string `[a, b]` ties knot `a` to knot `b`. Everything hangs together and there is no circle, so this is a tree.',
    'Lift it at one knot and all others hang below. The knot you hold is then the root, and the height of the tree is the number of strings from your hand down to the deepest knot.',
    'Return all knots at which the height is as small as possible, in any order.',
  ],
  call: {
    name: 'lowestRoots',
    takes: {
      n: { type: 'int', label: 'Knots', min: 1, max: 50000, most: 9 },
      links: { type: 'int[][]', label: 'Strings', min: 0, max: 49999, least: 0, upTo: 49999, most: 8 },
    },
    gives: 'int[]',
    valid({ n, links }) {
      if (links.some((l) => l.length !== 2)) return 'Each string needs two knots, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no knot ${far}. With ${n} knots the last one is ${n - 1}.`
      if (links.length !== n - 1) return `${n} knots need ${n - 1} strings to be a tree, not ${links.length}.`
      if (walkFrom(nearOf(n, links), 0).line.length < n) return 'Not all knots hang together, so this is no tree.'
    },
  },
  examples: [
    { in: { n: 8, links: [[0, 3], [3, 4], [7, 3], [1, 3], [6, 1], [2, 6], [5, 2]] }, out: [1, 6], why: 'Held at 1 or at 6, the deepest knot is 3 strings down. Held at 3, the knot with the most strings, it is 4: down to 5.' },
    { in: { n: 5, links: [[2, 0], [4, 2], [2, 3], [1, 4]] }, out: [2, 4], why: 'From 2 the deepest knot is 1, from 4 it is 0 and 3. Both are 2 strings away. From everywhere else it is 3.' },
    { in: { n: 3, links: [[0, 2], [1, 2]] }, out: [2], why: 'Held in the middle, both others hang 1 string deep.' },
  ],
  limits: [
    { is: '1 to 50,000 knots', so: 'Lifting at each knot once and measuring would add up to 2.5 billion steps.' },
    { is: 'n - 1 strings, and all knots hang together', met: ({ n, links }) => n > 1 && links.length === n - 1, so: 'So there is exactly one way between any two knots.' },
  ],
  hints: [
    'Try it with a chain of knots. Which place is the best, and how could you find it without counting?',
    'Compare a knot that has a single string with its only neighbour. Which of the two is the better place to hold, and is that always so?',
    'If all knots with a single string are cut off at once, how does the height change for each knot that stays? What does that say about the best ones?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'knots and strings on the table' }, hung: { type: 'tree', label: 'lifted at one knot' } },
    *steps({ n, links }) {
      const nodes = Array.from({ length: n }, (_, i) => i), near = nearOf(n, links), pos = spotsOf(links)
      const lift = (root) => { const { before } = walkFrom(near, root); return { cells: nodes, root, kids: near.map((row, i) => row.filter((j) => before[j] === i && j !== root)) } }
      const draw = (say, root, tone = {}, paths = {}) => ({ say, net: { nodes, edges: links, pos, tone, paths }, hung: root === undefined ? { cells: [] } : { ...lift(root), tone } })
      yield draw('8 knots and 7 strings lie on a table. There is no circle anywhere.')
      yield draw('Lift the tree at 0. All other knots hang below, and 0 is the root. The deepest knot, 5, is 5 strings down: height 5.', 0, { now: [0], bad: [5] }, { bad: [[0, 3], [1, 3], [6, 1], [2, 6], [5, 2]] })
      yield draw('Knot 3 has the most strings. That does not count: from 3 it is still 4 strings down to 5.', 3, { now: [3], bad: [5] }, { bad: [[1, 3], [6, 1], [2, 6], [5, 2]] })
      yield draw('Lifted at 1 the height is 3. No knot gives less.', 1, { good: [1], pair: [5] }, { pair: [[6, 1], [2, 6], [5, 2]] })
      yield draw('Lifted at 6 the height is 3 as well.', 6, { good: [6], pair: [0, 4, 7] }, { pair: [[6, 1], [1, 3], [0, 3], [3, 4], [7, 3]] })
      yield draw('Wanted are all knots with the smallest height: 1 and 6, in any order.', 6, { good: [1, 6] })
    },
  },
  cases: [
    { name: 'A single knot', in: { n: 1, links: [] } },
    { name: 'Two knots', in: { n: 2, links: [[1, 0]] } },
    { name: 'A star', in: { n: 6, links: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 5]] } },
    { name: 'A chain of seven', in: { n: 7, links: [[3, 0], [0, 5], [5, 2], [2, 6], [6, 1], [1, 4]] } },
    { name: 'A chain of six', in: { n: 6, links: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0]] } },
    { name: 'Many tips at one end', in: { n: 9, links: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [5, 6], [6, 7], [7, 8]] } },
    { name: 'The first knot lies aside', in: { n: 8, links: [[0, 3], [3, 1], [1, 2], [2, 4], [3, 5], [5, 6], [6, 7]] } },
  ],
  large: [500, 50000],
  random(r, n = r.int(1, 9)) {
    const mix = r.shuffle(r.list(n, (i) => i)), reach = n > 9 ? 40 : r.int(1, 8)
    const links = r.list(Math.max(0, n - 1), (i) => [mix[i + 1], mix[r.int(Math.max(0, i + 1 - reach), i)]])
    return { n, links: r.shuffle(links.map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))) }
  },
  worst(n) {
    const at = (i) => (i % 2 ? n - 1 - (i >> 1) : i >> 1)
    return { n, links: Array.from({ length: n - 1 }, (_, i) => [at(i), at(i + 1)]) }
  },
  same: 'any order',

  approaches: [
    {
      id: 'lift-at-every-knot',
      name: 'Lift at every knot and measure',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n knots to lift at, and each time the walk down passes all n knots.',
      idea: [
        'Do what the question says. Take each knot as the root once and walk down from it, one layer after the other: first its neighbours, then their neighbours, and so on. The number of layers is the height.',
        'Keep the smallest height so far in `best`, and in `roots` the knots that reach it. A smaller height throws the old list away, an equal one adds to it.',
      ],
      right: 'Every knot is tried, and the walk in layers comes to each other knot over the only way there is. So the last layer really is the deepest point, and none of the best knots can be missed.',
      use: 'For a few hundred knots, and to check the faster ways. It also gives you the height for every knot, not only for the best.',
      views: { hung: { type: 'tree', label: 'lifted at this knot' }, heights: { type: 'row', label: 'height, for each knot as the root' } },
      *steps({ n, links }) {
        const near = nearOf(n, links), nodes = near.map((_, i) => i), heights = Array(n).fill('')
        let best = n, roots = []
        const draw = (at, say, root, tone = {}) => {
          const { before } = walkFrom(near, root)
          return { at, say, vars: { best, roots }, hung: { cells: nodes, root, kids: near.map((row, i) => row.filter((j) => before[j] === i && j !== root)), tone }, heights: { cells: heights, tone: { good: roots, ...(tone.now && { now: tone.now }) } } }
        }
        yield draw('begin', `Wanted are the knots at which the tree hangs least deep. \`best\` is the smallest height found so far. It begins at ${n}, more than any height can be.`, 0)
        for (let root = 0; root < n; root++) {
          const { line, before, depth } = walkFrom(near, root), height = depth[line.at(-1)], deep = nodes.filter((i) => height && depth[i] === height), old = best, way = []
          for (let x = deep[0] ?? root; x !== root; x = before[x]) way.push(x)
          heights[root] = height
          if (height < best) { best = height; roots = [] }
          if (height === best) roots.push(root)
          const what = height ? `Lift at ${root}. Down to the deepest ${deep.length > 1 ? 'knots' : 'knot'}, ${list(deep)}, it is ${strings(height)}.` : `Lift at ${root}. Nothing hangs below, so the height is 0.`
          yield draw(height < old ? ['lift', 'better', 'equal'] : height === old ? ['lift', 'equal'] : 'lift', `${what} ${!root ? 'The first height is the best so far.' : height < old ? `Better than ${old}, so the list of roots begins anew.` : height === old ? 'As good as the best, so it joins the list.' : `Not better than ${old}.`}`, root, { pair: way, now: [root] })
        }
        yield draw('end', `Every knot was held once. The smallest height is ${best}, and ${list(roots)} ${roots.length === 1 ? 'reaches' : 'reach'} it.`, roots[0], { good: roots })
        return roots
      },
      code: {
        python: `
def lowest_roots(n, links):
    near = [[] for _ in range(n)]
    for a, b in links:
        near[a].append(b)
        near[b].append(a)

    best, roots = n, []                        #@ begin
    for root in range(n):
        seen = [False] * n
        seen[root] = True
        layer, height = [root], -1             #@ lift
        while layer:                           #@ lift
            height += 1                        #@ lift
            below = []
            for knot in layer:
                for other in near[knot]:
                    if not seen[other]:
                        seen[other] = True
                        below.append(other)
            layer = below
        if height < best:                      #@ lift better
            best, roots = height, []           #@ better
        if height == best:                     #@ equal
            roots.append(root)                 #@ equal
    return roots                               #@ end
`,
        js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    near[a].push(b);
    near[b].push(a);
  }

  let best = n, roots = [];                    //@ begin
  for (let root = 0; root < n; root++) {
    const seen = Array(n).fill(false);
    seen[root] = true;
    let layer = [root], height = -1;           //@ lift
    while (layer.length > 0) {                 //@ lift
      height++;                                //@ lift
      const below = [];
      for (const knot of layer) {
        for (const other of near[knot]) {
          if (!seen[other]) {
            seen[other] = true;
            below.push(other);
          }
        }
      }
      layer = below;
    }
    if (height < best) {                       //@ lift better
      best = height;                           //@ better
      roots = [];                              //@ better
    }
    if (height === best) roots.push(root);     //@ equal
  }
  return roots;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lowestRoots(int n, int[][] links) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] link : links) {
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }

    int best = n;                              //@ begin
    List<Integer> roots = new ArrayList<>();   //@ begin
    for (int root = 0; root < n; root++) {
      boolean[] seen = new boolean[n];
      seen[root] = true;
      List<Integer> layer = List.of(root);     //@ lift
      int height = -1;                         //@ lift
      while (!layer.isEmpty()) {               //@ lift
        height++;                              //@ lift
        List<Integer> below = new ArrayList<>();
        for (int knot : layer) {
          for (int other : near.get(knot)) {
            if (!seen[other]) {
              seen[other] = true;
              below.add(other);
            }
          }
        }
        layer = below;
      }
      if (height < best) {                     //@ lift better
        best = height;                         //@ better
        roots.clear();                         //@ better
      }
      if (height == best) roots.add(root);     //@ equal
    }
    return roots.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lowestRoots(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);
  for (const auto& link : links) {
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }

  int best = n;                                //@ begin
  vector<int> roots;                           //@ begin
  for (int root = 0; root < n; root++) {
    vector<bool> seen(n, false);
    seen[root] = true;
    vector<int> layer{root};                   //@ lift
    int height = -1;                           //@ lift
    while (!layer.empty()) {                   //@ lift
      height++;                                //@ lift
      vector<int> below;
      for (int knot : layer) {
        for (int other : near[knot]) {
          if (!seen[other]) {
            seen[other] = true;
            below.push_back(other);
          }
        }
      }
      layer = below;
    }
    if (height < best) {                       //@ lift better
      best = height;                           //@ better
      roots.clear();                           //@ better
    }
    if (height == best) roots.push_back(root); //@ equal
  }
  return roots;                                //@ end
}
`,
      },
    },
    {
      id: 'middle-of-the-longest-way',
      name: 'Find the longest way and take its middle',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks through all n knots, and then one look at the way that was found.',
      idea: [
        'Think of the two knots that are farthest apart. Wherever you hold the tree, one of the two hangs at least half of this way below your hand. So the best place is the middle of the longest way. If its number of strings is odd, there are two middles.',
        'The longest way is found with two walks. Start at any knot and go to the one that is farthest away: it is an end of a longest way. From there walk once more to the farthest knot, and you have the other end.',
        'During the second walk write down for each knot which one was `before` it. With this you go back from the end to the start and get the whole way as a list.',
      ],
      right: [
        'No knot can do better than half of the longest way, as at least one end of it is that far away. And its middle does no worse: if some knot were farther from the middle than half the way, you could go from the farther end over the middle to this knot, and that would be a longer way than the longest.',
        'The first walk ends at a true end for the same reason. If it stopped at a knot that lies on no longest way, swapping an end of the longest way for that knot would make it at least as long.',
      ],
      use: 'When you need the longest way anyway, or already have the code for it. It is also easy to do by hand on paper.',
      views: { net: { type: 'graph', label: 'the number is the distance from the start' }, way: { type: 'row', label: 'the longest way, from its end back', index: false } },
      *steps({ n, links }) {
        const near = nearOf(n, links), nodes = near.map((_, i) => i), pos = spotsOf(links)
        const draw = (at, say, tone = {}, paths = {}, depth, way = [], marks = {}) => ({ at, say, net: { nodes, edges: links, pos, tone, paths, notes: Object.fromEntries((depth ?? nodes.map(() => '')).map((d, i) => [i, d])) }, way: { cells: way, tone: marks } })
        yield draw('first', 'Wanted is the middle of the longest way: from there neither end is far. First look for one end. You may start anywhere, so take 0.', { now: [0] })
        const one = walkFrom(near, 0), end = one.line.at(-1)
        yield draw('first', `Walk away from 0, layer by layer. The last knot of the walk is ${end}, ${strings(one.depth[end])} away. No knot is farther from 0, and that makes ${end} one end of a longest way.`, { now: [0], good: [end] }, {}, one.depth)
        const two = walkFrom(near, end), other = two.line.at(-1), way = [other]
        yield draw('second', `Now walk away from ${end}. The last knot is ${other}, ${strings(two.depth[other])} away. ${n > 1 ? `So ${end} and ${other} are the two ends of the longest way.` : 'There is only this one.'}`, { good: [end, other] }, {}, two.depth)
        while (way.at(-1) !== end) {
          const x = way.at(-1)
          way.push(two.before[x])
          yield draw('back', `Go back from the end: the walk came to ${x} from ${way.at(-1)}.${way.at(-1) === end ? ` ${end} was the start, so the way is complete.` : ''}`, { good: way, now: [way.at(-1)] }, { good: way.slice(1).map((b, i) => [way[i], b]) }, two.depth, way, { good: way.map((_, i) => i), now: [way.length - 1] })
        }
        const mid = way.length >> 1, places = way.length % 2 ? [mid] : [mid - 1, mid], roots = places.map((i) => way[i])
        yield draw(['middle', way.length % 2 ? 'one' : 'two'], way.length % 2 ? `${way.length === 1 ? 'The way is a single knot' : `${way.length} knots lie on the way, so there is one in the middle`}: ${roots[0]}. ${way.length === 1 ? 'It is its own middle.' : `Both ends are ${strings(mid)} away.`}` : `${way.length} knots lie on the way, an even number, so there are two in the middle: ${list(roots)}. From each the farther end is ${strings(mid)} away.`, { good: roots, kept: way.filter((x) => !roots.includes(x)) }, { kept: way.slice(1).map((b, i) => [way[i], b]) }, two.depth, way, { good: places })
        return roots
      },
      code: {
        python: `
def lowest_roots(n, links):
    near = [[] for _ in range(n)]
    for a, b in links:
        near[a].append(b)
        near[b].append(a)

    def walk(start):
        before = [-1] * n
        before[start] = start
        line = [start]
        for knot in line:
            for other in near[knot]:
                if before[other] < 0:
                    before[other] = knot
                    line.append(other)
        return line[-1], before

    end, _ = walk(0)                           #@ first
    knot, before = walk(end)                   #@ second
    way = [knot]                               #@ second
    while knot != end:
        knot = before[knot]                    #@ back
        way.append(knot)                       #@ back

    middle = len(way) // 2                     #@ middle
    if len(way) % 2 == 1:                      #@ middle
        return [way[middle]]                   #@ one
    return [way[middle - 1], way[middle]]      #@ two
`,
        js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    near[a].push(b);
    near[b].push(a);
  }

  function walk(start) {
    const before = Array(n).fill(-1);
    before[start] = start;
    const line = [start];
    for (const knot of line) {
      for (const other of near[knot]) {
        if (before[other] < 0) {
          before[other] = knot;
          line.push(other);
        }
      }
    }
    return [line[line.length - 1], before];
  }

  const [end] = walk(0);                       //@ first
  let [knot, before] = walk(end);              //@ second
  const way = [knot];                          //@ second
  while (knot !== end) {
    knot = before[knot];                       //@ back
    way.push(knot);                            //@ back
  }

  const middle = way.length >> 1;              //@ middle
  if (way.length % 2 === 1) return [way[middle]];   //@ middle one
  return [way[middle - 1], way[middle]];       //@ two
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] before;

  static int walk(int n, int start) {
    before = new int[n];
    Arrays.fill(before, -1);
    before[start] = start;
    int[] line = new int[n];
    line[0] = start;
    for (int next = 0, size = 1; next < size; next++) {
      for (int other : near.get(line[next])) {
        if (before[other] < 0) {
          before[other] = line[next];
          line[size++] = other;
        }
      }
    }
    return line[n - 1];
  }

  static int[] lowestRoots(int n, int[][] links) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] link : links) {
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }

    int end = walk(n, 0);                      //@ first
    int knot = walk(n, end);                   //@ second
    List<Integer> way = new ArrayList<>(List.of(knot));   //@ second
    while (knot != end) {
      knot = before[knot];                     //@ back
      way.add(knot);                           //@ back
    }

    int middle = way.size() / 2;               //@ middle
    if (way.size() % 2 == 1) return new int[]{way.get(middle)};   //@ middle one
    return new int[]{way.get(middle - 1), way.get(middle)};  //@ two
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int walk(const vector<vector<int>>& near, int start, vector<int>& before) {
  before.assign(near.size(), -1);
  before[start] = start;
  vector<int> line{start};
  for (size_t next = 0; next < line.size(); next++) {
    int knot = line[next];
    for (int other : near[knot]) {
      if (before[other] < 0) {
        before[other] = knot;
        line.push_back(other);
      }
    }
  }
  return line.back();
}

vector<int> lowestRoots(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);
  for (const auto& link : links) {
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }

  vector<int> before;
  int end = walk(near, 0, before);             //@ first
  int knot = walk(near, end, before);          //@ second
  vector<int> way{knot};                       //@ second
  while (knot != end) {
    knot = before[knot];                       //@ back
    way.push_back(knot);                       //@ back
  }

  int middle = way.size() / 2;                 //@ middle
  if (way.size() % 2 == 1) return {way[middle]};   //@ middle one
  return {way[middle - 1], way[middle]};       //@ two
}
`,
      },
    },
    {
      id: 'cut-off-the-tips',
      name: 'Cut off the tips, layer by layer',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each knot is cut off at most once, and each string is looked at from both of its ends.',
      idea: [
        'A knot with a single string is a **tip**. Held at a tip, everything else hangs below its only neighbour, so holding the neighbour is one string better. As long as more than two knots are there, no tip can be an answer.',
        'So cut off all tips at once. Some of their neighbours now have only one string left themselves and are the tips of the smaller tree. Cut those off in the next round, and go on until one or two knots are left.',
        'For each knot keep in `open` how many strings it still has. Cutting a tip lowers the number of its neighbour, and a neighbour that comes down to 1 is a tip of the next layer.',
      ],
      right: 'Whatever knot you hold, the deepest one is always a tip. If all tips go in the same moment, the tree hangs exactly one string less deep from every knot that stays. So each height sinks by 1, and the best knots of the small tree are the best of the large one. The last one or two are all equally good, and nothing better was cut off.',
      use: 'The usual way. The same peeling from the outside works wherever things are done in layers, such as an order of tasks or the search for circles in a network.',
      views: { net: { type: 'graph', label: 'what is still there' }, open: { type: 'row', label: 'open: strings each knot still has' } },
      *steps({ n, links }) {
        const near = nearOf(n, links), nodes = near.map((_, i) => i), pos = spotsOf(links), open = near.map((row) => row.length), cut = [], loose = []
        let layer = nodes.filter((i) => open[i] <= 1), left = n
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { left }, net: { nodes, edges: links, pos, tone: { gone: cut, ...tone }, paths: { gone: loose, ...paths } }, open: { cells: open, tone: { gone: cut, ...tone } } })
        const most = open.indexOf(Math.max(...open))
        yield draw('count', `Wanted are the knots at which the tree hangs least deep. \`open\` counts the strings at each knot: ${most} has ${open[most]}. \`left\` is the number of knots still there.`)
        while (left > 2) {
          left -= layer.length
          yield draw(cut.length ? 'tips' : ['find', 'tips'], cut.length ? `Now ${list(layer)} ${layer.length === 1 ? 'is the tip' : 'are the tips'} of what is left. Again the neighbour is the better place, so ${layer.length === 1 ? 'it goes' : 'they go'} too.` : `${list(layer)} ${layer.length === 1 ? 'has' : 'have'} one string only: the tips. Held at a tip, all the rest hangs below its neighbour. So the neighbour is better, and no tip can be the answer.`, { bad: layer })
          const next = [], round = [...layer]
          for (const [k, leaf] of round.entries()) {
            for (const knot of near[leaf]) {
              if (cut.includes(knot)) continue
              open[knot]--
              open[leaf]--
              cut.push(leaf)
              loose.push([leaf, knot])
              if (open[knot] === 1) next.push(knot)
              const rest = round.slice(k + 1), fresh = open[knot] === 1
              yield draw(fresh ? ['cut', 'next'] : 'cut', `Cut off ${leaf}. ${knot} ${open[knot] === 0 ? 'has no string left, so it is the last one' : fresh ? `has one string left, so it is a tip of the next layer` : `still has ${open[knot]} strings, so it is no tip yet`}.`, { bad: rest, now: [knot], pair: next.filter((x) => x !== knot) }, { now: [[leaf, knot]] })
            }
          }
          layer = next
          yield draw('gone', `This layer is gone. From every knot that stays, the tree now hangs one string less deep. So the best knots are still the best.`, { pair: nodes.filter((i) => !cut.includes(i)) })
        }
        yield draw('end', layer.length === 1 ? `Only ${layer[0]} is left. All others were cut off with a better neighbour beside them.` : `Only ${list(layer)} are left, tied to each other. Whichever you hold, the other one hangs right below it, so both are equally good. All cut knots were worse.`, { good: layer })
        return layer
      },
      code: {
        python: `
def lowest_roots(n, links):
    near = [[] for _ in range(n)]              #@ count
    for a, b in links:                         #@ count
        near[a].append(b)
        near[b].append(a)
    open = [len(row) for row in near]          #@ count

    left = n
    layer = [knot for knot in range(n) if open[knot] <= 1]   #@ find
    while left > 2:                            #@ tips gone
        left -= len(layer)                     #@ tips
        below = []
        for leaf in layer:                     #@ cut
            for knot in near[leaf]:            #@ cut
                open[knot] -= 1                #@ cut
                if open[knot] == 1:            #@ next
                    below.append(knot)         #@ next
        layer = below                          #@ gone
    return layer                               #@ end
`,
        js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => []);   //@ count
  for (const [a, b] of links) {                //@ count
    near[a].push(b);
    near[b].push(a);
  }
  const open = near.map((row) => row.length);  //@ count

  let left = n;
  let layer = [];
  for (let knot = 0; knot < n; knot++) if (open[knot] <= 1) layer.push(knot);   //@ find
  while (left > 2) {                           //@ tips gone
    left -= layer.length;                      //@ tips
    const below = [];
    for (const leaf of layer) {                //@ cut
      for (const knot of near[leaf]) {         //@ cut
        open[knot]--;                          //@ cut
        if (open[knot] === 1) below.push(knot);   //@ next
      }
    }
    layer = below;                             //@ gone
  }
  return layer;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lowestRoots(int n, int[][] links) {
    List<List<Integer>> near = new ArrayList<>();   //@ count
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] link : links) {                 //@ count
      near.get(link[0]).add(link[1]);
      near.get(link[1]).add(link[0]);
    }
    int[] open = new int[n];                   //@ count
    List<Integer> layer = new ArrayList<>();
    for (int knot = 0; knot < n; knot++) {
      open[knot] = near.get(knot).size();
      if (open[knot] <= 1) layer.add(knot);    //@ find
    }

    int left = n;
    while (left > 2) {                         //@ tips gone
      left -= layer.size();                    //@ tips
      List<Integer> below = new ArrayList<>();
      for (int leaf : layer) {                 //@ cut
        for (int knot : near.get(leaf)) {      //@ cut
          open[knot]--;                        //@ cut
          if (open[knot] == 1) below.add(knot);   //@ next
        }
      }
      layer = below;                           //@ gone
    }
    return layer.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lowestRoots(int n, const vector<vector<int>>& links) {
  vector<vector<int>> near(n);                 //@ count
  for (const auto& link : links) {             //@ count
    near[link[0]].push_back(link[1]);
    near[link[1]].push_back(link[0]);
  }
  vector<int> open(n), layer;                  //@ count
  for (int knot = 0; knot < n; knot++) {
    open[knot] = near[knot].size();
    if (open[knot] <= 1) layer.push_back(knot);   //@ find
  }

  int left = n;
  while (left > 2) {                           //@ tips gone
    left -= layer.size();                      //@ tips
    vector<int> below;
    for (int leaf : layer) {                   //@ cut
      for (int knot : near[leaf]) {            //@ cut
        open[knot]--;                          //@ cut
        if (open[knot] == 1) below.push_back(knot);   //@ next
      }
    }
    layer = below;                             //@ gone
  }
  return layer;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the knots with the most strings',
      js: `
function lowestRoots(n, links) {
  const count = Array(n).fill(0);
  for (const [a, b] of links) { count[a]++; count[b]++; }
  const most = Math.max(...count);
  return count.flatMap((c, knot) => (c === most ? [knot] : []));
}
`,
    },
    {
      name: 'Returns only one knot when two are equally good',
      js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  let best = n, found = 0;
  for (let root = 0; root < n; root++) {
    const depth = Array(n).fill(-1), line = [root];
    depth[root] = 0;
    for (const x of line) for (const y of near[x]) if (depth[y] < 0) { depth[y] = depth[x] + 1; line.push(y); }
    const height = depth[line[line.length - 1]];
    if (height < best) { best = height; found = root; }
  }
  return [found];
}
`,
    },
    {
      name: 'Stops cutting in the middle of a layer',
      js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => new Set());
  for (const [a, b] of links) { near[a].add(b); near[b].add(a); }
  const left = new Set(near.keys()), line = [...near.keys()].filter((x) => near[x].size === 1);
  while (left.size > 2) {
    const leaf = line.shift();
    left.delete(leaf);
    for (const x of near[leaf]) { near[x].delete(leaf); if (near[x].size === 1) line.push(x); }
  }
  return [...left];
}
`,
    },
    {
      name: 'Takes the middle of the longest way that begins at knot 0',
      js: `
function lowestRoots(n, links) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  const before = Array(n).fill(-1), line = [0], way = [];
  before[0] = 0;
  for (const x of line) for (const y of near[x]) if (before[y] < 0) { before[y] = x; line.push(y); }
  for (let x = line[n - 1]; x !== 0; x = before[x]) way.push(x);
  way.push(0);
  const mid = way.length >> 1;
  return way.length % 2 ? [way[mid]] : [way[mid - 1], way[mid]];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the knot with the most strings', text: 'Many strings make a place busy, not central. All of them may lead to tips close by, while one long chain hangs off to the side.', wrong: 'Takes the knots with the most strings', shows: { n: 6, links: [[0, 1], [0, 2], [0, 3], [3, 4], [4, 5]] } },
    { title: 'Returning only one of two', text: 'If the longest way has an odd number of strings, there is a knot on each side of its middle, and both give the same height.', wrong: 'Returns only one knot when two are equally good', shows: { n: 4, links: [[0, 1], [1, 2], [2, 3]] } },
    { title: 'Stopping in the middle of a layer', text: 'All tips of a layer have to go together. Cut them one by one and stop at two knots, and a tip can be left beside the true answer. Compare with 2 only between two layers.', wrong: 'Stops cutting in the middle of a layer', shows: { n: 4, links: [[0, 1], [0, 2], [0, 3]] } },
    { title: 'Measuring from one knot only', text: 'The farthest knot from 0 is an end of a longest way, but 0 itself need not be the other end. It takes a second walk, from the end that was found.', wrong: 'Takes the middle of the longest way that begins at knot 0', shows: { n: 4, links: [[0, 1], [0, 2], [2, 3]] } },
    { title: 'Forgetting the single knot', text: 'With `n = 1` there is no string, so nobody has exactly one. Let `open <= 1` count as a tip, and the answer 0 comes out without a special case.' },
  ],
  questions: [
    { q: 'What is the centre of a tree?', a: 'The point or the two neighbouring points from which the farthest other point is as near as possible. Taken as the root, they give the tree its smallest height.' },
    { q: 'Why can there never be three best roots?', a: 'Every best root lies in the middle of the longest way, and a way has one middle or two that stand side by side. The peeling shows it as well: three knots in a tree always have a tip among them, so it goes on.' },
    { q: 'Is the centre the same as the centroid?', a: 'No. The centre keeps the farthest point near. The centroid keeps the largest branch small, so it counts knots and not distances. At a star with one long chain the two are different points.' },
    { q: 'Why not use a queue without layers?', a: 'You can, as long as you know where a layer ends. The knots come in the right order, but the test whether two or fewer are left is only true to its meaning when a whole layer is gone.' },
    { q: 'Does it work when the strings have different lengths?', a: 'Cutting layer by layer does not, because each round stands for one string of the same length. The way with the two walks still finds the longest way, and then you look for the knot nearest to its middle.' },
  ],
  related: ['widest-spread-and-best-centre', 'order-tasks-by-what-they-need', 'is-it-a-spanning-tree'],
}
