const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const pathsText = (k) => (k === 1 ? '1 path' : `${k} paths`)
// The park of the first sample: a straight way along the top, and two loops that hang below it
const SPOTS = { '[[4,6],[6,2],[2,4],[2,5],[5,0],[0,2],[3,0],[0,4],[4,1]]': [[1.1, 0.4], [3.8, 0], [1.9, 1.35], [0, 0], [2.7, 0.4], [0.8, 2.3], [3, 2.3]] }
const spotsOf = (paths) => SPOTS[JSON.stringify(paths)]
const linksOf = (n, paths) => { const near = upTo(n).map(() => []); paths.forEach(([a, b], id) => { near[a].push([b, id]); near[b].push([a, id]) }); return near }
// Is this list of places a route over every path, each exactly once?
function isRoute(got, paths, n) {
  if (got.length !== paths.length + 1) return false
  const left = new Set(paths.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b)))
  return got.slice(1).every((b, i) => left.delete(Math.min(got[i], b) * n + Math.max(got[i], b)))
}
// The park with the walked paths numbered in their order
function painter(n, paths) {
  const nodes = upTo(n), pos = spotsOf(paths), idOf = new Map(paths.flatMap(([a, b], id) => [[`${a},${b}`, id], [`${b},${a}`, id]]))
  return (tone = {}, walks = {}, notes) => {
    const number = new Map(), lines = {}
    for (const [colour, way] of Object.entries(walks)) {
      lines[colour] = way.slice(1).map((b, i) => paths[idOf.get(`${way[i]},${b}`)])
      if (colour === 'good' || !walks.good) way.slice(1).forEach((b, i) => number.set(idOf.get(`${way[i]},${b}`), i + 1))
    }
    return { nodes, pos, tone, paths: lines, edges: paths.map(([a, b], id) => (number.has(id) ? [a, b, number.get(id)] : [a, b])), ...(notes ? { notes } : {}) }
  }
}

