const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const open = (list) => (list.length === 1 ? `only house ${list[0]} is open` : `houses ${and(list)} are open`)
const evening = (e) => ['the first evening', 'the second evening', 'the third evening'][e] ?? `evening number ${e + 1}`
const sum = (list) => list.reduce((a, b) => a + b, 0)
// The zoo once in numbers: depth, size of each part, place in the walking order, and the houses by place
function survey(nearer) {
  const n = nearer.length, depth = [0], size = Array(n).fill(1), place = [0], free = [1], walk = [0]
  for (let v = n - 1; v > 0; v--) size[nearer[v]] += size[v]
  for (let v = 1; v < n; v++) { depth[v] = depth[nearer[v]] + 1; place[v] = free[nearer[v]]; free[nearer[v]] += size[v]; free[v] = place[v] + 1; walk[place[v]] = v }
  return { n, depth, size, place, walk }
}
// The houses on the way from x to y
function wayOf(nearer, x, y) {
  const up = (v) => { const way = [v]; while (nearer[v] >= 0) way.push(v = nearer[v]); return way }, one = up(x), two = up(y), meet = one.find((v) => two.includes(v))
  return [...one.slice(0, one.indexOf(meet) + 1), ...two.slice(0, two.indexOf(meet)).reverse()]
}
const pairsOf = (way) => way.slice(1).map((v, i) => [way[i], v])
const pathsOf = (nearer, houses) => { const lit = new Set(); for (const x of houses) for (const y of houses) pairsOf(wayOf(nearer, x, y)).forEach(([a, b]) => lit.add(Math.max(a, b))); return [...lit].sort((a, b) => a - b).map((v) => [nearer[v], v]) }
// The plan of the zoo: the gate above, or on the left if the zoo is deep. `on` holds a number for each path, by its outer house
function plan(nearer) {
  const { n, depth, walk } = survey(nearer), kids = range(0, n).map((v) => range(0, n).filter((w) => nearer[w] === v)), across = [], deep = Math.max(...depth)
  let leaf = 0
  for (const v of [...walk].reverse()) across[v] = kids[v].length ? (across[kids[v][0]] + across[kids[v].at(-1)]) / 2 : leaf--
  const pos = range(0, n).map((v) => (deep <= 3 ? [across[v], depth[v]] : [depth[v], across[v] * 1.2 + (deep > 5 ? (depth[v] % 2) : 0)]))
  return ({ on = [], ...state } = {}) => ({ nodes: range(0, n), pos, edges: range(1, n).map((v) => (on[v] === undefined ? [nearer[v], v] : [nearer[v], v, on[v]])), ...state })
}

