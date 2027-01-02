const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const locksText = (k) => (k === 1 ? '1 lock' : `${k} locks`)
// The rivers of sample 1: two arms meet again, and one canal leads back
const RIVERS = { '8;0,7;0,1;1,3;1,2;7,2;2,3;3,5;3,4;4,2;4,5;5,6': [[0, 1], [1, 0], [2, 1.9], [2.5, 0], [3.3, 1.5], [4.1, 0.1], [4.9, 1.2], [0.9, 2]] }
const mapOf = (locks, canals) => (tone = {}, paths = {}, notes) => {
  const pos = RIVERS[[locks, ...canals].join(';')]
  return { nodes: upTo(locks), edges: canals, ...(pos ? { pos } : {}), tone, paths, ...(notes ? { notes } : {}) }
}
const MAP = { type: 'graph', directed: true, label: 'locks and canals, 0 is the lake' }
const outOf = (n, canals) => { const out = upTo(n).map(() => []); for (const [a, b] of canals) out[a].push(b); return out }
const intoOf = (n, canals) => { const into = upTo(n).map(() => []); for (const [a, b] of canals) into[b].push(a); return into }
/** The locks that boats from the lake reach when one of them is closed. */
function reached(locks, canals, closed) {
  const out = outOf(locks, canals), seen = new Set(closed === 0 ? [] : [0])
  for (const x of seen) for (const y of out[x]) if (y !== closed) seen.add(y)
  return seen
}
const kidsOf = (n, guard, hung) => upTo(n).map((x) => hung.filter((y) => y !== 0 && guard[y] === x))

