const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const heatings = (k) => (k === 1 ? '1 heating' : `${k} heatings`)
// The first sample: what is hot stands on the left
const SPOTS = { '[[0,5],[1,0],[1,6],[3,0],[4,0],[0,2],[6,5]]': [[1.4, 1.2], [0, 0], [2.8, 2.1], [0, 1.1], [0, 2.2], [2.8, 0], [1.4, 0]] }
const afterOf = (n, follows) => { const after = upTo(n).map(() => []); for (const [a, b] of follows) after[a].push(b); return after }
// before[b] is the firing that b follows, -1 when the kiln is heated for b
const linksOf = (before) => before.flatMap((a, b) => (a < 0 ? [] : [[a, b]]))
function chainsOf(before) {
  const next = new Map(linksOf(before))
  return before.flatMap((a, b) => { if (a >= 0) return []; const chain = [b]; while (next.has(chain.at(-1))) chain.push(next.get(chain.at(-1))); return [chain] })
}
function painter(n, follows) {
  const nodes = upTo(n), pos = SPOTS[JSON.stringify(follows)]
  return (before, tone = {}, paths = {}) => ({ kiln: { nodes, edges: follows, pos, tone, paths: { good: linksOf(before), ...paths } }, chains: { cells: chainsOf(before).map((c) => c.join(' → ')) } })
}
const VIEWS = { kiln: { type: 'graph', label: 'firings, green: goes straight on', directed: true }, chains: { type: 'items', label: 'one heating for each of these chains' } }
// One search: who follows `a`, and who changes for it? The links that are new, or null and all who were asked
function search(a, after, before) {
  const asked = new Set()
  const find = (x) => { for (const b of after[x]) { if (asked.has(b)) continue; asked.add(b); if (before[b] < 0) return [[x, b]]; const rest = find(before[b]); if (rest) return [[x, b], ...rest] } return null }
  return { links: find(a), asked: [...asked] }
}
const saved = (links, before) => (links.length === 1 ? `${links[0][1]} can come straight after ${links[0][0]}, and it follows nobody yet.` : `${links[0][0]} wants ${links[0][1]}, but that follows ${before[links[0][1]]}. So ${list(links.slice(1).map(([x, b]) => `${x} changes to ${b}`))}, and ${links[0][1]} is free for ${links[0][0]}.`)
const inVain = (a, mine, before) => (mine.length > 1 ? `${a} wants ${list(mine)}. All are taken, and nobody can change to make room.` : `${a} wants ${mine[0]}, but that is taken, and ${before[mine[0]]} cannot change to another one.`)
const reachOf = (n, follows) => { const next = afterOf(n, follows); return upTo(n).map((a) => { const seen = new Set(next[a]); for (const x of seen) for (const y of next[x]) seen.add(y); return seen }) }

