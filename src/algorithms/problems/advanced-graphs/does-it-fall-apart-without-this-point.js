const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const many = (k, one, more) => `${k} ${k === 1 ? one : more}`
// The forest of sample 1: the closed platform in the middle
const SPOTS = { '7;3,0;2,4;0,5;5,3;1,3;4,1;3,6': [[0, 0], [2.7, 0], [2.7, 2], [1.4, 1], [3.9, 1], [0, 2], [1.4, 2.2]] }
const forest = (platforms, bridges, closed) => {
  const pos = SPOTS[[platforms, ...bridges].join(';')], open = bridges.filter(([a, b]) => a !== closed && b !== closed)
  return (tone = {}, paths = {}, notes) => ({ nodes: upTo(platforms), edges: bridges, ...(pos ? { pos } : {}), tone: { ...tone, gone: [closed] }, paths: { gone: bridges.filter((b) => !open.includes(b)), ...paths }, ...(notes ? { notes } : {}) })
}
const FOREST = { type: 'graph', label: 'platforms and bridges, grey: closed' }
/** The groups of the open platforms, each in order. */
function groupsOf(platforms, bridges, closed) {
  const rest = new Set(upTo(platforms).filter((x) => x !== closed)), groups = []
  for (const x of rest) {
    const group = new Set([x])
    for (const y of group) for (const [a, b] of bridges) { const z = a === y ? b : b === y ? a : closed; if (rest.has(z)) group.add(z) }
    for (const y of group) rest.delete(y)
    groups.push([...group].sort((a, b) => a - b))
  }
  return groups
}

