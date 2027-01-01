const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const courses = (x) => (x === 1 ? '1 course' : `${x} courses`)
// Names the courses as long as there are only a few
const named = (list) => (list.length > 4 ? courses(list.length) : `${list.length > 1 ? 'the courses' : 'the course'} ${said(list.map(([a, b]) => `${Math.min(a, b)}–${Math.max(a, b)}`).sort())}`)
const linksOf = (paths) => { const links = range(0, paths.length + 1).map(() => []); for (const [a, b] of paths) { links[a]?.push(b); links[b]?.push(a) } return links }
function search(links, start, cut = []) {
  const up = links.map(() => -1), far = links.map(() => -1), order = [start]
  far[start] = 0
  for (const v of order) for (const w of links[v]) if (far[w] < 0 && !cut[w]) { far[w] = far[v] + 1; up[w] = v; order.push(w) }
  return { up, far, order }
}
// The park as a tree that hangs from bench 0
function park(paths) {
  const links = linksOf(paths), { up, order } = search(links, 0), kids = links.map(() => []), cells = range(0, links.length)
  for (const v of order.slice(1)) kids[up[v]].push(v)
  const below = (v) => [v, ...kids[v].flatMap(below)]
  return { links, up, order, below, tree: (tone = {}, notes) => ({ cells, kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}

export default {
  rank: 498,
  title: 'Count the pairs of nodes at distance k',
  known: ['centroid decomposition', 'number of paths of length k in a tree'],
  also: ['count node pairs at distance k in a tree', 'paths with exactly k edges', 'divide and conquer on a tree', 'distance k in tree'],
  level: 'very hard',
  tags: ['tree', 'centroids', 'divide and conquer', 'counting', 'breadth-first search'],
  topics: ['trees', 'divide-conquer', 'graph-traversal'],
  about: 'Count how many pairs of nodes in a tree are exactly k lines apart, without starting a search at every single node.',

  task: [
    'A running club trains in a park. The benches are numbered from 0, and `paths` lists the paths between them as pairs `[a, b]`. There is exactly one way from any bench to any other, so n paths join n + 1 benches.',
    'A course begins at one bench, ends at another and is exactly `k` paths long. Nobody turns round on the way, so no path is used twice. A course and the same course in the other direction count as one. Return the number of courses.',
  ],
  call: {
    name: 'countCourses',
    takes: {
      paths: { type: 'int[][]', label: 'Paths between benches', min: 0, max: 19999, least: 0, upTo: 19999, most: 8 },
      k: { type: 'int', label: 'Length of a course (k)', min: 1, max: 20000 },
    },
    gives: 'int',
    valid({ paths }) {
      const n = paths.length + 1
      if (paths.some((p) => p.length !== 2)) return 'Each path joins two benches.'
      if (paths.some((p) => p.some((v) => v >= n))) return `With ${n - 1} paths there are only the benches 0 to ${n - 1}.`
      if (search(linksOf(paths), 0).order.length < n) return 'Some bench cannot be reached, or the paths make a round. There has to be exactly one way between any two benches.'
      return undefined
    },
  },
  examples: [
    { in: { paths: [[0, 1], [2, 0], [3, 0], [1, 4], [5, 2], [4, 6], [7, 4]], k: 3 }, out: 6, why: 'The courses with three paths are 0–6, 0–7, 1–5, 2–4, 3–4 and 3–5. From 0 to 6 it goes over 1 and 4.' },
    { in: { paths: [[2, 0], [1, 2], [2, 3], [4, 2]], k: 2 }, out: 6, why: 'All four paths meet at bench 2. Any two of the other benches 0, 1, 3 and 4 are two paths apart, and that makes six pairs.' },
    { in: { paths: [[1, 0], [1, 2]], k: 3 }, out: 0, why: 'The longest way here has two paths.' },
  ],
  limits: [
    { is: '0 to 19,999 paths', so: 'A search from each of the 20,000 benches comes to 400 million steps in the worst case.' },
    { is: 'k from 1 to 20,000', so: 'The length may be larger than any way in the park. Then the answer is 0.' },
  ],
  hints: [
    'Choose one bench and look only at the courses that go over it. Each has two arms that begin there. What must hold for the lengths of the two arms?',
    'Two arms have to lie in different parts, or the runner would turn round at the bench. How do you count the pairs without comparing every bench with every other?',
    'After all courses over a bench are counted, take it out. The park falls into pieces, and each piece is the same question again. Which bench makes the pieces small?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'benches, a line is a path' } },
    *steps({ paths }) {
      const { tree } = park(paths), draw = (say, tone, notes) => ({ say, tree: tree(tone, notes) })
      yield draw('Eight benches and seven paths. A course has to be exactly 3 paths long.')
      yield draw('From 5 over 2 and 0 to 1 are three paths. That is a course.', { good: [5, 2, 0, 1] })
      yield draw('From 1 to 5 it is the same course in the other direction. It does not count a second time.', { gone: [5, 2, 0, 1] })
      yield draw('From 5 to 4 are four paths, that is too long.', { bad: [5, 2, 0, 1, 4] })
      yield draw('From 3 to 0, on to 2 and back to 0 would be three paths too. But turning round is not allowed, so this is no course.', { bad: [3, 0, 2] })
      yield draw('The courses are 0–6, 0–7, 1–5, 2–4, 3–4 and 3–5. The answer is their number, 6.')
    },
  },
  cases: [
    { name: 'One bench, no path', in: { paths: [], k: 20000 } },
    { name: 'Length 1 counts the paths', in: { paths: [[0, 3], [3, 1], [3, 5], [5, 2], [5, 4]], k: 1 } },
    { name: 'Seven benches in a row', in: { paths: [[0, 4], [4, 2], [2, 6], [6, 1], [1, 5], [5, 3]], k: 4 } },
    { name: 'The whole row, one course', in: { paths: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], k: 5 } },
    { name: 'Longer than the longest way', in: { paths: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], k: 6 } },
    { name: 'Two bushes and a way between', in: { paths: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [5, 6], [5, 7], [5, 8]], k: 3 } },
    { name: 'Three arms of the same length', in: { paths: [[6, 0], [0, 1], [1, 2], [6, 3], [3, 4], [6, 5], [5, 7]], k: 4 } },
    { name: 'Bench 0 far outside', in: { paths: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [3, 6], [6, 7]], k: 2 } },
  ],
  large: [1000, 19999],
  random(r, n) {
    const count = n === undefined ? r.int(1, 8) : n, near = r.chance(0.5), names = r.shuffle(range(0, count + 1))
    return {
      paths: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })),
      k: n === undefined ? r.int(1, 4) : r.int(2, near ? Math.max(2, count >> 3) : 12),
    }
  },
  worst: (n) => ({ paths: range(0, n).map((i) => [i, i + 1]), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'search-from-every-bench',
      name: 'Search from every bench',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One search may visit the whole park, and there is one for each bench.',
      idea: [
        'Stand at a bench and go outwards ring by ring: first all benches one path away, then all that are two paths away. After k rings count how many are in the ring.',
        'Do that from each bench. Every course is then found from both of its ends, so halve the sum at the end.',
      ],
      right: 'There is only one way between two benches, so a bench in ring k is the end of exactly one course from here. Nothing is missed, because each bench is the start once, and halving takes care of the two directions.',
      use: 'For small trees, and when k is very small, because then each search stays small. Also as a check for the quicker ways.',
      views: { tree: { type: 'tree', label: 'below: paths from the orange bench' } },
      *steps({ paths, k }) {
        const { tree, links } = park(paths), n = links.length
        let ends = 0
        yield { at: 'begin', say: `Take each of the ${n === 1 ? 'benches' : `${n} benches`} as the start once and look which benches are ${k} path${k > 1 ? 's' : ''} away.`, vars: { ends }, tree: tree({}, {}) }
        for (let start = 0; start < n; start++) {
          const { far, order } = search(links, start), hit = order.filter((v) => far[v] === k), way = order.filter((v) => v !== start && far[v] < k)
          ends += hit.length
          yield { at: ['ring', 'count'], say: hit.length ? `Start at ${start}: ${said(hit)} ${hit.length > 1 ? 'are' : 'is'} exactly ${k} away. That makes ${ends} so far.` : `Start at ${start}: no bench is exactly ${k} away.`, vars: { start, ends }, tree: tree({ now: [start], pair: way, good: hit, gone: order.filter((v) => far[v] > k) }, Object.fromEntries(order.filter((v) => v !== start && far[v] <= k).map((v) => [v, far[v]]))) }
        }
        yield { at: 'end', say: `Each course was found from both ends, so half of ${ends} is the answer: ${ends / 2}.`, vars: { ends }, tree: tree({}, {}) }
        return ends / 2
      },
      code: {
        python: `
def count_courses(paths, k):
    links = [[] for _ in range(len(paths) + 1)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    ends = 0                                  #@ begin
    for start in range(len(links)):
        ring = [(start, -1)]
        for _ in range(k):
            ring = [(y, x) for x, before in ring
                    for y in links[x] if y != before]   #@ ring
            if not ring:
                break
        ends += len(ring)                     #@ count
    return ends // 2                          #@ end
`,
        js: `
function countCourses(paths, k) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const up = Array(n), far = Array(n);
  let ends = 0;                               //@ begin
  for (let start = 0; start < n; start++) {
    const line = [start];
    up[start] = -1;
    far[start] = 0;
    for (let i = 0; i < line.length; i++) {
      const x = line[i];
      if (far[x] === k) {
        ends++;                               //@ count
        continue;
      }
      for (const y of links[x]) {
        if (y === up[x]) continue;
        up[y] = x;
        far[y] = far[x] + 1;                  //@ ring
        line.push(y);
      }
    }
  }
  return ends / 2;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countCourses(int[][] paths, int k) {
    int n = paths.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] path : paths) {
      links.get(path[0]).add(path[1]);
      links.get(path[1]).add(path[0]);
    }
    int[] line = new int[n], up = new int[n], far = new int[n];
    int ends = 0;                                   //@ begin
    for (int start = 0; start < n; start++) {
      line[0] = start;
      up[start] = -1;
      far[start] = 0;
      for (int i = 0, end = 1; i < end; i++) {
        int x = line[i];
        if (far[x] == k) {
          ends++;                                   //@ count
          continue;
        }
        for (int y : links.get(x)) {
          if (y == up[x]) continue;
          up[y] = x;
          far[y] = far[x] + 1;                      //@ ring
          line[end++] = y;
        }
      }
    }
    return ends / 2;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countCourses(const vector<vector<int>>& paths, int k) {
  int n = paths.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& path : paths) {
    links[path[0]].push_back(path[1]);
    links[path[1]].push_back(path[0]);
  }
  vector<int> line(n), up(n), far(n);
  int ends = 0;                                     //@ begin
  for (int start = 0; start < n; start++) {
    line[0] = start;
    up[start] = -1;
    far[start] = 0;
    for (int i = 0, end = 1; i < end; i++) {
      int x = line[i];
      if (far[x] == k) {
        ends++;                                     //@ count
        continue;
      }
      for (int y : links[x]) {
        if (y == up[x]) continue;
        up[y] = x;
        far[y] = far[x] + 1;                        //@ ring
        line[end++] = y;
      }
    }
  }
  return ends / 2;                                  //@ end
}
`,
      },
    },
    {
      id: 'cut-at-the-balance-point',
      name: 'Count over one bench, then cut there',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'After each cut every piece has at most half of the benches. So a bench is looked at in about log₂ n rounds and is alone after that.',
      idea: [
        'Every course either goes over a certain bench or stays on one side of it. So take one bench, count all courses over it, take it out and do the same in each piece that is left.',
        'A course over the bench has two arms. If one is `d` paths long, the other has to be `k − d`. Go through the parts round the bench one after the other and keep a row `seen`: how many benches of earlier parts are 0, 1, 2 … paths away. For a new bench at distance `d` add `seen[k − d]`.',
        'Put a part into the row only when it is counted through. Then two arms never come from the same part.',
        'Cut at the balance point, the bench where no piece keeps more than half. It is found by counting from the ends.',
      ],
      right: 'Take any course and the first of its benches that is ever cut out. Until then the whole course lies in one piece, so it is counted in this round: its two arms lie in different parts, and the later one finds the earlier one in the row. After the cut the course is torn, so it is never counted again.',
      use: 'For almost all questions about ways in a tree: ways of a given length, ways below a limit, the nearest marked node. Only what is kept in the row changes.',
      views: { tree: { type: 'tree', label: 'orange: the point, below: paths to it' }, seen: { type: 'row', label: 'benches seen so far, by paths from the point' } },
      *steps({ paths, k }) {
        const { tree, links } = park(paths), n = links.length, cut = Array(n).fill(false), pieces = [0], off = new Set(), none = Array(Math.min(k, n - 1) + 1).fill(0)
        let total = 0
        const draw = (at, say, tone = {}, notes = {}, cells = none, marks = {}) => ({ at, say, vars: { total }, tree: tree({ gone: [...off], ...tone }, notes), seen: { cells: [...cells], tone: marks } })
        yield draw('begin', 'Begin with the whole park as one piece. Look for a bench to cut at, and count the courses over it before the cut.')
        while (pieces.length) {
          const { order, up } = search(links, pieces.pop(), cut)
          if (order.length <= k) {
            for (const v of order) off.add(v)
            yield draw('small', `The piece with ${said(order)} has ${order.length === 1 ? 'one bench' : `${order.length} benches`}. A course of ${k} needs ${k + 1}, so leave it.`)
            continue
          }
          const size = links.map(() => 1)
          let i = order.length - 1
          for (; 2 * size[order[i]] < order.length; i--) size[up[order[i]]] += size[order[i]]
          const point = order[i], seen = [1, ...Array(k).fill(0)], arms = [[point]]
          cut[point] = true
          yield draw('point', `${order.length === n ? 'All' : 'The piece has'} ${order.length} benches${order.length === n ? ' in one piece' : `: ${said(order)}`}. Bench ${point} is a balance point. It is 0 paths from itself, so the row begins with 1.`, { now: [point] }, {}, seen, { now: [0] })
          for (const w of links[point]) {
            if (cut[w]) continue
            pieces.push(w)
            const part = search(links, w, cut), line = part.order.filter((x) => part.far[x] < k), far = (x) => part.far[x] + 1, found = [], used = new Set()
            for (const x of line) for (const a of arms[k - far(x)] ?? []) { found.push([a, x]); used.add(k - far(x)) }
            total += found.length
            const notes = Object.fromEntries(line.map((x) => [x, far(x)])), ends = new Set(found.flat())
            yield draw('match', found.length ? `New part over ${w}. With the benches seen before, ${named(found)} ${found.length > 1 ? 'have' : 'has'} arms that add up to ${k}. Total ${total}.` : `New part over ${w}. No arm in it adds up to ${k} with one seen before.`, { now: [point], pair: line.filter((x) => !ends.has(x)), good: [...ends].filter((x) => x !== point), kept: arms.flat().filter((x) => x !== point && !ends.has(x)) }, notes, seen, { good: [...used] })
            for (const x of line) { seen[far(x)]++; (arms[far(x)] ??= []).push(x) }
            yield draw('add', `Now put this part into the row: ${line.length === 1 ? `${w} is 1 path away` : `${line.length} benches, 1 to ${Math.max(...line.map(far))} paths away`}.`, { now: [point], kept: arms.flat().filter((x) => x !== point) }, notes, seen, { now: [...new Set(line.map(far))] })
          }
          off.add(point)
        }
        yield draw('end', `No piece is left. Together that makes ${courses(total)}.`)
        return total
      },
      code: {
        python: `
def count_courses(paths, k):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    cut, size = [False] * n, [0] * n
    up, far = [-1] * n, [0] * n
    pieces, total = [0], 0                    #@ begin
    while pieces:
        order = [pieces.pop()]
        up[order[0]] = -1
        for v in order:
            size[v] = 1
            for w in links[v]:
                if w != up[v] and not cut[w]:
                    up[w] = v
                    order.append(w)
        if len(order) <= k:
            continue                          #@ small
        i = len(order) - 1
        while 2 * size[order[i]] < len(order):
            size[up[order[i]]] += size[order[i]]
            i -= 1

        point = order[i]                      #@ point
        cut[point] = True
        seen = [1] + [0] * k
        for w in links[point]:
            if cut[w]:
                continue
            pieces.append(w)
            up[w], far[w] = point, 1
            part = [w]
            for x in part:
                total += seen[k - far[x]]     #@ match
                if far[x] == k:
                    continue
                for y in links[x]:
                    if y != up[x] and not cut[y]:
                        up[y], far[y] = x, far[x] + 1
                        part.append(y)
            for x in part:
                seen[far[x]] += 1             #@ add
    return total                              #@ end
`,
        js: `
function countCourses(paths, k) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const cut = Array(n).fill(false), size = Array(n).fill(0);
  const up = Array(n).fill(-1), far = Array(n).fill(0);
  const pieces = [0];                         //@ begin
  let total = 0;
  while (pieces.length) {
    const order = [pieces.pop()];
    up[order[0]] = -1;
    for (let j = 0; j < order.length; j++) {
      const v = order[j];
      size[v] = 1;
      for (const w of links[v]) {
        if (w === up[v] || cut[w]) continue;
        up[w] = v;
        order.push(w);
      }
    }
    if (order.length <= k) continue;          //@ small
    let i = order.length - 1;
    for (; 2 * size[order[i]] < order.length; i--) size[up[order[i]]] += size[order[i]];

    const point = order[i];                   //@ point
    cut[point] = true;
    const seen = Array(k + 1).fill(0);
    seen[0] = 1;
    for (const w of links[point]) {
      if (cut[w]) continue;
      pieces.push(w);
      up[w] = point;
      far[w] = 1;
      const part = [w];
      for (let j = 0; j < part.length; j++) {
        const x = part[j];
        total += seen[k - far[x]];            //@ match
        if (far[x] === k) continue;
        for (const y of links[x]) {
          if (y === up[x] || cut[y]) continue;
          up[y] = x;
          far[y] = far[x] + 1;
          part.push(y);
        }
      }
      for (const x of part) seen[far[x]]++;   //@ add
    }
  }
  return total;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countCourses(int[][] paths, int k) {
    int n = paths.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] path : paths) {
      links.get(path[0]).add(path[1]);
      links.get(path[1]).add(path[0]);
    }
    boolean[] cut = new boolean[n];
    int[] size = new int[n], up = new int[n], far = new int[n], line = new int[n];
    Deque<Integer> pieces = new ArrayDeque<>();
    pieces.push(0);                                 //@ begin
    int total = 0;
    while (!pieces.isEmpty()) {
      int count = 1;
      line[0] = pieces.pop();
      up[line[0]] = -1;
      for (int j = 0; j < count; j++) {
        int v = line[j];
        size[v] = 1;
        for (int w : links.get(v)) {
          if (w == up[v] || cut[w]) continue;
          up[w] = v;
          line[count++] = w;
        }
      }
      if (count <= k) continue;                     //@ small
      int i = count - 1;
      for (; 2 * size[line[i]] < count; i--) size[up[line[i]]] += size[line[i]];

      int point = line[i];                          //@ point
      cut[point] = true;
      int[] seen = new int[k + 1];
      seen[0] = 1;
      for (int w : links.get(point)) {
        if (cut[w]) continue;
        pieces.push(w);
        up[w] = point;
        far[w] = 1;
        line[0] = w;
        int end = 1;
        for (int j = 0; j < end; j++) {
          int x = line[j];
          total += seen[k - far[x]];                //@ match
          if (far[x] == k) continue;
          for (int y : links.get(x)) {
            if (y == up[x] || cut[y]) continue;
            up[y] = x;
            far[y] = far[x] + 1;
            line[end++] = y;
          }
        }
        for (int j = 0; j < end; j++) seen[far[line[j]]]++;   //@ add
      }
    }
    return total;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countCourses(const vector<vector<int>>& paths, int k) {
  int n = paths.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& path : paths) {
    links[path[0]].push_back(path[1]);
    links[path[1]].push_back(path[0]);
  }
  vector<bool> cut(n);
  vector<int> size(n), up(n), far(n), line(n), pieces = {0};
  int total = 0;                                    //@ begin
  while (!pieces.empty()) {
    int count = 1;
    line[0] = pieces.back();
    pieces.pop_back();
    up[line[0]] = -1;
    for (int j = 0; j < count; j++) {
      int v = line[j];
      size[v] = 1;
      for (int w : links[v]) {
        if (w == up[v] || cut[w]) continue;
        up[w] = v;
        line[count++] = w;
      }
    }
    if (count <= k) continue;                       //@ small
    int i = count - 1;
    for (; 2 * size[line[i]] < count; i--) size[up[line[i]]] += size[line[i]];

    int point = line[i];                            //@ point
    cut[point] = true;
    vector<int> seen(k + 1);
    seen[0] = 1;
    for (int w : links[point]) {
      if (cut[w]) continue;
      pieces.push_back(w);
      up[w] = point;
      far[w] = 1;
      line[0] = w;
      int end = 1;
      for (int j = 0; j < end; j++) {
        int x = line[j];
        total += seen[k - far[x]];                  //@ match
        if (far[x] == k) continue;
        for (int y : links[x]) {
          if (y == up[x] || cut[y]) continue;
          up[y] = x;
          far[y] = far[x] + 1;
          line[end++] = y;
        }
      }
      for (int j = 0; j < end; j++) seen[far[line[j]]]++;   //@ add
    }
  }
  return total;                                     //@ end
}
`,
      },
    },
    {
      id: 'add-the-shorter-strip-to-the-longer',
      name: 'Add the shorter strip to the longer one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every bench brings one number into the strips. Joining two strips costs as much as the shorter one is long, and that many numbers are gone afterwards. So all joins together cost at most n.',
      idea: [
        'Let the park hang from bench 0 and go from the far ends inwards. Each bench keeps a strip: how many benches behind it are 1, 2, 3 … paths away.',
        'When the strip of `v` goes on to the bench before it, everything is one path further away, and `v` itself is at 1. In the code the strip lies backwards, so this is one number put at its end and nothing has to be moved.',
        'Before two strips are joined, look for distances that add up to `k`. Each such pair is a course over this bench. Then add the shorter strip to the longer one. Courses that end at `v` itself are read off its finished strip at place `k`.',
      ],
      right: 'Each course has exactly one bench that is nearest to bench 0. If this is one of its ends, it is read off there. If not, the two arms come from two different parts, and they are counted at the moment when the later strip meets the earlier one. So every course is found once, at this one bench.',
      use: 'The quickest way when all that counts is the number of paths. If the paths have lengths of their own, a strip no longer works and cutting is the better choice.',
      views: { tree: { type: 'tree', label: 'orange: the strips meet here' }, strips: { type: 'grid', label: 'how many benches are 1, 2, 3 … paths away' } },
      *steps({ paths, k }) {
        const { tree, up, order, below } = park(paths), n = order.length, layers = order.map(() => []), wide = Math.max(1, ...search(linksOf(paths), 0).far)
        let total = 0
        const done = [], row = (list) => range(0, wide).map((d) => (list[d]?.length ? list[d].length : list[d] ? 0 : ''))
        const draw = (at, say, tone, notes, seen = [], fresh = [], marks = {}, vars = {}) => ({ at, say, vars: { ...vars, total }, tree: tree(tone, notes), strips: { rows: [row(seen), row(fresh)], top: range(1, wide + 1).map(String), left: ['seen', 'new'], tone: marks } })
        yield draw('begin', 'Go from the far ends towards 0. Each bench hands its strip on to the bench before it.', {}, {})
        for (const v of [...order].reverse()) {
          const mine = layers[v], p = up[v]
          if (mine.length >= k) {
            const found = mine[k - 1].map((x) => [v, x])
            total += found.length
            yield draw('own', `All parts behind ${v} are in its strip. ${found.length > 1 ? `${said(mine[k - 1])} are` : `${mine[k - 1][0]} is`} exactly ${k} away. That gives ${named(found)}, total ${total}.`, { now: [v], good: mine[k - 1], kept: mine.flat().filter((x) => !mine[k - 1].includes(x)) }, Object.fromEntries(mine.flatMap((l, d) => l.map((x) => [x, d + 1]))), mine, [], { good: [[0, k - 1]] }, { v })
          }
          if (p < 0) break
          const fresh = [[v], ...mine], seen = layers[p], notes = Object.fromEntries([...fresh, ...[]].flatMap((l, d) => l.map((x) => [x, d + 1]))), part = below(v), old = seen.flat()
          for (const [d, l] of seen.entries()) for (const x of l) notes[x] = d + 1
          if (!seen.length) yield draw(['push', 'give'], `Seen from ${p}, bench ${v} is 1 path away${mine.length ? ' and all behind it one more than before' : ''}. ${p} has no strip yet, so it takes this one over.`, { now: [p], pair: part }, notes, [], fresh, {}, { v })
          else {
            const found = [], marks = []
            fresh.forEach((l, d) => { const other = seen[k - d - 2]; if (other && k - d - 2 >= 0) { marks.push([0, k - d - 2], [1, d]); for (const x of l) for (const y of other) found.push([y, x]) } })
            total += found.length
            const ends = new Set(found.flat())
            yield draw(['push', 'test', ...(found.length ? ['match'] : []), 'add', 'give'], found.length ? `The part over ${v} meets the earlier ones at ${p}. Distances that add up to ${k} give ${named(found)}. Total ${total}. Then join the strips.` : `The part over ${v} meets the earlier ones at ${p}. No two distances add up to ${k}. Join the strips.`, { now: [p], good: [...ends], pair: part.filter((x) => !ends.has(x)), kept: old.filter((x) => !ends.has(x)) }, notes, seen, fresh, found.length ? { good: marks } : {}, { v })
          }
          fresh.forEach((l, d) => { seen[d] = [...(seen[d] ?? []), ...l] })
          done.push(v)
        }
        yield draw('end', `Bench 0 is through as well. Together that makes ${courses(total)}.`, {}, {}, layers[0])
        return total
      },
      code: {
        python: `
def count_courses(paths, k):
    n = len(paths) + 1
    links = [[] for _ in range(n)]
    for a, b in paths:
        links[a].append(b)
        links[b].append(a)
    order, up = [0], [-1] * n
    for v in order:
        for w in links[v]:
            if w != up[v]:
                up[w] = v
                order.append(w)

    strip = [[] for _ in range(n)]            #@ begin
    total = 0
    for v in reversed(order):
        new = strip[v]
        if len(new) >= k:
            total += new[-k]                  #@ own
        if v == 0:
            return total                      #@ end
        new.append(1)                         #@ push
        seen = strip[up[v]]
        if len(new) > len(seen):
            new, seen = seen, new
        for d in range(1, len(new) + 1):
            if 1 <= k - d <= len(seen):       #@ test
                total += new[-d] * seen[d - k]   #@ match
        for d in range(1, len(new) + 1):
            seen[-d] += new[-d]               #@ add
        strip[up[v]], strip[v] = seen, None   #@ give
`,
        js: `
function countCourses(paths, k) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) {
    links[a].push(b);
    links[b].push(a);
  }
  const order = [0], up = Array(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    for (const w of links[order[i]]) {
      if (w === up[order[i]]) continue;
      up[w] = order[i];
      order.push(w);
    }
  }

  const strip = Array.from({ length: n }, () => []);   //@ begin
  let total = 0;
  for (let i = n - 1; i >= 0; i--) {
    const v = order[i], own = strip[v];
    if (own.length >= k) total += own[own.length - k];   //@ own
    if (i === 0) break;
    own.push(1);                              //@ push
    const other = strip[up[v]], longer = own.length > other.length;
    const seen = longer ? own : other, add = longer ? other : own;
    const a = add.length, s = seen.length;
    for (let d = 1; d <= a; d++) {
      if (k - d >= 1 && k - d <= s) total += add[a - d] * seen[s - k + d];   //@ match test
    }
    for (let d = 1; d <= a; d++) seen[s - d] += add[a - d];   //@ add
    strip[up[v]] = seen;                      //@ give
    strip[v] = null;
  }
  return total;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countCourses(int[][] paths, int k) {
    int n = paths.length + 1;
    List<List<Integer>> links = new ArrayList<>(), strip = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] path : paths) {
      links.get(path[0]).add(path[1]);
      links.get(path[1]).add(path[0]);
    }
    int[] order = new int[n], up = new int[n];
    up[0] = -1;
    for (int i = 0, end = 1; i < end; i++) {
      for (int w : links.get(order[i])) {
        if (w == up[order[i]]) continue;
        up[w] = order[i];
        order[end++] = w;
      }
    }

    for (int i = 0; i < n; i++) strip.add(new ArrayList<>());   //@ begin
    int total = 0;
    for (int i = n - 1; i >= 0; i--) {
      int v = order[i];
      List<Integer> add = strip.get(v);
      if (add.size() >= k) total += add.get(add.size() - k);   //@ own
      if (i == 0) break;
      add.add(1);                                   //@ push
      List<Integer> seen = strip.get(up[v]);
      if (add.size() > seen.size()) {
        List<Integer> other = add;
        add = seen;
        seen = other;
      }
      int a = add.size(), s = seen.size();
      for (int d = 1; d <= a; d++) {
        if (k - d < 1 || k - d > s) continue;       //@ test
        total += add.get(a - d) * seen.get(s - k + d);   //@ match
      }
      for (int d = 1; d <= a; d++) {
        seen.set(s - d, seen.get(s - d) + add.get(a - d));   //@ add
      }
      strip.set(up[v], seen);                       //@ give
      strip.set(v, null);
    }
    return total;                                   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int countCourses(const vector<vector<int>>& paths, int k) {
  int n = paths.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& path : paths) {
    links[path[0]].push_back(path[1]);
    links[path[1]].push_back(path[0]);
  }
  vector<int> order = {0}, up(n, -1);
  for (int i = 0; i < n; i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == up[v]) continue;
      up[w] = v;
      order.push_back(w);
    }
  }

  vector<vector<int>> strip(n);                     //@ begin
  int total = 0;
  for (int i = n - 1; i >= 0; i--) {
    int v = order[i];
    vector<int>& add = strip[v];
    if ((int)add.size() >= k) total += add[add.size() - k];   //@ own
    if (i == 0) break;
    add.push_back(1);                               //@ push
    vector<int>& seen = strip[up[v]];
    if (add.size() > seen.size()) swap(add, seen);  //@ give
    int a = add.size(), s = seen.size();
    for (int d = 1; d <= a; d++) {
      if (k - d >= 1 && k - d <= s) total += add[a - d] * seen[s - k + d];   //@ match test
    }
    for (int d = 1; d <= a; d++) seen[s - d] += add[a - d];   //@ add
    vector<int>().swap(add);
  }
  return total;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts every course in both directions',
      js: `
function countCourses(paths, k) {
  const links = Array.from({ length: paths.length + 1 }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  let total = 0;
  for (let start = 0; start < links.length; start++) {
    const line = [[start, -1, 0]];
    for (const [x, from, d] of line) {
      if (d === k) { total++; continue; }
      for (const y of links[x]) if (y !== from) line.push([y, x, d + 1]);
    }
  }
  return total;
}
`,
    },
    {
      name: 'Only finds courses that lead straight away from bench 0',
      js: `
function countCourses(paths, k) {
  const links = Array.from({ length: paths.length + 1 }, () => []), up = Array(links.length).fill(-1), order = [0];
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  for (const v of order) for (const w of links[v]) if (w !== up[v]) { up[w] = v; order.push(w); }
  const depth = Array(links.length).fill(0);
  for (const v of order.slice(1)) depth[v] = depth[up[v]] + 1;
  return depth.filter((d) => d >= k).length;
}
`,
    },
    {
      name: 'Lets both arms come from the same part',
      js: `
function countCourses(paths, k) {
  const n = paths.length + 1, links = Array.from({ length: n }, () => []), cut = Array(n).fill(false);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  const walk = (s) => { const line = [[s, -1, 0]]; for (const [x, from, d] of line) for (const y of links[x]) if (y !== from && !cut[y]) line.push([y, x, d + 1]); return line; };
  const pieces = [0];
  let total = 0;
  while (pieces.length) {
    const order = walk(pieces.pop()), size = Array(n).fill(1);
    let i = order.length - 1;
    for (; 2 * size[order[i][0]] < order.length; i--) size[order[i][1]] += size[order[i][0]];
    const point = order[i][0], seen = Array(k + 1).fill(0);
    for (const [, , d] of walk(point)) { if (d <= k) { total += seen[k - d]; seen[d]++; } }
    cut[point] = true;
    for (const w of links[point]) if (!cut[w]) pieces.push(w);
  }
  return total;
}
`,
    },
    {
      name: 'Counts all courses with at most k paths',
      js: `
function countCourses(paths, k) {
  const links = Array.from({ length: paths.length + 1 }, () => []);
  for (const [a, b] of paths) { links[a].push(b); links[b].push(a); }
  let total = 0;
  for (let start = 0; start < links.length; start++) {
    const line = [[start, -1, 0]];
    for (const [x, from, d] of line) {
      if (d === k) continue;
      for (const y of links[x]) if (y !== from) { line.push([y, x, d + 1]); total++; }
    }
  }
  return total / 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting each course twice', text: 'A search from both ends finds the same course two times. Halve the sum, or count only the ends with a larger number than the start.', wrong: 'Counts every course in both directions', shows: { paths: [[0, 1]], k: 1 } },
    { title: 'Forgetting the courses that go up and down again', text: 'The tree hangs from bench 0 only in the drawing. Many courses first come nearer to 0 and then lead away again. They have two arms.', wrong: 'Only finds courses that lead straight away from bench 0', shows: { paths: [[0, 1], [0, 2]], k: 2 } },
    { title: 'Putting a bench into the row at once', text: 'Two benches of the same part have a shorter way between them that does not go over the point. So first ask the row for the whole part, and only then add the part.', wrong: 'Lets both arms come from the same part', shows: { paths: [[0, 1], [1, 2], [2, 3], [3, 4]], k: 3 } },
    { title: 'Reading “exactly” as “at most”', text: 'A shorter way is no course. In the row only the single place k − d counts, and not all places up to it.', wrong: 'Counts all courses with at most k paths', shows: { paths: [[0, 1], [1, 2]], k: 2 } },
  ],
  questions: [
    { q: 'What is centroid decomposition?', a: 'Take the balance point out of a tree, then the balance point out of every piece, and so on until nothing is left. Each piece is at most half as large as the one before, so there are only about log₂ n rounds. In every round each node is looked at once.' },
    { q: 'Why not cut at any bench?', a: 'It would still be correct, but it may be slow. In a long row cut at one end, only one bench goes away each time, and that makes n rounds over nearly all benches. The balance point makes sure that every piece is halved.' },
    { q: 'How do I count all ways with at most k paths?', a: 'Keep the rounds and change only the question to the row: for a bench at distance d you need all seen places from 0 to k − d. Running sums or a Fenwick tree over the row give that without going through it.' },
    { q: 'What if the paths have different lengths?', a: 'Cutting still works. The distance is then a sum of lengths, and because it may be large, the row becomes a hash map from distance to number of benches. The strips of the last approach need steps of 1 and do not fit any more.' },
    { q: 'Why is joining the strips not O(n²)?', a: 'Because only the shorter strip is walked through. Each place of it is melted into a place of the longer one and is never seen again. A tree with n nodes makes n places in all, so there can be at most n such steps.' },
  ],
  related: ['balance-point-of-a-tree', 'sum-of-distances-to-all-nodes', 'distance-between-many-pairs', 'different-colours-below-every-node'],
}
