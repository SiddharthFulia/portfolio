const cupsOf = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const outOf = (n, tubes) => { const out = cupsOf(n).map(() => []); for (const [a, b] of tubes) out[a].push(b); return out }
// The first sample: the ring on the left, the end of the run at the bottom right
const spots = (n, tubes) => (String(tubes) === '0,1,1,2,2,0,2,3,3,4,5,3,5,4,6,5,6,0' ? { pos: [[1, 0], [0, 0.6], [1, 1.2], [2, 1.2], [3, 1.2], [3, 0], [2, 0]] } : {})
const run = (n, tubes, more = {}) => ({ nodes: cupsOf(n), edges: tubes, ...spots(n, tubes), ...more })
const steps = (way) => way.slice(1).map((x, i) => [way[i], x])

export default {
  rank: 297,
  title: 'Points that never run in a circle',
  known: ['three-colour depth-first search', "Kahn's algorithm"],
  also: ['eventual safe states', 'nodes that cannot reach a cycle', 'terminal nodes'],
  level: 'medium',
  sections: ['advanced-graphs'],
  tags: ['cycle finding', 'topological order', 'depth-first search', 'graph'],
  topics: ['topological-sort', 'graph-traversal', 'graphs'],
  about: 'In a marble run every cup may have several tubes leading on. From which cups is it certain that the marble comes to rest?',

  task: [
    'A marble run has `n` cups, numbered from 0 to `n - 1`. A tube `[a, b]` leads from cup `a` to cup `b`, only in this direction. In a cup with several tubes the marble may take any of them, and you never know which. In a cup without a tube it comes to rest.',
    'Some cups are certain: whichever tubes the marble takes from there, it always comes to rest at some point. From the others it might run in a circle for ever. Return the numbers of all certain cups, the smallest first.',
  ],
  call: {
    name: 'certainCups',
    takes: {
      n: { type: 'int', label: 'Cups', min: 1, max: 50000, most: 8 },
      tubes: { type: 'int[][]', label: 'Tubes (from, to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 11 },
    },
    gives: 'int[]',
    valid({ n, tubes }) {
      if (tubes.some((t) => t.length !== 2)) return 'Each tube needs two cups, such as [0, 3].'
      const far = tubes.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no cup ${far}. With ${n} cups the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, tubes: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [5, 3], [5, 4], [6, 5], [6, 0]] }, out: [3, 4, 5], why: 'From 3, 4 and 5 every way ends in cup 4. From 0, 1 and 2 the marble may go round and round, and from 6 it may get there through 0.' },
    { in: { n: 4, tubes: [[0, 2], [0, 1], [1, 3], [2, 3]] }, out: [0, 1, 2, 3], why: 'There are two ways from 0 to 3, but both end there. That is no circle.' },
    { in: { n: 4, tubes: [[3, 1], [1, 2], [2, 3], [0, 2]] }, out: [], why: 'Every cup leads into the circle of 1, 2 and 3, and the marble never gets out again.' },
  ],
  limits: [
    { is: '1 to 50,000 cups', so: 'A walk of its own for every cup would visit the same cups again and again, over a billion times in a long run.' },
    { is: '0 to 100,000 tubes', so: 'There is time to look at each tube a few times.' },
    { is: 'A tube may lead back into its own cup', so: 'Then this cup is a circle all by itself, and it is not certain.', met: ({ tubes }) => tubes.some(([a, b]) => a === b) },
  ],
  hints: [
    'A cup without tubes is certain. Which cups can you be sure of next, just by looking at that one?',
    'A cup is certain exactly when all its tubes lead to certain cups. One bad tube is enough to spoil it.',
    'So the news spreads backwards, from the ends of the run against the direction of the tubes. How do you notice that the last open tube of a cup is settled?',
  ],
  asks: {
    views: { run: { type: 'graph', label: 'cups, and the tubes that lead on', directed: true } },
    *steps({ n, tubes }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, run: run(n, tubes, { tone, paths }) })
      yield draw('Seven cups. In a cup with several tubes the marble may take any of them. Wanted are the cups from which it comes to rest for certain.')
      yield draw('Cup 4 has no tube. Here the marble stays, so 4 is certain.', { good: [4] })
      yield draw('From 5 it goes to 4 at once, or over 3. Both ways end, so 5 and 3 are certain too.', { good: [3, 4, 5] }, { good: [[5, 3], [5, 4], [3, 4]] })
      yield draw('From 0 it goes to 1, to 2, and there it may take the tube back to 0. It might do that for ever.', { bad: [0, 1, 2] }, { bad: [[0, 1], [1, 2], [2, 0]] })
      yield draw('From 2 it could also leave to 3 and rest in 4. But it does not have to, so 2 is not certain.', { bad: [2], pair: [3, 4] }, { pair: [[2, 3], [3, 4]] })
      yield draw('From 6 the way over 5 ends, the way over 0 may not. One bad way is enough: 6 is not certain.', { bad: [6, 0], good: [5] }, { bad: [[6, 0]], good: [[6, 5]] })
      yield draw('The answer lists the certain cups by number: 3, 4 and 5.', { good: [3, 4, 5], gone: [0, 1, 2, 6] })
    },
  },
  cases: [
    { name: 'One cup', in: { n: 1, tubes: [] } },
    { name: 'A tube into its own cup', in: { n: 3, tubes: [[1, 1], [0, 1], [0, 2]] } },
    { name: 'No tubes at all', in: { n: 5, tubes: [] } },
    { name: 'A long run down to 0', in: { n: 8, tubes: [[7, 6], [6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 0]] } },
    { name: 'The same tube twice', in: { n: 3, tubes: [[0, 1], [0, 1], [1, 2]] } },
    { name: 'Two cups send it to and fro', in: { n: 6, tubes: [[1, 2], [2, 1], [0, 1], [3, 4], [4, 5], [3, 5]] } },
    { name: 'A circle at the end of a long way', in: { n: 8, tubes: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 4], [0, 7]] } },
    { name: 'Many ways, no circle', in: { n: 6, tubes: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 5], [1, 4]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    // Mostly downhill in a hidden order, so that not everything ends in circles
    const place = r.shuffle(cupsOf(n)), m = n > 8 ? 2 * n : r.int(0, Math.min(11, 2 * n))
    const up = n > 8 ? 0.0002 : 0.2
    return { n, tubes: r.list(m, () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return (a < b) === r.chance(up) ? [place[a], place[b]] : [place[Math.max(a, b)], place[Math.min(a, b)]] }).filter(([a, b]) => a !== b || n < 9) }
  },
  // One long run with a shortcut past every cup, and a circle of two that the first cup leads into
  worst(n) {
    const tubes = []
    for (let i = 0; i + 3 < n; i++) tubes.push([i, i + 1])
    for (let i = 0; i + 4 < n; i++) tubes.push([i, i + 2])
    tubes.push([n - 2, n - 1], [n - 1, n - 2])
    while (tubes.length < 2 * n) tubes.push([0, n - 1])
    return { n, tubes }
  },

  approaches: [
    {
      id: 'try-every-cup',
      name: 'Put the marble into every cup',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'For each of the n cups a walk that may visit all cups and all m tubes. What one walk finds out is forgotten before the next.',
      idea: [
        'Take one cup and follow all ways from there, each to its end, and step back to try the next tube. Remember the way from the start to where you are now.',
        'If a tube leads to a cup that lies on this way, the marble can run in a circle, and the start is not certain. If a tube leads to a cup that you have left again, you know already that no circle is behind it. When all ways are tried without a circle, the start is certain.',
      ],
      right: 'If the marble can run for ever from a cup, it has to come to some cup twice, as there are only n. The walk goes through every tube that can be reached, also the one that closes this circle, and at that moment the cup is still on the way. So no circle is missed, and none is invented.',
      use: 'When you want to know it for one or two cups only.',
      views: { run: { type: 'graph', label: 'cups, and the tubes that lead on', directed: true }, certain: { type: 'set', label: 'certain cups' } },
      *steps({ n, tubes }) {
        const out = outOf(n, tubes), certain = []
        const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, run: run(n, tubes, { tone, paths }), certain: { cells: certain } })
        yield draw('begin', 'Wanted are the cups from which every way comes to an end. Put the marble into each cup and try all ways from there.', {})
        for (let start = 0; start < n; start++) {
          const way = [], left = []
          const circle = (cup) => {
            if (way.includes(cup)) { way.push(cup); return true }
            if (left.includes(cup)) return false
            way.push(cup)
            for (const to of out[cup]) if (circle(to)) return true
            left.push(way.pop())
            return false
          }
          if (circle(start)) {
            const back = way.at(-1), ring = way.slice(way.indexOf(back), -1)
            yield draw(['walk', 'circle'], ring.length === 1 ? `Start in ${start}: ${way.join(', ')}. The tube of ${back} leads into ${back} itself, a circle. So ${start} is not certain.` : `Start in ${start}: the marble can go ${way.join(', ')}. It has been in ${back} before, so it may run round for ever. ${start} is not certain.`, { start }, { now: [start], bad: way.filter((x) => x !== start) }, { bad: steps(way) })
          } else {
            certain.push(start)
            const seen = left.filter((x) => x !== start)
            yield draw(['walk', 'rest'], `Start in ${start}: ${seen.length ? `every way leads only through ${list([...seen].sort((a, b) => a - b))} and then ends` : 'no tube leads on, the marble rests at once'}. So ${start} is certain.`, { start }, { now: [start], good: seen }, { good: tubes.filter(([a]) => left.includes(a)) })
          }
        }
        yield draw('end', certain.length ? `Every cup was tried. Certain: ${list(certain)}.` : 'Every cup was tried, and from each the marble can get into a circle. The list stays empty.', {}, { good: certain })
        return certain
      },
      code: {
        python: `
def certain_cups(n, tubes):
    out = [[] for _ in range(n)]               #@ begin
    for a, b in tubes:                         #@ begin
        out[a].append(b)                       #@ begin

    def circle(cup, on_way, left):
        if cup in on_way:                      #@ circle
            return True                        #@ circle
        if cup in left:
            return False
        on_way.add(cup)                        #@ walk
        for to in out[cup]:                    #@ walk
            if circle(to, on_way, left):       #@ walk
                return True
        on_way.remove(cup)
        left.add(cup)                          #@ rest
        return False                           #@ rest

    return [cup for cup in range(n) if not circle(cup, set(), set())]   #@ end
`,
        js: `
function certainCups(n, tubes) {
  const out = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of tubes) out[a].push(b);        //@ begin

  function circle(cup, onWay, left) {
    if (onWay.has(cup)) return true;                 //@ circle
    if (left.has(cup)) return false;
    onWay.add(cup);                                  //@ walk
    for (const to of out[cup]) {                     //@ walk
      if (circle(to, onWay, left)) return true;      //@ walk
    }
    onWay.delete(cup);
    left.add(cup);                                   //@ rest
    return false;                                    //@ rest
  }

  const certain = [];
  for (let cup = 0; cup < n; cup++) {
    if (!circle(cup, new Set(), new Set())) certain.push(cup);
  }
  return certain;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;

  static boolean circle(int cup, boolean[] onWay, boolean[] left) {
    if (onWay[cup]) return true;                     //@ circle
    if (left[cup]) return false;
    onWay[cup] = true;                               //@ walk
    for (int to : out.get(cup)) {                    //@ walk
      if (circle(to, onWay, left)) return true;      //@ walk
    }
    onWay[cup] = false;
    left[cup] = true;                                //@ rest
    return false;                                    //@ rest
  }

  static int[] certainCups(int n, int[][] tubes) {
    out = new ArrayList<>();                         //@ begin
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] tube : tubes) out.get(tube[0]).add(tube[1]);   //@ begin
    List<Integer> certain = new ArrayList<>();
    for (int cup = 0; cup < n; cup++) {
      if (!circle(cup, new boolean[n], new boolean[n])) certain.add(cup);
    }
    return certain.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool circle(vector<vector<int>>& out, int cup, vector<bool>& onWay, vector<bool>& left) {
  if (onWay[cup]) return true;                       //@ circle
  if (left[cup]) return false;
  onWay[cup] = true;                                 //@ walk
  for (int to : out[cup]) {                          //@ walk
    if (circle(out, to, onWay, left)) return true;   //@ walk
  }
  onWay[cup] = false;
  left[cup] = true;                                  //@ rest
  return false;                                      //@ rest
}

vector<int> certainCups(int n, const vector<vector<int>>& tubes) {
  vector<vector<int>> out(n);                        //@ begin
  for (const auto& tube : tubes) out[tube[0]].push_back(tube[1]);   //@ begin
  vector<int> certain;
  for (int cup = 0; cup < n; cup++) {
    vector<bool> onWay(n, false), left(n, false);
    if (!circle(out, cup, onWay, left)) certain.push_back(cup);
  }
  return certain;                                    //@ end
}
`,
      },
    },
    {
      id: 'three-colours',
      name: 'Walk once and keep what you learn',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each cup is entered once and each tube is looked at once, because the verdict on a cup is never forgotten.',
      idea: [
        'The first way asks the same cups over and over. But what it learns stays true: a certain cup is certain for every start, and so is a bad one. So write the verdict down.',
        'Walk along the tubes. A cup on the way from the start to you is **open**. When all its tubes are tried and lead to certain cups, it is certain itself, and you step back.',
        'If a tube leads to an open cup or to a bad one, the marble can run for ever from there. All open cups lead to this place, so all of them are bad at once, and the walk ends.',
      ],
      right: 'A cup is called certain only after every tube of it leads to a certain one, so no way from it can go on for ever. A cup is called bad only when a way leads from it into a circle: the open cups form one line, so each of them leads to the last one, and from there into the circle.',
      use: 'When you walk through the network anyway. For a long run write it with a stack of your own, as here: a function that calls itself 50,000 times deep ends with an error.',
      views: { run: { type: 'graph', label: 'green: certain, red: bad, violet: open', directed: true }, way: { type: 'stack', label: 'open cups, from the start to here' } },
      *steps({ n, tubes }) {
        const out = outOf(n, tubes), state = Array(n).fill('new'), way = []
        const are = (s) => cupsOf(n).filter((x) => state[x] === s)
        const draw = (at, say, vars = {}, now = [], paths = {}) => ({ at, say, vars, run: run(n, tubes, { tone: { good: are('certain'), bad: are('bad'), kept: way, now }, paths: { kept: steps(way), ...paths } }), way: { cells: way } })
        yield draw('begin', 'Wanted are the cups from which every way comes to an end. No cup has a verdict yet.')
        for (let start = 0; start < n; start++) {
          if (state[start] !== 'new') continue
          way.push(start)
          state[start] = 'open'
          yield draw('open', `${start} has no verdict yet. Begin a walk there: ${start} is open.`, { start, cup: start }, [start])
          while (way.length) {
            const cup = way.at(-1), to = out[cup].find((x) => state[x] !== 'certain')
            if (to === undefined) {
              way.pop()
              state[cup] = 'certain'
              const sure = [...new Set(out[cup])].sort((a, b) => a - b)
              yield draw('rest', sure.length ? `${sure.length > 1 ? `All tubes of ${cup} lead to certain cups: ${list(sure)}` : `The only way from ${cup} leads to ${sure[0]}, which is certain`}. So ${cup} is certain as well.` : `No tube leads away from ${cup}. The marble rests here, so ${cup} is certain.`, { start, cup }, [], { good: out[cup].map((x) => [cup, x]) })
            } else if (state[to] === 'new') {
              way.push(to)
              state[to] = 'open'
              yield draw('open', `From ${cup} a tube leads to ${to}, which has no verdict yet. Go there, ${to} is open now.`, { start, cup: to }, [to], { now: [[cup, to]] })
            } else {
              const was = state[to], all = way.splice(0)
              for (const x of all) state[x] = 'bad'
              yield draw('circle', was === 'open' ? `From ${cup} a tube leads to ${to}, which is still open: a circle. All open cups lead here, so ${list(all)} ${all.length > 1 ? 'are' : 'is'} bad.` : `From ${cup} a tube leads to ${to}, which is bad. So the marble can run for ever from ${list(all)} too.`, { start, cup }, [], { bad: [...steps(all), [cup, to]] })
            }
          }
        }
        const answer = are('certain')
        yield draw('end', answer.length ? `Every cup has its verdict. Certain: ${list(answer)}.` : 'Every cup has its verdict, and all are bad. The list stays empty.')
        return answer
      },
      code: {
        python: `
def certain_cups(n, tubes):
    out = [[] for _ in range(n)]
    for a, b in tubes:
        out[a].append(b)

    NEW, OPEN, CERTAIN, BAD = 0, 1, 2, 3
    state = [NEW] * n                          #@ begin
    tried = [0] * n                            #@ begin
    for start in range(n):
        if state[start] != NEW:
            continue
        way = [start]                          #@ open
        state[start] = OPEN                    #@ open
        while way:
            cup = way[-1]
            if tried[cup] == len(out[cup]):    #@ rest
                state[cup] = CERTAIN           #@ rest
                way.pop()                      #@ rest
                continue
            to = out[cup][tried[cup]]
            tried[cup] += 1
            if state[to] == NEW:               #@ open
                state[to] = OPEN               #@ open
                way.append(to)                 #@ open
            elif state[to] != CERTAIN:         #@ circle
                for x in way:                  #@ circle
                    state[x] = BAD             #@ circle
                way = []
    return [cup for cup in range(n) if state[cup] == CERTAIN]   #@ end
`,
        js: `
function certainCups(n, tubes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);

  const NEW = 0, OPEN = 1, CERTAIN = 2, BAD = 3;
  const state = Array(n).fill(NEW);                  //@ begin
  const tried = Array(n).fill(0);                    //@ begin
  for (let start = 0; start < n; start++) {
    if (state[start] !== NEW) continue;
    let way = [start];                               //@ open
    state[start] = OPEN;                             //@ open
    while (way.length > 0) {
      const cup = way[way.length - 1];
      if (tried[cup] === out[cup].length) {          //@ rest
        state[cup] = CERTAIN;                        //@ rest
        way.pop();                                   //@ rest
        continue;
      }
      const to = out[cup][tried[cup]++];
      if (state[to] === NEW) {                       //@ open
        state[to] = OPEN;                            //@ open
        way.push(to);                                //@ open
      } else if (state[to] !== CERTAIN) {            //@ circle
        for (const x of way) state[x] = BAD;         //@ circle
        way = [];
      }
    }
  }

  const certain = [];
  for (let cup = 0; cup < n; cup++) if (state[cup] === CERTAIN) certain.push(cup);   //@ end
  return certain;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] certainCups(int n, int[][] tubes) {
    List<List<Integer>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] tube : tubes) out.get(tube[0]).add(tube[1]);

    final int NEW = 0, OPEN = 1, CERTAIN = 2, BAD = 3;
    int[] state = new int[n], tried = new int[n];    //@ begin
    for (int start = 0; start < n; start++) {
      if (state[start] != NEW) continue;
      Deque<Integer> way = new ArrayDeque<>();
      way.push(start);                               //@ open
      state[start] = OPEN;                           //@ open
      while (!way.isEmpty()) {
        int cup = way.peek();
        if (tried[cup] == out.get(cup).size()) {     //@ rest
          state[cup] = CERTAIN;                      //@ rest
          way.pop();                                 //@ rest
          continue;
        }
        int to = out.get(cup).get(tried[cup]++);
        if (state[to] == NEW) {                      //@ open
          state[to] = OPEN;                          //@ open
          way.push(to);                              //@ open
        } else if (state[to] != CERTAIN) {           //@ circle
          for (int x : way) state[x] = BAD;          //@ circle
          way.clear();
        }
      }
    }

    List<Integer> certain = new ArrayList<>();
    for (int cup = 0; cup < n; cup++) if (state[cup] == CERTAIN) certain.add(cup);   //@ end
    return certain.stream().mapToInt(Integer::intValue).toArray();                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> certainCups(int n, const vector<vector<int>>& tubes) {
  vector<vector<int>> out(n);
  for (const auto& tube : tubes) out[tube[0]].push_back(tube[1]);

  enum { NEW, OPEN, CERTAIN, BAD };
  vector<int> state(n, NEW);                         //@ begin
  vector<size_t> tried(n, 0);                        //@ begin
  for (int start = 0; start < n; start++) {
    if (state[start] != NEW) continue;
    vector<int> way{start};                          //@ open
    state[start] = OPEN;                             //@ open
    while (!way.empty()) {
      int cup = way.back();
      if (tried[cup] == out[cup].size()) {           //@ rest
        state[cup] = CERTAIN;                        //@ rest
        way.pop_back();                              //@ rest
        continue;
      }
      int to = out[cup][tried[cup]++];
      if (state[to] == NEW) {                        //@ open
        state[to] = OPEN;                            //@ open
        way.push_back(to);                           //@ open
      } else if (state[to] != CERTAIN) {             //@ circle
        for (int x : way) state[x] = BAD;            //@ circle
        way.clear();
      }
    }
  }

  vector<int> certain;
  for (int cup = 0; cup < n; cup++) {
    if (state[cup] == CERTAIN) certain.push_back(cup);   //@ end
  }
  return certain;                                    //@ end
}
`,
      },
    },
    {
      id: 'backwards',
      name: 'Go backwards from the cups that rest',
      time: 'O(m + n log n)', space: 'O(n + m)',
      cost: 'Each certain cup is handled once, and each tube is crossed off at most once. There are no walks that lead nowhere. Putting the answer in order at the end adds the n log n.',
      idea: [
        'Begin where nothing is in doubt: a cup without tubes is certain. Now look back at the cups that have a tube leading into it. This tube of theirs is settled, so cross it off.',
        'Write down for each cup how many of its tubes are still `unsettled`. When this number falls to 0, all tubes of the cup lead to certain cups, so it is certain too and its own news goes back in the same way.',
        'When no more news comes in, the rest is bad. Each cup that is left has at least one tube to a cup that is left, perhaps to itself.',
      ],
      right: 'A cup becomes certain only when each of its tubes leads to a certain cup, so from there every way ends. From a cup that is left over, the marble can always take a tube to a cup that is left over, again and again without end. So exactly the right cups are found.',
      use: 'The shortest solution, and it needs no walk with going back. In general it finds everything that does not depend on a circle.',
      views: { run: { type: 'graph', label: 'number at a cup: tubes that are not settled yet', directed: true }, ready: { type: 'queue', label: 'certain, but the news is not passed on yet' } },
      *steps({ n, tubes }) {
        const into = cupsOf(n).map(() => []), unsettled = Array(n).fill(0), done = [], crossed = []
        for (const [a, b] of tubes) { into[b].push(a); unsettled[a]++ }
        const ready = cupsOf(n).filter((x) => !unsettled[x]), good = () => [...done, ...ready]
        const draw = (at, say, vars = {}, now = [], fresh = []) => ({ at, say, vars, run: run(n, tubes, { notes: unsettled, tone: { good: good(), now }, paths: { gone: crossed, now: fresh } }), ready: { cells: ready } })
        yield { ...draw('count', 'Wanted are the cups from which every way comes to an end. The number at each cup counts its tubes whose end is not settled yet.'), ready: { cells: [] }, run: run(n, tubes, { notes: unsettled }) }
        yield draw('rest', ready.length ? `${list(ready)} ${ready.length > 1 ? 'have' : 'has'} no tube at all. There the marble rests, so ${ready.length > 1 ? 'these are' : 'this is'} certain from the start.` : 'Every cup has a tube that leads on. So the marble never has to rest, and nothing is certain.')
        while (ready.length) {
          const cup = ready.shift(), back = into[cup]
          done.push(cup)
          const fresh = []
          for (const from of back) if (--unsettled[from] === 0) { ready.push(from); fresh.push(from) }
          const now = back.map((x) => [x, cup]), who = [...new Set(back)], still = who.filter((x) => !fresh.includes(x))
          yield draw('back', who.length ? `${cup} is certain. Cross off the tubes into it, from ${list(who)}. ${fresh.length ? `${list(fresh)} ${fresh.length > 1 ? 'have' : 'has'} no open tube left, so ${fresh.length > 1 ? 'they are' : 'it is'} certain too.` : ''}${fresh.length && still.length ? ' ' : ''}${still.length ? `${list(still)} still ${still.length > 1 ? 'have' : 'has'} others.` : ''}` : `${cup} is certain, but no tube leads into it. So there is nobody to tell.`, { cup }, [], now)
          crossed.push(...now)
        }
        const answer = done.sort((a, b) => a - b), rest = cupsOf(n).filter((x) => !answer.includes(x))
        yield { ...draw('end', rest.length ? `No more news. ${list(rest)} ${rest.length > 1 ? 'each have a tube to one of them' : 'has a tube into itself'}, so the marble can run on there for ever. Certain: ${answer.length ? list(answer) : 'none'}.` : 'Every cup is certain. There is no circle in this run.'), run: run(n, tubes, { notes: unsettled, tone: { good: answer, bad: rest }, paths: { gone: crossed, bad: tubes.filter(([a, b]) => rest.includes(a) && rest.includes(b)) } }) }
        return answer
      },
      code: {
        python: `
def certain_cups(n, tubes):
    into = [[] for _ in range(n)]
    unsettled = [0] * n                        #@ count
    for a, b in tubes:
        into[b].append(a)                      #@ count
        unsettled[a] += 1                      #@ count

    ready = [cup for cup in range(n) if unsettled[cup] == 0]   #@ rest
    for cup in ready:
        for before in into[cup]:               #@ back
            unsettled[before] -= 1             #@ back
            if unsettled[before] == 0:         #@ back
                ready.append(before)
    return sorted(ready)                       #@ end
`,
        js: `
function certainCups(n, tubes) {
  const into = Array.from({ length: n }, () => []);
  const unsettled = Array(n).fill(0);                //@ count
  for (const [a, b] of tubes) {
    into[b].push(a);                                 //@ count
    unsettled[a]++;                                  //@ count
  }

  const ready = [];
  for (let cup = 0; cup < n; cup++) if (unsettled[cup] === 0) ready.push(cup);   //@ rest
  for (const cup of ready) {
    for (const before of into[cup]) {                //@ back
      unsettled[before]--;                           //@ back
      if (unsettled[before] === 0) ready.push(before);   //@ back
    }
  }
  return ready.sort((a, b) => a - b);                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] certainCups(int n, int[][] tubes) {
    List<List<Integer>> into = new ArrayList<>();
    for (int i = 0; i < n; i++) into.add(new ArrayList<>());
    int[] unsettled = new int[n];                    //@ count
    for (int[] tube : tubes) {
      into.get(tube[1]).add(tube[0]);                //@ count
      unsettled[tube[0]]++;                          //@ count
    }

    int[] ready = new int[n];
    int count = 0;
    for (int cup = 0; cup < n; cup++) if (unsettled[cup] == 0) ready[count++] = cup;   //@ rest
    for (int next = 0; next < count; next++) {
      for (int before : into.get(ready[next])) {     //@ back
        unsettled[before]--;                         //@ back
        if (unsettled[before] == 0) ready[count++] = before;   //@ back
      }
    }
    int[] certain = Arrays.copyOf(ready, count);
    Arrays.sort(certain);                            //@ end
    return certain;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> certainCups(int n, const vector<vector<int>>& tubes) {
  vector<vector<int>> into(n);
  vector<int> unsettled(n, 0);                       //@ count
  for (const auto& tube : tubes) {
    into[tube[1]].push_back(tube[0]);                //@ count
    unsettled[tube[0]]++;                            //@ count
  }

  vector<int> ready;
  for (int cup = 0; cup < n; cup++) {
    if (unsettled[cup] == 0) ready.push_back(cup);   //@ rest
  }
  for (size_t next = 0; next < ready.size(); next++) {
    int cup = ready[next];
    for (int before : into[cup]) {                   //@ back
      unsettled[before]--;                           //@ back
      if (unsettled[before] == 0) ready.push_back(before);   //@ back
    }
  }
  sort(ready.begin(), ready.end());                  //@ end
  return ready;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out only the cups that lie on a circle',
      js: `
function certainCups(n, tubes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);
  const certain = [];
  for (let start = 0; start < n; start++) {
    const seen = new Set(), waiting = [start];
    let back = false;
    while (waiting.length && !back) {
      for (const to of out[waiting.pop()]) {
        if (to === start) back = true;
        if (!seen.has(to)) { seen.add(to); waiting.push(to); }
      }
    }
    if (!back) certain.push(start);
  }
  return certain;
}
`,
    },
    {
      name: 'Is content when one of the ways comes to an end',
      js: `
function certainCups(n, tubes) {
  const into = Array.from({ length: n }, () => []), ends = Array(n).fill(true);
  for (const [a, b] of tubes) { into[b].push(a); ends[a] = false; }
  const ready = [], good = [...ends];
  for (let cup = 0; cup < n; cup++) if (ends[cup]) ready.push(cup);
  for (const cup of ready) for (const before of into[cup]) if (!good[before]) { good[before] = true; ready.push(before); }
  return ready.sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Takes a cup that is met twice for a circle',
      js: `
function certainCups(n, tubes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);
  const certain = [];
  for (let start = 0; start < n; start++) {
    const seen = new Set([start]), waiting = [start];
    let twice = false;
    while (waiting.length && !twice) {
      for (const to of out[waiting.pop()]) {
        if (seen.has(to)) twice = true;
        seen.add(to);
        waiting.push(to);
      }
    }
    if (!twice) certain.push(start);
  }
  return certain;
}
`,
    },
    {
      name: 'Looks only one tube ahead',
      js: `
function certainCups(n, tubes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b] of tubes) out[a].push(b);
  const certain = [];
  for (let cup = 0; cup < n; cup++) if (out[cup].every((to) => out[to].length === 0)) certain.push(cup);
  return certain;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out only the circle itself', text: 'A cup need not lie on a circle to be uncertain. It is enough that some way leads into one, however long that way is.', wrong: 'Leaves out only the cups that lie on a circle', shows: { n: 3, tubes: [[0, 1], [1, 2], [2, 1]] } },
    { title: 'One good way is not enough', text: 'The task says whichever tubes the marble takes. So all tubes of a cup have to lead to certain cups, not just one of them. Count them down, and wait for 0.', wrong: 'Is content when one of the ways comes to an end', shows: { n: 3, tubes: [[0, 1], [1, 0], [1, 2]] } },
    { title: 'Meeting a cup twice', text: 'Two ways may meet in the same cup and go on to the end together. It is a circle only if the cup lies on the way from the start to where you are. One mark for “seen” cannot tell these two apart.', wrong: 'Takes a cup that is met twice for a circle', shows: { n: 4, tubes: [[0, 1], [0, 2], [1, 3], [2, 3]] } },
    { title: 'Stopping one tube before the ends', text: 'A cup can be certain although its neighbours have tubes themselves. The news has to travel back over any number of cups.', wrong: 'Looks only one tube ahead', shows: { n: 3, tubes: [[0, 1], [1, 2]] } },
    { title: 'Forgetting the order of the answer', text: 'Going backwards finds the cups in the order of their news, not by number. Sort them at the end, or mark them and collect them from 0 upwards.' },
  ],
  questions: [
    { q: 'Why is a cup in a circle bad even if it has a tube out of it?', a: 'Because you do not decide which tube is taken. In every round the marble may choose the tube that keeps it in the circle. Certain means that no choice can go wrong.' },
    { q: 'Is there always a certain cup?', a: 'Only if some cup has no tube at all. If every cup leads on, the marble never has to rest, and the answer is an empty list.' },
    { q: 'What do the three colours stand for?', a: 'Not visited yet, open, and finished. The one that matters is open: a tube to an open cup closes a circle, a tube to a finished one does not. Two colours are too few for this.' },
    { q: 'Where is this needed outside of marble runs?', a: 'A compiler asks which functions can never call themselves again. A spreadsheet asks which cells can be worked out although others wait for each other. In both cases the news spreads backwards from what depends on nothing.' },
    { q: 'How does this relate to putting points in order?', a: 'It is the same method, run against the arrows. If all cups turn out certain, the order in which they became so, read backwards, is an order in which every tube points forward.' },
  ],
  related: ['is-there-a-circle-of-arrows', 'order-tasks-by-what-they-need', 'walk-a-graph-to-the-end-first'],
}
