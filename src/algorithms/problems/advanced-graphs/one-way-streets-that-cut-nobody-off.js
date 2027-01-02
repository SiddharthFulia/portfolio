const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The hospital of sample 1: three rings side by side
const PLANS = { '7;0,4;2,5;4,1;0,2;5,6;4,2;3,1;5,1;6,3': [[0, 1], [2.3, 0], [1, 2], [3.6, 0], [1, 0], [2.3, 2], [3.6, 2]] }
/** Corridors whose direction is open are drawn as two arrows. */
const planOf = (wards, corridors) => (ways, tone = {}, paths = {}) => {
  const pos = PLANS[[wards, ...corridors].join(';')]
  return { nodes: upTo(wards), edges: corridors.flatMap(([a, b], i) => (ways[i] ? [ways[i]] : [[a, b], [b, a]])), ...(pos ? { pos } : {}), tone, paths }
}
const PLAN = { type: 'graph', directed: true, label: 'two arrows: still open both ways' }
const turn = (ways) => ways.map(([a, b]) => [b, a])
function found(wards, arrows) {
  const out = upTo(wards).map(() => []), seen = new Set([0])
  for (const [a, b] of arrows) out[a].push(b)
  for (const x of seen) for (const y of out[x]) seen.add(y)
  return seen
}
const climb = ([first, ...more]) => `from ${first}${more.length ? ` over ${list(more)}` : ''}`
const missing = (wards, arrows) => { const seen = found(wards, arrows); return upTo(wards).filter((x) => !seen.has(x)) }