export default {
  rank: 321,
  title: 'Walk over every link exactly once',
  known: ['Eulerian path', 'Hierholzer’s algorithm'],
  also: ['Euler trail', 'Fleury’s algorithm', 'Euler tour of a graph'],
  level: 'medium',
  tags: ['graph', 'depth-first search', 'stack', 'backtracking'],
  topics: ['graph-traversal', 'stacks', 'graphs'],
  about: 'A ranger wants to check every path of a park without walking any of them twice. Find such a route, or say that there is none.',

  task: [
    'A nature park has `n` places, numbered from 0 to `n - 1`, and `paths` between them. A path `[a, b]` can be walked from `a` to `b` or from `b` to `a`. Between two places there is one path at most.',
    'The ranger wants to check all paths and walk along each of them **exactly once**. She may begin at any place, pass a place as often as she likes, and end somewhere else.',
    'Return the places of such a route in the order in which she comes to them. If there are several routes, any of them will do. If there is none, return an empty list.',
  ],
  call: {
    name: 'rangerRoute',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 10000, most: 7 },
      paths: { type: 'int[][]', label: 'Paths (between, and)', min: 0, max: 9999, least: 1, upTo: 20000, most: 10 },
    },
    gives: 'int[]',
    valid({ n, paths }) {
      if (paths.some((p) => p.length !== 2)) return 'Each path needs two places, such as [0, 3].'
      if (paths.some(([a, b]) => a === b)) return 'A path has to join two different places.'
      const far = paths.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      if (new Set(paths.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < paths.length) return 'Between two places there may be only one path.'
    },
  },
  same: (got, want, { n, paths }) => Array.isArray(got) && (want.length ? isRoute(got, paths, n) : got.length === 0),
  examples: [
    { in: { n: 7, paths: [[4, 6], [6, 2], [2, 4], [2, 5], [5, 0], [0, 2], [3, 0], [0, 4], [4, 1]] }, out: [3, 0, 2, 4, 6, 2, 5, 0, 4, 1], why: 'Nine paths, each walked once, so there are ten places in the list. The route has to begin at 3 and end at 1, or the other way round.' },
    { in: { n: 4, paths: [[0, 1], [2, 0], [3, 0]] }, out: [], why: 'Three paths end at places from where nothing leads on. Only two of them can be the beginning and the end.' },
    { in: { n: 5, paths: [[1, 2], [2, 4], [4, 1]] }, out: [1, 2, 4, 1], why: 'A round trip. Places 0 and 3 have no path, so nobody has to go there.' },
  ],
  limits: [
    { is: '2 to 10,000 places, 1 to 20,000 paths', so: 'Trying out routes is hopeless: already 20 paths can be walked in millions of orders.' },
    { is: 'The paths need not all hang together', met: ({ n, paths }) => paths.length > 1 && paths.length < n / 2 + 1 },
  ],
  hints: [
    'Think of one place in the middle of the route. Each time she passes it she uses two paths, one to come and one to go. What does that say about the number of paths at this place?',
    'Begin at the right place and walk on without any plan until you are stuck. Where can that happen, and where not?',
    'When you are stuck and paths are left over, some place on your route still has unused ones. What happens if you walk from there until you are stuck again?',
  ],
  asks: {
    views: { park: { type: 'graph', label: 'places and paths, numbers: order of walking' }, route: { type: 'row', label: 'the route', index: false } },
    *steps({ n, paths }) {
      const paint = painter(n, paths), near = linksOf(n, paths)
      const full = [3, 0, 2, 4, 6, 2, 5, 0, 4, 1]
      const draw = (say, tone, walks, route = [], notes) => ({ say, park: paint(tone, walks, notes), route: { cells: route } })
      yield draw('A park with seven places and nine paths between them.')
      yield draw('Wanted is a route over all nine paths that uses none of them twice. Places may be passed several times.')
      yield draw('3, 0, 4, 1 is no good: from 1 no path leads on, and six paths are left over.', { bad: [1] }, { now: [3, 0, 4, 1] }, [3, 0, 4, 1])
      yield draw('Who passes a place uses two of its paths, one to come and one to go. So with an odd number of paths, a place has to be the beginning or the end.', { now: [3, 1] }, {}, [], near.map((x) => x.length))
      yield draw('Only 3 and 1 have an odd number of paths. So the route leads from one of them to the other.', { now: [3, 1] }, {}, [], near.map((x) => x.length))
      yield draw('This route works. The numbers at the paths say in which order they are walked, and each has exactly one.', { good: full }, { good: full }, full)
      yield draw('The answer is the list of places. It has one entry more than there are paths. The same list backwards is right as well.', { good: full }, { good: full }, full)
    },
  },
  hidden: [
    { name: 'A single path', in: { n: 2, paths: [[1, 0]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two loops that touch', in: { n: 5, paths: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two loops far apart', in: { n: 6, paths: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] }, breaks: 'Code that counts the odd places but not whether all paths were reached.', catches: ['Counts the odd places but not whether all paths were reached'] },
    { name: 'The odd places come late', in: { n: 5, paths: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 1]] }, breaks: 'Code that always begins at the first place.', catches: ['Always begins at the first place'] },
    { name: 'Four odd places', in: { n: 4, paths: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Everybody with everybody', in: { n: 5, paths: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A loop behind a loop', in: { n: 7, paths: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2], [4, 5], [5, 6], [6, 4]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Try it out and go back when stuck” runs out of time here.', catches: ['try-and-go-back', 'Walks once until stuck and gives up if something is left', 'Writes the places down when it comes to them'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try it out and go back when stuck” runs out of memory here in Python.', catches: ['try-and-go-back: python', 'Walks once until stuck and gives up if something is left', 'Writes the places down when it comes to them'] },
  ],
  random(r, n) {
    if (n > 5) {
      // Everybody is joined with the next one and the one after, so every place has four paths. Sometimes one is missing
      const mix = r.shuffle(upTo(n)), paths = upTo(n).flatMap((i) => [[mix[i], mix[(i + 1) % n]], [mix[(i + 2) % n], mix[i]]])
      return { n, paths: r.shuffle(paths).slice(n < 1000 && r.chance(0.4) ? 1 : 0) }
    }
    // A random walk that never uses a path twice, now and then with one path more
    const size = r.int(3, 6), used = new Map(), key = (a, b) => Math.min(a, b) * size + Math.max(a, b)
    let at = r.int(0, size - 1)
    for (let left = r.int(2, 7); left > 0; left--) {
      const next = upTo(size).filter((x) => x !== at && !used.has(key(at, x)))
      if (!next.length) break
      const to = r.pick(next)
      used.set(key(at, to), r.chance(0.5) ? [at, to] : [to, at])
      at = to
    }
    if (r.chance(0.35)) { const a = r.int(0, size - 2), b = r.int(a + 1, size - 1); if (!used.has(key(a, b))) used.set(key(a, b), [a, b]) }
    return { n: size, paths: r.shuffle([...used.values()]) }
  },
  // A large ring, and a small loop at each of its places. The ring is walked first
  worst(n) {
    const k = Math.max(3, Math.floor(n / 3)), paths = []
    for (let i = 0; i < k; i++) paths.push([i, k + 2 * i], [k + 2 * i, k + 2 * i + 1], [k + 2 * i + 1, i])
    for (let i = 0; i < k; i++) paths.push([i, (i + 1) % k])
    return { n: Math.max(n, 3 * k), paths }
  },

  approaches: [
    {
      id: 'try-and-go-back',
      name: 'Try it out and go back when stuck',
      time: 'O(m!)', space: 'O(n + m)',
      cost: 'In the worst case the m paths are tried in every order that can be walked. With 20 paths this can already take minutes, and each further path makes it several times longer.',
      idea: [
        'Walk on over any path that was not used yet. If you are stuck before all paths are used, go back one step, set the last path free again, and try another one.',
        'If nothing works from this place, begin at the next one. If no place works, there is no route.',
      ],
      right: 'Every order in which the paths can be walked is tried, so a route is found if there is one. And only a walk with all m paths is accepted.',
      use: 'For figures with up to about ten paths. For anything larger you need the idea with the odd places.',
      views: { park: { type: 'graph', label: 'the walk so far, numbered' }, route: { type: 'stack', label: 'the walk so far' } },
      *steps({ n, paths }) {
        const near = linksOf(n, paths), used = Array(paths.length).fill(false), route = [], paint = painter(n, paths)
        const draw = (at, say, tone, walks = { pair: [...route] }) => ({ at, say, park: paint(tone, walks), route: { cells: route } })
        let ends = 0
        const SHOW = 4
        yield draw('begin', `Wanted is a route over all ${pathsText(paths.length)}, each used once. Try the places one after the other as a beginning, and walk on as long as it works.`, {})
        const go = function* (place) {
          route.push(place)
          if (route.length === paths.length + 1) return true
          let on = false
          for (const [other, id] of near[place]) {
            if (used[id]) continue
            on = true
            used[id] = true
            if (yield* go(other)) return true
            used[id] = false
          }
          if (!on && route.length > 1 && ++ends <= SHOW) {
            const left = paths.length - route.length + 1
            yield draw(['go', 'back'], `${ends === 1 ? `Begin at ${route[0]} and always take` : 'Go back to the last place with a choice, and take'} the next free path: ${route.join(', ')}. Stuck at ${place}, with ${pathsText(left)} left over.`, { bad: [place] })
          }
          route.pop()
          return false
        }
        for (const start of upTo(n)) {
          ends = 0
          if (yield* go(start)) {
            yield draw('done', `${ends > SHOW ? `After ${ends} dead ends from ${start} it works` : `From ${start} it works`}: ${route.length < 12 ? route.join(', ') : 'this walk'} uses all ${pathsText(paths.length)}. That is the answer.`, { good: route }, { good: route })
            return route
          }
          yield draw('back', ends ? `Whichever way you go, every walk from ${start} ends too early${ends > 1 ? `: ${ends} dead ends in all` : ''}. Try the next place.` : `No path begins at ${start}.`, { gone: [start] })
        }
        yield draw('none', 'No place works as a beginning, whatever order the paths are walked in. The answer is the empty list.', {})
        return []
      },
      code: {
        python: `
def ranger_route(n, paths):
    near = [[] for _ in range(n)]
    for number, (a, b) in enumerate(paths):
        near[a].append((b, number))
        near[b].append((a, number))
    used = [False] * len(paths)
    route = []

    def go(place):
        route.append(place)
        if len(route) == len(paths) + 1:       #@ done
            return True                        #@ done
        for other, number in near[place]:      #@ go
            if not used[number]:               #@ back
                used[number] = True            #@ go
                if go(other):
                    return True
                used[number] = False           #@ back
        route.pop()                            #@ back
        return False

    for start in range(n):                     #@ begin
        if go(start):                          #@ begin
            return route
    return []                                  #@ none
`,
        js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []);
  paths.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });
  const used = Array(paths.length).fill(false);
  const route = [];

  function go(place) {
    route.push(place);
    if (route.length === paths.length + 1) return true;   //@ done
    for (const [other, number] of near[place]) {   //@ go
      if (used[number]) continue;
      used[number] = true;                     //@ go
      if (go(other)) return true;
      used[number] = false;                    //@ back
    }
    route.pop();                               //@ back
    return false;
  }

  for (let start = 0; start < n; start++) {    //@ begin
    if (go(start)) return route;               //@ begin
  }
  return [];                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] used;
  static List<Integer> route;

  static boolean go(int place) {
    route.add(place);
    if (route.size() == used.length + 1) return true;   //@ done
    for (int[] path : near.get(place)) {       //@ go
      if (used[path[1]]) continue;
      used[path[1]] = true;                    //@ go
      if (go(path[0])) return true;
      used[path[1]] = false;                   //@ back
    }
    route.remove(route.size() - 1);            //@ back
    return false;
  }

  static int[] rangerRoute(int n, int[][] paths) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int i = 0; i < paths.length; i++) {
      near.get(paths[i][0]).add(new int[] {paths[i][1], i});
      near.get(paths[i][1]).add(new int[] {paths[i][0], i});
    }
    used = new boolean[paths.length];
    route = new ArrayList<>();

    for (int start = 0; start < n; start++) {  //@ begin
      if (go(start)) return route.stream().mapToInt(i -> i).toArray();   //@ begin
    }
    return new int[0];                         //@ none
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Park {
  vector<vector<pair<int, int>>> near;
  vector<bool> used;
  vector<int> route;

  bool go(int place) {
    route.push_back(place);
    if (route.size() == used.size() + 1) return true;   //@ done
    for (auto [other, number] : near[place]) { //@ go
      if (used[number]) continue;
      used[number] = true;                     //@ go
      if (go(other)) return true;
      used[number] = false;                    //@ back
    }
    route.pop_back();                          //@ back
    return false;
  }
};

