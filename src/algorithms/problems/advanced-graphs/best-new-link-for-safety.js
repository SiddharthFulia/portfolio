const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const few = (k) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][k] ?? String(k)
const Few = (k) => few(k).replace(/^./, (c) => c.toUpperCase())
const line = ([a, b]) => `${a}–${b}`
const nearOf = (n, tunnels) => { const near = upTo(n).map(() => []); tunnels.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) }); return near }
// The station of the first sample: a safe triangle on the left, two arms that a new tunnel closes to a circle
const SPACE = { '8;2,5;7,0;5,7;4,6;0,3;2,4;7,2;5,1': [[2.6, 2.3], [0, 0.1], [1.2, 0.3], [3.9, 1.9], [2.6, 0], [0.15, 1.3], [3.9, 0.4], [1.2, 2]] }
const ring = (n) => upTo(n).map((i) => { const a = Math.PI * ((2 * i) / n - (n % 2 ? 0.5 : 1)); return [2.6 * Math.cos(a), Math.sin(a)] })
const spaceOf = (n, tunnels) => SPACE[[n, ...tunnels].join(';')] ?? ring(n)

/** One walk as deep as it goes from module 0: who came when, from where, over which tunnel, and how many detours each tunnel has. */
function deepWalk(n, tunnels) {
  const near = nearOf(n, tunnels), place = Array(n).fill(-1), before = Array(n).fill(-1), over = Array(n).fill(-1), order = [], stack = [[0, -1, -1]]
  while (stack.length) {
    const [x, from, i] = stack.pop()
    if (place[x] >= 0) continue
    place[x] = order.length
    order.push(x)
    before[x] = from
    over[x] = i
    for (const [y, j] of near[x]) if (place[y] < 0) stack.push([y, x, j])
  }
  const start = Array(n).fill(0), rest = []
  tunnels.forEach(([a, b], i) => { if (over[a] === i || over[b] === i) return; const [up, low] = place[a] < place[b] ? [a, b] : [b, a]; rest.push([low, up]); start[low]++; start[up]-- })
  const detours = [...start]
  for (let k = n - 1; k > 0; k--) detours[before[order[k]]] += detours[order[k]]
  const critical = Array(tunnels.length).fill(false)
  for (let k = 1; k < n; k++) if (detours[order[k]] === 0) critical[over[order[k]]] = true
  return { near, order, before, over, rest, start, detours, critical }
}
const leftAfter = (n, tunnels, pair) => deepWalk(n, [...tunnels, pair]).critical.filter(Boolean).length
/** Critical tunnels on the way from one module to all others; far is the last one with the highest number. */
function countFrom(n, near, critical, from) {
  const count = Array(n).fill(-1), before = Array(n).fill(-1), todo = [from]
  let far = from
  count[from] = 0
  for (const x of todo) {
    if (count[x] >= count[far]) far = x
    for (const [y, i] of near[x]) if (count[y] < 0) { count[y] = count[x] + (critical[i] ? 1 : 0); before[y] = x; todo.push(y) }
  }
  const wayTo = (x) => { const way = [x]; while (before[x] >= 0) way.unshift(x = before[x]); return way }
  return { count, far, wayTo }
}

