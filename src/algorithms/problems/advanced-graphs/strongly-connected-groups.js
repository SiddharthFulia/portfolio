const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const inWords = (groups) => list(groups.map((g) => `(${g.join(', ')})`))
// A colour for each group, neighbours in the list differ
const colours = (groups) => { const tone = { good: [], pair: [], kept: [], gone: [], now: [] }, names = ['good', 'pair', 'kept']; groups.forEach((g, i) => tone[names[i % 3]].push(...g)); return tone }
// The town of the first sample: a loop on the left, a larger one on the right, one square at the end
const SPOTS = { '[[0,5],[5,3],[3,0],[5,6],[0,1],[6,1],[1,4],[4,2],[4,7],[7,6],[7,2]]': [[1.1, 0], [2.3, 0.35], [5, 1.05], [0, 1.05], [3.5, 0], [1.1, 2.1], [2.3, 2.1], [3.5, 2.1]] }
const spotsOf = (streets) => SPOTS[JSON.stringify(streets)]
const lists = (n, pairs) => { const out = Array.from({ length: n }, () => []); for (const [a, b] of pairs) out[a].push(b); return out }
const turned = (streets) => streets.map(([a, b]) => [b, a])
function reach(from, next, allowed = () => true) {
  const seen = [from]
  for (const x of seen) for (const y of next[x]) if (!seen.includes(y) && allowed(y)) seen.push(y)
  return seen.sort((a, b) => a - b)
}
// The table of the groups: the newest one in green, at the end each in its colour
const tableOf = (groups, tone) => ({
  pairs: groups.map((g, i) => [i + 1, g.join(', ')]),
  tone: !tone.good ? {} : !tone.kept ? { good: [groups.length] } : Object.fromEntries(['good', 'pair', 'kept'].map((k, c) => [k, groups.flatMap((_, i) => (i % 3 === c ? [i + 1] : []))])),
})
const upTo = (k) => Array.from({ length: k }, (_, i) => i)

