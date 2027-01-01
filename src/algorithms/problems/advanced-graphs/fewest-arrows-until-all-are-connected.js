const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const either = (xs) => list(xs).replace(' and ', ' or ')
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const up = (xs) => [...xs].sort((a, b) => a - b)
const turned = (pairs) => pairs.map(([a, b]) => [b, a])
const listsOf = (n, pairs) => { const out = upTo(n).map(() => []); for (const [a, b] of pairs) out[a].push(b); return out }
const few = (k) => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][k] ?? String(k)
const Few = (k) => few(k).replace(/^./, (c) => c.toUpperCase())
// A group of islands in a sentence: 5, or (0, 3)
const named = (g) => (g.length === 1 ? String(g[0]) : `(${g.join(', ')})`)
const reach = (from, next) => { const seen = [from]; for (const x of seen) for (const y of next[x]) if (!seen.includes(y)) seen.push(y); return seen }
// The sea of the first sample: the new pigeons close a circle all the way round, and island 7 stands inside it
const SEA = { '8;0,3;3,0;3,1;5,1;1,2;1,7;5,4;4,6;6,4': [[3.8, 1.5], [0.9, 0.3], [1, 1.3], [2, 0.1], [0.2, 2], [0, 0.8], [3.2, 2.4], [1.9, 1]] }
const ring = (n) => upTo(n).map((i) => { const a = Math.PI * ((2 * i) / n - (n % 2 ? 0.5 : 1)); return [2.6 * Math.cos(a), Math.sin(a)] })
const seaOf = (n, pigeons) => SEA[[n, ...pigeons].join(';')] ?? ring(n)

/** The islands from which one has to begin until everybody is reached, taken in this order. */
function begun(n, order, next) {
  const seen = Array(n).fill(false), from = []
  for (const start of order) {
    if (seen[start]) continue
    from.push(start)
    seen[start] = true
    const todo = [start]
    while (todo.length) for (const y of next[todo.pop()]) if (!seen[y]) { seen[y] = true; todo.push(y) }
  }
  return from
}
function needed(n, pigeons) {
  const forth = listsOf(n, pigeons), back = listsOf(n, turned(pigeons)), a = begun(n, upTo(n), forth), b = begun(n, upTo(n), back)
  return a.length === 1 && b.length === 1 ? 0 : Math.max(begun(n, a.reverse(), forth).length, begun(n, b.reverse(), back).length)
}
/** Groups, those without a way in or out, the ways between them, and the new pigeons one by one with the reason. */
function planOf(n, pigeons) {
  const forth = listsOf(n, pigeons), all = upTo(n).map((i) => reach(i, forth)), groups = []
  for (const i of upTo(n)) if (!groups.some((g) => g.includes(i))) groups.push(up(all[i].filter((j) => all[j].includes(i))))
  const noIn = groups.filter((g) => !pigeons.some(([a, b]) => g.includes(b) && !g.includes(a))), noOut = groups.filter((g) => !pigeons.some(([a, b]) => g.includes(a) && !g.includes(b)))
  const ways = [], fresh = [], leftOut = [...noOut], leftIn = []
  if (groups.length === 1) return { groups, noIn: [], noOut: [], ways, fresh }
  for (const from of noIn) {
    const to = leftOut.find((g) => all[from[0]].includes(g[0]))
    if (!to) { leftIn.push(from); continue }
    leftOut.splice(leftOut.indexOf(to), 1)
    // The shortest way from the first island of the one to the last island of the other
    const before = { [from[0]]: null }, line = [from[0]], steps = []
    for (const x of line) for (const y of forth[x]) if (!(y in before)) { before[y] = x; line.push(y) }
    for (let x = to.at(-1); before[x] !== null; x = before[x]) steps.unshift([before[x], x])
    ways.push({ from, to, steps })
  }
  ways.forEach(({ to }, i) => fresh.push({ kind: 'circle', last: i === ways.length - 1, out: to, into: ways[(i + 1) % ways.length].from }))
  while (leftIn.length || leftOut.length) {
    const into = leftIn.shift(), out = leftOut.shift()
    fresh.push({ kind: into && out ? 'both' : into ? 'in' : 'out', out: out ?? ways[0].to, into: into ?? ways[0].from })
  }
  return { groups, noIn, noOut, ways, fresh: fresh.map((f) => ({ ...f, pair: [f.out.at(-1), f.into[0]] })) }
}
const choose = (of, k) => upTo(k).reduce((r, i) => (r * (of - i)) / (i + 1), 1)