export default {
  rank: 790,
  title: 'Best new link for safety',
  known: ['adding an edge to leave the fewest bridges'],
  also: ['minimise bridges with one new edge', 'bridge tree diameter', 'longest path in the bridge tree'],
  level: 'hard',
  sections: ['tree-techniques'],
  tags: ['graph', 'tree', 'depth-first search', 'breadth-first search'],
  topics: ['graphs', 'trees', 'graph-traversal'],
  about: 'A space station with tunnels between its modules, and material for one more. Where does it help most, should any of the tunnels be hit?',

  task: [
    'A space station is made of `modules` modules, numbered from 0, and tunnels between them. You can get from every module to every other one. But a stone from space can hit any of the tunnels, and then it has to be shut.',
    'For some tunnels there is a detour, so nobody is cut off. A tunnel without one is **critical**: if it is hit, the station falls into two parts.',
    'There is material for one more tunnel between two different modules. It may also run beside a tunnel that is there already. Return the two modules `[a, b]` it should join, so that as few tunnels as possible are critical afterwards. If several pairs are equally good, any of them will do.',
  ],
  call: {
    name: 'bestTunnel',
    takes: {
      modules: { type: 'int', label: 'Modules', min: 2, max: 5000, most: 9 },
      tunnels: { type: 'int[][]', label: 'Tunnels between modules', min: 0, max: 4999, least: 1, upTo: 10000, most: 12 },
    },
    gives: 'int[]',
    valid({ modules: n, tunnels }) {
      if (tunnels.some((t) => t.length !== 2)) return 'Each tunnel needs two modules, such as [0, 3].'
      const far = tunnels.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no module ${far}. With ${n} modules the last one is ${n - 1}.`
      if (tunnels.some(([a, b]) => a === b)) return 'A tunnel has to join two different modules.'
      if (new Set(tunnels.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < tunnels.length) return 'Name each tunnel only once.'
      const near = nearOf(n, tunnels), seen = new Set([0])
      for (const x of seen) for (const [y] of near[x]) seen.add(y)
      if (seen.size < n) return `All modules have to be connected. There is no way from 0 to ${upTo(n).find((x) => !seen.has(x))}.`
    },
  },
  // Build both tunnels and count what is critical then
  same: (got, want, { modules: n, tunnels }) => Array.isArray(got) && got.length === 2 && got.every((x) => Number.isInteger(x) && x >= 0 && x < n) && got[0] !== got[1] && leftAfter(n, tunnels, got) === leftAfter(n, tunnels, want),
  examples: [
    { in: { modules: 8, tunnels: [[2, 5], [7, 0], [5, 7], [4, 6], [0, 3], [2, 4], [7, 2], [5, 1]] }, out: [6, 3], why: 'Five tunnels are critical now. With a new one between 6 and 3 only 5–1 is left. No other pair leaves so few.' },
    { in: { modules: 9, tunnels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [8, 1]] }, out: [7, 8], why: 'The new tunnel gives a detour to 0–6, 6–7 and 8–1. Between 7 and 3 the way is longer, but only two of its tunnels are critical.' },
    { in: { modules: 2, tunnels: [[1, 0]] }, out: [0, 1], why: 'A second tunnel beside the first one. If one is hit, the other is still there.' },
    { in: { modules: 4, tunnels: [[0, 2], [2, 1], [1, 3], [3, 0]] }, out: [0, 1], why: 'All lie on a circle, so nothing is critical. Any two modules are right.' },
  ],
  limits: [
    { is: '2 to 5,000 modules, 1 to 10,000 tunnels', so: 'There are up to 12,497,500 pairs of modules. You cannot build each new tunnel and check the whole station again.', met: ({ modules, tunnels }) => modules === 5000 && tunnels.length === 10000 },
    { is: 'A way can lead through up to 5,000 modules', so: 'That is too deep for a function that calls itself. Write down in a list where you still have to go.' },
  ],
  hints: [
    'First find out which tunnels are critical. Then build a new one in your mind: which of them have a detour now, and which do not?',
    'The new tunnel and the way between its two ends form a circle. So you want a way with as many critical tunnels on it as possible.',
    'Walk through the station from any module and count the critical tunnels on the way. What is special about the module with the highest number?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'red: a critical tunnel, green: new' } },
    *steps({ modules: n, tunnels }) {
      const pos = spaceOf(n, tunnels), red = [[7, 0], [4, 6], [0, 3], [2, 4], [5, 1]]
      const draw = (tone = {}, bad = [], good = [], pair = [], fresh = []) => ({ nodes: upTo(n), pos, edges: [...tunnels, ...fresh], tone, paths: { bad, good: [...good, ...fresh], pair } })
      yield { say: 'Eight modules and the tunnels between them. Each tunnel can be used in both directions.', net: draw() }
      yield { say: 'If 7–2 is hit, there is a detour over 5. So 7–2 is not critical, and 2–5 and 5–7 are not either.', net: draw({ pair: [2, 5, 7] }, [], [], [[2, 5], [5, 7], [7, 2]]) }
      yield { say: 'If 7–0 is hit, modules 0 and 3 are cut off. So 7–0 is critical. Five tunnels are, the red ones.', net: draw({ bad: [0, 3] }, red) }
      yield { say: 'A new tunnel from 0 to 1 gives 7–0 and 5–1 a detour. Three are still critical.', net: draw({ now: [0, 1] }, [[4, 6], [0, 3], [2, 4]], [], [], [[0, 1]]) }
      yield { say: 'A new tunnel from 6 to 3 is better: only 5–1 is still critical. Return [6, 3]. The order does not matter.', net: draw({ good: [6, 3] }, [[5, 1]], [], [], [[6, 3]]) }
    },
  },
  hidden: [
    { name: 'Three modules in a line', in: { modules: 3, tunnels: [[1, 0], [2, 1]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A star', in: { modules: 6, tunnels: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A line with the numbers mixed', in: { modules: 7, tunnels: [[4, 0], [0, 6], [6, 2], [2, 5], [5, 1], [1, 3]] }, breaks: 'Code that walks only once and builds from module 0.', catches: ['Walks only once and builds from module 0'] },
    { name: 'A circle with one arm', in: { modules: 6, tunnels: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two circles and a line between them', in: { modules: 8, tunnels: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 4], [6, 7]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Far apart, but not over critical ones', in: { modules: 8, tunnels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [1, 6], [6, 7]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two circles that share a tunnel', in: { modules: 8, tunnels: [[3, 6], [1, 3], [4, 1], [5, 4], [0, 5], [7, 5], [2, 7], [6, 5], [6, 7]] }, breaks: 'Code that joins the two modules that are the most tunnels apart.', catches: ['Joins the two modules that are the most tunnels apart'] },
    { name: 'One circle and nothing else', in: { modules: 5, tunnels: [[2, 0], [0, 4], [4, 1], [1, 3], [3, 2]] }, breaks: 'Code that stays where it is if nothing is critical.', catches: ['Stays where it is if nothing is critical'] },
    { name: 'Everybody joined to everybody', in: { modules: 4, tunnels: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] }, breaks: 'Code that stays where it is if nothing is critical.', catches: ['Stays where it is if nothing is critical'] },
    { name: 'Module 0 in the middle of the best way', in: { modules: 7, tunnels: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [3, 6]] }, breaks: 'Code that walks only once and builds from module 0.', catches: ['Walks only once and builds from module 0'] },
    { name: 'A circle of four with two arms', in: { modules: 6, tunnels: [[1, 2], [4, 1], [4, 3], [5, 3], [3, 2], [2, 0]] }, breaks: 'Code that joins the two modules that are the most tunnels apart.', catches: ['Joins the two modules that are the most tunnels apart'] },
    { name: 'Random, size 5,000', size: 5000, make: 'random', breaks: 'Ways that are right but too slow. “Build every possible tunnel and count” and “Count the critical ones on every way” run out of time here.', catches: ['build-every-tunnel', 'count-from-every-module', 'Joins two modules with a single tunnel each'] },
    { name: 'Hardest, size 5,000', size: 5000, make: 'worst', breaks: '“Build every possible tunnel and count” and “Count the critical ones on every way” run out of time here in some languages.', catches: ['build-every-tunnel', 'count-from-every-module: python', 'Joins two modules with a single tunnel each'], near: ['count-from-every-module: js, java, cpp'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 8), mix = r.shuffle(upTo(size)), tunnels = [], seen = new Set(), most = n ? 2 * n : 12
    const add = (i, j) => { const a = mix[i], b = mix[j], key = Math.min(a, b) * size + Math.max(a, b); if (a !== b && !seen.has(key) && tunnels.length < most) { seen.add(key); tunnels.push(r.chance(0.5) ? [a, b] : [b, a]) } }
    // A tree with short or long arms, and some more tunnels between neighbours in it
    const back = n ? r.pick([2, 5, n]) : r.pick([1, 3, 8])
    for (let i = 1; i < size; i++) add(i, r.int(Math.max(0, i - back), i - 1))
    const wide = n ? r.pick([3, 10]) : 4
    for (let k = n ? r.int(0, Math.floor(n / wide)) : r.int(0, 2); k > 0; k--) { const i = r.int(0, size - 1); add(i, Math.min(size - 1, i + r.int(1, wide))) }
    return { modules: size, tunnels: r.shuffle(tunnels) }
  },
  // One long line, and its last quarter is a net without anything critical
  worst(n) {
    const tunnels = upTo(n - 1).map((i) => [i, i + 1]), from = n - Math.ceil(n / 4)
    for (let far = 2; from + far < n && tunnels.length < 2 * n; far++) for (let i = from; i + far < n && tunnels.length < 2 * n; i++) tunnels.push([i, i + far])
    return { modules: n, tunnels }
  },

  approaches: [
    {
      id: 'build-every-tunnel',
      name: 'Build every possible tunnel and count',
      time: 'O(n² · m · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'n modules, m tunnels. With 100 modules and 120 tunnels there are 4,950 pairs. For each pair 121 tunnels are taken out, one after the other, with a walk each time. That makes nearly 600,000 walks.',
      idea: [
        'Try each pair of modules. Build the tunnel, count how many tunnels are critical now, and take it down again. Remember the pair with the smallest number.',
        'To see whether a tunnel is critical, take it out and walk from one of its ends. If you get to the other end, there is a detour. In the code `hasDetour` does this walk, and `near` lists for each module its neighbours, with the number of the tunnel that leads there.',
      ],
      right: 'Every pair is tried, and for each one it is really counted what is critical afterwards. So nothing can be better than the pair that is kept.',
      use: 'For up to about thirty modules, and to check a quicker way.',
      views: { net: { type: 'graph', label: 'green: new, red: still critical' } },
      *steps({ modules: n, tunnels }) {
        const pos = spaceOf(n, tunnels), redOf = (all) => { const { critical } = deepWalk(n, all); return all.filter((_, i) => critical[i]) }, now = redOf(tunnels), pairs = (n * (n - 1)) / 2
        const draw = (at, say, vars, tone, bad, fresh = []) => ({ at, say, vars, net: { nodes: upTo(n), pos, edges: [...tunnels, ...fresh], tone, paths: { bad, good: fresh } } })
        yield draw('begin', `${now.length ? `${Few(now.length)} ${now.length === 1 ? 'tunnel is' : 'tunnels are'} critical now, drawn in red.` : 'Nothing is critical, so nothing can get better. The code tries all pairs anyway.'} Two of the ${n} modules can be chosen in ${pairs} ${pairs === 1 ? 'way' : 'ways'}.`, { tried: 0 }, {}, now)
        let best = null, least = Infinity, tried = 0, idle = 0
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
          const red = redOf([...tunnels, [a, b]])
          tried++
          if (red.length >= least) { idle++; continue }
          least = red.length
          best = [a, b]
          yield draw('better', `${idle ? `${idle === 1 ? 'The next pair is' : `The next ${idle} pairs are`} no better. Then a` : 'A'} tunnel from ${a} to ${b}: ${red.length ? `${few(red.length)} ${red.length === 1 ? 'is' : 'are'} still critical` : 'nothing is critical any more'}. ${tried === 1 ? 'Remember this pair.' : 'That is the best so far.'}`, { tried, left: least }, { now: [a, b] }, red, [[a, b]])
          idle = 0
        }
        yield draw('end', `All ${pairs === 1 ? 'pairs are' : `${pairs} pairs are`} tried. The best one is ${best[0]} and ${best[1]}, with ${least ? `${few(least)} critical ${least === 1 ? 'tunnel' : 'tunnels'}` : 'no critical tunnel'} left.`.replace('All pairs are tried.', 'The only pair is tried.'), { tried, left: least }, { good: best }, redOf([...tunnels, best]), [best])
        return best
      },
      code: {
        python: `
def best_tunnel(modules, tunnels):
    def has_detour(near, start, goal, without):
        seen = [False] * modules
        seen[start] = True
        todo = [start]
        while todo:
            for other, number in near[todo.pop()]:
                if number != without and not seen[other]:
                    seen[other] = True
                    todo.append(other)
        return seen[goal]

    def count_critical(all_tunnels):
        near = [[] for _ in range(modules)]
        for number, (a, b) in enumerate(all_tunnels):
            near[a].append((b, number))
            near[b].append((a, number))
        return sum(not has_detour(near, a, b, number)
                   for number, (a, b) in enumerate(all_tunnels))

    best = []
    least = len(tunnels) + 2                   #@ begin
    for a in range(modules):
        for b in range(a + 1, modules):
            left = count_critical(tunnels + [[a, b]])
            if left < least:
                least = left                   #@ better
                best = [a, b]                  #@ better
    return best                                #@ end
`,
        js: `
function bestTunnel(modules, tunnels) {
  function hasDetour(near, start, goal, without) {
    const seen = Array(modules).fill(false), todo = [start];
    seen[start] = true;
    while (todo.length > 0) {
      for (const [other, number] of near[todo.pop()]) {
        if (number === without || seen[other]) continue;
        seen[other] = true;
        todo.push(other);
      }
    }
    return seen[goal];
  }

  function countCritical(all) {
    const near = Array.from({ length: modules }, () => []);
    all.forEach(([a, b], number) => {
      near[a].push([b, number]);
      near[b].push([a, number]);
    });
    return all.filter(([a, b], number) => !hasDetour(near, a, b, number)).length;
  }

  let best = [], least = Infinity;             //@ begin
  for (let a = 0; a < modules; a++) {
    for (let b = a + 1; b < modules; b++) {
      const left = countCritical([...tunnels, [a, b]]);
      if (left >= least) continue;
      least = left;                            //@ better
      best = [a, b];                           //@ better
    }
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasDetour(List<List<int[]>> near, int start, int goal, int without) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> todo = new ArrayDeque<>();
    seen[start] = true;
    todo.push(start);
    while (!todo.isEmpty()) {
      for (int[] next : near.get(todo.pop())) {
        if (next[1] == without || seen[next[0]]) continue;
        seen[next[0]] = true;
        todo.push(next[0]);
      }
    }
    return seen[goal];
  }

  static int countCritical(int modules, List<int[]> all) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < modules; i++) near.add(new ArrayList<>());
    for (int i = 0; i < all.size(); i++) {
      int a = all.get(i)[0], b = all.get(i)[1];
      near.get(a).add(new int[]{b, i});
      near.get(b).add(new int[]{a, i});
    }
    int count = 0;
    for (int i = 0; i < all.size(); i++) {
      if (!hasDetour(near, all.get(i)[0], all.get(i)[1], i)) count++;
    }
    return count;
  }

  static int[] bestTunnel(int modules, int[][] tunnels) {
    List<int[]> all = new ArrayList<>(Arrays.asList(tunnels));
    int[] best = {};
    int least = Integer.MAX_VALUE;             //@ begin
    for (int a = 0; a < modules; a++) {
      for (int b = a + 1; b < modules; b++) {
        all.add(new int[]{a, b});
        int left = countCritical(modules, all);
        all.remove(all.size() - 1);
        if (left >= least) continue;
        least = left;                          //@ better
        best = new int[]{a, b};                //@ better
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <utility>
#include <vector>
using namespace std;

using Near = vector<vector<pair<int, int>>>;

bool hasDetour(const Near& near, int start, int goal, int without) {
  vector<bool> seen(near.size(), false);
  vector<int> todo{start};
  seen[start] = true;
  while (!todo.empty()) {
    int module = todo.back();
    todo.pop_back();
    for (const auto& [other, number] : near[module]) {
      if (number == without || seen[other]) continue;
      seen[other] = true;
      todo.push_back(other);
    }
  }
  return seen[goal];
}

int countCritical(int modules, const vector<vector<int>>& all) {
  Near near(modules);
  for (int i = 0; i < (int)all.size(); i++) {
    near[all[i][0]].push_back({all[i][1], i});
    near[all[i][1]].push_back({all[i][0], i});
  }
  int count = 0;
  for (int i = 0; i < (int)all.size(); i++) {
    if (!hasDetour(near, all[i][0], all[i][1], i)) count++;
  }
  return count;
}

vector<int> bestTunnel(int modules, const vector<vector<int>>& tunnels) {
  vector<vector<int>> all = tunnels;
  vector<int> best;
  int least = INT_MAX;                         //@ begin
  for (int a = 0; a < modules; a++) {
    for (int b = a + 1; b < modules; b++) {
      all.push_back({a, b});
      int left = countCritical(modules, all);
      all.pop_back();
      if (left >= least) continue;
      least = left;                            //@ better
      best = {a, b};                           //@ better
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'count-from-every-module',
      name: 'Count the critical ones on every way',
      time: 'O((n + m)²)', space: 'O(n + m)',
      cost: 'One walk for each tunnel to see whether it is critical, then one walk from each module. With 5,000 modules and 10,000 tunnels that is 15,000 walks through the station.',
      idea: [
        'What does a new tunnel change? Together with the way between its two ends it closes a circle. Whatever lies on a circle has a detour. So **exactly the critical tunnels on this way are saved**, and no others.',
        'So you never have to build anything. Find the critical tunnels once, in the same way as before. Then look for the two modules with the most critical tunnels on the way between them.',
        'For that, walk through the station from each module as `start`. `count` says for every module how many critical tunnels lie on the way to it: as many as for the module before, and one more if the tunnel between them is critical. `far` is the module with the highest number.',
      ],
      right: 'Whoever goes from one end to the other has to pass every critical tunnel in between, on every way there is, because it has no detour. So the number is the same for all ways, and it does not matter which one the walk takes. A critical tunnel beside the way stays critical: the new one joins two modules on the same side of it.',
      use: 'When you want the number for every pair, not only the best one.',
      views: { net: { type: 'graph', label: 'number: critical tunnels on the way there' } },
      *steps({ modules: n, tunnels }) {
        const pos = spaceOf(n, tunnels), { near, critical } = deepWalk(n, tunnels), red = tunnels.filter((_, i) => critical[i])
        const draw = (at, say, vars, tone, { bad = red, good = [], pair = [], notes } = {}) => ({ at, say, vars, net: { nodes: upTo(n), pos, edges: [...tunnels, ...good], tone, paths: { good, pair, bad }, notes } })
        yield draw('critical', `Take out each tunnel once and look for a detour. ${red.length ? `${red.length === tunnels.length ? 'None has one, so all are critical' : `${list(red.map(line))} ${red.length === 1 ? 'has' : 'have'} none`}: red.` : 'Each has one, so nothing is critical.'}`, {}, {})
        const first = countFrom(n, near, critical, 0), example = first.wayTo(first.far), links = example.slice(1).map((x, i) => [example[i], x]), isRed = ([a, b]) => red.some(([c, d]) => (a === c && b === d) || (a === d && b === c)), saved = links.filter(isRed)
        if (saved.length) yield draw([], `What would a tunnel from 0 to ${first.far} do? With the way ${example.join(', ')} it closes a circle. So ${saved.length === 1 ? 'the critical tunnel on it has' : `the ${few(saved.length)} critical ones on it have`} a detour now.`, {}, { now: [0, first.far] }, { bad: red.filter((t) => !saved.some(([a, b]) => t.includes(a) && t.includes(b))), good: [[0, first.far]], pair: links })
        let best = null, most = -1
        for (const start of upTo(n)) {
          const { count, far } = start ? countFrom(n, near, critical, start) : first, better = count[far] > most
          if (better) { most = count[far]; best = [start, far] }
          yield draw(better ? ['walk', 'better'] : 'walk', `Walk from ${start} and count the critical tunnels. The highest number is ${count[far]}, at module ${far}. ${better ? (start ? 'That is the best so far.' : `Remember 0 and ${far}.`) : 'That is no better.'}`, { most }, { now: [start], good: better ? [far] : [], pair: better ? [] : [far] }, { notes: Object.fromEntries(count.map((c, i) => [i, String(c)])) })
        }
        const left = red.length - most
        yield draw('end', `The most critical tunnels lie between ${best[0]} and ${best[1]}: ${most}. ${most ? `A new tunnel there saves ${most === 1 ? 'it' : 'them all'}. ${left ? `${Few(left)} ${left === 1 ? 'stays' : 'stay'} critical.` : 'Nothing stays critical.'}` : 'There is nothing to save, so any pair will do.'}`, { most }, { good: best }, { bad: tunnels.filter((_, i) => deepWalk(n, [...tunnels, best]).critical[i]), good: [best] })
        return best
      },
      code: {
        python: `
def best_tunnel(modules, tunnels):
    near = [[] for _ in range(modules)]
    for number, (a, b) in enumerate(tunnels):
        near[a].append((b, number))
        near[b].append((a, number))

    def has_detour(start, goal, without):
        seen = [False] * modules
        seen[start] = True
        todo = [start]
        while todo and not seen[goal]:
            for other, number in near[todo.pop()]:
                if number != without and not seen[other]:
                    seen[other] = True
                    todo.append(other)
        return seen[goal]

    critical = [not has_detour(a, b, number) for number, (a, b) in enumerate(tunnels)]  #@ critical

    best = []
    most = -1
    for start in range(modules):
        count = [-1] * modules
        count[start] = 0
        far = start
        todo = [start]
        for module in todo:
            if count[module] >= count[far]:
                far = module
            for other, number in near[module]:
                if count[other] < 0:
                    count[other] = count[module] + critical[number]   #@ walk
                    todo.append(other)
        if count[far] > most:
            most = count[far]                  #@ better
            best = [start, far]                #@ better
    return best                                #@ end
`,
        js: `
function bestTunnel(modules, tunnels) {
  const near = Array.from({ length: modules }, () => []);
  tunnels.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });

  function hasDetour(start, goal, without) {
    const seen = Array(modules).fill(false), todo = [start];
    seen[start] = true;
    while (todo.length > 0 && !seen[goal]) {
      for (const [other, number] of near[todo.pop()]) {
        if (number === without || seen[other]) continue;
        seen[other] = true;
        todo.push(other);
      }
    }
    return seen[goal];
  }

  const critical = tunnels.map(([a, b], number) => !hasDetour(a, b, number));   //@ critical

  let best = [], most = -1;
  for (let start = 0; start < modules; start++) {
    const count = Array(modules).fill(-1), todo = [start];
    let far = start;
    count[start] = 0;
    for (const module of todo) {
      if (count[module] >= count[far]) far = module;
      for (const [other, number] of near[module]) {
        if (count[other] >= 0) continue;
        count[other] = count[module] + (critical[number] ? 1 : 0);   //@ walk
        todo.push(other);
      }
    }
    if (count[far] <= most) continue;
    most = count[far];                         //@ better
    best = [start, far];                       //@ better
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;

  static boolean hasDetour(int start, int goal, int without) {
    boolean[] seen = new boolean[near.size()];
    Deque<Integer> todo = new ArrayDeque<>();
    seen[start] = true;
    todo.push(start);
    while (!todo.isEmpty() && !seen[goal]) {
      for (int[] next : near.get(todo.pop())) {
        if (next[1] == without || seen[next[0]]) continue;
        seen[next[0]] = true;
        todo.push(next[0]);
      }
    }
    return seen[goal];
  }

  static int[] bestTunnel(int modules, int[][] tunnels) {
    near = new ArrayList<>();
    for (int i = 0; i < modules; i++) near.add(new ArrayList<>());
    for (int i = 0; i < tunnels.length; i++) {
      near.get(tunnels[i][0]).add(new int[]{tunnels[i][1], i});
      near.get(tunnels[i][1]).add(new int[]{tunnels[i][0], i});
    }

    boolean[] critical = new boolean[tunnels.length];
    for (int i = 0; i < tunnels.length; i++) {
      critical[i] = !hasDetour(tunnels[i][0], tunnels[i][1], i);   //@ critical
    }

    int[] best = {};
    int most = -1;
    for (int start = 0; start < modules; start++) {
      int[] count = new int[modules];
      Arrays.fill(count, -1);
      count[start] = 0;
      int far = start;
      Deque<Integer> todo = new ArrayDeque<>();
      todo.add(start);
      while (!todo.isEmpty()) {
        int module = todo.poll();
        if (count[module] >= count[far]) far = module;
        for (int[] next : near.get(module)) {
          if (count[next[0]] >= 0) continue;
          count[next[0]] = count[module] + (critical[next[1]] ? 1 : 0);   //@ walk
          todo.add(next[0]);
        }
      }
      if (count[far] <= most) continue;
      most = count[far];                       //@ better
      best = new int[]{start, far};            //@ better
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

using Near = vector<vector<pair<int, int>>>;

bool hasDetour(const Near& near, int start, int goal, int without) {
  vector<bool> seen(near.size(), false);
  vector<int> todo{start};
  seen[start] = true;
  while (!todo.empty() && !seen[goal]) {
    int module = todo.back();
    todo.pop_back();
    for (const auto& [other, number] : near[module]) {
      if (number == without || seen[other]) continue;
      seen[other] = true;
      todo.push_back(other);
    }
  }
  return seen[goal];
}

vector<int> bestTunnel(int modules, const vector<vector<int>>& tunnels) {
  Near near(modules);
  for (int i = 0; i < (int)tunnels.size(); i++) {
    near[tunnels[i][0]].push_back({tunnels[i][1], i});
    near[tunnels[i][1]].push_back({tunnels[i][0], i});
  }

  vector<bool> critical(tunnels.size());
  for (int i = 0; i < (int)tunnels.size(); i++) {
    critical[i] = !hasDetour(near, tunnels[i][0], tunnels[i][1], i);   //@ critical
  }

  vector<int> best;
  int most = -1;
  for (int start = 0; start < modules; start++) {
    vector<int> count(modules, -1), todo{start};
    count[start] = 0;
    int far = start;
    for (size_t k = 0; k < todo.size(); k++) {
      int module = todo[k];
      if (count[module] >= count[far]) far = module;
      for (const auto& [other, number] : near[module]) {
        if (count[other] >= 0) continue;
        count[other] = count[module] + (critical[number] ? 1 : 0);   //@ walk
        todo.push_back(other);
      }
    }
    if (count[far] <= most) continue;
    most = count[far];                         //@ better
    best = {start, far};                       //@ better
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'two-walks-are-enough',
      name: 'Two walks are enough',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'One deep walk finds the critical tunnels, two more walks find the pair. With 5,000 modules these are three walks and not 15,000.',
      idea: [
        'In the way before, the highest number was at 3 or at 6, **wherever** you began, and these are the ends of the best way. It is always at an end of a best way. So count from 0, go to the highest number, and count once more from there. In the code `farthest` does such a walk.',
        'One walk finds the critical tunnels, too. Go on from each module as deep as you can. `order` keeps who came when, `place` the number of each in this order. `before` is the module you came from, `over` the tunnel you took. A tunnel left over leads back to a module further up on your way: a detour for all tunnels in between.',
        'So note +1 in `detours` at its lower end and −1 at the upper one, where the detour ends. Then take the modules backwards and add each number to that of the module you came from. The +1 climbs until the −1 ends it. Where it is 0, the tunnel to this module is critical.',
      ],
      right: 'A tunnel left over never leads sideways: before you turn back at a module, you have found all it leads to. Now the two walks. Say most critical tunnels lie between P and Q. Coming from 0 you meet the way between them at a module T. The first walk ends at A, with the highest number of all. So from T it is at least as far to A as to P or Q, counted in critical tunnels. The way from T to A can run along one of the two arms at most, say the one to P. Then from A over T to Q there are at least as many as from P to Q. So A is an end of a best way.',
      use: 'For large stations. The trick with two walks finds the longest way in every tree.',
      views: { net: { type: 'graph', label: 'red: critical, green: new' } },
      *steps({ modules: n, tunnels }) {
        const pos = spaceOf(n, tunnels), { near, order, before, over, rest, start, detours, critical } = deepWalk(n, tunnels), red = tunnels.filter((_, i) => critical[i]), tree = tunnels.filter((_, i) => order.some((x) => over[x] === i))
        const draw = (at, say, vars, tone, paths, notes, fresh = []) => ({ at, say, vars, net: { nodes: upTo(n), pos, edges: [...tunnels, ...fresh], tone, paths: { ...paths, good: fresh }, notes } })
        const signed = (xs) => Object.fromEntries(xs.map((x, i) => [i, x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0']))
        yield draw('deep', `Go from 0 as deep as you can, and back only when there is nothing new. You find ${order.join(', ')}. ${rest.length ? `The tunnels you took are blue, ${few(rest.length)} ${rest.length === 1 ? 'is' : 'are'} left over.` : 'You need every tunnel for that.'}`, {}, { now: [0] }, { pair: tree })
        const noted = Array(n).fill(0)
        for (const [low, up] of rest) {
          noted[low]++
          noted[up]--
          const between = []
          for (let x = low; x !== up; x = before[x]) between.push([before[x], x])
          yield draw('left', `${line([low, up])} was left over. It is a detour for the ${between.length === 1 ? 'tunnel' : `${few(between.length)} tunnels`} you took from ${up} down to ${low}. Note +1 at the lower end ${low} and −1 at the upper end ${up}.`, {}, { now: [low, up] }, { pair: tree.filter((t) => !between.some(([a, b]) => t.includes(a) && t.includes(b))), kept: between, now: tunnels.filter((t) => t.includes(low) && t.includes(up)) }, signed(noted))
        }
        yield draw('sum', `${rest.length ? `Backwards, ${order.at(-1)} first, hand each number on to the module before. Each +1 climbs until its −1 ends it. ${red.length ? 'Where 0 is left, the tunnel by which you came is critical: red.' : '0 is left nowhere, so nothing is critical.'}` : 'No tunnel is left over, so there is no detour anywhere. All are critical: red.'}`, {}, { gone: [0] }, { bad: red }, Object.fromEntries(detours.map((d, i) => [i, i ? String(d) : 'start'])))
        const parts = upTo(n).map((x) => { const p = [x]; for (const y of p) for (const [z, i] of near[y]) if (!critical[i] && !p.includes(z)) p.push(z); return p }), safe = parts.find((p) => p.length > 1)
        const one = countFrom(n, near, critical, 0), numbers = ({ count }) => Object.fromEntries(count.map((c, i) => [i, String(c)]))
        yield draw('walk', `Now count the critical tunnels on the way from 0. ${!red.length ? 'All numbers are 0, for there is none.' : safe ? `${list([...safe].sort((a, b) => a - b))} have the same number, for between them nothing is critical.` : 'Here every step counts, for all tunnels are critical.'}`, {}, { now: [0], kept: red.length ? safe ?? [] : [] }, { bad: red }, numbers(one))
        yield draw('far', red.length ? `The highest number is ${one.count[one.far]}, at module ${one.far}. That is one end of the new tunnel.` : `Then every pair is equally good. Take the last module of the walk, ${one.far}, as one end of the new tunnel.`, { a: one.far }, { now: [0], good: [one.far] }, { bad: red }, numbers(one))
        const two = countFrom(n, near, critical, one.far)
        yield draw('far', `Count again, from ${one.far}. ${red.length ? `The highest number is ${two.count[two.far]} now, at module ${two.far}.` : `The last module of this walk is ${two.far}.`} That is the other end.`, { a: one.far, b: two.far }, { now: [one.far], good: [two.far] }, { bad: red }, numbers(two))
        const pair = [one.far, two.far], most = two.count[two.far], left = tunnels.filter((_, i) => deepWalk(n, [...tunnels, pair]).critical[i])
        yield draw('end', `Build the tunnel ${line(pair)}. ${most ? `It closes a circle, and the ${most === 1 ? 'critical tunnel on it has' : `${few(most)} critical ones on it have`} a detour now. ${left.length ? `Left ${left.length === 1 ? 'is' : 'are'} ${left.length > 4 ? few(left.length) : list(left.map(line))}.` : 'None is left.'}` : 'Nothing was critical before, and nothing is now.'}`, { a: pair[0], b: pair[1] }, { good: pair }, { bad: left }, undefined, [pair])
        return pair
      },
      code: {
        python: `
def best_tunnel(modules, tunnels):
    near = [[] for _ in range(modules)]
    for number, (a, b) in enumerate(tunnels):
        near[a].append((b, number))
        near[b].append((a, number))

    order = []
    place = [-1] * modules
    before = [-1] * modules
    over = [-1] * modules
    stack = [(0, -1, -1)]
    while stack:
        module, came_from, number = stack.pop()
        if place[module] >= 0:
            continue
        place[module] = len(order)
        order.append(module)                   #@ deep
        before[module] = came_from
        over[module] = number
        for other, way in near[module]:
            if place[other] < 0:
                stack.append((other, module, way))

    detours = [0] * modules
    for number, (a, b) in enumerate(tunnels):
        if over[a] == number or over[b] == number:
            continue
        upper, lower = (a, b) if place[a] < place[b] else (b, a)
        detours[lower] += 1                    #@ left
        detours[upper] -= 1                    #@ left

    critical = [False] * len(tunnels)
    for module in reversed(order[1:]):
        if detours[module] == 0:
            critical[over[module]] = True
        detours[before[module]] += detours[module]   #@ sum

    def farthest(start):
        count = [-1] * modules
        count[start] = 0
        far = start
        todo = [start]
        for module in todo:
            if count[module] >= count[far]:
                far = module                   #@ far
            for other, number in near[module]:
                if count[other] < 0:
                    count[other] = count[module] + critical[number]   #@ walk
                    todo.append(other)
        return far

    a = farthest(0)
    b = farthest(a)
    return [a, b]                              #@ end
`,
        js: `
function bestTunnel(modules, tunnels) {
  const near = Array.from({ length: modules }, () => []);
  tunnels.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });

  const order = [], place = Array(modules).fill(-1);
  const before = Array(modules).fill(-1), over = Array(modules).fill(-1);
  const stack = [[0, -1, -1]];
  while (stack.length > 0) {
    const [module, cameFrom, number] = stack.pop();
    if (place[module] >= 0) continue;
    place[module] = order.length;
    order.push(module);                        //@ deep
    before[module] = cameFrom;
    over[module] = number;
    for (const [other, way] of near[module]) {
      if (place[other] < 0) stack.push([other, module, way]);
    }
  }

  const detours = Array(modules).fill(0);
  tunnels.forEach(([a, b], number) => {
    if (over[a] === number || over[b] === number) return;
    const [upper, lower] = place[a] < place[b] ? [a, b] : [b, a];
    detours[lower]++;                          //@ left
    detours[upper]--;                          //@ left
  });

  const critical = Array(tunnels.length).fill(false);
  for (let i = modules - 1; i > 0; i--) {
    const module = order[i];
    if (detours[module] === 0) critical[over[module]] = true;
    detours[before[module]] += detours[module];   //@ sum
  }

  function farthest(start) {
    const count = Array(modules).fill(-1), todo = [start];
    let far = start;
    count[start] = 0;
    for (const module of todo) {
      if (count[module] >= count[far]) far = module;   //@ far
      for (const [other, number] of near[module]) {
        if (count[other] >= 0) continue;
        count[other] = count[module] + (critical[number] ? 1 : 0);   //@ walk
        todo.push(other);
      }
    }
    return far;
  }

  const a = farthest(0), b = farthest(a);
  return [a, b];                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int farthest(int start, List<List<int[]>> near, boolean[] critical) {
    int[] count = new int[near.size()];
    Arrays.fill(count, -1);
    count[start] = 0;
    int far = start;
    Deque<Integer> todo = new ArrayDeque<>();
    todo.add(start);
    while (!todo.isEmpty()) {
      int module = todo.poll();
      if (count[module] >= count[far]) far = module;   //@ far
      for (int[] next : near.get(module)) {
        if (count[next[0]] >= 0) continue;
        count[next[0]] = count[module] + (critical[next[1]] ? 1 : 0);   //@ walk
        todo.add(next[0]);
      }
    }
    return far;
  }

  static int[] bestTunnel(int modules, int[][] tunnels) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < modules; i++) near.add(new ArrayList<>());
    for (int i = 0; i < tunnels.length; i++) {
      near.get(tunnels[i][0]).add(new int[]{tunnels[i][1], i});
      near.get(tunnels[i][1]).add(new int[]{tunnels[i][0], i});
    }

    int[] order = new int[modules], place = new int[modules];
    int[] before = new int[modules], over = new int[modules];
    Arrays.fill(place, -1);
    int found = 0;
    Deque<int[]> stack = new ArrayDeque<>();
    stack.push(new int[]{0, -1, -1});
    while (!stack.isEmpty()) {
      int[] step = stack.pop();
      int module = step[0];
      if (place[module] >= 0) continue;
      place[module] = found;
      order[found++] = module;                 //@ deep
      before[module] = step[1];
      over[module] = step[2];
      for (int[] next : near.get(module)) {
        if (place[next[0]] < 0) stack.push(new int[]{next[0], module, next[1]});
      }
    }

    int[] detours = new int[modules];
    for (int i = 0; i < tunnels.length; i++) {
      int a = tunnels[i][0], b = tunnels[i][1];
      if (over[a] == i || over[b] == i) continue;
      detours[place[a] < place[b] ? b : a]++;  //@ left
      detours[place[a] < place[b] ? a : b]--;  //@ left
    }

    boolean[] critical = new boolean[tunnels.length];
    for (int i = modules - 1; i > 0; i--) {
      int module = order[i];
      if (detours[module] == 0) critical[over[module]] = true;
      detours[before[module]] += detours[module];   //@ sum
    }

    int a = farthest(0, near, critical);
    int b = farthest(a, near, critical);
    return new int[]{a, b};                    //@ end
  }
}
`,
        cpp: `
#include <array>
#include <utility>
#include <vector>
using namespace std;

using Near = vector<vector<pair<int, int>>>;

int farthest(int start, const Near& near, const vector<bool>& critical) {
  vector<int> count(near.size(), -1), todo{start};
  count[start] = 0;
  int far = start;
  for (size_t k = 0; k < todo.size(); k++) {
    int module = todo[k];
    if (count[module] >= count[far]) far = module;   //@ far
    for (const auto& [other, number] : near[module]) {
      if (count[other] >= 0) continue;
      count[other] = count[module] + (critical[number] ? 1 : 0);   //@ walk
      todo.push_back(other);
    }
  }
  return far;
}

vector<int> bestTunnel(int modules, const vector<vector<int>>& tunnels) {
  int m = tunnels.size();
  Near near(modules);
  for (int i = 0; i < m; i++) {
    near[tunnels[i][0]].push_back({tunnels[i][1], i});
    near[tunnels[i][1]].push_back({tunnels[i][0], i});
  }

  vector<int> order, place(modules, -1), before(modules, -1), over(modules, -1);
  vector<array<int, 3>> stack{{0, -1, -1}};
  while (!stack.empty()) {
    auto [module, cameFrom, number] = stack.back();
    stack.pop_back();
    if (place[module] >= 0) continue;
    place[module] = order.size();
    order.push_back(module);                   //@ deep
    before[module] = cameFrom;
    over[module] = number;
    for (const auto& [other, way] : near[module]) {
      if (place[other] < 0) stack.push_back({other, module, way});
    }
  }

  vector<int> detours(modules, 0);
  for (int i = 0; i < m; i++) {
    int a = tunnels[i][0], b = tunnels[i][1];
    if (over[a] == i || over[b] == i) continue;
    detours[place[a] < place[b] ? b : a]++;    //@ left
    detours[place[a] < place[b] ? a : b]--;    //@ left
  }

  vector<bool> critical(m, false);
  for (int i = modules - 1; i > 0; i--) {
    int module = order[i];
    if (detours[module] == 0) critical[over[module]] = true;
    detours[before[module]] += detours[module];   //@ sum
  }

  int a = farthest(0, near, critical);
  int b = farthest(a, near, critical);
  return {a, b};                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins the two modules that are the most tunnels apart',
      js: `
function bestTunnel(modules, tunnels) {
  const near = Array.from({ length: modules }, () => []);
  for (const [a, b] of tunnels) { near[a].push(b); near[b].push(a); }
  let best = [0, 1], most = 0;
  for (let start = 0; start < modules; start++) {
    const far = Array(modules).fill(-1), todo = [start];
    far[start] = 0;
    for (const x of todo) for (const y of near[x]) if (far[y] < 0) { far[y] = far[x] + 1; todo.push(y); }
    for (const x of todo) if (far[x] > most) { most = far[x]; best = [start, x]; }
  }
  return best;
}
`,
    },
    {
      name: 'Walks only once and builds from module 0',
      js: `
function bestTunnel(modules, tunnels) {
  const near = Array.from({ length: modules }, () => []);
  tunnels.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const critical = tunnels.map(([a, b], i) => {
    const seen = new Set([a]);
    for (const x of seen) for (const [y, j] of near[x]) if (j !== i) seen.add(y);
    return !seen.has(b);
  });
  const count = Array(modules).fill(-1), todo = [0];
  let far = 0;
  count[0] = 0;
  for (const x of todo) {
    if (count[x] >= count[far]) far = x;
    for (const [y, i] of near[x]) if (count[y] < 0) { count[y] = count[x] + (critical[i] ? 1 : 0); todo.push(y); }
  }
  return [0, far];
}
`,
    },
    {
      name: 'Joins two modules with a single tunnel each',
      js: `
function bestTunnel(modules, tunnels) {
  const many = Array(modules).fill(0);
  for (const [a, b] of tunnels) { many[a]++; many[b]++; }
  const ends = [...many.keys()].filter((x) => many[x] === 1);
  if (ends.length === 0) return [0, 1];
  if (ends.length === 1) return [ends[0], ends[0] === 0 ? 1 : 0];
  return [ends[0], ends[1]];
}
`,
    },
    {
      name: 'Stays where it is if nothing is critical',
      js: `
function bestTunnel(modules, tunnels) {
  const near = Array.from({ length: modules }, () => []);
  tunnels.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const critical = tunnels.map(([a, b], i) => {
    const seen = new Set([a]);
    for (const x of seen) for (const [y, j] of near[x]) if (j !== i) seen.add(y);
    return !seen.has(b);
  });
  function farthest(start) {
    const count = Array(modules).fill(-1), todo = [start];
    let far = start;
    count[start] = 0;
    for (const x of todo) {
      if (count[x] > count[far]) far = x;
      for (const [y, i] of near[x]) if (count[y] < 0) { count[y] = count[x] + (critical[i] ? 1 : 0); todo.push(y); }
    }
    return far;
  }
  const a = farthest(0);
  return [a, farthest(a)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting all tunnels, not only the critical ones', text: 'Then 7 and 3 seem to be the best pair, for they are five tunnels apart. But three of these lie on the circle and have a detour already. Between 7 and 8 there are only four tunnels, and three are critical.', wrong: 'Joins the two modules that are the most tunnels apart', shows: { modules: 9, tunnels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [8, 1]] } },
    { title: 'Leaving out the second walk', text: 'Module 0 is only a place to begin. It may well lie in the middle of the best way, as here. The first walk finds one end, and only the walk from there finds the other.', wrong: 'Walks only once and builds from module 0', shows: { modules: 3, tunnels: [[0, 1], [0, 2]] } },
    { title: 'Joining any two dead ends', text: 'A module with a single tunnel is a good end for the new one. But which two of them you join makes a difference. Between 0 and 1 there are two critical tunnels, between 0 and 4 there are three.', wrong: 'Joins two modules with a single tunnel each', shows: { modules: 5, tunnels: [[0, 2], [1, 2], [2, 3], [3, 4]] } },
    { title: 'Returning the same module twice', text: 'If nothing is critical, all numbers are 0 and none is higher than that of the start. So take a module also if its number is only as high as the best so far. Then the last one of the walk is taken, never the first.', wrong: 'Stays where it is if nothing is critical', shows: { modules: 3, tunnels: [[0, 1], [1, 2], [2, 0]] } },
  ],
  questions: [
    { q: 'Can the new tunnel make another one critical?', a: 'No. Each detour there was is still there. A new tunnel can only add detours.' },
    { q: 'Why does it not matter where the first walk begins?', a: 'Take every part without critical tunnels as one point. What is left has no circle, it is a tree. From any point of a tree the farthest one is an end of a longest way. If you begin in the middle, you only get to the end sooner.' },
    { q: 'How many new tunnels until nothing is critical any more?', a: 'Count the parts that hang on a single critical tunnel. Each of them needs a new one, and a new one has two ends. So it is half of that number, rounded up. In the first example 1, 3 and 6 are such parts, so two tunnels are needed.' },
    { q: 'Do I have to put the safe parts together to points?', a: 'No. Within such a part no tunnel is counted, so all its modules get the same number. For the counting it is a point already.' },
  ],
  related: ['links-that-hold-the-network-together', 'longest-way-in-a-tree-with-lengths', 'fewest-arrows-until-all-are-connected'],
}
