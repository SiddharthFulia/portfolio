const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const nearOf = (n, pairs) => { const near = nodesOf(n).map(() => []); for (const [a, b] of pairs) { near[a].push(b); near[b].push(a) } return near }
const key = (a, b) => `${Math.min(a, b)} ${Math.max(a, b)}`

export default {
  rank: 135,
  title: 'Is there a circle of links',
  known: ['cycle in an undirected graph', 'forest'],
  also: ['undirected cycle detection', 'is the graph a tree', 'redundant connection'],
  level: 'medium',
  tags: ['cycle finding', 'graph', 'depth-first search', 'union-find'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'You want to walk round a park and come back to where you began, but never use a path twice. Is there such a walk?',

  task: [
    'In a park there are `n` places, numbered from 0 to `n - 1`. The list `paths` holds pairs such as `[2, 5]`: a path runs between these two places, and you may walk it in either direction. Between two places there is at most one path.',
    'A round walk begins at some place, uses at least one path, uses no path twice, and ends where it began. Return `true` if the park has a round walk anywhere, else `false`. To go somewhere and return by the same path does not count.',
  ],
  call: {
    name: 'hasRoundWalk',
    takes: {
      n: { type: 'int', label: 'Places', min: 1, max: 50000, most: 8 },
      paths: { type: 'int[][]', label: 'Paths', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'bool',
    valid({ n, paths }) {
      if (paths.some((p) => p.length !== 2)) return 'Each path needs two places, such as [0, 3].'
      const far = paths.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      const same = paths.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a path joins two different places.`
      const seen = new Set()
      for (const [a, b] of paths) { if (seen.has(key(a, b))) return `There are two paths between ${a} and ${b}. One at most is allowed.`; seen.add(key(a, b)) }
    },
  },
  examples: [
    { in: { n: 7, paths: [[0, 1], [1, 2], [4, 5], [6, 3], [1, 3], [3, 4], [5, 6]] }, out: true, why: 'From 3 to 4, 5, 6 and back to 3. Each of the four paths is used once.' },
    { in: { n: 5, paths: [[0, 1], [0, 2], [2, 3], [2, 4]] }, out: false, why: 'Every walk ends in 1, 3 or 4 at some point, and from there only the same path leads back.' },
    { in: { n: 6, paths: [[0, 1], [2, 3], [3, 4], [4, 2]] }, out: true, why: 'The round walk goes through 2, 3 and 4. It does not matter that you cannot get there from 0.' },
  ],
  limits: [
    { is: '1 to 50,000 places', so: 'Follow each path a fixed number of times. A new search for every path adds up to more than a billion steps.' },
    { is: '0 to 50,000 paths', so: 'With as many paths as places there is always a round walk. So the hard inputs have fewer.' },
    { is: 'The park may fall into several parts', met: ({ n, paths }) => paths.length > 0 && paths.length < n - 1 },
  ],
  hints: [
    'You wander through the park and mark each place. When you come to a marked one, you have closed a round. In which one case is that not true?',
    'Every path can be walked back. So the place you have just come from is marked too, without being a round. How do you tell it from the others?',
    'Or do not walk at all. Lay the paths one after the other into an empty park. What is special about the first path that closes a round?',
  ],
  asks: {
    views: { park: { type: 'graph', label: 'places and paths' } },
    *steps({ n, paths }) {
      const round = [[3, 4], [4, 5], [5, 6], [6, 3]]
      const draw = (say, tone = {}, lines = {}) => ({ say, park: { nodes: nodesOf(n), edges: paths, tone, paths: lines } })
      yield draw('A park with 7 places and 7 paths. Where could a round walk begin?')
      yield draw('From 0 to 1 and on to 2. There the way ends, and only the same path leads back. That is no round walk.', { bad: [0, 1, 2] }, { bad: [[0, 1], [1, 2]] })
      yield draw('From 3 you can go to 4 and on to 5 and 6.', { now: [3, 4, 5, 6] }, { now: round.slice(0, 3) })
      yield draw('From 6 a path leads to 3 that you have not used yet. The round is closed, so the answer is true.', { good: [3, 4, 5, 6] }, { good: round })
      yield draw('Take away any one of these four paths, and no round walk is left. The answer would be false then.', {}, { gone: [[4, 5]] })
    },
  },
  cases: [
    { name: 'One place', in: { n: 1, paths: [] } },
    { name: 'One path', in: { n: 2, paths: [[0, 1]] } },
    { name: 'Three in a ring', in: { n: 3, paths: [[0, 1], [1, 2], [2, 0]] } },
    { name: 'A long line', in: { n: 6, paths: [[3, 2], [0, 1], [4, 5], [1, 2], [3, 4]] } },
    { name: 'A star', in: { n: 6, paths: [[2, 0], [2, 1], [2, 3], [2, 4], [2, 5]] } },
    { name: 'A ring far from place 0', in: { n: 8, paths: [[0, 1], [1, 2], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3]] } },
    { name: 'All places in one ring', in: { n: 6, paths: [[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [5, 0]] } },
    { name: 'Two parts without a ring', in: { n: 7, paths: [[0, 1], [1, 2], [3, 4], [4, 5], [4, 6]] } },
    { name: 'A ring here, and a path elsewhere', in: { n: 6, paths: [[0, 1], [1, 2], [2, 0], [3, 4]] } },
    { name: 'Many paths, but not at place 0', in: { n: 7, paths: [[0, 1], [3, 4], [3, 5], [3, 6], [4, 5], [4, 6], [5, 6]] } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), mix = r.shuffle(nodesOf(n)), paths = new Map(), add = (a, b) => { if (a !== b && !paths.has(key(a, b))) paths.set(key(a, b), r.chance(0.5) ? [a, b] : [b, a]) }
    for (let i = 1; i < n; i++) if (size ? i !== n >> 1 : r.chance(0.75)) add(mix[r.int(0, i - 1)], mix[i])
    if (r.chance(0.6)) add(r.int(0, n - 1), r.int(0, n - 1))
    while (size && paths.size < n) add(r.int(0, n - 1), r.int(0, n - 1))
    return { n, paths: r.shuffle([...paths.values()]) }
  },
  worst: (n) => ({ n, paths: nodesOf(n - 1).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'close-one-path-at-a-time',
      name: 'Close each path and look for a detour',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'With m paths there are up to m searches, and each of them may walk through all the places and paths of its part of the park.',
      idea: [
        'Pick a path, say the one between `a` and `b`, and close it. If you can still get from `a` to `b`, then this detour together with the closed path makes a round walk.',
        'Do that with every path. For each, a search begins at `a`, marks everything it can reach without the closed path, and stops if it comes to `b`.',
      ],
      right: 'Every round walk contains some path, and if you close this one, the rest of the round is a detour. So it is noticed when it is the turn of this path. And a detour is only found where there really is a round.',
      use: 'When you want to know for one given path whether it lies on a round. For all paths together it repeats far too much.',
      views: { park: { type: 'graph', label: 'the closed path is dashed' }, reached: { type: 'set', label: 'reached without the closed path' } },
      *steps({ n, paths }) {
        const near = nearOf(n, paths), nodes = nodesOf(n)
        const draw = (at, say, tone = {}, lines = {}, reached = []) => ({ at, say, park: { nodes, edges: paths, tone, paths: lines }, reached: { cells: reached, tone: tone.good ? { good: reached.filter((x) => tone.good.includes(x)) } : {} } })
        yield draw('begin', 'Write down for each place which others a path leads to.')
        for (const [a, b] of paths) {
          const from = { [a]: null }, stack = [a], reached = [a], used = []
          let found = false
          yield draw('close', `Close the path between ${a} and ${b}. Can you still get from ${a} to ${b}?`, { now: [a, b] }, { gone: [[a, b]] }, [a])
          while (stack.length && !found) {
            const place = stack.pop()
            for (const other of near[place]) {
              if (other in from || (place === a && other === b)) continue
              from[other] = place
              stack.push(other)
              reached.push(other)
              used.push([place, other])
              if (other === b) { found = true; break }
            }
          }
          if (found) {
            const way = [b]
            while (from[way[0]] !== null) way.unshift(from[way[0]])
            yield draw('detour', `Yes, over ${list(way.slice(1, -1))}. With the closed path this is a round walk, so the answer is true.`, { good: way }, { good: way.slice(1).map((x, i) => [way[i], x]), now: [[a, b]] }, reached)
            return true
          }
          yield draw('search', reached.length === 1 ? `No. From ${a} no other path leads away. So this one lies on no round.` : `No. From ${a} you only get to ${list(reached.slice(1))}. So this path lies on no round.`, { kept: reached, bad: [b] }, { gone: [[a, b]], kept: used }, reached)
        }
        yield draw('end', paths.length ? 'No path has a detour. There is no round walk: false.' : 'There are no paths at all, so there is no round walk: false.')
        return false
      },
      code: {
        python: `
def has_round_walk(n, paths):
    near = [[] for _ in range(n)]              #@ begin
    for a, b in paths:                         #@ begin
        near[a].append(b)                      #@ begin
        near[b].append(a)                      #@ begin

    def detour(a, b):
        found = {a}                            #@ close
        stack = [a]                            #@ close
        while stack:                           #@ search
            place = stack.pop()                #@ search
            for other in near[place]:          #@ search
                if other in found or (place == a and other == b):   #@ search
                    continue                   #@ search
                if other == b:                 #@ detour
                    return True                #@ detour
                found.add(other)               #@ search
                stack.append(other)            #@ search
        return False                           #@ search

    return any(detour(a, b) for a, b in paths)   #@ end
`,
        js: `
function hasRoundWalk(n, paths) {
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of paths) {                //@ begin
    near[a].push(b);                           //@ begin
    near[b].push(a);                           //@ begin
  }

  function detour(a, b) {
    const found = new Set([a]);                //@ close
    const stack = [a];                         //@ close
    while (stack.length > 0) {                 //@ search
      const place = stack.pop();               //@ search
      for (const other of near[place]) {       //@ search
        if (found.has(other) || (place === a && other === b)) continue;   //@ search
        if (other === b) return true;          //@ detour
        found.add(other);                      //@ search
        stack.push(other);                     //@ search
      }
    }
    return false;                              //@ search
  }

  return paths.some(([a, b]) => detour(a, b)); //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasRoundWalk(int n, int[][] paths) {
    List<List<Integer>> near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
    for (int[] path : paths) {                 //@ begin
      near.get(path[0]).add(path[1]);          //@ begin
      near.get(path[1]).add(path[0]);          //@ begin
    }
    for (int[] path : paths) {                 //@ end
      if (detour(near, path[0], path[1])) return true;   //@ end
    }
    return false;                              //@ end
  }

  private static boolean detour(List<List<Integer>> near, int a, int b) {
    boolean[] found = new boolean[near.size()];   //@ close
    found[a] = true;                           //@ close
    Deque<Integer> stack = new ArrayDeque<>(); //@ close
    stack.push(a);                             //@ close
    while (!stack.isEmpty()) {                 //@ search
      int place = stack.pop();                 //@ search
      for (int other : near.get(place)) {      //@ search
        if (found[other] || (place == a && other == b)) continue;   //@ search
        if (other == b) return true;           //@ detour
        found[other] = true;                   //@ search
        stack.push(other);                     //@ search
      }
    }
    return false;                              //@ search
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool detour(const vector<vector<int>>& near, int a, int b) {
  vector<bool> found(near.size(), false);      //@ close
  found[a] = true;                             //@ close
  vector<int> stack{a};                        //@ close
  while (!stack.empty()) {                     //@ search
    int place = stack.back();                  //@ search
    stack.pop_back();                          //@ search
    for (int other : near[place]) {            //@ search
      if (found[other] || (place == a && other == b)) continue;   //@ search
      if (other == b) return true;             //@ detour
      found[other] = true;                     //@ search
      stack.push_back(other);                  //@ search
    }
  }
  return false;                                //@ search
}

bool hasRoundWalk(int n, const vector<vector<int>>& paths) {
  vector<vector<int>> near(n);                 //@ begin
  for (const auto& path : paths) {             //@ begin
    near[path[0]].push_back(path[1]);          //@ begin
    near[path[1]].push_back(path[0]);          //@ begin
  }
  for (const auto& path : paths) {             //@ end
    if (detour(near, path[0], path[1])) return true;   //@ end
  }
  return false;                                //@ end
}
`,
      },
    },
    {
      id: 'walk-and-know-where-from',
      name: 'Walk and remember where you came from',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each place is visited once at most, and each of the m paths is seen from both of its ends.',
      idea: [
        'Walk through the park and mark every place you find. Next to the mark write from which place you came there.',
        'At a place, look along all its paths. The one you came by is skipped. If any other path leads to a marked place, there are two different ways to that place, and together they make a round walk.',
        'If a part of the park is done without that, go on with a place that has no mark yet, until none is left.',
      ],
      right: 'Without a round there is only one way to each place, so apart from the path you came by, everything ahead is unmarked. With a round, one of its places is found first, and the walk spreads along the ring. The two sides must meet somewhere, and there a path leads to a mark.',
      use: 'When you have the lists of neighbours anyway, or want to name the round: follow the notes back from both places until they meet.',
      views: { park: { type: 'graph', label: 'places and paths' }, before: { type: 'row', label: 'for each place: from where you came' }, stack: { type: 'stack', label: 'marked, still to be visited' } },
      *steps({ n, paths }) {
        const near = nearOf(n, paths), nodes = nodesOf(n), before = Array(n).fill(null), stack = [], done = []
        const tree = () => nodes.filter((x) => before[x] !== null && before[x] !== x).map((x) => [before[x], x])
        const draw = (at, say, tone = {}, lines = {}) => { const all = { kept: done, pair: stack, ...tone }; return { at, say, park: { nodes, edges: paths, tone: all, paths: { pair: tree(), ...lines } }, before: { cells: before.map((x) => (x ?? '–')), tone: all }, stack: { cells: stack, tone: { pair: places(stack) } } } }
        yield draw('begin', 'Write down for each place where its paths lead. No place is marked.')
        for (const start of nodes) {
          if (before[start] !== null) continue
          before[start] = start
          stack.push(start)
          yield draw('start', `${start} has no mark. Begin a walk there. You came from nowhere, so note ${start} itself.`, { now: [start] })
          while (stack.length) {
            const place = stack.pop(), fresh = []
            for (const other of near[place]) {
              if (other === before[place]) continue
              if (before[other] !== null) {
                yield draw(['visit', 'round'], `Visit ${place}. A path leads to ${other}, which is marked, and you did not come from there. This closes a round: true.`, { good: [place, other] }, { good: [[place, other]] })
                return true
              }
              before[other] = place
              stack.push(other)
              fresh.push(other)
            }
            const came = before[place] === place ? '' : ` You came from ${before[place]}, so skip that path.`
            yield draw(['visit', ...(came ? ['skip'] : []), ...(fresh.length ? ['mark'] : [])], `Visit ${place}.${came} ${fresh.length ? `Mark ${list(fresh)} and note ${place} there.` : 'No other path leads away.'}`, { now: [place] }, { now: fresh.map((x) => [place, x]) })
            done.push(place)
          }
        }
        yield draw('end', 'All places are visited, and no path led to a mark in a new way. The answer is false.')
        return false
      },
      code: {
        python: `
def has_round_walk(n, paths):
    near = [[] for _ in range(n)]              #@ begin
    for a, b in paths:                         #@ begin
        near[a].append(b)                      #@ begin
        near[b].append(a)                      #@ begin

    before = [None] * n                        #@ begin
    for start in range(n):
        if before[start] is not None:
            continue
        before[start] = start                  #@ start
        stack = [start]                        #@ start
        while stack:
            place = stack.pop()                #@ visit
            for other in near[place]:          #@ visit
                if other == before[place]:     #@ visit
                    continue                   #@ skip
                if before[other] is not None:  #@ round
                    return True                #@ round
                before[other] = place          #@ mark
                stack.append(other)            #@ mark

    return False                               #@ end
`,
        js: `
function hasRoundWalk(n, paths) {
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of paths) {                //@ begin
    near[a].push(b);                           //@ begin
    near[b].push(a);                           //@ begin
  }

  const before = Array(n).fill(null);          //@ begin
  for (let start = 0; start < n; start++) {
    if (before[start] !== null) continue;
    before[start] = start;                     //@ start
    const stack = [start];                     //@ start
    while (stack.length > 0) {
      const place = stack.pop();               //@ visit
      for (const other of near[place]) {       //@ visit
        if (other === before[place]) continue; //@ visit skip
        if (before[other] !== null) return true;   //@ round
        before[other] = place;                 //@ mark
        stack.push(other);                     //@ mark
      }
    }
  }

  return false;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasRoundWalk(int n, int[][] paths) {
    List<List<Integer>> near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
    for (int[] path : paths) {                 //@ begin
      near.get(path[0]).add(path[1]);          //@ begin
      near.get(path[1]).add(path[0]);          //@ begin
    }

    int[] before = new int[n];                 //@ begin
    Arrays.fill(before, -1);                   //@ begin
    for (int start = 0; start < n; start++) {
      if (before[start] != -1) continue;
      before[start] = start;                   //@ start
      Deque<Integer> stack = new ArrayDeque<>();   //@ start
      stack.push(start);                       //@ start
      while (!stack.isEmpty()) {
        int place = stack.pop();               //@ visit
        for (int other : near.get(place)) {    //@ visit
          if (other == before[place]) continue;   //@ visit skip
          if (before[other] != -1) return true;   //@ round
          before[other] = place;               //@ mark
          stack.push(other);                   //@ mark
        }
      }
    }

    return false;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasRoundWalk(int n, const vector<vector<int>>& paths) {
  vector<vector<int>> near(n);                 //@ begin
  for (const auto& path : paths) {             //@ begin
    near[path[0]].push_back(path[1]);          //@ begin
    near[path[1]].push_back(path[0]);          //@ begin
  }

  vector<int> before(n, -1);                   //@ begin
  for (int start = 0; start < n; start++) {
    if (before[start] != -1) continue;
    before[start] = start;                     //@ start
    vector<int> stack{start};                  //@ start
    while (!stack.empty()) {
      int place = stack.back();                //@ visit
      stack.pop_back();                        //@ visit
      for (int other : near[place]) {          //@ visit
        if (other == before[place]) continue;  //@ visit skip
        if (before[other] != -1) return true;  //@ round
        before[other] = place;                 //@ mark
        stack.push_back(other);                //@ mark
      }
    }
  }

  return false;                                //@ end
}
`,
      },
    },
    {
      id: 'lay-the-paths-one-by-one',
      name: 'Lay the paths one after the other',
      time: 'O(n + m · α(n))', space: 'O(n)',
      cost: 'Two climbs for each of the m paths, and each takes α(n) steps on average, which is never more than 4 in practice. It stops at the first path that closes a round.',
      idea: [
        'Begin with a park without paths, where every place is a part of its own. Then lay the paths in the order of the list. A path between two different parts makes one part of them.',
        'But if both ends are in the same part already, you could get from one to the other before. The new path closes a round.',
        'For the parts, each place knows a `parent`, and the place at the top stands for the whole part. When two parts become one, the top of the smaller part gets the other one as its parent.',
      ],
      right: 'As long as no round is closed, there is exactly one way between any two places of a part. A path between two parts cannot close a round, as there was no way between its ends. A path inside a part always does. So the first of that kind decides it, and without one there is no round.',
      use: 'The shortest solution if the paths come as a list: no lists of neighbours, no walk. It also names the path that is one too many.',
      views: { park: { type: 'graph', label: 'the paths laid so far' }, parts: { type: 'sets', label: 'the parts of the park' } },
      *steps({ n, paths }) {
        const parent = nodesOf(n), size = Array(n).fill(1), nodes = nodesOf(n)
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const draw = (at, say, k, tone = {}, lines = {}) => ({ at, say, park: { nodes, edges: paths.slice(0, k), tone, paths: lines }, parts: { parent, tone } })
        yield draw('begin', `No path is laid yet, so the park has ${n} parts.`, 0)
        for (const [i, [a, b]] of paths.entries()) {
          const [p, q] = [top(a), top(b)]
          if (p === q) {
            yield draw('round', `Lay ${a}–${b}. Both places are in the part of ${p} already. So there was a way between them, and this path closes the round: true.`, i + 1, { good: [a, b] }, { good: [[a, b]] })
            return true
          }
          const [large, small] = size[p] < size[q] ? [q, p] : [p, q], note = size[p] === size[q] ? 'Both are equally large' : `The part of ${small} is smaller`
          parent[small] = large
          size[large] += size[small]
          yield draw(large === q ? ['join', 'swap'] : 'join', `Lay ${a}–${b}. It joins the parts of ${p} and ${q}. ${note}, so ${small} goes below ${large}.`, i + 1, { now: [a, b] }, { now: [[a, b]] })
        }
        yield draw('end', paths.length ? 'Each path joined two different parts. No round was closed: false.' : 'There are no paths, so there is no round: false.', paths.length)
        return false
      },
      code: {
        python: `
def has_round_walk(n, paths):
    parent = list(range(n))                    #@ begin
    size = [1] * n                             #@ begin

    def top(place):
        while parent[place] != place:
            parent[place] = parent[parent[place]]
            place = parent[place]
        return place

    for a, b in paths:
        a, b = top(a), top(b)                  #@ round
        if a == b:                             #@ round
            return True                        #@ round
        if size[a] < size[b]:                  #@ join
            a, b = b, a                        #@ swap
        parent[b] = a                          #@ join
        size[a] += size[b]                     #@ join

    return False                               #@ end
`,
        js: `
function hasRoundWalk(n, paths) {
  const parent = Array.from({ length: n }, (_, place) => place);   //@ begin
  const size = Array(n).fill(1);               //@ begin

  function top(place) {
    while (parent[place] !== place) {
      parent[place] = parent[parent[place]];
      place = parent[place];
    }
    return place;
  }

  for (const [from, to] of paths) {
    let a = top(from), b = top(to);            //@ round
    if (a === b) return true;                  //@ round
    if (size[a] < size[b]) [a, b] = [b, a];    //@ join swap
    parent[b] = a;                             //@ join
    size[a] += size[b];                        //@ join
  }

  return false;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasRoundWalk(int n, int[][] paths) {
    int[] parent = new int[n], size = new int[n];   //@ begin
    for (int i = 0; i < n; i++) parent[i] = i; //@ begin
    Arrays.fill(size, 1);                      //@ begin

    for (int[] path : paths) {
      int a = top(parent, path[0]), b = top(parent, path[1]);   //@ round
      if (a == b) return true;                 //@ round
      if (size[a] < size[b]) {                 //@ join
        int t = a; a = b; b = t;               //@ swap
      }
      parent[b] = a;                           //@ join
      size[a] += size[b];                      //@ join
    }

    return false;                              //@ end
  }

  private static int top(int[] parent, int place) {
    while (parent[place] != place) {
      parent[place] = parent[parent[place]];
      place = parent[place];
    }
    return place;
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int place) {
  while (parent[place] != place) {
    parent[place] = parent[parent[place]];
    place = parent[place];
  }
  return place;
}

bool hasRoundWalk(int n, const vector<vector<int>>& paths) {
  vector<int> parent(n), size(n, 1);           //@ begin
  iota(parent.begin(), parent.end(), 0);       //@ begin

  for (const auto& path : paths) {
    int a = top(parent, path[0]), b = top(parent, path[1]);   //@ round
    if (a == b) return true;                   //@ round
    if (size[a] < size[b]) swap(a, b);         //@ join swap
    parent[b] = a;                             //@ join
    size[a] += size[b];                        //@ join
  }

  return false;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the way back for a round',
      js: `
function hasRoundWalk(n, paths) {
  const near = Array.from({ length: n }, () => []), marked = Array(n).fill(false);
  for (const [a, b] of paths) { near[a].push(b); near[b].push(a); }
  for (let start = 0; start < n; start++) {
    if (marked[start]) continue;
    marked[start] = true;
    const stack = [start];
    while (stack.length) for (const other of near[stack.pop()]) {
      if (marked[other]) return true;
      marked[other] = true;
      stack.push(other);
    }
  }
  return false;
}
`,
    },
    {
      name: 'Walks only where place 0 leads',
      js: `
function hasRoundWalk(n, paths) {
  const near = Array.from({ length: n }, () => []), before = Array(n).fill(null), stack = [0];
  for (const [a, b] of paths) { near[a].push(b); near[b].push(a); }
  before[0] = 0;
  while (stack.length) {
    const place = stack.pop();
    for (const other of near[place]) {
      if (other === before[place]) continue;
      if (before[other] !== null) return true;
      before[other] = place;
      stack.push(other);
    }
  }
  return false;
}
`,
    },
    {
      name: 'Counts the paths only',
      js: `
function hasRoundWalk(n, paths) {
  return paths.length >= n;
}
`,
    },
    {
      name: 'Searches for three places in a ring',
      js: `
function hasRoundWalk(n, paths) {
  const near = Array.from({ length: n }, () => new Set());
  for (const [a, b] of paths) { near[a].add(b); near[b].add(a); }
  return paths.some(([a, b]) => [...near[a]].some((c) => near[b].has(c)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the way back as a round', text: 'The place you came from is always marked. If every mark counts, a single path is already a round. Carry along where you came from and leave out just this one path.', wrong: 'Takes the way back for a round', shows: { n: 2, paths: [[0, 1]] } },
    { title: 'Visiting one part of the park only', text: 'A walk from place 0 sees only what hangs together with it. Begin again at every place that has no mark, or lay the paths one by one, where no starting place is needed.', wrong: 'Walks only where place 0 leads', shows: { n: 4, paths: [[1, 2], [2, 3], [3, 1]] } },
    { title: 'Trusting the number of paths', text: 'With `n` or more paths a round is certain. But fewer paths prove nothing: they can form a ring in one part while other places have none.', wrong: 'Counts the paths only', shows: { n: 5, paths: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Testing short rounds only', text: 'Two neighbours with a common neighbour make a round of three. Longer ones have no such pair and slip through.', wrong: 'Searches for three places in a ring', shows: { n: 4, paths: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
  ],
  questions: [
    { q: 'Why does the solution for arrows not work here, and the other way round?', a: 'Along an arrow you cannot go back, so a mark alone says little there, and you need to know whether a point is still open. Without direction every second way to a point closes a round, but the path you came by must be left out.' },
    { q: 'What is a graph without rounds called?', a: 'A forest, and if it also hangs together in one piece, a tree. A tree with `n` places has exactly `n - 1` paths. One more path always closes a round, one fewer leaves it in two pieces.' },
    { q: 'Can I decide it by counting after all?', a: 'Yes, if you count the parts too. Without a round each path lowers the number of parts by one. So there is no round exactly when the number of parts is `n` minus the number of paths.' },
    { q: 'What if two paths may join the same two places?', a: 'Then going there by one and back by the other is a round. In the walk you have to remember the number of the path you came by, not the place. Laying the paths one by one works without a change.' },
    { q: 'How does this help to build a cheap network?', a: 'Lay the cheapest path first, then the next, and leave out each one that would close a round. At the end everything is joined at the lowest price. This is the method of Kruskal.' },
  ],
  related: ['is-there-a-circle-of-arrows', 'are-two-points-in-one-group', 'count-connected-groups', 'walk-a-graph-to-the-end-first'],
}