export default {
  rank: 316,
  title: 'Groups in which everyone reaches everyone',
  known: ['strongly connected components', 'Tarjan’s algorithm', 'Kosaraju’s algorithm'],
  also: ['SCC', 'strong components of a directed graph'],
  level: 'hard',
  sections: ['graph-search'],
  tags: ['strong components', 'depth-first search', 'graph', 'stack'],
  topics: ['graph-traversal', 'graphs', 'stacks'],
  about: 'A town with one-way streets only. Which squares belong together, because you can drive from each to each and also back?',

  task: [
    'An old town has `n` squares, numbered from 0 to `n - 1`, and only one-way streets. A street `[a, b]` leads from square `a` to square `b`, not back.',
    'Two squares belong to the same group if you can drive from the first to the second and also from the second to the first, over any number of streets. Every square belongs to exactly one group. If it has no partner, it is a group on its own.',
    'Return all groups, each as a list of its squares. The order of the groups does not matter, nor does the order inside of a group.',
  ],
  call: {
    name: 'roundTripGroups',
    takes: {
      n: { type: 'int', label: 'Squares', min: 1, max: 50000, most: 8 },
      streets: { type: 'int[][]', label: 'Streets (from, to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'int[][]',
    valid({ n, streets }) {
      if (streets.some((s) => s.length !== 2)) return 'Each street needs two squares, such as [0, 3].'
      if (streets.some(([a, b]) => a === b)) return 'A street has to lead to another square.'
      const far = streets.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no square ${far}. With ${n} ${n === 1 ? 'square' : 'squares'} the last one is ${n - 1}.`
    },
  },
  same: 'any order inside too',
  examples: [
    { in: { n: 8, streets: [[0, 5], [5, 3], [3, 0], [5, 6], [0, 1], [6, 1], [1, 4], [4, 2], [4, 7], [7, 6], [7, 2]] }, out: [[0, 3, 5], [1, 4, 6, 7], [2]], why: 'Two loops, with streets that lead from the first to the second but never back. From 2 no street leads away, so it stays alone.' },
    { in: { n: 4, streets: [[2, 0], [0, 3], [3, 1], [2, 1]] }, out: [[0], [1], [2], [3]], why: 'There is no loop at all. Wherever you drive, you never come back.' },
    { in: { n: 5, streets: [[1, 3], [3, 1], [3, 4], [4, 0], [0, 3], [2, 4]] }, out: [[0, 1, 3, 4], [2]], why: 'The short loop of 1 and 3 and the loop of 3, 4 and 0 share square 3, so all four reach each other. Nobody comes back to 2.' },
  ],
  limits: [
    { is: '1 to 50,000 squares, 0 to 100,000 streets', so: 'A search of its own for every square would take billions of steps. A fixed number of walks through the town has to be enough.' },
    { is: 'A loop can be up to 50,000 streets long', so: 'A function that calls itself for each square goes too deep. Keep the way in a list of your own.', met: ({ n }) => n === 50000 },
  ],
  hints: [
    'Take one square. Who can be reached from it, and who can reach it? What do you know about those who are in both lists?',
    'Replace each group by one large point. Can the arrows between these large points form a loop? What follows for a group that no arrow leads into?',
    'In a single walk: from the squares behind you there is a way to where you are now. What does it mean when a street leads back to one of them?',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'squares and one-way streets', directed: true }, groups: { type: 'map', label: 'groups found' } },
    *steps({ n, streets }) {
      const nodes = upTo(n), pos = spotsOf(streets)
      const draw = (say, tone = {}, paths = {}, groups = []) => ({ say, town: { nodes, edges: streets, pos, tone, paths }, groups: { pairs: groups.map((g, i) => [i + 1, g.join(', ')]) } })
      const one = { good: [0, 3, 5] }, loop = [[0, 5], [5, 3], [3, 0]]
      yield draw('An old town with eight squares. Every street may only be used in the direction of its arrow.')
      yield draw('Wanted are the groups of squares in which you can drive from each one to each other one.')
      yield draw('From 0 to 5, from 5 to 3, and from 3 back to 0. On a loop everybody reaches everybody, so these three are a group.', one, { good: loop }, [[0, 3, 5]])
      yield draw('1, 4, 7 and 6 lie on a loop as well: the second group.', { ...one, pair: [1, 4, 6, 7] }, { pair: [[1, 4], [4, 7], [7, 6], [6, 1]] }, [[0, 3, 5], [1, 4, 6, 7]])
      yield draw('Two streets lead from the first group to the second, but none leads back. One direction is not enough, so they stay two groups.', { ...one, pair: [1, 4, 6, 7] }, { now: [[0, 1], [5, 6]] }, [[0, 3, 5], [1, 4, 6, 7]])
      yield draw('You can drive to 2, but no street leads away from it. So 2 is a group on its own.', { ...one, pair: [1, 4, 6, 7], now: [2] }, { now: [[4, 2], [7, 2]] }, [[0, 3, 5], [1, 4, 6, 7], [2]])
      yield draw('Every square is in exactly one group. These three groups are the answer.', { ...one, pair: [1, 4, 6, 7], kept: [2] }, {}, [[0, 3, 5], [1, 4, 6, 7], [2]])
    },
  },
  hidden: [
    { name: 'One square', in: { n: 1, streets: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'No streets', in: { n: 4, streets: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One loop through all', in: { n: 6, streets: [[4, 2], [2, 0], [0, 5], [5, 1], [1, 3], [3, 4]] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'There and back', in: { n: 4, streets: [[0, 1], [1, 0], [2, 3], [3, 2], [1, 2]] }, breaks: 'Code that ignores the direction of the streets.', catches: ['Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk'] },
    { name: 'A loop with a tail at each end', in: { n: 6, streets: [[5, 1], [1, 2], [2, 4], [4, 1], [4, 0], [0, 3]] }, breaks: 'Code that looks at closed squares too when it takes the lowest number.', catches: ['Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk', 'Looks at closed squares too when it takes the lowest number'] },
    { name: 'Two loops that meet in one square', in: { n: 5, streets: [[2, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 2]] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'The late walk meets a finished group', in: { n: 5, streets: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 1], [3, 0]] }, breaks: 'Code that takes everybody who can be reached into the group.', catches: ['Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk', 'Looks at closed squares too when it takes the lowest number'] },
    { name: 'A shortcut across the loop', in: { n: 5, streets: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 3], [3, 0]] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'The loop closes at the very end', in: { n: 6, streets: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [4, 1]] }, breaks: 'Code that reads the order from the front in the second walk.', catches: ['Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Search from each square in both directions” runs out of time here.', catches: ['search-in-both-directions', 'Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk', 'Looks at closed squares too when it takes the lowest number'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Search from each square in both directions” runs out of time here.', catches: ['search-in-both-directions', 'Ignores the direction of the streets', 'Takes everybody who can be reached into the group', 'Reads the order from the front in the second walk', 'Looks at closed squares too when it takes the lowest number'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 8)
    if (n && r.chance(0.5)) {
      // Loops of all sizes, one after the other, with streets that only lead on
      const mix = r.shuffle(upTo(n)), streets = []
      for (let i = 0; i < n;) { const k = Math.min(n - i, r.int(1, 40)); for (let j = 0; k > 1 && j < k; j++) streets.push([mix[i + j], mix[i + ((j + 1) % k)]]); i += k }
      while (streets.length < 2 * n) { const a = r.int(0, n - 2); streets.push([mix[a], mix[r.int(a + 1, n - 1)]]) }
      return { n, streets: r.shuffle(streets) }
    }
    const street = () => { const a = r.int(0, size - 1), b = r.int(0, size - 2); return [a, b >= a ? b + 1 : b] }
    return { n: size, streets: r.list(n ? 2 * n : r.int(1, 12), street) }
  },
  // A long way without any loop, and in the last quarter one large loop
  worst(n) {
    const streets = [], from = n - Math.ceil(n / 4)
    for (let i = 0; i + 1 < n; i++) streets.push([i, i + 1])
    for (let i = 0; i + 2 < from; i++) streets.push([i, i + 2])
    streets.push([n - 1, from])
    return { n, streets: streets.filter(([a, b]) => a !== b) }
  },

  approaches: [
    {
      id: 'search-in-both-directions',
      name: 'Search from each square in both directions',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'In the worst case every square is a group on its own. Then there are 2n searches, each over up to n squares and m streets.',
      idea: [
        'Take a square that has no group yet and ask two questions. Who can be reached from it? And who can reach it? The second question is the same search, only with all arrows turned round.',
        'Whoever is in both answers can be reached and can come back. These squares, and nobody else, form the group. Then take the next square without a group.',
      ],
      right: 'Two squares in both lists of `s` reach each other as well: from the first to `s` and on to the second. So the common part is a whole group, and nobody outside of it can belong to it, for one of the two ways is missing.',
      use: 'For a small network, or when you want to know the group of one single square. Then two searches are enough, and nothing is quicker to write.',
      views: { town: { type: 'graph', label: 'reached from the square, or can reach it', directed: true }, groups: { type: 'map', label: 'groups found' } },
      *steps({ n, streets }) {
        const nodes = upTo(n), pos = spotsOf(streets), next = lists(n, streets), before = lists(n, turned(streets)), groups = [], of = Array(n).fill(-1)
        const draw = (at, say, tone = {}, back = false) => ({ at, say, town: { nodes, edges: back ? turned(streets) : streets, pos, tone: { gone: nodes.filter((i) => of[i] >= 0), ...tone } }, groups: tableOf(groups, tone) })
        yield draw('begin', 'Wanted are the groups in which everyone reaches everyone. Take the squares one after the other, and skip those that have a group already.')
        for (const s of nodes) {
          if (of[s] >= 0) continue
          const on = reach(s, next), back = reach(s, before), both = on.filter((x) => back.includes(x))
          yield draw('forward', on.length === 1 ? `Square ${s} has no group yet. No street leads away from it, so only ${s} itself can be reached.` : `Square ${s} has no group yet. Follow the arrows from ${s}: you come to ${list(on.filter((x) => x !== s))}.`, { pair: on, now: [s] })
          yield draw('backward', back.length === 1 ? `Turn all arrows round and search again. Nobody is found, so nobody can drive to ${s}.` : `Turn all arrows round and search from ${s} again. Whoever is found now can drive to ${s}: ${list(back.filter((x) => x !== s))}.`, { kept: back, now: [s] }, true)
          for (const x of both) of[x] = groups.length
          groups.push(both)
          yield draw('both', both.length === 1 ? `Only ${s} itself is in both lists, so it is a group on its own.` : `In both lists are ${list(both)}. They are reached and they come back, so they form a group. None of them needs a search any more.`, { good: both })
        }
        yield draw('end', `Every square has its group: ${inWords(groups)}.`, colours(groups))
        return groups
      },
      code: {
        python: `
def round_trip_groups(n, streets):
    out = [[] for _ in range(n)]
    into = [[] for _ in range(n)]
    for a, b in streets:
        out[a].append(b)
        into[b].append(a)

    def reached(start, near):
        seen = {start}
        line = [start]
        for square in line:
            for other in near[square]:
                if other not in seen:
                    seen.add(other)
                    line.append(other)
        return seen

    groups = []
    done = [False] * n                         #@ begin
    for square in range(n):
        if not done[square]:                   #@ begin
            there = reached(square, out)       #@ forward
            back = reached(square, into)       #@ backward
            group = list(there & back)         #@ both
            for member in group:
                done[member] = True
            groups.append(group)               #@ both
    return groups                              #@ end
`,
        js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []);
  const into = Array.from({ length: n }, () => []);
  for (const [a, b] of streets) {
    out[a].push(b);
    into[b].push(a);
  }

  function reached(start, near) {
    const seen = new Set([start]);
    for (const square of seen) {
      for (const other of near[square]) seen.add(other);
    }
    return seen;
  }

  const groups = [];
  const done = Array(n).fill(false);           //@ begin
  for (let square = 0; square < n; square++) {
    if (done[square]) continue;                //@ begin
    const there = reached(square, out);        //@ forward
    const back = reached(square, into);        //@ backward
    const group = [...there].filter((other) => back.has(other));   //@ both
    for (const member of group) done[member] = true;
    groups.push(group);                        //@ both
  }
  return groups;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] reached(int start, List<List<Integer>> near) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> line = new ArrayDeque<>();
    seen[start] = true;
    line.add(start);
    while (!line.isEmpty()) {
      for (int other : near.get(line.poll())) {
        if (!seen[other]) {
          seen[other] = true;
          line.add(other);
        }
      }
    }
    return seen;
  }

  static int[][] roundTripGroups(int n, int[][] streets) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int[] street : streets) {
      out.get(street[0]).add(street[1]);
      into.get(street[1]).add(street[0]);
    }

    List<int[]> groups = new ArrayList<>();
    boolean[] done = new boolean[n];           //@ begin
    for (int square = 0; square < n; square++) {
      if (done[square]) continue;              //@ begin
      boolean[] there = reached(square, out);  //@ forward
      boolean[] back = reached(square, into);  //@ backward
      List<Integer> group = new ArrayList<>();
      for (int other = 0; other < n; other++) {
        if (there[other] && back[other]) {     //@ both
          group.add(other);                    //@ both
          done[other] = true;
        }
      }
      groups.add(group.stream().mapToInt(i -> i).toArray());
    }
    return groups.toArray(new int[0][]);       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> reached(int start, const vector<vector<int>>& near) {
  vector<bool> seen(near.size(), false);
  vector<int> line{start};
  seen[start] = true;
  for (size_t i = 0; i < line.size(); i++) {
    for (int other : near[line[i]]) {
      if (!seen[other]) {
        seen[other] = true;
        line.push_back(other);
      }
    }
  }
  return seen;
}

vector<vector<int>> roundTripGroups(int n, const vector<vector<int>>& streets) {
  vector<vector<int>> out(n), into(n);
  for (const auto& street : streets) {
    out[street[0]].push_back(street[1]);
    into[street[1]].push_back(street[0]);
  }

  vector<vector<int>> groups;
  vector<bool> done(n, false);                 //@ begin
  for (int square = 0; square < n; square++) {
    if (done[square]) continue;                //@ begin
    vector<bool> there = reached(square, out); //@ forward
    vector<bool> back = reached(square, into); //@ backward
    vector<int> group;
    for (int other = 0; other < n; other++) {
      if (there[other] && back[other]) {       //@ both
        group.push_back(other);                //@ both
        done[other] = true;
      }
    }
    groups.push_back(group);
  }
  return groups;                               //@ end
}
`,
      },
    },
    {
      id: 'walk-twice',
      name: 'Walk twice, the second time against the arrows',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Two walks through the whole town. Each of them enters every one of the n squares once and looks at each of the m streets once.',
      idea: [
        'In the first walk drive on as long as a street leads to a new square. When there is none, the square is **finished**: write it into the list `order` and go back to where you came from. If squares are left over, start again at one of them.',
        'Then turn all arrows round and read `order` from the back. Take the last square that has no group yet and walk from it, but only over squares without a group. All you find is one group.',
        'So the second question, who can come back, is asked for a whole group at once. The order takes care that the walk cannot run into a wrong group.',
      ],
      right: 'Say a street leads from group A to group B. Then the last square of A is finished later than all of B: from A the walk gets to B before it can finish A, and from B it never gets to A. So the last one in `order` lies in a group that no other group leads into. With the arrows turned round, no street leads out of it, and the walk finds this group and nothing else. Take it away, and the same holds for the rest.',
      use: 'When you want a method that is easy to remember: two plain walks and one list. The groups come out in an order in which all streets lead on, which is often needed next.',
      views: { town: { type: 'graph', label: 'the walk; in the second part arrows are turned', directed: true }, order: { type: 'row', label: 'order: squares as they are finished', index: false }, groups: { type: 'map', label: 'groups found' } },
      *steps({ n, streets }) {
        const nodes = upTo(n), pos = spotsOf(streets), next = lists(n, streets), before = lists(n, turned(streets)), order = [], groups = [], seen = Array(n).fill(false), of = Array(n).fill(-1), path = []
        let back = false
        const draw = (at, say, tone = {}, row = {}) => ({ at, say, town: { nodes, edges: back ? turned(streets) : streets, pos, tone: { gone: back ? nodes.filter((i) => of[i] >= 0) : order, pair: path, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]) } }, order: { cells: order, tone: row }, groups: tableOf(groups, tone) })
        yield draw('begin', 'Wanted are the groups in which everyone reaches everyone. First walk: drive on while there is something new, and note in `order` when a square is finished.')
        let entered = []
        const walk = function* (x) {
          seen[x] = true
          path.push(x)
          entered.push(x)
          for (const y of next[x]) if (!seen[y]) yield* walk(y)
          order.push(x)
          const on = entered.filter((y) => y !== path[0] || path.length === 1)
          const how = entered.length ? (entered.length === 1 && path.length === 1 ? `Start at ${x}. ` : `${entered[0] === path[0] ? `Start at ${path[0]} and drive` : 'Drive on'} to ${list(on)}. `) : ''
          entered = []
          yield draw('finish', `${how}${next[x].length ? `All streets from ${x} lead to squares seen before` : `No street leads away from ${x}`}, so ${x} is finished. Write it down${path.length > 1 ? ` and go back to ${path.at(-2)}` : ''}.`, { now: [x] }, { now: [order.length - 1] })
          path.pop()
        }
        for (const s of nodes) if (!seen[s]) yield* walk(s)
        back = true
        yield draw('turn', 'Second walk. Turn all arrows round and read `order` from the back: whoever was finished last begins.', {}, { pair: [n - 1] })
        for (let k = n - 1; k >= 0; k--) {
          const s = order[k]
          if (of[s] >= 0) continue
          const group = reach(s, before, (y) => of[y] < 0), wall = [...new Set(group.flatMap((x) => before[x]).filter((y) => of[y] >= 0))]
          for (const x of group) of[x] = groups.length
          groups.push(group)
          yield draw('collect', `Last without a group is ${s}. ${group.length > 1 ? `Against the arrows you come to ${list(group.filter((x) => x !== s))}, so this is a group.` : `Against the arrows nobody new is found, so ${s} is alone.`}${wall.length ? ` ${list(wall.sort((a, b) => a - b))} ${wall.length === 1 ? 'has a group' : 'have a group'} already: stop there.` : ''}`, { good: group }, { now: [k], gone: upTo(n).filter((i) => of[order[i]] >= 0 && i !== k) })
        }
        yield draw('end', `Every square has its group: ${inWords(groups)}.`, colours(groups))
        return groups
      },
      code: {
        python: `
def round_trip_groups(n, streets):
    out = [[] for _ in range(n)]
    into = [[] for _ in range(n)]
    for a, b in streets:
        out[a].append(b)
        into[b].append(a)

    order = []                                 #@ begin
    seen = [False] * n
    turn = [0] * n                 # which street of a square is next
    for start in range(n):
        path = [] if seen[start] else [start]
        seen[start] = True
        while path:
            square = path[-1]
            if turn[square] < len(out[square]):
                other = out[square][turn[square]]
                turn[square] += 1
                if not seen[other]:
                    seen[other] = True
                    path.append(other)
            else:                              #@ finish
                order.append(path.pop())       #@ finish

    groups = []
    has_group = [False] * n
    for start in reversed(order):              #@ turn
        if has_group[start]:
            continue
        has_group[start] = True
        group = [start]                        #@ collect
        for square in group:
            for other in into[square]:         #@ collect
                if not has_group[other]:       #@ collect
                    has_group[other] = True
                    group.append(other)
        groups.append(group)
    return groups                              #@ end
`,
        js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []);
  const into = Array.from({ length: n }, () => []);
  for (const [a, b] of streets) {
    out[a].push(b);
    into[b].push(a);
  }

  const order = [];                            //@ begin
  const seen = Array(n).fill(false);
  const turn = Array(n).fill(0);   // which street of a square is next
  for (let start = 0; start < n; start++) {
    const path = seen[start] ? [] : [start];
    seen[start] = true;
    while (path.length > 0) {
      const square = path.at(-1);
      if (turn[square] < out[square].length) {
        const other = out[square][turn[square]++];
        if (!seen[other]) {
          seen[other] = true;
          path.push(other);
        }
      } else {                                 //@ finish
        order.push(path.pop());                //@ finish
      }
    }
  }

  const groups = [];
  const hasGroup = Array(n).fill(false);
  for (const start of order.reverse()) {       //@ turn
    if (hasGroup[start]) continue;
    hasGroup[start] = true;
    const group = [start];                     //@ collect
    for (const square of group) {
      for (const other of into[square]) {      //@ collect
        if (hasGroup[other]) continue;         //@ collect
        hasGroup[other] = true;
        group.push(other);
      }
    }
    groups.push(group);
  }
  return groups;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] roundTripGroups(int n, int[][] streets) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int[] street : streets) {
      out.get(street[0]).add(street[1]);
      into.get(street[1]).add(street[0]);
    }

    List<Integer> order = new ArrayList<>();   //@ begin
    boolean[] seen = new boolean[n];
    int[] turn = new int[n];       // which street of a square is next
    for (int start = 0; start < n; start++) {
      if (seen[start]) continue;
      Deque<Integer> path = new ArrayDeque<>(List.of(start));
      seen[start] = true;
      while (!path.isEmpty()) {
        int square = path.peek();
        if (turn[square] < out.get(square).size()) {
          int other = out.get(square).get(turn[square]++);
          if (!seen[other]) {
            seen[other] = true;
            path.push(other);
          }
        } else {                               //@ finish
          order.add(path.pop());               //@ finish
        }
      }
    }

    List<int[]> groups = new ArrayList<>();
    boolean[] hasGroup = new boolean[n];
    for (int k = n - 1; k >= 0; k--) {         //@ turn
      if (hasGroup[order.get(k)]) continue;
      hasGroup[order.get(k)] = true;
      List<Integer> group = new ArrayList<>(List.of(order.get(k)));   //@ collect
      for (int i = 0; i < group.size(); i++) {
        for (int other : into.get(group.get(i))) {   //@ collect
          if (hasGroup[other]) continue;       //@ collect
          hasGroup[other] = true;
          group.add(other);
        }
      }
      groups.add(group.stream().mapToInt(i -> i).toArray());
    }
    return groups.toArray(new int[0][]);       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> roundTripGroups(int n, const vector<vector<int>>& streets) {
  vector<vector<int>> out(n), into(n);
  for (const auto& street : streets) {
    out[street[0]].push_back(street[1]);
    into[street[1]].push_back(street[0]);
  }

  vector<int> order;                           //@ begin
  vector<bool> seen(n, false);
  vector<size_t> turn(n, 0);       // which street of a square is next
  for (int start = 0; start < n; start++) {
    if (seen[start]) continue;
    vector<int> path{start};
    seen[start] = true;
    while (!path.empty()) {
      int square = path.back();
      if (turn[square] < out[square].size()) {
        int other = out[square][turn[square]++];
        if (!seen[other]) {
          seen[other] = true;
          path.push_back(other);
        }
      } else {                                 //@ finish
        order.push_back(square);               //@ finish
        path.pop_back();
      }
    }
  }

  vector<vector<int>> groups;
  vector<bool> hasGroup(n, false);
  for (int k = n - 1; k >= 0; k--) {           //@ turn
    if (hasGroup[order[k]]) continue;
    hasGroup[order[k]] = true;
    vector<int> group{order[k]};               //@ collect
    for (size_t i = 0; i < group.size(); i++) {
      for (int other : into[group[i]]) {       //@ collect
        if (hasGroup[other]) continue;         //@ collect
        hasGroup[other] = true;
        group.push_back(other);
      }
    }
    groups.push_back(group);
  }
  return groups;                               //@ end
}
`,
      },
    },
    {
      id: 'lowest-number-in-reach',
      name: 'One walk with the lowest number in reach',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'A single walk: each of the n squares is entered and left once, and each of the m streets is looked at once.',
      idea: [
        'Give the squares numbers in the order in which the walk enters them. A square whose group is not known yet is **open**, and the open squares lie on a stack.',
        'From every open square there is a way to the place where you are now. So if a street leads to an open square with a smaller number, a loop is closed, and all squares on it belong together. `low` holds the smallest number of an open square to which a single street leads back, from here or from a square found behind it. When a square is finished, it hands its `low` on to the one before.',
        'If a square is finished and `low` is still its own number, nobody behind it found a way further back. So the group ends here: the square itself and everything above it on the stack.',
      ],
      right: 'A square with `low` below its own number can drive back to an earlier open one, and from there to itself. So its group reaches further down and must not be closed yet. If `low` is its own number, nothing found after it can come back to an earlier square, and all that still lies above it on the stack can come back to it. Closed squares are ignored, for no street leads from them to an open one.',
      use: 'When one walk has to be enough. With the same two numbers you can also find links and points whose loss would split a network.',
      views: { town: { type: 'graph', label: 'next to each square: number / low', directed: true }, open: { type: 'stack', label: 'open: squares whose group is not known yet' }, groups: { type: 'map', label: 'groups found' } },
      *steps({ n, streets }) {
        const nodes = upTo(n), pos = spotsOf(streets), next = lists(n, streets), number = Array(n).fill(0), low = Array(n).fill(0), open = [], path = [], groups = [], closed = []
        let count = 0
        const draw = (at, say, tone = {}, now = []) => ({ at, say, town: { nodes, edges: streets, pos, notes: nodes.map((i) => (number[i] ? `${number[i]} / ${low[i]}` : '')), tone: { pair: open, gone: closed, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]), now } }, open: { cells: open }, groups: tableOf(groups, tone) })
        yield draw('begin', 'Wanted are the groups in which everyone reaches everyone. Walk once through the town. The squares get numbers in the order in which you enter them.')
        const walk = function* (x) {
          number[x] = low[x] = ++count
          open.push(x)
          path.push(x)
          yield draw('enter', `${path.length === 1 ? `Start at ${x}` : `Drive from ${path.at(-2)} to ${x}`}. ${count === 1 ? 'It gets the number 1, and so far the lowest number in reach, its `low`, is 1 too.' : `It gets the number ${count}, and \`low\` is ${count} too, until a way further back turns up.`}`, { now: [x] })
          for (const y of next[x]) {
            if (!number[y]) yield* walk(y)
            else if (closed.includes(y)) yield draw('back', `A street leads from ${x} to ${y}. The group of ${y} is complete and nobody comes back from there. So ignore it.`, { now: [x] }, [[x, y]])
            else {
              const less = number[y] < low[x], was = low[x]
              low[x] = Math.min(low[x], number[y])
              yield draw(['back', 'lower'], `A street leads from ${x} to ${y}, which is open and has the number ${number[y]}. ${less ? `So you can come back to ${number[y]}: \`low\` of ${x} becomes ${number[y]}.` : `\`low\` of ${x} is ${was}, that is not larger, so it stays.`}`, { now: [x] }, [[x, y]])
            }
          }
          const up = path.at(-2)
          path.pop()
          if (up !== undefined) low[up] = Math.min(low[up], low[x])
          if (low[x] === number[x]) {
            const group = open.splice(open.indexOf(x))
            closed.push(...group)
            groups.push(group)
            yield draw('close', `${x} is finished, and \`low\` is its own number ${number[x]}. Nobody behind it comes further back, so close the group: ${group.length === 1 ? `${x} alone` : `${list(group)}, all from ${x} upwards in the stack`}.`, { good: group })
          } else yield draw(['leave', 'test'], `${x} is finished. Its \`low\` ${low[x]} is smaller than its number ${number[x]}, so the group reaches further back. Hand the ${low[x]} on to ${up}.`, { now: [up] }, [])
        }
        for (const s of nodes) if (!number[s]) yield* walk(s)
        yield draw('end', `Every square was entered once and has its group: ${inWords(groups)}.`, colours(groups))
        return groups
      },
      code: {
        python: `
def round_trip_groups(n, streets):
    out = [[] for _ in range(n)]
    for a, b in streets:
        out[a].append(b)

    number, low = [0] * n, [0] * n             #@ begin
    turn = [0] * n                 # which street of a square is next
    closed = [False] * n
    count, still_open, groups = 0, [], []
    for start in range(n):
        path = [] if number[start] else [start]
        while path:
            square = path[-1]
            if number[square] == 0:
                count += 1
                number[square] = low[square] = count   #@ enter
                still_open.append(square)      #@ enter
            if turn[square] < len(out[square]):
                other = out[square][turn[square]]
                turn[square] += 1
                if number[other] == 0:
                    path.append(other)
                elif not closed[other]:        #@ back
                    low[square] = min(low[square], number[other])   #@ lower
                continue

            path.pop()
            if path:                           #@ leave
                low[path[-1]] = min(low[path[-1]], low[square])   #@ leave
            if low[square] == number[square]:  #@ close test
                group = []
                while square not in group[-1:]:   #@ close
                    group.append(still_open.pop())   #@ close
                    closed[group[-1]] = True
                groups.append(group)
    return groups                              #@ end
`,
        js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of streets) out[a].push(b);

  const number = Array(n).fill(0), low = Array(n).fill(0);   //@ begin
  const turn = Array(n).fill(0);   // which street of a square is next
  const closed = Array(n).fill(false);
  const open = [], groups = [];
  let count = 0;
  for (let start = 0; start < n; start++) {
    const path = number[start] ? [] : [start];
    while (path.length > 0) {
      const square = path.at(-1);
      if (number[square] === 0) {
        number[square] = low[square] = ++count;   //@ enter
        open.push(square);                     //@ enter
      }
      if (turn[square] < out[square].length) {
        const other = out[square][turn[square]++];
        if (number[other] === 0) {
          path.push(other);
        } else if (!closed[other]) {           //@ back
          low[square] = Math.min(low[square], number[other]);   //@ lower
        }
        continue;
      }

      path.pop();
      if (path.length > 0) {                   //@ leave
        low[path.at(-1)] = Math.min(low[path.at(-1)], low[square]);   //@ leave
      }
      if (low[square] === number[square]) {    //@ close test
        const group = [];
        do {
          group.push(open.pop());              //@ close
          closed[group.at(-1)] = true;
        } while (group.at(-1) !== square);     //@ close
        groups.push(group);
      }
    }
  }
  return groups;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] roundTripGroups(int n, int[][] streets) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] street : streets) out.get(street[0]).add(street[1]);

    int[] number = new int[n], low = new int[n];   //@ begin
    int[] turn = new int[n];       // which street of a square is next
    boolean[] closed = new boolean[n];
    Deque<Integer> open = new ArrayDeque<>();
    List<int[]> groups = new ArrayList<>();
    int count = 0;
    for (int start = 0; start < n; start++) {
      if (number[start] > 0) continue;
      Deque<Integer> path = new ArrayDeque<>(List.of(start));
      while (!path.isEmpty()) {
        int square = path.peek();
        if (number[square] == 0) {
          number[square] = low[square] = ++count;   //@ enter
          open.push(square);                   //@ enter
        }
        if (turn[square] < out.get(square).size()) {
          int other = out.get(square).get(turn[square]++);
          if (number[other] == 0) {
            path.push(other);
          } else if (!closed[other]) {         //@ back
            low[square] = Math.min(low[square], number[other]);   //@ lower
          }
          continue;
        }

        path.pop();
        if (!path.isEmpty()) {                 //@ leave
          low[path.peek()] = Math.min(low[path.peek()], low[square]);   //@ leave
        }
        if (low[square] == number[square]) {   //@ close test
          List<Integer> group = new ArrayList<>();
          int member;
          do {
            member = open.pop();               //@ close
            closed[member] = true;
            group.add(member);
          } while (member != square);          //@ close
          groups.add(group.stream().mapToInt(i -> i).toArray());
        }
      }
    }
    return groups.toArray(new int[0][]);       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> roundTripGroups(int n, const vector<vector<int>>& streets) {
  vector<vector<int>> out(n), groups;
  for (const auto& street : streets) out[street[0]].push_back(street[1]);

  vector<int> number(n, 0), low(n, 0);         //@ begin
  vector<size_t> turn(n, 0);       // which street of a square is next
  vector<bool> closed(n, false);
  vector<int> open;
  int count = 0;
  for (int start = 0; start < n; start++) {
    if (number[start]) continue;
    vector<int> path{start};
    while (!path.empty()) {
      int square = path.back();
      if (number[square] == 0) {
        number[square] = low[square] = ++count;   //@ enter
        open.push_back(square);                //@ enter
      }
      if (turn[square] < out[square].size()) {
        int other = out[square][turn[square]++];
        if (number[other] == 0) {
          path.push_back(other);
        } else if (!closed[other]) {           //@ back
          low[square] = min(low[square], number[other]);   //@ lower
        }
        continue;
      }

      path.pop_back();
      if (!path.empty()) {                     //@ leave
        low[path.back()] = min(low[path.back()], low[square]);   //@ leave
      }
      if (low[square] == number[square]) {     //@ close test
        vector<int> group;
        do {
          group.push_back(open.back());        //@ close
          closed[open.back()] = true;
          open.pop_back();
        } while (group.back() != square);      //@ close
        groups.push_back(group);
      }
    }
  }
  return groups;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Ignores the direction of the streets',
      js: `
function roundTripGroups(n, streets) {
  const near = Array.from({ length: n }, () => []), seen = new Set(), groups = [];
  for (const [a, b] of streets) { near[a].push(b); near[b].push(a); }
  for (let i = 0; i < n; i++) {
    if (seen.has(i)) continue;
    const group = [i];
    seen.add(i);
    for (const x of group) for (const y of near[x]) if (!seen.has(y)) { seen.add(y); group.push(y); }
    groups.push(group);
  }
  return groups;
}
`,
    },
    {
      name: 'Takes everybody who can be reached into the group',
      js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []), seen = new Set(), groups = [];
  for (const [a, b] of streets) out[a].push(b);
  for (let i = 0; i < n; i++) {
    if (seen.has(i)) continue;
    const group = [i];
    seen.add(i);
    for (const x of group) for (const y of out[x]) if (!seen.has(y)) { seen.add(y); group.push(y); }
    groups.push(group);
  }
  return groups;
}
`,
    },
    {
      name: 'Reads the order from the front in the second walk',
      js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []), into = Array.from({ length: n }, () => []);
  for (const [a, b] of streets) { out[a].push(b); into[b].push(a); }
  const seen = new Set(), order = [], has = new Set(), groups = [];
  const walk = (x) => { seen.add(x); for (const y of out[x]) if (!seen.has(y)) walk(y); order.push(x); };
  for (let i = 0; i < n; i++) if (!seen.has(i)) walk(i);
  for (const s of order) {
    if (has.has(s)) continue;
    const group = [s];
    has.add(s);
    for (const x of group) for (const y of into[x]) if (!has.has(y)) { has.add(y); group.push(y); }
    groups.push(group);
  }
  return groups;
}
`,
    },
    {
      name: 'Looks at closed squares too when it takes the lowest number',
      js: `
function roundTripGroups(n, streets) {
  const out = Array.from({ length: n }, () => []), number = Array(n).fill(0), low = Array(n).fill(0), open = [], groups = [];
  for (const [a, b] of streets) out[a].push(b);
  let count = 0;
  const walk = (x) => {
    number[x] = low[x] = ++count;
    open.push(x);
    for (const y of out[x]) {
      if (!number[y]) { walk(y); low[x] = Math.min(low[x], low[y]); }
      else low[x] = Math.min(low[x], number[y]);
    }
    if (low[x] === number[x]) groups.push(open.splice(open.indexOf(x)));
  };
  for (let i = 0; i < n; i++) if (!number[i]) walk(i);
  if (open.length) groups.push(open);
  return groups;
}
`,
    },
  ],
  mistakes: [
    { title: 'Being content with one direction', text: 'That you can drive from A to B says nothing about the way back. A single search finds everybody behind the start, and that can be many groups.', wrong: 'Takes everybody who can be reached into the group', shows: { n: 2, streets: [[0, 1]] } },
    { title: 'Taking the wrong end of the order', text: 'The second walk has to begin with the square that was finished last. From the front, the walk against the arrows runs into other groups and glues them together.', wrong: 'Reads the order from the front in the second walk', shows: { n: 3, streets: [[0, 1], [2, 1]] } },
    { title: 'Forgetting that a group is closed', text: 'A street to a square whose group is complete is no way back. If its small number gets into `low`, the square on this side looks as if it belonged to an earlier group, and its own is never closed.', wrong: 'Looks at closed squares too when it takes the lowest number', shows: { n: 3, streets: [[1, 0], [2, 0]] } },
    { title: 'Treating streets as if they led both ways', text: 'Then you get the parts of the town that hang together somehow. In one of them there can be many groups, or as many as there are squares.', wrong: 'Ignores the direction of the streets', shows: { n: 3, streets: [[0, 1], [1, 2]] } },
    { title: 'Letting a function call itself 50,000 times', text: 'On a long loop every square waits for the next one. Python stops at 1,000 calls inside each other, and other languages run out of memory for them too. A list for the way and a counter for each square do the same work safely.' },
  ],
  questions: [
    { q: 'Can the groups themselves lie on a loop?', a: 'No. If you could drive from group A to B and from B back to A, all of them would reach each other and be one group. So the groups with the streets between them form a network without loops, and it can be put in order.' },
    { q: 'What are such groups good for?', a: 'They take the loops out of a problem. In a program they show which functions call each other in a ring, in a web of links which pages belong together. After that you work with one point for each group and have no loops any more.' },
    { q: 'Which of the two fast ways should I learn?', a: 'The two walks are easier to explain and to write down correctly. The single walk needs no turned arrows, and its idea comes back when you look for links and points that hold a network together.' },
    { q: 'Why may `low` take the number of a square and not its `low`?', a: 'For the groups both work, because it is only asked whether there is any way back to a smaller number. When you look for points that hold a network together, however, only the number is right. So get used to the number.' },
    { q: 'How many streets are missing until everybody reaches everybody?', a: 'Make one point of each group. Count those that no street leads into and those that no street leaves. If there is more than one group, the larger of the two numbers is the answer.' },
  ],
  related: ['is-there-a-circle-of-arrows', 'who-can-reach-whom', 'order-tasks-by-what-they-need'],
}