export default {
  rank: 17021,
  title: 'One-way corridors that cut nobody off',
  known: ['strong orientation', 'Robbins’ theorem'],
  also: ['one-way street problem', 'orient the edges of a graph', 'strongly connected orientation'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'bridges', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'depth-first search', 'stack'],
  topics: ['graphs', 'graph-traversal', 'stacks'],
  about: 'Two beds do not fit past each other in the corridors of an old hospital. Make them all one-way, but so that every ward still gets to every other one.',

  task: [
    'In an old hospital the corridors are so narrow that two beds cannot pass each other. So each corridor is to become a one-way corridor. There are `wards` wards, numbered from 0 to `wards - 1`, and an entry `[a, b]` of `corridors` joins the wards `a` and `b`. Two wards can be joined by more than one corridor.',
    'Afterwards a bed must still get **from every ward to every other one**, perhaps with a detour.',
    'Return the list of corridors in the given order, each as `[from, to]` in its new direction. If it cannot be done, return an empty list. Often there are many right answers, and every one of them counts.',
  ],
  call: {
    name: 'oneWays',
    takes: {
      wards: { type: 'int', label: 'Wards', min: 2, max: 100000, most: 7 },
      corridors: { type: 'int[][]', label: 'Corridors', min: 0, max: 99999, least: 1, upTo: 120000, most: 10 },
    },
    gives: 'int[][]',
    valid({ wards, corridors }) {
      if (corridors.some((c) => c.length !== 2)) return 'Each corridor needs two wards, such as [0, 3].'
      for (const [a, b] of corridors) {
        if (a >= wards || b >= wards) return `There is no ward ${Math.max(a, b)}. With ${wards} wards the last one is ${wards - 1}.`
        if (a === b) return 'A corridor has to join two different wards.'
      }
    },
  },
  same(got, want, { wards, corridors }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    if (!want.length) return true
    if (got.some((w, i) => !Array.isArray(w) || w.length !== 2 || !((w[0] === corridors[i][0] && w[1] === corridors[i][1]) || (w[0] === corridors[i][1] && w[1] === corridors[i][0])))) return false
    return found(wards, got).size === wards && found(wards, turn(got)).size === wards
  },
  examples: [
    { in: { wards: 7, corridors: [[0, 4], [2, 5], [4, 1], [0, 2], [5, 6], [4, 2], [3, 1], [5, 1], [6, 3]] }, out: [[0, 4], [5, 2], [4, 1], [2, 0], [6, 5], [2, 4], [1, 3], [5, 1], [3, 6]], why: 'Seven of them make a round trip: 0, 4, 1, 3, 6, 5, 2 and back to 0. It passes all wards, so the two others may lead any way.' },
    { in: { wards: 7, corridors: [[1, 0], [0, 2], [2, 1], [2, 5], [5, 3], [3, 6], [6, 4], [4, 5]] }, out: [], why: 'Between 2 and 5 there is one corridor only. Whichever way it leads, nobody comes back.' },
    { in: { wards: 3, corridors: [[1, 0], [0, 1], [1, 2], [2, 1]] }, out: [[1, 0], [0, 1], [1, 2], [2, 1]], why: 'There are always two corridors side by side, so one can lead there and the other one back.' },
  ],
  limits: [
    { is: '2 to 100,000 wards, all in one ring at worst', so: 'A walk can go 100,000 wards deep. A function that calls itself does not get that far, so keep a stack of your own.' },
    { is: '1 to 120,000 corridors', so: 'You can walk along each corridor a few times, but not search the whole hospital anew for each one.' },
  ],
  hints: [
    'When is it impossible? Look at a corridor without which the hospital would fall into two parts.',
    'Each corridor that lies on a ring can be made safe by sending the ring round in one direction. How can you deal with all rings in a single walk?',
    'Walk in depth, and let each corridor lead the way you first go through it. Then new wards are reached downwards and all other corridors lead back up. What must hold for each branch, so that somebody comes out of it again?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ wards, corridors }) {
      const draw = planOf(wards, corridors), none = corridors.map(() => null), right = directed(wards, corridors)
      const bad = corridors.map(([a, b]) => (a < b ? [a, b] : [b, a]))
      yield { say: 'Seven wards and nine corridors. So far all of them can be used both ways.', plan: draw(none) }
      yield { say: 'One try: always from the smaller number to the larger one. Then no corridor leads to 0, and nobody gets back there.', plan: draw(bad, { bad: [0] }) }
      yield { say: 'Another try. Now there is a way from 0 to every ward, for example to 6.', plan: draw(right, { now: [0, 6] }, { good: wayFrom(wards, right, 0, 6) }) }
      yield { say: 'And there is one back, from 6 to 0. It works for all pairs of wards, so this is a right answer.', plan: draw(right, { now: [0, 6] }, { good: wayFrom(wards, right, 6, 0) }) }
    },
  },
  hidden: [
    { name: 'A single corridor', in: { wards: 2, corridors: [[0, 1]] }, breaks: 'Returning directions without a check. From one of the two wards nobody gets away.', catches: ['Never says that it is impossible'] },
    { name: 'A dead end at a ring', in: { wards: 5, corridors: [[3, 0], [0, 2], [2, 3], [4, 1], [1, 2], [2, 4], [1, 4]].slice(0, 5) }, breaks: 'Returning directions although ward 4 has only one corridor.', catches: ['Never says that it is impossible'] },
    { name: 'Two rings, no corridor between', in: { wards: 6, corridors: [[0, 3], [3, 5], [5, 0], [1, 2], [2, 4], [4, 1]] }, breaks: 'Looking only at the part of ward 0. Wards 1, 2 and 4 cannot be reached at all.', catches: ['Forgets wards in another part'] },
    { name: 'A ward without corridors', in: { wards: 4, corridors: [[2, 1], [1, 3], [3, 2]] }, breaks: 'Code that begins at ward 0 and takes at least one corridor there for granted. Here 0 is cut off from the ring of the others.', catches: ['Forgets wards in another part'] },
    { name: 'Two rings, one corridor between', in: { wards: 8, corridors: [[1, 6], [6, 0], [0, 7], [7, 1], [7, 2], [2, 5], [5, 3], [3, 4], [4, 2]] }, breaks: 'Looking only for wards with a single corridor. Each ward has at least two here, and yet it cannot be done.', catches: ['Looks only for dead ends', 'Never says that it is impossible'] },
    { name: 'Two rings that share a ward', in: { wards: 7, corridors: [[0, 1], [1, 4], [4, 6], [6, 0], [4, 2], [2, 3], [3, 5], [5, 4]] }, breaks: 'Saying no because all ways go through ward 4. Only a corridor can be too few, a ward can be passed in both directions.', catches: ['Says no when a ward holds two parts together'] },
    { name: 'Three corridors side by side', in: { wards: 4, corridors: [[2, 1], [1, 2], [2, 1], [0, 3], [3, 0], [1, 0], [0, 1]] }, breaks: 'Taking a second corridor to the same ward for the one you came by. It is the way back here.', catches: ['Takes corridors side by side for one'] },
    { name: 'Side by side, but apart', in: { wards: 4, corridors: [[0, 2], [2, 0], [1, 3], [3, 1]] }, breaks: 'Checking each corridor for a second way, and nothing else. Each one has a neighbour, but 0 and 1 never get to each other.', catches: ['Forgets wards in another part'] },
    { name: 'One ring of five', in: { wards: 5, corridors: [[0, 2], [4, 2], [4, 1], [3, 1], [0, 3]] }, breaks: 'Giving directions by a walk in rings around ward 0. Both sides of the ring then lead away from it.', catches: ['Gives directions by a walk in rings'] },
    { name: 'Middle size, by chance', size: 1000, make: (r, n) => ringAndMore(r, n, Math.floor(n * 1.2)), breaks: 'Trying all directions. With 1,200 corridors there are far too many.', catches: ['all-directions', 'Gives directions by a walk in rings'] },
    { name: 'Largest size, one ring', size: 100000, make: (r, n) => ringAndMore(r, n, n), breaks: 'A walk through the whole ring for each corridor. And a walk that calls itself, 100,000 calls deep.', catches: ['all-directions', 'one-corridor-after-the-other'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ringAndMore(r, n, Math.floor(n * 1.2)), breaks: 'Searching a way back for each corridor. It leads through thousands of wards almost every time.', catches: ['all-directions', 'one-corridor-after-the-other', 'Gives directions by a walk in rings'] },
    { name: 'Largest size, one weak corridor', size: 100000, make: (r, n) => twoRings(r, n), want: () => [], breaks: 'Two rings of 50,000 wards with one corridor between them. Every ward has two corridors or more, and yet it cannot be done.', catches: ['all-directions', 'one-corridor-after-the-other', 'Looks only for dead ends'] },
  ],
  random(r, n) {
    if (n) return ringAndMore(r, n, Math.floor(n * 1.2))
    const wards = r.int(2, 6), corridors = []
    for (let i = 1; i < wards; i++) if (!r.chance(0.1)) corridors.push([i, r.int(Math.max(0, i - 2), i - 1)])
    for (let k = r.int(0, 4); k > 0; k--) { const a = r.int(0, wards - 1), b = r.int(0, wards - 2); corridors.push([a, b < a ? b : b + 1]) }
    return { wards, corridors: corridors.length ? r.shuffle(corridors) : [[0, 1]] }
  },
  worst: (n) => ({ wards: n, corridors: upTo(n).map((i) => (i % 3 ? [i, (i + 1) % n] : [(i + 1) % n, i])) }),

  approaches: [
    {
      id: 'all-directions',
      name: 'Try all directions',
      time: 'O(2ᵐ · (n + m))', space: 'O(n + m)',
      cost: 'Each of the m corridors has two directions, which makes 2ᵐ plans. For each plan you walk through the hospital twice. With 40 corridors that is already more than a trillion plans.',
      idea: [
        'Write down for each corridor whether it is turned, and count through these marks like a counter with the digits 0 and 1.',
        'To test a plan you need no walk from every ward. Walk once from ward 0 along the arrows and once against them. If both walks reach all wards, everybody gets to 0 and from there to everybody.',
      ],
      right: 'The counter goes through all plans, so a right one is not missed. And the test is enough: from any ward x there is a way to 0, as the walk against the arrows has found x, and from 0 there is one to any y. Together they lead from x to y.',
      use: 'Up to about 20 corridors, and to check a faster program.',
      views: { plan: { type: 'graph', directed: true, label: 'red: cannot get there or back' } },
      *steps({ wards, corridors }) {
        const draw = planOf(wards, corridors), m = corridors.length, turned = Array(m).fill(false)
        for (let tries = 1, last = 0; ; tries++) {
          const ways = corridors.map(([a, b], i) => (turned[i] ? [b, a] : [a, b])), there = missing(wards, ways), back = missing(wards, turn(ways)), good = !there.length && !back.length
          if (good || tries < 4) {
            const skipped = tries - last - 1
            last = tries
            const lead = `${skipped ? `${skipped} more ${skipped === 1 ? 'plan' : 'plans'} did not work. ` : ''}Plan ${tries}${tries === 1 ? ', all as given' : ''}: `
            yield { at: ['choose', 'check'], say: good ? `${lead}0 gets to all wards, and all wards get to 0. Return it.` : there.length ? `${lead}From 0 nobody gets to ${list(there)}.` : `${lead}0 gets to all wards, but from ${list(back)} nobody gets back to 0.`, vars: {}, plan: draw(ways, good ? { good: upTo(wards) } : { now: [0], bad: there.length ? there : back }) }
          }
          if (good) return ways
          let i = 0
          while (i < m && turned[i]) turned[i++] = false
          if (i === m) { yield { at: 'none', say: `All ${tries} plans have been tried, and none of them works. Return an empty list.`, vars: {}, plan: draw(corridors.map(() => null)) }; return [] }
          turned[i] = true
        }
      },
      code: {
        python: `
def one_ways(wards, corridors):
    def all_reached(arrows):
        out = [[] for _ in range(wards)]
        for a, b in arrows:
            out[a].append(b)
        seen, todo = {0}, [0]
        while todo:
            for y in out[todo.pop()]:
                if y not in seen:
                    seen.add(y)
                    todo.append(y)
        return len(seen) == wards

    m = len(corridors)
    turned = [False] * m
    while True:
        ways = [[b, a] if turned[i] else [a, b]   #@ choose
                for i, (a, b) in enumerate(corridors)]
        if all_reached(ways) and all_reached([[b, a] for a, b in ways]):   #@ check
            return ways
        i = 0
        while i < m and turned[i]:
            turned[i] = False
            i += 1
        if i == m:
            return []                             #@ none
        turned[i] = True
`,
        js: `
function oneWays(wards, corridors) {
  function allReached(arrows) {
    const out = Array.from({ length: wards }, () => []);
    for (const [a, b] of arrows) out[a].push(b);
    const seen = new Set([0]), todo = [0];
    while (todo.length > 0) {
      for (const y of out[todo.pop()]) {
        if (seen.has(y)) continue;
        seen.add(y);
        todo.push(y);
      }
    }
    return seen.size === wards;
  }

  const m = corridors.length, turned = Array(m).fill(false);
  while (true) {
    const ways = corridors.map(([a, b], i) => (turned[i] ? [b, a] : [a, b]));   //@ choose
    const back = ways.map(([a, b]) => [b, a]);
    if (allReached(ways) && allReached(back)) return ways;   //@ check
    let i = 0;
    while (i < m && turned[i]) turned[i++] = false;
    if (i === m) return [];                       //@ none
    turned[i] = true;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] oneWays(int wards, int[][] corridors) {
    int m = corridors.length;
    boolean[] turned = new boolean[m];
    while (true) {
      int[][] ways = new int[m][], back = new int[m][];
      for (int i = 0; i < m; i++) {
        int a = corridors[i][0], b = corridors[i][1];
        ways[i] = turned[i] ? new int[] {b, a} : new int[] {a, b};   //@ choose
        back[i] = new int[] {ways[i][1], ways[i][0]};
      }
      if (allReached(wards, ways) && allReached(wards, back)) return ways;   //@ check
      int i = 0;
      while (i < m && turned[i]) turned[i++] = false;
      if (i == m) return new int[0][];            //@ none
      turned[i] = true;
    }
  }

  static boolean allReached(int wards, int[][] arrows) {
    List<List<Integer>> out = new ArrayList<>();
    for (int x = 0; x < wards; x++) out.add(new ArrayList<>());
    for (int[] w : arrows) out.get(w[0]).add(w[1]);
    boolean[] seen = new boolean[wards];
    int[] todo = new int[wards];
    int left = 1, size = 1;
    seen[0] = true;
    while (left > 0) {
      for (int y : out.get(todo[--left])) {
        if (seen[y]) continue;
        seen[y] = true;
        size++;
        todo[left++] = y;
      }
    }
    return size == wards;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool allReached(int wards, const vector<vector<int>>& arrows) {
  vector<vector<int>> out(wards);
  for (const auto& w : arrows) out[w[0]].push_back(w[1]);
  vector<char> seen(wards, 0);
  vector<int> todo = {0};
  int size = 1;
  seen[0] = 1;
  while (!todo.empty()) {
    int x = todo.back();
    todo.pop_back();
    for (int y : out[x]) {
      if (seen[y]) continue;
      seen[y] = 1;
      size++;
      todo.push_back(y);
    }
  }
  return size == wards;
}

vector<vector<int>> oneWays(int wards, const vector<vector<int>>& corridors) {
  int m = corridors.size();
  vector<char> turned(m, 0);
  while (true) {
    vector<vector<int>> ways, back;
    for (int i = 0; i < m; i++) {
      int a = corridors[i][0], b = corridors[i][1];
      ways.push_back(turned[i] ? vector<int>{b, a} : vector<int>{a, b});   //@ choose
      back.push_back({ways[i][1], ways[i][0]});
    }
    if (allReached(wards, ways) && allReached(wards, back)) return ways;   //@ check
    int i = 0;
    while (i < m && turned[i]) turned[i++] = 0;
    if (i == m) return {};                        //@ none
    turned[i] = 1;
  }
}
`,
      },
    },
    {
      id: 'one-corridor-after-the-other',
      name: 'Decide one corridor after the other',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'One or two searches for each corridor, and each can go through the whole hospital. In a ring of 100,000 wards the way back always leads round the whole ring, which makes 10 billion steps.',
      idea: [
        'Begin with all corridors open both ways. Then decide them in the given order, and take care that at every moment everybody still gets everywhere.',
        'Let the corridor lead from a to b. That does no harm if there is still a way from b back to a. If not, turn it round and look for a way from a to b. If that fails as well, this corridor is the only link between two parts, and it is impossible.',
      ],
      right: [
        'Say there is no way from b back to a once the corridor leads to b, and none from a to b if it leads to a. Then look at all wards you get to from a without it, and all you get to from b. Every ward is in one of these groups. None is in both: it could reach a or b itself before, and so one of the two would get to the other.',
        'So the corridor is the only link between the two groups, and one-way it can never do. In all other cases one of the two directions keeps every pair together, and the next corridor starts from a hospital in which all is well.',
      ],
      use: 'When some corridors are one-way from the start. Then this still works, and a single walk does not.',
      views: { plan: PLAN },
      *steps({ wards, corridors }) {
        const draw = planOf(wards, corridors), ways = corridors.map(() => null)
        const now = (i, w) => corridors.flatMap(([a, b], j) => (j === i ? [w] : ways[j] ? [ways[j]] : [[a, b], [b, a]]))
        const away = missing(wards, now(-1))
        yield { at: 'begin', say: away.length ? `All corridors are open both ways, and still nobody gets from 0 to ${list(away)}. Return an empty list.` : 'All corridors are open both ways, and everybody gets everywhere. That must stay so.', vars: {}, plan: draw(ways, away.length ? { bad: away } : {}) }
        if (away.length) return []
        for (let i = 0; i < corridors.length; i++) {
          const [a, b] = corridors[i]
          let back = wayFrom(wards, now(i, [a, b]), b, a)
          if (back) {
            ways[i] = [a, b]
            yield { at: 'first', say: `Let it lead from ${a} to ${b}. There is a way back: ${[b, ...back.map((w) => w[1])].join(', ')}. So it stays like that.`, vars: {}, plan: draw(ways, { now: [a, b] }, { now: [[a, b]], good: back }) }
            continue
          }
          back = wayFrom(wards, now(i, [b, a]), a, b)
          ways[i] = back ? [b, a] : [a, b]
          yield back
            ? { at: ['first', 'second'], say: `If it led from ${a} to ${b}, nobody would get back to ${a}. So turn it round, from ${b} to ${a}. Now there is a way back: ${[a, ...back.map((w) => w[1])].join(', ')}.`, vars: {}, plan: draw(ways, { now: [a, b] }, { now: [[b, a]], good: back }) }
            : { at: ['first', 'second'], say: `From ${a} to ${b} there is no way back, and from ${b} to ${a} neither. So this is the only link between two parts. Return an empty list.`, vars: {}, plan: draw(ways, { bad: [a, b] }, { bad: [[a, b]] }) }
          if (!back) return []
        }
        yield { at: 'end', say: 'All corridors are decided, and after each one everybody still got everywhere. Return the directions.', vars: {}, plan: draw(ways, { good: upTo(wards) }) }
        return ways
      },
      code: {
        python: `
def one_ways(wards, corridors):
    near = [[] for _ in range(wards)]
    for i, (a, b) in enumerate(corridors):
        near[a].append((b, i, 1))
        near[b].append((a, i, 2))
    way = [0] * len(corridors)
    seen = [-1] * wards

    def reaches(start, goal, mark):
        seen[start] = mark
        todo = [start]
        for x in todo:
            if x == goal:
                return True
            for y, i, side in near[x]:
                if seen[y] != mark and (way[i] == 0 or way[i] == side):
                    seen[y] = mark
                    todo.append(y)
        return False

    reaches(0, -1, 0)                             #@ begin
    if -1 in seen:                                #@ begin
        return []
    for i, (a, b) in enumerate(corridors):
        way[i] = 1                                #@ first
        if not reaches(b, a, 2 * i + 1):          #@ first
            way[i] = 2                            #@ second
            if not reaches(a, b, 2 * i + 2):      #@ second
                return []
    return [[a, b] if way[i] == 1 else [b, a] for i, (a, b) in enumerate(corridors)]   #@ end
`,
        js: `
function oneWays(wards, corridors) {
  const near = Array.from({ length: wards }, () => []);
  corridors.forEach(([a, b], i) => {
    near[a].push([b, i, 1]);
    near[b].push([a, i, 2]);
  });
  const way = Array(corridors.length).fill(0), seen = Array(wards).fill(-1);

  function reaches(start, goal, mark) {
    const todo = [start];
    seen[start] = mark;
    for (const x of todo) {
      if (x === goal) return true;
      for (const [y, i, side] of near[x]) {
        if (seen[y] === mark || (way[i] !== 0 && way[i] !== side)) continue;
        seen[y] = mark;
        todo.push(y);
      }
    }
    return false;
  }

  reaches(0, -1, 0);                              //@ begin
  if (seen.includes(-1)) return [];               //@ begin
  for (let i = 0; i < corridors.length; i++) {
    const [a, b] = corridors[i];
    way[i] = 1;                                   //@ first
    if (reaches(b, a, 2 * i + 1)) continue;       //@ first
    way[i] = 2;                                   //@ second
    if (!reaches(a, b, 2 * i + 2)) return [];     //@ second
  }
  return corridors.map(([a, b], i) => (way[i] === 1 ? [a, b] : [b, a]));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static int[] way, seen, todo;

  static boolean reaches(int start, int goal, int mark) {
    int size = 1;
    todo[0] = start;
    seen[start] = mark;
    for (int k = 0; k < size; k++) {
      int x = todo[k];
      if (x == goal) return true;
      for (int[] d : near.get(x)) {
        int y = d[0], w = way[d[1]];
        if (seen[y] == mark || (w != 0 && w != d[2])) continue;
        seen[y] = mark;
        todo[size++] = y;
      }
    }
    return false;
  }

  static int[][] oneWays(int wards, int[][] corridors) {
    int m = corridors.length;
    near = new ArrayList<>();
    for (int x = 0; x < wards; x++) near.add(new ArrayList<>());
    for (int i = 0; i < m; i++) {
      near.get(corridors[i][0]).add(new int[] {corridors[i][1], i, 1});
      near.get(corridors[i][1]).add(new int[] {corridors[i][0], i, 2});
    }
    way = new int[m]; seen = new int[wards]; todo = new int[wards];
    Arrays.fill(seen, -1);
    reaches(0, -1, 0);                            //@ begin
    for (int s : seen) if (s < 0) return new int[0][];   //@ begin
    for (int i = 0; i < m; i++) {
      int a = corridors[i][0], b = corridors[i][1];
      way[i] = 1;                                 //@ first
      if (reaches(b, a, 2 * i + 1)) continue;     //@ first
      way[i] = 2;                                 //@ second
      if (!reaches(a, b, 2 * i + 2)) return new int[0][];   //@ second
    }
    int[][] ways = new int[m][];
    for (int i = 0; i < m; i++) {
      int a = corridors[i][0], b = corridors[i][1];
      ways[i] = way[i] == 1 ? new int[] {a, b} : new int[] {b, a};
    }
    return ways;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

vector<vector<array<int, 3>>> near;
vector<int> way, seen, todo;

bool reaches(int start, int goal, int mark) {
  todo.assign(1, start);
  seen[start] = mark;
  for (size_t k = 0; k < todo.size(); k++) {
    int x = todo[k];
    if (x == goal) return true;
    for (const auto& [y, i, side] : near[x]) {
      if (seen[y] == mark || (way[i] != 0 && way[i] != side)) continue;
      seen[y] = mark;
      todo.push_back(y);
    }
  }
  return false;
}

vector<vector<int>> oneWays(int wards, const vector<vector<int>>& corridors) {
  int m = corridors.size();
  near.assign(wards, {});
  for (int i = 0; i < m; i++) {
    near[corridors[i][0]].push_back({corridors[i][1], i, 1});
    near[corridors[i][1]].push_back({corridors[i][0], i, 2});
  }
  way.assign(m, 0);
  seen.assign(wards, -1);
  reaches(0, -1, 0);                              //@ begin
  if (count(seen.begin(), seen.end(), -1) > 0) return {};   //@ begin
  for (int i = 0; i < m; i++) {
    int a = corridors[i][0], b = corridors[i][1];
    way[i] = 1;                                   //@ first
    if (reaches(b, a, 2 * i + 1)) continue;       //@ first
    way[i] = 2;                                   //@ second
    if (!reaches(a, b, 2 * i + 2)) return {};     //@ second
  }
  vector<vector<int>> ways;
  for (int i = 0; i < m; i++) {
    int a = corridors[i][0], b = corridors[i][1];
    ways.push_back(way[i] == 1 ? vector<int>{a, b} : vector<int>{b, a});
  }
  return ways;                                    //@ end
}
`,
      },
    },
    {
      id: 'down-and-back-up',
      name: 'New wards downwards, all others back up',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'You stand at each ward once and look at each corridor from both ends. That is a few hundred thousand steps in all, no matter how the rings lie.',
      idea: [
        'Walk in depth from ward 0 and number the wards as you find them. A corridor leads the way you first go through it. So it either goes down to a new ward, or from a ward back up to one that lies on your way.',
        'Keep for each ward the smallest number you can get to from its branch: `low`. When you go back from a ward x to the ward above, look at `low[x]`. If it is larger than the number of the ward above, no corridor leads out of this branch. Then it is impossible.',
        'In the end all wards must have a number, else the hospital had several parts from the start.',
      ],
      right: [
        'From 0 you get to every ward, always downwards. For the way back take any ward x other than 0. The check says that from its branch a corridor leads up to a number that is smaller than that of x. So you get from x down and up to a ward with a smaller number, and from there on again, until you stand at 0.',
        'And if the check fails, all corridors out of the branch of x were looked at, and only the one you came by leads out. One-way it can serve only one of the two directions, so nobody can do it.',
      ],
      use: 'The usual way. The same numbers also find the links that hold a network together.',
      views: { plan: PLAN, table: { type: 'grid', look: 'table', label: 'number of each ward, and how far back' } },
      *steps({ wards, corridors }) {
        const draw = planOf(wards, corridors), near = nearOf(wards, corridors), ways = corridors.map(() => null)
        const num = Array(wards).fill(-1), low = Array(wards).fill(-1), place = Array(wards).fill(0), stack = [0]
        const table = (tone = {}) => ({ rows: [num, low].map((row) => row.map((v) => (v < 0 ? '' : v))), top: upTo(wards), left: ['number', 'low'], tone })
        let count = 1
        num[0] = low[0] = 0
        yield { at: 'begin', say: 'Begin at ward 0 and give it the number 0. All corridors are still open both ways.', vars: {}, plan: draw(ways, { now: [0] }), table: table({ now: [[0, 0], [1, 0]] }) }
        for (let climbed = []; stack.length;) {
          const x = stack.at(-1)
          if (place[x] === near[x].length) {
            stack.pop()
            if (!stack.length) { if (climbed.length) yield { at: 'back', say: `Go back ${climb(climbed)} to 0. Each branch has a corridor that leads out of it.`, vars: {}, plan: draw(ways, { now: [0] }), table: table() }; break }
            const up = stack.at(-1)
            if (low[x] > num[up]) {
              yield { at: 'back', say: `Go back from ${x} to ${up}. The branch of ${x} gets to number ${low[x]} at best, and ${up} has number ${num[up]}. Only this corridor leads out, so return an empty list.`, vars: {}, plan: draw(ways, { bad: [x, up] }, { bad: [[up, x]] }), table: table({ bad: [[1, x], [0, up]] }) }
              return []
            }
            climbed.push(x)
            low[up] = Math.min(low[up], low[x])
            continue
          }
          const [y, i] = near[x][place[x]++]
          if (ways[i]) continue
          const lead = climbed.length ? `Go back ${climb(climbed)} to ${x}. ` : ''
          climbed = []
          ways[i] = [x, y]
          if (num[y] < 0) {
            num[y] = low[y] = count++
            stack.push(y)
            yield { at: ['direct', 'down'], say: `${lead}From ${x} go to ${y}. That ward is new and gets the number ${num[y]}. The corridor leads down.`, vars: {}, plan: draw(ways, { now: [y] }, { now: [[x, y]] }), table: table({ now: [[0, y], [1, y]] }) }
          } else {
            low[x] = Math.min(low[x], num[y])
            yield { at: ['direct', 'up'], say: `${lead}The next corridor of ${x} leads to ${y}, which has number ${num[y]} already. So it leads back up${low[x] === num[y] ? `, and ${x} gets back to ${num[y]}` : ''}.`, vars: {}, plan: draw(ways, { now: [x], good: [y] }, { good: [[x, y]] }), table: table({ now: [[1, x]], good: [[0, y]] }) }
          }
        }
        const all = count === wards, rest = upTo(wards).filter((x) => num[x] < 0)
        yield { at: 'end', say: all ? 'All wards have a number. Return the directions in the given order.' : `${list(rest)} ${rest.length > 1 ? 'have' : 'has'} no number, so nobody gets there. Return an empty list.`, vars: {}, plan: draw(ways, all ? { good: upTo(wards) } : { bad: rest }), table: table() }
        return all ? ways : []
      },
      code: {
        python: `
def one_ways(wards, corridors):
    near = [[] for _ in range(wards)]
    for i, (a, b) in enumerate(corridors):
        near[a].append((b, i))
        near[b].append((a, i))
    num, low, place = [-1] * wards, [0] * wards, [0] * wards
    ways = [None] * len(corridors)
    stack, count = [0], 1
    num[0] = 0                                    #@ begin
    while stack:
        x = stack[-1]
        if place[x] == len(near[x]):
            stack.pop()
            if not stack:
                break
            up = stack[-1]
            if low[x] > num[up]:                  #@ back
                return []
            low[up] = min(low[up], low[x])        #@ back
            continue
        y, i = near[x][place[x]]
        place[x] += 1
        if ways[i]:
            continue
        ways[i] = [x, y]                          #@ direct
        if num[y] < 0:
            num[y] = low[y] = count               #@ down
            count += 1
            stack.append(y)                       #@ down
        else:
            low[x] = min(low[x], num[y])          #@ up
    return ways if count == wards else []         #@ end
`,
        js: `
function oneWays(wards, corridors) {
  const near = Array.from({ length: wards }, () => []);
  corridors.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const num = Array(wards).fill(-1), low = Array(wards).fill(0);
  const place = Array(wards).fill(0);
  const ways = Array(corridors.length).fill(null), stack = [0];
  let count = 1;
  num[0] = 0;                                     //@ begin
  while (stack.length > 0) {
    const x = stack[stack.length - 1];
    if (place[x] === near[x].length) {
      stack.pop();
      if (stack.length === 0) break;
      const up = stack[stack.length - 1];
      if (low[x] > num[up]) return [];            //@ back
      low[up] = Math.min(low[up], low[x]);        //@ back
      continue;
    }
    const [y, i] = near[x][place[x]++];
    if (ways[i] !== null) continue;
    ways[i] = [x, y];                             //@ direct
    if (num[y] < 0) {
      num[y] = low[y] = count++;                  //@ down
      stack.push(y);                              //@ down
    } else {
      low[x] = Math.min(low[x], num[y]);          //@ up
    }
  }
  return count === wards ? ways : [];             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] oneWays(int wards, int[][] corridors) {
    List<List<int[]>> near = new ArrayList<>();
    for (int x = 0; x < wards; x++) near.add(new ArrayList<>());
    for (int i = 0; i < corridors.length; i++) {
      near.get(corridors[i][0]).add(new int[] {corridors[i][1], i});
      near.get(corridors[i][1]).add(new int[] {corridors[i][0], i});
    }
    int[] num = new int[wards], low = new int[wards], place = new int[wards];
    int[] stack = new int[wards];
    int[][] ways = new int[corridors.length][];
    int count = 1, high = 1;
    Arrays.fill(num, -1);
    num[0] = 0;                                   //@ begin
    while (high > 0) {
      int x = stack[high - 1];
      if (place[x] == near.get(x).size()) {
        high--;
        if (high == 0) break;
        int up = stack[high - 1];
        if (low[x] > num[up]) return new int[0][];   //@ back
        low[up] = Math.min(low[up], low[x]);      //@ back
        continue;
      }
      int[] next = near.get(x).get(place[x]++);
      int y = next[0], i = next[1];
      if (ways[i] != null) continue;
      ways[i] = new int[] {x, y};                 //@ direct
      if (num[y] < 0) {
        num[y] = low[y] = count++;                //@ down
        stack[high++] = y;                        //@ down
      } else {
        low[x] = Math.min(low[x], num[y]);        //@ up
      }
    }
    return count == wards ? ways : new int[0][];  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> oneWays(int wards, const vector<vector<int>>& corridors) {
  vector<vector<pair<int, int>>> near(wards);
  for (int i = 0; i < (int)corridors.size(); i++) {
    near[corridors[i][0]].push_back({corridors[i][1], i});
    near[corridors[i][1]].push_back({corridors[i][0], i});
  }
  vector<int> num(wards, -1), low(wards, 0), place(wards, 0), stack = {0};
  vector<vector<int>> ways(corridors.size());
  int count = 1;
  num[0] = 0;                                     //@ begin
  while (!stack.empty()) {
    int x = stack.back();
    if (place[x] == (int)near[x].size()) {
      stack.pop_back();
      if (stack.empty()) break;
      int up = stack.back();
      if (low[x] > num[up]) return {};            //@ back
      low[up] = min(low[up], low[x]);             //@ back
      continue;
    }
    auto [y, i] = near[x][place[x]++];
    if (!ways[i].empty()) continue;
    ways[i] = {x, y};                             //@ direct
    if (num[y] < 0) {
      num[y] = low[y] = count++;                  //@ down
      stack.push_back(y);                         //@ down
    } else {
      low[x] = min(low[x], num[y]);               //@ up
    }
  }
  if (count < wards) ways.clear();
  return ways;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Gives directions by a walk in rings', js: `
function oneWays(wards, corridors) {
  const near = Array.from({ length: wards }, () => []);
  corridors.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const ways = corridors.map(() => null), seen = new Set([0]);
  for (const x of seen) {
    for (const [y, i] of near[x]) {
      if (ways[i]) continue;
      ways[i] = [x, y];
      seen.add(y);
    }
  }
  if (seen.size < wards || near.some((c) => c.length < 2)) return [];
  return ways;
}
` },
    { name: 'Never says that it is impossible', js: walkWith({ weak: 'false' }) },
    { name: 'Looks only for dead ends', js: walkWith({ weak: 'near[x].length === 1 || near[up].length === 1' }) },
    { name: 'Forgets wards in another part', js: walkWith({ end: 'ways.map((w, i) => w || corridors[i])' }) },
    { name: 'Says no when a ward holds two parts together', js: walkWith({ weak: 'low[x] > num[up] || (low[x] === num[up] && up !== 0)' }) },
    { name: 'Takes corridors side by side for one', js: walkWith({ skip: 'if (stack.length > 1 && y === stack[stack.length - 2]) { ways[i] = ways[i] || [x, y]; continue; }' }) },
  ],
  mistakes: [
    { title: 'Walking in rings instead of in depth', text: 'A walk in rings finds all wards too. But its corridors all lead away from the start, and the others join two wards that are about equally far away. None of them leads back to the start. Only in depth does a corridor to a known ward lead up the same way.', wrong: 'Gives directions by a walk in rings', shows: { wards: 4, corridors: [[0, 1], [2, 1], [2, 3], [3, 0]] } },
    { title: 'Checking only for dead ends', text: 'A ward with a single corridor makes it impossible. But that is not the only case: two rings that are joined by one corridor have no dead end at all, and still nobody comes back. What counts is whether a whole branch has a second way out.', wrong: 'Looks only for dead ends', shows: { wards: 4, corridors: [[0, 1], [1, 0], [1, 2], [3, 2], [2, 3]] } },
    { title: 'Recognising the way back by the ward', text: 'You must not use the corridor you came by a second time. Whoever skips the **ward** above instead of the corridor also skips a second corridor that leads to the same ward. Remember the number of the corridor.', wrong: 'Takes corridors side by side for one', shows: { wards: 2, corridors: [[1, 0], [0, 1]] } },
    { title: 'Mixing up weak corridors and weak wards', text: 'If all ways between two parts go through one ward, that is no problem, as a ward can be passed in both directions. So a branch may get back exactly to the ward above it. Only if it does not even get there is the corridor the only one.', wrong: 'Says no when a ward holds two parts together', shows: { wards: 5, corridors: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] } },
  ],
  questions: [
    { q: 'When exactly can it be done?', a: 'When the network hangs together and no single link holds it together, so when it has no bridge. This was proven in 1939 by Herbert Robbins, with the one-way streets of a town as the example.' },
    { q: 'Why are there only corridors down and up, and none across?', a: 'In a walk in depth you leave a ward only after all its corridors have been used. If one led to a ward in another finished branch, it would have been walked from there already. So the other end always lies on your own way.' },
    { q: 'What if some corridors are one-way from the start?', a: 'Then the single walk is no longer enough. The second approach still works: begin with a hospital in which everybody gets everywhere, and decide the open corridors one by one.' },
    { q: 'Can the detours become long?', a: 'Yes. In a ring the way to the neighbour can become as long as the whole ring. To find directions with short detours is a much harder question, for which no fast way is known.' },
  ],
  related: ['links-that-hold-the-network-together', 'strongly-connected-groups', 'points-that-hold-the-network-together', 'best-new-link-for-safety', 'walk-a-graph-to-the-end-first'],
}

function nearOf(wards, corridors) {
  const near = upTo(wards).map(() => [])
  corridors.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
  return near
}
/** The shortest way along the arrows, as a list of them, or nothing. */
function wayFrom(wards, arrows, start, goal) {
  const by = new Map([[start, null]])
  for (const [x] of by) for (const w of arrows) if (w[0] === x && !by.has(w[1])) by.set(w[1], w)
  if (!by.has(goal)) return null
  const way = []
  for (let w = by.get(goal); w; w = by.get(w[0])) way.unshift(w)
  return way
}
// A right answer for the picture of the question
function directed(wards, corridors) {
  const near = nearOf(wards, corridors), ways = corridors.map(() => null), num = new Map([[0, 0]])
  const walk = (x) => { for (const [y, i] of near[x]) if (!ways[i]) { ways[i] = [x, y]; if (!num.has(y)) { num.set(y, num.size); walk(y) } } }
  walk(0)
  return ways
}
// A ring through all wards and more corridors across it, in any order and direction
function ringAndMore(r, n, count) {
  const at = r.shuffle(upTo(n)), corridors = at.map((x, i) => [x, at[(i + 1) % n]])
  while (corridors.length < count) { const a = r.int(0, n - 1), b = r.int(0, n - 2); corridors.push([a, b < a ? b : b + 1]) }
  return { wards: n, corridors: r.shuffle(corridors.map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))) }
}
// Two rings with one corridor between them, which stands last in the list
function twoRings(r, n) {
  const at = r.shuffle(upTo(n)), half = n >> 1, ring = (part) => part.map((x, i) => [x, part[(i + 1) % part.length]])
  return { wards: n, corridors: [...r.shuffle([...ring(at.slice(0, half)), ...ring(at.slice(half))].map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))), [at[0], at[half]]] }
}
// The best way with one thing changed, for the answers that are wrong
function walkWith({ weak = 'low[x] > num[up]', end = 'count === wards ? ways : []', skip = '' }) {
  return `
function oneWays(wards, corridors) {
  const near = Array.from({ length: wards }, () => []);
  corridors.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const num = Array(wards).fill(-1), low = Array(wards).fill(0), place = Array(wards).fill(0);
  const ways = corridors.map(() => null), stack = [0];
  let count = 1;
  num[0] = 0;
  while (stack.length > 0) {
    const x = stack[stack.length - 1];
    if (place[x] === near[x].length) {
      stack.pop();
      if (stack.length === 0) break;
      const up = stack[stack.length - 1];
      if (${weak}) return [];
      low[up] = Math.min(low[up], low[x]);
      continue;
    }
    const [y, i] = near[x][place[x]++];
    ${skip}
    if (ways[i] !== null) continue;
    ways[i] = [x, y];
    if (num[y] < 0) {
      num[y] = low[y] = count++;
      stack.push(y);
    } else {
      low[x] = Math.min(low[x], num[y]);
    }
  }
  return ${end};
}
`
}
