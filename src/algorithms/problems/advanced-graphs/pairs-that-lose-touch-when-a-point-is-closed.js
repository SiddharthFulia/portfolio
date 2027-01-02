const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The valley of sample 1: three branches that meet at exchange 3
const VALLEYS = { '8;3,0;6,3;0,6;1,3;1,7;7,4;4,1;5,3;2,5': [[0, 0.3], [3, 0.5], [3.3, 2], [1.5, 1], [4.3, 1.1], [2.2, 2], [0, 1.8], [4.3, 0]] }
const netOf = (offices, cables) => (tone = {}, paths = {}) => {
  const pos = VALLEYS[[offices, ...cables].join(';')]
  return { nodes: upTo(offices), edges: cables, ...(pos ? { pos } : {}), tone, paths }
}
const NET = { type: 'graph', label: 'exchanges and cables' }
const nearOf = (n, cables) => { const near = upTo(n).map(() => []); for (const [a, b] of cables) { near[a].push(b); near[b].push(a) } return near }
/** The groups that are left when exchange x is closed. */
function groupsWithout(offices, cables, x) {
  const near = nearOf(offices, cables), seen = new Set([x]), groups = []
  for (const start of near[x]) {
    if (seen.has(start)) continue
    const group = [start]
    seen.add(start)
    for (const a of group) for (const b of near[a]) if (!seen.has(b)) { seen.add(b); group.push(b) }
    groups.push(group.sort((a, b) => a - b))
  }
  return groups
}
const GROUPS = ['good', 'pair', 'kept', 'now']
const groupTones = (groups) => groups.reduce((t, g, i) => { const name = GROUPS[i % 4]; t[name] = [...(t[name] ?? []), ...g]; return t }, {})
const calls = (k) => (k === 1 ? '1 call' : `${k} calls`)
const sizes = (groups) => (groups.length === 2 ? `groups of ${groups[0].length} and ${groups[1].length}` : `${groups.length} groups of ${list(groups.map((g) => g.length))}`)