export default {
  rank: 17026,
  title: 'Who stands on every way',
  known: ['dominator tree', 'Lengauer–Tarjan algorithm'],
  also: ['immediate dominators', 'dominators in a flow graph', 'nodes on all paths from the source'],
  level: 'very hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'advanced-graphs': 'bridges', 'tree-techniques': 'ancestors', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'depth-first search', 'union-find', 'tree'],
  topics: ['graphs', 'graph-traversal', 'dsu', 'trees'],
  about: 'Boats go down from a lake through locks and canals. Which keepers see every boat to a lock pass, whatever way it takes?',

  task: [
    'Boats start on a lake, and canals lead down from it through many locks. Lock 0 is the one at the lake, the others are numbered up to `locks - 1`. An entry `[a, b]` of `canals` is a canal from lock `a` to lock `b`. Boats can use it **only in this direction**. A canal may also lead back to a lock the boat has passed before.',
    'The keeper of a lock `x` **guards** another lock `y` if every boat that gets from the lake to `y` has to come through `x`, whatever way it takes. The keeper at the lake guards all locks that boats can reach.',
    'Return a list with one number for each lock: how many other locks its keeper guards. Locks that no boat from the lake can reach are guarded by nobody, and their keepers guard nobody.',
  ],
  call: {
    name: 'guardedBy',
    takes: {
      locks: { type: 'int', label: 'Locks', min: 1, max: 100000, most: 8 },
      canals: { type: 'int[][]', label: 'Canals (from, to)', min: 0, max: 99999, least: 0, upTo: 200000, most: 12 },
    },
    gives: 'int[]',
    valid({ locks, canals }) {
      if (canals.some((c) => c.length !== 2)) return 'Each canal needs two locks, such as [0, 3].'
      for (const [a, b] of canals) {
        if (a >= locks || b >= locks) return `There is no lock ${Math.max(a, b)}. With ${locks} ${locks === 1 ? 'lock' : 'locks'} the last one is ${locks - 1}.`
        if (a === b) return 'A canal has to join two different locks.'
      }
    },
  },
  examples: [
    { in: { locks: 8, canals: [[0, 7], [0, 1], [1, 3], [1, 2], [7, 2], [2, 3], [3, 5], [3, 4], [4, 2], [4, 5], [5, 6]] }, out: [7, 0, 0, 3, 0, 1, 0, 0], why: 'All boats to 4, 5 and 6 come through 3. Lock 5 can be reached without 4, but lock 6 not without 5. Around 1, 2 and 7 there is always another way.' },
    { in: { locks: 5, canals: [[0, 2], [2, 4], [3, 4], [1, 3]] }, out: [2, 0, 1, 0, 0], why: 'No boat ever gets to 1 and 3. So the canal from 3 to 4 opens no second way, and every boat to 4 comes through 2.' },
    { in: { locks: 4, canals: [[0, 1], [0, 2], [2, 1], [1, 3]] }, out: [3, 1, 0, 0], why: 'To 1 there are two ways, one straight from the lake and one through 2. To 3 all of them lead through 1.' },
  ],
  limits: [
    { is: '1 to 100,000 locks, all in one row at worst', so: 'Closing one lock after the other and walking anew takes 5 billion steps in such a row. And it is too deep for plain recursion.' },
    { is: '0 to 200,000 canals', so: 'Each canal can be looked at a few times, but not once for every lock on the way.' },
  ],
  hints: [
    'If two keepers both guard the same lock, one of them guards the other. So all guards of a lock stand in one row, and for each lock only the nearest one is needed.',
    'The nearest guards form a tree: hang each lock below its nearest guard. How do you read the answer off that tree?',
    'Walk in depth from the lake and number the locks. All guards of a lock lie on the way by which the walk came to it. A way from outside that joins lower down rules out all in between. How far back does the farthest one start?',
  ],
  asks: {
    views: { canals: MAP },
    *steps({ locks, canals }) {
      const draw = mapOf(locks, canals)
      yield { say: 'Boats start at lock 0 and go along the arrows. From 4 a canal leads back to 2.', canals: draw({ now: [0] }) }
      yield { say: 'This boat goes to lock 6 by way of 1, 3 and 5.', canals: draw({ now: [6] }, { good: [[0, 1], [1, 3], [3, 5], [5, 6]] }) }
      yield { say: 'Another one goes by way of 7, 2, 3, 4 and 5. Both come through 3 and 5, and so does every boat to 6.', canals: draw({ now: [6], good: [3, 5] }, { pair: [[0, 7], [7, 2], [2, 3], [3, 4], [4, 5], [5, 6]] }) }
      yield { say: '1 does not guard lock 6, though many boats to 6 pass it. There is a way without it.', canals: draw({ now: [6], bad: [1] }, { pair: [[0, 7], [7, 2], [2, 3], [3, 5], [5, 6]] }) }
      yield { say: 'So 3 guards three locks: 4, 5 and 6. Lock 5 guards one, and 0 guards all seven. Return [7, 0, 0, 3, 0, 1, 0, 0].', canals: draw({ good: [3], pair: [4, 5, 6] }) }
    },
  },
  hidden: [
    { name: 'Only the lake', in: { locks: 1, canals: [] }, breaks: 'Code that takes at least one canal for granted. The keeper at the lake guards nobody here.' },
    { name: 'A tree of canals', in: { locks: 7, canals: [[0, 4], [4, 2], [4, 6], [6, 1], [0, 3], [3, 5]] }, breaks: 'Counting only the locks straight below a keeper. 4 guards lock 1 as well, two canals further down.', catches: ['Counts only the next locks'] },
    { name: 'Two long arms meet, then a row', in: { locks: 8, canals: [[0, 1], [1, 2], [2, 5], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7]] }, breaks: 'Counting all locks that can be reached from a keeper. From 1 a boat can get to 7, but it need not have passed 1.', catches: ['Counts all locks that can be reached from it'] },
    { name: 'A river nobody comes to', in: { locks: 6, canals: [[0, 1], [1, 2], [4, 2], [5, 4], [4, 5]] }, breaks: 'Counting locks that no boat reaches as lost when a lock is closed. Nobody gets to 3, 4 and 5 in any case.', catches: ['Counts locks nobody can reach anyway'] },
    { name: 'The way back is no way in', in: { locks: 5, canals: [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4]] }, breaks: 'Using canals in both directions. Against the arrow one could get to 3 without passing 2.', catches: ['Uses canals in both directions'] },
    { name: 'Ways from below', in: { locks: 5, canals: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [4, 3]] }, breaks: 'Looking at each lock once. When 3 or 4 has its turn, the other one is not settled, and its way from the lake is missed.', catches: ['Looks at each lock only once'] },
    { name: 'A ring with two entrances', in: { locks: 6, canals: [[0, 1], [0, 5], [1, 2], [2, 3], [3, 4], [4, 2], [5, 4]] }, breaks: 'Settling 2 before the canal from 4 has been looked at. A boat can come to 4 through 5 and go on to 2 without passing 1.', catches: ['Looks at each lock only once'] },
    { name: 'A detour round a detour', in: { locks: 8, canals: [[0, 2], [0, 1], [1, 3], [1, 2], [2, 3], [0, 4], [0, 5], [4, 5], [4, 6], [5, 6], [6, 7]] }, breaks: 'Taking the start of the longest detour for the guard. For 3 it is 1, but 2 lies between, and that can be reached without 1.', catches: ['Leaves out the last correction'] },
    { name: 'Middle size, by chance', size: 1000, make: 'random', breaks: 'Counting the locks that can be reached, and looking at each lock only once.', catches: ['Counts all locks that can be reached from it', 'Counts only the next locks', 'Leaves out the last correction'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ locks: n, canals: upTo(n - 1).map((i) => [i, i + 1]) }), want: ({ locks }) => upTo(locks).map((i) => locks - 1 - i), breaks: 'A walk for every closed lock, 5 billion steps. And a walk that calls itself, 100,000 calls deep.', catches: ['close-each-lock'] },
    { name: 'Largest size, a deep row and a fan', size: 100000, make: (r, n) => fan(n), want: ({ locks }) => { const k = locks >> 1; return upTo(locks).map((i) => (i >= k ? 0 : i < 2 ? locks - 1 - i : k - 1 - i)) }, breaks: 'Climbing up guard by guard for each canal. 50,000 locks have one way from the top and one from the depth.', catches: ['close-each-lock', 'climb-until-they-meet'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A walk for every closed lock. And everything that goes wrong only where many detours lie in each other.', catches: ['close-each-lock', 'Leaves out the last correction'] },
  ],
  random(r, n) {
    const locks = n ?? r.int(1, 7), canals = []
    if (!n) {
      if (locks > 1) for (let k = r.int(locks - 1, Math.min(12, 2 * locks)); k > 0; k--) { const a = r.chance(0.3) ? 0 : r.int(0, locks - 1), c = r.int(0, locks - 2); canals.push([a, c < a ? c : c + 1]) }
      return { locks, canals }
    }
    // One in twenty cannot be reached; of the others each has a way in from one before it
    const name = [0, ...r.shuffle(upTo(n - 1)).map((x) => x + 1)], good = n - Math.floor(n / 20)
    for (let i = 1; i < good; i++) canals.push([name[r.int(Math.max(0, i - 50), i - 1)], name[i]])
    while (canals.length < 2 * n) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b && (b < good || a >= good)) canals.push([name[a], name[b]]) }
    return { locks, canals: r.shuffle(canals) }
  },
  worst: (n) => ({ locks: n, canals: upTo(n - 1).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'close-each-lock',
      name: 'Close one lock after the other',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'One walk takes n + m steps at most, and you need one for each closed lock. In a row of 100,000 locks that is about 5 billion steps, and with more canals it gets worse.',
      idea: [
        'The keeper of x guards y exactly when nobody gets to y without x. So close x and see who is cut off.',
        'First walk once with everything open and count the locks that boats can reach. Then, for each of them, walk again as if it were not there. What is missing now, apart from x itself, is guarded by x.',
      ],
      right: 'If every way to y leads through x, then closing x cuts y off. And if there is a way without x, it is still open when x is closed, and the walk finds it. So the locks that are missing are exactly the guarded ones. Locks that were out of reach before are not counted, because only the two numbers of reached locks are compared.',
      use: 'For small networks, and to check the two other approaches.',
      views: { canals: { type: 'graph', directed: true, label: 'red: closed, faint: cut off' }, count: { type: 'row', label: 'count' } },
      *steps({ locks, canals }) {
        const draw = mapOf(locks, canals), open = reached(locks, canals, -1), count = Array(locks).fill(0), out = upTo(locks).filter((x) => !open.has(x))
        yield { at: 'open', say: out.length ? `With all locks open, boats reach ${locksText(open.size)}. Nobody gets to ${list(out)}.` : `With all locks open, boats reach all ${locksText(open.size)}.`, vars: {}, canals: draw({ good: [...open] }), count: { cells: [...count] } }
        for (let x = 0; x < locks; x++) {
          if (!open.has(x)) continue
          const still = reached(locks, canals, x), cut = [...open].filter((y) => y !== x && !still.has(y)).sort((a, b) => a - b)
          count[x] = cut.length
          yield { at: ['close', 'count'], say: cut.length ? `Close ${x}. Boats no longer get to ${list(cut)}. So ${x} guards ${locksText(cut.length)}.` : `Close ${x}. Boats still get to all the others, so ${x} guards nobody.`, vars: { x }, canals: draw({ bad: [x], good: [...still], gone: cut }), count: { cells: [...count], tone: { now: [x] } } }
        }
        yield { at: 'end', say: `Each lock was closed once. Return [${count.join(', ')}].`, vars: {}, canals: draw(), count: { cells: count } }
        return count
      },
      code: {
        python: `
def guarded_by(locks, canals):
    out = [[] for _ in range(locks)]
    for a, b in canals:
        out[a].append(b)

    def reached(closed):
        seen = [False] * locks
        if closed != 0:
            seen[0] = True
        todo = [] if closed == 0 else [0]
        while todo:
            x = todo.pop()
            for y in out[x]:
                if y != closed and not seen[y]:
                    seen[y] = True
                    todo.append(y)
        return seen

    is_open = reached(-1)                         #@ open
    total = sum(is_open)                          #@ open
    count = [0] * locks
    for x in range(locks):
        if is_open[x]:
            still = sum(reached(x))               #@ close
            count[x] = total - 1 - still          #@ count
    return count                                  #@ end
`,
        js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []);
  for (const [a, b] of canals) out[a].push(b);

  function reached(closed) {
    const seen = Array(locks).fill(false), todo = [];
    if (closed !== 0) {
      seen[0] = true;
      todo.push(0);
    }
    let size = todo.length;
    while (todo.length > 0) {
      for (const y of out[todo.pop()]) {
        if (y === closed || seen[y]) continue;
        seen[y] = true;
        size++;
        todo.push(y);
      }
    }
    return { seen, size };
  }

  const open = reached(-1), count = Array(locks).fill(0);   //@ open
  for (let x = 0; x < locks; x++) {
    if (!open.seen[x]) continue;
    const still = reached(x).size;                          //@ close
    count[x] = open.size - 1 - still;                       //@ count
  }
  return count;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] guardedBy(int locks, int[][] canals) {
    List<List<Integer>> out = new ArrayList<>();
    for (int x = 0; x < locks; x++) out.add(new ArrayList<>());
    for (int[] c : canals) out.get(c[0]).add(c[1]);
    boolean[] open = new boolean[locks];
    int total = reached(out, -1, open);                     //@ open
    int[] count = new int[locks];
    for (int x = 0; x < locks; x++) {
      if (!open[x]) continue;
      int still = reached(out, x, new boolean[locks]);      //@ close
      count[x] = total - 1 - still;                         //@ count
    }
    return count;                                           //@ end
  }

  static int reached(List<List<Integer>> out, int closed, boolean[] seen) {
    if (closed == 0) return 0;
    int[] todo = new int[seen.length];
    int left = 1, size = 1;
    seen[0] = true;
    while (left > 0) {
      for (int y : out.get(todo[--left])) {
        if (y == closed || seen[y]) continue;
        seen[y] = true;
        size++;
        todo[left++] = y;
      }
    }
    return size;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int reached(const vector<vector<int>>& out, int closed, vector<char>& seen) {
  if (closed == 0) return 0;
  vector<int> todo = {0};
  int size = 1;
  seen[0] = 1;
  while (!todo.empty()) {
    int x = todo.back();
    todo.pop_back();
    for (int y : out[x]) {
      if (y == closed || seen[y]) continue;
      seen[y] = 1;
      size++;
      todo.push_back(y);
    }
  }
  return size;
}

vector<int> guardedBy(int locks, const vector<vector<int>>& canals) {
  vector<vector<int>> out(locks);
  for (const auto& c : canals) out[c[0]].push_back(c[1]);
  vector<char> open(locks, 0);
  int total = reached(out, -1, open);                       //@ open
  vector<int> count(locks, 0);
  for (int x = 0; x < locks; x++) {
    if (!open[x]) continue;
    vector<char> seen(locks, 0);
    int still = reached(out, x, seen);                      //@ close
    count[x] = total - 1 - still;                           //@ count
  }
  return count;                                             //@ end
}
`,
      },
    },
    {
      id: 'climb-until-they-meet',
      name: 'Climb the tree of guards until all ways meet',
      time: 'O(p · n · m)', space: 'O(n + m)',
      growth: false,
      cost: 'p is the number of passes, mostly 2 or 3. In a pass you climb for each of the m canals, and in a deep tree that can take n steps. With 50,000 canals into a depth of 50,000 it is 2.5 billion.',
      idea: [
        'Two guards of the same lock cannot stand side by side: on any way to y they come one after the other, always in the same order. So each lock has one **nearest** guard, and if you hang every lock below it, you get a tree. A keeper guards everything below it in this tree.',
        'If ways come into a lock from several others, its nearest guard is the place where their rows of guards meet. So climb up from all of them until you stand at the same lock.',
        'With rings a lock can be needed before it is settled. So go through all locks again and again, until a pass changes nothing.',
      ],
      right: 'Whoever guards y guards each lock z from which a canal leads to y, or is z itself: else a boat could reach z without him and go on to y. And whoever is a guard of all these z, or one of them in the row of every other, stands on every way to y. So the guards of y are what the rows of its entrances have in common, and the lowest of these is the nearest one. The passes only ever lift a lock higher in the tree, never above its true place, so they end, and they end there.',
      use: 'Compilers do it like this. Their networks are small and flat, and there this way is quicker than the clever one.',
      views: { canals: { type: 'graph', directed: true, label: 'locks and canals' }, tree: { type: 'tree', label: 'each lock below its nearest guard' } },
      *steps({ locks, canals }) {
        const draw = mapOf(locks, canals), out = outOf(locks, canals), into = intoOf(locks, canals), count = Array(locks).fill(0)
        const seen = new Set([0]), done = [], place = Array(locks).fill(0), stack = [0]
        while (stack.length) { const x = stack.at(-1), y = out[x][place[x]++]; if (y === undefined) { done.push(x); stack.pop() } else if (!seen.has(y)) { seen.add(y); stack.push(y) } }
        const order = done.reverse(), rank = Object.fromEntries(order.map((x, i) => [x, i])), guard = Array(locks).fill(-1)
        guard[0] = 0
        const hung = () => order.filter((x) => guard[x] >= 0), tree = (tone = {}) => ({ cells: upTo(locks), kids: kidsOf(locks, guard, hung()), root: 0, tone })
        yield { at: 'begin', say: order.length > 1 ? `Take the locks in the order ${order.join(', ')}: wherever it can be done, a lock comes after those that lead to it.` : 'No canal leads away from the lake, so there is only lock 0.', vars: {}, canals: draw({ now: [0] }), tree: tree() }
        for (let pass = 1, changed = true; changed; pass++) {
          changed = false
          for (const x of order.slice(1)) {
            const from = [...new Set(into[x])].filter((z) => seen.has(z) && guard[z] >= 0), wait = [...new Set(into[x])].filter((z) => seen.has(z) && guard[z] < 0)
            let meet = from[0]
            for (const z of from) { let v = z; while (v !== meet) if (rank[v] > rank[meet]) v = guard[v]; else meet = guard[meet] }
            if (guard[x] === meet) continue
            const old = guard[x]
            guard[x] = meet
            changed = true
            yield { at: ['meet', 'hang'], say: `${pass > 1 ? `Pass ${pass}. ` : ''}Lock ${x} is entered from ${list(from)}. ${from.length > 1 ? `Their rows of guards meet at ${meet}` : 'That is the only way'}, so ${old < 0 ? 'hang' : `move`} ${x} below ${meet}.${wait.length && old < 0 ? ` ${list(wait)} ${wait.length > 1 ? 'are' : 'is'} not settled yet.` : ''}`, vars: {}, canals: draw({ now: [x], pair: from, good: [meet] }, { pair: from.map((z) => [z, x]) }), tree: tree({ now: [x], good: [meet] }) }
          }
          if (!changed && order.length > 1) yield { at: 'again', say: `Pass ${pass} moves nobody. So the tree is right, also for the locks that were entered from below.`, vars: {}, canals: draw(), tree: tree() }
        }
        for (const x of [...order.slice(1)].reverse()) count[guard[x]] += count[x] + 1
        yield { at: ['count', 'end'], say: `Count below each lock: ${hung().filter((x) => count[x]).map((x) => `${x} has ${count[x]}`).slice(0, 4).join(', ') || 'nobody has anything below'}. Return [${count.join(', ')}].`, vars: {}, canals: draw(), tree: { ...tree({ good: hung().filter((x) => count[x]) }), notes: Object.fromEntries(hung().map((x) => [x, String(count[x])])) } }
        return count
      },
      code: {
        python: `
def guarded_by(locks, canals):
    out = [[] for _ in range(locks)]
    into = [[] for _ in range(locks)]
    for a, b in canals:
        out[a].append(b)
        into[b].append(a)
    seen = [False] * locks
    seen[0] = True
    place = [0] * locks
    stack, order = [0], []
    while stack:
        x = stack[-1]
        if place[x] == len(out[x]):
            order.append(stack.pop())
            continue
        y = out[x][place[x]]
        place[x] += 1
        if not seen[y]:
            seen[y] = True
            stack.append(y)
    order.reverse()
    rank = {x: i for i, x in enumerate(order)}
    ways = [[rank[z] for z in into[x] if seen[z]] for x in order]
    guard = [-1] * len(order)
    guard[0] = 0                                  #@ begin
    changed = True
    while changed:
        changed = False                           #@ again
        for x in range(1, len(order)):
            meet = -1
            for v in ways[x]:
                if guard[v] < 0:
                    continue
                if meet < 0:
                    meet = v                      #@ meet
                while v != meet:
                    if v > meet:
                        v = guard[v]
                    else:
                        meet = guard[meet]
            if guard[x] != meet:
                guard[x] = meet                   #@ hang
                changed = True
    count = [0] * locks
    for x in range(len(order) - 1, 0, -1):
        count[order[guard[x]]] += count[order[x]] + 1   #@ count
    return count                                  #@ end
`,
        js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []), into = out.map(() => []);
  for (const [a, b] of canals) {
    out[a].push(b);
    into[b].push(a);
  }
  const rank = Array(locks).fill(-1), place = Array(locks).fill(0);
  const seen = Array(locks).fill(false), stack = [0], order = [];
  seen[0] = true;
  while (stack.length > 0) {
    const x = stack[stack.length - 1];
    if (place[x] === out[x].length) {
      order.push(stack.pop());
      continue;
    }
    const y = out[x][place[x]++];
    if (!seen[y]) {
      seen[y] = true;
      stack.push(y);
    }
  }
  order.reverse();
  order.forEach((x, i) => { rank[x] = i; });
  const ways = order.map((x) => into[x].map((z) => rank[z]).filter((v) => v >= 0));
  const guard = Array(order.length).fill(-1);
  guard[0] = 0;                                   //@ begin
  let changed = true;
  while (changed) {
    changed = false;                              //@ again
    for (let x = 1; x < order.length; x++) {
      let meet = -1;
      for (let v of ways[x]) {
        if (guard[v] < 0) continue;
        if (meet < 0) meet = v;                   //@ meet
        while (v !== meet) {
          if (v > meet) v = guard[v];
          else meet = guard[meet];
        }
      }
      if (guard[x] !== meet) {
        guard[x] = meet;                          //@ hang
        changed = true;
      }
    }
  }
  const count = Array(locks).fill(0);
  for (let x = order.length - 1; x > 0; x--) {
    count[order[guard[x]]] += count[order[x]] + 1;   //@ count
  }
  return count;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] guardedBy(int locks, int[][] canals) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int x = 0; x < locks; x++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int[] c : canals) {
      out.get(c[0]).add(c[1]);
      into.get(c[1]).add(c[0]);
    }
    int[] rank = new int[locks], place = new int[locks], stack = new int[locks];
    int[] done = new int[locks];
    boolean[] seen = new boolean[locks];
    int high = 1, k = 0;
    seen[0] = true;
    while (high > 0) {
      int x = stack[high - 1];
      if (place[x] == out.get(x).size()) {
        done[k++] = x;
        high--;
        continue;
      }
      int y = out.get(x).get(place[x]++);
      if (!seen[y]) {
        seen[y] = true;
        stack[high++] = y;
      }
    }
    int[] order = new int[k], guard = new int[k];
    for (int i = 0; i < k; i++) {
      order[i] = done[k - 1 - i];
      rank[order[i]] = i;
    }
    Arrays.fill(guard, -1);
    guard[0] = 0;                                 //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                            //@ again
      for (int x = 1; x < k; x++) {
        int meet = -1;
        for (int z : into.get(order[x])) {
          int v = rank[z];
          if (!seen[z] || guard[v] < 0) continue;
          if (meet < 0) meet = v;                 //@ meet
          while (v != meet) {
            if (v > meet) v = guard[v];
            else meet = guard[meet];
          }
        }
        if (guard[x] != meet) {
          guard[x] = meet;                        //@ hang
          changed = true;
        }
      }
    }
    int[] count = new int[locks];
    for (int x = k - 1; x > 0; x--) {
      count[order[guard[x]]] += count[order[x]] + 1;   //@ count
    }
    return count;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> guardedBy(int locks, const vector<vector<int>>& canals) {
  vector<vector<int>> out(locks), into(locks);
  for (const auto& c : canals) {
    out[c[0]].push_back(c[1]);
    into[c[1]].push_back(c[0]);
  }
  vector<int> rank(locks, -1), place(locks, 0), stack = {0}, order;
  vector<char> seen(locks, 0);
  seen[0] = 1;
  while (!stack.empty()) {
    int x = stack.back();
    if (place[x] == (int)out[x].size()) {
      order.push_back(x);
      stack.pop_back();
      continue;
    }
    int y = out[x][place[x]++];
    if (!seen[y]) {
      seen[y] = 1;
      stack.push_back(y);
    }
  }
  reverse(order.begin(), order.end());
  int k = order.size();
  for (int i = 0; i < k; i++) rank[order[i]] = i;
  vector<int> guard(k, -1);
  guard[0] = 0;                                   //@ begin
  bool changed = true;
  while (changed) {
    changed = false;                              //@ again
    for (int x = 1; x < k; x++) {
      int meet = -1;
      for (int z : into[order[x]]) {
        int v = rank[z];
        if (v < 0 || guard[v] < 0) continue;
        if (meet < 0) meet = v;                   //@ meet
        while (v != meet) {
          if (v > meet) v = guard[v];
          else meet = guard[meet];
        }
      }
      if (guard[x] != meet) {
        guard[x] = meet;                          //@ hang
        changed = true;
      }
    }
  }
  vector<int> count(locks, 0);
  for (int x = k - 1; x > 0; x--) {
    count[order[guard[x]]] += count[order[x]] + 1;   //@ count
  }
  return count;                                   //@ end
}
`,
      },
    },
    {
      id: 'how-far-a-detour-reaches-back',
      name: 'How far back does the longest detour reach',
      time: 'O((n + m) · log n)', space: 'O(n + m)',
      cost: 'One walk in depth, then each canal asks one question. The ways up are shortened with every question, so one costs about log n steps on average, no matter how deep the tree is.',
      idea: [
        'Walk in depth from the lake and number the locks as you come to them. Every guard of a lock lies on the way of this walk to it. Which of them can be passed by?',
        'For each lock w look for a detour to it that runs only through locks with larger numbers. Let `back[w]` be the smallest number at which one starts. All locks on the way between `back[w]` and w are ruled out.',
        'Work out `back` from the last lock to the first. A canal from a smaller number starts there itself. A canal from a larger number v carries on the best `back` on the way up from v, among the locks that are done already. Groups that grow answer that quickly.',
        'If some u between `back[w]` and w reaches even further back, then w has the same guard as u. Otherwise `back[w]` is the guard.',
      ],
      right: [
        'No lock strictly between `back[w]` and w on the way of the walk can guard w, because the detour goes round it. So the nearest guard is `back[w]` or stands above it. If somebody above it is the nearest one, then there is a way round `back[w]`, and it joins the way of the walk at some u below it. This u reaches further back than w.',
        'Take the u with the smallest number in `back`. Nobody below it guards w except u itself or those below u, and these are ruled out, so w and u share the nearest guard. Since u has a smaller number than w, its guard is settled first when you go through the numbers upwards.',
      ],
      use: 'For large and deep networks. The time does not depend on how the rings lie.',
      views: { canals: { type: 'graph', directed: true, label: 'locks, with their numbers from the walk' }, table: { type: 'grid', look: 'table', label: 'by the numbers from the walk' }, tree: { type: 'tree', label: 'the way of the walk, in the end the guards' } },
      *steps({ locks, canals }) {
        const draw0 = mapOf(locks, canals), out = outOf(locks, canals), into = intoOf(locks, canals), num = Array(locks).fill(-1), order = [], up = [], todo = [[0, -1]]
        while (todo.length) { const [x, from] = todo.pop(); if (num[x] >= 0) continue; num[x] = order.length; order.push(x); up.push(from); for (const y of out[x]) if (num[y] < 0) todo.push([y, num[x]]) }
        const k = order.length, plain = order.every((x, i) => x === i), notes = plain ? undefined : Object.fromEntries(order.map((x, i) => [x, `no. ${i}`]))
        const draw = (tone = {}, paths = {}) => draw0(Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((i) => order[i])])), Object.fromEntries(Object.entries(paths).map(([t, ps]) => [t, ps.map(([a, b]) => [order[a], order[b]])])), notes)
        const back = upTo(k), guard = Array(k).fill(null), top = Array(k).fill(-1), waiting = upTo(k).map(() => []), done = new Set()
        // The one that reaches back farthest on the way up from v, among those that are done
        const farthest = (v) => { let best = v; for (let x = v; top[x] !== -1; x = top[x]) if (back[x] < back[best]) best = x; return best }
        const table = (tone = {}) => ({ rows: [upTo(k).map((i) => (done.has(i) ? back[i] : '')), upTo(k).map((i) => (guard[i] === null ? '' : guard[i]))], top: upTo(k), left: ['back', 'guard'], tone })
        const tree = (upTill, tone = {}) => ({ cells: upTo(locks), kids: kidsOf(locks, order.reduce((g, x, i) => { g[x] = order[guard[i] ?? 0]; return g }, Array(locks).fill(-1)), order.slice(1, upTill)), root: 0, tone })
        const walk = (tone = {}) => ({ cells: upTo(locks), kids: kidsOf(locks, order.reduce((g, x, i) => { g[x] = i ? order[up[i]] : 0; return g }, Array(locks).fill(-1)), order), root: 0, tone: Object.fromEntries(Object.entries(tone).map(([t, xs]) => [t, xs.map((i) => order[i])])) })
        const wayUp = upTo(k).slice(1).map((i) => [up[i], i])
        yield { at: 'number', say: `Walk in depth from the lake and number the locks. ${plain ? 'In this sample the numbers are just their names.' : 'From now on they go by these numbers.'} The blue canals are the way of the walk, drawn as a tree below.`, vars: {}, canals: draw({}, { pair: wayUp }), table: table(), tree: walk() }
        for (let w = k - 1; w > 0; w--) {
          const said = []
          for (const z of new Set(into[order[w]])) if (num[z] >= 0) { const v = num[z], u = farthest(v); back[w] = Math.min(back[w], v < w ? v : back[u]); said.push(v < w ? `from ${v}` : `from ${v}, which reaches back to ${back[u]}`) }
          done.add(w)
          waiting[back[w]].push(w)
          top[w] = up[w]
          const late = []
          for (const v of waiting[up[w]]) { const u = farthest(v); guard[v] = back[u] < back[v] ? u : up[w]; if (u !== v && guard[v] === u) late.push([v, u]) }
          const settled = waiting[up[w]]
          waiting[up[w]] = []
          yield { at: ['reach', 'hang'], say: `${w} is entered ${list(said)}. So ${w} reaches back to ${back[w]}.`, vars: {}, canals: draw({ now: [w], good: [back[w]] }, { now: into[order[w]].filter((z) => num[z] >= 0).map((z) => [num[z], w]) }), table: table({ now: [[0, w]], good: settled.filter((v) => !late.some((l) => l[0] === v)).map((v) => [1, v]), pair: late.map(([v]) => [1, v]) }), tree: walk({ now: [w], good: [back[w]] }) }
          for (const [v, u] of late) yield { at: 'settle', say: `${v} reaches back to ${back[v]}, but on the way to it lies ${u}, and that reaches back to ${back[u]}. So ${v} will get the same guard as ${u}.`, vars: {}, canals: draw({ now: [v], pair: [u], good: [back[u]] }), table: table({ pair: [[0, u], [1, v]] }), tree: walk({ now: [v], pair: [u], good: [back[u]] }) }
        }
        const moved = []
        for (let w = 1; w < k; w++) if (guard[w] !== back[w]) { const u = guard[w]; guard[w] = guard[u]; moved.push([w, u]) }
        if (moved.length) yield { at: 'correct', say: `Now upwards through the numbers: ${moved.slice(0, 3).map(([w, u]) => `${w} borrows the guard of ${u}, which is ${guard[w]}`).join('; ')}.`, vars: {}, canals: draw({ now: moved.map(([w]) => w) }), table: table({ good: moved.map(([w]) => [1, w]) }), tree: tree(k, { now: moved.map(([w]) => order[w]) }) }
        const count = Array(locks).fill(0)
        for (let w = k - 1; w > 0; w--) count[order[guard[w]]] += count[order[w]] + 1
        yield { at: k > 1 ? ['count', 'end'] : 'end', say: `Count what hangs below each lock in the tree of guards. Return [${count.join(', ')}].`, vars: {}, canals: draw({ good: upTo(k).filter((i) => count[order[i]]) }), table: table(), tree: { ...tree(k, { good: order.filter((x) => count[x]) }), notes: Object.fromEntries(order.map((x) => [x, String(count[x])])) } }
        return count
      },
      code: {
        python: `
def guarded_by(locks, canals):
    out = [[] for _ in range(locks)]
    into = [[] for _ in range(locks)]
    for a, b in canals:
        out[a].append(b)
        into[b].append(a)
    num = [-1] * locks
    order, up, todo = [], [], [(0, -1)]
    while todo:
        x, came = todo.pop()
        if num[x] >= 0:
            continue
        num[x] = len(order)                        #@ number
        order.append(x)
        up.append(came)
        for y in out[x]:
            if num[y] < 0:
                todo.append((y, num[x]))
    k = len(order)
    back, best = list(range(k)), list(range(k))
    guard, top = [0] * k, [-1] * k
    waiting = [[] for _ in range(k)]

    def farthest(v):
        if top[v] < 0:
            return v
        way, x = [], v
        while top[top[x]] >= 0:
            way.append(x)
            x = top[x]
        for x in reversed(way):
            above = top[x]
            if back[best[above]] < back[best[x]]:
                best[x] = best[above]
            top[x] = top[above]
        return best[v]

    for w in range(k - 1, 0, -1):
        for x in into[order[w]]:
            if num[x] >= 0:
                back[w] = min(back[w], back[farthest(num[x])])   #@ reach
        waiting[back[w]].append(w)
        top[w] = up[w]                             #@ hang
        for v in waiting[up[w]]:
            u = farthest(v)                        #@ settle
            guard[v] = u if back[u] < back[v] else up[w]   #@ settle
        waiting[up[w]] = []
    for w in range(1, k):
        if guard[w] != back[w]:
            guard[w] = guard[guard[w]]             #@ correct
    count = [0] * locks
    for w in range(k - 1, 0, -1):
        count[order[guard[w]]] += count[order[w]] + 1   #@ count
    return count                                   #@ end
`,
        js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []), into = out.map(() => []);
  for (const [a, b] of canals) {
    out[a].push(b);
    into[b].push(a);
  }
  const num = Array(locks).fill(-1), order = [], up = [], todo = [[0, -1]];
  while (todo.length > 0) {
    const [x, came] = todo.pop();
    if (num[x] >= 0) continue;
    num[x] = order.length;                         //@ number
    order.push(x);
    up.push(came);
    for (const y of out[x]) if (num[y] < 0) todo.push([y, num[x]]);
  }
  const k = order.length, back = order.map((_, i) => i), best = [...back];
  const guard = Array(k).fill(0), top = Array(k).fill(-1), waiting = order.map(() => []);

  function farthest(v) {
    if (top[v] < 0) return v;
    const way = [];
    for (let x = v; top[top[x]] >= 0; x = top[x]) way.push(x);
    for (let i = way.length - 1; i >= 0; i--) {
      const x = way[i], above = top[x];
      if (back[best[above]] < back[best[x]]) best[x] = best[above];
      top[x] = top[above];
    }
    return best[v];
  }

  for (let w = k - 1; w > 0; w--) {
    for (const x of into[order[w]]) {
      if (num[x] >= 0) back[w] = Math.min(back[w], back[farthest(num[x])]);   //@ reach
    }
    waiting[back[w]].push(w);
    top[w] = up[w];                                //@ hang
    for (const v of waiting[up[w]]) {
      const u = farthest(v);                       //@ settle
      guard[v] = back[u] < back[v] ? u : up[w];    //@ settle
    }
    waiting[up[w]] = [];
  }
  for (let w = 1; w < k; w++) {
    if (guard[w] !== back[w]) guard[w] = guard[guard[w]];   //@ correct
  }
  const count = Array(locks).fill(0);
  for (let w = k - 1; w > 0; w--) {
    count[order[guard[w]]] += count[order[w]] + 1;   //@ count
  }
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] top, best, back, way;

  static int farthest(int v) {
    if (top[v] < 0) return v;
    int size = 0;
    for (int x = v; top[top[x]] >= 0; x = top[x]) way[size++] = x;
    while (size > 0) {
      int x = way[--size], above = top[x];
      if (back[best[above]] < back[best[x]]) best[x] = best[above];
      top[x] = top[above];
    }
    return best[v];
  }

  static int[] guardedBy(int locks, int[][] canals) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int x = 0; x < locks; x++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int[] c : canals) {
      out.get(c[0]).add(c[1]);
      into.get(c[1]).add(c[0]);
    }
    int[] num = new int[locks], order = new int[locks], up = new int[locks];
    Arrays.fill(num, -1);
    ArrayDeque<int[]> todo = new ArrayDeque<>();
    todo.push(new int[] {0, -1});
    int k = 0;
    while (!todo.isEmpty()) {
      int[] step = todo.pop();
      if (num[step[0]] >= 0) continue;
      num[step[0]] = k;                            //@ number
      order[k] = step[0];
      up[k] = step[1];
      for (int y : out.get(step[0])) if (num[y] < 0) todo.push(new int[] {y, k});
      k++;
    }
    int[] guard = new int[k];
    top = new int[k]; best = new int[k]; back = new int[k]; way = new int[k];
    List<List<Integer>> waiting = new ArrayList<>();
    for (int i = 0; i < k; i++) {
      top[i] = -1;
      best[i] = back[i] = i;
      waiting.add(new ArrayList<>());
    }
    for (int w = k - 1; w > 0; w--) {
      for (int x : into.get(order[w])) {
        if (num[x] >= 0) back[w] = Math.min(back[w], back[farthest(num[x])]);   //@ reach
      }
      waiting.get(back[w]).add(w);
      top[w] = up[w];                              //@ hang
      for (int v : waiting.get(up[w])) {
        int u = farthest(v);                       //@ settle
        guard[v] = back[u] < back[v] ? u : up[w];  //@ settle
      }
      waiting.get(up[w]).clear();
    }
    for (int w = 1; w < k; w++) {
      if (guard[w] != back[w]) guard[w] = guard[guard[w]];   //@ correct
    }
    int[] count = new int[locks];
    for (int w = k - 1; w > 0; w--) {
      count[order[guard[w]]] += count[order[w]] + 1;   //@ count
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> top, best, back, way;

int farthest(int v) {
  if (top[v] < 0) return v;
  way.clear();
  for (int x = v; top[top[x]] >= 0; x = top[x]) way.push_back(x);
  for (int i = (int)way.size() - 1; i >= 0; i--) {
    int x = way[i], above = top[x];
    if (back[best[above]] < back[best[x]]) best[x] = best[above];
    top[x] = top[above];
  }
  return best[v];
}

vector<int> guardedBy(int locks, const vector<vector<int>>& canals) {
  vector<vector<int>> out(locks), into(locks);
  for (const auto& c : canals) {
    out[c[0]].push_back(c[1]);
    into[c[1]].push_back(c[0]);
  }
  vector<int> num(locks, -1), order, up;
  vector<pair<int, int>> todo = {{0, -1}};
  while (!todo.empty()) {
    auto [x, came] = todo.back();
    todo.pop_back();
    if (num[x] >= 0) continue;
    num[x] = order.size();                         //@ number
    order.push_back(x);
    up.push_back(came);
    for (int y : out[x]) if (num[y] < 0) todo.push_back({y, num[x]});
  }
  int k = order.size();
  vector<int> guard(k, 0);
  vector<vector<int>> waiting(k);
  top.assign(k, -1);
  best.resize(k);
  for (int i = 0; i < k; i++) best[i] = i;
  back = best;
  for (int w = k - 1; w > 0; w--) {
    for (int x : into[order[w]]) {
      if (num[x] >= 0) back[w] = min(back[w], back[farthest(num[x])]);   //@ reach
    }
    waiting[back[w]].push_back(w);
    top[w] = up[w];                                //@ hang
    for (int v : waiting[up[w]]) {
      int u = farthest(v);                         //@ settle
      guard[v] = back[u] < back[v] ? u : up[w];    //@ settle
    }
    waiting[up[w]].clear();
  }
  for (int w = 1; w < k; w++) {
    if (guard[w] != back[w]) guard[w] = guard[guard[w]];   //@ correct
  }
  vector<int> count(locks, 0);
  for (int w = k - 1; w > 0; w--) {
    count[order[guard[w]]] += count[order[w]] + 1;   //@ count
  }
  return count;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts all locks that can be reached from it',
      js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []);
  for (const [a, b] of canals) out[a].push(b);
  const from = (x) => {
    const seen = new Set([x]);
    for (const y of seen) for (const z of out[y]) seen.add(z);
    return seen;
  };
  const open = from(0);
  return out.map((_, x) => (open.has(x) ? from(x).size - 1 : 0));
}
`,
    },
    {
      name: 'Uses canals in both directions',
      js: `
