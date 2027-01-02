const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const groups = (k) => (k === 1 ? '1 group' : `${k} groups`)
const arrow = (xs) => xs.join(' → ')
// The first sample: the start on the left, the goal on the right
const SPOTS = { '[[0,1],[0,2],[0,3],[1,4],[2,6],[2,5],[3,6],[4,7],[5,7],[6,7]]': [[0, 1], [1.2, 0], [1.2, 1], [1.2, 2], [2.5, 0], [2.5, 1], [2.5, 2], [3.7, 1]] }
// The ways themselves, read off from the paths that are taken
function waysOf(paths, taken, start, goal) {
  const left = new Set(taken), ways = []
  for (;;) {
    const way = [start]
    for (let r; way.at(-1) !== goal && (r = [...left].find((x) => paths[x][0] === way.at(-1))) !== undefined;) { left.delete(r); way.push(paths[r][1]) }
    if (way.at(-1) !== goal) return ways
    ways.push(way)
  }
}
const VIEWS = (label) => ({ map: { type: 'graph', label, directed: true }, ways: { type: 'items', label: 'the ways of the groups' } })
// foot[r] is the place at which arrow r begins now. Turned round, it begins at the other end
function painter({ n, paths, start, goal }) {
  const pos = SPOTS[JSON.stringify(paths)]
  return (foot, tone = {}, lines = {}, notes) => {
    const now = paths.map(([a, b], r) => [foot[r], a + b - foot[r]]), turned = upTo(paths.length).filter((r) => foot[r] !== paths[r][0])
    return { map: { nodes: upTo(n), edges: now, pos, tone, notes, paths: { good: turned.map((r) => now[r]), ...Object.fromEntries(Object.entries(lines).map(([k, some]) => [k, some.map((r) => now[r])])) } }, ways: { cells: waysOf(paths, turned, start, goal).map(arrow) } }
  }
}