export default {
  rank: 17022,
  title: 'Calls that fail when an exchange is closed',
  known: ['articulation points with sizes', 'pairs disconnected by a cut vertex'],
  also: ['disconnected pairs after removing a vertex', 'cut vertices', 'damage of a single failure'],
  level: 'hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'advanced-graphs': 'bridges', 'tree-techniques': 'subtrees', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'depth-first search', 'tree', 'counting'],
  topics: ['graphs', 'graph-traversal', 'trees'],
  about: 'Telephone exchanges in the mountains are joined by cables. For each one, count how many calls between the others fail while it is being repaired.',

  task: [
    'In the mountains there are `offices` telephone exchanges, numbered from 0 to `offices - 1`. An entry `[a, b]` of `cables` is a cable between the exchanges `a` and `b`. A call can be passed on over any number of exchanges, and at the moment everybody can call everybody.',
    'Now one exchange is **closed** for repairs, and nothing gets through it any more. A call from `a` to `b` fails if all its ways lead through the closed one. The call from `b` to `a` counts as another call. Calls from or to the closed exchange itself are not counted.',
    'Return a list with one number for each exchange: how many calls between the others fail when only this one is closed.',
  ],
  call: {
    name: 'callsLost',
    takes: {
      offices: { type: 'int', label: 'Exchanges', min: 1, max: 100000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables', min: 0, max: 99999, least: 0, upTo: 200000, most: 12 },
    },
    gives: 'long[]',
    valid({ offices, cables }) {
      if (cables.some((c) => c.length !== 2)) return 'Each cable needs two exchanges, such as [0, 3].'
      for (const [a, b] of cables) {
        if (a >= offices || b >= offices) return `There is no exchange ${Math.max(a, b)}. With ${offices} ${offices === 1 ? 'exchange' : 'exchanges'} the last one is ${offices - 1}.`
        if (a === b) return 'A cable has to join two different exchanges.'
      }
      const near = nearOf(offices, cables), seen = new Set([0])
      for (const x of seen) for (const y of near[x]) seen.add(y)
      if (seen.size < offices) return `At the beginning all exchanges have to be connected. From 0 nobody can call ${upTo(offices).find((x) => !seen.has(x))}.`
    },
  },
  examples: [
    { in: { offices: 8, cables: [[3, 0], [6, 3], [0, 6], [1, 3], [1, 7], [7, 4], [4, 1], [5, 3], [2, 5]] }, out: [0, 20, 0, 32, 0, 12, 0, 0], why: 'Without 3 there are the groups 0, 6 and 1, 4, 7 and 2, 5. From each of them 2 · 5, 3 · 4 and 2 · 5 calls fail, 32 in all.' },
    { in: { offices: 5, cables: [[2, 0], [2, 1], [3, 2], [4, 2]] }, out: [0, 0, 12, 0, 0], why: 'Without 2 each of the four others is alone. None of the 4 · 3 calls gets through.' },
    { in: { offices: 4, cables: [[0, 2], [2, 1], [1, 3], [3, 0]] }, out: [0, 0, 0, 0], why: 'All stand on a ring. Whichever is closed, calls go round the other way.' },
  ],
  limits: [
    { is: '1 to 100,000 exchanges', so: 'In the middle of a star 9,999,700,002 calls can fail. That does not fit into 32 bits. And a row of 100,000 is too deep for plain recursion.' },
    { is: '0 to 200,000 cables', so: 'You can look at each cable a few times, but not once for every exchange that is closed.' },
  ],
  hints: [
    'If the closed exchange leaves groups behind, how many calls fail? You only need the sizes of the groups.',
    'Walk in depth from any exchange. What lies below x falls into branches. Which of them still reach the others when x is closed, and which do not?',
    'On the way back you know for each branch its size and how far up it gets by its other cables. All that is not in a branch that falls off forms one more group.',
  ],
  asks: {
    views: { net: NET },
    *steps({ offices, cables }) {
      const draw = netOf(offices, cables)
      yield { say: 'Eight exchanges. Everybody can call everybody, over others if need be.', net: draw() }
      yield { say: 'Close 7. Calls from 4 still get through over 1, so none of them fails.', net: draw({ gone: [7] }) }
      yield { say: 'Close 5. Now 2 is alone. From 2 to the six others and from the six others to 2, that makes 12 calls that fail.', net: draw({ gone: [5], ...groupTones(groupsWithout(offices, cables, 5)) }) }
      yield { say: 'Close 3. Three groups are left. 0 and 6 can still talk to each other, but not to the five in the other groups.', net: draw({ gone: [3], ...groupTones(groupsWithout(offices, cables, 3)) }) }
      yield { say: 'So from the three groups 2 · 5, 3 · 4 and 2 · 5 calls fail: 10 + 12 + 10 = 32. That is the number for exchange 3.', net: draw({ gone: [3], ...groupTones(groupsWithout(offices, cables, 3)) }) }
    },
  },
  hidden: [
    { name: 'A single exchange', in: { offices: 1, cables: [] }, breaks: 'Code that takes at least one cable for granted. There is nobody who could call.' },
    { name: 'Two exchanges', in: { offices: 2, cables: [[1, 0]] }, breaks: 'Counting calls with the closed exchange itself. Between the others there is no call at all.', catches: ['Counts calls with the closed one too'] },
    { name: 'The walk begins in the middle', in: { offices: 6, cables: [[3, 0], [0, 2], [2, 4], [1, 3], [5, 1]] }, breaks: 'Leaving out exchange 0, because nobody lies above it. Here it stands in the middle of a row.', catches: ['Forgets the start of the walk'] },
    { name: 'A row from its end', in: { offices: 5, cables: [[0, 4], [4, 1], [1, 3], [3, 2]] }, breaks: 'Counting only the calls inside and between the branches. All that lies above the closed one is a group as well.', catches: ['Forgets the group above'] },
    { name: 'A ring of six', in: { offices: 6, cables: [[0, 5], [5, 2], [2, 1], [1, 4], [4, 3], [3, 0]] }, breaks: 'Taking every branch for cut off. On a ring each branch gets round to the others.', catches: ['Takes every branch for cut off'] },
    { name: 'Two rings that share an exchange', in: { offices: 6, cables: [[0, 1], [1, 4], [4, 0], [4, 2], [2, 5], [5, 3], [3, 4]] }, breaks: 'Looking for single cables that hold a branch. Here 4 has two cables into each ring, and still all calls between the rings need it.', catches: ['Counts only branches on a single cable'] },
    { name: 'Two cables side by side', in: { offices: 5, cables: [[1, 0], [0, 1], [1, 2], [3, 1], [1, 3], [3, 4]] }, breaks: 'Taking a second cable for a way round the exchange. It ends at the same one.', catches: ['Counts only branches on a single cable', 'Counts each pair only once'] },
    { name: 'Middle size, by chance', size: 1000, make: 'random', breaks: 'Detours between branches that go wrong only in larger networks.', catches: ['Takes every branch for cut off', 'Counts only branches on a single cable', 'Forgets the group above'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ offices: n, cables: upTo(n - 1).map((i) => (i % 2 ? [i, i + 1] : [i + 1, i])) }), want: ({ offices }) => upTo(offices).map((i) => 2 * i * (offices - 1 - i)), breaks: 'A walk for every closed exchange, 10 billion steps. And a walk that calls itself, 100,000 calls deep.', catches: ['close-each-one', 'Forgets the group above'] },
    { name: 'Largest size, a star', size: 100000, make: (r, n) => star(n), want: ({ offices, cables }) => { const x = cables[0].find((a) => cables[1].includes(a)); return upTo(offices).map((i) => (i === x ? (offices - 1) * (offices - 2) : 0)) }, breaks: 'Counting in 32 bits: 9,999,700,002 calls fail here. And for each group of one looking at all the others again.', catches: ['close-each-one', 'Counts each pair only once'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => byChance(r, n, 2 * n), breaks: 'A walk for every closed exchange, each over 200,000 cables.', catches: ['close-each-one'] },
  ],
  random(r, n) {
    if (n) return byChance(r, n, Math.floor(n * 1.15))
    const offices = r.int(1, 7), cables = []
    for (let i = 1; i < offices; i++) { const j = r.int(Math.max(0, i - 3), i - 1); cables.push(r.chance(0.5) ? [i, j] : [j, i]) }
    if (offices > 1) for (let k = r.int(0, 3); k > 0; k--) { const a = r.int(0, offices - 1), b = r.int(0, offices - 2); cables.push([a, b < a ? b : b + 1]) }
    return { offices, cables: r.shuffle(cables) }
  },
  worst: (n) => ({ offices: n, cables: upTo(n - 1).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'close-each-one',
      name: 'Close one after the other and count the groups',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'For each closed exchange you walk through the whole rest and look at every cable. With 100,000 exchanges and 200,000 cables that is about 30 billion steps.',
      idea: [
        'Close exchange x. Each group that is left contains a neighbour of x, as everybody was connected before. So walk from each neighbour that has not been reached yet, and count how many you meet.',
        'From a group of s exchanges the calls to all others outside it fail: s · (n − 1 − s). Add that up over the groups.',
      ],
      right: 'Two exchanges can still talk exactly if they lie in the same group, and a walk from one of them finds the whole group. Every call that fails goes from one group into another one, and it is counted once, at the group where it begins.',
      use: 'For some thousand exchanges, and to check the faster way.',
      views: { net: { type: 'graph', label: 'colours: the groups that are left' }, lost: { type: 'row', label: 'calls that fail' } },
      *steps({ offices, cables }) {
        const draw = netOf(offices, cables), lost = Array(offices).fill(0), cells = upTo(offices).map(() => '')
        for (let x = 0; x < offices; x++) {
          const groups = groupsWithout(offices, cables, x), parts = groups.map((g) => g.length * (offices - 1 - g.length))
          lost[x] = parts.reduce((a, b) => a + b, 0)
          cells[x] = lost[x]
          yield { at: groups.length ? ['walk', 'add'] : [], say: groups.length > 1 ? `Close ${x}. That leaves ${sizes(groups)}, so ${groups.map((g) => `${g.length} · ${offices - 1 - g.length}`).join(' + ')} = ${calls(lost[x])} fail.` : `Close ${x}. ${groups.length ? 'The others still form one group, so no call fails.' : 'Nobody is left who could call.'}`, vars: {}, net: draw({ gone: [x], ...groupTones(groups) }), lost: { cells: [...cells], tone: { now: [x] } } }
        }
        yield { at: 'end', say: `Each one was closed once. Return [${lost.join(', ')}].`, vars: {}, net: draw(), lost: { cells: lost } }
        return lost
      },
      code: {
        python: `
def calls_lost(offices, cables):
    near = [[] for _ in range(offices)]
    for a, b in cables:
        near[a].append(b)
        near[b].append(a)
    lost = [0] * offices
    for x in range(offices):
        seen = [False] * offices
        seen[x] = True
        for start in near[x]:
            if seen[start]:
                continue
            seen[start] = True
            group = [start]
            for a in group:                       #@ walk
                for b in near[a]:
                    if not seen[b]:
                        seen[b] = True
                        group.append(b)           #@ walk
            lost[x] += len(group) * (offices - 1 - len(group))   #@ add
    return lost                                   #@ end
`,
        js: `
function callsLost(offices, cables) {
  const near = Array.from({ length: offices }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }
  const lost = Array(offices).fill(0);
  for (let x = 0; x < offices; x++) {
    const seen = Array(offices).fill(false);
    seen[x] = true;
    for (const start of near[x]) {
      if (seen[start]) continue;
      seen[start] = true;
      const group = [start];
      for (const a of group) {                    //@ walk
        for (const b of near[a]) {
          if (seen[b]) continue;
          seen[b] = true;
          group.push(b);                          //@ walk
        }
      }
      lost[x] += group.length * (offices - 1 - group.length);   //@ add
    }
  }
  return lost;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] callsLost(int offices, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < offices; x++) near.add(new ArrayList<>());
    for (int[] c : cables) {
      near.get(c[0]).add(c[1]);
      near.get(c[1]).add(c[0]);
    }
    long[] lost = new long[offices];
    int[] group = new int[offices];
    for (int x = 0; x < offices; x++) {
      boolean[] seen = new boolean[offices];
      seen[x] = true;
      for (int start : near.get(x)) {
        if (seen[start]) continue;
        seen[start] = true;
        group[0] = start;
        int size = 1;
        for (int k = 0; k < size; k++) {          //@ walk
          for (int b : near.get(group[k])) {
            if (seen[b]) continue;
            seen[b] = true;
            group[size++] = b;                    //@ walk
          }
        }
        lost[x] += (long) size * (offices - 1 - size);   //@ add
      }
    }
    return lost;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> callsLost(int offices, const vector<vector<int>>& cables) {
  vector<vector<int>> near(offices);
  for (const auto& c : cables) {
    near[c[0]].push_back(c[1]);
    near[c[1]].push_back(c[0]);
  }
  vector<long long> lost(offices, 0);
  for (int x = 0; x < offices; x++) {
    vector<char> seen(offices, 0);
    seen[x] = 1;
    for (int start : near[x]) {
      if (seen[start]) continue;
      seen[start] = 1;
      vector<int> group = {start};
      for (size_t k = 0; k < group.size(); k++) {   //@ walk
        for (int b : near[group[k]]) {
          if (seen[b]) continue;
          seen[b] = 1;
          group.push_back(b);                     //@ walk
        }
      }
      long long size = group.size();
      lost[x] += size * (offices - 1 - size);     //@ add
    }
  }
  return lost;                                    //@ end
}
`,
      },
    },
    {
      id: 'sizes-of-the-branches',
      name: 'Sizes of the branches in one walk',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'You go down to each exchange once and back from it once, and look at each cable from both ends. For the largest network that is well below a million steps.',
      idea: [
        'Walk in depth from exchange 0 and number the exchanges as you find them. For each one keep `low`, the smallest number that can be reached from its branch by a cable, and the size of its branch.',
        'When you come back from x to the exchange above, compare `low[x]` with the number of the one above. If it is not smaller, nobody in this branch gets past that exchange. So the branch falls off when it is closed, as a group of its own.',
        'When an exchange is finished, all branches that fall off are known. Everybody else stays together and forms one more group, the rest.',
      ],
      right: [
        'In a walk in depth cables lead only up and down the same way, never across between two branches. So without x a branch below x is connected with the others only if one of its cables leads to somebody above x, and that is what `low` says.',
        'The branches that get past x all hang together with the part above it. So the groups are exactly the branches that fall off and the rest. At the start of the walk nobody is above, so all its branches fall off and the rest is 0. It needs no rule of its own.',
      ],
      use: 'The usual way, as soon as a network has more than a few thousand points.',
      views: { net: { type: 'graph', label: 'blue: the way of the walk' }, table: { type: 'grid', look: 'table', label: 'number, low, size of the branch, calls' } },
      *steps({ offices, cables }) {
        const draw = netOf(offices, cables), near = nearOf(offices, cables), n = offices
        const num = Array(n).fill(-1), low = Array(n).fill(-1), place = Array(n).fill(0), size = Array(n).fill(0), cut = Array(n).fill(0), lost = Array(n).fill(0), down = [], stack = [0], off = upTo(n).map(() => [])
        const known = Array(n).fill(false)
        const table = (tone = {}) => ({ rows: [num, low, size].map((row) => row.map((v, x) => (num[x] < 0 ? '' : v))).concat([lost.map((v, x) => (known[x] ? v : ''))]), top: upTo(n), left: ['number', 'low', 'size', 'calls'], tone })
        const walk = (paths = {}) => ({ pair: down.map((p) => [...p]), ...paths })
        const branch = (x) => { const all = [x]; for (const a of all) for (const [p, c] of down) if (p === a) all.push(c); return all }
        let count = 1, lead = ''
        num[0] = low[0] = 0
        size[0] = 1
        yield { at: 'begin', say: 'Begin at exchange 0 and give it the number 0.', vars: {}, net: draw({ now: [0] }), table: table({ now: [[0, 0]] }) }
        while (stack.length) {
          const x = stack.at(-1)
          if (place[x] < near[x].length) {
            const y = near[x][place[x]++]
            if (num[y] < 0) {
              num[y] = low[y] = count++
              size[y] = 1
              stack.push(y)
              down.push([x, y])
              yield { at: lead ? ['up', 'down'] : 'down', say: `${lead}From ${x} go down to ${y}. It is new and gets the number ${num[y]}.`, vars: {}, net: draw({ now: [y] }, walk({ now: [[x, y]] })), table: table({ now: [[0, y]] }) }
              lead = ''
            } else if (num[y] < low[x]) {
              low[x] = num[y]
              if (stack.at(-2) === y) lead = `The cable of ${x} back to ${y} brings its low to ${num[y]}. `
              else yield { at: 'up', say: `From ${x} a cable leads up to ${y}, which has the number ${num[y]}. So ${x} gets back as far as ${num[y]}.`, vars: {}, net: draw({ now: [x], good: [y] }, walk({ good: [[x, y]] })), table: table({ now: [[1, x]], good: [[0, y]] }) }
            }
            continue
          }
          stack.pop()
          lead = ''
          const rest = n - 1 - cut[x]
          lost[x] += rest * (n - 1 - rest)
          known[x] = true
          const ready = off[x].length > 2 ? `${x} is done: ${off[x].length} branches fell off. That makes ${calls(lost[x])}.` : off[x].length ? `${x} is done: ${off[x].length > 1 ? 'branches' : 'a branch'} of ${list(off[x])} fell off${rest ? `, the rest has ${rest}` : ', and nobody is left above'}. ${list([...off[x], ...(rest ? [rest] : [])].map((s) => `${s} · ${n - 1 - s}`)).replace(/, | and /g, ' + ')} = ${calls(lost[x])}.` : `${x} is done. No branch fell off, so no call fails.`
          if (!stack.length) { yield { at: ['rest', 'end'], say: `${ready} Return the list.`, vars: {}, net: draw({ now: [x] }, walk()), table: table({ good: upTo(n).map((i) => [3, i]) }) }; break }
          const up = stack.at(-1), falls = low[x] >= num[up]
          size[up] += size[x]
          low[up] = Math.min(low[up], low[x])
          if (falls) { lost[up] += size[x] * (n - 1 - size[x]); cut[up] += size[x]; off[up].push(size[x]) }
          yield { at: falls ? ['rest', 'back', 'falls'] : ['rest', 'back'], say: `${ready} Back to ${up}: ${falls ? `low of ${x} is ${low[x]}, not smaller than ${num[up]}. So it falls off without ${up}.` : `low of ${x} is ${low[x]}, smaller than ${num[up]}. So it gets past ${up}.`}`, vars: {}, net: draw({ now: [up], [falls ? 'bad' : 'good']: branch(x) }, walk()), table: table({ now: [[2, up]], [falls ? 'bad' : 'good']: [[1, x]], kept: [[3, x]] }) }
        }
        return lost
      },
      code: {
        python: `
def calls_lost(offices, cables):
    near = [[] for _ in range(offices)]
    for a, b in cables:
        near[a].append(b)
        near[b].append(a)
    num, low, place = [-1] * offices, [0] * offices, [0] * offices
    size, cut, lost = [1] * offices, [0] * offices, [0] * offices
    stack, count = [0], 1
    num[0] = 0                                    #@ begin
    while stack:
        x = stack[-1]
        if place[x] < len(near[x]):
            y = near[x][place[x]]
            place[x] += 1
            if num[y] < 0:
                num[y] = low[y] = count           #@ down
                count += 1
                stack.append(y)                   #@ down
            else:
                low[x] = min(low[x], num[y])      #@ up
            continue
        stack.pop()
        rest = offices - 1 - cut[x]               #@ rest
        lost[x] += rest * (offices - 1 - rest)    #@ rest
        if not stack:
            break
        up = stack[-1]
        size[up] += size[x]                       #@ back
        low[up] = min(low[up], low[x])            #@ back
        if low[x] >= num[up]:
            lost[up] += size[x] * (offices - 1 - size[x])   #@ falls
            cut[up] += size[x]                    #@ falls
    return lost                                   #@ end
`,
        js: `
function callsLost(offices, cables) {
  const near = Array.from({ length: offices }, () => []);
  for (const [a, b] of cables) {
    near[a].push(b);
    near[b].push(a);
  }
  const num = Array(offices).fill(-1), low = Array(offices).fill(0);
  const place = Array(offices).fill(0), size = Array(offices).fill(1);
  const cut = Array(offices).fill(0), lost = Array(offices).fill(0), stack = [0];
  let count = 1;
  num[0] = 0;                                     //@ begin
  while (stack.length > 0) {
    const x = stack[stack.length - 1];
    if (place[x] < near[x].length) {
      const y = near[x][place[x]++];
      if (num[y] < 0) {
        num[y] = low[y] = count++;                //@ down
        stack.push(y);                            //@ down
      } else {
        low[x] = Math.min(low[x], num[y]);        //@ up
      }
      continue;
    }
    stack.pop();
    const rest = offices - 1 - cut[x];            //@ rest
    lost[x] += rest * (offices - 1 - rest);       //@ rest
    if (stack.length === 0) break;
    const up = stack[stack.length - 1];
    size[up] += size[x];                          //@ back
    low[up] = Math.min(low[up], low[x]);          //@ back
    if (low[x] >= num[up]) {
      lost[up] += size[x] * (offices - 1 - size[x]);   //@ falls
      cut[up] += size[x];                         //@ falls
    }
  }
  return lost;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] callsLost(int offices, int[][] cables) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < offices; x++) near.add(new ArrayList<>());
    for (int[] c : cables) {
      near.get(c[0]).add(c[1]);
      near.get(c[1]).add(c[0]);
    }
    int[] num = new int[offices], low = new int[offices], place = new int[offices];
    int[] size = new int[offices], cut = new int[offices], stack = new int[offices];
    long[] lost = new long[offices];
    int count = 1, high = 1;
    Arrays.fill(num, -1);
    Arrays.fill(size, 1);
    num[0] = 0;                                   //@ begin
    while (high > 0) {
      int x = stack[high - 1];
      if (place[x] < near.get(x).size()) {
        int y = near.get(x).get(place[x]++);
        if (num[y] < 0) {
          num[y] = low[y] = count++;              //@ down
          stack[high++] = y;                      //@ down
        } else {
          low[x] = Math.min(low[x], num[y]);      //@ up
        }
        continue;
      }
      high--;
      long rest = offices - 1 - cut[x];           //@ rest
      lost[x] += rest * (offices - 1 - rest);     //@ rest
      if (high == 0) break;
      int up = stack[high - 1];
      size[up] += size[x];                        //@ back
      low[up] = Math.min(low[up], low[x]);        //@ back
      if (low[x] >= num[up]) {
        lost[up] += (long) size[x] * (offices - 1 - size[x]);   //@ falls
        cut[up] += size[x];                       //@ falls
      }
    }
    return lost;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> callsLost(int offices, const vector<vector<int>>& cables) {
  vector<vector<int>> near(offices);
  for (const auto& c : cables) {
    near[c[0]].push_back(c[1]);
    near[c[1]].push_back(c[0]);
  }
  vector<int> num(offices, -1), low(offices, 0), place(offices, 0), stack = {0};
  vector<long long> size(offices, 1), cut(offices, 0), lost(offices, 0);
  int count = 1;
  num[0] = 0;                                     //@ begin
  while (!stack.empty()) {
    int x = stack.back();
    if (place[x] < (int)near[x].size()) {
      int y = near[x][place[x]++];
      if (num[y] < 0) {
        num[y] = low[y] = count++;                //@ down
        stack.push_back(y);                       //@ down
      } else {
        low[x] = min(low[x], num[y]);             //@ up
      }
      continue;
    }
    stack.pop_back();
    long long rest = offices - 1 - cut[x];        //@ rest
    lost[x] += rest * (offices - 1 - rest);       //@ rest
    if (stack.empty()) break;
    int up = stack.back();
    size[up] += size[x];                          //@ back
    low[up] = min(low[up], low[x]);               //@ back
    if (low[x] >= num[up]) {
      lost[up] += size[x] * (offices - 1 - size[x]);   //@ falls
      cut[up] += size[x];                         //@ falls
    }
  }
  return lost;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts each pair only once', js: walkWith({ end: 'lost.map((k) => k / 2)' }) },
    { name: 'Counts calls with the closed one too', js: walkWith({ end: 'lost.map((k) => k + 2 * (offices - 1))' }) },
    { name: 'Forgets the start of the walk', js: walkWith({ end: 'lost.map((k, x) => (x === 0 ? 0 : k))' }) },
    { name: 'Forgets the group above', js: walkWith({ rest: '0' }) },
    { name: 'Takes every branch for cut off', js: walkWith({ falls: 'true' }) },
    { name: 'Counts only branches on a single cable', js: walkWith({ falls: 'low[x] > num[up]' }) },
  ],
  mistakes: [
    { title: 'Counting each pair once', text: 'A call from a to b and one from b to a are two calls. With s · (n − 1 − s) for each group you have both, as the other direction is counted at the other group. Whoever goes through pairs of groups has to double the sum.', wrong: 'Counts each pair only once', shows: { offices: 3, cables: [[1, 0], [1, 2]] } },
    { title: 'Forgetting the group above', text: 'The branches below the closed exchange are not all. Everybody who is not in a branch that falls off is a group as well, and calls from there to the branches fail too. Work it out at the end, when all branches are known.', wrong: 'Forgets the group above', shows: { offices: 4, cables: [[0, 2], [2, 3], [2, 1]] } },
    { title: 'Asking for a single cable', text: 'If a branch gets back exactly to the exchange above it, no **cable** is indispensable there, but the exchange is: all ways out still lead through it. So compare with “not smaller”, and not with “larger”.', wrong: 'Counts only branches on a single cable', shows: { offices: 5, cables: [[0, 2], [2, 3], [3, 0], [3, 1], [1, 4], [4, 3]] } },
    { title: 'Taking the walk for the network', text: 'The walk leaves a tree behind, but the network has more cables. A branch may have a cable that leads past the closed exchange, and then it does not fall off. That is what `low` is for.', wrong: 'Takes every branch for cut off', shows: { offices: 5, cables: [[0, 3], [3, 1], [1, 0], [3, 2], [2, 4]] } },
  ],
  questions: [
    { q: 'Why does the start of the walk need no rule of its own here?', a: 'If you only ask whether a point holds the network together, the start is special: it does so only with two branches or more. Here the count does it by itself. With one branch the groups are that branch and a rest of 0, and that makes 0 calls.' },
    { q: 'How would you find the exchange with the largest damage?', a: 'Take the largest number in the list. It is a better measure than the number of cables: an exchange with two cables in the middle of a long row does more damage than a busy one on a ring.' },
    { q: 'What if several exchanges fail at once?', a: 'Then one walk no longer helps, because which groups are left depends on the whole set. For a fixed order of failures you can go backwards: open them one by one and join groups, which keeps the sizes up to date.' },
    { q: 'Can the same be done for cables?', a: 'Yes. If a branch of size s hangs on a single cable, then 2 · s · (n − s) calls fail without it, and for all other cables none. The walk is the same, only with “larger” in the comparison.' },
  ],
  related: ['points-that-hold-the-network-together', 'links-that-hold-the-network-together', 'size-of-every-subtree', 'walk-a-graph-to-the-end-first'],
}

// All exchanges hang on one in the middle
function star(n) {
  const x = n >> 1
  return { offices: n, cables: upTo(n).filter((i) => i !== x).map((i) => (i % 3 ? [i, x] : [x, i])) }
}
// A tree that is fairly deep, and more cables between exchanges that lie close together
function byChance(r, n, count) {
  const at = r.shuffle(upTo(n)), cables = []
  for (let i = 1; i < n; i++) cables.push([at[i], at[r.int(Math.max(0, i - 20), i - 1)]])
  for (let k = count - n + 1; k > 0; k--) { const i = r.int(1, n - 1); cables.push([at[r.int(Math.max(0, i - 20), i - 1)], at[i]]) }
  return { offices: n, cables: r.shuffle(cables) }
}
// The best way with one thing changed, for the answers that are wrong
function walkWith({ falls = 'low[x] >= num[up]', rest = 'offices - 1 - cut[x]', end = 'lost' }) {
  return `
function callsLost(offices, cables) {
  const near = Array.from({ length: offices }, () => []);
  for (const [a, b] of cables) { near[a].push(b); near[b].push(a); }
  const num = Array(offices).fill(-1), low = Array(offices).fill(0), place = Array(offices).fill(0);
  const size = Array(offices).fill(1), cut = Array(offices).fill(0), lost = Array(offices).fill(0);
  const stack = [0];
  let count = 1;
  num[0] = 0;
  while (stack.length > 0) {
    const x = stack[stack.length - 1];
    if (place[x] < near[x].length) {
      const y = near[x][place[x]++];
      if (num[y] < 0) { num[y] = low[y] = count++; stack.push(y); }
      else low[x] = Math.min(low[x], num[y]);
      continue;
    }
    stack.pop();
    const rest = ${rest};
    lost[x] += rest * (offices - 1 - rest);
    if (stack.length === 0) break;
    const up = stack[stack.length - 1];
    size[up] += size[x];
    low[up] = Math.min(low[up], low[x]);
    if (${falls}) {
      lost[up] += size[x] * (offices - 1 - size[x]);
      cut[up] += size[x];
    }
  }
  return ${end};
}
`
}