export default {
  rank: 17010,
  title: 'Does it fall apart without this point',
  known: ['checking a cut vertex'],
  also: ['remove one vertex and count the components', 'is this node an articulation point', 'connected components without a node'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'bridges', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'An owl breeds on a platform of a climbing forest, so it stays closed for weeks. Into how many groups do the other platforms fall?',

  task: [
    'In a climbing forest, platforms high up in the trees are joined by rope bridges. There are `platforms` platforms, numbered from 0 to `platforms - 1`, and an entry `[a, b]` of `bridges` is a bridge between `a` and `b`. Everybody may cross it in both directions. Two platforms can have more than one bridge between them.',
    'An owl breeds on the platform `closed`. Nobody may step on it, so its bridges are of no use either.',
    'Two of the other platforms are in the same group if you can climb from one to the other. Return **how many groups** there are without the closed one. If there is no other platform, that is 0.',
  ],
  call: {
    name: 'groupsWithout',
    takes: {
      platforms: { type: 'int', label: 'Platforms', min: 1, max: 100000, most: 8 },
      bridges: { type: 'int[][]', label: 'Bridges', min: 0, max: 99999, least: 0, upTo: 200000, most: 10 },
      closed: { type: 'int', label: 'The closed one', min: 0, max: 99999 },
    },
    gives: 'int',
    valid({ platforms, bridges, closed }) {
      if (closed >= platforms) return `There is no platform ${closed}. The last one is ${platforms - 1}.`
      if (bridges.some((b) => b.length !== 2)) return 'Each bridge needs two platforms, such as [0, 3].'
      for (const [a, b] of bridges) {
        if (a >= platforms || b >= platforms) return `There is no platform ${Math.max(a, b)}. The last one is ${platforms - 1}.`
        if (a === b) return 'A bridge has to join two different platforms.'
      }
    },
  },
  examples: [
    { in: { platforms: 7, bridges: [[3, 0], [2, 4], [0, 5], [5, 3], [1, 3], [4, 1], [3, 6]], closed: 3 }, out: 3, why: 'The groups are 0 and 5, then 1, 2 and 4, and 6 by itself. Platform 3 has four bridges, but 0 and 5 still hang together without it.' },
    { in: { platforms: 5, bridges: [[2, 0], [0, 4], [4, 1], [1, 3], [3, 2]], closed: 4 }, out: 1, why: 'The bridges make a ring. Without 4 it becomes a line from 0 over 2 and 3 to 1, and nobody is cut off.' },
    { in: { platforms: 6, bridges: [[1, 5], [5, 3], [0, 2]], closed: 5 }, out: 4, why: '1 and 3 are now alone. 0 and 2 never had a way to the owl, and no bridge leads to 4. They count all the same.' },
  ],
  limits: [
    { is: '1 to 100,000 platforms', so: 'They can hang in one long line. A walk that calls itself from platform to platform would then be 100,000 calls deep.' },
    { is: '0 to 200,000 bridges', so: 'You can look at each of them a few times, but not once for every platform.' },
  ],
  hints: [
    'Forget the owl for a moment. How would you count the groups of a forest in which everything is open?',
    'Stand on any platform you have not seen yet and walk to all you can reach from it. That is one whole group. How often do you have to begin anew?',
    'The closed platform must neither be entered nor be a beginning. Which mark that you keep anyway does both at once?',
  ],
  asks: {
    views: { forest: FOREST },
    *steps({ platforms, bridges, closed }) {
      const draw = (tone, paths) => ({ ...forest(platforms, bridges, closed)(tone, paths) }), groups = groupsOf(platforms, bridges, closed)
      yield { say: 'Seven platforms and seven bridges. As long as all are open, you can climb from each to every other one.', forest: { ...draw(), tone: {}, paths: {} } }
      yield { say: `The owl breeds on ${closed}. Its four bridges lead to nobody now.`, forest: draw() }
      yield { say: '0 and 5 both hung on the closed one, but they also have a bridge of their own. They are one group, not two.', forest: draw({ good: groups[0] }, { good: [[0, 5]] }) }
      yield { say: '1, 2 and 4 are the second group, and 6 is the third one all by itself. The answer is 3.', forest: draw({ good: groups[0], pair: groups[1], now: groups[2] }, { good: [[0, 5]], pair: [[4, 1], [2, 4]] }) }
    },
  },
  hidden: [
    { name: 'Only the owl', in: { platforms: 1, bridges: [], closed: 0 }, breaks: 'Answering at least 1. There is no open platform at all, so there is no group either.', catches: ['Does not enter it, but begins there'] },
    { name: 'Two platforms', in: { platforms: 2, bridges: [[1, 0]], closed: 1 }, breaks: 'Counting the closed platform as a group of its own. Only platform 0 is left.', catches: ['Does not enter it, but begins there'] },
    { name: 'The owl has number 0', in: { platforms: 6, bridges: [[0, 4], [2, 0], [4, 1], [0, 3], [5, 3]], closed: 0 }, breaks: 'Beginning the walk at platform 0 without a look. It is the closed one, and from it you get everywhere.', catches: ['Does not enter it, but begins there', 'Climbs over the closed platform'] },
    { name: 'Two ways round', in: { platforms: 6, bridges: [[1, 2], [2, 5], [5, 0], [0, 4], [4, 1], [3, 1], [3, 0]], closed: 1 }, breaks: 'Counting the bridges of the closed platform. It has three, but the others all hang together without it.', catches: ['Counts its bridges as groups'] },
    { name: 'Three bridges side by side', in: { platforms: 4, bridges: [[2, 1], [1, 2], [0, 3], [2, 1]], closed: 2 }, breaks: 'Counting bridges and not groups. All three bridges of the owl lead to the same platform.', catches: ['Counts its bridges as groups', 'Counts only groups next to the closed one'] },
    { name: 'In pieces before', in: { platforms: 8, bridges: [[6, 2], [2, 7], [0, 1], [1, 4], [5, 3]], closed: 2 }, breaks: 'Beginning only at the neighbours of the closed platform. Two of the four groups never had a way to it.', catches: ['Counts only groups next to the closed one'] },
    { name: 'The middle of a star', in: { platforms: 5, bridges: [[0, 2], [2, 1], [3, 2], [2, 4]], closed: 2 }, breaks: 'Counting only platforms that stand in an open bridge. None is left here, and yet there are four groups.', catches: ['Forgets platforms without a bridge', 'Climbs over the closed platform'] },
    { name: 'Two bridges that meet', in: { platforms: 4, bridges: [[0, 2], [1, 2], [3, 1]], closed: 3 }, breaks: 'Writing a bridge down at one of its ends only. From 0 you get to 2, but then you find no bridge on to 1.', catches: ['Uses a bridge in one direction only'] },
    { name: 'The owl sits alone', in: { platforms: 5, bridges: [[4, 0], [1, 3]], closed: 2 }, breaks: 'Code that takes a bridge at the closed platform for granted. It has none, and the others are in two groups as before.', catches: ['Counts its bridges as groups', 'Counts only groups next to the closed one'] },
    { name: 'The 0 has far to go', in: { platforms: 6, bridges: [[1, 2], [2, 3], [3, 4], [4, 0], [5, 0]], closed: 5 }, breaks: 'Letting smaller numbers spread for a fixed number of rounds. The 0 gets one platform further in each, and until it has passed them all there seem to be two groups.', catches: ['Goes over the bridges only once'] },
    { name: 'Largest size, one long line', size: 100000, make: (r, n) => fallingLine(n), want: () => 2, breaks: 'Going over all bridges until nothing changes any more. In this order the 0 gets only one platform further in each round.', catches: ['let-numbers-spread', 'Climbs over the closed platform', 'Goes over the bridges only once'] },
    { name: 'Largest size, one large star', size: 100000, make: (r, n) => ({ platforms: n, bridges: r.shuffle(upTo(n - 1).map((i) => [i + 1, 0])), closed: 0 }), want: ({ platforms }) => platforms - 1, breaks: 'Forgetting platforms without an open bridge. The closed one held all others together, and now each of them is alone.', catches: ['Forgets platforms without a bridge', 'Climbs over the closed platform'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ platforms: n, bridges: r.list(2 * n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }), closed: r.int(0, n - 1) }), breaks: 'Beginning only at the neighbours of the closed platform. Hundreds of others have no bridge at all.', catches: ['Counts only groups next to the closed one', 'Forgets platforms without a bridge'] },
  ],
  random(r, n) {
    const platforms = n ?? r.int(1, 7), count = platforms > 1 ? r.int(0, n ? 2 * n : 8) : 0
    return { platforms, bridges: r.list(count, () => { const a = r.int(0, platforms - 1); return [a, (a + r.int(1, platforms - 1)) % platforms] }), closed: r.int(0, platforms - 1) }
  },
  worst: fallingLine,

  approaches: [
    {
      id: 'let-numbers-spread',
      name: 'Let the smaller number spread',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'One round reads all m bridges, and a number may move only one platform further in it. With the owl in the middle of a line of 100,000 platforms it can take 50,000 rounds, and that makes 5 billion looks.',
      idea: [
        'Each platform gets a label, at first its own number. Then go through the bridges. If the labels at the two ends differ, both take the smaller one. Bridges of the closed platform are left out.',
        'Repeat this until a whole round changes nothing. Now everybody in a group carries the same label, the smallest number in it. So count the platforms that still have their own number.',
      ],
      right: 'A label only ever moves over an open bridge, so it never leaves its group. And as long as a group has two different labels, there is a bridge in it with different ends, so the round goes on. At the end each group has one label, and its owner is the one platform that kept it.',
      use: 'When there are few platforms and you do not want to build lists of neighbours.',
      views: { forest: { type: 'graph', label: 'small: the label of each platform' } },
      *steps({ platforms, bridges, closed }) {
        const draw = forest(platforms, bridges, closed), label = upTo(platforms), notes = () => Object.fromEntries(label.flatMap((l, x) => (x === closed ? [] : [[x, `${l}`]])))
        yield { at: 'begin', say: `Each platform carries its own number as a label. ${closed} is closed and takes no part.`, vars: {}, forest: draw({}, {}, notes()) }
        for (let round = 1; ; round++) {
          const used = [], moved = []
          for (const [a, b] of bridges) {
            if (a === closed || b === closed || label[a] === label[b]) continue
            const small = Math.min(label[a], label[b]), who = label[a] === small ? b : a
            label[a] = label[b] = small
            used.push([a, b])
            moved.push(`${who} gets ${small} from ${who === a ? b : a}`)
          }
          if (!used.length) { yield { at: 'again', say: `Round ${round} over all bridges changes nothing. So everybody in a group has the same label now.`, vars: { round }, forest: draw({}, {}, notes()) }; break }
          yield { at: 'spread', say: `Round ${round}: ${moved.length > 3 ? `${moved.slice(0, 2).join(', ')}, and ${moved.length - 2} more labels change` : list(moved)}.`, vars: { round }, forest: draw({ now: [...new Set(used.flat())] }, { now: used }, notes()) }
        }
        const own = upTo(platforms).filter((x) => x !== closed && label[x] === x)
        yield { at: 'count', say: own.length ? `${list(own)} ${own.length > 1 ? 'have' : 'has'} kept ${own.length > 1 ? 'their' : 'its'} own number, one for each group. Return ${own.length}.` : 'No open platform is there, so there is no group. Return 0.', vars: { groups: own.length }, forest: draw({ good: own }, {}, notes()) }
        return own.length
      },
      code: {
        python: `
def groups_without(platforms, bridges, closed):
    label = list(range(platforms))                #@ begin
    changed = True
    while changed:
        changed = False                           #@ spread again
        for a, b in bridges:
            if a == closed or b == closed or label[a] == label[b]:
                continue
            label[a] = label[b] = min(label[a], label[b])   #@ spread
            changed = True
    groups = 0
    for x in range(platforms):
        if x != closed and label[x] == x:         #@ count
            groups += 1
    return groups                                 #@ count
`,
        js: `
function groupsWithout(platforms, bridges, closed) {
  const label = Array.from({ length: platforms }, (_, x) => x);   //@ begin
  let changed = true;
  while (changed) {
    changed = false;                              //@ spread again
    for (const [a, b] of bridges) {
      if (a === closed || b === closed || label[a] === label[b]) continue;
      label[a] = label[b] = Math.min(label[a], label[b]);   //@ spread
      changed = true;
    }
  }
  let groups = 0;
  for (let x = 0; x < platforms; x++) {
    if (x !== closed && label[x] === x) groups++;   //@ count
  }
  return groups;                                  //@ count
}
`,
        java: `
class Solution {
  static int groupsWithout(int platforms, int[][] bridges, int closed) {
    int[] label = new int[platforms];
    for (int x = 0; x < platforms; x++) label[x] = x;   //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                            //@ spread again
      for (int[] bridge : bridges) {
        int a = bridge[0], b = bridge[1];
        if (a == closed || b == closed || label[a] == label[b]) continue;
        label[a] = label[b] = Math.min(label[a], label[b]);   //@ spread
        changed = true;
      }
    }
    int groups = 0;
    for (int x = 0; x < platforms; x++) {
      if (x != closed && label[x] == x) groups++;   //@ count
    }
    return groups;                                //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int groupsWithout(int platforms, const vector<vector<int>>& bridges, int closed) {
  vector<int> label(platforms);
  for (int x = 0; x < platforms; x++) label[x] = x;   //@ begin
  bool changed = true;
  while (changed) {
    changed = false;                              //@ spread again
    for (const auto& bridge : bridges) {
      int a = bridge[0], b = bridge[1];
      if (a == closed || b == closed || label[a] == label[b]) continue;
      label[a] = label[b] = min(label[a], label[b]);   //@ spread
      changed = true;
    }
  }
  int groups = 0;
  for (int x = 0; x < platforms; x++) {
    if (x != closed && label[x] == x) groups++;   //@ count
  }
  return groups;                                  //@ count
}
`,
      },
    },
    {
      id: 'walk-with-a-mark',
      name: 'Mark the closed one, then walk',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each platform is put on the list `todo` once, and each bridge is looked at from both of its ends. For the largest input that is 400,000 looks.',
      idea: [
        'Write down for each platform which others its bridges lead to. Then keep a mark for every platform you have seen.',
        'Give the closed platform its mark **before** you start. A marked one is never entered and is never a beginning, so the owl is left alone without another question.',
        'Now go through the platforms. Whenever one has no mark, a new group begins: walk from it to everything that can be reached, and mark it all.',
      ],
      right: 'A walk reaches everything that can be climbed to without the closed platform, because it only stops at marks, and the other marks belong to its own group. So each walk marks exactly one whole group, and the number of beginnings is the number of groups.',
      use: 'For one platform, or for a few. If you want to know it for all of them, one walk for each takes too long, and a single walk in depth can answer all at once.',
      views: { forest: { type: 'graph', label: 'green: marked, grey: closed' }, todo: { type: 'stack', label: 'todo' } },
      *steps({ platforms, bridges, closed }) {
        const draw = forest(platforms, bridges, closed), seen = new Set([closed]), walked = [], near = upTo(platforms).map(() => [])
        for (const [a, b] of bridges) { near[a].push(b); near[b].push(a) }
        const good = () => [...seen].filter((x) => x !== closed)
        let groups = 0
        yield { at: 'close', say: `Platform ${closed} gets its mark at once. So no walk will enter it, and none will begin there.`, vars: { groups }, forest: draw(), todo: { cells: [] } }
        for (let start = 0; start < platforms; start++) {
          if (seen.has(start)) continue
          groups++
          seen.add(start)
          const todo = [start]
          yield { at: 'begin', say: `${start} has no mark yet, so group ${groups} begins here.`, vars: { groups, start }, forest: draw({ now: [start], good: good().filter((x) => x !== start) }, { good: [...walked] }), todo: { cells: [...todo] } }
          while (todo.length) {
            const x = todo.pop(), found = []
            for (const y of near[x]) if (!seen.has(y)) { seen.add(y); todo.push(y); found.push(y); walked.push([x, y]) }
            const shut = near[x].includes(closed)
            yield { at: ['visit', ...(found.length ? ['mark'] : [])], say: found.length ? `From ${x} you get to ${list(found)}. Mark ${found.length > 1 ? 'them' : 'it'}.${shut ? ` ${closed} has a mark already and is not entered.` : ''}` : `From ${x} nothing new can be reached${shut ? `: the bridge to ${closed} is closed` : ''}.${todo.length ? '' : ` Group ${groups} is complete.`}`, vars: { groups, start }, forest: draw({ now: [x], pair: found, good: good().filter((y) => y !== x && !found.includes(y)) }, { good: [...walked] }), todo: { cells: [...todo] } }
          }
        }
        yield { at: 'end', say: groups ? `Every platform has a mark. ${groups === 1 ? 'There was one beginning' : `There were ${groups} beginnings`}, so return ${groups}.` : 'No other platform is there, so no walk began. Return 0.', vars: { groups }, forest: draw({ good: good() }, { good: walked }), todo: { cells: [] } }
        return groups
      },
      code: {
        python: `
def groups_without(platforms, bridges, closed):
    near = [[] for _ in range(platforms)]
    for a, b in bridges:
        near[a].append(b)
        near[b].append(a)
    seen = [False] * platforms
    seen[closed] = True                           #@ close
    groups = 0
    for start in range(platforms):
        if seen[start]:
            continue
        groups += 1                               #@ begin
        seen[start] = True
        todo = [start]                            #@ begin
        while todo:
            x = todo.pop()                        #@ visit
            for y in near[x]:
                if not seen[y]:
                    seen[y] = True                #@ mark
                    todo.append(y)                #@ mark
    return groups                                 #@ end
`,
        js: `
function groupsWithout(platforms, bridges, closed) {
  const near = Array.from({ length: platforms }, () => []);
  for (const [a, b] of bridges) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = Array(platforms).fill(false);
  seen[closed] = true;                            //@ close
  let groups = 0;
  for (let start = 0; start < platforms; start++) {
    if (seen[start]) continue;
    groups++;                                     //@ begin
    seen[start] = true;
    const todo = [start];                         //@ begin
    while (todo.length > 0) {
      const x = todo.pop();                       //@ visit
      for (const y of near[x]) {
        if (!seen[y]) {
          seen[y] = true;                         //@ mark
          todo.push(y);                           //@ mark
        }
      }
    }
  }
  return groups;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int groupsWithout(int platforms, int[][] bridges, int closed) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < platforms; x++) near.add(new ArrayList<>());
    for (int[] bridge : bridges) {
      near.get(bridge[0]).add(bridge[1]);
      near.get(bridge[1]).add(bridge[0]);
    }
    boolean[] seen = new boolean[platforms];
    seen[closed] = true;                          //@ close
    int groups = 0;
    for (int start = 0; start < platforms; start++) {
      if (seen[start]) continue;
      groups++;                                   //@ begin
      seen[start] = true;
      Deque<Integer> todo = new ArrayDeque<>();
      todo.push(start);                           //@ begin
      while (!todo.isEmpty()) {
        int x = todo.pop();                       //@ visit
        for (int y : near.get(x)) {
          if (!seen[y]) {
            seen[y] = true;                       //@ mark
            todo.push(y);                         //@ mark
          }
        }
      }
    }
    return groups;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int groupsWithout(int platforms, const vector<vector<int>>& bridges, int closed) {
  vector<vector<int>> near(platforms);
  for (const auto& bridge : bridges) {
    near[bridge[0]].push_back(bridge[1]);
    near[bridge[1]].push_back(bridge[0]);
  }
  vector<bool> seen(platforms, false);
  seen[closed] = true;                            //@ close
  int groups = 0;
  for (int start = 0; start < platforms; start++) {
    if (seen[start]) continue;
    groups++;                                     //@ begin
    seen[start] = true;
    vector<int> todo = {start};                   //@ begin
    while (!todo.empty()) {
      int x = todo.back();                        //@ visit
      todo.pop_back();
      for (int y : near[x]) {
        if (!seen[y]) {
          seen[y] = true;                         //@ mark
          todo.push_back(y);                      //@ mark
        }
      }
    }
  }
  return groups;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts its bridges as groups', js: `
function groupsWithout(platforms, bridges, closed) {
  return bridges.filter(([a, b]) => a === closed || b === closed).length;
}
` },
    { name: 'Climbs over the closed platform', js: walkWith({ close: '', skip: 'seen[start] || start === closed' }) },
    { name: 'Does not enter it, but begins there', js: walkWith({ close: '', enter: '!seen[y] && y !== closed' }) },
    { name: 'Counts only groups next to the closed one', js: walkWith({ starts: 'near[closed]' }) },
    { name: 'Forgets platforms without a bridge', js: walkWith({ skip: 'seen[start] || near[start].every((y) => y === closed)' }) },
    { name: 'Goes over the bridges only once', js: `
function groupsWithout(platforms, bridges, closed) {
  const label = Array.from({ length: platforms }, (_, x) => x);
  for (const [a, b] of bridges) {
    if (a !== closed && b !== closed) label[a] = label[b] = Math.min(label[a], label[b]);
  }
  return label.filter((l, x) => x !== closed && l === x).length;
}
` },
    { name: 'Uses a bridge in one direction only', js: walkWith({ back: '' }) },
  ],
  mistakes: [
    { title: 'Bridges are not groups', text: 'A platform with four bridges looks as if it held four parts together. But two of its neighbours can have another way to each other, and two bridges can lead to the same one. Only a walk shows who still hangs together.', wrong: 'Counts its bridges as groups', shows: { platforms: 3, bridges: [[0, 1], [1, 2], [2, 0]], closed: 1 } },
    { title: 'Left out of the count, but not of the way', text: 'It is not enough to leave the closed platform out of the answer. If a walk may still go through it, everything hangs together as before. Nobody may step on it, not even on the way to somewhere else.', wrong: 'Climbs over the closed platform', shows: { platforms: 3, bridges: [[0, 1], [1, 2]], closed: 1 } },
    { title: 'A walk that begins at the owl', text: 'Checking for the closed one before each step is right, but the loop over all platforms comes past it as well and begins a walk there. A mark set before everything else covers both cases.', wrong: 'Does not enter it, but begins there', shows: { platforms: 4, bridges: [[0, 1], [0, 2], [3, 0]], closed: 0 } },
    { title: 'Stopping before the numbers have settled', text: 'If you let the smaller number spread, one round is rarely enough, and no fixed number of rounds is. How many it takes depends on the order of the bridges. Go on until a whole round has changed nothing.', wrong: 'Goes over the bridges only once', shows: { platforms: 5, bridges: [[1, 2], [2, 3], [0, 3]], closed: 4 } },
    { title: 'Platforms that stand in no bridge', text: 'If you collect the platforms from the open bridges, those without one are missing. Each of them is a group of its own. Go through all numbers from 0 on, not through the list of bridges.', wrong: 'Forgets platforms without a bridge', shows: { platforms: 4, bridges: [[2, 0], [3, 2]], closed: 2 } },
  ],
  questions: [
    { q: 'How do I find all platforms that must never be closed?', a: 'You could ask this question once for each platform, but with 100,000 of them that takes hours. One walk in depth is enough if it remembers for each platform how far up its branch can still get by another way.' },
    { q: 'What is a platform called that holds others together?', a: 'In a network it is a cut vertex or an articulation point. Closing it makes more groups than there were before. In the same way a bridge, or cut edge, is a link that cannot be spared.' },
    { q: 'Can closing a platform make the number of groups smaller?', a: 'Yes, in one case: when the platform had no bridge at all. It was a group by itself, and this group is gone.' },
    { q: 'Would union-find do it too?', a: 'Yes. Begin with one group for each open platform and take one off whenever an open bridge joins two different groups. That is as fast, and you do not need any lists of neighbours.' },
  ],
  related: ['points-that-hold-the-network-together', 'pairs-that-lose-touch-when-a-point-is-closed', 'count-connected-groups', 'links-that-hold-the-network-together'],
}

/** A long line, the owl in its middle: 0 at one end, then the largest number, and from there they fall to 1. The bridges come from the other end, so the 0 moves one platform a round. */
function fallingLine(n) {
  const at = upTo(n).map((i) => (i ? n - i : 0))
  return { platforms: n, bridges: upTo(n - 1).map((i) => [at[n - 2 - i], at[n - 1 - i]]), closed: at[n >> 1] }
}
// The quick way with one thing changed, for the answers that are wrong
function walkWith({ close = 'seen[closed] = true;', starts = 'near.keys()', skip = 'seen[start]', enter = '!seen[y]', back = 'near[b].push(a);' }) {
  return `
function groupsWithout(platforms, bridges, closed) {
  const near = Array.from({ length: platforms }, () => []);
  for (const [a, b] of bridges) {
    near[a].push(b);
    ${back}
  }
  const seen = Array(platforms).fill(false);
  ${close}
  let groups = 0;
  for (const start of ${starts}) {
    if (${skip}) continue;
    groups++;
    seen[start] = true;
    const todo = [start];
    while (todo.length > 0) {
      const x = todo.pop();
      for (const y of near[x]) {
        if (${enter}) {
          seen[y] = true;
          todo.push(y);
        }
      }
    }
  }
  return groups;
}
`
}
