const all = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const parts = (n) => (n === 1 ? '1 part' : `${n} parts`)
// The first sample: two forks with a tunnel between them
const spots = (n, tunnels) => (String(tunnels) === '4,1,0,1,1,3,3,5,2,3' && n === 6 ? { pos: [[0, 1], [1, 0.5], [3, 1], [2, 0.5], [0, 0], [3, 0]] } : {})
const burrow = (n, tunnels, more = {}) => ({ nodes: all(n), edges: tunnels, ...spots(n, tunnels), ...more })
// Everything that can be reached from chamber 0, with the tunnels that led there. `closed` is one tunnel less.
function walk(n, tunnels, closed = -1) {
  const near = all(n).map(() => []), reached = [0], used = []
  tunnels.forEach(([a, b], i) => { if (i !== closed) { near[a].push(b); near[b].push(a) } })
  for (const x of reached) for (const y of near[x]) if (!reached.includes(y)) { reached.push(y); used.push([x, y]) }
  return { reached, used, near }
}

export default {
  rank: 300,
  title: 'Is this network a tree',
  known: ['union-find', 'spanning tree'],
  also: ['graph valid tree', 'connected and acyclic', 'tree check'],
  level: 'easy',
  sections: ['tree-techniques', 'advanced-graphs'],
  tags: ['graph', 'union-find', 'breadth-first search', 'tree'],
  topics: ['graphs', 'graph-traversal', 'dsu', 'trees'],
  about: 'A mole wants exactly one way between any two chambers of its burrow: nothing cut off, and no tunnel dug for nothing. Is it so?',

  task: [
    'A mole has a burrow with `n` chambers, numbered from 0 to `n - 1`. Each entry `[a, b]` in `tunnels` is a tunnel between two different chambers, and the mole runs through it in both directions.',
    'Return `true` if the burrow is a tree: from every chamber there is a way to every other one, and there is only one, as long as the mole does not turn round. So nothing is cut off, and no tunnels form a circle. Otherwise return `false`. A single chamber without a tunnel is a tree.',
  ],
  call: {
    name: 'isTree',
    takes: {
      n: { type: 'int', label: 'Chambers', min: 1, max: 50000, most: 8 },
      tunnels: { type: 'int[][]', label: 'Tunnels', min: 0, max: 49999, least: 0, upTo: 60000, most: 10 },
    },
    gives: 'bool',
    valid({ n, tunnels }) {
      if (tunnels.some((t) => t.length !== 2)) return 'Each tunnel needs two chambers, such as [0, 3].'
      const far = tunnels.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no chamber ${far}. With ${n} chambers the last one is ${n - 1}.`
      if (tunnels.some(([a, b]) => a === b)) return 'A tunnel joins two different chambers.'
    },
  },
  examples: [
    { in: { n: 6, tunnels: [[4, 1], [0, 1], [1, 3], [3, 5], [2, 3]] }, out: true, why: 'All six chambers hang together. Whichever tunnel falls in, some chamber is cut off, so none is there for nothing.' },
    { in: { n: 6, tunnels: [[0, 2], [2, 4], [4, 0], [1, 3], [3, 5]] }, out: false, why: 'Five tunnels again, but three of them form the circle 0, 2, 4. So 1, 3 and 5 are cut off from the rest.' },
    { in: { n: 4, tunnels: [[3, 1], [0, 2]] }, out: false, why: 'There is no circle, but also no way from 0 to 1.' },
    { in: { n: 4, tunnels: [[1, 0], [2, 1], [3, 2], [0, 3]] }, out: false, why: 'Every chamber can be reached, but between any two there are two ways: one on each side of the circle.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'To look for the ways between each pair of chambers would be over a billion questions.' },
    { is: '0 to 60,000 tunnels', so: 'One walk through the burrow is fine, one walk for each tunnel is not.' },
    { is: 'Two tunnels may join the same two chambers', so: 'These two form a small circle, so the answer is false then.', met: ({ tunnels }) => new Set(tunnels.map(([a, b]) => Math.min(a, b) * 50000 + Math.max(a, b))).size < tunnels.length },
  ],
  hints: [
    'A tree is two things at once: everything hangs together, and there is no circle. Check both, one alone is not enough.',
    'Think of the chambers without any tunnel. Each new tunnel can make two parts into one. How many tunnels does it take at least until only one part is left?',
    'With exactly that many tunnels, can there still be a circle if everything hangs together?',
  ],
  asks: {
    views: { burrow: { type: 'graph', label: 'chambers and tunnels' } },
    *steps({ n, tunnels }) {
      const draw = (say, more = {}) => ({ say, burrow: burrow(n, tunnels, more) })
      yield draw('Six chambers and five tunnels. Wanted is whether there is exactly one way between any two chambers.')
      yield draw('From 4 to 2 the mole runs over 1 and 3. There is no other way, unless it turns round on the way.', { tone: { good: [4, 1, 3, 2] }, paths: { good: [[4, 1], [1, 3], [2, 3]] } })
      yield { say: 'With one more tunnel from 4 to 5 there would be a circle, and a second way from 4 to 3. That would not be a tree.', burrow: burrow(n, tunnels, { edges: [...tunnels, [4, 5]], ...spots(n, tunnels), tone: { bad: [4, 5, 3, 1] }, paths: { bad: [[4, 5], [3, 5], [1, 3], [4, 1]] } }) }
      yield { say: 'If the tunnel between 1 and 3 were missing, there would be no way from 4 to 5. That would not be a tree either.', burrow: burrow(n, tunnels, { edges: tunnels.filter(([a]) => a !== 1), ...spots(n, tunnels), tone: { pair: [0, 1, 4], bad: [2, 3, 5] } }) }
      yield draw('As it is, everything hangs together and there is no circle. The answer is true.', { tone: { good: all(n) }, paths: { good: tunnels } })
    },
  },
  cases: [
    { name: 'One chamber', in: { n: 1, tunnels: [] } },
    { name: 'Two chambers without a tunnel', in: { n: 2, tunnels: [] } },
    { name: 'Two tunnels between the same chambers', in: { n: 2, tunnels: [[0, 1], [1, 0]] } },
    { name: 'All tunnels lead to one chamber', in: { n: 8, tunnels: [[7, 0], [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]] } },
    { name: 'A long row', in: { n: 7, tunnels: [[3, 4], [0, 1], [5, 6], [1, 2], [4, 5], [2, 3]] } },
    { name: 'The circle is far away from chamber 0', in: { n: 7, tunnels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 4]] } },
    { name: 'Right number, one chamber cut off', in: { n: 5, tunnels: [[0, 1], [1, 2], [2, 0], [0, 3]] } },
    { name: 'A circle among those cut off', in: { n: 6, tunnels: [[0, 1], [2, 3], [3, 4], [4, 5], [5, 2]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const name = r.shuffle(all(n)), tunnels = []
    for (let i = 1; i < n; i++) { const j = r.int(Math.max(0, i - 40), i - 1); tunnels.push(r.chance(0.5) ? [name[i], name[j]] : [name[j], name[i]]) }
    const spoil = n < 3 ? 0 : r.int(0, 5)
    if (spoil === 1) tunnels.pop()
    if (spoil === 2 || spoil === 3) { const a = r.int(0, n - 1); tunnels.push([a, (a + r.int(1, n - 1)) % n]) }
    if (spoil === 3) tunnels.splice(r.int(0, n - 2), 1)
    return { n, tunnels: r.shuffle(tunnels) }
  },
  // A tree, so that nobody can stop early. The largest burrow also has the most tunnels, and so a circle.
  worst: (n) => ({ n, tunnels: Array.from({ length: n === 50000 ? 60000 : n - 1 }, (_, i) => (i < n - 1 ? [i, i + 1] : [i - n + 1, i - n + 9])) }),

  approaches: [
    {
      id: 'close-each',
      name: 'Close each tunnel once',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'One walk through the whole burrow to begin with, and one more for each of the m tunnels.',
      idea: [
        'First walk through the burrow from chamber 0. If some chamber is not reached, it is cut off, and the burrow is no tree.',
        'Now close one tunnel and walk again. If every chamber can still be reached, the closed tunnel was not needed: there is another way around it. That is a second way, so again no tree. Open it, and do the same with the next one.',
      ],
      right: 'If everything hangs together, there is at least one way between any two chambers. A second way between two of them would be a circle, and then a tunnel of this circle could be closed without cutting anything off. So if each closed tunnel cuts something off, there is no circle, and only one way is left for every pair.',
      use: 'To understand what a tree is: a network from which nothing can be taken away. For large networks it is too slow.',
      views: { burrow: { type: 'graph', label: 'chambers and tunnels' }, reached: { type: 'set', label: 'reached from chamber 0' } },
      *steps({ n, tunnels }) {
        const draw = (at, say, vars, { reached }, more = {}, tone = {}) => ({ at, say, vars, burrow: burrow(n, tunnels, more), reached: { cells: reached, tone } })
        yield draw('begin', 'Wanted is whether there is exactly one way between any two chambers. First: is there at least one?', {}, { reached: [] })
        const first = walk(n, tunnels), lost = all(n).filter((x) => !first.reached.includes(x))
        if (lost.length) {
          yield draw(['walk', 'cut'], `From 0 the mole does not get to ${list(lost)}. There is no way at all, so this is no tree: false.`, {}, first, { tone: { pair: first.reached, bad: lost }, paths: { pair: first.used } })
          return false
        }
        yield draw('walk', n === 1 ? 'There is only chamber 0, so nothing can be cut off.' : `From 0 the mole gets to all ${n} chambers. So there is a way between any two, over 0 if need be.`, {}, first, { tone: { pair: first.reached }, paths: { pair: first.used } })
        for (let i = 0; i < tunnels.length; i++) {
          const [a, b] = tunnels[i], now = walk(n, tunnels, i), off = all(n).filter((x) => !now.reached.includes(x)), others = tunnels.filter((_, j) => j !== i)
          const seen = { ...burrow(n, tunnels), edges: others, tone: { pair: now.reached, bad: off }, paths: { pair: now.used } }
          if (!off.length) {
            yield draw('needless', `Close the tunnel between ${a} and ${b}: every chamber can still be reached. So there is a second way around it, a circle: false.`, { closed: `${a}-${b}` }, now, { ...seen, tone: { bad: [a, b], pair: now.reached.filter((x) => x !== a && x !== b) } })
            return false
          }
          yield draw('close', `Close the tunnel between ${a} and ${b}: now ${list(off)} ${off.length > 1 ? 'are' : 'is'} cut off. So there was no way around it, and it is needed.`, { closed: `${a}-${b}` }, now, seen)
        }
        yield draw('end', n === 1 ? 'There is no tunnel that could be too many. A single chamber is a tree: true.' : 'Every tunnel is needed, and with all of them every chamber can be reached. The burrow is a tree: true.', {}, first, { tone: { good: all(n) }, paths: { good: tunnels } })
        return true
      },
      code: {
        python: `
def is_tree(n, tunnels):
    def all_reached(closed):                       #@ begin
        near = [[] for _ in range(n)]
        for i, (a, b) in enumerate(tunnels):
            if i != closed:
                near[a].append(b)
                near[b].append(a)
        reached = {0}
        waiting = [0]
        for chamber in waiting:                    #@ walk
            for other in near[chamber]:            #@ walk
                if other not in reached:
                    reached.add(other)             #@ walk
                    waiting.append(other)
        return len(reached) == n

    if not all_reached(None):
        return False                               #@ cut
    for i in range(len(tunnels)):
        if all_reached(i):                         #@ close
            return False                           #@ needless
    return True                                    #@ end
`,
        js: `
function isTree(n, tunnels) {
  function allReached(closed) {                      //@ begin
    const near = Array.from({ length: n }, () => []);
    for (let i = 0; i < tunnels.length; i++) {
      if (i === closed) continue;
      const [a, b] = tunnels[i];
      near[a].push(b);
      near[b].push(a);
    }
    const reached = new Set([0]);
    for (const chamber of reached) {                 //@ walk
      for (const other of near[chamber]) {           //@ walk
        reached.add(other);                          //@ walk
      }
    }
    return reached.size === n;
  }

  if (!allReached(-1)) return false;                 //@ cut
  for (let i = 0; i < tunnels.length; i++) {
    if (allReached(i)) {                             //@ close
      return false;                                  //@ needless
    }
  }
  return true;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allReached(int n, int[][] tunnels, int closed) {   //@ begin
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < tunnels.length; i++) {
      if (i == closed) continue;
      near.get(tunnels[i][0]).add(tunnels[i][1]);
      near.get(tunnels[i][1]).add(tunnels[i][0]);
    }
    boolean[] reached = new boolean[n];
    List<Integer> waiting = new ArrayList<>(List.of(0));
    reached[0] = true;
    for (int next = 0; next < waiting.size(); next++) {   //@ walk
      for (int other : near.get(waiting.get(next))) {     //@ walk
        if (reached[other]) continue;
        reached[other] = true;                            //@ walk
        waiting.add(other);
      }
    }
    return waiting.size() == n;
  }

  static boolean isTree(int n, int[][] tunnels) {
    if (!allReached(n, tunnels, -1)) return false;        //@ cut
    for (int i = 0; i < tunnels.length; i++) {
      if (allReached(n, tunnels, i)) {                    //@ close
        return false;                                     //@ needless
      }
    }
    return true;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool allReached(int n, const vector<vector<int>>& tunnels, int closed) {   //@ begin
  vector<vector<int>> near(n);
  for (int i = 0; i < (int)tunnels.size(); i++) {
    if (i == closed) continue;
    near[tunnels[i][0]].push_back(tunnels[i][1]);
    near[tunnels[i][1]].push_back(tunnels[i][0]);
  }
  vector<bool> reached(n, false);
  vector<int> waiting{0};
  reached[0] = true;
  for (size_t next = 0; next < waiting.size(); next++) {  //@ walk
    for (int other : near[waiting[next]]) {               //@ walk
      if (reached[other]) continue;
      reached[other] = true;                              //@ walk
      waiting.push_back(other);
    }
  }
  return (int)waiting.size() == n;
}

bool isTree(int n, const vector<vector<int>>& tunnels) {
  if (!allReached(n, tunnels, -1)) return false;          //@ cut
  for (int i = 0; i < (int)tunnels.size(); i++) {
    if (allReached(n, tunnels, i)) {                      //@ close
      return false;                                       //@ needless
    }
  }
  return true;                                            //@ end
}
`,
      },
    },
    {
      id: 'dig-one-by-one',
      name: 'Dig the tunnels one after the other',
      time: 'O(n + m · α(n))', space: 'O(n)',
      cost: 'α(n) is below 5 for any number of chambers. So each of the m tunnels costs a few steps, and after a circle nothing more is looked at.',
      idea: [
        'Begin with the chambers alone: `n` separate parts. A tunnel between two different parts makes one of them. That is what every tunnel of a tree has to do.',
        'If both ends are in the same part already, there was a way between them, and the new tunnel closes a circle. Then the answer is false at once. At the end only one part may be left.',
        'To know the parts, every chamber has a `parent`. Following the parents upwards leads to the top, one chamber that stands for its whole part. Two chambers are in the same part if they have the same top. When two parts become one, the top of the smaller part gets the other one as its parent, so the ways up stay short.',
      ],
      right: 'A tunnel inside a part is the last piece of a circle, and every circle has a tunnel that is dug last. So no circle gets past this check. If none was found and one part is left, every chamber can be reached and there is no circle: the two things that make a tree.',
      use: 'When the tunnels come one by one and you want to stop at the first one that is too many. It needs no lists of neighbours.',
      views: { burrow: { type: 'graph', label: 'chambers and the tunnels dug so far' }, sets: { type: 'sets', label: 'parents: each colour is one part' } },
      *steps({ n, tunnels }) {
        const parent = all(n), size = Array(n).fill(1)
        let left = n
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const draw = (at, say, dug, vars = {}, tone = {}, paths = {}, below = {}) => ({ at, say, vars: { parts: left, ...vars }, burrow: { ...burrow(n, tunnels), edges: tunnels.slice(0, dug), tone, paths }, sets: { parent, tone: below } })
        yield draw('begin', `Wanted is whether there is one part in the end, and no circle. Without a tunnel each chamber is a part of its own: ${parts(n)}.`, 0)
        for (let i = 0; i < tunnels.length; i++) {
          const [a, b] = tunnels[i]
          let x = top(a), y = top(b)
          const alone = x === a && y === b
          if (x === y) {
            yield draw('circle', `Dig from ${a} to ${b}. Both have the top ${x}, so there was a way between them already. This tunnel closes a circle: false.`, i + 1, { a, b }, { bad: [a, b] }, { bad: [[a, b]] }, { bad: [a, b] })
            return false
          }
          const tops = `${x} and ${y}`
          if (size[x] < size[y]) [x, y] = [y, x]
          parent[y] = x
          size[x] += size[y]
          left--
          yield draw('join', `Dig from ${a} to ${b}. ${alone ? 'They were' : `Their tops ${tops} show that they were`} in different parts, so ${y} is hung below ${x} and two parts are one: ${parts(left)} left.`, i + 1, { a, b }, { now: [a, b] }, { now: [[a, b]] }, { good: [x], now: [y] })
        }
        yield draw('end', left === 1 ? 'All tunnels are dug. One part is left, and no tunnel closed a circle. The burrow is a tree: true.' : `All tunnels are dug, and ${parts(left)} are left. Between them there is no way, so this is no tree: false.`, tunnels.length, {}, left === 1 ? { good: all(n) } : {}, left === 1 ? { good: tunnels } : {})
        return left === 1
      },
      code: {
        python: `
def is_tree(n, tunnels):
    parent = list(range(n))                        #@ begin
    size = [1] * n
    parts = n                                      #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in tunnels:
        x, y = top(a), top(b)
        if x == y:                                 #@ circle
            return False                           #@ circle
        if size[x] < size[y]:
            x, y = y, x
        parent[y] = x                              #@ join
        size[x] += size[y]
        parts -= 1                                 #@ join
    return parts == 1                              #@ end
`,
        js: `
function isTree(n, tunnels) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ begin
  const size = Array(n).fill(1);
  let parts = n;                                     //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  for (const [a, b] of tunnels) {
    let x = top(a), y = top(b);
    if (x === y) return false;                       //@ circle
    if (size[x] < size[y]) [x, y] = [y, x];
    parent[y] = x;                                   //@ join
    size[x] += size[y];
    parts--;                                         //@ join
  }
  return parts === 1;                                //@ end
}
`,
        java: `
class Solution {
  static int top(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static boolean isTree(int n, int[][] tunnels) {
    int[] parent = new int[n], size = new int[n];    //@ begin
    for (int i = 0; i < n; i++) {
      parent[i] = i;
      size[i] = 1;
    }
    int parts = n;                                   //@ begin
    for (int[] tunnel : tunnels) {
      int x = top(parent, tunnel[0]), y = top(parent, tunnel[1]);
      if (x == y) return false;                      //@ circle
      if (size[x] < size[y]) {
        int t = x; x = y; y = t;
      }
      parent[y] = x;                                 //@ join
      size[x] += size[y];
      parts--;                                       //@ join
    }
    return parts == 1;                               //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

bool isTree(int n, const vector<vector<int>>& tunnels) {
  vector<int> parent(n), size(n, 1);                 //@ begin
  iota(parent.begin(), parent.end(), 0);
  int parts = n;                                     //@ begin
  for (const auto& tunnel : tunnels) {
    int x = top(parent, tunnel[0]), y = top(parent, tunnel[1]);
    if (x == y) return false;                        //@ circle
    if (size[x] < size[y]) swap(x, y);
    parent[y] = x;                                   //@ join
    size[x] += size[y];
    parts--;                                         //@ join
  }
  return parts == 1;                                 //@ end
}
`,
      },
    },
    {
      id: 'count-and-walk',
      name: 'Count the tunnels, then walk once',
      time: 'O(n)', space: 'O(n)',
      cost: 'With any other number of tunnels it is over at once. Otherwise there are n − 1 of them, and one walk looks at each from both ends.',
      idea: [
        'Without tunnels there are `n` parts. A tunnel makes at most one part less. To get down to a single part it takes at least `n - 1` tunnels. With fewer, something is cut off for certain.',
        'With exactly `n - 1` tunnels, none may be wasted. A tunnel that closes a circle joins nothing, so it would be missing elsewhere. So if the number is right and everything can be reached, there cannot be a circle, and you need not look for one.',
        'With `n` tunnels or more, at least one was wasted on a circle, whatever the burrow looks like.',
      ],
      right: 'Every tunnel either joins two parts or closes a circle. To make one part out of n, exactly n − 1 tunnels have to join. If there are n − 1 tunnels in all and one walk reaches every chamber, all of them have joined, and none is left to close a circle. If the number is different, one of the two things fails.',
      use: 'The shortest way when the whole network is there from the start. Three facts belong together: connected, no circle, n − 1 links. Any two of them give you the third.',
      views: { burrow: { type: 'graph', label: 'chambers and tunnels' }, waiting: { type: 'queue', label: 'reached, but not looked around there yet' } },
      *steps({ n, tunnels }) {
        const m = tunnels.length, draw = (at, say, vars, more = {}, waiting = []) => ({ at, say, vars, burrow: burrow(n, tunnels, more), waiting: { cells: waiting } })
        yield draw('begin', `Wanted is whether everything hangs together without a circle. Count first: ${parts(n)}, if there were no tunnels.`, { n })
        if (m !== n - 1) {
          yield draw(['count', 'no'], m < n - 1 ? `Each tunnel joins two parts at most, so ${n} chambers need ${n - 1}. Here ${m === 1 ? 'is only 1' : `are only ${m}`}: something is cut off, false without a walk.` : `${n - 1} tunnels are enough to join ${n} chambers. Here are ${m}, so at least one of them only closes a circle: false without a walk.`, { n, tunnels: m }, { tone: { bad: all(n) } })
          return false
        }
        yield draw('count', n === 1 ? 'One chamber needs 0 tunnels, and that is how many there are.' : `Each tunnel joins two parts at most, so it takes ${m} to make one part of ${n}. Here are ${m}: the number is right if none is wasted.`, { n, tunnels: m })
        const { near } = walk(n, tunnels), reached = [0], used = [], queue = [0]
        yield draw('start', 'A tunnel would be wasted on a circle, and then a chamber would be cut off. So walk from 0 and count who can be reached.', { reached: 1 }, { tone: { pair: [0] } }, queue)
        while (queue.length) {
          const x = queue.shift(), fresh = [...new Set(near[x])].filter((y) => !reached.includes(y))
          reached.push(...fresh)
          queue.push(...fresh)
          used.push(...fresh.map((y) => [x, y]))
          yield draw(fresh.length ? ['walk', 'new'] : 'walk', fresh.length ? `Look around in ${x}: ${list(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new. ${reached.length} of ${n} chambers are reached.` : `Look around in ${x}: nothing new.`, { reached: reached.length }, { tone: { pair: reached.filter((y) => y !== x), now: [x] }, paths: { pair: used } }, queue)
        }
        const whole = reached.length === n
        yield draw('end', whole ? `All ${n === 1 ? 'is' : `${n} are`} reached${n === 1 ? '' : ` with ${m} tunnels, so none was left over for a circle`}. It is a tree: true.` : `Only ${reached.length} of ${n} are reached. The number was right, so a tunnel must have been wasted on a circle: false.`, { reached: reached.length }, whole ? { tone: { good: all(n) }, paths: { good: tunnels } } : { tone: { pair: reached, bad: all(n).filter((x) => !reached.includes(x)) } })
        return whole
      },
      code: {
        python: `
def is_tree(n, tunnels):
    if len(tunnels) != n - 1:                      #@ begin count
        return False                               #@ no

    near = [[] for _ in range(n)]
    for a, b in tunnels:
        near[a].append(b)
        near[b].append(a)
    reached = {0}                                  #@ start
    waiting = [0]                                  #@ start
    for chamber in waiting:                        #@ walk
        for other in near[chamber]:                #@ walk
            if other not in reached:
                reached.add(other)                 #@ new
                waiting.append(other)
    return len(reached) == n                       #@ end
`,
        js: `
function isTree(n, tunnels) {
  if (tunnels.length !== n - 1) return false;        //@ begin count no

  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of tunnels) {
    near[a].push(b);
    near[b].push(a);
  }
  const reached = new Set([0]);                      //@ start
  for (const chamber of reached) {                   //@ walk
    for (const other of near[chamber]) {             //@ walk
      reached.add(other);                            //@ new
    }
  }
  return reached.size === n;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isTree(int n, int[][] tunnels) {
    if (tunnels.length != n - 1) return false;       //@ begin count no

    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] tunnel : tunnels) {
      near.get(tunnel[0]).add(tunnel[1]);
      near.get(tunnel[1]).add(tunnel[0]);
    }
    boolean[] reached = new boolean[n];
    Deque<Integer> waiting = new ArrayDeque<>();
    reached[0] = true;                               //@ start
    waiting.add(0);                                  //@ start
    int count = 0;
    while (!waiting.isEmpty()) {
      int chamber = waiting.poll();                  //@ walk
      count++;
      for (int other : near.get(chamber)) {          //@ walk
        if (reached[other]) continue;
        reached[other] = true;                       //@ new
        waiting.add(other);
      }
    }
    return count == n;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isTree(int n, const vector<vector<int>>& tunnels) {
  if ((int)tunnels.size() != n - 1) return false;    //@ begin count no

  vector<vector<int>> near(n);
  for (const auto& tunnel : tunnels) {
    near[tunnel[0]].push_back(tunnel[1]);
    near[tunnel[1]].push_back(tunnel[0]);
  }
  vector<bool> reached(n, false);
  vector<int> waiting{0};                            //@ start
  reached[0] = true;                                 //@ start
  for (size_t next = 0; next < waiting.size(); next++) {
    int chamber = waiting[next];                     //@ walk
    for (int other : near[chamber]) {                //@ walk
      if (reached[other]) continue;
      reached[other] = true;                         //@ new
      waiting.push_back(other);
    }
  }
  return (int)waiting.size() == n;                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only counts the tunnels',
      js: `
function isTree(n, tunnels) {
  return tunnels.length === n - 1;
}
`,
    },
    {
      name: 'Only looks for a circle',
      js: `
function isTree(n, tunnels) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  for (const [a, b] of tunnels) {
    if (top(a) === top(b)) return false;
    parent[top(b)] = top(a);
  }
  return true;
}
`,
    },
    {
      name: 'Only looks whether every chamber can be reached',
      js: `
function isTree(n, tunnels) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of tunnels) { near[a].push(b); near[b].push(a); }
  const reached = new Set([0]);
  for (const x of reached) for (const y of near[x]) reached.add(y);
  return reached.size === n;
}
`,
    },
    {
      name: 'Takes the tunnel it came through for a circle',
      js: `
function isTree(n, tunnels) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of tunnels) { near[a].push(b); near[b].push(a); }
  const reached = new Set([0]), waiting = [0];
  for (const x of waiting) for (const y of near[x]) {
    if (reached.has(y)) return false;
    reached.add(y);
    waiting.push(y);
  }
  return reached.size === n;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting alone', text: 'The right number of tunnels says nothing about where they are. One can be wasted on a circle while a chamber stays cut off. Count, but then also check that everything can be reached.', wrong: 'Only counts the tunnels', shows: { n: 4, tunnels: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'No circle is not enough', text: 'Several separate pieces without a circle are a forest, not a tree. The union of parts must end with a single one.', wrong: 'Only looks for a circle', shows: { n: 3, tunnels: [[1, 2]] } },
    { title: 'Everything reached is not enough', text: 'With a circle every chamber can be reached too, only in more than one way. Either look for the circle, or count the tunnels.', wrong: 'Only looks whether every chamber can be reached', shows: { n: 3, tunnels: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Seeing a circle in the way back', text: 'Each tunnel leads in both directions. In the walk the chamber you came from is always a neighbour that was reached before. That is no circle. Counting the tunnels avoids this trap.', wrong: 'Takes the tunnel it came through for a circle', shows: { n: 2, tunnels: [[0, 1]] } },
  ],
  questions: [
    { q: 'How many links does a tree with n points have?', a: 'Always n − 1. Each point except one can be given the link that leads towards that one, and then every link is given away exactly once.' },
    { q: 'Where is the root of this tree?', a: 'There is none, and any point can be it. Pick a point up, and all others hang below it. In a family tree or a folder tree the root is chosen, the links stay the same.' },
    { q: 'What is the difference between a tree and a spanning tree?', a: 'A spanning tree is taken from a larger network: it keeps all points, but only just enough links to hold them together. By itself it is a tree like this one.' },
    { q: 'Which of the two solutions should I take?', a: 'If all links are there, count and walk once. If they arrive one by one, join parts: then you learn at which link it stops being a tree.' },
    { q: 'What if links have a direction?', a: 'Then one more thing has to hold: no two arrows may lead into the same point. Count the arrows into each point. One point, the root, must have none, all others exactly one, and everything must be reached from the root.' },
  ],
  related: ['is-there-a-circle-of-links', 'count-connected-groups', 'is-it-a-spanning-tree', 'link-that-closes-a-circle'],
}