vector<int> rangerRoute(int n, const vector<vector<int>>& paths) {
  Park park;
  park.near.resize(n);
  park.used.assign(paths.size(), false);
  for (int i = 0; i < (int)paths.size(); i++) {
    park.near[paths[i][0]].push_back({paths[i][1], i});
    park.near[paths[i][1]].push_back({paths[i][0], i});
  }

  for (int start = 0; start < n; start++) {    //@ begin
    if (park.go(start)) return park.route;     //@ begin
  }
  return {};                                   //@ none
}
`,
      },
    },
    {
      id: 'put-loops-into-the-route',
      name: 'Walk until stuck, then put in the missing loops',
      time: 'O(n + m²)', space: 'O(n + m)',
      cost: 'Walking uses each of the m paths once. But putting a loop into the list moves everything behind it, up to m entries, and there can be about m / 3 loops.',
      idea: [
        'First count the paths at each place. With more than two odd places there is no route. Otherwise begin at an odd place, or anywhere if there is none.',
        'Now walk on without any plan until you are stuck. This can only happen at the end of a possible route, because at every other place there is always a second path for the one you came on.',
        'Perhaps some paths are left over. Then go along the route and look for a place that still has unused ones. Walk from there until you are stuck: this time you come back to the same place. Put this loop into the route right there, and go on looking.',
      ],
      right: 'After the first walk every place has an even number of unused paths, so a walk from any place can only get stuck where it began. A loop that begins and ends at the same place can be put into the route there without tearing it apart. In the end no place on the route has unused paths. If some are left all the same, they do not hang together with the route, and there is no answer.',
      use: 'For understanding, and on paper. With a linked list instead of a plain one the loops can be put in without moving anything.',
      views: { park: { type: 'graph', label: 'the route so far, numbered, and the newest walk' }, route: { type: 'row', label: 'the route so far', index: false } },
      *steps({ n, paths }) {
        const near = linksOf(n, paths), used = Array(paths.length).fill(false), paint = painter(n, paths), odd = upTo(n).filter((x) => near[x].length % 2)
        const counts = near.map((x) => x.length)
        const draw = (at, say, tone, walks, route = [], marks = {}, notes) => ({ at, say, park: paint(tone, walks, notes), route: { cells: route, tone: marks } })
        yield draw(odd.length > 2 ? ['odd', 'none'] : 'odd', `Wanted is a route over all ${pathsText(paths.length)}, each used once. Count the paths at every place: ${odd.length ? `odd ${odd.length === 1 ? 'is' : 'are'} ${list(odd)}` : 'all numbers are even'}.${odd.length > 2 ? ' That is more than two, so there is no route.' : ''}`, { now: odd }, {}, [], {}, counts)
        if (odd.length > 2) return []
        const walk = (place) => {
          const way = [place]
          for (;;) {
            while (near[place].length && used[near[place].at(-1)[1]]) near[place].pop()
            if (!near[place].length) return way
            const [other, id] = near[place].pop()
            used[id] = true
            way.push(place = other)
          }
        }
        const start = odd.length ? odd[0] : paths[0][0]
        let route = walk(start)
        const left = () => used.filter((u) => !u).length
        yield draw('first', `${odd.length ? `Begin at ${start}, because the route has to begin at an odd place` : `Begin at ${start}, any place will do`}. Walk on until stuck: ${route.join(', ')}. ${left() ? `${pathsText(left())} ${left() === 1 ? 'is' : 'are'} left over.` : 'Nothing is left over.'}`, { now: [route.at(-1)] }, { pair: route }, route)
        for (let i = 0; i < route.length; i++) {
          const loop = walk(route[i])
          if (loop.length === 1) continue
          yield draw('loop', `${route[i]} still has unused paths. Walk from there until stuck: ${loop.join(', ')}. You are back at ${route[i]}, because everywhere else a path leads on.`, { now: loop }, { good: route, now: loop }, route, { now: [i] })
          route = [...route.slice(0, i), ...loop, ...route.slice(i + 1)]
          yield draw('put', `Put this loop into the route in place of ${loop[0]}. ${left() ? `Now ${pathsText(paths.length - left())} are used, and ${left()} ${left() === 1 ? 'is' : 'are'} missing.` : 'Now all paths are used.'}`, { pair: loop }, { pair: route }, route, { now: upTo(loop.length).map((k) => i + k) })
        }
        const all = route.length === paths.length + 1
        yield draw('end', all ? 'No place on the route has an unused path, and none is missing. This route is the answer.' : `No place on the route has an unused path, but ${pathsText(left())} ${left() === 1 ? 'was' : 'were'} never reached. So there is no route.`, all ? { good: route } : {}, all ? { good: route } : { pair: route }, route, all ? { good: upTo(route.length) } : {})
        return all ? route : []
      },
      code: {
        python: `