export default {
  rank: 789,
  title: 'Fewest arrows until all are connected',
  known: ['strong connectivity augmentation'],
  also: ['make a directed graph strongly connected', 'minimum edges to add for strong connectivity', 'strongly connected augmentation'],
  level: 'very hard',
  tags: ['graph', 'strong components', 'depth-first search', 'greedy'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Islands send letters by carrier pigeon, and a pigeon only flies home. How many more pigeons does it take until all can write to all?',

  task: [
    'On some islands there is no telephone, so letters go by carrier pigeon. A pigeon knows only one way: home. The islands are numbered from 0 to `islands - 1`. An entry `[a, b]` in `pigeons` is a pigeon that sits on island `a` and has its home on `b`. So it carries letters from `a` to `b`, **but never from `b` to `a`**.',
    'A letter may be sent on from island to island. Fishing boats bring the pigeons back, so each of them can fly as often as you like.',
    'Return how many new pigeons are needed at least, so that everybody can write to everybody. No pigeon is on the list twice.',
  ],
  call: {
    name: 'newPigeons',
    takes: {
      islands: { type: 'int', label: 'Islands', min: 1, max: 50000, most: 8 },
      pigeons: { type: 'int[][]', label: 'Pigeons (sits on, flies to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 14 },
    },
    gives: 'int',
    valid({ islands, pigeons }) {
      if (pigeons.some((p) => p.length !== 2)) return 'Each pigeon needs two islands, such as [0, 3].'
      if (pigeons.some(([a, b]) => a === b)) return 'A pigeon has to fly to another island.'
      const far = pigeons.flat().find((x) => x >= islands)
      if (far !== undefined) return `There is no island ${far}. With ${islands} ${islands === 1 ? 'island' : 'islands'} the last one is ${islands - 1}.`
      if (new Set(pigeons.map(([a, b]) => a * islands + b)).size < pigeons.length) return 'Name each pigeon only once.'
    },
  },
  examples: [
    { in: { islands: 8, pigeons: [[0, 3], [3, 0], [3, 1], [5, 1], [1, 2], [1, 7], [5, 4], [4, 6], [6, 4]] }, out: 3, why: 'With new pigeons from 2 to 5, from 6 to 0 and from 7 to 0 all can write to all. Two are not enough: 2, 7 and the pair 4 and 6 each need a pigeon that flies out.' },
    { in: { islands: 4, pigeons: [[2, 0], [0, 1], [1, 3]] }, out: 1, why: 'A pigeon from 3 to 2 closes the circle.' },
    { in: { islands: 3, pigeons: [[1, 0], [0, 2], [2, 1]] }, out: 0, why: 'The three islands form a circle already, so everybody can write to everybody.' },
    { in: { islands: 4, pigeons: [] }, out: 4, why: 'Each island needs a pigeon that flies in, and with four pigeons in a circle that works out.' },
  ],
  limits: [
    { is: '1 to 50,000 islands, 0 to 100,000 pigeons', so: 'You can only go through the islands and pigeons a few times. Trying out new pigeons is out of the question.' },
    { is: 'A way can lead over up to 50,000 islands', so: 'A function that calls itself for each island goes too deep. Keep the islands that are still to do in a list of your own.' },
  ],
  hints: [
    'Is there an island that nobody can write to? Then a new pigeon has to fly to it. Can this one pigeon help somewhere else as well?',
    'Islands that can write to each other can be treated as one. Which of these groups need a pigeon that flies in, and which need one that flies out?',
    'Say two groups need a pigeon that flies in, and three need one that flies out. How many new pigeons is that at least? Is it always enough?',
  ],
  asks: {
    views: { sea: { type: 'graph', label: 'arrow: a pigeon flies this way', directed: true } },
    *steps({ islands: n, pigeons }) {
      const pos = seaOf(n, pigeons), draw = (tone = {}, kept = [], fresh = []) => ({ nodes: upTo(n), pos, edges: [...pigeons, ...fresh], tone, paths: { kept, good: fresh } })
      yield { say: 'Eight islands. An arrow is a pigeon: from 5 one flies to 1. Nobody flies back from 1 to 5.', sea: draw({ pair: [5, 1] }, [[5, 1]]) }
      yield { say: 'Letters can be sent on. So 5 can write to 2 as well, over island 1.', sea: draw({ pair: [5, 1, 2] }, [[5, 1], [1, 2]]) }
      yield { say: 'But 2 cannot write to anybody, for no pigeon sits there. And nobody can write to 5.', sea: draw({ bad: [2, 5] }) }
      yield { say: 'One new pigeon from 2 to 5 helps both of them. More are needed until everybody can write to everybody.', sea: draw({ good: [2, 5] }, [], [[2, 5]]) }
      yield { say: 'With these three new pigeons all is well. Two are never enough here, so return 3.', sea: draw({ good: upTo(n) }, [], [[2, 5], [6, 0], [7, 0]]) }
    },
  },
  hidden: [
    { name: 'One island', in: { islands: 1, pigeons: [] }, breaks: 'Code that forgets that a single group needs nothing.', catches: ['Forgets that a single group needs nothing', 'Counts islands without a pigeon in or out, not groups'] },
    { name: 'Two islands and one pigeon', in: { islands: 2, pigeons: [[1, 0]] }, breaks: 'Code that leaves out the second round.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'Two circles without a link', in: { islands: 6, pigeons: [[0, 1], [1, 2], [2, 0], [3, 5], [5, 4], [4, 3]] }, breaks: 'Code that counts islands without a pigeon in or out, not groups.', catches: ['Adds up both numbers', 'Counts islands without a pigeon in or out, not groups'] },
    { name: 'All write to one', in: { islands: 5, pigeons: [[1, 0], [2, 0], [3, 0], [4, 0]] }, breaks: 'Code that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'One writes to all', in: { islands: 5, pigeons: [[4, 0], [4, 1], [4, 2], [4, 3]] }, breaks: 'Code that leaves out the second round, or that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'One alone, the others in a circle', in: { islands: 5, pigeons: [[0, 1], [1, 3], [3, 4], [4, 0]] }, breaks: 'Code that counts islands without a pigeon in or out, not groups.', catches: ['Adds up both numbers', 'Counts islands without a pigeon in or out, not groups'] },
    { name: 'The one that all begin from comes last', in: { islands: 6, pigeons: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0]] }, breaks: 'Code that leaves out the second round, or that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'One long way that begins at 0', in: { islands: 5, pigeons: [[0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Code that leaves out the second round, or that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'Two ways in, two ways out', in: { islands: 6, pigeons: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5]] }, breaks: 'Code that leaves out the second round, or that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'A circle that a way leads out of', in: { islands: 5, pigeons: [[2, 3], [3, 4], [4, 2], [4, 1], [1, 0]] }, breaks: 'Code that leaves out the second round, or that adds up both numbers.', catches: ['Adds up both numbers', 'Leaves out the second round'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try it out, with one more each time” runs out of time here.', catches: ['try-new-pigeons', 'Adds up both numbers', 'Counts islands without a pigeon in or out, not groups', 'Leaves out the second round'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try it out, with one more each time” runs out of time here.', catches: ['try-new-pigeons', 'Adds up both numbers', 'Leaves out the second round'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 7), pigeons = [], seen = new Set()
    const add = (a, b) => { const key = a * size + b; if (a !== b && !seen.has(key) && pigeons.length < (n ? 100000 : 14)) { seen.add(key); pigeons.push([a, b]) } }
    // Circles of several sizes, and pigeons that only lead on; every now and then all of it closes to one group
    const mix = r.shuffle(upTo(size)), long = r.pick([1, 3, 40])
    for (let i = 0; i < size;) { const k = Math.min(size - i, r.int(1, n ? long : 3)); for (let j = 0; k > 1 && j < k; j++) add(mix[i + j], mix[i + ((j + 1) % k)]); i += k }
    for (let k = n ? Math.floor(n * r.pick([0.3, 0.8, 0.95])) : r.int(0, size); k > 0; k--) { const a = r.int(0, size - 2); add(mix[a], mix[r.int(a + 1, size - 1)]) }
    if (r.chance(0.15)) for (let i = 0; i < size; i++) add(mix[i], mix[(i + 1) % size])
    // Small ones only as far from the goal as trying out can manage
    const most = [0, 1, 2, 3, 4, 4, 3, 3][size] ?? 0
    while (!n && needed(size, pigeons) > most) add(r.int(0, size - 1), r.int(0, size - 1))
    return { islands: size, pigeons: r.shuffle(pigeons) }
  },
  // One long way against the order of the numbers, and beside it a pigeon over every second island
  worst: (n) => ({ islands: n, pigeons: [...upTo(n - 1).map((i) => [i + 1, i]), ...upTo(Math.max(0, n - 2)).map((i) => [i + 2, i]), ...upTo(n > 6 ? 3 : 0).map((i) => [i + 3, i])] }),

  approaches: [
    {
      id: 'try-new-pigeons',
      name: 'Try it out, with one more each time',
      time: 'O(n²ᵏ · (n + m))', space: 'O(n + m)',
      cost: 'n islands, m pigeons, k new ones. From 50 islands there are 50 · 49 = 2,450 pigeons you could add. To choose three of them there are more than 2 billion ways, and after each choice you walk over all islands.',
      idea: [
        'A new pigeon can sit on any island and fly to any other. Try no new one first, then each single one, then any two, and so on. The first number that works is the answer.',
        'How do you see that everybody can write to everybody? Two walks from island 0 are enough: one along the arrows, one against them. If both get to all islands, everybody can write to 0, and 0 can send it on to everybody.',
        'In the code `pairs` holds all pigeons you could add. `works` tries to get along with `left` more of them. It takes them only from place `first` on, so that no choice comes twice.',
      ],
      right: 'All choices of a size are tried before a larger one comes. So the first that works is one of the smallest. And at some point one does work: with a pigeon from every island to the next and from the last to the first, all can write to all.',
      use: 'For up to about six islands, and to check a quicker way.',
      views: { sea: { type: 'graph', label: 'orange: can send, blue: is reached from it', directed: true } },
      *steps({ islands: n, pigeons }) {
        const pos = seaOf(n, pigeons), { fresh } = planOf(n, pigeons), pairs = fresh.map((f) => f.pair), k = pairs.length
        for (let used = 0; used <= k; used++) {

          const now = pairs.slice(0, used), forth = listsOf(n, [...pigeons, ...now]), ways = choose(n * (n - 1), used), names = list(now.map(([a, b]) => `${a} to ${b}`))
          const from = upTo(n).find((i) => reach(i, forth).length < n), got = from === undefined ? upTo(n) : up(reach(from, forth))
          const miss = upTo(n).filter((i) => !got.includes(i)), cannot = `${from} cannot write to ${miss.length === n - 1 ? 'anybody' : either(miss)}.`
          const many = `There are ${used === 1 ? `${n} · ${n - 1} = ` : ''}${ways.toLocaleString('en-US')} ways to add ${few(used)} new ${used === 1 ? 'pigeon' : 'pigeons'}`
          yield {
            at: 'check', vars: { new: used },
            say: from === undefined ? (used ? `${many}. This one works: ${names}. So the answer is ${used}.` : 'Without a new pigeon everybody can write to everybody already. So the answer is 0.') : used ? `${many}, and none works. With ${names}, for example, ${cannot}` : `First try it without a new pigeon. But ${cannot}`,
            sea: { nodes: upTo(n), pos, edges: [...pigeons, ...now], tone: from === undefined ? { good: upTo(n) } : { now: [from], pair: got.filter((x) => x !== from) }, paths: { good: now } },
          }
        }
        return k
      },
      code: {
        python: `
def new_pigeons(islands, pigeons):
    def reaches_all(flights):
        seen = {0}
        todo = [0]
        while todo:
            island = todo.pop()
            for a, b in flights:
                if a == island and b not in seen:
                    seen.add(b)
                    todo.append(b)
        return len(seen) == islands

    pairs = [(a, b) for a in range(islands) for b in range(islands) if a != b]

    def works(left, first, flights):
        if left == 0:
            back = [(b, a) for a, b in flights]
            return reaches_all(flights) and reaches_all(back)   #@ check
        for i in range(first, len(pairs)):
            flights.append(pairs[i])
            if works(left - 1, i + 1, flights):
                return True
            flights.pop()
        return False

    flights = [(a, b) for a, b in pigeons]
    new = 0
    while not works(new, 0, flights):
        new += 1
    return new
`,
        js: `
function newPigeons(islands, pigeons) {
  function reachesAll(flights) {
    const seen = new Set([0]), todo = [0];
    while (todo.length > 0) {
      const island = todo.pop();
      for (const [a, b] of flights) {
        if (a !== island || seen.has(b)) continue;
        seen.add(b);
        todo.push(b);
      }
    }
    return seen.size === islands;
  }

  const pairs = [];
  for (let a = 0; a < islands; a++) {
    for (let b = 0; b < islands; b++) if (a !== b) pairs.push([a, b]);
  }

  function works(left, first, flights) {
    if (left === 0) {
      const back = flights.map(([a, b]) => [b, a]);
      return reachesAll(flights) && reachesAll(back);   //@ check
    }
    for (let i = first; i < pairs.length; i++) {
      flights.push(pairs[i]);
      if (works(left - 1, i + 1, flights)) return true;
      flights.pop();
    }
    return false;
  }

  const flights = [...pigeons];
  let count = 0;
  while (!works(count, 0, flights)) count++;
  return count;
}
`,
        java: `
import java.util.*;

class Solution {
  static int islandCount;
  static List<int[]> pairs;

  static boolean reachesAll(List<int[]> flights, int from, int to) {
    boolean[] seen = new boolean[islandCount];
    Deque<Integer> todo = new ArrayDeque<>();
    seen[0] = true;
    todo.push(0);
    int count = 1;
    while (!todo.isEmpty()) {
      int island = todo.pop();
      for (int[] flight : flights) {
        if (flight[from] != island || seen[flight[to]]) continue;
        seen[flight[to]] = true;
        todo.push(flight[to]);
        count++;
      }
    }
    return count == islandCount;
  }

  static boolean works(int left, int first, List<int[]> flights) {
    if (left == 0) {
      return reachesAll(flights, 0, 1) && reachesAll(flights, 1, 0);   //@ check
    }
    for (int i = first; i < pairs.size(); i++) {
      flights.add(pairs.get(i));
      boolean done = works(left - 1, i + 1, flights);
      flights.remove(flights.size() - 1);
      if (done) return true;
    }
    return false;
  }

  static int newPigeons(int islands, int[][] pigeons) {
    islandCount = islands;
    pairs = new ArrayList<>();
    for (int a = 0; a < islands; a++) {
      for (int b = 0; b < islands; b++) if (a != b) pairs.add(new int[]{a, b});
    }
    int count = 0;
    while (!works(count, 0, new ArrayList<>(Arrays.asList(pigeons)))) count++;
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool reachesAll(int islands, const vector<vector<int>>& flights, int from, int to) {
  vector<bool> seen(islands, false);
  vector<int> todo{0};
  seen[0] = true;
  int count = 1;
  while (!todo.empty()) {
    int island = todo.back();
    todo.pop_back();
    for (const auto& flight : flights) {
      if (flight[from] != island || seen[flight[to]]) continue;
      seen[flight[to]] = true;
      todo.push_back(flight[to]);
      count++;
    }
  }
  return count == islands;
}

bool works(int islands, const vector<vector<int>>& pairs, int left, size_t first,
           vector<vector<int>>& flights) {
  if (left == 0) {
    return reachesAll(islands, flights, 0, 1) && reachesAll(islands, flights, 1, 0);  //@ check
  }
  for (size_t i = first; i < pairs.size(); i++) {
    flights.push_back(pairs[i]);
    bool done = works(islands, pairs, left - 1, i + 1, flights);
    flights.pop_back();
    if (done) return true;
  }
  return false;
}

int newPigeons(int islands, const vector<vector<int>>& pigeons) {
  vector<vector<int>> pairs, flights = pigeons;
  for (int a = 0; a < islands; a++) {
    for (int b = 0; b < islands; b++) if (a != b) pairs.push_back({a, b});
  }
  int count = 0;
  while (!works(islands, pairs, count, 0, flights)) count++;
  return count;
}
`,
      },
    },
    {
      id: 'groups-without-a-way-in-or-out',
      name: 'Find groups without a way in or out',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Two walks over all islands find the groups. One look at each pigeon shows which groups have a way in or out. Nothing has to be tried.',
      idea: [
        'Islands that can write to each other form a **group**. One new pigeon to any of them serves them all. A group that no pigeon from outside flies to needs a new one that flies in. A group that no pigeon leaves needs one that flies out.',
        'Count both kinds. One new pigeon can take care of one of each kind, no more. So the **larger of the two numbers** is needed at least. That it is also enough is shown in the drawing. If all islands are one group, nothing is needed.',
        'To find the groups, walk along the arrows and note each island in `done` when nothing new is left behind it. Then go through `done` from the back and walk against the arrows: each walk collects one group. Why it does is told at “Groups in which everyone reaches everyone”. On the `stack`, `island + n` lies below all that is found from this island. When it comes out, the island is done.',
      ],
      right: [
        'Call a group without a way in a start, and one without a way out an end. Every other group lies on a way from a start to an end. Join each start to an end that it can write to, as many pairs as possible. New pigeons from the end of each way to the start of the next make one large circle.',
        'A start left over can write to some end. That end is in a pair already, or this would be one more, so it lies on the circle. In the same way an end left over is reached from the circle. So one pigeon from such an end to such a start hooks in both. That takes as many pigeons as the larger number says.',
      ],
      use: 'When you want to know which pigeons to buy as well, or need the groups anyway.',
      views: { sea: { type: 'graph', label: 'violet: a way there is, green: new', directed: true }, into: { type: 'set', label: 'need one that flies in' }, out: { type: 'set', label: 'need one that flies out' } },
      *steps({ islands: n, pigeons }) {
        const pos = seaOf(n, pigeons), { groups, noIn, noOut, ways, fresh } = planOf(n, pigeons), large = groups.filter((g) => g.length > 1), served = { into: new Set(), out: new Set() }, built = [], cell = (g) => g.join(', ')
        const step = (at, say, tone, { into = true, out = true, kept = [], good = built } = {}) => ({
          at, say, sea: { nodes: upTo(n), pos, edges: [...pigeons, ...good], tone, paths: { kept, good } },
          into: { cells: into ? noIn.map(cell) : [], tone: into ? { gone: noIn.filter((g) => served.into.has(g)).map(cell), ...(tone.pair && !served.into.size ? { pair: noIn.map(cell) } : {}) } : {} },
          out: { cells: out ? noOut.map(cell) : [], tone: out ? { gone: noOut.filter((g) => served.out.has(g)).map(cell), ...(tone.now && !served.out.size ? { now: noOut.map(cell) } : {}) } : {} },
        })
        const colour = { kept: [], pair: [], good: [] }
        large.forEach((g, i) => colour[['kept', 'pair', 'good'][i % 3]].push(...g))
        yield step('group', groups.length === 1 ? (n === 1 ? 'One island is a group by itself.' : 'Everybody can write to everybody, so all islands are one group.') : !large.length ? 'First find the groups. Nowhere can two islands write to each other in both directions, so each one is a group by itself.' : `First find the groups. ${list(large.map(named))} ${large.length === 1 ? 'is one: these' : 'are such groups, in each of them all'} can write to each other. ${large.flat().length < n ? 'Every other island is a group by itself.' : ''}`.trim(), colour, { into: false, out: false })
        if (groups.length === 1) { yield step('one', 'With a single group no new pigeon is needed. The answer is 0.', { good: upTo(n) }, { into: false, out: false }); return 0 }
        yield step('ways', `No pigeon flies from outside to ${either(noIn.map(named))}. ${noIn.length === 1 ? 'Nobody else can write to it, so a new pigeon has to fly to it.' : 'Nobody else can write to them, so to each of them a new pigeon has to fly.'}`, { pair: noIn.flat() }, { out: false })
        yield step('ways', `No pigeon flies out of ${either(noOut.map(named))}. ${noOut.length === 1 ? 'It cannot write to anybody else, so a new pigeon has to fly from it.' : 'They cannot write to anybody else, so from each of them a new pigeon has to fly.'}`, { now: noOut.flat() })
        const k = Math.max(noIn.length, noOut.length)
        yield step('end', `${Few(noIn.length)} ${noIn.length === 1 ? 'group needs' : 'groups need'} one that flies in, ${few(noOut.length)} ${noOut.length === 1 ? 'needs' : 'need'} one that flies out. A pigeon from an orange group to a blue one does both. So ${few(k)} ${k === 1 ? 'is' : 'are'} needed at least.`, { now: noOut.flat().filter((x) => !noIn.flat().includes(x)), pair: noIn.flat() })
        const kept = ways.flatMap((w) => w.steps), on = ways.flatMap((w) => [...w.from, ...w.to, ...w.steps.flat()])
        yield step([], `${k === 1 ? 'Is it enough?' : `Are ${few(k)} enough?`} ${ways.every((w) => w.from === w.to) ? `${ways.length > 4 ? 'All groups' : list(ways.map((w) => named(w.from)))} are blue and orange at once, so each is a way by itself.` : `Some ways from blue to orange are there already: ${list(ways.slice(0, 3).map((w) => (w.from === w.to ? `${named(w.from)} alone` : `from ${named(w.from)} to ${named(w.to)}`)))}${ways.length > 3 ? ' and so on' : ''}.`} Now join them.`, { kept: on }, { kept })
        for (const f of fresh) {
          built.push(f.pair)
          served.out.add(f.out)
          served.into.add(f.into)
          const name = `${f.pair[0]} to ${f.pair[1]}`
          const why = f.kind === 'circle'
            ? f.last ? `A new pigeon from ${name} closes the circle. All on it can write to each other now.` : `A new pigeon from ${name}: from the end of one way to the start of the next.`
            : f.kind === 'both' ? `${named(f.out)} is reached from the circle, and ${named(f.into)} can write to it. One pigeon from ${name} hooks in both.`
              : f.kind === 'in' ? `${named(f.into)} can write to the circle, but nobody writes to it. One pigeon from ${name} is enough.` : `${named(f.out)} is reached from the circle already. One pigeon back, from ${name}, is enough.`
          yield step([], why, { kept: on.filter((x) => !f.pair.includes(x)), good: f.pair }, { kept, good: [...built] })
        }
        yield step([], `Both lists are done with ${few(k)} new ${k === 1 ? 'pigeon' : 'pigeons'}, and everybody can write to everybody.`, { good: upTo(n) }, { good: [...built] })
        return k
      },
      code: {
        python: `
def new_pigeons(islands, pigeons):
    n = islands
    forth = [[] for _ in range(n)]
    back = [[] for _ in range(n)]
    for a, b in pigeons:
        forth[a].append(b)
        back[b].append(a)

    done = []
    seen = [False] * n
    for start in range(n):
        stack = [start]
        while stack:
            island = stack.pop()
            if island >= n:
                done.append(island - n)
            elif not seen[island]:
                seen[island] = True
                stack.append(island + n)
                stack.extend(forth[island])

    group = [-1] * n
    groups = 0
    for start in reversed(done):
        if group[start] >= 0:
            continue
        group[start] = groups
        stack = [start]
        while stack:
            for other in back[stack.pop()]:
                if group[other] < 0:           #@ group
                    group[other] = groups      #@ group
                    stack.append(other)
        groups += 1                            #@ group

    if groups == 1:
        return 0                               #@ one
    way_in = [False] * groups
    way_out = [False] * groups
    for a, b in pigeons:
        if group[a] != group[b]:
            way_out[group[a]] = True
            way_in[group[b]] = True
    no_way_in = way_in.count(False)            #@ ways
    no_way_out = way_out.count(False)          #@ ways
    return max(no_way_in, no_way_out)          #@ end
`,
        js: `
function newPigeons(islands, pigeons) {
  const n = islands;
  const forth = Array.from({ length: n }, () => []);
  const back = Array.from({ length: n }, () => []);
  for (const [a, b] of pigeons) {
    forth[a].push(b);
    back[b].push(a);
  }

  const done = [], seen = Array(n).fill(false);
  for (let start = 0; start < n; start++) {
    const stack = [start];
    while (stack.length > 0) {
      const island = stack.pop();
      if (island >= n) {
        done.push(island - n);
      } else if (!seen[island]) {
        seen[island] = true;
        stack.push(island + n);
        for (const other of forth[island]) stack.push(other);
      }
    }
  }

  const group = Array(n).fill(-1);
  let groups = 0;
  for (const start of done.reverse()) {
    if (group[start] >= 0) continue;
    group[start] = groups;
    const stack = [start];
    while (stack.length > 0) {
      for (const other of back[stack.pop()]) {
        if (group[other] >= 0) continue;
        group[other] = groups;                 //@ group
        stack.push(other);
      }
    }
    groups++;                                  //@ group
  }

  if (groups === 1) return 0;                  //@ one
  const wayIn = Array(groups).fill(false), wayOut = Array(groups).fill(false);
  for (const [a, b] of pigeons) {
    if (group[a] === group[b]) continue;
    wayOut[group[a]] = true;
    wayIn[group[b]] = true;
  }
  const noWayIn = wayIn.filter((is) => !is).length;     //@ ways
  const noWayOut = wayOut.filter((is) => !is).length;   //@ ways
  return Math.max(noWayIn, noWayOut);          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int newPigeons(int islands, int[][] pigeons) {
    int n = islands;
    List<List<Integer>> forth = new ArrayList<>(), back = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      forth.add(new ArrayList<>());
      back.add(new ArrayList<>());
    }
    for (int[] pigeon : pigeons) {
      forth.get(pigeon[0]).add(pigeon[1]);
      back.get(pigeon[1]).add(pigeon[0]);
    }

    List<Integer> done = new ArrayList<>();
    boolean[] seen = new boolean[n];
    Deque<Integer> stack = new ArrayDeque<>();
    for (int start = 0; start < n; start++) {
      stack.push(start);
      while (!stack.isEmpty()) {
        int island = stack.pop();
        if (island >= n) {
          done.add(island - n);
        } else if (!seen[island]) {
          seen[island] = true;
          stack.push(island + n);
          for (int other : forth.get(island)) stack.push(other);
        }
      }
    }

    int[] group = new int[n];
    Arrays.fill(group, -1);
    int groups = 0;
    for (int i = n - 1; i >= 0; i--) {
      int start = done.get(i);
      if (group[start] >= 0) continue;
      group[start] = groups;
      stack.push(start);
      while (!stack.isEmpty()) {
        for (int other : back.get(stack.pop())) {
          if (group[other] >= 0) continue;
          group[other] = groups;               //@ group
          stack.push(other);
        }
      }
      groups++;                                //@ group
    }

    if (groups == 1) return 0;                 //@ one
    boolean[] wayIn = new boolean[groups], wayOut = new boolean[groups];
    for (int[] pigeon : pigeons) {
      int a = group[pigeon[0]], b = group[pigeon[1]];
      if (a != b) wayOut[a] = wayIn[b] = true;
    }
    int noWayIn = 0, noWayOut = 0;
    for (boolean is : wayIn) if (!is) noWayIn++;     //@ ways
    for (boolean is : wayOut) if (!is) noWayOut++;   //@ ways
    return Math.max(noWayIn, noWayOut);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int newPigeons(int islands, const vector<vector<int>>& pigeons) {
  int n = islands;
  vector<vector<int>> forth(n), back(n);
  for (const auto& pigeon : pigeons) {
    forth[pigeon[0]].push_back(pigeon[1]);
    back[pigeon[1]].push_back(pigeon[0]);
  }

  vector<int> done, stack;
  vector<bool> seen(n, false);
  for (int start = 0; start < n; start++) {
    stack.push_back(start);
    while (!stack.empty()) {
      int island = stack.back();
      stack.pop_back();
      if (island >= n) {
        done.push_back(island - n);
      } else if (!seen[island]) {
        seen[island] = true;
        stack.push_back(island + n);
        for (int other : forth[island]) stack.push_back(other);
      }
    }
  }

  vector<int> group(n, -1);
  int groups = 0;
  for (int i = n - 1; i >= 0; i--) {
    if (group[done[i]] >= 0) continue;
    group[done[i]] = groups;
    stack.push_back(done[i]);
    while (!stack.empty()) {
      int island = stack.back();
      stack.pop_back();
      for (int other : back[island]) {
        if (group[other] >= 0) continue;
        group[other] = groups;                 //@ group
        stack.push_back(other);
      }
    }
    groups++;                                  //@ group
  }

  if (groups == 1) return 0;                   //@ one
  vector<bool> wayIn(groups, false), wayOut(groups, false);
  for (const auto& pigeon : pigeons) {
    int a = group[pigeon[0]], b = group[pigeon[1]];
    if (a != b) wayOut[a] = wayIn[b] = true;
  }
  int noWayIn = count(wayIn.begin(), wayIn.end(), false);      //@ ways
  int noWayOut = count(wayOut.begin(), wayOut.end(), false);   //@ ways
  return max(noWayIn, noWayOut);               //@ end
}
`,
      },
    },
    {
      id: 'once-forwards-once-backwards',
      name: 'Without groups: once forwards, once backwards',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Six walks at most, and each one visits every island and every pigeon once. For 50,000 islands and 100,000 pigeons that is less than a million steps.',
      idea: [
        'You only need the two numbers, not the groups. Send a letter from island 0 to all it can get to. Then begin again at the next island that has no letter yet, until all have one. The islands you had to begin at are the ones that perhaps nobody can write to, apart from those they can answer.',
        'Perhaps, for a later one may well be able to write to an earlier one. So **do it again with new letters, and take these islands in the opposite order**. Where you still have to begin, a new pigeon has to fly to.',
        'With all arrows turned round, the same gives the number of those that need a pigeon out. If one start is enough both ways, 0 can write to all and all to 0: nothing is needed. In the code `begun` is one such round. It gets the `order` of the islands and returns those it had to begin at. `forth` holds the arrows as they are, `back` the same turned round.',
      ],
      right: 'Take a group G that nobody outside can write to. A letter only gets there if you begin in it, and one is enough for all of G. So in both rounds you begin exactly once in it. Every other island X on the list can be written to from such a group G. In the first round G came after X, or X would have had a letter already. So backwards G comes first, and X is crossed off.',
      use: 'When only the number counts. It is one short function, used again and again.',
      views: { sea: { type: 'graph', label: 'orange: begin here, blue: new letters', directed: true }, begun: { type: 'set', label: 'islands you had to begin at' } },
      *steps({ islands: n, pigeons }) {
        const pos = seaOf(n, pigeons), forth = listsOf(n, pigeons), back = listsOf(n, turned(pigeons)), vars = {}
        const step = (at, say, tone, turn, cells, marks = {}) => ({ at, say, vars: { ...vars }, sea: { nodes: upTo(n), pos, edges: turn ? turned(pigeons) : pigeons, tone }, begun: { cells: [...cells], tone: marks } })
        for (const [next, turn] of [[forth, false], [back, true]]) {
          const got = up(reach(0, next)), miss = upTo(n).filter((x) => !got.includes(x))
          if (miss.length) { yield step('one', turn ? `Island 0 can write to everybody, but ${list(miss)} cannot write to 0. So new pigeons are needed.` : `A letter from 0 does not get to ${either(miss)}. So not everybody can write to everybody yet, and new pigeons are needed.`, { now: [0], pair: got.filter((x) => x), bad: miss }, false, []); break }
          if (turn) { yield step('one', n === 1 ? 'There is only one island, so no pigeon is needed. The answer is 0.' : 'Island 0 can write to everybody, and everybody can write to 0. So all can write to all over island 0. The answer is 0.', { good: upTo(n) }, false, []); return 0 }
        }
        const count = {}, arrive = (fresh) => `${fresh.length === 2 ? 'A letter gets' : 'Letters get'} to ${list(up(fresh.slice(1)))}.`
        const result = (left, alone, turn) => `${alone ? `Only ${left[0]} is on the list, so there is no second round to do.` : `Left ${left.length === 1 ? 'is' : 'are'} ${list(up(left))}.`} So ${few(left.length)} new ${left.length === 1 ? 'pigeon has' : 'pigeons have'} to fly ${turn ? 'out, from' : 'in, to'} ${left.length === 1 ? 'this island or another of its group' : 'these islands or others of their groups'}.`
        let known = []
        const starts = [], left = [], off = []
        for (const x of upTo(n)) {
          if (known.includes(x)) continue
          const fresh = reach(x, forth).filter((y) => !known.includes(y)), first = !starts.length
          starts.push(x)
          yield step('start', `${first ? `First round. Begin at ${x}` : `${x} has no letter yet, so begin there`}. ${fresh.length === 1 ? (known.length ? 'Nobody else gets a first letter.' : 'No letter gets away from there.') : arrive(fresh)}`, { now: [x], pair: fresh.slice(1), gone: known }, false, starts, { now: [x] })
          known = [...known, ...fresh]
        }
        const order = [...starts].reverse()
        known = []
        if (order.length > 1) yield step('fresh', `You had to begin at ${list(starts)}. Can a later one write to an earlier one? Take all letters back and go through these islands backwards, ${order[0]} first.`, { now: starts }, false, starts, { now: starts })
        for (const x of order) {
          if (order.length === 1) { left.push(x); break }
          if (known.includes(x)) { off.push(x); yield step('skip', `${x} has a letter already this time. So you need not begin there: cross it off.`, { bad: [x], gone: known.filter((y) => y !== x) }, false, starts, { gone: [...off], good: [...left] }); continue }
          const fresh = reach(x, forth).filter((y) => !known.includes(y))
          left.push(x)
          yield step('start', `Second round. ${known.length ? `${x} still has no letter, so it stays on the list.` : `Begin at ${x}.`} ${fresh.length === 1 ? 'Nobody new gets a letter from there.' : arrive(fresh)}`, { now: [x], pair: fresh.slice(1), gone: known }, false, starts, { gone: [...off], good: [...left] })
          known = [...known, ...fresh]
        }
        vars.needIn = count.in = left.length
        yield step('in', result(left, order.length === 1, false), { good: left }, false, up(left), { good: left })
        // The same with the arrows turned round, told in short
        const others = begun(n, upTo(n), back), last = begun(n, [...others].reverse(), back), away = others.filter((x) => !last.includes(x))
        yield step('turn', 'Now turn all arrows round. A letter then runs back to those who could have sent it. So the same two rounds find the islands that need a pigeon out.', {}, true, [])
        yield step('start', `First round. This time you have to begin at ${list(others)}${others.length === 1 ? '. From there a letter gets to everybody' : ''}.`, { now: others }, true, others, { now: others })
        if (others.length > 1) yield step('skip', `Second round, ${others.at(-1)} first. ${away.length ? `When it is the turn of ${list([...away].reverse())}, ${away.length === 1 ? 'it has' : 'they have'} a letter already. So cross ${away.length === 1 ? 'it' : 'them'} off.` : 'Nobody on the list has a letter when it is their turn, so all of them stay.'}`, { good: last, bad: away }, true, others, { good: last, gone: away })
        vars.needOut = count.out = last.length
        yield step('out', result(last, others.length === 1, true), { good: last }, true, up(last), { good: last })
        const k = Math.max(count.in, count.out)
        yield step('end', `${Few(count.in)} ${count.in === 1 ? 'has' : 'have'} to fly in and ${few(count.out)} out. One new pigeon can do one of each, so the larger number counts. The answer is ${k}.`, { good: upTo(n) }, false, [])
        return k
      },
      code: {
        python: `
def new_pigeons(islands, pigeons):
    forth = [[] for _ in range(islands)]
    back = [[] for _ in range(islands)]
    for a, b in pigeons:
        forth[a].append(b)
        back[b].append(a)

    def begun(order, flights):
        letter = [False] * islands             #@ fresh
        starts = []
        for start in order:
            if letter[start]:                  #@ skip
                continue
            starts.append(start)               #@ start
            letter[start] = True
            todo = [start]
            while todo:
                for other in flights[todo.pop()]:
                    if not letter[other]:
                        letter[other] = True
                        todo.append(other)
        return starts

    everybody = range(islands)
    if len(begun(everybody, forth)) == 1 and len(begun(everybody, back)) == 1:   #@ one
        return 0
    need_in = len(begun(reversed(begun(everybody, forth)), forth))   #@ in
    need_out = len(begun(reversed(begun(everybody, back)), back))    #@ turn out
    return max(need_in, need_out)              #@ end
`,
        js: `
function newPigeons(islands, pigeons) {
  const forth = Array.from({ length: islands }, () => []);
  const back = Array.from({ length: islands }, () => []);
  for (const [a, b] of pigeons) {
    forth[a].push(b);
    back[b].push(a);
  }

  function begun(order, flights) {
    const letter = Array(islands).fill(false), starts = [];//@ fresh
    for (const start of order) {
      if (letter[start]) continue;             //@ skip
      starts.push(start);                      //@ start
      letter[start] = true;
      const todo = [start];
      while (todo.length > 0) {
        for (const other of flights[todo.pop()]) {
          if (letter[other]) continue;
          letter[other] = true;
          todo.push(other);
        }
      }
    }
    return starts;
  }

  const everybody = Array.from({ length: islands }, (_, i) => i);
  if (begun(everybody, forth).length === 1 && begun(everybody, back).length === 1) return 0;  //@ one
  const needIn = begun(begun(everybody, forth).reverse(), forth).length;   //@ in
  const needOut = begun(begun(everybody, back).reverse(), back).length;    //@ turn out
  return Math.max(needIn, needOut);            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> begun(List<Integer> order, List<List<Integer>> flights) {
    boolean[] letter = new boolean[flights.size()];//@ fresh
    List<Integer> starts = new ArrayList<>();
    Deque<Integer> todo = new ArrayDeque<>();
    for (int start : order) {
      if (letter[start]) continue;             //@ skip
      starts.add(start);                       //@ start
      letter[start] = true;
      todo.push(start);
      while (!todo.isEmpty()) {
        for (int other : flights.get(todo.pop())) {
          if (letter[other]) continue;
          letter[other] = true;
          todo.push(other);
        }
      }
    }
    return starts;
  }

  static int need(List<Integer> everybody, List<List<Integer>> flights) {
    List<Integer> starts = begun(everybody, flights);
    Collections.reverse(starts);
    return begun(starts, flights).size();
  }

  static int newPigeons(int islands, int[][] pigeons) {
    List<List<Integer>> forth = new ArrayList<>(), back = new ArrayList<>();
    List<Integer> everybody = new ArrayList<>();
    for (int i = 0; i < islands; i++) {
      forth.add(new ArrayList<>());
      back.add(new ArrayList<>());
      everybody.add(i);
    }
    for (int[] pigeon : pigeons) {
      forth.get(pigeon[0]).add(pigeon[1]);
      back.get(pigeon[1]).add(pigeon[0]);
    }

    boolean toAll = begun(everybody, forth).size() == 1;   //@ one
    boolean fromAll = begun(everybody, back).size() == 1;
    if (toAll && fromAll) return 0;
    int needIn = need(everybody, forth);       //@ in
    int needOut = need(everybody, back);       //@ turn out
    return Math.max(needIn, needOut);          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> begun(const vector<int>& order, const vector<vector<int>>& flights) {
  vector<bool> letter(flights.size(), false);  //@ fresh
  vector<int> starts, todo;
  for (int start : order) {
    if (letter[start]) continue;               //@ skip
    starts.push_back(start);                   //@ start
    letter[start] = true;
    todo.push_back(start);
    while (!todo.empty()) {
      int island = todo.back();
      todo.pop_back();
      for (int other : flights[island]) {
        if (letter[other]) continue;
        letter[other] = true;
        todo.push_back(other);
      }
    }
  }
  return starts;
}

int need(const vector<int>& everybody, const vector<vector<int>>& flights) {
  vector<int> starts = begun(everybody, flights);
  reverse(starts.begin(), starts.end());
  return begun(starts, flights).size();
}

int newPigeons(int islands, const vector<vector<int>>& pigeons) {
  vector<vector<int>> forth(islands), back(islands);
  for (const auto& pigeon : pigeons) {
    forth[pigeon[0]].push_back(pigeon[1]);
    back[pigeon[1]].push_back(pigeon[0]);
  }
  vector<int> everybody(islands);
  for (int i = 0; i < islands; i++) everybody[i] = i;

  bool toAll = begun(everybody, forth).size() == 1;   //@ one
  bool fromAll = begun(everybody, back).size() == 1;
  if (toAll && fromAll) return 0;
  int needIn = need(everybody, forth);         //@ in
  int needOut = need(everybody, back);         //@ turn out
  return max(needIn, needOut);                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up both numbers',
      js: `
function newPigeons(islands, pigeons) {
  const forth = Array.from({ length: islands }, () => []), back = Array.from({ length: islands }, () => []);
  for (const [a, b] of pigeons) { forth[a].push(b); back[b].push(a); }
  function begun(order, flights) {
    const letter = Array(islands).fill(false), starts = [];
    for (const start of order) {
      if (letter[start]) continue;
      starts.push(start);
      letter[start] = true;
      const todo = [start];
      while (todo.length) for (const other of flights[todo.pop()]) if (!letter[other]) { letter[other] = true; todo.push(other); }
    }
    return starts;
  }
  const all = forth.map((_, i) => i), first = begun(all, forth), turned = begun(all, back);
  if (first.length === 1 && turned.length === 1) return 0;
  return begun(first.reverse(), forth).length + begun(turned.reverse(), back).length;
}
`,
    },
    {
      name: 'Forgets that a single group needs nothing',
      js: `
function newPigeons(islands, pigeons) {
  const forth = Array.from({ length: islands }, () => []), back = Array.from({ length: islands }, () => []);
  for (const [a, b] of pigeons) { forth[a].push(b); back[b].push(a); }
  function begun(order, flights) {
    const letter = Array(islands).fill(false), starts = [];
    for (const start of order) {
      if (letter[start]) continue;
      starts.push(start);
      letter[start] = true;
      const todo = [start];
      while (todo.length) for (const other of flights[todo.pop()]) if (!letter[other]) { letter[other] = true; todo.push(other); }
    }
    return starts;
  }
  const all = forth.map((_, i) => i);
  return Math.max(begun(begun(all, forth).reverse(), forth).length, begun(begun(all, back).reverse(), back).length);
}
`,
    },
    {
      name: 'Counts islands without a pigeon in or out, not groups',
      js: `
function newPigeons(islands, pigeons) {
  const arrives = Array(islands).fill(0), leaves = Array(islands).fill(0);
  for (const [a, b] of pigeons) {
    leaves[a]++;
    arrives[b]++;
  }
  return Math.max(arrives.filter((k) => k === 0).length, leaves.filter((k) => k === 0).length);
}
`,
    },
    {
      name: 'Leaves out the second round',
      js: `
function newPigeons(islands, pigeons) {
  const forth = Array.from({ length: islands }, () => []), back = Array.from({ length: islands }, () => []);
  for (const [a, b] of pigeons) { forth[a].push(b); back[b].push(a); }
  function begun(flights) {
    const letter = Array(islands).fill(false);
    let starts = 0;
    for (let start = 0; start < islands; start++) {
      if (letter[start]) continue;
      starts++;
      letter[start] = true;
      const todo = [start];
      while (todo.length) for (const other of flights[todo.pop()]) if (!letter[other]) { letter[other] = true; todo.push(other); }
    }
    return starts;
  }
  const needIn = begun(forth), needOut = begun(back);
  return needIn === 1 && needOut === 1 ? 0 : Math.max(needIn, needOut);
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up both numbers', text: 'A new pigeon has two ends. It sits on an island that needs one flying out and flies to one that needs one flying in. So it counts for both, and the larger number is enough.', wrong: 'Adds up both numbers', shows: { islands: 2, pigeons: [[1, 0]] } },
    { title: 'Forgetting that all may be well already', text: 'If everybody can write to everybody, there is one group. Nobody writes to it from outside, for there is no outside. So both numbers are 1, and yet the answer is 0.', wrong: 'Forgets that a single group needs nothing', shows: { islands: 3, pigeons: [[1, 0], [0, 2], [2, 1]] } },
    { title: 'Looking at single islands', text: 'Here a pigeon flies to each island and one away from each. Still nobody gets from one pair to the other. What counts is whether a pigeon comes from outside the group.', wrong: 'Counts islands without a pigeon in or out, not groups', shows: { islands: 4, pigeons: [[0, 1], [1, 0], [2, 3], [3, 2]] } },
    { title: 'Leaving out the second round', text: 'Begin at 0, and no letter gets away from there. So you begin at 1 as well, and then at 2: three times. But from 2 alone a letter gets to all of them. Only the round backwards shows it.', wrong: 'Leaves out the second round', shows: { islands: 3, pigeons: [[2, 1], [1, 0]] } },
  ],
  questions: [
    { q: 'Which pigeons do I have to buy?', a: 'First find ways from groups without a way in to groups without a way out, as many as you can without using a group twice. Join them to a circle. What is left over is hooked in, one end and one start with each pigeon. The second way shows this step by step.' },
    { q: 'Does it matter where in a group the pigeon sits?', a: 'No. Within a group every letter gets everywhere. That is why a group can be treated as if it were a single island.' },
    { q: 'What if every pigeon could fly in both directions?', a: 'Then it is enough to hang the groups together, and that takes one link less than there are groups. With arrows it can be many more. If 0 has a pigeon to 1, to 2 and to 3, nothing is missing in both directions. As arrows three new ones are needed, for nobody can answer.' },
    { q: 'Why does the second round have to go backwards?', a: 'An island on the list has not been reached by any earlier one. So whoever can write to it comes later in the list. Backwards these come first. In the same order as before you would only begin at the same islands again.' },
    { q: 'Who found this out?', a: 'Kapali Eswaran and Robert Tarjan published it in 1976, in a paper on how to make networks safer by adding as few links as possible.' },
  ],
  related: ['strongly-connected-groups', 'groups-in-the-network-of-missing-links', 'links-missing-to-connect-everything'],
}
