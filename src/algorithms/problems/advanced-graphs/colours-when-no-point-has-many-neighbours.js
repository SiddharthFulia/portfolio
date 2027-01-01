const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const nearby = (n, close) => { const near = upTo(n).map(() => []); for (const [a, b] of close) { near[a].push(b); near[b].push(a) } return near }
const potsFor = (n, close) => Math.max(...nearby(n, close).map((x) => x.length)) + 1
const firstFree = (taken) => { let pot = 0; while (taken.includes(pot)) pot++; return pot }
// In the first sample the hives stand so that no two lines cross
const MEADOW = { '6;0,1;0,3;0,4;1,2;1,4;2,5;3,5;4,5': [[0, 0], [1.2, 0], [2.4, 0], [0, 1.5], [1.2, 0.8], [2.4, 1.5]] }
function painter(n, close) {
  const pos = MEADOW[[n, ...close].join(';')]
  // Red lines: both ends are painted alike
  return (paint, tone = {}, paths = {}) => {
    const clash = close.filter(([a, b]) => paint[a] >= 0 && paint[a] === paint[b])
    return { nodes: upTo(n), edges: close, ...(pos ? { pos } : {}), notes: Object.fromEntries(paint.flatMap((p, i) => (p < 0 ? [] : [[i, `pot ${p}`]]))), tone, paths: { ...paths, bad: clash } }
  }
}
const shelf = (pots, taken = [], chosen = []) => ({ cells: upTo(pots), tone: { gone: upTo(pots).filter((p) => taken.includes(p)), good: chosen } })
const linesOf = (hive, others) => others.map((x) => [hive, x])
const MEADOW_VIEW = { type: 'graph', label: 'a line: the two hives stand close' }

