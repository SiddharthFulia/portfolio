const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// The climbers as they hang on climber 0: who is next towards 0, who comes behind, and how many hang on each one
function party(ropes) {
  const n = ropes.length + 1, links = range(0, n).map(() => []), back = Array(n).fill(-1), order = [0], size = Array(n).fill(1)
  for (const [a, b] of ropes) { links[a]?.push(b); links[b]?.push(a) }
  const met = Array(n).fill(false)
  met[0] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; back[w] = v; order.push(w) }
  for (const v of order.slice(1).reverse()) size[back[v]] += size[v]
  return { n, links, back, order, size }
}
function hang(ropes) {
  const p = party(ropes), cells = range(0, p.n), kids = cells.map(() => [])
  for (const v of p.order.slice(1)) kids[p.back[v]].push(v)
  const behind = (v) => [v, ...kids[v].flatMap(behind)]
  // The groups that are left when the ropes of `cut` are untied, each rope named by its outer climber
  const groups = (cut) => { const top = Array(p.n).fill(0); for (const v of p.order.slice(1)) top[v] = cut.includes(v) ? v : top[p.back[v]]; return [0, ...cut].map((t) => cells.filter((v) => top[v] === t)) }
  return { ...p, kids, behind, groups, tree: (tone = {}, notes) => ({ cells, kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
const TREE = { type: 'tree', label: 'climbers, each line is a rope' }

export default {
  rank: 14004,
  title: 'Cut a tree into even groups',
  also: ['even forest', 'remove edges so that every component is even', 'maximum number of edges to cut for even components'],
  level: 'easy',
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'depth-first search', 'counting'],
  topics: ['trees', 'graph-traversal'],
  about: 'Climbers are roped together, and the hut has only double rooms. How many ropes can be untied so that every group is even?',

  task: [
    'A party of climbers is tied together with ropes, each between two of them. The ropes form no circle, and nobody is left alone: along the ropes you get from each climber to every other one. `ropes` lists them as pairs `[a, b]`. The climbers are numbered from 0, so there is always one more of them than there are ropes.',
    'The hut has only double rooms, and who is roped together sleeps on the same floor. So some ropes are untied, and the party falls into groups. Each group has to have an even number of climbers.',
    'Return the largest number of ropes that can be untied. Groups may be of any size, and it is fine to untie none at all. If it is not possible in any way, return -1.',
  ],
  call: {
    name: 'mostUntied',
    takes: { ropes: { type: 'int[][]', label: 'Ropes between climbers', min: 0, max: 99999, least: 0, upTo: 99999, most: 9 } },
    gives: 'int',
    valid({ ropes }) {
      const n = ropes.length + 1
      if (ropes.some((r) => r.length !== 2)) return 'Each rope joins two climbers.'
      if (ropes.some((r) => r.some((v) => v >= n))) return `With ${many(n - 1, 'rope')} there are only the climbers 0 to ${n - 1}.`
      if (party(ropes).order.length < n) return 'The ropes form a circle somewhere, or a climber is not tied to the others.'
      return undefined
    },
  },
  examples: [
    { in: { ropes: [[5, 2], [0, 5], [1, 0], [5, 6], [1, 4], [3, 6], [7, 1]] }, out: 2, why: 'Untie 5 and 6 and also 0 and 5. The groups are 3 and 6, then 2 and 5, and the other four. Four groups of two are not possible: 4 and 7 both hang on climber 1 alone.' },
    { in: { ropes: [[3, 5], [5, 0], [0, 6], [6, 2], [0, 4], [1, 4]] }, out: -1, why: 'Seven climbers never fall into even groups, however they are tied together.' },
    { in: { ropes: [[2, 0], [2, 1], [2, 3]] }, out: 0, why: 'Whoever unties climber 0, 1 or 3 leaves that one alone. But the four together are an even group already.' },
  ],
  limits: [
    { is: '0 to 99,999 ropes', so: 'With 100,000 climbers you cannot count the people on one side anew for every rope.' },
  ],
  hints: [
    'If you untie a rope, the party falls into two parts. When can this rope go, if it is the only one?',
    'Suppose two ropes could each go alone. What does untying the first one change about the number of people on both sides of the second?',
    'So each rope can be judged by itself: is the number of climbers behind it even? How do you get these numbers for all ropes without counting anyone twice?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ ropes }) {
      const { tree, groups, behind } = hang(ropes), draw = (say, tone) => ({ say, tree: tree(tone) })
      yield draw('Eight climbers on seven ropes. They have to fall into groups of 2, 4, 6 or 8.', {})
      yield draw('Untie climber 2, and he is alone. With 7 others on the other side neither part is even.', { bad: [2], kept: [0, 1, 3, 4, 5, 6, 7] })
      yield draw('Untie the rope between 0 and 1: 3 climbers on one side, 5 on the other. That does not work either.', { bad: behind(1), kept: [0, 2, 3, 5, 6] })
      yield draw('Untie the rope between 5 and 6: 2 and 6 climbers. Both are even.', { good: groups([6])[1], pair: groups([6])[0] })
      yield draw('Untie the one between 0 and 5 as well. Three even groups, and no further rope can go. The answer is 2.', { good: groups([6, 5])[1], now: groups([6, 5])[2], pair: groups([6, 5])[0] })
    },
  },
  hidden: [
    { name: 'One climber alone', in: { ropes: [] }, breaks: 'Returning 0 because there is no rope. One climber is an odd group, so the answer is -1.', catches: ['Does not ask whether the number is odd'] },
    { name: 'Two climbers', in: { ropes: [[1, 0]] }, breaks: 'Counting the climbers behind somebody without this one. Behind climber 1 is nobody, and 0 looks even.', catches: ['Leaves out the climber himself', 'Counts one rope too many'] },
    { name: 'Five in a row', in: { ropes: [[0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Counting the even parts without a look at the whole. Two ropes have an even part behind them, but five climbers cannot be split.', catches: ['Does not ask whether the number is odd'] },
    { name: 'Four who belong together', in: { ropes: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5]] }, breaks: 'Looking only for groups of two. Behind climber 2 hang three who cannot be alone, so these four go together.', catches: ['Unties only groups of exactly two', 'Takes it for granted that pairs are possible'] },
    { name: 'One holds them all', in: { ropes: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5]] }, breaks: 'Half the climbers less one is only the best case. Here nobody can be untied from climber 3, and the answer is 0.', catches: ['Takes it for granted that pairs are possible'] },
    { name: 'Climber 0 at the end', in: { ropes: [[2, 3], [1, 2], [0, 1]] }, breaks: 'Counting the whole party as one of the even parts. No rope leads from climber 0 to anybody further on.', catches: ['Counts one rope too many'] },
    { name: 'A thousand by chance', size: 1000, make: 'random', breaks: 'Wrong turns in a mixed tree, where nearly every kind of branch occurs.', catches: ['Unties only groups of exactly two', 'Leaves out the climber himself'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ ropes: range(1, n).map((i) => [i, i - 1]) }), want: ({ ropes: { length: n } }) => (n % 2 ? (n + 1) / 2 - 1 : -1), breaks: 'Counting one side anew for each rope, on average 50,000 climbers. And a recursion 100,000 climbers deep.', catches: ['walk-behind-every-rope'] },
    { name: 'Largest size, one holds them all', size: 100000, make: (r, n) => ({ ropes: r.shuffle(range(1, n)).map((i) => [i, 0]) }), want: ({ ropes: { length: n } }) => (n % 2 ? 0 : -1), breaks: 'Going through all neighbours of climber 0 again for each rope. There are 99,999 of them.', catches: ['walk-behind-every-rope', 'Takes it for granted that pairs are possible'] },
    { name: 'Largest size, threes on a long rope', size: 100000, make: (r, n) => { const even = n & ~1, names = r.shuffle(range(0, even)); return { ropes: range(1, even).map((i) => [names[i % 4 === 2 || i % 4 === 3 ? i - (i % 4) + 1 : i - (i % 4 === 0 ? 4 : 1)], names[i]]) } }, breaks: 'Long ways and side branches together, with mixed numbers, so that nothing can be read from the numbers.', catches: ['walk-behind-every-rope', 'Unties only groups of exactly two'] },
  ],
  random(r, n = r.int(1, 10)) {
    const count = r.chance(n > 10 ? 1 : 0.75) ? n + (n % 2 ? (n < 10 ? 1 : -1) : 0) : n, near = r.chance(0.5), names = r.shuffle(range(0, count))
    return { ropes: r.shuffle(range(1, count).map((i) => { const pair = [names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)], names[i]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ ropes: range(1, n & ~1).map((i) => [i, i - 1]) }),

  approaches: [
    {
      id: 'walk-behind-every-rope',
      name: 'Count one side for every rope',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n − 1 ropes a walk counts the climbers on one side. In a row of 100,000 that is 50,000 on average, 5 billion in all.',
      idea: [
        'With an odd number of climbers it never works, because even groups always add up to an even number. So that comes first.',
        'Otherwise take each rope and untie it in your mind. Walk from one of its two ends to everybody who can still be reached, and count them. If that is an even number, the other side is even as well, and the rope can go.',
      ],
      right: 'A rope with an odd number on one side can never go: whatever else is untied on this side, its even groups could not add up to an odd number. And all ropes with an even side can go together. Each one has an even number of people behind it, so a group that is left is an even number less some even numbers, and that stays even.',
      use: 'For small parties, or to see why each rope may be judged by itself.',
      views: { tree: TREE },
      *steps({ ropes }) {
        const { n, back, tree, behind } = hang(ropes), all = range(0, n)
        if (n % 2) { yield { at: 'odd', say: `${many(n, 'climber')} ${n === 1 ? 'is' : 'are'} an odd number. Even groups cannot add up to that, so the answer is -1.`, vars: { climbers: n }, tree: tree({ bad: all }) }; return -1 }
        let cuts = 0
        const gone = []
        yield { at: 'begin', say: `${n} climbers, an even number, so it is possible. Now take each rope and count the people on one side of it.`, vars: { cuts }, tree: tree() }
        for (const [a, b] of ropes) {
          const side = back[b] === a ? behind(b) : all.filter((v) => !behind(a).includes(v)), even = side.length % 2 === 0
          if (even) { cuts++; gone.push([a, b]) }
          yield { at: ['count', ...(even ? ['cut'] : [])], say: `The rope between ${a} and ${b}: on the side of ${b} ${side.length === 1 ? 'there is 1 climber' : `there are ${side.length} climbers`}. ${even ? `Even on both sides, so it can go. That makes ${cuts}.` : 'Odd on both sides, so it stays.'}`, vars: { a, b, side: side.length, cuts }, tree: tree({ [even ? 'good' : 'bad']: side }) }
        }
        yield { at: 'end', say: `${cuts === 0 ? 'No rope' : cuts === 1 ? 'One rope' : `${cuts} ropes`} can be untied${cuts > 1 ? ', all at the same time' : ''}.`, vars: { cuts }, tree: tree() }
        return cuts
      },
      code: {
        python: `
def most_untied(ropes):
    links = [[] for _ in range(len(ropes) + 1)]
    for a, b in ropes:
        links[a].append(b)
        links[b].append(a)
    if len(links) % 2 == 1:
        return -1                                 #@ odd
    cuts = 0                                      #@ begin
    for a, b in ropes:
        side, waiting = 0, [(b, a)]
        while waiting:
            v, back = waiting.pop()
            side += 1                             #@ count
            for w in links[v]:
                if w != back:
                    waiting.append((w, v))
        if side % 2 == 0:
            cuts += 1                             #@ cut
    return cuts                                   #@ end
`,
        js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) {
    links[a].push(b);
    links[b].push(a);
  }
  if (links.length % 2 === 1) return -1;          //@ odd
  let cuts = 0;                                   //@ begin
  for (const [a, b] of ropes) {
    const waiting = [[b, a]];
    let side = 0;
    while (waiting.length > 0) {
      const [v, back] = waiting.pop();
      side++;                                     //@ count
      for (const w of links[v]) {
        if (w !== back) waiting.push([w, v]);
      }
    }
    if (side % 2 === 0) cuts++;                   //@ cut
  }
  return cuts;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostUntied(int[][] ropes) {
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i <= ropes.length; i++) links.add(new ArrayList<>());
    for (int[] r : ropes) {
      links.get(r[0]).add(r[1]);
      links.get(r[1]).add(r[0]);
    }
    if (links.size() % 2 == 1) return -1;         //@ odd
    int cuts = 0;                                 //@ begin
    for (int[] r : ropes) {
      Deque<int[]> waiting = new ArrayDeque<>();
      waiting.push(new int[] {r[1], r[0]});
      int side = 0;
      while (!waiting.isEmpty()) {
        int[] now = waiting.pop();
        side++;                                   //@ count
        for (int w : links.get(now[0])) {
          if (w != now[1]) waiting.push(new int[] {w, now[0]});
        }
      }
      if (side % 2 == 0) cuts++;                  //@ cut
    }
    return cuts;                                  //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

int mostUntied(const vector<vector<int>>& ropes) {
  vector<vector<int>> links(ropes.size() + 1);
  for (const vector<int>& r : ropes) {
    links[r[0]].push_back(r[1]);
    links[r[1]].push_back(r[0]);
  }
  if (links.size() % 2 == 1) return -1;           //@ odd
  int cuts = 0;                                   //@ begin
  for (const vector<int>& r : ropes) {
    vector<pair<int, int>> waiting = {{r[1], r[0]}};
    int side = 0;
    while (!waiting.empty()) {
      auto [v, back] = waiting.back();
      waiting.pop_back();
      side++;                                     //@ count
      for (int w : links[v]) {
        if (w != back) waiting.push_back({w, v});
      }
    }
    if (side % 2 == 0) cuts++;                    //@ cut
  }
  return cuts;                                    //@ end
}
`,
      },
    },
    {
      id: 'count-from-the-outside',
      name: 'Count from the outside inwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk puts the climbers in order, a second one hands each number on once. 100,000 climbers need some 300,000 small steps.',
      idea: [
        'Hold the party by climber 0 and let it hang down. Then each rope belongs to the climber at its lower end, and the question is how many people hang there, this one included.',
        'These numbers need no walks of their own. Somebody at the very end has 1. Everybody else has 1 and what those right below have. So begin at the outermost climbers and hand each number to the one above.',
        'If the number of a climber is even, the rope above can go. Climber 0 has no rope above, so there is nothing to untie.',
      ],
      right: 'A climber hands on the number only after everybody below has done so, because the order of the walk is taken backwards. So each number is complete when it is looked at. It is added above even when the rope goes: an even number more or less changes nothing about odd and even, so the ropes above are judged the same either way.',
      use: 'For all questions that ask for each line of a tree what lies behind it: a number, a sum, a largest value.',
      views: { tree: { type: 'tree', label: 'below each: how many hang there' } },
      *steps({ ropes }) {
        const { n, back, order, tree, kids, groups } = hang(ropes), all = range(0, n)
        if (n % 2) { yield { at: 'odd', say: `${many(n, 'climber')}, an odd number. No even groups are possible: -1.`, vars: { climbers: n }, tree: tree({ bad: all }, all.map(() => '')) }; return -1 }
        const size = Array(n).fill(1), notes = all.map(() => ''), cut = []
        let cuts = 0
        for (const v of all) if (!kids[v].length) notes[v] = 1
        yield { at: 'begin', say: 'Hold the party by climber 0. At the ends hangs 1 climber each. Begin there and go inwards.', vars: { cuts }, tree: tree({ now: all.filter((v) => !kids[v].length) }, [...notes]) }
        // Climbers at the ends, one after the other in the walk, are taken together: none of their ropes can go
        for (let i = n - 1; i > 0; i--) {
          const v = order[i], ends = [v]
          if (!kids[v].length) { while (i > 1 && !kids[order[i - 1]].length) ends.push(order[--i]) }
          const even = size[v] % 2 === 0
          for (const w of ends) size[back[w]] += size[w]
          for (const w of ends) if (kids[back[w]].length) notes[back[w]] = size[back[w]]
          if (even) { cuts++; cut.push(v) }
          const up = [...new Set(ends.map((w) => back[w]))]
          yield { at: [...(even ? ['cut'] : []), 'add'], say: !kids[v].length ? `${said(ends)} ${ends.length === 1 ? 'hangs' : 'hang'} at the end. 1 is odd, so ${ends.length === 1 ? 'the rope stays' : 'these ropes stay'}. Hand the 1 on to ${said(up)}.` : `Below ${v}, with itself, hang ${size[v]}. ${even ? `Even, so the rope to ${back[v]} can go.` : `Odd, so the rope to ${back[v]} stays.`} Hand the ${size[v]} on all the same.`, vars: { cuts }, tree: tree({ [even ? 'good' : 'now']: ends, pair: up }, [...notes]) }
        }
        const parts = groups(cut), tones = ['pair', 'good', 'now', 'kept']
        yield { at: 'end', say: cuts ? `${many(cuts, 'rope')} can go, and ${cuts + 1} even groups are left.` : 'No rope can go. The whole party stays together.', vars: { cuts }, tree: tree(Object.fromEntries(parts.slice(0, 4).map((g, i) => [tones[i], g])), [...notes]) }
        return cuts
      },
      code: {
        python: `
def most_untied(ropes):
    links = [[] for _ in range(len(ropes) + 1)]
    for a, b in ropes:
        links[a].append(b)
        links[b].append(a)
    if len(links) % 2 == 1:
        return -1                                 #@ odd
    back = [-1] * len(links)
    order = [0]
    for v in order:
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                order.append(w)
    size = [1] * len(links)                       #@ begin
    cuts = 0                                      #@ begin
    for v in reversed(order[1:]):
        if size[v] % 2 == 0:
            cuts += 1                             #@ cut
        size[back[v]] += size[v]                  #@ add
    return cuts                                   #@ end
`,
        js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) {
    links[a].push(b);
    links[b].push(a);
  }
  if (links.length % 2 === 1) return -1;          //@ odd
  const back = links.map(() => -1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w === back[v]) continue;
      back[w] = v;
      order.push(w);
    }
  }
  const size = links.map(() => 1);                //@ begin
  let cuts = 0;                                   //@ begin
  for (let i = order.length - 1; i > 0; i--) {
    const v = order[i];
    if (size[v] % 2 === 0) cuts++;                //@ cut
    size[back[v]] += size[v];                     //@ add
  }
  return cuts;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostUntied(int[][] ropes) {
    int n = ropes.length + 1, end = 1, cuts = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] r : ropes) {
      links.get(r[0]).add(r[1]);
      links.get(r[1]).add(r[0]);
    }
    if (n % 2 == 1) return -1;                    //@ odd
    int[] back = new int[n], order = new int[n], size = new int[n];
    back[0] = -1;
    for (int i = 0; i < end; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == back[v]) continue;
        back[w] = v;
        order[end++] = w;
      }
    }
    Arrays.fill(size, 1);                         //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];
      if (size[v] % 2 == 0) cuts++;               //@ cut
      size[back[v]] += size[v];                   //@ add
    }
    return cuts;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostUntied(const vector<vector<int>>& ropes) {
  int n = ropes.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& r : ropes) {
    links[r[0]].push_back(r[1]);
    links[r[1]].push_back(r[0]);
  }
  if (n % 2 == 1) return -1;                      //@ odd
  vector<int> back(n, -1), order = {0};
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == back[v]) continue;
      back[w] = v;
      order.push_back(w);
    }
  }
  vector<int> size(n, 1);                         //@ begin
  int cuts = 0;                                   //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];
    if (size[v] % 2 == 0) cuts++;                 //@ cut
    size[back[v]] += size[v];                     //@ add
  }
  return cuts;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes it for granted that pairs are possible',
      js: `
function mostUntied(ropes) {
  const n = ropes.length + 1;
  return n % 2 ? -1 : n / 2 - 1;
}
`,
    },
    {
      name: 'Does not ask whether the number is odd',
      js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) { links[a].push(b); links[b].push(a); }
  const back = links.map(() => -1), order = [0], size = links.map(() => 1);
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let cuts = 0;
  for (const v of order.slice(1).reverse()) { if (size[v] % 2 === 0) cuts++; size[back[v]] += size[v]; }
  return cuts;
}
`,
    },
    {
      name: 'Counts one rope too many',
      js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) { links[a].push(b); links[b].push(a); }
  if (links.length % 2) return -1;
  const back = links.map(() => -1), order = [0], size = links.map(() => 1);
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let cuts = 0;
  for (const v of order.reverse()) { if (size[v] % 2 === 0) cuts++; if (v) size[back[v]] += size[v]; }
  return cuts;
}
`,
    },
    {
      name: 'Unties only groups of exactly two',
      js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) { links[a].push(b); links[b].push(a); }
  if (links.length % 2) return -1;
  const back = links.map(() => -1), order = [0], size = links.map(() => 1);
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let cuts = 0;
  for (const v of order.slice(1).reverse()) { if (size[v] === 2) cuts++; else size[back[v]] += size[v]; }
  return cuts;
}
`,
    },
    {
      name: 'Leaves out the climber himself',
      js: `
function mostUntied(ropes) {
  const links = Array.from({ length: ropes.length + 1 }, () => []);
  for (const [a, b] of ropes) { links[a].push(b); links[b].push(a); }
  if (links.length % 2) return -1;
  const back = links.map(() => -1), order = [0], size = links.map(() => 1);
  for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
  let cuts = 0;
  for (const v of order.slice(1).reverse()) { if ((size[v] - 1) % 2 === 0) cuts++; size[back[v]] += size[v]; }
  return cuts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Half the climbers, less one', text: 'Groups of two would be best, but the ropes decide whether that works. Two climbers who hang on the same one can never be in two groups of two with that one.', wrong: 'Takes it for granted that pairs are possible', shows: { ropes: [[2, 0], [2, 1], [2, 3]] } },
    { title: 'Forgetting the odd party', text: 'With five climbers there are ropes with two behind them, and the count is not 0. But on the other side three are left, and no cut mends that. Look at the whole number first.', wrong: 'Does not ask whether the number is odd', shows: { ropes: [[0, 2], [2, 4], [0, 1], [0, 3]] } },
    { title: 'Counting climber 0 as well', text: 'With an even party the number of climber 0 is even too. But there is no rope above this one. Count only the others, or take one off in the end.', wrong: 'Counts one rope too many', shows: { ropes: [[1, 0]] } },
    { title: 'Being afraid of the order', text: 'Somebody unties a rope and then counts everybody anew, because the numbers above have changed. They have, but only by an even number. Whether they are odd or even stays as it was.' },
  ],
  questions: [
    { q: 'Does it matter who the party is held by?', a: 'No. With an even party both sides of a rope are even or both are odd. So it makes no difference which side you count, and each climber may be the one on top.' },
    { q: 'Is there only one best way to untie?', a: 'Yes. Every rope with an odd side has to stay in any solution, and all others can go together. So the largest choice is just these others, and there is no second one of the same size.' },
    { q: 'What if the groups had to be a multiple of three?', a: 'The same thought works: if the whole number is a multiple of three, each rope with such a number behind it can go. The sizes only change by multiples of three, and that does not change the remainder.' },
    { q: 'And if all groups must have the same size k?', a: 'Then the rope above a climber goes when exactly k hang there, after the groups cut off below are taken away. In this case you must not hand their number on. It works out only if every number is k or smaller on the way.' },
  ],
  related: ['size-of-every-subtree', 'how-many-ways-use-each-line', 'balance-point-of-a-tree'],
}