def ranger_route(n, paths):
    near = [[] for _ in range(n)]
    for number, (a, b) in enumerate(paths):
        near[a].append((b, number))
        near[b].append((a, number))
    odd = [place for place in range(n) if len(near[place]) % 2 == 1]   #@ odd
    if len(odd) > 2:                           #@ odd
        return []                              #@ none
    used = [False] * len(paths)

    def walk(place):                           # from here until stuck
        way = [place]
        while near[place]:
            other, number = near[place].pop()
            if not used[number]:
                used[number] = True
                place = other
                way.append(place)
        return way

    route = walk(odd[0] if odd else paths[0][0])   #@ first
    i = 0
    while i < len(route):
        loop = walk(route[i])                  #@ loop
        route[i:i + 1] = loop                  #@ put
        i += 1
    return route if len(route) == len(paths) + 1 else []   #@ end
`,
        js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []);
  paths.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });
  const odd = [...near.keys()].filter((place) => near[place].length % 2 === 1);   //@ odd
  if (odd.length > 2) return [];               //@ odd none
  const used = Array(paths.length).fill(false);

  function walk(place) {           // from here until stuck
    const way = [place];
    while (near[place].length > 0) {
      const [other, number] = near[place].pop();
      if (used[number]) continue;
      used[number] = true;
      place = other;
      way.push(place);
    }
    return way;
  }

  let route = walk(odd[0] ?? paths[0][0]);     //@ first
  for (let i = 0; i < route.length; i++) {
    const loop = walk(route[i]);               //@ loop
    if (loop.length > 1) {
      route = [...route.slice(0, i), ...loop, ...route.slice(i + 1)];   //@ put
    }
  }
  return route.length === paths.length + 1 ? route : [];   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Deque<int[]>> near;
  static boolean[] used;

  static List<Integer> walk(int place) {       // from here until stuck
    List<Integer> way = new ArrayList<>(List.of(place));
    while (!near.get(place).isEmpty()) {
      int[] path = near.get(place).pop();
      if (used[path[1]]) continue;
      used[path[1]] = true;
      place = path[0];
      way.add(place);
    }
    return way;
  }

  static int[] rangerRoute(int n, int[][] paths) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayDeque<>());
    for (int i = 0; i < paths.length; i++) {
      near.get(paths[i][0]).push(new int[] {paths[i][1], i});
      near.get(paths[i][1]).push(new int[] {paths[i][0], i});
    }
    List<Integer> odd = new ArrayList<>();
    for (int place = 0; place < n; place++) {
      if (near.get(place).size() % 2 == 1) odd.add(place);   //@ odd
    }
    if (odd.size() > 2) return new int[0];     //@ odd none
    used = new boolean[paths.length];

    List<Integer> route = walk(odd.isEmpty() ? paths[0][0] : odd.get(0));   //@ first
    for (int i = 0; i < route.size(); i++) {
      List<Integer> loop = walk(route.get(i)); //@ loop
      route.addAll(i, loop.subList(0, loop.size() - 1));   //@ put
    }
    if (route.size() != paths.length + 1) return new int[0];   //@ end
    return route.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

struct Park {
  vector<vector<pair<int, int>>> near;
  vector<bool> used;

  vector<int> walk(int place) {                // from here until stuck
    vector<int> way{place};
    while (!near[place].empty()) {
      auto [other, number] = near[place].back();
      near[place].pop_back();
      if (used[number]) continue;
      used[number] = true;
      place = other;
      way.push_back(place);
    }
    return way;
  }
};

vector<int> rangerRoute(int n, const vector<vector<int>>& paths) {
  Park park;
  park.near.resize(n);
  park.used.assign(paths.size(), false);
  for (int i = 0; i < (int)paths.size(); i++) {
    park.near[paths[i][0]].push_back({paths[i][1], i});
    park.near[paths[i][1]].push_back({paths[i][0], i});
  }
  vector<int> odd;
  for (int place = 0; place < n; place++) {
    if (park.near[place].size() % 2 == 1) odd.push_back(place);   //@ odd
  }
  if (odd.size() > 2) return {};               //@ odd none

  vector<int> route = park.walk(odd.empty() ? paths[0][0] : odd[0]);   //@ first
  for (size_t i = 0; i < route.size(); i++) {
    vector<int> loop = park.walk(route[i]);    //@ loop
    route.insert(route.begin() + i, loop.begin(), loop.end() - 1);   //@ put
  }
  if (route.size() != paths.size() + 1) return {};   //@ end
  return route;                                //@ end
}
`,
      },
    },
    {
      id: 'write-down-on-the-way-back',
      name: 'Write the route down on the way back',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each of the m paths is walked once forwards and taken back once. Used paths are thrown out of the lists, so nobody looks at them again.',
      idea: [
        'Nothing has to be put in afterwards if you write the places down in the right moment: not when you come to a place, but when you **leave it for good**.',
        'Keep the walk on a stack. As long as the top place has an unused path, walk along it and put the next place on top. If it has none, take the place off the stack and write it into `route`.',
        'So you go back only as far as the last place with unused paths, and from there the walk goes on. What was written down before is the end of the route, and the loop that is walked now comes before it.',
      ],
      right: 'The first place where you get stuck is the end of the route. When you go back and walk a loop from an earlier place, you get stuck there again, after all paths of the loop. So the loop is written down just before this place itself is, and that is where it belongs. The route comes out from the end to the beginning, and as every path can be walked in both directions, that does no harm.',
      use: 'The usual way: a stack, a list, and nothing else. For one-way links turn the list round at the end.',
      views: { park: { type: 'graph', label: 'numbers: the finished end of the route' }, path: { type: 'stack', label: 'the walk, stack' }, route: { type: 'row', label: 'route, written from the end', index: false } },
      *steps({ n, paths }) {
        const near = linksOf(n, paths), counts = near.map((x) => x.length), used = Array(paths.length).fill(false), paint = painter(n, paths), odd = upTo(n).filter((x) => near[x].length % 2)
        const path = [], route = []
        let joint = 0   // where the finished end of the route is joined to the walk on the stack
        const draw = (at, say, tone = {}, notes) => ({ at, say, park: paint(tone, { good: route.length && path.length ? [...route, path[joint]] : route, pair: path }, notes), path: { cells: path }, route: { cells: route, tone: { good: upTo(route.length) } } })
        yield draw(odd.length > 2 ? ['odd', 'none'] : 'odd', `Wanted is a route over all ${pathsText(paths.length)}, each used once. Count the paths at every place: ${odd.length ? `odd ${odd.length === 1 ? 'is' : 'are'} ${list(odd)}` : 'all numbers are even'}. ${odd.length > 2 ? 'That is more than two, so there is no route.' : odd.length ? `So begin at ${odd[0]}.` : `So begin anywhere, at ${paths[0][0]}.`}`, { now: odd }, counts)
        if (odd.length > 2) return []
        path.push(odd.length ? odd[0] : paths[0][0])
        const free = (x) => near[x].filter(([, id]) => !used[id])
        while (path.length) {
          const from = path.length
          for (let open = free(path.at(-1)); open.length; open = free(path.at(-1))) { const [other, id] = open.at(-1); used[id] = true; path.push(other) }
          if (path.length > from) yield draw('go', `${from === 1 && !route.length ? 'Walk' : `${path[from - 1]} still has unused paths. Walk on`} from ${path[from - 1]} until stuck: ${path.slice(from).join(', ')}. At ${path.at(-1)} no unused path is left.`, { now: [path.at(-1)] })
          const gone = []
          while (path.length && !free(path.at(-1)).length) { gone.push(path.pop()); route.push(gone.at(-1)) }
          joint = path.length - 1
          yield draw('back', `${gone.length === 1 ? `${gone[0]} has` : `${list(gone)} have`} no unused path. Take ${gone.length === 1 ? 'it' : 'them'} off the stack and write ${gone.length === 1 ? 'it' : 'them'} down.${path.length ? ` Stop at ${path.at(-1)}: something is left there.` : ' The stack is empty.'}`, { now: gone, ...(path.length ? { bad: [path.at(-1)] } : {}) })
        }
        const all = route.length === paths.length + 1
        yield draw('end', all ? `The list has ${route.length} places, one more than there are paths. So every path was walked, and this is a route.` : `The list has ${route.length} places, but ${paths.length + 1} are needed. Some paths do not hang together with the others, so there is no route.`, all ? { good: route } : {})
        return all ? route : []
      },
      code: {
        python: `
def ranger_route(n, paths):
    near = [[] for _ in range(n)]
    for number, (a, b) in enumerate(paths):
        near[a].append((b, number))
        near[b].append((a, number))
    odd = [place for place in range(n) if len(near[place]) % 2 == 1]   #@ odd
    if len(odd) > 2:                           #@ odd
        return []                              #@ none

    used = [False] * len(paths)
    path = [odd[0] if odd else paths[0][0]]
    route = []
    while path:
        place = path[-1]
        if near[place]:
            other, number = near[place].pop()  #@ go
            if not used[number]:               #@ go
                used[number] = True
                path.append(other)             #@ go
        else:                                  #@ back
            route.append(path.pop())           #@ back
    return route if len(route) == len(paths) + 1 else []   #@ end
`,
        js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []);
  paths.forEach(([a, b], number) => {
    near[a].push([b, number]);
    near[b].push([a, number]);
  });
  const odd = [...near.keys()].filter((place) => near[place].length % 2 === 1);   //@ odd
  if (odd.length > 2) return [];               //@ odd none

  const used = Array(paths.length).fill(false);
  const path = [odd[0] ?? paths[0][0]];
  const route = [];
  while (path.length > 0) {
    const place = path.at(-1);
    if (near[place].length > 0) {
      const [other, number] = near[place].pop();   //@ go
      if (used[number]) continue;              //@ go
      used[number] = true;
      path.push(other);                        //@ go
    } else {                                   //@ back
      route.push(path.pop());                  //@ back
    }
  }
  return route.length === paths.length + 1 ? route : [];   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] rangerRoute(int n, int[][] paths) {
    List<Deque<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayDeque<>());
    for (int i = 0; i < paths.length; i++) {
      near.get(paths[i][0]).push(new int[] {paths[i][1], i});
      near.get(paths[i][1]).push(new int[] {paths[i][0], i});
    }
    List<Integer> odd = new ArrayList<>();
    for (int place = 0; place < n; place++) {
      if (near.get(place).size() % 2 == 1) odd.add(place);   //@ odd
    }
    if (odd.size() > 2) return new int[0];     //@ odd none

    boolean[] used = new boolean[paths.length];
    Deque<Integer> path = new ArrayDeque<>();
    path.push(odd.isEmpty() ? paths[0][0] : odd.get(0));
    List<Integer> route = new ArrayList<>();
    while (!path.isEmpty()) {
      int place = path.peek();
      if (!near.get(place).isEmpty()) {
        int[] next = near.get(place).pop();    //@ go
        if (used[next[1]]) continue;           //@ go
        used[next[1]] = true;
        path.push(next[0]);                    //@ go
      } else {                                 //@ back
        route.add(path.pop());                 //@ back
      }
    }
    if (route.size() != paths.length + 1) return new int[0];   //@ end
    return route.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> rangerRoute(int n, const vector<vector<int>>& paths) {
  vector<vector<pair<int, int>>> near(n);
  for (int i = 0; i < (int)paths.size(); i++) {
    near[paths[i][0]].push_back({paths[i][1], i});
    near[paths[i][1]].push_back({paths[i][0], i});
  }
  vector<int> odd;
  for (int place = 0; place < n; place++) {
    if (near[place].size() % 2 == 1) odd.push_back(place);   //@ odd
  }
  if (odd.size() > 2) return {};               //@ odd none

  vector<bool> used(paths.size(), false);
  vector<int> path{odd.empty() ? paths[0][0] : odd[0]};
  vector<int> route;
  while (!path.empty()) {
    int place = path.back();
    if (!near[place].empty()) {
      auto [other, number] = near[place].back();   //@ go
      near[place].pop_back();
      if (used[number]) continue;              //@ go
      used[number] = true;
      path.push_back(other);                   //@ go
    } else {                                   //@ back
      route.push_back(place);                  //@ back
      path.pop_back();
    }
  }
  if (route.size() != paths.size() + 1) return {};   //@ end
  return route;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks once until stuck and gives up if something is left',
      js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []), used = new Set();
  paths.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const odd = [...near.keys()].filter((x) => near[x].length % 2);
  if (odd.length > 2) return [];
  let at = odd[0] ?? paths[0][0];
  const route = [at];
  for (let next; (next = near[at].pop()); ) { if (used.has(next[1])) continue; used.add(next[1]); at = next[0]; route.push(at); }
  return route.length === paths.length + 1 ? route : [];
}
`,
    },
    {
      name: 'Always begins at the first place',
      js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []), used = new Set();
  paths.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  if (near.filter((x) => x.length % 2).length > 2) return [];
  const path = [paths[0][0]], route = [];
  while (path.length) {
    const next = near[path.at(-1)].pop();
    if (!next) route.push(path.pop());
    else if (!used.has(next[1])) { used.add(next[1]); path.push(next[0]); }
  }
  return route.length === paths.length + 1 ? route : [];
}
`,
    },
    {
      name: 'Writes the places down when it comes to them',
      js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []), used = new Set();
  paths.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const odd = [...near.keys()].filter((x) => near[x].length % 2);
  if (odd.length > 2) return [];
  const path = [odd[0] ?? paths[0][0]], route = [path[0]];
  while (path.length) {
    const next = near[path.at(-1)].pop();
    if (!next) path.pop();
    else if (!used.has(next[1])) { used.add(next[1]); path.push(next[0]); route.push(next[0]); }
  }
  return route.length === paths.length + 1 ? route : [];
}
`,
    },
    {
      name: 'Counts the odd places but not whether all paths were reached',
      js: `