export default {
  rank: 469,
  title: 'One more colour than neighbours',
  known: ['greedy graph colouring'],
  also: ['greedy coloring', 'graph coloring with maximum degree plus one colors', 'delta plus one coloring'],
  level: 'medium',
  tags: ['graph', 'greedy', 'hash set', 'counting'],
  topics: ['graphs'],
  about: 'Colour a network so that linked points differ. You have one colour more than the busiest point has neighbours.',

  task: [
    'Bees find their way home by the colour of the hive. If two hives close to each other look the same, many bees fly into the wrong one. A beekeeper has `n` hives, numbered from 0 to `n - 1`, and the list `close` names all pairs that stand close to each other.',
    'She counts for each hive how many others stand close to it. The largest of these numbers is `d`. Then she buys `d + 1` pots of paint, each of a different colour, numbered from 0 to `d`.',
    'Paint each hive from one pot, so that **two hives that stand close never get the same one**. Return a list with the number of the pot for each hive. Any list that keeps to the rule is right, and not every pot has to be used.',
  ],
  call: {
    name: 'paintHives',
    takes: {
      n: { type: 'int', label: 'Hives', min: 1, max: 50000, most: 7 },
      close: { type: 'int[][]', label: 'Pairs that stand close', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'int[]',
    valid({ n, close }) {
      if (close.some((pair) => pair.length !== 2)) return 'Each entry needs two hives, such as [0, 3].'
      const far = close.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no hive ${far}. With ${n} ${n === 1 ? 'hive' : 'hives'} the last one is ${n - 1}.`
      if (close.some(([a, b]) => a === b)) return 'A pair needs two different hives.'
      if (new Set(close.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < close.length) return 'Name each pair only once.'
    },
  },
  same: (got, want, { n, close }) => {
    if (!Array.isArray(got) || got.length !== n) return false
    const pots = potsFor(n, close)
    return got.every((p) => Number.isInteger(p) && p >= 0 && p < pots) && close.every(([a, b]) => got[a] !== got[b])
  },
  examples: [
    { in: { n: 6, close: [[0, 1], [0, 3], [0, 4], [1, 2], [1, 4], [2, 5], [3, 5], [4, 5]] }, out: [0, 1, 0, 1, 2, 3], why: 'Hives 0, 1, 4 and 5 have three neighbours each, so there are four pots. No line has the same pot at both ends.' },
    { in: { n: 3, close: [[2, 0], [1, 2], [0, 1]] }, out: [0, 1, 2], why: 'Each hive stands close to both others. So all three pots are needed.' },
    { in: { n: 5, close: [[0, 3], [3, 1], [1, 4], [4, 2]] }, out: [0, 0, 0, 1, 1], why: 'The hives form the row 0, 3, 1, 4, 2. There would be three pots, but two are enough.' },
  ],
  limits: [
    { is: '1 to 50,000 hives', so: 'You can look at each hive, but not at all ways to paint them: with four pots there are 4 · 4 · 4 · … of them.' },
    { is: '0 to 100,000 pairs', so: 'For each hive you may look at its own neighbours, but not go through the whole list of pairs again.' },
  ],
  hints: [
    'Take one hive whose neighbours are all painted already. In the worst case, how many pots are ruled out for it?',
    'It has at most d neighbours, and there are d + 1 pots. Does it matter in which order you paint the hives?',
  ],
  asks: {
    views: { meadow: MEADOW_VIEW, pots: { type: 'set', label: 'pots of paint' } },
    *steps({ n, close }) {
      const draw = painter(n, close), none = Array(n).fill(-1)
      yield { say: 'Six hives in a meadow. A line joins two that stand close to each other.', meadow: draw(none), pots: { cells: [] } }
      yield { say: 'Hive 4 has three neighbours: 0, 1 and 5. No hive has more. So d = 3, and there are 3 + 1 = 4 pots of paint.', meadow: draw(none, { now: [4], pair: [0, 1, 5] }, { pair: linesOf(4, [0, 1, 5]) }), pots: shelf(4) }
      yield { say: 'Here 0 and 4 are both painted from pot 0, and they stand close. Their bees would mix up the hives.', meadow: draw([0, -1, -1, -1, 0, -1], { bad: [0, 4] }), pots: shelf(4) }
      yield { say: 'Hives 0 and 2 may look the same. There is no line between them.', meadow: draw([0, -1, 0, -1, -1, -1], { good: [0, 2] }), pots: shelf(4) }
      yield { say: 'Now each line has two different ends. Return the pot of each hive: [0, 1, 0, 1, 2, 3].', meadow: draw([0, 1, 0, 1, 2, 3], { good: upTo(6) }), pots: shelf(4) }
    },
  },
  hidden: [
    { name: 'One hive', in: { n: 1, close: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'No hive stands close to another', in: { n: 4, close: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One hive in the middle of the others', in: { n: 6, close: [[5, 0], [1, 5], [5, 2], [3, 5], [5, 4]] }, breaks: 'Code that repaints with the next pot without looking at the other neighbours.', catches: ['Repaints with the next pot without looking at the other neighbours'] },
    { name: 'Everyone close to everyone', in: { n: 4, close: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] }, breaks: 'Code that uses only as many pots as there are neighbours.', catches: ['Uses only as many pots as there are neighbours'] },
    { name: 'A ring of five', in: { n: 5, close: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Code that always takes a pot above those of the neighbours.', catches: ['Always takes a pot above those of the neighbours', 'Repaints with the next pot without looking at the other neighbours', 'Uses only as many pots as there are neighbours'] },
    { name: 'A long row', in: { n: 7, close: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] }, breaks: 'Code that always takes a pot above those of the neighbours.', catches: ['Always takes a pot above those of the neighbours'] },
    { name: 'Two groups and one hive alone', in: { n: 6, close: [[0, 2], [2, 5], [5, 0], [1, 4]] }, breaks: 'Code that deals out the pots in turn.', catches: ['Deals out the pots in turn', 'Repaints with the next pot without looking at the other neighbours', 'Uses only as many pots as there are neighbours'] },
    { name: 'Two hives in the middle of four', in: { n: 6, close: [[4, 0], [4, 1], [4, 2], [4, 3], [5, 0], [5, 1], [5, 2], [5, 3], [4, 5]] }, breaks: 'Code that repaints with the next pot without looking at the other neighbours.', catches: ['Repaints with the next pot without looking at the other neighbours'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Go through all ways to paint” runs out of time here.', catches: ['count-through-all-paintings', 'Deals out the pots in turn', 'Always takes a pot above those of the neighbours', 'Repaints with the next pot without looking at the other neighbours'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go through all ways to paint” runs out of time here.', catches: ['count-through-all-paintings', 'Always takes a pot above those of the neighbours', 'Repaints with the next pot without looking at the other neighbours', 'Uses only as many pots as there are neighbours'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 6), close = []
    if (!n) {
      const chance = r.pick([0.3, 0.6, 0.8])
      for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) if (r.chance(chance)) close.push(r.chance(0.5) ? [a, b] : [b, a])
      return { n: size, close: r.shuffle(close).slice(0, 12) }
    }
    const seen = new Set()
    for (let k = 0; k < 2 * n; k++) {
      const a = r.int(0, n - 1), b = r.int(0, n - 1), key = Math.min(a, b) * n + Math.max(a, b)
      if (a !== b && !seen.has(key)) { seen.add(key); close.push([a, b]) }
    }
    return { n, close }
  },
  // A ring in which each hive also stands close to the one after the next
  worst: (n) => ({ n, close: n < 5 ? [] : upTo(n).flatMap((i) => [[i, (i + 1) % n], [i, (i + 2) % n]]) }),

  approaches: [
    {
      id: 'count-through-all-paintings',
      name: 'Go through all ways to paint',
      time: 'O(m · kⁿ)', space: 'O(n)',
      growth: false,
      cost: 'k stands for the number of pots and m for the number of pairs. There are k · k · … · k = kⁿ ways to paint n hives, and for each one you check up to m pairs.',
      idea: [
        'Begin with pot 0 for all. Check each pair. If two close hives look the same, go on to the next way, as a counter does: the last hive gets the next pot, and after the last pot it starts at 0 again and the hive before it moves on.',
        'The counter knows nothing about the meadow. If hives 0 and 1 look the same, it still goes through all paints for the others before it changes one of the two.',
      ],
      right: 'The counter reaches every way to paint. And one of them must be right, as the next approaches show. So it stops at some point with a correct answer.',
      use: 'Only for a handful of hives, or to test a better program.',
      views: { meadow: { type: 'graph', label: 'a red line: both hives look the same' }, counter: { type: 'row', label: 'pot of each hive' } },
      *steps({ n, close }) {
        const draw = painter(n, close), pots = potsFor(n, close), paint = Array(n).fill(0), runs = []
        const show = (at, say, p, tries, tone = {}) => ({ at, say, vars: { tries }, meadow: draw(p, tone), counter: { cells: [...p], tone } })
        yield show('begin', `${pots === 1 ? 'There is 1 pot' : `There are ${pots} pots`}. Begin with pot 0 for every hive and count through all ways to paint.`, paint, 0)
        let tries = 0
        for (;;) {
          tries++
          const pair = close.find(([a, b]) => paint[a] === paint[b])
          if (!pair) break
          if (runs.at(-1)?.pair === pair) { runs.at(-1).to = tries; runs.at(-1).paint = [...paint] } else runs.push({ pair, from: tries, to: tries, paint: [...paint] })
          let hive = n - 1
          while (paint[hive] === pots - 1) paint[hive--] = 0
          paint[hive]++
        }
        for (const { pair: [a, b], from, to, paint: p } of runs.slice(0, 12)) {
          yield show(['check', 'count'], from === to ? `Try ${from}: ${a} and ${b} look the same. Count on.` : `Tries ${from} to ${to} all fail at the same place: ${a} and ${b} look the same. This is the last of them.`, p, to, { bad: [a, b] })
        }
        if (runs.length > 12) yield show(['check', 'count'], `So it goes on up to try ${(tries - 1).toLocaleString('en')}. Each time some pair looks the same.`, runs.at(-1).paint, tries - 1, { bad: runs.at(-1).pair })
        yield show('end', `Try ${tries.toLocaleString('en')}: no two close hives look the same. Done.`, paint, tries, { good: upTo(n) })
        return paint
      },
      code: {
        python: `
def paint_hives(n, close):
    neighbours = [0] * n
    for a, b in close:
        neighbours[a] += 1
        neighbours[b] += 1
    pots = max(neighbours) + 1                 #@ begin
    paint = [0] * n                            #@ begin
    while any(paint[a] == paint[b] for a, b in close):   #@ check
        hive = n - 1
        while paint[hive] == pots - 1:         #@ count
            paint[hive] = 0
            hive -= 1
        paint[hive] += 1                       #@ count
    return paint                               #@ end
`,
        js: `
function paintHives(n, close) {
  const neighbours = Array(n).fill(0);
  for (const [a, b] of close) {
    neighbours[a]++;
    neighbours[b]++;
  }
  const pots = Math.max(...neighbours) + 1;    //@ begin
  const paint = Array(n).fill(0);              //@ begin
  while (close.some(([a, b]) => paint[a] === paint[b])) {   //@ check
    let hive = n - 1;
    while (paint[hive] === pots - 1) paint[hive--] = 0;   //@ count
    paint[hive]++;                             //@ count
  }
  return paint;                                //@ end
}
`,
        java: `
class Solution {
  static boolean clash(int[] paint, int[][] close) {
    for (int[] pair : close) if (paint[pair[0]] == paint[pair[1]]) return true;
    return false;
  }

  static int[] paintHives(int n, int[][] close) {
    int[] neighbours = new int[n];
    int pots = 1;                              //@ begin
    for (int[] pair : close) {
      pots = Math.max(pots, ++neighbours[pair[0]] + 1);
      pots = Math.max(pots, ++neighbours[pair[1]] + 1);
    }
    int[] paint = new int[n];                  //@ begin
    while (clash(paint, close)) {              //@ check
      int hive = n - 1;
      while (paint[hive] == pots - 1) paint[hive--] = 0;   //@ count
      paint[hive]++;                           //@ count
    }
    return paint;                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool clash(const vector<int>& paint, const vector<vector<int>>& close) {
  for (const auto& pair : close) if (paint[pair[0]] == paint[pair[1]]) return true;
  return false;
}

vector<int> paintHives(int n, const vector<vector<int>>& close) {
  vector<int> neighbours(n, 0);
  int pots = 1;                                //@ begin
  for (const auto& pair : close) {
    pots = max(pots, ++neighbours[pair[0]] + 1);
    pots = max(pots, ++neighbours[pair[1]] + 1);
  }
  vector<int> paint(n, 0);                     //@ begin
  while (clash(paint, close)) {                //@ check
    int hive = n - 1;
    while (paint[hive] == pots - 1) paint[hive--] = 0;   //@ count
    paint[hive]++;                             //@ count
  }
  return paint;                                //@ end
}
`,
      },
    },
    {
      id: 'mend-pair-by-pair',
      name: 'Paint all alike, then mend',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'You go through the m pairs once. A hive that has been mended never clashes again, so each hive is mended at most once, and then you look at its neighbours only.',
      idea: [
        'Begin with something wrong and make it better. All hives get pot 0, so every pair clashes. Then go through the pairs. If the two hives still look the same, repaint the second one.',
        'For the new paint look at **all** neighbours of this hive, not only at the other one of the pair. Cross out their pots and take the smallest that is left. So one clash goes away, and no new one comes up elsewhere.',
      ],
      right: 'The repainted hive differs from all its neighbours. So the number of clashing pairs falls with each repair and never rises. A pair that has been checked is fine, and it stays fine whatever is repainted later. After the last pair there is no clash left. There is always a free pot, because d neighbours cannot use up d + 1 pots.',
      use: 'When there is a painting already and you want to change little: a few new hives arrive, and only the clashing ones are repainted.',
      views: { meadow: { type: 'graph', label: 'a red line: both hives look the same' }, pots: { type: 'set', label: 'pots, faint: used by a neighbour' } },
      *steps({ n, close }) {
        const draw = painter(n, close), near = nearby(n, close), pots = potsFor(n, close), paint = Array(n).fill(0)
        const clashes = () => close.filter(([a, b]) => paint[a] === paint[b]).length
        const show = (at, say, tone, paths, taken, chosen) => ({ at, say, vars: { clashes: clashes() }, meadow: draw(paint, tone, paths), pots: shelf(pots, taken, chosen) })
        yield show('begin', close.length ? 'Paint every hive from pot 0. Of course now all lines are red. Mend them one after the other.' : 'Paint every hive from pot 0. No two stand close, so nothing clashes.')
        for (const [a, b] of close) {
          if (paint[a] !== paint[b]) { yield show('fine', `${a} and ${b}: pot ${paint[a]} and pot ${paint[b]}. They differ, so leave them.`, { now: [a, b] }, { now: [[a, b]] }); continue }
          const taken = [...new Set(near[b].map((x) => paint[x]))].sort((x, y) => x - y), old = paint[b], before = clashes()
          paint[b] = firstFree(taken)
          const gone = before - clashes()
          yield show('mend', `${a} and ${b} both have pot ${old}. The neighbours of ${b} use ${taken.length > 1 ? 'pots' : 'pot'} ${list(taken)}, so repaint ${b} from pot ${paint[b]}. ${gone === 1 ? 'One red line is' : `${gone} red lines are`} gone.`, { now: [b], pair: near[b] }, { pair: linesOf(b, near[b]) }, taken, [paint[b]])
        }
        yield show('end', 'All pairs are checked, and no line is red any more. Return the pots.', { good: upTo(n) })
        return paint
      },
      code: {
        python: `
def paint_hives(n, close):
    near = [[] for _ in range(n)]
    for a, b in close:
        near[a].append(b)
        near[b].append(a)
    paint = [0] * n                            #@ begin
    for a, b in close:
        if paint[a] != paint[b]:               #@ fine
            continue                           #@ fine
        taken = {paint[x] for x in near[b]}    #@ mend
        pot = 0
        while pot in taken:                    #@ mend
            pot += 1
        paint[b] = pot                         #@ mend
    return paint                               #@ end
`,
        js: `
function paintHives(n, close) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of close) {
    near[a].push(b);
    near[b].push(a);
  }
  const paint = Array(n).fill(0);              //@ begin
  for (const [a, b] of close) {
    if (paint[a] !== paint[b]) continue;       //@ fine
    const taken = new Set(near[b].map((x) => paint[x]));   //@ mend
    let pot = 0;
    while (taken.has(pot)) pot++;              //@ mend
    paint[b] = pot;                            //@ mend
  }
  return paint;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] paintHives(int n, int[][] close) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : close) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    int[] paint = new int[n];                  //@ begin
    for (int[] pair : close) {
      int a = pair[0], b = pair[1];
      if (paint[a] != paint[b]) continue;      //@ fine
      Set<Integer> taken = new HashSet<>();
      for (int x : near.get(b)) taken.add(paint[x]);   //@ mend
      int pot = 0;
      while (taken.contains(pot)) pot++;       //@ mend
      paint[b] = pot;                          //@ mend
    }
    return paint;                              //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> paintHives(int n, const vector<vector<int>>& close) {
  vector<vector<int>> near(n);
  for (const auto& pair : close) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<int> paint(n, 0);                     //@ begin
  for (const auto& pair : close) {
    int a = pair[0], b = pair[1];
    if (paint[a] != paint[b]) continue;        //@ fine
    unordered_set<int> taken;
    for (int x : near[b]) taken.insert(paint[x]);   //@ mend
    int pot = 0;
    while (taken.count(pot)) pot++;            //@ mend
    paint[b] = pot;                            //@ mend
  }
  return paint;                                //@ end
}
`,
      },
    },
    {
      id: 'smallest-free-pot',
      name: 'Hive by hive, the smallest free pot',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each hive is painted once, and for that you look at its neighbours. Over all hives that is two looks for each pair. No list of pairs to go through afterwards, no paint used twice.',
      idea: [
        'Walk from hive to hive. Look at the neighbours that are painted already, cross out their pots, and take the smallest pot that is left.',
        'You never have to go back. **Whatever you did before, there is a pot left**, because the hive has fewer neighbours than there are pots. You do not even have to work out d.',
      ],
      right: 'A hive has at most d neighbours. Even if all of them are painted, and all differently, they use only d of the d + 1 pots. So one is free, and the smallest free one has at most the number d. Each pair is fine, because the one of the two that is painted later has looked at the other.',
      use: 'Whenever the number of colours is large enough and does not have to be the smallest. It also works when the hives arrive one by one.',
      views: { meadow: MEADOW_VIEW, pots: { type: 'set', label: 'pots, faint: used by a neighbour' } },
      *steps({ n, close }) {
        const draw = painter(n, close), near = nearby(n, close), pots = potsFor(n, close), paint = Array(n).fill(-1)
        const show = (at, say, tone, paths, taken, chosen) => ({ at, say, vars: { painted: paint.filter((p) => p >= 0).length }, meadow: draw(paint, tone, paths), pots: shelf(pots, taken, chosen) })
        yield show('begin', `No hive is painted yet. No hive has more than ${pots - 1} ${pots === 2 ? 'neighbour' : 'neighbours'}, so there ${pots === 1 ? 'is 1 pot' : `are ${pots} pots`}.`)
        for (let hive = 0; hive < n; hive++) {
          const done = near[hive].filter((x) => paint[x] >= 0), taken = [...new Set(done.map((x) => paint[x]))].sort((x, y) => x - y)
          paint[hive] = firstFree(taken)
          yield show(done.length ? ['cross', 'take'] : 'take', done.length
            ? `Hive ${hive}: ${list(done.sort((x, y) => x - y))} next to it ${done.length > 1 ? 'are' : 'is'} painted and ${done.length > 1 ? 'use' : 'uses'} ${taken.length > 1 ? 'pots' : 'pot'} ${list(taken)}. The smallest free one is pot ${paint[hive]}.`
            : `Hive ${hive}: no neighbour is painted yet, so take pot 0.`, { now: [hive], pair: done, kept: upTo(hive).filter((x) => !done.includes(x)) }, { pair: linesOf(hive, done) }, taken, [paint[hive]])
        }
        yield show('end', `All hives are painted: ${paint.join(', ')}. Not one had to be painted again.`, { good: upTo(n) })
        return paint
      },
      code: {
        python: `
def paint_hives(n, close):
    near = [[] for _ in range(n)]
    for a, b in close:
        near[a].append(b)
        near[b].append(a)
    paint = [-1] * n                           #@ begin
    for hive in range(n):
        taken = {paint[x] for x in near[hive]}   #@ cross
        pot = 0
        while pot in taken:                    #@ take
            pot += 1
        paint[hive] = pot                      #@ take
    return paint                               #@ end
`,
        js: `
function paintHives(n, close) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of close) {
    near[a].push(b);
    near[b].push(a);
  }
  const paint = Array(n).fill(-1);             //@ begin
  for (let hive = 0; hive < n; hive++) {
    const taken = new Set(near[hive].map((x) => paint[x]));   //@ cross
    let pot = 0;
    while (taken.has(pot)) pot++;              //@ take
    paint[hive] = pot;                         //@ take
  }
  return paint;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] paintHives(int n, int[][] close) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : close) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    int[] paint = new int[n];
    Arrays.fill(paint, -1);                    //@ begin
    for (int hive = 0; hive < n; hive++) {
      Set<Integer> taken = new HashSet<>();
      for (int x : near.get(hive)) taken.add(paint[x]);   //@ cross
      int pot = 0;
      while (taken.contains(pot)) pot++;       //@ take
      paint[hive] = pot;                       //@ take
    }
    return paint;                              //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> paintHives(int n, const vector<vector<int>>& close) {
  vector<vector<int>> near(n);
  for (const auto& pair : close) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<int> paint(n, -1);                    //@ begin
  for (int hive = 0; hive < n; hive++) {
    unordered_set<int> taken;
    for (int x : near[hive]) taken.insert(paint[x]);   //@ cross
    int pot = 0;
    while (taken.count(pot)) pot++;            //@ take
    paint[hive] = pot;                         //@ take
  }
  return paint;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Deals out the pots in turn',
      js: `
function paintHives(n, close) {
  const neighbours = Array(n).fill(0);
  for (const [a, b] of close) {
    neighbours[a]++;
    neighbours[b]++;
  }
  const pots = Math.max(...neighbours) + 1;
  return neighbours.map((_, hive) => hive % pots);
}
`,
    },
    {
      name: 'Always takes a pot above those of the neighbours',
      js: `
function paintHives(n, close) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of close) {
    near[a].push(b);
    near[b].push(a);
  }
  const paint = Array(n).fill(-1);
  for (let hive = 0; hive < n; hive++) {
    paint[hive] = Math.max(-1, ...near[hive].map((x) => paint[x])) + 1;
  }
  return paint;
}
`,
    },
    {
      name: 'Repaints with the next pot without looking at the other neighbours',
      js: `
function paintHives(n, close) {
  const neighbours = Array(n).fill(0);
  for (const [a, b] of close) {
    neighbours[a]++;
    neighbours[b]++;
  }
  const pots = Math.max(...neighbours) + 1;
  const paint = Array(n).fill(0);
  for (const [a, b] of close) {
    if (paint[a] === paint[b]) paint[b] = (paint[b] + 1) % pots;
  }
  return paint;
}
`,
    },
    {
      name: 'Uses only as many pots as there are neighbours',
      js: `
function paintHives(n, close) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of close) {
    near[a].push(b);
    near[b].push(a);
  }
  const pots = Math.max(1, ...near.map((x) => x.length));
  const paint = Array(n).fill(-1);
  for (let hive = 0; hive < n; hive++) {
    const taken = new Set(near[hive].map((x) => paint[x]));
    let pot = 0;
    while (pot < pots - 1 && taken.has(pot)) pot++;
    paint[hive] = pot;
  }
  return paint;
}
`,
    },
  ],
  mistakes: [
    { title: 'Not looking at the lines', text: 'Pots 0, 1, 2 and then 0 again looks fair. But the numbers of the hives say nothing about where they stand, and two hives with the same pot may well be close, here 0 and 3.', wrong: 'Deals out the pots in turn', shows: { n: 4, close: [[0, 3], [1, 2], [0, 1]] } },
    { title: 'Leaving gaps', text: 'One more than the highest pot next door is always a new colour, but in a row of hives the number then grows and grows. Take the **smallest** pot that no neighbour uses, also if it lies below the others.', wrong: 'Always takes a pot above those of the neighbours', shows: { n: 4, close: [[0, 1], [1, 2], [2, 3]] } },
    { title: 'Mending one clash and making another', text: 'If you only look at the pair that clashes, the new paint can be that of a third hive. If the line to this one was checked before, nobody notices.', wrong: 'Repaints with the next pot without looking at the other neighbours', shows: { n: 3, close: [[1, 2], [0, 1]] } },
    { title: 'One pot too few', text: 'd pots are often enough, but not always. Three hives that all stand close to each other have two neighbours each and need three pots.', wrong: 'Uses only as many pots as there are neighbours', shows: { n: 3, close: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Entering a pair on one side only', text: 'Each pair counts for both hives. If you write b into the list of a, but not a into the list of b, then b does not know that it has to look at a.' },
  ],
  questions: [
    { q: 'Is this the smallest number of colours?', a: 'Not always. In the first example three pots would do: 0 and 5 from pot 0, 1 and 3 from pot 1, 2 and 4 from pot 2. The smallest number is very hard to find for large networks. Here nobody asks for it, and that makes the task easy.' },
    { q: 'When are all d + 1 colours needed?', a: 'Only in two cases: if there are d + 1 hives that all stand close to each other, or if d = 2 and some hives form a ring of an odd length. Otherwise d colours are enough. That was proved in 1941 and is known as the theorem of Brooks.' },
    { q: 'Does the order of the hives matter?', a: 'For the rule it does not, every order works. But it changes how many pots are used. It often helps to begin with the hives that have the most neighbours, because they are the hardest to please at the end.' },
    { q: 'And if fewer pots are given?', a: 'Then a hive may find no free pot, and the fault lies with an earlier choice. You have to take steps back and try other paints. That is a different problem, and for many hives it can take very long.' },
    { q: 'Where is this used?', a: 'For example to give radio transmitters their channels, or to split work into rounds so that two tasks in one round never need the same tool. If each task gets in the way of at most d others, d + 1 rounds are enough.' },
  ],
  related: ['colour-a-map-with-k-colours', 'fewest-points-that-touch-all-links'],
}