function guardedBy(locks, canals) {
  const near = Array.from({ length: locks }, () => []);
  for (const [a, b] of canals) {
    near[a].push(b);
    near[b].push(a);
  }
  const without = (x) => {
    const seen = new Set(x === 0 ? [] : [0]);
    for (const y of seen) for (const z of near[y]) if (z !== x) seen.add(z);
    return seen;
  };
  const open = without(-1);
  return near.map((_, x) => (open.has(x) ? open.size - 1 - without(x).size : 0));
}
`,
    },
    {
      name: 'Counts locks nobody can reach anyway',
      js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []);
  for (const [a, b] of canals) out[a].push(b);
  return out.map((_, x) => {
    const seen = new Set(x === 0 ? [] : [0]);
    for (const y of seen) for (const z of out[y]) if (z !== x) seen.add(z);
    return locks - 1 - seen.size;
  });
}
`,
    },
    {
      name: 'Looks at each lock only once',
      js: climbWith({ passes: 'for (let pass = 0; pass < 1; pass++)' }),
    },
    {
      name: 'Counts only the next locks',
      js: climbWith({ below: 'count[order[guard[x]]]++;' }),
    },
    {
      name: 'Leaves out the last correction',
      js: `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []), into = out.map(() => []);
  for (const [a, b] of canals) { out[a].push(b); into[b].push(a); }
  const num = Array(locks).fill(-1), order = [], up = [], todo = [[0, -1]];
  while (todo.length > 0) {
    const [x, came] = todo.pop();
    if (num[x] >= 0) continue;
    num[x] = order.length;
    order.push(x);
    up.push(came);
    for (const y of out[x]) if (num[y] < 0) todo.push([y, num[x]]);
  }
  const k = order.length, back = order.map((_, i) => i), best = [...back], top = Array(k).fill(-1);
  const farthest = (v) => {
    if (top[v] < 0) return v;
    const way = [];
    for (let x = v; top[top[x]] >= 0; x = top[x]) way.push(x);
    for (const x of way.reverse()) {
      if (back[best[top[x]]] < back[best[x]]) best[x] = best[top[x]];
      top[x] = top[top[x]];
    }
    return best[v];
  };
  const count = Array(locks).fill(0);
  for (let w = k - 1; w > 0; w--) {
    for (const x of into[order[w]]) if (num[x] >= 0) back[w] = Math.min(back[w], back[farthest(num[x])]);
    top[w] = up[w];
  }
  for (let w = k - 1; w > 0; w--) count[order[back[w]]] += count[order[w]] + 1;
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up “leads to” and “guards”', text: 'That a boat can get from x to y says nothing about other ways to y. A keeper guards a lock only if there is no way round him. So count who is cut off without him, not who lies behind him.', wrong: 'Counts all locks that can be reached from it', shows: { locks: 4, canals: [[0, 1], [0, 3], [1, 2], [3, 2]] } },
    { title: 'Counting locks that were never reached', text: 'If you close a lock and count what is missing out of all locks, those that no boat could reach before are missing every time. Count only among the locks that are reached when everything is open.', wrong: 'Counts locks nobody can reach anyway', shows: { locks: 4, canals: [[0, 1], [2, 3]] } },
    { title: 'Settling each lock in a single pass', text: 'Without rings there is an order in which all entrances of a lock are settled before it. With rings there is none. Then one pass leaves some locks hanging too low, and it has to be repeated until nothing moves.', wrong: 'Looks at each lock only once', shows: { locks: 5, canals: [[0, 1], [0, 2], [1, 4], [2, 3], [4, 3], [3, 4]] } },
    { title: 'Taking the start of the detour for the guard', text: '`back[w]` is only an upper end: nobody below it guards w. Whether it guards w itself depends on the locks in between. If one of them has a detour that starts higher up, the guard stands higher too.', wrong: 'Leaves out the last correction', shows: { locks: 4, canals: [[0, 2], [0, 1], [1, 3], [1, 2], [2, 3]] } },
  ],
  questions: [
    { q: 'What is a dominator?', a: 'In a network with a start, a point x dominates y if every way from the start to y leads through x. Here x is the guard. The nearest one is called the immediate dominator, and the tree that hangs each point below its nearest guard is the dominator tree.' },
    { q: 'What is the difference to cut points?', a: 'A cut point splits a network of links without directions, and there is no start. Here the arrows count, and the question is always asked from the lake. A lock can guard many others although the network would still hang together without it.' },
    { q: 'Who needs this in practice?', a: 'Compilers. If one line of a program stands on every way to another one, whatever it has worked out is known there. Programs that look for forgotten memory use it as well: whoever guards an object keeps it alive.' },
    { q: 'Why may a lock be given the guard of another one?', a: 'If u lies on the way to w and no detour to w starts above u’s own, then every way to w that gets round the locks in between comes through u’s guard as well. So both have the same nearest guard.' },
    { q: 'Can it be done in time O(n + m)?', a: 'Yes, there are methods without the log n, but they are long and hardly faster in practice. With a second trick that keeps the groups balanced, the log n shrinks to a factor below 5.' },
  ],
  related: ['points-that-hold-the-network-together', 'strongly-connected-groups', 'links-that-hold-the-network-together', 'walk-a-graph-to-the-end-first', 'size-of-every-subtree'],
}

// A row down to half of the locks. Each of the others can be entered from its end and from lock 1
function fan(n) {
  const k = n >> 1
  return { locks: n, canals: [...upTo(k - 1).map((i) => [i, i + 1]), ...upTo(n - k).flatMap((i) => [[k - 1, k + i], [Math.min(1, k - 2), k + i]])] }
}
// The second approach with one thing changed, for the answers that are wrong
function climbWith({ passes = 'while (changed)', below = 'count[order[guard[x]]] += count[order[x]] + 1;' }) {
  return `
function guardedBy(locks, canals) {
  const out = Array.from({ length: locks }, () => []), into = out.map(() => []);
  for (const [a, b] of canals) { out[a].push(b); into[b].push(a); }
  const seen = Array(locks).fill(false), place = Array(locks).fill(0), stack = [0], order = [];
  seen[0] = true;
  while (stack.length > 0) {
    const x = stack.at(-1);
    if (place[x] === out[x].length) { order.push(stack.pop()); continue; }
    const y = out[x][place[x]++];
    if (!seen[y]) { seen[y] = true; stack.push(y); }
  }
  order.reverse();
  const rank = Array(locks).fill(-1), guard = Array(order.length).fill(-1);
  order.forEach((x, i) => { rank[x] = i; });
  guard[0] = 0;
  let changed = true;
  ${passes} {
    changed = false;
    for (let x = 1; x < order.length; x++) {
      let meet = -1;
      for (const z of into[order[x]]) {
        let v = rank[z];
        if (v < 0 || guard[v] < 0) continue;
        if (meet < 0) meet = v;
        while (v !== meet) { if (v > meet) v = guard[v]; else meet = guard[meet]; }
      }
      if (guard[x] !== meet) { guard[x] = meet; changed = true; }
    }
  }
  const count = Array(locks).fill(0);
  for (let x = order.length - 1; x > 0; x--) { ${below} }
  return count;
}
`
}
