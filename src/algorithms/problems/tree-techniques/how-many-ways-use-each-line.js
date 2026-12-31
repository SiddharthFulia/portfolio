const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const kids = (list) => `${list.length === 1 ? 'child' : 'children'} ${and(list)}`
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
// For every child its strings: who is at the other end, and which string it is
const linksOf = (strings) => { const links = range(0, strings.length + 1).map(() => []); strings.forEach(([a, b], i) => { links[a]?.push([b, i]); links[b]?.push([a, i]) }); return links }
// From one child to all others, without the string `cut`
function search(links, start, cut = -1) {
  const before = links.map(() => -1), by = links.map(() => -1), order = [start]
  for (let i = 0; i < order.length; i++) for (const [w, s] of links[order[i]]) if (s !== cut && w !== before[order[i]]) { before[w] = order[i]; by[w] = s; order.push(w) }
  return { before, by, order }
}
const wayBack = (before, v) => { const way = [v]; while (before[v] >= 0) way.push(v = before[v]); return way }
const pairsOf = (way) => way.slice(1).map((v, i) => [way[i], v])
// Where the children stand: the longest row goes up and down in a zigzag, all others hang outwards from it
function zigzag(strings) {
  const links = linksOf(strings), rowFrom = (v) => { const { before, order } = search(links, v); return wayBack(before, order.at(-1)) }
  const row = rowFrom(rowFrom(0)[0]), pos = [], end = [-9, -9]
  row.forEach((v, i) => {
    const side = i % 2, own = []
    let col = 0
    const hang = (x, from, y) => { const next = links[x].map(([w]) => w).filter((w) => w !== from && !row.includes(w)); next.forEach((w) => hang(w, x, y + 1)); const c = next.length ? (pos[next[0]][0] + pos[next.at(-1)][0]) / 2 : col++; pos[x] = [c, side ? y : 1 - y]; own.push(x); return c }
    const c = hang(v, -1, 1), left = Math.max(end[side] + 1 + c, i ? pos[row[i - 1]][0] + 1 : 0)
    for (const x of own) pos[x][0] += left - c
    end[side] = left - c + col - 1
  })
  return pos
}
// The net as a drawing, with a number on each string that has one
const net = (strings) => { const nodes = range(0, strings.length + 1), pos = zigzag(strings); return ({ on = [], ...state } = {}) => ({ nodes, pos, edges: strings.map(([a, b], i) => (on[i] === undefined ? [a, b] : [a, b, on[i]])), ...state }) }

