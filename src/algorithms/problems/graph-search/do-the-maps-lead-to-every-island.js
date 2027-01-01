const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[3, 5], [4], [1], [2, 0], [], [3]]
const spots = (maps) => (String(maps) === String(FIRST) ? { pos: [[0, 0.5], [3, 0.5], [2, 0], [1, 0], [3, 1.3], [1, 1.1]] } : {})
const sea = (maps, tone = {}, lit = {}) => ({ nodes: range(0, maps.length), edges: maps.flatMap((goals, x) => [...new Set(goals)].filter((y) => y !== x).map((y) => [x, y])), ...spots(maps), tone, paths: lit })
const total = (maps) => maps.reduce((sum, goals) => sum + goals.length, 0)
// A chain 0, n-1, n-2, … 1, and more maps that lead nowhere new
const backwards = (n, more) => range(0, n).map((x) => [...(x === 1 ? [] : [x ? x - 1 : n - 1]), ...Array(more).fill(x)])

export default {
  rank: 15002,
  title: 'Do the maps lead to every island',
  known: ['depth-first search', 'reachability'],
  also: ['keys and rooms', 'can all rooms be visited', 'reach every node from node zero'],
  level: 'easy',
  parts: { 'graph-search': 'bfs-and-dfs' },
  tags: ['depth-first search', 'graph', 'stack'],
  topics: ['graph-traversal', 'stacks', 'graphs'],
  about: 'Each island hides a chest with maps, and a map shows the way to another island. Can a sailor get to all of them?',

  task: [
    'A group of islands is numbered from 0 to `n - 1`. On each of them stands a chest with maps: `maps[i]` lists the islands to which the maps on island `i` show the way. A chest can also be empty.',
    'A sailor begins on island 0. She can sail to an island only if she has found a map to it. She keeps all maps and can use them from anywhere, as often as she likes.',
    'Return `true` if she can get to every island, else `false`.',
  ],
  call: {
    name: 'leadsEverywhere',
    takes: { maps: { type: 'int[][]', label: 'Maps on each island', min: 0, max: 99999, least: 1, upTo: 100000, most: 7 } },
    gives: 'bool',
    valid({ maps }) {
      const far = maps.flat().find((x) => x >= maps.length)
      if (far !== undefined) return `There is no island ${far}. With ${maps.length} chests the last island is ${maps.length - 1}.`
      if (total(maps) > 200000) return 'There may be 200,000 maps at most.'
    },
  },
  examples: [
    { in: { maps: FIRST }, out: true, why: 'The first chest has maps to 3 and 5. On island 3 lies one to 2, there one to 1, and there one to 4.' },
    { in: { maps: [[2], [3, 2], [0], [1]] }, out: false, why: 'The maps to 1 and 3 lie on 3 and 1. To find one of them she would have to be there already.' },
    { in: { maps: [[1, 1], [0], [0, 1]] }, out: false, why: 'From island 2 she could sail to both others, but nowhere is there a map to island 2.' },
  ],
  limits: [
    { is: '1 to 100,000 islands', so: 'Sailing round all islands again for each new map would be up to 10 billion looks.' },
    { is: '0 to 200,000 maps in all', met: ({ maps }) => total(maps) === 200000, so: 'One look at each map is enough, and that is quick.' },
    { is: 'A map may be there twice, or show the island on which it lies', met: ({ maps }) => maps.some((goals, x) => goals.includes(x) || new Set(goals).size < goals.length) },
  ],
  hints: [
    'Which chests can she open at the beginning? And what changes when she has opened one?',
    'Keep two things apart: the islands she has a map to, and the chests she has already opened. Does it matter in which order she opens them?',
    'Put each island on a pile when its first map turns up. Then no chest is opened twice. What do you compare in the end?',
  ],
  asks: {
    views: { sea: { type: 'graph', directed: true, label: 'an arrow: a map to that island' } },
    *steps({ maps }) {
      yield { say: 'Six islands. The sailor is on island 0, where she finds maps to 3 and 5.', sea: sea(maps, { now: [0], pair: [3, 5] }, { pair: [[0, 3], [0, 5]] }) }
      yield { say: 'On island 3 lies a map to 2. Its other map shows the way back to 0, where she has been.', sea: sea(maps, { kept: [0], now: [3], pair: [2, 5] }, { pair: [[3, 2]], gone: [[3, 0]] }) }
      yield { say: 'A map works one way only: the one to 4 lies on island 1. Without getting to 1 she never finds it.', sea: sea(maps, { kept: [0], now: [1], bad: [4] }, { bad: [[1, 4]] }) }
      yield { say: 'By 3 and 2 she gets to 1, and from there to 4. She sees every island, so the answer is true.', sea: sea(maps, { good: range(0, 6) }, { good: [[0, 3], [0, 5], [3, 2], [2, 1], [1, 4]] }) }
    },
  },
  hidden: [
    { name: 'A single island', in: { maps: [[]] }, breaks: 'Looking for a map to every island. Nothing leads to island 0, but she is there from the beginning.' },
    { name: 'Two islands, no maps', in: { maps: [[], []] }, breaks: 'Returning true as soon as no chest is left to open. Island 1 was never reached.' },
    { name: 'From one to the next', in: { maps: [[1], [2], []] }, breaks: 'Opening only the first chest. The map to island 2 lies on island 1.', catches: ['Opens only the first chest'] },
    { name: 'From the last to the first', in: { maps: [[3], [], [1], [2]] }, breaks: 'Going through the islands once, from 0 to 3. When island 3 is opened, island 2 has been passed already.', catches: ['Goes through the islands only once'] },
    { name: 'The map lies on its own island', in: { maps: [[0], [1]] }, breaks: 'Asking only whether there is a map to each island. The one to island 1 lies on island 1.', catches: ['Asks only whether every island has a map'] },
    { name: 'The wrong way round', in: { maps: [[], [0]] }, breaks: 'Using a map in both directions. It leads from 1 to 0, and that does not help somebody on 0.', catches: ['Uses each map in both directions'] },
    { name: 'The same map three times', in: { maps: [[1, 1, 1], [], []] }, breaks: 'Counting maps instead of islands. Three maps were found, but all of them lead to island 1.', catches: ['Counts maps instead of islands'] },
    { name: 'Two pairs', in: { maps: [[1], [0], [3], [2]] }, breaks: 'Counting the maps to each island. All four have exactly one, and still 2 and 3 are out of reach.', catches: ['Asks only whether every island has a map'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all islands once from first to last. With maps in every direction that finds only a part of them.', catches: ['Goes through the islands only once'] },
    { name: 'Largest size, from the last to the first', size: 100000, make: (r, n) => ({ maps: backwards(n, 1) }), want: () => true, breaks: 'Going round all islands again for each new one, which makes 100,000 rounds. Calling a function for each next island goes 100,000 deep.', catches: ['round-after-round', 'Goes through the islands only once'] },
    { name: 'Largest size, one map is missing', size: 100000, make: (r, n, last = r.int(1, n - 1)) => ({ maps: range(0, n).map((x) => (x === last ? [0, 0] : [2 * x + 1, 2 * x + 2].map((y) => (y === last || y >= n ? 0 : y)))) }), want: () => false, breaks: 'Using maps in both directions. The island without a map to it has two maps to island 0 itself.', catches: ['Uses each map in both directions'] },
    { name: 'Largest size, all maps in one chest', size: 100000, make: (r, n) => ({ maps: [r.shuffle([...range(1, n), ...range(1, n), 0, 0]), ...range(1, n).map(() => [])] }), want: () => true, breaks: 'Putting an island on the pile for each of its maps. It works, but any search in the pile takes far too long here.' },
    { name: 'Largest size, pairs of islands', size: 100000, make: (r, n) => ({ maps: range(0, n).map((x) => (x === n - 1 && n % 2 ? [0, 0] : [x ^ 1, x ^ 1])) }), want: () => false, breaks: 'Asking whether each island has a map to it. All have two, but from island 0 only island 1 can be reached.', catches: ['Asks only whether every island has a map'] },
  ],
  random(r, n = r.int(1, 7)) {
    const name = [0, ...r.shuffle(range(1, n))], maps = range(0, n).map(() => []), open = r.chance(0.45)
    for (let i = 1; i < n; i++) maps[name[r.int(0, i - 1)]].push(name[i])
    for (let k = r.int(0, n); k > 0; k--) maps[r.int(0, n - 1)].push(r.int(0, n - 1))
    if (open && n > 1) { const x = r.int(1, n - 1); for (const goals of maps) for (let i = goals.length - 1; i >= 0; i--) if (goals[i] === x) goals.splice(i, 1); if (r.chance(0.6)) maps[x].push(r.int(0, n - 1)) }
    return { maps: maps.map((goals) => r.shuffle(goals)) }
  },
  worst: (n) => ({ maps: backwards(n, 1) }),

  approaches: [
    {
      id: 'round-after-round',
      name: 'Go round until nothing new turns up',
      time: 'O(n² + m)', space: 'O(n)',
      cost: 'Each round looks at all n islands, and in the worst case it finds only one new one. Then there are n rounds: for 100,000 islands 10 billion looks.',
      idea: [
        'Keep a tick for every island she has a map to. At first only island 0 has one.',
        'Go through all islands from 0 to the last. If an island has a tick and its chest is still shut, open it and tick all islands on its maps.',
        'A chest opened late may give a map to an island that was passed already. So go round again, until a whole round opens no chest. Then count the ticks.',
      ],
      right: 'An island gets a tick only when a map to it lies in an opened chest, so every ticked island can really be reached. When a round opens nothing, all ticked islands are open and all their maps lead to ticked islands. From there no way leads to an island without a tick.',
      use: 'For a few islands by hand. For many, a pile saves the search for the next shut chest.',
      views: { sea: { type: 'graph', directed: true, label: 'violet: opened · blue: map found' } },
      *steps({ maps }) {
        const n = maps.length, ticked = new Set([0]), open = new Set()
        const draw = (at, say, vars, now = [], lit = []) => ({ at, say, vars, sea: sea(maps, { kept: [...open].filter((x) => !now.includes(x)), now, pair: [...ticked].filter((x) => !open.has(x) && !now.includes(x)) }, { now: lit }) })
        yield draw('begin', 'Island 0 gets a tick, as she is there. All chests are shut.', { ticked: 1 })
        for (let round = 1; ; round++) {
          const before = open.size
          for (let x = 0; x < n; x++) {
            if (!ticked.has(x) || open.has(x)) continue
            open.add(x)
            const fresh = [...new Set(maps[x])].filter((y) => !ticked.has(y)), first = open.size === before + 1
            fresh.forEach((y) => ticked.add(y))
            yield draw([...(first ? ['round'] : []), 'open', ...(fresh.length ? ['tick'] : [])], `Round ${round}: open the chest on ${x}. ${fresh.length ? `${fresh.length > 1 ? 'Maps' : 'A map'} to ${list(fresh)}${fresh.some((y) => y < x) ? `, but this round has passed ${list(fresh.filter((y) => y < x))} already.` : '.'}` : maps[x].length ? 'It has no map to a new island.' : 'It is empty.'}`, { ticked: ticked.size }, [x], fresh.map((y) => [x, y]))
          }
          if (open.size === before) break
        }
        const all = ticked.size === n
        yield draw(['round', 'end'], `A round without a new chest. ${ticked.size} of ${n} islands have a tick, so the answer is ${all}.`, { ticked: ticked.size })
        return all
      },
      code: {
        python: `
def leads_everywhere(maps):
    n = len(maps)
    ticked, opened = [False] * n, [False] * n
    ticked[0], more = True, True                 #@ begin
    while more:
        more = False                             #@ round
        for island in range(n):
            if not ticked[island] or opened[island]:
                continue
            opened[island] = more = True         #@ open
            for goal in maps[island]:
                ticked[goal] = True              #@ tick
    return all(ticked)                           #@ end
`,
        js: `
function leadsEverywhere(maps) {
  const n = maps.length;
  const ticked = Array(n).fill(false), opened = Array(n).fill(false);
  ticked[0] = true;                              //@ begin
  let more = true;                               //@ begin
  while (more) {
    more = false;                                //@ round
    for (let island = 0; island < n; island++) {
      if (!ticked[island] || opened[island]) continue;
      opened[island] = more = true;              //@ open
      for (const goal of maps[island]) ticked[goal] = true;    //@ tick
    }
  }
  return ticked.every((tick) => tick);           //@ end
}
`,
        java: `
class Solution {
  static boolean leadsEverywhere(int[][] maps) {
    int n = maps.length;
    boolean[] ticked = new boolean[n], opened = new boolean[n];
    ticked[0] = true;                            //@ begin
    boolean more = true;                         //@ begin
    while (more) {
      more = false;                              //@ round
      for (int island = 0; island < n; island++) {
        if (!ticked[island] || opened[island]) continue;
        opened[island] = more = true;            //@ open
        for (int goal : maps[island]) ticked[goal] = true;    //@ tick
      }
    }
    boolean all = true;
    for (boolean tick : ticked) all &= tick;     //@ end
    return all;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool leadsEverywhere(const vector<vector<int>>& maps) {
  const int n = maps.size();
  vector<bool> ticked(n, false), opened(n, false);
  ticked[0] = true;                              //@ begin
  bool more = true;                              //@ begin
  while (more) {
    more = false;                                //@ round
    for (int island = 0; island < n; island++) {
      if (!ticked[island] || opened[island]) continue;
      opened[island] = more = true;              //@ open
      for (int goal : maps[island]) ticked[goal] = true;    //@ tick
    }
  }
  bool all = true;
  for (bool tick : ticked) all = all && tick;    //@ end
  return all;                                    //@ end
}
`,
      },
    },
    {
      id: 'pile-of-islands',
      name: 'A pile of islands still to visit',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each island goes onto the pile once at most, and each of the m maps is looked at once. That is about 300,000 looks at the largest size.',
      idea: [
        'She need not search for the next chest. Whenever a map to a **new** island turns up, put this island on a pile. The pile then holds exactly the islands she can sail to and has not visited yet.',
        'Take the top one, open its chest, and put its new islands on the pile. Go on until the pile is empty.',
        'Count the islands as they go onto the pile. If the number is n in the end, she gets everywhere.',
      ],
      right: 'Only islands with a map that she has found go onto the pile, so she can sail to all of them. And none is missed: on a way from island 0 to some island, each one leads to the next by a map, and as soon as one of them is opened, the next one is counted. The order does not matter, as she keeps every map.',
      use: 'Whenever the question is what can be reached from one point. With a queue for the pile it also gives the fewest steps.',
      views: { sea: { type: 'graph', directed: true, label: 'violet: visited · blue: on the pile' }, pile: { type: 'stack', label: 'pile' } },
      *steps({ maps }) {
        const n = maps.length, reached = new Set([0]), pile = [0], visited = new Set()
        const draw = (at, say, vars, now = [], lit = [], good = false) => ({ at, say, vars, sea: sea(maps, good ? { good: [...visited] } : { kept: [...visited].filter((x) => !now.includes(x)), now, pair: [...pile] }, { now: lit }), pile: { cells: [...pile] } })
        yield draw('begin', 'She is on island 0, so this one is counted and lies on the pile.', { count: 1 })
        while (pile.length) {
          const x = pile.pop(), fresh = [], old = new Set()
          for (const y of maps[x]) if (reached.has(y)) old.add(y); else { reached.add(y); pile.push(y); fresh.push(y) }
          visited.add(x)
          const skip = [...old].filter((y) => !fresh.includes(y))
          yield draw(['take', ...(fresh.length ? ['new'] : [])], `Island ${x}: ${!maps[x].length ? 'the chest is empty.' : fresh.length ? `${fresh.length > 1 ? 'maps' : 'a map'} to ${list(fresh)}, onto the pile.${skip.length ? ` ${list(skip)} ${skip.length > 1 ? 'are' : 'is'} counted already.` : ''}` : `only ${list(skip)}, and ${skip.length > 1 ? 'these are' : 'this one is'} counted already.`}`, { count: reached.size }, [x], fresh.map((y) => [x, y]))
        }
        const all = reached.size === n
        yield draw('end', `The pile is empty. ${reached.size} of ${n} islands were counted, so the answer is ${all}.`, { count: reached.size }, [], [], true)
        return all
      },
      code: {
        python: `
def leads_everywhere(maps):
    reached = [False] * len(maps)
    reached[0] = True                            #@ begin
    pile, count = [0], 1                         #@ begin
    while pile:
        island = pile.pop()                      #@ take
        for goal in maps[island]:
            if not reached[goal]:
                reached[goal] = True             #@ new
                pile.append(goal)                #@ new
                count += 1                       #@ new
    return count == len(maps)                    #@ end
`,
        js: `
function leadsEverywhere(maps) {
  const reached = Array(maps.length).fill(false);
  reached[0] = true;                             //@ begin
  const pile = [0];                              //@ begin
  let count = 1;                                 //@ begin
  while (pile.length > 0) {
    const island = pile.pop();                   //@ take
    for (const goal of maps[island]) {
      if (reached[goal]) continue;
      reached[goal] = true;                      //@ new
      pile.push(goal);                           //@ new
      count++;                                   //@ new
    }
  }
  return count === maps.length;                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean leadsEverywhere(int[][] maps) {
    boolean[] reached = new boolean[maps.length];
    reached[0] = true;                           //@ begin
    Deque<Integer> pile = new ArrayDeque<>(List.of(0));    //@ begin
    int count = 1;                               //@ begin
    while (!pile.isEmpty()) {
      int island = pile.pop();                   //@ take
      for (int goal : maps[island]) {
        if (reached[goal]) continue;
        reached[goal] = true;                    //@ new
        pile.push(goal);                         //@ new
        count++;                                 //@ new
      }
    }
    return count == maps.length;                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool leadsEverywhere(const vector<vector<int>>& maps) {
  vector<bool> reached(maps.size(), false);
  reached[0] = true;                             //@ begin
  vector<int> pile = {0};                        //@ begin
  int count = 1;                                 //@ begin
  while (!pile.empty()) {
    const int island = pile.back();              //@ take
    pile.pop_back();                             //@ take
    for (int goal : maps[island]) {
      if (reached[goal]) continue;
      reached[goal] = true;                      //@ new
      pile.push_back(goal);                      //@ new
      count++;                                   //@ new
    }
  }
  return count == (int)maps.size();              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the islands only once',
      js: `
function leadsEverywhere(maps) {
  const ticked = Array(maps.length).fill(false);
  ticked[0] = true;
  for (let island = 0; island < maps.length; island++) {
    if (ticked[island]) for (const goal of maps[island]) ticked[goal] = true;
  }
  return ticked.every((tick) => tick);
}
`,
    },
    {
      name: 'Asks only whether every island has a map',
      js: `
function leadsEverywhere(maps) {
  const shown = new Set([0]);
  for (const goals of maps) for (const goal of goals) shown.add(goal);
  return shown.size === maps.length;
}
`,
    },
    {
      name: 'Uses each map in both directions',
      js: `
function leadsEverywhere(maps) {
  const near = maps.map((goals) => [...goals]), reached = new Set([0]);
  maps.forEach((goals, island) => goals.forEach((goal) => near[goal].push(island)));
  for (const island of reached) for (const goal of near[island]) reached.add(goal);
  return reached.size === maps.length;
}
`,
    },
    {
      name: 'Counts maps instead of islands',
      js: `
function leadsEverywhere(maps) {
  const reached = new Set([0]);
  let found = 1;
  for (const island of reached) for (const goal of maps[island]) { reached.add(goal); if (goal !== 0) found++; }
  return found >= maps.length;
}
`,
    },
    {
      name: 'Opens only the first chest',
      js: `
function leadsEverywhere(maps) {
  return new Set([0, ...maps[0]]).size === maps.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'One round through the list', text: 'Going from island 0 to the last one finds a map to an earlier island too late. The order of the numbers has nothing to do with the order in which she gets there.', wrong: 'Goes through the islands only once', shows: { maps: [[2], [3], [1], []] } },
    { title: 'A map somewhere is not enough', text: 'Two islands can hold the maps to each other. Then each has a map to it, but nobody from outside ever finds one. What counts is where the map lies.', wrong: 'Asks only whether every island has a map', shows: { maps: [[], [2], [1]] } },
    { title: 'Marking an island too late', text: 'If an island is marked only when it is visited, it lies on the pile once for each of its maps, and then it is counted twice. Mark it when it goes onto the pile.', wrong: 'Counts maps instead of islands', shows: { maps: [[1, 1], [], []] } },
    { title: 'Calling the function for every island', text: 'The short version with a function that calls itself goes one call deeper with each island of a chain. Python stops after about 1,000, the others somewhat later. A pile of your own has no such limit.' },
  ],
  questions: [
    { q: 'Does it matter whether I use a pile or a queue?', a: 'Not for this answer. With a pile she always follows the newest map, with a queue the oldest one. Both open every chest that can be opened.' },
    { q: 'How do I find the fewest maps that have to be added?', a: 'Join islands that lead to each other into groups. Every group without an arrow from another group needs one new map, apart from the group of island 0.' },
    { q: 'What if she may begin on any island?', a: 'Walk from each island that is not reached yet. Only the last one you had to begin from can lead everywhere, so test this one once more from the start.' },
    { q: 'Why is there no map to island 0 needed?', a: 'She is there already, and her search begins with this chest. A map to island 0 only brings her back to an open one.' },
  ],
  related: ['is-there-a-way-between-two-points', 'who-can-reach-whom', 'walk-a-graph-to-the-end-first', 'fewest-arrows-until-all-are-connected'],
}
