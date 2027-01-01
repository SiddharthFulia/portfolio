const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const islands = (k) => (k === 1 ? '1 island' : `${k} islands`)
// The islands of the first sample, laid out so that no ferry line crosses an island
const SPOTS = { '[[0,3],[5,6],[2,5],[3,1],[6,2],[1,5],[7,4]]': [[0, 0], [1.5, 1], [3.2, 1.9], [1.5, 0], [0.7, 2], [2.4, 1], [3.2, 0.2], [0, 1.2]] }
const spotsOf = (ferries) => SPOTS[JSON.stringify(ferries)]
// Everybody who can be reached from one island
function groupOf(start, lines) {
  const seen = [start]
  for (const x of seen) for (const [a, b] of lines) {
    if (a === x && !seen.includes(b)) seen.push(b)
    if (b === x && !seen.includes(a)) seen.push(a)
  }
  return seen.sort((x, y) => x - y)
}

export default {
  rank: 306,
  title: 'The largest group after each new link',
  known: ['union by size'],
  also: ['size of the largest connected component online', 'incremental connectivity'],
  level: 'easy',
  sections: ['offline-methods'],
  tags: ['union-find', 'graph', 'counting', 'breadth-first search'],
  topics: ['dsu', 'graph-traversal'],
  about: 'Ferry lines open one after the other between islands. How many islands does the largest connected group have after each opening?',

  task: [
    'There are `n` islands, numbered from 0 to `n - 1`. At first there is no ferry, so each island is on its own. Then ferry lines open, one after the other. A line `[a, b]` runs between islands `a` and `b` in both directions.',
    'Islands form a group if you can get from each to each by ferry, also with changes on the way. After every opening the ferry company asks: how many islands does the largest group have now?',
    'Return the answers as a list, one number for each line, in the order in which they open.',
  ],
  call: {
    name: 'largestGroups',
    takes: {
      n: { type: 'int', label: 'Islands', min: 1, max: 50000, most: 9 },
      ferries: { type: 'int[][]', label: 'Ferry lines (between, and)', min: 0, max: 49999, least: 0, upTo: 50000, most: 9 },
    },
    gives: 'int[]',
    valid({ n, ferries }) {
      if (ferries.some((f) => f.length !== 2)) return 'Each ferry line needs two islands, such as [0, 3].'
      if (ferries.some(([a, b]) => a === b)) return 'A ferry line has to join two different islands.'
      const far = ferries.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no island ${far}. With ${islands(n)} the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 8, ferries: [[0, 3], [5, 6], [2, 5], [3, 1], [6, 2], [1, 5], [7, 4]] }, out: [2, 2, 3, 3, 3, 6, 6], why: 'The line between 1 and 5 joins two groups of 3, so there are 6. The last line makes a new group of 2, but the largest stays as it was.' },
    { in: { n: 4, ferries: [[2, 0], [0, 2], [1, 2]] }, out: [2, 2, 3], why: 'The second line joins two islands that are in one group already. Nothing changes.' },
    { in: { n: 6, ferries: [[4, 5], [0, 1], [2, 3], [5, 0]] }, out: [2, 2, 2, 4], why: 'Three pairs of the same size, then the last line joins two of them.' },
  ],
  limits: [
    { is: '1 to 50,000 islands, 0 to 50,000 lines', so: 'Walking through the whole network after each opening would take 50,000 times 50,000 steps.' },
    { is: 'The same line can open twice', met: ({ ferries }) => new Set(ferries.map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join())).size < ferries.length },
  ],
  hints: [
    'What can a new line change at most? Look at the two groups it touches, and leave all others alone.',
    'If you knew the size of each group, the answer after a new line would be one addition and one comparison.',
    'How do you find out quickly in which group an island is? Think of one island in each group that speaks for all.',
  ],
  asks: {
    views: { sea: { type: 'graph', label: 'islands and the ferry lines opened so far' }, answers: { type: 'row', label: 'the largest group after each line', index: false } },
    *steps({ n, ferries }) {
      const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(ferries), all = ferries
      const answers = ferries.map((_, i) => Math.max(...nodes.map((x) => groupOf(x, ferries.slice(0, i + 1)).length)))
      const draw = (say, k, tone = {}, now = []) => ({ say, sea: { nodes, edges: all.slice(0, k), pos, tone, paths: { now } }, answers: { cells: answers.slice(0, k), tone: k ? { now: [k - 1] } : {} } })
      yield draw('Eight islands, and no ferry yet. Each one is a group of its own.', 0)
      yield draw('Wanted is the size of the largest group, again after every new ferry line.', 0)
      yield draw('The first line joins 0 and 3. They are a group of 2 now, the largest one. Write down 2.', 1, { now: [0, 3] }, [[0, 3]])
      yield draw('5 and 6 make another group of 2. The largest still has 2 islands.', 2, { now: [5, 6] }, [[5, 6]])
      yield draw('2 joins 5 and 6, and 1 joins 0 and 3. Now there are two groups of 3.', 4, { now: [0, 1, 3], pair: [2, 5, 6] })
      yield draw('The line from 6 to 2 stays inside one group. You could get there before, so nothing grows.', 5, { pair: [2, 5, 6] }, [[6, 2]])
      yield draw('The line from 1 to 5 joins the two groups: 3 + 3 = 6. One line can make a group twice as large.', 6, { good: [0, 1, 2, 3, 5, 6] }, [[1, 5]])
      yield draw('7 and 4 are a new small group. The largest stays at 6. The answer is the whole row.', 7, { good: [0, 1, 2, 3, 5, 6], now: [4, 7] }, [[7, 4]])
    },
  },
  cases: [
    { name: 'One island', in: { n: 1, ferries: [] } },
    { name: 'No line at all', in: { n: 3, ferries: [] } },
    { name: 'Two islands', in: { n: 2, ferries: [[1, 0]] } },
    { name: 'One group grows by one each time', in: { n: 6, ferries: [[3, 0], [0, 5], [5, 1], [2, 5], [4, 2]] } },
    { name: 'A line inside the group', in: { n: 5, ferries: [[0, 1], [1, 2], [2, 0], [3, 4]] } },
    { name: 'The same line again and again', in: { n: 4, ferries: [[1, 3], [3, 1], [1, 3], [3, 1]] } },
    { name: 'Another group takes the lead', in: { n: 9, ferries: [[0, 1], [1, 2], [3, 4], [5, 6], [4, 6], [6, 7], [8, 7]] } },
    { name: 'Pairs, then pairs of pairs', in: { n: 8, ferries: [[0, 1], [2, 3], [4, 5], [6, 7], [1, 2], [5, 6], [0, 7]] } },
  ],
  large: [500, 50000],
  random(r, n) {
    const size = n || r.int(2, 9)
    const line = () => { const a = r.int(0, size - 1), b = r.int(0, size - 2); return [a, b >= a ? b + 1 : b] }
    return { n: size, ferries: r.list(n || r.int(1, 9), line) }
  },
  // Equal groups are joined, always over an island far from the top. Then come lines inside the large group
  worst(n) {
    const ferries = [], half = Math.max(2, n >> 1)
    for (let wide = 1; wide < half; wide *= 2) for (let i = 0; i + wide < half; i += 2 * wide) ferries.push([i + wide - 1, Math.min(half - 1, i + 2 * wide - 1)])
    while (ferries.length < n) ferries.push([ferries.length % (half - 1), half - 1])
    return { n, ferries }
  },

  approaches: [
    {
      id: 'walk-again-each-time',
      name: 'Walk from the new line again each time',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'After each of the m lines a walk can touch every island and every line opened so far.',
      idea: [
        'A new line only changes the group it belongs to. So after each opening start at one of its two ends and visit everybody who can be reached from there.',
        'Count the islands on this walk. If there are more than in `best`, the largest group so far, write the new number down there.',
      ],
      right: 'Groups never get smaller, because no line is ever closed. So the largest group is either the one that was largest before, or the one that has just grown, and the walk counts exactly this one.',
      use: 'For a few openings. If lines are also closed, the short methods below no longer work, and walking again is the simplest way out. But then walk through all groups after each change, because the largest one can get smaller.',
      views: { sea: { type: 'graph', label: 'the walk after the newest line' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ n, ferries }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(ferries), answers = []
        let best = 1
        const draw = (at, say, k, tone = {}, now = []) => ({ at, say, vars: { best }, sea: { nodes, edges: ferries.slice(0, k), pos, tone, paths: { now } }, answers: { cells: answers, tone: answers.length ? { now: [answers.length - 1] } : {} } })
        yield draw('begin', 'Wanted is the size of the largest group after each new line. `best` holds the largest one so far. Without ferries every island is alone: 1.', 0)
        for (let i = 0; i < ferries.length; i++) {
          const [a, b] = ferries[i], group = groupOf(a, ferries.slice(0, i + 1)), more = group.length > best
          best = Math.max(best, group.length)
          answers.push(best)
          yield draw(['open', 'count'], `New line ${a} – ${b}. Walk from ${a} as far as you get: ${islands(group.length)}, ${list(group)}. ${more ? `More than before, so \`best\` is ${best}.` : `Not more than ${best}, so \`best\` stays.`}${i ? '' : ' All other groups are as before, so skip them.'}`, i + 1, { pair: group, now: [a] }, [[a, b]])
        }
        yield draw('end', ferries.length ? `All lines are open. The answers are ${list(answers)}.` : 'No line opens, so nobody asks: the list is empty.', ferries.length)
        return answers
      },
      code: {
        python: `
def largest_groups(n, ferries):
    near = [[] for _ in range(n)]
    best = 1                                   #@ begin
    answers = []
    for a, b in ferries:
        near[a].append(b)                      #@ open
        near[b].append(a)                      #@ open

        seen = {a}
        line = [a]
        for island in line:                    #@ count
            for other in near[island]:
                if other not in seen:
                    seen.add(other)
                    line.append(other)
        best = max(best, len(line))            #@ count
        answers.append(best)
    return answers                             #@ end
`,
        js: `
function largestGroups(n, ferries) {
  const near = Array.from({ length: n }, () => []);
  let best = 1;                                //@ begin
  const answers = [];
  for (const [a, b] of ferries) {
    near[a].push(b);                           //@ open
    near[b].push(a);                           //@ open

    const seen = new Set([a]);
    const line = [a];
    for (const island of line) {               //@ count
      for (const other of near[island]) {
        if (!seen.has(other)) {
          seen.add(other);
          line.push(other);
        }
      }
    }
    best = Math.max(best, line.length);        //@ count
    answers.push(best);
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] largestGroups(int n, int[][] ferries) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int best = 1;                              //@ begin
    int[] answers = new int[ferries.length];
    for (int i = 0; i < ferries.length; i++) {
      int a = ferries[i][0], b = ferries[i][1];
      near.get(a).add(b);                      //@ open
      near.get(b).add(a);                      //@ open

      boolean[] seen = new boolean[n];
      List<Integer> line = new ArrayList<>(List.of(a));
      seen[a] = true;
      for (int k = 0; k < line.size(); k++) {  //@ count
        for (int other : near.get(line.get(k))) {
          if (!seen[other]) {
            seen[other] = true;
            line.add(other);
          }
        }
      }
      best = Math.max(best, line.size());      //@ count
      answers[i] = best;
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> largestGroups(int n, const vector<vector<int>>& ferries) {
  vector<vector<int>> near(n);
  int best = 1;                                //@ begin
  vector<int> answers;
  for (const auto& ferry : ferries) {
    int a = ferry[0], b = ferry[1];
    near[a].push_back(b);                      //@ open
    near[b].push_back(a);                      //@ open

    vector<bool> seen(n, false);
    vector<int> line{a};
    seen[a] = true;
    for (size_t k = 0; k < line.size(); k++) { //@ count
      for (int other : near[line[k]]) {
        if (!seen[other]) {
          seen[other] = true;
          line.push_back(other);
        }
      }
    }
    best = max(best, (int)line.size());        //@ count
    answers.push_back(best);
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'move-the-smaller-group',
      name: 'Give the smaller group the other name',
      time: 'O(n log n + m)', space: 'O(n)',
      cost: 'An island only changes its name when its group becomes at least twice as large. That can happen at most log n times, 15 times with 50,000 islands.',
      idea: [
        'Every group gets a name, and every island knows the name of its group. At first island `i` is in group `i`. For each name there is also a list of the `members`.',
        'When a line opens, compare the two names. If they are equal, both ends are in one group and nothing changes. If not, the two groups become one: all members of one group take over the name of the other.',
        'Always let the **smaller** group change its name. That is less work, and much less over the whole time.',
      ],
      right: 'After each step islands have the same name exactly when they are in one group, because all members of one side are renamed together. The size of a group is the length of its list, so the new group is as large as both lists together.',
      use: 'When you also want to see who is in a group at any time. The list of members is always there.',
      views: { sea: { type: 'graph', label: 'the number below: name of the group' }, names: { type: 'map', label: 'members of each group with more than one island' } },
      *steps({ n, ferries }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(ferries), name = [...nodes], members = nodes.map((i) => [i]), answers = []
        let best = 1
        const draw = (at, say, k, tone = {}, now = []) => {
          const shown = nodes.filter((g) => members[g].length > 1)
          return { at, say, vars: { best, answers: answers.length > 9 ? `${answers.length} numbers` : answers.join(' ') }, sea: { nodes, edges: ferries.slice(0, k), pos, notes: name, tone, paths: { now } }, names: { pairs: shown.map((g) => [g, members[g].join(', ')]), tone: tone.now?.length ? { now: shown.filter((g) => g === name[tone.now[0]]) } : {} } }
        }
        yield draw('begin', 'Wanted is the size of the largest group after each new line. Each island begins as a group of its own and gives it its number as name.', 0)
        for (let i = 0; i < ferries.length; i++) {
          const [a, b] = ferries[i]
          let big = name[a], small = name[b]
          if (big === small) {
            answers.push(best)
            yield draw('same', `New line ${a} – ${b}. Both ends have the name ${big}, so they were in one group before. Nothing changes: ${best}.`, i + 1, { gone: members[big] }, [[a, b]])
            continue
          }
          const turn = members[big].length < members[small].length
          if (turn) [big, small] = [small, big]
          const moved = [...members[small]], was = [members[big].length, moved.length]
          for (const x of moved) { name[x] = big; members[big].push(x) }
          members[small] = []
          const more = members[big].length > best
          best = Math.max(best, members[big].length)
          answers.push(best)
          yield draw(['swap', ...(turn ? ['turn'] : []), 'move', 'count'], `New line ${a} – ${b}: groups ${big} and ${small}. ${was[0] === was[1] ? 'They are equally large, so take either.' : `Group ${small} is smaller.`} ${list(moved)} ${moved.length === 1 ? 'gets' : 'get'} the name ${big}: ${was[0]} + ${was[1]} = ${was[0] + was[1]}. ${more ? `\`best\` is ${best}.` : `\`best\` stays ${best}.`}`, i + 1, { now: moved, pair: members[big].filter((x) => !moved.includes(x)) }, [[a, b]])
        }
        yield draw('end', ferries.length ? `All lines are open. The answers are ${list(answers)}.` : 'No line opens, so nobody asks: the list is empty.', ferries.length)
        return answers
      },
      code: {
        python: `
def largest_groups(n, ferries):
    name = list(range(n))                      #@ begin
    members = [[i] for i in range(n)]          #@ begin
    best = 1
    answers = []
    for a, b in ferries:
        big, small = name[a], name[b]
        if big != small:                       #@ same
            if len(members[big]) < len(members[small]):   #@ swap
                big, small = small, big #@ turn
            for island in members[small]:      #@ move
                name[island] = big             #@ move
                members[big].append(island)
            members[small] = []
            best = max(best, len(members[big]))   #@ count
        answers.append(best)
    return answers                             #@ end
`,
        js: `
function largestGroups(n, ferries) {
  const name = Array.from({ length: n }, (_, i) => i);   //@ begin
  const members = Array.from({ length: n }, (_, i) => [i]);   //@ begin
  let best = 1;
  const answers = [];
  for (const [a, b] of ferries) {
    let big = name[a], small = name[b];
    if (big !== small) {                       //@ same
      if (members[big].length < members[small].length) {   //@ swap
        [big, small] = [small, big]; //@ turn
      }
      for (const island of members[small]) {   //@ move
        name[island] = big;                    //@ move
        members[big].push(island);
      }
      members[small] = [];
      best = Math.max(best, members[big].length);   //@ count
    }
    answers.push(best);
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] largestGroups(int n, int[][] ferries) {
    int[] name = new int[n];                   //@ begin
    List<List<Integer>> members = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      name[i] = i;
      members.add(new ArrayList<>(List.of(i)));   //@ begin
    }
    int best = 1;
    int[] answers = new int[ferries.length];
    for (int i = 0; i < ferries.length; i++) {
      int big = name[ferries[i][0]], small = name[ferries[i][1]];
      if (big != small) {                      //@ same
        if (members.get(big).size() < members.get(small).size()) {   //@ swap
          int t = big; big = small; small = t; //@ turn
        }
        for (int island : members.get(small)) {   //@ move
          name[island] = big;                  //@ move
          members.get(big).add(island);
        }
        members.get(small).clear();
        best = Math.max(best, members.get(big).size());   //@ count
      }
      answers[i] = best;
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> largestGroups(int n, const vector<vector<int>>& ferries) {
  vector<int> name(n);                         //@ begin
  vector<vector<int>> members(n);
  for (int i = 0; i < n; i++) {
    name[i] = i;
    members[i] = {i};                          //@ begin
  }
  int best = 1;
  vector<int> answers;
  for (const auto& ferry : ferries) {
    int big = name[ferry[0]], small = name[ferry[1]];
    if (big != small) {                        //@ same
      if (members[big].size() < members[small].size()) {   //@ swap
        swap(big, small); //@ turn
      }
      for (int island : members[small]) {      //@ move
        name[island] = big;                    //@ move
        members[big].push_back(island);
      }
      members[small].clear();
      best = max(best, (int)members[big].size());   //@ count
    }
    answers.push_back(best);
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'hang-one-top-under-the-other',
      name: 'Hang one top under the other',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Looking for a top takes a step or two on average, as the ways get shorter with each search. Exactly it is O((n + m) · α(n)), and α(n) never exceeds 4 for any number of islands on earth.',
      idea: [
        'Nobody has to be renamed at all. Each island only remembers a `parent`, another island of its group. One island in each group has its own number there instead: the top. Go from parent to parent and you arrive at the top, which speaks for the whole group.',
        'Only the top knows the `size` of its group. When a line opens, look for the tops of both ends. If they differ, hang the top of the smaller group under the other one and add the two sizes. That is a single entry, no matter how large the groups are.',
        'On the way up, let the island where you are point to its grandparent, and go on from there. That costs nothing extra and makes the next search shorter.',
      ],
      right: 'Two islands are in one group exactly when they have the same top, for a group gets only under a new top as a whole. Hanging a top anywhere never changes who is below it, so `size` at the top is always the number of islands in the group.',
      use: 'The usual choice when links are only added and you ask “together or not”, or for the size, the sum or the maximum of a group.',
      views: { sea: { type: 'graph', label: 'the ferry lines opened so far' }, tops: { type: 'graph', label: 'an arrow leads to the parent, a top shows size', directed: true } },
      *steps({ n, ferries }) {
        const nodes = Array.from({ length: n }, (_, i) => i), pos = spotsOf(ferries), parent = [...nodes], size = Array(n).fill(1), answers = []
        const top = (x) => { while (parent[x] !== x) x = parent[x]; return x }
        const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const way = (x) => { const out = [x]; while (parent[x] !== x) out.push(x = parent[x]); return out }
        let best = 1
        const draw = (at, say, k, tone = {}, now = [], hang = []) => ({ at, say, vars: { best, answers: answers.length > 9 ? `${answers.length} numbers` : answers.join(' ') }, sea: { nodes, edges: ferries.slice(0, k), pos, tone: Object.fromEntries(Object.entries(tone).map(([c, xs]) => [c, nodes.filter((i) => xs.includes(top(i)))])), paths: { now } }, tops: { nodes, edges: nodes.filter((i) => parent[i] !== i).map((i) => [i, parent[i]]), pos, notes: nodes.map((i) => (parent[i] === i ? size[i] : '')), tone, paths: { now: hang } } })
        yield draw('begin', 'Wanted is the size of the largest group after each new line. Each island is its own top at first, with `size` 1, the number below it.', 0)
        for (let i = 0; i < ferries.length; i++) {
          const [a, b] = ferries[i], ways = [way(a), way(b)]
          let big = find(a), small = find(b)
          const up = ways.filter((w) => w.length > 1).map((w) => w.join(' → '))
          const climb = up.length ? ['climb'] : []
          const look = up.length ? `Up to the tops: ${up.join(' and ')}.` : 'Both ends are tops themselves.'
          if (big === small) {
            answers.push(best)
            yield draw(['find', ...climb, 'same'], `New line ${a} – ${b}. ${look} Both have the top ${big}, so they are in one group already. Nothing changes: ${best}.`, i + 1, { gone: [big] }, [[a, b]])
            continue
          }
          if (size[big] < size[small]) [big, small] = [small, big]
          const was = [size[big], size[small]]
          parent[small] = big
          size[big] += size[small]
          const more = size[big] > best
          best = Math.max(best, size[big])
          answers.push(best)
          yield draw(['find', ...climb, 'hang', 'count'], `New line ${a} – ${b}. ${look} Hang ${small} under ${big}: ${was[0]} + ${was[1]} = ${size[big]}. ${more ? `The largest so far, \`best\` is ${best}.` : `\`best\` stays ${best}.`}`, i + 1, { pair: [big], now: [small] }, [[a, b]], [[small, big]])
        }
        yield draw('end', ferries.length ? `All lines are open. The answers are ${list(answers)}.` : 'No line opens, so nobody asks: the list is empty.', ferries.length)
        return answers
      },
      code: {
        python: `
def largest_groups(n, ferries):
    parent = list(range(n))                    #@ begin
    size = [1] * n                             #@ begin

    def top(island):
        while parent[island] != island:        #@ find
            parent[island] = parent[parent[island]] #@ climb
            island = parent[island]
        return island

    best = 1
    answers = []
    for a, b in ferries:
        big, small = top(a), top(b)            #@ find
        if big != small:                       #@ same
            if size[big] < size[small]:
                big, small = small, big
            parent[small] = big                #@ hang
            size[big] += size[small]           #@ hang
            best = max(best, size[big])        #@ count
        answers.append(best)
    return answers                             #@ end
`,
        js: `
function largestGroups(n, ferries) {
  const parent = Array.from({ length: n }, (_, i) => i);   //@ begin
  const size = Array(n).fill(1);               //@ begin

  function top(island) {
    while (parent[island] !== island) {        //@ find
      parent[island] = parent[parent[island]]; //@ climb
      island = parent[island];
    }
    return island;
  }

  let best = 1;
  const answers = [];
  for (const [a, b] of ferries) {
    let big = top(a), small = top(b);          //@ find
    if (big !== small) {                       //@ same
      if (size[big] < size[small]) [big, small] = [small, big];
      parent[small] = big;                     //@ hang
      size[big] += size[small];                //@ hang
      best = Math.max(best, size[big]);        //@ count
    }
    answers.push(best);
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int island) {
    while (parent[island] != island) {         //@ find
      parent[island] = parent[parent[island]]; //@ climb
      island = parent[island];
    }
    return island;
  }

  static int[] largestGroups(int n, int[][] ferries) {
    parent = new int[n];
    int[] size = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i; //@ begin
    Arrays.fill(size, 1);                      //@ begin

    int best = 1;
    int[] answers = new int[ferries.length];
    for (int i = 0; i < ferries.length; i++) {
      int big = top(ferries[i][0]), small = top(ferries[i][1]);   //@ find
      if (big != small) {                      //@ same
        if (size[big] < size[small]) { int t = big; big = small; small = t; }
        parent[small] = big;                   //@ hang
        size[big] += size[small];              //@ hang
        best = Math.max(best, size[big]);      //@ count
      }
      answers[i] = best;
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int top(vector<int>& parent, int island) {
  while (parent[island] != island) {           //@ find
    parent[island] = parent[parent[island]]; //@ climb
    island = parent[island];
  }
  return island;
}

vector<int> largestGroups(int n, const vector<vector<int>>& ferries) {
  vector<int> parent(n), size(n, 1);           //@ begin
  for (int i = 0; i < n; i++) parent[i] = i;   //@ begin

  int best = 1;
  vector<int> answers;
  for (const auto& ferry : ferries) {
    int big = top(parent, ferry[0]), small = top(parent, ferry[1]);   //@ find
    if (big != small) {                        //@ same
      if (size[big] < size[small]) swap(big, small);
      parent[small] = big;                     //@ hang
      size[big] += size[small];                //@ hang
      best = max(best, size[big]);             //@ count
    }
    answers.push_back(best);
  }
  return answers;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the sizes even if both ends are in one group',
      js: `
function largestGroups(n, ferries) {
  const parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  let best = 1;
  return ferries.map(([a, b]) => {
    const x = top(a), y = top(b);
    parent[y] = x;
    size[x] += size[y];
    return best = Math.max(best, size[x]);
  });
}
`,
    },
    {
      name: 'Counts only the direct lines of an island',
      js: `
function largestGroups(n, ferries) {
  const near = Array.from({ length: n }, () => new Set());
  let best = 1;
  return ferries.map(([a, b]) => {
    near[a].add(b);
    near[b].add(a);
    return best = Math.max(best, near[a].size + 1, near[b].size + 1);
  });
}
`,
    },
    {
      name: 'Tells the size of the group that has just grown',
      js: `
function largestGroups(n, ferries) {
  const parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  return ferries.map(([a, b]) => {
    const x = top(a), y = top(b);
    if (x !== y) { parent[y] = x; size[x] += size[y]; }
    return size[x];
  });
}
`,
    },
    {
      name: 'Hangs the island under the other one instead of its top',
      js: `
function largestGroups(n, ferries) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const top = (x) => { while (parent[x] !== x) x = parent[x]; return x; };
  return ferries.map(([a, b]) => {
    if (top(a) !== top(b)) parent[a] = b;
    const count = Array(n).fill(0);
    for (let i = 0; i < n; i++) count[top(i)]++;
    return Math.max(...count);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Not asking whether both ends are together already', text: 'A line inside a group brings nobody new. If you add the sizes anyway, the group is counted twice and the number can grow beyond n.', wrong: 'Adds the sizes even if both ends are in one group', shows: { n: 3, ferries: [[0, 1], [1, 0]] } },
    { title: 'Joining the ends instead of the tops', text: 'If island `a` itself gets a new parent, it leaves its old group, and all who were above it stay behind. Look for both tops first, and join those.', wrong: 'Hangs the island under the other one instead of its top', shows: { n: 3, ferries: [[1, 0], [1, 2]] } },
    { title: 'Reading the size at the wrong place', text: '`size` is only kept up to date at the top. For all other islands it is an old number that nobody corrects.' },
    { title: 'Forgetting the other groups', text: 'The question is for the largest of all groups. A new small group does not take the place of the largest one, so keep `best` and only ever let it grow.', wrong: 'Tells the size of the group that has just grown', shows: { n: 5, ferries: [[0, 1], [1, 2], [3, 4]] } },
  ],
  questions: [
    { q: 'Why hang the smaller group under the larger one?', a: 'Because then the ways to the top stay short. An island gets one step further away only when its group at least doubles, so never more than log n steps. The other way round a long chain could come about.' },
    { q: 'Is it allowed to change the parents while searching?', a: 'Yes. Everybody on the path has the same top, so it does not matter over whom they get there. Only the top itself must stay the top.' },
    { q: 'What if ferry lines can also be closed?', a: 'This method cannot take a join back in the middle. If lines are only closed and you know the order from the start, play it backwards: begin with the lines that stay open, then each closing becomes an opening. If openings and closings are mixed, you need other, more difficult methods.' },
    { q: 'Can I also ask for the number of groups?', a: 'Yes. Begin with n, and take one off each time two different tops are joined. In the same way you can keep the sum or the largest value of a group at its top.' },
  ],
  related: ['count-connected-groups', 'are-two-points-in-one-group', 'links-missing-to-connect-everything', 'cheapest-network-that-connects-all'],
}