export default {
  rank: 796,
  title: 'How many ways use each line',
  known: ['edge betweenness'],
  also: ['count paths through each edge of a tree', 'contribution of every edge', 'paths that cross an edge'],
  level: 'medium',
  tags: ['tree', 'counting', 'depth-first search', 'topological order'],
  topics: ['trees', 'graph-traversal'],
  about: 'Any two nodes of a tree are joined by exactly one way. Say for each line how many of these ways run over it.',

  task: [
    'Children have built tin can telephones: strings from window to window, with a can at each end. The children are numbered from 0, and `strings` lists the strings as pairs `[a, b]`. They form no circle, and nobody is left out. So there is always one child more than there are strings, and between any two of them there is exactly one way.',
    'One evening every child talks once with every other child. Those in between pass on what they hear, so a talk uses each string on the way between the two. Return for every string, in the order of the list, how many talks used it.',
  ],
  call: {
    name: 'talksOnStrings',
    takes: { strings: { type: 'int[][]', label: 'Strings', min: 0, max: 19999, least: 0, upTo: 19999, most: 7 } },
    gives: 'int[]',
    valid({ strings }) {
      const n = strings.length + 1
      if (strings.some((s) => s.length !== 2)) return 'Each string joins two children.'
      if (strings.some((s) => s.some((v) => v >= n))) return `With ${many(n - 1, 'string')} there are only the children 0 to ${n - 1}.`
      const links = linksOf(strings), seen = new Set([0]), order = [0]
      for (const v of order) for (const [w] of links[v]) if (!seen.has(w)) { seen.add(w); order.push(w) }
      if (order.length < n) return 'The strings form a circle somewhere, or leave out a child. Exactly one way has to lead from each child to each other one.'
      return undefined
    },
  },
  examples: [
    { in: { strings: [[4, 0], [0, 2], [5, 0], [1, 4], [3, 1]] }, out: [9, 5, 5, 8, 5], why: 'Cut the string between child 4 and child 0. Then 4, 1 and 3 are on one side, 0, 2 and 5 on the other. Each of the three talks with each of the other three over this string, and that makes 9 talks.' },
    { in: { strings: [[1, 0], [1, 2], [2, 3]] }, out: [3, 4, 3], why: 'Four children in a row. The string in the middle has two on each side: 2 · 2 = 4 talks. An outer one has a single child behind it, and that child talks with the 3 others.' },
    { in: { strings: [[2, 0], [2, 1], [3, 2], [2, 4]] }, out: [4, 4, 4, 4], why: 'Child 2 is in the middle. Each outer child has 4 talks, and all of them go over its only string.' },
  ],
  limits: [
    { is: '0 to 19,999 strings', so: '20,000 children have almost 200 million talks. Following each one from string to string takes far too long.' },
  ],
  hints: [
    'Think of scissors. Cut one single string: which two children can still talk with each other, and which cannot any more?',
    'Say 2 children are on one side of the cut and 4 on the other. How many talks have one child here and one there?',
    'So you need the size of one side for every string. A child with only one string knows it at once. What does its neighbour know as soon as it has heard from everybody but one?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'children and their strings' } },
    *steps({ strings }) {
      const show = net(strings), { before } = search(linksOf(strings), 2), draw = (say, tone = {}, paths = {}, on) => ({ say, net: show({ tone, paths, on }) })
      yield draw('Six children and five strings. Each child talks with 5 others, and each talk belongs to two children. So there are 6 · 5 / 2 = 15 talks.')
      yield draw('Child 2 talks with child 5. They have no string between them, so child 0 passes on what it hears. This talk uses two strings.', { now: [2, 5], pair: [0] }, { pair: [[0, 2], [5, 0]] })
      yield draw('No talk has a longer way than the one between child 2 and child 3. It uses four strings.', { now: [2, 3], pair: wayBack(before, 3).slice(1, -1) }, { pair: pairsOf(wayBack(before, 3)) })
      yield draw('The talk between child 5 and child 4 passes child 0 too. But it does not touch the string to child 2, so it does not count there.', { now: [5, 4], pair: [0], bad: [2] }, { pair: [[5, 0], [4, 0]], bad: [[0, 2]] })
      yield draw('Over the string between child 4 and child 0 went 9 of the 15 talks. Such a number is wanted for every string.', { good: [4, 0] }, { good: [[4, 0]] }, [9])
      yield draw('Return the numbers in the order in which the strings stand in the list: 9, 5, 5, 8, 5.', {}, { good: strings }, [9, 5, 5, 8, 5])
    },
  },
  cases: [
    { name: 'A single child', in: { strings: [] } },
    { name: 'Two children', in: { strings: [[1, 0]] } },
    { name: 'Two groups, one string between them', in: { strings: [[0, 1], [0, 2], [0, 3], [3, 4], [3, 5]] } },
    { name: 'A row, numbered from the middle outwards', in: { strings: [[0, 1], [2, 0], [1, 3], [4, 2], [3, 5]] } },
    { name: 'Child 0 at the far end', in: { strings: [[4, 2], [1, 3], [2, 1], [0, 4]] } },
    { name: 'Many children around a short row', in: { strings: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [6, 1]] } },
    { name: 'One arm is longer than the others', in: { strings: [[0, 1], [0, 2], [1, 3], [0, 4], [1, 5], [4, 6]] } },
    { name: 'A row of thirty', in: { strings: range(0, 29).map((i) => [i + 1, i]) } },
    { name: 'Everybody has two further out', in: { strings: range(1, 31).map((i) => [(i - 1) >> 1, i]) } },
  ],
  large: [300, 19999],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(0, 7) : n, near = r.chance(0.5), names = r.shuffle(range(0, count + 1))
    return { strings: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ strings: range(0, n).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'follow-every-talk',
      name: 'Follow every talk',
      time: 'O(n² · d)', space: 'O(n)',
      cost: 'There are about n² / 2 talks, and each uses up to d strings, the length of the longest way. In one long row with 20,000 children that makes more than a million million steps.',
      idea: [
        'Do what the question says. Take each pair of children `a` and `b` once, find the way between them, and add 1 in `talks` for each string on it.',
        'To find the ways from `a`, search outwards: first its neighbours, then their neighbours. `waiting` lists the children that were reached. For each of them `before` says who came before, and `by` over which string.',
        'So from any `b` you can go back to `a`, from one child `v` to the next. `links` holds for each child its strings: the neighbour `w`, and the place `i` of the string in the list.',
      ],
      right: 'Between two children there is only one way, so the search finds it, whichever turn it takes first. Each pair is taken once, because the second child always has the larger number. So every talk is counted on all of its strings and on no other.',
      use: 'To check a quicker way with a few children. It also tells you who passed on what.',
      growth: false,
      views: { net: { type: 'graph', label: 'on each string: talks so far' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), n = links.length, talks = strings.map(() => 0)
        yield { at: 'begin', say: n === 1 ? 'There is only one child. Nobody talks, and there is no string to count for.' : `Wanted is for each string how many talks used it. Follow the ${many((n * (n - 1)) / 2, 'talk')} one after the other. All numbers begin at 0.`, net: show({ on: talks }) }
        // The talks of child 0 one by one, those of each further child together in one step
        for (let a = 0; a < n - 1; a++) {
          const { before, by } = search(links, a), used = []
          for (let b = a + 1; b < n; b++) {
            const way = wayBack(before, b), mid = way.slice(1, -1).reverse()
            for (const v of way.slice(0, -1)) talks[by[v]]++
            used.push(...pairsOf(way))
            if (a === 0) yield { at: ['way', 'add'], say: mid.length ? `Child 0 talks with child ${b}, and ${kids(mid)} ${mid.length === 1 ? 'passes' : 'pass'} it on. Add 1 to the ${mid.length + 1} strings on the way.` : `Child 0 and child ${b} have a string of their own. Only this one gets 1 more.`, vars: { a, b }, net: show({ on: talks, tone: { now: [a, b], pair: mid }, paths: { now: pairsOf(way) } }) }
          }
          const rest = range(a + 1, n)
          if (a > 0) yield { at: ['way', 'add'], say: a === 1 ? `Now child 1. Its talk with child 0 is counted already, so ${kids(rest)} ${rest.length === 1 ? 'is' : 'are'} left. Each talk adds 1 to every string on its way.` : `Child ${a} has ${kids(rest)} left. ${rest.length === 1 ? 'This talk too' : 'Again each talk'} adds 1 to every string on its way.`, vars: { a, b: n - 1 }, net: show({ on: talks, tone: { now: [a], pair: rest }, paths: { now: used } }) }
        }
        if (n > 1) yield { at: 'end', say: `All talks are followed. The strings in the order of the list: ${talks.join(', ')}. Some strings were walked over again and again.`, net: show({ on: talks, paths: { good: strings } }) }
        return talks
      },
      code: {
        python: `
def talks_on_strings(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for i, (a, b) in enumerate(strings):
        links[a].append((b, i))
        links[b].append((a, i))

    talks = [0] * (n - 1)                     #@ begin
    for a in range(n):
        before, by = [-1] * n, [-1] * n
        waiting = [a]
        for v in waiting:
            for w, i in links[v]:
                if w != before[v]:
                    before[w], by[w] = v, i
                    waiting.append(w)
        for b in range(a + 1, n):             #@ way
            v = b
            while v != a:
                talks[by[v]] += 1             #@ add
                v = before[v]
    return talks                              #@ end
`,
        js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  strings.forEach(([a, b], i) => {
    links[a].push([b, i]);
    links[b].push([a, i]);
  });

  const talks = Array(n - 1).fill(0);         //@ begin
  for (let a = 0; a < n; a++) {
    const before = Array(n).fill(-1), by = Array(n).fill(-1);
    const waiting = [a];
    for (let k = 0; k < waiting.length; k++) {
      const v = waiting[k];
      for (const [w, i] of links[v]) {
        if (w === before[v]) continue;
        before[w] = v;
        by[w] = i;
        waiting.push(w);
      }
    }
    for (let b = a + 1; b < n; b++) {         //@ way
      for (let v = b; v !== a; v = before[v]) {
        talks[by[v]]++;                       //@ add
      }
    }
  }
  return talks;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] talksOnStrings(int[][] strings) {
    int n = strings.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int i = 0; i < n - 1; i++) {
      links.get(strings[i][0]).add(new int[]{strings[i][1], i});
      links.get(strings[i][1]).add(new int[]{strings[i][0], i});
    }

    int[] talks = new int[n - 1];                    //@ begin
    for (int a = 0; a < n; a++) {
      int[] before = new int[n], by = new int[n], waiting = new int[n];
      before[a] = -1;
      waiting[0] = a;
      for (int k = 0, end = 1; k < end; k++) {
        int v = waiting[k];
        for (int[] link : links.get(v)) {
          if (link[0] == before[v]) continue;
          before[link[0]] = v;
          by[link[0]] = link[1];
          waiting[end++] = link[0];
        }
      }
      for (int b = a + 1; b < n; b++) {              //@ way
        for (int v = b; v != a; v = before[v]) {
          talks[by[v]]++;                            //@ add
        }
      }
    }
    return talks;                                    //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> talksOnStrings(const vector<vector<int>>& strings) {
  int n = strings.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (int i = 0; i < n - 1; i++) {
    links[strings[i][0]].push_back({strings[i][1], i});
    links[strings[i][1]].push_back({strings[i][0], i});
  }

  vector<int> talks(n - 1);                          //@ begin
  for (int a = 0; a < n; a++) {
    vector<int> before(n, -1), by(n, -1), waiting = {a};
    for (size_t k = 0; k < waiting.size(); k++) {
      int v = waiting[k];
      for (auto [w, i] : links[v]) {
        if (w == before[v]) continue;
        before[w] = v;
        by[w] = i;
        waiting.push_back(w);
      }
    }
    for (int b = a + 1; b < n; b++) {                //@ way
      for (int v = b; v != a; v = before[v]) {
        talks[by[v]]++;                              //@ add
      }
    }
  }
  return talks;                                      //@ end
}
`,
      },
    },
    {
      id: 'cut-each-string',
      name: 'Cut each string and count both sides',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each string a walk through one side, and that can be nearly all children. With 20,000 in one row it makes about 200 million steps.',
      idea: [
        'Turn the question round. Do not ask which strings a talk uses, ask which talks a string gets. Take one string and cut it in your mind. All strings together are one net, and now it falls into two sides, because there is no other way around.',
        'Two children on the same side can still talk, so they never needed this string. Two on different sides cannot, so their talk went over it. With 2 children here and 4 there, each of the 2 talks with each of the 4: 2 · 4 = 8 talks.',
        'So only one number is missing: how many children are on one side. A small helper starts at one end `a` of the string and walks to everybody it can reach without going over to `b`. They are listed in `side`, and `before` says from whom it came, so that it never turns back. Their number is `here`, all the rest are on the other side.',
      ],
      right: 'With the string cut, there is no way from one side to the other: a second way would have closed a circle before. So every talk between the sides needed the string. And two children on one side have their only way inside of this side. Therefore the product counts each talk that used the string, and no other one.',
      use: 'When you want the number for a few strings only. The multiplication is what matters, the quicker way below needs it too.',
      views: { net: { type: 'graph', label: 'the two sides of a string' }, table: { type: 'grid', label: 'every cell is one talk over the string' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), n = links.length, talks = []
        if (n === 1) { yield { at: 'end', say: 'There is only one child and no string. So the list of answers is empty.', net: show(), table: { rows: [['']] } }; return talks }
        for (const [i, [a, b]] of strings.entries()) {
          const one = search(links, a, i).order, side = [...one].sort((x, y) => x - y), other = range(0, n).filter((v) => !side.includes(v)), here = side.length, there = n - here
          const inside = (list) => strings.filter(([x, y], j) => j !== i && list.includes(x) && list.includes(y))
          const look = (tone, paths) => show({ on: talks, tone, paths: { bad: [[a, b]], ...paths } }), sides = look({ pair: side, good: other }, { pair: inside(side), good: inside(other) })
          // The smaller side stands on the left, so that the table stays low
          const [left, top] = here <= there ? [side, other] : [other, side], table = (full) => ({ rows: left.map((_, r) => top.map((__, c) => (full ? r * top.length + c + 1 : ''))), left, top })
          if (i === 0) yield { at: 'begin', say: `How many talks used the string between ${a} and ${b}? Cut it. The net falls into two sides, because there is no other way around.`, vars: {}, net: sides, table: table() }
          if (i === 0) yield { at: 'walk', say: `${here === 1 ? `Child ${a} is alone on its side` : `From child ${a} you still reach ${kids(one.slice(1).sort((x, y) => x - y))}, so ${here} children are on this side`}. On the other side ${there === 1 ? 'is' : 'are'} ${n} − ${here} = ${there}.`, vars: { here, there }, net: sides, table: table() }
          if (i === 0) {
            const [c, d] = here > 1 ? [side[0], side.at(-1)] : [other[0], other.at(-1)]
            if (n > 2) yield { at: [], say: `Child ${c} and child ${d} are on the same side. They still reach each other without the cut string, so their talk never used it.`, vars: { here, there }, net: look({ now: [c, d] }, { now: pairsOf(wayBack(search(links, c).before, d)) }), table: table() }
            yield { at: [], say: `Child ${side.at(-1)} and child ${other.at(-1)} are on different sides. They cannot reach each other any more, so their talk used the string.`, vars: { here, there }, net: look({ now: [side.at(-1), other.at(-1)] }, {}), table: table() }
          }
          talks.push(here * there)
          const done = { vars: { here, there }, net: show({ on: talks, tone: { pair: side, good: other }, paths: { now: [[a, b]], pair: inside(side), good: inside(other) } }), table: table(true) }
          if (i === 0) yield { at: 'times', say: `${here === 1 ? 'The one child' : `Each of the ${here}`} on this side talks with ${there === 1 ? 'the one' : `each of the ${there}`} on the other side. That is ${here} · ${there} = ${many(here * there, 'talk')} over this string.`, ...done }
          else yield { at: ['walk', 'times'], say: `Cut the string between ${a} and ${b}. ${here === 1 ? `Child ${a} is alone on its side` : `Child ${a} and all it still reaches are ${here} children`}, on the other side ${there === 1 ? 'is' : 'are'} ${n} − ${here} = ${there}. That makes ${here} · ${there} = ${many(here * there, 'talk')}.`, ...done }
        }
        yield { at: 'end', say: `That was the last string. The numbers in the order of the list: ${talks.join(', ')}.`, vars: {} }
        return talks
      },
      code: {
        python: `
