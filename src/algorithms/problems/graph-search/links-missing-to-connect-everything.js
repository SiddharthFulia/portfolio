const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one, many) => (k === 1 ? `1 ${one}` : `${k} ${many}`)
// Where the houses of the first sample stand
const SPOTS = { '[[6,5],[1,0],[5,4],[4,3],[2,1],[6,3],[6,4],[0,2]]': [[1.35, 0.35], [0, 0], [0.2, 1.4], [2.7, 0], [4.1, 0], [4.1, 1.5], [2.7, 1.5], [1.35, 2.1]] }
const spotsOf = (bridges) => SPOTS[JSON.stringify(bridges)]
// The bridges after the work: the first spare ones now lead from the first group to the others
const movedTo = (bridges, spare, tops) => bridges.map((b, i) => { const k = spare.indexOf(i); return k >= 0 && k + 1 < tops.length ? [tops[0], tops[k + 1]] : b })

export default {
  rank: 299,
  title: 'Links missing to connect everything',
  known: ['connected components', 'spanning tree'],
  also: ['number of operations to make network connected', 'move cables to connect all computers'],
  level: 'easy',
  tags: ['union-find', 'graph', 'counting'],
  topics: ['dsu', 'graph-traversal', 'mst'],
  about: 'Tree houses and rope bridges. How many bridges have to be moved so that everybody can visit everybody?',

  task: [
    'A forest camp has `n` tree houses, numbered from 0 to `n - 1`, and a list of rope `bridges`. A bridge `[a, b]` can be crossed in both directions.',
    'There is no rope for new bridges, but you may take down any bridge and put it up again between two other houses. Return the smallest number of bridges that have to be moved until you can get from every house to every other one, over as many bridges as you like.',
    'If it cannot be done with the bridges there are, return -1.',
  ],
  call: {
    name: 'bridgesToMove',
    takes: {
      n: { type: 'int', label: 'Tree houses', min: 1, max: 20000, most: 9 },
      bridges: { type: 'int[][]', label: 'Bridges', min: 0, max: 19999, least: 0, upTo: 20000, most: 10 },
    },
    gives: 'int',
    valid({ n, bridges }) {
      if (bridges.some((b) => b.length !== 2)) return 'Each bridge needs two houses, such as [0, 3].'
      const far = bridges.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no house ${far}. With ${n} houses the last one is ${n - 1}.`
      if (bridges.some(([a, b]) => a === b)) return 'A bridge needs two different houses.'
    },
  },
  examples: [
    { in: { n: 8, bridges: [[6, 5], [1, 0], [5, 4], [4, 3], [2, 1], [6, 3], [6, 4], [0, 2]] }, out: 2, why: 'The bridges from 4 to 6 and from 0 to 2 can be spared. Put up from 0 to 3 and from 0 to 7, they connect all houses.' },
    { in: { n: 5, bridges: [[0, 1], [1, 2], [0, 2]] }, out: -1, why: 'Five houses need at least four bridges, and there are only three.' },
    { in: { n: 4, bridges: [[1, 3], [3, 0], [0, 2]] }, out: 0, why: 'You can get everywhere already, so nothing has to be moved.' },
  ],
  limits: [
    { is: '1 to 20,000 houses', so: 'A search from each house, or a table of all pairs, would take 400 million steps.' },
    { is: '0 to 20,000 bridges', so: 'Look at each bridge once or a few times, not once for every house.' },
    { is: 'Two bridges may connect the same houses', met: ({ bridges }) => { const pairs = bridges.map(([a, b]) => `${Math.min(a, b)} ${Math.max(a, b)}`); return new Set(pairs).size < pairs.length } },
  ],
  hints: [
    'Forget for a moment which bridges can be spared. Look at the parts of the camp that hang together. How many bridges does it take to tie two parts into one?',
    'A bridge can be spared when you can get from one of its ends to the other without it. Could there be too few of those, although the camp has enough bridges in all?',
    'So two numbers are enough: how many bridges there are, and how many parts. How do you count the parts?',
  ],
  asks: {
    views: { camp: { type: 'graph', label: 'tree houses and rope bridges' } },
    *steps({ n, bridges }) {
      const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(bridges)
      const draw = (say, tone = {}, paths = {}, edges = bridges) => ({ say, camp: { nodes, edges, pos, tone, paths } })
      yield draw('A camp with 8 tree houses and 8 rope bridges. You may take a bridge down and put it up anywhere else.')
      yield draw('Wanted is the smallest number of bridges to move, so that you can get from every house to every other one.')
      yield draw('Right now you cannot. From 0 you reach 1 and 2, but no bridge leads on to 3, and none at all to 7.', { good: [0, 1, 2], bad: [3, 4, 5, 6, 7] })
      yield draw('The bridge from 4 to 6 can be spared: without it you still get from 4 over 5 to 6.', { now: [4, 6], pair: [5] }, { gone: [[6, 4]], pair: [[6, 5], [5, 4]] })
      yield draw('Taking down the only bridge between two parts would help nobody. But here 0 to 2 can go as well, over 1 there is another way.', { now: [0, 2], pair: [1] }, { gone: [[6, 4], [0, 2]], pair: [[1, 0], [2, 1]] })
      const after = movedTo(bridges, [6, 7], [0, 3, 7])
      yield draw('Put the two up between 0 and 3 and between 0 and 7. Now everything hangs together.', { good: nodes }, { good: [[0, 3], [0, 7]] }, after)
      yield draw('With one move alone, a part would stay cut off. So the answer is 2. If the bridges are too few, the answer is -1.', { good: nodes }, { good: [[0, 3], [0, 7]] }, after)
    },
  },
  cases: [
    { name: 'A single house', in: { n: 1, bridges: [] } },
    { name: 'Two houses, no bridge', in: { n: 2, bridges: [] } },
    { name: 'The same bridge three times', in: { n: 4, bridges: [[1, 2], [2, 1], [1, 2]] } },
    { name: 'More to spare than needed', in: { n: 5, bridges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] } },
    { name: 'Three pairs and enough bridges', in: { n: 6, bridges: [[0, 1], [1, 0], [2, 3], [3, 2], [4, 5]] } },
    { name: 'One bridge too few', in: { n: 6, bridges: [[0, 1], [1, 2], [2, 0], [3, 4]] } },
    { name: 'A chain from the back', in: { n: 7, bridges: [[5, 6], [4, 5], [3, 4], [2, 3], [1, 2], [0, 1]] } },
    { name: 'The smallest number comes late', in: { n: 7, bridges: [[3, 6], [6, 2], [2, 5], [5, 1], [1, 4], [4, 0]] } },
    { name: 'Many houses without a bridge', in: { n: 9, bridges: [[5, 6], [6, 7], [7, 8], [8, 5], [5, 7], [6, 8], [5, 6], [7, 8]] } },
  ],
  large: [500, 20000],
  random(r, n) {
    const some = n ?? r.int(1, 9), few = Math.max(2, n ? n - 200 : r.int(2, Math.max(2, some)))
    if (some < 2) return { n: some, bridges: [] }
    const count = n ?? r.int(Math.max(0, some - 2), Math.min(10, some + 2))
    return { n: some, bridges: r.list(count, () => { const a = r.int(0, Math.min(few, some) - 1); return [a, (a + r.int(1, Math.min(few, some) - 1)) % Math.min(few, some)] }) }
  },
  worst(n) {
    const chain = Math.floor(n * 0.75)
    return { n, bridges: [...Array.from({ length: n - chain + 1 }, () => [0, 1]), ...Array.from({ length: chain - 1 }, (_, i) => [chain - 2 - i, chain - 1 - i])] }
  },

  approaches: [
    {
      id: 'pass-the-smallest-number-on',
      name: 'Pass the smallest number on',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'With m bridges: a round looks at each of them once. A number moves over at least one bridge in a round, so along a chain it can take n rounds until it has reached the end.',
      idea: [
        'Two parts of the camp become one with one bridge, three parts with two. So count the parts that hang together, the **groups**, and the answer is one less.',
        'To count them, every house hangs out a number, at first its own. Then go over all bridges: the two houses at the ends compare, and both take the smaller number. Repeat the round until no number changes any more.',
        'Now all houses of a group show the same number, the smallest house in it. This one house still shows its own number, so count the houses that do.',
        'Whether there are enough bridges is seen at once: `n` houses need at least `n - 1` of them.',
      ],
      right: [
        'When a round changes nothing, both ends of every bridge show the same number, and so does the whole group. A number never crosses from one group to another, because no bridge does. So there is one number for each group.',
        'And the bridges to move are always there. To hold g groups together, n - g bridges are enough, all others can be spared. If there are n - 1 or more in all, at least g - 1 can be spared, and that is just what is needed.',
      ],
      use: 'When you want to write it down in a minute and the groups are small. It needs neither lists of neighbours nor a search.',
      views: { camp: { type: 'graph', label: 'tree houses and rope bridges' }, shown: { type: 'row', label: 'shown: the number each house hangs out' } },
      *steps({ n, bridges }) {
        const nodes = Array.from({ length: n }, (_, i) => i), shown = [...nodes], pos = spotsOf(bridges)
        const draw = (at, say, tone = {}, paths = {}, edges = bridges) => ({ at, say, camp: { nodes, edges, pos, tone, paths }, shown: { cells: shown, tone } })
        if (bridges.length < n - 1) {
          yield draw(['few', 'no'], `Wanted is a way to connect ${n} houses. That takes at least ${n - 1} bridges, but there ${bridges.length === 1 ? 'is' : 'are'} only ${bridges.length}. So it is impossible: -1.`)
          return -1
        }
        yield draw('few', `Wanted is the number of bridges to move. Each one ties at most one more house to the rest, so ${n} houses need ${n - 1}. There ${bridges.length === 1 ? 'is' : 'are'} ${bridges.length}, so it can be done.`)
        yield draw('begin', 'Every house hangs out its own number. Houses that hang together shall end up with the same one.')
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          for (const [a, b] of bridges) {
            const low = Math.min(shown[a], shown[b]), high = Math.max(shown[a], shown[b])
            if (low === high) continue
            const poor = shown[a] === high ? a : b
            shown[a] = shown[b] = low
            changed = true
            yield draw('pass', `Round ${round}, bridge ${a} to ${b}: one end shows ${low}, the other ${high}. The smaller number wins, so ${poor} takes ${low} too.`, { now: [poor], pair: [poor === a ? b : a] }, { now: [[a, b]] })
          }
          const odd = bridges.find(([a, b]) => shown[a] !== shown[b])
          if (odd) yield draw('round', `Round ${round} is over, but the bridge ${odd[0]} to ${odd[1]} has two numbers again, ${shown[odd[0]]} and ${shown[odd[1]]}. The smaller one came too late for it, so go round once more.`, { bad: odd }, { bad: [odd] })
          else if (changed) yield draw('round', `Round ${round} changed something. Go over all bridges once more, to be sure that nothing is left to do.`)
          else yield draw('round', `Round ${round} changed nothing: both ends of each bridge show the same number. So a group shows one number now, and no more rounds are needed.`)
        }
        const own = nodes.filter((i) => shown[i] === i), seen = new Set(), top = [...nodes], find = (x) => (top[x] === x ? x : find(top[x])), spare = bridges.flatMap(([a, b], i) => { const [p, q] = [find(a), find(b)]; top[p] = q; return p === q ? [i] : [] })
        own.forEach((x) => seen.add(x))
        yield draw('count', `${own.length === 1 ? `Only house ${own[0]} shows` : `The houses ${list(own)} show`} their own number, so there ${own.length === 1 ? 'is 1 group' : `are ${own.length} groups`}. Every other house shows a smaller one.`.replace('Only house 0 shows their', 'Only house 0 shows its'), { good: own })
        const after = movedTo(bridges, spare, own)
        yield draw('count', own.length === 1 ? 'Everything hangs together already. No bridge has to be moved: 0.' : `${own.length} groups become one with ${some(own.length - 1, 'bridge', 'bridges')} between them, taken from where they can be spared. The answer is ${own.length - 1}.`, { good: own }, { good: after.filter((e, i) => e !== bridges[i]) }, after)
        return own.length - 1
      },
      code: {
        python: `
def bridges_to_move(n, bridges):
    if len(bridges) < n - 1:                   #@ few
        return -1                              #@ no

    shown = list(range(n))                     #@ begin
    changed = True
    while changed:                             #@ round
        changed = False
        for a, b in bridges:
            low = min(shown[a], shown[b])      #@ pass
            if shown[a] != shown[b]:
                shown[a] = shown[b] = low      #@ pass
                changed = True

    groups = sum(shown[house] == house for house in range(n))   #@ count
    return groups - 1                          #@ count
`,
        js: `
function bridgesToMove(n, bridges) {
  if (bridges.length < n - 1) return -1;       //@ few no

  const shown = Array.from({ length: n }, (_, house) => house);   //@ begin
  let changed = true;
  while (changed) {                            //@ round
    changed = false;
    for (const [a, b] of bridges) {
      const low = Math.min(shown[a], shown[b]);   //@ pass
      if (shown[a] !== shown[b]) {
        shown[a] = shown[b] = low;             //@ pass
        changed = true;
      }
    }
  }

  const groups = shown.filter((number, house) => number === house).length;   //@ count
  return groups - 1;                           //@ count
}
`,
        java: `
class Solution {
  static int bridgesToMove(int n, int[][] bridges) {
    if (bridges.length < n - 1) return -1;     //@ few no

    int[] shown = new int[n];                  //@ begin
    for (int house = 0; house < n; house++) shown[house] = house;   //@ begin
    boolean changed = true;
    while (changed) {                          //@ round
      changed = false;
      for (int[] bridge : bridges) {
        int a = bridge[0], b = bridge[1];
        int low = Math.min(shown[a], shown[b]);   //@ pass
        if (shown[a] != shown[b]) {
          shown[a] = shown[b] = low;           //@ pass
          changed = true;
        }
      }
    }

    int groups = 0;                            //@ count
    for (int house = 0; house < n; house++) if (shown[house] == house) groups++;   //@ count
    return groups - 1;                         //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bridgesToMove(int n, const vector<vector<int>>& bridges) {
  if ((int)bridges.size() < n - 1) return -1;  //@ few no

  vector<int> shown(n);                        //@ begin
  for (int house = 0; house < n; house++) shown[house] = house;   //@ begin
  bool changed = true;
  while (changed) {                            //@ round
    changed = false;
    for (const auto& bridge : bridges) {
      int a = bridge[0], b = bridge[1];
      int low = min(shown[a], shown[b]);       //@ pass
      if (shown[a] != shown[b]) {
        shown[a] = shown[b] = low;             //@ pass
        changed = true;
      }
    }
  }

  int groups = 0;                              //@ count
  for (int house = 0; house < n; house++) if (shown[house] == house) groups++;   //@ count
  return groups - 1;                           //@ count
}
`,
      },
    },
    {
      id: 'join-the-groups',
      name: 'Join the groups, bridge by bridge',
      time: 'O(n + m · log n)', space: 'O(n)',
      cost: 'Each of the m bridges is looked at once. The larger group is not looked for when joining, so in the worst case a climb to the top has about log n steps on average. Mostly it has one or two.',
      idea: [
        'Begin with no bridge at all: `n` houses, `n` groups. Then add the bridges one by one. A bridge between two groups makes them one, so the count goes down by 1. A bridge inside a group changes nothing, and that is a bridge you can spare.',
        'To see whether two houses are in one group, every house keeps a `parent`, another house of its group. Follow the parents and you come to the **top**, the one house that is its own parent. The same top means the same group.',
        'To join two groups, make one top the parent of the other. While climbing, every second house on the way is hung one step higher, so the next climb is shorter.',
      ],
      right: 'After each bridge the tops tell exactly what the bridges so far connect, and the count is the number of groups. So when all are added, one bridge less than groups is missing. It never fails for lack of bridges to spare: n - 1 or more in all, minus one for each time two groups became one, leaves at least that many.',
      use: 'The usual way for large networks. It needs nothing but the list of bridges, and it can also name bridges to take down: of those that lead from a group to itself, take as many as the answer says.',
      views: { camp: { type: 'graph', label: 'the bridges added so far' }, sets: { type: 'sets', label: 'an arrow leads to the parent' } },
      *steps({ n, bridges }) {
        const parent = Array.from({ length: n }, (_, i) => i), nodes = [...parent], pos = spotsOf(bridges), needed = [], spare = []
        let groups = n
        const draw = (at, say, tone = {}, now = [], edges, paths) => ({
          at, say, vars: { groups },
          camp: { nodes, edges: edges ?? bridges.slice(0, needed.length + spare.length + now.length), pos, tone, paths: paths ?? { good: needed.map((i) => bridges[i]), gone: spare.map((i) => bridges[i]), now } }, sets: { parent, tone },
        })
        if (bridges.length < n - 1) {
          yield draw(['few', 'no'], `Wanted is a way to connect ${n} houses. That takes at least ${n - 1} bridges, but there ${bridges.length === 1 ? 'is' : 'are'} only ${bridges.length}. So it is impossible: -1.`)
          return -1
        }
        yield draw('few', `Wanted is the number of bridges to move. Each one ties at most one more house to the rest, so ${n} houses need ${n - 1}. There ${bridges.length === 1 ? 'is' : 'are'} ${bridges.length}, so it can be done.`)
        yield draw('begin', `Now think all bridges away. Every house is its own parent and so the top of a group of its own: \`groups\` = ${n}.`)
        const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        for (const [i, [a, b]] of bridges.entries()) {
          const was = [...parent], p = find(a), q = find(b), higher = nodes.filter((x) => parent[x] !== was[x]), way = a === p && b === q ? 'both are tops' : `${a === p ? `${a} is a top itself` : `the top of ${a} is ${p}`}, ${b === q ? `${b} is one itself` : `the top of ${b} is ${q}`}`
          if (p === q) {
            yield draw('same', `Bridge ${a} to ${b}: both have the top ${p}. You get from ${a} to ${b} without it, so this bridge can be spared.${higher.length ? ` On the climb ${list(higher)} ${higher.length === 1 ? 'was' : 'were'} hung higher.` : ''}`, { bad: [a, b] }, [[a, b]])
            spare.push(i)
            continue
          }
          parent[p] = q
          groups--
          yield draw('join', `Bridge ${a} to ${b}: ${way}. Two groups become one, ${p} hangs below ${q}. That leaves ${some(groups, 'group', 'groups')}.`, { now: [a, b] }, [[a, b]])
          needed.push(i)
        }
        const tops = nodes.filter((i) => parent[i] === i)
        yield draw('end', `All bridges are added. ${tops.length === 1 ? 'One group is left' : `${tops.length} groups are left, with the tops ${list(tops)}`}. ${spare.length ? `${some(spare.length, 'bridge', 'bridges')} can be spared.` : 'Every bridge is needed.'}`, { good: tops })
        const after = movedTo(bridges, spare, tops)
        yield draw('end', tops.length === 1 ? 'Everything hangs together already. No bridge has to be moved: 0.' : `To tie ${tops.length} groups together takes ${some(tops.length - 1, 'bridge', 'bridges')}. Take ${tops.length === 2 ? 'a spare one' : 'spare ones'} and put ${tops.length === 2 ? 'it' : 'them'} up between the groups. The answer is ${tops.length - 1}.`, { good: tops }, [], after, { good: after.filter((e, i) => e !== bridges[i]) })
        return groups - 1
      },
      code: {
        python: `
def bridges_to_move(n, bridges):
    if len(bridges) < n - 1:                   #@ few
        return -1                              #@ no

    parent = list(range(n))                    #@ begin

    def top(house):
        while parent[house] != house:
            parent[house] = parent[parent[house]]
            house = parent[house]
        return house

    groups = n                                 #@ begin
    for a, b in bridges:
        p, q = top(a), top(b)                  #@ same
        if p != q:                             #@ same
            parent[p] = q                      #@ join
            groups -= 1                        #@ join
    return groups - 1                          #@ end
`,
        js: `
function bridgesToMove(n, bridges) {
  if (bridges.length < n - 1) return -1;       //@ few no

  const parent = Array.from({ length: n }, (_, house) => house);   //@ begin

  function top(house) {
    while (parent[house] !== house) {
      parent[house] = parent[parent[house]];
      house = parent[house];
    }
    return house;
  }

  let groups = n;                              //@ begin
  for (const [a, b] of bridges) {
    const p = top(a), q = top(b);              //@ same
    if (p !== q) {                             //@ same
      parent[p] = q;                           //@ join
      groups--;                                //@ join
    }
  }
  return groups - 1;                           //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int house) {
    while (parent[house] != house) {
      parent[house] = parent[parent[house]];
      house = parent[house];
    }
    return house;
  }

  static int bridgesToMove(int n, int[][] bridges) {
    if (bridges.length < n - 1) return -1;     //@ few no

    parent = new int[n];                       //@ begin
    for (int house = 0; house < n; house++) parent[house] = house;   //@ begin

    int groups = n;                            //@ begin
    for (int[] bridge : bridges) {
      int p = top(bridge[0]), q = top(bridge[1]);   //@ same
      if (p != q) {                            //@ same
        parent[p] = q;                         //@ join
        groups--;                              //@ join
      }
    }
    return groups - 1;                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int top(vector<int>& parent, int house) {
  while (parent[house] != house) {
    parent[house] = parent[parent[house]];
    house = parent[house];
  }
  return house;
}

int bridgesToMove(int n, const vector<vector<int>>& bridges) {
  if ((int)bridges.size() < n - 1) return -1;  //@ few no

  vector<int> parent(n);                       //@ begin
  for (int house = 0; house < n; house++) parent[house] = house;   //@ begin

  int groups = n;                              //@ begin
  for (const auto& bridge : bridges) {
    int p = top(parent, bridge[0]), q = top(parent, bridge[1]);   //@ same
    if (p != q) {                              //@ same
      parent[p] = q;                           //@ join
      groups--;                                //@ join
    }
  }
  return groups - 1;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the houses without any bridge',
      js: `
function bridgesToMove(n, bridges) {
  if (bridges.length < n - 1) return -1;
  const tied = new Set(bridges.flat());
  return n - tied.size;
}
`,
    },
    {
      name: 'Does not see that there are too few bridges',
      js: `
function bridgesToMove(n, bridges) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let groups = n;
  for (const [a, b] of bridges) if (top(a) !== top(b)) { parent[top(a)] = top(b); groups--; }
  return groups - 1;
}
`,
    },
    {
      name: 'Moves every bridge that can be spared',
      js: `
function bridgesToMove(n, bridges) {
  if (bridges.length < n - 1) return -1;
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let spare = 0;
  for (const [a, b] of bridges) if (top(a) !== top(b)) parent[top(a)] = top(b); else spare++;
  return spare;
}
`,
    },
    {
      name: 'Goes over the bridges only once',
      js: `
function bridgesToMove(n, bridges) {
  if (bridges.length < n - 1) return -1;
  const shown = Array.from({ length: n }, (_, i) => i);
  for (const [a, b] of bridges) shown[a] = shown[b] = Math.min(shown[a], shown[b]);
  return shown.filter((x, i) => x === i).length - 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at houses without a bridge', text: 'Two houses with a bridge between them are cut off just as well, if no bridge leads on from there. Count groups, not lonely houses.', wrong: 'Counts only the houses without any bridge', shows: { n: 4, bridges: [[0, 1], [0, 1], [2, 3]] } },
    { title: 'Forgetting that the bridges may be too few', text: 'Even in the best case each bridge ties only one more house to the rest. With fewer than `n - 1` bridges no moving helps, and the answer is -1.', wrong: 'Does not see that there are too few bridges', shows: { n: 3, bridges: [[0, 1]] } },
    { title: 'Counting the bridges that can be spared', text: 'Their number says how many you could move, not how many you have to. It is never smaller than the answer, but often larger.', wrong: 'Moves every bridge that can be spared', shows: { n: 3, bridges: [[0, 1], [1, 2], [0, 2]] } },
    { title: 'Stopping after one round', text: 'When the numbers are passed on in the order of the list, a small number may come too late for a bridge that was looked at before. Repeat until a whole round changes nothing.', wrong: 'Goes over the bridges only once', shows: { n: 3, bridges: [[1, 2], [2, 0]] } },
    { title: 'Building the new network', text: 'The answer is a number. You need not decide which bridge goes where, and trying it out costs far more time than counting the groups.' },
  ],
  questions: [
    { q: 'Why do n points need at least n - 1 links?', a: 'Without a link there are n groups. A link can turn two groups into one, so it lowers their number by 1 at most. To get from n down to 1 it takes n - 1 of them.' },
    { q: 'Why are there always enough links to spare?', a: 'Take g groups. Exactly n - g links did the work of joining, the others lie inside a group. With at least n - 1 links in all, no less than g - 1 are left over, and g - 1 is the number of gaps to close.' },
    { q: 'What is a spanning tree?', a: 'A choice of links that just connects all points: n - 1 of them, without a circle. The links that join two groups in the second solution, which is called union-find, form one, for each group of the network.' },
    { q: 'Can I count the groups with a search instead?', a: 'Yes. Start at any house, mark all that can be reached, and start again at a house without a mark. The number of starts is the number of groups. It takes O(n + m) and a list of neighbours for each house.' },
  ],
  related: ['count-connected-groups', 'are-two-points-in-one-group', 'is-there-a-circle-of-links', 'cheapest-network-that-connects-all'],
}