export default {
  rank: 464,
  title: 'Fewest chains that cover all tasks',
  known: ['minimum path cover'],
  also: ['path cover of a directed acyclic graph', 'vertex-disjoint paths that cover all nodes', 'fewest workers for tasks in a row'],
  level: 'very hard',
  tags: ['matching', 'graph', 'backtracking', 'depth-first search', 'recursion'],
  topics: ['graphs', 'topological-sort'],
  about: 'A potter fires many batches while the kiln cools down. How often does it have to be heated up again to get through all of them?',

  task: [
    'A potter has `n` firings to do, numbered from 0. Heating up the kiln is expensive. Afterwards it slowly cools down, and with luck another firing that needs less heat can go straight in.',
    'An entry `[a, b]` in `follows` says: firing `b` can go straight in after firing `a`. If there is no such entry, the kiln would be too hot or too cold by then. As the kiln only gets cooler, these entries never lead round in a circle.',
    'Each firing is done exactly once. After a firing at most one other goes straight in, or the kiln is heated up again. Return the smallest number of times the kiln has to be heated up.',
  ],
  call: {
    name: 'fewestHeatings',
    takes: {
      n: { type: 'int', label: 'Firings', min: 1, max: 800, most: 8 },
      follows: { type: 'int[][]', label: 'Pairs (first, straight after)', min: 0, max: 799, least: 0, upTo: 2400, most: 10 },
    },
    gives: 'int',
    valid({ n, follows }) {
      if (follows.some((f) => f.length !== 2)) return 'Each entry needs two firings, such as [0, 3].'
      const far = follows.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no firing ${far}. With ${n} firings the last one is ${n - 1}.`
      if (new Set(follows.map(([a, b]) => a * n + b)).size < follows.length) return 'Each entry may be in the list once.'
      if (n <= 800 && follows.length && reachOf(n, follows).some((seen, a) => seen.has(a))) return 'These entries lead round in a circle. A kiln that cools down cannot do that.'
    },
  },
  examples: [
    { in: { n: 7, follows: [[0, 5], [1, 0], [1, 6], [3, 0], [4, 0], [0, 2], [6, 5]] }, out: 3, why: 'The chains 1 → 6 → 5 and 3 → 0 → 2 take one heating each, and so does 4 alone. Firing 0 can come after 1, 3 or 4, but only after one of them.' },
    { in: { n: 5, follows: [[3, 1], [4, 1], [1, 0], [1, 2]] }, out: 3, why: 'Everything goes through 1, and it is done only once. So 3 → 1 → 0 is a chain, and 4 and 2 need a heating of their own.' },
    { in: { n: 4, follows: [[2, 0], [3, 1], [0, 3], [2, 3]] }, out: 1, why: '2 → 0 → 3 → 1: one heating is enough for all four.' },
  ],
  limits: [
    { is: '1 to 800 firings', so: 'If each of them had only two possible followers, there would already be more combinations than anybody can try.' },
    { is: '0 to 2,400 pairs that fit', so: 'One look at all pairs for each firing makes less than 2 million steps. That is nothing for a computer.' },
  ],
  hints: [
    'Suppose no firing went straight in after another one. How many heatings is that? And what does each pair that you use save?',
    'So use as many pairs as possible. Which two things are not allowed: what about the firing on the left of a pair, and the one on the right?',
    'A firing wants a follower that is taken already. Before you give up: could the one who has it take another one instead?',
  ],
  asks: {
    views: VIEWS,
    *steps({ n, follows }) {
      const paint = painter(n, follows), none = Array(n).fill(-1), set = (links) => { const before = [...none]; for (const [a, b] of links) before[b] = a; return before }
      yield { say: 'Seven firings. An arrow says which one can go straight in afterwards, while the kiln cools down.', ...paint(none) }
      yield { say: 'If the kiln were heated for each firing, it would take 7 heatings. Wanted is the smallest number.', ...paint(none) }
      yield { say: '1, then straight on with 0, and then with 5: this chain needs only one heating. That makes 5 in all.', ...paint(set([[1, 0], [0, 5]]), { good: [1, 0, 5] }) }
      yield { say: '3 could be followed by 0 as well. But 0 is done only once, and it comes after 1 already.', ...paint(set([[1, 0], [0, 5]]), { bad: [3, 0] }, { bad: [[3, 0]] }) }
      yield { say: 'It gets better like this: 1 → 6 → 5 and 3 → 0 → 2. Only 4 is left over and needs a heating of its own.', ...paint(set([[1, 6], [6, 5], [3, 0], [0, 2]]), { good: [1, 6, 5], pair: [3, 0, 2], now: [4] }) }
      yield { say: 'Every firing is in exactly one chain. Three chains, so the answer is 3.', ...paint(set([[1, 6], [6, 5], [3, 0], [0, 2]]), { good: [1, 6, 5], pair: [3, 0, 2], now: [4] }) }
    },
  },
  hidden: [
    { name: 'A single firing', in: { n: 1, follows: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Nothing fits together', in: { n: 5, follows: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One firing before all others', in: { n: 5, follows: [[2, 0], [2, 1], [2, 3], [2, 4]] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A shortcut that is better left alone', in: { n: 5, follows: [[0, 3], [0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Code that gives each firing the first follower that is still free.', catches: ['Gives each firing the first follower that is still free'] },
    { name: 'Three have to change', in: { n: 8, follows: [[0, 4], [0, 5], [1, 5], [1, 6], [2, 6], [2, 7], [3, 4]] }, breaks: 'Code that takes the longest chain away, again and again.', catches: ['Gives each firing the first follower that is still free', 'Takes the longest chain away, again and again'] },
    { name: 'A wrong turn before the right one', in: { n: 8, follows: [[0, 5], [1, 6], [1, 7], [2, 5], [2, 6], [3, 6], [5, 4]] }, breaks: 'Code that takes the longest chain away, again and again.', catches: ['Gives each firing the first follower that is still free', 'Takes the longest chain away, again and again'] },
    { name: 'Two narrow places', in: { n: 8, follows: [[0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [5, 6], [5, 7]] }, breaks: 'Code that lets a chain pass through a firing that is done already.', catches: ['Counts beginnings and ends instead of pairs', 'Lets a chain pass through a firing that is done already'] },
    { name: 'The same one is wanted three times', in: { n: 6, follows: [[0, 5], [0, 3], [3, 5], [0, 2], [4, 5]] }, breaks: 'Code that counts beginnings and ends instead of pairs.', catches: ['Gives each firing the first follower that is still free', 'Counts beginnings and ends instead of pairs'] },
    { name: 'Two groups that never meet', in: { n: 6, follows: [[0, 2], [1, 2], [3, 4], [3, 5]] }, breaks: 'Code that counts beginnings and ends instead of pairs.', catches: ['Counts beginnings and ends instead of pairs'] },
    { name: 'Everything fits after everything cooler', in: { n: 4, follows: [[3, 2], [3, 1], [3, 0], [2, 1], [2, 0], [1, 0]] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Random, size 800', size: 800, make: 'random', breaks: 'Ways that are right but too slow. “Try every follower for each firing” runs out of time here.', catches: ['try-every-follower', 'Gives each firing the first follower that is still free', 'Takes the longest chain away, again and again', 'Counts beginnings and ends instead of pairs', 'Lets a chain pass through a firing that is done already'] },
    { name: 'Hardest, size 800', size: 800, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every follower for each firing” runs out of time here.', catches: ['try-every-follower'], near: ['save-one-and-begin-again: js'] },
  ],
  random(r, n) {
    const size = n || r.int(1, 8), mix = r.shuffle(upTo(size)), follows = new Map(), most = n ? Math.min(3 * n, (n * (n - 1)) >> 2) : Math.min(10, (size * (size - 1)) / 2)
    const add = (a, b) => { if (a !== b) follows.set(Math.min(a, b) * size + Math.max(a, b), [mix[Math.min(a, b)], mix[Math.max(a, b)]]) }
    if (n) while (follows.size < most) { const a = r.int(0, n - 2); add(a, r.chance(0.3) ? Math.min(n - 1, a + (n >> 3) - (a % 7)) : r.int(a + 1, n - 1)) }
    else if (size > 1) for (let tries = r.int(0, most); tries > 0; tries--) add(r.int(0, size - 1), r.int(0, size - 1))
    return { n: size, follows: r.shuffle([...follows.values()]) }
  },
  // A long zigzag, many who try in vain to get into it, and others that find a follower only after them
  worst(n) {
    const k = Math.floor(n / 5), follows = []
    for (let i = 0; i < k; i++) { follows.push([i, 3 * k + i]); if (i + 1 < k) follows.push([i, 3 * k + i + 1]) }
    for (let i = 0; i < k; i++) follows.push([k + i, 3 * k], [2 * k + i, 4 * k + i])
    return { n, follows }
  },

  approaches: [
    {
      id: 'try-every-follower',
      name: 'Try every follower for each firing',
      time: 'O(n · 2ᵐ)', space: 'O(n + m)',
      cost: 'Each of the m pairs is used or not used. That makes 2ᵐ combinations at most, each up to n decisions long. Many of them never come up, because their pairs do not go together.',
      idea: [
        'Without any pair there are `n` heatings. Every pair that is used joins two chains and **saves one heating**. So look for the largest number of pairs that can be used together. Two rules hold: a firing has at most one follower, and it follows at most one other.',
        'Go through the firings that have an arrow at all. For each one try all followers that are not taken, and also having none. If even a follower for each one still to come would not beat the best number, go back.',
      ],
      right: 'A plan is nothing but a choice of pairs by these two rules. As the arrows never lead round in a circle, the pairs always form chains with a beginning, so each chain costs one heating. All choices are tried, except those that cannot beat the best one.',
      use: 'For about a dozen firings. It is also easy to change, for example when some pairs save more than others.',
      views: VIEWS,
      *steps({ n, follows }) {
        const paint = painter(n, follows), after = afterOf(n, follows), before = Array(n).fill(-1), line = upTo(n).filter((a) => after[a].length)
        let best = 0, record = [...before]
        const used = () => linksOf(before).length
        const draw = (at, say, tone = {}, paths = {}, now = before) => ({ at, say, vars: { used: linksOf(now).length, best }, ...paint([...now], tone, paths) })
        yield draw('begin', `Without any pair the kiln is heated ${n === 1 ? 'once' : `${n} times`}. Each pair that is used saves one heating. So look for the largest number of pairs that go together.`)
        const choose = function* (k) {
          const rest = line.slice(k), a = line[k]
          if (!rest.length) return
          if (used() + rest.length <= best) {
            yield draw('skip', `${used()} ${used() === 1 ? 'pair is' : 'pairs are'} used, and only ${list(rest)} can still add ${rest.length > 1 ? 'one each' : 'one'}. That cannot beat ${best}, so go back.`, { kept: rest })
            return
          }
          for (const b of after[a]) {
            if (before[b] >= 0) continue
            before[b] = a
            const more = used() > best
            if (more) { best = used(); record = [...before] }
            yield draw(more ? ['take', 'best'] : 'take', `${b} goes straight in after ${a}. ${more ? `${best} ${best === 1 ? 'pair' : 'pairs'}: more than ever before, only ${heatings(n - best)}.` : `Now ${used()} ${used() === 1 ? 'pair is' : 'pairs are'} used.`}`, { now: [a, b] }, { now: [[a, b]] })
            yield* choose(k + 1)
            before[b] = -1
          }
          if (used() + rest.length - 1 > best) yield draw('leave', `Now see what happens when nothing goes straight in after ${a}.`, { now: [a] })
          yield* choose(k + 1)
        }
        yield* choose(0)
        yield draw('end', `Nothing is left to try. At most ${best} ${best === 1 ? 'pair goes' : 'pairs go'} together, and ${n} - ${best} = ${n - best}. So the answer is ${n - best}.`, {}, {}, record)
        return n - best
      },
      code: {
        python: `
def fewest_heatings(n, follows):
    after = [[] for _ in range(n)]
    for a, b in follows:
        after[a].append(b)
    line = [a for a in range(n) if after[a]]   # only these can have a follower
    taken = [False] * n
    best = 0

    def choose(k, used):
        nonlocal best
        best = max(best, used)                 #@ best
        if used + len(line) - k <= best:       #@ skip
            return                             #@ skip
        for b in after[line[k]]:
            if not taken[b]:
                taken[b] = True                #@ take
                choose(k + 1, used + 1)        #@ take
                taken[b] = False
        choose(k + 1, used)                    #@ leave

    choose(0, 0)                               #@ begin
    return n - best                            #@ end
`,
        js: `
function fewestHeatings(n, follows) {
  const after = Array.from({ length: n }, () => []);
  for (const [a, b] of follows) after[a].push(b);
  const line = [...after.keys()].filter((a) => after[a].length);   // these can have one
  const taken = Array(n).fill(false);
  let best = 0;

  function choose(k, used) {
    if (used > best) best = used;              //@ best
    if (used + line.length - k <= best) return;   //@ skip
    for (const b of after[line[k]]) {
      if (taken[b]) continue;
      taken[b] = true;                         //@ take
      choose(k + 1, used + 1);                 //@ take
      taken[b] = false;
    }
    choose(k + 1, used);                       //@ leave
  }

  choose(0, 0);                                //@ begin
  return n - best;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> line;             // followers of each firing that has any
  static boolean[] taken;
  static int best;

  static void choose(int k, int used) {
    best = Math.max(best, used);               //@ best
    if (used + line.size() - k <= best) return;   //@ skip
    for (int b : line.get(k)) {
      if (taken[b]) continue;
      taken[b] = true;                         //@ take
      choose(k + 1, used + 1);                 //@ take
      taken[b] = false;
    }
    choose(k + 1, used);                       //@ leave
  }

  static int fewestHeatings(int n, int[][] follows) {
    line = new ArrayList<>();
    for (int i = 0; i < n; i++) line.add(new ArrayList<>());
    for (int[] pair : follows) line.get(pair[0]).add(pair[1]);
    line.removeIf(List::isEmpty);
    taken = new boolean[n];
    best = 0;

    choose(0, 0);                              //@ begin
    return n - best;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Kiln {
  vector<vector<int>> line;                    // followers of each firing that has any
  vector<bool> taken;
  int best = 0;

  void choose(int k, int used) {
    best = max(best, used);                    //@ best
    if (used + (int)line.size() - k <= best) return;   //@ skip
    for (int b : line[k]) {
      if (taken[b]) continue;
      taken[b] = true;                         //@ take
      choose(k + 1, used + 1);                 //@ take
      taken[b] = false;
    }
    choose(k + 1, used);                       //@ leave
  }
};

int fewestHeatings(int n, const vector<vector<int>>& follows) {
  vector<vector<int>> after(n);
  for (const auto& pair : follows) after[pair[0]].push_back(pair[1]);
  Kiln kiln;
  kiln.taken.assign(n, false);
  for (const auto& all : after) if (!all.empty()) kiln.line.push_back(all);

  kiln.choose(0, 0);                           //@ begin
  return n - kiln.best;                        //@ end
}
`,
      },
    },
    {
      id: 'save-one-and-begin-again',
      name: 'Save one heating, then begin again',
      time: 'O(n² · m)', space: 'O(n + m)',
      growth: false,
      cost: 'Every round but the last saves a heating, so there are n rounds at most. In a round up to n firings search, and each search looks at m pairs.',
      idea: [
        'Improve a plan step by step. Go through the firings that have no follower. If one of their arrows leads to a firing that follows nobody yet, use this pair.',
        'If all are taken, do not give up. Ask the one who has it whether it can **change to another follower**. This one may be taken too, so ask on. When the chain of questions ends at a free firing, everybody in it changes, and one more pair is used than before.',
        'After each success begin a new round from the first firing. When a whole round brings nothing, the plan cannot be improved.',
      ],
      right: 'Put a better plan on top of the present one and look only at the pairs in which they differ. They form rows in which old and new pairs take turns, and because the better plan has more pairs, one row begins and ends with new ones. That is just such a chain of questions. So as long as a better plan exists, the search finds a way to improve.',
      use: 'As a first version that is easy to trust. It asks the same firings again and again, and the next approach shows why that is not necessary.',
      views: VIEWS,
      *steps({ n, follows }) {
        const paint = painter(n, follows), after = afterOf(n, follows), before = Array(n).fill(-1)
        let left = n
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { heatings: left }, ...paint([...before], tone, paths) })
        yield draw('begin', `Begin with ${n === 1 ? 'the one heating' : `${n} heatings, one for each firing`}. Then look for a firing that can still get a follower. Each one saves a heating.`)
        for (let round = 1; ; round++) {
          const has = new Set(before)
          let better = false
          for (const a of upTo(n)) {
            if (has.has(a) || !after[a].length) continue
            const { links, asked } = search(a, after, before)
            if (!links) { yield draw('ask', `Round ${round}: ${inVain(a, after[a], before)}`, { bad: [a] }, { bad: asked.map((b) => [before[b], b]).filter(([x]) => x !== a), now: after[a].map((b) => [a, b]) }); continue }
            const say = saved(links, before), old = links.slice(1).map(([x], i) => [x, links[i][1]])
            for (const [x, b] of links) before[b] = x
            left--
            yield draw(['ask', 'save'], `Round ${round}: ${say} ${heatings(left)} left.`, { now: [a, ...links.map((l) => l[1])] }, { now: links, gone: old })
            better = true
            break
          }
          if (!better) { yield draw('end', `Round ${round}: nobody finds a follower any more. The answer is ${left}.`); return left }
        }
      },
      code: {
        python: `
def fewest_heatings(n, follows):
    after = [[] for _ in range(n)]
    for a, b in follows:
        after[a].append(b)
    before = [-1] * n                          # the firing that b follows
    has_next = [False] * n

    def find(a, asked):
        for b in after[a]:                     #@ ask
            if b in asked:
                continue
            asked.add(b)
            if before[b] < 0 or find(before[b], asked):   #@ ask
                before[b] = a                  #@ save
                return True
        return False

    def improve():
        for a in range(n):
            if not has_next[a] and find(a, set()):
                has_next[a] = True
                return True
        return False

    heatings = n                               #@ begin
    while improve():
        heatings -= 1                          #@ save
    return heatings                            #@ end
`,
        js: `
function fewestHeatings(n, follows) {
  const after = Array.from({ length: n }, () => []);
  for (const [a, b] of follows) after[a].push(b);
  const before = Array(n).fill(-1);            // the firing that b follows
  const hasNext = Array(n).fill(false);

  function find(a, asked) {
    for (const b of after[a]) {                //@ ask
      if (asked.has(b)) continue;
      asked.add(b);
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }

  function improve() {
    for (let a = 0; a < n; a++) {
      if (hasNext[a] || !find(a, new Set())) continue;
      hasNext[a] = true;
      return true;
    }
    return false;
  }

  let heatings = n;                            //@ begin
  while (improve()) heatings--;                //@ save
  return heatings;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> after;
  static int[] before;                         // the firing that b follows
  static boolean[] hasNext;

  static boolean find(int a, boolean[] asked) {
    for (int b : after.get(a)) {               //@ ask
      if (asked[b]) continue;
      asked[b] = true;
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }

  static boolean improve(int n) {
    for (int a = 0; a < n; a++) {
      if (hasNext[a] || !find(a, new boolean[n])) continue;
      hasNext[a] = true;
      return true;
    }
    return false;
  }

  static int fewestHeatings(int n, int[][] follows) {
    after = new ArrayList<>();
    for (int i = 0; i < n; i++) after.add(new ArrayList<>());
    for (int[] pair : follows) after.get(pair[0]).add(pair[1]);
    before = new int[n];
    Arrays.fill(before, -1);
    hasNext = new boolean[n];

    int heatings = n;                          //@ begin
    while (improve(n)) heatings--;             //@ save
    return heatings;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Kiln {
  int n;
  vector<vector<int>> after;
  vector<int> before;                          // the firing that b follows
  vector<bool> hasNext;

  bool find(int a, vector<bool>& asked) {
    for (int b : after[a]) {                   //@ ask
      if (asked[b]) continue;
      asked[b] = true;
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }

  bool improve() {
    for (int a = 0; a < n; a++) {
      vector<bool> asked(n, false);
      if (hasNext[a] || !find(a, asked)) continue;
      hasNext[a] = true;
      return true;
    }
    return false;
  }
};

int fewestHeatings(int n, const vector<vector<int>>& follows) {
  Kiln kiln{n, vector<vector<int>>(n), vector<int>(n, -1), vector<bool>(n, false)};
  for (const auto& pair : follows) kiln.after[pair[0]].push_back(pair[1]);

  int heatings = n;                            //@ begin
  while (kiln.improve()) heatings--;           //@ save
  return heatings;                             //@ end
}
`,
      },
    },
    {
      id: 'ask-each-firing-once',
      name: 'Ask each firing only once',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'There are n searches, one for each firing. Within a search nobody is asked twice, so it looks at each of the m pairs once at most.',
      idea: [
        'The search is the same as before: take a free follower, or let others change to make room. But there are no rounds. Go through the firings once, from the first to the last.',
        'Whoever finds a follower keeps one, perhaps later a different one. Whoever finds none is the last of its chain for good and is not asked again.',
      ],
      right: 'Why is one question enough? Suppose `a` found nobody, and then others change their followers. A change only happens along a chain that ends at a free firing. If `a` could now reach a free one, its way would have to touch this chain. But then it could have followed the chain to its free end before the change, and the first search would have found that. So the answer to `a` stays no.',
      use: 'The one to remember. For a hundred thousand firings, search for many at the same time, with the method of Hopcroft and Karp.',
      views: VIEWS,
      *steps({ n, follows }) {
        const paint = painter(n, follows), after = afterOf(n, follows), before = Array(n).fill(-1), ends = []
        let left = n
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { heatings: left }, ...paint([...before], { kept: ends, ...tone }, paths) })
        yield draw('begin', `At first each firing has its own heating, that makes ${n}. Ask each one once for a follower. Every success saves a heating.`)
        for (const a of upTo(n)) {
          const { links, asked } = search(a, after, before)
          if (!links) {
            ends.push(a)
            yield draw('ask', after[a].length ? `${inVain(a, after[a], before)} So a chain ends with ${a}, and it will not be asked again.` : `Nothing can come straight after ${a}. It is the last of its chain.`, { bad: [a] }, asked.length ? { bad: asked.map((b) => [before[b], b]), now: after[a].map((b) => [a, b]) } : {})
            continue
          }
          const say = saved(links, before), old = links.slice(1).map(([x], i) => [x, links[i][1]])
          for (const [x, b] of links) before[b] = x
          left--
          yield draw(['ask', 'save'], `${say} ${heatings(left)} left.`, { now: [a, ...links.map((l) => l[1])] }, { now: links, gone: old })
        }
        yield draw('end', `Everybody has been asked. ${chainsOf(before).length === 1 ? 'There is 1 chain' : `There are ${chainsOf(before).length} chains`}, so the answer is ${left}.`)
        return left
      },
      code: {
        python: `
def fewest_heatings(n, follows):
    after = [[] for _ in range(n)]
    for a, b in follows:
        after[a].append(b)
    before = [-1] * n                          # the firing that b follows

    def find(a, asked):
        for b in after[a]:                     #@ ask
            if b in asked:
                continue
            asked.add(b)
            if before[b] < 0 or find(before[b], asked):   #@ ask
                before[b] = a                  #@ save
                return True
        return False

    heatings = n                               #@ begin
    for a in range(n):
        if find(a, set()):
            heatings -= 1                      #@ save
    return heatings                            #@ end
`,
        js: `
function fewestHeatings(n, follows) {
  const after = Array.from({ length: n }, () => []);
  for (const [a, b] of follows) after[a].push(b);
  const before = Array(n).fill(-1);            // the firing that b follows

  function find(a, asked) {
    for (const b of after[a]) {                //@ ask
      if (asked.has(b)) continue;
      asked.add(b);
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }

  let heatings = n;                            //@ begin
  for (let a = 0; a < n; a++) {
    if (find(a, new Set())) heatings--;        //@ save
  }
  return heatings;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> after;
  static int[] before;                         // the firing that b follows

  static boolean find(int a, boolean[] asked) {
    for (int b : after.get(a)) {               //@ ask
      if (asked[b]) continue;
      asked[b] = true;
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }

  static int fewestHeatings(int n, int[][] follows) {
    after = new ArrayList<>();
    for (int i = 0; i < n; i++) after.add(new ArrayList<>());
    for (int[] pair : follows) after.get(pair[0]).add(pair[1]);
    before = new int[n];
    Arrays.fill(before, -1);

    int heatings = n;                          //@ begin
    for (int a = 0; a < n; a++) {
      if (find(a, new boolean[n])) heatings--; //@ save
    }
    return heatings;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Kiln {
  vector<vector<int>> after;
  vector<int> before;                          // the firing that b follows

  bool find(int a, vector<bool>& asked) {
    for (int b : after[a]) {                   //@ ask
      if (asked[b]) continue;
      asked[b] = true;
      if (before[b] < 0 || find(before[b], asked)) {   //@ ask
        before[b] = a;                         //@ save
        return true;
      }
    }
    return false;
  }
};

int fewestHeatings(int n, const vector<vector<int>>& follows) {
  Kiln kiln{vector<vector<int>>(n), vector<int>(n, -1)};
  for (const auto& pair : follows) kiln.after[pair[0]].push_back(pair[1]);

  int heatings = n;                            //@ begin
  for (int a = 0; a < n; a++) {
    vector<bool> asked(n, false);
    if (kiln.find(a, asked)) heatings--;       //@ save
  }
  return heatings;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives each firing the first follower that is still free',
      js: `
function fewestHeatings(n, follows) {
  const taken = new Set();
  for (let a = 0; a < n; a++) {
    const pair = follows.find(([x, y]) => x === a && !taken.has(y));
    if (pair) taken.add(pair[1]);
  }
  return n - taken.size;
}
`,
    },
    {
      name: 'Takes the longest chain away, again and again',
      js: `
function fewestHeatings(n, follows) {
  const left = new Set(Array.from({ length: n }, (_, i) => i));
  let chains = 0;
  while (left.size) {
    const known = new Map();
    const from = (a) => {
      if (!known.has(a)) {
        let best = [];
        for (const [x, y] of follows) if (x === a && left.has(y) && from(y).length > best.length) best = from(y);
        known.set(a, [a, ...best]);
      }
      return known.get(a);
    };
    let longest = [];
    for (const a of left) if (from(a).length > longest.length) longest = from(a);
    for (const a of longest) left.delete(a);
    chains++;
  }
  return chains;
}
`,
    },
    {
      name: 'Counts beginnings and ends instead of pairs',
      js: `
function fewestHeatings(n, follows) {
  return n - Math.min(new Set(follows.map((f) => f[0])).size, new Set(follows.map((f) => f[1])).size);
}
`,
    },
    {
      name: 'Lets a chain pass through a firing that is done already',
      js: `
function fewestHeatings(n, follows) {
  const later = Array.from({ length: n }, () => new Set());
  for (const [a, b] of follows) later[a].add(b);
  for (const set of later) for (const x of set) for (const y of later[x]) set.add(y);
  const before = Array(n).fill(-1);
  const find = (a, asked) => [...later[a]].some((b) => { if (asked.has(b)) return false; asked.add(b); if (before[b] >= 0 && !find(before[b], asked)) return false; before[b] = a; return true; });
  let chains = n;
  for (let a = 0; a < n; a++) if (find(a, new Set())) chains--;
  return chains;
}
`,
    },
  ],
  mistakes: [
    { title: 'Being satisfied with the first free follower', text: 'If 0 takes 1, although 2 would do as well, nothing is left for 3, which only fits before 1. Whether a choice was good shows only later, so it must be possible to change it.', wrong: 'Gives each firing the first follower that is still free', shows: { n: 4, follows: [[0, 1], [0, 2], [3, 1]] } },
    { title: 'Always taking the longest chain', text: 'A long chain looks like a bargain, but it can tear two others apart. Here 0 → 1 → 2 → 3 is the longest and leaves 4 and 5 alone. With 0 → 1 → 4 and 5 → 2 → 3 there are only two chains.', wrong: 'Takes the longest chain away, again and again', shows: { n: 6, follows: [[0, 1], [1, 2], [2, 3], [1, 4], [5, 2]] } },
    { title: 'Counting beginnings and ends', text: 'A firing with several arrows can use only one of them. So it is not enough to count who has a follower at all: here both 0 and 1 have one, but it is the same.', wrong: 'Counts beginnings and ends instead of pairs', shows: { n: 5, follows: [[0, 2], [1, 2], [2, 3], [2, 4]] } },
    { title: 'Jumping over a firing', text: 'If 1 can follow 0 and 2 can follow 1, that does not mean that 2 can follow 0: without firing 1 in between the kiln is still too hot. And nothing may be fired twice.', wrong: 'Lets a chain pass through a firing that is done already', shows: { n: 5, follows: [[3, 2], [4, 2], [2, 0], [2, 1]] } },
  ],
  questions: [
    { q: 'What does this have to do with forming pairs on two sides?', a: 'Write every firing down twice, once on the left as “comes first” and once on the right as “comes straight after”. A pair joins one from the left with one from the right, and nobody may be used twice on a side. So the largest number of pairs is a maximum matching.' },
    { q: 'Why must there be no circle?', a: 'In a circle every firing would have a follower and follow another one. The pairs would save as many heatings as there are firings, and 0 chains would be left. That makes no sense, somebody has to begin.' },
    { q: 'What if a chain may pass through a firing that is done already?', a: 'Then add an entry for every pair that is linked over other firings, and use the same method. For that version there is a nice statement by Dilworth: the fewest chains are as many as the largest set in which no two can come one after the other.' },
    { q: 'How do I get the chains themselves?', a: 'They are all in `before`. The firings with -1 begin a chain. Turn the list round once, so that you know the follower of each, and go on from the beginnings.' },
    { q: 'Where else do such chains come up?', a: 'With drivers and trips: each trip can be followed by some others in time, and the fewest chains are the fewest drivers. The same goes for rooms and events, or for machines and orders.' },
  ],
  related: ['most-pairs-between-two-sides', 'order-tasks-by-what-they-need', 'longest-way-through-arrows'],
}
