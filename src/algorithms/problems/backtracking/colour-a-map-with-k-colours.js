const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const INK = ['red', 'blue', 'green', 'yellow']
const big = (text) => text[0].toUpperCase() + text.slice(1)
const count = (n, word) => (n === 1 ? `1 ${word}` : `${n} ${word}s`)
const nextTo = (n, shared) => { const out = upTo(n).map(() => new Set()); for (const [a, b] of shared) { out[a].add(b); out[b].add(a) } return out }
const inkNotes = (colour) => Object.fromEntries(colour.flatMap((c, v) => (c < 0 ? [] : [[v, INK[c]]])))
const membersOf = (set, n) => upTo(n).filter((v) => set >> v & 1)
const braces = (set, n) => `{${membersOf(set, n).join(', ')}}`
const everyPair = (from, to) => { const out = []; for (let a = from; a < to; a++) for (let b = a + 1; b < to; b++) out.push([a, b]); return out }

export default {
  rank: 332,
  title: 'Colour a map with k colours',
  known: ['graph colouring'],
  also: ['graph coloring', 'm coloring problem', 'k-colorable graph', 'map coloring', 'chromatic number'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['backtracking', 'graph', 'recursion', 'bitmask'],
  topics: ['graphs', 'stacks'],
  about: 'Are k colours enough to paint all points of a network so that two linked points never look the same?',

  task: [
    'A town prints a new plan of its bus routes, numbered from 0 to `n - 1`. Where two routes share a stop, they need different colours, or nobody can tell at the stop which one turns left. The list `shared` holds all pairs of routes with a common stop.',
    'The printer has `k` inks, and each route is printed in one of them. Return true if all routes can be coloured by this rule, otherwise false. Not every ink has to be used.',
  ],
  call: {
    name: 'canBePrinted',
    takes: {
      n: { type: 'int', label: 'Routes', min: 1, max: 12, most: 6 },
      shared: { type: 'int[][]', label: 'Pairs that share a stop', min: 0, max: 11, least: 0, upTo: 66, most: 9 },
      k: { type: 'int', label: 'Inks', min: 1, max: 4 },
    },
    gives: 'bool',
    valid({ n, shared }) {
      if (shared.some((pair) => pair.length !== 2)) return 'Each entry needs two routes, such as [0, 3].'
      const far = shared.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no route ${far}. With ${n} routes the last one is ${n - 1}.`
      if (shared.some(([a, b]) => a === b)) return 'A pair needs two different routes.'
    },
  },
  examples: [
    { in: { n: 5, shared: [[0, 1], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4]], k: 3 }, out: true, why: 'For example 0 and 4 red, 1 and 2 blue, 3 green. If route 2 is made red, nothing is left for 4.' },
    { in: { n: 4, shared: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]], k: 3 }, out: false, why: 'Each of the four routes shares a stop with each other, so all four need their own ink.' },
    { in: { n: 3, shared: [], k: 1 }, out: true, why: 'No stop is shared, so all may have the same colour.' },
  ],
  limits: [
    { is: '1 to 12 routes', so: 'With 4 inks there are up to 4 · 4 · … · 4 = 16,777,216 ways to paint 12 routes.' },
    { is: '1 to 4 inks', so: 'More inks make it easier for the plan and longer for a search that has to try them all.' },
    { is: '0 to 66 pairs', met: ({ shared }) => shared.length === 66, so: 'With 66 pairs each of the 12 routes shares a stop with each other.' },
  ],
  hints: [
    'Paint one route after the other. When do you know for certain that a choice was wrong: only at the end, or earlier?',
    'If a route finds no ink, the fault lies with a route painted before it. Take back the last colour, try the next one, and go back further if there is none.',
    'Before anything is painted, all inks are alike. Does it make sense to try route 0 in each of them?',
  ],
  asks: {
    views: { plan: { type: 'graph', label: 'a line joins two routes with a common stop' } },
    *steps({ n, shared }) {
      const draw = (say, colour = [], tone = {}, paths = {}) => ({ say, plan: { nodes: upTo(n), edges: shared, notes: inkNotes(colour), tone, paths } })
      yield draw('Five bus routes. A line between two says that they share a stop. We have three inks: red, blue and green.')
      yield draw('Two routes with a line between them need different inks. Here 0 and 1 are both red, so this plan is no good.', [0, 0], { bad: [0, 1] }, { bad: [[0, 1]] })
      yield draw('Routes without a line may look the same. 0 and 4 share no stop, so both can be red.', [0, -1, -1, -1, 0], { good: [0, 4] })
      yield draw('Now every line has two different ends. So three inks are enough.', [0, 1, 1, 2, 0], { good: upTo(n) }, { good: shared })
      yield draw('Return true if there is such a plan, else false. The plan itself is not asked for.', [0, 1, 1, 2, 0])
    },
  },
  hidden: [
    { name: 'One route, one ink', in: { n: 1, shared: [], k: 1 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Two routes, one ink', in: { n: 2, shared: [[1, 0]], k: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One route meets all others, two inks', in: { n: 6, shared: [[0, 1], [2, 0], [0, 3], [4, 0], [0, 5]], k: 2 }, breaks: 'Code that asks for more inks than the busiest route has neighbours.', catches: ['Asks for more inks than the busiest route has neighbours'] },
    { name: 'A ring of five, two inks', in: { n: 5, shared: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], k: 2 }, breaks: 'Code that compares a route only with the one before it.', catches: ['Compares a route only with the one before it'] },
    { name: 'A ring of five, three inks', in: { n: 5, shared: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]], k: 3 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A chain in a mixed order, two inks', in: { n: 6, shared: [[0, 3], [3, 4], [4, 1], [1, 5], [5, 2]], k: 2 }, breaks: 'Code that takes the first ink that fits and never goes back.', catches: ['Takes the first ink that fits and never goes back', 'Asks for more inks than the busiest route has neighbours'] },
    { name: 'A step back over four routes', in: { n: 6, shared: [[2, 0], [1, 3], [4, 1], [1, 5], [2, 3], [4, 2], [2, 5], [5, 3]], k: 3 }, breaks: 'Code that takes the first ink that fits and never goes back, or that asks for more inks than the busiest route has neighbours.', catches: ['Takes the first ink that fits and never goes back', 'Asks for more inks than the busiest route has neighbours'] },
    { name: 'All five share stops, four inks', in: { n: 5, shared: everyPair(0, 5), k: 4 }, breaks: 'Code that compares a route only with the one before it.', catches: ['Compares a route only with the one before it'] },
    { name: 'A ring around one route', in: { n: 6, shared: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4]], k: 3 }, breaks: 'Code that compares a route only with the one before it.', catches: ['Compares a route only with the one before it'] },
    { name: '12 routes, every pair shares a stop', in: { n: 12, shared: everyPair(0, 12), k: 2 }, breaks: 'Code that compares a route only with the one before it.', catches: ['Compares a route only with the one before it'] },
    { name: 'Random, size 12', size: 12, make: 'random', breaks: 'Ways that are right but too slow. “Paint the whole plan, then check it” runs out of time here in Python.', catches: ['paint-all-then-check: python', 'Compares a route only with the one before it'], near: ['paint-all-then-check: js, java, cpp'] },
    { name: 'Hardest, size 12', size: 12, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Paint the whole plan, then check it” runs out of time here in Python.', catches: ['paint-all-then-check: python', 'Compares a route only with the one before it'], near: ['paint-all-then-check: js, cpp'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 6), k = size ? 4 : r.int(2, 3), pairs = r.shuffle(everyPair(0, n))
    const shared = pairs.slice(0, size ? 40 : r.int(Math.min(k, pairs.length), Math.min(9, pairs.length))).map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))
    return { n, shared, k }
  },
  worst: (n) => ({ n, shared: everyPair(Math.max(0, n - 5), n), k: 4 }),

  approaches: [
    {
      id: 'paint-all-then-check',
      name: 'Paint the whole plan, then check it',
      time: 'O((n + m) · kⁿ)', space: 'O(n)',
      cost: 'm is the number of pairs in the list. n routes with k inks each make kⁿ plans: 243 for 5 routes and 3 inks, over 16 million for 12 routes and 4 inks. Each plan is painted route by route and then checked pair by pair.',
      idea: [
        'Number the inks from 0 and write a plan as a row of digits, one for each route. Counting from 00000 up to 22222 in base 3 then goes through all plans for 5 routes and 3 inks.',
        'For each plan look at all pairs. If one of them has the same digit twice, the plan is bad. If none has, the answer is true.',
      ],
      right: 'Each plan is one row of digits, and counting leaves none out. If a good plan exists, it comes up and passes the check. If every plan fails, there is none.',
      use: 'For a handful of routes, and to check a quicker solution. It does not learn anything from a bad pair: the same fault is found again and again.',
      views: { plan: { type: 'graph', label: 'the plan, painted completely' } },
      *steps({ n, shared, k }) {
        const total = k ** n, planOf = (way) => { const c = []; for (let v = n - 1, rest = way; v >= 0; v--) { c[v] = rest % k; rest = Math.floor(rest / k) } return c }
        const clashIn = (c) => shared.find(([a, b]) => c[a] === c[b])
        const draw = (at, say, way, tone = {}, paths = {}) => ({ at, say, vars: { way }, plan: { nodes: upTo(n), edges: shared, notes: inkNotes(planOf(way)), tone, paths } })
        yield draw('begin', `${count(n, 'route')} and ${count(k, 'ink')} make ${total.toLocaleString('en')} plans. We go through them, looking for one without a bad pair. way is the number of the plan.`, 0)
        let shown = 0
        for (let way = 0; way < total; way++) {
          const clash = clashIn(planOf(way))
          if (!clash) {
            yield draw(['paint', 'good'], `Plan ${way}: ${shared.length ? 'each pair has two different inks' : 'there is no pair to check'}. The answer is true, and ${way ? `${count(way, 'plan')} had to fail first` : 'the first plan will do'}.`, way, { good: upTo(n) }, { good: shared })
            return true
          }
          let end = way
          while (end + 1 < total && clashIn(planOf(end + 1)) === clash) end++
          const more = end - way, c = INK[planOf(way)[clash[0]]]
          if (++shown <= 14) yield draw(['paint', 'check'], `Plan ${way}: ${clash[0]} and ${clash[1]} share a stop and are both ${c}.${more ? ` ${more > 1 ? `The next ${more} fail at the same pair` : 'The next one fails at the same pair'}, but all are painted and checked.` : ''}`, way, { bad: clash }, { bad: [clash] })
          else if (shown === 15) yield draw(['paint', 'check'], 'And so on. The same pairs fail again and again, because the program never asks why.', way, { bad: clash }, { bad: [clash] })
          way = end
        }
        yield draw('none', `All ${total.toLocaleString('en')} plans have a bad pair. The answer is false.`, total - 1)
        return false
      },
      code: {
        python: `
def can_be_printed(n, shared, k):
    colour = [0] * n
    for way in range(k ** n):                          #@ begin
        rest = way
        for v in range(n - 1, -1, -1):
            colour[v] = rest % k                       #@ paint
            rest //= k
        if all(colour[a] != colour[b] for a, b in shared):   #@ check
            return True                                #@ good
    return False                                       #@ none
`,
        js: `
function canBePrinted(n, shared, k) {
  const colour = Array(n).fill(0), total = k ** n;
  for (let way = 0; way < total; way++) {              //@ begin
    let rest = way;
    for (let v = n - 1; v >= 0; v--) {
      colour[v] = rest % k;                            //@ paint
      rest = Math.floor(rest / k);
    }
    if (shared.every(([a, b]) => colour[a] !== colour[b])) {   //@ check
      return true;                                     //@ good
    }
  }
  return false;                                        //@ none
}
`,
        java: `
class Solution {
  static boolean canBePrinted(int n, int[][] shared, int k) {
    int[] colour = new int[n];
    int total = 1;
    for (int v = 0; v < n; v++) total *= k;
    for (int way = 0; way < total; way++) {            //@ begin
      int rest = way;
      for (int v = n - 1; v >= 0; v--) {
        colour[v] = rest % k;                          //@ paint
        rest /= k;
      }
      boolean good = true;
      for (int[] pair : shared) {
        if (colour[pair[0]] == colour[pair[1]]) {      //@ check
          good = false;
          break;
        }
      }
      if (good) return true;                           //@ good
    }
    return false;                                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBePrinted(int n, const vector<vector<int>>& shared, int k) {
  vector<int> colour(n);
  int total = 1;
  for (int v = 0; v < n; v++) total *= k;
  for (int way = 0; way < total; way++) {              //@ begin
    int rest = way;
    for (int v = n - 1; v >= 0; v--) {
      colour[v] = rest % k;                            //@ paint
      rest /= k;
    }
    bool good = true;
    for (const auto& pair : shared) {
      if (colour[pair[0]] == colour[pair[1]]) {        //@ check
        good = false;
        break;
      }
    }
    if (good) return true;                             //@ good
  }
  return false;                                        //@ none
}
`,
      },
    },
    {
      id: 'route-by-route',
      name: 'Route by route, step back at a dead end',
      time: 'O(n · kⁿ)', space: 'O(n + m)',
      cost: 'In the worst case it is still a tree with k branches at each route, and each try looks at up to n neighbours. But most branches end early: for four routes that all share stops, 9 inks are looked at and not 81 plans.',
      idea: [
        'Paint the routes in order. For each one take the first ink that none of its neighbours has. A neighbour is a route with a common stop.',
        'If no ink is left, the plan so far cannot be finished, however the later routes are painted. So stop there, go back to the route before, take its colour off and try its next ink.',
        'One more cut: an ink that nobody has yet is as good as any other unused one. Swap the two names in a finished plan and it is still right. So of all the unused inks only the first is tried.',
      ],
      right: 'A branch is left for two reasons only. Either two neighbours would have the same ink, and later routes cannot mend that. Or the plan would be one that was already tried, with two inks swapped. In both cases no plan is lost, so the search finds one if there is one.',
      use: 'The usual way for puzzles of this kind: timetables, radio channels, seats at a table. Begin with the points that have the most neighbours, then dead ends show up sooner.',
      views: { plan: { type: 'graph', label: 'the plan so far' }, inks: { type: 'set', label: 'inks for the route in focus' } },
      *steps({ n, shared, k }) {
        const near = nextTo(n, shared), colour = Array(n).fill(-1)
        let tried = 0
        const holders = (v) => [...near[v]].filter((u) => colour[u] >= 0).sort((a, b) => a - b)
        const draw = (at, say, v, used, tone, tones = {}, links = []) => ({
          at, say, vars: { used, tried },
          plan: { nodes: upTo(n), edges: shared, notes: inkNotes(colour), tone: { kept: upTo(n).filter((u) => colour[u] >= 0 && u !== v), ...(v >= 0 && { [tone]: [v] }) }, paths: { [tone]: links } },
          inks: { cells: INK.slice(0, k), tone: tones },
        })
        const seen = (v) => holders(v).map((u) => `${u} (${INK[colour[u]]})`)
        const takenBy = (v) => new Set(holders(v).map((u) => colour[u]))
        yield draw('begin', `Is there a plan with ${count(k, 'ink')}? Paint route by route. used counts the inks on the routes before the current one, tried counts how often we look at one.`, -1, 0, 'now')
        function* paint(v, used) {
          if (v === n) {
            yield draw('done', `All ${n} routes are painted and no pair has the same ink. The answer is true, after looking at ${count(tried, 'ink')}.`, -1, used, 'now')
            return true
          }
          const open = Math.min(k, used + 1), taken = takenBy(v), around = seen(v)
          const beside = around.length ? `Route ${v} meets ${spoken(around)}` : `Route ${v} meets no painted route`
          const tones = (c) => ({ bad: upTo(open).filter((x) => taken.has(x)).map((x) => INK[x]), gone: upTo(k).filter((x) => x >= open || (x < c && !taken.has(x))).map((x) => INK[x]), ...(c < k && { good: [INK[c]] }) })
          let before = -1
          for (let c = 0; c < open; c++) {
            tried++
            if (taken.has(c)) continue
            colour[v] = c
            const others = upTo(k).slice(open).map((x) => INK[x]), alike = c === used && others.length ? ` ${big(spoken(others))} would be just as new, so ${others.length > 1 ? 'they are' : 'it is'} never tried here.` : ''
            const links = holders(v).map((u) => [u, v])
            if (before < 0) yield draw(['choose', 'paint'], v ? `${beside}. ${big(INK[c])} is the first ink left for it.${alike}` : `Route 0 can have any ink. Take red.${alike}`, v, used, 'now', tones(c), links)
            else yield draw(['back', 'paint'], `Step back to route ${v}: ${INK[before]} comes off. The next ink its neighbours leave is ${INK[c]}.${alike}`, v, used, 'now', tones(c), links)
            if (yield* paint(v + 1, Math.max(used, c + 1))) return true
            colour[v] = -1
            before = c
          }
          const links = holders(v).map((u) => [u, v])
          const later = upTo(k).filter((x) => x > before).map((x) => (taken.has(x) ? `${INK[x]} is taken` : `${INK[x]} would be no different`))
          yield draw(before < 0 ? 'stuck' : ['back', 'stuck'], before < 0
            ? `${beside}. No ink is left: a dead end. ${v < n - 1 ? 'Later routes need no look, as' : 'The fault lies further up:'} one of these has to change.`
            : `Step back to route ${v}: ${INK[before]} comes off. ${later.length ? `${big(spoken(later))}` : 'It was the last ink'}, so this is a dead end too.`, v, used, 'bad', { ...tones(k), good: [] }, links)
          return false
        }
        const answer = yield* paint(0, 0)
        if (!answer) yield draw('end', `Nothing is left to change. The answer is false, after looking at ${count(tried, 'ink')}. There are ${(k ** n).toLocaleString('en')} complete plans, and none had to be painted.`, -1, 0, 'now')
        return answer
      },
      code: {
        python: `
def can_be_printed(n, shared, k):
    beside = [[] for _ in range(n)]
    for a, b in shared:
        beside[a].append(b)
        beside[b].append(a)
    colour = [-1] * n                                  #@ begin

    def paint(v, used):
        if v == n:
            return True                                #@ done
        for c in range(min(k, used + 1)):              #@ choose
            if any(colour[u] == c for u in beside[v]):
                continue
            colour[v] = c                              #@ paint
            if paint(v + 1, max(used, c + 1)):
                return True
            colour[v] = -1                             #@ back
        return False                                   #@ stuck

    return paint(0, 0)                                 #@ end
`,
        js: `
function canBePrinted(n, shared, k) {
  const beside = Array.from({ length: n }, () => []);
  for (const [a, b] of shared) {
    beside[a].push(b);
    beside[b].push(a);
  }
  const colour = Array(n).fill(-1);                    //@ begin

  function paint(v, used) {
    if (v === n) return true;                          //@ done
    for (let c = 0; c < Math.min(k, used + 1); c++) {  //@ choose
      if (beside[v].some((u) => colour[u] === c)) continue;
      colour[v] = c;                                   //@ paint
      if (paint(v + 1, Math.max(used, c + 1))) return true;
      colour[v] = -1;                                  //@ back
    }
    return false;                                      //@ stuck
  }

  return paint(0, 0);                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBePrinted(int n, int[][] shared, int k) {
    boolean[][] beside = new boolean[n][n];
    for (int[] pair : shared) {
      beside[pair[0]][pair[1]] = true;
      beside[pair[1]][pair[0]] = true;
    }
    int[] colour = new int[n];
    Arrays.fill(colour, -1);                           //@ begin
    return paint(0, 0, k, beside, colour);             //@ end
  }

  static boolean paint(int v, int used, int k, boolean[][] beside, int[] colour) {
    if (v == colour.length) return true;               //@ done
    for (int c = 0; c < Math.min(k, used + 1); c++) {  //@ choose
      if (taken(v, c, beside, colour)) continue;
      colour[v] = c;                                   //@ paint
      if (paint(v + 1, Math.max(used, c + 1), k, beside, colour)) return true;
      colour[v] = -1;                                  //@ back
    }
    return false;                                      //@ stuck
  }

  static boolean taken(int v, int c, boolean[][] beside, int[] colour) {
    for (int u = 0; u < v; u++) {
      if (beside[v][u] && colour[u] == c) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Plan {
  int k;
  vector<vector<int>> beside;
  vector<int> colour;

  bool taken(int v, int c) {
    for (int u : beside[v]) {
      if (colour[u] == c) return true;
    }
    return false;
  }

  bool paint(int v, int used) {
    if (v == (int)colour.size()) return true;          //@ done
    for (int c = 0; c < min(k, used + 1); c++) {       //@ choose
      if (taken(v, c)) continue;
      colour[v] = c;                                   //@ paint
      if (paint(v + 1, max(used, c + 1))) return true;
      colour[v] = -1;                                  //@ back
    }
    return false;                                      //@ stuck
  }
};

bool canBePrinted(int n, const vector<vector<int>>& shared, int k) {
  Plan plan{k, vector<vector<int>>(n), vector<int>(n, -1)};   //@ begin
  for (const auto& pair : shared) {
    plan.beside[pair[0]].push_back(pair[1]);
    plan.beside[pair[1]].push_back(pair[0]);
  }
  return plan.paint(0, 0);                             //@ end
}
`,
      },
    },
    {
      id: 'groups-of-one-ink',
      name: 'Cut each set of routes into groups of one ink',
      time: 'O(3ⁿ)', space: 'O(2ⁿ)',
      cost: 'There are 2ⁿ sets of routes, and for each one all groups inside it are tried. Together that is at most 3ⁿ steps, as each route is in the group, only in the set, or in neither. For 12 routes: 531,441.',
      idea: [
        'All routes in one ink form a group in which no two share a stop. So the question becomes: into how few such groups can all routes be cut?',
        'Work it out for every set of routes, small sets first. The lowest route of a set must be in some group. Try each group without a shared stop that contains it. The rest of the set is smaller, and its number is already in the table.',
        'Then `need[set]` is 1 for the group plus `need` of the rest, for the best group. In the end compare the number for the set of all routes with k.',
      ],
      right: 'In the best plan for a set, the lowest route has some ink, and the routes with this ink are a group that is tried. The rest is then painted with one ink less, and it cannot do better than its own entry. So the smallest sum is exactly the number of inks the set needs.',
      use: 'When you want the smallest number of inks and not only a yes or no, or when a hopeless search takes too long: the time here is the same for every map of n routes.',
      views: { plan: { type: 'graph', label: 'the set, and the best group in it' }, need: { type: 'grid', label: 'need: how many inks each set of routes needs' } },
      *steps({ n, shared, k }) {
        const near = nextTo(n, shared), low = Math.min(n, 3), wide = 1 << low, tall = 1 << (n - low), need = [0], free = [true]
        const place = (set) => [set >> low, set & (wide - 1)]
        const names = (set, from) => membersOf(set, 6).map((v) => v + from).join('')
        const draw = (at, say, set, tone = {}, marks = {}) => ({
          at, say, vars: { set: braces(set, n) },
          plan: { nodes: upTo(n), edges: shared, tone },
          need: { rows: upTo(tall).map((r) => upTo(wide).map((c) => need[r * wide + c] ?? '')), top: upTo(wide).map((c) => names(c, 0) || 'none'), left: upTo(tall).map((r) => (r ? `+${names(r, low)}` : '')), tone: marks },
        })
        yield draw('begin', `How many inks does each set of routes need? A column names its routes from 0 to ${low - 1}${n > low ? ', a row adds the others' : ''}. The empty set needs 0.`, 0, {}, { now: [[0, 0]] })
        for (let set = 1; set < 1 << n; set++) {
          const first = membersOf(set, n)[0], rest = set ^ (1 << first)
          free[set] = free[rest] && !membersOf(rest, n).some((u) => near[first].has(u))
          let best = Infinity, group = 0
          for (let others = rest; ; others = (others - 1) & rest) {
            const g = others | (1 << first)
            if (free[g] && need[set ^ g] + 1 < best) { best = need[set ^ g] + 1; group = g }
            if (!others) break
          }
          need[set] = best
          const left = set ^ group, one = membersOf(set, n).length === 1
          yield draw(['group', 'need'], one ? `${braces(set, n)}: a single route needs 1 ink.`
            : !left ? `${braces(set, n)}: no two of them share a stop, so all of them together are one group. 1 ink.`
              : `${braces(set, n)}: ${group === 1 << first ? `${first} alone in one ink` : `${spoken(membersOf(group, n))} in one ink`}, that is the best group with ${first}. ${braces(left, n)} needs ${need[left]}, so together ${best}.`, set,
          { gone: upTo(n).filter((v) => !(set >> v & 1)), good: membersOf(group, n), now: membersOf(left, n) }, { now: [place(set)], ...(left && { pair: [place(left)] }) })
        }
        const all = (1 << n) - 1, ok = need[all] <= k
        yield draw('end', `${n > 1 ? `All ${n} routes together need` : 'The route needs'} ${count(need[all], 'ink')}. We have ${k}, so the answer is ${ok}.`, all, {}, { [ok ? 'good' : 'bad']: [place(all)] })
        return ok
      },
      code: {
        python: `
def can_be_printed(n, shared, k):
    beside = [0] * n
    for a, b in shared:
        beside[a] |= 1 << b
        beside[b] |= 1 << a
    size = 1 << n
    free = [True] * size
    need = [0] * size                                  #@ begin
    for routes in range(1, size):
        low = routes & -routes
        rest = routes ^ low
        free[routes] = free[rest] and not beside[low.bit_length() - 1] & rest
        best = n
        others = rest
        while True:
            if free[others | low]:                     #@ group
                best = min(best, need[rest ^ others] + 1)
            if others == 0:
                break
            others = (others - 1) & rest
        need[routes] = best                            #@ need
    return need[size - 1] <= k                         #@ end
`,
        js: `
function canBePrinted(n, shared, k) {
  const beside = Array(n).fill(0);
  for (const [a, b] of shared) {
    beside[a] |= 1 << b;
    beside[b] |= 1 << a;
  }
  const size = 1 << n, free = Array(size).fill(true);
  const need = Array(size).fill(0);                    //@ begin
  for (let set = 1; set < size; set++) {
    const low = set & -set, rest = set ^ low;
    free[set] = free[rest] && !(beside[31 - Math.clz32(low)] & rest);
    let best = n, others = rest;
    while (true) {
      if (free[others | low]) {                        //@ group
        best = Math.min(best, need[rest ^ others] + 1);
      }
      if (others === 0) break;
      others = (others - 1) & rest;
    }
    need[set] = best;                                  //@ need
  }
  return need[size - 1] <= k;                          //@ end
}
`,
        java: `
class Solution {
  static boolean canBePrinted(int n, int[][] shared, int k) {
    int[] beside = new int[n];
    for (int[] pair : shared) {
      beside[pair[0]] |= 1 << pair[1];
      beside[pair[1]] |= 1 << pair[0];
    }
    int size = 1 << n;
    boolean[] free = new boolean[size];
    free[0] = true;
    int[] need = new int[size];                        //@ begin
    for (int set = 1; set < size; set++) {
      int low = set & -set, rest = set ^ low;
      int first = Integer.numberOfTrailingZeros(low);
      free[set] = free[rest] && (beside[first] & rest) == 0;
      int best = n, others = rest;
      while (true) {
        if (free[others | low]) {                      //@ group
          best = Math.min(best, need[rest ^ others] + 1);
        }
        if (others == 0) break;
        others = (others - 1) & rest;
      }
      need[set] = best;                                //@ need
    }
    return need[size - 1] <= k;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canBePrinted(int n, const vector<vector<int>>& shared, int k) {
  vector<int> beside(n, 0);
  for (const auto& pair : shared) {
    beside[pair[0]] |= 1 << pair[1];
    beside[pair[1]] |= 1 << pair[0];
  }
  int size = 1 << n;
  vector<bool> free(size, true);
  vector<int> need(size, 0);                           //@ begin
  for (int set = 1; set < size; set++) {
    int first = 0;
    while (!(set >> first & 1)) first++;
    int low = 1 << first, rest = set ^ low;
    free[set] = free[rest] && !(beside[first] & rest);
    int best = n, others = rest;
    while (true) {
      if (free[others | low]) {                        //@ group
        best = min(best, need[rest ^ others] + 1);
      }
      if (others == 0) break;
      others = (others - 1) & rest;
    }
    need[set] = best;                                  //@ need
  }
  return need[size - 1] <= k;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first ink that fits and never goes back',
      js: `
function canBePrinted(n, shared, k) {
  const colour = Array(n).fill(-1);
  for (let v = 0; v < n; v++) {
    const taken = new Set();
    for (const [a, b] of shared) {
      if (a === v) taken.add(colour[b]);
      if (b === v) taken.add(colour[a]);
    }
    let c = 0;
    while (taken.has(c)) c++;
    if (c >= k) return false;
    colour[v] = c;
  }
  return true;
}
`,
    },
    {
      name: 'Asks for more inks than the busiest route has neighbours',
      js: `
function canBePrinted(n, shared, k) {
  const near = Array.from({ length: n }, () => new Set());
  for (const [a, b] of shared) { near[a].add(b); near[b].add(a); }
  return Math.max(...near.map((s) => s.size)) < k;
}
`,
    },
    {
      name: 'Compares a route only with the one before it',
      js: `
function canBePrinted(n, shared, k) {
  const linked = new Set(shared.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b)));
  const colour = [0];
  for (let v = 1; v < n; v++) {
    let c = 0;
    if (linked.has((v - 1) + '-' + v) && colour[v - 1] === c) c++;
    if (c >= k) return false;
    colour.push(c);
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the first choice for good', text: 'Red for route 2 looks fine, because none of its neighbours is painted yet. Only at route 4 it turns out that blue would have been right. Without a step back you would say false here.', wrong: 'Takes the first ink that fits and never goes back', shows: { n: 5, shared: [[0, 1], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4]], k: 3 } },
    { title: 'Counting neighbours instead of colours', text: 'With more inks than neighbours a plan always works. The other way round this is not true: a route with three neighbours needs only two inks if the three may look the same.', wrong: 'Asks for more inks than the busiest route has neighbours', shows: { n: 4, shared: [[0, 1], [0, 2], [0, 3]], k: 2 } },
    { title: 'Looking only at the route before', text: 'Routes that are not next to each other in the numbering share stops as well. Check all neighbours that are already painted.', wrong: 'Compares a route only with the one before it', shows: { n: 3, shared: [[0, 1], [1, 2], [0, 2]], k: 2 } },
    { title: 'Leaving an old colour on the way back', text: 'When you step back, the colour has to come off. Otherwise a route that is not painted at the moment still blocks an ink for its neighbours.' },
  ],
  questions: [
    { q: 'Are four colours not always enough?', a: 'For a map of countries on paper, yes: that is the four colour theorem, proved in 1976 with the help of a computer. Bus routes can cross each other anywhere. Five routes that all meet each other need five inks.' },
    { q: 'What about two inks?', a: 'Then nothing has to be guessed. The first route decides its neighbours, these decide theirs, and one walk through the network is enough. Trying and stepping back is needed from three inks on.' },
    { q: 'Is there a quick way for three or more colours?', a: 'Nobody knows one that is quick for every network. The question belongs to the NP-complete problems. In practice good orders help, for example always painting the route next that has the fewest inks left.' },
    { q: 'How do I find the smallest number of colours?', a: 'Try k = 1, 2, 3 and so on until the answer is true. The third approach gives the number directly. It is called the chromatic number of the network.' },
    { q: 'Where is this used?', a: 'Wherever things that disturb each other must be kept apart: exams with the same students on different days, transmitters on different channels, or values of a program in different registers of the processor.' },
  ],
  related: ['can-the-points-be-split-into-two-camps', 'place-n-queens', 'fill-a-number-puzzle'],
}