export default {
  rank: 466,
  title: 'Ways that share no road',
  known: ['edge-disjoint paths', 'Menger’s theorem'],
  also: ['maximum number of edge disjoint paths', 'menger theorem', 'unit capacity flow'],
  level: 'hard',
  tags: ['flow', 'graph', 'breadth-first search', 'backtracking', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Groups of hikers set out from the station to the same hut, and no path may be used by two of them. How many groups can go?',

  task: [
    'A school goes hiking. All groups start at the place `start` and want to get to the place `goal`. In between there are other places, numbered from 0 to `n` - 1. A path `[a, b]` leads from `a` to `b` and is narrow, so it may only be walked in this direction.',
    'To keep the groups apart, **each path is used by at most one group**. Several groups may pass through the same place, that does no harm.',
    'Return how many groups can set out at most so that each of them gets to the goal.',
  ],
  call: {
    name: 'mostGroups',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 1000, most: 9 },
      paths: { type: 'int[][]', label: 'Paths (from, to)', min: 0, max: 999, least: 0, upTo: 10000, most: 13 },
      start: { type: 'int', label: 'Start', min: 0, max: 999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 999 },
    },
    gives: 'int',
    valid({ n, paths, start, goal }) {
      if (paths.some((p) => p.length !== 2)) return 'Each path needs two places, such as [0, 3].'
      const far = [...paths.flat(), start, goal].find((x) => x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      if (start === goal) return 'Start and goal have to be two different places.'
      if (paths.some(([a, b]) => a === b)) return 'A path has to lead to another place.'
      if (new Set(paths.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < paths.length) return 'Between two places there is at most one path, in one direction.'
    },
  },
  examples: [
    { in: { n: 8, paths: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 6], [2, 5], [3, 6], [4, 7], [5, 7], [6, 7]], start: 0, goal: 7 }, out: 3, why: 'The groups go 0 → 1 → 4 → 7, 0 → 2 → 5 → 7 and 0 → 3 → 6 → 7. If the second one went over 6 instead of 5, the third would be stuck.' },
    { in: { n: 7, paths: [[5, 0], [5, 1], [0, 3], [1, 3], [3, 4], [4, 6], [4, 2], [6, 2]], start: 5, goal: 2 }, out: 1, why: 'Two paths leave the start and two arrive at the goal. But everybody has to go from 3 to 4, and there is only one path.' },
    { in: { n: 6, paths: [[3, 0], [3, 1], [0, 2], [1, 2], [2, 4], [4, 5], [2, 5]], start: 3, goal: 5 }, out: 2, why: 'Both groups come through 2. They arrive and leave on different paths, so that is allowed.' },
  ],
  limits: [
    { is: '2 to 1,000 places', so: 'Trying all ways is hopeless: with 11 places in a row and two paths from each to the next there are 1,024 ways already.' },
    { is: '0 to 10,000 paths', so: 'One look at every path costs next to nothing. So it is no problem to search the whole map once for each group.' },
  ],
  hints: [
    'Send a first group on any way and take its paths out. Then send the next one. In the first example, which first choices leave room for only two groups?',
    'You cannot know in advance which way is a bad choice. So make it possible to change it later: how could a new group take over a path from another one?',
    'Suppose group B wants to walk the path from 2 to 6 the wrong way round, from 6 to 2, while group A is using it. If both meet there, could they swap the rest of their ways?',
  ],
  asks: {
    views: VIEWS('the paths and their direction'),
    *steps({ n, paths, start, goal }) {
      const paint = painter({ n, paths, start, goal }), feet = paths.map((p) => p[0]), ends = { pair: [start, goal] }
      const over = (...ways) => ways.flatMap((w) => w.slice(1).map((b, i) => paths.findIndex((p) => p[0] === w[i] && p[1] === b)))
      const show = (say, tone, lines, ways) => ({ say, map: paint(feet, { ...ends, ...tone }, lines).map, ways: { cells: ways.map(arrow) } })
      const a = [0, 1, 4, 7], b = [0, 2, 6, 7], c = [0, 2, 5, 7], d = [0, 3, 6, 7]
      yield show('All groups start at 0 and want to get to 7. Each arrow is a path and may only be walked in its direction.', {}, {}, [])
      yield show('A first group can go 0 → 1 → 4 → 7. These three paths are taken now, for this group alone.', {}, { good: over(a) }, [a])
      yield show('A second one goes 0 → 2 → 6 → 7. A third could get to 6 as well, and meeting there is fine.', {}, { good: over(a, b), now: over([0, 3, 6]) }, [a, b])
      yield show('But then it is stuck: the only path on from 6 is taken already.', { bad: [6] }, { good: over(a, [0, 2, 6]), now: over([0, 3, 6]), bad: over([6, 7]) }, [a, b])
      yield show('With 0 → 2 → 5 → 7 for the second group there is room for all three. So the answer is 3.', {}, { good: over(a, c, d) }, [a, c, d])
    },
  },
  hidden: [
    { name: 'A single path', in: { n: 2, paths: [[1, 0]], start: 1, goal: 0 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'No paths at all', in: { n: 3, paths: [], start: 0, goal: 2 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'The last path points the wrong way', in: { n: 4, paths: [[0, 1], [1, 2], [3, 2]], start: 0, goal: 3 }, breaks: 'Code that walks the paths in both directions.', catches: ['Walks the paths in both directions'] },
    { name: 'A loop on the way', in: { n: 5, paths: [[0, 1], [1, 2], [2, 3], [3, 1], [2, 4]], start: 0, goal: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Three at both ends, two in the middle', in: { n: 9, paths: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5], [4, 6], [5, 8], [5, 7], [7, 8], [6, 8]], start: 0, goal: 8 }, breaks: 'Code that looks only at the paths at the start and at the goal.', catches: ['Looks only at the paths at the start and at the goal', 'Lets only one group through each place'] },
    { name: 'The shortest way blocks two others', in: { n: 8, paths: [[0, 1], [1, 2], [2, 7], [0, 3], [3, 4], [4, 2], [1, 5], [5, 6], [6, 7]], start: 0, goal: 7 }, breaks: 'Code that takes the paths of each group out for good.', catches: ['Takes the paths of each group out for good'] },
    { name: 'Two groups have to give way', in: { n: 9, paths: [[0, 1], [0, 2], [0, 3], [1, 5], [1, 4], [2, 6], [2, 5], [3, 6], [4, 8], [5, 8], [6, 8]], start: 0, goal: 8 }, breaks: 'Code that takes the paths of each group out for good.', catches: ['Takes the paths of each group out for good'] },
    { name: 'Paths that lead back to the start', in: { n: 6, paths: [[2, 0], [0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 4]], start: 2, goal: 4 }, breaks: 'Code that looks only at the paths at the start and at the goal.', catches: ['Looks only at the paths at the start and at the goal'] },
    { name: 'A path that leads towards you', in: { n: 6, paths: [[0, 1], [0, 2], [2, 3], [3, 1], [3, 4], [3, 5], [5, 4]], start: 0, goal: 4 }, breaks: 'Code that walks the paths in both directions, or that looks only at the paths at the start and at the goal.', catches: ['Looks only at the paths at the start and at the goal', 'Walks the paths in both directions'] },
    { name: 'Straight on and around', in: { n: 5, paths: [[0, 4], [0, 1], [1, 4], [0, 2], [2, 4], [0, 3], [3, 4]], start: 0, goal: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Send one group after the other, try all ways” runs out of time here.', catches: ['try-all-ways', 'Lets only one group through each place', 'Walks the paths in both directions'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Code that lets only one group through each place.', catches: ['Lets only one group through each place'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 8), names = r.shuffle(upTo(size)), chosen = new Map(), most = n ? Math.min(10 * n, 10000, (n * (n - 1)) >> 2) : Math.min(11, (size * (size - 1)) / 2)
    const add = (a, b) => { if (a !== b && a >= 0 && b >= 0 && a < size && b < size) chosen.set(Math.min(a, b) * size + Math.max(a, b), [names[a], names[b]]) }
    if (n) for (let i = 0; i < n / 8; i++) { add(0, r.int(1, Math.floor(n / 3))); add(r.int(Math.floor(n / 2), n - 2), n - 1) }
    while (chosen.size < most) { if (!n && r.chance(0.12)) break; const a = r.int(0, size - 1), b = n ? a + r.int(1, Math.max(24, Math.ceil(n / 9))) : r.int(0, size - 1); if (r.chance(0.8) === a < b) add(a, b); else add(b, a) }
    return { n: size, paths: r.shuffle([...chosen.values()]), start: names[0], goal: names[size - 1] }
  },
  // Places in rings from the start to the goal, each with a few paths to the next ring
  worst(n) {
    const wide = Math.max(1, Math.floor(Math.sqrt(n) / 2)), rings = Math.floor((n - 2) / wide), at = (r, i) => 1 + r * wide + i, paths = []
    for (let i = 0; i < wide; i++) paths.push([0, at(0, i)], [at(rings - 1, i), n - 1])
    for (let r = 0; r + 1 < rings; r++) for (let i = 0; i < wide; i++) for (const d of [0, 1, 3]) if (i + d < wide) paths.push([at(r, i), at(r + 1, i + d)])
    return { n, paths: rings < 1 ? [[0, n - 1]] : paths, start: 0, goal: n - 1 }
  },

  approaches: [
    {
      id: 'try-all-ways',
      name: 'Send one group after the other, try all ways',
      time: 'O(m!)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of paths. In the worst case the groups together try the paths in every order in which they can be walked one after the other.',
      idea: [
        'Let a group walk from the start, always along a path that nobody uses. If it gets to the goal, send the next group. If it is stuck, go back to the last place where another path is left.',
        'Even if a group has arrived, its way may have been a bad choice for the others. So after that go back as well and try all its other ways. Remember the largest number of groups that have arrived.',
        'More groups than there are paths at the start can never set out. When that many have arrived, stop.',
      ],
      right: 'In any solution let the groups walk one after the other. That is one of the orders the search tries, because at each place it takes every free path once. So the best solution comes up.',
      use: 'For maps with about 12 paths. And to check a quicker way on many small random maps, for which it is just right.',
      views: VIEWS('green: arrived, orange: on the way'),
      *steps({ n, paths, start, goal }) {
        const paint = painter({ n, paths, start, goal }), feet = paths.map((p) => p[0]), out = upTo(n).map((a) => upTo(paths.length).filter((r) => paths[r][0] === a)), used = Array(paths.length).fill(false), arrived = []
        let best = 0, record = []
        const nodes = (trail) => [start, ...trail.map((r) => paths[r][1])]
        const draw = (at, say, tone = {}, lines = {}, now = arrived) => ({ at, say, vars: { arrived: now.length, best }, map: paint(feet, { pair: [start, goal], ...tone }, { good: now.flat(), ...lines }).map, ways: { cells: now.map((t) => arrow(nodes(t))) } })
        yield draw('begin', `Let one group after the other walk from ${start} to ${goal}, always along paths that nobody uses yet. ${out[start].length === 1 ? '1 path leaves' : `${out[start].length} paths leave`} the start, so there can be no more groups than that.`)
        const walk = function* (place, trail) {
          if (best === out[start].length) return
          if (place === goal) {
            arrived.push(trail)
            const more = arrived.length > best
            if (more) { best = arrived.length; record = [...arrived] }
            yield draw(more ? ['arrive', 'best'] : 'arrive', `${arrow(nodes(trail))}: ${arrived.length === 1 ? 'the first group has' : `now ${groups(arrived.length)} have`} arrived${more ? ', the most so far' : ''}.`, {}, { now: trail })
            yield* walk(start, [])
            arrived.pop()
            return
          }
          const open = out[place].filter((r) => !used[r])
          if (!open.length && trail.length) yield draw('go', `${arrow(nodes(trail))} is a dead end: ${out[place].length ? `every path on from ${place} is taken` : `no path leads on from ${place}`}. Go back and try another way.`, { bad: [place] }, { now: trail, bad: out[place] })
          for (const r of open) {
            used[r] = true
            yield* walk(paths[r][1], [...trail, r])
            used[r] = false
          }
        }
        yield* walk(start, [])
        yield draw('end', `${best && best === out[start].length ? `Every path at the start has its group. More are not possible, so stop.` : 'All ways have been tried.'} The answer is ${best}.`, {}, {}, record)
        return best
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(20000)

def most_groups(n, paths, start, goal):
    out = [[] for _ in range(n)]
    for r, (a, b) in enumerate(paths):
        out[a].append(r)
    used = [False] * len(paths)
    best = 0

    def walk(place, arrived):
        nonlocal best
        if best == len(out[start]):            # no more groups can set out
            return
        if place == goal:
            best = max(best, arrived + 1)      #@ best
            walk(start, arrived + 1)           #@ arrive
            return
        for r in out[place]:                   #@ go
            if not used[r]:
                used[r] = True                 #@ go
                walk(paths[r][1], arrived)     #@ go
                used[r] = False

    walk(start, 0)                             #@ begin
    return best                                #@ end
`,
        js: `
function mostGroups(n, paths, start, goal) {
  const out = Array.from({ length: n }, () => []);
  paths.forEach(([a], r) => out[a].push(r));
  const used = Array(paths.length).fill(false);
  let best = 0;

  function walk(place, arrived) {
    if (best === out[start].length) return;    // no more groups can set out
    if (place === goal) {
      best = Math.max(best, arrived + 1);      //@ best
      walk(start, arrived + 1);                //@ arrive
      return;
    }
    for (const r of out[place]) {              //@ go
      if (used[r]) continue;
      used[r] = true;                          //@ go
      walk(paths[r][1], arrived);              //@ go
      used[r] = false;
    }
  }

  walk(start, 0);                              //@ begin
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static boolean[] used;
  static int best;

  static void walk(int place, int arrived, int[][] paths, int start, int goal) {
    if (best == out.get(start).size()) return; // no more groups can set out
    if (place == goal) {
      best = Math.max(best, arrived + 1);      //@ best
      walk(start, arrived + 1, paths, start, goal);   //@ arrive
      return;
    }
    for (int r : out.get(place)) {             //@ go
      if (used[r]) continue;
      used[r] = true;                          //@ go
      walk(paths[r][1], arrived, paths, start, goal);   //@ go
      used[r] = false;
    }
  }

  static int mostGroups(int n, int[][] paths, int start, int goal) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int r = 0; r < paths.length; r++) out.get(paths[r][0]).add(r);
    used = new boolean[paths.length];
    best = 0;

    walk(start, 0, paths, start, goal);        //@ begin
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Hike {
  const vector<vector<int>>& paths;
  int start, goal;
  vector<vector<int>> out;
  vector<bool> used;
  int best = 0;

  void walk(int place, int arrived) {
    if (best == (int)out[start].size()) return;   // no more groups can set out
    if (place == goal) {
      best = max(best, arrived + 1);           //@ best
      walk(start, arrived + 1);                //@ arrive
      return;
    }
    for (int r : out[place]) {                 //@ go
      if (used[r]) continue;
      used[r] = true;                          //@ go
      walk(paths[r][1], arrived);              //@ go
      used[r] = false;
    }
  }
};

int mostGroups(int n, const vector<vector<int>>& paths, int start, int goal) {
  Hike hike{paths, start, goal, vector<vector<int>>(n), vector<bool>(paths.size())};
  for (size_t r = 0; r < paths.size(); r++) hike.out[paths[r][0]].push_back(r);

  hike.walk(start, 0);                         //@ begin
  return hike.best;                            //@ end
}
`,
      },
    },
    {
      id: 'turn-the-arrows-round',
      name: 'Turn the arrows on every way round',
      time: 'O(k · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'k is the answer. For each group, and once more at the end, a search goes over the n places and m paths.',
      idea: [
        'Find any way from the start to the goal. Then **turn round every arrow on it**. A turned arrow has two meanings: nobody else can walk this path, and it can be given back.',
        'Search again with the arrows as they are now. If the new way follows a turned arrow, say from 6 to 2, this means: the new group comes to 6 and goes on where the other one went from there. The other group stays at 2 and takes the rest of the new way. The path between 2 and 6 is not needed any more, so its arrow is turned back.',
        'Every way that is found brings one more group. When none is left, you are done.',
      ],
      right: 'Swapping keeps the rule: every path still has one group at most. When the search ends, take all places that it reached. Each path that leads out of this area is taken, and no group ever comes back into it, or a turned arrow would lead on. So the groups are exactly as many as there are paths out of the area, and every group of any other plan needs one of these paths too.',
      use: 'Whenever the answer is not huge. To get the ways themselves, follow the turned arrows from the goal back to the start.',
      views: VIEWS('green arrows are turned round: taken'),
      *steps({ n, paths, start, goal }) {
        const paint = painter({ n, paths, start, goal }), foot = paths.map((p) => p[0]), touching = upTo(n).map((a) => upTo(paths.length).filter((r) => paths[r].includes(a))), other = (r, a) => paths[r][0] + paths[r][1] - a
        let k = 0
        const draw = (at, say, tone = {}, lines = {}) => ({ at, say, vars: { groups: k }, ...paint(foot, { pair: [start, goal], ...tone }, lines) })
        yield draw('begin', `Look for any way from ${start} to ${goal}. Later groups must be able to change it, and for that the arrows on it will be turned round.`)
        for (;;) {
          const came = new Map([[start, -1]]), line = [start]
          for (const a of line) for (const r of touching[a]) if (foot[r] === a && !came.has(other(r, a))) { came.set(other(r, a), r); line.push(other(r, a)) }
          if (!came.has(goal)) {
            yield draw(['look', 'stuck'], line.length > 1 ? `From ${start} the arrows only lead to ${list(line.slice(1))}. All paths out of this area are taken, so no further group gets through.` : `No arrow leads away from ${start} any more${touching[start].some((r) => paths[r][0] === start) ? ': all its paths are taken' : ''}. So no further group can set out.`, { bad: line })
            break
          }
          const way = []
          for (let b = goal; b !== start; b = foot[came.get(b)]) way.unshift(came.get(b))
          const stops = [start, ...way.map((r) => other(r, foot[r]))], back = way.filter((r) => foot[r] !== paths[r][0])
          yield draw(['look', 'note'], `There is a way: ${arrow(stops)}.${back.length ? ` ${list(back.map((r) => arrow([paths[r][1], paths[r][0]])))} ${back.length > 1 ? 'are turned arrows' : 'is a turned arrow'}, so here the new group meets one that is on its way already.` : ''}`, {}, { now: way })
          for (const r of way) foot[r] = other(r, foot[r])
          k++
          yield draw('turn', back.length ? `They swap the rest of their ways. Nobody needs ${list(back.map((r) => arrow(paths[r])))} now, so ${back.length > 1 ? 'these arrows point' : 'this arrow points'} forward again. That makes ${groups(k)}.` : `Turn ${way.length > 1 ? `its ${way.length} arrows` : 'its arrow'} round${k > 1 ? ' as well' : '. Turned means: taken, but it can be given back'}. That makes ${groups(k)}.`, {}, { kept: back })
        }
        yield draw('end', `${groups(k)} can go, so the answer is ${k}.`)
        return k
      },
      code: {
        python: `
def most_groups(n, paths, start, goal):
    touching = [[] for _ in range(n)]
    for r, (a, b) in enumerate(paths):
        touching[a].append(r)
        touching[b].append(r)
    foot = [a for a, b in paths]               #@ begin
    # foot[r] is the place at which arrow r begins now

    def send():
        came = {start: None}
        line = [start]
        for place in line:
            for r in touching[place]:          #@ look
                there = sum(paths[r]) - place
                if foot[r] == place and there not in came:   #@ look
                    came[there] = r            #@ note
                    line.append(there)
        if goal not in came:                    #@ stuck
            return False
        place = goal
        while place != start:
            r = came[place]
            place, foot[r] = foot[r], place    #@ turn
        return True

    groups = 0
    while send():
        groups += 1                            #@ turn
    return groups                              #@ end
`,
        js: `
function mostGroups(n, paths, start, goal) {
  const touching = Array.from({ length: n }, () => []);
  paths.forEach(([a, b], r) => {
    touching[a].push(r);
    touching[b].push(r);
  });
  const foot = paths.map(([a]) => a);          //@ begin
  // foot[r] is the place at which arrow r begins now

  function send() {
    const came = new Map([[start, -1]]), line = [start];
    for (const place of line) {
      for (const r of touching[place]) {       //@ look
        const there = paths[r][0] + paths[r][1] - place;
        if (foot[r] !== place || came.has(there)) continue;   //@ look
        came.set(there, r);                    //@ note
        line.push(there);
      }
    }
    if (!came.has(goal)) return false;          //@ stuck
    for (let place = goal; place !== start;) {
      const r = came.get(place), before = foot[r];
      foot[r] = place;                         //@ turn
      place = before;
    }
    return true;
  }

  let groups = 0;
  while (send()) groups++;                     //@ turn
  return groups;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] foot;                           // the place at which arrow r begins now

  static boolean send(int[][] paths, List<List<Integer>> touching, int start, int goal) {
    int[] came = new int[touching.size()];
    Arrays.fill(came, -1);
    List<Integer> line = new ArrayList<>(List.of(start));
    for (int k = 0; k < line.size(); k++) {
      int place = line.get(k);
      for (int r : touching.get(place)) {      //@ look
        int there = paths[r][0] + paths[r][1] - place;
        if (foot[r] != place || there == start || came[there] >= 0) continue;   //@ look
        came[there] = r;                       //@ note
        line.add(there);
      }
    }
    if (came[goal] < 0) return false;           //@ stuck
    for (int place = goal; place != start;) {
      int r = came[place], before = foot[r];
      foot[r] = place;                         //@ turn
      place = before;
    }
    return true;
  }

  static int mostGroups(int n, int[][] paths, int start, int goal) {
    List<List<Integer>> touching = new ArrayList<>();
    for (int i = 0; i < n; i++) touching.add(new ArrayList<>());
    foot = new int[paths.length];
    for (int r = 0; r < paths.length; r++) {
      touching.get(paths[r][0]).add(r);
      touching.get(paths[r][1]).add(r);
      foot[r] = paths[r][0];                   //@ begin
    }

    int groups = 0;
    while (send(paths, touching, start, goal)) groups++;   //@ turn
    return groups;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Hike {
  const vector<vector<int>>& paths;
  int start, goal;
  vector<vector<int>> touching;
  vector<int> foot;                            // the place at which arrow r begins now

  bool send() {
    vector<int> came(touching.size(), -1), line = {start};
    for (size_t k = 0; k < line.size(); k++) {
      int place = line[k];
      for (int r : touching[place]) {          //@ look
        int there = paths[r][0] + paths[r][1] - place;
        if (foot[r] != place || there == start || came[there] >= 0) continue;   //@ look
        came[there] = r;                       //@ note
        line.push_back(there);
      }
    }
    if (came[goal] < 0) return false;           //@ stuck
    for (int place = goal; place != start;) {
      int r = came[place], before = foot[r];
      foot[r] = place;                         //@ turn
      place = before;
    }
    return true;
  }
};

int mostGroups(int n, const vector<vector<int>>& paths, int start, int goal) {
  Hike hike{paths, start, goal, vector<vector<int>>(n), {}};
  for (size_t r = 0; r < paths.size(); r++) {
    hike.touching[paths[r][0]].push_back(r);
    hike.touching[paths[r][1]].push_back(r);
    hike.foot.push_back(paths[r][0]);          //@ begin
  }

  int groups = 0;
  while (hike.send()) groups++;                //@ turn
  return groups;                               //@ end
}
`,
      },
    },
    {
      id: 'all-short-ways-at-once',
      name: 'Send all groups with a short way at once',
      time: 'O(m · √m)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of paths. A round looks at every path a few times, and 2 · √m rounds are enough. For 10,000 paths that is 200 rounds, however many groups there are.',
      idea: [
        'One search for each group is a lot when there are hundreds of them. So let one search count for all: write at each place how many steps it is from the start. A shortest way goes from step to step, 0, 1, 2 and so on.',
        'Now send as many groups as possible along such ways and turn the arrows as before. An arrow that led nowhere is not tried again in this round. When nobody gets through any more, count the steps anew with the turned arrows.',
      ],
      right: [
        'In the end it is the same search, so the answer is the same. But why so few rounds? After each round the shortest way that is left has become longer by at least one step.',
        'So after √m rounds every way that is left has more than √m steps. These ways share no arrow, and there are only m arrows in all. So at most √m groups can still follow, and even one round for each of them does not hurt.',
      ],
      use: 'For large maps with many groups. In the same way two large groups, such as people and jobs, can be paired up quickly.',
      views: VIEWS('numbers: steps from the start, green: taken'),
      *steps({ n, paths, start, goal }) {
        const paint = painter({ n, paths, start, goal }), foot = paths.map((p) => p[0]), touching = upTo(n).map((a) => upTo(paths.length).filter((r) => paths[r].includes(a))), other = (r, a) => paths[r][0] + paths[r][1] - a
        let k = 0, step = new Map()
        const draw = (at, say, tone = {}, lines = {}) => ({ at, say, vars: { groups: k }, ...paint(foot, { pair: [start, goal], ...tone }, lines, Object.fromEntries([...step].map(([a, s]) => [a, String(s)]))) })
        yield draw('begin', `Send many groups after a single search. For that, count for each place how many steps it is from ${start}.`)
        for (let round = 1; ; round++) {
          step = new Map([[start, 0]])
          for (const [a, s] of step) for (const r of touching[a]) if (foot[r] === a && !step.has(other(r, a))) step.set(other(r, a), s + 1)
          if (!step.has(goal)) { yield draw(step.size > 1 ? ['count', 'more', 'stuck'] : ['count', 'stuck'], `Round ${round}: ${step.size > 1 ? `the arrows only lead to ${list([...step.keys()].slice(1))}` : `no arrow leads away from ${start} any more`}. ${goal} is out of reach, so nobody else gets through.`, { bad: [...step.keys()] }); break }
          yield draw(['count', 'more'], `Round ${round}: count the steps along the arrows as they point now. ${goal} is ${step.get(goal)} ${step.get(goal) === 1 ? 'step' : 'steps'} away. Now only walk from a number to the next higher one.`)
          const next = Array(n).fill(0)
          const walk = (a) => { if (a === goal) return []; while (next[a] < touching[a].length) { const r = touching[a][next[a]++], b = other(r, a); if (foot[r] !== a || step.get(b) !== step.get(a) + 1) continue; const rest = walk(b); if (rest) return [r, ...rest] } return null }
          for (let way; (way = walk(start));) {
            const stops = [start]
            for (const r of way) stops.push(other(r, stops.at(-1)))
            const back = way.filter((r) => foot[r] !== paths[r][0])
            for (const r of way) foot[r] = other(r, foot[r])
            k++
            yield draw(['walk', 'turn'], `${arrow(stops)}: ${groups(k)}. Its arrows are turned round.${back.length ? ` ${list(back.map((r) => arrow(paths[r])))} is free again, two groups have swapped there.` : ''}`, {}, { now: way.filter((r) => !back.includes(r)), kept: back })
          }
        }
        yield draw('end', `The answer is ${k}.`)
        return k
      },
      code: {
        python: `
import sys
sys.setrecursionlimit(5000)

def most_groups(n, paths, start, goal):
    touching = [[] for _ in range(n)]
    for r, (a, b) in enumerate(paths):
        touching[a].append(r)
        touching[b].append(r)
    foot = [a for a, b in paths]               # the place at which arrow r begins now
    groups = 0                                 #@ begin

    def walk(place):
        if place == goal:
            return True
        while rest[place]:
            r = rest[place].pop()              #@ walk
            there = sum(paths[r]) - place
            if foot[r] == place and step[there] == step[place] + 1 and walk(there):   #@ walk
                foot[r] = there                #@ turn
                return True
        return False

    while True:
        step = [-1] * n
        step[start] = 0                        #@ count
        line = [start]
        for a in line:
            for r in touching[a]:
                b = sum(paths[r]) - a
                if foot[r] == a and step[b] < 0:
                    step[b] = step[a] + 1      #@ more
                    line.append(b)
        if step[goal] < 0:                      #@ stuck
            return groups                      #@ end
        rest = [some[::-1] for some in touching]
        while walk(start):
            groups += 1                        #@ turn
`,
        js: `
function mostGroups(n, paths, start, goal) {
  const touching = Array.from({ length: n }, () => []);
  paths.forEach(([a, b], r) => {
    touching[a].push(r);
    touching[b].push(r);
  });
  const foot = paths.map(([a]) => a);          // the place at which arrow r begins now
  let groups = 0;                              //@ begin

  for (;;) {
    const step = Array(n).fill(-1), next = Array(n).fill(0), line = [start];
    step[start] = 0;                           //@ count
    for (const a of line) {
      for (const r of touching[a]) {
        const b = paths[r][0] + paths[r][1] - a;
        if (foot[r] !== a || step[b] >= 0) continue;
        step[b] = step[a] + 1;                 //@ more
        line.push(b);
      }
    }
    if (step[goal] < 0) return groups;         //@ stuck end

    const walk = (place) => {
      if (place === goal) return true;
      while (next[place] < touching[place].length) {
        const r = touching[place][next[place]++];   //@ walk
        const there = paths[r][0] + paths[r][1] - place;
        if (foot[r] !== place || step[there] !== step[place] + 1 || !walk(there)) continue;   //@ walk
        foot[r] = there;                       //@ turn
        return true;
      }
      return false;
    };
    while (walk(start)) groups++;              //@ turn
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] paths;
  static List<List<Integer>> touching;
  static int[] foot, step, next;               // foot[r]: where arrow r begins now

  static boolean walk(int place, int goal) {
    if (place == goal) return true;
    while (next[place] < touching.get(place).size()) {
      int r = touching.get(place).get(next[place]++);   //@ walk
      int there = paths[r][0] + paths[r][1] - place;
      if (foot[r] != place || step[there] != step[place] + 1) continue;   //@ walk
      if (!walk(there, goal)) continue;
      foot[r] = there;                         //@ turn
      return true;
    }
    return false;
  }

  static void countSteps(int n, int start) {
    step = new int[n];
    Arrays.fill(step, -1);
    step[start] = 0;                           //@ count
    List<Integer> line = new ArrayList<>(List.of(start));
    for (int k = 0; k < line.size(); k++) {
      int a = line.get(k);
      for (int r : touching.get(a)) {
        int b = paths[r][0] + paths[r][1] - a;
        if (foot[r] != a || step[b] >= 0) continue;
        step[b] = step[a] + 1;                 //@ more
        line.add(b);
      }
    }
  }

  static int mostGroups(int n, int[][] all, int start, int goal) {
    paths = all;
    touching = new ArrayList<>();
    for (int i = 0; i < n; i++) touching.add(new ArrayList<>());
    foot = new int[paths.length];
    for (int r = 0; r < paths.length; r++) {
      touching.get(paths[r][0]).add(r);
      touching.get(paths[r][1]).add(r);
      foot[r] = paths[r][0];
    }

    int groups = 0;                            //@ begin
    for (countSteps(n, start); step[goal] >= 0; countSteps(n, start)) {   //@ stuck
      next = new int[n];
      while (walk(start, goal)) groups++;      //@ turn
    }
    return groups;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Hike {
  const vector<vector<int>>& paths;
  int n, start, goal;
  vector<vector<int>> touching;
  vector<int> foot, step, tried;               // foot[r]: where arrow r begins now

  bool walk(int place) {
    if (place == goal) return true;
    while (tried[place] < (int)touching[place].size()) {
      int r = touching[place][tried[place]++]; //@ walk
      int there = paths[r][0] + paths[r][1] - place;
      if (foot[r] != place || step[there] != step[place] + 1) continue;   //@ walk
      if (!walk(there)) continue;
      foot[r] = there;                         //@ turn
      return true;
    }
    return false;
  }

  bool countSteps() {
    step.assign(n, -1);
    tried.assign(n, 0);
    step[start] = 0;                           //@ count
    vector<int> line = {start};
    for (size_t k = 0; k < line.size(); k++) {
      int a = line[k];
      for (int r : touching[a]) {
        int b = paths[r][0] + paths[r][1] - a;
        if (foot[r] != a || step[b] >= 0) continue;
        step[b] = step[a] + 1;                 //@ more
        line.push_back(b);
      }
    }
    return step[goal] >= 0;                     //@ stuck
  }
};

int mostGroups(int n, const vector<vector<int>>& paths, int start, int goal) {
  Hike hike{paths, n, start, goal, vector<vector<int>>(n), {}, {}, {}};
  for (size_t r = 0; r < paths.size(); r++) {
    hike.touching[paths[r][0]].push_back(r);
    hike.touching[paths[r][1]].push_back(r);
    hike.foot.push_back(paths[r][0]);
  }

  int groups = 0;                              //@ begin
  while (hike.countSteps()) {
    while (hike.walk(start)) groups++;         //@ turn
  }
  return groups;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the paths of each group out for good',
      js: `
function mostGroups(n, paths, start, goal) {
  const used = new Set();
  for (let groups = 0; ; groups++) {
    const came = new Map([[start, -1]]), line = [start];
    for (const a of line) paths.forEach(([x, y], r) => {
      if (x === a && !used.has(r) && !came.has(y)) { came.set(y, r); line.push(y); }
    });
    if (!came.has(goal)) return groups;
    for (let a = goal; a !== start; a = paths[came.get(a)][0]) used.add(came.get(a));
  }
}
`,
    },
    {
      name: 'Looks only at the paths at the start and at the goal',
      js: `
function mostGroups(n, paths, start, goal) {
  return Math.min(paths.filter((p) => p[0] === start).length, paths.filter((p) => p[1] === goal).length);
}
`,
    },
    {
      name: 'Lets only one group through each place',
      js: `
function mostGroups(n, paths, start, goal) {
  let best = 0;
  const seen = new Set(), used = new Set();
  const walk = (a, groups) => {
    if (a === goal) { best = Math.max(best, groups + 1); return walk(start, groups + 1); }
    if (paths.length > 40) return;
    paths.forEach(([x, y], r) => {
      if (x !== a || used.has(r) || seen.has(y) || y === start) return;
      used.add(r);
      if (y !== goal) seen.add(y);
      walk(y, groups);
      seen.delete(y);
      used.delete(r);
    });
  };
  walk(start, 0);
  return best;
}
`,
    },
    {
      name: 'Walks the paths in both directions',
      js: `
function mostGroups(n, paths, start, goal) {
  const lines = paths.flatMap(([a, b]) => [[a, b], [b, a]]), room = lines.map(() => 1), at = Array.from({ length: n }, () => []);
  lines.forEach(([a], r) => at[a].push(r));
  for (let groups = 0; ; groups++) {
    const came = new Map([[start, -1]]), line = [start];
    for (const a of line) for (const r of at[a]) if (room[r] && !came.has(lines[r][1])) { came.set(lines[r][1], r); line.push(lines[r][1]); }
    if (!came.has(goal)) return groups;
    for (let a = goal; a !== start; a = lines[came.get(a)][0]) { room[came.get(a)]--; room[came.get(a) ^ 1]++; }
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Never changing a way again', text: 'Taking out the paths of each group works until one group stands in the way of two others. Here the first one goes 0 → 1 → 2 → 5 and uses the only link that both sides need.', wrong: 'Takes the paths of each group out for good', shows: { n: 6, paths: [[0, 1], [1, 2], [2, 5], [0, 3], [3, 2], [1, 4], [4, 5]], start: 0, goal: 5 } },
    { title: 'Counting only at both ends', text: 'There cannot be more groups than paths at the start or at the goal. But the narrow place may lie in the middle, where nobody looks at first.', wrong: 'Looks only at the paths at the start and at the goal', shows: { n: 6, paths: [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5]], start: 0, goal: 5 } },
    { title: 'Closing places as well', text: 'Groups may meet at a place, only paths belong to one of them. That is another question, and the answer to it is often smaller.', wrong: 'Lets only one group through each place', shows: { n: 6, paths: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [3, 5]], start: 0, goal: 5 } },
    { title: 'Mixing up a turned arrow and a path back', text: 'Against its direction a path can only be used if a group walks it now, because then it is given back. An arrow that nobody has used yet leads one way only.', wrong: 'Walks the paths in both directions', shows: { n: 3, paths: [[0, 1], [2, 1]], start: 0, goal: 2 } },
  ],
  questions: [
    { q: 'What does Menger’s theorem say?', a: 'The largest number of ways without a common path is as large as the smallest number of paths that you have to close so that nobody gets through. The area that the last search reaches shows which ones these are: all paths that lead out of it.' },
    { q: 'What if no place may be used twice either?', a: 'Make two places out of each one except the start and the goal, an entrance and an exit, and join them by a single path. All arrivals go to the entrance, all departures leave from the exit. Then only one group fits through.' },
    { q: 'What if a path can be walked in both directions?', a: 'Enter it twice, once for each direction. Should two groups walk along it in opposite directions, let them swap the rest of their ways when they meet. Then neither of them needs it.' },
    { q: 'What if I want the shortest ways, not just many?', a: 'Then each new way has to be the one with the least extra length, where a path that is given back counts negative. That is the cheapest flow, and a search such as Bellman-Ford finds these ways.' },
    { q: 'What is this used for?', a: 'To judge how safe a network is. If there are three ways without a common line between two computers, any two lines can fail and they can still talk to each other.' },
  ],
  related: ['how-much-flows-through', 'cheapest-roads-to-close', 'links-that-hold-the-network-together'],
}