def talks_on_strings(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for a, b in strings:
        links[a].append(b)
        links[b].append(a)

    def children_on_this_side(a, b):
        before = [-1] * n
        before[a] = b
        side = [a]
        for v in side:
            for w in links[v]:
                if w != before[v]:
                    before[w] = v
                    side.append(w)
        return len(side)

    talks = []                                #@ begin
    for a, b in strings:
        here = children_on_this_side(a, b)    #@ walk
        talks.append(here * (n - here))       #@ times
    return talks                              #@ end
`,
        js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of strings) {
    links[a].push(b);
    links[b].push(a);
  }

  const before = new Int32Array(n), side = new Int32Array(n);
  function childrenOnThisSide(a, b) {
    let end = 1;
    before[a] = b;
    side[0] = a;
    for (let k = 0; k < end; k++) {
      const v = side[k];
      for (let j = 0; j < links[v].length; j++) {
        const w = links[v][j];
        if (w === before[v]) continue;
        before[w] = v;
        side[end++] = w;
      }
    }
    return end;
  }

  const talks = [];                           //@ begin
  for (const [a, b] of strings) {
    const here = childrenOnThisSide(a, b);    //@ walk
    talks.push(here * (n - here));            //@ times
  }
  return talks;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] talksOnStrings(int[][] strings) {
    int n = strings.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : strings) {
      links.get(s[0]).add(s[1]);
      links.get(s[1]).add(s[0]);
    }

    int[] talks = new int[n - 1];                    //@ begin
    for (int i = 0; i < n - 1; i++) {
      int here = childrenOnThisSide(links, strings[i][0], strings[i][1]);   //@ walk
      talks[i] = here * (n - here);                  //@ times
    }
    return talks;                                    //@ end
  }

  static int childrenOnThisSide(List<List<Integer>> links, int a, int b) {
    int[] before = new int[links.size()], side = new int[links.size()];
    int end = 1;
    before[a] = b;
    side[0] = a;
    for (int k = 0; k < end; k++) {
      int v = side[k];
      for (int w : links.get(v)) {
        if (w == before[v]) continue;
        before[w] = v;
        side[end++] = w;
      }
    }
    return end;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int childrenOnThisSide(const vector<vector<int>>& links, int a, int b) {
  vector<int> before(links.size()), side = {a};
  before[a] = b;
  for (size_t k = 0; k < side.size(); k++) {
    int v = side[k];
    for (int w : links[v]) {
      if (w == before[v]) continue;
      before[w] = v;
      side.push_back(w);
    }
  }
  return side.size();
}

vector<int> talksOnStrings(const vector<vector<int>>& strings) {
  int n = strings.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& s : strings) {
    links[s[0]].push_back(s[1]);
    links[s[1]].push_back(s[0]);
  }

  vector<int> talks;                                 //@ begin
  for (const vector<int>& s : strings) {
    int here = childrenOnThisSide(links, s[0], s[1]);   //@ walk
    talks.push_back(here * (n - here));              //@ times
  }
  return talks;                                      //@ end
}
`,
      },
    },
    {
      id: 'let-the-children-count',
      name: 'Let the children count over the strings',
      time: 'O(n)', space: 'O(n)',
      cost: 'Over each string goes one report. For that every child looks at its own strings once, together about 2n looks for n children.',
      idea: [
        'A talk uses a string exactly when its two children are on different sides of it. So count both sides and multiply. But nobody has to walk through a whole side for that. The children tell each other over the strings how many they are.',
        'A child with a single string begins. Nobody is behind it, so it reports 1, itself. `known` says of how many children each one knows, itself included. Whoever gets a report adds it there.',
        '`silent` counts the strings of a child over which no report has gone yet. A child `v` with only one silent string left joins the list `ready`. It reports all it knows to the child `w` at the other end.',
        'This number is one side of the string, the other side is all the rest. So the product goes into `talks` at once. The place `i` of the string in the list stands beside `w` in `links`, and a 0 in `talks` means: still silent.',
      ],
      right: [
        'When a child reports, it has heard over all its other strings. Those reports hold everybody behind it, and nobody twice, because there are no circles. So the number is right.',
        'And it never stops too early. As long as a string is silent, walk from it along silent strings, never back. Without a circle this walk has to end, and where it ends there is a child with only one silent string. That one can report. So in the end every string has carried one report.',
      ],
      use: 'For all strings at once. You need no first child from which everything is counted. The same way of reporting adds up other things too, such as the weight or the money on one side.',
      views: { net: { type: 'graph', label: 'beside each child: how many it knows' } },
      *steps({ strings }) {
        const links = linksOf(strings), show = net(strings), n = links.length, known = Array(n).fill(1), silent = links.map((l) => l.length), ready = range(0, n).filter((v) => silent[v] === 1), talks = strings.map(() => undefined), used = []
        const draw = (at, say, tone = {}, paths = {}, vars = {}) => ({ at, say, vars, net: show({ on: talks, notes: known, tone, paths: { kept: [...used], ...paths } }) })
        if (n === 1) { yield draw('end', 'There is only one child and no string. So the list of answers is empty.'); return [] }
        yield draw('begin', 'Wanted is for each string how many children are on one side. The children count that themselves. At first each one knows of 1 child, itself.')
        yield draw('ready', `${kids(ready).replace('c', 'C')} have only one string each. Nobody is behind them, so each can report at once that it is 1 child.`, { now: ready })
        for (const v of ready) {
          const link = links[v].find(([, i]) => talks[i] === undefined)
          if (!link) { yield draw('look', `Child ${v} is next. But all of its strings have carried a report already, so there is nothing left to say.`, { now: [v] }, {}, { v }); continue }
          const [w, i] = link, s = known[v], behind = search(links, v, i).order
          talks[i] = s * (n - s)
          yield draw(['look', 'times'], `Child ${v} reports ${s} to child ${w}. So ${s === 1 ? '1 child is' : `${s} children are`} on this side of the string and ${n} − ${s} = ${n - s} on the other: ${s} · ${n - s} = ${many(talks[i], 'talk')}.`, { now: [v], pair: behind.slice(1) }, { now: [[v, w]] }, { v, w })
          known[w] += s; silent[w]--
          used.push([v, w])
          const next = silent[w] === 1
          if (next) ready.push(w)
          yield draw(next ? ['hear', 'next'] : 'hear', `Child ${w} knew of ${many(known[w] - s, 'child', 'children')} and now knows of ${known[w]}. ${next ? 'Only one silent string is left there, so it is ready to report too.' : silent[w] === 0 ? 'It has heard over all of its strings, so that is everybody.' : `It still has ${silent[w]} silent strings, without any report. So it has to wait.`}`, { [next ? 'good' : 'now']: [w] }, {}, { v, w })
        }
        yield draw('end', `Every string has carried one report, and that was enough. The numbers in the order of the list: ${talks.join(', ')}.`, {}, { kept: [], good: strings })
        return talks
      },
      code: {
        python: `
def talks_on_strings(strings):
    n = len(strings) + 1
    links = [[] for _ in range(n)]
    for i, (a, b) in enumerate(strings):
        links[a].append((b, i))
        links[b].append((a, i))

    known = [1] * n                               #@ begin
    silent = [len(ends) for ends in links]
    talks = [0] * (n - 1)
    ready = [v for v in range(n) if silent[v] == 1]   #@ ready
    for v in ready:
        for w, i in links[v]:
            if talks[i] == 0:                     #@ look
                talks[i] = known[v] * (n - known[v])   #@ times
                known[w] += known[v]              #@ hear
                silent[w] -= 1
                if silent[w] == 1:
                    ready.append(w)               #@ next
    return talks                                  #@ end
`,
        js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  strings.forEach(([a, b], i) => {
    links[a].push([b, i]);
    links[b].push([a, i]);
  });

  const known = Array(n).fill(1);                 //@ begin
  const silent = links.map((list) => list.length);
  const talks = Array(n - 1).fill(0), ready = [];
  for (let v = 0; v < n; v++) if (silent[v] === 1) ready.push(v);   //@ ready
  for (let k = 0; k < ready.length; k++) {
    const v = ready[k];
    for (const [w, i] of links[v]) {
      if (talks[i] > 0) continue;                 //@ look
      talks[i] = known[v] * (n - known[v]);       //@ times
      known[w] += known[v];                       //@ hear
      silent[w]--;
      if (silent[w] === 1) ready.push(w);         //@ next
    }
  }
  return talks;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] talksOnStrings(int[][] strings) {
    int n = strings.length + 1;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int i = 0; i < n - 1; i++) {
      links.get(strings[i][0]).add(new int[]{strings[i][1], i});
      links.get(strings[i][1]).add(new int[]{strings[i][0], i});
    }

    int[] known = new int[n], silent = new int[n], talks = new int[n - 1];
    Arrays.fill(known, 1);                           //@ begin
    int[] ready = new int[n];
    int end = 0;
    for (int v = 0; v < n; v++) {
      silent[v] = links.get(v).size();
      if (silent[v] == 1) ready[end++] = v;          //@ ready
    }
    for (int k = 0; k < end; k++) {
      int v = ready[k];
      for (int[] link : links.get(v)) {
        int w = link[0], i = link[1];
        if (talks[i] > 0) continue;                  //@ look
        talks[i] = known[v] * (n - known[v]);        //@ times
        known[w] += known[v];                        //@ hear
        silent[w]--;
        if (silent[w] == 1) ready[end++] = w;        //@ next
      }
    }
    return talks;                                    //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> talksOnStrings(const vector<vector<int>>& strings) {
  int n = strings.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (int i = 0; i < n - 1; i++) {
    links[strings[i][0]].push_back({strings[i][1], i});
    links[strings[i][1]].push_back({strings[i][0], i});
  }

  vector<int> known(n, 1), silent(n), talks(n - 1), ready;   //@ begin
  for (int v = 0; v < n; v++) {
    silent[v] = links[v].size();
    if (silent[v] == 1) ready.push_back(v);          //@ ready
  }
  for (size_t k = 0; k < ready.size(); k++) {
    int v = ready[k];
    for (auto [w, i] : links[v]) {
      if (talks[i] > 0) continue;                    //@ look
      talks[i] = known[v] * (n - known[v]);          //@ times
      known[w] += known[v];                          //@ hear
      silent[w]--;
      if (silent[w] == 1) ready.push_back(w);        //@ next
    }
  }
  return talks;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies how many strings the two ends have',
      js: `
function talksOnStrings(strings) {
  const own = Array(strings.length + 1).fill(0);
  for (const [a, b] of strings) { own[a]++; own[b]++; }
  return strings.map(([a, b]) => own[a] * own[b]);
}
`,
    },
    {
      name: 'Takes the child with the larger number for the outer one',
      js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, inner = Array(n).fill(-1), size = Array(n).fill(1);
  for (const [a, b] of strings) inner[Math.max(a, b)] = Math.min(a, b);
  for (let v = n - 1; v > 0; v--) if (inner[v] >= 0) size[inner[v]] += size[v];
  return strings.map(([a, b]) => { const s = size[Math.max(a, b)]; return s * (n - s); });
}
`,
    },
    {
      name: 'Leaves out the talks of the two children at the string itself',
      js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of strings) { links[a].push(b); links[b].push(a); }
  const count = (v, from) => { const side = [[v, from]]; for (const [x, p] of side) for (const w of links[x]) if (w !== p) side.push([w, x]); return side.length; };
  return strings.map(([a, b]) => { const s = count(a, b); return (s - 1) * (n - s - 1); });
}
`,
    },
    {
      name: 'Counts each talk from both of its children',
      js: `
function talksOnStrings(strings) {
  const n = strings.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of strings) { links[a].push(b); links[b].push(a); }
  const count = (v, from) => { const side = [[v, from]]; for (const [x, p] of side) for (const w of links[x]) if (w !== p) side.push([w, x]); return side.length; };
  return strings.map(([a, b]) => { const s = count(a, b); return 2 * s * (n - s); });
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the two ends of a string', text: 'How many strings child `a` and child `b` have says little. Behind one of these strings there may be a single child, or a thousand. Count everybody on a side, not only the neighbours.', wrong: 'Multiplies how many strings the two ends have', shows: { strings: [[0, 1], [1, 2], [2, 3], [3, 4]] } },
    { title: 'Trusting the numbers of the children', text: 'The child with the larger number need not be further out. In a row 0, 3, 1, 2 child 3 sits between two others. Find out by a walk or by reports who is behind a string.', wrong: 'Takes the child with the larger number for the outer one', shows: { strings: [[0, 3], [3, 1], [1, 2]] } },
    { title: 'Forgetting the two at the string', text: 'The children at the two ends of the string have talks of their own, and these go over it as well. So each end belongs to its side when you count.', wrong: 'Leaves out the talks of the two children at the string itself', shows: { strings: [[0, 1]] } },
    { title: 'Counting every talk twice', text: 'If you go through all children and for each through all others, you meet each talk two times, once from either child. Multiplying the two sides has each pair only once, so nothing has to be doubled.', wrong: 'Counts each talk from both of its children', shows: { strings: [[0, 1], [1, 2]] } },
  ],
  questions: [
    { q: 'Does it matter which side of the string I count?', a: 'No. With s children on one side there are n − s on the other, if n are all children. The product is the same whichever you began with. That is why the reports may go in any direction.' },
    { q: 'Which string gets the most talks?', a: 'The one that divides the children most evenly. With 6 children 3 · 3 = 9 is more than 2 · 4 = 8 or 1 · 5 = 5. It need not be near the child with the most strings, but one of its ends is always the balance point of the net: the child without which no part has more than half of all.' },
    { q: 'What do all the numbers add up to?', a: 'To the lengths of all ways together, because a talk over three strings adds 1 to three numbers. In the first example 9 + 5 + 5 + 8 + 5 = 32. Divided by the 15 talks, a way has about 2.1 strings on average, and nobody had to measure a single one.' },
    { q: 'What is edge betweenness?', a: 'The name for this number in networks of any shape: how many shortest ways run over a line. A line with a large number often joins two groups that have little to do with each other. Cutting such lines is one way to find the groups.' },
    { q: 'What if several children live behind one window?', a: 'Let `known` begin with the number of children at that window in place of 1, and in the product put the number of all children in place of `n`. The sides are then sums of these numbers, and two children at the same window need no string for their talk.' },
    { q: 'Does it work if the strings form a circle?', a: 'No. Then cutting one string of the circle does not divide the net, and there are two ways to choose from. For such nets one searches from every child and counts the shortest ways.' },
  ],
  related: ['size-of-every-subtree', 'sum-of-distances-to-all-nodes', 'balance-point-of-a-tree', 'lines-between-chosen-nodes'],
}