function rangerRoute(n, paths) {
  const near = Array.from({ length: n }, () => []), used = new Set();
  paths.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const odd = [...near.keys()].filter((x) => near[x].length % 2);
  if (odd.length > 2) return [];
  const path = [odd[0] ?? paths[0][0]], route = [];
  while (path.length) {
    const next = near[path.at(-1)].pop();
    if (!next) route.push(path.pop());
    else if (!used.has(next[1])) { used.add(next[1]); path.push(next[0]); }
  }
  return route;
}
`,
      why: 'Only a park in separate parts shows it, and with at most two odd places these are rare among small random ones.',
    },
  ],
  mistakes: [
    { title: 'Beginning at the wrong place', text: 'If two places are odd, one of them has to be the beginning. From another place you still use up all paths, but the list has a jump in it where no path is.', wrong: 'Always begins at the first place', shows: { n: 3, paths: [[1, 0], [2, 1]] } },
    { title: 'Giving up when the first walk ends', text: 'Being stuck does not mean that there is no route. It only means that some loops were passed by. They can always be put in later.', wrong: 'Walks once until stuck and gives up if something is left', shows: { n: 5, paths: [[0, 1], [1, 2], [2, 3], [3, 1], [1, 4]] } },
    { title: 'Writing down too early', text: 'If a place goes into the list when you come to it, the loops land at the end instead of in the middle. Write a place down when nothing leads on from it any more.', wrong: 'Writes the places down when it comes to them', shows: { n: 5, paths: [[2, 3], [3, 4], [4, 2], [0, 2], [2, 1]] } },
    { title: 'Forgetting separate parts', text: 'Two loops without any connection have only even places, and still no route covers both. Compare the length of the list with the number of paths at the end.', wrong: 'Counts the odd places but not whether all paths were reached', shows: { n: 6, paths: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3]] } },
    { title: 'Using a path twice', text: 'Every path stands in the lists of both its ends. When you walk it from one side, it has to be crossed off on the other side as well. A number for each path makes that possible.' },
  ],
  questions: [
    { q: 'Why can there never be exactly one odd place?', a: 'Every path has two ends. If you add up the numbers at all places, each path is counted twice, so the sum is even. With a single odd number it would be odd.' },
    { q: 'What if the route has to end where it began?', a: 'Then no place may be odd at all. The method stays the same, and you may begin anywhere.' },
    { q: 'What changes with one-way paths?', a: 'Count the paths that lead in and those that lead out. They have to be equal everywhere, except that at the beginning one more may lead out and at the end one more in. The rest stays, only turn the list round at the end.' },
    { q: 'Can I decide at every place which path is safe to take?', a: 'Yes, that is an older method named after Fleury: never take a path whose loss would cut off the rest, unless there is no other. But testing this at each step costs a search, so it takes about m² steps in all.' },
    { q: 'And if I want to visit every place once instead of every path?', a: 'That sounds alike but is a different world. For paths, counting is enough. For places no fast method is known, and one has to try cleverly.' },
  ],
  related: ['is-there-a-circle-of-links', 'walk-a-graph-to-the-end-first'],
}