export default {
  rank: 799,
  title: 'Lines between chosen nodes',
  known: ['Steiner tree on a tree', 'depth-first order', 'sparse table'],
  also: ['How large is the tree between chosen nodes', 'virtual tree', 'smallest subtree that contains given nodes', 'edges needed to connect marked nodes'],
  level: 'very hard',
  tags: ['tree', 'depth-first search', 'lowest common ancestor', 'sorting', 'sparse table'],
  topics: ['trees', 'graph-traversal', 'sorting'],
  about: 'Some nodes of a tree are chosen. Say how many lines are needed to connect them, for one choice after another.',

  task: [
    'A zoo opens at night. Its animal houses are joined by paths, and house 0 stands at the gate. `nearer[i]` is the house next to house `i` on the way to the gate. It has a smaller number than `i`. House 0 has none, so `nearer[0]` is −1.',
    'Each evening only a few houses are open: `evenings[e]` lists them. The guests want to walk from every open house to every other open one, so all paths on these ways have to be lit. All other paths stay dark. Return for every evening how many paths are lit.',
  ],
  call: {
    name: 'pathsToLight',
    takes: {
      nearer: { type: 'int[]', label: 'Nearer to gate', min: -1, max: 19998, least: 1, upTo: 20000, most: 9 },
      evenings: { type: 'int[][]', label: 'Open houses', min: 0, max: 19999, least: 1, upTo: 10000, most: 3 },
    },
    gives: 'int[]',
    valid({ nearer, evenings }) {
      const n = nearer.length
      if (nearer[0] !== -1) return 'House 0 stands at the gate, so the first list begins with −1.'
      const wrong = nearer.findIndex((p, i) => i > 0 && (p < 0 || p >= i))
      if (wrong > 0) return `The house nearer to the gate than house ${wrong} has a smaller number: 0 to ${wrong - 1}.`
      if (evenings.some((e) => !e.length)) return 'At least one house is open every evening.'
      if (evenings.some((e) => e.some((h) => h >= n))) return `There are only the houses 0 to ${n - 1}.`
      if (evenings.some((e) => new Set(e).size < e.length)) return 'No house stands twice in the list of one evening.'
      if (evenings.reduce((a, e) => a + e.length, 0) > 20000) return 'All evenings together have at most 20,000 open houses.'
      return undefined
    },
  },
  examples: [
    { in: { nearer: [-1, 0, 0, 1, 1, 3, 4, 2, 3], evenings: [[8, 6, 5, 4], [7, 3], [2]] }, out: [5, 4, 0], why: 'On the first evening houses 4, 5, 6 and 8 are open. The paths 5 to 3, 8 to 3, 3 to 1, 1 to 4 and 4 to 6 are lit, five in all. The gate stays dark, because nobody has to go there. On the third evening one house is open, and no path is needed.' },
    { in: { nearer: [-1, 0, 1, 2], evenings: [[0, 3], [2, 1], [3, 0, 1]] }, out: [3, 1, 3], why: 'The houses stand in one row. From house 0 to house 3 all three paths are lit. If house 1 in between opens as well, nothing is added.' },
    { in: { nearer: [-1, 0, 0, 0, 0], evenings: [[1, 2], [4, 1, 3]] }, out: [2, 3], why: 'All paths begin at house 0. For each open house its own path is lit, and house 0 is only passed.' },
  ],
  limits: [
    { is: '1 to 20,000 houses and 1 to 10,000 evenings', so: 'The zoo is large, but on most evenings only a few houses are open. Looking at the whole zoo each time is wasted work.' },
    { is: '20,000 open houses at most, all evenings together', so: 'With two open houses an evening that makes 10,000 evenings. So 10,000 times all 20,000 houses would be 200 million looks.' },
  ],
  hints: [
    'Look at one single path. It divides the zoo into two parts. When does somebody have to walk over it?',
    'Send a watchman on a round through all open houses and back to the first. If he makes no detour, how often does he walk over each lit path?',
    'In which order should he visit the houses? Imagine that he walks through the whole zoo once, and note when he comes past each house for the first time.',
  ],
  asks: {
    views: { zoo: { type: 'graph', label: 'green: lit paths' } },
    *steps({ nearer, evenings }) {
      const draw = plan(nearer), lit = (e) => pathsOf(nearer, evenings[e])
      yield { say: 'Nine houses and eight paths. House 0 stands at the gate. On the first evening houses 4, 5, 6 and 8 are open.', zoo: draw({ tone: { now: evenings[0] } }) }
      yield { say: 'From house 5 to house 6 the way leads over houses 3, 1 and 4. These four paths have to be lit.', zoo: draw({ tone: { now: evenings[0] }, paths: { good: pairsOf(wayOf(nearer, 5, 6)) } }) }
      yield { say: 'House 8 needs one more path, the one to house 3. House 4 is on the way already. So five paths are lit.', zoo: draw({ tone: { now: evenings[0] }, paths: { good: lit(0) } }) }
      yield { say: 'The path to the gate stays dark. No way from one open house to another leads over it.', zoo: draw({ tone: { now: evenings[0], bad: [0] }, paths: { good: lit(0), bad: [[0, 1]] } }) }
      yield { say: 'On the second evening houses 3 and 7 are open. Now the way leads past the gate, and four paths are lit.', zoo: draw({ tone: { now: evenings[1] }, paths: { good: lit(1) } }) }
      yield { say: 'On the third evening only house 2 is open. No path is needed, so the three answers are 5, 4 and 0.', zoo: draw({ tone: { now: evenings[2] } }) }
    },
  },
  cases: [
    { name: 'Only house 0', in: { nearer: [-1], evenings: [[0]] } },
    { name: 'Two houses', in: { nearer: [-1, 0], evenings: [[1], [0, 1], [1, 0]] } },
    { name: 'All houses are open', in: { nearer: [-1, 0, 1, 0, 1, 3], evenings: [[5, 2, 4, 0, 1, 3], [2, 4, 5]] } },
    { name: 'One open house lies behind the other', in: { nearer: [-1, 0, 1, 1, 3, 4, 2], evenings: [[1, 5], [5, 3, 1], [6, 2, 1]] } },
    { name: 'The numbers jump from branch to branch', in: { nearer: [-1, 0, 0, 1, 2, 1, 2, 3, 4], evenings: [[3, 4, 5, 6], [5, 6, 7, 8], [8, 1, 7, 2]] } },
    { name: 'Two houses behind each one', in: { nearer: range(0, 31).map((i) => (i - 1) >> 1), evenings: [[30, 7, 14, 9, 22], range(15, 31), [15, 16, 17, 18]] } },
    { name: 'A long row with short branches', in: { nearer: range(0, 40).map((i) => (i < 2 ? i - 1 : i % 2 ? i - 1 : i - 2)), evenings: [[39, 1, 20, 21], [5, 9, 31, 17, 2]] } },
  ],
  large: [2000, 20000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.pick([2, 3, 1e9]), nearer = r.list(count, (i) => (i ? r.int(Math.max(0, i - near), i - 1) : -1))
    if (n === undefined) return { nearer, evenings: r.list(r.int(1, 3), () => r.shuffle(range(0, count)).slice(0, r.int(1, count))) }
    const all = r.shuffle(range(0, n)), most = r.pick([3, 60, n / 2]), evenings = []
    for (let i = 0; i < n;) { const k = r.int(1, most); evenings.push(all.slice(i, i + k)); i += k }
    return { nearer, evenings }
  },
  worst: (n) => ({ nearer: range(0, n).map((i) => i - 1), evenings: range(0, n >> 1).map((i) => [n - 1 - i, i]) }),

  approaches: [
    {
      id: 'count-behind-every-path',
      name: 'Count the open houses behind every path',
      time: 'O(n · e)', space: 'O(n)',
      cost: 'Each of the e evenings looks at all n houses, even if only two are open. With 20,000 houses and 10,000 evenings that is 200 million looks.',
      idea: [
        'Look at one path. It divides the zoo into two parts. If open houses lie on both sides, somebody has to walk over it, so it is lit. If all of them are on one side, nobody does, and it stays dark.',
        'So count for each house `v` how many open houses lie `behind` the path from `v` towards the gate, `v` itself included. With 4 open houses, 1, 2 or 3 behind it mean light. With 0 or 4 it stays dark.',
        'Go from the last house to the first. A house behind `v` has a larger number, so it has already handed on its count when `v` has its turn. Then `v` hands on its own count to the house nearer to the gate.',
      ],
      right: 'Take an open house on each side of a path. The way between the two has to cross it, because there is no other way around. If no such pair exists, no way crosses it. So the path is lit exactly when both sides have an open house.',
      use: 'When there are only a few evenings, or when most houses are open anyway. It needs no preparation at all.',
      views: { zoo: { type: 'graph', label: 'on each path: open houses behind it' }, answers: { type: 'row', label: 'lit paths for each evening' } },
      *steps({ nearer, evenings }) {
        const draw = plan(nearer), n = nearer.length, out = [], row = (tone) => ({ cells: evenings.map((_, i) => out[i] ?? ''), tone })
        for (const [e, houses] of evenings.entries()) {
          const behind = Array(n).fill(0), there = range(0, n).map((h) => (houses.includes(h) ? [h] : [])), k = houses.length, lit = [], on = Array(n).fill(undefined)
          for (const h of houses) behind[h] = 1
          if (e === 0) yield { at: 'open', say: `On the first evening ${open(houses)}.${n > 1 ? ' Go from the last house to the first, and look each time at the path towards the gate.' : ''}`, vars: { lit: 0 }, zoo: draw({ tone: { now: houses } }), answers: row({ now: [0] }) }
          for (let v = n - 1; v > 0; v--) {
            const c = behind[v], p = nearer[v], light = c > 0 && c < k, who = [...there[v]].sort((a, b) => a - b)
            there[p].push(...there[v])
            on[v] = c; if (light) lit.push([p, v])
            behind[p] += c
            if (e === 0) yield { at: light ? ['look', 'light'] : 'look', say: `The path from ${v} to ${p}: ${c === 0 ? 'no open house lies behind it. Nobody goes there, so it stays dark.' : light ? `behind it ${c === 1 ? `is 1 open house, ${who[0]}` : `are ${c} open houses, ${and(who)}`}. The other ${k - c === 1 ? 'one is' : `${k - c} are`} on the side of the gate, so light it.` : k === 1 ? 'the only open house lies behind it. Nobody has to walk, so it stays dark.' : `all ${k} open houses lie behind it. Nobody has to go towards the gate here, so it stays dark.`}`, vars: { v, lit: lit.length }, zoo: draw({ on: [...on], tone: { now: [v], kept: houses.filter((h) => h !== v) }, paths: { good: [...lit], [light ? 'good' : 'bad']: light ? [...lit] : [[p, v]] } }) }
          }
          out.push(lit.length)
          yield { at: e ? ['open', 'sum'] : 'sum', say: e === 0 ? `So on the first evening ${lit.length === 1 ? '1 path is' : `${lit.length} paths are`} lit.` : k === 1 ? `On ${evening(e)} ${open(houses)}. No path has open houses on both sides, so the answer is 0.` : `On ${evening(e)} ${open(houses)}. Count again for every path: ${many(lit.length, 'path has', 'paths have')} open houses on both sides.`, vars: { lit: lit.length }, zoo: draw({ on: [...on], tone: { kept: houses }, paths: { good: lit } }), answers: row({ [e ? 'now' : 'good']: [e] }) }
        }
        yield { at: 'end', say: `All evenings are done: ${and(out)}. For each one you looked at the whole zoo.`, vars: {}, zoo: draw(), answers: row({ good: range(0, out.length) }) }
        return out
      },
      code: {
        python: `
def paths_to_light(nearer, evenings):
    answer = []
    for houses in evenings:
        behind = [0] * len(nearer)
        for h in houses:
            behind[h] = 1                     #@ open
        lit = 0
        for v in range(len(nearer) - 1, 0, -1):
            if 0 < behind[v] < len(houses):   #@ look
                lit += 1                      #@ light
            behind[nearer[v]] += behind[v]
        answer.append(lit)                    #@ sum
    return answer                             #@ end
`,
        js: `
function pathsToLight(nearer, evenings) {
  const n = nearer.length, behind = new Int32Array(n), answer = [];
  for (const houses of evenings) {
    behind.fill(0);
    for (const h of houses) behind[h] = 1;    //@ open
    const all = houses.length;
    let lit = 0;
    for (let v = n - 1; v > 0; v--) {
      if (behind[v] > 0 && behind[v] < all) { //@ look
        lit++;                                //@ light
      }
      behind[nearer[v]] += behind[v];
    }
    answer.push(lit);                         //@ sum
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pathsToLight(int[] nearer, int[][] evenings) {
    int n = nearer.length;
    int[] behind = new int[n], answer = new int[evenings.length];
    for (int e = 0; e < evenings.length; e++) {
      Arrays.fill(behind, 0);
      for (int h : evenings[e]) behind[h] = 1;       //@ open
      int lit = 0;
      for (int v = n - 1; v > 0; v--) {
        if (behind[v] > 0 && behind[v] < evenings[e].length) {   //@ look
          lit++;                                     //@ light
        }
        behind[nearer[v]] += behind[v];
      }
      answer[e] = lit;                               //@ sum
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> pathsToLight(const vector<int>& nearer, const vector<vector<int>>& evenings) {
  int n = nearer.size();
  vector<int> answer;
  for (const vector<int>& houses : evenings) {
    vector<int> behind(n);
    for (int h : houses) behind[h] = 1;              //@ open
    int all = houses.size(), lit = 0;
    for (int v = n - 1; v > 0; v--) {
      if (behind[v] > 0 && behind[v] < all) {        //@ look
        lit++;                                       //@ light
      }
      behind[nearer[v]] += behind[v];
    }
    answer.push_back(lit);                           //@ sum
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'walk-one-round',
      name: 'Walk one round and halve it',
      time: 'O(n + k log k + k · h)', space: 'O(n)',
      cost: 'Now only the k open houses of all evenings count, and h, the way from the farthest house to the gate. If 20,000 houses stand in one row, that can be up to 400 million paths to walk.',
      idea: [
        'A watchman walks a round: from one open house to the next, and back to the first. In a good order he walks over each lit path exactly twice, once out and once back, and over no other. So the answer is half the length of his round.',
        'Which order is good? Imagine a walk through the whole zoo: from the gate always into a new path, and back only if there is none. Note at which `place` you see each house for the first time, and visit the open houses in this order, the `line`.',
        'The places can be counted without walking. `size` holds how many houses each part has, the house itself included. A house gets the first place that is still `free` behind the house nearer to the gate, and all places of its part with it. The next one begins after them.',
        'The helper `paths` measures from `x` to `y`. The house where they meet has no larger number than they. While they differ, the larger one goes one path back.',
      ],
      right: [
        'Look at one lit path. All houses behind it have places directly after each other, because the walk through the zoo finishes a part before it goes on. So in the sorted `line` the open houses behind the path stand side by side.',
        'The watchman enters this part once and leaves it once. That makes twice over the path. Over a path without open houses on both sides he never walks, because he always takes the only way between two houses.',
      ],
      use: 'When the zoo spreads widely and no house is far from the gate. Then the walks are short, and besides the places nothing has to be stored.',
      views: { zoo: { type: 'graph', label: 'on each path: how often walked' }, walk: { type: 'row', label: 'houses by their place in the walk' } },
      *steps({ nearer, evenings }) {
        const draw = plan(nearer), { n, size, place, walk } = survey(nearer), out = [], none = range(0, n).map(() => undefined), row = (tone) => ({ cells: walk, tone })
        if (n > 1) yield { at: 'place', say: `Walk through the zoo once, always into a new path, the smaller number first, and back only if there is none. You see the houses in the order ${walk.join(', ')}.`, vars: {}, zoo: draw({ tone: { now: [0] } }), walk: row({ now: [0] }) }
        else yield { at: 'sort', say: 'There is only one house. The walk through the zoo sees house 0, and that is all.', vars: {}, zoo: draw({ tone: { now: [0] } }), walk: row({ now: [0] }) }
        const big = range(1, n).filter((v) => size[v] > 1 && size[v] < n - 1).sort((a, b) => size[a] - size[b] || a - b).at(-1) ?? range(1, n).find((v) => size[v] > 1)
        if (big) { const part = walk.slice(place[big], place[big] + size[big]); yield { at: ['size', 'place'], say: `House ${big} and all houses behind it, ${size[big]} together, have the places ${place[big]} to ${place[big] + size[big] - 1}. Such a part always stands side by side.`, vars: {}, zoo: draw({ tone: { pair: part } }), walk: row({ pair: range(place[big], place[big] + size[big]) }) } }
        for (const [e, houses] of evenings.entries()) {
          const line = [...houses].sort((a, b) => place[a] - place[b]), spots = line.map((h) => place[h]), k = line.length, legs = line.map((x, i) => wayOf(nearer, x, line[(i + 1) % k])), long = legs.map((w) => w.length - 1), total = sum(long)
          const times = [...none], step = (w) => pairsOf(w).forEach(([a, b]) => { const v = Math.max(a, b); times[v] = (times[v] ?? 0) + 1 })
          if (e === 0 && k > 1) {
            yield { at: 'sort', say: `On the first evening ${open(houses)}. Sorted by their places the round goes ${line.join(', ')} and back to ${line[0]}.`, vars: { walked: 0 }, zoo: draw({ tone: { now: line } }), walk: row({ now: spots }) }
            let walked = 0
            for (const [i, w] of legs.entries()) {
              const x = line[i], y = line[(i + 1) % k], before = walked, mid = w.slice(1, -1)
              step(w); walked += long[i]
              yield { at: 'walk', say: `${i === k - 1 ? `Back to the first: from house ${x} to house ${y}` : `From house ${x} to house ${y}`} ${mid.length ? `over ${and(mid)} ` : ''}${long[i] === 1 ? 'it is 1 path' : `it is ${long[i]} paths`}.${i ? ` ${before} + ${long[i]} = ${walked}.` : ''}`, vars: { x, y, walked }, zoo: draw({ on: [...times], tone: { now: [x, y], pair: mid, kept: line.filter((h) => h !== x && h !== y && !mid.includes(h)) }, paths: { now: pairsOf(w) } }), walk: row({ now: [place[x], place[y]] }) }
            }
            out.push(total / 2)
            yield { at: 'half', say: `Each lit path was walked exactly twice, all others never. So half of the round counts: ${total} / 2 = ${many(total / 2, 'lit path')}.`, vars: { walked }, zoo: draw({ on: [...times], tone: { kept: line }, paths: { good: pathsOf(nearer, line) } }), walk: row({ good: spots }) }
          } else {
            legs.forEach(step); out.push(total / 2)
            yield { at: ['sort', 'walk', 'half'], say: k === 1 ? `On ${evening(e)} ${open(houses)}. The round has no path at all, so the answer is 0.` : `On ${evening(e)} the round goes ${line.join(', ')} and back. That is ${long.join(' + ')} = ${total}, and half of it is ${total / 2}.`, vars: { walked: total }, zoo: draw({ on: [...times], tone: { now: line }, paths: { good: pathsOf(nearer, line) } }), walk: row({ now: spots }) }
          }
        }
        yield { at: 'end', say: `The answers for the evenings: ${and(out)}.`, vars: {}, zoo: draw(), walk: row() }
        return out
      },
      code: {
        python: `
def paths_to_light(nearer, evenings):
    n = len(nearer)
    size, place, free = [1] * n, [0] * n, [1] * n
    for v in range(n - 1, 0, -1):
        size[nearer[v]] += size[v]            #@ size
    for v in range(1, n):
        place[v] = free[nearer[v]]            #@ place
        free[nearer[v]] += size[v]
        free[v] = place[v] + 1

    def paths(x, y):
        count = 0
        while x != y:
            if x > y:
                x = nearer[x]
            else:
                y = nearer[y]
            count += 1
        return count

    answer = []
    for houses in evenings:
        line = sorted(houses, key=lambda h: place[h])   #@ sort
        walked = 0
        for i, x in enumerate(line):
            y = line[(i + 1) % len(line)]
            walked += paths(x, y)             #@ walk
        answer.append(walked // 2)            #@ half
    return answer                             #@ end
`,
        js: `
function pathsToLight(nearer, evenings) {
  const n = nearer.length;
  const size = Array(n).fill(1), place = Array(n).fill(0), free = Array(n).fill(1);
  for (let v = n - 1; v > 0; v--) {
    size[nearer[v]] += size[v];               //@ size
  }
  for (let v = 1; v < n; v++) {
    place[v] = free[nearer[v]];               //@ place
    free[nearer[v]] += size[v];
    free[v] = place[v] + 1;
  }

  function paths(x, y) {
    let count = 0;
    while (x !== y) {
      if (x > y) x = nearer[x];
      else y = nearer[y];
      count++;
    }
    return count;
  }

  const answer = [];
  for (const houses of evenings) {
    const line = [...houses].sort((x, y) => place[x] - place[y]);   //@ sort
    let walked = 0;
    for (let i = 0; i < line.length; i++) {
      const y = line[(i + 1) % line.length];
      walked += paths(line[i], y);            //@ walk
    }
    answer.push(walked / 2);                  //@ half
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pathsToLight(int[] nearer, int[][] evenings) {
    int n = nearer.length;
    int[] size = new int[n], place = new int[n], free = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int v = n - 1; v > 0; v--) {
      size[nearer[v]] += size[v];                    //@ size
    }
    for (int v = 1; v < n; v++) {
      place[v] = free[nearer[v]];                    //@ place
      free[nearer[v]] += size[v];
      free[v] = place[v] + 1;
    }

    int[] answer = new int[evenings.length];
    for (int e = 0; e < evenings.length; e++) {
      List<Integer> line = new ArrayList<>();
      for (int h : evenings[e]) line.add(h);
      line.sort((x, y) -> place[x] - place[y]);      //@ sort
      int walked = 0;
      for (int i = 0; i < line.size(); i++) {
        int y = line.get((i + 1) % line.size());
        walked += paths(nearer, line.get(i), y);     //@ walk
      }
      answer[e] = walked / 2;                        //@ half
    }
    return answer;                                   //@ end
  }

  static int paths(int[] nearer, int x, int y) {
    int count = 0;
    while (x != y) {
      if (x > y) x = nearer[x];
      else y = nearer[y];
      count++;
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int paths(const vector<int>& nearer, int x, int y) {
  int count = 0;
  while (x != y) {
    if (x > y) x = nearer[x];
    else y = nearer[y];
    count++;
  }
  return count;
}

vector<int> pathsToLight(const vector<int>& nearer, const vector<vector<int>>& evenings) {
  int n = nearer.size();
  vector<int> size(n, 1), place(n), free(n, 1);
  for (int v = n - 1; v > 0; v--) {
    size[nearer[v]] += size[v];                      //@ size
  }
  for (int v = 1; v < n; v++) {
    place[v] = free[nearer[v]];                      //@ place
    free[nearer[v]] += size[v];
    free[v] = place[v] + 1;
  }

  vector<int> answer;
  for (vector<int> line : evenings) {
    sort(line.begin(), line.end(),                   //@ sort
         [&](int x, int y) { return place[x] < place[y]; });
    int walked = 0, k = line.size();
    for (int i = 0; i < k; i++) {
      walked += paths(nearer, line[i], line[(i + 1) % k]);   //@ walk
    }
    answer.push_back(walked / 2);                    //@ half
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'round-with-looked-up-ways',
      name: 'The same round with ways looked up',
      time: 'O((n + k) log n)', space: 'O(n log n)',
      cost: 'The table has about 15 rows of 20,000 numbers. After that each way of the round takes a few looks, however long it is: some 20,000 ways instead of up to 400 million paths.',
      idea: [
        'The round stays the same. Only the length of each way is looked up now, and not counted path by path.',
        '`depth` says how many paths a house is away from the gate. If the ways from `x` and `y` to the gate meet at depth `m`, the way from `x` to `y` has depth of `x` plus depth of `y`, minus twice `m`.',
        'The walk through the zoo knows this `m`. Between `x` and `y` it goes back to the house where they meet. That one had its place before, so it is not noted again: the next new house is one path farther out. So among the places after `x`, up to `y`, the smallest depth is `m` + 1.',
        'The table `low` gives the smallest depth of any stretch. Row 0 holds it for single places, row 1 for 2 in a row, row 2 for 4, and so on. `p` and `q` are the places of the two houses. One look from `p` + 1 and one that ends at `q` cover the stretch; they may overlap. The smaller number is `least`.',
      ],
      right: [
        'After `x` the walk finishes everything behind `x`, goes back to the meeting house and enters the branch with `y`. The first house of this branch lies one deeper than the meeting house. All others that it sees up to `y` lie at least as deep.',
        'If `x` itself is on the way from `y` to the gate, it is the meeting house. Then the walk goes from `x` one path out as well, and the same rule holds. For the way back to the first house take the stretch between the same two places, because the way is as long in both directions.',
      ],
      use: 'When there are very many evenings and long ways. The table is made once and serves every evening after that.',
      views: { zoo: { type: 'graph', label: 'the round through the open houses' }, table: { type: 'grid', label: 'houses in the walk, below: their depth' } },
      *steps({ nearer, evenings }) {
        const draw = plan(nearer), { n, depth, place, walk } = survey(nearer), out = [], table = (tone) => ({ rows: [walk.map((v) => depth[v])], left: ['depth'], top: walk, tone })
        yield { at: 'depth', say: 'The walk through the zoo is the same as before. In the table each house has its depth now: how many paths it is away from the gate.', vars: {}, zoo: draw({ tone: { now: [0] } }), table: table({ now: range(0, n).map((c) => [0, c]) }) }
        const three = walk.slice(1, 4), low = (list) => Math.min(...list.map((v) => depth[v]))
        if (n > 1) yield { at: 'low', say: `For stretches of 1, 2, 4 … places the smallest depth is worked out in advance. ${three.length === 3 ? `Houses ${three.join(', ')} then take two looks: ${three[0]}, ${three[1]} gives ${low(three.slice(0, 2))} and ${three[1]}, ${three[2]} gives ${low(three.slice(1))}, so ${low(three)}.` : 'After that any stretch takes two looks.'}`, vars: {}, zoo: draw(), table: table(three.length === 3 ? { pair: [[0, 1], [0, 2], [0, 3]] } : undefined) }
        for (const [e, houses] of evenings.entries()) {
          const line = [...houses].sort((a, b) => place[a] - place[b]), k = line.length, legs = line.map((x, i) => wayOf(nearer, x, line[(i + 1) % k])), long = legs.map((w) => w.length - 1), total = sum(long)
          if (e === 0 && k > 1) {
            yield { at: 'sort', say: `On the first evening ${open(houses)}. By their places the round goes ${line.join(', ')} and back to ${line[0]}.`, vars: { walked: 0 }, zoo: draw({ tone: { now: line } }), table: table({ now: line.map((h) => [0, place[h]]) }) }
            let walked = 0
            for (const [i, w] of legs.entries()) {
              const x = line[i], y = line[(i + 1) % k], from = Math.min(place[x], place[y]), to = Math.max(place[x], place[y]), stretch = range(from + 1, to + 1), least = Math.min(...stretch.map((q) => depth[walk[q]])), c = from + 1 + stretch.findIndex((q) => depth[walk[q]] === least)
              walked += long[i]
              const how = `${depth[x]} + ${depth[y]} − 2 · ${least - 1} = ${long[i]}`
              yield { at: ['least', 'walk'], say: i === 0 ? `House ${x} to house ${y}: after ${x}, up to ${y}, the smallest depth is ${least}. The walk came one path out from where they meet, so they meet at depth ${least - 1}: ${how}.` : i === k - 1 ? `Back from house ${x} to house ${y}, the first one. After ${walk[from]}, up to ${walk[to]}, the smallest depth is ${least}. So they meet at ${least - 1}: ${how}.` : `House ${x} to house ${y}: the smallest depth after ${x} is ${least}, so they meet at depth ${least - 1}: ${how}.`, vars: { x, y, least, walked }, zoo: draw({ tone: { now: [x, y], pair: w.slice(1, -1) }, paths: { now: pairsOf(w) } }), table: table({ now: [[0, from]], pair: stretch.filter((q) => q !== c).map((q) => [0, q]), good: [[0, c]] }) }
            }
            out.push(total / 2)
            yield { at: 'half', say: `The round has ${long.join(' + ')} = ${total} paths. Half of it is lit: ${total / 2}.`, vars: { walked }, zoo: draw({ tone: { kept: line }, paths: { good: pathsOf(nearer, line) } }), table: table({ good: line.map((h) => [0, place[h]]) }) }
          } else {
            out.push(total / 2)
            yield { at: k === 1 ? ['sort', 'half'] : ['sort', 'walk', 'half'], say: k === 1 ? `On ${evening(e)} ${open(houses)}. The round has no path, so the answer is 0.` : `On ${evening(e)} the round goes ${line.join(', ')} and back. Looked up, that is ${long.join(' + ')} = ${total}, and half of it is ${total / 2}.`, vars: { walked: total }, zoo: draw({ tone: { now: line }, paths: { good: pathsOf(nearer, line) } }), table: table({ now: line.map((h) => [0, place[h]]) }) }
          }
        }
        yield { at: 'end', say: `The answers for the evenings: ${and(out)}. No path was walked, all ways were looked up.`, vars: {}, zoo: draw(), table: table() }
        return out
      },
      code: {
        python: `
def paths_to_light(nearer, evenings):
    n = len(nearer)
    size, place, free, depth = [1] * n, [0] * n, [1] * n, [0] * n
    for v in range(n - 1, 0, -1):
        size[nearer[v]] += size[v]
    for v in range(1, n):
        place[v] = free[nearer[v]]
        free[nearer[v]] += size[v]
        free[v] = place[v] + 1
        depth[v] = depth[nearer[v]] + 1

    low = [[0] * n]
    for v in range(n):
        low[0][place[v]] = depth[v]           #@ depth
    half = 1
    while 2 * half <= n:
        last = low[-1]                        #@ low
        low.append([min(last[i], last[i + half]) for i in range(n - 2 * half + 1)])
        half *= 2

    def paths(x, y):
        p, q = sorted((place[x], place[y]))
        if p == q:
            return 0
        j = (q - p).bit_length() - 1
        least = min(low[j][p + 1], low[j][q + 1 - 2 ** j])   #@ least
        return depth[x] + depth[y] - 2 * (least - 1)

    answer = []
    for houses in evenings:
        line = sorted(houses, key=lambda h: place[h])   #@ sort
        walked = 0
        for i, x in enumerate(line):
            y = line[(i + 1) % len(line)]
            walked += paths(x, y)             #@ walk
        answer.append(walked // 2)            #@ half
    return answer                             #@ end
`,
        js: `
function pathsToLight(nearer, evenings) {
  const n = nearer.length, depth = Array(n).fill(0);
  const size = Array(n).fill(1), place = Array(n).fill(0), free = Array(n).fill(1);
  for (let v = n - 1; v > 0; v--) size[nearer[v]] += size[v];
  for (let v = 1; v < n; v++) {
    place[v] = free[nearer[v]];
    free[nearer[v]] += size[v];
    free[v] = place[v] + 1;
    depth[v] = depth[nearer[v]] + 1;
  }

  const low = [Array(n).fill(0)];
  for (let v = 0; v < n; v++) low[0][place[v]] = depth[v];   //@ depth
  for (let half = 1; 2 * half <= n; half *= 2) {
    const last = low[low.length - 1], row = [];              //@ low
    for (let i = 0; i + 2 * half <= n; i++) {
      row.push(Math.min(last[i], last[i + half]));
    }
    low.push(row);
  }

  function paths(x, y) {
    const p = Math.min(place[x], place[y]), q = Math.max(place[x], place[y]);
    if (p === q) return 0;
    const j = 31 - Math.clz32(q - p);
    const least = Math.min(low[j][p + 1], low[j][q + 1 - 2 ** j]);   //@ least
    return depth[x] + depth[y] - 2 * (least - 1);
  }

  const answer = [];
  for (const houses of evenings) {
    const line = [...houses].sort((x, y) => place[x] - place[y]);   //@ sort
    let walked = 0;
    for (let i = 0; i < line.length; i++) {
      const y = line[(i + 1) % line.length];
      walked += paths(line[i], y);            //@ walk
    }
    answer.push(walked / 2);                  //@ half
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] pathsToLight(int[] nearer, int[][] evenings) {
    int n = nearer.length;
    int[] size = new int[n], place = new int[n], free = new int[n], depth = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int v = n - 1; v > 0; v--) size[nearer[v]] += size[v];
    for (int v = 1; v < n; v++) {
      place[v] = free[nearer[v]];
      free[nearer[v]] += size[v];
      free[v] = place[v] + 1;
      depth[v] = depth[nearer[v]] + 1;
    }

    List<int[]> low = new ArrayList<>();
    low.add(new int[n]);
    for (int v = 0; v < n; v++) low.get(0)[place[v]] = depth[v];   //@ depth
    for (int half = 1; 2 * half <= n; half *= 2) {
      int[] last = low.get(low.size() - 1), row = new int[n - 2 * half + 1];   //@ low
      for (int i = 0; i < row.length; i++) row[i] = Math.min(last[i], last[i + half]);
      low.add(row);
    }

    int[] answer = new int[evenings.length];
    for (int e = 0; e < evenings.length; e++) {
      List<Integer> line = new ArrayList<>();
      for (int h : evenings[e]) line.add(h);
      line.sort((x, y) -> place[x] - place[y]);      //@ sort
      int walked = 0;
      for (int i = 0; i < line.size(); i++) {
        int y = line.get((i + 1) % line.size());
        walked += paths(place, depth, low, line.get(i), y);   //@ walk
      }
      answer[e] = walked / 2;                        //@ half
    }
    return answer;                                   //@ end
  }

  static int paths(int[] place, int[] depth, List<int[]> low, int x, int y) {
    int p = Math.min(place[x], place[y]), q = Math.max(place[x], place[y]);
    if (p == q) return 0;
    int j = 31 - Integer.numberOfLeadingZeros(q - p);
    int least = Math.min(low.get(j)[p + 1], low.get(j)[q + 1 - (1 << j)]);   //@ least
    return depth[x] + depth[y] - 2 * (least - 1);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> pathsToLight(const vector<int>& nearer, const vector<vector<int>>& evenings) {
  int n = nearer.size();
  vector<int> size(n, 1), place(n), free(n, 1), depth(n);
  for (int v = n - 1; v > 0; v--) size[nearer[v]] += size[v];
  for (int v = 1; v < n; v++) {
    place[v] = free[nearer[v]];
    free[nearer[v]] += size[v];
    free[v] = place[v] + 1;
    depth[v] = depth[nearer[v]] + 1;
  }

  vector<vector<int>> low = {vector<int>(n)};
  for (int v = 0; v < n; v++) low[0][place[v]] = depth[v];   //@ depth
  for (int half = 1; 2 * half <= n; half *= 2) {
    vector<int> last = low.back(), row;              //@ low
    for (int i = 0; i + 2 * half <= n; i++) row.push_back(min(last[i], last[i + half]));
    low.push_back(row);
  }

  auto paths = [&](int x, int y) {
    int p = min(place[x], place[y]), q = max(place[x], place[y]), j = 0;
    if (p == q) return 0;
    while ((2 << j) <= q - p) j++;
    int least = min(low[j][p + 1], low[j][q + 1 - (1 << j)]);   //@ least
    return depth[x] + depth[y] - 2 * (least - 1);
  };

  vector<int> answer;
  for (vector<int> line : evenings) {
    sort(line.begin(), line.end(),                   //@ sort
         [&](int x, int y) { return place[x] < place[y]; });
    int walked = 0, k = line.size();
    for (int i = 0; i < k; i++) {
      walked += paths(line[i], line[(i + 1) % k]);   //@ walk
    }
    answer.push_back(walked / 2);                    //@ half
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lights the way to the gate as well',
      js: `
function pathsToLight(nearer, evenings) {
  return evenings.map((houses) => {
    const lit = new Set();
    for (const h of houses) for (let v = h; v > 0 && !lit.has(v); v = nearer[v]) lit.add(v);
    return lit.size;
  });
}
`,
    },
    {
      name: 'Goes round in the order of the house numbers',
      js: `
function pathsToLight(nearer, evenings) {
  const paths = (x, y) => { let c = 0; while (x !== y) { if (x > y) x = nearer[x]; else y = nearer[y]; c++; } return c; };
  return evenings.map((houses) => {
    const line = [...houses].sort((x, y) => x - y);
    let walked = 0;
    line.forEach((x, i) => { walked += paths(x, line[(i + 1) % line.length]); });
    return walked / 2;
  });
}
`,
    },
    {
      name: 'Adds the ways from house to house and leaves out the way back',
      js: `
function pathsToLight(nearer, evenings) {
  const n = nearer.length, size = Array(n).fill(1), place = [0], free = [1];
  for (let v = n - 1; v > 0; v--) size[nearer[v]] += size[v];
  for (let v = 1; v < n; v++) { place[v] = free[nearer[v]]; free[nearer[v]] += size[v]; free[v] = place[v] + 1; }
  const paths = (x, y) => { let c = 0; while (x !== y) { if (x > y) x = nearer[x]; else y = nearer[y]; c++; } return c; };
  return evenings.map((houses) => {
    const line = [...houses].sort((x, y) => place[x] - place[y]);
    let walked = 0;
    for (let i = 1; i < line.length; i++) walked += paths(line[i - 1], line[i]);
    return walked;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Lighting the way to the gate', text: 'The numbers in `nearer` lead to the gate, so it is tempting to follow them to the end. But if all open houses lie in one part of the zoo, nobody has to go to the gate. The ways end where the houses meet.', wrong: 'Lights the way to the gate as well', shows: { nearer: [-1, 0, 1, 1], evenings: [[2, 3]] } },
    { title: 'Visiting the houses in any order', text: 'With three open houses any order gives the right number, so a small test shows nothing. With four the watchman may run back and forth between two parts, and then some paths are walked four times.', wrong: 'Goes round in the order of the house numbers', shows: { nearer: [-1, 0, 0, 1, 2, 1, 2], evenings: [[3, 4, 5, 6]] } },
    { title: 'Forgetting the way back', text: 'Without the last way to the first house some paths are walked once and others twice. Then the sum says nothing any more, neither whole nor halved.', wrong: 'Adds the ways from house to house and leaves out the way back', shows: { nearer: [-1, 0, 0, 0], evenings: [[1, 2, 3]] } },
  ],
  questions: [
    { q: 'Does it matter at which open house the round begins?', a: 'No. A round has no beginning. If you start one house later, the same ways are walked, only the last one becomes the first.' },
    { q: 'Why does any order do with three houses?', a: 'Because there is only one round through three houses: you can begin elsewhere or go in the other direction, but the three ways stay the same. With four houses there are three different rounds, and they may differ in length.' },
    { q: 'What if one more house opens during the evening?', a: 'Find its place among the open houses, say between `x` and `y`. The way from `x` to `y` is replaced by the two ways over the new house. Half of the difference is the number of paths that have to be lit in addition.' },
    { q: 'What if the paths have different lengths?', a: 'Let `depth` hold the length of the way to the gate. The table still compares by number of paths, but it keeps the house itself. The next house towards the gate from there is the meeting house, and its length is taken away twice. Then half of the round is the total length of the lit paths.' },
    { q: 'Can I get the crossings between the open houses too?', a: 'Yes. Every two neighbours in the sorted line meet at one house. Together with these meeting houses you have a small tree with less than twice as many houses as are open. It is often called a virtual tree, and many questions about a few chosen nodes are answered on it.' },
  ],
  related: ['common-ancestor-for-many-pairs', 'distance-between-many-pairs', 'longest-way-while-the-tree-grows', 'how-many-ways-use-each-line', 'size-of-every-subtree'],
}
