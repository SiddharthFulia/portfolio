const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 88,
  title: 'Can the points be split into two camps',
  known: ['bipartite graph', 'two-colouring'],
  also: ['is the graph bipartite', 'possible bipartition', 'odd cycle'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['graph', 'breadth-first search', 'union-find'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'Two tents, many children, and some pairs that must not sleep in the same tent. Is there a way to share them out?',

  task: [
    'At a holiday camp there are two big tents and `n` children, numbered from 0 to `n - 1`. Some pairs quarrel all night. The list `quarrels` holds these pairs, such as `[2, 5]`.',
    'Every child has to sleep in one of the two tents, and no quarrelling pair may be in the same one. Return `true` if that is possible, else `false`. There is room for any number of children in each tent, and a tent may also stay empty.',
  ],
  call: {
    name: 'twoTents',
    takes: {
      n: { type: 'int', label: 'Children', min: 1, max: 50000, most: 8 },
      quarrels: { type: 'int[][]', label: 'Pairs that quarrel', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
    },
    gives: 'bool',
    valid({ n, quarrels }) {
      if (quarrels.some((q) => q.length !== 2)) return 'Each entry needs two children, such as [0, 3].'
      const far = quarrels.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no child ${far}. With ${n} children the last one is ${n - 1}.`
      const same = quarrels.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: nobody quarrels with themselves.`
    },
  },
  examples: [
    { in: { n: 6, quarrels: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4]] }, out: true, why: '0 and 2 take the first tent, 1 and 3 the second. 4 quarrels with 3, so 4 goes into the first. 5 can sleep in either.' },
    { in: { n: 5, quarrels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, out: false, why: 'Go round from 0: the tents have to alternate. 4 would be in the same tent as 0 then, and these two quarrel.' },
    { in: { n: 4, quarrels: [[0, 1], [2, 3], [1, 3]] }, out: true, why: '0 and 3 in one tent, 1 and 2 in the other.' },
  ],
  limits: [
    { is: '1 to 50,000 children', so: 'There are 2ⁿ ways to share out n children. With 60 of them you would already try for years.' },
    { is: '0 to 50,000 quarrels', so: 'Each of them can be looked at once or twice, but not once per child.' },
    { is: 'The quarrels may fall into groups that have nothing to do with each other', met: ({ n, quarrels }) => n > 3 && quarrels.length < 3 && quarrels.length > 0 },
  ],
  hints: [
    'Put one child into a tent. For whom is the tent decided by that, and for whom after them?',
    'Nothing has to be guessed. All those who quarrel with a child must go into the other tent. When do you notice that it cannot work?',
    'It fails if a child has to go into the tent where somebody they quarrel with already is. And what about children that you never reach from the first one?',
  ],
  asks: {
    views: { camp: { type: 'graph', label: 'a line joins two who quarrel' } },
    *steps({ n, quarrels }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, camp: { nodes: nodesOf(n), edges: quarrels, tone, paths } })
      yield draw('Six children. A line joins two who quarrel, and they need different tents.')
      yield draw('Put 0 into the first tent, shown in blue. Because of the lines, 1 and 3 have to go into the other one, shown in violet.', { pair: [0], kept: [1, 3] }, { now: [[0, 1], [3, 0]] })
      yield draw('2 quarrels with 1 and with 3. Both are in the violet tent, so 2 goes into the blue one.', { pair: [0, 2], kept: [1, 3] }, { now: [[1, 2], [2, 3]] })
      yield draw('4 quarrels with 3 only and goes into the blue tent too.', { pair: [0, 2, 4], kept: [1, 3] }, { now: [[3, 4]] })
      yield draw('5 quarrels with nobody. Either tent will do.', { pair: [0, 2, 4, 5], kept: [1, 3] })
      yield draw('Each line has a blue end and a violet end. So the answer is true.', { pair: [0, 2, 4, 5], kept: [1, 3] }, { good: quarrels })
    },
  },
  cases: [
    { name: 'One child', in: { n: 1, quarrels: [] } },
    { name: 'Two who quarrel', in: { n: 2, quarrels: [[1, 0]] } },
    { name: 'Three who all quarrel', in: { n: 3, quarrels: [[0, 1], [1, 2], [0, 2]] } },
    { name: 'The trouble is far from child 0', in: { n: 7, quarrels: [[0, 1], [2, 3], [4, 5], [5, 6], [6, 4]] } },
    { name: 'The same pair named twice', in: { n: 3, quarrels: [[0, 1], [1, 0], [1, 2]] } },
    { name: 'One child quarrels with all others', in: { n: 6, quarrels: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4]] } },
    { name: 'Two groups meet late', in: { n: 6, quarrels: [[0, 1], [2, 3], [4, 5], [0, 2], [1, 3], [3, 5]] } },
    { name: 'A second group with three in a ring', in: { n: 6, quarrels: [[0, 1], [2, 3], [3, 4], [4, 2], [4, 5]] } },
    { name: 'A ring of seven', in: { n: 7, quarrels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] } },
    { name: 'Child 0 quarrels with nobody', in: { n: 5, quarrels: [[1, 2], [2, 3], [3, 1], [3, 4]] } },
    { name: 'A pair, and a ring of three apart', in: { n: 5, quarrels: [[0, 1], [2, 3], [3, 4], [4, 2]] } },
    { name: 'Two quarrels far apart', in: { n: 4, quarrels: [[0, 1], [2, 3]] } },
  ],
  large: [18, 2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), side = r.list(n, () => r.chance(0.5)), clean = size || r.chance(0.45), quarrels = []
    const most = size ? n : r.int(1, 9)
    for (let k = 0; k < most; k++) {
      const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n
      if (!clean || side[a] !== side[b]) quarrels.push([a, b])
    }
    return { n, quarrels }
  },
  worst: (n) => ({ n, quarrels: nodesOf(n - 1).map((i) => [i, i + 1]).concat(n > 2 ? [[n - 1, n % 2 ? 0 : 1]] : []) }),

  approaches: [
    {
      id: 'try-every-way',
      name: 'Try every way to share them out',
      time: 'O(m · 2ⁿ)', space: 'O(1)',
      cost: 'With m quarrels: each child can be in one of two tents, which makes 2ⁿ ways for n children. For each way up to m pairs are checked.',
      idea: [
        'Write a way to share out the children as a row of zeros and ones: a 0 for the first tent, a 1 for the second. All these rows are just the numbers from 0 to 2ⁿ - 1, written in binary.',
        'For each number go through the quarrels. If a pair has the same digit, this way is no good. If none has, you are done.',
      ],
      right: 'Every way to use the two tents belongs to exactly one of the numbers, and each of them is tested against all the quarrels. So a way that works is found if there is one.',
      use: 'Only for a handful of children, up to about 20. It is a good check for a faster solution.',
      growth: false,
      views: { camp: { type: 'graph', label: 'who quarrels with whom' }, tents: { type: 'row', label: 'for each child: the number of the tent' } },
      *steps({ n, quarrels }) {
        const nodes = nodesOf(n), total = 2 ** n
        const draw = (at, say, way, tone, paths, vars = { way }) => ({ at, say, vars, camp: { nodes, edges: quarrels, tone, paths }, tents: { cells: nodes.map((i) => (way >> i) & 1), tone } })
        yield draw('all', `${n} children and two tents make ${total} ways. Begin with everybody in tent 0.`, 0, {}, {})
        for (let way = 0; way < total; way++) {
          const split = { pair: nodes.filter((i) => !((way >> i) & 1)), kept: nodes.filter((i) => (way >> i) & 1) }
          const clash = quarrels.find(([a, b]) => ((way >> a) & 1) === ((way >> b) & 1))
          if (!clash) {
            yield draw('good', `Way ${way}: each quarrelling pair is in two different tents. The answer is true.`, way, split, { good: quarrels })
            return true
          }
          if (way < 12 || way > total - 4) yield draw('check', `Way ${way}: ${clash[0]} and ${clash[1]} quarrel, but both are in tent ${(way >> clash[0]) & 1}. This way is no good.`, way, { ...split, bad: clash }, { bad: [clash] })
          else if (way === 12) yield draw('check', 'And so on, one way after the other.', way, split, {})
        }
        yield draw('none', `All ${total} ways fail. The answer is false.`, total - 1, {}, {}, {})
        return false
      },
      code: {
        python: `
def two_tents(n, quarrels):
    for way in range(2 ** n):                  #@ all
        if all((way >> a) & 1 != (way >> b) & 1 for a, b in quarrels):   #@ check
            return True                        #@ good
    return False                               #@ none
`,
        js: `
function twoTents(n, quarrels) {
  for (let way = 0; way < 2 ** n; way++) {     //@ all
    if (quarrels.every(([a, b]) => ((way >> a) & 1) !== ((way >> b) & 1))) {   //@ check
      return true;                             //@ good
    }
  }
  return false;                                //@ none
}
`,
        java: `
class Solution {
  static boolean twoTents(int n, int[][] quarrels) {
    for (long way = 0; way < 1L << n; way++) { //@ all
      if (works(way, quarrels)) return true;   //@ good
    }
    return false;                              //@ none
  }

  private static boolean works(long way, int[][] quarrels) {
    for (int[] pair : quarrels) {              //@ check
      if (((way >> pair[0]) & 1) == ((way >> pair[1]) & 1)) return false;   //@ check
    }
    return true;                               //@ check
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool works(long long way, const vector<vector<int>>& quarrels) {
  for (const auto& pair : quarrels) {          //@ check
    if (((way >> pair[0]) & 1) == ((way >> pair[1]) & 1)) return false;   //@ check
  }
  return true;                                 //@ check
}

bool twoTents(int n, const vector<vector<int>>& quarrels) {
  for (long long way = 0; way < 1LL << n; way++) {   //@ all
    if (works(way, quarrels)) return true;     //@ good
  }
  return false;                                //@ none
}
`,
      },
    },
    {
      id: 'groups-with-opposites',
      name: 'Put all enemies of a child together',
      time: 'O(n + m log n)', space: 'O(n)',
      cost: 'Each of the m quarrels means a few climbs. As every climb shortens the way it takes, one costs at most about log n steps on average, and mostly far fewer.',
      idea: [
        'With two tents, all children who quarrel with the same one have to be in the same tent, the other one. So for each child remember one enemy, and when a second comes, join the two into one group: these stay together.',
        'The groups are kept as trees in which each child knows a parent, and the top stands for the whole group. If the two of a quarrel are in one group already, they would have to share a tent. Then it is impossible.',
      ],
      right: 'Two children come into one group only if they must sleep in the same tent, so a quarrel inside a group rules everything out. If no quarrel lies inside a group, each group has at most one opposite group, the one with its enemies. Then you can put one of the two into each tent, group by group.',
      use: 'If the quarrels become known one after the other and you want to notice at once which one makes it impossible. It needs no lists of neighbours.',
      views: { camp: { type: 'graph', label: 'the quarrels looked at so far' }, enemy: { type: 'row', label: 'for each child: the first enemy' }, groups: { type: 'sets', label: 'these have to stay together' } },
      *steps({ n, quarrels }) {
        const parent = nodesOf(n), enemy = Array(n).fill(null), nodes = nodesOf(n)
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const draw = (at, say, k, tone = {}, paths = {}) => ({ at, say, camp: { nodes, edges: quarrels.slice(0, k), tone, paths }, enemy: { cells: enemy.map((e) => e ?? '–'), tone }, groups: { parent, tone } })
        yield draw('begin', 'Nobody has an enemy yet, and every child is a group of its own.', 0)
        for (const [k, [a, b]] of quarrels.entries()) {
          if (top(a) === top(b)) {
            yield draw(['clash', 'against'], `${a} and ${b} quarrel, but they are in one group and would have to share a tent. The answer is false.`, k + 1, { bad: [a, b] }, { bad: [[a, b]] })
            return false
          }
          yield draw('clash', `${a} and ${b} quarrel. They are in different groups, so this is possible so far.`, k + 1, { now: [a, b] }, { now: [[a, b]] })
          for (const [x, y] of [[a, b], [b, a]]) {
            if (enemy[x] === null) {
              enemy[x] = y
              yield draw('first', `${y} is the first enemy of ${x}. Note it.`, k + 1, { now: [x], pair: [y] }, { now: [[a, b]] })
            } else {
              const e = enemy[x], [p, q] = [top(e), top(y)]
              parent[q] = p
              yield draw('join', p === q ? `${x} already has the enemy ${e}. ${e === y ? 'It is the same one' : `${e} and ${y} are in one group already`}, so nothing changes.` : `${x} already has the enemy ${e}. So ${e} and ${y} must be in the same tent: join their groups.`, k + 1, { now: [x], good: [e, y] }, { now: [[a, b]] })
            }
          }
        }
        yield draw('end', 'No quarrel lies inside a group. The answer is true.', quarrels.length)
        return true
      },
      code: {
        python: `
def two_tents(n, quarrels):
    parent = list(range(n))                    #@ begin
    enemy = [None] * n                         #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in quarrels:
        if top(a) == top(b):                   #@ clash
            return False                       #@ against
        for x, y in ((a, b), (b, a)):
            if enemy[x] is None:               #@ first
                enemy[x] = y                   #@ first
            else:
                parent[top(y)] = top(enemy[x]) #@ join

    return True                                #@ end
`,
        js: `
function twoTents(n, quarrels) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ begin
  const enemy = Array(n).fill(null);           //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  for (const [a, b] of quarrels) {
    if (top(a) === top(b)) return false;       //@ clash against
    for (const [x, y] of [[a, b], [b, a]]) {
      if (enemy[x] === null) enemy[x] = y;     //@ first
      else parent[top(y)] = top(enemy[x]);     //@ join
    }
  }

  return true;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean twoTents(int n, int[][] quarrels) {
    int[] parent = new int[n], enemy = new int[n];   //@ begin
    for (int i = 0; i < n; i++) parent[i] = i; //@ begin
    Arrays.fill(enemy, -1);                    //@ begin

    for (int[] pair : quarrels) {
      if (top(parent, pair[0]) == top(parent, pair[1])) return false;   //@ clash against
      for (int side = 0; side < 2; side++) {
        int x = pair[side], y = pair[1 - side];
        if (enemy[x] == -1) enemy[x] = y;      //@ first
        else parent[top(parent, y)] = top(parent, enemy[x]);   //@ join
      }
    }

    return true;                               //@ end
  }

  private static int top(int[] parent, int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

bool twoTents(int n, const vector<vector<int>>& quarrels) {
  vector<int> parent(n), enemy(n, -1);         //@ begin
  iota(parent.begin(), parent.end(), 0);       //@ begin

  for (const auto& pair : quarrels) {
    if (top(parent, pair[0]) == top(parent, pair[1])) return false;   //@ clash against
    for (int side = 0; side < 2; side++) {
      int x = pair[side], y = pair[1 - side];
      if (enemy[x] == -1) enemy[x] = y;        //@ first
      else parent[top(parent, y)] = top(parent, enemy[x]);   //@ join
    }
  }

  return true;                                 //@ end
}
`,
      },
    },
    {
      id: 'fill-the-tents-in-turn',
      name: 'Let each child decide for the next ones',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each child gets a tent once and stands in the queue once. Each of the m quarrels is looked at twice, once from each side.',
      idea: [
        'Put a child into tent 0. Then everyone they quarrel with has to go into tent 1, the enemies of these into tent 0 again, and so on. A queue holds the children whose enemies are still to be looked at.',
        'If an enemy already has a tent, compare. The other tent is fine. The same tent means that it cannot work.',
        'When the queue is empty, one group is done. Start again with any child that has no tent yet, because the groups do not touch each other.',
      ],
      right: 'Only the first child of each group is placed freely. That does no harm: swapping the two tents for a whole group changes nothing. Everything after that is forced. So if two who quarrel end up in the same tent, no other way would have helped, and if that never happens, the tents are filled correctly.',
      use: 'The standard way. It also delivers the sharing itself, and with a stack in place of the queue it works just as well.',
      views: { camp: { type: 'graph', label: 'blue: tent 0, violet: tent 1' }, tents: { type: 'row', label: 'for each child: the number of the tent' }, queue: { type: 'queue', label: 'enemies still to be looked at' } },
      *steps({ n, quarrels }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n), tent = Array(n).fill(null), queue = [], fine = []
        for (const [a, b] of quarrels) { near[a].push(b); near[b].push(a) }
        const draw = (at, say, tone = {}, paths = {}) => {
          const all = { pair: nodes.filter((i) => tent[i] === 0), kept: nodes.filter((i) => tent[i] === 1), ...tone }
          return { at, say, camp: { nodes, edges: quarrels, tone: all, paths: { good: fine, ...paths } }, tents: { cells: tent.map((t) => t ?? '–'), tone: all }, queue: { cells: queue, tone: { pair: places(queue).filter((i) => tent[queue[i]] === 0), kept: places(queue).filter((i) => tent[queue[i]] === 1) } } }
        }
        yield draw('begin', 'Write down for each child who quarrels with them. Nobody has a tent yet.')
        for (const first of nodes) {
          if (tent[first] !== null) continue
          tent[first] = 0
          queue.push(first)
          yield draw('start', `${first} has no tent and nothing decides it. Take tent 0.`, { now: [first] })
          while (queue.length) {
            const child = queue.shift()
            if (!near[child].length) { yield draw('take', `Take ${child} from the queue. ${child} quarrels with nobody.`, { now: [child] }); continue }
            const fresh = [...new Set(near[child])].filter((x) => tent[x] === null), known = [...new Set(near[child])].filter((x) => tent[x] !== null)
            for (const other of near[child]) {
              if (tent[other] === tent[child]) {
                yield draw(['clash', 'against'], `${child} is in tent ${tent[child]}, and so is ${other}. But these two quarrel, so the answer is false.`, { bad: [child, other] }, { bad: [[child, other]] })
                return false
              }
              if (tent[other] === null) { tent[other] = 1 - tent[child]; queue.push(other) }
              fine.push([child, other])
            }
            const there = `${list(known.length ? known : [0])} ${known.length === 1 ? 'is' : 'are'}`, side = `tent ${1 - tent[child]}`
            const say = fresh.length ? `${list(fresh)} ${fresh.length === 1 ? 'has' : 'have'} to go into ${side}.${known.length ? ` ${there} there already.` : ''}` : `${there} in ${side} already, which fits.`
            yield draw(['take', fresh.length ? 'place' : 'clash'], `${child} is in tent ${tent[child]}. ${say}`, { now: [child] }, { now: near[child].map((x) => [child, x]) })
          }
        }
        yield draw('end', 'Everybody has a tent, and no quarrelling pair shares one. The answer is true.')
        return true
      },
      code: {
        python: `
from collections import deque

def two_tents(n, quarrels):
    near = [[] for _ in range(n)]              #@ begin
    for a, b in quarrels:                      #@ begin
        near[a].append(b)                      #@ begin
        near[b].append(a)                      #@ begin

    tent = [None] * n                          #@ begin
    for first in range(n):
        if tent[first] is not None:
            continue
        tent[first] = 0                        #@ start
        queue = deque([first])                 #@ start
        while queue:
            child = queue.popleft()            #@ take
            for other in near[child]:          #@ take
                if tent[other] is None:
                    tent[other] = 1 - tent[child]   #@ place
                    queue.append(other)        #@ place
                elif tent[other] == tent[child]:    #@ clash
                    return False               #@ against

    return True                                #@ end
`,
        js: `
function twoTents(n, quarrels) {
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of quarrels) {             //@ begin
    near[a].push(b);                           //@ begin
    near[b].push(a);                           //@ begin
  }

  const tent = Array(n).fill(null);            //@ begin
  for (let first = 0; first < n; first++) {
    if (tent[first] !== null) continue;
    tent[first] = 0;                           //@ start
    const queue = [first];                     //@ start
    for (const child of queue) {               //@ take
      for (const other of near[child]) {       //@ take
        if (tent[other] === null) {
          tent[other] = 1 - tent[child];       //@ place
          queue.push(other);                   //@ place
        } else if (tent[other] === tent[child]) {   //@ clash
          return false;                        //@ against
        }
      }
    }
  }

  return true;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean twoTents(int n, int[][] quarrels) {
    List<List<Integer>> near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
    for (int[] pair : quarrels) {              //@ begin
      near.get(pair[0]).add(pair[1]);          //@ begin
      near.get(pair[1]).add(pair[0]);          //@ begin
    }

    int[] tent = new int[n];                   //@ begin
    Arrays.fill(tent, -1);                     //@ begin
    for (int first = 0; first < n; first++) {
      if (tent[first] != -1) continue;
      tent[first] = 0;                         //@ start
      Queue<Integer> queue = new ArrayDeque<>();   //@ start
      queue.add(first);                        //@ start
      while (!queue.isEmpty()) {
        int child = queue.remove();            //@ take
        for (int other : near.get(child)) {    //@ take
          if (tent[other] == -1) {
            tent[other] = 1 - tent[child];     //@ place
            queue.add(other);                  //@ place
          } else if (tent[other] == tent[child]) {   //@ clash
            return false;                      //@ against
          }
        }
      }
    }

    return true;                               //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

bool twoTents(int n, const vector<vector<int>>& quarrels) {
  vector<vector<int>> near(n);                 //@ begin
  for (const auto& pair : quarrels) {          //@ begin
    near[pair[0]].push_back(pair[1]);          //@ begin
    near[pair[1]].push_back(pair[0]);          //@ begin
  }

  vector<int> tent(n, -1);                     //@ begin
  for (int first = 0; first < n; first++) {
    if (tent[first] != -1) continue;
    tent[first] = 0;                           //@ start
    queue<int> waiting;                        //@ start
    waiting.push(first);                       //@ start
    while (!waiting.empty()) {
      int child = waiting.front();             //@ take
      waiting.pop();                           //@ take
      for (int other : near[child]) {          //@ take
        if (tent[other] == -1) {
          tent[other] = 1 - tent[child];       //@ place
          waiting.push(other);                 //@ place
        } else if (tent[other] == tent[child]) {   //@ clash
          return false;                        //@ against
        }
      }
    }
  }

  return true;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every ring of quarrels for impossible',
      js: `
function twoTents(n, quarrels) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => (parent[x] === x ? x : top(parent[x]));
  for (const [a, b] of quarrels) {
    if (top(a) === top(b)) return false;
    parent[top(a)] = top(b);
  }
  return true;
}
`,
    },
    {
      name: 'Decides pair by pair and never moves anyone',
      js: `
function twoTents(n, quarrels) {
  const tent = Array(n).fill(null);
  for (const [a, b] of quarrels) {
    if (tent[a] === null) tent[a] = tent[b] === null ? 0 : 1 - tent[b];
    if (tent[b] === null) tent[b] = 1 - tent[a];
    if (tent[a] === tent[b]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Looks only at the group of child 0',
      js: `
function twoTents(n, quarrels) {
  const near = Array.from({ length: n }, () => []), tent = Array(n).fill(null);
  for (const [a, b] of quarrels) { near[a].push(b); near[b].push(a); }
  tent[0] = 0;
  const queue = [0];
  for (const child of queue) for (const other of near[child]) {
    if (tent[other] === null) { tent[other] = 1 - tent[child]; queue.push(other); }
    else if (tent[other] === tent[child]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Searches only for three who all quarrel',
      js: `
function twoTents(n, quarrels) {
  const near = Array.from({ length: n }, () => new Set());
  for (const [a, b] of quarrels) { near[a].add(b); near[b].add(a); }
  return !quarrels.some(([a, b]) => [...near[a]].some((x) => near[b].has(x)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Placing the pairs in the order of the list', text: 'If neither of a pair has a tent yet, you would have to guess, and a later quarrel can prove the guess wrong. Follow the quarrels from child to child instead, so that only the first one of a group is free.', wrong: 'Decides pair by pair and never moves anyone', shows: { n: 4, quarrels: [[0, 1], [2, 3], [0, 2]] } },
    { title: 'Forgetting the other groups', text: 'From child 0 you reach only those who hang together with it by quarrels. Start anew with every child that has no tent at the end.', wrong: 'Looks only at the group of child 0', shows: { n: 4, quarrels: [[1, 2], [2, 3], [1, 3]] } },
    { title: 'Thinking that a ring is always a problem', text: 'A ring with an even number of children works: the tents alternate, and at the end it fits. Only a ring with an odd number fails.', wrong: 'Takes every ring of quarrels for impossible', shows: { n: 4, quarrels: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
    { title: 'Looking for triangles only', text: 'Three who all quarrel are the shortest odd ring, but five or seven in a ring are just as impossible.', wrong: 'Searches only for three who all quarrel', shows: { n: 5, quarrels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] } },
  ],
  questions: [
    { q: 'What is a bipartite graph?', a: 'A graph whose points can be split into two sides so that every line runs from one side to the other. That is just what is asked here. Typical ones are people and the tasks they can do, or buyers and goods.' },
    { q: 'What do rings of odd length have to do with it?', a: 'It is possible exactly when there is no ring with an odd number of children. On the way round the tents alternate, and after an odd number of steps you come back with the wrong tent.' },
    { q: 'And with three tents?', a: 'Then nothing is forced any more: an enemy can go into either of two tents. No fast way is known for this. It is the colouring of a graph with three colours, one of the famous hard problems.' },
    { q: 'In how many ways can they be shared out, if it works?', a: 'Each group can be turned round, independently of the others. With `k` groups there are 2ᵏ ways, where a child without any quarrels counts as a group too.' },
    { q: 'How would I show why it does not work?', a: 'Note for each child who placed it. When two in the same tent quarrel, go back from both along these notes until the ways meet. Together with the quarrel they form a ring of odd length.' },
  ],
  related: ['walk-a-graph-in-rings', 'count-connected-groups', 'are-two-points-in-one-group', 'is-there-a-circle-of-links'],
}
